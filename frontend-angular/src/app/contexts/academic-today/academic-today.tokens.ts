import { InjectionToken } from '@angular/core';
import { EvaluationReaderPort } from './domain/ports/evaluation-reader.port';
import { ScheduleReaderPort } from './domain/ports/schedule-reader.port';
import { TaskReaderPort } from './domain/ports/task-reader.port';
import { TodayPreferencesPort } from './domain/ports/today-preferences.port';

export const TODAY_SCHEDULE_READER = new InjectionToken<ScheduleReaderPort>('academic-today.ScheduleReader');
export const TODAY_TASK_READER = new InjectionToken<TaskReaderPort>('academic-today.TaskReader');
export const TODAY_EVALUATION_READER = new InjectionToken<EvaluationReaderPort>('academic-today.EvaluationReader');
export const TODAY_PREFERENCES = new InjectionToken<TodayPreferencesPort>('academic-today.Preferences');
