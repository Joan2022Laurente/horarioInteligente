import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChatMessage } from '@domain/models/utp.model';
import { LucideAngularModule } from 'lucide-angular';
import { MatrixOrbComponent } from './matrix-orb.component';
import { ChatMessageBubbleComponent } from './chat-message-bubble.component';
import { CHAT_HOST_BLOCK } from '../ai-chat.styles';

interface WelcomeSuggestion {
  readonly prompt: string;
  readonly icon: string;
}

/** Dumb: historial del copiloto con estado vacío, indicador de escritura y error recuperable. */
@Component({
  selector: 'app-ai-chat-history',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, MatrixOrbComponent, ChatMessageBubbleComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [CHAT_HOST_BLOCK],
  template: `
    <div class="chat-log" [class.is-empty]="messages().length === 0"
         role="log" aria-live="polite" aria-relevant="additions" aria-label="Conversación con el copiloto">

      @if (messages().length === 0) {
        <section class="chat-welcome">
          <div class="chat-welcome-head">
            <app-matrix-orb [size]="40" [state]="'idle'" [colorMode]="'monochrome'"></app-matrix-orb>
            <div class="min-w-0">
              <p class="chat-welcome-eyebrow">Asistente académico</p>
              <h3 class="chat-welcome-title">¿Qué necesitas revisar hoy?</h3>
            </div>
          </div>

          <p class="chat-welcome-lead">
            Tengo acceso a tus sesiones de clase, docentes, fechas de evaluaciones y el temario semanal
            de tus asignaturas matriculadas.
          </p>

          <div class="suggestion-list">
            @for (item of initialSuggestions; track item.prompt) {
              <button type="button" class="suggestion-card" (click)="suggestionClick.emit(item.prompt)">
                <span class="suggestion-icon" aria-hidden="true">
                  <lucide-icon [name]="item.icon" class="h-3.5 w-3.5"></lucide-icon>
                </span>
                <span class="suggestion-text">{{ item.prompt }}</span>
                <lucide-icon name="arrow-up-right" class="suggestion-arrow h-3.5 w-3.5" aria-hidden="true"></lucide-icon>
              </button>
            }
          </div>
        </section>
      }

      @for (message of messages(); track message.id) {
        <app-chat-message-bubble
          [msg]="message"
          (sendAction)="suggestionClick.emit($event)"
          (retry)="retry.emit()"
          (rateMessage)="rate.emit($event)"></app-chat-message-bubble>
      }

      @if (loading()) {
        <div class="chat-typing" role="status" aria-live="polite">
          <app-matrix-orb [size]="22" [state]="'thinking'" [colorMode]="'monochrome'"></app-matrix-orb>
          <div class="chat-typing-body">
            <span class="chat-typing-name">Copiloto UTP</span>
            <div class="chat-typing-line">
              <span class="typing-dots" aria-hidden="true"><i></i><i></i><i></i></span>
              <span>Consultando sílabo oficial y razonando…</span>
            </div>
          </div>
        </div>
      }

      @if (error(); as failure) {
        <div class="chat-error" role="alert">
          <lucide-icon name="alert-triangle" class="chat-error-icon h-4 w-4" aria-hidden="true"></lucide-icon>
          <div class="chat-error-body">
            <p class="chat-error-title">No se pudo completar la consulta</p>
            <p class="chat-error-text">{{ failure }}</p>
          </div>
          <button type="button" class="chat-error-retry" (click)="retry.emit()">
            <lucide-icon name="rotate-cw" class="h-3 w-3" aria-hidden="true"></lucide-icon>
            Reintentar
          </button>
        </div>
      }
    </div>
  `,
})
export class ChatHistoryComponent {
  readonly messages = input.required<readonly ChatMessage[]>();
  readonly loading = input(false);
  readonly error = input<string | null>(null);
  readonly retry = output<void>();
  readonly suggestionClick = output<string>();
  readonly rate = output<{ id: string; useful: boolean }>();

  readonly initialSuggestions: readonly WelcomeSuggestion[] = [
    { prompt: '¿Qué clases me quedan hoy y en qué aula?', icon: 'clock' },
    { prompt: '¿Qué temas, materiales y tareas tengo esta semana en mis cursos?', icon: 'book-open' },
    { prompt: '¿Cuáles son mis próximas evaluaciones y porcentajes?', icon: 'clipboard-check' },
    { prompt: '¿Qué tareas o entregables tengo pendientes?', icon: 'list-checks' },
  ];
}
