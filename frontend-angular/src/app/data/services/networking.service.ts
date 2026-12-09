import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of, map, catchError, throwError } from 'rxjs';
import { ApiResponse } from '@domain/models/utp.model';
import {
  CreateNetworkingPostDraft,
  NetworkingPostFilters,
  NetworkingPostMediaRow,
  NetworkingPostRow,
  PublicStudentProfile,
  StudentNetworkingProfile,
  StudyBuddyMatch,
  StudyBeaconRow,
  StudyMatchOverview,
  StudyMatchRequestItem
} from '@domain/models/matching';
import { calculateStudentFreeWindows } from '../networking/matching-engine';
import { getCanonicalCourseKey } from '@data/schedule-parser';
import { environment } from '@env/environment';
import { UiFeedbackService } from '@core/services/ui-feedback.service';
import { ScheduleService } from './schedule.service';
import { getCachedStudentProfile } from '../syllabus/client-storage';
import { buildMatchFromCandidate } from './networking-candidate.helper';
import { getBeacons, createBeacon, joinBeacon, leaveBeacon, deleteBeacon, type CreateBeaconDraft, type NetworkingBeaconContext } from './networking-beacon.helper';

const NETWORKING_CACHE_KEY = 'utp_networking_matches_cache';
const NETWORKING_PROFILE_KEY = 'utp_my_networking_profile';
const NETWORKING_HASH_KEY = 'utp_networking_profile_hash';
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutos TTL

/**
 * Fase 1.0: servicio de Networking Universitario persistido.
 * Los beacons, candidatos y el perfil de networking viven en la base de datos
 * MySQL vía el módulo REST `/api/v1/networking` del backend Spring Boot. Ante
 * un error de red el servicio propaga el fallo y lo notifica al usuario; nunca
 * inventa perfiles ni mesas de estudio.
 */
@Injectable({
  providedIn: 'root'
})
export class NetworkingService {
  private readonly uiFeedback = inject(UiFeedbackService);

  private matchesSignal = signal<StudyBuddyMatch[]>([]);
  readonly matches = this.matchesSignal.asReadonly();

  private beaconsSignal = signal<StudyBeaconRow[]>([]);
  readonly beacons = this.beaconsSignal.asReadonly();

  private myProfileSignal = signal<StudentNetworkingProfile | null>(null);
  readonly myProfile = this.myProfileSignal.asReadonly();
  private profileOwner = '';
  private scheduleLoaded = false;

  constructor(
    private http: HttpClient,
    private scheduleService: ScheduleService
  ) {
    this.profileOwner = this.currentTenantCode();
    this.hydrateFromLocalCache();
    // Inicializar perfil una sola vez en el constructor (fuera del ciclo de renderizado de Angular)
    this.refreshProfile();
  }

  private currentTenantCode(): string {
    const student = getCachedStudentProfile();
    return (student?.studentCode || student?.username || '').trim().toUpperCase();
  }

  /** Impide reutilizar perfil, matches o mesas de una sesión anterior en el mismo navegador. */
  private ensureTenantIsolation(): void {
    const code = this.currentTenantCode();
    if (code === this.profileOwner) return;
    this.profileOwner = code;
    this.myProfileSignal.set(null);
    this.matchesSignal.set([]);
    this.beaconsSignal.set([]);
  }

  /** URL base del mÃ³dulo de networking en el backend Spring Boot. */
  private get apiUrl(): string {
    return `${environment.academicApiUrl}/networking`;
  }

  /** Aísla cada caché local por estudiante autenticado (multi-tenant en el navegador). */
  private tenantKey(prefix: string): string | null {
    const student = getCachedStudentProfile();
    const code = (student?.studentCode || student?.username || '').trim().toUpperCase();
    return code ? `${prefix}_${code}` : null;
  }

