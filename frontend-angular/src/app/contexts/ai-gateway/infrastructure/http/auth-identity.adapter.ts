import { Injectable, inject } from '@angular/core';
import { AuthService } from '@data/services/auth.service';
import { StudentCode } from '../../../../kernel/index';
import { AiIdentityPort } from '../../domain/ports/identity.port';

@Injectable()
export class AuthIdentityAdapter implements AiIdentityPort {
  private readonly auth = inject(AuthService);

  studentCode(): StudentCode | null {
    const profile = this.auth.currentStudent();
    const result = StudentCode.tryCreate(profile?.studentCode || profile?.username || '');
    return result.ok ? result.value : null;
  }
}
