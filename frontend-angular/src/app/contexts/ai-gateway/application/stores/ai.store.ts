import { Injectable, signal } from '@angular/core';
import { ChatMessage } from '@domain/models/utp.model';

/** Estado del copiloto. Sin mensajes simulados ni cuota inventada. */
@Injectable()
export class AiStore {
  readonly isOpen = signal(false);
  readonly messages = signal<readonly ChatMessage[]>([]);
  readonly input = signal('');
  readonly loading = signal(false);
  readonly quota = signal<number | null>(null);
  readonly expanded = signal(false);
  readonly contextOpen = signal(false);
  readonly model = signal('gpt-4o');
  readonly error = signal<string | null>(null);
  readonly lastPrompt = signal('');
}
