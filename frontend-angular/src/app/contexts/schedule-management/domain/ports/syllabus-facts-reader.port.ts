import { SyllabusFacts } from '../entities/class-detail.entity';

/** Hechos del sílabo oficial. Si no hay dato, el resultado es null (nunca inventado). */
export interface SyllabusFactsReader {
  read(courseName: string, week: number): SyllabusFacts;
}
