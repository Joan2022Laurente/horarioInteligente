import { Injectable, inject } from '@angular/core';
import { KEY_VALUE_STORAGE, TypedStorageKey } from '../../../../kernel/index';
import { SyncGatePort, SyncGateRecord } from '../../domain/ports/sync-gate.port';
import { SyncState } from '../../domain/sync/sync-state';

interface GatePayload {
  state: SyncState;
  sealedDate: string | null;
  lastAttemptAt: number | null;
}

const VALID_STATES: readonly string[] = ['IDLE', 'SYNCING', 'SYNCED_FRESH', 'DEGRADED_STALE', 'FAILED_BACKOFF'];

/** Clave tipada por alumno, versión de esquema y validación estricta al leer. */
function gateKey(studentCode: string): TypedStorageKey<GatePayload> {
  return {
    prefix: 'schedule-management',
    name: `sync-gate:${studentCode}`,
    version: 1,
    validate(raw: unknown): GatePayload | null {
      if (!raw || typeof raw !== 'object') return null;
      const value = raw as Partial<GatePayload>;
      if (!VALID_STATES.includes(value.state ?? '')) return null;
      if (value.sealedDate !== null && typeof value.sealedDate !== 'string') return null;
      if (value.lastAttemptAt !== null && (typeof value.lastAttemptAt !== 'number' || !Number.isFinite(value.lastAttemptAt))) return null;
      return {
        state: value.state as SyncState,
        sealedDate: value.sealedDate ?? null,
        lastAttemptAt: value.lastAttemptAt ?? null,
      };
    },
  };
}

const EMPTY: SyncGateRecord = { state: 'IDLE', sealedDate: null, lastAttemptAt: null };

/** Adaptador del gate: localStorage queda confinado al Kernel. */
@Injectable({ providedIn: 'root' })
export class SyncGateStorage implements SyncGatePort {
  private readonly storage = inject(KEY_VALUE_STORAGE);

  read(studentCode: string): SyncGateRecord {
    if (!studentCode) return EMPTY;
    const result = this.storage.read(gateKey(studentCode));
    return result.ok ? result.value : EMPTY;
  }

  write(studentCode: string, record: SyncGateRecord): void {
    this.persistState(studentCode, { ...record });
  }

  recordAttempt(studentCode: string, at: number): void {
    this.write(studentCode, { state: 'FAILED_BACKOFF', sealedDate: null, lastAttemptAt: at });
  }

  recordSealed(studentCode: string, date: string, at: number): void {
    this.write(studentCode, { state: 'SYNCED_FRESH', sealedDate: date, lastAttemptAt: at });
  }

  recordFailure(studentCode: string, at: number): void {
    this.write(studentCode, { state: 'FAILED_BACKOFF', sealedDate: null, lastAttemptAt: at });
  }

  clear(studentCode: string): void {
    this.storage.remove('schedule-management', `sync-gate:${studentCode}`);
  }

  private persistState(studentCode: string, value: GatePayload): void {
    if (!studentCode) return;
    this.storage.write(gateKey(studentCode), value);
  }
}
