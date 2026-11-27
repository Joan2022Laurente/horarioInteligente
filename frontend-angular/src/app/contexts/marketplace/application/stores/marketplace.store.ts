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
  readonly publishing = signal(false);
  readonly previewUrl = signal<string | null>(null);
  readonly uploading = signal(false);
  readonly onlyMine = signal(false);

  readonly filtered = computed(() => {
    const filter = this.filter();
    const query = filter.query.trim().toLowerCase();
    let list = this.items();
    if (this.onlyMine()) list = list.filter((item) => item.isMine);
    if (filter.category !== 'ALL') list = list.filter((item) => item.category === filter.category);
    if (filter.courseName !== 'ALL') list = list.filter((item) => item.courseCode?.value === filter.courseName || item.title.includes(filter.courseName));
    if (query) {
      list = list.filter((item) =>
        item.title.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        (item.sellerName || '').toLowerCase().includes(query) ||
        (item.location || '').toLowerCase().includes(query),
      );
    }
    return [...list].sort((a, b) => {
      if (filter.sortBy === 'PRICE_LOW' || filter.sortBy === 'PRICE_ASC') {
        return (a.price?.amount ?? 0) - (b.price?.amount ?? 0);
      }
      if (filter.sortBy === 'PRICE_HIGH' || filter.sortBy === 'PRICE_DESC') {
        return (b.price?.amount ?? 0) - (a.price?.amount ?? 0);
      }
      return 0;
    });
  });
}
