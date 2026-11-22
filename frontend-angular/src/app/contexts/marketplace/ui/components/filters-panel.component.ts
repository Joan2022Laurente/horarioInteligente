import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { ListingFilter } from '../../domain/entities/listing.entity';

export interface CampusTrend {
  readonly tag: string;
  readonly category: string;
  readonly volume: string;
}

const DEFAULT_CAMPUS_TRENDS: readonly CampusTrend[] = [
  { tag: 'BrowniesTorreA', category: 'Snacks & Postres', volume: '148 pedidos' },
  { tag: 'MouseGamer', category: 'Tecnología', volume: '92 búsquedas' },
  { tag: 'HoodiesUTP', category: 'Ropa / Thrift', volume: '67 consultas' },
  { tag: 'SpringBoot3', category: 'Tutorías', volume: '54 asesorías' },
  { tag: 'USBKingston', category: 'Hardware', volume: '41 unidades' },
];

/** Componente desacoplado de filtros y tendencias del campus para Marketplace. */
@Component({
  selector: 'app-marketplace-filters-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- ========================================================================= -->
    <!-- MOBILE TOP BAR (< md screens)                                            -->
    <!-- ========================================================================= -->
    <div class="md:hidden space-y-3 mb-4 text-left">
      <!-- Search Input + Mobile Filter Button -->
      <div class="flex items-center gap-2">
        <div class="flex items-center gap-2.5 flex-1 bg-[#14151a] border border-white/[0.08] focus-within:border-[var(--accent-lime)] r-control-md px-3.5 py-2 transition">
          <lucide-icon name="search" class="h-4 w-4 text-neutral-400 shrink-0"></lucide-icon>
          <input
            type="text"
            [value]="filter().query"
            (input)="onSearchInput($event)"
            placeholder="Buscar productos, snacks o tutorías..."
            class="w-full bg-transparent text-xs text-white placeholder:text-neutral-500 outline-none border-none p-0"
          />
        </div>

        <button
          type="button"
          (click)="isMobileDrawerOpen.set(true)"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 r-control-md bg-[#14151a] border border-white/[0.08] text-xs font-bold text-white transition cursor-pointer shrink-0"
        >
          <lucide-icon name="sliders-horizontal" class="h-3.5 w-3.5 text-neutral-400"></lucide-icon>
          <span>Filtros</span>
          @if (hasActiveFilters) {
            <span class="h-1.5 w-1.5 circle bg-[var(--accent-lime)]"></span>
          }
        </button>
      </div>

      <!-- Quick Category Chips Scroll -->
      <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 text-xs">
        @for (cat of categories(); track cat.id) {
          <button
            type="button"
            (click)="onCategorySelect(cat.id)"
            class="px-3.5 py-1.5 r-control-sm font-bold border-none cursor-pointer transition shrink-0 flex items-center gap-1.5 text-xs"
            [ngClass]="filter().category === cat.id 
              ? 'bg-[var(--accent-lime)] text-black' 
              : 'bg-[#14151a] text-neutral-400 hover:text-white border border-white/[0.08]'"
          >
            <span>{{ cat.label }}</span>
          </button>
        }
      </div>
    </div>

    <!-- ========================================================================= -->
    <!-- DESKTOP FIXED RIGHT SIDEBAR (Modern Elevated Sidebar)                     -->
    <!-- ========================================================================= -->
    <div class="hidden md:block space-y-4 text-left w-full select-none pb-8">
      
      <!-- 1. Sticky Search Box -->
      <div class="sticky top-0 z-10 bg-[#0c0d10]/95 backdrop-blur-md pb-2 pt-0.5">
        <div class="flex items-center gap-2.5 bg-[#14151a] border border-white/[0.08] focus-within:border-[var(--accent-lime)] focus-within:bg-[#181920] r-control-md px-3.5 py-2 transition">
          <lucide-icon name="search" class="h-4 w-4 text-neutral-400 shrink-0"></lucide-icon>
          <input
            type="text"
            [value]="filter().query"
            (input)="onSearchInput($event)"
            placeholder="Buscar en el campus..."
            class="w-full bg-transparent text-xs text-white placeholder:text-neutral-500 outline-none border-none p-0"
          />
        </div>
      </div>

      <!-- 2. Trending Topics on Campus Marketplace (With Rank & Pulse) -->
      <div class="r-card bg-[#0c0d10] border border-white/[0.08] overflow-hidden shadow-lg">
        <div class="p-3.5 pb-2.5 flex items-center justify-between border-b border-white/[0.06]">
          <div class="flex items-center gap-2">
            <span class="h-2 w-2 circle bg-[var(--accent-lime)] animate-pulse"></span>
            <h4 class="text-xs font-black uppercase tracking-wider text-white">Tendencias en el Campus</h4>
          </div>
        </div>

        <div class="divide-y divide-white/[0.06]">
          @for (trend of trends; track trend.tag; let idx = $index) {
            <div 
              (click)="onTagClick(trend.tag)"
              class="p-2.5 hover:bg-white/[0.03] transition cursor-pointer flex items-center justify-between group"
            >
              <div class="min-w-0 flex items-center gap-2">
                <span class="text-[9px] font-sans font-bold text-[var(--accent-lime)] shrink-0 opacity-80 group-hover:opacity-100">
                  #0{{ idx + 1 }}
                </span>
                <div class="truncate">
                  <p class="text-xs font-bold text-white group-hover:text-[var(--accent-lime)] transition-colors truncate">
                    #{{ trend.tag }}
                  </p>
                  <p class="text-[10px] text-neutral-500 mt-0.5 truncate">{{ trend.category }}</p>
                </div>
              </div>
              <div class="flex items-center gap-1 shrink-0 ml-2">
                <span class="text-[10px] text-neutral-400 font-medium">{{ trend.volume }}</span>
                <lucide-icon name="chevron-right" class="h-3 w-3 text-neutral-600 group-hover:text-white transition-colors"></lucide-icon>
              </div>
            </div>
          }
        </div>
      </div>

      <!-- 3. Clean Categories List (Rubros & Filtros) -->
      <div class="r-card bg-[#0c0d10] border border-white/[0.08] p-3.5 space-y-3 shadow-lg">
        <div class="flex items-center justify-between">
          <h4 class="text-xs font-black uppercase tracking-wider text-white">Rubros & Filtros</h4>
          @if (hasActiveFilters) {
            <button
              type="button"
              (click)="reset.emit()"
              class="text-[10px] text-[var(--accent-lime)] hover:underline bg-transparent border-none cursor-pointer p-0 font-medium"
            >
              Restablecer
            </button>
          }
        </div>

        <div class="space-y-1">
          @for (cat of categories(); track cat.id) {
            <button
              type="button"
              (click)="onCategorySelect(cat.id)"
              class="w-full text-left px-2.5 py-1.5 r-control-sm text-xs transition border-none cursor-pointer flex items-center justify-between group"
              [ngClass]="filter().category === cat.id 
                ? 'bg-white/[0.08] text-white font-bold' 
                : 'text-neutral-400 hover:text-white hover:bg-white/[0.03] font-medium'"
            >
              <span>{{ cat.label }}</span>
              @if (filter().category === cat.id) {
                <span class="h-1.5 w-1.5 circle bg-[var(--accent-lime)]"></span>
              }
            </button>
          }
        </div>

        <!-- Academic Course Select -->
        <div class="pt-2 border-t border-white/[0.06] space-y-1">
          <label class="block text-[10px] font-bold uppercase tracking-wider text-neutral-400">
            Asignatura (Tutorías)
          </label>
          <div class="relative">
            <select
              [value]="filter().courseName"
              (change)="onCourseChange($event)"
              class="w-full bg-[#14151a] border border-white/[0.08] r-control-md px-3 py-2 text-xs text-white outline-none cursor-pointer appearance-none pr-8"
            >
              <option value="ALL" class="bg-[#14151a] text-white">Todas las asignaturas</option>
              @for (c of courses(); track c) {
                <option [value]="c" class="bg-[#14151a] text-white">{{ c }}</option>
              }
            </select>
            <lucide-icon name="chevron-down" class="h-3.5 w-3.5 text-neutral-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"></lucide-icon>
          </div>
        </div>

        <!-- Segmented Sort Order -->
        <div class="pt-2 border-t border-white/[0.06] space-y-1">
          <label class="block text-[10px] font-bold uppercase tracking-wider text-neutral-400">
            Ordenar por
          </label>
          <div class="grid grid-cols-3 gap-1 bg-[#14151a] nest-1 r-control-lg border border-white/[0.08] p-0.5">
            <button
              type="button"
              (click)="onSortSelect('POPULAR')"
              class="py-1.5 r-inner text-[11px] font-medium transition border-none cursor-pointer"
              [ngClass]="filter().sortBy === 'POPULAR' ? 'bg-[var(--accent-lime)] text-black font-bold' : 'bg-transparent text-neutral-400 hover:text-white'"
            >
              Popular
            </button>
            <button
              type="button"
              (click)="onSortSelect('RATING')"
              class="py-1.5 r-inner text-[11px] font-medium transition border-none cursor-pointer"
              [ngClass]="filter().sortBy === 'RATING' ? 'bg-[var(--accent-lime)] text-black font-bold' : 'bg-transparent text-neutral-400 hover:text-white'"
            >
              Valorados
            </button>
            <button
              type="button"
              (click)="onSortSelect('PRICE_LOW')"
              class="py-1.5 r-inner text-[11px] font-medium transition border-none cursor-pointer"
              [ngClass]="filter().sortBy === 'PRICE_LOW' || filter().sortBy === 'PRICE_ASC' ? 'bg-[var(--accent-lime)] text-black font-bold' : 'bg-transparent text-neutral-400 hover:text-white'"
            >
              Precio
            </button>
          </div>
        </div>
      </div>

      <!-- 4. Direct Trust Card -->
      <div class="r-card bg-gradient-to-b from-[#14151b] to-[#0e0f13] border border-white/[0.08] p-4 space-y-2 shadow-lg">
        <div class="flex items-center gap-2 text-white">
          <lucide-icon name="shield-check" class="h-4 w-4 text-[var(--accent-lime)] shrink-0"></lucide-icon>
          <h5 class="text-xs font-bold tracking-tight">Trato Directo en Campus</h5>
        </div>
        <p class="text-[11px] leading-relaxed text-neutral-400">
          Solo estudiantes UTP verificados. Entregas en pabellones, biblioteca o cafetería sin intermediarios.
        </p>
      </div>

    </div>

    <!-- ========================================================================= -->
    <!-- MOBILE FILTER DRAWER MODAL                                                -->
    <!-- ========================================================================= -->
    @if (isMobileDrawerOpen()) {
      <div 
        class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-sm md:hidden"
        (click)="isMobileDrawerOpen.set(false)"
      >
        <div 
          class="relative w-full max-w-lg bg-[#0e0f13] border border-white/[0.08] r-card rounded-b-none sm:rounded-b-2xl p-5 space-y-4 max-h-[85vh] overflow-y-auto shadow-2xl text-left"
          (click)="$event.stopPropagation()"
        >
          <div class="flex items-center justify-between pb-3 border-b border-white/[0.08]">
            <h3 class="text-sm font-bold text-white flex items-center gap-2">
              <lucide-icon name="sliders-horizontal" class="h-4 w-4 text-[var(--accent-lime)]"></lucide-icon>
              <span>Filtros del Marketplace</span>
            </h3>
            <button 
              type="button"
              (click)="isMobileDrawerOpen.set(false)" 
              class="h-7 w-7 r-control-sm bg-white/5 flex items-center justify-center text-neutral-400 hover:text-white border-none cursor-pointer"
            >
              <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
            </button>
          </div>

          <!-- Category Selection -->
          <div class="space-y-1">
            <label class="block text-xs font-medium text-neutral-300">Rubro</label>
            <select
              [value]="filter().category"
              (change)="onCategorySelect(selectValue($event))"
              class="w-full bg-[#14151a] border border-white/[0.08] r-control-md px-3 py-2 text-xs text-white outline-none"
            >
              @for (cat of categories(); track cat.id) {
                <option [value]="cat.id">{{ cat.label }}</option>
              }
            </select>
          </div>

          <!-- Course Selection -->
          <div class="space-y-1">
            <label class="block text-xs font-medium text-neutral-300">Asignatura (Tutorías)</label>
            <select
              [value]="filter().courseName"
              (change)="onCourseChange($event)"
              class="w-full bg-[#14151a] border border-white/[0.08] r-control-md px-3 py-2 text-xs text-white outline-none"
            >
              <option value="ALL">Todas las asignaturas</option>
              @for (c of courses(); track c) {
                <option [value]="c">{{ c }}</option>
              }
            </select>
          </div>

          <!-- Sort Order -->
          <div class="space-y-1">
            <label class="block text-xs font-medium text-neutral-300">Ordenar por</label>
            <div class="grid grid-cols-3 gap-1 bg-[#14151a] nest-1 r-control-lg border border-white/[0.08] p-0.5">
              <button
                type="button"
                (click)="onSortSelect('POPULAR')"
                class="py-1.5 r-inner text-xs font-medium transition border-none cursor-pointer"
                [ngClass]="filter().sortBy === 'POPULAR' ? 'bg-[var(--accent-lime)] text-black font-bold' : 'bg-transparent text-neutral-400'"
              >
                Popular
              </button>
              <button
                type="button"
                (click)="onSortSelect('RATING')"
                class="py-1.5 r-inner text-xs font-medium transition border-none cursor-pointer"
                [ngClass]="filter().sortBy === 'RATING' ? 'bg-[var(--accent-lime)] text-black font-bold' : 'bg-transparent text-neutral-400'"
              >
                Valorados
              </button>
              <button
                type="button"
                (click)="onSortSelect('PRICE_LOW')"
                class="py-1.5 r-inner text-xs font-medium transition border-none cursor-pointer"
                [ngClass]="filter().sortBy === 'PRICE_LOW' || filter().sortBy === 'PRICE_ASC' ? 'bg-[var(--accent-lime)] text-black font-bold' : 'bg-transparent text-neutral-400'"
              >
                Precio
              </button>
            </div>
          </div>

          <!-- Actions -->
          <div class="flex items-center justify-between pt-3 border-t border-white/[0.08]">
            <button
              type="button"
              (click)="reset.emit()"
              class="text-xs text-neutral-400 hover:text-white bg-transparent border-none cursor-pointer"
            >
              Restablecer
            </button>
            <button
              type="button"
              (click)="isMobileDrawerOpen.set(false)"
              class="px-4 py-2 r-control-md bg-[var(--accent-lime)] text-black font-bold text-xs transition border-none cursor-pointer"
            >
              Aplicar
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class FiltersPanelComponent {
  readonly filter = input.required<ListingFilter>();
  readonly categories = input.required<readonly { id: string; label: string }[]>();
  readonly courses = input.required<readonly string[]>();
  readonly change = output<Partial<ListingFilter>>();
  readonly reset = output<void>();

  readonly trends = DEFAULT_CAMPUS_TRENDS;
  readonly isMobileDrawerOpen = signal(false);

  get hasActiveFilters(): boolean {
    const f = this.filter();
    return (
      f.category !== 'ALL' ||
      f.courseName !== 'ALL' ||
      !!f.query.trim() ||
      f.sortBy !== 'POPULAR'
    );
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.change.emit({ query: value });
  }

  onCategorySelect(category: string): void {
    this.change.emit({ category });
  }

  onCourseChange(event: Event): void {
    const courseName = (event.target as HTMLSelectElement).value;
    this.change.emit({ courseName });
  }

  onSortSelect(sortBy: ListingFilter['sortBy']): void {
    this.change.emit({ sortBy });
  }

  onTagClick(tag: string): void {
    this.change.emit({ query: tag });
  }

  selectValue(event: Event): string {
    return (event.target as HTMLSelectElement).value;
  }
}
