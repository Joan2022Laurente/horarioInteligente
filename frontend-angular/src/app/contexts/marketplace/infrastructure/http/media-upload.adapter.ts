import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { MarketplaceMediaService, ProcessedMedia } from '@core/services/marketplace-media.service';
import { MediaUploadPort, UploadedMedia } from '../../domain/ports/media-upload.port';

/** Adaptador del puerto de medios. Reutiliza el servicio legado sin duplicar validaciones. */
@Injectable()
export class MediaUploadAdapter implements MediaUploadPort {
  private readonly media = inject(MarketplaceMediaService);
  private readonly processed = new Map<string, ProcessedMedia>();

  async preview(file: File): Promise<string> {
    const result = await this.media.processImage(file);
    this.processed.set(result.previewUrl, result);
    return result.previewUrl;
  }

  upload(file: File, fileName: string): Observable<UploadedMedia> {
    const processed = Array.from(this.processed.values()).pop();
    if (!processed) {
      throw new Error('No hay una imagen procesada para subir.');
    }
    return this.media.uploadMedia(processed, fileName).pipe(
      map((result) => ({ originalUrl: result.originalUrl, thumbnailUrl: result.thumbnailUrl })),
    );
  }

  revoke(previewUrl: string): void {
    if (previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
    this.processed.delete(previewUrl);
  }
}
