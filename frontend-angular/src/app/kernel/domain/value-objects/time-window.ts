import { DomainError } from '../domain-error';
import { ok, err, Result } from '../result';

function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  const normalized = value.includes('T') ? value : value.replace(' ', 'T');
  const date = new Date(normalized);
  return isNaN(date.getTime()) || date.getTime() === 0 ? null : date;
}

/** Franja horaria válida: inicio anterior al fin y dentro de un mismo día. */
export class TimeWindow {
  private constructor(
    readonly start: Date,
    readonly end: Date,
  ) {}

  static tryCreate(start: string | Date | null | undefined, end: string | Date | null | undefined): Result<TimeWindow> {
    const s = toDate(start);
    const e = toDate(end);
    if (!s || !e) {
      return err(new DomainError('INVALID_TIME_WINDOW', 'La franja horaria tiene fechas inválidas'));
    }
    if (s.getTime() >= e.getTime()) {
      return err(new DomainError('INVALID_TIME_WINDOW', 'El inicio debe ser anterior al fin de la franja'));
    }
    if (
      s.getFullYear() !== e.getFullYear() ||
      s.getMonth() !== e.getMonth() ||
      s.getDate() !== e.getDate()
    ) {
      return err(new DomainError('INVALID_TIME_WINDOW', 'La franja debe estar dentro de un mismo día'));
    }
    return ok(new TimeWindow(s, e));
  }

  contains(instant: Date): boolean {
    const t = instant.getTime();
    return t >= this.start.getTime() && t <= this.end.getTime();
  }

  progressAt(instant: Date): number {
    const total = this.end.getTime() - this.start.getTime();
    if (total <= 0) return 0;
    const elapsed = instant.getTime() - this.start.getTime();
    return Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)));
  }

  minutesRemainingAt(instant: Date): number {
    return Math.max(0, Math.floor((this.end.getTime() - instant.getTime()) / 60_000));
  }
}
