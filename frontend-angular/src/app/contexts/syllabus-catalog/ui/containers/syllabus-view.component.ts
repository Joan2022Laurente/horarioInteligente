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
    <div class="space-y-6 text-white font-sans text-left">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-xl sm:text-2xl font-black tracking-tight text-white">Asignaturas Matriculadas ({{ facade.courseCards().length }})</h2>
          <p class="text-xs text-[var(--utopik-platinum)]/60 mt-1">{{ facade.periodLabel() }} · Sílabos oficiales y fórmulas de evaluación.</p>
        </div>
        <button type="button" (click)="askAi.emit('Haz un resumen comparativo de todos mis cursos, sus exigencias y fechas de exámenes clave')"
                class="inline-flex items-center gap-2 r-control-md bg-[var(--utopik-green-yellow)] px-4 py-2 text-xs font-black text-black transition active:scale-95">
          <lucide-icon name="sparkles" class="h-3.5 w-3.5 text-black"></lucide-icon>Resumen IA
        </button>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
