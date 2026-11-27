import { ChangeDetectionStrategy, Component, HostListener, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { BeaconVm } from '../../application/view-models/match.view-model';
import { NETWORKING_STYLES } from '../networking.styles';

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
      <div class="flex flex-wrap items-center justify-between gap-3 bg-[var(--surface-card)] border border-[var(--border-subtle)] p-4 sm:p-5" style="border-radius: var(--r-card)">
        <div>
          <h3 class="text-sm sm:text-base font-extrabold text-white">Mesas de Estudio Activas</h3>
          <p class="text-xs text-[var(--text-muted)] mt-0.5">
            Encuentra grupos estudiando hoy en tu sede o convoca una mesa en minutos.
          </p>
        </div>
        <button
          type="button"
          (click)="openCreate.emit()"
          class="net-btn px-4 py-2.5 bg-[var(--accent-lime)] hover:bg-[#c8f76e] text-black text-xs font-extrabold border-none cursor-pointer inline-flex items-center gap-1.5"
          style="border-radius: var(--r-control-md)"
        >
          <lucide-icon name="plus" class="h-3.5 w-3.5"></lucide-icon>
          <span>Crear mesa</span>
        </button>
      </div>

      @if (loading()) {
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          @for (item of [1, 2]; track item) {
            <div class="h-40 bg-[var(--surface-card)] border border-[var(--border-subtle)] p-5 animate-pulse" style="border-radius: var(--r-card)"></div>
          }
        </div>
      } @else if (error()) {
        <div class="bg-[var(--surface-card)] border border-[var(--border-subtle)] p-8 text-center space-y-3" style="border-radius: var(--r-card)">
          <p class="text-sm font-bold text-white">No se pudieron cargar las mesas de estudio</p>
          <p class="text-xs text-[var(--text-muted)]">{{ error() }}</p>
          <button
            type="button"
            (click)="retry.emit()"
            class="net-btn px-4 py-2 bg-white/10 text-white text-xs font-bold border border-[var(--border-subtle)] cursor-pointer inline-flex items-center gap-1.5"
            style="border-radius: var(--r-control-md)"
          >
            <lucide-icon name="refresh-cw" class="h-3.5 w-3.5"></lucide-icon>
            <span>Reintentar</span>
          </button>
        </div>
      } @else if (beacons().length === 0) {
        <div class="bg-[var(--surface-card)] border border-[var(--border-subtle)] p-10 text-center space-y-3" style="border-radius: var(--r-card)">
          <div class="h-11 w-11 mx-auto bg-[var(--surface-input)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent-lime)]" style="border-radius: var(--r-control-lg)">
            <lucide-icon name="map-pin" class="h-5 w-5"></lucide-icon>
          </div>
          <h4 class="text-sm font-bold text-white">Sin mesas activas en este momento</h4>
          <p class="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
            Sé el primero en abrir una mesa de estudio para tu próximo examen o trabajo grupal.
          </p>
          <button
            type="button"
            (click)="openCreate.emit()"
            class="net-btn px-4 py-2 bg-[var(--accent-lime)] text-black text-xs font-extrabold border-none cursor-pointer inline-flex items-center gap-1.5"
            style="border-radius: var(--r-control-md)"
          >
            <lucide-icon name="plus" class="h-3.5 w-3.5"></lucide-icon>
            <span>Convocar mesa</span>
          </button>
        </div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          @for (beacon of beacons(); track beacon.id) {
            <article class="bg-[var(--surface-card)] border border-[var(--border-subtle)] p-4 sm:p-5 flex flex-col justify-between space-y-4" style="border-radius: var(--r-card)">
              <div class="space-y-3">
                <div class="flex items-start justify-between gap-2">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <div class="h-9 w-9 circle bg-[var(--utopik-carbon-black)] border border-[var(--border-medium)] text-[var(--accent-lime)] text-xs font-black flex items-center justify-center shrink-0">
                      {{ beacon.hostAvatar }}
                    </div>
                    <div class="min-w-0">
                      <p class="text-xs font-bold text-white truncate">{{ beacon.hostName }}</p>
                      <p class="text-[11px] text-[var(--text-muted)] truncate">{{ beacon.campus }}</p>
                    </div>
                  </div>

                  <span
                    class="px-2 py-0.5 text-[10px] font-extrabold shrink-0"
                    style="border-radius: var(--r-control-xs)"
                    [ngClass]="beacon.isFull
                      ? 'bg-neutral-800 text-neutral-300 border border-white/10'
                      : 'bg-[var(--accent-lime)]/15 text-[var(--accent-lime)] border border-[var(--accent-lime)]/25'"
                  >
                    {{ beacon.currentCollaborators }}/{{ beacon.maxCollaborators }} cupos
                  </span>
                </div>

                <div>
                  <h4 class="text-sm font-extrabold text-white leading-snug">{{ beacon.courseName }}</h4>
                  <p class="text-xs text-neutral-300 mt-1 leading-relaxed">{{ beacon.objective }}</p>
                </div>

                <p class="text-[11px] text-[var(--text-muted)] flex items-center gap-1.5">
                  <lucide-icon name="map-pin" class="h-3.5 w-3.5 text-[var(--accent-lime)] shrink-0"></lucide-icon>
                  <span class="truncate">{{ beacon.locationName }}</span>
                </p>
              </div>

              <div class="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-end gap-2">
                @if (beacon.isHost) {
                  <button
                    type="button"
                    (click)="cancel.emit(beacon.id)"
                    class="net-btn px-3.5 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/25 text-xs font-bold cursor-pointer"
                    style="border-radius: var(--r-control-md)"
                  >
                    Cancelar mesa
                  </button>
                } @else if (isJoined(beacon.id)) {
                  <button
                    type="button"
                    (click)="leave.emit(beacon.id)"
                    class="net-btn w-full sm:w-auto px-4 py-2 bg-white/10 hover:bg-white/15 text-white border border-[var(--border-subtle)] text-xs font-bold cursor-pointer"
                    style="border-radius: var(--r-control-md)"
                  >
                    Salir de la mesa
                  </button>
                } @else {
                  <button
                    type="button"
                    [disabled]="beacon.isFull"
                    (click)="join.emit(beacon.id)"
                    class="net-btn w-full sm:w-auto px-4 py-2 bg-[var(--accent-lime)] hover:bg-[#c8f76e] text-black text-xs font-extrabold border-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    style="border-radius: var(--r-control-md)"
                  >
                    {{ beacon.isFull ? 'Mesa llena' : 'Unirme ahora' }}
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
        class="net-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm"
        (click)="closeCreate.emit()"
        role="dialog"
        aria-modal="true"
      >
        <div
          class="net-modal w-full max-w-md bg-[var(--surface-card)] border border-[var(--border-subtle)] p-5 sm:p-6 space-y-4 shadow-2xl text-left"
          style="border-radius: var(--r-card)"
          (click)="$event.stopPropagation()"
        >
          <div class="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div>
              <h3 class="text-base font-extrabold text-white">Crear Mesa de Estudio</h3>
              <p class="text-[11px] text-[var(--text-muted)] mt-0.5">Activa durante 3 horas para estudiantes de tu sede</p>
            </div>
            <button
              type="button"
              (click)="closeCreate.emit()"
              aria-label="Cerrar modal"
              class="net-btn h-8 w-8 bg-white/5 text-[var(--text-muted)] border border-[var(--border-subtle)] flex items-center justify-center cursor-pointer"
              style="border-radius: var(--r-control-md)"
            >
              <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
            </button>
          </div>

          <div class="space-y-3">
            <label class="block space-y-1.5 text-xs font-semibold text-neutral-300">
              <span>Curso / Tema <span class="text-rose-400">*</span></span>
              @if (enrolledCourses().length > 0) {
                <select
                  #courseSelect
                  [value]="courseName()"
                  (change)="courseName.set(courseSelect.value); validationError.set(null)"
                  class="net-input w-full bg-[var(--surface-input)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-white outline-none"
                  style="border-radius: var(--r-control-md)"
                >
                  <option value="" class="bg-[#121215]">Selecciona un curso matriculado…</option>
                  @for (c of enrolledCourses(); track c) {
                    <option [value]="c" class="bg-[#121215]">{{ c }}</option>
                  }
                </select>
              } @else {
                <input
                  #courseInput
                  type="text"
                  [value]="courseName()"
                  (input)="courseName.set(courseInput.value); validationError.set(null)"
                  placeholder="Ej. Servicios Cloud o Cálculo II"
                  class="net-input w-full bg-[var(--surface-input)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-white outline-none"
                  style="border-radius: var(--r-control-md)"
                />
              }
            </label>

            <label class="block space-y-1.5 text-xs font-semibold text-neutral-300">
              <span>Ubicación en campus <span class="text-rose-400">*</span></span>
              <input
                #locInput
                type="text"
                maxlength="100"
                [value]="locationName()"
                (input)="locationName.set(locInput.value); validationError.set(null)"
                placeholder="Ej. Biblioteca Piso 3 - Mesa 4"
                class="net-input w-full bg-[var(--surface-input)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-white outline-none"
                style="border-radius: var(--r-control-md)"
              />
            </label>

            <label class="block space-y-1.5 text-xs font-semibold text-neutral-300">
              <span>Objetivo</span>
              <input
                #objInput
                type="text"
                maxlength="140"
                [value]="objective()"
                (input)="objective.set(objInput.value)"
                placeholder="Ej. Repasar laboratorio calificado o avanzar proyecto"
                class="net-input w-full bg-[var(--surface-input)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-white outline-none"
                style="border-radius: var(--r-control-md)"
              />
            </label>

            <label class="block space-y-1.5 text-xs font-semibold text-neutral-300">
              <span>Aforo máximo (2 a 10 personas)</span>
              <input
                #maxInput
                type="number"
                min="2"
                max="10"
                [value]="maxCollaborators()"
                (input)="maxCollaborators.set(+maxInput.value || 4)"
                class="net-input w-full bg-[var(--surface-input)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-white outline-none"
                style="border-radius: var(--r-control-md)"
              />
            </label>

            @if (validationError()) {
              <p class="text-xs text-rose-400">{{ validationError() }}</p>
            }
          </div>

          <div class="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              (click)="closeCreate.emit()"
              class="net-btn px-4 py-2 bg-white/5 text-neutral-300 text-xs font-bold border border-[var(--border-subtle)] cursor-pointer"
              style="border-radius: var(--r-control-md)"
            >
              Cancelar
            </button>
            <button
              type="button"
              [disabled]="creating()"
              (click)="submitCreate()"
              class="net-btn px-5 py-2 bg-[var(--accent-lime)] text-black text-xs font-extrabold border-none cursor-pointer disabled:opacity-40"
              style="border-radius: var(--r-control-md)"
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
  readonly joinedIds = input<readonly string[]>([]);
  readonly enrolledCourses = input<readonly string[]>([]);

  readonly retry = output<void>();
  readonly openCreate = output<void>();
  readonly closeCreate = output<void>();
  readonly create = output<{ course_name: string; location_name: string; objective: string; max_collaborators: number }>();
  readonly join = output<string>();
  readonly leave = output<string>();
  readonly cancel = output<string>();

  readonly courseName = signal('');
  readonly locationName = signal('');
  readonly objective = signal('');
  readonly maxCollaborators = signal(4);
  readonly validationError = signal<string | null>(null);

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isCreateOpen()) this.closeCreate.emit();
  }

  isJoined(id: string): boolean {
    return this.joinedIds().includes(id);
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
    const max = Math.min(10, Math.max(2, this.maxCollaborators()));
    this.validationError.set(null);
    this.create.emit({
      course_name: course,
      location_name: loc,
      objective: this.objective().trim() || 'Sesión de estudio colaborativo',
      max_collaborators: max,
    });
  }
}
