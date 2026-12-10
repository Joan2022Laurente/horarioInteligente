import { computed, inject, Injectable } from '@angular/core';
import { Subscription } from 'rxjs';
import { AgentActivity, ChatMessage } from '@domain/models/utp.model';
import { AI_GATEWAY, AI_IDENTITY, PERIOD_READER } from '../../ai-gateway.tokens';
import { AiGatewayPort, AiHistoryTurn } from '../../domain/ports/ai-gateway.port';
import { AiIdentityPort } from '../../domain/ports/identity.port';
import { PeriodReaderPort } from '../../domain/ports/period-reader.port';
import { AiStore } from '../stores/ai.store';

/** Única API del copiloto. Identidad real obligatoria con streaming SSE e historial. */
@Injectable()
export class AiFacade {
  private readonly store = inject(AiStore);
  private readonly gateway = inject(AI_GATEWAY) as AiGatewayPort;
  private readonly identity = inject(AI_IDENTITY) as AiIdentityPort;
  private readonly period = inject(PERIOD_READER) as PeriodReaderPort;
  private activeSub: Subscription | null = null;

  readonly messages = this.store.messages.asReadonly();
  readonly input = this.store.input.asReadonly();
  readonly loading = this.store.loading.asReadonly();
  readonly quota = this.store.quota.asReadonly();
  readonly expanded = this.store.expanded.asReadonly();
  readonly contextOpen = this.store.contextOpen.asReadonly();
  readonly model = this.store.model.asReadonly();
  readonly error = this.store.error.asReadonly();
  readonly isOpen = this.store.isOpen.asReadonly();

  readonly periodLabel = computed(() => {
    const name = this.period.periodName();
    return name || 'Periodo no disponible';
  });
  readonly weekLabel = computed(() => {
    const week = this.period.week();
    const total = this.period.totalWeeks();
    return week !== null ? `Semana ${week}${total !== null ? ' de ' + total : ''}` : 'Semana no disponible';
  });

  open(prompt?: string): void {
    this.store.isOpen.set(true);
    if (prompt) {
      this.store.input.set(prompt);
      this.send(prompt);
    }
  }

  close(): void {
    this.cancelActiveStream();
    this.store.isOpen.set(false);
  }

  setInput(value: string): void { this.store.input.set(value); }
  setModel(value: string): void { this.store.model.set(value); }
  toggleExpanded(): void { this.store.expanded.update((value) => !value); }
  toggleContext(): void { this.store.contextOpen.update((value) => !value); }
  retry(): void {
    const prompt = this.store.lastPrompt();
    if (prompt) this.send(prompt);
  }

  /** Registra la valoración útil/no útil de una respuesta del asistente. */
  rateMessage(event: { readonly id: string; readonly useful: boolean }): void {
    const messages = this.store.messages();
    const index = messages.findIndex((m) => m.id === event.id);
    const previousUser = index > 0
      ? [...messages.slice(0, index)].reverse().find((m) => m.role === 'user')
      : undefined;
    const context = previousUser ? previousUser.content.slice(0, 300) : undefined;
    this.gateway.rateFeedback(event.useful ? 'UP' : 'DOWN', event.id, context).subscribe({
      error: (err: unknown) => console.warn('[AiFacade] No se pudo registrar la valoración:', err),
    });
  }

  reset(): void {
    this.cancelActiveStream();
    this.store.messages.set([]);
    this.store.lastPrompt.set('');
    this.store.error.set(null);
  }

