/** @deprecated Strangler Fase 4: sustituido por contexts/syllabus-catalog/infrastructure/http/. */
import { Injectable, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, of, catchError, map } from 'rxjs';
import { ApiResponse } from '@domain/models/utp.model';
import { ParsedSyllabus } from '@data/syllabus/types';
import { getCachedSyllabus, saveCachedSyllabus, getAllCachedSyllabi, getCachedStudentProfile } from '@data/syllabus/client-storage';
import { getSyllabusForCourse } from '@data/syllabus/official-registry';
import { UiFeedbackService } from '@core/services/ui-feedback.service';
import { environment } from '@env/environment';

@Injectable({
  providedIn: 'root',
})
export class SyllabusService {
  private readonly http = inject(HttpClient);
  private readonly feedback = inject(UiFeedbackService);

  private syllabiSignal = signal<Record<string, ParsedSyllabus>>(getAllCachedSyllabi());
  readonly syllabiMap = this.syllabiSignal.asReadonly();

  constructor() {
    console.log('[SyllabusService] 🟢 Inicializado con Integración Directa API Externa v1.2.0 (Caché Local -> API Gateway).');
  }

  /**
   * Pipeline de Sílabos v1.2.0:
   * 1. Caché Local First: Si existe en LocalStorage o Registro Oficial, retorna inmediatamente (0 latencia).
   * 2. Gateway API v1.2.0: Consume GET /syllabus/{courseCode}.
   * 3. Fallback: Si la respuesta remota está incompleta o falla la red, resuelve desde el registro oficial.
   */
  getSyllabus(courseCodeOrName: string, sectionId?: string, pdfUrl?: string, forceRefresh = false): Observable<ApiResponse<ParsedSyllabus | null>> {
    const cleanKey = courseCodeOrName?.trim();
    if (!cleanKey) {
      return of({ success: false, message: 'Identificador de curso inválido', data: null });
    }

    // 1. Caché First: LocalStorage o Registro Oficial
    if (!forceRefresh) {
      const localCached = getCachedSyllabus(cleanKey) || getSyllabusForCourse(cleanKey);
      if (localCached && localCached.formula && localCached.weeklySchedule && localCached.weeklySchedule.length > 0) {
        console.log(`[SyllabusService] ⚡ Sílabo obtenido instantáneamente desde Caché / Registro Oficial: ${cleanKey}`);
        return of({
          success: true,
          message: 'Sílabo obtenido de caché sincronizada',
          data: localCached,
        });
      }
    }

    // 2. Consumo Directo de la API Externa v1.2.0
    const profile = getCachedStudentProfile();
    const token = profile?.token;
    const headers: Record<string, string> = {
      'Accept': 'application/json'
    };
    if (token) {
      headers['Authorization'] = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
    }

    const queryParams: string[] = [];
    if (sectionId) queryParams.push(`sectionId=${encodeURIComponent(sectionId)}`);
    if (pdfUrl) queryParams.push(`pdfUrl=${encodeURIComponent(pdfUrl)}`);
    const queryString = queryParams.length > 0 ? `?${queryParams.join('&')}` : '';

    const apiUrl = `${environment.academicApiUrl}/syllabus/${encodeURIComponent(cleanKey)}${queryString}`;

    console.log(`[SyllabusService] 🌐 Solicitando sílabo estructurado a API Externa v1.2.0: ${apiUrl}`);

    return this.http.get<ApiResponse<any>>(apiUrl, { headers }).pipe(
      map((res) => {
        if (res && res.success && res.data) {
          const adapted = this.adaptApiResponseToParsedSyllabus(res.data, cleanKey);
          if (adapted.formula && adapted.weeklySchedule && adapted.weeklySchedule.length > 0) {
            this.persistLocal(cleanKey, adapted);
            console.log(`[SyllabusService] ✅ Sílabo sincronizado desde API Externa: ${adapted.generalInfo.courseName} (${adapted.weeklySchedule.length} semanas)`);
            return {
              success: true,
              message: res.message || 'Sílabo obtenido exitosamente',
              data: adapted,
            };
          }
        }

        // Si la respuesta remota es vacía o incompleta, resolver con catálogo oficial
        const fallback = getSyllabusForCourse(cleanKey);
        if (fallback) {
          this.persistLocal(cleanKey, fallback);
          return {
            success: true,
            message: 'Sílabo resuelto desde catálogo oficial UTP',
            data: fallback,
          };
        }

        throw new Error(res?.message || 'Respuesta vacía de la API externa');
      }),
      catchError((apiErr) => {
        console.warn(`[SyllabusService] ⚠️ Fallo en llamada a API Externa para ${cleanKey}: ${apiErr.message}`);
        const fallback = getSyllabusForCourse(cleanKey);
        if (fallback) {
          this.persistLocal(cleanKey, fallback);
          return of({
            success: true,
            message: 'Sílabo obtenido de catálogo oficial UTP',
            data: fallback,
          });
        }

        this.feedback.show(`No fue posible recuperar el sílabo de ${cleanKey}`, 'warning');
        return of({
          success: false,
          message: 'No disponible en este momento',
          data: null,
        });
      })
    );
  }

  /**
   * Adapta el envelope de la API Externa v1.2.0 al contrato tipado ParsedSyllabus del Frontend.
   * Maneja tanto campos planos en la raíz (courseCode, courseName) como objetos anidados en generalInfo.
   */
  private adaptApiResponseToParsedSyllabus(raw: any, fallbackKey: string): ParsedSyllabus {
    const rawGeneral = raw?.generalInfo || {};
    const courseCode = raw?.courseCode || rawGeneral.courseCode || raw?.id || fallbackKey;
    const courseName = raw?.courseName || rawGeneral.courseName || fallbackKey;
    const credits = Number(raw?.credits ?? rawGeneral.credits ?? 3);
    const weeklyHours = Number(raw?.weeklyHours ?? rawGeneral.weeklyHours ?? 4);
    const modality = raw?.modality || rawGeneral.modality || 'Presencial';
    const semester = raw?.semester || rawGeneral.semester || null;
    const careers = Array.isArray(raw?.careers) ? raw.careers : (rawGeneral.careers || []);

    return {
      id: raw?.id || courseCode,
      generalInfo: {
        courseCode,
        courseName,
        semester,
        credits,
        modality,
        weeklyHours,
        careers,
      },
      learningGoal: raw?.learningGoal || rawGeneral.learningGoal || '',
      methodologySummary: raw?.methodologySummary || '',
      formula: raw?.formula || '',
      evaluations: Array.isArray(raw?.evaluations) ? raw.evaluations : [],
      rules: Array.isArray(raw?.rules) ? raw.rules : [],
      antiPlagiarismPolicy: raw?.antiPlagiarismPolicy,
      weeklySchedule: Array.isArray(raw?.weeklySchedule) ? raw.weeklySchedule : [],
    };
  }


  private persistLocal(key: string, syllabus: ParsedSyllabus): void {
    saveCachedSyllabus(key, syllabus);
    if (syllabus.generalInfo?.courseCode) {
      saveCachedSyllabus(syllabus.generalInfo.courseCode, syllabus);
    }
    if (syllabus.generalInfo?.courseName) {
      saveCachedSyllabus(syllabus.generalInfo.courseName, syllabus);
    }
    this.syllabiSignal.set(getAllCachedSyllabi());
  }
}
