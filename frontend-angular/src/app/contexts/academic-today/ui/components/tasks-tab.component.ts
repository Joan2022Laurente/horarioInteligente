import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { TaskCounts, TaskVm } from '../../application/view-models/tabs.view-model';
import { TaskFilter } from '../../domain/ports/today-preferences.port';
import { TODAY_STYLES } from '../today.styles';

/** Dumb: entregas con badges de urgencia; emite intenciones, no llama a servicios. */
@Component({
  selector: 'app-today-tasks-tab',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [TODAY_STYLES],
  template: `
    <div class="space-y-3">
      <div class="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        <button (click)="filterChange.emit('all')" class="chip cursor-pointer transition text-xs"
                [class.on]="activeFilter() === 'all'" [class.font-bold]="activeFilter() === 'all'">
          Todas ({{ counts().all }})
        </button>
        <button (click)="filterChange.emit('homework')" class="chip cursor-pointer transition text-xs"
                [class.on]="activeFilter() === 'homework'" [class.font-bold]="activeFilter() === 'homework'">
          Tareas ({{ counts().homework }})
        </button>
        <button (click)="filterChange.emit('forum')" class="chip cursor-pointer transition text-xs"
                [class.on]="activeFilter() === 'forum'" [class.font-bold]="activeFilter() === 'forum'">
          Foros ({{ counts().forum }})
        </button>
        <button (click)="filterChange.emit('graded')" class="chip cursor-pointer transition text-xs"
                [class.nx]="activeFilter() === 'graded'" [class.font-bold]="activeFilter() === 'graded'">
          Calificadas ({{ counts().graded }})
        </button>
      </div>

      @if (tasks().length === 0) {
        <div class="card p-8 text-center text-sm text-[var(--text-muted)] space-y-2">
          <p class="font-bold text-[var(--utopik-platinum)]">Sin tareas en este filtro</p>
          <p class="text-xs">No tienes entregables pendientes en esta categoría para la semana.</p>
        </div>
      } @else {
        <ul class="task-grid">
          @for (item of tasks(); track item.id) {
            <li class="card flex flex-col justify-between transition-colors">
              <div>
                <div class="flex items-center justify-between gap-2 mb-2.5">
                  <div class="flex items-center gap-2 min-w-0">
                    @if (item.urgencyCode !== 'none' && item.urgencyLabel && item.urgencyLabel !== '—') {
                      <span [class]="'urg-badge ' + item.urgencyCode">{{ item.urgencyLabel }}</span>
                    }
                    <span class="text-[11.5px] font-medium text-[var(--text-muted)] truncate">
                      Semana {{ item.week }}
                    </span>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    @if (item.delivered) {
                      <span class="chip on text-[10.5px]">
                        <lucide-icon name="check" class="i text-[var(--accent-lime)]"></lucide-icon>
                        <span>Entregado</span>
                      </span>
                    }
                    <span class="chip text-[10.5px]">{{ item.activityLabel }}</span>
                  </div>
                </div>

                <h3 class="text-[15px] font-bold text-[var(--foreground)] tracking-tight leading-snug line-clamp-2 mb-2">{{ item.title }}</h3>

                <div class="facts">
                  <span><lucide-icon name="file-text" class="i"></lucide-icon>{{ item.courseLabel }}</span>
                  @if (item.evaluationChip) {
                    <span class="chip nx text-[10.5px]">{{ item.evaluationChip }}</span>
                  }
                </div>
              </div>

              <div>
                <div class="flex items-center gap-1.5 mt-3 pt-2.5 border-t border-[var(--border-subtle)]">
                  @if (item.hasInstructions) {
                    <button (click)="openInstructions.emit(item.id)" class="chip cursor-pointer hover:text-white text-xs" title="Ver indicaciones oficiales">
                      <lucide-icon name="file-text" class="i mr-1"></lucide-icon><span>Indicaciones</span>
                    </button>
                  }
                  @if (item.hasRubric) {
                    <button (click)="openRubric.emit(item.id)" class="chip cursor-pointer hover:text-white text-xs" title="Ver rúbrica de calificación">
                      <lucide-icon name="award" class="i mr-1"></lucide-icon><span>Rúbrica</span>
                    </button>
                  }
                  <button (click)="askAi.emit(item.askPrompt)" class="chip cursor-pointer hover:text-white ml-auto text-[var(--accent-orange)] text-xs" title="Consultar al Copiloto IA">
                    <lucide-icon name="sparkles" class="i mr-1"></lucide-icon><span>Copiloto</span>
                  </button>
                  <button (click)="toggleExpanded.emit(item.id)" class="chip cursor-pointer hover:text-white" title="Ver contexto del sílabo">
                    <lucide-icon [name]="item.expanded ? 'chevron-up' : 'chevron-down'" class="i"></lucide-icon>
                  </button>
                </div>

                @if (item.expanded) {
                  <div class="topics">
                    <div class="flex items-center gap-1.5 font-semibold text-[var(--foreground)] mb-1">
                      <lucide-icon name="book-open" class="i text-[var(--accent-lime)]"></lucide-icon>
                      <span>Contexto del Sílabo</span>
                    </div>
                    <p class="text-xs text-[var(--text-muted)]">{{ item.unitTitle }}</p>
                    @if (item.topic) {
                      <p class="text-xs text-[var(--foreground)] mt-1">Tema: {{ item.topic }}</p>
                    }
                  </div>
                }
              </div>
            </li>
          }
        </ul>
      }
    </div>
  `,
})
export class TasksTabComponent {
  readonly tasks = input.required<readonly TaskVm[]>();
  readonly counts = input.required<TaskCounts>();
  readonly activeFilter = input.required<TaskFilter>();

  readonly filterChange = output<TaskFilter>();
  readonly askAi = output<string>();
  readonly openRubric = output<string>();
  readonly openInstructions = output<string>();
  readonly toggleExpanded = output<string>();
}
