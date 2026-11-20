import { Component, EventEmitter, Input, OnInit, Output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { UTPEvent, UTPCurrentInterval, ProcessedCourse } from '@domain/models/utp.model';
import { ClassDetailModalComponent } from './class-detail-modal.component';
import { ScheduleControlsComponent } from './components/schedule-controls.component';
import { ScheduleCardComponent } from './components/schedule-card.component';
import { 
  getEventsByWeek, 
  getEventsByDateRange,
  parseEventTitle, 
  formatCourseName, 
  DAYS_OF_WEEK, 
  parseDate, 
  getProcessedCourses 
} from '@data/schedule-parser';
import { getCachedCalendarData } from '@data/syllabus/client-storage';
import { getAuroraStyle } from '@data/aurora.helper';
import { ScheduleService } from '@data/services/schedule.service';
import { normalizeKey } from '../../core/utils/string.utils';
import { UiFeedbackService } from '../../core/services/ui-feedback.service';

@Component({
  selector: 'app-weekly-schedule',
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule, 
    LucideAngularModule,
    ClassDetailModalComponent,
    ScheduleControlsComponent,
    ScheduleCardComponent
  ],
  template: `
    <div class="space-y-8 text-white font-sans text-left">
      <!-- 1. Controles: Navegación de Semana y Modalidades -->
      <app-schedule-controls
        [currentWeek]="currentWeek"
        [totalWeeks]="totalWeeks"
        [selectedWeek]="selectedWeek"
        [selectedModality]="selectedModality"
        (weekChange)="selectedWeek = $event"
        (modalityChange)="selectedModality = $event"
      />

      <!-- Banner de Error Explícito con botón de Reintento (Fail-Fast honesto) -->
      @if (scheduleService.loadState().status === 'error' && events.length === 0) {
        <div class="r-card bg-rose-950/40 border border-rose-500/30 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div class="flex items-start gap-3">
            <lucide-icon name="alert-circle" class="h-5 w-5 text-rose-400 shrink-0 mt-0.5"></lucide-icon>
            <div class="space-y-1">
              <h3 class="text-sm font-bold text-white">No se pudo sincronizar el horario institucional</h3>
              <p class="text-xs text-rose-200/80">{{ scheduleService.loadState().error || 'La pasarela institucional no devolvió el horario.' }}</p>
            </div>
          </div>
          <button
            type="button"
            (click)="retrySchedule()"
            [disabled]="scheduleService.loading()"
            class="px-4 py-2 r-control-md text-xs font-bold bg-white text-black hover:bg-neutral-200 transition active:scale-95 shrink-0 cursor-pointer disabled:opacity-50"
          >
            {{ scheduleService.loading() ? 'Reintentando...' : 'Reintentar sincronización' }}
          </button>
        </div>
      }

      <!-- Banner Informativo de Modo sin conexión (STALE) -->
      @if (scheduleService.loadState().status === 'success' && scheduleService.loadState().freshness === 'STALE' && events.length > 0) {
        <div class="r-card bg-amber-950/30 border border-amber-500/30 p-3 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <lucide-icon name="cloud-off" class="h-4 w-4 text-amber-400 shrink-0"></lucide-icon>
            <p class="text-xs text-amber-200/90">
              Modo sin conexión: mostrando horario persistido ({{ scheduleService.loadState().snapshotDate || 'sincronización previa' }}). La pasarela institucional no respondió.
            </p>
          </div>
          <button
            type="button"
            (click)="retrySchedule()"
            [disabled]="scheduleService.loading()"
            class="px-3 py-1.5 r-control-sm text-xs font-semibold bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 border border-amber-500/40 transition shrink-0 cursor-pointer disabled:opacity-50"
          >
            Actualizar ahora
          </button>
        </div>
      }

      <!-- 2. Grid Semanal de 7 Días (Lunes a Domingo) con separación de filas generosa -->
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-7 gap-3.5 sm:gap-4.5">
        @for (dayNum of daysToDisplay; track dayNum) {
          <div class="flex flex-col">
            <!-- Header del Día (Flat design, cero borders) -->
            <div class="pb-2.5 flex items-center justify-between">
              <div class="flex items-center gap-1.5">
                <span class="text-xs font-bold tracking-tight" [ngClass]="isToday(dayNum) ? 'text-white' : 'text-neutral-400'">
                  {{ getDayName(dayNum) }}
                </span>
                @if (isToday(dayNum)) {
                  <span class="inline-flex items-center px-2 py-0.5 r-control-xs text-[10px] font-bold bg-[var(--utopik-green-yellow)]/15 text-[var(--utopik-green-yellow)] leading-none">
                    Hoy
                  </span>
                }
              </div>
            </div>

            <!-- Lista de Sesiones del Día con gap-4 vertical entre filas -->
            <div class="flex flex-col gap-4 flex-1">
              @if (getEventsForDayNumber(dayNum).length === 0) {
                <div class="h-28 r-card bg-[var(--utopik-carbon-black)]/60 flex items-center justify-center text-center text-xs text-neutral-600 font-medium select-none">
                  Sin clases
                </div>
              } @else {
                @for (evt of getEventsForDayNumber(dayNum); track evt.id) {
                  <app-schedule-card
                    [evt]="evt"
                    [isActive]="isSessionActive(evt, dayNum)"
                    [auroraStyle]="isSessionActive(evt, dayNum) ? getCardAuroraStyle(evt.id) : null"
                    (cardClick)="selectedEventForModal = $event"
                    (zoomClick)="openZoomDirect($event)"
                  />
                }
              }
            </div>
          </div>
        }
      </div>

      <!-- 3. Asignaturas Virtuales 24/7 Asíncronas (Flat design, cero borders) -->
      @if (virtual247Courses.length > 0) {
        <div class="pt-6 space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-xs font-bold tracking-tight text-neutral-400 uppercase">
              Asignaturas Virtuales 24/7
            </h3>
            <span class="text-xs font-medium text-neutral-500">
              {{ virtual247Courses.length }} {{ virtual247Courses.length === 1 ? 'curso' : 'cursos' }}
            </span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4.5">
            @for (course of virtual247Courses; track course.courseId) {
              <div
                (click)="openVirtualCourseModal(course)"
                class="group relative r-control-lg p-4 transition-all duration-300 space-y-3 shadow-none cursor-pointer hover:-translate-y-0.5 active:translate-y-0 bg-[var(--utopik-carbon-black)] hover:bg-[#282c20]"
              >
                <div class="flex items-center justify-between gap-1.5">
                  <span class="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--utopik-platinum)]">
                    <lucide-icon name="wifi" class="h-3 w-3"></lucide-icon>
                    24/7 Asíncrono
                  </span>

                  <span class="text-[10px] font-medium text-neutral-400 group-hover:text-neutral-200 transition-colors">
                    Canvas
                  </span>
                </div>

                <h4 class="text-xs font-bold text-white group-hover:text-[var(--utopik-green-yellow)] leading-snug line-clamp-2 transition-colors">
                  {{ formatCourseName(course.name) }}
                </h4>

                <div class="flex items-center justify-between text-xs font-sans font-medium text-neutral-400">
                  <div class="flex items-center gap-1.5 truncate">
                    <lucide-icon name="clock" class="h-3.5 w-3.5 text-neutral-500 shrink-0"></lucide-icon>
                    <span class="truncate">Sin horario fijo</span>
                  </div>
                  @if (course.sectionCode) {
                    <span class="text-[10px] text-neutral-500 shrink-0 font-medium">Sec. {{ course.sectionCode }}</span>
                  }
                </div>
              </div>
            }
          </div>
        </div>
      }

      <!-- 4. Modal de Detalle de Clase -->
      <app-class-detail-modal
        [isOpen]="!!selectedEventForModal"
        [event]="selectedEventForModal"
        [weekNumber]="selectedWeek"
        [interval]="currentInterval"
        (close)="selectedEventForModal = null"
        (openGlobalAi)="openAi.emit($event)"
      />
    </div>
  `
})
export class WeeklyScheduleComponent implements OnInit {
  @Input() interval: UTPCurrentInterval | null = null;
  @Input() courses?: ProcessedCourse[];
  @Output() openAi = new EventEmitter<string>();
  @Output() openSyllabus = new EventEmitter<string>();

