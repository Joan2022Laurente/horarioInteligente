import { Evaluation } from '../entities/syllabus.entity';

export interface GradeProjection {
  readonly evaluatedWeight: number;
  readonly weightedSum: number;
  /** null cuando no hay ninguna nota real: nunca se inventa un promedio de 0. */
  readonly average: number | null;
}

/** Acumulado y promedio ponderado sobre el peso EVALUADO. Política pura. */
export function projectGrade(evaluations: readonly Evaluation[]): GradeProjection {
  let evaluatedWeight = 0;
  let weightedSum = 0;
  for (const evaluation of evaluations) {
    if (!evaluation.grade) continue;
    evaluatedWeight += evaluation.weight.percent;
    weightedSum += evaluation.grade.value * evaluation.weight.percent;
  }
  return {
    evaluatedWeight,
    weightedSum,
    average: evaluatedWeight > 0 ? weightedSum / evaluatedWeight : null,
  };
}

/** Etiqueta de semana con evaluación, derivada del catálogo real. */
export function evaluationLabelFor(week: number, evaluations: readonly Evaluation[]): string | null {
  const matches = evaluations.filter((evaluation) => evaluation.week === week);
  if (matches.length === 0) return null;
  return matches.map((item) => `${item.code} (${item.weight.label})`).join(' + ');
}
