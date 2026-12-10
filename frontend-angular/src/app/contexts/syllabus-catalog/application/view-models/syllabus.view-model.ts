import { ProcessedCourse } from '@domain/models/utp.model';
import { Syllabus } from '../../domain/entities/syllabus.entity';
import { evaluationLabelFor, gradeRisk, projectGrade, GradeRiskLevel } from '../../domain/services/grade-projection.service';

export interface CourseCardVm {
  readonly id: string;
  readonly name: string;
  readonly modalities: readonly string[];
  readonly sessionsCount: number;
  readonly zoomLink: string | null;
}

export interface EvaluationVm {
  readonly code: string;
  readonly description: string;
  readonly week: number;
  readonly weightLabel: string;
  readonly modalityLabel: string | null;
}

export interface WeeklyUnitVm {
  readonly week: number;
  readonly unitLabel: string;
  readonly topics: readonly string[];
  readonly activities: readonly string[];
  readonly evaluationLabel: string | null;
  readonly isCurrent: boolean;
  readonly hasEvaluation: boolean;
}

export interface SyllabusModalVm {
  readonly hasSyllabus: boolean;
  readonly courseName: string;
  readonly courseCode: string;
  readonly semesterLabel: string;
  readonly creditsLabel: string;
  readonly modalityLabel: string;
  readonly weeklyHoursLabel: string;
  readonly learningGoal: string;
  readonly methodologySummary: string;
  readonly evaluations: readonly EvaluationVm[];
  readonly units: readonly WeeklyUnitVm[];
  readonly projectionLabel: string | null;
  readonly riskLevel: GradeRiskLevel;
  readonly riskLabel: string | null;
  readonly syncing: boolean;
  readonly syncStep: string;
  readonly error: string | null;
  readonly pdfUrl: string | null;
}

export function buildCourseCards(courses: readonly ProcessedCourse[]): CourseCardVm[] {
  return courses.map((course) => ({
    id: course.courseId,
    name: course.name,
    modalities: course.modalities,
    sessionsCount: course.totalSessions,
    zoomLink: course.zoomLink ?? null,
  }));
}

const missing = '—';

export function buildSyllabusModalVm(args: {
  readonly syllabus: Syllabus | null;
  readonly courseName: string;
  readonly week: number;
  readonly periodName?: string;
  readonly syncing: boolean;
  readonly syncStep: string;
  readonly error: string | null;
  readonly pdfUrl: string | null;
}): SyllabusModalVm {
  const { syllabus, courseName, week, periodName, syncing, syncStep, error, pdfUrl } = args;
  const base: SyllabusModalVm = {
    hasSyllabus: false,
    courseName,
    courseCode: '',
    semesterLabel: periodName || '',
    creditsLabel: missing,
    modalityLabel: missing,
    weeklyHoursLabel: missing,
    learningGoal: '',
    methodologySummary: '',
    evaluations: [],
    units: [],
    projectionLabel: null,
    riskLevel: 'NONE',
    riskLabel: null,
    syncing,
    syncStep,
    error,
    pdfUrl,
  };
  if (!syllabus?.isUsable) return base;

  const projection = projectGrade(syllabus.evaluations);
  return {
    ...base,
    hasSyllabus: true,
    courseName: syllabus.info.courseName || courseName,
    courseCode: syllabus.info.courseCode || missing,
    semesterLabel: syllabus.info.semester || periodName || 'Periodo lectivo actual',
    creditsLabel: syllabus.info.credits === null ? missing : `${syllabus.info.credits} Créditos`,
    modalityLabel: syllabus.info.modality || missing,
    weeklyHoursLabel: syllabus.info.weeklyHours === null ? missing : `${syllabus.info.weeklyHours}h / semana`,
    learningGoal: syllabus.learningGoal,
    methodologySummary: syllabus.methodologySummary,
    evaluations: syllabus.evaluations.map((evaluation) => ({
      code: evaluation.code,
      description: evaluation.description,
      week: evaluation.week,
      weightLabel: evaluation.weight.label,
      modalityLabel: evaluation.modality,
    })),
    units: syllabus.weeklyUnits.map((unit) => ({
      week: unit.week,
      unitLabel: unit.unit || `Unidad ${Math.ceil(unit.week / 4)}`,
      topics: unit.topics,
      activities: unit.activities,
      evaluationLabel: evaluationLabelFor(unit.week, syllabus.evaluations),
      isCurrent: week > 0 && unit.week === week,
      hasEvaluation: Boolean(unit.evaluationCode || evaluationLabelFor(unit.week, syllabus.evaluations) || unit.isDeliverableForClassScore),
    })),
    projectionLabel: projection.average === null
      ? null
      : `Promedio ponderado: ${projection.average.toFixed(2)} sobre ${projection.evaluatedWeight}% evaluado`,
    riskLevel: gradeRisk(projection).level,
    riskLabel: gradeRisk(projection).label,
  };
}
