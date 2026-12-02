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

interface MobileDayPreview {
  readonly code: string;
  readonly course: string;
  readonly time: string;
  readonly room: string;
  readonly modality: string;
  readonly nextCourse: string;
  readonly nextTime: string;
}

const MOBILE_DAY_PREVIEWS: readonly MobileDayPreview[] = [
  {
    code: 'L',
    course: 'Cálculo Aplicado II',
    time: '14:30 - 16:00',
    room: 'Aula 402 · Torre A',
    modality: 'Teoría Presencial',
    nextCourse: 'Comunicación Efectiva',
    nextTime: '16:30 - 18:45',
  },
  {
    code: 'M',
    course: 'Algoritmos y Estructuras',
    time: '09:30 - 11:45',
    room: 'Lab 305 · Pabellón B',
    modality: 'Laboratorio Presencial',
    nextCourse: 'Base de Datos II',
    nextTime: '14:00 - 16:15',
  },
  {
    code: 'M',
    course: 'Física Universitaria II',
    time: '11:00 - 13:15',
    room: 'Aula 210 · Torre C',
    modality: 'Teoría Presencial',
    nextCourse: 'Inglés Técnico III',
    nextTime: '18:00 - 19:30',
  },
  {
    code: 'J',
    course: 'Sistemas Distribuidos',
    time: '14:30 - 16:45',
    room: 'Lab 501 · Torre A',
    modality: 'Práctica Calificada',
    nextCourse: 'Arquitectura Cloud',
    nextTime: '19:00 - 21:15',
  },
  {
    code: 'V',
    course: 'Gestión de Proyectos',
    time: '16:00 - 18:15',
    room: 'Aula 308 · Pabellón D',
    modality: 'Taller Grupal',
    nextCourse: 'Seminario de Tesis',
    nextTime: '18:30 - 20:00',
  },
  {
    code: 'S',
    course: 'Taller de Programación',
    time: '08:30 - 11:30',
    room: 'Lab 204 · Campus Central',
    modality: 'Sesión Intensiva',
    nextCourse: 'Asesoría de Repaso',
    nextTime: '12:00 - 13:30',
  },
];

