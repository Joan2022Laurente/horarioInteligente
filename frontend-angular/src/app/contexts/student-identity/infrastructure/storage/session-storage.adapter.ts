import { Injectable, inject } from '@angular/core';
import { KEY_VALUE_STORAGE, STUDENT_DATA_PREFIX, StudentCode, TypedStorageKey } from '../../../../kernel/index';
import { clearAllLocalUserData } from '@data/syllabus/client-storage';
import { SessionStoragePort } from '../../domain/ports/session-storage.port';
import { StudentIdentity } from '../../domain/entities/session.entity';

const PROFILE_KEY: TypedStorageKey<StudentIdentity> = {
  prefix: 'student-identity',
  name: 'session',
  version: 2,
  validate(raw: unknown): StudentIdentity | null {
    if (!raw || typeof raw !== 'object') return null;
    const value = raw as {
      studentCode?: string;
      fullName?: string;
      email?: string;
      career?: string | null;
      campus?: string | null;
      currentCycle?: number | null;
    };
    const code = StudentCode.tryCreate(value.studentCode);
    if (!code.ok || typeof value.fullName !== 'string') return null;
    return {
      studentCode: code.value,
      fullName: value.fullName,
      email: value.email || '',
      career: value.career ?? null,
      campus: value.campus ?? null,
      currentCycle: typeof value.currentCycle === 'number' ? value.currentCycle : null,
    };
  },
};

const CODE_KEY: TypedStorageKey<string> = {
  prefix: 'student-identity',
  name: 'current-code',
  version: 1,
  validate(raw: unknown): string | null {
    return typeof raw === 'string' && raw.trim() ? raw.trim() : null;
  },
};

/** Sesión persistida tras el puerto del Kernel; el código se reconstruye como VO al leer. */
@Injectable()
export class SessionStorageAdapter implements SessionStoragePort {
  private readonly storage = inject(KEY_VALUE_STORAGE);

  read(): StudentIdentity | null {
    const result = this.storage.read(PROFILE_KEY);
    return result.ok ? result.value : null;
  }

  write(identity: StudentIdentity): void {
    if (!identity) return;
    this.storage.write(PROFILE_KEY, {
      studentCode: identity.studentCode.value,
      fullName: identity.fullName,
      email: identity.email,
      career: identity.career,
      campus: identity.campus,
      currentCycle: identity.currentCycle,
    } as unknown as StudentIdentity);
    this.setStudentCode(identity.studentCode.value);
  }

  studentCode(): string {
    const result = this.storage.read(CODE_KEY);
    return result.ok ? result.value : '';
  }

  setStudentCode(code: string): void {
    if (code) this.storage.write(CODE_KEY, code.toUpperCase());
  }

  clear(): void {
    this.storage.remove('student-identity', 'session');
    this.storage.remove('student-identity', 'current-code');
  }

  clearAllStudentData(): void {
    this.clear();
    this.storage.removeByPrefix(STUDENT_DATA_PREFIX);
    clearAllLocalUserData();
  }
}
