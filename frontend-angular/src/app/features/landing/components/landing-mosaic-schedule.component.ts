import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';

interface DesktopWeekColumn {
  readonly day: string;
  readonly isToday?: boolean;
  readonly sessions: readonly {
    readonly modality: 'Presencial' | 'En vivo' | '24/7';
    readonly title: string;
    readonly time: string;
    readonly room: string;
    readonly highlight?: boolean;
  }[];
}

const DESKTOP_WEEK_COLUMNS: readonly DesktopWeekColumn[] = [
  {
    day: 'Lunes',
    isToday: true,
    sessions: [
      { modality: 'Presencial', title: 'Cálculo Aplicado II', time: '14:30 - 16:00', room: 'Aula 402 · Torre A', highlight: true },
      { modality: 'En vivo', title: 'Comunicación Efectiva', time: '16:30 - 18:45', room: 'Zoom institucional' },
    ],
  },
  {
    day: 'Martes',
    sessions: [
      { modality: 'Presencial', title: 'Algoritmos y Estructuras', time: '09:30 - 11:45', room: 'Lab 305 · Pab. B' },
      { modality: 'Presencial', title: 'Base de Datos II', time: '14:00 - 16:15', room: 'Lab 204 · Torre A' },
    ],
  },
  {
    day: 'Miércoles',
    sessions: [
      { modality: 'Presencial', title: 'Física Universitaria II', time: '11:00 - 13:15', room: 'Aula 210 · Torre C' },
      { modality: '24/7', title: 'Inglés Técnico III', time: 'Asíncrono', room: 'Canvas LMS' },
    ],
  },
];

/** Preview de escritorio del Horario semanal (columnas limpias por día). */
@Component({
  selector: 'app-landing-mosaic-schedule',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div class="w-full space-y-3.5 select-none">
      <div class="flex items-center justify-between px-1">
        <div>
          <div class="text-xs font-black uppercase tracking-widest text-[var(--utopik-onyx)]">
            Horario semanal
          </div>
          <div class="text-[11px] text-[#42434a] font-semibold">
            {{ todayLabel }} · Clases sincronizadas
          </div>
        </div>
        <span class="px-2.5 py-1 rounded-none bg-[var(--utopik-onyx)] text-[var(--utopik-green-yellow)] font-extrabold text-[10px] uppercase tracking-wider">
          Semana actual
        </span>
      </div>

      <div class="grid grid-cols-3 gap-2.5">
        @for (col of columns; track col.day) {
          <div class="flex flex-col gap-2 min-w-0">
            <div class="pb-2 border-b border-black/15 flex items-center justify-between gap-1">
              <span
                class="text-xs font-extrabold truncate"
                [ngClass]="col.isToday ? 'text-[var(--utopik-onyx)]' : 'text-[#42434a]'"
              >
                {{ col.day }}
              </span>
              @if (col.isToday) {
                <span class="px-1.5 py-0.5 rounded-none bg-[var(--utopik-carbon-black)] text-[var(--utopik-green-yellow)] text-[9px] font-black uppercase shrink-0">
                  Hoy
                </span>
              }
            </div>

            @for (session of col.sessions; track session.title) {
              <div
                class="p-3.5 rounded-none flex flex-col justify-between gap-2.5 min-h-[116px]"
                [ngClass]="session.highlight
                  ? 'bg-[var(--utopik-carbon-black)] text-[var(--utopik-platinum)]'
                  : 'bg-[var(--utopik-onyx)] text-[var(--utopik-platinum)]'"
              >
                <div class="space-y-1.5">
                  <span
                    class="inline-block px-2 py-0.5 rounded-none text-[9.5px] font-bold uppercase tracking-wide"
                    [ngClass]="{
                      'bg-[var(--utopik-green-yellow)] text-[var(--utopik-onyx)]': session.modality === 'Presencial' && session.highlight,
                      'bg-[#1e2019] text-[var(--utopik-green-yellow)]': session.modality === 'Presencial' && !session.highlight,
                      'bg-[var(--utopik-sandy-brown)] text-[var(--utopik-onyx)]': session.modality === 'En vivo',
                      'bg-[#1f2026] text-[#b8b9bf]': session.modality === '24/7'
                    }"
                  >
                    {{ session.modality }}
                  </span>
                  <h4 class="text-xs font-extrabold leading-snug text-[var(--utopik-platinum)] line-clamp-2">
                    {{ session.title }}
                  </h4>
                </div>

                <div class="space-y-0.5 pt-2 border-t border-white/10">
                  <div class="text-[10.5px] font-bold tabular-nums text-[var(--utopik-platinum)]">
                    {{ session.time }}
                  </div>
                  <div class="text-[10px] text-[#a6a7ad] truncate">
                    {{ session.room }}
                  </div>
                </div>
              </div>
            }
          </div>
        }
      </div>

      <div class="p-3.5 rounded-none bg-[var(--utopik-carbon-black)] text-[var(--utopik-platinum)] flex items-center justify-between gap-3">
        <div class="flex items-center gap-2 min-w-0">
          <lucide-icon name="book-open" class="w-4 h-4 text-[var(--utopik-green-yellow)] shrink-0"></lucide-icon>
          <span class="text-xs font-semibold truncate">
            Sílabos, evaluaciones y enlaces Zoom integrados por curso
          </span>
        </div>
        <span class="text-[10px] font-bold uppercase tracking-wider text-[var(--utopik-green-yellow)] shrink-0">
          Cursos
        </span>
      </div>
    </div>
  `,
})
export class LandingMosaicScheduleComponent {
  readonly columns = DESKTOP_WEEK_COLUMNS;

  readonly todayLabel = new Intl.DateTimeFormat('es-PE', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  }).format(new Date());
}
