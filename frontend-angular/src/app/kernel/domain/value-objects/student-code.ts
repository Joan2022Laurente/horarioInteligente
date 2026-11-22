import { DomainError } from '../domain-error';
import { ok, err, Result } from '../result';

/** Código institucional del estudiante. Validado en la creación, inmutable. */
export class StudentCode {
  private constructor(readonly value: string) {}

  static tryCreate(raw: string | null | undefined): Result<StudentCode> {
    const value = (raw ?? '').trim().toUpperCase();
    // Acepta códigos UTP (u20231234), numéricos y correos institucionales.
    if (!/^[A-Z0-9@._-]{3,40}$/.test(value)) {
      return err(new DomainError('INVALID_STUDENT_CODE', `Código de estudiante inválido: "${raw ?? ''}"`));
    }
    return ok(new StudentCode(value));
  }

  static create(raw: string | null | undefined): StudentCode {
    const result = StudentCode.tryCreate(raw);
    if (!result.ok) throw result.error;
    return result.value;
  }

  equals(other: StudentCode): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
