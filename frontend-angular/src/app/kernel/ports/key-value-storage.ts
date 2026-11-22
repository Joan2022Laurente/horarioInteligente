/**
 * Puerto de almacenamiento clave-valor.-kernel
 * Claves tipadas por contexto, con versión de esquema y validador obligatorio.
 * Una lectura que falla NUNCA devuelve un valor inventado.
 */
export interface TypedStorageKey<T> {
  readonly prefix: string;
  readonly name: string;
  readonly version: number;
  validate(raw: unknown): T | null;
}

export type StorageFailure = 'MISSING' | 'INVALID' | 'UNAVAILABLE';

export type StorageRead<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly reason: StorageFailure; readonly detail?: string };

export type StorageWrite =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: 'UNAVAILABLE' | 'QUOTA_EXCEEDED'; readonly detail?: string };

export interface KeyValueStorage {
  read<T>(key: TypedStorageKey<T>): StorageRead<T>;
  write<T>(key: TypedStorageKey<T>, value: T): StorageWrite;
  remove(prefix: string, name: string): void;
  removeByPrefix(prefix: string): void;
}

export function storageKeyOf(key: Pick<TypedStorageKey<unknown>, 'prefix' | 'name' | 'version'>): string {
  return `${key.prefix}:${key.name}:v${key.version}`;
}
