import { Injectable } from '@angular/core';
import {
  KeyValueStorage,
  StorageRead,
  StorageWrite,
  TypedStorageKey,
  storageKeyOf,
} from '../ports/key-value-storage';

/** Implementación en memoria para pruebas y renderizado fuera del navegador. */
@Injectable({ providedIn: 'root' })
export class InMemoryKeyValueStorage implements KeyValueStorage {
  private readonly values = new Map<string, { version: number; value: unknown }>();

  read<T>(key: TypedStorageKey<T>): StorageRead<T> {
    const entry = this.values.get(storageKeyOf(key));
    if (!entry) return { ok: false, reason: 'MISSING' };
    if (entry.version !== key.version) return { ok: false, reason: 'INVALID', detail: 'Versión de esquema incompatible' };
    const value = key.validate(entry.value);
    if (value === null) return { ok: false, reason: 'INVALID', detail: 'Datos inválidos' };
    return { ok: true, value };
  }

  write<T>(key: TypedStorageKey<T>, value: T): StorageWrite {
    this.values.set(storageKeyOf(key), { version: key.version, value });
    return { ok: true };
  }

  remove(prefix: string, name: string): void {
    const target = `${prefix}:${name}:`;
    for (const key of Array.from(this.values.keys())) {
      if (key.startsWith(target)) this.values.delete(key);
    }
  }

  removeByPrefix(prefix: string): void {
    const target = `${prefix}:`;
    for (const key of Array.from(this.values.keys())) {
      if (key.startsWith(target)) this.values.delete(key);
    }
  }
}
