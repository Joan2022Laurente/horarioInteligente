import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { MARKETPLACE_PROVIDERS } from '../../marketplace.providers';
import { MarketplaceFacade } from '../../application/facades/marketplace.facade';
import { CatalogGridComponent } from '../components/catalog-grid.component';
import { FiltersPanelComponent } from '../components/filters-panel.component';
import { PublishDrawerComponent } from '../components/publish-drawer.component';

@Component({
  selector: 'app-marketplace-view',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, CatalogGridComponent, FiltersPanelComponent, PublishDrawerComponent],
  providers: MARKETPLACE_PROVIDERS,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="w-full grid grid-cols-1 md:grid-cols-4 gap-5 items-start text-white font-sans text-left relative">
      
      <!-- ===================================================================== -->
      <!-- CENTER CONTINUOUS COLUMN (Elevated Dark Marketplace Stream - 75%)     -->
      <!-- ===================================================================== -->
      <main class="w-full md:col-span-3 border border-white/[0.08] bg-[#0c0d10] r-card overflow-hidden shadow-2xl min-h-screen">
        <!-- Top Action / Publish Header Bar -->
        <div class="p-4 sm:p-5 border-b border-white/[0.08] flex items-center justify-between bg-white/[0.01]">
          <div>
            <h2 class="text-base sm:text-lg font-black tracking-tight text-white flex items-center gap-2">
              Marketplace & Emprendimientos UTP
            </h2>
            <p class="text-xs text-neutral-400 mt-0.5">Comercio directo y seguro entre estudiantes de campus</p>
          </div>

          <button 
            type="button"
            (click)="facade.openPublish()" 
            class="px-4 py-2 r-control-sm bg-[var(--accent-lime)] hover:bg-[#c8f76e] text-black font-extrabold text-xs transition border-none cursor-pointer shadow-md inline-flex items-center gap-1.5"
          >
            <lucide-icon name="plus" class="h-3.5 w-3.5"></lucide-icon>
            <span>Publicar</span>
          </button>
        </div>

        <!-- Mobile Search & Filter Toolbar (< md screens) -->
        <div class="block md:hidden p-3 border-b border-white/[0.08]">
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
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md" 
        (click)="facade.closeDetail()"
      >
        <div 
          class="relative flex flex-col md:flex-row w-full max-w-3xl r-card bg-[#0c0d10] text-white shadow-2xl border border-white/[0.08] overflow-hidden max-h-[90vh] text-left" 
          (click)="$event.stopPropagation()"
        >
          <!-- Left Modal Image Frame -->
          <div class="md:w-5/12 bg-[#08090b] relative flex items-center justify-center overflow-hidden">
            <img 
              [src]="item.imageUrl || item.thumbnailUrl || defaultItemImage" 
              [alt]="item.title"
              class="w-full h-48 md:h-full object-cover"
            />
            <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent md:hidden"></div>
            
            @if (item.status && item.status !== 'AVAILABLE') {
              <span 
                class="absolute top-4 left-4 px-2.5 py-1 r-control-md text-[10px] font-extrabold uppercase tracking-wider shadow-md"
                [ngClass]="item.status === 'SOLD' ? 'bg-purple-600 text-white' : 'bg-yellow-500 text-black'"
              >
                {{ item.status === 'SOLD' ? 'VENDIDO' : 'APARTADO' }}
              </span>
            } @else if (item.isMine) {
              <span class="absolute top-4 left-4 px-2.5 py-1 r-control-md text-[10px] font-extrabold uppercase tracking-wider bg-[var(--accent-lime)] text-black shadow-md">
                Mía
              </span>
            }
          </div>

          <!-- Right Modal Details & Action Info -->
          <div class="md:w-7/12 p-6 space-y-4 overflow-y-auto no-scrollbar flex flex-col justify-between">
            <div class="space-y-3">
              <!-- Header Badges & Close -->
              <div class="flex items-start justify-between gap-2">
                <div class="flex items-center gap-1.5 flex-wrap">
                  @if (item.condition) {
                    <span class="px-2.5 py-0.5 r-control-md text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20">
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
                  aria-label="Cerrar" 
                  class="h-7 w-7 r-control-sm bg-white/10 flex items-center justify-center text-neutral-400 hover:text-white border-none cursor-pointer"
                >
                  <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
                </button>
              </div>

              <!-- Title & Category -->
              <div>
                <p class="text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-1">{{ item.category }}</p>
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
              <div class="flex items-center gap-3 p-3 r-control-md bg-[#14151a] border border-white/[0.06]">
                <div class="h-9 w-9 circle bg-neutral-800 text-white font-black text-xs flex items-center justify-center shrink-0 border border-white/10">
                  {{ item.sellerName.charAt(0) }}
                </div>
                <div class="min-w-0 flex-1">
                  <p class="text-xs font-bold text-white flex items-center gap-1.5 truncate">
                    <span>{{ item.sellerName }}</span>
                    <span class="px-1.5 py-0.2 r-control-xs text-[9px] bg-[var(--accent-lime)]/10 text-[var(--accent-lime)] font-mono border border-[var(--accent-lime)]/20 shrink-0">
                      UTP
                    </span>
                  </p>
                  <p class="text-[10px] text-neutral-400 truncate mt-0.5">
                    {{ item.sellerCareer || 'Estudiante Pregrado' }} @if (item.sellerCycleLabel) { · {{ item.sellerCycleLabel }} }
                  </p>
                </div>
              </div>

              <!-- Clean Description -->
              <div class="bg-[#14151a] p-3 r-control-md border border-white/[0.06] text-xs text-neutral-300 leading-relaxed max-h-36 overflow-y-auto no-scrollbar">
                <p>{{ item.description || 'Sin descripción adicional especificada.' }}</p>
              </div>

              <!-- Campus Trust & Direct Channel Info -->
              <div class="bg-black/40 p-2.5 r-control-md border border-white/[0.06] flex items-center gap-2">
                <lucide-icon name="shield-check" class="h-4 w-4 text-[var(--accent-lime)] shrink-0"></lucide-icon>
                <div class="min-w-0 flex-1">
                  <p class="text-[10px] uppercase font-bold tracking-wider text-neutral-400">Punto de entrega en campus • Teams institucional</p>
                  <p class="text-xs text-white truncate font-mono mt-0.5">{{ facade.contactChannel() || 'Coordinación directa entre estudiantes UTP' }}</p>
                </div>
              </div>

              @if (facade.error()) {
                <p class="text-xs text-rose-400">{{ facade.error() }}</p>
              }
            </div>

            <!-- Modal Action Buttons Footer -->
            <div class="pt-4 border-t border-white/[0.08] mt-4">
              @if (item.isMine) {
                <div class="flex flex-wrap gap-2">
                  <button 
                    type="button"
                    (click)="facade.changeStatus('PAUSED')" 
                    class="flex-1 py-2 r-control-sm bg-white/10 hover:bg-white/20 text-white text-xs font-bold border-none cursor-pointer transition"
                  >
                    Pausar
                  </button>
                  <button 
                    type="button"
                    (click)="facade.changeStatus('SOLD')" 
                    class="flex-1 py-2 r-control-sm bg-purple-600/20 hover:bg-purple-600/40 text-purple-300 border border-purple-500/30 text-xs font-bold cursor-pointer transition"
                  >
                    Marcar Vendido
                  </button>
                  <button 
                    type="button"
                    (click)="facade.removeSelected()" 
                    class="px-4 py-2 r-control-sm bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-bold border border-rose-500/20 cursor-pointer transition"
                  >
                    Eliminar
                  </button>
                </div>
              } @else {
                <button 
                  type="button"
                  (click)="facade.contactSeller()" 
                  class="w-full py-2.5 r-control-sm bg-[var(--accent-lime)] hover:bg-[#c8f76e] text-black font-extrabold text-xs transition border-none cursor-pointer flex items-center justify-center gap-2 shadow-lg"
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
        [error]="facade.error()"
        (close)="facade.closePublish()" 
        (fileSelected)="facade.setPreview($event)" 
        (submit)="facade.publish($event)" 
      />
    }
  `,
})
export class MarketplaceViewComponent implements OnInit {
  readonly facade = inject(MarketplaceFacade);
  readonly defaultItemImage = 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?q=80&w=600&auto=format&fit=crop';

  ngOnInit(): void { 
    this.facade.initialize(); 
  }
}
