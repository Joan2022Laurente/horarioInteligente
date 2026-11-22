import { Injectable, inject } from '@angular/core';
import { KEY_VALUE_STORAGE, TypedStorageKey } from '../../../../kernel/index';
import {
  TaskFilter,
  TodayPreferences,
  TodayPreferencesPort,
  TodayTab,
} from '../../domain/ports/today-preferences.port';

const TABS: readonly string[] = ['todayClasses', 'tasks', 'evaluations'];
const FILTERS: readonly string[] = ['all', 'homework', 'forum', 'graded'];

const PREFERENCES_KEY: TypedStorageKey<TodayPreferences> = {
  prefix: 'academic-today',
  name: 'preferences',
  version: 1,
  validate(raw: unknown): TodayPreferences | null {
    if (!raw || typeof raw !== 'object') return null;
    const value = raw as Partial<TodayPreferences>;
    if (!TABS.includes(value.activeTab ?? '')) return null;
    if (!FILTERS.includes(value.taskFilter ?? '')) return null;
    if (typeof value.soundEnabled !== 'boolean') return null;
    return {
      activeTab: value.activeTab as TodayTab,
      taskFilter: value.taskFilter as TaskFilter,
      soundEnabled: value.soundEnabled,
    };
  },
};

/** Preferencias persistidas con clave tipada, versión y validación al leer. */
@Injectable()
export class TodayPreferencesStorage implements TodayPreferencesPort {
  private readonly storage = inject(KEY_VALUE_STORAGE);

  read(): TodayPreferences | null {
    const result = this.storage.read(PREFERENCES_KEY);
    return result.ok ? result.value : null;
  }

  write(preferences: TodayPreferences): void {
    if (!preferences) return;
    this.storage.write(PREFERENCES_KEY, preferences);
  }
}
