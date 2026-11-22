import { ParsedSyllabus } from './types';
import { normalizeKey } from '@core/utils/string.utils';
import { SYLLABUS_STORAGE_PREFIX, getStorageItem, setStorageItem } from './client-storage.core';
export function getAllCachedSyllabi(): Record<string, ParsedSyllabus> {
  if (typeof window === 'undefined') return {};
  const map: Record<string, ParsedSyllabus> = {};

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(SYLLABUS_STORAGE_PREFIX)) {
        const parsed = getStorageItem<ParsedSyllabus>(key);
        if (parsed) {
          const courseId = key.replace(SYLLABUS_STORAGE_PREFIX, '');
          map[courseId] = parsed;
          if (parsed.generalInfo?.courseCode) {
            map[parsed.generalInfo.courseCode.toUpperCase().trim()] = parsed;
          }
          if (parsed.generalInfo?.courseName) {
            map[parsed.generalInfo.courseName.toUpperCase().trim()] = parsed;
          }
        }
      }
    }
  } catch (e) {
    console.warn('[client-storage] Error leyendo sÃ­labos de localStorage:', e);
  }

  return map;
}

const syllabusMemoryCache = new Map<string, ParsedSyllabus | null>();

/**
 * Busca un sÃ­labo especÃ­fico en localStorage por nombre o cÃ³digo de curso.
 * TelemetrÃ­a [CACHE-CHECK] por consulta de sÃ­labo (HIT/MISS con ms).
 * Implementa cachÃ© en memoria para evitar escaneos redundantes en cada ciclo de render.
 */
export function getCachedSyllabus(courseNameOrCode: string): ParsedSyllabus | null {
  if (typeof window === 'undefined' || !courseNameOrCode) return null;

  const normalized = normalizeKey(courseNameOrCode);
  if (syllabusMemoryCache.has(normalized)) {
    return syllabusMemoryCache.get(normalized) ?? null;
  }

  const startedAt = performance.now();
  const settle = (hit: boolean, source: string, result: ParsedSyllabus | null): ParsedSyllabus | null => {
    syllabusMemoryCache.set(normalized, result);
    const elapsedMs = Math.round((performance.now() - startedAt) * 10) / 10;
    if (hit) {
      console.log(`[CACHE-CHECK] utp_syllabus_live_* â† '${courseNameOrCode}': HIT (${source}, ${elapsedMs}ms)`);
    } else {
      console.log(`[CACHE-CHECK] utp_syllabus_live_* â† '${courseNameOrCode}': MISS (${elapsedMs}ms) -> se consultarÃ¡ al backend/pasarela`);
    }
    return result;
  };

  // 1. BÃºsqueda directa por clave
  const directKey = `${SYLLABUS_STORAGE_PREFIX}${courseNameOrCode.toUpperCase().trim()}`;
  const direct = getStorageItem<ParsedSyllabus>(directKey);
  if (direct?.formula && direct.weeklySchedule && direct.weeklySchedule.length > 0) {
    return settle(true, 'clave directa', direct);
  }

  // 2. BÃºsqueda en el mapa global con normalizaciÃ³n insensible a tildes
  const all = getAllCachedSyllabi();
  for (const syllabus of Object.values(all)) {
    if (!syllabus || !syllabus.formula || !syllabus.weeklySchedule || syllabus.weeklySchedule.length === 0) continue;
    const sCode = normalizeKey(syllabus.generalInfo?.courseCode || '');
    const sName = normalizeKey(syllabus.generalInfo?.courseName || '');

    if (
      (sCode && (sCode === normalized || normalized.includes(sCode))) ||
      (sName && (sName === normalized || sName.includes(normalized) || normalized.includes(sName)))
    ) {
      return settle(true, 'mapa normalizado', syllabus);
    }
  }

  return settle(false, '-', null);
}

/**
 * Guarda o actualiza un sÃ­labo en localStorage.
 */
export function saveCachedSyllabus(courseIdOrName: string, syllabus: ParsedSyllabus): void {
  if (typeof window === 'undefined' || !courseIdOrName) return;

  const startedAt = performance.now();
  const key = `${SYLLABUS_STORAGE_PREFIX}${courseIdOrName.toUpperCase().trim()}`;
  setStorageItem(key, syllabus);
  syllabusMemoryCache.set(normalizeKey(courseIdOrName), syllabus);

  if (syllabus.generalInfo?.courseCode) {
    const codeKey = `${SYLLABUS_STORAGE_PREFIX}${syllabus.generalInfo.courseCode.toUpperCase().trim()}`;
    if (codeKey !== key) {
      setStorageItem(codeKey, syllabus);
      syllabusMemoryCache.set(normalizeKey(syllabus.generalInfo.courseCode), syllabus);
    }
  }

  console.log(`[CACHE-CHECK] ${SYLLABUS_STORAGE_PREFIX}* â† sÃ­labo de '${courseIdOrName}': REFRESH (persistido en ${Math.round(performance.now() - startedAt)}ms)`);
}

/**
 * Obtiene el calendario y eventos guardados en localStorage para el estudiante actual.
 * TelemetrÃ­a [CACHE-CHECK]: reporta HIT/MISS con latencia de lectura exacta (F12).
 */
