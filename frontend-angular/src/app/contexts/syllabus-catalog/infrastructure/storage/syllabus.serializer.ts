import { Evaluation, Syllabus, SyllabusInfo, WeeklyUnit, Weight, Grade } from '../../domain/entities/syllabus.entity';

/** Serializador DTO ⇄ Dominio. Rechaza contenido no verificable; nunca rellena datos. */
export class SyllabusSerializer {
  static fromDto(raw: unknown, key: string): Syllabus | null {
    if (!raw || typeof raw !== 'object') return null;
    const source = raw as Record<string, any>;
    const general = (source.generalInfo && typeof source.generalInfo === 'object' ? source.generalInfo : {}) as Record<string, any>;

    const courseCode = String(source.courseCode ?? general.courseCode ?? key ?? '').trim();
    const courseName = String(source.courseName ?? general.courseName ?? key ?? '').trim();
    if (!courseCode && !courseName) return null;

    const info: SyllabusInfo = {
      courseCode,
      courseName,
      // Periodo ausente = ausencia explícita; nunca se rellena con un periodo quemado.
      semester: this.optionalString(source.semester ?? general.semester),
      credits: this.optionalNumber(source.credits ?? general.credits),
      modality: this.optionalString(source.modality ?? general.modality),
      weeklyHours: this.optionalNumber(source.weeklyHours ?? general.weeklyHours),
      careers: Array.isArray(source.careers ?? general.careers) ? [...(source.careers ?? general.careers)] : [],
    };

    const evaluations: Evaluation[] = (Array.isArray(source.evaluations)
      ? source.evaluations.flatMap((item: any) => this.toEvaluation(item))
      : []).sort((a, b) => a.week - b.week);

    const weeklyUnits: WeeklyUnit[] = (Array.isArray(source.weeklySchedule)
      ? source.weeklySchedule.flatMap((item: any) => this.toWeeklyUnit(item))
      : []).sort((a, b) => a.week - b.week);

    const formula = typeof source.formula === 'string' ? source.formula : '';
    return {
      id: String(source.id ?? courseCode),
      info,
      learningGoal: typeof source.learningGoal === 'string' ? source.learningGoal : '',
      methodologySummary: typeof source.methodologySummary === 'string' ? source.methodologySummary : '',
      formula,
      evaluations,
      rules: Array.isArray(source.rules) ? source.rules.filter((r: unknown) => typeof r === 'string') : [],
      weeklyUnits,
      syllabusUrl: this.optionalString(source.syllabusUrl),
      isUsable: formula.trim().length > 0 || weeklyUnits.length > 0 || evaluations.length > 0,
    };
  }

  /** Formato persistido sin VOs: se reconstruyen con validación al leer. */
  static toDto(syllabus: Syllabus): Record<string, unknown> {
    return {
      id: syllabus.id,
      courseCode: syllabus.info.courseCode,
      courseName: syllabus.info.courseName,
      semester: syllabus.info.semester,
      credits: syllabus.info.credits,
      modality: syllabus.info.modality,
      weeklyHours: syllabus.info.weeklyHours,
      careers: syllabus.info.careers,
      learningGoal: syllabus.learningGoal,
      methodologySummary: syllabus.methodologySummary,
      formula: syllabus.formula,
      rules: syllabus.rules,
      syllabusUrl: syllabus.syllabusUrl,
      evaluations: syllabus.evaluations.map((item) => ({
        id: item.id,
        type: item.code,
        description: item.description,
        week: item.week,
        weightPercent: item.weight.percent,
        modality: item.modality,
        observation: item.observation,
        rules: item.rules.map((rule) => rule.description),
        grade: item.grade?.value ?? null,
      })),
      weeklySchedule: syllabus.weeklyUnits.map((unit) => ({
        week: unit.week,
        unit: unit.unit,
        topics: unit.topics,
        activities: unit.activities,
        evaluation: unit.evaluationCode,
        isDeliverableForClassScore: unit.isDeliverableForClassScore,
      })),
    };
  }

  private static toEvaluation(item: any): Evaluation[] {
    if (!item || typeof item !== 'object') return [];
    try {
      return [{
        id: String(item.id ?? `${item.type}-${item.week}`),
        code: String(item.type ?? ''),
        description: String(item.description ?? ''),
        week: Number(item.week) || 0,
        weight: Weight.create(item.weightPercent ?? 0),
        modality: item.modality === 'Grupal' || item.modality === 'Individual' ? item.modality : null,
        observation: String(item.observation ?? ''),
        rules: Array.isArray(item.rules) ? item.rules.filter((r: unknown) => typeof r === 'string').map((description: string) => ({ description })) : [],
        grade: item.grade === null || item.grade === undefined ? null : Grade.create(item.grade),
      }];
    } catch {
      return []; // DTO inválido se descarta; no se inventa evaluación.
    }
  }

  private static toWeeklyUnit(item: any): WeeklyUnit[] {
    if (!item || typeof item !== 'object') return [];
    const topics = Array.isArray(item.topics) ? item.topics.filter((t: unknown) => typeof t === 'string')
      : typeof item.topic === 'string' && item.topic.trim() ? item.topic.split(/;|\n/).map((t: string) => t.trim()).filter(Boolean)
      : [];
    const activities = Array.isArray(item.activities) ? item.activities.filter((a: unknown) => typeof a === 'string')
      : typeof item.activities === 'string' && item.activities.trim() ? [item.activities] : [];
    return [{
      week: Number(item.week) || 0,
      unit: String(item.unit ?? ''),
      topics,
      activities,
      evaluationCode: typeof item.evaluation === 'string' && item.evaluation.trim() ? item.evaluation : null,
      isDeliverableForClassScore: Boolean(item.isDeliverableForClassScore),
    }];
  }

  private static optionalString(value: unknown): string | null {
    return typeof value === 'string' && value.trim() ? value.trim() : null;
  }

  private static optionalNumber(value: unknown): number | null {
    const parsed = Number(value);
    return value !== null && value !== undefined && Number.isFinite(parsed) ? parsed : null;
  }
}
