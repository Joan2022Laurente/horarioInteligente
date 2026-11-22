import { DomainError, err, ok, Result } from '../../../../kernel/index';

/** Número de WhatsApp peruano. Vacío = ausencia válida; formato inválido = error. */
export class PhoneNumber {
  private constructor(readonly digits: string) {}
  static tryCreate(raw: string | null | undefined): Result<PhoneNumber | null> {
    const trimmed = (raw ?? '').trim();
    if (!trimmed) return ok(null);
    const digits = trimmed.replace(/\D/g, '');
    if (!/^9\d{8}$/.test(digits)) {
      return err(new DomainError('INVALID_PHONE', 'Ingresa un número de 9 dígitos que comience con 9 (Perú).'));
    }
    return ok(new PhoneNumber(digits));
  }
  get label(): string { return `+51 ${this.digits}`; }
}

/** Punto de entrega en campus. Vacío = ausencia válida. */
export class CampusLocation {
  private constructor(readonly value: string) {}
  static tryCreate(raw: string | null | undefined): Result<CampusLocation | null> {
    const value = (raw ?? '').trim();
    if (!value) return ok(null);
    if (value.length > 100) {
      return err(new DomainError('INVALID_CAMPUS_LOCATION', 'Indica un punto de entrega válido (máx. 100 caracteres).'));
    }
    return ok(new CampusLocation(value));
  }
}

/** Enlace social o portafolio. Vacío = ausencia válida; texto inválido = error. */
export class SocialLink {
  private constructor(readonly value: string) {}
  static tryCreate(raw: string | null | undefined): Result<SocialLink | null> {
    const value = (raw ?? '').trim();
    if (!value) return ok(null);
    try {
      const url = new URL(value);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('protocolo');
    } catch {
      return err(new DomainError('INVALID_SOCIAL_LINK', 'Pega un enlace completo que empiece con http:// o https://'));
    }
    return ok(new SocialLink(value));
  }
}
