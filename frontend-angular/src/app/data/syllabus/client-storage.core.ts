/** Ncleo de almacenamiento local. */

import { ParsedSyllabus } from './types';
import { UTPCalendarResponse, StudentProfile } from '@domain/models/utp.model';
import { normalizeKey } from '@core/utils/string.utils';

/**
 * Gestor dinÃ¡mico de almacenamiento en LocalStorage para Horario Inteligente y SÃ­labos UTP.
 * Centraliza operaciones seguras con tipado genÃ©rico y aislamiento por estudiante.
 */

export const SYLLABUS_STORAGE_PREFIX = 'utp_syllabus_live_';
export const CALENDAR_STORAGE_KEY = 'utp_calendar_data';
export const PROFILE_STORAGE_KEY = 'utp_student_profile';

/**
 * Lectura genÃ©rica y segura de LocalStorage con tipado estricto y fallback.
 */
export function getStorageItem<T>(key: string, fallback: T | null = null): T | null {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch (e) {
    console.warn(`[client-storage] Error al leer '${key}':`, e);
    return fallback;
  }
}

/**
 * Escritura genÃ©rica y segura en LocalStorage serializando a JSON.
 */
export function setStorageItem<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn(`[client-storage] Error al guardar '${key}':`, e);
  }
}

/**
 * EliminaciÃ³n segura de clave en LocalStorage.
 */
export function removeStorageItem(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(key);
  } catch (e) {
    console.warn(`[client-storage] Error al eliminar '${key}':`, e);
  }
}

/**
 * Obtiene todos los sÃ­labos parseados guardados en localStorage.
 */
