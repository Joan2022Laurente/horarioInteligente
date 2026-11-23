import { Injectable, computed, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { mapToScheduleInterval, getTodayDateString, syncDailyInBackground, type ScheduleSyncContext } from './schedule-cache.helper';
import { Observable, of, from, catchError, map, firstValueFrom } from 'rxjs';
import { ScheduleInterval, ApiResponse, UTPCurrentInterval, ProcessedCourse, UTPEvent, EnrichmentStatus, Freshness, canSeal } from '@domain/models/utp.model';
import { getProcessedCourses } from '@data/schedule-parser';
import { getCachedCalendarData, saveCachedCalendarData, getCachedStudentProfile, purgeContaminatedCalendarCaches } from '@data/syllabus/client-storage';
import { AppDiagnosticLogger } from '@data/diagnostic-logger';
import { environment } from '@env/environment';
import { UiFeedbackService } from '../../core/services/ui-feedback.service';
import { ScheduleSyncGate } from './schedule-sync-gate';
export type ScheduleSyncStatus = 'idle' | 'loading' | 'success' | 'empty' | 'error';
export type ScheduleLoadState =
  | { status: 'idle'; error?: undefined; lastSync?: undefined; source?: undefined; enrichment?: undefined; freshness?: undefined; snapshotDate?: undefined; retryAfter?: undefined }
  | { status: 'loading'; error?: undefined; lastSync?: undefined; source?: undefined; enrichment?: undefined; freshness?: undefined; snapshotDate?: undefined; retryAfter?: undefined }
  | { status: 'success'; source: 'LOCAL_CACHE' | 'NETWORK'; lastSync?: string; enrichment: EnrichmentStatus; freshness: Freshness; snapshotDate?: string; error?: undefined; retryAfter?: undefined }
  | { status: 'empty'; source: 'NETWORK'; lastSync?: string; enrichment: EnrichmentStatus; freshness: Freshness; snapshotDate?: string; error?: undefined; retryAfter?: undefined }
  | { status: 'error'; error: string; lastSync?: undefined; source?: undefined; enrichment?: undefined; freshness?: undefined; snapshotDate?: undefined; retryAfter?: number };
@Injectable({
  providedIn: 'root',
})
export class ScheduleService {
  private readonly feedback = inject(UiFeedbackService);
  private readonly syncGate = inject(ScheduleSyncGate);
  private activeStudentCode: string = '';
  private readonly loadingSignal = signal<boolean>(false);
  readonly loading = this.loadingSignal.asReadonly();
  private readonly loadStateSignal = signal<ScheduleLoadState>({ status: 'idle' });
  readonly loadState = this.loadStateSignal.asReadonly();
  private scheduleSignal = signal<ScheduleInterval | null>(null);
  readonly currentSchedule = this.scheduleSignal.asReadonly();
  private intervalSignal = signal<UTPCurrentInterval | null>(null);
  readonly currentInterval = this.intervalSignal.asReadonly();
  readonly calendarData = computed(() => {
    const interval = this.intervalSignal();
    return interval ? { current_interval: interval } : null;
  });
  readonly processedCourses = computed<ProcessedCourse[]>(() => {
    const interval = this.intervalSignal();
    const events = interval?.events || [];
    const enrolled = this.scheduleSignal()?.courses || interval?.courses || [];
    return getProcessedCourses(events, enrolled);
  });
  private syncContext(): ScheduleSyncContext {
    return {
      http: this.http,
      syncGate: this.syncGate,
      loading: this.loadingSignal,
      loadState: this.loadStateSignal,
      schedule: this.scheduleSignal,
      interval: this.intervalSignal,
      setActiveStudentCode: (code) => { this.activeStudentCode = code; },
      mapToScheduleInterval,
    };
  }
  clearSchedule(): void {
    this.scheduleSignal.set(null);
    this.intervalSignal.set(null);
    this.activeStudentCode = '';
  }
  constructor(private http: HttpClient) {
    const profile = getCachedStudentProfile();
    this.activeStudentCode = (profile?.username || profile?.userId || localStorage.getItem('utp_current_student_code') || '').toUpperCase();
    const today = getTodayDateString();
    const isSealedToday = this.syncGate.isSealedToday(this.activeStudentCode, today);

    // 1. Carga inmediata en 0ms desde caché local
    const cached = getCachedCalendarData();
    if (cached?.data?.current_interval && cached.data.current_interval.events && cached.data.current_interval.events.length > 0) {
      console.log('[ScheduleService] ⚡ Horario cargado instantáneamente desde caché (0ms):', {
        student: this.activeStudentCode,
        period: cached.data.current_interval.period_name,
        eventsCount: cached.data.current_interval.events.length,
      });
      const courses = getProcessedCourses(cached.data.current_interval.events, cached.data.current_interval.courses);
      AppDiagnosticLogger.logScheduleSource({
        origin: 'LOCAL_CACHE_0MS',
        studentCode: this.activeStudentCode,
        period: cached.data.current_interval.period_name,
        weekNumber: cached.data.current_interval.week_number,
        sessionsCount: cached.data.current_interval.events.length,
        coursesCount: courses.length,
        courseList: courses.map(c => c.name)
      });
      this.intervalSignal.set(cached.data.current_interval);
      this.scheduleSignal.set(mapToScheduleInterval(cached.data.current_interval));
      this.loadStateSignal.set({
        status: 'success',
        source: 'LOCAL_CACHE',
        lastSync: localStorage.getItem(`utp_schedule_last_sync_${this.activeStudentCode}`) || undefined,
        enrichment: isSealedToday ? 'COMPLETE' : 'PARTIAL',
        freshness: 'FRESH',
      });
    }
    // 2. Comprobación de primera entrada del día en segundo plano
    this.checkAndSyncDaily();
  }
  /**
   * Obtiene la fecha actual en formato local 'YYYY-MM-DD'
   */
  /**
   * Verifica si es la primera vez en el dÃ­a que el alumno abre la app.
   * Si es la primera vez, sincroniza silenciosamente en segundo plano con la API de UTP.
   * Si ya entrÃ³ hoy, no realiza ninguna peticiÃ³n de red (0 llamadas adicionales).
   */
  private checkAndSyncDaily(): void {
    const today = getTodayDateString();
    const profile = getCachedStudentProfile();
    const studentCode = (profile?.username || profile?.userId || localStorage.getItem('utp_current_student_code') || '').toUpperCase();
    if (!this.syncGate.shouldAttempt(studentCode, today) && this.intervalSignal()) {
      if (this.syncGate.isSealedToday(studentCode, today)) {
        const current = this.loadStateSignal();
        if (current.status === 'success' && current.freshness !== 'FRESH') {
          this.loadStateSignal.set({
            ...current,
            enrichment: 'COMPLETE',
            freshness: 'FRESH',
          });
        }
      }
      console.log(`[ScheduleService] ðŸ›¡ï¸ Gate activo: horario ya sellado hoy o en backoff para (${studentCode}). 0 peticiones de red.`);
      return;
    }
    console.log(`[ScheduleService] ðŸŒ… Verificando horario del dÃ­a (${today}) en segundo plano para ${studentCode}...`);
    this.syncDailyInBackground(today);
  }
  /**
   * Ejecuta la sincronizaciÃ³n en segundo plano con Daily Gate en LocalStorage y backend.
   * Aplica Daily Gate: Si ya se sincronizÃ³ hoy, lee desde la cachÃ© local (<5ms, 0 llamadas a UTP).
   */
  private async syncDailyInBackground(todayDateStr: string, tokenOverride?: string, forceRefresh = false): Promise<ScheduleInterval | null> {
    return syncDailyInBackground(this.syncContext(), todayDateStr, tokenOverride, forceRefresh);
  }
  /**
   * Consulta el horario del estudiante con carga instantÃ¡nea y verificaciÃ³n diaria.
   */
  getSchedule(studentId = 'current-student', period?: string, token?: string): Observable<ApiResponse<ScheduleInterval | null>> {
    const profile = getCachedStudentProfile();
    const currentStudentCode = (profile?.username || profile?.userId || localStorage.getItem('utp_current_student_code') || '').toUpperCase();
    const today = getTodayDateString();
    if (this.intervalSignal() && (!currentStudentCode || this.activeStudentCode === currentStudentCode) && !this.syncGate.shouldAttempt(currentStudentCode, today)) {
      return of({
        success: true,
        message: 'Horario servido desde cachÃ© local fresca',
        data: this.scheduleSignal(),
      });
    }
    return from(this.syncDailyInBackground(today, token)).pipe(
      map((schedule) => {
        const state = this.loadStateSignal();
        if (!schedule && state.status === 'error') {
          return {
            success: false,
            message: state.error || 'No se pudo obtener el horario institucional',
            error: state.error,
            data: null,
          };
        }
        return {
          success: true,
          message: 'Horario verificado del dÃ­a',
          data: schedule,
        };
      }),
      catchError((err) => {
        const detail = err?.error?.message || err?.message || 'Error de red al obtener el horario';
        this.syncGate.recordUnsealed(currentStudentCode);
        this.loadStateSignal.set({
          status: 'error',
          error: detail,
          retryAfter: this.syncGate.nextRetryAt(currentStudentCode) ?? undefined,
        });
        this.feedback.show(`No se pudo actualizar el horario: ${detail}`, 'error');
        return of({
          success: false,
          message: detail,
          error: detail,
          data: this.scheduleSignal(),
        });
      })
    );
  }
  /**
   * SincronizaciÃ³n explÃ­cita (para ajustes o reconexiÃ³n de credenciales).
   */
  syncSchedule(token = '', period?: string): Observable<ApiResponse<ScheduleInterval | null>> {
    const today = getTodayDateString();
    return from(this.syncDailyInBackground(today, token || undefined, true)).pipe(
      map((schedule) => {
        const state = this.loadStateSignal();
        if (!schedule && state.status === 'error') {
          return {
            success: false,
            message: state.error || 'Error al sincronizar horario',
            error: state.error,
            data: null,
          };
        }
        return {
          success: true,
          message: 'Horario sincronizado manualmente',
          data: schedule,
        };
      }),
      catchError(() => {
        this.feedback.show('Modo sin conexiÃ³n: mostrando horario guardado localmente.', 'info');
        return of({
          success: false,
          message: 'Error al sincronizar horario',
          data: this.scheduleSignal(),
        });
      })
    );
  }
}

