/** student-identity.- API pública única. */
export { LoginPageComponent } from './ui/containers/login-page.component';
export { AuthFacade } from './application/facades/auth.facade';
export { SessionStore } from './application/stores/session.store';
export { STUDENT_IDENTITY_PROVIDERS } from './student-identity.providers';

export type { SessionPhase, StudentIdentity, StepItem, BootstrapSummary } from './domain/entities/session.entity';
export { INITIAL_STEPS, withStepStatus } from './domain/entities/session.entity';
export { Credentials } from './domain/value-objects/credentials.vo';
export type { AuthGatewayPort, LoginResult, BootstrapResult } from './domain/ports/auth-gateway.port';
export type { SessionStoragePort } from './domain/ports/session-storage.port';
