import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { MarketplaceService, PublishItemPayload } from '@data/services/marketplace.service';
import { ServiceItem } from '@domain/models/marketplace';
import { getCachedStudentProfile } from '@data/syllabus/client-storage';
import { CourseCode, StudentCode } from '../../../../kernel/index';
import { Listing, ListingFilter, ListingStatus, Offer } from '../../domain/entities/listing.entity';
import { Price } from '../../domain/value-objects/price.vo';
import { MarketplaceRepositoryPort } from '../../domain/ports/marketplace-repository.port';

/** Adaptador strangler sobre el MarketplaceService. Sin datos de relleno. */
@Injectable()
export class HttpMarketplaceRepository implements MarketplaceRepositoryPort {
  private readonly service = inject(MarketplaceService);

  list(filter: ListingFilter): Observable<readonly Listing[]> {
    return this.service.getItems({
      category: filter.category === 'ALL' ? undefined : String(filter.category),
      q: filter.query || undefined,
      course: filter.courseName === 'ALL' ? undefined : filter.courseName,
    }).pipe(map((items) => items.map((item) => this.toListing(item))));
  }

  publish(draft: {
    title: string; description: string; category: string; price: number;
    unit: string | null; condition: string | null; location: string | null;
    imageUrl: string | null; thumbnailUrl: string | null;
    itemType: 'PRODUCT' | 'SERVICE';
  }): Observable<Listing | null> {
    const profile = getCachedStudentProfile();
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
      // El canal institucional lo resuelve el backend; no se sintetiza correo.
      contactMethod: undefined,
      tutorName: profile?.fullName || profile?.name || '',
      tutorCareer: profile?.career || '',
      tutorCycle: profile?.currentCycle ?? undefined,
    };
    return this.service.publishItem(payload).pipe(map((item) => (item ? this.toListing(item) : null)));
  }

  changeStatus(id: string, status: ListingStatus): Observable<Listing | null> {
    return this.service.updateStatus(id, status).pipe(map((item) => (item ? this.toListing(item) : null)));
  }

  remove(id: string): Observable<boolean> {
    return this.service.deleteItem(id);
  }

  contact(offer: Offer): Observable<{ teamsUrl: string | null; whatsappUrl: string | null; contactMethod: string | null }> {
    return this.service.getContactHandshake(offer.listingId).pipe(
      map((handshake) => ({
        teamsUrl: handshake?.teamsUrl || null,
        whatsappUrl: handshake?.whatsappUrl || null,
        contactMethod: handshake?.whatsappNumber ? `WhatsApp +51 ${handshake.whatsappNumber}` : (handshake?.teamsEmail || null),
      })),
    );
  }

  private toListing(item: ServiceItem): Listing {
    const profile = getCachedStudentProfile();
    const myCode = (profile?.studentCode || profile?.username || '').toUpperCase();
    const courseResult = CourseCode.tryCreate(item.courseName || '');
    const priceResult = Price.tryCreate(item.numericPrice);
    return {
      id: item.id,
      title: item.title || '',
      description: item.description || '',
      category: item.category,
      price: priceResult.ok ? priceResult.value : null,
      unit: item.unit || null,
      condition: item.condition || null,
      location: item.location || null,
      imageUrl: item.imageUrl || item.thumbnailUrl || null,
      thumbnailUrl: item.thumbnailUrl || null,
      status: item.status || 'AVAILABLE',
      sellerCode: StudentCode.tryCreate(item.tutorEmail || '').ok ? StudentCode.create(item.tutorEmail) : null,
      sellerName: item.tutorName || null,
      sellerCareer: item.tutorCareer || null,
      sellerCycle: typeof item.tutorCycle === 'number' ? item.tutorCycle : null,
      courseCode: courseResult.ok ? courseResult.value : null,
      contactMethod: item.contactMethod || null,
      itemType: item.itemType || 'PRODUCT',
      isMine: Boolean(myCode) && (
        (item.tutorName || '').toUpperCase().includes(myCode) ||
        (item.contactMethod || '').toUpperCase().includes(myCode) ||
        (item.tutorEmail || '').toUpperCase().includes(myCode)
      ),
    };
  }
}
