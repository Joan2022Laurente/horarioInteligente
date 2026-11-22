import { Provider } from '@angular/core';
import { KERNEL_PROVIDERS } from '../../kernel/index';
import { HttpMarketplaceRepository } from './infrastructure/http/marketplace-repository.adapter';
import { MediaUploadAdapter } from './infrastructure/http/media-upload.adapter';
import { MarketplaceStore } from './application/stores/marketplace.store';
import { MarketplaceFacade } from './application/facades/marketplace.facade';
import { PublishListing } from './application/use-cases/publish-listing';
import { RequestOffer } from './application/use-cases/request-offer';
import { MARKETPLACE_REPOSITORY, MEDIA_UPLOAD } from './marketplace.tokens';

export const MARKETPLACE_PROVIDERS: Provider[] = [
  ...KERNEL_PROVIDERS,
  { provide: MARKETPLACE_REPOSITORY, useClass: HttpMarketplaceRepository },
  { provide: MEDIA_UPLOAD, useClass: MediaUploadAdapter },
  PublishListing,
  RequestOffer,
  MarketplaceStore,
  MarketplaceFacade,
];
