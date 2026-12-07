import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { MARKETPLACE_REPOSITORY, MEDIA_UPLOAD } from '../../marketplace.tokens';
import { MarketplaceRepositoryPort } from '../../domain/ports/marketplace-repository.port';
import { MediaUploadPort } from '../../domain/ports/media-upload.port';
import { Listing } from '../../domain/entities/listing.entity';
import { Price } from '../../domain/value-objects/price.vo';

export interface PublishDraft {
  title: string;
  description: string;
  category: string;
  price: number;
  unit: string | null;
  condition: string | null;
  location: string | null;
  courseName: string | null;
  itemType: 'PRODUCT' | 'SERVICE';
  file: File | null;
  manualUrl: string | null;
}

/** Caso de uso transaccional: valida, sube medios y publica. Sin datos de relleno. */
@Injectable()
export class PublishListing {
  private readonly repository = inject(MARKETPLACE_REPOSITORY) as MarketplaceRepositoryPort;
  private readonly media = inject(MEDIA_UPLOAD) as MediaUploadPort;

  async execute(draft: PublishDraft): Promise<Listing | null> {
    const price = Price.create(draft.price);
    let imageUrl = draft.manualUrl;
    let thumbnailUrl = draft.manualUrl;
    if (draft.file) {
      const uploaded = await firstValueFrom(this.media.upload(draft.file, draft.file.name));
      imageUrl = uploaded.originalUrl;
      thumbnailUrl = uploaded.thumbnailUrl;
    }
    if (!imageUrl || !thumbnailUrl) {
      throw new Error('La publicación necesita una imagen real: sube un archivo o proporciona una URL válida.');
    }
    return firstValueFrom(this.repository.publish({
      title: draft.title.trim(),
      description: draft.description.trim(),
      category: draft.category,
      price: price.amount,
      unit: draft.unit,
      condition: draft.condition,
      location: draft.location,
      courseName: draft.courseName,
      imageUrl,
      thumbnailUrl,
      itemType: draft.itemType,
    }));
  }
}
