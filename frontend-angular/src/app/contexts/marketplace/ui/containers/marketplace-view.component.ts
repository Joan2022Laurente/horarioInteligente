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
    <div class="w-full grid grid-cols-1 md:grid-cols-4 gap-5 items-start text-white font-sans text-left relative">

      <!-- ===================================================================== -->
      <!-- CENTER CONTINUOUS COLUMN (Elevated Dark Marketplace Stream - 75%)     -->
      <!-- ===================================================================== -->
      <main
        class="w-full md:col-span-3 border border-[var(--border-subtle)] bg-[#0c0d10] overflow-hidden shadow-xl min-h-[70vh]"
        style="border-radius: var(--r-card)"
      >
        <!-- Top Action / Publish Header Bar -->
        <div class="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3 bg-white/[0.01]">
          <div>
            <div class="flex items-center gap-2.5 flex-wrap">
              <h2 class="text-base sm:text-lg font-black tracking-tight text-white">
                Marketplace & Emprendimientos UTP
              </h2>
              @if (!facade.loading()) {
                <span
                  class="px-2 py-0.5 text-[10px] font-bold text-neutral-300 bg-white/[0.05] border border-[var(--border-subtle)]"
                  style="border-radius: var(--r-control-sm)"
                >
                  {{ facade.listings().length }} {{ facade.listings().length === 1 ? 'publicación' : 'publicaciones' }}
                </span>
              }
            </div>
            <p class="text-xs text-neutral-400 mt-0.5">Comercio directo y seguro entre estudiantes de campus</p>
          </div>

          <div class="flex items-center gap-2">
            <button
              type="button"
              (click)="facade.toggleOnlyMine()"
              class="mkt-btn px-3 py-2 text-xs font-bold border cursor-pointer inline-flex items-center gap-1.5"
              style="border-radius: var(--r-control-md)"
              [ngClass]="facade.onlyMine()
                ? 'bg-white/15 text-white border-[var(--border-strong)]'
                : 'bg-white/[0.03] hover:bg-white/[0.08] text-neutral-300 border-[var(--border-subtle)]'"
            >
              <lucide-icon name="user" class="h-3.5 w-3.5 text-[var(--accent-lime)]"></lucide-icon>
              <span>Mis publicaciones</span>
              @if (facade.myCount() > 0) {
                <span
                  class="px-1.5 py-0.2 text-[10px] font-extrabold bg-[var(--accent-lime)] text-black"
                  style="border-radius: var(--r-control-xs)"
                >
                  {{ facade.myCount() }}
                </span>
              }
            </button>

            <button
              type="button"
              (click)="facade.openPublish()"
              class="mkt-btn px-4 py-2 bg-[var(--accent-lime)] hover:bg-[#c8f76e] text-black font-extrabold text-xs border-none cursor-pointer shadow-sm inline-flex items-center gap-1.5"
              style="border-radius: var(--r-control-md)"
            >
              <lucide-icon name="plus" class="h-3.5 w-3.5"></lucide-icon>
              <span>Publicar</span>
            </button>
          </div>
        </div>

        <!-- Mobile Search & Filter Toolbar (< md screens) -->
        <div class="block md:hidden p-3 border-b border-[var(--border-subtle)]">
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
        class="mkt-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm"
        (click)="facade.closeDetail()"
        role="dialog"
        aria-modal="true"
      >
        <div
          class="mkt-modal relative flex flex-col md:flex-row w-full max-w-3xl bg-[#0c0d10] text-white shadow-2xl border border-[var(--border-subtle)] overflow-hidden max-h-[90vh] text-left"
          style="border-radius: var(--r-card)"
          (click)="$event.stopPropagation()"
        >
          <!-- Left Modal Image Frame -->
          <div class="md:w-5/12 bg-[#08090b] relative flex items-center justify-center overflow-hidden">
            <img
              [src]="item.imageUrl || item.thumbnailUrl || defaultItemImage"
              [alt]="item.title"
              class="w-full h-52 md:h-full object-cover"
            />
            <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent md:hidden"></div>

            @if (item.status && item.status !== 'AVAILABLE') {
              <span
                class="absolute top-4 left-4 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider shadow-md"
                style="border-radius: var(--r-control-sm)"
                [ngClass]="{
                  'bg-purple-600 text-white': item.status === 'SOLD',
                  'bg-neutral-800 text-neutral-200 border border-white/15': item.status === 'PAUSED',
                  'bg-amber-500 text-black': item.status === 'RESERVED'
                }"
              >
                {{ item.status === 'SOLD' ? 'VENDIDO' : (item.status === 'PAUSED' ? 'PAUSADO' : 'APARTADO') }}
              </span>
            } @else if (item.isMine) {
              <span
                class="absolute top-4 left-4 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider bg-[var(--accent-lime)] text-black shadow-md"
                style="border-radius: var(--r-control-sm)"
              >
                Mía
              </span>
            }
          </div>

          <!-- Right Modal Details & Action Info -->
          <div class="md:w-7/12 p-5 sm:p-6 space-y-4 overflow-y-auto no-scrollbar flex flex-col justify-between">
            <div class="space-y-3">
              <!-- Header Badges & Close -->
              <div class="flex items-start justify-between gap-2">
                <div class="flex items-center gap-2 flex-wrap">
                  @if (item.condition) {
                    <span
                      class="px-2.5 py-0.5 text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20"
                      style="border-radius: var(--r-control-sm)"
                    >
                      {{ item.condition }}
                    </span>
                  }
                  @if (item.location && item.location !== '—') {
                    <span class="text-xs text-neutral-300 font-medium inline-flex items-center gap-1">
                      <lucide-icon name="map-pin" class="h-3 w-3 inline text-[var(--accent-lime)]"></lucide-icon>
                      {{ item.location }}
                    </span>
                  }
                </div>

                <button
                  type="button"
                  (click)="facade.closeDetail()"
                  aria-label="Cerrar detalle"
                  class="mkt-btn h-8 w-8 bg-white/5 hover:bg-white/10 flex items-center justify-center text-neutral-400 hover:text-white border border-[var(--border-subtle)] cursor-pointer shrink-0"
                  style="border-radius: var(--r-control-md)"
                >
                  <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
                </button>
              </div>

              <!-- Title & Category -->
              <div>
                <p class="text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-1">
                  {{ categoryLabel(item.category) }}
                </p>
                <h3 class="text-base sm:text-lg font-bold text-white leading-snug">{{ item.title }}</h3>
              </div>

              <!-- Price Row -->
              <div class="flex items-baseline gap-2">
                <span class="text-xl sm:text-2xl font-black text-[var(--accent-lime)]">{{ item.priceLabel }}</span>
                @if (item.unit && item.unit !== '/ unidad') {
                  <span class="text-xs text-neutral-400">{{ item.unit }}</span>
                }
              </div>

              <!-- Seller Profile Card -->
              <div
                class="flex items-center gap-3 p-3 bg-[#14151a] border border-[var(--border-subtle)]"
                style="border-radius: var(--r-control-lg)"
              >
                <div class="h-9 w-9 circle bg-neutral-800 text-white font-black text-xs flex items-center justify-center shrink-0 border border-white/10">
                  {{ item.sellerName.charAt(0) }}
                </div>
                <div class="min-w-0 flex-1">
                  <p class="text-xs font-bold text-white flex items-center gap-1.5 truncate">
                    <span class="truncate">{{ item.sellerName }}</span>
                    <span
                      class="px-1.5 py-0.2 text-[9px] bg-[var(--accent-lime)]/10 text-[var(--accent-lime)] font-mono border border-[var(--accent-lime)]/20 shrink-0"
                      style="border-radius: var(--r-control-xs)"
                    >
                      UTP
                    </span>
                  </p>
                  <p class="text-[10px] text-neutral-400 truncate mt-0.5">
                    {{ item.sellerCareer || 'Estudiante Pregrado' }} @if (item.sellerCycleLabel) { · {{ item.sellerCycleLabel }} }
                  </p>
                </div>
              </div>

              <!-- Clean Description -->
              <div
                class="bg-[#14151a] p-3 border border-[var(--border-subtle)] text-xs text-neutral-300 leading-relaxed max-h-36 overflow-y-auto no-scrollbar"
                style="border-radius: var(--r-control-lg)"
              >
                <p>{{ item.description || 'Sin descripción adicional especificada.' }}</p>
              </div>

              <!-- Campus Trust & Direct Channel Info -->
              <div
                class="bg-black/40 p-2.5 border border-[var(--border-subtle)] flex items-center gap-2"
                style="border-radius: var(--r-control-lg)"
              >
                <lucide-icon name="shield-check" class="h-4 w-4 text-[var(--accent-lime)] shrink-0"></lucide-icon>
                <div class="min-w-0 flex-1">
                  <p class="text-[10px] uppercase font-bold tracking-wider text-neutral-400">Punto de entrega en campus • Teams institucional</p>
                  <p class="text-xs text-white truncate font-mono mt-0.5">{{ facade.contactChannel() || 'Coordinación directa entre estudiantes UTP' }}</p>
                </div>
              </div>

              @if (facade.detailError()) {
                <p class="text-xs text-rose-400">{{ facade.detailError() }}</p>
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
                      class="mkt-btn flex-1 py-2 bg-[var(--accent-lime)] hover:bg-[#c8f76e] text-black text-xs font-extrabold border-none cursor-pointer"
                      style="border-radius: var(--r-control-md)"
                    >
                      Reactivar
                    </button>
                  } @else if (item.status !== 'SOLD') {
                    <button
                      type="button"
                      (click)="facade.changeStatus('PAUSED')"
                      class="mkt-btn flex-1 py-2 bg-white/10 hover:bg-white/15 text-white text-xs font-bold border border-[var(--border-subtle)] cursor-pointer"
                      style="border-radius: var(--r-control-md)"
                    >
                      Pausar
                    </button>
                  }

                  @if (item.status !== 'SOLD') {
                    <button
                      type="button"
                      (click)="facade.changeStatus('SOLD')"
                      class="mkt-btn flex-1 py-2 bg-purple-600/20 hover:bg-purple-600/35 text-purple-300 border border-purple-500/30 text-xs font-bold cursor-pointer"
                      style="border-radius: var(--r-control-md)"
                    >
                      Marcar Vendido
                    </button>
                  }

                  <button
                    type="button"
                    (click)="facade.removeSelected()"
                    class="mkt-btn px-4 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-bold border border-rose-500/20 cursor-pointer"
                    style="border-radius: var(--r-control-md)"
                  >
                    Eliminar
                  </button>
                </div>
              } @else {
                <button
                  type="button"
                  (click)="facade.contactSeller()"
                  class="mkt-btn w-full py-2.5 bg-[var(--accent-lime)] hover:bg-[#c8f76e] text-black font-extrabold text-xs border-none cursor-pointer flex items-center justify-center gap-2 shadow-sm"
                  style="border-radius: var(--r-control-md)"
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
