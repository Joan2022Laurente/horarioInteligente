import { Injectable, signal } from '@angular/core';
import { NetworkingPostCategory, NetworkingPostRow, PublicStudentProfile, StudyBeaconRow, StudyBuddyMatch, StudyMatchRequestItem } from '@domain/models/matching';

export type NetworkingTab = 'discover' | 'posts' | 'requests' | 'beacons';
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
  readonly overviewError = signal<string | null>(null);

  readonly passedIds = signal<readonly string[]>([]);
  readonly swipeHistory = signal<readonly SwipeAction[]>([]);
  readonly sendingMatchId = signal<string | null>(null);

  readonly beacons = signal<readonly StudyBeaconRow[]>([]);
  readonly beaconsLoading = signal(false);
  readonly beaconsError = signal<string | null>(null);
  readonly beaconActionError = signal<string | null>(null);
  readonly actingBeaconId = signal<string | null>(null);
  readonly creatingBeacon = signal(false);
  readonly isCreateBeaconOpen = signal(false);

  readonly isProfileSheetOpen = signal(false);
  readonly savingPreferences = signal(false);
  readonly preferencesError = signal<string | null>(null);
  readonly profileVersion = signal(0);

  readonly publicProfile = signal<PublicStudentProfile | null>(null);
  readonly publicProfileLoading = signal(false);
  readonly publicProfileError = signal<string | null>(null);

  readonly posts = signal<readonly NetworkingPostRow[]>([]);
  readonly postsLoading = signal(false);
  readonly postsError = signal<string | null>(null);
  readonly postActionError = signal<string | null>(null);
  readonly creatingPost = signal(false);
  /** Subida de adjuntos del composer en curso (fase previa a crear el post). */
  readonly uploadingPostMedia = signal(false);
  readonly likingPostId = signal<string | null>(null);
  readonly deletingPostId = signal<string | null>(null);
  readonly connectingPostId = signal<string | null>(null);
  readonly postCategoryFilter = signal<NetworkingPostCategory | null>(null);
  readonly postCampusMine = signal(false);
  readonly postAuthorFilter = signal<string | null>(null);
  readonly postComposerReset = signal(0);
  readonly actAsAgent = signal(false);
}
