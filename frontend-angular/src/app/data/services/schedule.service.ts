import { Injectable, computed, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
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
    return getProcessedCourses(events);
  });

  clearSchedule(): void {
    this.scheduleSignal.set(null);
    this.intervalSignal.set(null);
    this.activeStudentCode = '';
  }

  private mapToScheduleInterval(interval: UTPCurrentInterval): ScheduleInterval {
    let computedWeek = interval.week_number;
    if (!computedWeek && interval.start_of_interval) {
      try {
        const start = new Date(interval.start_of_interval).getTime();
        const diff = Math.floor((Date.now() - start) / (7 * 24 * 3600 * 1000)) + 1;
        if (diff >= 1 && diff <= 18) computedWeek = diff;
      } catch {}
    }

    return {
      id: interval.period_name || 'period-active',
      periodName: interval.period_name || '',
      weekNumber: computedWeek || 1,
      totalWeeks: interval.total_weeks || 18,
      startDate: interval.start_of_interval || new Date().toISOString(),
      endDate: interval.end_of_interval || new Date().toISOString(),
      courses: [],
      classes: (interval.events || []).map((e) => ({
        id: e.id,
        courseCode: e.metadata?.sectionCode || e.metadata?.courseId || '',
        courseName: e.metadata?.courseName || e.title,
        section: e.metadata?.sectionCode || '',
        classroom: e.metadata?.classroom || '',
        building: e.metadata?.building || '',
        floor: e.metadata?.floor,
        environmentType: e.metadata?.environmentType,
        teacher: e.metadata?.teacher,
        modality: e.modality,
        startAt: e.startAt,
        finishAt: e.finishAt,
        zoomLink: e.metadata?.zoomLink,
        classLink: e.metadata?.classLink,
      })),
    };
  }

  constructor(private http: HttpClient) {
    const profile = getCachedStudentProfile();
    this.activeStudentCode = (profile?.username || profile?.userId || localStorage.getItem('utp_current_student_code') || '').toUpperCase();

    // 1. Carga inmediata en 0ms desde caché local
    const cached = getCachedCalendarData();
    if (cached?.data?.current_interval && cached.data.current_interval.events && cached.data.current_interval.events.length > 0) {
      console.log('[ScheduleService] ⚡ Horario cargado instantáneamente desde caché (0ms):', {
        student: this.activeStudentCode,
        period: cached.data.current_interval.period_name,
        eventsCount: cached.data.current_interval.events.length,
      });

      const courses = getProcessedCourses(cached.data.current_interval.events);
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
      this.scheduleSignal.set(this.mapToScheduleInterval(cached.data.current_interval));
      this.loadStateSignal.set({
        status: 'success',
        source: 'LOCAL_CACHE',
        lastSync: localStorage.getItem(`utp_schedule_last_sync_${this.activeStudentCode}`) || undefined,
        enrichment: 'PARTIAL',
        freshness: 'STALE',
      });
    }

    // 2. Comprobación de primera entrada del día en segundo plano
    this.checkAndSyncDaily();
  }

  /**
   * Obtiene la fecha actual en formato local 'YYYY-MM-DD'
   */
  private getTodayDateString(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /**
   * Verifica si es la primera vez en el día que el alumno abre la app.
   * Si es la primera vez, sincroniza silenciosamente en segundo plano con la API de UTP.
   * Si ya entró hoy, no realiza ninguna petición de red (0 llamadas adicionales).
   */
  private checkAndSyncDaily(): void {
    const today = this.getTodayDateString();
    const profile = getCachedStudentProfile();
    const studentCode = (profile?.username || profile?.userId || localStorage.getItem('utp_current_student_code') || '').toUpperCase();

    if (!this.syncGate.shouldAttempt(studentCode, today) && this.intervalSignal()) {
      console.log(`[ScheduleService] 🛡️ Gate activo: horario ya sellado hoy o en backoff para (${studentCode}). 0 peticiones de red.`);
      return;
    }

    console.log(`[ScheduleService] 🌅 Verificando horario del día (${today}) en segundo plano para ${studentCode}...`);
    this.syncDailyInBackground(today);
  }

  /**
   * Ejecuta la sincronización en segundo plano con Daily Gate en LocalStorage y backend.
   * Aplica Daily Gate: Si ya se sincronizó hoy, lee desde la caché local (<5ms, 0 llamadas a UTP).
   */
  private async syncDailyInBackground(todayDateStr: string, tokenOverride?: string, forceRefresh = false): Promise<ScheduleInterval | null> {
    this.loadingSignal.set(true);
    if (this.loadStateSignal().status !== 'success') {
      this.loadStateSignal.set({ status: 'loading' });
    }
    try {
      const profile = getCachedStudentProfile();
      const token = tokenOverride || profile?.token;
      const studentCode = (profile?.username || profile?.userId || localStorage.getItem('utp_current_student_code') || '').toUpperCase();

      if (!token && !studentCode) {
        console.log('[ScheduleService] ℹ️ No hay sesión activa de UTP para sincronizar horario.');
        return this.scheduleSignal();
      }

      // 0. AUDITORÍA DE INTEGRIDAD DE CACHÉ: si una versión anterior dejó el calendario
      //    sin `metadata.courseId`, las consultas de sílabo se degradarían a pedir por nombre
      //    y no podrían aprovechar la caché de la pasarela. Se invalida y se resincroniza.
      purgeContaminatedCalendarCaches();

      // 1. GATEWAY LOCAL: Si no es refresco forzado, verificar si ya existe horario del día en LocalStorage particionado
      const cachedCalendar = getCachedCalendarData(studentCode);

      if (!forceRefresh && !this.syncGate.shouldAttempt(studentCode, todayDateStr) && cachedCalendar?.data?.current_interval?.events?.length) {
        const interval = cachedCalendar.data.current_interval;
        const scheduleData = this.mapToScheduleInterval(interval);
        this.activeStudentCode = studentCode;
        this.intervalSignal.set(interval);
        this.scheduleSignal.set(scheduleData);
        this.loadStateSignal.set({
          status: 'success',
          source: 'LOCAL_CACHE',
          lastSync: todayDateStr,
          enrichment: 'COMPLETE',
          freshness: 'FRESH',
        });
        console.log(`[ScheduleService] 🛡️ Daily Gate LocalStorage: Horario del día recuperado (<5ms, 0 llamadas a API externa) para ${studentCode}.`);
        return scheduleData;
      }

      // 2. Si no estaba en caché del día o es refresco forzado, consultar API backend con Bearer token
      try {
        const headers: Record<string, string> = {};
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
        const res = await firstValueFrom(
          this.http.get<ApiResponse<ScheduleInterval>>(`${environment.academicApiUrl}/schedule`, { headers })
        );

        if (res?.success && res.data?.classes && res.data.classes.length > 0) {
          const scheduleData: ScheduleInterval = res.data;
          const events: UTPEvent[] = scheduleData.classes.map((c: any) => ({
            id: c.id,
            title: `${c.courseName}${c.section && c.section !== 'Sección Única' ? ' (' + c.section + ')' : ''} (Semana ${scheduleData.weekNumber}) - Sesión`,
            modality: c.modality || 'Presencial',
            type: 'SESSION',
            startAt: c.startAt,
            finishAt: c.finishAt,
            metadata: {
              courseId: c.courseCode,
              courseName: c.courseName,
              sectionCode: c.section,
              sectionId: c.sectionId || (c.classLink ? c.classLink.match(/\/section\/([a-f0-9\-]+)/i)?.[1] : undefined),
              classroom: c.classroom,
              building: c.building,
              floor: c.floor,
              environmentType: c.environmentType,
              teacher: c.teacher,
              zoomLink: c.zoomLink,
              classLink: c.classLink,
              syllabusUrl: c.syllabusUrl,
            },
          }));

          const interval: UTPCurrentInterval = {
            period_name: scheduleData.periodName,
            week_number: scheduleData.weekNumber,
            total_weeks: scheduleData.totalWeeks,
            start_of_interval: scheduleData.startDate,
            end_of_interval: scheduleData.endDate,
            current_date: new Date().toISOString(),
            start_of_period: scheduleData.startDate,
            end_of_period: scheduleData.endDate,
            events: events,
          };

          saveCachedCalendarData({
            success: true,
            code: 200,
            message: 'OK',
            idTransaction: '',
            data: { current_interval: interval },
          }, studentCode);

          this.activeStudentCode = studentCode;
          this.intervalSignal.set(interval);
          this.scheduleSignal.set(scheduleData);

          const isComplete = scheduleData.enrichmentStatus === 'COMPLETE';
          const isFresh = scheduleData.freshness === 'FRESH';
          const enrichment: EnrichmentStatus = isComplete ? 'COMPLETE' : 'PARTIAL';
          const freshness: Freshness = isFresh ? 'FRESH' : 'STALE';

          this.loadStateSignal.set({
            status: 'success',
            source: 'NETWORK',
            lastSync: todayDateStr,
            enrichment,
            freshness,
            snapshotDate: scheduleData.snapshotDate,
          });

          if (canSeal(scheduleData)) {
            this.syncGate.recordSealed(studentCode, todayDateStr);
            console.log(`[ScheduleService] ✅ Horario (${scheduleData.periodName}) sincronizado vía Academic API (${events.length} sesiones, COMPLETE + FRESH). Gate sellado.`);
          } else {
            // Fail-closed: NO se marca el Daily Gate si el enriquecimiento fue PARCIAL o no certificado
            this.syncGate.recordUnsealed(studentCode);
            console.warn(`[ScheduleService] ⚠️ Horario sincronizado con estado PARTIAL o STALE (${events.length} sesiones). Gate retenido con backoff.`);
          }

          const courses = getProcessedCourses(events);
          AppDiagnosticLogger.logScheduleSource({
            origin: 'HEROKU_ACADEMIC_GATEWAY',
            studentCode: studentCode,
            period: scheduleData.periodName,
            weekNumber: scheduleData.weekNumber,
            sessionsCount: events.length,
            coursesCount: courses.length,
            courseList: courses.map(c => c.name),
            isFreshToday: canSeal(scheduleData)
          });

        } else if (res?.success) {
          if (!this.scheduleSignal()) {
            this.loadStateSignal.set({
              status: 'empty',
              source: 'NETWORK',
              lastSync: todayDateStr,
              enrichment: 'PARTIAL',
              freshness: 'STALE',
            });
          }
        }
      } catch (e: any) {
        const errorMsg = e?.error?.message || e?.error?.detail || e?.message || 'Academic Gateway no disponible';
        console.warn('[ScheduleService] ℹ️ Error sincronizando con Academic Gateway:', errorMsg);
        this.syncGate.recordUnsealed(studentCode);

        if (!this.scheduleSignal() && (!cachedCalendar?.data?.current_interval?.events?.length)) {
          this.loadStateSignal.set({
            status: 'error',
            error: errorMsg,
            retryAfter: this.syncGate.nextRetryAt(studentCode) ?? undefined,
          });
        }
      }

      return this.scheduleSignal();
    } finally {
      this.loadingSignal.set(false);
    }
  }

  /**
   * Consulta el horario del estudiante con carga instantánea y verificación diaria.
   */
  getSchedule(studentId = 'current-student', period?: string, token?: string): Observable<ApiResponse<ScheduleInterval | null>> {
    const profile = getCachedStudentProfile();
    const currentStudentCode = (profile?.username || profile?.userId || localStorage.getItem('utp_current_student_code') || '').toUpperCase();
    const today = this.getTodayDateString();

    if (this.intervalSignal() && (!currentStudentCode || this.activeStudentCode === currentStudentCode) && !this.syncGate.shouldAttempt(currentStudentCode, today)) {
      return of({
        success: true,
        message: 'Horario servido desde caché local fresca',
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
          message: 'Horario verificado del día',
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
   * Sincronización explícita (para ajustes o reconexión de credenciales).
   */
  syncSchedule(token = '', period?: string): Observable<ApiResponse<ScheduleInterval | null>> {
    const today = this.getTodayDateString();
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
        this.feedback.show('Modo sin conexión: mostrando horario guardado localmente.', 'info');
        return of({
          success: false,
          message: 'Error al sincronizar horario',
          data: this.scheduleSignal(),
        });
      })
    );
  }

  /**
   * Consulta las clases programadas para el día de hoy vía Spring Boot Academic Tool
   * (GET /api/v1/schedule/today).
   */
  getTodaySchedule(date?: string): Observable<ApiResponse<any>> {
    const query = date ? `?date=${encodeURIComponent(date)}` : '';
    return this.http.get<ApiResponse<any>>(`${environment.academicApiUrl}/schedule/today${query}`).pipe(
      catchError(err => {
        console.warn('[ScheduleService] Error consultando clases de hoy:', err?.message || err);
        return of({ success: false, data: null, message: err?.message || 'Error de red' });
      })
    );
  }

  /**
   * Consulta las clases restantes del día de hoy vía Spring Boot Academic Tool
   * (GET /api/v1/schedule/remaining).
   */
  getRemainingClassesToday(date?: string, time?: string): Observable<ApiResponse<any>> {
    const queryParts: string[] = [];
    if (date) queryParts.push(`date=${encodeURIComponent(date)}`);
    if (time) queryParts.push(`time=${encodeURIComponent(time)}`);
    const query = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
    return this.http.get<ApiResponse<any>>(`${environment.academicApiUrl}/schedule/remaining${query}`).pipe(
      catchError(err => {
        console.warn('[ScheduleService] Error consultando clases restantes de hoy:', err?.message || err);
        return of({ success: false, data: null, message: err?.message || 'Error de red' });
      })
    );
  }
}
