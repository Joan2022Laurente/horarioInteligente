import { DomainError, StudentCode } from '../../../../kernel/index';

/** Credenciales con código institucional tipado; sin valores por defecto. */
export class Credentials {
  private constructor(
    readonly studentCode: StudentCode,
    readonly password: string,
  ) {}

  static create(username: string, password: string): Credentials {
    const secret = password.trim();
    if (!secret) {
      throw new DomainError('INVALID_STUDENT_CODE', 'La contraseña institucional es obligatoria');
    }
    return new Credentials(StudentCode.create(username), secret);
  }

  get username(): string {
    return this.studentCode.value;
  }
}
