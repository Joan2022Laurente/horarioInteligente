import { Observable } from 'rxjs';
import { TodayTask } from '../entities/today-task.entity';

/** Puerto de lectura de tareas del alumno autenticado. */
export interface TaskReaderPort {
  load(week: number, enrolledKeys: ReadonlySet<string>): Observable<TodayTask[]>;
}
