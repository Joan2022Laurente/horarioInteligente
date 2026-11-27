import { Observable } from 'rxjs';
import { MatchIntent, StudentNetworkingProfile, StudyBeaconRow, StudyBuddyMatch } from '@domain/models/matching';

/** Repositorio de Study Match y Study Beacons. Sin compatibilidades inventadas. */
export interface NetworkingRepositoryPort {
  matches(forceRefresh?: boolean): Observable<readonly StudyBuddyMatch[]>;
  profile(): StudentNetworkingProfile | null;
  syncProfile(): Observable<boolean>;
  updatePreferences(patch: {
    skills?: string[];
    match_intent?: MatchIntent;
    ghost_mode?: boolean;
  }): Observable<boolean>;
  beacons(): Observable<readonly StudyBeaconRow[]>;
  createBeacon(beacon: {
    course_name: string;
    location_name: string;
    objective: string;
    max_collaborators: number;
  }): Observable<StudyBeaconRow | null>;
  joinBeacon(id: string): Observable<StudyBeaconRow | null>;
  leaveBeacon(id: string): Observable<StudyBeaconRow | null>;
  deleteBeacon(id: string): Observable<boolean>;
}
