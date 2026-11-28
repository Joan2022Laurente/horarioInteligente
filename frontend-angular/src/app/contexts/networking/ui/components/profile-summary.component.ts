import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { ProfileVm } from '../../application/view-models/match.view-model';
import { NETWORKING_STYLES } from '../networking.styles';

const INTENT_LABELS: Record<string, string> = {
  PROJECT_TEAM: 'Equipo de Proyecto',
  STUDY_BUDDY: 'Estudio 1 a 1',
  EXAM_PREP: 'Repaso de Examen',
  COFFEE_CHAT: 'Café / Networking',
};

/** Dumb: resumen del perfil real de networking y botón de configuración. */
@Component({
  selector: 'app-networking-profile-summary',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [NETWORKING_STYLES],
  template: `
    @if (profile(); as value) {
      <div class="bg-[var(--surface-card)] border border-[var(--border-subtle)] p-4 sm:p-5 space-y-3 text-left" style="border-radius: var(--r-card)">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <span class="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-lime)]">Tu tarjeta Match</span>
            <h2 class="text-sm font-bold tracking-tight text-[var(--foreground)] truncate mt-0.5">{{ value.name || '—' }}</h2>
          </div>
          <button
            type="button"
            (click)="edit.emit()"
            class="net-btn px-4 py-2 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-xs font-semibold text-[var(--foreground)] border-none cursor-pointer shrink-0 shadow-none active:scale-[0.97]"
            style="border-radius: var(--r-button)"
          >
            Editar
          </button>
        </div>

        <p class="text-xs text-[var(--text-muted)]">
          {{ value.career || 'Pregrado UTP' }}
          @if (value.cycleLabel) { · {{ value.cycleLabel }} }
          @if (value.campus) { · {{ value.campus }} }
        </p>

        <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span class="px-2.5 py-1 bg-[var(--surface-subtle)] border-none text-[var(--text-muted)] text-[11px] font-semibold" style="border-radius: var(--r-badge)">
            {{ intentLabel(value.matchIntent) }}
          </span>
          @if (value.ghostMode) {
            <span class="px-2.5 py-1 bg-[var(--utopik-sandy-brown)]/15 border-none text-[var(--utopik-sandy-brown)] text-[11px] font-semibold" style="border-radius: var(--r-badge)">
              Modo Invisible
            </span>
          }
        </div>

        @if (value.skills.length) {
          <div class="flex flex-wrap gap-1 pt-1">
            @for (skill of value.skills.slice(0, 6); track skill) {
              <span class="border-none bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-muted)]" style="border-radius: var(--r-badge)">
                {{ skill }}
              </span>
            }
          </div>
        } @else {
          <p class="text-[11px] text-[var(--text-muted)]">Agrega habilidades para mejorar tus matches.</p>
        }
      </div>
    }
  `,
})
export class ProfileSummaryComponent {
  readonly profile = input<ProfileVm | null>(null);
  readonly edit = output<void>();

  intentLabel(intent: string): string {
    return INTENT_LABELS[intent] || 'Equipo de Proyecto';
  }
}
