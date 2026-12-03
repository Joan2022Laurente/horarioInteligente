/** @deprecated Strangler Fase 5: el único acceso pasa por contexts/marketplace/domain/ports/media-upload.port.ts. */
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { ApiResponse } from '@domain/models/utp.model';
import { environment } from '@env/environment';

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

  private get mediaUploadUrl(): string {
    if (typeof window !== 'undefined' && !window.location.hostname.includes('localhost') && !window.location.hostname.includes('127.0.0.1')) {
      return '/api/v1/marketplace/media';
    }
    return `${environment.businessApiUrl}/marketplace/media`;
  }

  /**
   * Procesa la imagen en el navegador:
   * 1. Original optimizada: Máx 1200px preservando aspect ratio, WebP Q=0.82
   * 2. Thumbnail ligero: Máx 300px preservando aspect ratio, WebP Q=0.72
   */
  async processImage(file: File): Promise<ProcessedMedia> {
    const img = await this.loadImage(file);
    const previewUrl = URL.createObjectURL(file);

    // 1. Optimizar imagen original
    const { blob: originalBlob, width: origW, height: origH } = await this.resizeAndCompress(img, 1200, 1200, 0.82);

    // 2. Optimizar miniatura (thumbnail)
    const { blob: thumbnailBlob, width: thumbW, height: thumbH } = await this.resizeAndCompress(img, 320, 320, 0.72);

    return {
      originalBlob,
      thumbnailBlob,
      previewUrl,
      originalWidth: origW,
      originalHeight: origH,
      thumbnailWidth: thumbW,
      thumbnailHeight: thumbH,
      originalSizeBytes: originalBlob.size,
      thumbnailSizeBytes: thumbnailBlob.size
    };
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

  private loadImage(file: File): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(img);
      };
      img.onerror = (e) => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('No se pudo cargar la imagen para procesamiento'));
      };
      img.src = objectUrl;
    });
  }

  private resizeAndCompress(
    img: HTMLImageElement,
    maxWidth: number,
    maxHeight: number,
    quality: number
  ): Promise<{ blob: Blob; width: number; height: number }> {
    return new Promise((resolve, reject) => {
      let width = img.naturalWidth || img.width;
      let height = img.naturalHeight || img.height;

      // Escalar proporcionalmente manteniendo el aspecto
      if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        return reject(new Error('No se pudo obtener el contexto 2D del Canvas'));
      }

      // Suavizado bicúbico
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, width, height);

      // Exportar en WebP con fallback a JPEG
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve({ blob, width, height });
          } else {
            // Fallback
            canvas.toBlob(
              (fallbackBlob) => {
                if (fallbackBlob) {
                  resolve({ blob: fallbackBlob, width, height });
                } else {
                  reject(new Error('Fallo al exportar blob desde Canvas'));
                }
              },
              'image/jpeg',
              quality
            );
          }
        },
        'image/webp',
        quality
      );
    });
  }
}
