import { computed, inject, Injectable } from '@angular/core';
import { Course, UTPCurrentInterval, UTPEvent } from '@domain/models/utp.model';
import { getAuroraStyle } from '@data/aurora.helper';
import { SCHEDULE_IDENTITY, SCHEDULE_REPOSITORY } from '../../schedule-management.tokens';
import { ScheduleRepositoryPort, ScheduleLoadResult } from '../../domain/ports/schedule-repository.port';
import { IdentityReaderPort } from '../../domain/ports/identity-reader.port';
import { ScheduleSyncGate } from '../services/schedule-sync-gate.service';
import { ScheduleStore } from '../stores/schedule.store';
import { getProcessedCourses } from '../../infrastructure/acl/academic-catalog-acl';
import { parseEventTitle } from '../../infrastructure/acl/pao-event-parser';
import { intervalFromScheduleData } from '../../infrastructure/mappers/schedule.mapper';
import {
  computeVirtualCourses, dayLabel, getEventsForDayNumber, isSessionActive, isToday, WEEK_DAYS, WeekContext,
} from '../../domain/services/week-schedule-policy';
import { downloadScheduleIcs } from '../../domain/services/schedule-ics-export';

/** Única API de la vista Semanal. Oculta repositorio, ACL y store. */
@Injectable()
export class ScheduleFacade {
  private readonly store = inject(ScheduleStore);
  private readonly repository = inject(SCHEDULE_REPOSITORY) as ScheduleRepositoryPort;
  private readonly gate = inject(ScheduleSyncGate);
  private readonly identity = inject(SCHEDULE_IDENTITY) as IdentityReaderPort;

  readonly weekContext = computed<WeekContext>(() => ({
    events: this.store.events(),
    interval: this.store.loadResult().interval,
    currentWeek: this.store.currentWeek(),
    selectedWeek: this.store.selectedWeek(),
    selectedModality: this.store.selectedModality(),
    virtualCourseNames: this.store.virtualCourses().map((course) => course.name),
    now: this.store.now(),
  }));

  readonly days = computed(() => {
    const context = this.weekContext();
    return WEEK_DAYS.map((dayNumber) => {
      const sessions = getEventsForDayNumber(context, dayNumber);
      return {
        dayNumber,
        dayName: dayLabel(dayNumber),
        isToday: isToday(context, dayNumber),
        sessions,
        activeIds: new Set(sessions.filter((event) => isSessionActive(context, event, dayNumber)).map((event) => event.id)),
      };
    });
  });

  readonly hasWeekSessions = computed(() => this.days().some((day) => day.sessions.length > 0));

  /** Exporta las sesiones de la semana visible a un archivo .ics (Google Calendar/Apple). */
  exportWeekIcs(): number {
    const events = this.days().flatMap((day) => day.sessions);
    return downloadScheduleIcs(events, `utopik-semana-${this.store.selectedWeek()}.ics`);
  }

  readonly virtualCourses = computed(() => this.store.virtualCourses().map((course) => ({
    id: course.courseId || course.sectionCode || course.name,
    name: course.name,
    sectionCode: course.sectionCode,
    zoomLink: course.zoomLink ?? null,
    classLink: course.classLink ?? null,
  })));

  readonly statusBanner = computed(() => {
    const result = this.store.loadResult();
    if (result.status === 'error' && this.store.events().length === 0) {
      return { kind: 'error' as const, message: result.error || 'La pasarela institucional no devolvió el horario.' };
    }
    const hasWeekSessions = this.days().some((day) => day.sessions.length > 0);
    if (this.store.events().length > 0 && !hasWeekSessions) {
      return {
        kind: 'notice' as const,
        message: `No hay sesiones sincronizadas para la Semana ${this.store.selectedWeek()}. Actualiza el horario institucional.`,
      };
    }
    if (result.status === 'success' && result.freshness === 'STALE' && this.store.events().length > 0) {
      return { kind: 'stale' as const, message: result.snapshotDate || 'sincronización previa' };
    }
    return null;
  });

