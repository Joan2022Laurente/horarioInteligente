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

        <!-- SECTOR 0: HERO — MOSAICO ARTÍSTICO ASIMÉTRICO -->
        <div 
          class="col-start-1 row-start-1 w-full transition-opacity duration-300 ease-out"
          [ngClass]="active === 0 ? 'opacity-100 pointer-events-auto z-10' : 'opacity-0 pointer-events-none z-0'"
        >
          <div class="w-full grid grid-cols-12 gap-3.5">
            <div class="col-span-7 r-card bg-[var(--utopik-green-yellow)] text-[var(--utopik-onyx)] p-5 flex flex-col justify-between shadow-xl min-h-[160px] transform hover:scale-[1.02] transition-transform">
              <div class="flex items-center justify-between">
                <span class="text-[10px] font-black uppercase tracking-widest bg-[var(--utopik-onyx)] text-[var(--utopik-green-yellow)] px-2.5 py-1 rounded-full">
                  {{ currentYear }} · Periodo Oficial
                </span>
                <span class="text-xs font-sans font-bold">UTP OS</span>
              </div>
              <div>
                <div class="text-3xl font-black tracking-tighter leading-none">153</div>
                <div class="text-xs font-extrabold uppercase tracking-wide mt-1">Sesiones de Horario Oficial</div>
              </div>
              <div class="text-[10px] font-bold tracking-wider uppercase opacity-80">
                Sincronización Inmediata
              </div>
            </div>

            <div class="col-span-5 r-card bg-[var(--utopik-carbon-black)] text-[var(--utopik-platinum)] p-5 flex flex-col justify-between shadow-xl min-h-[160px] border border-black/10 transform hover:scale-[1.02] transition-transform">
              <div class="flex items-center justify-between">
                <span class="text-[9px] font-black uppercase tracking-widest text-neutral-400">En Vivo</span>
                <span class="w-2 h-2 circle bg-[var(--utopik-green-yellow)] animate-ping"></span>
              </div>
              <div class="my-2">
                <div class="text-3xl font-black font-sans tracking-tight text-[var(--utopik-platinum)]">{{ currentTime }}</div>
                <div class="text-[10px] text-neutral-400 font-medium">Campus Central</div>
              </div>
              <div class="text-[9px] font-bold uppercase tracking-wider text-[var(--utopik-green-yellow)]">
                Turno Activo
              </div>
            </div>

            <div class="col-span-5 r-card bg-[var(--utopik-sandy-brown)] text-[var(--utopik-onyx)] p-5 flex flex-col justify-between shadow-xl min-h-[160px] transform hover:scale-[1.02] transition-transform">
              <div class="flex items-center justify-between">
                <span class="text-[9px] font-black uppercase tracking-widest bg-[var(--utopik-onyx)] text-[var(--utopik-sandy-brown)] px-2 py-0.5 rounded-full">
                  Radar
                </span>
                <div class="flex -space-x-1.5">
                  <span class="w-4 h-4 circle bg-[var(--utopik-onyx)] text-[var(--utopik-sandy-brown)] text-[8px] font-black flex items-center justify-center">J</span>
                  <span class="w-4 h-4 circle bg-white text-black text-[8px] font-black flex items-center justify-center">M</span>
                  <span class="w-4 h-4 circle bg-[var(--utopik-green-yellow)] text-black text-[8px] font-black flex items-center justify-center">+8</span>
                </div>
              </div>
              <div>
                <div class="text-base font-black leading-tight">Biblioteca Central</div>
                <div class="text-[10px] font-bold mt-0.5 text-black/80">Compañeros Estudiando</div>
              </div>
              <div class="text-[9px] font-black uppercase tracking-wider text-black/70">
                Beacons Activos
              </div>
            </div>

            <div class="col-span-7 r-card bg-[var(--utopik-onyx)] text-[var(--utopik-platinum)] p-5 flex flex-col justify-between shadow-xl min-h-[160px] border border-white/5 transform hover:scale-[1.02] transition-transform">
              <div class="flex items-center justify-between">
                <span class="text-[9px] font-black uppercase tracking-widest text-[var(--utopik-green-yellow)]">Market & AI</span>
                <span class="px-2 py-0.5 rounded-full bg-lime-400/20 text-[var(--utopik-green-yellow)] text-[9px] font-black">
                  Comunidad
                </span>
              </div>
              <div class="my-2">
                <div class="text-sm font-bold text-[var(--utopik-platinum)]">Calculadora TI-Nspire CX</div>
                <div class="text-xs text-[var(--utopik-green-yellow)] font-sans font-black mt-0.5">S/ 450.00 · Entrega en Aula</div>
              </div>
              <div class="flex items-center justify-between text-[10px] text-neutral-400 font-medium">
                <span>Entre Estudiantes</span>
                <span class="text-[var(--utopik-platinum)] font-bold">100% Seguro</span>
              </div>
            </div>
          </div>
        </div>

        <!-- SECTOR 1: CLASES & HORARIO -->
        <div 
          class="col-start-1 row-start-1 w-full transition-opacity duration-300 ease-out"
          [ngClass]="active === 1 ? 'opacity-100 pointer-events-auto z-10' : 'opacity-0 pointer-events-none z-0'"
        >
          <app-landing-mosaic-schedule />
        </div>

        <!-- SECTOR 2: CAMPUS & NETWORKING -->
        <div 
          class="col-start-1 row-start-1 w-full transition-opacity duration-300 ease-out"
          [ngClass]="active === 2 ? 'opacity-100 pointer-events-auto z-10' : 'opacity-0 pointer-events-none z-0'"
        >
          <app-landing-mosaic-community [sector]="2" />
        </div>

        <!-- SECTOR 3: MARKETPLACE -->
        <div 
          class="col-start-1 row-start-1 w-full transition-opacity duration-300 ease-out"
          [ngClass]="active === 3 ? 'opacity-100 pointer-events-auto z-10' : 'opacity-0 pointer-events-none z-0'"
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
