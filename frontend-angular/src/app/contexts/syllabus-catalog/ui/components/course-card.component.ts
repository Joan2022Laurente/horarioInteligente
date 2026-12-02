import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { CourseCardVm } from '../../application/view-models/syllabus.view-model';

/** Dumb: tarjeta de asignatura matriculada. */
@Component({
  selector: 'app-catalog-course-card',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col justify-between rounded-[var(--r-card)] bg-[var(--surface-card)] hover:bg-[var(--surface-card-hover)] border border-[var(--border-subtle)] hover:border-[var(--border-medium)] transition-all duration-300 space-y-5 p-6 group shadow-none cursor-pointer" (click)="openSyllabus.emit(card().name)">
      <div class="space-y-3.5">
        <div class="flex items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-1.5">
            @for (modality of card().modalities; track modality) {
              @if (modality === 'P') {
                <span class="inline-flex items-center px-2.5 py-0.5 rounded-[var(--r-badge)] border-none text-[10.5px] font-semibold bg-[var(--badge-solid-presencial-bg)] text-[var(--badge-solid-presencial-text)]">
                  Presencial
                </span>
              } @else if (modality === 'R') {
                <span class="inline-flex items-center px-2.5 py-0.5 rounded-[var(--r-badge)] border-none text-[10.5px] font-semibold bg-[var(--badge-solid-zoom-bg)] text-[var(--badge-solid-zoom-text)]">
                  En vivo
                </span>
              } @else {
                <span class="inline-flex items-center px-2.5 py-0.5 rounded-[var(--r-badge)] border-none text-[10.5px] font-semibold bg-[var(--badge-solid-virtual-bg)] text-[var(--badge-solid-virtual-text)]">
                  Virtual
                </span>
              }
            }
          </div>
          <span class="text-[11px] font-mono font-medium text-[var(--text-muted)] tabular-nums shrink-0">
            {{ card().sessionsCount > 0 ? (card().sessionsCount + (card().sessionsCount === 1 ? ' sesión' : ' sesiones')) : 'Asincrónico 24/7' }}
          </span>
        </div>
        <h3 class="text-[17px] font-bold text-[var(--foreground)] group-hover:text-[var(--accent-lime)] transition-colors leading-snug tracking-[-0.03em]">{{ card().name }}</h3>
      </div>
      <div class="flex items-center gap-2 pt-4 border-t border-[var(--border-subtle)]">
        <button type="button" (click)="openSyllabus.emit(card().name); $event.stopPropagation()"
                class="flex-1 inline-flex items-center justify-center rounded-[var(--r-button)] border-none shadow-none bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-xs font-semibold transition active:scale-[0.97] py-2 px-4 cursor-pointer">
          Ver sílabo
        </button>
        @if (card().zoomLink) {
          <a [href]="card().zoomLink!" target="_blank" rel="noopener noreferrer" (click)="$event.stopPropagation()"
             class="inline-flex items-center justify-center rounded-[var(--r-button)] border-none shadow-none bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--text-muted)] hover:text-[var(--foreground)] text-xs font-semibold transition active:scale-[0.97] py-2 px-3.5 no-underline shrink-0">
            Zoom
          </a>
        }
        <button type="button" (click)="askAi.emit(card().name); $event.stopPropagation()" aria-label="Consultar IA sobre este curso"
                class="inline-flex items-center justify-center h-8 w-8 rounded-[var(--r-button)] border border-[var(--border-subtle)] shadow-none bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--accent-lime)] transition active:scale-[0.97] shrink-0 cursor-pointer">
          <lucide-icon name="sparkles" class="h-3.5 w-3.5"></lucide-icon>
        </button>
      </div>
    </div>
  `,
})
export class CatalogCourseCardComponent {
  readonly card = input.required<CourseCardVm>();
  readonly openSyllabus = output<string>();
  readonly askAi = output<string>();
}
