/** Entidad rica del contexto academic-today: una sesión de clase del día. */
export interface TodayClass {
  readonly id: string;
  readonly title: string;
  readonly displayTitle: string;
  readonly courseName: string;
  readonly courseCode: string;
  readonly sectionCode: string;
  readonly sectionId?: string;
  readonly modality: string;
  readonly startAt: string;
  readonly finishAt: string;
  readonly teacher: string | null;
  readonly classroom: string;
  readonly building: string;
  readonly floor: string;
  readonly environmentType: string;
  readonly zoomLink: string | null;
  readonly classLink?: string;
  readonly syllabusUrl?: string;
  readonly sessionType?: string;
  readonly isLongLasting: boolean;
}

export interface TodayInterval {
  readonly week: number;
  readonly totalWeeks: number;
  readonly periodName: string;
  readonly classes: readonly TodayClass[];
}

export type TodayLoadStatus = 'idle' | 'loading' | 'success' | 'error';

export interface TodayLoadState {
  readonly status: TodayLoadStatus;
  readonly error: string | null;
  readonly freshness: 'FRESH' | 'STALE' | 'NONE';
  readonly snapshotDate: string | null;
}

export interface TodaySnapshot {
  readonly interval: TodayInterval;
  readonly loadState: TodayLoadState;
  readonly loading: boolean;
}

export const EMPTY_TODAY_SNAPSHOT: TodaySnapshot = {
  interval: { week: 0, totalWeeks: 0, periodName: '', classes: [] },
  loadState: { status: 'idle', error: null, freshness: 'NONE', snapshotDate: null },
  loading: false,
};
