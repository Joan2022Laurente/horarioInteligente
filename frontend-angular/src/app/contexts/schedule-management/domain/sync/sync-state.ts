/**
 * Máquina de estados explícita de sincronización.
 * Sustituye la bandera booleana en caché que sellaba estados erróneos como válidos.
 */
export type SyncState =
  | 'IDLE'
  | 'SYNCING'
  | 'SYNCED_FRESH'
  | 'DEGRADED_STALE'
  | 'FAILED_BACKOFF';

export type SyncEvent =
  | 'START'
  | 'SUCCESS_FRESH'
  | 'SUCCESS_STALE'
  | 'FAILURE'
  | 'RETRY'
  | 'RESET';

export interface SyncContext {
  readonly elapsedSinceAttemptMs: number | null;
  readonly backoffMs: number;
  readonly sealedToday: boolean;
}

const TRANSITIONS: Readonly<Record<SyncState, Partial<Record<SyncEvent, SyncState>>>> = {
  IDLE: { START: 'SYNCING', RETRY: 'SYNCING', RESET: 'IDLE' },
  SYNCING: { SUCCESS_FRESH: 'SYNCED_FRESH', SUCCESS_STALE: 'DEGRADED_STALE', FAILURE: 'FAILED_BACKOFF', RESET: 'IDLE' },
  SYNCED_FRESH: { START: 'SYNCING', RETRY: 'SYNCING', RESET: 'IDLE' },
  DEGRADED_STALE: { START: 'SYNCING', RETRY: 'SYNCING', RESET: 'IDLE' },
  FAILED_BACKOFF: { START: 'SYNCING', RETRY: 'SYNCING', RESET: 'IDLE' },
};

export function transitionSync(state: SyncState, event: SyncEvent): SyncState {
  return TRANSITIONS[state][event] ?? state;
}

/**
 * Un intento sólo es legítimo si no hay un sello fresco de hoy y, en backoff,
 * ya transcurrió la ventana. Nunca se devuelve un "éxito" supuesto.
 */
export function canAttempt(state: SyncState, context: SyncContext): boolean {
  if (context.sealedToday && state === 'SYNCED_FRESH') return false;
  if (state !== 'FAILED_BACKOFF') return true;
  if (context.elapsedSinceAttemptMs === null) return true;
  return context.elapsedSinceAttemptMs >= context.backoffMs;
}

export function describeSyncState(state: SyncState): string {
  switch (state) {
    case 'IDLE': return 'Sin sincronizar';
    case 'SYNCING': return 'Sincronizando';
    case 'SYNCED_FRESH': return 'Sincronizado';
    case 'DEGRADED_STALE': return 'Datos persistidos (modo sin conexión)';
    case 'FAILED_BACKOFF': return 'Sincronización fallida, reintento diferido';
  }
}
