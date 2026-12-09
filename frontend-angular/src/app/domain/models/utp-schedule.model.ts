export interface ClassSession {
  id: string;
  courseCode: string;
  courseName: string;
  section: string;
  classroom: string;
  building: string;
  floor?: string;
  environmentType?: string;
  teacher?: string;
  modality: 'P' | 'R' | 'V' | 'VT' | string;
  startAt: string;
  finishAt: string;
  zoomLink?: string;
  classLink?: string;
  /** Identificador de secciÃ³n en la plataforma UTP+Class. Lo deriva el backend de `classLink`. */
  sectionId?: string;
  /** URL directa del PDF oficial del sÃ­labo, cuando la pasarela la expone. */
  syllabusUrl?: string;
  /** Origen institucional: REGULAR (clase) o EXAM (evaluación final). Ausente en sesiones legacy. */
  sessionType?: string;
}

export interface Course {
  id: string;
  code: string;
  name: string;
  section: string;
  credits: number;
  teacher: string;
  modality: string;
  weeklyHours: number;
  sessions?: ClassSession[];
}

export type EnrichmentStatus = 'COMPLETE' | 'PARTIAL';
export type DataSource = 'GATEWAY' | 'LOCAL_SNAPSHOT';
export type Freshness = 'FRESH' | 'STALE';

export interface ScheduleInterval {
  id: string;
  periodName: string;
  weekNumber: number;
  totalWeeks: number;
  startDate: string;
  endDate: string;
  courses: Course[];
  classes: ClassSession[];
  enrichmentStatus?: EnrichmentStatus;
  source?: DataSource;
  freshness?: Freshness;
  snapshotDate?: string;
}

/** Regla Ãºnica de sellado. Fail-closed: lo ausente o no certificado no sella. */
export const canSeal = (s?: Pick<ScheduleInterval, 'enrichmentStatus' | 'freshness'> | null): boolean =>
  s?.enrichmentStatus === 'COMPLETE' && s?.freshness === 'FRESH';

