import { Injectable, inject } from '@angular/core';
import { AUDIO_OUTPUT, AudioOutput } from '../../../../kernel/index';
import { TODAY_PREFERENCES } from '../../academic-today.tokens';
import { TodayPreferencesPort } from '../../domain/ports/today-preferences.port';

export type HeroPhase = 'live' | 'next' | 'empty';

/**
 * Aviso sonoro únicamente en transiciones reales de fase (nunca al cargar).
 * Desactivado por defecto: no introduce sonido nuevo hasta que el alumno lo
 * habilite explícitamente. La Web Audio API queda confinada al kernel.
 */
@Injectable()
export class AudioCueService {
  private readonly preferences = inject(TODAY_PREFERENCES);
  private readonly audio = inject(AUDIO_OUTPUT) as AudioOutput;
  private previous: HeroPhase | null = null;

  observe(phase: HeroPhase, isInitialLoad: boolean): void {
    if (isInitialLoad || phase === this.previous) {
      this.previous = phase;
      return;
    }
    const wasTransition = this.previous !== null;
    this.previous = phase;
    if (!wasTransition || phase === 'empty') return;
    if (!this.preferences.read()?.soundEnabled) return;
    this.audio.playTone(phase === 'live' ? 660 : 520, 120, 0.04);
  }
}
