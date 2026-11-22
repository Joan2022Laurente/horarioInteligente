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
        <div class="flex items-baseline justify-between gap-4 pb-2">
          <h2 class="text-xl sm:text-2xl font-black text-white tracking-tight">Sistema de evaluación</h2>
          <span class="text-xs text-neutral-500 hidden sm:inline-block">Pesos oficiales del sílabo</span>
        </div>
        <div class="divide-y divide-white/[0.08] border-t border-b border-white/[0.08]">
          @for (evaluation of evaluations(); track evaluation.code + evaluation.week) {
            <div class="py-4 px-2 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors">
              <div class="flex items-center gap-3 min-w-[200px] shrink-0">
                <span class="h-2 w-2 r-control-xs bg-[var(--utopik-green-yellow)] shrink-0"></span>
                <span class="text-base font-bold text-white tracking-tight">{{ evaluation.code }}</span>
                @if (evaluation.modalityLabel) {
                  <span class="text-[10px] uppercase px-2 py-0.5 r-control-xs bg-white/5 text-neutral-400 font-semibold">{{ evaluation.modalityLabel }}</span>
                }
              </div>
              <div class="flex-1 min-w-0 md:px-6">
                <p class="text-sm text-neutral-300 leading-relaxed truncate" [title]="evaluation.description">{{ evaluation.description }}</p>
              </div>
              <div class="w-28 shrink-0 text-xs text-neutral-400">Semana {{ evaluation.week }}</div>
              <div class="w-20 shrink-0 text-left md:text-right text-base font-bold text-[var(--utopik-green-yellow)] tabular-nums">{{ evaluation.weightLabel }}</div>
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
