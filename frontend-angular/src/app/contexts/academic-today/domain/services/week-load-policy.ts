import { TodayTask } from '../entities/today-task.entity';
import { TodayEvaluation } from '../entities/today-evaluation.entity';

export interface WeekLoadAlert {
  readonly week: number;
  readonly pendingTasks: number;
  readonly evaluations: number;
  readonly total: number;
  readonly level: 'amber' | 'red';
}

/**
 * Agrupa la carga por semana académica (entregas pendientes + evaluaciones)
 * en un horizonte de las próximas 3 semanas desde la actual. Alerta cuando
 * una semana concentra mucho: total >= 4 o al menos 2 evaluaciones.
 * Sin fechas inventadas: solo usa la semana oficial de cada ítem.
 */
export function buildWeekLoadAlerts(
  tasks: readonly TodayTask[],
  evaluations: readonly TodayEvaluation[],
  currentWeek: number,
): WeekLoadAlert[] {
  if (currentWeek <= 0) return [];
  const buckets = new Map<number, { pendingTasks: number; evaluations: number }>();
  const bucketFor = (week: number) => {
    let bucket = buckets.get(week);
    if (!bucket) {
      bucket = { pendingTasks: 0, evaluations: 0 };
      buckets.set(week, bucket);
    }
    return bucket;
  };
  for (const task of tasks) {
    if (task.status !== 'pending' || task.delivered) continue;
    if (task.week < currentWeek || task.week > currentWeek + 3) continue;
    bucketFor(task.week).pendingTasks += 1;
  }
  for (const evaluation of evaluations) {
    if (evaluation.week < currentWeek || evaluation.week > currentWeek + 3) continue;
    bucketFor(evaluation.week).evaluations += 1;
  }
  return [...buckets.entries()]
    .map(([week, counts]) => {
      const total = counts.pendingTasks + counts.evaluations;
      return {
        week,
        pendingTasks: counts.pendingTasks,
        evaluations: counts.evaluations,
        total,
        level: (total >= 5 || counts.evaluations >= 3 ? 'red' : 'amber') as 'amber' | 'red',
      };
    })
    .filter((alert) => alert.total >= 4 || alert.evaluations >= 2)
    .sort((a, b) => a.week - b.week);
}
