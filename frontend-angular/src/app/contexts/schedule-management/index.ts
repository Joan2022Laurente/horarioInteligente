/** schedule-management.- API pública única. */
export { WeeklyScheduleViewComponent } from './ui/containers/weekly-schedule-view.component';
export { ContextClassDetailModalComponent } from './ui/containers/class-detail-modal.component';
export { ScheduleFacade } from './application/facades/schedule.facade';
export { ScheduleStore } from './application/stores/schedule.store';
export { ScheduleSyncGate, SYNC_BACKOFF_MS } from './application/services/schedule-sync-gate.service';
export { SCHEDULE_MANAGEMENT_PROVIDERS } from './schedule-management.providers';

export type { SyncState, SyncEvent, SyncContext } from './domain/sync/sync-state';
export { transitionSync, canAttempt, describeSyncState } from './domain/sync/sync-state';
export type { ScheduleLoadResult } from './domain/ports/schedule-repository.port';
export type { ClassDetailVm, ClassChatResponse } from './domain/entities/class-detail.entity';
export { deriveClassDetail, buildGreeting } from './domain/services/class-detail-policy';

export {
  parseEventTitle, formatCourseName, getCanonicalCourseKey, normalizeKey,
  getEventsByDateRange, getEventsByWeek, getEventsForDay, DAYS_OF_WEEK, getDayName,
} from './infrastructure/acl/pao-event-parser';
export { parseDate, formatTime, formatScheduleTimeRange, formatDateShort } from './infrastructure/acl/graphql-time-parser';
export {
  getProcessedCourses, getDynamicStudentEvaluations, getAcademicMilestones, getUpcomingEvaluations,
} from './infrastructure/acl/academic-catalog-acl';
