import { TodayClass } from '../entities/today-class.entity';
import { getCanonicalCourseKey, parseEventTitle } from './course-title-parser';

/**
 * Aislamiento de datos: construye las claves canónicas de los cursos en los que
 * el alumno está matriculado. Ninguna evaluación/tarea de otro alumno se filtra.
 */
export function extractEnrollmentKeys(classes: readonly TodayClass[]): Set<string> {
  const keys = new Set<string>();
  for (const event of classes) {
    if (event.courseName) keys.add(getCanonicalCourseKey(event.courseName));
    if (event.courseCode) keys.add(getCanonicalCourseKey(event.courseCode));
    if (event.sectionCode) keys.add(getCanonicalCourseKey(event.sectionCode));
    const parsed = parseEventTitle(event.title);
    if (parsed.cleanTitle) keys.add(getCanonicalCourseKey(parsed.cleanTitle));
  }
  return keys;
}

export function isEnrolled(keys: ReadonlySet<string>, courseName: string, sectionCode?: string): boolean {
  if (keys.size === 0) return false;
  const canonicalName = getCanonicalCourseKey(courseName || '');
  const canonicalSection = getCanonicalCourseKey(sectionCode || '');
  if (keys.has(canonicalName) || keys.has(canonicalSection)) return true;
  return Array.from(keys).some((key) => canonicalName.includes(key) || key.includes(canonicalName));
}
