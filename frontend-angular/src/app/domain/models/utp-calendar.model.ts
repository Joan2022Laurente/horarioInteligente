import { Course } from './utp-schedule.model';

export interface UTPEventMetadata {
  sectionId?: string;
  sectionCode?: string;
  syllabusUrl?: string;
  zoomLink?: string;
  courseId?: string;
  classroom?: string;
  building?: string;
  floor?: string;
  environmentType?: string;
  teacher?: string;
  classLink?: string;
  courseName?: string;
  latestZoomRecordingId?: string | null;
  isLive?: boolean;
  /** REGULAR o EXAM según el origen institucional de la sesión. */
  sessionType?: string;
}

export interface UTPEvent {
  id: string;
  title: string;
  modality: 'P' | 'R' | 'VT' | string;
  type: string;
  startAt: string;
  finishAt: string;
  metadata?: UTPEventMetadata;
  isLongLasting?: boolean;
}

export interface UTPCurrentInterval {
  period_name: string;
  week_number: number;
  total_weeks: number;
  current_date: string;
  start_of_interval: string;
  end_of_interval: string;
  start_of_period: string;
  end_of_period: string;
  type_proximity_period?: string;
  events: UTPEvent[];
  courses?: Course[];
}

export interface UTPCalendarData {
  current_interval: UTPCurrentInterval;
  next_interval?: unknown;
  previous_interval?: unknown;
}

export interface UTPCalendarResponse {
  success: boolean;
  code: number;
  message: string;
  data: UTPCalendarData;
  idTransaction: string;
}

export interface UTPSyllabusData {
  courseId: string;
  period: string;
  syllabusUrl: string;
}

export interface UTPSyllabusResponse {
  success: boolean;
  code: number;
  message: string;
  data: UTPSyllabusData;
  idTransaction: string;
}

