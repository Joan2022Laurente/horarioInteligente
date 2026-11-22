import { DomainError } from '../domain-error';
import { ok, err, Result } from '../result';

/** Identificador de sección institucional. Validado en la creación, inmutable. */
export class SectionId {
  private constructor(readonly value: string) {}

  static tryCreate(raw: string | null | undefined): Result<SectionId> {
    const value = (raw ?? '').trim();
    if (!/^[A-Za-z0-9][A-Za-z0-9\-]{2,63}$/.test(value)) {
      return err(new DomainError('INVALID_SECTION_ID', `Identificador de sección inválido: "${raw ?? ''}"`));
    }
    return ok(new SectionId(value));
  }

  static create(raw: string | null | undefined): SectionId {
    const result = SectionId.tryCreate(raw);
    if (!result.ok) throw result.error;
    return result.value;
  }

  equals(other: SectionId): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
