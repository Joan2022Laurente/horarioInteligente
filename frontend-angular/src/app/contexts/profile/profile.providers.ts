import { Provider } from '@angular/core';
import { HttpProfileRepository } from './infrastructure/http/profile-repository.adapter';
import { ProfileStore } from './application/stores/profile.store';
import { ProfileFacade } from './application/facades/profile.facade';
import { PROFILE_REPOSITORY } from './profile.tokens';

export const PROFILE_PROVIDERS: Provider[] = [
  { provide: PROFILE_REPOSITORY, useClass: HttpProfileRepository },
  ProfileStore,
  ProfileFacade,
];
