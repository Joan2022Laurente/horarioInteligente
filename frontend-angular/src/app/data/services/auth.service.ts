/** @deprecated Strangler Fase 3: la lógica de sesión vive en contexts/student-identity. */
import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { StudentProfile, ApiResponse } from '@domain/models/utp.model';
import { getCachedStudentProfile, saveCachedStudentProfile, clearAllLocalUserData } from '@data/syllabus/client-storage';
import { AppDiagnosticLogger } from '@data/diagnostic-logger';
import { isJwtExpired } from '@core/utils/jwt.utils';
import { environment } from '@env/environment';

/**
 * Fase 0.8: resumen del pipeline Auto-Bootstrap Integral de sesión, entregado
 * por el backend en `POST /auth/bootstrap` (envuelto en ApiResponse). Los datos
 * que muestra el Stepper de Onboarding provienen EXACTAMENTE de este contrato:
 * - `scheduleSynced`: horario lectivo sincronizado desde la pasarela institucional.
 * - `coursesCount`: asignaturas matriculadas detectadas.
 * - `syllabiSynced / syllabiTotal`: sílabos listos sobre el total esperado.
 */
export interface SessionBootstrapResult {
  scheduleSynced: boolean;
  coursesCount: number;
  syllabiSynced: number;
  syllabiTotal: number;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly baseUrl = `${environment.academicApiUrl}/auth`;

  private currentStudentSignal = signal<StudentProfile | null>(null);
  private pendingStudentProfile: StudentProfile | null = null;
  
