import { AcademicTask, BadgeVariant, UrgencyLevel } from '../entities/academic-task.entity';

export interface TaskUrgency {
  readonly level: UrgencyLevel;
  readonly label: string;
  readonly code: 'hoy' | 'man' | 'sem';
  readonly badgeVariant: BadgeVariant;
}

/** Política pura de urgencia. Sin dependencias de Angular ni de activity-adapter. */
export function evaluateUrgency(task: AcademicTask, now: Date): TaskUrgency | null {
  if (!task.dueDate) return null;
  const diffMs = task.dueDate.instant.getTime() - now.getTime();
  const hours = Math.round(diffMs / 3_600_000);

  if (diffMs < 0) {
    return { level: 'OVERDUE', label: 'Plazo culminado', code: 'sem', badgeVariant: 'neutral' };
  }
  if (hours <= 6) {
    return {
      level: 'URGENT',
      label: `Te queda(n) ${Math.max(1, hours)}h para enviar`,
      code: 'hoy',
      badgeVariant: 'iron',
    };
  }
  if (hours <= 24) {
    return { level: 'TODAY', label: 'Vence hoy 23:59', code: 'hoy', badgeVariant: 'orange' };
  }
  const days = Math.ceil(hours / 24);
  return {
    level: 'UPCOMING',
    label: days === 1 ? 'Vence mañana' : `Vence en ${days} días`,
    code: days === 1 ? 'man' : 'sem',
    badgeVariant: 'neutral',
  };
}
