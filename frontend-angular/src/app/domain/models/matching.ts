import { StudentProfileRow } from './profile';

export type MatchIntent = 'PROJECT_TEAM' | 'STUDY_BUDDY' | 'EXAM_PREP' | 'COFFEE_CHAT';
export type BeaconStatus = 'ACTIVE' | 'FULL' | 'EXPIRED' | 'CANCELLED';
export type SquadRequestStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED';
export type MutualMatchStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED';
export type BeaconCategory = 'ESTUDIO' | 'PROYECTO' | 'SOCIAL' | 'CAFE';
export type NetworkingPostCategory = 'PROYECTO' | 'IDEA' | 'AVISO' | 'EQUIPO' | 'REUNION';

export type NetworkingPostActorType = 'STUDENT' | 'AGENT';

export type NetworkingMediaKind = 'IMAGE' | 'VIDEO';

export interface NetworkingPostMediaRow {
  id: string;
  kind: NetworkingMediaKind;
  original_url: string;
  thumbnail_url?: string | null;
  width?: number | null;
  height?: number | null;
}

export interface NetworkingPostRow {
  id: string;
  author_code: string;
  actor_type: NetworkingPostActorType;
  is_official_agent: boolean;
  author_name?: string | null;
  author_career?: string | null;
  author_cycle?: number | null;
  author_campus?: string | null;
  avatar_url?: string | null;
  avatar_color?: string | null;
  is_verified: boolean;
  category: NetworkingPostCategory;
  content: string;
  media: NetworkingPostMediaRow[];
  course_name?: string | null;
  beacon_id?: string | null;
  beacon_title?: string | null;
  beacon_location?: string | null;
  beacon_category?: BeaconCategory | null;
  beacon_status?: BeaconStatus | null;
  parent_post_id?: string | null;
  liked_by_me: boolean;
  liked_by_agent: boolean;
  like_count: number;
  can_delete: boolean;
  created_at: string;
}

export interface CreateNetworkingPostDraft {
  category?: NetworkingPostCategory;
  content: string;
  course_name?: string | null;
  beacon_id?: string | null;
  parent_post_id?: string | null;
  /** Ids de media PENDING emitidos por el endpoint de subida (nunca URLs externas). */
  media_ids?: string[];
}

export interface NetworkingPostFilters {
  category?: NetworkingPostCategory | null;
  campus?: string | null;
  authorCode?: string | null;
  course?: string | null;
}

export interface StudyMatchRequestItem {
  id: string;
  requesterCode: string;
  targetCode: string;
  status: MutualMatchStatus;
  createdAt: string;
  respondedAt?: string | null;
  peer?: StudentNetworkingProfile | null;
}

export interface StudyMatchOverview {
  received: StudyMatchRequestItem[];
  sent: StudyMatchRequestItem[];
  acceptedCodes: string[];
}

export interface NetworkingProfileRow {
  student_id: string;
  skills: string[];
  interests: string[];
  match_intent: MatchIntent;
  ghost_mode: boolean;
  updated_at: string;
}

export interface FreeWindow {
  dayNumber: number; // 1 = Lunes, 2 = Martes, ...
  dayName: string;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  campus?: string;
  building?: string;
  floor?: string;
}

export interface StudentNetworkingProfile {
  student_code: string;
  full_name: string;
  avatar_letter?: string;
  avatar_url?: string | null;
  avatar_color?: string | null;
  bio?: string | null;
  career: string;
  campus: string;
  cycle: number;
  program?: string;
  enrolled_courses: string[];
  enrolled_course_codes?: string[];
  free_windows: FreeWindow[];
  skills: string[];
  match_intent?: MatchIntent | null;
  contact_channels?: {
    whatsapp?: string;
    discord?: string;
    email?: string;
  };
  ghost_mode: boolean;
  updated_at?: string;
}

export interface DualMatchScore {
  overall: number; // 0 - 100
  freeWindowScore: number;
  proximityScore: number;
  academicAlignmentScore: number;
  skillsComplementarityScore: number;
  intentAlignmentScore: number;
  reasons: string[];
}

export interface StudyBeaconRow {
  id: string;
  host_id: string;
  host_name?: string;
  host_avatar?: string;
  campus: string;
  category?: BeaconCategory | null;
  location_name: string;
  course_name: string;
  section_code?: string;
  objective: string;
  evaluation_code?: string;
  evaluation_name?: string;
  evaluation_date?: string;
  max_collaborators: number;
  current_collaborators: number;
  is_host?: boolean;
  is_member?: boolean;
  status: BeaconStatus;
  expires_at: string;
  created_at: string;
}

export interface SquadRequestRow {
  id: string;
  sender_id: string;
  sender_name?: string;
  receiver_id: string;
  receiver_name?: string;
  course_name?: string;
  shared_window?: string;
  message?: string;
  status: SquadRequestStatus;
  created_at: string;
}

export interface StudyBuddyMatch {
  id: string;
  name: string;
  studentCode: string;
  avatarLetter: string;
  avatarUrl?: string | null;
  avatarColor?: string | null;
  bio?: string | null;
  career: string;
  cycle: number;
  campus: string;
  program?: string;
  courseName: string;
  /** Todos los cursos en común calculados (orden de la lista del candidato). */
  sharedCourses: string[];
  sectionCode?: string;
  sharedWindow: {
    dayName: string;
    start: string;
    end: string;
    durationMinutes: number;
    location: string;
  };
  skills: string[];
  matchScore: DualMatchScore;
  compatibilityPercent: number;
  whatsappPhone?: string;
  discordTag?: string;
  email?: string;
}

/** Relación del espectador con el dueño del perfil público. */
export type PublicProfileRelation = 'SELF' | 'CONNECTION' | 'PENDING_IN' | 'PENDING_OUT' | 'NONE';

/**
 * Perfil público recortado por el servidor según la relación: sin canales salvo
 * SELF/CONNECTION, y cursos/horario solo como intersección compartida.
 */
export interface PublicStudentProfile {
  student_code: string;
  full_name: string;
  avatar_letter?: string | null;
  avatar_url?: string | null;
  avatar_color?: string | null;
  bio?: string | null;
  career?: string | null;
  campus?: string | null;
  cycle?: number | null;
  skills?: string[] | null;
  match_intent?: string | null;
  relation: PublicProfileRelation;
  shared_courses: string[];
  shared_window_label?: string | null;
  contact_channels?: Record<string, string> | null;
  stats?: {
    posts_count: number;
    beacons_hosted_count: number;
    listings_count: number;
  } | null;
}
