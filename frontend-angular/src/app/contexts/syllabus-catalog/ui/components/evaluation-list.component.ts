import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { EvaluationVm } from '../../application/view-models/syllabus.view-model';

/** Dumb: sistema de evaluación con pesos oficiales. */
@Component({
  selector: 'app-catalog-evaluation-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (evaluations().length > 0) {
      <section class="pt-12 sm:pt-16 space-y-6">
        <div class="studio-panel-head pb-3 border-b border-[var(--border-subtle)]">
          <h2 class="inline-flex items-center gap-2.5 text-lg sm:text-xl font-bold text-[var(--utopik-platinum)] tracking-tight">
            <span class="studio-dot"></span>
            <span>Sistema de evaluación</span>
          </h2>
          <span class="studio-meta hidden sm:inline-block">{{ evaluations().length }} evaluaciones · Pesos oficiales</span>
        </div>
        <div class="divide-y divide-[var(--border-subtle)] border-b border-[var(--border-subtle)]">
          @for (evaluation of evaluations(); track evaluation.code + evaluation.week) {
            <div class="py-4 px-2 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[var(--surface-card-hover)] transition-colors">
              <div class="flex items-center gap-3 min-w-[200px] shrink-0">
                <span class="h-2 w-2 circle bg-[var(--accent-lime)] shrink-0"></span>
                <span class="text-base font-bold text-[var(--foreground)] tracking-[-0.03em]">{{ evaluation.code }}</span>
                @if (evaluation.modalityLabel) {
                  <span class="px-3 py-1 rounded-[var(--r-badge)] border-none bg-[var(--surface-subtle)] text-[var(--text-muted)] text-[11px] font-semibold">{{ evaluation.modalityLabel }}</span>
                }
              </div>
              <div class="flex-1 min-w-0 md:px-6">
                <p class="text-sm text-[var(--text-muted)] leading-relaxed truncate" [title]="evaluation.description">{{ evaluation.description }}</p>
              </div>
              <div class="w-28 shrink-0 text-xs font-mono text-[var(--text-muted)]">Semana {{ evaluation.week }}</div>
              <div class="w-20 shrink-0 text-left md:text-right text-base font-mono font-bold text-[var(--accent-lime)] tabular-nums">{{ evaluation.weightLabel }}</div>
            </div>
          }
        </div>
      </section>
    }
  `,
})
export class EvaluationListComponent {
  readonly evaluations = input.required<readonly EvaluationVm[]>();
}
