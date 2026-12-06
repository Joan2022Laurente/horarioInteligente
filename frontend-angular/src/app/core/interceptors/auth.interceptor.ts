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
 * Si el token expiró o el servidor rechaza la sesión (401/403), cierra la sesión automáticamente
 * para devolver al usuario al formulario de login.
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
        const isExpiredSession =
          status === 401 ||
          (status === 403 && !req.url.includes('/admin/') && (isJwtExpired(profile?.token) || !!profile?.token));
        if (isExpiredSession) {
          triggerAutoLogout(injector);
        }
      }
      return throwError(() => err);
    })
  );
};
