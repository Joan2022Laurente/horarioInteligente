import { ChangeDetectionStrategy, Component, HostListener, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { MARKETPLACE_PROVIDERS } from '../../marketplace.providers';
import { MarketplaceFacade } from '../../application/facades/marketplace.facade';
import { CatalogGridComponent } from '../components/catalog-grid.component';
import { FiltersPanelComponent } from '../components/filters-panel.component';
import { PublishDrawerComponent } from '../components/publish-drawer.component';
import { MARKETPLACE_STYLES } from '../marketplace.styles';

@Component({
  selector: 'app-marketplace-view',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, CatalogGridComponent, FiltersPanelComponent, PublishDrawerComponent],
  providers: MARKETPLACE_PROVIDERS,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [MARKETPLACE_STYLES],
  template: `
    <div class="w-full grid grid-cols-1 md:grid-cols-4 gap-8 items-start text-[var(--foreground)] font-sans text-left relative pb-12">

      <!-- ===================================================================== -->
      <!-- CENTER CONTINUOUS STREAM (Open Editorial Layout - 75%)                -->
      <!-- ===================================================================== -->
      <main class="w-full md:col-span-3 space-y-6">
        <!-- Top Editorial Header Bar -->
        <header class="pt-1 pb-4 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div class="space-y-1.5">
            <div class="flex items-center gap-3 flex-wrap">
              <h1 class="text-3xl sm:text-4xl font-extrabold tracking-[-0.04em] leading-none text-[var(--foreground)]">
                Marketplace
              </h1>
              @if (!facade.loading()) {
                <span
                  class="px-3 py-1 text-[11px] font-semibold text-[var(--text-muted)] bg-[var(--surface-subtle)] border-none shadow-none rounded-[var(--r-badge)]"
                >
                  {{ facade.listings().length }} {{ facade.listings().length === 1 ? 'publicación' : 'publicaciones' }}
                </span>
              }
            </div>
            <p class="text-xs sm:text-[13px] text-[var(--text-muted)]">Comercio directo y seguro entre estudiantes de campus</p>
          </div>

          <div class="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              (click)="facade.toggleOnlyMine()"
              class="mkt-btn px-4 py-2 rounded-[var(--r-button)] text-xs font-bold border-none shadow-none cursor-pointer inline-flex items-center gap-1.5 active:scale-[0.97]"
              [ngClass]="facade.onlyMine()
                ? 'bg-[var(--accent-lime)]/15 text-[var(--accent-lime)]'
                : 'bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)]'"
            >
              <lucide-icon name="user" class="h-3.5 w-3.5 text-[var(--accent-lime)]"></lucide-icon>
              <span>Mis publicaciones</span>
              @if (facade.myCount() > 0) {
                <span
                  class="px-2 py-0.5 text-[10.5px] font-bold bg-[var(--accent-lime)]/15 text-[var(--accent-lime)] border-none shadow-none rounded-[var(--r-badge)]"
                >
                  {{ facade.myCount() }}
                </span>
              }
            </button>

            <button
              type="button"
              (click)="facade.openPublish()"
              class="mkt-btn px-5 py-2 bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] text-[var(--bg-main)] font-bold text-xs border-none shadow-none cursor-pointer inline-flex items-center gap-1.5 active:scale-[0.97] rounded-[var(--r-button)]"
            >
              <lucide-icon name="plus" class="h-3.5 w-3.5"></lucide-icon>
              <span>Publicar</span>
            </button>
          </div>
        </header>

        <!-- Mobile Search & Filter Toolbar (< md screens) -->
        <div class="block md:hidden">
          <app-marketplace-filters-panel
            [filter]="facade.filter()"
            [categories]="facade.categories"
            [courses]="facade.courseNames()"
            (change)="facade.setFilter($event)"
            (reset)="facade.resetFilters()"
          />
        </div>

        <!-- Products & Services Grid Container -->
        <app-marketplace-catalog-grid
          [listings]="facade.listings()"
          [loading]="facade.loading()"
          [error]="facade.error()"
          (open)="facade.select($event)"
          (reset)="facade.resetFilters()"
          (publish)="facade.openPublish()"
          (retry)="facade.initialize()"
        />
      </main>

      <!-- ===================================================================== -->
      <!-- RIGHT STICKY SIDEBAR (Elevated Fixed Filters - 25%)                   -->
      <!-- ===================================================================== -->
      <aside class="hidden md:block md:col-span-1 sticky top-4 self-start max-h-[calc(100vh-2rem)] overflow-y-auto no-scrollbar">
        <app-marketplace-filters-panel
          [filter]="facade.filter()"
          [categories]="facade.categories"
          [courses]="facade.courseNames()"
          (change)="facade.setFilter($event)"
          (reset)="facade.resetFilters()"
        />
      </aside>
    </div>

    <!-- ===================================================================== -->
    <!-- ITEM DETAIL & CONTACT MODAL (Split 2-Column Responsive Layout)        -->
    <!-- ===================================================================== -->
    @if (facade.selected(); as item) {
      <div
        class="mkt-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[var(--bg-main)] backdrop-blur-sm"
        (click)="facade.closeDetail()"
        role="dialog"
        aria-modal="true"
      >
        <div
          class="mkt-modal relative flex flex-col md:flex-row w-full max-w-3xl bg-[var(--surface-card)] text-[var(--foreground)] shadow-none border border-[var(--border-subtle)] overflow-hidden max-h-[90vh] text-left"
          style="border-radius: var(--r-overlay)"
          (click)="$event.stopPropagation()"
        >
          <!-- Left Modal Image Frame -->
          <div class="md:w-5/12 bg-[var(--bg-main)] relative flex items-center justify-center overflow-hidden">
            <img
              [src]="item.imageUrl || item.thumbnailUrl || defaultItemImage"
              [alt]="item.title"
              class="w-full h-52 md:h-full object-cover"
            />
            <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent md:hidden"></div>

            @if (item.status && item.status !== 'AVAILABLE') {
              <span
                class="absolute top-4 left-4 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider border-none shadow-none rounded-[var(--r-badge)]"
                [ngClass]="{
                  'bg-[var(--surface-subtle)] text-[var(--text-muted)]': item.status === 'SOLD',
                  'bg-[var(--surface-subtle)] text-[var(--foreground)]': item.status === 'PAUSED',
                  'bg-[var(--accent-orange)]/10 text-[var(--accent-orange)]': item.status === 'RESERVED'
                }"
              >
                {{ item.status === 'SOLD' ? 'VENDIDO' : (item.status === 'PAUSED' ? 'PAUSADO' : 'APARTADO') }}
              </span>
            } @else if (item.isMine) {
              <span
                class="absolute top-4 left-4 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider bg-[var(--accent-lime)]/15 text-[var(--accent-lime)] border-none shadow-none rounded-[var(--r-badge)]"
              >
                Mía
              </span>
            }
          </div>

          <!-- Right Modal Details & Action Info -->
          <div class="md:w-7/12 p-5 sm:p-6 space-y-4 overflow-y-auto no-scrollbar flex flex-col justify-between">
            <div class="space-y-4">
              <!-- Header Badges & Close -->
              <div class="flex items-start justify-between gap-2">
                <div class="flex items-center gap-2 flex-wrap">
                  @if (item.condition) {
                    <span
                      class="px-2.5 py-1 text-[11px] font-semibold text-[var(--text-muted)] bg-[var(--surface-subtle)] border-none shadow-none rounded-[var(--r-badge)]"
                    >
                      {{ item.condition }}
                    </span>
                  }
                  @if (item.location && item.location !== '—') {
                    <span class="text-xs text-[var(--text-muted)] font-medium inline-flex items-center gap-1">
                      <lucide-icon name="map-pin" class="h-3 w-3 inline text-[var(--accent-lime)]"></lucide-icon>
                      {{ item.location }}
                    </span>
                  }
                </div>

                <button
                  type="button"
                  (click)="facade.closeDetail()"
                  aria-label="Cerrar detalle"
                  class="mkt-btn h-8 w-8 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--foreground)] border-none shadow-none cursor-pointer shrink-0"
                  style="border-radius: var(--r-control-md)"
                >
                  <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
                </button>
              </div>

              <!-- Title & Category -->
              <div>
                <p class="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                  {{ categoryLabel(item.category) }}
                </p>
                <h3 class="text-base sm:text-lg font-bold tracking-tight text-[var(--foreground)] leading-snug">{{ item.title }}</h3>
              </div>

              <!-- Price Row -->
              <div class="flex items-baseline gap-2">
                <span class="text-xl sm:text-2xl font-bold tracking-[-0.03em] text-[var(--accent-lime)]">{{ item.priceLabel }}</span>
                @if (item.unit && item.unit !== '/ unidad') {
                  <span class="text-xs text-[var(--text-muted)]">{{ item.unit }}</span>
                }
              </div>

              <!-- Seller Profile -->
              <div class="flex items-center gap-3 pt-4 border-t border-[var(--border-subtle)]">
                <div class="h-9 w-9 circle bg-[var(--surface-subtle)] text-[var(--foreground)] font-bold text-xs flex items-center justify-center shrink-0 border-none">
                  {{ item.sellerName.charAt(0) }}
                </div>
                <div class="min-w-0 flex-1">
                  <p class="text-xs font-bold text-[var(--foreground)] flex items-center gap-1.5 truncate">
                    <span class="truncate">{{ item.sellerName }}</span>
                    <span
                      class="px-2.5 py-1 text-[11px] font-semibold bg-[var(--accent-lime)]/10 text-[var(--accent-lime)] border-none shadow-none rounded-[var(--r-badge)] shrink-0"
                    >
                      UTP
                    </span>
                  </p>
                  <p class="text-[10px] text-[var(--text-muted)] truncate mt-0.5">
                    {{ item.sellerCareer || 'Estudiante Pregrado' }} @if (item.sellerCycleLabel) { · {{ item.sellerCycleLabel }} }
                  </p>
                </div>
              </div>

              <!-- Clean Description -->
              <div class="border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--text-muted)] leading-relaxed max-h-36 overflow-y-auto no-scrollbar">
                <p>{{ item.description || 'Sin descripción adicional especificada.' }}</p>
              </div>

              <!-- Campus Trust & Direct Channel Info -->
              <div class="border-t border-[var(--border-subtle)] pt-4 flex items-center gap-2">
                <lucide-icon name="shield-check" class="h-4 w-4 text-[var(--accent-lime)] shrink-0"></lucide-icon>
                <div class="min-w-0 flex-1">
                  <p class="text-[10px] uppercase font-bold tracking-wider text-[var(--text-muted)]">Punto de entrega en campus • Teams institucional</p>
                  <p class="text-xs text-[var(--foreground)] truncate font-mono mt-0.5">{{ facade.contactChannel() || 'Coordinación directa entre estudiantes UTP' }}</p>
                </div>
              </div>

              @if (facade.detailError()) {
                <p class="text-xs text-[var(--accent-orange)]">{{ facade.detailError() }}</p>
              }
            </div>

            <!-- Modal Action Buttons Footer -->
            <div class="pt-4 border-t border-[var(--border-subtle)] mt-4">
              @if (item.isMine) {
                <div class="flex flex-wrap gap-2">
                  @if (item.status === 'PAUSED') {
                    <button
                      type="button"
                      (click)="facade.changeStatus('AVAILABLE')"
                      class="mkt-btn flex-1 px-4 py-2 bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] text-[var(--bg-main)] text-xs font-bold border-none shadow-none cursor-pointer active:scale-[0.97] rounded-[var(--r-button)]"
                    >
                      Reactivar
                    </button>
                  } @else if (item.status !== 'SOLD') {
                    <button
                      type="button"
                      (click)="facade.changeStatus('PAUSED')"
                      class="mkt-btn flex-1 px-4 py-2 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-xs font-bold border-none shadow-none cursor-pointer active:scale-[0.97] rounded-[var(--r-button)]"
                    >
                      Pausar
                    </button>
                  }

                  @if (item.status !== 'SOLD') {
                    <button
                      type="button"
                      (click)="facade.changeStatus('SOLD')"
                      class="mkt-btn flex-1 px-4 py-2 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--text-muted)] text-xs font-bold border-none shadow-none cursor-pointer active:scale-[0.97] rounded-[var(--r-button)]"
                    >
                      Marcar Vendido
                    </button>
                  }

                  <button
                    type="button"
                    (click)="facade.removeSelected()"
                    class="mkt-btn px-4 py-2 bg-[var(--accent-orange)]/10 hover:bg-[var(--accent-orange)]/20 text-[var(--accent-orange)] text-xs font-bold border-none shadow-none cursor-pointer active:scale-[0.97] rounded-[var(--r-button)]"
                  >
                    Eliminar
                  </button>
                </div>
              } @else {
                <button
                  type="button"
                  (click)="facade.contactSeller()"
                  class="mkt-btn w-full px-4 py-2 bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] text-[var(--bg-main)] font-bold text-xs border-none shadow-none cursor-pointer flex items-center justify-center gap-2 active:scale-[0.97] rounded-[var(--r-button)]"
                >
                  <lucide-icon name="message-square" class="h-4 w-4"></lucide-icon>
                  <span>{{ item.itemType === 'PRODUCT' ? 'Pedir / Contactar' : 'Coordinar Asesoría' }}</span>
                </button>
              }
            </div>
          </div>
        </div>
      </div>
    }

    <!-- ===================================================================== -->
    <!-- PUBLISH / OFFER ITEM DRAWER MODAL                                     -->
    <!-- ===================================================================== -->
    @if (facade.isPublishOpen()) {
      <app-marketplace-publish-drawer
        [categories]="facade.categories"
        [publishing]="facade.publishing()"
        [uploading]="facade.uploading()"
        [previewUrl]="facade.previewUrl()"
        [error]="facade.publishError()"
        (close)="facade.closePublish()"
        (fileSelected)="facade.setPreview($event)"
        (fileCleared)="facade.clearPreview()"
        (submit)="facade.publish($event)"
      />
    }
  `,
})
export class MarketplaceViewComponent implements OnInit {
  readonly facade = inject(MarketplaceFacade);
  readonly defaultItemImage = 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?q=80&w=600&auto=format&fit=crop';

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.facade.selected()) {
      this.facade.closeDetail();
    }
  }

  categoryLabel(categoryId: string): string {
    return this.facade.categories.find((c) => c.id === categoryId)?.label ?? categoryId;
  }

  ngOnInit(): void {
    this.facade.initialize();
  }
}
