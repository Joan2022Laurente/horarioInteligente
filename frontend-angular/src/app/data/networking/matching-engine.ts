import { FreeWindow, StudentNetworkingProfile, StudyBuddyMatch, DualMatchScore } from '@domain/models/matching';
import { UTPEvent } from '@domain/models/utp.model';
import { parseDate, DAYS_OF_WEEK, getCanonicalCourseKey, formatCourseName } from '@data/schedule-parser';

/**
 * Calcula dinámicamente las ventanas de tiempo libre (gaps) entre clases para cada día de la semana.
 */
export function calculateStudentFreeWindows(events: UTPEvent[], campus = ''): FreeWindow[] {
  const windows: FreeWindow[] = [];
  const regularEvents = events.filter(e => !e.isLongLasting && e.modality !== 'VT' && !!e.startAt && !!e.finishAt);
  const ms = (value: string) => parseDate(value)?.getTime() ?? 0;

  const eventsByDay = new Map<number, UTPEvent[]>();
  for (const evt of regularEvents) {
    const d = parseDate(evt.startAt);
    if (!d) continue;
    const day = d.getDay();
    const bucket = eventsByDay.get(day) || [];
    bucket.push(evt);
    eventsByDay.set(day, bucket);
  }

  for (const [dayNum, dayEvts] of eventsByDay.entries()) {
    dayEvts.sort((a, b) => ms(a.startAt) - ms(b.startAt));

    const firstEvt = dayEvts[0];
    const firstStart = parseDate(firstEvt.startAt);
    if (firstStart && firstStart.getHours() >= 16) {
      const preStartH = Math.max(14, firstStart.getHours() - 2);
      windows.push({
        dayNumber: dayNum,
        dayName: DAYS_OF_WEEK[dayNum],
        startTime: `${preStartH.toString().padStart(2, '0')}:00`,
        endTime: `${firstStart.getHours().toString().padStart(2, '0')}:${firstStart.getMinutes().toString().padStart(2, '0')}`,
        campus,
        building: firstEvt.metadata?.building || '',
        floor: firstEvt.metadata?.floor || '',
      });
    }

    for (let i = 0; i < dayEvts.length - 1; i++) {
      const currFinish = parseDate(dayEvts[i].finishAt);
      const nextStart = parseDate(dayEvts[i + 1].startAt);
      if (!currFinish || !nextStart) continue;
      const diffMinutes = Math.floor((nextStart.getTime() - currFinish.getTime()) / 60_000);
      if (diffMinutes >= 45) {
        windows.push({
          dayNumber: dayNum,
          dayName: DAYS_OF_WEEK[dayNum],
          startTime: `${currFinish.getHours().toString().padStart(2, '0')}:${currFinish.getMinutes().toString().padStart(2, '0')}`,
          endTime: `${nextStart.getHours().toString().padStart(2, '0')}:${nextStart.getMinutes().toString().padStart(2, '0')}`,
          campus,
          building: dayEvts[i].metadata?.building || '',
          floor: dayEvts[i].metadata?.floor || '',
        });
      }
    }
  }

  return windows;
}

/**
 * Evalúa el matching dual y multidimensional entre el perfil del usuario y otro compañero.
 */
export function computeDualMatchScore(
  myProfile: StudentNetworkingProfile,
  other: StudentNetworkingProfile
): DualMatchScore {
  const reasons: string[] = [];

  // 1. Proximidad Geográfica / Sede (25 pts)
  let proximityScore = 0;
  const isSameCampus = (myProfile.campus || '').trim().toLowerCase() === (other.campus || '').trim().toLowerCase();
  if (isSameCampus) {
    proximityScore = 25;
    reasons.push(`Misma sede física (${myProfile.campus})`);
  } else {
    proximityScore = 10;
  }

  // 2. Alineación de Cursos y Metas Académicas (30 pts)
  let academicAlignmentScore = 0;
  const myCoursesNormalized = new Set((myProfile.enrolled_courses || []).map((c: string) => getCanonicalCourseKey(c)));
  const sharedCourses: string[] = [];

  for (const c of (other.enrolled_courses || [])) {
    const key = getCanonicalCourseKey(c);
    if (myCoursesNormalized.has(key)) {
      sharedCourses.push(formatCourseName(c));
    }
  }

  if (sharedCourses.length > 0) {
    academicAlignmentScore = Math.min(30, sharedCourses.length * 15);
    reasons.push(`Cursos en común: ${sharedCourses.slice(0, 2).join(', ')}`);
  }

  // 3. Coincidencia de Ventanas Libres / Horario (30 pts)
  let freeWindowScore = 0;
  let matchedWindow: FreeWindow | null = null;

  for (const myWin of (myProfile.free_windows || [])) {
    for (const otherWin of (other.free_windows || [])) {
      if (myWin.dayNumber === otherWin.dayNumber) {
        // Coinciden en día
        freeWindowScore = 30;
        matchedWindow = myWin;
        reasons.push(`Ventana libre compartida los ${myWin.dayName} (${myWin.startTime} - ${myWin.endTime})`);
        break;
      }
    }
    if (matchedWindow) break;
  }

  if (!matchedWindow && (other.free_windows || []).length > 0) {
    freeWindowScore = 10; // Hay flexibilidad horaria parcial
  }

  // 4. Complementariedad de Habilidades (15 pts)
  let skillsComplementarityScore = 0;
  const mySkillsSet = new Set((myProfile.skills || []).map((s: string) => s.toLowerCase().trim()));
  const newSkills = (other.skills || []).filter((s: string) => !mySkillsSet.has(s.toLowerCase().trim()));

  if (newSkills.length > 0) {
    skillsComplementarityScore = Math.min(15, newSkills.length * 5);
    reasons.push(`Aporte complementario en: ${newSkills.slice(0, 3).join(', ')}`);
  } else {
    skillsComplementarityScore = 10;
  }

  const overall = Math.min(100, Math.round(proximityScore + academicAlignmentScore + freeWindowScore + skillsComplementarityScore));

  return {
    overall,
    freeWindowScore,
    proximityScore,
    academicAlignmentScore,
    skillsComplementarityScore,
    reasons,
  };
}

/**
 * Pool de compañeros para matching.
 * Vacío por defecto: las coincidencias provienen de perfiles reales de estudiantes.
 */
export const EMPTY_STUDENT_POOL: StudentNetworkingProfile[] = [];
