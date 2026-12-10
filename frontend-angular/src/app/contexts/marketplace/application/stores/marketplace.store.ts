import { Injectable, computed, signal } from '@angular/core';
import { EMPTY_FILTER, Listing, ListingFilter } from '../../domain/entities/listing.entity';

/** Estado del marketplace. Sin publicaciones simuladas: empieza vacío. */
@Injectable()
export class MarketplaceStore {
  readonly items = signal<readonly Listing[]>([]);
  readonly filter = signal<ListingFilter>(EMPTY_FILTER);
  readonly selected = signal<Listing | null>(null);
  readonly isPublishOpen = signal(false);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly publishError = signal<string | null>(null);
  readonly detailError = signal<string | null>(null);
  readonly contactChannel = signal<string | null>(null);
  readonly contactUrl = signal<string | null>(null);
  readonly contacting = signal(false);
  readonly mutating = signal(false);
  readonly publishing = signal(false);
  readonly previewUrl = signal<string | null>(null);
  readonly uploading = signal(false);
  readonly onlyMine = signal(false);
  readonly reporting = signal(false);
  readonly reportDone = signal(false);

  readonly filtered = computed(() => {
    const filter = this.filter();
    const query = filter.query.trim().toLowerCase();
    let list = this.items();
    if (this.onlyMine()) list = list.filter((item) => item.isMine);
    if (filter.category !== 'ALL') list = list.filter((item) => item.category === filter.category);
    if (filter.courseName !== 'ALL') {
      list = list.filter((item) =>
        (item.courseName || '').toLowerCase().includes(filter.courseName.toLowerCase())
        || item.title.toLowerCase().includes(filter.courseName.toLowerCase())
      );
    }
    if (query) {
      list = list.filter((item) =>
        item.title.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        (item.sellerName || '').toLowerCase().includes(query) ||
        (item.location || '').toLowerCase().includes(query),
      );
    }
    return [...list].sort((a, b) => {
      const aPrice = a.price?.amount ?? null;
      const bPrice = b.price?.amount ?? null;
      if (filter.sortBy === 'PRICE_LOW' || filter.sortBy === 'PRICE_ASC') {
        if (aPrice === null) return bPrice === null ? 0 : 1;
        if (bPrice === null) return -1;
        return aPrice - bPrice;
      }
      if (filter.sortBy === 'PRICE_HIGH' || filter.sortBy === 'PRICE_DESC') {
        if (aPrice === null) return bPrice === null ? 0 : 1;
        if (bPrice === null) return -1;
        return bPrice - aPrice;
      }
      return 0;
    });
  });
}