  private hydrateFromLocalCache(): void {
    try {
      const profileKey = this.tenantKey(NETWORKING_PROFILE_KEY);
      const rawProf = profileKey ? localStorage.getItem(profileKey) : null;
      if (rawProf) {
        this.myProfileSignal.set(JSON.parse(rawProf));
      }
      const cacheKey = this.tenantKey(NETWORKING_CACHE_KEY);
      const rawMatches = cacheKey ? localStorage.getItem(cacheKey) : null;
      if (rawMatches) {
        const parsed = JSON.parse(rawMatches);
        if (parsed.timestamp && Date.now() - parsed.timestamp < CACHE_TTL_MS && parsed.data) {
          this.matchesSignal.set(parsed.data);
        }
      }
    } catch {}
  }

  /**
   * Obtiene el perfil de networking actual sin mutar seÃ±ales en tiempo de renderizado (evita NG0600).
   */
  getMyProfile(): StudentNetworkingProfile {
    this.ensureTenantIsolation();
    const current = this.myProfileSignal();
    if (current) {
      return current;
    }
    return this.refreshProfile();
  }

  /**
   * Regenera el perfil de networking del alumno autenticado calculando automáticamente sus ventanas libres.
   * Las preferencias (skills, intención, ghost) se toman del perfil remoto si existe o del último guardado local.
   */
  refreshProfile(remoteProfile: StudentNetworkingProfile | null = null): StudentNetworkingProfile {
    const cached = this.myProfileSignal();
    const preferences = remoteProfile ?? cached;
    const student = getCachedStudentProfile();
    const interval = this.scheduleService.currentInterval();
    const events = interval?.events || [];
    const hasSchedule = interval !== null && events.length > 0;
    this.scheduleLoaded = hasSchedule;

    // Pares nombre+código desde UNA sola fuente y orden (catálogo primero, sesiones
    // solo para cursos ausentes del catálogo): enrolled_courses[i] ↔ enrolled_course_codes[i]
    // siempre describen el mismo curso. Antes salían de iteraciones distintas y las
    // listas quedaban desalineadas por posición.
    const codeByCourseKey = new Map<string, string>();
    for (const course of interval?.courses ?? []) {
      const key = getCanonicalCourseKey(course.name || '');
      if (key && course.code) codeByCourseKey.set(key, course.code);
    }
    const coursePairs: { name: string; code: string }[] = [];
    if (hasSchedule) {
      const seenKeys = new Set<string>();
      const pushPair = (rawName: string | undefined, rawCode: string | undefined): void => {
        const name = (rawName || '').trim();
        if (!name) return;
        const key = getCanonicalCourseKey(name);
        if (!key || seenKeys.has(key)) return;
        seenKeys.add(key);
        coursePairs.push({ name, code: (rawCode || '').trim() });
      };
      for (const course of interval?.courses ?? []) {
        pushPair(course.name, course.code);
      }
      for (const event of events) {
        const name = event.metadata?.courseName || event.title;
        pushPair(name, codeByCourseKey.get(getCanonicalCourseKey(name || '')) || event.metadata?.courseId);
      }
    }
    const enrolledCourses = hasSchedule
      ? coursePairs.map((pair) => pair.name)
      : (preferences?.enrolled_courses ?? []);
    const enrolledCourseCodes = hasSchedule
      ? coursePairs.map((pair) => pair.code)
      : (preferences?.enrolled_course_codes ?? []);

    const studentCode = (student?.studentCode || student?.username || preferences?.student_code || '').toUpperCase();
    const campus = this.pickText(student?.campus, preferences?.campus);
    const freeWindows = hasSchedule
      ? calculateStudentFreeWindows(events, campus)
      : (preferences?.free_windows ?? []);

    const fullName = this.pickText(student?.fullName, student?.name, preferences?.full_name);
    const profile: StudentNetworkingProfile = {
      student_code: studentCode,
      full_name: fullName,
      avatar_letter: (fullName.charAt(0) || '?').toUpperCase(),
      avatar_url: student?.avatarUrl ?? preferences?.avatar_url ?? null,
      avatar_color: student?.avatarColor ?? preferences?.avatar_color ?? null,
      bio: preferences?.bio ?? null,
      career: this.pickText(student?.career, preferences?.career),
      campus,
      cycle: student?.currentCycle ?? preferences?.cycle ?? 0,
      program: this.pickText(student?.career, preferences?.program),
      enrolled_courses: enrolledCourses,
      enrolled_course_codes: enrolledCourseCodes,
      free_windows: freeWindows,
      skills: preferences?.skills ?? [],
      match_intent: preferences?.match_intent ?? null,
      contact_channels: {
        whatsapp: this.pickText(student?.phoneWhatsapp, preferences?.contact_channels?.whatsapp),
        discord: preferences?.contact_channels?.discord ?? '',
        email: this.pickText(student?.email, preferences?.contact_channels?.email)
      },
      ghost_mode: preferences?.ghost_mode ?? false,
      updated_at: new Date().toISOString()
    };

    this.myProfileSignal.set(profile);
    try {
      const key = this.tenantKey(NETWORKING_PROFILE_KEY);
      if (key) localStorage.setItem(key, JSON.stringify(profile));
    } catch {}
    return profile;
  }

