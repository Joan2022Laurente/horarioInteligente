import { Injectable, inject } from '@angular/core';
import { KEY_VALUE_STORAGE, TypedStorageKey } from '../../../../kernel/index';
import { Syllabus } from '../../domain/entities/syllabus.entity';
import { SyllabusSerializer } from './syllabus.serializer';

const PREFIX = 'syllabus-catalog';
const INDEX_NAME = 'index';

const INDEX_KEY: TypedStorageKey<string[]> = {
  prefix: PREFIX,
  name: INDEX_NAME,
  version: 2,
  validate(raw: unknown): string[] | null {
    return Array.isArray(raw) && raw.every((item) => typeof item === 'string') ? raw : null;
  },
};

function normalizeStorageKey(key: string): string {
  return (key || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
}

/** Caché local versionada. Esquemas antiguos se descartan con registro explícito. */
@Injectable()
export class SyllabusLocalRepository {
  private readonly storage = inject(KEY_VALUE_STORAGE);

  private keyFor(key: string): TypedStorageKey<Record<string, unknown>> {
    const name = `syllabus:${normalizeStorageKey(key)}`;
    return {
      prefix: PREFIX,
      name,
      version: 2,
      validate(raw: unknown): Record<string, unknown> | null {
        const syllabus = SyllabusSerializer.fromDto(raw, key);
        return syllabus ? SyllabusSerializer.toDto(syllabus) : null;
      },
    };
  }

  read(key: string): Syllabus | null {
    if (!key) return null;
    const result = this.storage.read(this.keyFor(key));
    if (result.ok) return SyllabusSerializer.fromDto(result.value, key);
    if (result.reason === 'INVALID') {
      // Migración/descarte: un esquema viejo o corrupto se elimina, nunca se usa.
      this.storage.remove(PREFIX, `syllabus:${normalizeStorageKey(key)}`);
    }
    return null;
  }

  readAll(): Syllabus[] {
    const index = this.storage.read(INDEX_KEY);
    if (!index.ok) return [];
    return index.value
      .map((key) => this.read(key))
      .filter((syllabus): syllabus is Syllabus => syllabus !== null && syllabus.isUsable);
  }

  write(key: string, syllabus: Syllabus): void {
    if (!key || !syllabus.isUsable) return;
    this.storage.write(this.keyFor(key), SyllabusSerializer.toDto(syllabus));
    const current = this.storage.read(INDEX_KEY);
    const keys = current.ok ? current.value : [];
    if (!keys.includes(key)) this.storage.write(INDEX_KEY, [...keys, key]);
  }

  clear(): void {
    const index = this.storage.read(INDEX_KEY);
    if (index.ok) index.value.forEach((key) => this.storage.remove(PREFIX, `syllabus:${normalizeStorageKey(key)}`));
    this.storage.remove(PREFIX, INDEX_NAME);
  }
}
