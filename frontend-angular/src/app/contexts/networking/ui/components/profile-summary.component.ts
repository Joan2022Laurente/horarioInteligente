import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { ProfileVm } from '../../application/view-models/match.view-model';

/** Dumb: resumen del perfil real de networking. */
@Component({
  selector: 'app-networking-profile-summary',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (profile(); as value) {
      <div class="r-card bg-[var(--surface-card)] border border-[var(--border-subtle)] p-4 space-y-2">
        <h2 class="text-sm font-bold text-[var(--foreground)]">{{ value.name || '—' }}</h2>
        <p class="text-[11px] text-[var(--text-muted)]">{{ value.career || '—' }}</p>
        <p class="text-[11px] text-[var(--text-muted)]">{{ value.cycleLabel || '—' }} · {{ value.campus || '—' }}</p>
        @if (value.skills.length) {
          <div class="flex flex-wrap gap-1 pt-1">
            @for (skill of value.skills.slice(0, 5); track skill) {
              <span class="r-control-xs border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">{{ skill }}</span>
            }
          </div>
        } @else {
          <p class="text-[11px] text-[var(--text-muted)]">Sin habilidades registradas.</p>
        }
      </div>
    } @else {
      <div class="r-card bg-[var(--surface-card)] border border-[var(--border-subtle)] p-4 text-xs text-[var(--text-muted)]">Perfil no disponible.</div>
    }
  `,
})
export class ProfileSummaryComponent {
  readonly profile = input<ProfileVm | null>(null);
}
