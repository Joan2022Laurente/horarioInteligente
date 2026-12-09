import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject, Injector } from '@angular/core';
import { catchError, EMPTY, throwError } from 'rxjs';
import { isJwtExpired } from '@core/utils/jwt.utils';
import { getCachedStudentProfile } from '@data/syllabus/client-storage';
import { AuthService } from '@data/services/auth.service';

let isHandlingSessionExpiry = false;

function triggerAutoLogout(injector: Injector): void {
  if (isHandlingSessionExpiry) {
    return;
  }
  isHandlingSessionExpiry = true;
  try {
    injector.get(AuthService).logout();
  } finally {
    queueMicrotask(() => {
      isHandlingSessionExpiry = false;
    });
  }
}

/**
 * Interceptor funcional HTTP que inyecta automáticamente el token JWT Bearer
 * y el encabezado de identidad x-user-id en todas las solicitudes salientes al backend Spring Boot.
 * Solo cierra la sesión si el JWT expiró localmente o si un endpoint de autenticación
 * lo rechaza (401 en /auth/): un 401/403 de un recurso (p. ej. un sílabo no autorizado
 * en PAO) se propaga como error visible y jamás expulsa al usuario.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const injector = inject(Injector);
  const isLoginRequest = req.url.includes('/auth/login');
  const profile = getCachedStudentProfile();

  if (!isLoginRequest && profile?.token && isJwtExpired(profile.token)) {
    triggerAutoLogout(injector);
    return EMPTY;
  }

  let outgoingReq = req;
  const hasExplicitAuth =
    req.headers.has('Authorization') && !req.headers.get('Authorization')?.includes('Bearer undefined');

  if (!hasExplicitAuth && profile?.token) {
    const studentCode = (profile.studentCode || profile.username || '').toUpperCase();
    outgoingReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${profile.token}`,
        ...(studentCode ? { 'x-user-id': studentCode } : {})
      }
    });
  }

  return next(outgoingReq).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && !isLoginRequest) {
        const status = err.status;
        const isAuthEndpoint = req.url.includes('/auth/');
        const tokenExpired = isJwtExpired(profile?.token);
        const isExpiredSession = tokenExpired || (status === 401 && isAuthEndpoint);
        if (isExpiredSession) {
          triggerAutoLogout(injector);
        }
      }
      return throwError(() => err);
    })
  );
};
