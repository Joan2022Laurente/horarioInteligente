import { Provider } from '@angular/core';
import { KERNEL_PROVIDERS } from '../../kernel/index';
import { HttpSyllabusRepository } from './infrastructure/http/syllabus.repository.adapter';
import { LegacyEnrollmentContextAdapter } from './infrastructure/http/legacy-enrollment-context.adapter';
import { SyllabusLocalRepository } from './infrastructure/storage/syllabus-local.repository';
import { SyllabusStore } from './application/stores/syllabus.store';
import { SyllabusFacade } from './application/facades/syllabus.facade';
import { ENROLLMENT_CONTEXT, SYLLABUS_REPOSITORY } from './syllabus-catalog.tokens';

export const SYLLABUS_CATALOG_PROVIDERS: Provider[] = [
  ...KERNEL_PROVIDERS,
  SyllabusLocalRepository,
  { provide: SYLLABUS_REPOSITORY, useClass: HttpSyllabusRepository },
  { provide: ENROLLMENT_CONTEXT, useClass: LegacyEnrollmentContextAdapter },
  SyllabusStore,
  SyllabusFacade,
];
