import { UTPCalendarResponse } from '@domain/models/utp.model';
import { normalizeKey } from '@core/utils/string.utils';
import { CALENDAR_STORAGE_KEY, getStorageItem, setStorageItem, removeStorageItem } from './client-storage.core';
import { getCachedStudentProfile } from './client-storage.profile';

/** Código real del estudiante autenticado (o cadena vacía). */
export function getActiveStudentCode(): string {
  if (typeof window === 'undefined') return '';
  const profile = getCachedStudentProfile();
  return (profile?.studentCode || profile?.username || profile?.userId || localStorage.getItem('utp_current_student_code') || '').toUpperCase().trim();
}

/** Clave particionada por estudiante para el calendario. */
export function getTenantCalendarKey(studentCode?: string): string {
  const code = (studentCode || getActiveStudentCode()).toUpperCase().trim();
  return code ? `utp_${code}_calendar_data` : CALENDAR_STORAGE_KEY;
}
export function getCachedCalendarData(studentCode?: string): UTPCalendarResponse | null {
  const startedAt = performance.now();
  const key = getTenantCalendarKey(studentCode);
  let data = getStorageItem<UTPCalendarResponse>(key);
  if (!data && key !== CALENDAR_STORAGE_KEY) {
    data = getStorageItem<UTPCalendarResponse>(CALENDAR_STORAGE_KEY);
  }
  const elapsedMs = Math.round((performance.now() - startedAt) * 10) / 10;
  const events = data?.data?.current_interval?.events?.length ?? 0;
  if (data) {
    console.log(`[CACHE-CHECK] ${key}: HIT (cargado desde LocalStorage en ${elapsedMs}ms, ${events} evento/s)`);
  } else {
    console.log(`[CACHE-CHECK] ${key}: MISS (LocalStorage vacÃ­o para la clave del tenant) -> consultando al backend (MySQL local-first)...`);
  }
  return data;
}

/**
 * Guarda el calendario y eventos en localStorage particionado por estudiante.
 */
export function saveCachedCalendarData(data: UTPCalendarResponse, studentCode?: string): void {
  const startedAt = performance.now();
  const key = getTenantCalendarKey(studentCode);
  setStorageItem(key, data);
  console.log(`[CACHE-CHECK] ${key}: REFRESH (calendario persistido en LocalStorage en ${Math.round(performance.now() - startedAt)}ms)`);
}

/**
 * Resultado de la auditorÃ­a de integridad de las cachÃ©s de calendario.
 */
export interface CalendarCachePurgeReport {
  /** Claves de cachÃ© eliminadas por estar contaminadas. */
  purgedKeys: string[];
  /** NÃºmero de eventos con metadata de curso invÃ¡lida detectados. */
  contaminatedEvents: number;
}

/**
 * Detecta si un evento de calendario carece de un identificador de curso utilizable.
 *
 * <p>Una cachÃ© se considera contaminada cuando algÃºn evento no expone
 * {@code metadata.courseId} o cuando su valor coincide con el nombre del curso
 * (p. ej. {@code 'DESARROLLO WEB INTEGRADO'}). En ambos casos el frontend
 * degrada a consultar el sÃ­labo por nombre en lugar de por cÃ³digo de catÃ¡logo,
 * lo que impide aprovechar la cachÃ© de la pasarela y ralentiza cada consulta.</p>
 */
function isContaminatedEvent(event: any): boolean {
  const metadata = event?.metadata;
  if (!metadata) return true;

  const courseId = (metadata.courseId ?? '').toString().trim();
  if (!courseId) return true;

  const courseName = (metadata.courseName ?? '').toString().trim();
  if (courseName && normalizeKey(courseId) === normalizeKey(courseName)) return true;

  return false;
}

/**
 * AuditorÃ­a y auto-purgado de las cachÃ©s de calendario contaminadas.
 *
 * <p>Cuando una versiÃ³n anterior de la aplicaciÃ³n (o un escritor con un contrato
 * de metadata distinto) dejÃ³ eventos sin {@code metadata.courseId}, la cachÃ©
 * envenena todas las consultas de sÃ­labo del dÃ­a. En lugar de exigir al usuario
 * que limpie su almacenamiento local manualmente, esta rutina detecta la
 * anomalÃ­a, invalida la cachÃ© afectada y levanta el Daily Gate para forzar una
 * sincronizaciÃ³n limpia contra el backend en la siguiente carga.</p>
 *
 * @returns informe de las claves purgadas y de los eventos contaminados detectados
 */
export function purgeContaminatedCalendarCaches(): CalendarCachePurgeReport {
  const report: CalendarCachePurgeReport = { purgedKeys: [], contaminatedEvents: 0 };
  if (typeof window === 'undefined') return report;

  try {
    const candidateKeys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      if (key === CALENDAR_STORAGE_KEY || /^utp_[A-Z0-9]+_calendar_data$/.test(key)) {
        candidateKeys.push(key);
      }
    }

    for (const key of candidateKeys) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;

      let parsed: UTPCalendarResponse | null = null;
      try {
        parsed = JSON.parse(raw) as UTPCalendarResponse;
      } catch (e) {
        console.warn(`[client-storage] CachÃ© de calendario corrupta en '${key}', se invalida.`, e);
        removeStorageItem(key);
        report.purgedKeys.push(key);
        continue;
      }

      const events = parsed?.data?.current_interval?.events ?? [];
      if (!Array.isArray(events) || events.length === 0) continue;

      const contaminated = events.filter(isContaminatedEvent).length;
      if (contaminated === 0) continue;

      report.contaminatedEvents += contaminated;
      removeStorageItem(key);
      report.purgedKeys.push(key);
    }

    if (report.purgedKeys.length > 0) {
      // Levantar el Daily Gate: sin esto, la app volverÃ­a a leer una cachÃ© ausente
      // y no volverÃ­a a solicitar el horario al backend.
      const gateKeys: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('utp_schedule_last_sync')) {
          gateKeys.push(key);
        }
      }
      gateKeys.forEach((key) => removeStorageItem(key));

      console.warn(
        `[client-storage] âš ï¸ CachÃ© de calendario contaminada detectada (${report.contaminatedEvents} evento/s). ` +
        `Se invalidaron ${report.purgedKeys.length} clave(s) y se forzÃ³ la resincronizaciÃ³n del horario: ` +
        `${report.purgedKeys.join(', ')}`
      );
    }
  } catch (e) {
    console.warn('[client-storage] Error auditando cachÃ©s de calendario:', e);
  }

  return report;
}

/**
 * Obtiene el perfil del estudiante desde localStorage (descifrando credenciales).
 */
