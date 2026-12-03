import { Injectable, signal } from '@angular/core';
import { StudyBeaconRow, StudyBuddyMatch, StudyMatchRequestItem } from '@domain/models/matching';

export type NetworkingTab = 'discover' | 'requests' | 'beacons';
export type DeckFilter = 'ALL' | 'COURSE' | 'WINDOW' | 'CAMPUS';

export interface SwipeAction {
  readonly id: string;
  readonly direction: 'left' | 'right';
}

@Injectable()
export class NetworkingStore {
  readonly activeTab = signal<NetworkingTab>('discover');
  readonly deckFilter = signal<DeckFilter>('ALL');

  readonly matches = signal<readonly StudyBuddyMatch[]>([]);
  readonly selected = signal<StudyBuddyMatch | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly receivedRequests = signal<readonly StudyMatchRequestItem[]>([]);
  readonly sentRequests = signal<readonly StudyMatchRequestItem[]>([]);
  readonly acceptedCodes = signal<readonly string[]>([]);
  readonly respondingRequestId = signal<string | null>(null);

  readonly passedIds = signal<readonly string[]>([]);
  readonly likedIds = signal<readonly string[]>([]);
  readonly swipeHistory = signal<readonly SwipeAction[]>([]);
  readonly joinedBeaconIds = signal<readonly string[]>([]);

  readonly beacons = signal<readonly StudyBeaconRow[]>([]);
  readonly beaconsLoading = signal(false);
  readonly beaconsError = signal<string | null>(null);
  readonly creatingBeacon = signal(false);
  readonly isCreateBeaconOpen = signal(false);

  readonly isProfileSheetOpen = signal(false);
  readonly savingPreferences = signal(false);
  readonly profileVersion = signal(0);
}
