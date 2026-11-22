import { ProcessedCourse } from '@domain/models/utp.model';

/** Contexto de matrícula real. Sin periodos ni semanas prefijados. */
export interface EnrollmentContextPort {
  courses(): readonly ProcessedCourse[];
  currentWeek(): number;
  periodName(): string | null;
}
