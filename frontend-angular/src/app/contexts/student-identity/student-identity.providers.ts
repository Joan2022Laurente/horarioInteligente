import { Provider } from '@angular/core';
import { KERNEL_PROVIDERS } from '../../kernel/index';
import { HttpAuthGateway } from './infrastructure/http/http-auth-gateway.adapter';
import { SessionStorageAdapter } from './infrastructure/storage/session-storage.adapter';
import { SessionStore } from './application/stores/session.store';
import { AuthFacade } from './application/facades/auth.facade';
import { AUTH_GATEWAY, SESSION_STORAGE } from './student-identity.tokens';

export const STUDENT_IDENTITY_PROVIDERS: Provider[] = [
  ...KERNEL_PROVIDERS,
  { provide: AUTH_GATEWAY, useClass: HttpAuthGateway },
  { provide: SESSION_STORAGE, useClass: SessionStorageAdapter },
  SessionStore,
  AuthFacade,
];
