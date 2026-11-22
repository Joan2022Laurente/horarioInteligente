import { Injectable, signal } from '@angular/core';
import { StudyBuddyMatch } from '@domain/models/matching';

@Injectable()
export class NetworkingStore {
  readonly matches = signal<readonly StudyBuddyMatch[]>([]);
  readonly selected = signal<StudyBuddyMatch | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
}
