import { Injectable, Injector, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { CLOCK } from '../../../../kernel/index';
import { EMPTY_TODAY_SNAPSHOT, TodayClass, TodaySnapshot } from '../../domain/entities/today-class.entity';
import { TodayEvaluation } from '../../domain/entities/today-evaluation.entity';
import { TodayRubric, TodayTask } from '../../domain/entities/today-task.entity';
import { TaskFilter, TodayTab } from '../../domain/ports/today-preferences.port';

export interface ActiveRubric {
  readonly rubric: TodayRubric;
  readonly taskTitle: string;
  readonly courseName: string;
}

/** Estado primario de la vista Hoy. Una sola fuente de verdad, escrita sólo aquí. */
@Injectable()
export class TodayStore {
  private readonly clock = inject(CLOCK);
  private readonly injector = inject(Injector);

  /** Único reloj compartido: un tick por segundo, sin temporizadores en componentes. */
  readonly now = toSignal(this.clock.ticks$('second'), {
    initialValue: this.clock.now(),
    injector: this.injector,
  });

  readonly snapshot = signal<TodaySnapshot>(EMPTY_TODAY_SNAPSHOT);
  readonly tasks = signal<readonly TodayTask[]>([]);
  readonly evaluations = signal<readonly TodayEvaluation[]>([]);

  readonly activeTab = signal<TodayTab>('todayClasses');
  readonly taskFilter = signal<TaskFilter>('all');
  readonly expandedTaskIds = signal<Readonly<Record<string, boolean>>>({});
  readonly manualLoading = signal(false);
  readonly initialized = signal(false);

  readonly selectedClass = signal<TodayClass | null>(null);
  readonly activeRubric = signal<ActiveRubric | null>(null);
  readonly selectedTaskForInstructions = signal<TodayTask | null>(null);
  readonly selectedCourseForSyllabus = signal<string | null>(null);

  setSnapshot(snapshot: TodaySnapshot): void {
    this.snapshot.set(snapshot);
  }

  setTasks(tasks: readonly TodayTask[]): void {
    this.tasks.set(tasks);
  }

  setEvaluations(evaluations: readonly TodayEvaluation[]): void {
    this.evaluations.set(evaluations);
  }

  setActiveTab(tab: TodayTab): void {
    this.activeTab.set(tab);
  }

  setTaskFilter(filter: TaskFilter): void {
    this.taskFilter.set(filter);
  }

  toggleExpanded(taskId: string): void {
    this.expandedTaskIds.update((ids) => ({ ...ids, [taskId]: !ids[taskId] }));
  }

  setManualLoading(value: boolean): void {
    this.manualLoading.set(value);
  }

  markInitialized(): void {
    this.initialized.set(true);
  }

  selectClass(event: TodayClass | null): void {
    this.selectedClass.set(event);
  }

  openRubric(value: ActiveRubric | null): void {
    this.activeRubric.set(value);
  }

  openInstructions(task: TodayTask | null): void {
    this.selectedTaskForInstructions.set(task);
  }

  selectCourseForSyllabus(courseName: string | null): void {
    this.selectedCourseForSyllabus.set(courseName);
  }
}