  currentWeek = 6;
  totalWeeks = 18;
  selectedWeek = 6;
  selectedModality = 'ALL';

  daysToDisplay = [1, 2, 3, 4, 5, 6, 0];
  events: UTPEvent[] = [];
  processedCourses: ProcessedCourse[] = [];
  virtual247Courses: ProcessedCourse[] = [];
  /** Catálogo oficial de asignaturas de la respuesta del backend (independiente de `classes`). */
  private enrolledCourses: any[] = [];
  startOfInterval = '';
  currentInterval: UTPCurrentInterval | null = null;

  selectedEventForModal: UTPEvent | null = null;
  private readonly feedback = inject(UiFeedbackService);

  constructor(public scheduleService: ScheduleService) {}

  ngOnInit(): void {
    this.hydrateFromCacheOrInterval();

    this.scheduleService.getSchedule().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          // El catálogo oficial debe capturarse ANTES de elegir la rama de hidratación:
          // los cursos VT no generan eventos, pero sí deben poblar la tarjeta 24/7.
          this.enrolledCourses = Array.isArray(res.data.courses) ? res.data.courses : [];
          const interval = this.scheduleService.currentInterval();
          if (interval && interval.events && interval.events.length > 0) {
            this.applyIntervalData(interval);
          } else if (res.data.classes && res.data.classes.length > 0) {
            this.applyScheduleData(res.data);
          }
        }
        this.computeVirtualCourses();
      },
      error: () => {
        this.hydrateFromCacheOrInterval();
        this.computeVirtualCourses();
      }
    });
  }

  retrySchedule(): void {
    this.scheduleService.syncSchedule().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.enrolledCourses = Array.isArray(res.data.courses) ? res.data.courses : [];
          const interval = this.scheduleService.currentInterval();
          if (interval && interval.events && interval.events.length > 0) {
            this.applyIntervalData(interval);
          } else if (res.data.classes && res.data.classes.length > 0) {
            this.applyScheduleData(res.data);
          }
        }
        this.computeVirtualCourses();
      }
    });
  }

  private hydrateFromCacheOrInterval(): void {
    const cachedCalendar = getCachedCalendarData();
    const interval = cachedCalendar?.data?.current_interval || this.scheduleService.currentInterval();
    if (interval && interval.events && interval.events.length > 0) {
      this.applyIntervalData(interval);
    }
  }

  private applyIntervalData(interval: UTPCurrentInterval): void {
    this.currentWeek = interval.week_number || 1;
    this.totalWeeks = interval.total_weeks || 18;
    this.selectedWeek = this.currentWeek;
    this.startOfInterval = interval.start_of_interval || '';
    this.events = interval.events || [];
    this.currentInterval = interval;
    this.processedCourses = getProcessedCourses(this.events);
  }

  private applyScheduleData(scheduleData: any): void {
    this.enrolledCourses = Array.isArray(scheduleData.courses) ? scheduleData.courses : [];
    this.currentWeek = scheduleData.weekNumber || 1;
    this.totalWeeks = scheduleData.totalWeeks || 18;
    this.selectedWeek = this.currentWeek;

    const today = new Date();
    const dayOfWeek = today.getDay();
    const daysToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(today);
    monday.setDate(today.getDate() + daysToMonday);
    monday.setHours(0, 0, 0, 0);
    this.startOfInterval = monday.toISOString();

    this.events = scheduleData.classes.map((c: any) => ({
      id: c.id,
      title: `${c.courseName}${c.section && c.section !== 'Sección Única' ? ' (' + c.section + ')' : ''} (Semana ${scheduleData.weekNumber}) - Sesión`,
      modality: c.modality,
      type: 'SESSION',
      startAt: c.startAt,
      finishAt: c.finishAt,
      metadata: {
        zoomLink: c.zoomLink,
        classroom: c.classroom,
        building: c.building,
        floor: c.floor,
        environmentType: c.environmentType,
        teacher: c.teacher,
        classLink: c.classLink,
        sectionCode: c.section,
        courseName: c.courseName
      }
    }));
    this.processedCourses = getProcessedCourses(this.events);
  }

  computeVirtualCourses(): void {
    const isVirtual = (modality: unknown, modalityType?: string): boolean => {
      const value = String(modality ?? '').toUpperCase();
      return modalityType === 'ASYNC_VIRTUAL'
        || value === 'VT' || value === 'V'
        || value.includes('VIRTUAL 24/7') || value.includes('ASYNC');
    };

    const seen = new Set<string>();
    const unique: ProcessedCourse[] = [];
    const add = (course: ProcessedCourse): void => {
      const key = normalizeKey((course.name || '').replace(/-\s*\d{4,6}$/g, ''));
      if (!key || seen.has(key)) return;
      seen.add(key);
      unique.push(course);
    };

    // Fuente primaria: el catálogo oficial de asignaturas, que existe aunque
    // el backend no emita ni una sola sesión para el curso asíncrono.
    for (const c of this.enrolledCourses) {
      if (!isVirtual(c?.modality, c?.modalityType)) continue;
      add({
        courseId: c.code || c.id || c.name || '',
        name: c.name || '',
        sectionCode: c.section || c.classNumber || '',
        sectionId: c.sectionId,
        modalities: ['VT'],
        classLink: c.classLink,
        totalSessions: 0,
        upcomingSessions: [],
        pastSessions: [],
        weeklySchedules: [],
      });
    }

    // Compatibilidad con cachés históricos que aún contuvieran sesiones VT.
    for (const c of this.processedCourses) {
      if (c.modalities.includes('VT')) add(c);
    }

    this.virtual247Courses = unique;
  }

  getDayName(dayNum: number): string {
    return DAYS_OF_WEEK[dayNum] || '';
  }

  isToday(dayNum: number): boolean {
    return new Date().getDay() === dayNum && this.selectedWeek === this.currentWeek;
  }

  getEventsForDayNumber(dayNum: number): UTPEvent[] {
    let weekEvents: UTPEvent[] = [];

    const startOfPeriodStr = this.currentInterval?.start_of_period || this.startOfInterval;
    if (startOfPeriodStr) {
      const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
      const baseMs = parseDate(startOfPeriodStr).getTime();
      
      const periodStartMs = this.currentInterval?.start_of_period 
        ? baseMs
        : baseMs - (this.currentWeek - 1) * WEEK_MS;

      const targetWeekStartMs = periodStartMs + (this.selectedWeek - 1) * WEEK_MS;
      const targetWeekEndMs = targetWeekStartMs + WEEK_MS;

      weekEvents = getEventsByDateRange(this.events, targetWeekStartMs, targetWeekEndMs);
    }

    if (weekEvents.length === 0) {
      weekEvents = getEventsByWeek(this.events, this.selectedWeek);
    }

    if (weekEvents.length === 0 && this.events.length > 0) {
      const seenSlots = new Set<string>();
      const templateEvents: UTPEvent[] = [];

      for (const evt of this.events) {
        if (evt.isLongLasting || evt.modality === 'VT' || !evt.startAt || !evt.finishAt) continue;
        const d = parseDate(evt.startAt);
        if (isNaN(d.getTime()) || d.getTime() === 0) continue;
        const timeStr = `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
        const key = `${d.getDay()}_${evt.title}_${timeStr}`;

        if (!seenSlots.has(key)) {
          seenSlots.add(key);
          templateEvents.push(evt);
        }
      }
      weekEvents = templateEvents;
    }

    const filtered = this.selectedModality === 'ALL' 
      ? weekEvents 
      : weekEvents.filter(e => e.modality === this.selectedModality);

    return filtered.filter(evt => {
      if (evt.modality === 'VT' || !evt.startAt || !evt.finishAt) return false;
      const d = parseDate(evt.startAt);
      if (isNaN(d.getTime()) || d.getTime() === 0) return false;
      if (d.getDay() !== dayNum) return false;

      if (evt.modality === 'VT') return false;
      const cleanTitle = normalizeKey(parseEventTitle(evt.title).cleanTitle);
      const is247 = this.virtual247Courses.some(v => {
        const vName = normalizeKey((v.name || '').replace(/-\s*\d{4,6}$/g, ''));
        return vName === cleanTitle || cleanTitle.includes(vName) || vName.includes(cleanTitle);
      });
      return !is247;
    });
  }

  isSessionActive(evt: UTPEvent, dayNum: number): boolean {
    if (!this.isToday(dayNum)) return false;
    const now = new Date();
    const dayEvents = this.getEventsForDayNumber(dayNum);
    const nextOrLiveEvt = dayEvents.find(e => parseDate(e.finishAt) >= now) || dayEvents[0];
    const startDate = parseDate(evt.startAt);
    const finishDate = parseDate(evt.finishAt);
    const isLiveNow = now >= startDate && now <= finishDate;
    const isNextToday = !isLiveNow && evt.id === nextOrLiveEvt?.id && now < startDate;
    return isLiveNow || isNextToday;
  }

  getCardAuroraStyle(id: string): Record<string, string> {
    const seed = id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
    return getAuroraStyle(seed);
  }

  formatCourseName(name: string): string {
    return formatCourseName(name);
  }

  openZoomDirect(link: string): void {
    if (link) window.open(link, '_blank');
  }

  openVirtualCourseModal(course: ProcessedCourse): void {
    const existingEvt = this.events.find(e => {
      const title = parseEventTitle(e.title).cleanTitle.toLowerCase();
      return title.includes(course.name.toLowerCase()) || course.name.toLowerCase().includes(title);
    });

    if (existingEvt) {
      this.selectedEventForModal = existingEvt;
    } else {
      this.selectedEventForModal = {
        id: 'virtual:' + (course.courseId || course.sectionCode),
        title: `${course.name} (Virtual 24/7)`,
        modality: 'VT',
        type: 'SESSION',
        startAt: '',
        finishAt: '',
        metadata: {
          courseName: course.name,
          sectionCode: course.sectionCode,
          zoomLink: course.zoomLink,
          classLink: course.classLink,
          environmentType: 'Virtual 24/7'
        }
      };
    }
  }
}