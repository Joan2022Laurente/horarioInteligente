import { HttpClient, HttpParams } from '@angular/common/http';
import { WritableSignal } from '@angular/core';
import { Observable, throwError, map, catchError } from 'rxjs';
import { ApiResponse } from '@domain/models/utp.model';
import { StudyBeaconRow, StudentNetworkingProfile } from '@domain/models/matching';
import { UiFeedbackService } from '../../core/services/ui-feedback.service';

export interface NetworkingBeaconContext {
  http: HttpClient;
  apiUrl: string;
  beaconsSignal: WritableSignal<StudyBeaconRow[]>;
  uiFeedback: UiFeedbackService;
  getMyProfile(): StudentNetworkingProfile;
}

export interface CreateBeaconDraft {
  course_name: string;
  location_name: string;
  objective: string;
  max_collaborators: number;
  category: 'ESTUDIO' | 'PROYECTO' | 'SOCIAL' | 'CAFE';
  section_code?: string | null;
  evaluation_code?: string | null;
  evaluation_name?: string | null;
  evaluation_date?: string | null;
}

export interface BeaconEvaluationOption {
  readonly code: string;
  readonly name: string;
  readonly date: string | null;
  readonly courseName: string;
}

/** Operaciones HTTP de beacons; el servicio delega conservando su contrato. */
export function getBeacons(ctx: NetworkingBeaconContext): Observable<StudyBeaconRow[]> {
    const myProf = ctx.getMyProfile();
    const params = myProf.campus
      ? new HttpParams().set('campus', myProf.campus)
      : new HttpParams();

    return ctx.http.get<ApiResponse<StudyBeaconRow[]>>(
      `${ctx.apiUrl}/beacons`,
      { params }
    ).pipe(
      map(res => {
        if (!res.success || !res.data) {
          throw new Error(res.error || 'Mesas de estudio no disponibles.');
        }
        ctx.beaconsSignal.set(res.data);
        return res.data;
      }),
      catchError(err => {
        console.warn('[NetworkingService] No se pudieron cargar las mesas de estudio:', err?.message || err);
        ctx.beaconsSignal.set([]);
        ctx.uiFeedback.error('No se pudieron cargar las mesas de estudio.', err?.message);
        return throwError(() => err);
      })
    );
  }

  /**
   * Crea una nueva mesa de estudio persistida (POST /networking/beacons).
   * El anfitriÃ³n lo dicta el token JWT del backend; el cuerpo solo describe la mesa.
   */
export function createBeacon(ctx: NetworkingBeaconContext, beacon: CreateBeaconDraft): Observable<StudyBeaconRow | null> {
    const myProf = ctx.getMyProfile();
    const payload = {
      location_name: beacon.location_name,
      course_name: beacon.course_name,
      section_code: beacon.section_code ?? null,
      objective: beacon.objective,
      campus: myProf.campus || null,
      category: beacon.category,
      max_collaborators: beacon.max_collaborators,
      evaluation_code: beacon.evaluation_code ?? null,
      evaluation_name: beacon.evaluation_name ?? null,
      evaluation_date: beacon.evaluation_date ?? null
    };

    return ctx.http.post<ApiResponse<StudyBeaconRow>>(`${ctx.apiUrl}/beacons`, payload).pipe(
      map(res => {
        if (!res.success || !res.data) {
          throw new Error(res.error || 'La mesa no pudo crearse.');
        }
        const created = res.data;
        ctx.beaconsSignal.update(list => [created, ...list]);
        return created;
      }),
      catchError(err => {
        console.warn('[NetworkingService] No se pudo crear la mesa de estudio:', err?.message || err);
        ctx.uiFeedback.error('No se pudo crear la mesa de estudio.', err?.message);
        return throwError(() => err);
      })
    );
  }

  /**
   * El estudiante autenticado se une a una mesa (POST /networking/beacons/{id}/join).
   * El backend aplica el invariante de aforo del agregado (FULL/EXPIRED).
   */
export function joinBeacon(ctx: NetworkingBeaconContext, beaconId: string): Observable<StudyBeaconRow | null> {
    return ctx.http.post<ApiResponse<StudyBeaconRow>>(
      `${ctx.apiUrl}/beacons/${encodeURIComponent(beaconId)}/join`,
      {}
    ).pipe(
      map(res => {
        if (!res.success || !res.data) {
          throw new Error(res.error || 'No fue posible unirse a la mesa.');
        }
        const updated = res.data;
        ctx.beaconsSignal.update(list => list.map(b => (b.id === updated.id ? updated : b)));
        return updated;
      }),
      catchError(err => {
        console.warn('[NetworkingService] No se pudo unir a la mesa:', err?.message || err);
        ctx.uiFeedback.error('No fue posible unirse a la mesa.', err?.error?.error || err?.error?.message || err?.message);
        return throwError(() => err);
      })
    );
  }

  /**
   * El estudiante autenticado abandona la mesa de estudio (POST /networking/beacons/{id}/leave).
   */
export function leaveBeacon(ctx: NetworkingBeaconContext, beaconId: string): Observable<StudyBeaconRow | null> {
    return ctx.http.post<ApiResponse<StudyBeaconRow>>(
      `${ctx.apiUrl}/beacons/${encodeURIComponent(beaconId)}/leave`,
      {}
    ).pipe(
      map(res => {
        if (!res.success || !res.data) {
          throw new Error(res.error || 'No fue posible abandonar la mesa.');
        }
        const updated = res.data;
        ctx.beaconsSignal.update(list => list.map(b => (b.id === updated.id ? updated : b)));
        return updated;
      }),
      catchError(err => {
        console.warn('[NetworkingService] No se pudo abandonar la mesa:', err?.message || err);
        ctx.uiFeedback.error('No fue posible abandonar la mesa.', err?.error?.error || err?.error?.message || err?.message);
        return throwError(() => err);
      })
    );
  }

  /**
   * El anfitriÃ³n cancela y elimina la mesa de estudio convocada (DELETE /networking/beacons/{id}).
   */
export function deleteBeacon(ctx: NetworkingBeaconContext, beaconId: string): Observable<boolean> {
    return ctx.http.delete<ApiResponse<void>>(
      `${ctx.apiUrl}/beacons/${encodeURIComponent(beaconId)}`
    ).pipe(
      map(res => {
        if (!res.success) {
          throw new Error(res.error || 'No fue posible cancelar la mesa.');
        }
        ctx.beaconsSignal.update(list => list.filter(b => b.id !== beaconId));
        return true;
      }),
      catchError(err => {
        console.warn('[NetworkingService] No se pudo cancelar la mesa:', err?.message || err);
        ctx.uiFeedback.error('No fue posible cancelar la mesa.', err?.error?.error || err?.error?.message || err?.message);
        return throwError(() => err);
      })
    );
  }

