import { Provider } from '@angular/core';
import { HttpNetworkingRepository } from './infrastructure/http/networking-repository.adapter';
import { NetworkingStore } from './application/stores/networking.store';
import { NetworkingFacade } from './application/facades/networking.facade';
import { NETWORKING_REPOSITORY } from './networking.tokens';

export const NETWORKING_PROVIDERS: Provider[] = [
  { provide: NETWORKING_REPOSITORY, useClass: HttpNetworkingRepository },
  NetworkingStore,
  NetworkingFacade,
];
