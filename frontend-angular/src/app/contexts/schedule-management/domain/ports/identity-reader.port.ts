/** Lectura mínima de identidad publicada por student-identity. */
export interface IdentityReaderPort {
  studentCode(): string;
  isAuthenticated(): boolean;
}
