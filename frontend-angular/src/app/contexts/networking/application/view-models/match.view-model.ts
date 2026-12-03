import { MatchIntent, StudyBuddyMatch, StudentNetworkingProfile, StudyBeaconRow } from '@domain/models/matching';

export interface MatchVm {
  readonly id: string;
  readonly studentCode: string;
  readonly name: string;
  readonly avatarLetter: string;
  readonly avatarUrl: string | null;
  readonly bio: string | null;
  readonly career: string | null;
  readonly cycleLabel: string | null;
  readonly campus: string | null;
  readonly courseName: string;
  readonly sharedWindow: string;
  readonly windowLocation: string | null;
  readonly compatibility: number | null;
  readonly skills: readonly string[];
  readonly goal: string | null;
  readonly reasons: readonly string[];
  readonly hasSharedWindow: boolean;
  readonly hasSharedCourse: boolean;
  readonly whatsappPhone: string | null;
  readonly whatsappUrl: string | null;
  readonly teamsUrl: string | null;
  readonly email: string | null;
  readonly isMascot: boolean;
}

export interface ProfileVm {
  readonly studentCode: string;
  readonly name: string;
  readonly career: string | null;
  readonly campus: string | null;
  readonly cycleLabel: string | null;
  readonly skills: readonly string[];
  readonly matchIntent: MatchIntent;
  readonly ghostMode: boolean;
  readonly enrolledCourses: readonly string[];
  readonly whatsapp: string | null;
}

export interface BeaconVm {
  readonly id: string;
  readonly hostId: string;
  readonly hostName: string;
  readonly hostAvatar: string;
  readonly isHost: boolean;
  readonly campus: string;
  readonly locationName: string;
  readonly courseName: string;
  readonly objective: string;
  readonly currentCollaborators: number;
  readonly maxCollaborators: number;
  readonly isFull: boolean;
  readonly status: string;
}

const LOWER_CONNECTORS = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'e', 'en']);

function toEditorialCase(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw
    .trim()
    .split(/\s+/)
    .map((word, idx) => {
      const lower = word.toLowerCase();
      if (idx > 0 && LOWER_CONNECTORS.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

export function toMatchVm(match: StudyBuddyMatch): MatchVm {
  const sharedWindow = match.sharedWindow;
  const hasWindow = Boolean(
    sharedWindow?.dayName && sharedWindow.start !== '00:00' && sharedWindow.start < sharedWindow.end
  );
  const cleanPhone = (match.whatsappPhone || '').replace(/\D/g, '');
  const validPhone = /^9\d{8}$/.test(cleanPhone) ? cleanPhone : null;
  const studentCode = (match.studentCode || '').toUpperCase();
  const isMascot = studentCode === 'UTOPIK_MASCOT';
  const institutionalEmail = isMascot ? null : (match.email || null);
  const displayName = toEditorialCase(match.name);
  const displayCareer = toEditorialCase(match.career) || null;
  const greeting = encodeURIComponent(
    `Hola ${displayName}, hicimos match en Study Match de Horario UTP` +
    (match.courseName ? ` para ${match.courseName}` : '') +
    `. ¿Coordinamos una sesión de estudio?`
  );

  return {
    id: match.id,
    studentCode,
    name: displayName,
    avatarLetter: match.avatarLetter || (displayName || '?').charAt(0).toUpperCase(),
    avatarUrl: match.avatarUrl || null,
    bio: match.bio?.trim() || null,
    career: displayCareer,
    cycleLabel: match.cycle > 0 ? `Ciclo ${match.cycle}` : null,
    campus: match.campus || null,
    courseName: match.courseName || '',
    sharedWindow: hasWindow ? `${sharedWindow.dayName} ${sharedWindow.start} – ${sharedWindow.end}` : 'Horario flexible',
    windowLocation: sharedWindow?.location && sharedWindow.location !== '—' ? sharedWindow.location : null,
    compatibility: typeof match.compatibilityPercent === 'number' ? match.compatibilityPercent : null,
    skills: match.skills || [],
    goal: match.currentGoal || null,
    reasons: match.matchScore?.reasons || [],
    hasSharedWindow: (match.matchScore?.freeWindowScore ?? 0) >= 30,
    hasSharedCourse: (match.matchScore?.academicAlignmentScore ?? 0) > 0,
    whatsappPhone: validPhone,
    whatsappUrl: validPhone ? `https://wa.me/51${validPhone}?text=${greeting}` : null,
    teamsUrl: institutionalEmail ? `https://teams.microsoft.com/l/chat/0/0?users=${encodeURIComponent(institutionalEmail)}` : null,
    email: institutionalEmail,
    isMascot,
  };
}

export function toProfileVm(profile: StudentNetworkingProfile | null): ProfileVm | null {
  if (!profile) return null;
  return {
    studentCode: (profile.student_code || '').toUpperCase(),
    name: toEditorialCase(profile.full_name),
    career: toEditorialCase(profile.career) || null,
    campus: profile.campus || null,
    cycleLabel: profile.cycle > 0 ? `Ciclo ${profile.cycle}` : null,
    skills: profile.skills || [],
    matchIntent: profile.match_intent || 'PROJECT_TEAM',
    ghostMode: Boolean(profile.ghost_mode),
    enrolledCourses: profile.enrolled_courses || [],
    whatsapp: profile.contact_channels?.whatsapp || null,
  };
}

export function toBeaconVm(beacon: StudyBeaconRow, myCode: string): BeaconVm {
  const hostId = (beacon.host_id || '').toUpperCase();
  const isHost = Boolean(myCode) && hostId === myCode.toUpperCase();
  const current = beacon.current_collaborators ?? 1;
  const max = beacon.max_collaborators ?? 4;
  return {
    id: beacon.id,
    hostId,
    hostName: beacon.host_name || hostId || 'Estudiante UTP',
    hostAvatar: beacon.host_avatar || (beacon.host_name || 'U').charAt(0).toUpperCase(),
    isHost,
    campus: beacon.campus || 'Campus UTP',
    locationName: beacon.location_name || 'Campus',
    courseName: beacon.course_name || 'Estudio grupal',
    objective: beacon.objective || 'Repaso y resolución de dudas',
    currentCollaborators: current,
    maxCollaborators: max,
    isFull: current >= max || beacon.status === 'FULL',
    status: beacon.status || 'ACTIVE',
  };
}
