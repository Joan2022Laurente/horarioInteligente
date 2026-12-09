import { StudentNetworkingProfile, StudyBuddyMatch, FreeWindow } from '@domain/models/matching';
import { computeDualMatchScore, overlapMinutes, sharedCourseKeys } from '../networking/matching-engine';
import { formatCourseName, getCanonicalCourseKey } from '@data/schedule-parser';

/** Construccion de candidatos de matching: sin textos ni datos inventados. */
export function buildMatchFromCandidate(
    myProf: StudentNetworkingProfile,
    candidate: StudentNetworkingProfile
  ): StudyBuddyMatch {
    const score = computeDualMatchScore(myProf, candidate);

    const sharedKeys = new Set(sharedCourseKeys(myProf, candidate));
    const sharedByName = (candidate.enrolled_courses || [])
      .filter(c => sharedKeys.has(getCanonicalCourseKey(c)))
      .map(c => formatCourseName(c));
    const sharedByCode = (candidate.enrolled_course_codes || [])
      .find(c => sharedKeys.has(getCanonicalCourseKey(c)));
    // Todos los compartidos para la tarjeta; courseName se conserva como primero (saludo/compatibilidad).
    const sharedCourses = sharedByName.length > 0
      ? sharedByName
      : (sharedByCode ? [formatCourseName(sharedByCode)] : []);
    const matchedCourse = sharedCourses[0] ?? '';

    let firstWindow: FreeWindow | null = null;
    let overlap = 0;
    let overlapStart = '';
    let overlapEnd = '';
    for (const candidateWindow of (candidate.free_windows || [])) {
      for (const myWindow of (myProf.free_windows || [])) {
        const minutes = overlapMinutes(myWindow, candidateWindow);
        if (minutes > overlap) {
          overlap = minutes;
          firstWindow = candidateWindow;
          overlapStart = myWindow.startTime > candidateWindow.startTime ? myWindow.startTime : candidateWindow.startTime;
          overlapEnd = myWindow.endTime < candidateWindow.endTime ? myWindow.endTime : candidateWindow.endTime;
        }
      }
    }

    const windowLocation = firstWindow
      ? [firstWindow.building, firstWindow.floor].filter(Boolean).join(' · ')
      : '';
    const campus = (candidate.campus || '').trim();

    return {
      id: `match_${candidate.student_code}`,
      name: candidate.full_name,
      studentCode: candidate.student_code,
      avatarLetter: candidate.avatar_letter || candidate.full_name.charAt(0),
      avatarUrl: candidate.avatar_url ?? null,
      avatarColor: candidate.avatar_color ?? null,
      bio: candidate.bio ?? null,
      career: candidate.career,
      cycle: candidate.cycle,
      campus,
      program: candidate.program,
      courseName: matchedCourse,
      sharedCourses,
      sharedWindow: {
        dayName: firstWindow?.dayName ?? '',
        start: overlapStart,
        end: overlapEnd,
        durationMinutes: overlap,
        location: windowLocation || campus
      },
      skills: candidate.skills || [],
      matchScore: score,
      compatibilityPercent: score.overall,
      whatsappPhone: candidate.contact_channels?.whatsapp,
      discordTag: candidate.contact_channels?.discord,
      email: candidate.contact_channels?.email,
    };
  }
