import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

/** Dumb: navegación de semana y filtros. Sin semanas ni periodos quemados. */
@Component({
  selector: 'app-context-schedule-controls',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 text-white font-sans text-left">
      <div class="flex items-center gap-2">
        <div class="flex items-center bg-[var(--utopik-carbon-black)] r-control-md p-1">
          <button type="button" (click)="changeWeek(selectedWeek() - 1)" [disabled]="selectedWeek() <= 1"
                  aria-label="Semana anterior"
                  class="flex h-8 w-8 items-center justify-center r-control-md text-neutral-400 hover:text-white hover:bg-white/5 transition disabled:opacity-20 bg-transparent cursor-pointer">
            <lucide-icon name="chevron-left" class="h-4 w-4"></lucide-icon>
          </button>
          <div class="flex items-center gap-2 px-3">
            <lucide-icon name="calendar" class="h-4 w-4 text-[var(--utopik-green-yellow)]"></lucide-icon>
            <select [value]="selectedWeek()" (change)="onWeekSelect($event)" aria-label="Seleccionar semana académica"
                    class="bg-transparent text-xs font-bold text-white focus:outline-none cursor-pointer">
              @for (week of totalWeeksArray(); track week) {
                <option [value]="week" [selected]="week === selectedWeek()" class="bg-[var(--utopik-carbon-black)] text-white">
                  Semana {{ week }} {{ week === currentWeek() ? '(Actual)' : '' }}
                </option>
              }
            </select>
          </div>
          <button type="button" (click)="changeWeek(selectedWeek() + 1)" [disabled]="selectedWeek() >= totalWeeks()"
                  aria-label="Semana siguiente"
                  class="flex h-8 w-8 items-center justify-center r-control-md text-neutral-400 hover:text-white hover:bg-white/5 transition disabled:opacity-20 bg-transparent cursor-pointer">
            <lucide-icon name="chevron-right" class="h-4 w-4"></lucide-icon>
          </button>
        </div>
        @if (selectedWeek() === currentWeek() && currentWeek() > 0) {
          <span class="inline-flex items-center gap-1.5 r-control-md bg-[var(--utopik-green-yellow)]/15 text-[var(--utopik-green-yellow)] font-bold px-2.5 py-1 text-[11px] shadow-none">
            <span class="h-1.5 w-1.5 circle bg-[var(--utopik-green-yellow)] animate-pulse"></span>En curso
          </span>
        }
      </div>
      <div class="inline-flex items-center gap-1 bg-[var(--utopik-carbon-black)] nest-1 r-control-md overflow-x-auto no-scrollbar max-w-full text-xs">
        @for (option of modalities; track option.id) {
          <button type="button" (click)="modalityChange.emit(option.id)"
                  class="inline-flex items-center gap-1.5 whitespace-nowrap transition-all shadow-none shrink-0 cursor-pointer px-3.5 py-1.5 r-inner font-bold"
                  [class.bg-white]="selectedModality() === option.id"
                  [class.text-black]="selectedModality() === option.id"
                  [class.bg-transparent]="selectedModality() !== option.id"
                  [class.text-neutral-400]="selectedModality() !== option.id">
            {{ option.label }}
          </button>
        }
      </div>
    </div>
  `,
})
export class ContextScheduleControlsComponent {
  readonly currentWeek = input(0);
  readonly totalWeeks = input(0);
  readonly selectedWeek = input(0);
  readonly selectedModality = input('ALL');

  readonly weekChange = output<number>();
  readonly modalityChange = output<string>();

  readonly modalities = [
    { id: 'ALL', label: 'Todas' },
    { id: 'P', label: 'Presenciales' },
    { id: 'R', label: 'Zoom' },
    { id: 'VT', label: 'Virtuales' },
  ];

  readonly totalWeeksArray = computed(() =>
    this.totalWeeks() > 0 ? Array.from({ length: this.totalWeeks() }, (_, i) => i + 1) : [],
  );

  changeWeek(week: number): void {
    if (this.totalWeeks() <= 0) return;
    const target = Math.max(1, Math.min(this.totalWeeks(), week));
    if (target !== this.selectedWeek()) this.weekChange.emit(target);
  }

  onWeekSelect(event: Event): void {
    const week = Number((event.target as HTMLSelectElement).value);
    if (Number.isFinite(week)) this.weekChange.emit(week);
  }
}
