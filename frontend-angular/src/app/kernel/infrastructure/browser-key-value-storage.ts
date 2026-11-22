import { Injectable } from '@angular/core';
import {
  KeyValueStorage,
  StorageRead,
  StorageWrite,
  TypedStorageKey,
  storageKeyOf,
} from '../ports/key-value-storage';

interface StorageEnvelope {
  version: number;
  value: unknown;
}

/**
 * Adaptador de navegador. Único lugar autorizado para tocar `localStorage`.
 * Maneja cuota excedida, modo privado y esquemas obsoletos con resultados
 * explícitos; jamás devuelve un valor supuesto.
 */
@Injectable({ providedIn: 'root' })
export class BrowserKeyValueStorage implements KeyValueStorage {
  private get driver(): Storage | null {
    try {
      return typeof localStorage === 'undefined' ? null : localStorage;
    } catch {
      return null;
    }
  }

  read<T>(key: TypedStorageKey<T>): StorageRead<T> {
    const driver = this.driver;
    if (!driver) return { ok: false, reason: 'UNAVAILABLE', detail: 'Almacenamiento local no disponible' };

    const physicalKey = storageKeyOf(key);
    let raw: string | null;
    try {
      raw = driver.getItem(physicalKey);
    } catch (error) {
      return { ok: false, reason: 'UNAVAILABLE', detail: String(error) };
    }
    if (raw === null) return { ok: false, reason: 'MISSING' };

    try {
      const envelope = JSON.parse(raw) as Partial<StorageEnvelope>;
      if (!envelope || envelope.version !== key.version) {
        return { ok: false, reason: 'INVALID', detail: 'Versión de esquema incompatible' };
      }
      const value = key.validate(envelope.value);
      if (value === null) {
        return { ok: false, reason: 'INVALID', detail: 'Datos persistidos inválidos' };
      }
      return { ok: true, value };
    } catch (error) {
      return { ok: false, reason: 'INVALID', detail: String(error) };
    }
  }

  write<T>(key: TypedStorageKey<T>, value: T): StorageWrite {
    const driver = this.driver;
    if (!driver) return { ok: false, reason: 'UNAVAILABLE', detail: 'Almacenamiento local no disponible' };

    const envelope: StorageEnvelope = { version: key.version, value };
    try {
      driver.setItem(storageKeyOf(key), JSON.stringify(envelope));
      return { ok: true };
    } catch (error) {
      const name = error instanceof Error ? error.name : '';
      return {
        ok: false,
        reason: name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED' ? 'QUOTA_EXCEEDED' : 'UNAVAILABLE',
        detail: String(error),
      };
    }
  }

  remove(prefix: string, name: string): void {
    const driver = this.driver;
    if (!driver) return;
    const target = `${prefix}:${name}:`;
    try {
      for (let i = driver.length - 1; i >= 0; i--) {
        const key = driver.key(i);
        if (key && key.startsWith(target)) driver.removeItem(key);
      }
    } catch {
      // La limpieza es best-effort; el error se reporta al cerrar sesión.
    }
  }

  removeByPrefix(prefix: string): void {
    const driver = this.driver;
    if (!driver) return;
    try {
      const doomed: string[] = [];
      for (let i = 0; i < driver.length; i++) {
        const key = driver.key(i);
        if (key && key.startsWith(`${prefix}:`)) doomed.push(key);
      }
      doomed.forEach((key) => driver.removeItem(key));
    } catch {
      // Sin propagación: la UI ya muestra un estado explícito de fallo de caché.
    }
  }
}
