import { computed, inject, Injectable } from '@angular/core';
import { ChatMessage, UTPCurrentInterval, UTPEvent } from '@domain/models/utp.model';
import { CLASS_CHAT_GATEWAY, SYLLABUS_FACTS_READER } from '../../schedule-management.tokens';
import { ClassChatGateway } from '../../domain/ports/class-chat-gateway.port';
import { SyllabusFactsReader } from '../../domain/ports/syllabus-facts-reader.port';
import { buildGreeting, deriveClassDetail } from '../../domain/services/class-detail-policy';
import { ClassDetailStore } from '../stores/class-detail.store';

/** Orquesta el modal de clase y su copiloto. La UI sólo ve señales e intenciones. */
@Injectable()
export class ClassDetailFacade {
  private readonly store = inject(ClassDetailStore);
  private readonly gateway = inject(CLASS_CHAT_GATEWAY) as ClassChatGateway;
  private readonly facts = inject(SYLLABUS_FACTS_READER) as SyllabusFactsReader;

  readonly detail = computed(() => deriveClassDetail(this.store.event(), this.store.weekNumber(), this.store.isOpen()));
  readonly messages = this.store.messages.asReadonly();
  readonly input = this.store.input.asReadonly();
  readonly isLoading = this.store.isLoading.asReadonly();
  readonly isExpanded = this.store.isExpanded.asReadonly();

  setContext(isOpen: boolean, event: UTPEvent | null, weekNumber: number, interval: UTPCurrentInterval | null): void {
    const eventChanged = this.store.event() !== event;
    this.store.isOpen.set(isOpen);
    this.store.weekNumber.set(weekNumber || 0);
    this.store.interval.set(interval);
    if (!isOpen) {
      this.store.isExpanded.set(false);
      return;
    }
    if (eventChanged) {
      this.store.event.set(event);
      this.initChat();
    }
  }

  private initChat(): void {
    const event = this.store.event();
    if (!event) return;
    const detail = this.detail();
    const greeting = buildGreeting(detail, this.facts.read(detail.cleanTitle, detail.week), event.id);
    this.store.messages.set([greeting]);
    this.store.input.set('');
    this.store.isLoading.set(false);
    this.store.isExpanded.set(false);
    this.store.lastPrompt.set('');
  }

  setInput(value: string): void {
    this.store.input.set(value);
  }

  send(text?: string): void {
    const prompt = (text ?? this.store.input()).trim();
    if (!prompt || this.store.isLoading()) return;

    this.store.lastPrompt.set(prompt);
    this.store.messages.update((list) => [...list, this.userMessage(prompt)]);
    this.store.input.set('');
    this.store.isLoading.set(true);
    this.store.isExpanded.set(true);

    this.gateway.send(prompt, this.detail()).subscribe({
      next: (response) => {
        this.store.isLoading.set(false);
        if (response.success) {
          this.store.messages.update((list) => [...list, this.assistantMessage(response.content, response.suggestions)]);
        } else {
          this.store.messages.update((list) => [...list, this.assistantMessage(
            `No pude obtener una respuesta del copiloto en este momento${response.error ? ` (${response.error})` : ''}. Verifica tu conexión e inténtalo de nuevo.`,
            [],
          )]);
        }
      },
      error: (error: unknown) => {
        this.store.isLoading.set(false);
        const detail = error instanceof Error ? error.message : String(error);
        this.store.messages.update((list) => [...list, this.assistantMessage(
          `No pude obtener una respuesta del copiloto en este momento (${detail}). Verifica tu conexión e inténtalo de nuevo.`,
          [],
        )]);
      },
    });
  }

  retry(): void {
    const prompt = this.store.lastPrompt();
    if (prompt) this.send(prompt);
  }

  expand(): void {
    this.store.isExpanded.set(true);
  }

  restore(): void {
    this.store.isExpanded.set(false);
  }

  private timestamp(): string {
    return new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
  }

  private userMessage(content: string): ChatMessage {
    return { id: `${Date.now()}`, role: 'user', content, timestamp: this.timestamp() };
  }

  private assistantMessage(content: string, suggestions: readonly string[]): ChatMessage {
    return {
      id: `${Date.now() + 1}`,
      role: 'assistant',
      content,
      timestamp: this.timestamp(),
      suggestedActions: [...suggestions],
    };
  }
}
