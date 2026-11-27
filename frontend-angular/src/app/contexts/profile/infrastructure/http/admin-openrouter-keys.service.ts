import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiResponse } from '@domain/models/utp.model';
import { environment } from '../../../../../environments/environment';
import { CreateOpenRouterKeyPayload, OpenRouterKeySummary } from '../../domain/entities/student-profile.entity';

/** Servicio HTTP exclusivo para gestión de API keys OpenRouter por administradores. */
@Injectable({ providedIn: 'root' })
export class AdminOpenRouterKeysService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.businessApiUrl}/admin/openrouter-keys`;

  listKeys(): Observable<OpenRouterKeySummary[]> {
    return this.http.get<ApiResponse<OpenRouterKeySummary[]>>(this.baseUrl).pipe(
      map((res) => (res.success && Array.isArray(res.data) ? res.data : []))
    );
  }

  createKey(payload: CreateOpenRouterKeyPayload): Observable<OpenRouterKeySummary> {
    return this.http.post<ApiResponse<OpenRouterKeySummary>>(this.baseUrl, payload).pipe(
      map((res) => {
        if (!res.success || !res.data) {
          throw new Error(res.message || 'No se pudo registrar la API key.');
        }
        return res.data;
      })
    );
  }

  toggleKey(id: string): Observable<OpenRouterKeySummary> {
    return this.http.patch<ApiResponse<OpenRouterKeySummary>>(`${this.baseUrl}/${encodeURIComponent(id)}/toggle`, {}).pipe(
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
