import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { PROFILE_STYLES } from '../profile.styles';

/** Dumb: tarjeta de sesión institucional y cierre de sesión. */
@Component({
  selector: 'app-profile-session-card',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [PROFILE_STYLES],
  template: `
    <div class="r-card bg-[var(--surface-card)] border border-[var(--border-subtle)] p-5 space-y-3">
      <div class="flex items-center gap-2 text-xs font-bold text-[var(--foreground)]">
        <lucide-icon name="shield-check" class="h-4 w-4 text-[var(--accent-lime)]"></lucide-icon>
        Sesión activa
      </div>
      <dl class="grid grid-cols-2 gap-2 text-xs">
        <div><dt class="text-[var(--text-muted)]">Código</dt><dd class="font-mono font-bold text-[var(--accent-lime)]">{{ studentCode() || '—' }}</dd></div>
        <div><dt class="text-[var(--text-muted)]">Ciclo</dt><dd class="font-semibold">{{ cycleLabel() }}</dd></div>
        <div class="col-span-2"><dt class="text-[var(--text-muted)]">Correo</dt><dd class="truncate">{{ email() || '—' }}</dd></div>
        <div class="col-span-2"><dt class="text-[var(--text-muted)]">Carrera</dt><dd class="truncate">{{ career() || '—' }}</dd></div>
      </dl>
      <button (click)="logout.emit()"
              class="btn-outline-action w-full py-2 text-xs font-bold cursor-pointer">
        Cerrar sesión
      </button>
    </div>
  `,
})
export class SessionCardComponent {
  readonly studentCode = input('');
  readonly email = input('');
  readonly career = input<string | null>(null);
  readonly cycle = input<number | null>(null);
  readonly logout = output<void>();

  cycleLabel(): string {
    const cycle = this.cycle();
    return cycle !== null ? `Ciclo ${cycle}` : '—';
  }
}
