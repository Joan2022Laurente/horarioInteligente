import {
  ClassSession,
  CourseEvaluation as LegacyCourseEvaluation,
  ScheduleInterval,
  SyllabusWeekSyncContext,
  UTPCurrentInterval,
  UTPEvent,
} from '@domain/models/utp.model';
import { ScheduleLoadState } from '@data/services/schedule.service';
import { TaskSyncItem } from '@domain/models/task.model';
import { getSyllabusWeekContext } from '@data/syllabus-engine';
import { formatCourseName, parseEventTitle } from '../../domain/services/course-title-parser';
import { TodayClass, TodayLoadState, TodaySnapshot } from '../../domain/entities/today-class.entity';
import { TodayEvaluation } from '../../domain/entities/today-evaluation.entity';
import { TodayRubric, TodayTask } from '../../domain/entities/today-task.entity';

/** ACL: los DTO del portal se traducen aquí y nunca llegan a domain/ ni a ui/. */

function resolveCourseCode(event: UTPEvent): string {
  const metadata = event.metadata;
  const courseId = metadata?.courseId?.trim();
  const title = (metadata?.courseName || parseEventTitle(event.title).cleanTitle || event.title || '').trim();
  if (courseId && courseId.toLowerCase() !== title.toLowerCase() && !courseId.includes(' ')) {
    return courseId;
  }
  const parsed = parseEventTitle(event.title);
  const section = metadata?.sectionCode || parsed.sectionCode;
  return section && section !== 'UTP' ? section : '';
}

export function toTodayClass(event: UTPEvent): TodayClass {
  const parsed = parseEventTitle(event.title);
  const metadata = event.metadata;
  const canonicalName = (metadata?.courseName || parsed.cleanTitle || event.title || '').trim();
  const displayTitle = formatCourseName(canonicalName);
  return {
    id: event.id,
    title: event.title,
    displayTitle,
    courseName: canonicalName,
    courseCode: resolveCourseCode(event),
    sectionCode: metadata?.sectionCode || parsed.sectionCode || '',
    sectionId: metadata?.sectionId,
    modality: event.modality,
    startAt: event.startAt,
    finishAt: event.finishAt,
    teacher: metadata?.teacher || null,
    classroom: metadata?.classroom || '',
    building: metadata?.building || '',
    floor: metadata?.floor || '',
    environmentType: metadata?.environmentType || '',
    zoomLink: metadata?.zoomLink || null,
    classLink: metadata?.classLink,
    syllabusUrl: metadata?.syllabusUrl,
    sessionType: metadata?.sessionType,
    isLongLasting: Boolean(event.isLongLasting),
  };
}

/** ACL inversa: entidad del contexto -> DTO esperado por el modal legado. */
export function toLegacyEvent(event: TodayClass): UTPEvent {
  return {
    id: event.id,
    title: event.title,
    modality: event.modality,
    type: 'SESSION',
    startAt: event.startAt,
    finishAt: event.finishAt,
    isLongLasting: event.isLongLasting,
    metadata: {
      sectionId: event.sectionId,
      sectionCode: event.sectionCode,
      courseId: event.courseCode,
      courseName: event.courseName,
      classroom: event.classroom,
      building: event.building,
      floor: event.floor,
      environmentType: event.environmentType,
      teacher: event.teacher ?? undefined,
      zoomLink: event.zoomLink ?? undefined,
      classLink: event.classLink,
      syllabusUrl: event.syllabusUrl,
      sessionType: event.sessionType,
    },
  };
}

export function toLegacyInterval(interval: import('../../domain/entities/today-class.entity').TodayInterval): UTPCurrentInterval {
  return {
    period_name: interval.periodName,
    week_number: interval.week,
    total_weeks: interval.totalWeeks,
    current_date: '',
    start_of_interval: '',
    end_of_interval: '',
    start_of_period: '',
    end_of_period: '',
    events: interval.classes.map(toLegacyEvent),
  };
}

export function toTodaySnapshot(
  interval: UTPCurrentInterval | null,
  loadState: ScheduleLoadState,
  loading: boolean,
): TodaySnapshot {
  const resolvedLoadState: TodayLoadState = {
    status:
      loadState.status === 'success' || loadState.status === 'loading' || loadState.status === 'error'
        ? loadState.status
        : 'idle',
    error: loadState.error || null,
    freshness: loadState.freshness || 'NONE',
    snapshotDate: loadState.snapshotDate || null,
  };
  return {
    interval: {
      week: interval?.week_number ?? 0,
      totalWeeks: interval?.total_weeks ?? 0,
      periodName: interval?.period_name || '',
      classes: (interval?.events || []).map(toTodayClass),
    },
    loadState: resolvedLoadState,
    loading,
  };
}

