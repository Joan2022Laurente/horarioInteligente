import {
  AcademicMilestone,
  Course,
  CourseEvaluation,
  CourseSessionSchedule,
  ProcessedCourse,
  UTPEvent,
} from '@domain/models/utp.model';
import { KNOWN_SYLLABUS_MAP, getAllEvaluationsFromRegistry } from '@data/syllabus/official-registry';
import { getAllCachedSyllabi } from '@data/syllabus/client-storage';
import { DAYS_OF_WEEK, formatCourseName, getCanonicalCourseKey, parseEventTitle } from './pao-event-parser';
import { parseDate } from './graphql-time-parser';

/** ACL del catálogo académico: construye vistas del sílabo sin inventar datos. */
export function getProcessedCourses(events: UTPEvent[], enrolledCourses?: readonly Course[]): ProcessedCourse[] {
  const courses = new Map<string, {
    courseId: string;
    name: string;
    sectionCode: string;
    sectionId?: string;
    modalities: Set<string>;
    zoomLink?: string;
    sessions: UTPEvent[];
  }>();

  for (const event of events) {
    const parsed = parseEventTitle(event.title);
    const canonical = getCanonicalCourseKey(parsed.cleanTitle);
    const courseId = event.metadata?.courseId || parsed.cleanTitle;
    let existing = courses.get(canonical);
    if (!existing) {
      existing = {
        courseId,
        name: parsed.cleanTitle,
        sectionCode: parsed.sectionCode || event.metadata?.sectionCode || '',
        sectionId: event.metadata?.sectionId,
        modalities: new Set(),
        zoomLink: event.metadata?.zoomLink,
        sessions: [],
      };
      courses.set(canonical, existing);
    }
    if (event.modality) existing.modalities.add(event.modality);
    if (event.metadata?.zoomLink && !existing.zoomLink) existing.zoomLink = event.metadata.zoomLink;
    if (parsed.sectionCode && !existing.sectionCode) existing.sectionCode = parsed.sectionCode;
    if (event.metadata?.sectionCode && !existing.sectionCode) existing.sectionCode = event.metadata.sectionCode;
    if (event.metadata?.sectionId && !existing.sectionId) existing.sectionId = event.metadata.sectionId;
    existing.sessions.push(event);
  }

  // Cursos matriculados del ciclo oficial (incorpora asignaturas virtuales 24/7 sin horario en grilla)
  if (enrolledCourses && enrolledCourses.length > 0) {
    for (const ec of enrolledCourses) {
      if (!ec || !ec.name) continue;
      const canonical = getCanonicalCourseKey(ec.name);
      const existing = courses.get(canonical);
      if (existing) {
        if (!existing.courseId || existing.courseId === existing.name) {
          existing.courseId = ec.code || ec.id || existing.courseId;
        }
        if (!existing.sectionCode && ec.section) {
          existing.sectionCode = ec.section;
        }
        if (ec.modality) {
          existing.modalities.add(ec.modality);
        }
      } else {
        const courseId = ec.code || ec.id || ec.name;
        const modalityStr = ec.modality || 'Virtual 24/7';
        courses.set(canonical, {
          courseId,
          name: formatCourseName(ec.name),
          sectionCode: ec.section || '',
          sectionId: undefined,
          modalities: new Set([modalityStr]),
          zoomLink: undefined,
          sessions: [],
        });
      }
    }
  }

  const result: ProcessedCourse[] = [];
  for (const [courseId, data] of courses) {
    const toMs = (value: string) => parseDate(value)?.getTime() ?? 0;
    data.sessions.sort((a, b) => toMs(a.startAt) - toMs(b.startAt));
    const now = Date.now();
    const weekly: CourseSessionSchedule[] = [];
    const seen = new Set<string>();
    for (const session of data.sessions) {
      if (session.isLongLasting || !session.startAt || !session.finishAt || session.modality === 'VT') continue;
      const start = parseDate(session.startAt);
      const finish = parseDate(session.finishAt);
      if (!start || !finish) continue;
      const startTime = start.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: false });
      const endTime = finish.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: false });
      const key = `${start.getDay()}_${startTime}_${endTime}`;
      if (seen.has(key) || start.getDay() < 0) continue;
      seen.add(key);
      weekly.push({
        dayNumber: start.getDay(),
        dayName: DAYS_OF_WEEK[start.getDay()],
        startTime,
        endTime,
        modality: session.modality,
        zoomLink: session.metadata?.zoomLink || data.zoomLink,
      });
    }
    weekly.sort((a, b) => (a.dayNumber === 0 ? 7 : a.dayNumber) - (b.dayNumber === 0 ? 7 : b.dayNumber));

    result.push({
      courseId: data.courseId || courseId,
      name: data.name,
      sectionCode: data.sectionCode,
      sectionId: data.sectionId,
      modalities: Array.from(data.modalities),
      zoomLink: data.zoomLink,
      syllabusUrl: data.sessions.find((s) => s.metadata?.syllabusUrl)?.metadata?.syllabusUrl,
      totalSessions: data.sessions.length,
      upcomingSessions: data.sessions.filter((s) => toMs(s.finishAt) >= now),
      pastSessions: data.sessions.filter((s) => toMs(s.finishAt) < now),
      weeklySchedules: weekly,
    });
  }
  return result.sort((a, b) => a.name.localeCompare(b.name));
}

