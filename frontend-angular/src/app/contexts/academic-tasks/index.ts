/** academic-tasks.- API pública única. */
export { ACADEMIC_TASKS_PROVIDERS } from './academic-tasks.providers';
export { ACADEMIC_TASK_REPOSITORY } from './academic-tasks.tokens';
export { DueDate } from './domain/entities/academic-task.entity';
export type { AcademicTask, UrgencyLevel, BadgeVariant } from './domain/entities/academic-task.entity';
export { evaluateUrgency } from './domain/services/urgency-policy';
export type { TaskUrgency } from './domain/services/urgency-policy';
export type { TaskRepositoryPort } from './domain/ports/task-repository.port';
