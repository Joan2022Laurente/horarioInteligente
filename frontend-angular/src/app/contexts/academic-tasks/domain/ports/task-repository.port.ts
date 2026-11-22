import { Observable } from 'rxjs';
import { AcademicTask } from '../entities/academic-task.entity';

/** Repositorio de tareas. Si no hay entregas en el portal: devuelve [] (lista honesta). */
export interface TaskRepositoryPort {
  byWeek(week: number): Observable<readonly AcademicTask[]>;
}
