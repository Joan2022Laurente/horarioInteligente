import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { LandingMosaicScheduleComponent } from './landing-mosaic-schedule.component';
import { LandingMosaicCommunityComponent } from './landing-mosaic-community.component';

/**
 * Panel derecho sticky en escritorio.
 * Todas las capas permanecen montadas en el DOM con posicionamiento absoluto
 * para alternar únicamente opacity y transform (0 flicker al hacer scroll).
 */
@Component({
  selector: 'app-landing-visual-mosaic',
  standalone: true,
  imports: [
    CommonModule,
    LucideAngularModule,
    LandingMosaicScheduleComponent,
    LandingMosaicCommunityComponent,
  ],
  styles: [`
    :host {
      display: flex;
      width: 100%;
      height: 100%;
      align-items: center;
      justify-content: center;
    }

    .mosaic-viewport {
      position: relative;
      width: 100%;
      max-width: 34rem;
      min-height: 440px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .mosaic-layer {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: 0;
      transform: translate3d(0, 14px, 0);
      pointer-events: none;
      animation: none !important;
      transition:
        opacity 280ms var(--ease-editorial, cubic-bezier(0.22, 1, 0.36, 1)),
        transform 360ms var(--ease-editorial, cubic-bezier(0.22, 1, 0.36, 1));
      will-change: opacity, transform;
    }

    .mosaic-layer.is-active {
      opacity: 1;
      transform: translate3d(0, 0, 0);
      pointer-events: auto;
      z-index: 2;
    }

    .mosaic-layer.is-inactive {
      opacity: 0;
      transform: translate3d(0, -10px, 0);
      pointer-events: none;
      z-index: 1;
    }

    @media (prefers-reduced-motion: reduce) {
      .mosaic-layer {
        transition: opacity 160ms linear;
        transform: none !important;
      }
    }
  `],
  template: `
    <div class="relative w-full max-w-xl h-full flex flex-col justify-center items-center pt-16 pb-8 px-4 sm:px-6 select-none">
      <div class="mosaic-viewport">

        <!-- SECTOR 0: HOY (PREVIEW REAL DE TODAY-VIEW) -->
        <div
          class="mosaic-layer"
          [class.is-active]="active === 0"
          [class.is-inactive]="active !== 0"
          [attr.aria-hidden]="active !== 0"
        >
          <div class="w-full space-y-3">
            <div class="flex items-center justify-between px-1">
              <div>
                <div class="text-xs font-black uppercase tracking-widest text-[var(--utopik-onyx)]">
                  Hoy
                </div>
                <div class="text-[11px] text-[#42434a] font-semibold">
                  Resumen académico del día
                </div>
              </div>
              <span class="px-2.5 py-1 rounded-none bg-[var(--utopik-onyx)] text-[var(--utopik-platinum)] text-[11px] font-bold tabular-nums">
                {{ currentTime }}
              </span>
            </div>

            <div class="p-5 rounded-none bg-[var(--utopik-carbon-black)] text-[var(--utopik-platinum)] space-y-4">
              <div class="flex items-center justify-between pb-3 border-b border-white/10">
                <span class="inline-flex items-center gap-2 text-xs font-bold text-[var(--utopik-platinum)]">
                  <span class="w-2 h-2 circle bg-[var(--utopik-green-yellow)]"></span>
                  <span>Próxima clase</span>
                </span>
                <span class="px-2.5 py-0.5 rounded-none bg-[var(--utopik-green-yellow)] text-[var(--utopik-onyx)] text-[10px] font-black uppercase">
                  Presencial
                </span>
              </div>

              <div>
                <h4 class="text-2xl font-extrabold tracking-tight leading-tight text-[var(--utopik-platinum)]">
                  Cálculo Aplicado II
                </h4>
                <div class="flex items-center justify-between text-xs font-semibold tabular-nums text-[#b8b9bf] mt-2">
                  <span>14:30 - 16:00</span>
                  <span class="text-[var(--utopik-green-yellow)]">Comienza en 15 min</span>
                </div>
                <div class="mt-2 h-1 w-full bg-white/10 overflow-hidden">
                  <div class="h-full w-3/5 bg-[var(--utopik-green-yellow)]"></div>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-4 pt-3 border-t border-white/10">
                <div>
                  <span class="block text-[10px] uppercase font-bold tracking-wider text-[#90929a]">Ubicación</span>
                  <span class="block text-xs font-semibold text-[var(--utopik-platinum)] mt-0.5">Aula 402 · Torre A</span>
                </div>
                <div>
                  <span class="block text-[10px] uppercase font-bold tracking-wider text-[#90929a]">Docente</span>
                  <span class="block text-xs font-semibold text-[var(--utopik-platinum)] mt-0.5">Ing. Carlos Mendoza</span>
                </div>
              </div>
            </div>

            <div class="p-4 rounded-none bg-[var(--utopik-onyx)] text-[var(--utopik-platinum)] flex items-center justify-between gap-3">
              <div class="min-w-0">
                <div class="text-[10.5px] font-bold tabular-nums text-[#a6a7ad]">16:30 - 18:45 · Siguiente</div>
                <div class="text-xs font-bold text-[var(--utopik-platinum)] truncate mt-0.5">
                  Herramientas de Comunicación Efectiva
                </div>
              </div>
              <span class="px-2.5 py-1 rounded-none bg-[var(--utopik-sandy-brown)] text-[var(--utopik-onyx)] text-[10px] font-black uppercase shrink-0">
                En vivo
              </span>
            </div>

            <div class="p-3.5 rounded-none bg-[var(--utopik-green-yellow)] text-[var(--utopik-onyx)] flex items-center justify-between gap-3">
              <div class="flex items-center gap-2 min-w-0">
                <lucide-icon name="sparkles" class="w-4 h-4 shrink-0"></lucide-icon>
                <span class="text-xs font-extrabold truncate">Copiloto IA conectado a tus cursos y evaluaciones</span>
              </div>
              <span class="text-[10px] font-black uppercase tracking-wider shrink-0">Hoy</span>
            </div>
          </div>
        </div>

        <!-- SECTOR 1: HORARIO SEMANAL -->
        <div
          class="mosaic-layer"
          [class.is-active]="active === 1"
          [class.is-inactive]="active !== 1"
          [attr.aria-hidden]="active !== 1"
        >
          <app-landing-mosaic-schedule class="w-full" />
        </div>

        <!-- SECTOR 2: STUDY MATCH -->
        <div
          class="mosaic-layer"
          [class.is-active]="active === 2"
          [class.is-inactive]="active !== 2"
          [attr.aria-hidden]="active !== 2"
        >
          <app-landing-mosaic-community class="w-full" [sector]="2" />
        </div>

        <!-- SECTOR 3: MARKETPLACE -->
        <div
          class="mosaic-layer"
          [class.is-active]="active === 3"
          [class.is-inactive]="active !== 3"
          [attr.aria-hidden]="active !== 3"
        >
          <app-landing-mosaic-community class="w-full" [sector]="3" />
        </div>

      </div>
    </div>
  `,
})
export class LandingVisualMosaicComponent implements OnInit, OnDestroy {
  @Input() active = 0;

  currentTime = this.formatNow();
  private clockTimer?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    this.clockTimer = setInterval(() => {
      this.currentTime = this.formatNow();
    }, 30_000);
  }

  ngOnDestroy(): void {
    if (this.clockTimer) {
      clearInterval(this.clockTimer);
    }
  }

  private formatNow(): string {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }
}
