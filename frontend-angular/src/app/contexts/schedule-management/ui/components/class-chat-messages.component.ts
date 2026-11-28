import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ChatMessage } from '@domain/models/utp.model';
import { ChatBubbleComponent } from '@contexts/ai-gateway/ui/components/chat-bubble.component';
import { ThinkingOrbComponent } from '@contexts/ai-gateway/ui/components/thinking-orb.component';
import { LucideAngularModule } from 'lucide-angular';

/** Dumb: historial del copiloto. Reutiliza burbujas y orb existentes. */
@Component({
  selector: 'app-class-chat-messages',
  standalone: true,
  imports: [ChatBubbleComponent, ThinkingOrbComponent, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!expanded()) {
      <div class="flex items-center justify-between mb-3">
        <span class="text-xs font-bold text-[var(--text-muted)] flex items-center gap-1.5 tracking-[-0.02em]">
          <lucide-icon name="sparkles" class="h-3.5 w-3.5 text-[var(--accent-lime)]"></lucide-icon>
          Copiloto de Clase & Sílabo
        </span>
        <span class="text-[11px] text-[var(--text-muted)]">Semana {{ week() }} • Sílabo Oficial</span>
      </div>
    }
    <div class="space-y-4">
      @for (message of messages(); track message.id) {
        <app-ai-chat-bubble [message]="message" (sendAction)="sendAction.emit($event)" (retry)="retry.emit()" />
      }
      @if (isLoading()) {
        <div class="flex items-center gap-3 text-xs text-[var(--foreground)] py-3 select-none">
          <app-ai-thinking-orb [size]="26" />
          <div class="flex flex-col">
            <span class="font-semibold text-[var(--foreground)]">Consultando sílabo oficial y razonando...</span>
            <span class="text-[10px] text-[var(--text-muted)]">Analizando rúbricas, fórmulas y temario de clase</span>
          </div>
        </div>
      }
      <div #chatBottom></div>
    </div>
  `,
})
export class ClassChatMessagesComponent {
  readonly messages = input.required<readonly ChatMessage[]>();
  readonly isLoading = input(false);
  readonly expanded = input(false);
  readonly week = input(0);

  readonly sendAction = output<string>();
  readonly retry = output<void>();
}
