import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { MarketplaceService, PublishItemPayload } from '@data/services/marketplace.service';
import { ServiceItem } from '@domain/models/marketplace';
import { StudentCode } from '../../../../kernel/index';
import { Listing, ListingStatus } from '../../domain/entities/listing.entity';
import { Price } from '../../domain/value-objects/price.vo';
import { MarketplaceRepositoryPort } from '../../domain/ports/marketplace-repository.port';

/** Adaptador strangler sobre el MarketplaceService. Sin datos de relleno. */
@Injectable()
export class HttpMarketplaceRepository implements MarketplaceRepositoryPort {
  private readonly service = inject(MarketplaceService);

  list(): Observable<readonly Listing[]> {
    return this.service.getItems().pipe(map((items) => items.map((item) => this.toListing(item))));
  }

  publish(draft: {
    title: string; description: string; category: string; price: number;
    unit: string | null; condition: string | null; location: string | null;
    imageUrl: string | null; thumbnailUrl: string | null; courseName: string | null;
    itemType: 'PRODUCT' | 'SERVICE';
  }): Observable<Listing | null> {
    const payload: PublishItemPayload = {
      itemType: draft.itemType,
      category: draft.category,
      serviceType: draft.category,
      condition: draft.condition ?? undefined,
      numericPrice: draft.price,
      unit: draft.unit ?? undefined,
      title: draft.title,
      description: draft.description,
      imageUrl: draft.imageUrl ?? undefined,
      thumbnailUrl: draft.thumbnailUrl ?? undefined,
      location: draft.location ?? undefined,
      courseName: draft.courseName ?? undefined,
    };
    return this.service.publishItem(payload).pipe(map((item) => this.toListing(item)));
  }

  changeStatus(id: string, status: ListingStatus): Observable<Listing | null> {
    return this.service.updateStatus(id, status).pipe(map((item) => this.toListing(item)));
  }

  remove(id: string): Observable<boolean> {
    return this.service.deleteItem(id);
  }

  contact(listingId: string): Observable<{ teamsUrl: string | null; whatsappUrl: string | null; contactMethod: string | null }> {
    return this.service.getContactHandshake(listingId).pipe(
      map((handshake) => ({
        teamsUrl: handshake.teamsUrl ?? null,
        whatsappUrl: handshake.whatsappUrl ?? null,
        contactMethod: handshake.whatsappNumber
          ? `WhatsApp +51 ${handshake.whatsappNumber}`
          : (handshake.teamsEmail ?? null),
      })),
    );
  }

  report(id: string, reason: string, detail?: string): Observable<void> {
    return this.service.reportItem(id, reason, detail);
  }

  private toListing(item: ServiceItem): Listing {
    const priceResult = item.numericPrice != null ? Price.tryCreate(item.numericPrice) : null;
    const sellerResult = item.sellerCode ? StudentCode.tryCreate(item.sellerCode) : null;
    return {
      id: item.id,
      title: item.title,
      description: item.description,
      category: item.category,
      price: priceResult?.ok ? priceResult.value : null,
      unit: item.unit ?? null,
      condition: item.condition ?? null,
      location: item.location ?? null,
      imageUrl: item.imageUrl ?? null,
      thumbnailUrl: item.thumbnailUrl ?? null,
      status: (item.status as ListingStatus | undefined) ?? null,
      sellerCode: sellerResult?.ok ? sellerResult.value : null,
      sellerName: item.tutorName ?? null,
      sellerCareer: item.tutorCareer ?? null,
      sellerCycle: item.tutorCycle ?? null,
      sellerAvatarUrl: item.avatarUrl ?? null,
      sellerAvatarColor: item.avatarColor ?? null,
      sellerCampus: item.campus ?? null,
      courseName: item.courseName ?? null,
      itemType: item.itemType ?? null,
      isMine: Boolean(item.isMine),
    };
  }
}
