import { Injectable } from '@angular/core';

export interface ProcessedImageOptions {
  maxOriginalPx?: number;
  originalQuality?: number;
  maxThumbnailPx?: number;
  thumbnailQuality?: number;
  /** Rechazo en cliente antes de decodificar (protege la memoria del móvil). */
  maxSourceBytes?: number;
}

export interface ProcessedImage {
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

/**
 * Pipeline de imagen optimizada en navegador (extraído de MarketplaceMediaService
 * con parámetros por módulo): decodifica respetando la orientación EXIF,
 * re-encoda a WebP (original + thumbnail) vía canvas y descarta el archivo
 * fuente — los metadatos (incl. GPS) no viajan al servidor.
 *
 * Sin fallbacks: si el navegador no puede decodificar o exportar WebP, se
 * rechaza con error visible; nunca se sube el archivo tal cual.
 */
@Injectable({ providedIn: 'root' })
export class ImageProcessingService {

  async processImage(file: File, options: ProcessedImageOptions = {}): Promise<ProcessedImage> {
    const {
      maxOriginalPx = 1200,
      originalQuality = 0.82,
      maxThumbnailPx = 320,
      thumbnailQuality = 0.72,
      maxSourceBytes,
    } = options;

    if (maxSourceBytes !== undefined && file.size > maxSourceBytes) {
      throw new Error('La imagen es demasiado pesada para procesarla en el navegador. Prueba con una foto más liviana.');
    }

    const source = await this.loadSource(file);
    const previewUrl = URL.createObjectURL(file);

    const original = await this.resizeAndCompress(source, maxOriginalPx, maxOriginalPx, originalQuality);
    const thumbnail = await this.resizeAndCompress(source, maxThumbnailPx, maxThumbnailPx, thumbnailQuality);
    source.close?.();

    return {
      originalBlob: original.blob,
      thumbnailBlob: thumbnail.blob,
      previewUrl,
      originalWidth: original.width,
      originalHeight: original.height,
      thumbnailWidth: thumbnail.width,
      thumbnailHeight: thumbnail.height,
      originalSizeBytes: original.blob.size,
      thumbnailSizeBytes: thumbnail.blob.size,
    };
  }

  private async loadSource(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; close?: () => void }> {
    // Preferido: createImageBitmap con orientación EXIF aplicada (fotos de móvil derechas).
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
      return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch {
      // Fallback al <img> clásico (mismo comportamiento histórico de Marketplace).
    }
    const img = await this.loadImageElement(file);
    return { source: img, width: img.naturalWidth || img.width, height: img.naturalHeight || img.height };
  }

  private loadImageElement(file: File): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('No se pudo cargar la imagen para procesamiento. Verifica que sea JPG, PNG o WebP.'));
      };
      img.src = objectUrl;
    });
  }

  private resizeAndCompress(
    source: { source: CanvasImageSource; width: number; height: number },
    maxWidth: number,
    maxHeight: number,
    quality: number,
  ): Promise<{ blob: Blob; width: number; height: number }> {
    return new Promise((resolve, reject) => {
      let width = source.width;
      let height = source.height;
      if (!width || !height) {
        reject(new Error('No se pudo leer el tamaño de la imagen.'));
        return;
      }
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
        reject(new Error('No se pudo obtener el contexto 2D del canvas.'));
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(source.source, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve({ blob, width, height });
          } else {
            reject(new Error('El navegador no pudo exportar la imagen en WebP.'));
          }
        },
        'image/webp',
        quality,
      );
    });
  }
}
