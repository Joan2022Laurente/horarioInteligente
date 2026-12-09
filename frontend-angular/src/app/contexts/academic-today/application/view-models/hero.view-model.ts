import { TodayClass, TodaySnapshot } from '../../domain/entities/today-class.entity';
import { getClassProgressPct, getMinutesRemaining } from '../../domain/services/class-progress-policy';
import { resolveClassroom } from '../../domain/services/room-locator';
import { formatTime } from '../../domain/services/time-format';

export interface HeaderVm {
  readonly dateLabel: string;
  readonly week: number;
  readonly clockLabel: string;
  readonly isLive: boolean;
}

export type HeroPhase = 'live' | 'next' | 'empty';

export interface HeroVm {
  readonly phase: HeroPhase;
  readonly statusLabel: string;
  readonly modalityLabel: string;
  readonly modalityClass: string;
  readonly code: string;
  readonly title: string;
  readonly startLabel: string;
  readonly finishLabel: string;
  readonly progressPct: number;
  readonly aula: string | null;
  readonly teacher: string | null;
  readonly teacherMissing: boolean;
  readonly zoomLink: string | null;
  readonly askPrompt: string | null;
  readonly emptyTitle: string;
  readonly emptyMessage: string;
  readonly showSkeleton: boolean;
}

export function buildHeaderVm(now: Date, week: number, isLive: boolean): HeaderVm {
  const raw = now.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' });
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return {
    dateLabel: raw.replace(/de\s+([a-z])/i, (_, match: string) => 'De ' + match.toUpperCase()),
    week,
    clockLabel: `${hours}:${minutes}`,
    isLive,
  };
}

export function modalityLabel(modality?: string): string {
  if (!modality) return '—';
  const value = modality.toUpperCase().trim();
  if (value === 'P' || value === 'PRESENCIAL') return 'Presencial';
  if (value === 'R' || value === 'REMOTO' || value === 'ZOOM' || value === 'C') return 'Virtual en vivo';
  if (value === 'VT' || value === 'V' || value === 'VIRTUAL') return 'Virtual 24/7';
  if (value === 'A' || value === 'ACTIVIDAD' || value === 'EVENTO') return 'Eventos';
  if (value === 'E' || value === 'EXAMEN' || value === 'EVALUACION') return 'Evaluación';
  if (value === 'REFORZAMIENTO') return 'R. Académico';
  return modality;
}

export function modalityClass(modality?: string): string {
  if (!modality) return 'b-virtual';
  const value = modality.toUpperCase().trim();
  if (value === 'P' || value === 'PRESENCIAL') return 'b-presencial';
  if (value === 'R' || value === 'REMOTO' || value === 'ZOOM' || value === 'C') return 'b-zoom';
  if (value === 'VT' || value === 'V' || value === 'VIRTUAL') return 'b-virtual';
  if (value === 'A' || value === 'ACTIVIDAD' || value === 'EVENTO') return 'b-evento';
  if (value === 'E' || value === 'EXAMEN' || value === 'EVALUACION') return 'b-evaluacion';
  if (value === 'REFORZAMIENTO') return 'b-reforzamiento';
  return 'b-virtual';
}

export function locationForClass(event: TodayClass) {
  return resolveClassroom({
    title: event.title,
    modality: event.modality,
    metadata: {
      classroom: event.classroom,
      building: event.building,
      floor: event.floor,
      environmentType: event.environmentType,
      teacher: event.teacher ?? undefined,
      sectionId: event.sectionId,
      sectionCode: event.sectionCode,
    },
  });
}

function nextCountdown(minutes: number | null): string {
  if (minutes === null) return 'sin hora confirmada';
  if (minutes <= 120) return `${minutes} min`;
  return `${Math.round(minutes / 60)} h`;
}

export function buildHeroVm(args: {
  readonly snapshot: TodaySnapshot;
  readonly classes: readonly TodayClass[];
  readonly currentClass: TodayClass | null;
  readonly nextClass: TodayClass | null;
  readonly minutesToNext: number | null;
  readonly now: Date;
  readonly manualLoading: boolean;
}): HeroVm {
  const { snapshot, currentClass, nextClass, minutesToNext, now, manualLoading, classes } = args;
  const showSkeleton = snapshot.loading || manualLoading;
  const hasEvents = classes.length > 0;
  const status = snapshot.loadState;
  const hasError = status.status === 'error' && !hasEvents;
  const banner = currentClass ?? nextClass;

  const emptyTitle = hasError ? 'Horario no disponible' : 'Sin más clases hoy';
  const emptyMessage = hasError
    ? 'Ocurrió un error al consultar las clases institucionales. Reintenta la sincronización con el botón superior.'
    : 'No hay más clases programadas para hoy. Revisa tu horario semanal o tus tareas pendientes.';

  if (!banner) {
    return {
      phase: 'empty', statusLabel: '', modalityLabel: '', modalityClass: '', code: '',
      title: '', startLabel: '', finishLabel: '', progressPct: 0, aula: null, teacher: null,
      teacherMissing: false, zoomLink: null, askPrompt: null, emptyTitle, emptyMessage,
      showSkeleton,
    };
  }

  const isLive = currentClass !== null;
  const minutesRemaining = isLive ? getMinutesRemaining(currentClass, now) : null;
  const statusLabel = isLive
    ? (minutesRemaining === null ? 'En vivo' : `En vivo · Queda ${minutesRemaining} min`)
    : `Próxima en ${nextCountdown(minutesToNext)}`;
  const location = locationForClass(banner);
  const prompt = `¿Qué temas tocan hoy en ${banner.displayTitle} y qué preguntas clave debería hacer en clase?`;

  return {
    phase: isLive ? 'live' : 'next',
    statusLabel,
    modalityLabel: modalityLabel(banner.modality),
    modalityClass: modalityClass(banner.modality),
    code: banner.courseCode,
    title: banner.displayTitle,
    startLabel: formatTime(banner.startAt),
    finishLabel: formatTime(banner.finishAt),
    progressPct: isLive ? getClassProgressPct(currentClass, now) : 0,
    aula: location.aula?.trim() || null,
    teacher: banner.teacher?.trim() || null,
    teacherMissing: !banner.teacher?.trim(),
    zoomLink: banner.zoomLink,
    askPrompt: prompt,
    emptyTitle,
    emptyMessage,
    showSkeleton,
  };
}
