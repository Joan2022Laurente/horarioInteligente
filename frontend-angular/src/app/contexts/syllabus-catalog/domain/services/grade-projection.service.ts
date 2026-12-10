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

export type GradeRiskLevel = 'NONE' | 'GREEN' | 'AMBER' | 'RED';

export interface GradeRisk {
  readonly level: GradeRiskLevel;
  readonly label: string;
}

/**
 * Semáforo de ritmo según el promedio ponderado ya evaluado.
 * Umbrales de política interna de ritmo (no equivalen a la nota aprobatoria
 * oficial): >=14 buen ritmo, >=12 requiere atención, <12 en riesgo.
 * Sin notas reales no hay semáforo: nunca se inventa un estado.
 */
export function gradeRisk(projection: GradeProjection): GradeRisk {
  if (projection.average === null) {
    return { level: 'NONE', label: 'Sin notas registradas' };
  }
  if (projection.average >= 14) return { level: 'GREEN', label: 'Buen ritmo' };
  if (projection.average >= 12) return { level: 'AMBER', label: 'Requiere atención' };
  return { level: 'RED', label: 'En riesgo' };
}

/** Etiqueta de semana con evaluación, derivada del catálogo real. */
export function evaluationLabelFor(week: number, evaluations: readonly Evaluation[]): string | null {
  const matches = evaluations.filter((evaluation) => evaluation.week === week);
  if (matches.length === 0) return null;
  return matches.map((item) => `${item.code} (${item.weight.label})`).join(' + ');
}
