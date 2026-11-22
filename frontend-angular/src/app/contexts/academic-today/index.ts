/** academic-today.- API pública única. Otros contextos importan sólo desde aquí. */
export { TodayViewComponent } from './ui/containers/today-view.component';
export { TodayFacade } from './application/facades/today.facade';
export { TodayStore } from './application/stores/today.store';
export { ACADEMIC_TODAY_PROVIDERS } from './academic-today.providers';

export type { TodayClass, TodayInterval, TodayLoadState, TodaySnapshot } from './domain/entities/today-class.entity';
export type { TodayTask, TodayRubric } from './domain/entities/today-task.entity';
export type { TodayEvaluation } from './domain/entities/today-evaluation.entity';
export type { TaskFilter, TodayTab, TodayPreferences } from './domain/ports/today-preferences.port';

export { getClassStatus, getCurrentAndNextClass, getClassProgressPct } from './domain/services/class-progress-policy';
export { evaluateTaskUrgency } from './domain/services/task-urgency-policy';
export { resolveClassroom } from './domain/services/room-locator';
export { extractEnrollmentKeys } from './domain/services/enrollment-key-extractor';
