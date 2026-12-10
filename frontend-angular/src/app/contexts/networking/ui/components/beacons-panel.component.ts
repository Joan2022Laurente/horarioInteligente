import { ChangeDetectionStrategy, Component, HostListener, effect, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { BeaconCategory } from '@domain/models/matching';
import type { BeaconEvaluationOption } from '@data/services/networking-beacon.helper';
import { BeaconVm } from '../../application/view-models/match.view-model';
import { NETWORKING_STYLES } from '../networking.styles';

const BEACON_CATEGORIES: readonly { id: BeaconCategory; label: string }[] = [
  { id: 'ESTUDIO', label: 'Estudio' },
  { id: 'PROYECTO', label: 'Proyecto' },
  { id: 'SOCIAL', label: 'Social' },
  { id: 'CAFE', label: 'Café' },
];

const BEACON_CATEGORY_LABELS: Record<string, string> = {
  ESTUDIO: 'Estudio',
  PROYECTO: 'Proyecto',
  SOCIAL: 'Social',
  CAFE: 'Café',
};

/** Mesas de estudio presenciales en campus (Study Beacons). */
@Component({
  selector: 'app-networking-beacons-panel',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [NETWORKING_STYLES],
  template: `
    <div class="space-y-4 text-left">
      <!-- Top Action Header -->
      <div class="flex flex-wrap items-center justify-between gap-3 bg-[var(--surface-card)] p-4 sm:p-5" style="border-radius: var(--r-card)">
        <div>
          <h3 class="text-sm sm:text-base font-bold tracking-tight text-[var(--foreground)]">Mesas y Reuniones Activas</h3>
          <p class="text-xs text-[var(--text-muted)] mt-0.5">
            Encuentra grupos de estudio, proyecto o reunión social en tu sede, o convoca uno en minutos.
          </p>
        </div>
        <button
          type="button"
          (click)="openCreate.emit()"
          class="net-btn px-4 py-2 bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] text-[var(--bg-main)] text-xs font-bold border-none cursor-pointer inline-flex items-center gap-1.5 shadow-none active:scale-[0.97]"
          style="border-radius: var(--r-button)"
        >
          <lucide-icon name="plus" class="h-3.5 w-3.5"></lucide-icon>
          <span>Crear mesa</span>
        </button>
      </div>

      @if (actionError()) {
        <div class="bg-[var(--surface-card)] p-3.5 text-xs text-[var(--accent-rose)]" style="border-radius: var(--r-control-md)">
          {{ actionError() }}
        </div>
      }

      @if (loading()) {
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          @for (item of [1, 2]; track item) {
            <div class="h-40 bg-[var(--surface-card)] p-5 animate-pulse" style="border-radius: var(--r-card)"></div>
          }
        </div>
      } @else if (error()) {
        <div class="bg-[var(--surface-card)] p-8 text-center space-y-3" style="border-radius: var(--r-card)">
          <p class="text-sm font-bold tracking-tight text-[var(--foreground)]">No se pudieron cargar las mesas de estudio</p>
          <p class="text-xs text-[var(--text-muted)]">{{ error() }}</p>
          <button
            type="button"
            (click)="retry.emit()"
            class="net-btn px-4 py-2 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-xs font-semibold border-none cursor-pointer inline-flex items-center gap-1.5 shadow-none active:scale-[0.97]"
            style="border-radius: var(--r-button)"
          >
            <lucide-icon name="refresh-cw" class="h-3.5 w-3.5"></lucide-icon>
            <span>Reintentar</span>
          </button>
        </div>
      } @else if (beacons().length === 0) {
        <div class="bg-[var(--surface-card)] p-10 text-center space-y-3" style="border-radius: var(--r-card)">
          <div class="h-11 w-11 mx-auto bg-[var(--surface-subtle)] flex items-center justify-center text-[var(--accent-lime)]" style="border-radius: var(--r-control-lg)">
            <lucide-icon name="map-pin" class="h-5 w-5"></lucide-icon>
          </div>
          <h4 class="text-sm font-bold tracking-tight text-[var(--foreground)]">Sin mesas activas en este momento</h4>
          <p class="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
            Sé el primero en abrir una mesa de estudio para tu próximo examen o trabajo grupal.
          </p>
          <button
            type="button"
            (click)="openCreate.emit()"
            class="net-btn px-4 py-2 bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] text-[var(--bg-main)] text-xs font-bold border-none cursor-pointer inline-flex items-center gap-1.5 shadow-none active:scale-[0.97]"
            style="border-radius: var(--r-button)"
          >
            <lucide-icon name="plus" class="h-3.5 w-3.5"></lucide-icon>
            <span>Convocar mesa</span>
          </button>
        </div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          @for (beacon of beacons(); track beacon.id) {
            <article class="bg-[var(--surface-card)] p-4 sm:p-5 flex flex-col justify-between space-y-4" style="border-radius: var(--r-card)">
              <div class="space-y-3">
                <div class="flex items-start justify-between gap-2">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <div class="h-9 w-9 circle bg-[var(--utopik-carbon-black)] text-[var(--accent-lime)] text-xs font-bold flex items-center justify-center shrink-0">
                      {{ beacon.hostAvatar }}
                    </div>
                    <div class="min-w-0">
                      <p class="text-xs font-bold text-[var(--foreground)] truncate">{{ beacon.hostName }}</p>
                      <p class="text-[11px] text-[var(--text-muted)] truncate">{{ beacon.campus }}</p>
                    </div>
                  </div>

                  <span
                    class="px-2.5 py-1 text-[11px] font-semibold border-none shrink-0"
                    style="border-radius: var(--r-badge)"
                    [ngClass]="beacon.isFull
                      ? 'bg-[var(--surface-subtle)] text-[var(--text-muted)]'
                      : 'bg-[var(--accent-lime)]/10 text-[var(--accent-lime)]'"
                  >
                    {{ beacon.currentCollaborators }}/{{ beacon.maxCollaborators }} cupos
                  </span>
                </div>

                <div>
                  <div class="flex flex-wrap items-center gap-2">
                    <h4 class="text-sm font-bold tracking-tight text-[var(--foreground)] leading-snug">{{ beacon.courseName }}</h4>
                    @if (beacon.category) {
                      <span class="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide bg-[var(--surface-subtle)] text-[var(--text-muted)]" style="border-radius: var(--r-badge)">
                        {{ categoryLabel(beacon.category) }}
                      </span>
                    }
                  </div>
                  @if (beacon.objective) {
                    <p class="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">{{ beacon.objective }}</p>
                  }
                  @if (beacon.evaluationName) {
                    <p class="text-[11px] mt-1.5 inline-flex items-center gap-1.5">
                      <span class="px-2 py-0.5 font-bold bg-[var(--accent-lime)]/10 text-[var(--accent-lime)]" style="border-radius: var(--r-badge)">
                        Repaso · {{ beacon.evaluationName }}
                      </span>
                      @if (beacon.evaluationDate) {
                        <span class="text-[var(--text-muted)] tabular-nums">{{ beacon.evaluationDate | date: 'd MMM, h:mm a' }}</span>
                      }
                    </p>
                  }
                </div>

                <p class="text-[11px] text-[var(--text-muted)] flex items-center gap-1.5">
                  <lucide-icon name="map-pin" class="h-3.5 w-3.5 text-[var(--accent-lime)] shrink-0"></lucide-icon>
                  <span class="truncate">{{ beacon.locationName }}</span>
                </p>
              </div>

              <div class="pt-3 flex items-center justify-end gap-2">
                @if (beacon.isHost) {
                  <button
                    type="button"
                    [disabled]="actingId() !== null"
                    (click)="cancel.emit(beacon.id)"
                    class="net-btn px-4 py-2 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--accent-rose)] border-none text-xs font-semibold cursor-pointer shadow-none active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed"
                    style="border-radius: var(--r-button)"
                  >
                    {{ actingId() === beacon.id ? 'Cancelando…' : 'Cancelar mesa' }}
                  </button>
                } @else if (beacon.isMember) {
                  <button
                    type="button"
                    [disabled]="actingId() !== null"
                    (click)="leave.emit(beacon.id)"
                    class="net-btn w-full sm:w-auto px-4 py-2 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] border-none text-xs font-semibold cursor-pointer shadow-none active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed"
                    style="border-radius: var(--r-button)"
                  >
                    {{ actingId() === beacon.id ? 'Saliendo…' : 'Salir de la mesa' }}
                  </button>
                } @else {
                  <button
                    type="button"
                    [disabled]="beacon.isFull || actingId() !== null"
                    (click)="join.emit(beacon.id)"
                    class="net-btn w-full sm:w-auto px-4 py-2 bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] text-[var(--bg-main)] text-xs font-bold border-none cursor-pointer shadow-none active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed"
                    style="border-radius: var(--r-button)"
                  >
                    {{ actingId() === beacon.id ? 'Uniéndome…' : beacon.isFull ? 'Mesa llena' : 'Unirme ahora' }}
                  </button>
                }
              </div>
            </article>
          }
        </div>
      }
    </div>

    <!-- Modal Crear Mesa -->
    @if (isCreateOpen()) {
      <div
        class="net-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[var(--overlay-scrim)] backdrop-blur-sm"
        (click)="closeCreate.emit()"
        role="dialog"
        aria-modal="true"
      >
        <div
          class="net-modal w-full max-w-md max-h-[90vh] overflow-y-auto bg-[var(--surface-card)] p-5 sm:p-6 space-y-4 shadow-none text-left"
          style="border-radius: var(--r-card)"
          (click)="$event.stopPropagation()"
        >
          <div class="flex items-center justify-between pb-3">
            <div>
              <h3 class="text-base font-bold tracking-tight text-[var(--foreground)]">Crear Mesa o Reunión</h3>
              <p class="text-[11px] text-[var(--text-muted)] mt-0.5">Activa durante 3 horas para estudiantes de tu sede</p>
            </div>
            <button
              type="button"
              (click)="closeCreate.emit()"
              aria-label="Cerrar modal"
              class="net-btn h-8 w-8 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--text-muted)] hover:text-[var(--foreground)] border-none flex items-center justify-center cursor-pointer shadow-none active:scale-[0.97]"
              style="border-radius: var(--r-circle)"
            >
              <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
            </button>
          </div>

          <div class="space-y-3">
            <label class="block space-y-1.5 text-xs font-semibold text-[var(--foreground)]">
              <span>Tipo de reunión</span>
              <select
                #categorySelect
                [value]="category()"
                (change)="category.set(asBeaconCategory(categorySelect.value))"
                class="net-input w-full bg-[var(--surface-input)] px-3 py-2 text-xs text-[var(--foreground)] outline-none"
                style="border-radius: var(--r-control-md)"
              >
                @for (c of beaconCategories; track c.id) {
                  <option [value]="c.id" class="bg-[var(--surface-input)]">{{ c.label }}</option>
                }
              </select>
            </label>

            <label class="block space-y-1.5 text-xs font-semibold text-[var(--foreground)]">
              <span>Curso / Tema <span class="text-[var(--accent-rose)]">*</span></span>
              @if (enrolledCourses().length > 0) {
                <select
                  #courseSelect
                  [value]="courseName()"
                  (change)="courseName.set(courseSelect.value); validationError.set(null)"
                  class="net-input w-full bg-[var(--surface-input)] px-3 py-2 text-xs text-[var(--foreground)] outline-none"
                  style="border-radius: var(--r-control-md)"
                >
                  <option value="" class="bg-[var(--surface-input)]">Selecciona un curso matriculado…</option>
                  @for (c of enrolledCourses(); track c) {
                    <option [value]="c" class="bg-[var(--surface-input)]">{{ c }}</option>
                  }
                </select>
              } @else {
                <input
                  #courseInput
                  type="text"
                  [value]="courseName()"
                  (input)="courseName.set(courseInput.value); validationError.set(null)"
                  placeholder="Ej. Servicios Cloud o Cálculo II"
                  class="net-input w-full bg-[var(--surface-input)] px-3 py-2 text-xs text-[var(--foreground)] outline-none"
                  style="border-radius: var(--r-control-md)"
                />
              }
            </label>

            <label class="block space-y-1.5 text-xs font-semibold text-[var(--foreground)]">
              <span>Ubicación en campus <span class="text-[var(--accent-rose)]">*</span></span>
              <input
                #locInput
                type="text"
                maxlength="100"
                [value]="locationName()"
                (input)="locationName.set(locInput.value); validationError.set(null)"
                placeholder="Ej. Biblioteca Piso 3 - Mesa 4"
                class="net-input w-full bg-[var(--surface-input)] px-3 py-2 text-xs text-[var(--foreground)] outline-none"
                style="border-radius: var(--r-control-md)"
              />
            </label>

            <label class="block space-y-1.5 text-xs font-semibold text-[var(--foreground)]">
              <span>Objetivo</span>
              <input
                #objInput
                type="text"
                maxlength="140"
                [value]="objective()"
                (input)="objective.set(objInput.value)"
                placeholder="Ej. Repasar laboratorio calificado o avanzar proyecto"
                class="net-input w-full bg-[var(--surface-input)] px-3 py-2 text-xs text-[var(--foreground)] outline-none"
                style="border-radius: var(--r-control-md)"
              />
            </label>

            <label class="block space-y-1.5 text-xs font-semibold text-[var(--foreground)]">
              <span>Preparación para una evaluación <span class="font-normal text-[var(--text-muted)]">(opcional)</span></span>
              <select
                #evaluationSelect
                [value]="evaluationCode()"
                (change)="evaluationCode.set(evaluationSelect.value)"
                class="net-input w-full bg-[var(--surface-input)] px-3 py-2 text-xs text-[var(--foreground)] outline-none"
                style="border-radius: var(--r-control-md)"
              >
                <option value="">Sin evaluación ligada</option>
                @for (option of evaluationOptions(); track option.code) {
                  <option [value]="option.code">{{ option.name }} · {{ option.courseName }}@if (option.date) { · {{ option.date | date: 'd MMM' }}}</option>
                }
              </select>
              <span class="block text-[10px] font-normal text-[var(--text-muted)]">
                @if (evaluationOptions().length === 0) {
                  Sin próximas evaluaciones cargadas ahora; puedes crear la mesa sin ligarla.
                } @else {
                  La mesa se mostrará como repaso de esa evaluación.
                }
              </span>
            </label>

            <label class="block space-y-1.5 text-xs font-semibold text-[var(--foreground)]">
              <span>Aforo máximo (2 a 10 personas)</span>
              <input
                #maxInput
                type="number"
                min="2"
                max="10"
                [value]="maxCollaborators()"
                (input)="maxCollaborators.set(+maxInput.value)"
                class="net-input w-full bg-[var(--surface-input)] px-3 py-2 text-xs text-[var(--foreground)] outline-none"
                style="border-radius: var(--r-control-md)"
              />
            </label>

            @if (validationError()) {
              <p class="text-xs text-[var(--accent-rose)]">{{ validationError() }}</p>
            }
            @if (actionError()) {
              <p class="text-xs text-[var(--accent-rose)]">{{ actionError() }}</p>
            }
          </div>

          <div class="flex justify-end gap-2 pt-3">
            <button
              type="button"
              (click)="closeCreate.emit()"
              class="net-btn px-4 py-2 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-xs font-semibold border-none cursor-pointer shadow-none active:scale-[0.97]"
              style="border-radius: var(--r-button)"
            >
              Cancelar
            </button>
            <button
              type="button"
              [disabled]="creating()"
              (click)="submitCreate()"
              class="net-btn px-5 py-2 bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] text-[var(--bg-main)] text-xs font-bold border-none cursor-pointer shadow-none active:scale-[0.97] disabled:opacity-40"
              style="border-radius: var(--r-button)"
            >
              {{ creating() ? 'Creando…' : 'Activar mesa' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class BeaconsPanelComponent {
  readonly beacons = input.required<readonly BeaconVm[]>();
  readonly loading = input(false);
  readonly error = input<string | null>(null);
  readonly creating = input(false);
  readonly isCreateOpen = input(false);
  readonly actionError = input<string | null>(null);
  readonly actingId = input<string | null>(null);
  readonly enrolledCourses = input<readonly string[]>([]);
  readonly evaluationOptions = input<readonly BeaconEvaluationOption[]>([]);

  readonly retry = output<void>();
  readonly openCreate = output<void>();
  readonly closeCreate = output<void>();
  readonly create = output<{ course_name: string; location_name: string; objective: string; max_collaborators: number; category: BeaconCategory; evaluation_code: string | null; evaluation_name: string | null; evaluation_date: string | null }>();
  readonly join = output<string>();
  readonly leave = output<string>();
  readonly cancel = output<string>();

  readonly beaconCategories = BEACON_CATEGORIES;
  readonly courseName = signal('');
  readonly locationName = signal('');
  readonly objective = signal('');
  readonly category = signal<BeaconCategory>('ESTUDIO');
  readonly maxCollaborators = signal(4);
  readonly evaluationCode = signal('');
  readonly validationError = signal<string | null>(null);

  constructor() {
    effect(() => {
      if (!this.isCreateOpen()) return;
      this.courseName.set('');
      this.locationName.set('');
      this.objective.set('');
      this.category.set('ESTUDIO');
      this.maxCollaborators.set(4);
      this.evaluationCode.set('');
      this.validationError.set(null);
    }, { allowSignalWrites: true });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isCreateOpen()) this.closeCreate.emit();
  }

  submitCreate(): void {
    const course = this.courseName().trim();
    const loc = this.locationName().trim();
    if (!course) {
      this.validationError.set('Selecciona o ingresa el curso para la mesa.');
      return;
    }
    if (!loc) {
      this.validationError.set('Indica la ubicación en el campus.');
      return;
    }
    const max = this.maxCollaborators();
    if (!Number.isFinite(max) || max < 2 || max > 10) {
      this.validationError.set('El aforo debe estar entre 2 y 10 personas.');
      return;
    }
    this.validationError.set(null);
    const evaluation = this.evaluationOptions().find((option) => option.code === this.evaluationCode()) ?? null;
    this.create.emit({
      course_name: course,
      location_name: loc,
      objective: this.objective().trim(),
      max_collaborators: max,
      category: this.category(),
      evaluation_code: evaluation?.code ?? null,
      evaluation_name: evaluation?.name ?? null,
      evaluation_date: evaluation?.date ?? null,
    });
  }

  asBeaconCategory(value: string): BeaconCategory {
    return BEACON_CATEGORIES.find((c) => c.id === value)?.id ?? 'ESTUDIO';
  }

  categoryLabel(category: string): string {
    return BEACON_CATEGORY_LABELS[category] ?? category;
  }
}
