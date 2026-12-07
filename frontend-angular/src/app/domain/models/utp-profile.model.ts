export interface StudentProfile {
  id?: string;
  name: string;
  fullName?: string;
  studentCode?: string;
  username: string; // ej. uXXXXXXX
  email: string;
  userId?: string;
  tenantId?: string;
  role?: string;
  token?: string;
  accessToken?: string;
  refreshToken?: string;
  avatarUrl?: string | null;
  avatarColor?: string | null;
  phoneWhatsapp?: string;
  socialLink?: string;
  campusLocation?: string;
  bio?: string;
  dni?: string;
  career?: string;
  campus?: string;
  currentCycle?: number;
  peopleCode?: string;
  enrolledCourseCodes?: string[];
}

export interface UpdateProfileRequest {
  phoneWhatsapp?: string;
  avatarUrl?: string;
  avatarColor?: string;
  socialLink?: string;
  campusLocation?: string;
  bio?: string;
}

