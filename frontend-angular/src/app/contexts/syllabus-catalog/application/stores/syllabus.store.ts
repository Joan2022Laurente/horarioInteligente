import { Injectable, signal } from '@angular/core';
import { ProcessedCourse } from '@domain/models/utp.model';
import { Syllabus } from '../../domain/entities/syllabus.entity';

/** Estado de la vista de sílabos. Sin semana ni periodo inventados. */
@Injectable()
export class SyllabusStore {
  readonly all = signal<readonly Syllabus[]>([]);
  readonly courses = signal<readonly ProcessedCourse[]>([]);
  readonly current = signal<Syllabus | null>(null);
  readonly syncing = signal(false);
  readonly error = signal<string | null>(null);
  readonly isModalOpen = signal(false);
  readonly selectedCourseName = signal('');
  readonly selectedCourseId = signal('');
  readonly selectedCourseUrl = signal<string | null>(null);
  readonly currentWeek = signal(0);
  readonly periodName = signal<string | null>(null);
}
