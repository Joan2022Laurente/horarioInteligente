import { StudentProfile } from '@domain/models/utp.model';
import { PROFILE_STORAGE_KEY, CALENDAR_STORAGE_KEY, SYLLABUS_STORAGE_PREFIX, getStorageItem, setStorageItem, removeStorageItem } from './client-storage.core';
export function getCachedStudentProfile(): StudentProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return null;

    if (raw.startsWith('enc_b64_')) {
      const decoded = decodeURIComponent(escape(atob(raw.replace('enc_b64_', ''))));
      return JSON.parse(decoded) as StudentProfile;
    }

    if (raw.startsWith('{')) {
      return JSON.parse(raw) as StudentProfile;
    }
  } catch (e) {
    console.warn('[client-storage] Error leyendo perfil de localStorage:', e);
  }
  return null;
}

/**
 * Guarda el perfil del estudiante en localStorage con codificaciÃ³n local.
 */
export function saveCachedStudentProfile(profile: StudentProfile): void {
  if (typeof window === 'undefined') return;
  try {
    if (profile.token) {
      const jsonStr = JSON.stringify(profile);
      const encrypted = `enc_b64_${btoa(unescape(encodeURIComponent(jsonStr)))}`;
      localStorage.setItem(PROFILE_STORAGE_KEY, encrypted);
    } else {
      removeStorageItem(PROFILE_STORAGE_KEY);
    }
  } catch (e) {
    console.warn('[client-storage] Error guardando perfil en localStorage:', e);
  }
}

/**
 * Limpia todos los datos locales en el cierre de sesiÃ³n o cambio de cuenta.
 */
export function clearAllLocalUserData(): void {
  if (typeof window === 'undefined') return;
  try {
    removeStorageItem(PROFILE_STORAGE_KEY);
    removeStorageItem(CALENDAR_STORAGE_KEY);
    removeStorageItem('utp_auth_profile');
    removeStorageItem('utp_current_student_code');
    removeStorageItem('utp_schedule_last_sync_date');
    removeStorageItem('utp_networking_matches_cache');
    removeStorageItem('utp_my_networking_profile');
    removeStorageItem('utp_networking_profile_hash');

    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (
        key.startsWith(SYLLABUS_STORAGE_PREFIX) || 
        key.startsWith('utp_') ||
        key.startsWith('networking_')
      )) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((k) => removeStorageItem(k));
  } catch (e) {
    console.warn('[client-storage] Error limpiando datos locales:', e);
  }
}