  /** Lee las preferencias persistidas en el servidor y las mezcla con el horario real local. */
  loadProfileFromServer(): Observable<StudentNetworkingProfile | null> {
    this.ensureTenantIsolation();
    return this.http.get<ApiResponse<StudentNetworkingProfile | null>>(`${this.apiUrl}/profile/me`).pipe(
      map(res => {
        if (!res.success) {
          throw new Error(res.error || 'No se pudo leer tu perfil de networking.');
        }
        return this.refreshProfile(res.data ?? null);
      }),
      catchError(err => {
        this.uiFeedback.error('No se pudo leer tu perfil de networking.', err?.error?.message || err?.message);
        return throwError(() => err);
      })
    );
  }

  /**
   * Sincroniza el perfil con el backend (dirty-checking local evita reposts
   * idÃ©nticos) y persiste en MySQL vÃ­a POST /networking/profile/sync.
   * La identidad la decide el token JWT del backend (anti-IDOR), no el cuerpo.
   */
  syncProfile(): Observable<boolean> {
    return this.pushProfile(this.getMyProfile(), this.scheduleLoaded);
  }

  /**
   * Las preferencias locales solo se actualizan cuando el backend confirma la escritura.
   * Si la sincronización falla, el estado mostrado sigue siendo el último guardado real.
   */
  updatePreferences(patch: {
    skills?: string[];
    match_intent?: StudentNetworkingProfile['match_intent'];
    ghost_mode?: boolean;
  }): Observable<boolean> {
    const current = this.getMyProfile();
    const candidate: StudentNetworkingProfile = {
      ...current,
      skills: patch.skills ?? current.skills,
      match_intent: patch.match_intent ?? current.match_intent,
      ghost_mode: patch.ghost_mode ?? current.ghost_mode,
      updated_at: new Date().toISOString()
    };
    // Guardar preferencias nunca debe tocar cursos ni ventanas: el backend conserva lo persistido.
    return this.pushProfile(candidate, false).pipe(
      map(ok => {
        if (ok) this.persistProfile(candidate);
        return ok;
      })
    );
  }

