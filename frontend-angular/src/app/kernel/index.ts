/** Shared Kernel.- API pública única. Sólo lo consumido por los contextos. */
export { DomainError } from './domain/domain-error';
export type { DomainErrorCode } from './domain/domain-error';
export type { Result } from './domain/result';
export { ok, err } from './domain/result';
export { TimeWindow } from './domain/value-objects/time-window';
export { parseDate, formatTime, formatTime12, minutesBetween, formatTimeRange, formatDateShort } from './domain/time';
export { StudentCode } from './domain/value-objects/student-code';
export { CourseCode } from './domain/value-objects/course-code';
export { SectionId } from './domain/value-objects/section-id';

export type { KeyValueStorage, TypedStorageKey, StorageRead, StorageWrite, StorageFailure } from './ports/key-value-storage';
export type { Clock, TickGranularity } from './ports/clock';
export type { UiFeedback } from './ports/ui-feedback';
export type { ExternalLinks } from './ports/external-links';
export type { Scheduler } from './ports/scheduler';
export type { AudioOutput } from './ports/audio-output';

export { AUDIO_OUTPUT, CLOCK, EXTERNAL_LINKS, KEY_VALUE_STORAGE, SCHEDULER, UI_FEEDBACK, STUDENT_DATA_PREFIX } from './kernel.tokens';
export { KERNEL_PROVIDERS } from './kernel.providers';