  readonly syncLabel = computed(() => this.store.syncState());

  get currentWeek(): number { return this.store.currentWeek(); }
  get totalWeeks(): number { return this.store.totalWeeks(); }
  get selectedWeek(): number { return this.store.selectedWeek(); }
  get selectedModality(): string { return this.store.selectedModality(); }
  get isLoading(): boolean { return this.store.isLoading(); }
  get selectedEvent(): UTPEvent | null { return this.store.selectedEvent(); }
  get courseCount(): number { return this.store.enrolledCourses().length; }

  initialize(): void {
    this.repository.observeLoadState().subscribe((result) => this.onResult(result));
    if (!this.repository.cachedInterval()) {
      this.repository.load().subscribe((result) => this.onResult(result));
    }
  }

  private onResult(result: ScheduleLoadResult): void {
    this.store.loadResult.set(result);
    const interval = this.resolveInterval(result);
    if (!interval) return;

    const week = interval.week_number;
    const totalWeeks = interval.total_weeks;
    if (!week || !totalWeeks) return;

    this.store.events.set(interval.events || []);
    this.store.currentWeek.set(week);
    this.store.totalWeeks.set(totalWeeks);
    if (this.store.selectedWeek() === 0) this.store.selectedWeek.set(week);
    this.store.courses.set(getProcessedCourses(interval.events || []));
    this.store.enrolledCourses.set((result.schedule?.courses ?? []) as Course[]);
    this.store.virtualCourses.set(computeVirtualCourses(this.store.enrolledCourses(), this.store.courses()));

    const code = this.identity.studentCode();
    const today = this.store.now().toISOString().slice(0, 10);
    if (result.status === 'error') {
      this.gate.onFailure(code);
      this.store.syncState.set(this.gate.state(code));
    } else {
      this.gate.onSuccess(code, today, result.freshness === 'STALE');
      this.store.syncState.set(this.gate.state(code));
    }
  }

  /** El intervalo del portal o, en su defecto, el ScheduleInterval del backend. */
  private resolveInterval(result: ScheduleLoadResult): UTPCurrentInterval | null {
    if (result.interval?.events?.length) return result.interval;
    if (!result.schedule) return null;
    return intervalFromScheduleData(
      result.schedule,
      result.schedule.weekNumber,
      result.schedule.totalWeeks,
      result.schedule.periodName,
      this.store.now(),
    );
  }

  retrySchedule(): void {
    const code = this.identity.studentCode();
    this.gate.start(code);
    this.store.syncState.set(this.gate.state(code));
    this.repository.sync().subscribe((result) => this.onResult(result));
  }

  setWeek(week: number): void {
    const total = this.store.totalWeeks();
    if (total <= 0) return;
    this.store.selectedWeek.set(Math.max(1, Math.min(total, week)));
  }

  setModality(modality: string): void {
    this.store.selectedModality.set(modality);
  }

  selectEvent(event: UTPEvent): void {
    this.store.selectedEvent.set(event);
  }

  /** Curso VT real del catálogo: se representa sin horas fijas, nunca con fechas inventadas. */
  openVirtualCourse(course: { id: string; name: string; sectionCode: string; zoomLink: string | null; classLink: string | null }): void {
    this.store.selectedEvent.set({
      id: `virtual:${course.id}`,
      title: `${course.name} (Virtual 24/7)`,
      modality: 'VT',
      type: 'SESSION',
      startAt: '',
      finishAt: '',
      metadata: {
        courseName: course.name,
        sectionCode: course.sectionCode,
        zoomLink: course.zoomLink ?? undefined,
        classLink: course.classLink ?? undefined,
        environmentType: 'Virtual 24/7',
      },
    });
  }

  closeEvent(): void {
    this.store.selectedEvent.set(null);
  }

  auroraStyleFor(event: UTPEvent): Record<string, string> {
    const seed = event.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return getAuroraStyle(seed);
  }

  displayTitle(event: UTPEvent): string {
    return parseEventTitle(event.title).cleanTitle;
  }
}
