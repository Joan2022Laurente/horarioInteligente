import { Observable } from 'rxjs';
import {
  BeaconCategory,
  CreateNetworkingPostDraft,
  MatchIntent,
  NetworkingPostFilters,
  NetworkingPostMediaRow,
  NetworkingPostRow,
  PublicStudentProfile,
  StudentNetworkingProfile,
  StudyBeaconRow,
  StudyBuddyMatch,
  StudyMatchOverview,
  StudyMatchRequestItem,
} from '@domain/models/matching';

/** Repositorio de Study Match y Study Beacons. Sin compatibilidades inventadas. */
export interface NetworkingRepositoryPort {
  matches(forceRefresh?: boolean): Observable<readonly StudyBuddyMatch[]>;
  matchOverview(): Observable<StudyMatchOverview>;
  requestMatch(targetCode: string): Observable<StudyMatchRequestItem>;
  respondToMatch(requestId: string, action: 'ACCEPT' | 'REJECT'): Observable<StudyMatchRequestItem>;
  profile(): StudentNetworkingProfile | null;
  loadProfileFromServer(): Observable<StudentNetworkingProfile | null>;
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
    category: BeaconCategory;
    section_code?: string | null;
    evaluation_code?: string | null;
    evaluation_name?: string | null;
    evaluation_date?: string | null;
  }): Observable<StudyBeaconRow | null>;
  joinBeacon(id: string): Observable<StudyBeaconRow | null>;
  leaveBeacon(id: string): Observable<StudyBeaconRow | null>;
  deleteBeacon(id: string): Observable<boolean>;

  posts(filters: NetworkingPostFilters): Observable<readonly NetworkingPostRow[]>;
  createPost(draft: CreateNetworkingPostDraft, asAgent: boolean): Observable<NetworkingPostRow>;
  getPublicProfile(code: string): Observable<PublicStudentProfile>;
  uploadPostMedia(original: Blob, thumbnail: Blob, fileName: string): Observable<NetworkingPostMediaRow>;
  deletePendingMedia(mediaId: string): Observable<boolean>;
  togglePostLike(id: string, asAgent: boolean): Observable<NetworkingPostRow>;
  deletePost(id: string): Observable<boolean>;
}
