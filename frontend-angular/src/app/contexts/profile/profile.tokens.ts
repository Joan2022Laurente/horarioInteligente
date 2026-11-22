import { InjectionToken } from '@angular/core';
import { ProfileRepositoryPort } from './domain/ports/profile-repository.port';

export const PROFILE_REPOSITORY = new InjectionToken<ProfileRepositoryPort>('profile.Repository');
