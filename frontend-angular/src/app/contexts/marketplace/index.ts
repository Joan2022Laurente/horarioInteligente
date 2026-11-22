/** marketplace.- API pública única. */
export { MarketplaceViewComponent } from './ui/containers/marketplace-view.component';
export { MarketplaceFacade } from './application/facades/marketplace.facade';
export { MARKETPLACE_PROVIDERS } from './marketplace.providers';
export { Price } from './domain/value-objects/price.vo';
export type { Listing, ListingCategory, ListingFilter, ListingStatus, Offer } from './domain/entities/listing.entity';
export { EMPTY_FILTER } from './domain/entities/listing.entity';
export type { PublishDraft } from './application/use-cases/publish-listing';
