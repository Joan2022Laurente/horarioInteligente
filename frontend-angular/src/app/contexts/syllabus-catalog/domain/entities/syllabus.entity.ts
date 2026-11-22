import { DomainError } from '../../../../kernel/index';

/** Peso oficial de una evaluación (0-100). Inmutable y validado al crearse. */
export class Weight {
  private constructor(readonly percent: number) {}
  static create(value: unknown): Weight {
    const percent = Number(value);
    if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
      throw new DomainError('INVALID_WEIGHT', `Peso de evaluación inválido: ${String(value)}`);
    }
    return new Weight(percent);
  }
  get label(): string { return `${this.percent}%`; }
}

/** Nota en la escala institucional de 0 a 20. */
export class Grade {
  private constructor(readonly value: number) {}
  static create(value: unknown): Grade {
    const grade = Number(value);
    if (!Number.isFinite(grade) || grade < 0 || grade > 20) {
      throw new DomainError('INVALID_GRADE', `Calificación inválida: ${String(value)}`);
    }
    return new Grade(grade);
  }
}

export interface EvaluationRule {
  readonly description: string;
}

export interface Evaluation {
  readonly id: string;
  readonly code: string;
  readonly description: string;
  readonly week: number;
  readonly weight: Weight;
  readonly modality: 'Individual' | 'Grupal' | null;
  readonly observation: string;
  readonly rules: readonly EvaluationRule[];
  readonly grade: Grade | null;
}

export interface WeeklyUnit {
  readonly week: number;
  readonly unit: string;
  readonly topics: readonly string[];
  readonly activities: readonly string[];
  readonly evaluationCode: string | null;
  readonly isDeliverableForClassScore: boolean;
}

export interface SyllabusInfo {
  readonly courseCode: string;
  readonly courseName: string;
  readonly semester: string | null;
  readonly credits: number | null;
  readonly modality: string | null;
  readonly weeklyHours: number | null;
  readonly careers: readonly string[];
}

/** Entidad rica: la proyección de nota es comportamiento del dominio. */
export interface Syllabus {
  readonly id: string;
  readonly info: SyllabusInfo;
  readonly learningGoal: string;
  readonly methodologySummary: string;
  readonly formula: string;
  readonly evaluations: readonly Evaluation[];
  readonly rules: readonly string[];
  readonly weeklyUnits: readonly WeeklyUnit[];
  readonly syllabusUrl: string | null;
  /** Consistencia mínima: sin dato verificable no se considera sílabo aprovechable. */
  readonly isUsable: boolean;
}
