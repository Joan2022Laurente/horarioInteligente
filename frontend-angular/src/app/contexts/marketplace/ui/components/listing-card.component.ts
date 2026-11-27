import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { ListingCardVm } from '../../application/view-models/listing.view-model';
import { MARKETPLACE_STYLES } from '../marketplace.styles';

/** Dumb: tarjeta de publicación. Sin servicios, sin datos de relleno. */
@Component({
  selector: 'app-marketplace-listing-card',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [MARKETPLACE_STYLES],
  template: `
    <article
      (click)="select.emit(card().id)"
      (keydown.enter)="select.emit(card().id)"
      tabindex="0"
      role="button"
      class="mkt-card group relative flex flex-col bg-[#0e0f13] hover:bg-[#14151b] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] overflow-hidden cursor-pointer text-left shadow-md outline-none focus-visible:border-[var(--accent-lime)]"
      style="border-radius: var(--r-panel)"
    >
      <!-- Card Image Aspect Square Frame -->
      <div class="relative aspect-square w-full bg-[#121318] flex items-center justify-center overflow-hidden">
        <img
          [src]="card().thumbnailUrl || card().imageUrl || defaultImage"
          [alt]="card().title"
          (error)="onImgError($event)"
          loading="lazy"
          class="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300 ease-out"
        />
        <div class="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/75 via-black/25 to-transparent pointer-events-none"></div>

        <!-- Status Badges Overlay (Solo estados reales) -->
        @if (card().status && card().status !== 'AVAILABLE') {
          <div class="absolute top-2.5 left-2.5 pointer-events-none">
            <span
              class="px-2 py-0.5 text-[10px] font-extrabold tracking-wide uppercase shadow-sm"
              style="border-radius: var(--r-control-xs)"
              [ngClass]="{
                'bg-purple-600 text-white': card().status === 'SOLD',
                'bg-neutral-800/95 text-neutral-200 border border-white/15': card().status === 'PAUSED',
                'bg-amber-500 text-black': card().status === 'RESERVED'
              }"
            >
              {{ statusLabel(card().status) }}
            </span>
          </div>
        } @else if (card().isMine) {
          <div class="absolute top-2.5 left-2.5 pointer-events-none">
            <span
              class="px-2 py-0.5 text-[10px] font-extrabold tracking-wide uppercase bg-[var(--accent-lime)] text-black shadow-sm"
              style="border-radius: var(--r-control-xs)"
            >
              Mía
            </span>
          </div>
        }

        <!-- Type Indicator -->
        <div class="absolute top-2.5 right-2.5 pointer-events-none">
          <span
            class="px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-black/75 backdrop-blur-sm text-neutral-300 border border-white/10"
            style="border-radius: var(--r-control-xs)"
          >
            {{ card().itemType === 'SERVICE' ? 'Servicio' : 'Producto' }}
          </span>
        </div>

        <!-- Bottom Location Pill Overlay -->
        @if (card().location && card().location !== '—') {
          <div class="absolute bottom-2.5 left-2.5 right-2.5 flex items-center pointer-events-none">
            <span
              class="px-2 py-0.5 text-[10px] font-medium bg-black/80 backdrop-blur-md text-neutral-200 border border-white/10 truncate max-w-full inline-flex items-center gap-1"
              style="border-radius: var(--r-control-xs)"
            >
              <lucide-icon name="map-pin" class="h-3 w-3 text-[var(--accent-lime)] shrink-0"></lucide-icon>
              <span class="truncate">{{ card().location }}</span>
            </span>
          </div>
        }
      </div>

      <!-- Card Body Content (Solo datos reales) -->
      <div class="p-3.5 sm:p-4 flex-1 flex flex-col justify-between space-y-2.5">
        <div class="space-y-1.5">
          <!-- Condition & Seller Name -->
          <div class="flex items-center justify-between gap-2 text-[11px]">
            @if (card().condition) {
              <span
                class="text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 shrink-0"
                style="border-radius: var(--r-control-xs)"
              >
                {{ card().condition }}
              </span>
            } @else {
              <span class="text-neutral-500 text-[10px] font-medium">Campus UTP</span>
            }
            <span class="text-[11px] text-neutral-400 truncate">{{ card().sellerName }}</span>
          </div>

          <!-- Title (2 lines clamp) -->
          <h3 class="text-xs sm:text-[13px] font-bold text-white line-clamp-2 leading-snug group-hover:text-[var(--accent-lime)] transition-colors">
            {{ card().title }}
          </h3>
        </div>

        <!-- Real Price Row -->
        <div class="pt-2.5 border-t border-[var(--border-subtle)] flex items-baseline justify-between mt-auto">
          <div class="flex items-baseline gap-1">
            <span class="text-sm sm:text-base font-black text-[var(--accent-lime)]">
              {{ card().priceLabel }}
            </span>
            @if (card().unit && card().unit !== '/ unidad') {
              <span class="text-[10px] text-neutral-400">
                {{ card().unit }}
              </span>
            }
          </div>
          <span class="text-[10px] text-neutral-500 font-semibold group-hover:text-neutral-200 transition-colors inline-flex items-center gap-0.5">
            <span>Detalle</span>
            <lucide-icon name="arrow-up-right" class="h-3 w-3"></lucide-icon>
          </span>
        </div>
      </div>
    </article>
  `,
})
export class ListingCardComponent {
  readonly card = input.required<ListingCardVm>();
  readonly select = output<string>();

  readonly defaultImage = 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?q=80&w=600&auto=format&fit=crop';

  statusLabel(status: string): string {
    if (status === 'SOLD') return 'VENDIDO';
    if (status === 'PAUSED') return 'PAUSADO';
    return 'APARTADO';
  }

  onImgError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (img && img.src !== this.defaultImage) {
      img.src = this.defaultImage;
    }
  }
}
