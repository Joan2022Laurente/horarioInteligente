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
    <div class="profile-card p-6 space-y-3.5">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-bold text-[var(--foreground)]">Sesión institucional</span>
        <span
          class="inline-flex items-center rounded-[var(--r-badge)] bg-[var(--surface-subtle)] px-3 py-1 font-mono text-[11px] font-semibold text-[var(--accent-lime)]"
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
        class="btn-outline-action w-full px-4 py-2.5 text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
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
