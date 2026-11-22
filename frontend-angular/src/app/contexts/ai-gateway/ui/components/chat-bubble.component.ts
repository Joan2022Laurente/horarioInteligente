import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ChatMessage } from '@domain/models/utp.model';
import { ChatMessageBubbleComponent } from './chat-message-bubble.component';

/** Dumb: burbuja de mensaje con renderizado rico de markdown, stickers y estado de agente. */
@Component({
  selector: 'app-ai-chat-bubble',
  standalone: true,
  imports: [ChatMessageBubbleComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-chat-message-bubble [msg]="message()" (sendAction)="sendAction.emit($event)" (retry)="retry.emit()"></app-chat-message-bubble>
  `,
})
export class ChatBubbleComponent {
  readonly message = input.required<ChatMessage>();
  readonly sendAction = output<string>();
  readonly retry = output<void>();
}

