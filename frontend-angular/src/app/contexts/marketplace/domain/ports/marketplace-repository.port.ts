import { Observable } from 'rxjs';
import { Listing, ListingStatus } from '../entities/listing.entity';

/** Repositorio del marketplace. Mutaciones sólo con confirmación del servidor. */
export interface MarketplaceRepositoryPort {
  list(): Observable<readonly Listing[]>;
  publish(draft: {
    title: string;
    description: string;
    category: string;
    price: number;
    unit: string | null;
    condition: string | null;
    location: string | null;
    imageUrl: string | null;
    thumbnailUrl: string | null;
    courseName: string | null;
    itemType: 'PRODUCT' | 'SERVICE';
  }): Observable<Listing | null>;
  changeStatus(id: string, status: ListingStatus): Observable<Listing | null>;
  remove(id: string): Observable<boolean>;
  contact(listingId: string): Observable<{ teamsUrl: string | null; whatsappUrl: string | null; contactMethod: string | null }>;
  report(id: string, reason: string, detail?: string): Observable<void>;
}
