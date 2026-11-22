import { StudentIdentity } from '../entities/session.entity';

/** Persistencia de sesión: clave tipada y validación al leer. */
export interface SessionStoragePort {
  read(): StudentIdentity | null;
  write(identity: StudentIdentity): void;
  studentCode(): string;
  setStudentCode(code: string): void;
  clear(): void;
  clearAllStudentData(): void;
}
