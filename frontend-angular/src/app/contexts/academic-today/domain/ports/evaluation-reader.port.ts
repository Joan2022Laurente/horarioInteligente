import { TodayEvaluation } from '../entities/today-evaluation.entity';

/** Puerto de lectura del catálogo de evaluaciones oficiales. */
export interface EvaluationReaderPort {
  read(enrolledKeys: ReadonlySet<string>, week: number): readonly TodayEvaluation[];
}
