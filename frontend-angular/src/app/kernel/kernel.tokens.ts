import { InjectionToken } from '@angular/core';
import { AudioOutput } from './ports/audio-output';
import { Clock } from './ports/clock';
import { ExternalLinks } from './ports/external-links';
import { KeyValueStorage } from './ports/key-value-storage';
import { Scheduler } from './ports/scheduler';
import { UiFeedback } from './ports/ui-feedback';

export const KEY_VALUE_STORAGE = new InjectionToken<KeyValueStorage>('kernel.KeyValueStorage');
export const CLOCK = new InjectionToken<Clock>('kernel.Clock');
export const UI_FEEDBACK = new InjectionToken<UiFeedback>('kernel.UiFeedback');
export const EXTERNAL_LINKS = new InjectionToken<ExternalLinks>('kernel.ExternalLinks');
export const SCHEDULER = new InjectionToken<Scheduler>('kernel.Scheduler');
export const AUDIO_OUTPUT = new InjectionToken<AudioOutput>('kernel.AudioOutput');

/** Prefijo reservado para limpiar todo dato del alumno al cerrar sesión. */
export const STUDENT_DATA_PREFIX = 'student';