  private pushProfile(profile: StudentNetworkingProfile, includeSchedule: boolean): Observable<boolean> {
    const payload = {
      ...profile,
      enrolled_courses: includeSchedule ? profile.enrolled_courses : null,
      enrolled_course_codes: includeSchedule ? (profile.enrolled_course_codes ?? []) : null,
      free_windows: includeSchedule ? profile.free_windows : null,
    };
    const currentHash = JSON.stringify({
      name: payload.full_name,
      campus: payload.campus,
      career: payload.career,
      cycle: payload.cycle,
      courses: payload.enrolled_courses,
      courseCodes: payload.enrolled_course_codes,
      windows: payload.free_windows,
      skills: payload.skills,
      intent: payload.match_intent,
      ghost: payload.ghost_mode
    });

    const hashKey = this.tenantKey(NETWORKING_HASH_KEY);
    const lastHash = hashKey ? localStorage.getItem(hashKey) : null;
    if (hashKey && lastHash === currentHash) {
      return of(true);
    }

    return this.http.post<ApiResponse<StudentNetworkingProfile>>(
      `${this.apiUrl}/profile/sync`,
      payload
    ).pipe(
      map(res => {
        if (!res.success || !res.data) {
          this.uiFeedback.error('No se pudo sincronizar el perfil de networking.', res.error);
          return false;
        }
        // Solo se marca como sincronizado cuando el backend confirma la escritura.
        if (hashKey) localStorage.setItem(hashKey, currentHash);
        return true;
      }),
      catchError(err => {
        this.uiFeedback.error('No se pudo sincronizar el perfil de networking.', err?.error?.message || err?.message);
        return of(false);
      })
    );
  }

  private persistProfile(profile: StudentNetworkingProfile): void {
    this.myProfileSignal.set(profile);
    try {
      const key = this.tenantKey(NETWORKING_PROFILE_KEY);
      if (key) localStorage.setItem(key, JSON.stringify(profile));
    } catch {}
  }

  private pickText(...values: Array<string | null | undefined>): string {
    for (const value of values) {
      if (value != null && value.trim() !== '') return value.trim();
    }
    return '';
  }

  /**
   * Obtiene compañeros compatibles mediante Matching Dual Multidimensional.
   * Los candidatos provienen de perfiles REALES de la base de datos
   * (GET /networking/profiles, sin ghost y excluyendo al consultante).
   * Fail-fast: propaga errores HTTP reales sin inyectar candidatos falsos.
   */
  getDualMatches(forceRefresh = false): Observable<StudyBuddyMatch[]> {
    this.ensureTenantIsolation();
    // 1. Verificar si hay caché fresca
    const cached = this.matchesSignal();
    if (!forceRefresh && cached.length > 0) {
      const cacheKey = this.tenantKey(NETWORKING_CACHE_KEY);
      const raw = cacheKey ? localStorage.getItem(cacheKey) : null;
      if (raw) {
        const { timestamp } = JSON.parse(raw);
        if (Date.now() - timestamp < CACHE_TTL_MS) {
          return of(cached);
        }
      }
    }

    const myProf = this.getMyProfile();

    return this.http.get<ApiResponse<StudentNetworkingProfile[]>>(
      `${this.apiUrl}/profiles`
    ).pipe(
      map(res => {
        if (!res.success || !res.data) {
          throw new Error(res.error || 'Perfiles de networking no disponibles.');
        }
        const candidates = res.data.filter(candidate =>
          candidate.student_code && candidate.student_code.toUpperCase() !== myProf.student_code.toUpperCase()
        );
        const matches = candidates
          .map(candidate => buildMatchFromCandidate(myProf, candidate))
          .sort((a, b) => b.compatibilityPercent - a.compatibilityPercent);
        this.publishMatches(matches);
        return matches;
      }),
      catchError(err => {
        console.warn('[NetworkingService] Error consultando perfiles reales:', err?.message || err);
        return throwError(() => new Error(err?.error?.message || err?.message || 'No fue posible cargar los perfiles de networking.'));
      })
    );
  }

  private publishMatches(matches: StudyBuddyMatch[]): void {
    this.matchesSignal.set(matches);
    const key = this.tenantKey(NETWORKING_CACHE_KEY);
    if (key) {
      localStorage.setItem(key, JSON.stringify({
        timestamp: Date.now(),
        data: matches
      }));
    }
  }

  private beaconContext(): NetworkingBeaconContext {
    return { http: this.http, apiUrl: this.apiUrl, beaconsSignal: this.beaconsSignal, uiFeedback: this.uiFeedback, getMyProfile: () => this.getMyProfile() };
  }

