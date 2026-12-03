import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { NetworkingService } from '@data/services/networking.service';
import {
  MatchIntent,
  StudentNetworkingProfile,
  StudyBeaconRow,
  StudyBuddyMatch,
  StudyMatchOverview,
  StudyMatchRequestItem,
} from '@domain/models/matching';
import { NetworkingRepositoryPort } from '../../domain/ports/networking-repository.port';

@Injectable()
export class HttpNetworkingRepository implements NetworkingRepositoryPort {
  private readonly service = inject(NetworkingService);

  matches(forceRefresh = false): Observable<readonly StudyBuddyMatch[]> {
    return this.service.getDualMatches(forceRefresh);
  }

  matchOverview(): Observable<StudyMatchOverview> {
    return this.service.getMatchOverview();
  }

  requestMatch(targetCode: string): Observable<StudyMatchRequestItem> {
    return this.service.requestMatch(targetCode);
  }

  respondToMatch(requestId: string, action: 'ACCEPT' | 'REJECT'): Observable<StudyMatchRequestItem> {
    return this.service.respondToMatch(requestId, action);
  }

  profile(): StudentNetworkingProfile | null {
    return this.service.getMyProfile();
  }

  syncProfile(): Observable<boolean> {
    return this.service.syncProfile();
  }

  updatePreferences(patch: {
    skills?: string[];
    match_intent?: MatchIntent;
    ghost_mode?: boolean;
  }): Observable<boolean> {
    return this.service.updatePreferences(patch);
  }

  beacons(): Observable<readonly StudyBeaconRow[]> {
    return this.service.getBeacons();
  }

  createBeacon(beacon: {
    course_name: string;
    location_name: string;
    objective: string;
    max_collaborators: number;
  }): Observable<StudyBeaconRow | null> {
    return this.service.createBeacon(beacon);
  }

  joinBeacon(id: string): Observable<StudyBeaconRow | null> {
    return this.service.joinBeacon(id);
  }

  leaveBeacon(id: string): Observable<StudyBeaconRow | null> {
    return this.service.leaveBeacon(id);
  }

  deleteBeacon(id: string): Observable<boolean> {
    return this.service.deleteBeacon(id);
  }
}
