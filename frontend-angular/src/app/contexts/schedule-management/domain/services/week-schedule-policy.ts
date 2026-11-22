import { Course, ProcessedCourse, UTPEvent, UTPCurrentInterval } from '@domain/models/utp.model';
import {
  DAYS_OF_WEEK, getEventsByDateRange, getEventsByWeek, normalizeKey, parseEventTitle,
} from '../../infrastructure/acl/pao-event-parser';
import { parseDate } from '../../infrastructure/acl/graphql-time-parser';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export interface WeekContext {
  readonly events: readonly UTPEvent[];
  readonly interval: UTPCurrentInterval | null;
  readonly currentWeek: number;
  readonly selectedWeek: number;
  readonly selectedModality: string;
  readonly virtualCourseNames: readonly string[];
  readonly now: Date;
}

export function isToday(context: WeekContext, dayNumber: number): boolean {
  return context.now.getDay() === dayNumber && context.selectedWeek === context.currentWeek;
}

/** Resuelve las sesiones de un día sin recurrir a números de semana inventados. */
export function getEventsForDayNumber(context: WeekContext, dayNumber: number): UTPEvent[] {
  let weekEvents: UTPEvent[] = [];
  const periodStart = context.interval?.start_of_period;
  const base = periodStart ? parseDate(periodStart)?.getTime() : undefined;
  if (base !== undefined) {
    const start = base + (context.selectedWeek - 1) * WEEK_MS;
    weekEvents = getEventsByDateRange(context.events, start, start + WEEK_MS, parseDate);
  }
  if (weekEvents.length === 0) {
    weekEvents = getEventsByWeek(context.events, context.selectedWeek, parseDate);
  }
  if (weekEvents.length === 0 && context.events.length > 0) {
    const seen = new Set<string>();
    weekEvents = context.events.filter((event) => {
      if (event.isLongLasting || event.modality === 'VT' || !event.startAt || !event.finishAt) return false;
      const date = parseDate(event.startAt);
      if (!date) return false;
      const time = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
      const key = `${date.getDay()}_${event.title}_${time}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
  const byModality = context.selectedModality === 'ALL'
    ? weekEvents
    : weekEvents.filter((event) => event.modality === context.selectedModality);

  return byModality.filter((event) => {
    if (event.modality === 'VT' || !event.startAt || !event.finishAt) return false;
    const date = parseDate(event.startAt);
    if (!date || date.getDay() !== dayNumber) return false;
    const clean = normalizeKey(parseEventTitle(event.title).cleanTitle);
    const isVirtual = context.virtualCourseNames.some((name) => {
      const canonical = normalizeKey(name.replace(/-\s*\d{4,6}$/g, ''));
      return canonical === clean || clean.includes(canonical) || canonical.includes(clean);
    });
    return !isVirtual;
  });
}

export function isSessionActive(context: WeekContext, event: UTPEvent, dayNumber: number): boolean {
  if (!isToday(context, dayNumber)) return false;
  const dayEvents = getEventsForDayNumber(context, dayNumber);
  const nextOrLive = dayEvents.find((item) => (parseDate(item.finishAt)?.getTime() ?? 0) >= context.now.getTime()) ?? dayEvents[0];
  const start = parseDate(event.startAt);
  const finish = parseDate(event.finishAt);
  if (!start || !finish) return false;
  const live = context.now >= start && context.now <= finish;
  return live || (!live && event.id === nextOrLive?.id && context.now < start);
}

/** Cursos 24/7 desde el catálogo oficial: sólo datos reales de la respuesta del backend. */
export function computeVirtualCourses(
  enrolledCourses: readonly Course[],
  processedCourses: readonly ProcessedCourse[],
): ProcessedCourse[] {
  const isVirtual = (modality: unknown, type?: string): boolean => {
    const value = String(modality ?? '').toUpperCase();
    return type === 'ASYNC_VIRTUAL' || value === 'VT' || value === 'V'
      || value.includes('VIRTUAL 24/7') || value.includes('ASYNC');
  };
  const seen = new Set<string>();
  const result: ProcessedCourse[] = [];
  const add = (course: ProcessedCourse): void => {
    const key = normalizeKey((course.name || '').replace(/-\s*\d{4,6}$/g, ''));
    if (!key || seen.has(key)) return;
    seen.add(key);
    result.push(course);
  };
  for (const course of enrolledCourses) {
    if (!isVirtual(course.modality, (course as Course & { modalityType?: string }).modalityType)) continue;
    add({
      courseId: course.code || course.id || course.name || '',
      name: course.name || '',
      sectionCode: course.section || (course as Course & { classNumber?: string }).classNumber || '',
      sectionId: (course as Course & { sectionId?: string }).sectionId,
      modalities: ['VT'],
      classLink: (course as Course & { classLink?: string }).classLink,
      totalSessions: 0,
      upcomingSessions: [],
      pastSessions: [],
      weeklySchedules: [],
    });
  }
  for (const course of processedCourses) {
    if (course.modalities.includes('VT')) add(course);
  }
  return result;
}

export const WEEK_DAYS = [1, 2, 3, 4, 5, 6, 0];
export const dayLabel = (dayNumber: number): string => DAYS_OF_WEEK[dayNumber] || '';
