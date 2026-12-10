import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, catchError, throwError } from 'rxjs';
import { ServiceCategory, ServiceItem } from '@domain/models/marketplace';
import { ApiResponse } from '@domain/models/utp.model';
import { environment } from '@env/environment';

export interface PublishItemPayload {
  itemType: 'PRODUCT' | 'SERVICE';
  category: string;
  serviceType?: string;
  condition?: string;
  numericPrice: number;
  unit?: string;
  title: string;
  description: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  location?: string;
  courseName?: string;
}

export interface ContactHandshake {
  sellerName?: string;
  prefilledMessage?: string;
  teamsEmail?: string;
  teamsUrl?: string;
  whatsappNumber?: string;
  whatsappUrl?: string;
}

interface MarketplaceApiRow {
  id?: string;
  itemType?: 'PRODUCT' | 'SERVICE';
  category?: ServiceCategory;
  serviceType?: string | null;
  condition?: string | null;
  price?: string | null;
  numericPrice?: number | null;
  unit?: string | null;
  title?: string;
  description?: string | null;
  imageUrl?: string | null;
  thumbnailUrl?: string | null;
  location?: string | null;
  tutorName?: string | null;
  tutorCareer?: string | null;
  tutorCycle?: number | null;
  courseName?: string | null;
  status?: 'AVAILABLE' | 'RESERVED' | 'SOLD' | 'PAUSED';
  createdAt?: string;
  sellerCode?: string | null;
  campus?: string | null;
  avatarUrl?: string | null;
  avatarColor?: string | null;
  isMine?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class MarketplaceService {
  private get baseUrl(): string {
    return `${environment.businessApiUrl}/marketplace`;
  }

  constructor(private http: HttpClient) {}

  /** Catálogo completo; los filtros de la vista se aplican en memoria sobre el listado cargado. */
  getItems(): Observable<ServiceItem[]> {
    return this.http.get<ApiResponse<MarketplaceApiRow[]>>(this.baseUrl).pipe(
      map(res => {
        if (!res.success || !Array.isArray(res.data)) {
          throw new Error(res.error || 'El servidor no devolvió el catálogo del Marketplace.');
        }
        return res.data.map(item => this.mapToServiceItem(item));
      }),
      catchError(err => {
        return throwError(() => this.httpError('No fue posible cargar el Marketplace.', err));
      })
    );
  }

  /** Cambia el estado de una publicación propia. */
  updateStatus(id: string, status: string): Observable<ServiceItem> {
    return this.http.patch<ApiResponse<MarketplaceApiRow>>(`${this.baseUrl}/${encodeURIComponent(id)}/status`, { status }).pipe(
      map(res => {
        if (!res.success || !res.data) {
          throw new Error(res.error || 'El servidor no confirmó el cambio de estado.');
        }
        return this.mapToServiceItem(res.data);
      }),
      catchError(err => {
        return throwError(() => this.httpError('No fue posible actualizar el estado de la publicación.', err));
      })
    );
  }

  /** Devuelve únicamente los deep links que el backend pudo resolver con datos reales. */
  getContactHandshake(id: string): Observable<ContactHandshake> {
    return this.http.post<ApiResponse<ContactHandshake>>(`${this.baseUrl}/${encodeURIComponent(id)}/contact`, {}).pipe(
      map(res => {
        if (!res.success || !res.data) {
          throw new Error(res.error || 'El servidor no devolvió un canal de contacto.');
        }
        return res.data;
      }),
      catchError(err => {
        return throwError(() => this.httpError('No fue posible obtener el canal de contacto.', err));
      })
    );
  }

  /** Registra un reporte de moderación; exige confirmación del servidor. */
  reportItem(id: string, reason: string, detail?: string): Observable<void> {
    return this.http.post<ApiResponse<unknown>>(`${this.baseUrl}/${encodeURIComponent(id)}/report`, { reason, detail }).pipe(
      map(res => {
        if (!res.success) {
          throw new Error(res.error || 'El servidor no confirmó el reporte.');
        }
        return undefined;
      }),
      catchError(err => throwError(() => this.httpError('No fue posible registrar el reporte.', err)))
    );
  }

  /** Publica un ítem o servicio y devuelve la entidad real confirmada por el backend. */
  publishItem(payload: PublishItemPayload): Observable<ServiceItem> {
    return this.http.post<ApiResponse<MarketplaceApiRow>>(`${this.baseUrl}/publish`, payload).pipe(
      map(res => {
        if (!res.success || !res.data) {
          throw new Error(res.error || 'El servidor no confirmó la publicación.');
        }
        return this.mapToServiceItem(res.data);
      }),
      catchError(err => {
        return throwError(() => this.httpError('No fue posible publicar en el Marketplace.', err));
      })
    );
  }

  /** Elimina una publicación propia. */
  deleteItem(id: string): Observable<boolean> {
    return this.http.delete<ApiResponse<void>>(`${this.baseUrl}/${encodeURIComponent(id)}`).pipe(
      map(res => {
        if (!res.success) {
          throw new Error(res.error || 'El servidor no confirmó la eliminación.');
        }
        return true;
      }),
      catchError(err => {
        return throwError(() => this.httpError('No fue posible eliminar la publicación.', err));
      })
    );
  }

  private httpError(fallback: string, err: unknown): Error {
    const e = err as { error?: { error?: string; message?: string }; message?: string } | null;
    return new Error(e?.error?.error || e?.error?.message || e?.message || fallback);
  }

  private mapToServiceItem(raw: MarketplaceApiRow): ServiceItem {
    const id = (raw.id || '').trim();
    if (!id) {
      throw new Error('El servidor devolvió una publicación sin identificador.');
    }
    const category = raw.category;
    if (!category || category === 'ALL') {
      throw new Error(`La publicación ${id} no tiene una categoría válida.`);
    }
    const title = (raw.title || '').trim();
    if (!title) {
      throw new Error(`La publicación ${id} no tiene título.`);
    }
    const numericPrice = raw.numericPrice != null ? Number(raw.numericPrice) : null;
    if (numericPrice !== null && !Number.isFinite(numericPrice)) {
      throw new Error(`La publicación ${id} tiene un precio numérico inválido.`);
    }
    const tutorCycle = raw.tutorCycle != null ? Number(raw.tutorCycle) : null;
    if (tutorCycle !== null && !Number.isFinite(tutorCycle)) {
      throw new Error(`La publicación ${id} tiene un ciclo inválido.`);
    }
    return {
      id,
      itemType: raw.itemType,
      category,
      serviceType: raw.serviceType ?? null,
      condition: raw.condition ?? null,
      price: raw.price ?? null,
      numericPrice,
      unit: raw.unit ?? null,
      title,
      description: raw.description ?? '',
      imageUrl: raw.imageUrl ?? null,
      thumbnailUrl: raw.thumbnailUrl ?? null,
      location: raw.location ?? null,
      tutorName: raw.tutorName ?? null,
      tutorCareer: raw.tutorCareer ?? null,
      tutorCycle,
      courseName: raw.courseName ?? null,
      status: raw.status,
      createdAt: raw.createdAt,
      sellerCode: raw.sellerCode ?? null,
      campus: raw.campus ?? null,
      avatarUrl: raw.avatarUrl ?? null,
      avatarColor: raw.avatarColor ?? null,
      isMine: Boolean(raw.isMine),
    };
  }
}
