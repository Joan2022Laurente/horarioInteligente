import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

export interface ScheduleBanner {
  readonly kind: 'error' | 'stale';
  readonly message: string;
}

/** Dumb: banners de error explícito y modo sin conexión. */
@Component({
  selector: 'app-schedule-status-banners',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (banner(); as value) {
      @if (value.kind === 'error') {
        <div class="r-card bg-rose-950/40 border border-rose-500/30 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div class="flex items-start gap-3">
            <lucide-icon name="alert-circle" class="h-5 w-5 text-rose-400 shrink-0 mt-0.5"></lucide-icon>
            <div class="space-y-1">
              <h3 class="text-sm font-bold text-white">No se pudo sincronizar el horario institucional</h3>
              <p class="text-xs text-rose-200/80">{{ value.message }}</p>
            </div>
          </div>
          <button type="button" (click)="retry.emit()" [disabled]="retrying()"
                  class="px-4 py-2 r-control-md text-xs font-bold bg-white text-black hover:bg-neutral-200 transition active:scale-95 shrink-0 cursor-pointer disabled:opacity-50">
            {{ retrying() ? 'Reintentando...' : 'Reintentar sincronización' }}
          </button>
        </div>
      } @else {
        <div class="r-card bg-amber-950/30 border border-amber-500/30 p-3 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <lucide-icon name="cloud-off" class="h-4 w-4 text-amber-400 shrink-0"></lucide-icon>
            <p class="text-xs text-amber-200/90">Modo sin conexión: mostrando horario persistido ({{ value.message }}). La pasarela institucional no respondió.</p>
          </div>
          <button type="button" (click)="retry.emit()"
                  class="px-3 py-1.5 r-control-sm text-xs font-semibold bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 border border-amber-500/40 transition shrink-0 cursor-pointer">
            Actualizar ahora
          </button>
        </div>
      }
    }
  `,
})
export class ScheduleStatusBannersComponent {
  readonly banner = input<ScheduleBanner | null>(null);
  readonly retrying = input(false);
  readonly retry = output<void>();
}
