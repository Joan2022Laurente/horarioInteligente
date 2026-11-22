import { Injectable, inject } from '@angular/core';
import { AuthService } from '@data/services/auth.service';
import { IdentityReaderPort } from '../../domain/ports/identity-reader.port';

/** Adaptador temporal hacia el AuthService legado hasta migrar student-identity. */
@Injectable()
export class LegacyIdentityReader implements IdentityReaderPort {
  private readonly auth = inject(AuthService);

  studentCode(): string {
    return (this.auth.currentStudent()?.studentCode || this.auth.currentStudent()?.username || '').toUpperCase();
  }

  isAuthenticated(): boolean {
    return this.auth.isAuthenticated();
  }
}
