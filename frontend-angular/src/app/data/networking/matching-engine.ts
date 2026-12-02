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
    const slotMap = new Map<string, { startMin: number; finishMin: number; evt: UTPEvent }>();
    for (const evt of dayEvts) {
      const s = parseDate(evt.startAt);
      const f = parseDate(evt.finishAt);
      if (!s || !f) continue;
      const startMin = s.getHours() * 60 + s.getMinutes();
      const finishMin = f.getHours() * 60 + f.getMinutes();
      if (finishMin <= startMin) continue;
      const key = `${startMin}-${finishMin}`;
      if (!slotMap.has(key)) slotMap.set(key, { startMin, finishMin, evt });
    }

    const slots = Array.from(slotMap.values()).sort((a, b) => a.startMin - b.startMin);
    if (slots.length === 0) continue;

    const firstSlot = slots[0];
    const firstHour = Math.floor(firstSlot.startMin / 60);
    const firstMin = firstSlot.startMin % 60;
    if (firstHour >= 16) {
      const preStartH = Math.max(14, firstHour - 2);
      windows.push({
        dayNumber: dayNum,
        dayName: DAYS_OF_WEEK[dayNum],
        startTime: `${preStartH.toString().padStart(2, '0')}:00`,
        endTime: `${firstHour.toString().padStart(2, '0')}:${firstMin.toString().padStart(2, '0')}`,
        campus,
        building: firstSlot.evt.metadata?.building || '',
        floor: firstSlot.evt.metadata?.floor || '',
      });
    }

    for (let i = 0; i < slots.length - 1; i++) {
      const diffMinutes = slots[i + 1].startMin - slots[i].finishMin;
      if (diffMinutes >= 45) {
        const sH = Math.floor(slots[i].finishMin / 60);
        const sM = slots[i].finishMin % 60;
        const eH = Math.floor(slots[i + 1].startMin / 60);
        const eM = slots[i + 1].startMin % 60;
        windows.push({
          dayNumber: dayNum,
          dayName: DAYS_OF_WEEK[dayNum],
          startTime: `${sH.toString().padStart(2, '0')}:${sM.toString().padStart(2, '0')}`,
          endTime: `${eH.toString().padStart(2, '0')}:${eM.toString().padStart(2, '0')}`,
          campus,
          building: slots[i].evt.metadata?.building || '',
          floor: slots[i].evt.metadata?.floor || '',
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