/** Reconstruye el intervalo del día a partir del ScheduleInterval del backend. */
export function intervalFromScheduleData(
  data: ScheduleInterval,
  week: number,
  totalWeeks: number,
  periodName: string,
  now: Date,
): UTPCurrentInterval {
  const dayOfWeek = now.getDay();
  const daysToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() + daysToMonday);
  weekStart.setHours(0, 0, 0, 0);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 7);

  return {
    period_name: periodName,
    week_number: week,
    total_weeks: totalWeeks,
    current_date: now.toISOString(),
    start_of_interval: weekStart.toISOString(),
    end_of_interval: weekEnd.toISOString(),
    start_of_period: data.startDate ? String(data.startDate) : now.toISOString(),
    end_of_period: data.endDate ? String(data.endDate) : now.toISOString(),
    events: (data.classes || []).map((c: ClassSession) => ({
      id: c.id,
      title: `${c.courseName.toUpperCase()}${c.section && c.section !== 'Sección Única' ? ' (' + c.section + ')' : ''} (Semana ${week}) - Sesión`,
      modality: c.modality ?? '',
      type: 'SESSION',
      startAt: typeof c.startAt === 'string' ? c.startAt : c.startAt ? String(c.startAt) : '',
      finishAt: typeof c.finishAt === 'string' ? c.finishAt : c.finishAt ? String(c.finishAt) : '',
      metadata: {
        courseId: c.courseCode,
        courseName: c.courseName,
        sectionCode: c.section,
        sectionId: c.sectionId || (c.classLink ? c.classLink.match(/\/section\/([a-f0-9\-]+)/i)?.[1] : undefined),
        classroom: c.classroom,
        building: c.building,
        floor: c.floor,
        environmentType: c.environmentType,
        teacher: c.teacher,
        zoomLink: c.zoomLink,
        classLink: c.classLink,
        syllabusUrl: c.syllabusUrl,
        sessionType: c.sessionType,
      },
    })),
  };
}

function toTodayRubric(raw: TaskSyncItem['syllabusCorrelation']): TodayRubric | null {
  // El backend sólo reporta rúbricas oficiales; no se sintetizan criterios.
  const rubric = (raw as unknown as { rubric?: TodayRubric })?.rubric;
  return rubric ?? null;
}

export function toTodayTask(item: TaskSyncItem, targetWeek: number): TodayTask {
  const week = item.week || item.weekNumber || targetWeek;
  const syllabusContext: SyllabusWeekSyncContext = getSyllabusWeekContext(item.courseName || '', week);
  const correlation = item.syllabusCorrelation;
  if (correlation?.isSyllabusMatched) {
    if (correlation.syllabusUnit) syllabusContext.unitTitle = correlation.syllabusUnit;
    if (correlation.syllabusTopic) syllabusContext.sessionTopics = [correlation.syllabusTopic];
    if (correlation.weightPercent) syllabusContext.formulaWeight = correlation.weightPercent;
  }
  const activityType = (item.type || item.activityType || '').toUpperCase().includes('FORUM') ? 'FORUM' : 'HOMEWORK';
  const evaluationSystem = correlation?.evaluationType || item.evaluationSystem || null;
  const isGraded = Boolean(
    item.isQualified || evaluationSystem || (item.classificationCategory && item.classificationCategory.includes('WEIGHTED')),
  );
  const isDelivered = Boolean(
    item.isDelivered || item.studentStatus === 'DELIVERED' || item.studentStatus === 'SUBMITTED' || item.homeworkStatus === 'DELIVERED',
  );

  return {
    id: item.id || item.homeworkId || item.activityId || `task-${item.contentId ?? week}`,
    title: item.title || '',
    courseName: item.courseName || '',
    week,
    activityType,
    isGraded,
    evaluationSystem,
    status: isDelivered ? 'submitted' : 'pending',
    delivered: isDelivered,
    dueDate: item.dueDate || item.finishAt || item.startAt || null,
    urgency: item.urgency,
    daysRemaining: item.daysRemaining,
    instructionsHtml: null,
    rubric: toTodayRubric(correlation),
    unitTitle: syllabusContext.unitTitle,
    sessionTopics: syllabusContext.sessionTopics,
    officialEvaluationCode: isTaskTitleMatchingEval(item.title, syllabusContext.officialEvaluation?.code)
      ? syllabusContext.officialEvaluation?.code ?? null
      : null,
    formulaWeight: syllabusContext.formulaWeight,
  };
}

/** Mapeo del read model local /tasks cuando /activities no reporta datos. */
export function toFallbackTask(item: TaskSyncItem, targetWeek: number): TodayTask {
  const week = item.week || targetWeek;
  const context = getSyllabusWeekContext(item.courseName || '', week);
  const correlation = item.syllabusCorrelation;
  if (correlation?.isSyllabusMatched) {
    if (correlation.syllabusUnit) context.unitTitle = correlation.syllabusUnit;
    if (correlation.syllabusTopic) context.sessionTopics = [correlation.syllabusTopic];
    if (correlation.weightPercent) context.formulaWeight = correlation.weightPercent;
  }
  const isDelivered = Boolean(item.isDelivered || item.homeworkStatus === 'DELIVERED');
  return {
    id: item.id || `task-${item.contentId ?? week}`,
    title: item.title || '',
    courseName: item.courseName || '',
    week,
    activityType: 'HOMEWORK',
    isGraded: true,
    evaluationSystem: item.evaluationSystem || null,
    status: isDelivered ? 'submitted' : 'pending',
    delivered: isDelivered,
    dueDate: item.dueDate || null,
    urgency: undefined,
    daysRemaining: undefined,
    instructionsHtml: null,
    rubric: null,
    unitTitle: context.unitTitle,
    sessionTopics: context.sessionTopics,
    officialEvaluationCode: null,
    formulaWeight: context.formulaWeight,
  };
}

export function isTaskTitleMatchingEval(title: string, evalCode?: string): boolean {
  if (!evalCode || !title) return false;
  const cleanTitle = title.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const cleanCode = evalCode.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return cleanTitle.includes(cleanCode) || cleanCode.includes(cleanTitle);
}

export function toTodayEvaluation(
  evaluation: LegacyCourseEvaluation,
  topics: string,
): TodayEvaluation {
  return {
    id: evaluation.id,
    code: evaluation.code,
    fullName: evaluation.fullName,
    week: evaluation.week,
    weightPercent: evaluation.weightPercent,
    courseName: evaluation.courseName,
    sectionCode: evaluation.sectionCode || '',
    description: evaluation.description,
    topics,
  };
}
