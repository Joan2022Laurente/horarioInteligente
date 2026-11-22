import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { MatchVm } from '../../application/view-models/match.view-model';

/** Dumb: detalle de compatibilidad y solicitud de conexión. */
@Component({
  selector: 'app-networking-connect-modal',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (match(); as value) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md" (click)="close.emit()">
        <div class="w-full max-w-md r-card bg-[var(--surface-card)] border border-[var(--border-subtle)] p-5 space-y-3" (click)="$event.stopPropagation()">
          <div class="flex items-start justify-between gap-3">
            <div>
              <h3 class="text-base font-bold text-[var(--foreground)]">{{ value.name }}</h3>
              <p class="text-xs text-[var(--text-muted)]">{{ value.career || '—' }} @if (value.cycleLabel) { · {{ value.cycleLabel }} }</p>
            </div>
            <button (click)="close.emit()" aria-label="Cerrar" class="h-8 w-8 r-control-md bg-white/5 text-[var(--text-muted)] cursor-pointer border-none">
              <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
            </button>
          </div>
          <p class="text-xs text-[var(--text-muted)] inline-flex items-center gap-1.5"><lucide-icon name="calendar" class="h-3.5 w-3.5"></lucide-icon>{{ value.sharedWindow }}</p>
          @if (value.compatibility !== null) { <p class="text-sm font-bold text-[var(--accent-lime)]">Compatibilidad: {{ value.compatibility }}%</p> }
          @if (value.goal) { <p class="text-xs text-[var(--text-muted)]">{{ value.goal }}</p> }
          <div class="flex gap-2 pt-2">
            <button (click)="connect.emit()" class="flex-1 r-control-md bg-[var(--accent-lime)] text-black text-xs font-bold py-2 border-none cursor-pointer">Solicitar conexión</button>
            <button (click)="askAi.emit()" class="flex-1 r-control-md border border-[var(--border-medium)] text-[var(--foreground)] text-xs font-bold py-2 bg-transparent cursor-pointer">Consultar IA</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConnectModalComponent {
  readonly match = input<MatchVm | null>(null);
  readonly close = output<void>();
  readonly connect = output<void>();
  readonly askAi = output<void>();
}