export function getDynamicStudentEvaluations(enrolledCourseKeys?: Set<string>): CourseEvaluation[] {
  const syllabi = getAllCachedSyllabi();
  const seen = new Set<string>();
  const evaluations: CourseEvaluation[] = [];
  for (const [key, syllabus] of Object.entries(syllabi)) {
    if (!syllabus?.evaluations?.length) continue;
    const courseName = syllabus.generalInfo?.courseName || key;
    const sectionCode = syllabus.generalInfo?.courseCode || key;
    if (enrolledCourseKeys?.size) {
      const canonicalName = getCanonicalCourseKey(courseName);
      const canonicalCode = getCanonicalCourseKey(sectionCode);
      const enrolled = enrolledCourseKeys.has(canonicalName) || enrolledCourseKeys.has(canonicalCode)
        || Array.from(enrolledCourseKeys).some((k) => canonicalName.includes(k) || k.includes(canonicalName));
      if (!enrolled) continue;
    }
    for (const evaluation of syllabus.evaluations) {
      const id = `${sectionCode}-${evaluation.type}-${evaluation.week}`;
      if (seen.has(id)) continue;
      seen.add(id);
      evaluations.push({
        id: evaluation.id || id,
        code: evaluation.type,
        fullName: evaluation.description || `${evaluation.type} (${evaluation.weightPercent}%)`,
        weightPercent: evaluation.weightPercent,
        week: evaluation.week,
        courseName,
        sectionCode,
        modality: evaluation.modality === 'Grupal' ? 'Grupal' : 'Individual',
        rules: evaluation.rules || [],
        description: evaluation.observation || '',
      });
    }
  }
  return evaluations.sort((a, b) => a.week - b.week);
}

export function getAcademicMilestones(currentWeek: number, enrolledCourseKeys?: Set<string>): AcademicMilestone[] {
  const evaluations = getDynamicStudentEvaluations(enrolledCourseKeys);
  if (!evaluations.length) return [];
  const byWeek = new Map<number, CourseEvaluation[]>();
  for (const evaluation of evaluations) {
    const list = byWeek.get(evaluation.week) || [];
    list.push(evaluation);
    byWeek.set(evaluation.week, list);
  }
  return Array.from(byWeek.keys()).sort((a, b) => a - b).map((week) => {
    const list = byWeek.get(week)!;
    const hasFinal = list.some((e) => ['EXFN', 'EF', 'PROY', 'FINAL'].some((token) => e.code.toUpperCase().includes(token)));
    return {
      title: `Semana ${week}: ${hasFinal ? 'Exámenes Finales & Entregas Clave' : 'Evaluaciones Programadas'}`,
      type: hasFinal ? 'exam' : 'evaluation',
      weekNumber: week,
      description: Array.from(new Set(list.map((e) => `${e.code} ${e.courseName} (${e.weightPercent}%)`))).join(' • '),
      isCurrentOrUpcoming: currentWeek <= week,
      courseEvaluations: list,
    };
  });
}

export function getUpcomingEvaluations(currentWeek: number, limit = 6): (CourseEvaluation & { weeksRemaining: number; isCurrentWeek: boolean })[] {
  return getDynamicStudentEvaluations()
    .filter((e) => e.week >= currentWeek)
    .sort((a, b) => a.week - b.week)
    .slice(0, limit)
    .map((e) => ({ ...e, weeksRemaining: e.week - currentWeek, isCurrentWeek: e.week === currentWeek }));
}

export { getAllEvaluationsFromRegistry };
