/** Salida de audio. Confina la Web Audio API al adaptador del kernel. */
export interface AudioOutput {
  playTone(frequencyHz: number, durationMs: number, volume: number): void;
}
