import { Injectable, Injector, inject, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, startWith } from 'rxjs';
import { environment } from '@env/environment';
import { ApiResponse } from '@domain/models/utp.model';
import { getCachedStudentProfile } from '@data/syllabus/client-storage';
import { Syllabus } from '../../domain/entities/syllabus.entity';
import { SyllabusReadResult, SyllabusRepositoryPort } from '../../domain/ports/syllabus-repository.port';
import { SyllabusLocalRepository } from '../storage/syllabus-local.repository';
import { SyllabusSerializer } from '../storage/syllabus.serializer';

/** Repositorio oficial: caché local primero; red sin rellenos ni catálogos ficticios. */
@Injectable()
export class HttpSyllabusRepository implements SyllabusRepositoryPort {
  private readonly http = inject(HttpClient);
  private readonly local = inject(SyllabusLocalRepository);
  private readonly injector = inject(Injector);
  private readonly allSignal = signal<readonly Syllabus[]>([]);

  constructor() {
    this.allSignal.set(this.local.readAll());
  }

  observeAll(): Observable<readonly Syllabus[]> {
    return toObservable(this.allSignal, { injector: this.injector });
  }

  read(key: string, sectionId?: string, pdfUrl?: string): Observable<SyllabusReadResult> {
    const cached = this.local.read(key);
    if (cached?.isUsable) {
      return of({ syllabus: cached, source: 'LOCAL_CACHE', syncing: false, error: null });
    }
    return this.fetch(key, sectionId, pdfUrl);
  }

  refresh(key: string, sectionId?: string, pdfUrl?: string): Observable<SyllabusReadResult> {
    return this.fetch(key, sectionId, pdfUrl);
  }

  private fetch(key: string, sectionId?: string, pdfUrl?: string): Observable<SyllabusReadResult> {
    const profile = getCachedStudentProfile();
    const token = profile?.token;
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (token) headers['Authorization'] = token.startsWith('Bearer ') ? token : `Bearer ${token}`;

    const params: string[] = [];
    if (sectionId) params.push(`sectionId=${encodeURIComponent(sectionId)}`);
    if (pdfUrl) params.push(`pdfUrl=${encodeURIComponent(pdfUrl)}`);
    const query = params.length ? `?${params.join('&')}` : '';
    const url = `${environment.academicApiUrl}/syllabus/${encodeURIComponent(key)}${query}`;

    const syncing: SyllabusReadResult = { syllabus: null, source: 'NONE', syncing: true, error: null };
    return this.request(url, headers, key).pipe(startWith(syncing));
  }

  private request(url: string, headers: Record<string, string>, key: string): Observable<SyllabusReadResult> {
    return this.http.get<ApiResponse<unknown>>(url, { headers }).pipe(
      map((response): SyllabusReadResult => {
        const syllabus = response?.success ? SyllabusSerializer.fromDto(response.data, key) : null;
        if (!syllabus?.isUsable) {
          return {
            syllabus: null,
            source: 'NONE',
            syncing: false,
            error: response?.message || 'La pasarela no devolvió un sílabo verificable.',
          };
        }
        this.persist(key, syllabus);
        return { syllabus, source: 'NETWORK', syncing: false, error: null };
      }),
      catchError((error: unknown) => of({
        syllabus: null,
        source: 'NONE' as const,
        syncing: false,
        error: error instanceof Error ? error.message : 'No fue posible conectar con la pasarela de sílabos.',
      })),
    );
  }

  private persist(key: string, syllabus: Syllabus): void {
    this.local.write(key, syllabus);
    const remaining = this.allSignal().filter((item) => item.id !== syllabus.id);
    this.allSignal.set([...remaining, syllabus]);
  }
}
