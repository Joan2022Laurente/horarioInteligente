import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { DefaultAvatarComponent } from '../../../../core/components/default-avatar.component';
import { VerifiedBadgeComponent } from '../../../../core/components/verified-badge.component';
import { MatchVm } from '../../application/view-models/match.view-model';

/** Dumb: rejilla de compatibilidades reales. */
@Component({
  selector: 'app-networking-matches-grid',
  standalone: true,
  imports: [LucideAngularModule, DefaultAvatarComponent, VerifiedBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading()) {
      <p class="text-sm text-[var(--text-muted)]">Cargando matches reales…</p>
    } @else if (error()) {
      <p class="text-sm text-[var(--accent-rose)]">{{ error() }}</p>
    } @else if (matches().length === 0) {
      <p class="text-sm text-[var(--text-muted)]">No hay compatibilidades disponibles todavía.</p>
    } @else {
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        @for (match of matches(); track match.id) {
          <article (click)="open.emit(match.id)" class="r-card bg-[var(--surface-card)] p-4 cursor-pointer transition">
            <div class="flex items-center gap-3">
              <div class="h-10 w-10 circle bg-[var(--surface-subtle)] text-[var(--accent-lime)] font-bold flex items-center justify-center shrink-0 overflow-hidden">
                @if (match.avatarUrl) {
                  <img [src]="match.avatarUrl" [alt]="match.name" class="w-full h-full object-cover" />
                } @else {
                  <app-default-avatar [name]="match.name" [color]="match.avatarColor" [interactive]="false" />
                }
              </div>
              <div class="min-w-0">
                <h3 class="flex items-center gap-1.5 text-sm font-bold tracking-tight text-[var(--foreground)] min-w-0">
                  <span class="truncate">{{ match.name }}</span>
                  <app-verified-badge size="xs" />
                </h3>
                <p class="text-[11px] text-[var(--text-muted)] truncate">{{ match.courseName }}</p>
              </div>
              @if (match.compatibility !== null) {
                <span class="ml-auto text-xs font-bold tracking-tight text-[var(--accent-lime)] shrink-0">{{ match.compatibility }}%</span>
              }
            </div>
            <p class="text-[11px] text-[var(--text-muted)] mt-3 inline-flex items-center gap-1.5">
              <lucide-icon name="calendar" class="h-3 w-3"></lucide-icon>{{ match.sharedWindow }}
            </p>
            @if (match.cycleLabel || match.campus) {
              <p class="text-[11px] text-[var(--text-muted)] mt-1 truncate">{{ match.cycleLabel || '—' }} · {{ match.campus || '—' }}</p>
            }
            @if (match.skills.length) {
              <div class="flex flex-wrap gap-1 mt-2">
                @for (skill of match.skills.slice(0, 3); track skill) {
                  <span class="rounded-[var(--r-badge)] border-none bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-muted)]">{{ skill }}</span>
                }
              </div>
            }
          </article>
        }
      </div>
    }
  `,
})
export class MatchesGridComponent {
  readonly matches = input.required<readonly MatchVm[]>();
  readonly loading = input(false);
  readonly error = input<string | null>(null);
  readonly open = output<string>();
}
