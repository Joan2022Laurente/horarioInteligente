import { Injectable } from '@angular/core';
import { EMPTY, Observable, fromEvent, map, startWith, switchMap, timer } from 'rxjs';
import { Clock, TickGranularity } from '../ports/clock';

/**
 * Reloj único de la aplicación. Se suspende cuando la pestaña está oculta y
 * se resincroniza leyendo la hora real al volver (nunca acumula ticks).
 */
@Injectable({ providedIn: 'root' })
export class BrowserClock implements Clock {
  now(): Date {
    return new Date();
  }

  ticks$(granularity: TickGranularity): Observable<Date> {
    const period = granularity === 'second' ? 1_000 : 60_000;
    if (typeof document === 'undefined') {
      return timer(period, period).pipe(map(() => this.now()));
    }

    return fromEvent(document, 'visibilitychange').pipe(
      startWith(null),
      switchMap(() =>
        document.hidden
          ? EMPTY
          : timer(period, period).pipe(map(() => this.now())),
      ),
    );
  }
}
