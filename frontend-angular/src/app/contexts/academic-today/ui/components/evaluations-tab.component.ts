import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { EvaluationVm } from '../../application/view-models/tabs.view-model';
import { TODAY_STYLES } from '../today.styles';

/** Dumb: evaluaciones y ponderaciones por curso. */
@Component({
  selector: 'app-today-evaluations-tab',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [TODAY_STYLES],
  template: `
    <div>
      <div class="studio-panel-head mb-3 pb-2.5 border-b border-[var(--border-subtle)]">
        <span class="studio-section-label"><span class="studio-dot"></span>Evaluaciones del sílabo</span>
        <span class="studio-meta">Semana {{ week() }} · {{ evaluations().length }}</span>
      </div>
      @if (evaluations().length === 0) {
        <div class="card p-8 text-center text-sm text-[var(--text-muted)] space-y-2">
          <p class="font-bold text-[var(--utopik-platinum)]">No hay evaluaciones registradas</p>
          <p class="text-xs">Revisa los sílabos de tus cursos para conocer las fechas de evaluación.</p>
        </div>
      } @else {
        <ul class="list">
          @for (item of evaluations(); track item.id) {
            <li class="card">
              <div class="row">
                <div>
                  <span class="code">{{ item.courseCode }}</span>
                  <h3 style="margin-bottom: 0;">
                    {{ item.title }}
                    @if (item.isCurrentWeek) { <span class="chip on ml-1.5 text-[10px]">Esta semana</span> }
                  </h3>
                </div>
                <span class="w tn">{{ item.weight }}</span>
              </div>
              @if (item.topics) { <p class="topics">{{ item.topics }}</p> }
              <div class="flex items-center gap-2 mt-3 pt-3 border-t border-[var(--border-subtle)]">
                <button (click)="openSyllabus.emit(item.courseName)" class="chip cursor-pointer hover:text-white" title="Ver sílabo completo">
                  <lucide-icon name="book-open" class="i mr-1 text-[var(--accent-lime)]"></lucide-icon>Sílabo
                </button>
                <button (click)="askAi.emit(item.askPrompt)" class="chip cursor-pointer hover:text-white ml-auto" title="Consultar al Copiloto IA">
                  <lucide-icon name="sparkles" class="i mr-1 text-[var(--accent-orange)]"></lucide-icon>Consultar Copiloto
                </button>
              </div>
            </li>
          }
        </ul>
      }
    </div>
  `,
})
export class EvaluationsTabComponent {
  readonly evaluations = input.required<readonly EvaluationVm[]>();
  readonly week = input.required<number>();

  readonly openSyllabus = output<string>();
  readonly askAi = output<string>();
}
