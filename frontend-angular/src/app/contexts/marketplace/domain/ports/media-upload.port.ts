import { Observable } from 'rxjs';

export interface UploadedMedia {
  readonly originalUrl: string;
  readonly thumbnailUrl: string;
}

/** Procesamiento y subida de medios tras un puerto de infraestructura. */
export interface MediaUploadPort {
  preview(file: File): Promise<string>;
  upload(file: File, fileName: string): Observable<UploadedMedia>;
  revoke(previewUrl: string): void;
}
