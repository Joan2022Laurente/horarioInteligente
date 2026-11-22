import { InjectionToken } from '@angular/core';
import { NetworkingRepositoryPort } from './domain/ports/networking-repository.port';

export const NETWORKING_REPOSITORY = new InjectionToken<NetworkingRepositoryPort>('networking.Repository');
