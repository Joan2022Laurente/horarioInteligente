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
    <div class="flex flex-col justify-between r-control-lg bg-[var(--utopik-carbon-black)] hover:bg-[#282c20] transition-all duration-300 space-y-4 p-5 group shadow-none cursor-pointer" (click)="openSyllabus.emit(card().name)">
      <div class="space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-3">
            @for (modality of card().modalities; track modality) {
              @if (modality === 'P') {
                <span class="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--utopik-green-yellow)]">
                  <lucide-icon name="map-pin" class="h-3 w-3"></lucide-icon>Presencial
                </span>
              } @else if (modality === 'R') {
                <span class="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--utopik-sandy-brown)]">
                  <lucide-icon name="video" class="h-3 w-3"></lucide-icon>Remoto Zoom
                </span>
              } @else {
                <span class="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--utopik-platinum)]">
                  <lucide-icon name="wifi" class="h-3 w-3"></lucide-icon>Virtual
                </span>
              }
            }
          </div>
          <span class="flex items-center gap-1 text-[11px] font-medium text-neutral-400">
            <lucide-icon name="layers" class="h-3 w-3 text-neutral-500"></lucide-icon>
            {{ card().sessionsCount > 0 ? (card().sessionsCount + (card().sessionsCount === 1 ? ' sesión' : ' sesiones')) : 'Asincrónico 24/7' }}
          </span>
        </div>
        <h3 class="text-base font-bold text-white leading-snug tracking-tight">{{ card().name }}</h3>
      </div>
      <div class="flex items-center gap-2 pt-3">
        <button type="button" (click)="openSyllabus.emit(card().name); $event.stopPropagation()"
                class="flex-1 inline-flex items-center justify-center gap-2 r-control-lg bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition active:scale-95 py-2.5 px-3 cursor-pointer">
          <lucide-icon name="book-open" class="h-4 w-4 text-[var(--utopik-green-yellow)]"></lucide-icon>Sílabo & Rúbricas
        </button>
        @if (card().zoomLink) {
          <a [href]="card().zoomLink!" target="_blank" rel="noopener noreferrer" (click)="$event.stopPropagation()"
             class="inline-flex items-center justify-center h-9 w-9 r-control-lg bg-white/10 hover:bg-[var(--utopik-sandy-brown)]/20 text-white transition shrink-0">
            <lucide-icon name="video" class="h-4 w-4"></lucide-icon>
          </a>
        }
        <button type="button" (click)="askAi.emit(card().name); $event.stopPropagation()"
                class="inline-flex items-center justify-center h-9 w-9 r-control-lg bg-white/10 hover:bg-[var(--utopik-green-yellow)]/20 text-white transition shrink-0">
          <lucide-icon name="sparkles" class="h-4 w-4 text-[var(--utopik-green-yellow)]"></lucide-icon>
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
