import { TimeWindow } from '../../../../kernel/index';
import { TodayClass } from '../entities/today-class.entity';

export type ClassStatus = 'done' | 'live' | 'wait';

export interface CurrentAndNext {
  currentClass: TodayClass | null;
  nextClass: TodayClass | null;
  minutesToNext: number | null;
  minutesRemainingCurrent: number | null;
}

function isRegular(c: TodayClass): boolean {
  return !c.isLongLasting && c.modality !== 'VT' && !!c.startAt && !!c.finishAt;
}

function windowOf(c: TodayClass) {
  return TimeWindow.tryCreate(c.startAt, c.finishAt);
}

/** Estado y progreso de una clase en un instante dado. Política pura de dominio. */
export function getClassStatus(c: TodayClass, now: Date): ClassStatus {
  if (!c.startAt || !c.finishAt) return 'wait';
  const timeWindow = windowOf(c);
  if (!timeWindow.ok) return 'wait';
  if (now >= timeWindow.value.end) return 'done';
  if (timeWindow.value.contains(now)) return 'live';
  return 'wait';
}

export function getClassProgressPct(c: TodayClass | null, now: Date): number {
  if (!c || !c.startAt || !c.finishAt) return 0;
  const timeWindow = windowOf(c);
  return timeWindow.ok ? timeWindow.value.progressAt(now) : 0;
}

export function getMinutesRemaining(c: TodayClass | null, now: Date): number | null {
  if (!c) return null;
  const timeWindow = windowOf(c);
  return timeWindow.ok && timeWindow.value.contains(now) ? timeWindow.value.minutesRemainingAt(now) : null;
}

export function getCurrentAndNextClass(classes: readonly TodayClass[], refDate: Date): CurrentAndNext {
  let currentClass: TodayClass | null = null;
  let nextClass: TodayClass | null = null;
  let minDiff = Infinity;
  let minutesRemainingCurrent: number | null = null;
  const refTime = refDate.getTime();

  for (const c of classes.filter(isRegular)) {
    const timeWindow = windowOf(c);
    if (!timeWindow.ok) continue;
    const start = timeWindow.value.start.getTime();
    const end = timeWindow.value.end.getTime();

    if (refTime >= start && refTime <= end) {
      currentClass = c;
      minutesRemainingCurrent = timeWindow.value.minutesRemainingAt(refDate);
    }
    if (start > refTime) {
      const diff = start - refTime;
      if (diff < minDiff) {
        minDiff = diff;
        nextClass = c;
      }
    }
  }

  return {
    currentClass,
    nextClass,
    minutesToNext: minDiff !== Infinity ? Math.floor(minDiff / 60_000) : null,
    minutesRemainingCurrent,
  };
}

