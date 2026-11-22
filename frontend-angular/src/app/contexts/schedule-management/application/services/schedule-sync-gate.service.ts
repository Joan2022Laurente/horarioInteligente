import { Injectable, inject } from '@angular/core';
import { CLOCK } from '../../../../kernel/index';
import { SYNC_GATE_PORT } from '../../schedule-management.tokens';
import { SyncGatePort, SyncGateRecord } from '../../domain/ports/sync-gate.port';
import { canAttempt, SyncState, transitionSync } from '../../domain/sync/sync-state';

export const SYNC_BACKOFF_MS = 15 * 60 * 1000;

export interface SyncGateStatus extends SyncGateRecord {
  readonly nextRetryAt: number | null;
}

/** Máquina de estados aplicada al gate. Fail-closed: lo no certificado no se sella. */
@Injectable({ providedIn: 'root' })
export class ScheduleSyncGate {
  private readonly storage = inject(SYNC_GATE_PORT) as SyncGatePort;
  private readonly clock = inject(CLOCK);

  status(studentCode: string): SyncGateStatus {
    const record = this.storage.read(studentCode);
    return {
      ...record,
      nextRetryAt: record.lastAttemptAt === null ? null : record.lastAttemptAt + SYNC_BACKOFF_MS,
    };
  }

  state(studentCode: string): SyncState {
    return this.storage.read(studentCode).state;
  }

  shouldAttempt(studentCode: string, today: string): boolean {
    if (!studentCode) return true;
    const record = this.storage.read(studentCode);
    return canAttempt(record.state, {
      sealedToday: record.sealedDate === today,
      elapsedSinceAttemptMs: record.lastAttemptAt === null ? null : this.clock.now().getTime() - record.lastAttemptAt,
      backoffMs: SYNC_BACKOFF_MS,
    });
  }

  start(studentCode: string): void {
    if (!studentCode) return;
    const next = transitionSync(this.storage.read(studentCode).state, 'START');
    this.persistState(studentCode, next);
  }

  onSuccess(studentCode: string, today: string, stale: boolean): void {
    if (!studentCode) return;
    const event = stale ? 'SUCCESS_STALE' : 'SUCCESS_FRESH';
    const next = transitionSync(this.storage.read(studentCode).state, event);
    if (next === 'SYNCED_FRESH') {
      this.storage.recordSealed(studentCode, today, this.clock.now().getTime());
    } else {
      this.persistState(studentCode, next);
    }
  }

  onFailure(studentCode: string): void {
    this.storage.recordFailure(studentCode, this.clock.now().getTime());
  }

  reset(studentCode: string): void {
    this.storage.clear(studentCode);
  }

  private persistState(studentCode: string, state: SyncState): void {
    const current = this.storage.read(studentCode);
    this.storage.write(studentCode, { state, sealedDate: current.sealedDate, lastAttemptAt: current.lastAttemptAt });
  }
}