  readonly currentStudent = this.currentStudentSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.currentStudentSignal() !== null);
  readonly studentName = computed(() => this.currentStudentSignal()?.fullName || this.currentStudentSignal()?.name || '');

  constructor(private http: HttpClient) {
    this.restoreSession();
  }

  login(credentials: { username?: string; password?: string; token?: string }): Observable<ApiResponse<StudentProfile>> {
    console.log('[AuthService] 🔐 Intentando login...');
    return this.http.post<ApiResponse<StudentProfile>>(`${this.baseUrl}/login`, credentials).pipe(
      tap((res) => {
        if (res.success && res.data) {
          const currentCode = (res.data.studentCode || res.data.username || '').toUpperCase();
          const prevCode = (localStorage.getItem('utp_current_student_code') || '').toUpperCase();
          if (prevCode && prevCode !== currentCode) {
            console.log(`[AuthService] 🔄 Estudiante distinto detectado (${prevCode} -> ${currentCode}). Purgando datos anteriores.`);
            clearAllLocalUserData();
          }
          localStorage.setItem('utp_current_student_code', currentCode);

          console.log('[AuthService] ✅ Login exitoso:', {
            studentName: res.data.fullName,
            studentCode: res.data.studentCode,
            hasToken: !!res.data.token,
            cycle: res.data.currentCycle
          });

          // Diagnóstico de origen de datos
          AppDiagnosticLogger.logAuthSource({
            origin: 'API_LOGIN_GATEWAY',
            studentCode: currentCode,
            studentName: res.data.fullName || res.data.name || '',
            career: res.data.career,
            campus: res.data.campus,
            hasToken: !!res.data.token,
          });

          // Guardar credenciales en caché para que el interceptor inyecte Bearer en /auth/bootstrap
          this.pendingStudentProfile = res.data;
          saveCachedStudentProfile({
            id: res.data.id || '',
            name: res.data.fullName || res.data.name || '',
            fullName: res.data.fullName || res.data.name || '',
            studentCode: currentCode,
            username: currentCode,
            email: res.data.email || '',
            userId: res.data.id || '',
            career: res.data.career || '',
            campus: res.data.campus || '',
            currentCycle: res.data.currentCycle || 1,
            role: res.data.role || 'STUDENT',
            token: res.data.token || res.data.accessToken || ''
          });

        }
      })
    );
  }

  /**
   * Fase 0.8: activa formalmente la sesión en la UI y sincroniza signals globales
   * una vez que el pipeline de bootstrap ha concluido sus 4 pasos.
   */
  finalizeLogin(profile?: StudentProfile): void {
    const prof = profile || this.pendingStudentProfile;
    if (prof) {
      this.currentStudentSignal.set(prof);
      localStorage.setItem('utp_auth_profile', JSON.stringify(prof));
      this.pendingStudentProfile = null;
      console.log('[AuthService] 🏁 Sesión finalizada y activada en el sistema:', prof.studentCode || prof.username);
    }
  }

  updateProfile(updated: StudentProfile): void {
    const current = this.currentStudentSignal();
    const merged: StudentProfile = {
      ...(current || {}),
      ...updated,
      token: current?.token || updated.token,
      name: updated.fullName || updated.name || current?.name || '',
      username: updated.studentCode || updated.username || current?.username || '',
    };
    this.currentStudentSignal.set(merged);
    saveCachedStudentProfile(merged);
    try {
      localStorage.setItem('utp_auth_profile', JSON.stringify(merged));
    } catch (e) {
      console.warn('[AuthService] Error guardando utp_auth_profile:', e);
    }
  }

  /**
   * Cancela el intento de sesión si el usuario aborta durante el onboarding.
   */
  cancelPendingLogin(): void {
    this.pendingStudentProfile = null;
    clearAllLocalUserData();
    localStorage.removeItem('utp_auth_profile');
    localStorage.removeItem('utp_current_student_code');
  }

  /**
   * Fase 0.8: ejecuta el Auto-Bootstrap Integral de la sesión recién autenticada
   * (sincroniza horario oficial y sílabos dentro del backend) y devuelve el resumen
   * del pipeline para alimentar el Stepper de Onboarding en tiempo real del login.
   */
  bootstrapSession(): Observable<ApiResponse<SessionBootstrapResult>> {
    console.log('[AuthService] 🚀 Iniciando Auto-Bootstrap de sesión...');
    return this.http.post<ApiResponse<SessionBootstrapResult>>(`${this.baseUrl}/bootstrap`, {});
  }

  /**
   * Cierra la sesión activa del estudiante y purga credenciales locales.
   */
  logout(): void {
    console.log('[AuthService] 🚪 Cerrando sesión y limpiando credenciales locales...');
    this.currentStudentSignal.set(null);
    // Auditoría 0.9: sin esto, un perfil pendiente de bootstrap sobrevive al logout
    // y `finalizeLogin()` sin argumentos podría reactivarlo (estado zombie).
    this.pendingStudentProfile = null;
    localStorage.removeItem('utp_auth_profile');
    localStorage.removeItem('utp_current_student_code');
    clearAllLocalUserData();
  }

  private restoreSession(): void {
    const cachedProfile = getCachedStudentProfile();
    if (cachedProfile && (cachedProfile.token || cachedProfile.username)) {
      if (!cachedProfile.token || isJwtExpired(cachedProfile.token)) {
        console.warn('[AuthService] Sesión expirada al iniciar; redirigiendo al login.');
        this.logout();
        return;
      }
      console.log('[AuthService] 🔄 Sesión restaurada desde perfil cifrado:', {
        student: cachedProfile.name,
        hasToken: !!cachedProfile.token,
      });
      const legacyRole = (() => {
        try {
          const raw = localStorage.getItem('utp_auth_profile');
          return raw ? (JSON.parse(raw)?.role as string | undefined) : undefined;
        } catch {
          return undefined;
        }
      })();
      const profileData: StudentProfile = {
        id: cachedProfile.userId || '',
        name: cachedProfile.name || '',
        fullName: cachedProfile.name || '',
        username: cachedProfile.username || '',
        studentCode: cachedProfile.username || '',
        email: cachedProfile.email || '',
        career: cachedProfile.career || '',
        campus: cachedProfile.campus || '',
        currentCycle: cachedProfile.currentCycle || 1,
        // El rol define privilegios de UI (ej. publicar como Utopik Agent): nunca perderlo al restaurar.
        role: cachedProfile.role || legacyRole || 'STUDENT',
        token: cachedProfile.token || ''
      };
      this.currentStudentSignal.set(profileData);
      AppDiagnosticLogger.logAuthSource({
        origin: 'LOCAL_CACHE_PROFILE',
        studentCode: profileData.studentCode || profileData.username,
        studentName: profileData.fullName || profileData.name,
        career: profileData.career,
        campus: profileData.campus,
        hasToken: !!profileData.token,
      });
      this.runLegacyStorageMigration();
      return;
    }

    const raw = localStorage.getItem('utp_auth_profile');
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (!parsed?.token || isJwtExpired(parsed.token)) {
          console.warn('[AuthService] Sesión utp_auth_profile expirada al iniciar; redirigiendo al login.');
          this.logout();
          return;
        }
        console.log('[AuthService] 🔄 Sesión restaurada desde utp_auth_profile:', {
          student: parsed.fullName || parsed.name,
          hasToken: !!parsed.token,
        });
        this.currentStudentSignal.set(parsed);
        this.runLegacyStorageMigration();
      } catch {
        localStorage.removeItem('utp_auth_profile');
      }
    } else {
      console.log('[AuthService] ℹ️ No hay sesión activa en localStorage.');
    }
  }

  /**
   * Saneamiento y migración silenciosa para usuarios que ingresaron antes de la actualización
   */
  private runLegacyStorageMigration(): void {
    if (typeof window === 'undefined') return;
    const MIGRATION_KEY = 'utp_storage_version';
    if (localStorage.getItem(MIGRATION_KEY) === 'v3_ddd_mysql') {
      return;
    }

    console.log('[AuthService] 🧹 Ejecutando migración de almacenamiento a v3_ddd_mysql...');
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('utp_syllabus_')) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
      localStorage.setItem(MIGRATION_KEY, 'v3_ddd_mysql');
      console.log('[AuthService] ✅ Migración completada: Sílabos huérfanos anteriores purgados.');
    } catch (e: any) {
      console.warn('[AuthService] ℹ️ Error en migración de almacenamiento:', e.message);
    }
  }
}
