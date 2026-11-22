import { StudentCode } from '../../../../kernel/index';

/** Perfil académico + comercial del estudiante. Campos ausentes = null explícito. */
export interface StudentProfileEntity {
  readonly studentCode: StudentCode;
  readonly fullName: string;
  readonly email: string;
  readonly career: string | null;
  readonly campus: string | null;
  readonly currentCycle: number | null;
  readonly phone: string | null;
  readonly socialLink: string | null;
  readonly campusLocation: string | null;
  readonly bio: string | null;
  readonly avatarUrl: string | null;
}

export interface ProfileDraft {
  readonly phone: string | null;
  readonly socialLink: string | null;
  readonly campusLocation: string | null;
  readonly bio: string;
}
