import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  computed,
  input,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { LANDING_MOBILE_STAGE_STYLES } from './landing-mobile-stage.styles';

export type LandingStageVariant = 'hero' | 'schedule' | 'networking' | 'marketplace';

interface WeekColumnPreview {
  readonly shortDay: string;
  readonly dayIndex: number;
  readonly blocks: readonly {
    readonly title: string;
    readonly time: string;
    readonly modality: 'Presencial' | 'En vivo' | '24/7';
    readonly highlight?: boolean;
  }[];
}

const WEEK_PREVIEW_COLUMNS: readonly WeekColumnPreview[] = [
  {
    shortDay: 'Lun',
    dayIndex: 0,
    blocks: [
      { title: 'Cálculo II', time: '14:30 - 16:00', modality: 'Presencial', highlight: true },
      { title: 'Comunicación', time: '16:30 - 18:45', modality: 'En vivo' },
    ],
  },
  {
    shortDay: 'Mar',
    dayIndex: 1,
    blocks: [
      { title: 'Algoritmos', time: '09:30 - 11:45', modality: 'Presencial' },
      { title: 'Base de Datos', time: '14:00 - 16:15', modality: 'Presencial' },
    ],
  },
  {
    shortDay: 'Mié',
    dayIndex: 2,
    blocks: [
      { title: 'Física II', time: '11:00 - 13:15', modality: 'Presencial' },
      { title: 'Inglés III', time: '18:00 - 19:30', modality: '24/7' },
    ],
  },
  {
    shortDay: 'Jue',
    dayIndex: 3,
    blocks: [
      { title: 'Sist. Distrib.', time: '14:30 - 16:45', modality: 'Presencial', highlight: true },
      { title: 'Arq. Cloud', time: '19:00 - 21:15', modality: 'En vivo' },
    ],
  },
  {
    shortDay: 'Vie',
    dayIndex: 4,
    blocks: [
      { title: 'Gestión Proy.', time: '16:00 - 18:15', modality: 'Presencial' },
      { title: 'Seminario', time: '18:30 - 20:00', modality: 'En vivo' },
    ],
  },
  {
    shortDay: 'Sáb',
    dayIndex: 5,
    blocks: [
      { title: 'Taller Prog.', time: '08:30 - 11:30', modality: 'Presencial', highlight: true },
      { title: 'Tutoría', time: '12:00 - 13:30', modality: 'En vivo' },
    ],
  },
];

/**
 * Preview visual móvil (< lg) fiel a las vistas reales de la app:
 * Hoy, Horario semanal, Study Match y Marketplace.
 */
