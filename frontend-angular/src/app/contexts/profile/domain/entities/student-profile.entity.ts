import { StudentCode } from '../../../../kernel/index';

export type UserRole = 'ADMIN' | 'STUDENT';

/** Perfil académico + comercial del estudiante. Campos ausentes = null explícito. */
export interface StudentProfileEntity {
  readonly studentCode: StudentCode;
  readonly fullName: string;
  readonly email: string;
  readonly role: UserRole;
  readonly career: string | null;
  readonly campus: string | null;
  readonly currentCycle: number | null;
  readonly phone: string | null;
  readonly socialLink: string | null;
  readonly campusLocation: string | null;
  readonly bio: string | null;
  readonly avatarUrl: string | null;
  readonly avatarColor: string | null;
}

export interface OpenRouterKeySummary {
  readonly id: string;
  readonly label: string;
  readonly maskedKey: string;
  readonly status: 'ACTIVE' | 'ROTATED_COOLDOWN' | 'DISABLED' | string;
  readonly priorityOrder: number;
  readonly currentStreakUses: number;
  readonly lastStreakUses: number;
  readonly totalUses: number;
  readonly rotationCount: number;
  readonly lastUsedAt: string | null;
  readonly lastRotatedAt: string | null;
  readonly lastErrorCode: number | null;
  readonly createdBy: string | null;
  readonly createdAt: string;
}

export interface CreateOpenRouterKeyPayload {
  readonly label: string;
  readonly apiKey: string;
}

export interface SubQKeySummary {
  readonly id: string;
  readonly label: string;
  readonly maskedKey: string;
  readonly status: 'ACTIVE' | 'DISABLED' | string;
  readonly priorityOrder: number;
  readonly totalUses: number;
  readonly lastUsedAt: string | null;
  readonly lastErrorCode: number | null;
  readonly createdBy: string | null;
  readonly createdAt: string;
}

export interface CreateSubQKeyPayload {
  readonly label: string;
  readonly apiKey: string;
}

export interface ProfileDraft {
  readonly phone?: string | null;
  readonly socialLink?: string | null;
  readonly campusLocation?: string | null;
  readonly bio?: string;
  readonly avatarColor?: string | null;
}