  getBeacons(): Observable<StudyBeaconRow[]> { return getBeacons(this.beaconContext()); }
  createBeacon(beacon: CreateBeaconDraft): Observable<StudyBeaconRow | null> { return createBeacon(this.beaconContext(), beacon); }
  joinBeacon(beaconId: string): Observable<StudyBeaconRow | null> { return joinBeacon(this.beaconContext(), beaconId); }
  leaveBeacon(beaconId: string): Observable<StudyBeaconRow | null> { return leaveBeacon(this.beaconContext(), beaconId); }
  deleteBeacon(beaconId: string): Observable<boolean> { return deleteBeacon(this.beaconContext(), beaconId); }

  getPosts(filters: NetworkingPostFilters): Observable<readonly NetworkingPostRow[]> {
    let params = new HttpParams();
    if (filters.category) params = params.set('category', filters.category);
    if (filters.campus) params = params.set('campus', filters.campus);
    if (filters.authorCode) params = params.set('authorCode', filters.authorCode);
    if (filters.course) params = params.set('course', filters.course);

    return this.http.get<ApiResponse<NetworkingPostRow[]>>(`${this.apiUrl}/posts`, { params }).pipe(
      map(res => {
        if (!res.success || !res.data) {
          throw new Error(res.error || 'No se pudieron cargar las publicaciones.');
        }
        return res.data;
      }),
      catchError(err => {
        return throwError(() => new Error(
          err?.error?.error || err?.error?.message || err?.message || 'No se pudieron cargar las publicaciones.'
        ));
      })
    );
  }

  createPost(draft: CreateNetworkingPostDraft, asAgent: boolean): Observable<NetworkingPostRow> {
    return this.http.post<ApiResponse<NetworkingPostRow>>(
      `${this.apiUrl}/posts?asAgent=${asAgent ? 'true' : 'false'}`, draft
    ).pipe(
      map(res => {
        if (!res.success || !res.data) {
          throw new Error(res.error || 'No se pudo crear la publicación.');
        }
        return res.data;
      }),
      catchError(err => {
        const msg = err?.error?.error || err?.error?.message || err?.message || 'No se pudo crear la publicación.';
        this.uiFeedback.error('No se pudo crear la publicación.', msg);
        return throwError(() => new Error(msg));
      })
    );
  }

  /** Sube la pareja WebP ya optimizada; la media queda PENDING hasta crear el post con su id. */
  uploadPostMedia(original: Blob, thumbnail: Blob, fileName: string): Observable<NetworkingPostMediaRow> {
    const formData = new FormData();
    const safeName = (fileName || 'imagen').replace(/\.[^.]+$/, '') || 'imagen';
    formData.append('original', original, `${safeName}.webp`);
    formData.append('thumbnail', thumbnail, `${safeName}_thumb.webp`);
    return this.http.post<ApiResponse<NetworkingPostMediaRow>>(`${this.apiUrl}/media`, formData).pipe(
      map(res => {
        if (!res.success || !res.data?.id || !res.data?.original_url) {
          throw new Error(res.error || 'El servidor no confirmó la subida de la imagen.');
        }
        return res.data;
      }),
      catchError(err => {
        const msg = err?.error?.error || err?.error?.message || err?.message || 'No se pudo subir la imagen.';
        return throwError(() => new Error(msg));
      })
    );
  }

  /** Limpieza de una media PENDING propia (adjunto aún no publicado). */
  deletePendingMedia(mediaId: string): Observable<boolean> {
    return this.http.delete<ApiResponse<void>>(`${this.apiUrl}/media/${encodeURIComponent(mediaId)}`).pipe(
      map(res => {
        if (!res.success) {
          throw new Error(res.error || 'No se pudo eliminar la imagen subida.');
        }
        return true;
      }),
      catchError(err => {
        const msg = err?.error?.error || err?.error?.message || err?.message || 'No se pudo eliminar la imagen subida.';
        return throwError(() => new Error(msg));
      })
    );
  }

