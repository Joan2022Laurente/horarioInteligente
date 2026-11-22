import { Provider } from '@angular/core';
import { BrowserClock } from './infrastructure/browser-clock';
import { BrowserKeyValueStorage } from './infrastructure/browser-key-value-storage';
import { AngularUiFeedback } from './infrastructure/angular-ui-feedback';
import { BrowserExternalLinks } from './infrastructure/browser-external-links';
import { BrowserScheduler } from './infrastructure/browser-scheduler';
import { BrowserAudioOutput } from './infrastructure/browser-audio-output';
import { AUDIO_OUTPUT, CLOCK, EXTERNAL_LINKS, KEY_VALUE_STORAGE, SCHEDULER, UI_FEEDBACK } from './kernel.tokens';

/** Composition root del Shared Kernel. Overrideable en pruebas. */
export const KERNEL_PROVIDERS: Provider[] = [
  { provide: KEY_VALUE_STORAGE, useClass: BrowserKeyValueStorage },
  { provide: CLOCK, useClass: BrowserClock },
  { provide: UI_FEEDBACK, useClass: AngularUiFeedback },
  { provide: EXTERNAL_LINKS, useClass: BrowserExternalLinks },
  { provide: SCHEDULER, useClass: BrowserScheduler },
  { provide: AUDIO_OUTPUT, useClass: BrowserAudioOutput },
];
