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
            <h2 class="text-sm font-extrabold text-white truncate mt-0.5">{{ value.name || '—' }}</h2>
          </div>
          <button
            type="button"
            (click)="edit.emit()"
            class="net-btn px-2.5 py-1.5 bg-white/5 hover:bg-white/10 text-xs font-bold text-white border border-[var(--border-subtle)] cursor-pointer shrink-0"
            style="border-radius: var(--r-control-sm)"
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
          <span class="px-2 py-0.5 bg-[var(--surface-input)] border border-[var(--border-subtle)] text-neutral-200 font-semibold" style="border-radius: var(--r-control-xs)">
            {{ intentLabel(value.matchIntent) }}
          </span>
          @if (value.ghostMode) {
            <span class="px-2 py-0.5 bg-[var(--utopik-sandy-brown)]/15 border border-[var(--utopik-sandy-brown)]/30 text-[var(--utopik-sandy-brown)] font-bold" style="border-radius: var(--r-control-xs)">
              Modo Invisible
            </span>
          }
        </div>

        @if (value.skills.length) {
          <div class="flex flex-wrap gap-1 pt-1">
            @for (skill of value.skills.slice(0, 6); track skill) {
              <span class="border border-[var(--border-subtle)] bg-[var(--surface-input)] px-2 py-0.5 text-[10px] text-neutral-300" style="border-radius: var(--r-control-xs)">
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
