import { InjectionToken } from '@angular/core';
import { TaskRepositoryPort } from './domain/ports/task-repository.port';

export const ACADEMIC_TASK_REPOSITORY = new InjectionToken<TaskRepositoryPort>('academic-tasks.TaskRepository');
