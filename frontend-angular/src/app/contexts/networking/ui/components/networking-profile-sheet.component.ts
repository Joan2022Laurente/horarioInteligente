import { ChangeDetectionStrategy, Component, HostListener, computed, effect, input, output, signal } from '@angular/core';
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
        class="net-backdrop fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[var(--overlay-scrim)] backdrop-blur-sm"
        (click)="close.emit()"
        role="dialog"
        aria-modal="true"
      >
        <div
          class="net-sheet w-full max-w-lg bg-[var(--surface-card)] p-5 sm:p-6 space-y-5 shadow-none max-h-[90vh] overflow-y-auto text-left"
          style="border-radius: var(--r-card)"
          (click)="$event.stopPropagation()"
        >
          <div class="flex items-center justify-between pb-3">
            <div>
              <h3 class="text-base font-bold tracking-tight text-[var(--foreground)]">Preferencias de Study Match</h3>
              <p class="text-xs text-[var(--text-muted)] mt-0.5">Define qué buscas y tus habilidades visibles</p>
            </div>
            <button
              type="button"
              (click)="close.emit()"
              aria-label="Cerrar preferencias"
              class="net-btn h-8 w-8 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--text-muted)] hover:text-[var(--foreground)] border-none flex items-center justify-center cursor-pointer shadow-none active:scale-[0.97]"
              style="border-radius: var(--r-circle)"
            >
              <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
            </button>
          </div>

          <!-- Intención de Match -->
          <div class="space-y-2">
            <span class="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Qué estás buscando</span>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              @for (opt of intentOptions; track opt.id) {
                <button
                  type="button"
                  (click)="selectedIntent.set(opt.id)"
                  class="net-btn w-full px-4 py-2 text-left border-none cursor-pointer shadow-none active:scale-[0.97]"
                  style="border-radius: var(--r-button)"
                  [ngClass]="selectedIntent() === opt.id
                    ? 'bg-[var(--accent-lime)]/10 text-[var(--accent-lime)]'
                    : 'bg-[var(--surface-subtle)] text-[var(--foreground)] hover:bg-[var(--surface-card-hover)]'"
                >
                  <p class="text-xs font-bold tracking-tight">{{ opt.label }}</p>
                  <p class="text-[11px] text-[var(--text-muted)] mt-0.5">{{ opt.hint }}</p>
                </button>
              }
            </div>
          </div>

          <!-- Habilidades -->
          <div class="space-y-2.5">
            <span class="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Tus habilidades ({{ selectedSkills().length }}/6)
            </span>
            <div class="flex flex-wrap gap-1.5">
              @for (skill of skillOptions(); track skill) {
                <button
                  type="button"
                  (click)="toggleSkill(skill)"
                  class="net-btn px-3 py-1.5 text-[11px] font-semibold border-none cursor-pointer shadow-none active:scale-[0.97]"
                  style="border-radius: var(--r-badge)"
                  [ngClass]="selectedSkills().includes(skill)
                    ? 'bg-[var(--accent-lime)]/10 text-[var(--accent-lime)]'
                    : 'bg-[var(--surface-subtle)] text-[var(--text-muted)] hover:bg-[var(--surface-card-hover)] hover:text-[var(--foreground)]'"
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
                class="net-input flex-1 bg-[var(--surface-input)] px-3 py-2 text-xs text-[var(--foreground)] outline-none"
                style="border-radius: var(--r-control-md)"
              />
              <button
                type="button"
                (click)="addCustomSkill(customSkill.value, customSkill)"
                class="net-btn px-4 py-2 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-xs font-semibold border-none cursor-pointer shadow-none active:scale-[0.97]"
                style="border-radius: var(--r-button)"
              >
                Agregar
              </button>
            </div>
          </div>

          <!-- Modo Invisible -->
          <div class="flex items-center justify-between gap-3 py-3">
            <div>
              <p class="text-xs font-bold tracking-tight text-[var(--foreground)]">Modo Invisible</p>
              <p class="text-[11px] text-[var(--text-muted)]">Oculta tu tarjeta del deck de otros estudiantes</p>
            </div>
            <button
              type="button"
              (click)="ghostMode.set(!ghostMode())"
              class="net-btn px-3 py-1.5 text-[11px] font-semibold border-none cursor-pointer shrink-0 shadow-none active:scale-[0.97]"
              style="border-radius: var(--r-button)"
              [ngClass]="ghostMode()
                ? 'bg-[var(--utopik-sandy-brown)]/15 text-[var(--utopik-sandy-brown)]'
                : 'bg-[var(--surface-subtle)] text-[var(--text-muted)] hover:bg-[var(--surface-card-hover)] hover:text-[var(--foreground)]'"
            >
              {{ ghostMode() ? 'Activado' : 'Desactivado' }}
            </button>
          </div>

          @if (error()) {
            <p class="text-xs text-[var(--accent-rose)] leading-relaxed">{{ error() }}</p>
          }

          <div class="flex justify-end gap-2 pt-2">
            <button
              type="button"
              (click)="close.emit()"
              class="net-btn px-4 py-2 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-xs font-semibold border-none cursor-pointer shadow-none active:scale-[0.97]"
              style="border-radius: var(--r-button)"
            >
              Cancelar
            </button>
            <button
              type="button"
              [disabled]="saving()"
              (click)="onSave()"
              class="net-btn px-5 py-2 bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] text-[var(--bg-main)] text-xs font-bold border-none cursor-pointer shadow-none active:scale-[0.97] disabled:opacity-40"
              style="border-radius: var(--r-button)"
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
  readonly error = input<string | null>(null);

  readonly close = output<void>();
  readonly save = output<{ skills: string[]; match_intent: MatchIntent; ghost_mode: boolean }>();

  readonly intentOptions = INTENT_OPTIONS;

  readonly selectedIntent = signal<MatchIntent>('PROJECT_TEAM');
  readonly selectedSkills = signal<string[]>([]);
  readonly ghostMode = signal(false);
  readonly skillOptions = computed(() => {
    const custom = this.selectedSkills().filter((skill) => !SUGGESTED_SKILLS.includes(skill));
    return [...SUGGESTED_SKILLS, ...custom];
  });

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
