import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

export interface VirtualCourseVm {
  readonly id: string;
  readonly name: string;
  readonly sectionCode: string;
  readonly zoomLink: string | null;
  readonly classLink: string | null;
}

/** Dumb:_panel de asignaturas virtuales 24/7 del catálogo real. */
@Component({
  selector: 'app-virtual-courses-panel',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (courses().length > 0) {
      <div class="pt-6 space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-xs font-bold tracking-tight text-neutral-400 uppercase">Asignaturas Virtuales 24/7</h3>
          <span class="text-xs font-medium text-neutral-500">
            {{ courses().length }} {{ courses().length === 1 ? 'curso' : 'cursos' }}
          </span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4.5">
          @for (course of courses(); track course.id) {
            <div (click)="openCourse.emit(course)"
                 class="group relative r-control-lg p-4 transition-all duration-300 space-y-3 shadow-none cursor-pointer hover:-translate-y-0.5 active:translate-y-0 bg-[var(--utopik-carbon-black)] hover:bg-[#282c20]">
              <div class="flex items-center justify-between gap-1.5">
                <span class="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--utopik-platinum)]">
                  <lucide-icon name="wifi" class="h-3 w-3"></lucide-icon>24/7 Asíncrono
                </span>
              </div>
              <h4 class="text-xs font-bold text-white group-hover:text-[var(--utopik-green-yellow)] leading-snug line-clamp-2 transition-colors">{{ course.name }}</h4>
              <div class="flex items-center justify-between text-xs font-sans font-medium text-neutral-400">
                <div class="flex items-center gap-1.5 truncate">
                  <lucide-icon name="clock" class="h-3.5 w-3.5 text-neutral-500 shrink-0"></lucide-icon>
                  <span class="truncate">Sin horario fijo</span>
                </div>
                @if (course.sectionCode) {
                  <span class="text-[10px] text-neutral-500 shrink-0 font-medium">Sec. {{ course.sectionCode }}</span>
                }
              </div>
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class VirtualCoursesPanelComponent {
  readonly courses = input.required<readonly VirtualCourseVm[]>();
  readonly openCourse = output<VirtualCourseVm>();
}
