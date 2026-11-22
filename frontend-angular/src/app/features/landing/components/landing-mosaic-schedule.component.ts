import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-landing-mosaic-schedule',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div class="w-full space-y-3.5 select-none">
      <div class="flex items-center justify-between px-2">
        <div>
          <div class="text-xs font-black uppercase tracking-widest text-[var(--utopik-onyx)]">{{ todayLabel }}</div>
          <div class="text-[11px] text-neutral-500 font-medium">Clases programadas de tu ciclo</div>
        </div>
        <span class="px-2.5 py-1 rounded-full bg-[var(--utopik-green-yellow)] text-[var(--utopik-onyx)] font-black text-[10px] uppercase tracking-wider shadow-sm">
          Sincronizado
        </span>
      </div>

      <div class="grid grid-cols-6 gap-2 p-2 r-panel bg-black/5 border border-black/10 text-center">
        @for (d of ['L','M','M','J','V','S']; track $index) {
          <div 
            class="py-2 r-control-lg text-xs font-black transition-all cursor-pointer select-none"
            [ngClass]="{
              'bg-[var(--utopik-green-yellow)] text-black shadow-sm font-black': $index === currentDayIndex,
              'text-neutral-700 hover:text-black hover:bg-black/5': $index !== currentDayIndex
            }"
          >
            {{ d }}
          </div>
        }
      </div>

      <div class="p-4 r-panel bg-black/5 border border-black/10 flex items-center justify-between opacity-70">
        <div>
          <div class="text-[10px] font-sans font-medium text-neutral-600 font-bold">08:00 - 10:15 · Finalizada</div>
          <div class="text-xs font-bold text-[var(--utopik-onyx)]">Sistemas Distribuidos</div>
          <div class="text-[10px] text-neutral-500">Aula 302 · Campus</div>
        </div>
        <span class="text-[10px] font-sans font-bold text-black/60 uppercase">
          Presencial
        </span>
      </div>

      <div class="p-5 r-card bg-[var(--utopik-green-yellow)] text-[var(--utopik-onyx)] shadow-2xl shadow-sm border-2 border-black/10 space-y-3 transform scale-[1.02]">
        <div class="flex items-center justify-between">
          <span class="px-2.5 py-0.5 rounded-full bg-[var(--utopik-onyx)] text-[var(--utopik-green-yellow)] text-[9px] font-black uppercase tracking-wider animate-pulse">
            Siguiente sesión
          </span>
          <span class="text-xs font-sans font-black">14:30 - 16:00</span>
        </div>
        <div>
          <h4 class="text-2xl font-black tracking-tight leading-none">Cálculo Aplicado II</h4>
          <p class="text-xs font-bold mt-1 text-black/80">Teoría Presencial · Aula asignada</p>
        </div>
        <div class="pt-2 border-t border-black/15 flex items-center justify-between text-xs font-extrabold">
          <div class="flex items-center gap-1.5">
            <lucide-icon name="map-pin" class="w-4 h-4 stroke-[2.5]"></lucide-icon>
            <span>Pabellón Principal</span>
          </div>
          <span class="underline cursor-pointer">Ver Ruta</span>
        </div>
      </div>

      <div class="p-4 r-panel bg-[var(--utopik-carbon-black)] text-[var(--utopik-platinum)] border border-black/10 flex items-center justify-between shadow-md">
        <div>
          <div class="text-[10px] font-sans font-medium text-[var(--utopik-green-yellow)] font-bold">16:30 - 18:45 · Más Tarde</div>
          <div class="text-xs font-bold text-white">Herramientas de Comunicación Efectiva</div>
          <div class="text-[10px] text-neutral-400">Aula Virtual Zoom · Enlace directo institucional</div>
        </div>
        <span class="px-2.5 py-1 rounded-full bg-[rgba(187,244,81,0.1)] text-[var(--utopik-green-yellow)] text-[9px] font-black uppercase">
          Virtual
        </span>
      </div>
    </div>
  `
})
export class LandingMosaicScheduleComponent {
  readonly currentDayIndex = Math.max(0, Math.min(5, new Date().getDay() - 1));
  readonly todayLabel = new Intl.DateTimeFormat('es-PE', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
}
