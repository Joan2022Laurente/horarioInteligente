import { InjectionToken } from '@angular/core';
import { EnrollmentContextPort } from './domain/ports/enrollment-context.port';
import { SyllabusRepositoryPort } from './domain/ports/syllabus-repository.port';

export const SYLLABUS_REPOSITORY = new InjectionToken<SyllabusRepositoryPort>('syllabus-catalog.Repository');
export const ENROLLMENT_CONTEXT = new InjectionToken<EnrollmentContextPort>('syllabus-catalog.EnrollmentContext');
