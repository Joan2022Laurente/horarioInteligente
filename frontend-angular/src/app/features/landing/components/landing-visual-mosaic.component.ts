import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { LandingMosaicScheduleComponent } from './landing-mosaic-schedule.component';
import { LandingMosaicCommunityComponent } from './landing-mosaic-community.component';

@Component({
  selector: 'app-landing-visual-mosaic',
  standalone: true,
  imports: [
    CommonModule,
    LucideAngularModule,
    LandingMosaicScheduleComponent,
    LandingMosaicCommunityComponent
  ],
  template: `
    <div class="relative w-full max-w-xl h-full flex flex-col justify-center items-center pt-20 pb-8 px-4 sm:px-6 select-none">
      <div class="w-full grid grid-cols-1 grid-rows-1 items-center justify-items-center">

        <!-- SECTOR 0: HERO — MOSAICO DE ESTUDIO (0px, SIN BORDES, GPU-ONLY) -->
        <div 
          class="col-start-1 row-start-1 w-full landing-mosaic-layer"
          [class.is-active]="active === 0"
          [class.is-inactive]="active !== 0"
        >
          <div class="w-full grid grid-cols-12 gap-3">
            <div class="col-span-7 rounded-none bg-[var(--utopik-green-yellow)] text-[var(--utopik-onyx)] p-5 flex flex-col justify-between min-h-[164px] transition-transform duration-200 hover:-translate-y-0.5">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[10px] font-black uppercase tracking-widest bg-[var(--utopik-onyx)] text-[var(--utopik-green-yellow)] px-2.5 py-1 rounded-none tabular-nums">
                  {{ currentYear }} · Periodo Oficial
                </span>
                <span class="text-xs font-sans font-extrabold tracking-tight">UTP OS</span>
              </div>
              <div>
                <div class="text-3xl font-black tracking-tighter leading-none tabular-nums">153</div>
                <div class="text-xs font-extrabold uppercase tracking-wide mt-1">Sesiones de Horario Oficial</div>
              </div>
              <div class="text-[10px] font-bold tracking-wider uppercase text-[#1e2019]">
                Sincronización Inmediata
              </div>
            </div>

            <div class="col-span-5 rounded-none bg-[var(--utopik-carbon-black)] text-[var(--utopik-platinum)] p-5 flex flex-col justify-between min-h-[164px] transition-transform duration-200 hover:-translate-y-0.5">
              <div class="flex items-center justify-between">
                <span class="text-[10px] font-black uppercase tracking-widest text-[#b8b9bf]">En Vivo</span>
                <span class="w-2 h-2 circle bg-[var(--utopik-green-yellow)]"></span>
              </div>
              <div class="my-2">
                <div class="text-3xl font-black font-sans tabular-nums tracking-tight text-[var(--utopik-platinum)]">{{ currentTime }}</div>
                <div class="text-[11px] text-[#a6a7ad] font-medium">Campus Central</div>
              </div>
              <div class="text-[10px] font-bold uppercase tracking-wider text-[var(--utopik-green-yellow)]">
                Turno Activo
              </div>
            </div>

            <div class="col-span-5 rounded-none bg-[var(--utopik-sandy-brown)] text-[var(--utopik-onyx)] p-5 flex flex-col justify-between min-h-[164px] transition-transform duration-200 hover:-translate-y-0.5">
              <div class="flex items-center justify-between">
                <span class="text-[10px] font-black uppercase tracking-widest bg-[var(--utopik-onyx)] text-[var(--utopik-sandy-brown)] px-2 py-0.5 rounded-none">
                  Radar
                </span>
                <div class="flex -space-x-1.5">
                  <span class="w-5 h-5 circle bg-[var(--utopik-onyx)] text-[var(--utopik-sandy-brown)] text-[9px] font-black flex items-center justify-center">J</span>
                  <span class="w-5 h-5 circle bg-[var(--utopik-platinum)] text-[var(--utopik-onyx)] text-[9px] font-black flex items-center justify-center">M</span>
                  <span class="w-5 h-5 circle bg-[var(--utopik-green-yellow)] text-[var(--utopik-onyx)] text-[9px] font-black flex items-center justify-center tabular-nums">+8</span>
                </div>
              </div>
              <div>
                <div class="text-base font-black leading-tight">Biblioteca Central</div>
                <div class="text-[11px] font-bold mt-0.5 text-[#1e2019]">Compañeros Estudiando</div>
              </div>
              <div class="text-[10px] font-black uppercase tracking-wider text-[#1e2019]">
                Beacons Activos
              </div>
            </div>

            <div class="col-span-7 rounded-none bg-[var(--utopik-onyx)] text-[var(--utopik-platinum)] p-5 flex flex-col justify-between min-h-[164px] transition-transform duration-200 hover:-translate-y-0.5">
              <div class="flex items-center justify-between">
                <span class="text-[10px] font-black uppercase tracking-widest text-[var(--utopik-green-yellow)]">Market & AI</span>
                <span class="px-2 py-0.5 rounded-none bg-[var(--utopik-carbon-black)] text-[var(--utopik-green-yellow)] text-[10px] font-black">
                  Comunidad
                </span>
              </div>
              <div class="my-2">
                <div class="text-sm font-bold text-[var(--utopik-platinum)]">Calculadora TI-Nspire CX</div>
                <div class="text-xs text-[var(--utopik-green-yellow)] font-sans tabular-nums font-black mt-0.5">S/ 450.00 · Entrega en Aula</div>
              </div>
              <div class="flex items-center justify-between text-[11px] text-[#a6a7ad] font-medium">
                <span>Entre Estudiantes</span>
                <span class="text-[var(--utopik-platinum)] font-bold">100% Seguro</span>
              </div>
            </div>
          </div>
        </div>

        <div 
          class="col-start-1 row-start-1 w-full landing-mosaic-layer"
          [class.is-active]="active === 1"
          [class.is-inactive]="active !== 1"
        >
          <app-landing-mosaic-schedule />
        </div>

        <div 
          class="col-start-1 row-start-1 w-full landing-mosaic-layer"
          [class.is-active]="active === 2"
          [class.is-inactive]="active !== 2"
        >
          <app-landing-mosaic-community [sector]="2" />
        </div>

        <div 
          class="col-start-1 row-start-1 w-full landing-mosaic-layer"
          [class.is-active]="active === 3"
          [class.is-inactive]="active !== 3"
        >
          <app-landing-mosaic-community [sector]="3" />
        </div>

      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
      height: 100%;
    }
  `]
})
export class LandingVisualMosaicComponent {
  @Input() active = 0;
  readonly currentYear = new Date().getFullYear();
  readonly currentTime = new Intl.DateTimeFormat('es-PE', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
}
