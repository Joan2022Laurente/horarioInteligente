import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { PROFILE_STYLES } from '../profile.styles';

/** Dumb: tarjeta de control de sesión institucional y cierre de sesión. */
@Component({
  selector: 'app-profile-session-card',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [PROFILE_STYLES],
  template: `
    <div
      class="bg-[var(--surface-card)] border border-[var(--border-subtle)] p-5 space-y-3"
      style="border-radius: var(--r-card)"
    >
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 text-xs font-bold text-white">
          <lucide-icon name="shield-check" class="h-4 w-4 text-[var(--accent-lime)]"></lucide-icon>
          <span>Sesión institucional</span>
        </div>
        <span
          class="px-2 py-0.5 text-[10px] font-mono font-bold bg-[var(--surface-input)] text-[var(--accent-lime)] border border-[var(--border-subtle)]"
          style="border-radius: var(--r-control-xs)"
        >
          {{ studentCode() || '—' }}
        </span>
      </div>
      <p class="text-xs text-[var(--text-muted)] leading-relaxed">
        Autenticado con credenciales UTP. Cierra sesión si estás en un equipo compartido.
      </p>
      <button
        type="button"
        (click)="logout.emit()"
        class="btn-outline-action w-full py-2.5 text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
      >
        <lucide-icon name="log-out" class="h-3.5 w-3.5"></lucide-icon>
        <span>Cerrar sesión</span>
      </button>
    </div>
  `,
})
export class SessionCardComponent {
  readonly studentCode = input('');
  readonly logout = output<void>();
}
