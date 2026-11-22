import { Injectable, inject } from '@angular/core';
import { MARKETPLACE_REPOSITORY } from '../../marketplace.tokens';
import { MarketplaceRepositoryPort } from '../../domain/ports/marketplace-repository.port';
import { Offer } from '../../domain/entities/listing.entity';

/** Solicita el handshake de contacto; expone el canal real devuelto por el servidor. */
@Injectable()
export class RequestOffer {
  private readonly repository = inject(MARKETPLACE_REPOSITORY) as MarketplaceRepositoryPort;

  execute(offer: Offer) {
    return this.repository.contact(offer);
  }
}
