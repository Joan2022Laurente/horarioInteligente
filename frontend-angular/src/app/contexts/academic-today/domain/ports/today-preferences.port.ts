export type TodayTab = 'todayClasses' | 'tasks' | 'evaluations';
export type TaskFilter = 'all' | 'homework' | 'forum' | 'graded';

export interface TodayPreferences {
  readonly activeTab: TodayTab;
  readonly taskFilter: TaskFilter;
  readonly soundEnabled: boolean;
}

/** Preferencias de la vista Hoy, persistidas tras el puerto KeyValueStorage. */
export interface TodayPreferencesPort {
  read(): TodayPreferences | null;
  write(preferences: TodayPreferences): void;
}
