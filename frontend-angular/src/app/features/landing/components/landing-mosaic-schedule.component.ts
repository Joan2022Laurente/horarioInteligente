import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-landing-mosaic-schedule',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div class="w-full space-y-3 select-none">
      <div class="flex items-center justify-between px-1">
        <div>
          <div class="text-xs font-black uppercase tracking-widest text-[var(--utopik-onyx)]">{{ todayLabel }}</div>
          <div class="text-[11px] text-[#42434a] font-semibold">Clases programadas de tu ciclo</div>
        </div>
        <span class="px-2.5 py-1 rounded-none bg-[var(--utopik-green-yellow)] text-[var(--utopik-onyx)] font-black text-[10px] uppercase tracking-wider">
          Sincronizado
        </span>
      </div>

      <div class="grid grid-cols-6 gap-0 rounded-none bg-black/10 text-center">
        @for (d of ['L','M','M','J','V','S']; track $index) {
          <div 
            class="py-2.5 rounded-none text-xs font-black transition-colors cursor-pointer select-none"
            [ngClass]="{
              'bg-[var(--utopik-onyx)] text-[var(--utopik-platinum)]': $index === currentDayIndex,
              'text-[#323339] hover:text-[var(--utopik-onyx)] hover:bg-black/5': $index !== currentDayIndex
            }"
          >
            {{ d }}
          </div>
        }
      </div>

      <div class="p-4 rounded-none bg-black/10 flex items-center justify-between">
        <div>
          <div class="text-[10px] font-sans tabular-nums text-[#42434a] font-bold">08:00 - 10:15 · Finalizada</div>
          <div class="text-xs font-bold text-[var(--utopik-onyx)]">Sistemas Distribuidos</div>
          <div class="text-[11px] text-[#42434a] font-medium">Aula 302 · Campus</div>
        </div>
        <span class="text-[10px] font-sans font-bold text-[#323339] uppercase">
          Presencial
        </span>
      </div>

      <div class="p-5 rounded-none bg-[var(--utopik-green-yellow)] text-[var(--utopik-onyx)] space-y-3">
        <div class="flex items-center justify-between">
          <span class="px-2.5 py-0.5 rounded-none bg-[var(--utopik-onyx)] text-[var(--utopik-green-yellow)] text-[10px] font-black uppercase tracking-wider">
            Siguiente sesión
          </span>
          <span class="text-xs font-sans tabular-nums font-black">14:30 - 16:00</span>
        </div>
        <div>
          <h4 class="text-2xl font-black tracking-tight leading-none">Cálculo Aplicado II</h4>
          <p class="text-xs font-bold mt-1 text-[#1e2019]">Teoría Presencial · Aula asignada</p>
        </div>
        <div class="pt-2 border-t border-black/15 flex items-center justify-between text-xs font-extrabold">
          <div class="flex items-center gap-1.5">
            <lucide-icon name="map-pin" class="w-4 h-4 stroke-[2.5]"></lucide-icon>
            <span>Pabellón Principal</span>
          </div>
          <span class="underline cursor-pointer">Ver Ruta</span>
        </div>
      </div>

      <div class="p-4 rounded-none bg-[var(--utopik-carbon-black)] text-[var(--utopik-platinum)] flex items-center justify-between">
        <div>
          <div class="text-[10px] font-sans tabular-nums text-[var(--utopik-green-yellow)] font-bold">16:30 - 18:45 · Más Tarde</div>
          <div class="text-xs font-bold text-[var(--utopik-platinum)]">Herramientas de Comunicación Efectiva</div>
          <div class="text-[11px] text-[#a6a7ad]">Aula Virtual Zoom · Enlace directo institucional</div>
        </div>
        <span class="px-2.5 py-1 rounded-none bg-[var(--utopik-sandy-brown)] text-[var(--utopik-onyx)] text-[10px] font-black uppercase">
          Zoom
        </span>
      </div>
    </div>
  `
})
export class LandingMosaicScheduleComponent {
  readonly currentDayIndex = Math.max(0, Math.min(5, new Date().getDay() - 1));
  readonly todayLabel = new Intl.DateTimeFormat('es-PE', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
}
