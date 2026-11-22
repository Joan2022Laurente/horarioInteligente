import { Provider } from '@angular/core';
import { HttpTaskRepository } from './infrastructure/http/http-task-repository.adapter';
import { ACADEMIC_TASK_REPOSITORY } from './academic-tasks.tokens';

export const ACADEMIC_TASKS_PROVIDERS: Provider[] = [
  { provide: ACADEMIC_TASK_REPOSITORY, useClass: HttpTaskRepository },
];
