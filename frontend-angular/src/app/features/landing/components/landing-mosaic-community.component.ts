import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';

/** Preview de escritorio de Study Match (sector 2) y Marketplace (sector 3). */
@Component({
  selector: 'app-landing-mosaic-community',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    @if (sector === 2) {
      <div class="w-full space-y-3 select-none">
        <div class="flex items-center justify-between px-1">
          <div>
            <div class="text-xs font-black uppercase tracking-widest text-[var(--utopik-onyx)]">
              Study Match
            </div>
            <div class="text-[11px] text-[#42434a] font-semibold">
              Compañeros compatibles por curso y horario libre
            </div>
          </div>
          <span class="px-2.5 py-1 rounded-none bg-[var(--utopik-onyx)] text-[var(--utopik-green-yellow)] text-[10px] font-extrabold uppercase tracking-wider">
            Campus UTP
          </span>
        </div>

        <article class="p-5 rounded-none bg-[var(--utopik-onyx)] text-[var(--utopik-platinum)] space-y-4">
          <div class="flex items-center justify-between gap-2">
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-none bg-[var(--utopik-carbon-black)] text-[var(--utopik-green-yellow)] text-[11px] font-bold tabular-nums">
              <lucide-icon name="zap" class="w-3.5 h-3.5"></lucide-icon>
              <span>94% Match</span>
            </span>
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-none bg-[#17181d] text-[#b8b9bf] text-[11px] font-medium">
              <lucide-icon name="map-pin" class="w-3 h-3 text-[var(--utopik-green-yellow)]"></lucide-icon>
              <span>Lima Centro</span>
            </span>
          </div>

          <div class="flex items-center gap-4">
            <div class="w-16 h-16 circle bg-[var(--utopik-carbon-black)] text-[var(--utopik-green-yellow)] font-extrabold text-xl flex items-center justify-center shrink-0">
              LP
            </div>
            <div class="min-w-0 flex-1">
              <h4 class="text-xl font-extrabold tracking-tight text-[var(--utopik-platinum)] leading-tight truncate">
                Lucía Paredes
              </h4>
              <p class="text-xs text-[#a6a7ad] mt-1">
                Ing. de Sistemas · <span class="text-[var(--utopik-platinum)] font-semibold">Ciclo 6</span>
              </p>
            </div>
          </div>

          <div class="bg-[var(--utopik-carbon-black)] p-4 space-y-2.5">
            <div class="flex items-start gap-2.5">
              <lucide-icon name="book-open" class="w-4 h-4 text-[var(--utopik-green-yellow)] mt-0.5 shrink-0"></lucide-icon>
              <div class="min-w-0">
                <p class="text-[10px] uppercase font-bold tracking-wider text-[#90929a]">Curso en común</p>
                <p class="text-xs font-bold text-[var(--utopik-platinum)]">Cálculo Aplicado II</p>
              </div>
            </div>
            <div class="flex items-start gap-2.5">
              <lucide-icon name="calendar" class="w-4 h-4 text-[var(--utopik-sandy-brown)] mt-0.5 shrink-0"></lucide-icon>
              <div class="min-w-0">
                <p class="text-[10px] uppercase font-bold tracking-wider text-[#90929a]">Horario libre</p>
                <p class="text-xs font-semibold text-[var(--utopik-platinum)] tabular-nums">Miércoles · 16:00 - 18:00</p>
              </div>
            </div>
          </div>

          <div class="flex flex-wrap gap-1.5">
            <span class="px-2.5 py-1 bg-[#17181d] text-[11px] font-semibold text-[var(--utopik-platinum)]">Cálculo</span>
            <span class="px-2.5 py-1 bg-[#17181d] text-[11px] font-semibold text-[var(--utopik-platinum)]">Python</span>
            <span class="px-2.5 py-1 bg-[#17181d] text-[11px] font-semibold text-[var(--utopik-platinum)]">Algoritmos</span>
          </div>
        </article>
      </div>
    } @else if (sector === 3) {
      <div class="w-full space-y-3 select-none">
        <div class="flex items-center justify-between px-1">
          <div>
            <div class="text-xs font-black uppercase tracking-widest text-[var(--utopik-onyx)]">
              Marketplace
            </div>
            <div class="text-[11px] text-[#42434a] font-semibold">
              Publicaciones directas entre estudiantes UTP
            </div>
          </div>
        </div>

        <div class="p-4 rounded-none bg-[var(--utopik-carbon-black)] text-[var(--utopik-platinum)] flex items-center justify-between gap-4 min-w-0">
          <div class="w-12 h-12 rounded-none bg-[var(--utopik-onyx)] flex items-center justify-center shrink-0">
            <lucide-icon name="calculator" class="w-5 h-5 text-[var(--utopik-green-yellow)]"></lucide-icon>
          </div>
          <div class="flex-1 min-w-0">
            <div class="text-[10px] font-bold uppercase tracking-wider text-[var(--utopik-green-yellow)]">
              Producto · Seminuevo
            </div>
            <div class="text-sm font-extrabold text-[var(--utopik-platinum)] truncate mt-0.5">
              Calculadora Casio fx-991LA CW
            </div>
            <div class="text-[11px] text-[#a6a7ad] truncate">Torre A · Entrega en campus</div>
          </div>
          <div class="text-right shrink-0">
            <div class="text-base font-extrabold text-[var(--utopik-green-yellow)] tabular-nums">S/ 45.00</div>
            <span class="inline-block mt-1 px-2.5 py-1 rounded-none bg-[var(--utopik-green-yellow)] text-[var(--utopik-onyx)] text-[10px] font-black uppercase tracking-wider">
              Ver
            </span>
          </div>
        </div>

        <div class="p-4 rounded-none bg-[var(--utopik-onyx)] text-[var(--utopik-platinum)] flex items-center justify-between gap-4 min-w-0">
          <div class="w-12 h-12 rounded-none bg-[#17181d] flex items-center justify-center shrink-0">
            <lucide-icon name="book-open" class="w-5 h-5 text-[var(--utopik-sandy-brown)]"></lucide-icon>
          </div>
          <div class="flex-1 min-w-0">
            <div class="text-[10px] font-bold uppercase tracking-wider text-[var(--utopik-sandy-brown)]">
              Libro · Original
            </div>
            <div class="text-sm font-extrabold text-[var(--utopik-platinum)] truncate mt-0.5">
              Física Universitaria Sears Vol. 1
            </div>
            <div class="text-[11px] text-[#a6a7ad] truncate">Biblioteca Central · Con ejercicios</div>
          </div>
          <div class="text-right shrink-0">
            <div class="text-base font-extrabold text-[var(--utopik-sandy-brown)] tabular-nums">S/ 35.00</div>
            <span class="inline-block mt-1 px-2.5 py-1 rounded-none bg-[var(--utopik-sandy-brown)] text-[var(--utopik-onyx)] text-[10px] font-black uppercase tracking-wider">
              Ver
            </span>
          </div>
        </div>

        <div class="p-4 rounded-none bg-[var(--utopik-sandy-brown)] text-[var(--utopik-onyx)] flex items-center justify-between gap-3 min-w-0">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 circle bg-[var(--utopik-onyx)] text-[var(--utopik-sandy-brown)] flex items-center justify-center shrink-0">
              <lucide-icon name="graduation-cap" class="w-5 h-5"></lucide-icon>
            </div>
            <div class="min-w-0">
              <div class="text-xs font-black uppercase tracking-wider truncate">Asesorías de Cálculo y Física</div>
              <div class="text-[11px] font-semibold text-[#1e2019] truncate">Tutorías 1 a 1 en campus o virtual</div>
            </div>
          </div>
          <span class="text-sm font-black tabular-nums shrink-0">S/ 15/hr</span>
        </div>
      </div>
    }
  `,
})
export class LandingMosaicCommunityComponent {
  @Input() sector: 2 | 3 = 2;
}
