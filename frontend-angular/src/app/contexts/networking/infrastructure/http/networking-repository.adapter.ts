import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { NetworkingService } from '@data/services/networking.service';
import { StudyBuddyMatch } from '@domain/models/matching';
import { NetworkingRepositoryPort } from '../../domain/ports/networking-repository.port';

@Injectable()
export class HttpNetworkingRepository implements NetworkingRepositoryPort {
  private readonly service = inject(NetworkingService);

  matches(): Observable<readonly StudyBuddyMatch[]> {
    return this.service.getDualMatches();
  }

  profile() {
    return this.service.getMyProfile();
  }
}
