import { Injectable } from '@angular/core';
import { Scheduler } from '../ports/scheduler';

@Injectable({ providedIn: 'root' })
export class BrowserScheduler implements Scheduler {
  delay(callback: () => void, delayMs: number): () => void {
    const id = setTimeout(callback, delayMs);
    return () => clearTimeout(id);
  }
}
