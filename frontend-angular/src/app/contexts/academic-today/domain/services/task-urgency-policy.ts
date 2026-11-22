import { TodayTask } from '../entities/today-task.entity';

export type UrgencyCode = 'hoy' | 'man' | 'sem' | 'none';
export type BadgeVariant = 'iron' | 'orange' | 'neutral';

export interface TaskUrgency {
  readonly status: 'urgent' | 'today' | 'upcoming' | 'overdue';
  readonly label: string;
  readonly code: UrgencyCode;
  readonly shortLabel: string;
  readonly badgeVariant: BadgeVariant;
}

/**
 * Clasificación de urgencia por plazo. Sin días inventados: si el backend no
 * reporta `daysRemaining`, se calcula desde la fecha real; si no hay fecha,
 * la urgencia es nula y la UI lo muestra como ausencia.
 */
export function evaluateTaskUrgency(task: TodayTask, now: Date): TaskUrgency | null {
  let status: TaskUrgency['status'];
  let label: string;
  let badgeVariant: BadgeVariant;

  if ((task.urgency === 'DUE_THIS_WEEK' || task.urgency === 'URGENT') && task.daysRemaining !== undefined) {
    const days = task.daysRemaining;
    status = days <= 1 ? 'today' : 'upcoming';
    label = days <= 1 ? 'Vence pronto (esta semana)' : `Vence en ${days} días`;
    badgeVariant = days <= 1 ? 'orange' : 'neutral';
  } else if (task.urgency === 'UPCOMING' && task.daysRemaining !== undefined) {
    status = 'upcoming';
    label = `Vence en ${task.daysRemaining} días`;
    badgeVariant = 'neutral';
  } else if (task.dueDate) {
    const due = new Date(task.dueDate);
    if (isNaN(due.getTime())) return null;
    const diffMs = due.getTime() - now.getTime();
    const remainingMinutes = Math.floor(diffMs / 60_000);
    if (diffMs < 0) {
      return { status: 'overdue', label: 'Plazo culminado', code: 'none', shortLabel: 'Vencida', badgeVariant: 'neutral' };
    }
    if (remainingMinutes < 60) {
      return {
        status: 'urgent',
        label: `Te quedan ${Math.max(1, remainingMinutes)} min para enviar`,
        code: 'hoy',
        shortLabel: 'Vence hoy',
        badgeVariant: 'iron',
      };
    }
    const diffHours = Math.floor(diffMs / 3_600_000);
    if (diffHours < 24) {
      return { status: 'today', label: 'Vence hoy 23:59', code: 'hoy', shortLabel: 'Vence hoy', badgeVariant: 'orange' };
    }
    status = 'upcoming';
    label = `Vence en ${Math.ceil(diffHours / 24)} días`;
    badgeVariant = 'neutral';
  } else {
    return null;
  }

  const code: UrgencyCode = status === 'today' ? 'hoy' : task.daysRemaining === 1 ? 'man' : 'sem';
  const shortLabel = code === 'hoy' ? 'Vence hoy' : code === 'man' ? 'Vence mañana' : label;
  return { status, label, code, shortLabel, badgeVariant };
}
