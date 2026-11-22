/**
 * Motor de contexto del sílabo oficial.
 * Auditoría Fase 4: se eliminaron los helpers duplicados de tareas
 * (`syncTaskWithSyllabus`, `getSynchronizedStudentTasks`, `getTasksByWeek`)
 * que ya no tienen consumidores y repetían la lógica de activity-adapter.
 * Las tareas viven en contexts/academic-tasks.
 */
import { SyllabusWeekSyncContext } from '@domain/models/utp.model';
import { getSyllabusForCourse } from './syllabus/official-registry';
import { ParsedSyllabus } from './syllabus/types';
import { getCachedSyllabus } from './syllabus/client-storage';

/** Resuelve el contexto oficial del sílabo para una semana dada. */
export function getSyllabusWeekContext(
  courseNameOrId: string,
  weekNumber: number,
  customSyllabus?: ParsedSyllabus,
): SyllabusWeekSyncContext {
  const syllabus = customSyllabus || getCachedSyllabus(courseNameOrId) || getSyllabusForCourse(courseNameOrId);
  const session = syllabus?.weeklySchedule?.find((entry) => entry.week === weekNumber);
  const parsedUnit = session?.unit ? parseInt(session.unit.replace(/\D/g, ''), 10) : NaN;
  const unitNumber = !isNaN(parsedUnit) && parsedUnit > 0
    ? parsedUnit
    : weekNumber <= 4 ? 1 : weekNumber <= 8 ? 2 : weekNumber <= 13 ? 3 : 4;
  const unitTitle = `Unidad ${unitNumber}: ${session?.unit || 'Temario y Desarrollo Curricular'}`;
  const learningOutcome = syllabus?.learningGoal || 'Desarrollo de competencias técnicas y conceptuales según cronograma.';
  const sessionTopics = session?.topics && session.topics.length > 0
    ? session.topics
    : session?.topic ? session.topic.split(/;|\n|\.\s+/).map((t) => t.trim()).filter(Boolean) : [];
  const activities = Array.isArray(session?.activities) ? session.activities
    : typeof session?.activities === 'string' && session.activities.trim() ? [session.activities]
    : ['Sesión síncrona en vivo', 'Taller práctico de resolución de ejercicios'];
  const officialEval = syllabus?.evaluations?.find((entry) => entry.week === weekNumber) || (session?.evaluation ? {
    id: `eval-w${weekNumber}`,
    type: session.evaluation,
    description: `Evaluación ${session.evaluation}`,
    week: weekNumber,
    weightPercent: 20,
    modality: 'Individual' as const,
    rules: syllabus?.rules,
  } : undefined);

  return {
    week: weekNumber,
    unitNumber,
    unitTitle,
    learningOutcome,
    sessionTopics,
    activities,
    officialEvaluation: officialEval ? {
      id: officialEval.id,
      courseName: syllabus?.generalInfo?.courseName || courseNameOrId,
      code: officialEval.type,
      fullName: officialEval.description,
      week: officialEval.week,
      weightPercent: officialEval.weightPercent,
      modality: officialEval.modality,
      description: officialEval.observation || officialEval.description,
      rules: officialEval.rules || syllabus?.rules,
    } : undefined,
    formulaWeight: officialEval?.weightPercent,
    rules: syllabus?.rules,
    antiPlagiarismThreshold: syllabus?.antiPlagiarismPolicy?.maxSimilarityPercent,
  };
}
