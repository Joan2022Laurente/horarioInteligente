import { DomainError } from '../../../../kernel/index';

export type UrgencyLevel = 'OVERDUE' | 'URGENT' | 'TODAY' | 'UPCOMING' | 'NONE';

export type BadgeVariant = 'iron' | 'orange' | 'neutral';

/** Fecha de entrega válida. Una fecha ausente es ausencia, no "hoy". */
export class DueDate {
  private constructor(readonly instant: Date) {}

  static create(value: string | null | undefined): DueDate | null {
    if (!value) return null;
    const normalized = value.includes('T') ? value : value.replace(' ', 'T');
    const instant = new Date(normalized);
    if (isNaN(instant.getTime()) || instant.getTime() === 0) {
      throw new DomainError('INVALID_TIME_WINDOW', `Fecha de entrega inválida: ${value}`);
    }
    return new DueDate(instant);
  }
}

export interface AcademicTask {
  readonly id: string;
  readonly title: string;
  readonly courseName: string;
  readonly sectionId: string;
  readonly week: number;
  readonly dueDate: DueDate | null;
  readonly activityType: 'HOMEWORK' | 'FORUM' | string;
  readonly isGraded: boolean;
  readonly delivered: boolean;
  readonly evaluationSystem: string | null;
  readonly instructionsHtml: string | null;
}
