import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { SYLLABUS_CATALOG_PROVIDERS } from '../../syllabus-catalog.providers';
import { SyllabusFacade } from '../../application/facades/syllabus.facade';
import { CatalogCourseCardComponent } from '../components/course-card.component';
import { SyllabusModalComponent } from '../components/syllabus-modal.component';
@Component({
  selector: 'app-syllabus-view',
  standalone: true,
  imports: [LucideAngularModule, CatalogCourseCardComponent, SyllabusModalComponent],
  providers: SYLLABUS_CATALOG_PROVIDERS,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6 text-[var(--foreground)] font-sans text-left pb-10">
      <header class="pt-1 pb-4 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div class="space-y-1.5">
          <div class="flex items-center gap-3 flex-wrap">
            <h1 class="text-3xl sm:text-4xl font-extrabold tracking-[-0.04em] leading-none text-[var(--foreground)]">Cursos</h1>
            <span class="px-2.5 py-1 rounded-[var(--r-badge)] bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--text-muted)] text-[11px] font-mono font-semibold">
              {{ facade.courseCards().length }} asignaturas
            </span>
          </div>
          <p class="text-xs sm:text-[13px] text-[var(--text-muted)]">{{ facade.periodLabel() }} · Sílabos oficiales y fórmulas de evaluación.</p>
        </div>
        <button type="button" (click)="askAi.emit('Haz un resumen comparativo de todos mis cursos, sus exigencias y fechas de exámenes clave')"
                class="inline-flex items-center gap-2 rounded-[var(--r-button)] border-none shadow-none bg-[var(--accent-lime)] px-5 py-2 text-xs font-bold text-[var(--bg-main)] hover:bg-[var(--accent-lime-hover)] transition active:scale-[0.97] shrink-0 cursor-pointer">
          <lucide-icon name="sparkles" class="h-3.5 w-3.5 text-[var(--bg-main)]"></lucide-icon>Resumen IA
        </button>
      </header>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        @for (card of facade.courseCards(); track card.id) {
          <app-catalog-course-card [card]="card" (openSyllabus)="facade.openCourse($event)" (askAi)="onCourseAi($event)" />
        }
      </div>

      @if (facade.isModalOpen) {
        <app-catalog-syllabus-modal [vm]="facade.modal()" [week]="facade.week()"
                                    (close)="facade.close()" (retry)="facade.retry()" (strategy)="askAi.emit(facade.strategyPrompt())" />
      }
    </div>
  `,
})
export class SyllabusViewComponent implements OnInit {
  @Input() initialCourseToOpen?: string;
  @Output() askAi = new EventEmitter<string>();

  readonly facade = inject(SyllabusFacade);

  ngOnInit(): void {
    this.facade.initialize(this.initialCourseToOpen);
  }

  onCourseAi(courseName: string): void {
    this.askAi.emit(`Analiza el curso ${courseName}, su fórmula de evaluación y qué tips necesito para aprobar con 20`);
  }
}
