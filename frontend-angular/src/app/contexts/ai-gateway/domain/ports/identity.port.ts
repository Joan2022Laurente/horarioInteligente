import { StudentCode } from '../../../../kernel/index';

/** Identidad publicada por student-identity. Sin código = sesión inexistente. */
export interface AiIdentityPort {
  studentCode(): StudentCode | null;
}
