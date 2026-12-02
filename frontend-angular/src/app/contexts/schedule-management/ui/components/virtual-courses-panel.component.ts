import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

export interface VirtualCourseVm {
  readonly id: string;
  readonly name: string;
  readonly sectionCode: string;
  readonly zoomLink: string | null;
  readonly classLink: string | null;
}

/** Dumb: panel de asignaturas virtuales 24/7 del catálogo real. */
@Component({
  selector: 'app-virtual-courses-panel',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (courses().length > 0) {
      <div class="pt-6 space-y-4">
        <div class="studio-panel-head pb-2.5 border-b border-[var(--border-subtle)]">
          <h3 class="studio-section-label">
            <span class="studio-dot studio-dot-platinum"></span>
            <span>Asignaturas Virtuales 24/7</span>
          </h3>
          <span class="studio-meta">
            {{ courses().length }} {{ courses().length === 1 ? 'curso' : 'cursos' }}
          </span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
          @for (course of courses(); track course.id) {
            <div (click)="openCourse.emit(course)"
                 class="group relative rounded-[var(--r-card)] p-4 transition-all duration-300 space-y-3 shadow-none cursor-pointer hover:-translate-y-0.5 active:translate-y-0 bg-[var(--surface-card)] hover:bg-[var(--surface-card-hover)] border border-[var(--border-subtle)] hover:border-[var(--border-medium)]">
              <div class="flex items-center justify-between gap-1.5">
                <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-[var(--r-badge)] border-none text-[11px] font-semibold bg-[var(--badge-solid-virtual-bg)] text-[var(--badge-solid-virtual-text)]">
                  <lucide-icon name="wifi" class="h-3 w-3"></lucide-icon>24/7 Asíncrono
                </span>
              </div>
              <h4 class="text-xs font-bold text-[var(--foreground)] group-hover:text-[var(--accent-lime)] leading-snug line-clamp-2 transition-colors tracking-[-0.02em]">{{ course.name }}</h4>
              <div class="flex items-center justify-between text-xs font-sans font-medium text-[var(--text-muted)]">
                <div class="flex items-center gap-1.5 truncate">
                  <lucide-icon name="clock" class="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0"></lucide-icon>
                  <span class="truncate">Sin horario fijo</span>
                </div>
                @if (course.sectionCode) {
                  <span class="text-[10px] font-mono text-[var(--text-muted)] shrink-0 font-medium">Sec. {{ course.sectionCode }}</span>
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
