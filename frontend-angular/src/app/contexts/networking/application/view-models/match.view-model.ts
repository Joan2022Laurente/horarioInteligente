import { BeaconCategory, BeaconStatus, MatchIntent, StudyBuddyMatch, StudentNetworkingProfile, StudyBeaconRow } from '@domain/models/matching';

export interface MatchVm {
  readonly id: string;
  readonly studentCode: string;
  readonly name: string;
  readonly avatarLetter: string;
  readonly avatarUrl: string | null;
  readonly avatarColor: string | null;
  readonly bio: string | null;
  readonly career: string | null;
  readonly cycleLabel: string | null;
  readonly campus: string | null;
  readonly courseName: string;
  readonly sharedCourses: readonly string[];
  readonly sharedWindow: string;
  readonly windowLocation: string | null;
  readonly compatibility: number | null;
  readonly skills: readonly string[];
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
  readonly avatarColor: string | null;
  readonly career: string | null;
  readonly campus: string | null;
  readonly cycleLabel: string | null;
  readonly skills: readonly string[];
  readonly matchIntent: MatchIntent | null;
  readonly ghostMode: boolean;
  readonly enrolledCourses: readonly string[];
  readonly hasCourses: boolean;
  readonly hasFreeWindows: boolean;
}

export interface BeaconVm {
  readonly id: string;
  readonly hostId: string;
  readonly hostName: string;
  readonly hostAvatar: string;
  readonly isHost: boolean;
  readonly isMember: boolean;
  readonly campus: string;
  readonly category: BeaconCategory | null;
  readonly locationName: string;
  readonly courseName: string;
  readonly objective: string;
  readonly evaluationName: string | null;
  readonly evaluationDate: string | null;
  readonly currentCollaborators: number;
  readonly maxCollaborators: number;
  readonly isFull: boolean;
  readonly status: BeaconStatus;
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
    sharedWindow?.dayName && sharedWindow.start && sharedWindow.end && sharedWindow.start < sharedWindow.end
  );
  const cleanPhone = (match.whatsappPhone || '').replace(/\D/g, '');
  const validPhone = /^9\d{8}$/.test(cleanPhone) ? cleanPhone : null;
  const studentCode = (match.studentCode || '').toUpperCase();
  const email = match.email?.trim() || null;
  const teamsEmail = email && /@utp\.edu\.pe$/i.test(email) ? email : null;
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
    avatarUrl: match.avatarUrl ?? null,
    avatarColor: match.avatarColor ?? null,
    bio: match.bio?.trim() || null,
    career: displayCareer,
    cycleLabel: typeof match.cycle === 'number' && match.cycle > 0 ? `Ciclo ${match.cycle}` : null,
    campus: match.campus?.trim() || null,
    courseName: match.courseName || '',
    sharedCourses: match.sharedCourses?.length
      ? match.sharedCourses
      : (match.courseName ? [match.courseName] : []),
    sharedWindow: hasWindow ? `${sharedWindow.dayName} ${sharedWindow.start} – ${sharedWindow.end}` : 'Sin ventana en común',
    windowLocation: sharedWindow?.location && sharedWindow.location !== '—' ? sharedWindow.location : null,
    compatibility: typeof match.compatibilityPercent === 'number' ? match.compatibilityPercent : null,
    skills: match.skills || [],
    hasSharedWindow: (match.matchScore?.freeWindowScore ?? 0) > 0,
    hasSharedCourse: (match.matchScore?.academicAlignmentScore ?? 0) > 0,
    whatsappPhone: validPhone,
    whatsappUrl: validPhone ? `https://wa.me/51${validPhone}?text=${greeting}` : null,
    teamsUrl: teamsEmail ? `https://teams.microsoft.com/l/chat/0/0?users=${encodeURIComponent(teamsEmail)}` : null,
    email,
  };
}

export function toProfileVm(profile: StudentNetworkingProfile | null): ProfileVm | null {
  if (!profile) return null;
  return {
    studentCode: (profile.student_code || '').toUpperCase(),
    name: toEditorialCase(profile.full_name),
    avatarColor: profile.avatar_color ?? null,
    career: toEditorialCase(profile.career) || null,
    campus: profile.campus || null,
    cycleLabel: typeof profile.cycle === 'number' && profile.cycle > 0 ? `Ciclo ${profile.cycle}` : null,
    skills: profile.skills || [],
    matchIntent: profile.match_intent ?? null,
    ghostMode: Boolean(profile.ghost_mode),
    enrolledCourses: profile.enrolled_courses || [],
    hasCourses: (profile.enrolled_courses || []).length > 0 || (profile.enrolled_course_codes || []).length > 0,
    hasFreeWindows: (profile.free_windows || []).length > 0,
  };
}

export function toBeaconVm(beacon: StudyBeaconRow): BeaconVm {
  const hostId = (beacon.host_id || '').toUpperCase();
  const hostName = (beacon.host_name || '').trim() || hostId;
  const current = beacon.current_collaborators;
  const max = beacon.max_collaborators;
  return {
    id: beacon.id,
    hostId,
    hostName,
    hostAvatar: beacon.host_avatar || (hostName || '?').charAt(0).toUpperCase(),
    isHost: Boolean(beacon.is_host),
    isMember: Boolean(beacon.is_member),
    campus: beacon.campus || '',
    category: beacon.category ?? null,
    locationName: beacon.location_name || '',
    courseName: beacon.course_name || '',
    objective: beacon.objective || '',
    evaluationName: beacon.evaluation_name?.trim() ? beacon.evaluation_name.trim() : null,
    evaluationDate: beacon.evaluation_date?.trim() ? beacon.evaluation_date.trim() : null,
    currentCollaborators: current,
    maxCollaborators: max,
    isFull: max <= 0 || beacon.status === 'FULL' || current >= max,
    status: beacon.status,
  };
}
