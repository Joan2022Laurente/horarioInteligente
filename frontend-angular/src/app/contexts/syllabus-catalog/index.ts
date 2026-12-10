/** syllabus-catalog.- API pública única. */
export { SyllabusViewComponent } from './ui/containers/syllabus-view.component';
export { SyllabusFacade } from './application/facades/syllabus.facade';
export { SyllabusStore } from './application/stores/syllabus.store';
export { SYLLABUS_CATALOG_PROVIDERS } from './syllabus-catalog.providers';

export type { Syllabus, SyllabusInfo, Evaluation, WeeklyUnit, Weight, Grade } from './domain/entities/syllabus.entity';
export { projectGrade, evaluationLabelFor, gradeRisk } from './domain/services/grade-projection.service';
export type { GradeRiskLevel, GradeRisk } from './domain/services/grade-projection.service';
export type { SyllabusRepositoryPort, SyllabusReadResult } from './domain/ports/syllabus-repository.port';
export { SyllabusSerializer } from './infrastructure/storage/syllabus.serializer';
