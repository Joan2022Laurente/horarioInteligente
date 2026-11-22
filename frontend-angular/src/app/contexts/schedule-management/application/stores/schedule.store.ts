import { Injectable, Injector, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { CLOCK } from '../../../../kernel/index';
import { Course, ProcessedCourse, UTPCurrentInterval, UTPEvent } from '@domain/models/utp.model';
import { ScheduleLoadResult } from '../../domain/ports/schedule-repository.port';
import { SyncState } from '../../domain/sync/sync-state';

const EMPTY_RESULT: ScheduleLoadResult = {
  interval: null, schedule: null, status: 'success', error: null,
  freshness: 'NONE', snapshotDate: null, loading: false,
};

/** Estado primario del horario. Los números de semana reales llegan del backend. */
@Injectable()
export class ScheduleStore {
  private readonly injector = inject(Injector);
  private readonly clock = inject(CLOCK);

  /** Tick por minuto: urgencias y "Hoy" no se recalculan cada segundo. */
  readonly now = toSignal(this.clock.ticks$('minute'), {
    initialValue: this.clock.now(),
    injector: this.injector,
  });

  readonly loadResult = signal<ScheduleLoadResult>(EMPTY_RESULT);
  readonly events = signal<readonly UTPEvent[]>([]);
  readonly courses = signal<readonly ProcessedCourse[]>([]);
  readonly enrolledCourses = signal<readonly Course[]>([]);
  readonly virtualCourses = signal<readonly ProcessedCourse[]>([]);

  /** 0 = dato aún no recibido. Nunca se siembra una semana falsa. */
  readonly currentWeek = signal(0);
  readonly totalWeeks = signal(0);
  readonly selectedWeek = signal(0);
  readonly selectedModality = signal('ALL');
  readonly syncState = signal<SyncState>('IDLE');
  readonly selectedEvent = signal<UTPEvent | null>(null);

  readonly hasData = computed(() => this.events().length > 0);
  readonly isLoading = computed(() => this.loadResult().loading);
}
