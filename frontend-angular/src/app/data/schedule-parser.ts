/**
 * Compatibilidad temporal (Fase 7): todas las implementaciones viven en el
 * contexto schedule-management. Este archivo es sólo un barrel de re-export.
 */
export {
  normalizeKey, getCanonicalCourseKey, formatCourseName, parseEventTitle,
  getEventsForDay, getEventsByDateRange, getEventsByWeek, DAYS_OF_WEEK, getDayName,
  getProcessedCourses, getDynamicStudentEvaluations, getAcademicMilestones, getUpcomingEvaluations,
  parseDate, formatTime, formatScheduleTimeRange, formatDateShort,
} from '@contexts/schedule-management';
