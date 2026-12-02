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
        <div class="studio-panel-head pb-3 border-b border-[var(--border-subtle)]">
          <h2 class="inline-flex items-center gap-2.5 text-lg sm:text-xl font-bold text-[var(--utopik-platinum)] tracking-tight">
            <span class="studio-dot studio-dot-platinum"></span>
            <span>Cronograma de clases</span>
          </h2>
          @if (currentWeek() > 0) {
            <span class="studio-meta">En curso: Semana {{ currentWeek() }}</span>
          }
        </div>
        <div class="divide-y divide-[var(--border-subtle)] border-b border-[var(--border-subtle)]">
          @for (unit of units(); track unit.week) {
            <div [id]="unit.isCurrent ? 'syllabus-current-week' : null" class="py-5 px-3 sm:px-4 transition-colors text-[var(--foreground)]"
                 [ngClass]="unit.hasEvaluation
                   ? 'bg-[var(--surface-subtle)]'
                   : (unit.isCurrent ? 'bg-[var(--utopik-carbon-black)]' : 'hover:bg-[var(--surface-card-hover)]')">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
                <div class="flex items-center gap-3">
                  <span class="text-xs font-mono w-5 tabular-nums text-[var(--text-muted)]" [class.font-bold]="unit.isCurrent || unit.hasEvaluation">{{ pad(unit.week) }}</span>
                  <span class="h-2 w-2 circle shrink-0"
                        [ngClass]="unit.hasEvaluation || unit.isCurrent ? 'bg-[var(--accent-lime)]' : 'bg-[var(--text-dim)]'"></span>
                  <span class="text-base tracking-[-0.03em] font-bold">Semana {{ unit.week }}</span>
                  @if (unit.isCurrent) {
                    <span class="inline-flex items-center rounded-[var(--r-badge)] border-none px-3 py-1 text-[11px] font-semibold bg-[var(--accent-lime)]/10 text-[var(--accent-lime)]">En Curso</span>
                  }
                  <span class="text-[11px] uppercase px-3 py-1 rounded-[var(--r-badge)] border-none font-semibold bg-[var(--surface-subtle)] text-[var(--text-muted)]">{{ unit.unitLabel }}</span>
                </div>
                @if (unit.evaluationLabel) {
                  <span class="self-start sm:self-auto inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1 rounded-[var(--r-badge)] border-none bg-[var(--accent-lime)]/10 text-[var(--accent-lime)]">
                    Evaluación: {{ unit.evaluationLabel }}
                  </span>
                }
              </div>
              <div class="pl-8 sm:pl-10 space-y-1.5 pt-1">
                @for (topic of unit.topics; track topic) {
                  <div class="flex items-start gap-2 text-xs leading-relaxed text-[var(--text-muted)]">
                    <span class="text-[var(--accent-lime)]">•</span>
                    <span>{{ topic }}</span>
                  </div>
                }
                @for (activity of unit.activities; track activity) {
                  <div class="pt-2 text-xs flex items-start gap-2 text-[var(--text-muted)]">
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
