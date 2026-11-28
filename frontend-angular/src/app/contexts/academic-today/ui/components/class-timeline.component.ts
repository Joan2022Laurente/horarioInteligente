import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { AsyncCourseVm, ClassTimelineVm } from '../../application/view-models/tabs.view-model';
import { TODAY_STYLES } from '../today.styles';

/** Dumb: línea de tiempo de clases sincrónicas y bloque de cursos asíncronos 24/7. */
@Component({
  selector: 'app-today-class-timeline',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [TODAY_STYLES],
  template: `
    @if (asyncCourses().length > 0) {
      <div class="async-banner" aria-label="Cursos virtuales 24/7 asíncronos">
        <div class="async-header">
          <span class="badge b-virtual">Virtual 24/7</span>
          <span class="text-xs font-semibold text-[var(--foreground)]">
            {{ asyncCourses().length }} {{ asyncCourses().length === 1 ? 'curso asíncrono' : 'cursos asíncronos' }}
          </span>
        </div>
        <p class="async-legend">
          Disponible las 24 horas durante el ciclo. Recomendamos 4 horas por semana.
        </p>
        <ul class="async-list">
          @for (course of asyncCourses(); track course.id) {
            <li class="async-item cursor-pointer" (click)="openClass.emit(course.id)">
              <div class="flex items-center gap-2 min-w-0">
                <span class="code shrink-0">{{ course.code }}</span>
                <span class="text-xs font-semibold text-[var(--foreground)] truncate">{{ course.title }}</span>
                @if (course.sectionCode) {
                  <span class="chip text-[10px] py-0 px-1.5 shrink-0">{{ course.sectionCode }}</span>
                }
              </div>
              <lucide-icon name="chevron-right" class="i text-[var(--text-muted)] shrink-0"></lucide-icon>
            </li>
          }
        </ul>
      </div>
    }

    @if (classes().length === 0) {
      <div class="card p-8 text-center text-sm text-[var(--text-muted)] space-y-2">
        @if (errorMessage()) {
          <p class="font-bold text-rose-300">Error al sincronizar clases institucionales</p>
          <p class="text-xs text-rose-200/70">{{ errorMessage() }}</p>
          <button (click)="retry.emit()"
                  class="inline-flex items-center gap-1.5 text-xs text-white bg-rose-900/40 hover:bg-rose-900/60 border border-rose-500/40 px-3 py-1.5 rounded font-semibold mt-2 cursor-pointer transition disabled:opacity-50">
            <lucide-icon name="rotate-cw" class="i"></lucide-icon>
            <span>Reintentar sincronización</span>
          </button>
        } @else {
          <p class="font-bold text-[var(--utopik-platinum)]">No tienes sesiones sincrónicas programadas para hoy</p>
          <p class="text-xs">Revisa tu horario semanal para ver los próximos días.</p>
          <button (click)="navigateToWeekly.emit()"
                  class="inline-flex items-center gap-1.5 text-xs text-[var(--accent-lime)] hover:underline font-semibold mt-2 cursor-pointer">
            <span>Ver horario semanal completo</span><lucide-icon name="arrow-right" class="i"></lucide-icon>
          </button>
        }
      </div>
    } @else {
      <ol class="tl">
        @for (item of classes(); track item.id) {
          <li [class.done]="item.status === 'done'" [class.live]="item.status === 'live'">
            <div class="t tn">{{ item.startLabel }}<span>{{ item.finishLabel }}</span></div>
            <div class="card cursor-pointer" (click)="openClass.emit(item.id)">
              <div class="row">
                <span class="code">{{ item.code }}</span>
                @switch (item.statusLabel) {
                  @case ('Completada') { <span class="chip">Completada</span> }
                  @case ('En curso') { <span class="chip on">En curso</span> }
                  @case ('Siguiente') { <span class="chip nx">Siguiente</span> }
                  @default { <span class="chip">Pendiente</span> }
                }
              </div>
              <h3>{{ item.title }}</h3>
              <div class="facts">
                @if (item.teacher) {
                  <span><lucide-icon name="user" class="i"></lucide-icon>{{ item.teacher }}</span>
                }
                @if (item.location) {
                  <span><lucide-icon name="map-pin" class="i"></lucide-icon>{{ item.location }}</span>
                }
                <span [class]="'badge ' + item.modalityClass">{{ item.modalityLabel }}</span>
                @if (item.zoomLink) {
                  <a [href]="item.zoomLink!" target="_blank" rel="noopener noreferrer"
                     title="Unirse a Zoom" (click)="$event.stopPropagation()"
                     class="inline-flex items-center gap-1.5 px-3 py-1 rounded-[var(--r-badge)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-[11px] font-semibold cursor-pointer ml-auto no-underline transition">
                    <lucide-icon name="video" class="i"></lucide-icon><span>Zoom</span>
                  </a>
                }
              </div>
            </div>
          </li>
        }
      </ol>
    }
  `,
})
export class ClassTimelineComponent {
  readonly classes = input.required<readonly ClassTimelineVm[]>();
  readonly asyncCourses = input<readonly AsyncCourseVm[]>([]);
  readonly errorMessage = input<string | null>(null);

  readonly openClass = output<string>();
  readonly retry = output<void>();
  readonly navigateToWeekly = output<void>();
}