  /** Perfil público recortado por relación en el servidor (sin canales salvo conexión). */
  getPublicProfile(code: string): Observable<PublicStudentProfile> {
    return this.http.get<ApiResponse<PublicStudentProfile>>(
      `${this.apiUrl}/profiles/${encodeURIComponent(code)}`,
    ).pipe(
      map(res => {
        if (!res.success || !res.data) {
          throw new Error(res.error || 'No se pudo cargar el perfil.');
        }
        return res.data;
      }),
      catchError(err => {
        const msg = err?.error?.error || err?.error?.message || err?.message || 'No se pudo cargar el perfil.';
        return throwError(() => new Error(msg));
      })
    );
  }

  togglePostLike(id: string, asAgent: boolean): Observable<NetworkingPostRow> {
    return this.http.post<ApiResponse<NetworkingPostRow>>(
      `${this.apiUrl}/posts/${encodeURIComponent(id)}/like?asAgent=${asAgent ? 'true' : 'false'}`,
      {}
    ).pipe(
      map(res => {
        if (!res.success || !res.data) {
          throw new Error(res.error || 'No se pudo actualizar el like.');
        }
        return res.data;
      }),
      catchError(err => {
        const msg = err?.error?.error || err?.error?.message || err?.message || 'No se pudo actualizar el like.';
        this.uiFeedback.error('No se pudo actualizar el like.', msg);
        return throwError(() => new Error(msg));
      })
    );
  }

  deletePost(id: string): Observable<boolean> {
    return this.http.delete<ApiResponse<void>>(`${this.apiUrl}/posts/${encodeURIComponent(id)}`).pipe(
      map(res => {
        if (!res.success) {
          throw new Error(res.error || 'No se pudo eliminar la publicación.');
        }
        return true;
      }),
      catchError(err => {
        const msg = err?.error?.error || err?.error?.message || err?.message || 'No se pudo eliminar la publicación.';
        this.uiFeedback.error('No se pudo eliminar la publicación.', msg);
        return throwError(() => new Error(msg));
      })
    );
  }

  getMatchOverview(): Observable<StudyMatchOverview> {
    return this.http.get<ApiResponse<StudyMatchOverview>>(`${this.apiUrl}/matches`).pipe(
      map(res => {
        if (!res.success || !res.data) {
          throw new Error(res.error || 'No se pudieron cargar las solicitudes de match.');
        }
        return res.data;
      }),
      catchError(err => {
        return throwError(() => new Error(err?.error?.error || err?.error?.message || err?.message || 'No se pudieron cargar las solicitudes de match.'));
      })
    );
  }

  requestMatch(targetCode: string): Observable<StudyMatchRequestItem> {
    return this.http.post<ApiResponse<StudyMatchRequestItem>>(`${this.apiUrl}/matches/request`, { targetCode }).pipe(
      map(res => {
        if (!res.success || !res.data) {
          throw new Error(res.error || 'No se pudo enviar la solicitud de match.');
        }
        return res.data;
      }),
      catchError(err => {
        const msg = err?.error?.error || err?.error?.message || err?.message || 'No se pudo enviar la solicitud de match.';
        this.uiFeedback.error('No se pudo enviar la solicitud.', msg);
        return throwError(() => new Error(msg));
      })
    );
  }

  respondToMatch(requestId: string, action: 'ACCEPT' | 'REJECT'): Observable<StudyMatchRequestItem> {
    return this.http.post<ApiResponse<StudyMatchRequestItem>>(
      `${this.apiUrl}/matches/${encodeURIComponent(requestId)}/respond`,
      { action }
    ).pipe(
      map(res => {
        if (!res.success || !res.data) {
          throw new Error(res.error || 'No se pudo responder la solicitud de match.');
        }
        return res.data;
      }),
      catchError(err => {
        const msg = err?.error?.error || err?.error?.message || err?.message || 'No se pudo responder la solicitud.';
        this.uiFeedback.error('No se pudo responder la solicitud.', msg);
        return throwError(() => new Error(msg));
      })
    );
  }
}
