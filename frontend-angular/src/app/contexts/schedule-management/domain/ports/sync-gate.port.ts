import { SyncState } from '../sync/sync-state';

export interface SyncGateRecord {
  readonly state: SyncState;
  readonly sealedDate: string | null;
  readonly lastAttemptAt: number | null;
}

/** Persistencia del gate de sincronización, separada del transporte HTTP. */
export interface SyncGatePort {
  read(studentCode: string): SyncGateRecord;
  write(studentCode: string, record: SyncGateRecord): void;
  recordAttempt(studentCode: string, at: number): void;
  recordSealed(studentCode: string, date: string, at: number): void;
  recordFailure(studentCode: string, at: number): void;
  clear(studentCode: string): void;
}
