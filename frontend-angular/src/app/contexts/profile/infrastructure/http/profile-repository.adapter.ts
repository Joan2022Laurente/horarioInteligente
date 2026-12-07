import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { AuthService } from '@data/services/auth.service';
import { ProfileService } from '@data/services/profile.service';
import { StudentProfile } from '@domain/models/utp.model';
import { getCachedStudentProfile } from '@data/syllabus/client-storage';
import { StudentCode } from '../../../../kernel/index';
import { ProfileDraft, StudentProfileEntity } from '../../domain/entities/student-profile.entity';
import { ProfileRepositoryPort } from '../../domain/ports/profile-repository.port';

/** Adaptador strangler sobre ProfileService/AuthService. */
@Injectable()
export class HttpProfileRepository implements ProfileRepositoryPort {
  private readonly profile = inject(ProfileService);
  private readonly auth = inject(AuthService);

  read(): Observable<StudentProfileEntity | null> {
    return this.profile.getMyProfile().pipe(map((res) => (res.success && res.data ? this.toEntity(res.data) : null)));
  }

  update(draft: ProfileDraft): Observable<StudentProfileEntity | null> {
    return this.profile.updateMyProfile({
      ...(draft.phone !== undefined ? { phoneWhatsapp: draft.phone ?? '' } : {}),
      ...(draft.socialLink !== undefined ? { socialLink: draft.socialLink ?? '' } : {}),
      ...(draft.campusLocation !== undefined ? { campusLocation: draft.campusLocation ?? '' } : {}),
      ...(draft.bio !== undefined ? { bio: draft.bio ?? '' } : {}),
      ...(draft.avatarColor !== undefined ? { avatarColor: draft.avatarColor ?? '' } : {}),
    }).pipe(map((res) => (res.success && res.data ? this.toEntity(res.data) : null)));
  }

  uploadAvatar(file: File): Promise<string> {
    return this.profile.uploadAvatar(file);
  }

  logout(): void {
    this.auth.logout();
  }

  private fromCache(): StudentProfileEntity | null {
    const cached = getCachedStudentProfile();
    if (!cached) return null;
    return this.toEntity({
      studentCode: cached.studentCode || cached.username || '',
      fullName: cached.fullName || cached.name || '',
      email: cached.email || '',
      career: cached.career,
      campus: cached.campus,
      currentCycle: cached.currentCycle,
      phoneWhatsapp: cached.phoneWhatsapp,
      socialLink: cached.socialLink,
      campusLocation: cached.campusLocation,
      bio: cached.bio,
      avatarUrl: cached.avatarUrl,
      avatarColor: cached.avatarColor,
      username: cached.username || '',
    } as StudentProfile);
  }

  private toEntity(raw: StudentProfile): StudentProfileEntity | null {
    const code = StudentCode.tryCreate(raw.studentCode || raw.username || '');
    if (!code.ok) return null;
    return {
      studentCode: code.value,
      fullName: raw.fullName || raw.name || '',
      email: raw.email || '',
      role: raw.role?.toUpperCase() === 'ADMIN' ? 'ADMIN' : 'STUDENT',
      career: raw.career ?? null,
      campus: raw.campus ?? null,
      currentCycle: typeof raw.currentCycle === 'number' ? raw.currentCycle : null,
      phone: raw.phoneWhatsapp ?? null,
      socialLink: raw.socialLink ?? null,
      campusLocation: raw.campusLocation ?? null,
      bio: raw.bio ?? null,
      avatarUrl: raw.avatarUrl ?? null,
      avatarColor: raw.avatarColor ?? null,
    };
  }
}
