import { InjectionToken } from '@angular/core';
import { MarketplaceRepositoryPort } from './domain/ports/marketplace-repository.port';
import { MediaUploadPort } from './domain/ports/media-upload.port';

export const MARKETPLACE_REPOSITORY = new InjectionToken<MarketplaceRepositoryPort>('marketplace.Repository');
export const MEDIA_UPLOAD = new InjectionToken<MediaUploadPort>('marketplace.MediaUpload');
