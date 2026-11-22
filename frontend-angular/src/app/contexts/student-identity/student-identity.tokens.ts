import { InjectionToken } from '@angular/core';
import { AuthGatewayPort } from './domain/ports/auth-gateway.port';
import { SessionStoragePort } from './domain/ports/session-storage.port';

export const AUTH_GATEWAY = new InjectionToken<AuthGatewayPort>('student-identity.AuthGateway');
export const SESSION_STORAGE = new InjectionToken<SessionStoragePort>('student-identity.SessionStorage');
