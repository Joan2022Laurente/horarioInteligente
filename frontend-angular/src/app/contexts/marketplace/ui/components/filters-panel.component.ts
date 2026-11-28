import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { ListingFilter } from '../../domain/entities/listing.entity';

import { MARKETPLACE_STYLES } from '../marketplace.styles';

// Eliminados datos hardcodeados de tendencias ficticias conforme a las directivas de integridad.

/** Componente desacoplado de filtros y tendencias del campus para Marketplace. */
@Component({
  selector: 'app-marketplace-filters-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [MARKETPLACE_STYLES],
  template: `
    <!-- ========================================================================= -->
    <!-- MOBILE TOP BAR (< md screens)                                            -->
    <!-- ========================================================================= -->
    <div class="md:hidden space-y-3 mb-4 text-left">
      <!-- Search Input + Mobile Filter Button -->
      <div class="flex items-center gap-2">
        <div class="flex items-center gap-2.5 flex-1 bg-[var(--surface-input)] border border-[var(--border-subtle)] focus-within:border-[var(--accent-lime)] rounded-[var(--r-pill)] px-4 py-2 transition">
          <lucide-icon name="search" class="h-4 w-4 text-[var(--text-muted)] shrink-0"></lucide-icon>
          <input
            type="text"
            [value]="filter().query"
            (input)="onSearchInput($event)"
            placeholder="Buscar productos, snacks o tutorías..."
            class="w-full bg-transparent text-xs text-[var(--foreground)] placeholder:text-[var(--text-muted)] outline-none border-none p-0"
          />
        </div>

        <button
          type="button"
          (click)="isMobileDrawerOpen.set(true)"
          class="mkt-btn inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-xs font-bold border-none shadow-none cursor-pointer shrink-0 active:scale-[0.97] rounded-[var(--r-button)]"
        >
          <lucide-icon name="sliders-horizontal" class="h-3.5 w-3.5 text-[var(--text-muted)]"></lucide-icon>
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
            class="mkt-btn px-2.5 py-1 rounded-[var(--r-badge)] font-semibold text-[11px] border-none shadow-none cursor-pointer transition shrink-0 inline-flex items-center gap-1.5 active:scale-[0.97]"
            [ngClass]="filter().category === cat.id 
              ? 'bg-[var(--accent-lime)]/15 text-[var(--accent-lime)]' 
              : 'bg-[var(--surface-subtle)] text-[var(--text-muted)] hover:bg-[var(--surface-card-hover)] hover:text-[var(--foreground)]'"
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
      <div class="sticky top-0 z-10 bg-[var(--bg-main)] backdrop-blur-md pb-3 pt-0.5">
        <div class="flex items-center gap-2.5 bg-[var(--surface-input)] border border-[var(--border-subtle)] focus-within:border-[var(--accent-lime)] focus-within:bg-[var(--surface-card-hover)] rounded-[var(--r-pill)] px-4 py-2.5 transition">
          <lucide-icon name="search" class="h-4 w-4 text-[var(--text-muted)] shrink-0"></lucide-icon>
          <input
            type="text"
            [value]="filter().query"
            (input)="onSearchInput($event)"
            placeholder="Buscar en el campus..."
            class="w-full bg-transparent text-xs text-[var(--foreground)] placeholder:text-[var(--text-muted)] outline-none border-none p-0"
          />
        </div>
      </div>

      <!-- 2. Clean Categories List (Rubros & Filtros) -->
      <div class="r-card bg-[var(--surface-card)] border border-[var(--border-subtle)] p-4 space-y-4 shadow-none">
        <div class="flex items-center justify-between">
          <h4 class="text-xs font-bold uppercase tracking-wider text-[var(--foreground)]">Rubros & Filtros</h4>
          @if (hasActiveFilters) {
            <button
              type="button"
              (click)="reset.emit()"
              class="text-[10px] text-[var(--accent-lime)] hover:underline bg-transparent border-none cursor-pointer p-0 font-medium rounded-[var(--r-button)]"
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
              class="mkt-btn w-full text-left px-3 py-2 rounded-[var(--r-button)] text-[11px] font-semibold border-none shadow-none cursor-pointer flex items-center justify-between group active:scale-[0.97]"
              [ngClass]="filter().category === cat.id 
                ? 'bg-[var(--accent-lime)]/15 text-[var(--accent-lime)]' 
                : 'text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--foreground)] font-medium'"
            >
              <span>{{ cat.label }}</span>
              @if (filter().category === cat.id) {
                <span class="h-1.5 w-1.5 circle bg-[var(--accent-lime)]"></span>
              }
            </button>
          }
        </div>

        <!-- Academic Course Select -->
        <div class="mt-4 pt-4 border-t border-[var(--border-subtle)] space-y-2">
          <label class="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Asignatura (Tutorías)
          </label>
          <div class="relative">
            <select
              [value]="filter().courseName"
              (change)="onCourseChange($event)"
              class="w-full bg-[var(--surface-input)] border border-[var(--border-subtle)] r-control-md px-3 py-2 text-xs text-[var(--foreground)] outline-none cursor-pointer appearance-none pr-8"
            >
              <option value="ALL" class="bg-[var(--surface-input)] text-[var(--foreground)]">Todas las asignaturas</option>
              @for (c of courses(); track c) {
                <option [value]="c" class="bg-[var(--surface-input)] text-[var(--foreground)]">{{ c }}</option>
              }
            </select>
            <lucide-icon name="chevron-down" class="h-3.5 w-3.5 text-[var(--text-muted)] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"></lucide-icon>
          </div>
        </div>

        <!-- Segmented Sort Order -->
        <div class="mt-4 pt-4 border-t border-[var(--border-subtle)] space-y-2">
          <label class="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Ordenar por
          </label>
          <div class="grid grid-cols-3 gap-1 bg-[var(--surface-input)] nest-1 r-control-lg border border-[var(--border-subtle)] p-0.5">
            <button
              type="button"
              (click)="onSortSelect('POPULAR')"
              class="mkt-btn px-2 py-1.5 rounded-[var(--r-button)] text-[11px] font-medium border-none shadow-none cursor-pointer transition active:scale-[0.97]"
              [ngClass]="filter().sortBy === 'POPULAR' ? 'bg-[var(--accent-lime)]/15 text-[var(--accent-lime)] font-bold' : 'bg-transparent text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--foreground)]'"
            >
              Recientes
            </button>
            <button
              type="button"
              (click)="onSortSelect('PRICE_LOW')"
              class="mkt-btn px-2 py-1.5 rounded-[var(--r-button)] text-[11px] font-medium border-none shadow-none cursor-pointer transition active:scale-[0.97]"
              [ngClass]="filter().sortBy === 'PRICE_LOW' || filter().sortBy === 'PRICE_ASC' ? 'bg-[var(--accent-lime)]/15 text-[var(--accent-lime)] font-bold' : 'bg-transparent text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--foreground)]'"
            >
              Menor S/
            </button>
            <button
              type="button"
              (click)="onSortSelect('PRICE_HIGH')"
              class="mkt-btn px-2 py-1.5 rounded-[var(--r-button)] text-[11px] font-medium border-none shadow-none cursor-pointer transition active:scale-[0.97]"
              [ngClass]="filter().sortBy === 'PRICE_HIGH' || filter().sortBy === 'PRICE_DESC' ? 'bg-[var(--accent-lime)]/15 text-[var(--accent-lime)] font-bold' : 'bg-transparent text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--foreground)]'"
            >
              Mayor S/
            </button>
          </div>
        </div>
      </div>

      <!-- 4. Direct Trust Card -->
      <div class="r-card bg-[var(--surface-card)] border border-[var(--border-subtle)] p-4 space-y-3 shadow-none">
        <div class="flex items-center gap-2 text-[var(--foreground)]">
          <lucide-icon name="shield-check" class="h-4 w-4 text-[var(--accent-lime)] shrink-0"></lucide-icon>
          <h5 class="text-xs font-bold tracking-tight">Trato Directo en Campus</h5>
        </div>
        <p class="text-[11px] leading-relaxed text-[var(--text-muted)]">
          Solo estudiantes UTP verificados. Entregas en pabellones, biblioteca o cafetería sin intermediarios.
        </p>
      </div>

    </div>

    <!-- ========================================================================= -->
    <!-- MOBILE FILTER DRAWER MODAL                                                -->
    <!-- ========================================================================= -->
    @if (isMobileDrawerOpen()) {
      <div 
        class="mkt-backdrop fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[var(--bg-main)] backdrop-blur-sm md:hidden"
        (click)="isMobileDrawerOpen.set(false)"
      >
        <div 
          class="mkt-sheet relative w-full max-w-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] r-card rounded-b-none sm:rounded-b-[var(--r-card)] p-5 space-y-4 max-h-[85vh] overflow-y-auto shadow-none text-left"
          (click)="$event.stopPropagation()"
        >
          <div class="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
            <h3 class="text-sm font-bold tracking-tight text-[var(--foreground)] flex items-center gap-2">
              <lucide-icon name="sliders-horizontal" class="h-4 w-4 text-[var(--accent-lime)]"></lucide-icon>
              <span>Filtros del Marketplace</span>
            </h3>
            <button 
              type="button"
              (click)="isMobileDrawerOpen.set(false)" 
              class="h-7 w-7 r-control-sm bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--foreground)] border-none shadow-none cursor-pointer"
            >
              <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
            </button>
          </div>

          <!-- Category Selection -->
          <div class="space-y-1">
            <label class="block text-xs font-medium text-[var(--text-muted)]">Rubro</label>
            <select
              [value]="filter().category"
              (change)="onCategorySelect(selectValue($event))"
              class="w-full bg-[var(--surface-input)] border border-[var(--border-subtle)] r-control-md px-3 py-2 text-xs text-[var(--foreground)] outline-none"
            >
              @for (cat of categories(); track cat.id) {
                <option [value]="cat.id">{{ cat.label }}</option>
              }
            </select>
          </div>

          <!-- Course Selection -->
          <div class="space-y-1">
            <label class="block text-xs font-medium text-[var(--text-muted)]">Asignatura (Tutorías)</label>
            <select
              [value]="filter().courseName"
              (change)="onCourseChange($event)"
              class="w-full bg-[var(--surface-input)] border border-[var(--border-subtle)] r-control-md px-3 py-2 text-xs text-[var(--foreground)] outline-none"
            >
              <option value="ALL">Todas las asignaturas</option>
              @for (c of courses(); track c) {
                <option [value]="c">{{ c }}</option>
              }
            </select>
          </div>

          <!-- Sort Order -->
          <div class="space-y-1">
            <label class="block text-xs font-medium text-[var(--text-muted)]">Ordenar por</label>
            <div class="grid grid-cols-3 gap-1 bg-[var(--surface-input)] nest-1 r-control-lg border border-[var(--border-subtle)] p-0.5">
              <button
                type="button"
                (click)="onSortSelect('POPULAR')"
                class="mkt-btn px-2 py-1.5 rounded-[var(--r-button)] text-xs font-medium border-none shadow-none cursor-pointer transition active:scale-[0.97]"
                [ngClass]="filter().sortBy === 'POPULAR' ? 'bg-[var(--accent-lime)]/15 text-[var(--accent-lime)] font-bold' : 'bg-transparent text-[var(--text-muted)] hover:bg-[var(--surface-subtle)]'"
              >
                Recientes
              </button>
              <button
                type="button"
                (click)="onSortSelect('PRICE_LOW')"
                class="mkt-btn px-2 py-1.5 rounded-[var(--r-button)] text-xs font-medium border-none shadow-none cursor-pointer transition active:scale-[0.97]"
                [ngClass]="filter().sortBy === 'PRICE_LOW' || filter().sortBy === 'PRICE_ASC' ? 'bg-[var(--accent-lime)]/15 text-[var(--accent-lime)] font-bold' : 'bg-transparent text-[var(--text-muted)] hover:bg-[var(--surface-subtle)]'"
              >
                Menor S/
              </button>
              <button
                type="button"
                (click)="onSortSelect('PRICE_HIGH')"
                class="mkt-btn px-2 py-1.5 rounded-[var(--r-button)] text-xs font-medium border-none shadow-none cursor-pointer transition active:scale-[0.97]"
                [ngClass]="filter().sortBy === 'PRICE_HIGH' || filter().sortBy === 'PRICE_DESC' ? 'bg-[var(--accent-lime)]/15 text-[var(--accent-lime)] font-bold' : 'bg-transparent text-[var(--text-muted)] hover:bg-[var(--surface-subtle)]'"
              >
                Mayor S/
              </button>
            </div>
          </div>

          <!-- Actions -->
          <div class="flex items-center justify-between pt-4 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              (click)="reset.emit()"
              class="text-xs text-[var(--text-muted)] hover:text-[var(--foreground)] bg-transparent border-none cursor-pointer rounded-[var(--r-button)]"
            >
              Restablecer
            </button>
            <button
              type="button"
              (click)="isMobileDrawerOpen.set(false)"
              class="mkt-btn px-4 py-2 bg-[var(--accent-lime)] text-[var(--bg-main)] font-bold text-xs border-none shadow-none cursor-pointer transition active:scale-[0.97] rounded-[var(--r-button)]"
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

  selectValue(event: Event): string {
    return (event.target as HTMLSelectElement).value;
  }
}
