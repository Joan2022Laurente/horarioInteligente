import { Provider } from '@angular/core';
import { KERNEL_PROVIDERS } from '../../kernel/index';
import { TODAY_EVALUATION_READER, TODAY_PREFERENCES, TODAY_SCHEDULE_READER, TODAY_TASK_READER } from './academic-today.tokens';
import { CatalogEvaluationReader } from './infrastructure/http/catalog-evaluation-reader.adapter';
import { HttpScheduleReader } from './infrastructure/http/http-schedule-reader.adapter';
import { HttpTaskReader } from './infrastructure/http/http-task-reader.adapter';
import { TodayPreferencesStorage } from './infrastructure/storage/today-preferences.storage';
import { AudioCueService } from './infrastructure/audio/audio-cue.service';

/** Composition root del contexto academic-today. */
export const ACADEMIC_TODAY_PROVIDERS: Provider[] = [
  ...KERNEL_PROVIDERS,
  { provide: TODAY_SCHEDULE_READER, useClass: HttpScheduleReader },
  { provide: TODAY_TASK_READER, useClass: HttpTaskReader },
  { provide: TODAY_EVALUATION_READER, useClass: CatalogEvaluationReader },
  { provide: TODAY_PREFERENCES, useClass: TodayPreferencesStorage },
  AudioCueService,
];
