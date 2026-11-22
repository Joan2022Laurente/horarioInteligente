import { Injectable, signal } from '@angular/core';
import { ChatMessage, UTPCurrentInterval, UTPEvent } from '@domain/models/utp.model';

/** Estado del modal de detalle y de su copiloto embebido. */
@Injectable()
export class ClassDetailStore {
  readonly isOpen = signal(false);
  readonly event = signal<UTPEvent | null>(null);
  readonly weekNumber = signal(0);
  readonly interval = signal<UTPCurrentInterval | null>(null);
  readonly messages = signal<readonly ChatMessage[]>([]);
  readonly input = signal('');
  readonly isLoading = signal(false);
  readonly isExpanded = signal(false);
  readonly lastPrompt = signal('');
}
