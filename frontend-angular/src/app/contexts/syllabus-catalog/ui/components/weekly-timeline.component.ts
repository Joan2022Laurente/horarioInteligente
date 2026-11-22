import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WeeklyUnitVm } from '../../application/view-models/syllabus.view-model';

/** Dumb: cronograma semanal del sílabo oficial. */
@Component({
  selector: 'app-catalog-weekly-timeline',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (units().length > 0) {
      <section class="pt-16 sm:pt-20 space-y-6">
        <div class="flex items-baseline justify-between gap-4 pb-2">
          <h2 class="text-xl sm:text-2xl font-black text-white tracking-tight">Cronograma de clases</h2>
          @if (currentWeek() > 0) {
            <div class="text-xs text-neutral-400">En curso: <span class="font-bold text-white">Semana {{ currentWeek() }}</span></div>
          }
        </div>
        <div class="divide-y divide-white/[0.08] border-t border-b border-white/[0.08]">
          @for (unit of units(); track unit.week) {
            <div [id]="unit.isCurrent ? 'syllabus-current-week' : null" class="py-5 px-3 sm:px-4 transition-colors"
                 [ngClass]="unit.hasEvaluation
                   ? 'bg-[var(--utopik-platinum)] text-black'
                   : (unit.isCurrent ? 'bg-[var(--utopik-carbon-black)] text-white' : 'hover:bg-white/[0.02] text-white')">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
                <div class="flex items-center gap-3">
                  <span class="text-xs w-5 tabular-nums" [class.font-bold]="unit.isCurrent || unit.hasEvaluation">{{ pad(unit.week) }}</span>
                  <span class="h-2 w-2 r-control-xs shrink-0"
                        [ngClass]="unit.hasEvaluation ? 'bg-black' : (unit.isCurrent ? 'bg-[var(--utopik-green-yellow)]' : 'bg-neutral-600')"></span>
                  <span class="text-base tracking-tight font-bold">Semana {{ unit.week }}</span>
                  @if (unit.isCurrent) {
                    <span class="inline-flex items-center r-control-xs px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider"
                          [ngClass]="unit.hasEvaluation ? 'bg-black text-[var(--utopik-green-yellow)]' : 'bg-[var(--utopik-green-yellow)] text-black'">En Curso</span>
                  }
                  <span class="text-[10px] uppercase px-2 py-0.5 r-control-xs font-semibold"
                        [ngClass]="unit.hasEvaluation ? 'bg-black/10 text-neutral-800' : 'bg-white/5 text-neutral-400'">{{ unit.unitLabel }}</span>
                </div>
                @if (unit.evaluationLabel) {
                  <span class="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 r-control-md bg-black text-[var(--utopik-green-yellow)]">
                    Evaluación: {{ unit.evaluationLabel }}
                  </span>
                }
              </div>
              <div class="pl-8 sm:pl-10 space-y-1.5 pt-1">
                @for (topic of unit.topics; track topic) {
                  <div class="flex items-start gap-2 text-xs leading-relaxed"
                       [ngClass]="unit.hasEvaluation ? 'text-neutral-900 font-medium' : (unit.isCurrent ? 'text-neutral-200' : 'text-neutral-300')">
                    <span [ngClass]="unit.hasEvaluation ? 'text-neutral-600' : (unit.isCurrent ? 'text-[var(--utopik-green-yellow)]' : 'text-neutral-500')">•</span>
                    <span>{{ topic }}</span>
                  </div>
                }
                @for (activity of unit.activities; track activity) {
                  <div class="pt-2 text-xs flex items-start gap-2"
                       [ngClass]="unit.hasEvaluation ? 'text-neutral-800' : 'text-neutral-400'">
                    <span class="text-[10px] uppercase shrink-0 font-bold">Actividad:</span>
                    <span class="leading-relaxed">{{ activity }}</span>
                  </div>
                }
              </div>
            </div>
          }
        </div>
      </section>
    }
  `,
})
export class WeeklyTimelineComponent {
  readonly units = input.required<readonly WeeklyUnitVm[]>();
  readonly currentWeek = input(0);

  pad(value: number): string {
    return String(value).padStart(2, '0');
  }
}
