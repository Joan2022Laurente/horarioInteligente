import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-landing-mosaic-community',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    @if (sector === 2) {
      <div class="w-full space-y-3.5 select-none">
        <div class="flex items-center justify-between px-2">
          <div>
            <div class="text-xs font-black uppercase tracking-widest text-[var(--utopik-onyx)]">Radar de Campus</div>
            <div class="text-[11px] text-neutral-500 font-medium">Red de Estudio · Biblioteca y Áreas Comunes</div>
          </div>
          <div class="flex items-center gap-1.5 text-xs font-black text-emerald-700">
            <span class="w-2 h-2 circle bg-emerald-500 animate-ping"></span>
            Compañeros Conectados
          </div>
        </div>

        <div class="p-5 r-card bg-[var(--utopik-sandy-brown)] text-[var(--utopik-onyx)] shadow-xl shadow-sm border border-black/10 space-y-3">
          <div class="flex items-center justify-between">
            <span class="px-2.5 py-0.5 rounded-full bg-[var(--utopik-onyx)] text-[var(--utopik-sandy-brown)] text-[9px] font-black uppercase tracking-wider">
              Study Beacon Activo
            </span>
            <span class="text-xs font-black text-black/80">Biblioteca Central</span>
          </div>
          <div>
            <h4 class="text-xl font-black tracking-tight leading-tight">Grupo Repaso Cálculo Aplicado</h4>
            <p class="text-xs font-bold text-black/80 mt-0.5">Mesa de Estudio · Guía de Práctica</p>
          </div>
          
          <div class="pt-2 border-t border-black/15 flex items-center justify-between">
            <div class="flex items-center gap-2">
              <div class="flex -space-x-2">
                <span class="w-7 h-7 circle bg-[var(--utopik-onyx)] text-[var(--utopik-platinum)] font-black text-[10px] flex items-center justify-center border-2 border-[var(--utopik-sandy-brown)]">JL</span>
                <span class="w-7 h-7 circle bg-[var(--utopik-carbon-black)] text-white font-black text-[10px] flex items-center justify-center border-2 border-[var(--utopik-sandy-brown)]">MC</span>
                <span class="w-7 h-7 circle bg-[var(--utopik-green-yellow)] text-black font-black text-[10px] flex items-center justify-center border-2 border-[var(--utopik-sandy-brown)]">AR</span>
              </div>
              <span class="text-[11px] font-extrabold text-[var(--utopik-onyx)]">Grupo activo</span>
            </div>
            <button type="button" class="px-3 py-1.5 r-control-sm bg-[var(--utopik-onyx)] text-[var(--utopik-platinum)] text-[10px] font-black uppercase tracking-wider cursor-pointer border-none hover:bg-black">
              Unirme
            </button>
          </div>
        </div>

        <div class="p-4 r-panel bg-[var(--utopik-carbon-black)] text-[var(--utopik-platinum)] shadow-lg border border-black/15 flex items-center justify-between">
          <div class="space-y-1">
            <div class="flex items-center gap-2">
              <span class="w-2 h-2 circle bg-[var(--utopik-green-yellow)]"></span>
              <span class="text-xs font-bold text-white">Espacios de Estudio</span>
            </div>
            <div class="text-[11px] text-neutral-400">Mesas con conexión eléctrica para avanzar proyectos</div>
          </div>
          <span class="px-2.5 py-1 rounded-full bg-lime-400/20 text-[var(--utopik-green-yellow)] text-[9px] font-black uppercase tracking-wider">
            Disponible
          </span>
        </div>

        <div class="p-3.5 r-control-lg bg-[var(--utopik-onyx)] text-[var(--utopik-platinum)] text-xs flex items-center justify-between border border-white/10">
          <span class="text-neutral-300 font-medium text-[11px]">Enciende tu Beacon y comparte mesa de estudio.</span>
          <span class="text-[var(--utopik-sandy-brown)] font-bold text-[10px] uppercase tracking-wider underline cursor-pointer">Activar</span>
        </div>
      </div>
    } @else if (sector === 3) {
      <div class="w-full space-y-3.5 select-none">
        <div class="flex items-center justify-between px-2">
          <div>
            <div class="text-xs font-black uppercase tracking-widest text-[var(--utopik-onyx)]">Mercado Universitario</div>
            <div class="text-[11px] text-neutral-500 font-medium">Compra y venta directa entre alumnos verificados</div>
          </div>
        </div>

        <div class="p-4 r-card bg-[var(--utopik-carbon-black)] text-[var(--utopik-platinum)] border border-white/10 shadow-xl flex items-center justify-between gap-4">
          <div class="w-14 h-14 r-panel bg-[var(--utopik-onyx)] border border-white/10 flex items-center justify-center shrink-0">
            <lucide-icon name="calculator" class="w-6 h-6 text-[var(--utopik-green-yellow)]"></lucide-icon>
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2">
              <span class="text-[9px] font-black uppercase tracking-wider text-[var(--utopik-green-yellow)] bg-lime-400/20 px-2 py-0.5 rounded-full">
                Herramientas
              </span>
              <span class="text-[10px] text-neutral-400">Verificado</span>
            </div>
            <div class="text-sm font-black text-white truncate mt-0.5">Calculadora Casio fx-991LA CW</div>
            <div class="text-[11px] text-neutral-400">Excelente estado · Incluye manual</div>
          </div>
          <div class="text-right shrink-0">
            <div class="text-base font-black text-[var(--utopik-green-yellow)] font-sans font-medium">S/ 45.00</div>
            <button type="button" class="mt-1 px-3 py-1 r-control-sm bg-[var(--utopik-green-yellow)] text-[var(--utopik-onyx)] text-[10px] font-black uppercase tracking-wider cursor-pointer border-none hover:bg-[#aee642]">
              Contactar
            </button>
          </div>
        </div>

        <div class="p-4 r-card bg-[var(--utopik-onyx)] text-[var(--utopik-platinum)] border border-white/10 shadow-xl flex items-center justify-between gap-4">
          <div class="w-14 h-14 r-panel bg-[var(--utopik-carbon-black)] border border-white/10 flex items-center justify-center shrink-0">
            <lucide-icon name="book-open" class="w-6 h-6 text-[var(--utopik-sandy-brown)]"></lucide-icon>
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2">
              <span class="text-[9px] font-black uppercase tracking-wider text-[var(--utopik-sandy-brown)] bg-amber-500/20 px-2 py-0.5 rounded-full">
                Libros
              </span>
              <span class="text-[10px] text-neutral-400">Ciencias Básicas</span>
            </div>
            <div class="text-sm font-black text-white truncate mt-0.5">Física Universitaria Sears Vol. 1</div>
            <div class="text-[11px] text-neutral-400">Original · Con ejercicios resueltos</div>
          </div>
          <div class="text-right shrink-0">
            <div class="text-base font-black text-[var(--utopik-sandy-brown)] font-sans font-medium">S/ 35.00</div>
            <button type="button" class="mt-1 px-3 py-1 r-control-sm bg-[var(--utopik-sandy-brown)] text-[var(--utopik-onyx)] text-[10px] font-black uppercase tracking-wider cursor-pointer border-none hover:bg-amber-400">
              Contactar
            </button>
          </div>
        </div>

        <div class="p-4 r-card bg-[var(--utopik-sandy-brown)] text-[var(--utopik-onyx)] shadow-lg flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 circle bg-[var(--utopik-onyx)] text-[var(--utopik-sandy-brown)] font-black text-sm flex items-center justify-center">
              <lucide-icon name="graduation-cap" class="w-5 h-5 text-[var(--utopik-sandy-brown)]"></lucide-icon>
            </div>
            <div>
              <div class="text-xs font-black uppercase tracking-wider">Asesorías de Cálculo & Física</div>
              <div class="text-[11px] font-bold text-black/80">Por estudiantes con rendimiento académico destacado</div>
            </div>
          </div>
          <span class="text-sm font-black font-sans">S/ 15/hr</span>
        </div>
      </div>
    }
  `
})
export class LandingMosaicCommunityComponent {
  @Input({ required: true }) sector!: 2 | 3;
}
