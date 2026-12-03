import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of, map, catchError, throwError } from 'rxjs';
import { ApiResponse } from '@domain/models/utp.model';
import {
  StudentNetworkingProfile,
  StudyBuddyMatch,
  StudyBeaconRow,
  StudyMatchOverview,
  StudyMatchRequestItem,
  FreeWindow
} from '@domain/models/matching';
import { calculateStudentFreeWindows } from '../networking/matching-engine';
import { environment } from '@env/environment';
import { UiFeedbackService } from '@core/services/ui-feedback.service';
import { ScheduleService } from './schedule.service';
import { getCachedStudentProfile } from '../syllabus/client-storage';
import { buildMatchFromCandidate } from './networking-candidate.helper';
import { getBeacons, createBeacon, joinBeacon, leaveBeacon, deleteBeacon, type NetworkingBeaconContext } from './networking-beacon.helper';

const NETWORKING_CACHE_KEY = 'utp_networking_matches_cache';
const NETWORKING_PROFILE_KEY = 'utp_my_networking_profile';
const NETWORKING_HASH_KEY = 'utp_networking_profile_hash';
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutos TTL

/**
 * Fase 1.0: servicio de Networking Universitario persistido.
 * Los beacons, candidatos y el perfil de networking viven en la base de datos
 * MySQL vÃ­a el mÃ³dulo REST `/api/v1/networking` del backend Spring Boot. Ante
 * un error de red el servicio devuelve estados vacÃ­os y notifica el fallo al
 * usuario; nunca inventa perfiles ni mesas de estudio.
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

  constructor(
    private http: HttpClient,
    private scheduleService: ScheduleService
  ) {
    this.hydrateFromLocalCache();
    // Inicializar perfil una sola vez en el constructor (fuera del ciclo de renderizado de Angular)
    this.refreshProfile();
  }

  /** URL base del mÃ³dulo de networking en el backend Spring Boot. */
  private get apiUrl(): string {
    return `${environment.academicApiUrl}/networking`;
  }

  private hydrateFromLocalCache(): void {
    try {
      const rawProf = localStorage.getItem(NETWORKING_PROFILE_KEY);
      if (rawProf) {
        this.myProfileSignal.set(JSON.parse(rawProf));
      }
      const rawMatches = localStorage.getItem(NETWORKING_CACHE_KEY);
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
    const current = this.myProfileSignal();
    if (current) {
      return current;
    }
    return this.refreshProfile();
  }

  /**
   * Regenera el perfil de networking del alumno autenticado calculando automÃ¡ticamente sus ventanas libres.
   */
  refreshProfile(): StudentNetworkingProfile {
    const cached = this.myProfileSignal();
    const student = getCachedStudentProfile();
    const interval = this.scheduleService.currentInterval();
    const events = interval?.events || [];

    const enrolledCourses = Array.from(new Set(
      events.map(e => e.metadata?.courseName || e.title)
    ));

    const freeWindows = calculateStudentFreeWindows(events, student?.campus || '');

    const studentCode = (student?.studentCode || student?.username || '').toUpperCase();
    const fullName = student?.fullName || student?.name || studentCode;

    const profile: StudentNetworkingProfile = {
      student_code: studentCode,
      full_name: fullName,
      avatar_letter: (fullName.charAt(0) || 'U').toUpperCase(),
      career: student?.career || '',
      campus: student?.campus || '',
      cycle: student?.currentCycle ?? 0,
      program: student?.career || '',
      enrolled_courses: enrolledCourses,
      free_windows: freeWindows,
      skills: cached?.skills || [],
      match_intent: cached?.match_intent || 'PROJECT_TEAM',
      contact_channels: {
        whatsapp: student?.phoneWhatsapp || cached?.contact_channels?.whatsapp || '',
        discord: cached?.contact_channels?.discord || '',
        email: student?.email || cached?.contact_channels?.email || ''
      },
      ghost_mode: cached?.ghost_mode || false,
      updated_at: new Date().toISOString()
    };

    this.myProfileSignal.set(profile);
    try {
      localStorage.setItem(NETWORKING_PROFILE_KEY, JSON.stringify(profile));
    } catch {}
    return profile;
  }

  /**
   * Sincroniza el perfil con el backend (dirty-checking local evita reposts
   * idÃ©nticos) y persiste en MySQL vÃ­a POST /networking/profile/sync.
   * La identidad la decide el token JWT del backend (anti-IDOR), no el cuerpo.
   */
  syncProfile(): Observable<boolean> {
    const profile = this.getMyProfile();
    const currentHash = JSON.stringify({
      courses: profile.enrolled_courses,
      windows: profile.free_windows,
      skills: profile.skills,
      intent: profile.match_intent,
      ghost: profile.ghost_mode
    });

    const lastHash = localStorage.getItem(NETWORKING_HASH_KEY);
    if (lastHash === currentHash) {
      return of(true);
    }

    return this.http.post<ApiResponse<StudentNetworkingProfile>>(
      `${this.apiUrl}/profile/sync`,
      profile
    ).pipe(
      map(res => {
        if (res.success) {
          // Solo se marca como sincronizado cuando el backend confirma la escritura.
          localStorage.setItem(NETWORKING_HASH_KEY, currentHash);
          console.log('[NetworkingService] Perfil de networking sincronizado en base de datos.');
          return true;
        }
        console.warn('[NetworkingService] El backend rechazÃ³ la sincronizaciÃ³n del perfil:', res.error);
        this.uiFeedback.error('No se pudo sincronizar el perfil de networking.', res.error);
        return false;
      }),
      catchError(err => {
        console.warn('[NetworkingService] Error de red al sincronizar perfil:', err?.message || err);
        this.uiFeedback.error('No se pudo sincronizar el perfil de networking.', err?.message);
        return of(false);
      })
    );
  }

  updatePreferences(patch: {
    skills?: string[];
    match_intent?: StudentNetworkingProfile['match_intent'];
    ghost_mode?: boolean;
  }): Observable<boolean> {
    const current = this.getMyProfile();
    const updated: StudentNetworkingProfile = {
      ...current,
      skills: patch.skills ?? current.skills,
      match_intent: patch.match_intent ?? current.match_intent,
      ghost_mode: patch.ghost_mode ?? current.ghost_mode,
      updated_at: new Date().toISOString()
    };
    this.myProfileSignal.set(updated);
    try {
      localStorage.setItem(NETWORKING_PROFILE_KEY, JSON.stringify(updated));
    } catch {}
    return this.syncProfile();
  }

  /**
   * Obtiene compañeros compatibles mediante Matching Dual Multidimensional.
   * Los candidatos provienen de perfiles REALES de la base de datos
   * (GET /networking/profiles, sin ghost y excluyendo al consultante).
   * Fail-fast: propaga errores HTTP reales sin inyectar candidatos falsos.
   */
  getDualMatches(forceRefresh = false, filterCampus?: string): Observable<StudyBuddyMatch[]> {
    // 1. Verificar si hay caché fresca
    const cached = this.matchesSignal();
    if (!forceRefresh && !filterCampus && cached.length > 0) {
      const raw = localStorage.getItem(NETWORKING_CACHE_KEY);
      if (raw) {
        const { timestamp } = JSON.parse(raw);
        if (Date.now() - timestamp < CACHE_TTL_MS) {
          return of(cached);
        }
      }
    }

    const myProf = this.getMyProfile();
    const params = filterCampus
      ? new HttpParams().set('campus', filterCampus)
      : new HttpParams();

    return this.http.get<ApiResponse<StudentNetworkingProfile[]>>(
      `${this.apiUrl}/profiles`,
      { params }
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
    localStorage.setItem(NETWORKING_CACHE_KEY, JSON.stringify({
      timestamp: Date.now(),
      data: matches
    }));
  }

  private beaconContext(): NetworkingBeaconContext {
    return { http: this.http, apiUrl: this.apiUrl, beaconsSignal: this.beaconsSignal, uiFeedback: this.uiFeedback, getMyProfile: () => this.getMyProfile() };
  }

  getBeacons(): Observable<StudyBeaconRow[]> { return getBeacons(this.beaconContext()); }
  createBeacon(beacon: Partial<StudyBeaconRow>): Observable<StudyBeaconRow | null> { return createBeacon(this.beaconContext(), beacon); }
  joinBeacon(beaconId: string): Observable<StudyBeaconRow | null> { return joinBeacon(this.beaconContext(), beaconId); }
  leaveBeacon(beaconId: string): Observable<StudyBeaconRow | null> { return leaveBeacon(this.beaconContext(), beaconId); }
  deleteBeacon(beaconId: string): Observable<boolean> { return deleteBeacon(this.beaconContext(), beaconId); }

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
