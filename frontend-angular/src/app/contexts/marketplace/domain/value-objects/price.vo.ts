import { DomainError, err, ok, Result } from '../../../../kernel/index';

/** Precio en soles. Inmutable; un precio ausente o no positivo no puede existir. */
export class Price {
  private constructor(readonly amount: number) {}

  static tryCreate(value: unknown): Result<Price> {
    const amount = Number(value);
    if (!Number.isFinite(amount) || amount <= 0) {
      return err(new DomainError('INVALID_PRICE', `Precio inválido: ${String(value)}`));
    }
    return ok(new Price(Math.round(amount * 100) / 100));
  }

  static create(value: unknown): Price {
    const result = Price.tryCreate(value);
    if (!result.ok) throw result.error;
    return result.value;
  }

  get label(): string {
    return `S/ ${this.amount.toFixed(2)}`;
  }

  toString(): string {
    return this.label;
  }
}
