import { ChangeDetectionStrategy, Component, HostListener, effect, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { MatchIntent } from '@domain/models/matching';
import { ProfileVm } from '../../application/view-models/match.view-model';
import { NETWORKING_STYLES } from '../networking.styles';

const INTENT_OPTIONS: readonly { id: MatchIntent; label: string; hint: string }[] = [
  { id: 'PROJECT_TEAM', label: 'Equipo de Proyecto', hint: 'Armar grupo de curso o hackathon' },
  { id: 'STUDY_BUDDY', label: 'Estudio 1 a 1', hint: 'Repasar en biblioteca o virtual' },
  { id: 'EXAM_PREP', label: 'Repaso de Examen', hint: 'Resolver prácticas antes de PCs' },
  { id: 'COFFEE_CHAT', label: 'Café / Networking', hint: 'Conocer compañeros de carrera' },
];

const SUGGESTED_SKILLS = [
  'Java', 'Spring Boot', 'Angular', 'Python', 'SQL', 'Cloud', 'Cálculo', 'Redacción', 'Figma', 'Docker',
];

/** Sheet/Modal de preferencias rápidas para Study Match. */
@Component({
  selector: 'app-networking-profile-sheet',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [NETWORKING_STYLES],
  template: `
    @if (open()) {
      <div
        class="net-backdrop fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-sm"
        (click)="close.emit()"
        role="dialog"
        aria-modal="true"
      >
        <div
          class="net-sheet w-full max-w-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] p-5 sm:p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto text-left"
          style="border-radius: var(--r-card)"
          (click)="$event.stopPropagation()"
        >
          <div class="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div>
              <h3 class="text-base font-extrabold text-white">Preferencias de Study Match</h3>
              <p class="text-xs text-[var(--text-muted)] mt-0.5">Define qué buscas y tus habilidades visibles</p>
            </div>
            <button
              type="button"
              (click)="close.emit()"
              aria-label="Cerrar preferencias"
              class="net-btn h-8 w-8 bg-white/5 text-[var(--text-muted)] border border-[var(--border-subtle)] flex items-center justify-center cursor-pointer"
              style="border-radius: var(--r-control-md)"
            >
              <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
            </button>
          </div>

          <!-- Intención de Match -->
          <div class="space-y-2">
            <span class="block text-xs font-bold uppercase tracking-wider text-neutral-400">Qué estás buscando</span>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              @for (opt of intentOptions; track opt.id) {
                <button
                  type="button"
                  (click)="selectedIntent.set(opt.id)"
                  class="net-btn p-3 text-left border cursor-pointer"
                  style="border-radius: var(--r-control-lg)"
                  [ngClass]="selectedIntent() === opt.id
                    ? 'bg-[var(--accent-lime)]/12 border-[var(--accent-lime)] text-white'
                    : 'bg-[var(--surface-input)] border-[var(--border-subtle)] text-neutral-300 hover:border-[var(--border-medium)]'"
                >
                  <p class="text-xs font-extrabold">{{ opt.label }}</p>
                  <p class="text-[11px] text-[var(--text-muted)] mt-0.5">{{ opt.hint }}</p>
                </button>
              }
            </div>
          </div>

          <!-- Habilidades -->
          <div class="space-y-2.5">
            <span class="block text-xs font-bold uppercase tracking-wider text-neutral-400">
              Tus habilidades ({{ selectedSkills().length }}/6)
            </span>
            <div class="flex flex-wrap gap-1.5">
              @for (skill of suggestedSkills; track skill) {
                <button
                  type="button"
                  (click)="toggleSkill(skill)"
                  class="net-btn px-3 py-1.5 text-xs font-bold border cursor-pointer"
                  style="border-radius: var(--r-control-sm)"
                  [ngClass]="selectedSkills().includes(skill)
                    ? 'bg-[var(--accent-lime)] text-black border-[var(--accent-lime)]'
                    : 'bg-[var(--surface-input)] text-neutral-300 border-[var(--border-subtle)]'"
                >
                  {{ skill }}
                </button>
              }
            </div>

            <div class="flex gap-2 pt-1">
              <input
                #customSkill
                type="text"
                maxlength="24"
                placeholder="Otra habilidad (ej. TypeScript)"
                (keydown.enter)="addCustomSkill(customSkill.value, customSkill); $event.preventDefault()"
                class="net-input flex-1 bg-[var(--surface-input)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-white outline-none"
                style="border-radius: var(--r-control-md)"
              />
              <button
                type="button"
                (click)="addCustomSkill(customSkill.value, customSkill)"
                class="net-btn px-3.5 py-2 bg-white/10 hover:bg-white/15 text-white text-xs font-bold border border-[var(--border-subtle)] cursor-pointer"
                style="border-radius: var(--r-control-md)"
              >
                Agregar
              </button>
            </div>
          </div>

          <!-- Modo Invisible -->
          <div class="flex items-center justify-between gap-3 p-3.5 bg-[var(--surface-input)] border border-[var(--border-subtle)]" style="border-radius: var(--r-control-lg)">
            <div>
              <p class="text-xs font-bold text-white">Modo Invisible</p>
              <p class="text-[11px] text-[var(--text-muted)]">Oculta tu tarjeta del deck de otros estudiantes</p>
            </div>
            <button
              type="button"
              (click)="ghostMode.set(!ghostMode())"
              class="net-btn px-3 py-1.5 text-xs font-extrabold border cursor-pointer shrink-0"
              style="border-radius: var(--r-control-sm)"
              [ngClass]="ghostMode()
                ? 'bg-[var(--utopik-sandy-brown)] text-[#1a0f05] border-transparent'
                : 'bg-white/5 text-neutral-300 border-[var(--border-subtle)]'"
            >
              {{ ghostMode() ? 'Activado' : 'Desactivado' }}
            </button>
          </div>

          <div class="flex justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              (click)="close.emit()"
              class="net-btn px-4 py-2 bg-white/5 text-neutral-300 text-xs font-bold border border-[var(--border-subtle)] cursor-pointer"
              style="border-radius: var(--r-control-md)"
            >
              Cancelar
            </button>
            <button
              type="button"
              [disabled]="saving()"
              (click)="onSave()"
              class="net-btn px-5 py-2 bg-[var(--accent-lime)] text-black text-xs font-extrabold border-none cursor-pointer disabled:opacity-40"
              style="border-radius: var(--r-control-md)"
            >
              {{ saving() ? 'Guardando…' : 'Guardar y sincronizar' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class NetworkingProfileSheetComponent {
  readonly open = input(false);
  readonly profile = input<ProfileVm | null>(null);
  readonly saving = input(false);

  readonly close = output<void>();
  readonly save = output<{ skills: string[]; match_intent: MatchIntent; ghost_mode: boolean }>();

  readonly intentOptions = INTENT_OPTIONS;
  readonly suggestedSkills = SUGGESTED_SKILLS;

  readonly selectedIntent = signal<MatchIntent>('PROJECT_TEAM');
  readonly selectedSkills = signal<string[]>([]);
  readonly ghostMode = signal(false);

  constructor() {
    effect(() => {
      const p = this.profile();
      if (p && this.open()) {
        this.selectedIntent.set(p.matchIntent || 'PROJECT_TEAM');
        this.selectedSkills.set([...(p.skills || [])]);
        this.ghostMode.set(Boolean(p.ghostMode));
      }
    }, { allowSignalWrites: true });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open()) this.close.emit();
  }

  toggleSkill(skill: string): void {
    const current = this.selectedSkills();
    if (current.includes(skill)) {
      this.selectedSkills.set(current.filter((s) => s !== skill));
    } else if (current.length < 6) {
      this.selectedSkills.set([...current, skill]);
    }
  }

  addCustomSkill(raw: string, inputEl: HTMLInputElement): void {
    const clean = raw.trim();
    if (!clean) return;
    const current = this.selectedSkills();
    if (!current.includes(clean) && current.length < 6) {
      this.selectedSkills.set([...current, clean]);
    }
    inputEl.value = '';
  }

  onSave(): void {
    this.save.emit({
      skills: this.selectedSkills(),
      match_intent: this.selectedIntent(),
      ghost_mode: this.ghostMode(),
    });
  }
}
