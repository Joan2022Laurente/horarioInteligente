/** @deprecated Strangler Fase 3: sustituido por la máquina de estados de schedule-management. */
import { Injectable, InjectionToken, inject } from '@angular/core';

export const SCHEDULE_CLOCK = new InjectionToken<() => number>('SCHEDULE_CLOCK', {
  providedIn: 'root',
  factory: () => () => Date.now(),
});

export const SYNC_BACKOFF_MS = 15 * 60 * 1000;

@Injectable({ providedIn: 'root' })
export class ScheduleSyncGate {
  private readonly now = inject(SCHEDULE_CLOCK);
  private sealKey = (c: string) => `utp_schedule_last_sync_${c}`;
  private attemptKey = (c: string) => `utp_schedule_last_attempt_${c}`;

  shouldAttempt(studentCode: string, today: string): boolean {
    if (!studentCode) return true;
    if (this.read(this.sealKey(studentCode)) === today) return false;
    const last = Number(this.read(this.attemptKey(studentCode)));
    if (Number.isFinite(last) && last > 0) {
      const elapsed = this.now() - last;
      if (elapsed >= 0 && elapsed < SYNC_BACKOFF_MS) return false;
    }
    return true;
  }

  isSealedToday(studentCode: string, today: string): boolean {
    if (!studentCode) return false;
    return this.read(this.sealKey(studentCode)) === today;
  }

  recordSealed(studentCode: string, today: string): void {
    if (!studentCode) return;
    this.write(this.sealKey(studentCode), today);
    this.remove(this.attemptKey(studentCode));
  }

  recordUnsealed(studentCode: string): void {
    if (!studentCode) return;
    this.remove(this.sealKey(studentCode));
    this.write(this.attemptKey(studentCode), String(this.now()));
  }

  nextRetryAt(studentCode: string): number | null {
    if (!studentCode) return null;
    const last = Number(this.read(this.attemptKey(studentCode)));
    return Number.isFinite(last) && last > 0 ? last + SYNC_BACKOFF_MS : null;
  }

  private read(k: string): string | null {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  }

  private write(k: string, v: string): void {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* noop */
    }
  }

  private remove(k: string): void {
    try {
      localStorage.removeItem(k);
    } catch {
      /* noop */
    }
  }
}
