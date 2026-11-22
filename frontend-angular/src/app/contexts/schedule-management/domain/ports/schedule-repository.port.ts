import { Observable } from 'rxjs';
import { ScheduleInterval, UTPCurrentInterval } from '@domain/models/utp.model';

export interface ScheduleLoadResult {
  readonly interval: UTPCurrentInterval | null;
  readonly schedule: ScheduleInterval | null;
  readonly status: 'success' | 'error';
  readonly error: string | null;
  readonly freshness: 'FRESH' | 'STALE' | 'NONE';
  readonly snapshotDate: string | null;
  readonly loading: boolean;
}

/** Repositorio HTTP del contexto. Las rutas /api/v1/horario no cambian. */
export interface ScheduleRepositoryPort {
  observeLoadState(): Observable<ScheduleLoadResult>;
  cachedInterval(): UTPCurrentInterval | null;
  load(): Observable<ScheduleLoadResult>;
  sync(): Observable<ScheduleLoadResult>;
}
