import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

/** Dumb: error del pipeline con reintento sin borrar credenciales. */
@Component({
  selector: 'app-identity-stepper-error',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (message()) {
      <div class="space-y-3">
        <div class="r-control-lg bg-rose-500/10 border border-rose-500/30 p-3 flex items-start gap-2.5">
          <lucide-icon name="alert-circle" class="h-4 w-4 shrink-0 mt-0.5 text-rose-400"></lucide-icon>
          <p class="text-xs text-rose-300 leading-normal flex-1 min-w-0">{{ message() }}</p>
        </div>
        <div class="flex items-center gap-2.5">
          <button type="button" (click)="retry.emit()"
                  class="flex-1 inline-flex items-center justify-center gap-2 r-control-md bg-[var(--accent-lime)] hover:bg-[#a8e63b] py-2.5 text-xs font-bold text-[#0a0a0c] shadow-sm transition active:scale-[0.98] cursor-pointer uppercase tracking-wider border-none">
            <lucide-icon name="rotate-ccw" class="h-3.5 w-3.5 stroke-[2.5]"></lucide-icon><span>Reintentar</span>
          </button>
          <button type="button" (click)="cancel.emit()"
                  class="flex-1 inline-flex items-center justify-center r-control-md py-2.5 text-xs font-semibold text-neutral-300 border border-[var(--border-medium)] hover:text-white hover:bg-white/5 transition cursor-pointer">
            Cancelar
          </button>
        </div>
      </div>
    }
  `,
})
export class StepperErrorPanelComponent {
  readonly message = input<string | null>(null);
  readonly retry = output<void>();
  readonly cancel = output<void>();
}
