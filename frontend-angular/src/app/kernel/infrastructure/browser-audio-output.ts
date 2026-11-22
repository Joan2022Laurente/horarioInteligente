import { Injectable } from '@angular/core';
import { AudioOutput } from '../ports/audio-output';

type AudioWindow = {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
};

/** Adaptador autorizado de navegador para AudioContext. */
@Injectable({ providedIn: 'root' })
export class BrowserAudioOutput implements AudioOutput {
  playTone(frequencyHz: number, durationMs: number, volume: number): void {
    try {
      const scope = window as unknown as AudioWindow;
      const Context = scope.AudioContext ?? scope.webkitAudioContext;
      if (!Context) return;
      const context = new Context();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequencyHz;
      gain.gain.value = volume;
      oscillator.connect(gain).connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + durationMs / 1000);
      oscillator.onended = () => void context.close();
    } catch {
      // Efecto opcional: su fallo nunca altera el estado de la aplicación.
    }
  }
}
