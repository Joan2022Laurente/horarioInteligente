import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { MarketplaceMediaService, ProcessedMedia } from '@core/services/marketplace-media.service';
import { MediaUploadPort, UploadedMedia } from '../../domain/ports/media-upload.port';

/** Adaptador del puerto de medios. Reutiliza el servicio legado sin duplicar validaciones. */
@Injectable()
export class MediaUploadAdapter implements MediaUploadPort {
  private readonly media = inject(MarketplaceMediaService);
  private current: { previewUrl: string; processed: ProcessedMedia } | null = null;

  async preview(file: File): Promise<string> {
    const result = await this.media.processImage(file);
    this.current = { previewUrl: result.previewUrl, processed: result };
    return result.previewUrl;
  }

  upload(_file: File, fileName: string): Observable<UploadedMedia> {
    if (!this.current) {
      throw new Error('No hay una imagen procesada para subir.');
    }
    return this.media.uploadMedia(this.current.processed, fileName).pipe(
      map((result) => ({ originalUrl: result.originalUrl, thumbnailUrl: result.thumbnailUrl })),
    );
  }

  revoke(previewUrl: string): void {
    if (previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
    if (this.current?.previewUrl === previewUrl) this.current = null;
  }
}
