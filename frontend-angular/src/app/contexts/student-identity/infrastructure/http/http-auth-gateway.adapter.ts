import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { AuthService } from '@data/services/auth.service';
import { ScheduleService } from '@data/services/schedule.service';
import { StudentProfile } from '@domain/models/utp.model';
import { StudentCode } from '../../../../kernel/index';
import { AuthGatewayPort, BootstrapResult, LoginResult } from '../../domain/ports/auth-gateway.port';
import { StudentIdentity } from '../../domain/entities/session.entity';

/** Adaptador strangler sobre AuthService: traduce DTOs sin inventar atributos. */
@Injectable()
export class HttpAuthGateway implements AuthGatewayPort {
  private readonly auth = inject(AuthService);
  private readonly schedule = inject(ScheduleService);

  login(username: string, password: string): Observable<LoginResult> {
    return this.auth.login({ username, password }).pipe(
      map((response): LoginResult => ({
        success: Boolean(response.success && response.data),
        identity: response.data ? this.toIdentity(response.data) : null,
        error: response.error || response.message || null,
      })),
    );
  }

  bootstrap(): Observable<BootstrapResult> {
    return this.auth.bootstrapSession().pipe(
      map((response): BootstrapResult => ({
        success: Boolean(response.success && response.data),
        summary: response.data
          ? {
              coursesCount: response.data.coursesCount,
              syllabiSynced: response.data.syllabiSynced,
              syllabiTotal: response.data.syllabiTotal,
            }
          : null,
        error: response.error || response.message || null,
      })),
    );
  }

  finalize(): void {
    this.auth.finalizeLogin();
  }

  cancel(): void {
    this.auth.cancelPendingLogin();
  }

  logout(): void {
    this.auth.logout();
  }

  refreshSchedule(): void {
    this.schedule.getSchedule().subscribe();
  }

  /** Los campos ausentes son null o cadena vacía: nunca se inventa identidad académica. */
  private toIdentity(profile: StudentProfile): StudentIdentity {
    return {
      studentCode: StudentCode.create(profile.studentCode || profile.username || ''),
      fullName: profile.fullName || profile.name || '',
      email: profile.email || '',
      career: profile.career ?? null,
      campus: profile.campus ?? null,
      currentCycle: typeof profile.currentCycle === 'number' ? profile.currentCycle : null,
    };
  }
}
