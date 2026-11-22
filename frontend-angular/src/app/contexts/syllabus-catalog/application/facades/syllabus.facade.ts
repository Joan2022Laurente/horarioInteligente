import { computed, inject, Injectable } from '@angular/core';
import { ENROLLMENT_CONTEXT, SYLLABUS_REPOSITORY } from '../../syllabus-catalog.tokens';
import { EnrollmentContextPort } from '../../domain/ports/enrollment-context.port';
import { SyllabusRepositoryPort } from '../../domain/ports/syllabus-repository.port';
import { SyllabusStore } from '../stores/syllabus.store';
import { buildCourseCards, buildSyllabusModalVm } from '../view-models/syllabus.view-model';

/** Única API de la vista de sílabos. */
@Injectable()
export class SyllabusFacade {
  private readonly store = inject(SyllabusStore);
  private readonly repository = inject(SYLLABUS_REPOSITORY) as SyllabusRepositoryPort;
  private readonly enrollment = inject(ENROLLMENT_CONTEXT) as EnrollmentContextPort;

  readonly courseCards = computed(() => buildCourseCards(this.store.courses()));
  readonly periodLabel = computed(() => this.store.periodName() || 'Periodo no disponible');
  readonly week = computed(() => this.store.currentWeek());

  readonly modal = computed(() => buildSyllabusModalVm({
    syllabus: this.store.current(),
    courseName: this.store.selectedCourseName(),
    week: this.store.currentWeek(),
    periodName: this.store.periodName() || undefined,
    syncing: this.store.syncing(),
    syncStep: this.store.syncing()
      ? `Cargando sílabo oficial de ${this.store.selectedCourseName()}...`
      : '',
    error: this.store.error(),
    pdfUrl: this.store.selectedCourseUrl(),
  }));

  get isModalOpen(): boolean { return this.store.isModalOpen(); }

  initialize(initialCourse?: string): void {
    this.repository.observeAll().subscribe((all) => this.store.all.set(all));
    this.store.courses.set(this.enrollment.courses());
    this.store.currentWeek.set(this.enrollment.currentWeek());
    this.store.periodName.set(this.enrollment.periodName());
    if (initialCourse) this.openCourse(initialCourse);
  }

  openCourse(courseName: string): void {
    const course = this.store.courses().find((item) => item.name === courseName || item.courseId === courseName);
    this.store.selectedCourseName.set(courseName);
    this.store.selectedCourseId.set(course?.courseId || courseName);
    this.store.selectedCourseUrl.set(course?.syllabusUrl ?? null);
    this.store.current.set(null);
    this.store.error.set(null);
    this.store.isModalOpen.set(true);
    this.load();
  }

  private load(): void {
    const identifier = this.store.selectedCourseId();
    const course = this.store.courses().find((item) => item.courseId === identifier || item.name === identifier);
    this.store.syncing.set(true);
    this.repository.read(identifier, course?.sectionId, course?.syllabusUrl).subscribe((result) => {
      this.store.syncing.set(result.syncing);
      this.store.current.set(result.syllabus);
      this.store.error.set(result.error);
    });
  }

  retry(): void {
    this.store.error.set(null);
    this.store.current.set(null);
    this.load();
  }

  close(): void {
    this.store.isModalOpen.set(false);
  }

  strategyPrompt(): string {
    const name = this.modal().courseName;
    return `Analiza los criterios de evaluación de ${name} y dame un plan estratégico paso a paso para obtener nota 20.`;
  }
}
