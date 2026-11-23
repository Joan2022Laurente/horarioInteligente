import { Injectable, inject } from '@angular/core';
import { Observable, of, switchMap } from 'rxjs';
import { TaskService } from '@data/services/task.service';
import { TodayTask } from '../../domain/entities/today-task.entity';
import { TaskReaderPort } from '../../domain/ports/task-reader.port';
import { toFallbackTask, toTodayTask } from '../mappers/today.mapper';

/** Adaptador del puerto de tareas sobre el TaskService existente. */
@Injectable()
export class HttpTaskReader implements TaskReaderPort {
  private readonly taskService = inject(TaskService);

  load(week: number, _enrolledKeys: ReadonlySet<string>): Observable<TodayTask[]> {
    if (week <= 0) return of([]);
    return this.taskService.getActivitiesByWeek(week).pipe(
      switchMap((response) => {
        if (response.success && response.data && response.data.length > 0) {
          return of(this.deduplicate(response.data.map((item) => toTodayTask(item, week))));
        }
        // Read model local /tasks. Sin datos institucionales se devuelve lista vacía
        // explícita: nunca se simulan entregables.
        return this.taskService.getTasks().pipe(
          switchMap((fallback) =>
            of(
              fallback.success && fallback.data && fallback.data.length > 0
                ? this.deduplicate(fallback.data.map((item) => toFallbackTask(item, week)))
                : [],
            ),
          ),
        );
      }),
    );
  }

  /** Dedup por id y por título+curso (la API puede repetir el ítem con distinto id). */
  private deduplicate(tasks: TodayTask[]): TodayTask[] {
    const seenIds = new Set<string>();
    const seenTitles = new Set<string>();
    return tasks.filter((task) => {
      const titleKey = `${task.courseName}||${task.title}`;
      if (seenIds.has(task.id) || seenTitles.has(titleKey)) return false;
      seenIds.add(task.id);
      seenTitles.add(titleKey);
      return true;
    });
  }
}
