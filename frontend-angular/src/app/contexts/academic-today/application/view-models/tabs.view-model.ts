import { TodayClass } from '../../domain/entities/today-class.entity';
import { TodayEvaluation } from '../../domain/entities/today-evaluation.entity';
import { TodayTask } from '../../domain/entities/today-task.entity';
import { TaskFilter } from '../../domain/ports/today-preferences.port';
import { getClassStatus } from '../../domain/services/class-progress-policy';
import { formatCourseName } from '../../domain/services/course-title-parser';
import { evaluateTaskUrgency, UrgencyCode } from '../../domain/services/task-urgency-policy';
import { formatTime } from '../../domain/services/time-format';
import { locationForClass, modalityClass, modalityLabel } from './hero.view-model';

export interface ClassTimelineVm {
  readonly id: string;
  readonly startLabel: string;
  readonly finishLabel: string;
  readonly status: 'done' | 'live' | 'wait';
  readonly statusLabel: string;
  readonly code: string;
  readonly title: string;
  readonly teacher: string | null;
  readonly location: string | null;
  readonly modalityLabel: string;
  readonly modalityClass: string;
  readonly zoomLink: string | null;
}

export interface AsyncCourseVm {
  readonly id: string;
  readonly code: string;
  readonly title: string;
  readonly sectionCode: string;
  readonly modalityLabel: string;
  readonly modalityClass: string;
}

export function isAsyncClass(event: TodayClass): boolean {
  const mod = (event.modality || '').toUpperCase().trim();
  return mod === 'VT' || mod === 'V' || mod === 'VIRTUAL' || Boolean(event.isLongLasting);
}

function isSameDay(dateStr: string, ref: Date): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return false;
  return d.getFullYear() === ref.getFullYear()
    && d.getMonth() === ref.getMonth()
    && d.getDate() === ref.getDate();
}

export function buildClassTimelineVms(
  classes: readonly TodayClass[],
  now: Date,
  nextClass: TodayClass | null,
): ClassTimelineVm[] {
  return classes
    .filter((event) => !isAsyncClass(event))
    .filter((event) => isSameDay(event.startAt, now))
    .slice()
    .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime())
    .map((event) => {
      const status = getClassStatus(event, now);
      return {
        id: event.id,
        startLabel: formatTime(event.startAt),
        finishLabel: formatTime(event.finishAt),
        status,
        statusLabel: status === 'done' ? 'Completada' : status === 'live' ? 'En curso' : nextClass?.id === event.id ? 'Siguiente' : 'Pendiente',
        code: event.courseCode,
        title: event.courseName,
        teacher: event.teacher?.trim() || null,
        location: locationForClass(event).aula?.trim() || null,
        modalityLabel: modalityLabel(event.modality),
        modalityClass: modalityClass(event.modality),
        zoomLink: event.zoomLink,
      };
    });
}

export function buildAsyncCourseVms(classes: readonly TodayClass[]): AsyncCourseVm[] {
  const seenCodes = new Set<string>();
  return classes
    .filter(isAsyncClass)
    .filter((event) => {
      const code = event.courseCode || event.id;
      if (seenCodes.has(code)) return false;
      seenCodes.add(code);
      return true;
    })
    .map((event) => ({
      id: event.id,
      code: event.courseCode,
      title: event.courseName,
      sectionCode: event.sectionCode,
      modalityLabel: modalityLabel(event.modality),
      modalityClass: modalityClass(event.modality),
    }));
}

export interface TaskCounts {
  readonly all: number;
  readonly homework: number;
  readonly forum: number;
  readonly graded: number;
}

export function countTasks(tasks: readonly TodayTask[]): TaskCounts {
  return {
    all: tasks.length,
    homework: tasks.filter((task) => task.activityType === 'HOMEWORK').length,
    forum: tasks.filter((task) => task.activityType === 'FORUM').length,
    graded: tasks.filter((task) => task.isGraded || Boolean(task.evaluationSystem)).length,
  };
}

export function filterTasks(tasks: readonly TodayTask[], filter: TaskFilter): TodayTask[] {
  if (filter === 'homework') return tasks.filter((task) => task.activityType === 'HOMEWORK');
  if (filter === 'forum') return tasks.filter((task) => task.activityType === 'FORUM');
  if (filter === 'graded') return tasks.filter((task) => task.isGraded || Boolean(task.evaluationSystem));
  return [...tasks];
}

export interface TaskVm {
  readonly id: string;
  readonly urgencyCode: UrgencyCode;
  readonly urgencyLabel: string;
  readonly delivered: boolean;
  readonly activityLabel: string;
  readonly title: string;
  readonly courseLabel: string;
  readonly week: number;
  readonly evaluationChip: string | null;
  readonly hasInstructions: boolean;
  readonly hasRubric: boolean;
  readonly expanded: boolean;
  readonly unitTitle: string;
  readonly topic: string | null;
  readonly askPrompt: string;
}

function cleanDisplayTitle(raw: string): string {
  return (raw || '')
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildTaskVms(
  tasks: readonly TodayTask[],
  filter: TaskFilter,
  now: Date,
  expandedIds: Readonly<Record<string, boolean>>,
): TaskVm[] {
  return filterTasks(tasks, filter).map((task) => {
    const urgency = evaluateTaskUrgency(task, now);
    const displayTitle = cleanDisplayTitle(task.title);
    const weightSuffix = task.formulaWeight !== undefined ? ` (${task.formulaWeight}%)` : '';
    const evaluationChip = task.evaluationSystem
      ? `${task.evaluationSystem}${weightSuffix}`
      : task.officialEvaluationCode
        ? `${task.officialEvaluationCode}${weightSuffix}`
        : null;

    return {
      id: task.id,
      urgencyCode: urgency?.code ?? 'none',
      urgencyLabel: urgency?.shortLabel ?? '—',
      delivered: task.delivered,
      activityLabel: task.activityType === 'FORUM' ? 'Foro' : 'Tarea',
      title: displayTitle,
      courseLabel: formatCourseName(task.courseName),
      week: task.week,
      evaluationChip,
      hasInstructions: Boolean(task.instructionsHtml),
      hasRubric: Boolean(task.rubric),
      expanded: Boolean(expandedIds[task.id]),
      unitTitle: task.unitTitle,
      topic: task.sessionTopics[0] ?? null,
      askPrompt: `¿Cómo resuelvo la actividad "${displayTitle}" del curso "${task.courseName}" según el sílabo y rúbrica oficial?`,
    };
  });
}

export interface EvaluationVm {
  readonly id: string;
  readonly courseCode: string;
  readonly courseName: string;
  readonly title: string;
  readonly week: number;
  readonly isCurrentWeek: boolean;
  readonly weight: string;
  readonly topics: string;
  readonly askPrompt: string;
}

export function buildEvaluationVms(evaluations: readonly TodayEvaluation[], week: number): EvaluationVm[] {
  return evaluations.map((evaluation) => ({
    id: evaluation.id,
    courseCode: evaluation.courseName.split(' - ')[0],
    courseName: evaluation.courseName,
    title: `${evaluation.code} · Semana ${evaluation.week}`,
    week: evaluation.week,
    isCurrentWeek: evaluation.week === week,
    weight: `${evaluation.weightPercent}%`,
    topics: evaluation.description || evaluation.topics,
    askPrompt: `¿Cómo prepararme para ${evaluation.code} (${evaluation.fullName}) de ${evaluation.courseName} y qué rúbrica evalúa la UTP para sacar 20?`,
  }));
}
