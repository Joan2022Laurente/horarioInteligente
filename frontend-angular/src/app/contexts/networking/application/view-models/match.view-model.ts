import { MatchIntent, StudyBuddyMatch, StudentNetworkingProfile, StudyBeaconRow } from '@domain/models/matching';

export interface MatchVm {
  readonly id: string;
  readonly studentCode: string;
  readonly name: string;
  readonly avatarLetter: string;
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

export function toMatchVm(match: StudyBuddyMatch): MatchVm {
  const sharedWindow = match.sharedWindow;
  const hasWindow = Boolean(sharedWindow?.dayName && sharedWindow.start !== '00:00');
  const cleanPhone = (match.whatsappPhone || '').replace(/\D/g, '');
  const validPhone = /^9\d{8}$/.test(cleanPhone) ? cleanPhone : null;
  const studentCode = (match.studentCode || '').toUpperCase();
  const institutionalEmail = match.email || (studentCode ? `${studentCode.toLowerCase()}@utp.edu.pe` : null);
  const greeting = encodeURIComponent(
    `Hola ${match.name}, hicimos match en Study Match de Horario UTP` +
    (match.courseName ? ` para ${match.courseName}` : '') +
    `. ¿Coordinamos una sesión de estudio?`
  );

  return {
    id: match.id,
    studentCode,
    name: match.name || '',
    avatarLetter: match.avatarLetter || (match.name || '?').charAt(0).toUpperCase(),
    career: match.career || null,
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
  };
}

export function toProfileVm(profile: StudentNetworkingProfile | null): ProfileVm | null {
  if (!profile) return null;
  return {
    studentCode: (profile.student_code || '').toUpperCase(),
    name: profile.full_name || '',
    career: profile.career || null,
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
