import { StudyBuddyMatch, StudentNetworkingProfile } from '@domain/models/matching';

export interface MatchVm {
  readonly id: string;
  readonly name: string;
  readonly avatarLetter: string;
  readonly career: string | null;
  readonly cycleLabel: string | null;
  readonly campus: string | null;
  readonly courseName: string;
  readonly sharedWindow: string;
  readonly compatibility: number | null;
  readonly skills: readonly string[];
  readonly goal: string | null;
}

export interface ProfileVm {
  readonly name: string;
  readonly career: string | null;
  readonly campus: string | null;
  readonly cycleLabel: string | null;
  readonly skills: readonly string[];
}

export function toMatchVm(match: StudyBuddyMatch): MatchVm {
  const sharedWindow = match.sharedWindow;
  return {
    id: match.id,
    name: match.name || '',
    avatarLetter: match.avatarLetter || (match.name || '?').charAt(0).toUpperCase(),
    career: match.career || null,
    cycleLabel: match.cycle > 0 ? `Ciclo ${match.cycle}` : null,
    campus: match.campus || null,
    courseName: match.courseName || '',
    sharedWindow: sharedWindow ? `${sharedWindow.dayName} ${sharedWindow.start} – ${sharedWindow.end}` : '—',
    compatibility: typeof match.compatibilityPercent === 'number' ? match.compatibilityPercent : null,
    skills: match.skills || [],
    goal: match.currentGoal || null,
  };
}

export function toProfileVm(profile: StudentNetworkingProfile | null): ProfileVm | null {
  if (!profile) return null;
  return {
    name: profile.full_name || '',
    career: profile.career || null,
    campus: profile.campus || null,
    cycleLabel: profile.cycle > 0 ? `Ciclo ${profile.cycle}` : null,
    skills: profile.skills || [],
  };
}
