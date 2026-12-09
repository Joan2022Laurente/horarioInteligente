import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiResponse } from '@domain/models/utp.model';
import { environment } from '../../../../../environments/environment';
import { CreateSubQKeyPayload, SubQKeySummary } from '../../domain/entities/student-profile.entity';

/** Servicio HTTP exclusivo para gestión de API keys de SubQ por administradores. */
@Injectable({ providedIn: 'root' })
export class AdminSubQKeysService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.businessApiUrl}/admin/subq-keys`;

  listKeys(): Observable<SubQKeySummary[]> {
    return this.http.get<ApiResponse<SubQKeySummary[]>>(this.baseUrl).pipe(
      map((res) => (res.success && Array.isArray(res.data) ? res.data : []))
    );
  }

  createKey(payload: CreateSubQKeyPayload): Observable<SubQKeySummary> {
    return this.http.post<ApiResponse<SubQKeySummary>>(this.baseUrl, payload).pipe(
      map((res) => {
        if (!res.success || !res.data) {
          throw new Error(res.message || 'No se pudo registrar la API key.');
        }
        return res.data;
      })
    );
  }

  toggleKey(id: string): Observable<SubQKeySummary> {
    return this.http.patch<ApiResponse<SubQKeySummary>>(`${this.baseUrl}/${encodeURIComponent(id)}/toggle`, {}).pipe(
      map((res) => {
        if (!res.success || !res.data) {
          throw new Error(res.message || 'No se pudo actualizar el estado de la API key.');
        }
        return res.data;
      })
    );
  }

  deleteKey(id: string): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.baseUrl}/${encodeURIComponent(id)}`).pipe(
      map((res) => {
        if (!res.success) {
          throw new Error(res.message || 'No se pudo eliminar la API key.');
        }
      })
    );
  }
}