/**
 * Escenario visual modular para dispositivos móviles (< lg).
 * Reproduce el ADN visual Platinum/Onyx/Lime/Sandy del mosaico de escritorio
 * con animaciones GPU-only activadas por scroll e interacción táctil real.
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
              <span class="stage-kicker-dot is-lime" aria-hidden="true"></span>
              <span>UTP OS · {{ currentYear }}</span>
            </span>
            <span class="stage-badge">En vivo</span>
          </div>

          <div class="hero-bento">
            <div class="bento-tile bento-lime">
              <div class="flex items-center justify-between gap-1">
                <span class="px-2 py-0.5 bg-[var(--utopik-onyx)] text-[var(--utopik-green-yellow)] text-[9px] font-black uppercase tracking-wider">
                  Periodo Oficial
                </span>
              </div>
              <div class="mt-3">
                <div class="text-3xl font-black tracking-tighter leading-none tabular-nums">153</div>
                <div class="text-[10.5px] font-extrabold uppercase tracking-wide mt-1 leading-tight">
                  Sesiones sincronizadas
                </div>
              </div>
            </div>

            <div class="bento-tile bento-carbon">
              <div class="flex items-center justify-between">
                <span class="text-[9.5px] font-black uppercase tracking-widest text-[#b8b9bf]">Reloj</span>
                <span class="pulse-live-dot" aria-hidden="true"></span>
              </div>
              <div class="my-1.5">
                <div class="text-2xl font-black tracking-tight tabular-nums leading-none">
                  {{ currentTime() }}
                </div>
                <div class="text-[10px] text-[#a6a7ad] mt-1 font-medium">Campus Central</div>
              </div>
              <span class="text-[9.5px] font-black uppercase tracking-wider text-[var(--utopik-green-yellow)]">
                Turno Activo
              </span>
            </div>

            <div class="bento-tile bento-sandy">
              <div class="flex items-center justify-between">
                <span class="px-1.5 py-0.5 bg-[var(--utopik-onyx)] text-[var(--utopik-sandy-brown)] text-[9px] font-black uppercase tracking-wider">
                  Radar
                </span>
                <div class="flex -space-x-1.5" aria-hidden="true">
                  <span class="w-4 h-4 circle bg-[var(--utopik-onyx)] text-[var(--utopik-sandy-brown)] text-[8px] font-black flex items-center justify-center">J</span>
                  <span class="w-4 h-4 circle bg-[var(--utopik-green-yellow)] text-[var(--utopik-onyx)] text-[8px] font-black flex items-center justify-center">+8</span>
                </div>
              </div>
              <div class="mt-2">
                <div class="text-sm font-black leading-tight">Biblioteca Central</div>
                <div class="text-[10px] font-bold text-[#1e2019] mt-0.5">Beacons activos</div>
              </div>
            </div>

            <div class="bento-tile bento-onyx">
              <div class="flex items-center justify-between gap-1">
                <span class="text-[9.5px] font-black uppercase tracking-widest text-[var(--utopik-green-yellow)]">
                  Market & AI
                </span>
                <span class="px-1.5 py-0.5 bg-[var(--utopik-carbon-black)] text-[var(--utopik-green-yellow)] text-[9px] font-black uppercase">
                  UTP
                </span>
              </div>
              <div class="my-1.5">
                <div class="text-xs font-extrabold text-[var(--utopik-platinum)] leading-snug">
                  Calculadora TI-Nspire CX
                </div>
                <div class="text-[11px] font-black text-[var(--utopik-green-yellow)] tabular-nums mt-0.5">
                  S/ 450.00 · En campus
                </div>
              </div>
              <div class="text-[10px] text-[#a6a7ad] font-medium">Trato directo verificado</div>
            </div>
          </div>
        }

        @case ('schedule') {
          <div class="stage-topbar">
            <span class="stage-kicker">
              <span class="stage-kicker-dot" aria-hidden="true"></span>
              <span>Horario en tiempo real</span>
            </span>
            <span class="stage-badge is-lime">Sincronizado</span>
          </div>

          <div class="day-strip" role="tablist" aria-label="Vista previa por día">
            @for (day of dayPreviews; track $index) {
              <button
                type="button"
                role="tab"
                class="day-btn"
                [class.active]="selectedDay() === $index"
                [attr.aria-selected]="selectedDay() === $index"
                (click)="selectedDay.set($index)"
              >
                {{ day.code }}
              </button>
            }
          </div>

          <div class="schedule-stack">
            <div class="stage-card session-hero-card">
              <div class="flex items-center justify-between gap-2">
                <span class="px-2 py-0.5 bg-[var(--utopik-onyx)] text-[var(--utopik-green-yellow)] text-[9.5px] font-black uppercase tracking-wider">
                  Siguiente sesión
                </span>
                <span class="text-[11px] font-black tabular-nums">{{ activeDay().time }}</span>
              </div>

              <div>
                <h4 class="text-xl font-black tracking-tight leading-tight">
                  {{ activeDay().course }}
                </h4>
                <p class="text-[11px] font-bold text-[#1e2019] mt-0.5">
                  {{ activeDay().modality }} · Aula asignada
                </p>
              </div>

              <div class="session-progress-track" aria-hidden="true">
                <div class="session-progress-fill"></div>
              </div>

              <div class="flex items-center justify-between text-[11px] font-extrabold">
                <span class="inline-flex items-center gap-1.5">
                  <lucide-icon name="map-pin" class="w-3.5 h-3.5" aria-hidden="true"></lucide-icon>
                  <span>{{ activeDay().room }}</span>
                </span>
                <span class="uppercase tracking-wider text-[10px]">En curso</span>
              </div>
            </div>

            <div class="stage-card session-secondary-card">
              <div class="min-w-0">
                <div class="text-[10px] font-bold tabular-nums text-[var(--utopik-green-yellow)]">
                  {{ activeDay().nextTime }} · Más tarde
                </div>
                <div class="text-xs font-bold text-[var(--utopik-platinum)] truncate mt-0.5">
                  {{ activeDay().nextCourse }}
                </div>
                <div class="text-[10.5px] text-[#a6a7ad] truncate">
                  Enlace directo institucional
                </div>
              </div>
              <span class="px-2 py-1 bg-[var(--utopik-sandy-brown)] text-[var(--utopik-onyx)] text-[9.5px] font-black uppercase shrink-0">
                Zoom
              </span>
            </div>
          </div>
        }

        @case ('networking') {
          <div class="stage-topbar">
            <span class="stage-kicker">
              <span class="stage-kicker-dot" aria-hidden="true"></span>
              <span>Radar de Campus</span>
            </span>
            <span class="stage-badge is-lime">
              <span class="w-1.5 h-1.5 circle bg-[var(--utopik-onyx)]" aria-hidden="true"></span>
              <span>Conectados</span>
            </span>
          </div>

          <div class="schedule-stack">
            <div class="stage-card beacon-hero-card">
              <div class="flex items-center justify-between gap-2">
                <span class="inline-flex items-center gap-2 px-2 py-0.5 bg-[var(--utopik-onyx)] text-[var(--utopik-sandy-brown)] text-[9.5px] font-black uppercase tracking-wider">
                  <span class="beacon-radar-ring" style="background: var(--utopik-sandy-brown);" aria-hidden="true"></span>
                  <span>Study Beacon Activo</span>
                </span>
                <span class="text-[11px] font-black text-[#1e2019]">Piso 4</span>
              </div>

              <div>
                <h4 class="text-lg font-black tracking-tight leading-tight">
                  Grupo Repaso Cálculo Aplicado
                </h4>
                <p class="text-[11px] font-bold text-[#1e2019] mt-0.5">
                  Biblioteca Central · Guía de Práctica
                </p>
              </div>

              <div class="pt-2.5 border-t border-black/15 flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <div class="flex -space-x-2" aria-hidden="true">
                    <span class="w-7 h-7 circle bg-[var(--utopik-onyx)] text-[var(--utopik-platinum)] text-[10px] font-black flex items-center justify-center border-2 border-[var(--utopik-sandy-brown)]">JL</span>
                    <span class="w-7 h-7 circle bg-[var(--utopik-carbon-black)] text-[var(--utopik-platinum)] text-[10px] font-black flex items-center justify-center border-2 border-[var(--utopik-sandy-brown)]">MC</span>
                    <span class="w-7 h-7 circle bg-[var(--utopik-green-yellow)] text-[var(--utopik-onyx)] text-[10px] font-black flex items-center justify-center border-2 border-[var(--utopik-sandy-brown)]">+6</span>
                  </div>
                  <span class="text-[11px] font-extrabold text-[var(--utopik-onyx)]">8 cerca</span>
                </div>
                <span class="px-3 py-1 bg-[var(--utopik-onyx)] text-[var(--utopik-platinum)] text-[10px] font-black uppercase tracking-wider">
                  Mesa activa
                </span>
              </div>
            </div>

            <div class="stage-card beacon-footer-row">
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <span class="w-2 h-2 circle bg-[var(--utopik-green-yellow)] shrink-0" aria-hidden="true"></span>
                  <span class="text-xs font-bold text-[var(--utopik-platinum)]">Ventanas libres compatibles</span>
                </div>
                <div class="text-[10.5px] text-[#a6a7ad] truncate mt-0.5">
                  Match automático con estudiantes de tu mismo curso
                </div>
              </div>
              <span class="px-2 py-1 bg-[var(--utopik-green-yellow)]/15 text-[var(--utopik-green-yellow)] text-[9.5px] font-black uppercase shrink-0">
                94% Match
              </span>
            </div>
          </div>
        }

        @case ('marketplace') {
          <div class="stage-topbar">
            <span class="stage-kicker">
              <span class="stage-kicker-dot" aria-hidden="true"></span>
              <span>Mercado Universitario</span>
            </span>
            <span class="stage-badge">Verificado</span>
          </div>

          <div class="schedule-stack">
            <div class="stage-card market-row market-row-carbon">
              <div class="market-icon-box bg-[var(--utopik-onyx)]">
                <lucide-icon name="calculator" class="w-5 h-5 text-[var(--utopik-green-yellow)]" aria-hidden="true"></lucide-icon>
              </div>
              <div class="min-w-0 flex-1">
                <div class="text-[9.5px] font-black uppercase tracking-wider text-[var(--utopik-green-yellow)]">
                  Herramientas · Campus
                </div>
                <div class="text-xs font-black text-[var(--utopik-platinum)] truncate mt-0.5">
                  Calculadora Casio fx-991LA CW
                </div>
                <div class="text-[10.5px] text-[#a6a7ad] truncate">Entrega directa en pabellón</div>
              </div>
              <div class="text-right shrink-0">
                <div class="text-sm font-black text-[var(--utopik-green-yellow)] tabular-nums">S/ 45.00</div>
                <div class="text-[9.5px] font-bold uppercase text-[#a6a7ad]">Disponible</div>
              </div>
            </div>

            <div class="stage-card market-row market-row-onyx">
              <div class="market-icon-box bg-[var(--surface-card)]">
                <lucide-icon name="book-open" class="w-5 h-5 text-[var(--utopik-sandy-brown)]" aria-hidden="true"></lucide-icon>
              </div>
              <div class="min-w-0 flex-1">
                <div class="text-[9.5px] font-black uppercase tracking-wider text-[var(--utopik-sandy-brown)]">
                  Libros · Ciencias Básicas
                </div>
                <div class="text-xs font-black text-[var(--utopik-platinum)] truncate mt-0.5">
                  Física Universitaria Sears Vol. 1
                </div>
                <div class="text-[10.5px] text-[#a6a7ad] truncate">Original con ejercicios resueltos</div>
              </div>
              <div class="text-right shrink-0">
                <div class="text-sm font-black text-[var(--utopik-sandy-brown)] tabular-nums">S/ 35.00</div>
                <div class="text-[9.5px] font-bold uppercase text-[#a6a7ad]">Verificado</div>
              </div>
            </div>

            <div class="stage-card market-row market-row-sandy">
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="w-8 h-8 circle bg-[var(--utopik-onyx)] text-[var(--utopik-sandy-brown)] flex items-center justify-center shrink-0">
                  <lucide-icon name="graduation-cap" class="w-4 h-4" aria-hidden="true"></lucide-icon>
                </span>
                <div class="min-w-0">
                  <div class="text-[11px] font-black uppercase tracking-wider leading-tight">
                    Asesorías 1 a 1
                  </div>
                  <div class="text-[10.5px] font-bold text-[#1e2019] truncate">
                    Cálculo, Física y Programación
                  </div>
                </div>
              </div>
              <span class="text-xs font-black tabular-nums shrink-0">S/ 15/hr</span>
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

  readonly currentYear = new Date().getFullYear();
  readonly dayPreviews = MOBILE_DAY_PREVIEWS;
  readonly selectedDay = signal(this.resolveTodayIndex());
  readonly currentTime = signal(this.formatNow());

  readonly activeDay = computed(() => this.dayPreviews[this.selectedDay()] ?? this.dayPreviews[0]);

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
    const jsDay = new Date().getDay(); // 0=Dom, 1=Lun .. 6=Sab
    return jsDay === 0 ? 0 : Math.min(5, jsDay - 1);
  }

  private formatNow(): string {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }
}
