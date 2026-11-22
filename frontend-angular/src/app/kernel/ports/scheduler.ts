/** Temporizadores del exterior. Mantiene setTimeout fuera de application/ui. */
export interface Scheduler {
  delay(callback: () => void, delayMs: number): () => void;
}
