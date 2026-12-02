import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-landing-mosaic-community',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    @if (sector === 2) {
      <div class="w-full space-y-3 select-none">
        <div class="flex items-center justify-between px-1">
          <div>
            <div class="text-xs font-black uppercase tracking-widest text-[var(--utopik-onyx)]">Radar de Campus</div>
            <div class="text-[11px] text-[#42434a] font-semibold">Red de Estudio · Biblioteca y Áreas Comunes</div>
          </div>
          <div class="flex items-center gap-1.5 text-[11px] font-black text-[var(--utopik-onyx)] bg-[var(--utopik-green-yellow)] px-2.5 py-1 rounded-none">
            <span class="w-1.5 h-1.5 circle bg-[var(--utopik-onyx)]"></span>
            <span>Conectados</span>
          </div>
        </div>

        <div class="p-5 rounded-none bg-[var(--utopik-sandy-brown)] text-[var(--utopik-onyx)] space-y-3">
          <div class="flex items-center justify-between">
            <span class="px-2.5 py-0.5 rounded-none bg-[var(--utopik-onyx)] text-[var(--utopik-sandy-brown)] text-[10px] font-black uppercase tracking-wider">
              Study Beacon Activo
            </span>
            <span class="text-xs font-black text-[#1e2019]">Biblioteca Central</span>
          </div>
          <div>
            <h4 class="text-xl font-black tracking-tight leading-tight">Grupo Repaso Cálculo Aplicado</h4>
            <p class="text-xs font-bold text-[#1e2019] mt-0.5">Mesa de Estudio · Guía de Práctica</p>
          </div>
          
          <div class="pt-2 border-t border-black/15 flex items-center justify-between">
            <div class="flex items-center gap-2">
              <div class="flex -space-x-2">
                <span class="w-7 h-7 circle bg-[var(--utopik-onyx)] text-[var(--utopik-platinum)] font-black text-[10px] flex items-center justify-center border-2 border-[var(--utopik-sandy-brown)]">JL</span>
                <span class="w-7 h-7 circle bg-[var(--utopik-carbon-black)] text-[var(--utopik-platinum)] font-black text-[10px] flex items-center justify-center border-2 border-[var(--utopik-sandy-brown)]">MC</span>
                <span class="w-7 h-7 circle bg-[var(--utopik-green-yellow)] text-[var(--utopik-onyx)] font-black text-[10px] flex items-center justify-center border-2 border-[var(--utopik-sandy-brown)]">AR</span>
              </div>
              <span class="text-[11px] font-extrabold text-[var(--utopik-onyx)]">Grupo activo</span>
            </div>
            <button type="button" class="px-3.5 py-1.5 rounded-none bg-[var(--utopik-onyx)] text-[var(--utopik-platinum)] text-[10px] font-black uppercase tracking-wider cursor-pointer border-none hover:bg-[#19191e] active:scale-[0.98] transition">
              Unirme
            </button>
          </div>
        </div>

        <div class="p-4 rounded-none bg-[var(--utopik-carbon-black)] text-[var(--utopik-platinum)] flex items-center justify-between">
          <div class="space-y-1">
            <div class="flex items-center gap-2">
              <span class="w-2 h-2 circle bg-[var(--utopik-green-yellow)]"></span>
              <span class="text-xs font-bold text-[var(--utopik-platinum)]">Espacios de Estudio</span>
            </div>
            <div class="text-[11px] text-[#a6a7ad]">Mesas con conexión eléctrica para avanzar proyectos</div>
          </div>
          <span class="px-2.5 py-1 rounded-none bg-[var(--utopik-green-yellow)]/15 text-[var(--utopik-green-yellow)] text-[10px] font-black uppercase tracking-wider">
            Disponible
          </span>
        </div>

        <div class="p-3.5 rounded-none bg-[var(--utopik-onyx)] text-[var(--utopik-platinum)] text-xs flex items-center justify-between">
          <span class="text-[#b8b9bf] font-medium text-[11px]">Enciende tu Beacon y comparte mesa de estudio.</span>
          <span class="text-[var(--utopik-sandy-brown)] font-bold text-[10px] uppercase tracking-wider underline cursor-pointer">Activar</span>
        </div>
      </div>
    } @else if (sector === 3) {
      <div class="w-full space-y-3 select-none">
        <div class="flex items-center justify-between px-1">
          <div>
            <div class="text-xs font-black uppercase tracking-widest text-[var(--utopik-onyx)]">Mercado Universitario</div>
            <div class="text-[11px] text-[#42434a] font-semibold">Compra y venta directa entre alumnos verificados</div>
          </div>
        </div>

        <div class="p-4 rounded-none bg-[var(--utopik-carbon-black)] text-[var(--utopik-platinum)] flex items-center justify-between gap-4">
          <div class="w-14 h-14 rounded-none bg-[var(--utopik-onyx)] flex items-center justify-center shrink-0">
            <lucide-icon name="calculator" class="w-6 h-6 text-[var(--utopik-green-yellow)]"></lucide-icon>
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2">
              <span class="text-[10px] font-black uppercase tracking-wider text-[var(--utopik-green-yellow)] bg-[var(--utopik-green-yellow)]/15 px-2 py-0.5 rounded-none">
                Herramientas
              </span>
              <span class="text-[10px] text-[#a6a7ad]">Verificado</span>
            </div>
            <div class="text-sm font-black text-[var(--utopik-platinum)] truncate mt-0.5">Calculadora Casio fx-991LA CW</div>
            <div class="text-[11px] text-[#a6a7ad]">Excelente estado · Incluye manual</div>
          </div>
          <div class="text-right shrink-0">
            <div class="text-base font-black text-[var(--utopik-green-yellow)] font-sans tabular-nums">S/ 45.00</div>
            <button type="button" class="mt-1 px-3 py-1 rounded-none bg-[var(--utopik-green-yellow)] text-[var(--utopik-onyx)] text-[10px] font-black uppercase tracking-wider cursor-pointer border-none hover:bg-[var(--accent-lime-hover)] active:scale-[0.98] transition">
              Contactar
            </button>
          </div>
        </div>

        <div class="p-4 rounded-none bg-[var(--utopik-onyx)] text-[var(--utopik-platinum)] flex items-center justify-between gap-4">
          <div class="w-14 h-14 rounded-none bg-[var(--surface-card)] flex items-center justify-center shrink-0">
            <lucide-icon name="book-open" class="w-6 h-6 text-[var(--utopik-sandy-brown)]"></lucide-icon>
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2">
              <span class="text-[10px] font-black uppercase tracking-wider text-[var(--utopik-sandy-brown)] bg-[var(--utopik-sandy-brown)]/15 px-2 py-0.5 rounded-none">
                Libros
              </span>
              <span class="text-[10px] text-[#a6a7ad]">Ciencias Básicas</span>
            </div>
            <div class="text-sm font-black text-[var(--utopik-platinum)] truncate mt-0.5">Física Universitaria Sears Vol. 1</div>
            <div class="text-[11px] text-[#a6a7ad]">Original · Con ejercicios resueltos</div>
          </div>
          <div class="text-right shrink-0">
            <div class="text-base font-black text-[var(--utopik-sandy-brown)] font-sans tabular-nums">S/ 35.00</div>
            <button type="button" class="mt-1 px-3 py-1 rounded-none bg-[var(--utopik-sandy-brown)] text-[var(--utopik-onyx)] text-[10px] font-black uppercase tracking-wider cursor-pointer border-none hover:bg-[var(--accent-orange-hover)] active:scale-[0.98] transition">
              Contactar
            </button>
          </div>
        </div>

        <div class="p-4 rounded-none bg-[var(--utopik-sandy-brown)] text-[var(--utopik-onyx)] flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 circle bg-[var(--utopik-onyx)] text-[var(--utopik-sandy-brown)] font-black text-sm flex items-center justify-center shrink-0">
              <lucide-icon name="graduation-cap" class="w-5 h-5 text-[var(--utopik-sandy-brown)]"></lucide-icon>
            </div>
            <div>
              <div class="text-xs font-black uppercase tracking-wider">Asesorías de Cálculo & Física</div>
              <div class="text-[11px] font-bold text-[#1e2019]">Por estudiantes con rendimiento académico destacado</div>
            </div>
          </div>
          <span class="text-sm font-black font-sans tabular-nums shrink-0">S/ 15/hr</span>
        </div>
      </div>
    }
  `
})
export class LandingMosaicCommunityComponent {
  @Input({ required: true }) sector!: 2 | 3;
}
