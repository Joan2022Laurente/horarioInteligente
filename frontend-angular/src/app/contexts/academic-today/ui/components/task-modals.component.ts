import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { ActiveRubric } from '../../application/stores/today.store';
import { TodayTask } from '../../domain/entities/today-task.entity';

/** Dumb: rúbrica oficial e indicaciones oficiales de una tarea. */
@Component({
  selector: 'app-today-task-modals',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (rubric()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md" (click)="closeRubric.emit()">
        <div class="relative flex flex-col w-full max-w-3xl max-h-[85vh] r-overlay bg-[var(--surface-card)] border border-[var(--border-medium)] text-[var(--utopik-platinum)] overflow-hidden" (click)="$event.stopPropagation()">
          <div class="bg-[var(--utopik-carbon-black)] border-b border-[var(--border-subtle)] px-6 py-4 flex items-center justify-between">
            <div>
              <h3 class="text-base font-bold text-white">{{ rubric()!.taskTitle }}</h3>
              <p class="text-xs text-neutral-400">{{ rubric()!.courseName }} · Rúbrica Oficial (Total: {{ rubric()!.rubric.totalPoints }} pts)</p>
            </div>
            <button (click)="closeRubric.emit()" aria-label="Cerrar rúbrica"
                    class="flex h-8 w-8 items-center justify-center r-control-md bg-white/5 text-neutral-400 hover:bg-white/10 hover:text-white transition cursor-pointer shrink-0">
              <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
            </button>
          </div>
          <div class="flex-1 overflow-y-auto p-6 space-y-4">
            @for (criterion of rubric()!.rubric.criteria; track criterion.id) {
              <div class="p-4 r-card bg-[var(--surface-input)] border border-[var(--border-subtle)] space-y-2">
                <div class="flex justify-between items-center">
                  <h4 class="text-sm font-bold text-white">{{ criterion.title }}</h4>
                  <span class="text-xs font-bold text-[var(--utopik-green-yellow)]">Max: {{ criterion.maxPoints }} pts</span>
                </div>
                <p class="text-xs text-neutral-400">{{ criterion.description }}</p>
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                  @for (level of criterion.levels; track level.name) {
                    <div class="p-2.5 r-panel bg-[var(--surface-card)] border border-[var(--border-subtle)] space-y-1">
                      <div class="flex justify-between text-[11px] font-bold">
                        <span class="text-neutral-200">{{ level.name }}</span>
                        <span class="text-[var(--utopik-green-yellow)]">{{ level.points }} pts</span>
                      </div>
                      <p class="text-[10px] text-neutral-400 leading-snug">{{ level.description }}</p>
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        </div>
      </div>
    }

    @if (instructions()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md" (click)="closeInstructions.emit()">
        <div class="relative flex flex-col w-full max-w-2xl max-h-[85vh] r-overlay bg-[var(--surface-card)] border border-[var(--border-medium)] text-[var(--utopik-platinum)] overflow-hidden" (click)="$event.stopPropagation()">
          <div class="bg-[var(--utopik-carbon-black)] border-b border-[var(--border-subtle)] px-6 py-4 flex items-center justify-between">
            <div>
              <h3 class="text-base font-bold text-white">{{ instructions()!.title }}</h3>
              <p class="text-xs text-neutral-400">{{ instructions()!.courseName }} · Semana {{ instructions()!.week }}</p>
            </div>
            <button (click)="closeInstructions.emit()" aria-label="Cerrar indicaciones"
                    class="flex h-8 w-8 items-center justify-center r-control-md bg-white/5 text-neutral-400 hover:bg-white/10 hover:text-white transition cursor-pointer shrink-0">
              <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
            </button>
          </div>
          <div class="flex-1 overflow-y-auto p-6 space-y-4 utp-instructions-content" [innerHTML]="instructions()!.instructionsHtml">
          </div>
        </div>
      </div>
    }
  `,
})
export class TaskModalsComponent {
  readonly rubric = input<ActiveRubric | null>(null);
  readonly instructions = input<TodayTask | null>(null);

  readonly closeRubric = output<void>();
  readonly closeInstructions = output<void>();
}
