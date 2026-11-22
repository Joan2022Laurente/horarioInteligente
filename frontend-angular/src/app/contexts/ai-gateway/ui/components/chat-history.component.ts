import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChatMessage } from '@domain/models/utp.model';
import { LucideAngularModule } from 'lucide-angular';
import { MatrixOrbComponent } from './matrix-orb.component';
import { ChatMessageBubbleComponent } from './chat-message-bubble.component';

/** Dumb: historial del copiloto con Matrix Orb y burbujas ricas. */
@Component({
  selector: 'app-ai-chat-history',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, MatrixOrbComponent, ChatMessageBubbleComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-4">
      @if (messages().length === 0) {
        <div class="p-5 sm:p-6 r-card bg-white/[0.02] border border-[var(--border-subtle)] space-y-4">
          <div class="flex items-center gap-3">
            <div class="relative shrink-0 flex items-center justify-center">
              <app-matrix-orb [size]="36" [state]="'idle'" [colorMode]="'monochrome'"></app-matrix-orb>
            </div>
            <div>
              <h3 class="text-sm font-bold text-white tracking-tight">Copiloto Académico UTP</h3>
              <p class="text-xs text-[var(--text-muted)]">Asistente en tiempo real con datos de tu horario y sílabos oficiales</p>
            </div>
          </div>
          <p class="text-xs text-neutral-300 leading-relaxed">
            ¡Hola! Tengo acceso en tiempo real a tus sesiones de clase, docentes, fechas de evaluaciones y el temario semanal de tus asignaturas matriculadas.
          </p>
          <div class="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
            <p class="text-[11px] font-semibold text-[var(--text-muted)]">Preguntas frecuentes sugeridas:</p>
            <div class="flex flex-wrap gap-1.5">
              @for (chip of initialSuggestions; track chip) {
                <button type="button" (click)="suggestionClick.emit(chip)"
                        class="r-control-sm border border-[var(--border-subtle)] hover:border-[var(--accent-lime)] bg-white/5 hover:bg-white/10 px-3 py-1.5 text-xs text-neutral-300 hover:text-white transition cursor-pointer text-left">
                  {{ chip }}
                </button>
              }
            </div>
          </div>
        </div>
      }

      @for (message of messages(); track message.id) {
        <app-chat-message-bubble [msg]="message" (sendAction)="suggestionClick.emit($event)" (retry)="retry.emit()"></app-chat-message-bubble>
      }

      @if (loading()) {
        <div class="flex items-center gap-3 p-3 text-xs text-neutral-300 select-none animate-in fade-in duration-200">
          <app-matrix-orb [size]="24" [state]="'thinking'" [colorMode]="'monochrome'"></app-matrix-orb>
          <div class="flex flex-col">
            <span class="font-semibold text-white">Copiloto UTP</span>
            <span class="text-[11px] text-neutral-400">Consultando sílabo oficial y razonando...</span>
          </div>
        </div>
      }
      @if (error()) {
        <div class="p-3 r-control-md bg-rose-950/30 border border-rose-500/30 text-xs text-rose-300">
          {{ error() }}
        </div>
      }
    </div>
  `,
  styles: [`
    .bg-white-5 { background: rgba(255, 255, 255, 0.03); }
    .bg-surface { background: var(--surface-input); }
  `]
})
export class ChatHistoryComponent {
  readonly messages = input.required<readonly ChatMessage[]>();
  readonly loading = input(false);
  readonly error = input<string | null>(null);
  readonly retry = output<void>();
  readonly suggestionClick = output<string>();

  readonly initialSuggestions: readonly string[] = [
    '¿Qué clases me quedan hoy y en qué aula?',
    '¿Qué temas tocan esta semana según el sílabo?',
    '¿Cuáles son mis próximas evaluaciones y porcentajes?',
    '¿Qué tareas o entregables tengo pendientes?',
  ];
}

