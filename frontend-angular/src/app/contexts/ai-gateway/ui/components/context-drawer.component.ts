import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { ModelSelectorComponent } from './model-selector.component';
import { CHAT_HOST_BLOCK } from '../ai-chat.styles';

/** Dumb: contexto académico real de la consulta (o ausencia explícita). */
@Component({
  selector: 'app-ai-context-drawer',
  standalone: true,
  imports: [LucideAngularModule, ModelSelectorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [CHAT_HOST_BLOCK],
  template: `
    <section class="ctx" [attr.data-open]="open()">
      <button
        type="button"
        class="ctx-trigger"
        (click)="toggle.emit()"
        [attr.aria-expanded]="open()"
        aria-controls="chat-context-panel">
        <lucide-icon name="book-open" class="h-3.5 w-3.5 shrink-0 text-[var(--accent-lime)]" aria-hidden="true"></lucide-icon>
        <span>Contexto de la consulta</span>
        <span class="ctx-inline chat-only-desktop" aria-hidden="true">{{ weekLabel() }}</span>
        <span class="ctx-spacer"></span>
        <lucide-icon name="chevron-down" class="ctx-chevron h-3.5 w-3.5" aria-hidden="true"></lucide-icon>
      </button>

      @if (open()) {
        <div class="ctx-panel" id="chat-context-panel">
          <div class="ctx-cell">
            <span class="ctx-label">
              <lucide-icon name="calendar-range" class="h-3 w-3" aria-hidden="true"></lucide-icon>
              Periodo
            </span>
            <span class="ctx-value" [title]="periodLabel()">{{ periodLabel() }}</span>
          </div>
          <div class="ctx-cell">
            <span class="ctx-label">
              <lucide-icon name="calendar-days" class="h-3 w-3" aria-hidden="true"></lucide-icon>
              Semana
            </span>
            <span class="ctx-value" [title]="weekLabel()">{{ weekLabel() }}</span>
          </div>
          <div class="ctx-cell">
            <span class="ctx-label">
              <lucide-icon name="zap" class="h-3 w-3" aria-hidden="true"></lucide-icon>
              Cuota de hoy
            </span>
            <span class="ctx-value">{{ quotaLabel() }}</span>
          </div>
          <div class="ctx-cell">
            <span class="ctx-label">
              <lucide-icon name="cpu" class="h-3 w-3" aria-hidden="true"></lucide-icon>
              Modelo
            </span>
            <app-ai-model-selector [model]="model()" (change)="modelChange.emit($event)" />
          </div>
        </div>
      }
    </section>
  `,
})
export class ContextDrawerComponent {
  readonly periodLabel = input('');
  readonly weekLabel = input('');
  readonly quotaRemaining = input<number | null>(null);
  readonly quotaLimit = input<number | null>(null);
  readonly quotaUnlimited = input(false);
  readonly model = input('');
  readonly open = input(false);

  readonly toggle = output<void>();
  readonly modelChange = output<string>();

  readonly quotaLabel = computed(() => {
    if (this.quotaUnlimited()) return 'Ilimitado';
    const remaining = this.quotaRemaining();
    const limit = this.quotaLimit();
    if (remaining === null || limit === null) return 'No disponible';
    return `${remaining} de ${limit} consultas`;
  });
}
