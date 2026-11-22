import { computed, inject, Injectable } from '@angular/core';
import { ChatMessage } from '@domain/models/utp.model';
import { AI_GATEWAY, AI_IDENTITY, PERIOD_READER } from '../../ai-gateway.tokens';
import { AiGatewayPort } from '../../domain/ports/ai-gateway.port';
import { AiIdentityPort } from '../../domain/ports/identity.port';
import { PeriodReaderPort } from '../../domain/ports/period-reader.port';
import { AiStore } from '../stores/ai.store';

/** Única API del copiloto. Identidad real obligatoria. */
@Injectable()
export class AiFacade {
  private readonly store = inject(AiStore);
  private readonly gateway = inject(AI_GATEWAY) as AiGatewayPort;
  private readonly identity = inject(AI_IDENTITY) as AiIdentityPort;
  private readonly period = inject(PERIOD_READER) as PeriodReaderPort;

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

  close(): void { this.store.isOpen.set(false); }
  setInput(value: string): void { this.store.input.set(value); }
  setModel(value: string): void { this.store.model.set(value); }
  toggleExpanded(): void { this.store.expanded.update((value) => !value); }
  toggleContext(): void { this.store.contextOpen.update((value) => !value); }
  retry(): void {
    const prompt = this.store.lastPrompt();
    if (prompt) this.send(prompt);
  }

  reset(): void {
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

    this.store.lastPrompt.set(prompt);
    this.store.messages.update((list) => [...list, this.message('user', prompt)]);
    this.store.input.set('');
    this.store.loading.set(true);
    this.store.error.set(null);

    this.gateway.send(prompt, code).subscribe({
      next: (reply) => {
        this.store.loading.set(false);
        if (reply.error && !reply.content) {
          this.store.error.set(reply.error);
          return;
        }
        this.store.messages.update((list) => [...list, this.message('assistant', reply.content, reply.suggestions)]);
      },
      error: () => {
        this.store.loading.set(false);
        this.store.error.set('La pasarela IA no respondió. Inténtalo de nuevo.');
      },
    });
  }

  private message(role: ChatMessage['role'], content: string, suggestions: readonly string[] = []): ChatMessage {
    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      role,
      content,
      timestamp: new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }),
      suggestedActions: [...suggestions],
    };
  }
}
