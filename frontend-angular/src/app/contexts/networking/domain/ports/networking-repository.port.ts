import { Observable } from 'rxjs';
import { StudyBuddyMatch, StudentNetworkingProfile } from '@domain/models/matching';

/** Repositorio de Study Match. Sin compatibilidades inventadas. */
export interface NetworkingRepositoryPort {
  matches(): Observable<readonly StudyBuddyMatch[]>;
  profile(): StudentNetworkingProfile | null;
}