@Component({
  selector: 'app-landing-mobile-stage',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [LANDING_MOBILE_STAGE_STYLES],
  template: `
    <div class="mobile-stage-frame" [class.is-visible]="visible()">
      @switch (variant()) {
        @case ('hero') {
          <div class="stage-topbar">
            <span class="stage-kicker">
              <span class="stage-kicker-dot" aria-hidden="true"></span>
              <span>Hoy</span>
            </span>
            <span class="stage-meta">{{ currentTime() }}</span>
          </div>

          <div class="stage-stack">
            <div class="stage-card today-hero">
              <div class="flex items-center justify-between gap-2 min-w-0">
                <span class="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-[var(--utopik-platinum)]">
                  <span class="w-1.5 h-1.5 circle bg-[var(--utopik-green-yellow)] shrink-0" aria-hidden="true"></span>
                  <span>Próxima clase</span>
                </span>
                <span class="px-2 py-0.5 bg-[var(--utopik-green-yellow)] text-[var(--utopik-onyx)] text-[9.5px] font-extrabold uppercase shrink-0">
                  Presencial
                </span>
              </div>

              <div class="min-w-0">
                <h4 class="text-base font-extrabold tracking-tight text-[var(--utopik-platinum)] leading-snug truncate">
                  Cálculo Aplicado II
                </h4>
                <div class="flex items-center justify-between text-[11px] font-semibold tabular-nums text-[#b8b9bf] mt-1">
                  <span>14:30 - 16:00</span>
                  <span class="text-[var(--utopik-green-yellow)]">En 15 min</span>
                </div>
              </div>

              <div class="today-progress-track" aria-hidden="true">
                <div class="today-progress-fill"></div>
              </div>

              <div class="today-meta-grid">
                <div class="min-w-0">
                  <span class="block text-[9.5px] font-bold uppercase tracking-wider text-[#90929a]">Ubicación</span>
                  <span class="block text-[11.5px] font-semibold text-[var(--utopik-platinum)] truncate mt-0.5">
                    Aula 402 · Torre A
                  </span>
                </div>
                <div class="min-w-0">
                  <span class="block text-[9.5px] font-bold uppercase tracking-wider text-[#90929a]">Docente</span>
                  <span class="block text-[11.5px] font-semibold text-[var(--utopik-platinum)] truncate mt-0.5">
                    Ing. Carlos Mendoza
                  </span>
                </div>
              </div>
            </div>

            <div class="stage-card today-next-row">
              <div class="min-w-0 flex-1">
                <div class="text-[10px] font-bold tabular-nums text-[#a6a7ad]">16:30 - 18:45</div>
                <div class="text-xs font-bold text-[var(--utopik-platinum)] truncate">
                  Herramientas de Comunicación
                </div>
              </div>
              <span class="px-2 py-0.5 bg-[var(--utopik-sandy-brown)] text-[var(--utopik-onyx)] text-[9.5px] font-extrabold uppercase shrink-0">
                En vivo
              </span>
            </div>
          </div>
        }

        @case ('schedule') {
          <div class="stage-topbar">
            <span class="stage-kicker">
              <span class="stage-kicker-dot" aria-hidden="true"></span>
              <span>Horario semanal</span>
            </span>
            <span class="stage-meta">Semana actual</span>
          </div>

          <div class="day-strip" role="tablist" aria-label="Días de la semana">
            @for (col of allColumns; track col.dayIndex) {
              <button
                type="button"
                role="tab"
                class="day-btn"
                [class.active]="selectedDay() === col.dayIndex"
                [attr.aria-selected]="selectedDay() === col.dayIndex"
                (click)="selectedDay.set(col.dayIndex)"
              >
                {{ col.shortDay }}
              </button>
            }
          </div>

          <div class="stage-card week-mini-grid">
            @for (col of visibleColumns(); track col.dayIndex) {
              <div class="week-col">
                <div class="week-col-head" [class.is-today]="col.dayIndex === selectedDay()">
                  <span>{{ col.shortDay }}</span>
                  @if (col.dayIndex === selectedDay()) {
                    <span class="px-1 py-0.5 bg-[var(--utopik-carbon-black)] text-[var(--utopik-green-yellow)] text-[8.5px] font-extrabold uppercase">
                      Hoy
                    </span>
                  }
                </div>
                @for (block of col.blocks; track block.title) {
                  <div class="week-block" [class.is-highlight]="block.highlight">
                    <span
                      class="text-[8.5px] font-bold uppercase tracking-wide truncate"
                      [ngClass]="{
                        'text-[var(--utopik-green-yellow)]': block.modality === 'Presencial',
                        'text-[var(--utopik-sandy-brown)]': block.modality === 'En vivo',
                        'text-[#a6a7ad]': block.modality === '24/7'
                      }"
                    >
                      {{ block.modality }}
                    </span>
                    <span class="text-[11px] font-bold text-[var(--utopik-platinum)] leading-tight truncate">
                      {{ block.title }}
                    </span>
                    <span class="text-[9.5px] text-[#a6a7ad] tabular-nums truncate">
                      {{ block.time }}
                    </span>
                  </div>
                }
              </div>
            }
          </div>
        }

        @case ('networking') {
          <div class="stage-topbar">
            <span class="stage-kicker">
              <span class="stage-kicker-dot" aria-hidden="true"></span>
              <span>Study Match</span>
            </span>
            <span class="stage-meta">Compatibilidad real</span>
          </div>

          <div class="stage-stack">
            <div class="stage-card match-card">
              <div class="flex items-center justify-between gap-2 min-w-0">
                <span class="inline-flex items-center gap-1 px-2 py-0.5 bg-[var(--utopik-carbon-black)] text-[var(--utopik-green-yellow)] text-[10px] font-bold tabular-nums shrink-0">
                  <lucide-icon name="zap" class="w-3 h-3" aria-hidden="true"></lucide-icon>
                  <span>94% Match</span>
                </span>
                <span class="inline-flex items-center gap-1 text-[10.5px] font-medium text-[#a6a7ad] truncate min-w-0">
                  <lucide-icon name="map-pin" class="w-3 h-3 text-[var(--utopik-green-yellow)] shrink-0" aria-hidden="true"></lucide-icon>
                  <span class="truncate">Lima Centro</span>
                </span>
              </div>

              <div class="flex items-center gap-3 min-w-0">
                <div class="w-11 h-11 circle bg-[var(--utopik-carbon-black)] text-[var(--utopik-green-yellow)] font-extrabold text-sm flex items-center justify-center shrink-0">
                  LP
                </div>
                <div class="min-w-0 flex-1">
                  <div class="text-sm font-extrabold text-[var(--utopik-platinum)] truncate leading-tight">
                    Lucía Paredes
                  </div>
                  <div class="text-[11px] text-[#a6a7ad] truncate mt-0.5">
                    Ing. de Sistemas · <span class="text-[var(--utopik-platinum)] font-semibold">Ciclo 6</span>
                  </div>
                </div>
              </div>

              <div class="match-affinity-box">
                <div class="flex items-center gap-2 min-w-0">
                  <lucide-icon name="book-open" class="w-3.5 h-3.5 text-[var(--utopik-green-yellow)] shrink-0" aria-hidden="true"></lucide-icon>
                  <div class="min-w-0 flex-1">
                    <span class="block text-[9px] font-bold uppercase tracking-wider text-[#90929a]">Curso en común</span>
                    <span class="block text-[11.5px] font-bold text-[var(--utopik-platinum)] truncate">Cálculo Aplicado II</span>
                  </div>
                </div>
                <div class="flex items-center gap-2 min-w-0">
                  <lucide-icon name="calendar" class="w-3.5 h-3.5 text-[var(--utopik-sandy-brown)] shrink-0" aria-hidden="true"></lucide-icon>
                  <div class="min-w-0 flex-1">
                    <span class="block text-[9px] font-bold uppercase tracking-wider text-[#90929a]">Horario libre</span>
                    <span class="block text-[11.5px] font-semibold text-[var(--utopik-platinum)] tabular-nums truncate">Miércoles · 16:00 - 18:00</span>
                  </div>
                </div>
              </div>

              <div class="flex flex-wrap gap-1.5">
                <span class="px-2 py-0.5 bg-[#18191e] text-[10px] font-semibold text-[var(--utopik-platinum)]">Cálculo</span>
                <span class="px-2 py-0.5 bg-[#18191e] text-[10px] font-semibold text-[var(--utopik-platinum)]">Python</span>
                <span class="px-2 py-0.5 bg-[#18191e] text-[10px] font-semibold text-[var(--utopik-platinum)]">Algoritmos</span>
              </div>
            </div>
          </div>
        }

        @case ('marketplace') {
          <div class="stage-topbar">
            <span class="stage-kicker">
              <span class="stage-kicker-dot" aria-hidden="true"></span>
              <span>Marketplace</span>
            </span>
            <span class="stage-meta">Entre estudiantes UTP</span>
          </div>

          <div class="stage-stack">
            <div class="stage-card market-row market-row-carbon">
              <div class="market-icon-box bg-[var(--utopik-onyx)]">
                <lucide-icon name="calculator" class="w-4 h-4 text-[var(--utopik-green-yellow)]" aria-hidden="true"></lucide-icon>
              </div>
              <div class="min-w-0 flex-1">
                <div class="text-[9.5px] font-bold uppercase tracking-wider text-[var(--utopik-green-yellow)] truncate">
                  Producto · Seminuevo
                </div>
                <div class="text-xs font-bold text-[var(--utopik-platinum)] truncate mt-0.5">
                  Calculadora Casio fx-991LA
                </div>
                <div class="text-[10.5px] text-[#a6a7ad] truncate">Torre A · Entrega en campus</div>
              </div>
              <div class="text-right shrink-0">
                <div class="text-xs font-extrabold text-[var(--utopik-green-yellow)] tabular-nums whitespace-nowrap">
                  S/ 45.00
                </div>
              </div>
            </div>

            <div class="stage-card market-row market-row-onyx">
              <div class="market-icon-box bg-[#18191e]">
                <lucide-icon name="book-open" class="w-4 h-4 text-[var(--utopik-sandy-brown)]" aria-hidden="true"></lucide-icon>
              </div>
              <div class="min-w-0 flex-1">
                <div class="text-[9.5px] font-bold uppercase tracking-wider text-[var(--utopik-sandy-brown)] truncate">
                  Libro · Original
                </div>
                <div class="text-xs font-bold text-[var(--utopik-platinum)] truncate mt-0.5">
                  Física Universitaria Vol. 1
                </div>
                <div class="text-[10.5px] text-[#a6a7ad] truncate">Biblioteca Central</div>
              </div>
              <div class="text-right shrink-0">
                <div class="text-xs font-extrabold text-[var(--utopik-sandy-brown)] tabular-nums whitespace-nowrap">
                  S/ 35.00
                </div>
              </div>
            </div>

            <div class="stage-card market-row market-row-sandy">
              <div class="flex items-center gap-2.5 min-w-0 flex-1">
                <span class="w-8 h-8 circle bg-[var(--utopik-onyx)] text-[var(--utopik-sandy-brown)] flex items-center justify-center shrink-0">
                  <lucide-icon name="graduation-cap" class="w-4 h-4" aria-hidden="true"></lucide-icon>
                </span>
                <div class="min-w-0 flex-1">
                  <div class="text-[11px] font-extrabold uppercase tracking-wide truncate">
                    Asesorías 1 a 1
                  </div>
                  <div class="text-[10.5px] font-semibold text-[#1e2019] truncate">
                    Cálculo, Física y Programación
                  </div>
                </div>
              </div>
              <span class="text-xs font-extrabold tabular-nums shrink-0 whitespace-nowrap">S/ 15/hr</span>
            </div>
          </div>
        }
      }
    </div>
  `,
})
export class LandingMobileStageComponent implements OnInit, OnDestroy {
  readonly variant = input.required<LandingStageVariant>();
  readonly visible = input<boolean>(true);

  readonly allColumns = WEEK_PREVIEW_COLUMNS;
  readonly selectedDay = signal(this.resolveTodayIndex());
  readonly currentTime = signal(this.formatNow());

  readonly visibleColumns = computed(() => {
    const start = Math.min(this.selectedDay(), this.allColumns.length - 3);
    return this.allColumns.slice(Math.max(0, start), Math.max(0, start) + 3);
  });

  private clockInterval?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    this.clockInterval = setInterval(() => {
      this.currentTime.set(this.formatNow());
    }, 30_000);
  }

  ngOnDestroy(): void {
    if (this.clockInterval) {
      clearInterval(this.clockInterval);
    }
  }

  private resolveTodayIndex(): number {
    const jsDay = new Date().getDay();
    return jsDay === 0 ? 0 : Math.min(5, jsDay - 1);
  }

  private formatNow(): string {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }
}
