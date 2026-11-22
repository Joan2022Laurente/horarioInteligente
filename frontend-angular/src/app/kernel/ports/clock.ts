import { Observable } from 'rxjs';

export type TickGranularity = 'second' | 'minute';

/**
 * Puerto de reloj.-kernel
 * Una única fuente de tiempo. Los componentes nunca crean temporizadores.
 */
export interface Clock {
  now(): Date;
  ticks$(granularity: TickGranularity): Observable<Date>;
}
