import { HttpClient } from '@angular/common/http';
import { WritableSignal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ScheduleInterval, ApiResponse, UTPCurrentInterval, UTPEvent, EnrichmentStatus, Freshness, canSeal } from '@domain/models/utp.model';
import { getProcessedCourses } from '@data/schedule-parser';
import { getCachedCalendarData, getCachedStudentProfile, saveCachedCalendarData, purgeContaminatedCalendarCaches } from '@data/syllabus/client-storage';
import { AppDiagnosticLogger } from '@data/diagnostic-logger';
import { environment } from '@env/environment';
import { ScheduleSyncGate } from './schedule-sync-gate';
import type { ScheduleLoadState } from './schedule.service';

/** Contexto minimo que el helper necesita del servicio (senales y colaboradores). */
export interface ScheduleSyncContext {
  http: HttpClient;
  syncGate: ScheduleSyncGate;
  loading: WritableSignal<boolean>;
  loadState: WritableSignal<ScheduleLoadState>;
  schedule: WritableSignal<ScheduleInterval | null>;
  interval: WritableSignal<UTPCurrentInterval | null>;
  setActiveStudentCode(code: string): void;
  mapToScheduleInterval(interval: UTPCurrentInterval): ScheduleInterval;
}

/** Fecha local YYYY-MM-DD. */
export function mapToScheduleInterval(interval: UTPCurrentInterval): ScheduleInterval {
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
      courses: interval.courses || [],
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
        sessionType: e.metadata?.sessionType,
      })),
    };
  }

export function getTodayDateString(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

/** Promesa en vuelo compartida para evitar peticiones concurrentes idénticas (single-flight). */
let inFlightSchedulePromise: Promise<ScheduleInterval | null> | null = null;

export async function syncDailyInBackground(ctx: ScheduleSyncContext, todayDateStr: string, tokenOverride?: string, forceRefresh = false): Promise<ScheduleInterval | null> {
    if (!forceRefresh && inFlightSchedulePromise) {
      return inFlightSchedulePromise;
    }

    inFlightSchedulePromise = (async () => {
      ctx.loading.set(true);
      if (ctx.loadState().status !== 'success') {
        ctx.loadState.set({ status: 'loading' });
      }
      try {
      const profile = getCachedStudentProfile();
      const token = tokenOverride || profile?.token;
      const studentCode = (profile?.username || profile?.userId || localStorage.getItem('utp_current_student_code') || '').toUpperCase();

      if (!token && !studentCode) {
        console.log('[ScheduleService] â„¹ï¸ No hay sesiÃ³n activa de UTP para sincronizar horario.');
        return ctx.schedule();
      }

      // 0. AUDITORÃA DE INTEGRIDAD DE CACHÃ‰: si una versiÃ³n anterior dejÃ³ el calendario
      //    sin `metadata.courseId`, las consultas de sÃ­labo se degradarÃ­an a pedir por nombre
      //    y no podrÃ­an aprovechar la cachÃ© de la pasarela. Se invalida y se resincroniza.
      purgeContaminatedCalendarCaches();

      // 1. GATEWAY LOCAL: Si no es refresco forzado, verificar si ya existe horario del dÃ­a en LocalStorage particionado
      const cachedCalendar = getCachedCalendarData(studentCode);

      if (!forceRefresh && !ctx.syncGate.shouldAttempt(studentCode, todayDateStr) && cachedCalendar?.data?.current_interval?.events?.length) {
        const interval = cachedCalendar.data.current_interval;
        const scheduleData = ctx.mapToScheduleInterval(interval);
        ctx.setActiveStudentCode(studentCode);
        ctx.interval.set(interval);
        ctx.schedule.set(scheduleData);
        ctx.loadState.set({
          status: 'success',
          source: 'LOCAL_CACHE',
          lastSync: todayDateStr,
          enrichment: 'COMPLETE',
          freshness: 'FRESH',
        });
        console.log(`[ScheduleService] ðŸ›¡ï¸ Daily Gate LocalStorage: Horario del dÃ­a recuperado (<5ms, 0 llamadas a API externa) para ${studentCode}.`);
        return scheduleData;
      }

      // 2. Si no estaba en cachÃ© del dÃ­a o es refresco forzado, consultar API backend con Bearer token
      try {
        const headers: Record<string, string> = {};
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
        const res = await firstValueFrom(
          ctx.http.get<ApiResponse<ScheduleInterval>>(`${environment.academicApiUrl}/schedule`, { headers })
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
              sessionType: c.sessionType,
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
            courses: scheduleData.courses || [],
          };

          saveCachedCalendarData({
            success: true,
            code: 200,
            message: 'OK',
            idTransaction: '',
            data: { current_interval: interval },
          }, studentCode);

          ctx.setActiveStudentCode(studentCode);
          ctx.interval.set(interval);
          ctx.schedule.set(scheduleData);

          const isComplete = scheduleData.enrichmentStatus === 'COMPLETE';
          const isFresh = scheduleData.freshness === 'FRESH';
          const enrichment: EnrichmentStatus = isComplete ? 'COMPLETE' : 'PARTIAL';
          const freshness: Freshness = isFresh ? 'FRESH' : 'STALE';

          ctx.loadState.set({
            status: 'success',
            source: 'NETWORK',
            lastSync: todayDateStr,
            enrichment,
            freshness,
            snapshotDate: scheduleData.snapshotDate,
          });

          if (canSeal(scheduleData)) {
            ctx.syncGate.recordSealed(studentCode, todayDateStr);
            console.log(`[ScheduleService] âœ… Horario (${scheduleData.periodName}) sincronizado vÃ­a Academic API (${events.length} sesiones, COMPLETE + FRESH). Gate sellado.`);
          } else {
            // Fail-closed: NO se marca el Daily Gate si el enriquecimiento fue PARCIAL o no certificado
            ctx.syncGate.recordUnsealed(studentCode);
            console.warn(`[ScheduleService] âš ï¸ Horario sincronizado con estado PARTIAL o STALE (${events.length} sesiones). Gate retenido con backoff.`);
          }

          const courses = getProcessedCourses(events, scheduleData.courses);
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
          if (!ctx.schedule()) {
            ctx.loadState.set({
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
        console.warn('[ScheduleService] â„¹ï¸ Error sincronizando con Academic Gateway:', errorMsg);
        ctx.syncGate.recordUnsealed(studentCode);

        if (!ctx.schedule() && (!cachedCalendar?.data?.current_interval?.events?.length)) {
          ctx.loadState.set({
            status: 'error',
            error: errorMsg,
            retryAfter: ctx.syncGate.nextRetryAt(studentCode) ?? undefined,
          });
        } else {
          ctx.loadState.set({
            status: 'success',
            source: 'LOCAL_CACHE',
            enrichment: 'PARTIAL',
            freshness: 'STALE',
            lastSync: todayDateStr,
            snapshotDate: 'sincronización previa',
          });
        }
      }

      return ctx.schedule();
    } finally {
      ctx.loading.set(false);
      inFlightSchedulePromise = null;
    }
  })();

  return inFlightSchedulePromise;
}

