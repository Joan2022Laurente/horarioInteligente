import { Observable } from 'rxjs';
import { BootstrapSummary, StudentIdentity } from '../entities/session.entity';

export interface LoginResult {
  readonly success: boolean;
  readonly identity: StudentIdentity | null;
  readonly error: string | null;
}

export interface BootstrapResult {
  readonly success: boolean;
  readonly summary: BootstrapSummary | null;
  readonly error: string | null;
}

/** Pasarela de autenticación. Contratos REST /auth/* sin cambios. */
export interface AuthGatewayPort {
  login(username: string, password: string): Observable<LoginResult>;
  bootstrap(): Observable<BootstrapResult>;
  finalize(): void;
  cancel(): void;
  logout(): void;
  refreshSchedule(): void;
}
