/**
 * Error de dominio tipado.-kernel
 * Ninguna regla de negocio debe expresarse como booleano suelto ni como
 * excepción genérica: todo fallo de invariante lleva un código estable.
 */
export type DomainErrorCode =
  | 'INVALID_STUDENT_CODE'
  | 'INVALID_COURSE_CODE'
  | 'INVALID_SECTION_ID'
  | 'INVALID_PRICE'
  | 'INVALID_PHONE'
  | 'INVALID_CAMPUS_LOCATION'
  | 'INVALID_SOCIAL_LINK'
  | 'INVALID_TIME_WINDOW'
  | 'INVALID_WEIGHT'
  | 'INVALID_GRADE';

export class DomainError extends Error {
  constructor(
    readonly code: DomainErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'DomainError';
    Object.setPrototypeOf(this, DomainError.prototype);
  }
}
