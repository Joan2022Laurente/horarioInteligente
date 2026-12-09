import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

export interface ScheduleBanner {
  readonly kind: 'error' | 'stale' | 'notice';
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
        <div class="r-card bg-[var(--surface-card)] border border-[var(--border-subtle)] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-none">
          <div class="flex items-start gap-3">
            <lucide-icon name="alert-circle" class="h-5 w-5 text-[var(--accent-orange)] shrink-0 mt-0.5"></lucide-icon>
            <div class="space-y-1">
              <h3 class="text-sm font-bold text-[var(--foreground)] tracking-[-0.02em]">No se pudo sincronizar el horario institucional</h3>
              <p class="text-xs text-[var(--text-muted)]">{{ value.message }}</p>
            </div>
          </div>
          <button type="button" (click)="retry.emit()" [disabled]="retrying()"
                  class="px-4 py-2 rounded-[var(--r-button)] border-none shadow-none text-xs font-bold bg-[var(--accent-lime)] text-[var(--bg-main)] hover:bg-[var(--accent-lime-hover)] transition active:scale-[0.97] shrink-0 cursor-pointer disabled:opacity-50">
            {{ retrying() ? 'Reintentando...' : 'Reintentar sincronización' }}
          </button>
        </div>
      } @else if (value.kind === 'notice') {
        <div class="r-card bg-[var(--surface-card)] border border-[var(--border-subtle)] p-3 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-none">
          <div class="flex items-center gap-2.5">
            <lucide-icon name="info" class="h-4 w-4 text-[var(--accent-orange)] shrink-0"></lucide-icon>
            <p class="text-xs text-[var(--text-muted)]">{{ value.message }}</p>
          </div>
          <button type="button" (click)="retry.emit()" [disabled]="retrying()"
                  class="px-4 py-2 rounded-[var(--r-button)] border-none shadow-none text-xs font-semibold bg-[var(--surface-subtle)] text-[var(--foreground)] hover:bg-[var(--surface-card-hover)] transition active:scale-[0.97] shrink-0 cursor-pointer disabled:opacity-50">
            Actualizar ahora
          </button>
        </div>
      } @else {
        <div class="r-card bg-[var(--surface-card)] border border-[var(--border-subtle)] p-3 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-none">
          <div class="flex items-center gap-2.5">
            <lucide-icon name="cloud-off" class="h-4 w-4 text-[var(--accent-orange)] shrink-0"></lucide-icon>
            <p class="text-xs text-[var(--text-muted)]">Modo sin conexión: mostrando horario persistido ({{ value.message }}). La pasarela institucional no respondió.</p>
          </div>
          <button type="button" (click)="retry.emit()"
                  class="px-4 py-2 rounded-[var(--r-button)] border-none shadow-none text-xs font-semibold bg-[var(--surface-subtle)] text-[var(--foreground)] hover:bg-[var(--surface-card-hover)] transition active:scale-[0.97] shrink-0 cursor-pointer">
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
