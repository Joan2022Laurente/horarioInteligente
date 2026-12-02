import { StudentNetworkingProfile, StudyBuddyMatch, FreeWindow } from '@domain/models/matching';
import { computeDualMatchScore, EMPTY_STUDENT_POOL } from '../networking/matching-engine';

/** Construccion de candidatos de matching: sin textos inventados. */
export function buildMatchFromCandidate(
    myProf: StudentNetworkingProfile,
    candidate: StudentNetworkingProfile
  ): StudyBuddyMatch {
    const score = computeDualMatchScore(myProf, candidate);

    const validWindows = (candidate.free_windows || []).filter(
      win => win.startTime && win.endTime && win.startTime < win.endTime
    );
    const firstWindow: FreeWindow | null =
      validWindows.find(win =>
        (myProf.free_windows || []).some(myWin => myWin.dayNumber === win.dayNumber)
      )
      || validWindows[0]
      || null;

    const matchedCourse = candidate.enrolled_courses?.[0] || '';

    return {
      id: `match_${candidate.student_code}`,
      name: candidate.full_name,
      studentCode: candidate.student_code,
      avatarLetter: candidate.avatar_letter || candidate.full_name.charAt(0),
      avatarUrl: candidate.avatar_url,
      bio: candidate.bio,
      career: candidate.career,
      cycle: candidate.cycle,
      campus: candidate.campus,
      program: candidate.program,
      courseName: matchedCourse,
      sharedWindow: {
        dayName: firstWindow?.dayName ?? '',
        start: firstWindow?.startTime ?? '00:00',
        end: firstWindow?.endTime ?? '00:00',
        durationMinutes: firstWindow ? 90 : 0,
        location: firstWindow
          ? [firstWindow.building, firstWindow.floor].filter(Boolean).join(' · ') || candidate.campus
          : candidate.campus,
        isNow: false
      },
      locationPreference: `${candidate.campus}${firstWindow?.building ? ` (${firstWindow.building})` : ''}`,
      currentGoal: score.reasons[0] || '',
      skills: candidate.skills || [],
      matchScore: score,
      compatibilityPercent: score.overall,
      status: firstWindow ? 'WINDOW_OPEN' as const : 'STUDYING' as const,
      whatsappPhone: candidate.contact_channels?.whatsapp,
      discordTag: candidate.contact_channels?.discord,
      email: candidate.contact_channels?.email,
      modality: 'Presencial' as const
    };
  }

export function generateLocalFallbackMatches(myProf: StudentNetworkingProfile): StudyBuddyMatch[] {
    return EMPTY_STUDENT_POOL.map((candidate: StudentNetworkingProfile) => buildMatchFromCandidate(myProf, candidate));
  }

