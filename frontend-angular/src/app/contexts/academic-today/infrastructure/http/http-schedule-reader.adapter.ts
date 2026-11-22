import { Injectable, Injector, inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { Observable, combineLatest, map } from 'rxjs';
import { ScheduleService } from '@data/services/schedule.service';
import { UTPCurrentInterval } from '@domain/models/utp.model';
import { getCachedCalendarData } from '@data/syllabus/client-storage';
import { ScheduleReaderPort } from '../../domain/ports/schedule-reader.port';
import { TodaySnapshot } from '../../domain/entities/today-class.entity';
import { toTodaySnapshot } from '../mappers/today.mapper';

/** Adaptador del puerto de horario sobre el ScheduleService existente (strangler). */
@Injectable()
export class HttpScheduleReader implements ScheduleReaderPort {
  private readonly scheduleService = inject(ScheduleService);
  private readonly injector = inject(Injector);

  private cachedInterval(): UTPCurrentInterval | null {
    return getCachedCalendarData()?.data?.current_interval ?? null;
  }

  private build(interval: UTPCurrentInterval | null, loadState: ReturnType<ScheduleService['loadState']>, loading: boolean): TodaySnapshot {
    const effective = interval?.events?.length ? interval : this.cachedInterval();
    return toTodaySnapshot(effective, loadState, loading);
  }

  observe(): Observable<TodaySnapshot> {
    return combineLatest([
      toObservable(this.scheduleService.currentInterval, { injector: this.injector }),
      toObservable(this.scheduleService.loadState, { injector: this.injector }),
      toObservable(this.scheduleService.loading, { injector: this.injector }),
    ]).pipe(map(([interval, loadState, loading]) => this.build(interval, loadState, loading)));
  }

  cached(): TodaySnapshot | null {
    const interval = this.cachedInterval();
    if (!interval?.events?.length) return null;
    return this.build(interval, this.scheduleService.loadState(), this.scheduleService.loading());
  }

  load(): void {
    this.scheduleService.getSchedule().subscribe();
  }

  sync(): void {
    this.scheduleService.syncSchedule().subscribe();
  }
}
