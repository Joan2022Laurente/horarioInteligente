import { Injectable, Injector, inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { Observable, combineLatest, map } from 'rxjs';
import { ScheduleService } from '@data/services/schedule.service';
import { getCachedCalendarData } from '@data/syllabus/client-storage';
import { ScheduleLoadResult, ScheduleRepositoryPort } from '../../domain/ports/schedule-repository.port';

/** Adaptador strangler sobre el ScheduleService existente. */
@Injectable()
export class HttpScheduleRepository implements ScheduleRepositoryPort {
  private readonly service = inject(ScheduleService);
  private readonly injector = inject(Injector);

  private build(
    interval: ReturnType<ScheduleService['currentInterval']>,
    schedule: ReturnType<ScheduleService['currentSchedule']>,
    state: ReturnType<ScheduleService['loadState']>,
    loading: boolean,
  ): ScheduleLoadResult {
    return {
      interval: interval?.events?.length ? interval : getCachedCalendarData()?.data?.current_interval ?? null,
      schedule,
      status: state.status === 'error' ? 'error' : state.status === 'loading' ? 'success' : 'success',
      error: state.error || null,
      freshness: state.freshness || 'NONE',
      snapshotDate: state.snapshotDate || null,
      loading,
    };
  }

  observeLoadState(): Observable<ScheduleLoadResult> {
    return combineLatest([
      toObservable(this.service.currentInterval, { injector: this.injector }),
      toObservable(this.service.currentSchedule, { injector: this.injector }),
      toObservable(this.service.loadState, { injector: this.injector }),
      toObservable(this.service.loading, { injector: this.injector }),
    ]).pipe(map(([interval, schedule, state, loading]) => this.build(interval, schedule, state, loading)));
  }

  cachedInterval() {
    return getCachedCalendarData()?.data?.current_interval ?? null;
  }

  load(): Observable<ScheduleLoadResult> {
    return this.service.getSchedule().pipe(map(() => this.currentResult()));
  }

  sync(): Observable<ScheduleLoadResult> {
    return this.service.syncSchedule().pipe(map(() => this.currentResult()));
  }

  private currentResult(): ScheduleLoadResult {
    const state = this.service.loadState();
    return this.build(this.service.currentInterval(), this.service.currentSchedule(), state, this.service.loading());
  }
}
