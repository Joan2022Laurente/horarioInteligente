import { DomainError } from './domain-error';

/**
 * Resultado explícito. Reemplaza los `null` / valores por defecto inventados
 * por un estado de error que la capa superior debe manejar.
 */
export type Result<T, E = DomainError> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };

export const ok = <T, E = DomainError>(value: T): Result<T, E> => ({ ok: true, value });

export const err = <E = DomainError, T = never>(error: E): Result<T, E> => ({ ok: false, error });
