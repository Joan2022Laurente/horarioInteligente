/** @deprecated Strangler Fase 5: el único acceso pasa por contexts/marketplace/domain/ports/media-upload.port.ts. */
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { ApiResponse } from '@domain/models/utp.model';
import { environment } from '@env/environment';
import { ImageProcessingService } from './image-processing.service';

export interface ProcessedMedia {
  originalBlob: Blob;
  thumbnailBlob: Blob;
  previewUrl: string;
  originalWidth: number;
  originalHeight: number;
  thumbnailWidth: number;
  thumbnailHeight: number;
  originalSizeBytes: number;
  thumbnailSizeBytes: number;
}

export interface UploadMediaResult {
  originalUrl: string;
  thumbnailUrl: string;
  originalSizeBytes: number;
  thumbnailSizeBytes: number;
}

@Injectable({
  providedIn: 'root'
})
export class MarketplaceMediaService {
  private readonly http = inject(HttpClient);
  private readonly imageProcessing = inject(ImageProcessingService);

  private get mediaUploadUrl(): string {
    return `${environment.businessApiUrl}/marketplace/media`;
  }

  /**
   * Procesa la imagen en el navegador:
   * 1. Original optimizada: Máx 1200px preservando aspect ratio, WebP Q=0.82
   * 2. Thumbnail ligero: Máx 300px preservando aspect ratio, WebP Q=0.72
   */
  async processImage(file: File): Promise<ProcessedMedia> {
    // Mismos parámetros históricos de Marketplace, ahora sobre el pipeline compartido.
    return this.imageProcessing.processImage(file, {
      maxOriginalPx: 1200,
      originalQuality: 0.82,
      maxThumbnailPx: 320,
      thumbnailQuality: 0.72,
    });
  }

  /**
   * Sube los blobs procesados al backend autenticado, que los persiste en Supabase Storage.
   */
  uploadMedia(media: ProcessedMedia, originalFileName: string, _itemId?: string): Observable<UploadMediaResult> {
    const formData = new FormData();
    const safeName = (originalFileName || 'imagen').replace(/\.[^.]+$/, '');
    formData.append('original', media.originalBlob, `${safeName}.webp`);
    formData.append('thumbnail', media.thumbnailBlob, `${safeName}_thumb.webp`);

    return this.http.post<ApiResponse<{ originalUrl: string; thumbnailUrl: string }>>(this.mediaUploadUrl, formData).pipe(
      map((res) => {
        if (!res.success || !res.data?.originalUrl || !res.data?.thumbnailUrl) {
          throw new Error(res.error || 'El servidor no devolvió las URLs de la imagen subida.');
        }
        return {
          originalUrl: res.data.originalUrl,
          thumbnailUrl: res.data.thumbnailUrl,
          originalSizeBytes: media.originalSizeBytes,
          thumbnailSizeBytes: media.thumbnailSizeBytes,
        };
      }),
      catchError((err) => {
        const msg = err?.error?.error || err?.error?.message || err?.message || 'No se pudo subir la imagen al servidor.';
        return throwError(() => new Error(msg));
      })
    );
  }
}