  send(text?: string): void {
    const prompt = (text ?? this.store.input()).trim();
    if (!prompt || this.store.loading()) return;
    const code = this.identity.studentCode();
    if (!code) {
      this.store.error.set('No hay una sesión de estudiante activa. Inicia sesión para usar el copiloto.');
      return;
    }

    const history: AiHistoryTurn[] = this.store.messages()
      .filter((m) => (m.role === 'user' || m.role === 'assistant') && m.content.trim().length > 0 && !m.isStreaming)
      .slice(-8)
      .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

    const userMsg = this.message('user', prompt);
    const assistantId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}-ai`;
    const assistantPlaceholder: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      timestamp: this.nowLabel(),
      suggestedActions: [],
      activities: [],
      currentActivity: null,
      isStreaming: true,
    };

    this.store.lastPrompt.set(prompt);
    this.store.messages.update((list) => [...list, userMsg, assistantPlaceholder]);
    this.store.input.set('');
    this.store.loading.set(true);
    this.store.error.set(null);

    this.cancelActiveStream();
    this.activeSub = this.gateway.stream(prompt, history, this.store.model() || undefined).subscribe({
      next: (evt) => {
        if (evt.type === 'delta' && evt.delta) {
          this.updateAssistantMessage(assistantId, (prev) => ({
            ...prev,
            content: prev.content + evt.delta,
          }));
        } else if (evt.type === 'activity' && evt.activity) {
          this.applyActivity(assistantId, evt.activity);
        } else if (evt.type === 'done') {
          this.finishAssistantStream(assistantId);
        }
      },
      error: () => {
        this.store.loading.set(false);
        this.updateAssistantMessage(assistantId, (prev) => ({
          ...prev,
          currentActivity: null,
          isStreaming: false,
        }));
        const currentContent = this.store.messages().find((m) => m.id === assistantId)?.content || '';
        if (!currentContent.trim()) {
          this.store.messages.update((list) => list.filter((m) => m.id !== assistantId));
          this.store.error.set('La pasarela IA no respondió. Inténtalo de nuevo.');
        }
      },
      complete: () => {
        this.finishAssistantStream(assistantId);
      },
    });
  }

  private cancelActiveStream(): void {
    this.activeSub?.unsubscribe();
    this.activeSub = null;
    this.gateway.abortStream();
    this.store.loading.set(false);
  }

  private applyActivity(assistantId: string, act: AgentActivity): void {
    this.updateAssistantMessage(assistantId, (prev) => {
      const existing = prev.activities ? [...prev.activities] : [];
      if (act.phase === 'start') {
        return {
          ...prev,
          currentActivity: act,
        };
      }
      const idx = existing.findIndex((item) => item.id === act.id);
      if (idx >= 0) {
        existing[idx] = act;
      } else {
        existing.push(act);
      }
      const nextCurrent = prev.currentActivity?.id === act.id ? null : prev.currentActivity;
      return {
        ...prev,
        activities: existing,
        currentActivity: nextCurrent,
      };
    });
  }

  private finishAssistantStream(assistantId: string): void {
    this.store.loading.set(false);
    const current = this.store.messages().find((m) => m.id === assistantId);
    if (!current) {
      return;
    }
    if (!current.content.trim()) {
      // Stream cerrado sin contenido (proveedor colgado/timeout): nunca dejar una
      // burbuja vacía silenciosa; se retira el placeholder y se muestra el error recuperable.
      this.store.messages.update((list) => list.filter((m) => m.id !== assistantId));
      this.store.error.set('La pasarela IA no respondió. Inténtalo de nuevo.');
      return;
    }
    this.updateAssistantMessage(assistantId, (prev) => ({
      ...prev,
      currentActivity: null,
      isStreaming: false,
    }));
  }

  private updateAssistantMessage(assistantId: string, updater: (prev: ChatMessage) => ChatMessage): void {
    this.store.messages.update((list) =>
      list.map((msg) => (msg.id === assistantId ? updater(msg) : msg)),
    );
  }

  private nowLabel(): string {
    return new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
  }

  private message(role: ChatMessage['role'], content: string, suggestions: readonly string[] = []): ChatMessage {
    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      role,
      content,
      timestamp: this.nowLabel(),
      suggestedActions: [...suggestions],
    };
  }
}
