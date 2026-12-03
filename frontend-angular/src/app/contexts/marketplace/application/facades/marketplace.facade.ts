import { computed, inject, Injectable } from '@angular/core';
import { EXTERNAL_LINKS, ExternalLinks } from '../../../../kernel/index';
import { MARKETPLACE_REPOSITORY, MEDIA_UPLOAD } from '../../marketplace.tokens';
import { MarketplaceRepositoryPort } from '../../domain/ports/marketplace-repository.port';
import { MediaUploadPort } from '../../domain/ports/media-upload.port';
import { ListingFilter, ListingStatus } from '../../domain/entities/listing.entity';
import { MarketplaceStore } from '../stores/marketplace.store';
import { PublishListing, PublishDraft } from '../use-cases/publish-listing';
import { RequestOffer } from '../use-cases/request-offer';
import { LISTING_CATEGORIES, toCardVm } from '../view-models/listing.view-model';

/** Única API de la vista Marketplace. */
@Injectable()
export class MarketplaceFacade {
  private readonly store = inject(MarketplaceStore);
  private readonly repository = inject(MARKETPLACE_REPOSITORY) as MarketplaceRepositoryPort;
  private readonly media = inject(MEDIA_UPLOAD) as MediaUploadPort;
  private readonly publishUseCase = inject(PublishListing);
  private readonly requestOffer = inject(RequestOffer);
  private readonly links = inject(EXTERNAL_LINKS) as ExternalLinks;

  readonly listings = computed(() => this.store.filtered().map(toCardVm));
  readonly categories = LISTING_CATEGORIES;
  readonly selected = computed(() => {
    const item = this.store.selected();
    return item ? toCardVm(item) : null;
  });
  readonly filter = computed(() => this.store.filter());
  readonly isPublishOpen = computed(() => this.store.isPublishOpen());
  readonly loading = computed(() => this.store.loading());
  readonly error = computed(() => this.store.error());
  readonly publishError = computed(() => this.store.publishError());
  readonly detailError = computed(() => this.store.detailError());
  readonly contactChannel = computed(() => this.store.contactChannel());
  readonly publishing = computed(() => this.store.publishing());
  readonly previewUrl = computed(() => this.store.previewUrl());
  readonly uploading = computed(() => this.store.uploading());
  readonly onlyMine = computed(() => this.store.onlyMine());
  readonly myCount = computed(() => this.store.items().filter((item) => item.isMine).length);
  readonly courseNames = computed(() => Array.from(new Set(this.store.items().map((item) => item.courseCode?.value).filter(Boolean))) as string[]);

  initialize(): void {
    this.store.loading.set(true);
    this.store.error.set(null);
    this.repository.list(this.store.filter()).subscribe({
      next: (items) => {
        this.store.items.set(items);
        this.store.loading.set(false);
      },
      error: (error: unknown) => {
        this.store.error.set(error instanceof Error ? error.message : 'No fue posible cargar el marketplace.');
        this.store.loading.set(false);
      },
    });
  }

  setFilter(patch: Partial<ListingFilter>): void {
    this.store.filter.update((current) => ({ ...current, ...patch }));
    this.initialize();
  }

  resetFilters(): void {
    this.store.onlyMine.set(false);
    this.store.filter.set({ category: 'ALL', query: '', courseName: 'ALL', sortBy: 'POPULAR' });
    this.initialize();
  }

  toggleOnlyMine(): void {
    this.store.onlyMine.update((v) => !v);
  }

  openPublish(): void {
    this.store.publishError.set(null);
    this.store.isPublishOpen.set(true);
  }

  closePublish(): void {
    const preview = this.store.previewUrl();
    if (preview) this.media.revoke(preview);
    this.store.previewUrl.set(null);
    this.store.publishError.set(null);
    this.store.isPublishOpen.set(false);
  }

  select(id: string): void {
    this.store.detailError.set(null);
    this.store.contactChannel.set(null);
    this.store.selected.set(this.store.items().find((item) => item.id === id) ?? null);
  }

  closeDetail(): void {
    this.store.detailError.set(null);
    this.store.contactChannel.set(null);
    this.store.selected.set(null);
  }

  async setPreview(file: File): Promise<void> {
    this.store.uploading.set(true);
    try {
      const previous = this.store.previewUrl();
      if (previous) this.media.revoke(previous);
      this.store.previewUrl.set(await this.media.preview(file));
    } finally {
      this.store.uploading.set(false);
    }
  }

  clearPreview(): void {
    const previous = this.store.previewUrl();
    if (previous) this.media.revoke(previous);
    this.store.previewUrl.set(null);
  }

  async publish(draft: PublishDraft): Promise<boolean> {
    this.store.publishing.set(true);
    this.store.publishError.set(null);
    try {
      const saved = await this.publishUseCase.execute(draft);
      if (!saved) {
        this.store.publishError.set('El servidor no confirmó la publicación.');
        return false;
      }
      this.store.items.update((items) => [saved, ...items.filter((item) => item.id !== saved.id)]);
      this.resetFilters();
      this.closePublish();
      return true;
    } catch (error) {
      this.store.publishError.set(error instanceof Error ? error.message : 'No fue posible publicar.');
      return false;
    } finally {
      this.store.publishing.set(false);
    }
  }

  contactSeller(): void {
    const selected = this.store.selected();
    if (!selected) return;
    this.requestOffer.execute({
      listingId: selected.id,
      message: '',
      contactMethod: selected.contactMethod || '',
    }).subscribe({
      next: (result) => {
        const primaryUrl = result.whatsappUrl || result.teamsUrl;
        const channel = result.contactMethod || primaryUrl;
        if (!channel) {
          this.store.detailError.set('El servidor no devolvió un canal de contacto real.');
          return;
        }
        this.store.detailError.set(null);
        this.store.contactChannel.set(channel);
        if (primaryUrl) this.links.openNewTab(primaryUrl);
      },
      error: (error: unknown) => {
        this.store.detailError.set(error instanceof Error ? error.message : 'No fue posible contactar al vendedor.');
      },
    });
  }

  changeStatus(status: ListingStatus): void {
    const selected = this.store.selected();
    if (!selected) return;
    this.repository.changeStatus(selected.id, status).subscribe({
      next: (updated) => {
        if (!updated) {
          this.store.detailError.set('El servidor no confirmó el cambio de estado.');
          return;
        }
        this.store.detailError.set(null);
        this.store.items.update((items) => items.map((item) => item.id === updated.id ? updated : item));
        this.store.selected.set(updated);
      },
      error: (error: unknown) => {
        this.store.detailError.set(error instanceof Error ? error.message : 'No fue posible cambiar el estado de la publicación.');
      },
    });
  }

  removeSelected(): void {
    const selected = this.store.selected();
    if (!selected) return;
    this.repository.remove(selected.id).subscribe({
      next: (ok) => {
        if (!ok) {
          this.store.detailError.set('El servidor no confirmó la eliminación.');
          return;
        }
        this.store.detailError.set(null);
        this.store.items.update((items) => items.filter((item) => item.id !== selected.id));
        this.store.selected.set(null);
      },
      error: (error: unknown) => {
        this.store.detailError.set(error instanceof Error ? error.message : 'No fue posible eliminar la publicación.');
      },
    });
  }
}
