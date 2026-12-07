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

function toMinutes(time: string | null | undefined): number {
  if (!time) return -1;
  const [hours, minutes] = time.split(':').map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return -1;
  return hours * 60 + minutes;
}

/** Claves canónicas de cursos por nombre y por código institucional (si existe). */
export function buildCourseKeySet(profile: StudentNetworkingProfile): Set<string> {
  const keys = new Set<string>();
  for (const name of profile.enrolled_courses || []) {
    keys.add(getCanonicalCourseKey(name));
  }
  for (const code of profile.enrolled_course_codes || []) {
    keys.add(getCanonicalCourseKey(code));
  }
  keys.delete('');
  return keys;
}

/** Cursos en común comparando tanto el nombre canónico como el courseCode. */
export function sharedCourseKeys(myProfile: StudentNetworkingProfile, other: StudentNetworkingProfile): string[] {
  const mine = buildCourseKeySet(myProfile);
  return Array.from(buildCourseKeySet(other)).filter(key => mine.has(key));
}

/** Minutos reales de solapamiento entre dos ventanas del mismo día; 0 si no se cruzan. */
export function overlapMinutes(a: FreeWindow, b: FreeWindow): number {
  if (a.dayNumber !== b.dayNumber) return 0;
  const start = Math.max(toMinutes(a.startTime), toMinutes(b.startTime));
  const end = Math.min(toMinutes(a.endTime), toMinutes(b.endTime));
  return Number.isFinite(start) && Number.isFinite(end) && end > start ? end - start : 0;
}

/**
 * Evalúa el matching dual y multidimensional entre el perfil del usuario y otro compañero.
 * Cada puntaje proviene de una coincidencia real; sin puntos de participación inventados.
 */
export function computeDualMatchScore(
  myProfile: StudentNetworkingProfile,
  other: StudentNetworkingProfile
): DualMatchScore {
  const reasons: string[] = [];

  // 1. Proximidad Geográfica / Sede (20 pts)
  let proximityScore = 0;
  const myCampus = (myProfile.campus || '').trim();
  const otherCampus = (other.campus || '').trim();
  if (myCampus && otherCampus && myCampus.toLowerCase() === otherCampus.toLowerCase()) {
    proximityScore = 20;
    reasons.push(`Misma sede física (${myCampus})`);
  }

  // 2. Alineación de Cursos y Metas Académicas (25 pts)
  let academicAlignmentScore = 0;
  const sharedCourses = sharedCourseKeys(myProfile, other);

  if (sharedCourses.length > 0) {
    academicAlignmentScore = Math.min(25, sharedCourses.length * 13);
    reasons.push(`Cursos en común: ${sharedCourses.slice(0, 2).map(formatCourseName).join(', ')}`);
  }

  // 3. Coincidencia real de Ventanas Libres / Horario (30 pts)
  let freeWindowScore = 0;
  let bestOverlap = 0;
  let matchedWindow: FreeWindow | null = null;
  let matchedOtherWindow: FreeWindow | null = null;

  for (const myWin of (myProfile.free_windows || [])) {
    for (const otherWin of (other.free_windows || [])) {
      const overlap = overlapMinutes(myWin, otherWin);
      if (overlap > bestOverlap) {
        bestOverlap = overlap;
        matchedWindow = myWin;
        matchedOtherWindow = otherWin;
      }
    }
  }

  if (bestOverlap > 0) {
    freeWindowScore = Math.min(30, Math.round((bestOverlap / 60) * 30));
    const start = matchedWindow && toMinutes(matchedWindow.startTime) > toMinutes(matchedOtherWindow!.startTime)
      ? matchedWindow.startTime
      : matchedOtherWindow!.startTime;
    const end = matchedWindow && toMinutes(matchedWindow.endTime) < toMinutes(matchedOtherWindow!.endTime)
      ? matchedWindow.endTime
      : matchedOtherWindow!.endTime;
    reasons.push(`Ventana libre compartida los ${matchedOtherWindow!.dayName} (${start} - ${end}, ${bestOverlap} min)`);
  }

  // 4. Complementariedad de Habilidades (15 pts)
  let skillsComplementarityScore = 0;
  const mySkillsSet = new Set((myProfile.skills || []).map((s: string) => s.toLowerCase().trim()));
  const newSkills = (other.skills || []).filter((s: string) => !mySkillsSet.has(s.toLowerCase().trim()));

  if (newSkills.length > 0) {
    skillsComplementarityScore = Math.min(15, newSkills.length * 5);
    reasons.push(`Aporte complementario en: ${newSkills.slice(0, 3).join(', ')}`);
  }

  // 5. Intención de match declarada (10 pts)
  let intentAlignmentScore = 0;
  if (myProfile.match_intent && other.match_intent && myProfile.match_intent === other.match_intent) {
    intentAlignmentScore = 10;
    reasons.push('Misma intención de match');
  }

  const overall = Math.min(100, Math.round(
    proximityScore + academicAlignmentScore + freeWindowScore + skillsComplementarityScore + intentAlignmentScore
  ));

  return {
    overall,
    freeWindowScore,
    proximityScore,
    academicAlignmentScore,
    skillsComplementarityScore,
    intentAlignmentScore,
    reasons,
  };
}

/**
 * Pool de compañeros para matching.
 * Vacío por defecto: las coincidencias provienen de perfiles reales de estudiantes.
 */
export const EMPTY_STUDENT_POOL: StudentNetworkingProfile[] = [];
