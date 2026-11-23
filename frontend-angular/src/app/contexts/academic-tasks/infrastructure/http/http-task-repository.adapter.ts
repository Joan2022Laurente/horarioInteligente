import { Injectable, inject } from '@angular/core';
import { Observable, map, of, switchMap } from 'rxjs';
import { TaskService } from '@data/services/task.service';
import { TaskSyncItem } from '@domain/models/task.model';
import { AcademicTask, DueDate } from '../../domain/entities/academic-task.entity';
import { TaskRepositoryPort } from '../../domain/ports/task-repository.port';

/** Repositorio HTTP sobre la API oficial de tareas. Cero tareas simuladas. */
@Injectable()
export class HttpTaskRepository implements TaskRepositoryPort {
  private readonly tasks = inject(TaskService);

  byWeek(week: number): Observable<readonly AcademicTask[]> {
    if (week <= 0) return of([]);
    return this.tasks.getActivitiesByWeek(week).pipe(
      switchMap((response) => {
        if (response.success && response.data?.length) {
          return of(this.deduplicate(response.data.map((item) => this.toTask(item, week))));
        }
        // Read model local /tasks; si tampoco hay datos, la lista es vacía.
        return this.tasks.getTasks().pipe(
          map((fallback) =>
            fallback.success && fallback.data?.length
              ? this.deduplicate(fallback.data.map((item) => this.toTask(item, week)))
              : [],
          ),
        );
      }),
    );
  }

  private toTask(item: TaskSyncItem, week: number): AcademicTask {
    const evaluationSystem = item.evaluationSystem || item.syllabusCorrelation?.evaluationType || null;
    const isGraded = Boolean(
      item.isQualified || evaluationSystem || item.classificationCategory?.includes('WEIGHTED'),
    );
    const delivered = Boolean(
      item.isDelivered || item.studentStatus === 'DELIVERED' || item.studentStatus === 'SUBMITTED' || item.homeworkStatus === 'DELIVERED',
    );
    return {
      id: item.id || item.homeworkId || item.activityId || `${item.sectionId}:${item.title}`,
      title: item.title || '',
      courseName: item.courseName || '',
      sectionId: item.sectionId || '',
      week: item.week || item.weekNumber || week,
      dueDate: DueDate.create(item.dueDate || item.finishAt || item.startAt || null),
      activityType: (item.type || item.activityType || '').toUpperCase().includes('FORUM') ? 'FORUM' : 'HOMEWORK',
      isGraded,
      delivered,
      evaluationSystem,
      instructionsHtml: null,
    };
  }

  private deduplicate(tasks: readonly AcademicTask[]): AcademicTask[] {
    const seenIds = new Set<string>();
    const seenTitles = new Set<string>();
    return tasks.filter((task) => {
      const key = `${task.courseName}||${task.title}`;
      if (seenIds.has(task.id) || seenTitles.has(key)) return false;
      seenIds.add(task.id);
      seenTitles.add(key);
      return true;
    });
  }
}
