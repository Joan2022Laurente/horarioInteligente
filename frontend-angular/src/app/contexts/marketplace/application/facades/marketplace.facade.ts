import { computed, inject, Injectable } from '@angular/core';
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
  readonly contactUrl = computed(() => this.store.contactUrl());
  readonly contacting = computed(() => this.store.contacting());
  readonly mutating = computed(() => this.store.mutating());
  readonly publishing = computed(() => this.store.publishing());
  readonly previewUrl = computed(() => this.store.previewUrl());
  readonly uploading = computed(() => this.store.uploading());
  readonly onlyMine = computed(() => this.store.onlyMine());
  readonly myCount = computed(() => this.store.items().filter((item) => item.isMine).length);
  readonly courseNames = computed(() =>
    Array.from(new Set(this.store.items().map((item) => item.courseName).filter((name): name is string => Boolean(name))))
  );

  initialize(): void {
    if (this.store.loading()) return;
    this.store.loading.set(true);
    this.store.error.set(null);
    this.repository.list().subscribe({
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

  /** El catálogo ya está cargado en memoria: filtrar no vuelve a golpear la base de datos. */
  setFilter(patch: Partial<ListingFilter>): void {
    this.store.filter.update((current) => ({ ...current, ...patch }));
    // “Todo el Marketplace” significa todo: también apaga el modo solo-mías, que
    // si no deja el catálogo reducido a lo propio sin que el rubro lo explique.
    if (patch.category === 'ALL') {
      this.store.onlyMine.set(false);
    }
  }

  resetFilters(): void {
    this.store.onlyMine.set(false);
    this.store.filter.set({ category: 'ALL', query: '', courseName: 'ALL', sortBy: 'POPULAR' });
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
    this.store.contactUrl.set(null);
    this.store.selected.set(this.store.items().find((item) => item.id === id) ?? null);
  }

  closeDetail(): void {
    this.store.detailError.set(null);
    this.store.reportDone.set(false);
    this.store.reporting.set(false);
    this.store.contactChannel.set(null);
    this.store.contactUrl.set(null);
    this.store.selected.set(null);
  }

  async setPreview(file: File): Promise<void> {
    this.store.uploading.set(true);
    this.store.publishError.set(null);
    try {
      const previous = this.store.previewUrl();
      if (previous) this.media.revoke(previous);
      this.store.previewUrl.set(await this.media.preview(file));
    } catch (error) {
      this.store.publishError.set(error instanceof Error ? error.message : 'No fue posible procesar la imagen.');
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
    if (this.store.publishing()) return false;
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
      this.store.onlyMine.set(true);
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
    if (!selected || this.store.contacting()) return;
    this.store.contacting.set(true);
    this.store.detailError.set(null);
    this.store.contactChannel.set(null);
    this.store.contactUrl.set(null);
    this.requestOffer.execute(selected.id).subscribe({
      next: (result) => {
        this.store.contacting.set(false);
        const primaryUrl = result.whatsappUrl || result.teamsUrl;
        const channel = result.contactMethod || primaryUrl;
        if (!channel) {
          this.store.detailError.set('El servidor no devolvió un canal de contacto real.');
          return;
        }
        this.store.contactChannel.set(channel);
        this.store.contactUrl.set(primaryUrl);
      },
      error: (error: unknown) => {
        this.store.contacting.set(false);
        this.store.detailError.set(error instanceof Error ? error.message : 'No fue posible contactar al vendedor.');
      },
    });
  }

  changeStatus(status: ListingStatus): void {
    const selected = this.store.selected();
    if (!selected || this.store.mutating()) return;
    this.store.mutating.set(true);
    this.store.detailError.set(null);
    this.repository.changeStatus(selected.id, status).subscribe({
      next: (updated) => {
        this.store.mutating.set(false);
        if (!updated) {
          this.store.detailError.set('El servidor no confirmó el cambio de estado.');
          return;
        }
        this.store.items.update((items) => items.map((item) => item.id === updated.id ? updated : item));
        this.store.selected.set(updated);
      },
      error: (error: unknown) => {
        this.store.mutating.set(false);
        this.store.detailError.set(error instanceof Error ? error.message : 'No fue posible cambiar el estado de la publicación.');
      },
    });
  }

  readonly reporting = this.store.reporting.asReadonly();
  readonly reportDone = this.store.reportDone.asReadonly();

  /** Registra un reporte de moderación sobre la publicación abierta. */
  reportSelected(reason: string, detail?: string): void {
    const selected = this.store.selected();
    if (!selected || this.store.reporting() || this.store.reportDone()) return;
    this.store.reporting.set(true);
    this.store.detailError.set(null);
    this.repository.report(selected.id, reason, detail?.trim() ? detail.trim() : undefined).subscribe({
      next: () => {
        this.store.reporting.set(false);
        this.store.reportDone.set(true);
      },
      error: (error: unknown) => {
        this.store.reporting.set(false);
        this.store.detailError.set(error instanceof Error ? error.message : 'No fue posible registrar el reporte.');
      },
    });
  }

  removeSelected(): void {
    const selected = this.store.selected();
    if (!selected || this.store.mutating()) return;
    this.store.mutating.set(true);
    this.store.detailError.set(null);
    this.repository.remove(selected.id).subscribe({
      next: (ok) => {
        this.store.mutating.set(false);
        if (!ok) {
          this.store.detailError.set('El servidor no confirmó la eliminación.');
          return;
        }
        this.store.items.update((items) => items.filter((item) => item.id !== selected.id));
        this.store.selected.set(null);
      },
      error: (error: unknown) => {
        this.store.mutating.set(false);
        this.store.detailError.set(error instanceof Error ? error.message : 'No fue posible eliminar la publicación.');
      },
    });
  }
}
