import { DomainError } from '../domain-error';
import { ok, err, Result } from '../result';

/** Código de asignatura. Validado en la creación, inmutable. */
export class CourseCode {
  private constructor(readonly value: string) {}

  static tryCreate(raw: string | null | undefined): Result<CourseCode> {
    const value = (raw ?? '').trim().toUpperCase();
    if (!/^[A-Z0-9ÁÉÍÓÚÑ][A-Z0-9ÁÉÍÓÚÑ\s\-/]{1,39}$/.test(value)) {
      return err(new DomainError('INVALID_COURSE_CODE', `Código de curso inválido: "${raw ?? ''}"`));
    }
    return ok(new CourseCode(value));
  }

  static create(raw: string | null | undefined): CourseCode {
    const result = CourseCode.tryCreate(raw);
    if (!result.ok) throw result.error;
    return result.value;
  }

  equals(other: CourseCode): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
