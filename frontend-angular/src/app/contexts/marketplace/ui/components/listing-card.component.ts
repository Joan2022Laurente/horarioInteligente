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
      class="mkt-card group relative flex flex-col bg-[var(--surface-card)] hover:bg-[var(--surface-card-hover)] border border-[var(--border-subtle)] hover:border-[var(--border-medium)] overflow-hidden cursor-pointer text-left shadow-none outline-none focus-visible:border-[var(--accent-lime)]"
      style="border-radius: var(--r-card)"
    >
      <!-- Card Image Aspect Square Frame -->
      <div class="relative aspect-square w-full bg-[var(--surface-input)] flex items-center justify-center overflow-hidden">
        <img
          [src]="card().thumbnailUrl || card().imageUrl || defaultImage"
          [alt]="card().title"
          (error)="onImgError($event)"
          loading="lazy"
          class="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300 ease-out"
        />

        <!-- Single Clean Status Pill Overlay (Solo estados reales o Mía) -->
        @if (card().status && card().status !== 'AVAILABLE') {
          <div class="absolute top-3 left-3 pointer-events-none">
            <span
              class="px-3 py-1 text-[10.5px] font-bold tracking-wide uppercase border-none shadow-none rounded-[var(--r-badge)] backdrop-blur-md"
              [ngClass]="{
                'bg-black/65 text-[var(--text-muted)]': card().status === 'SOLD',
                'bg-black/65 text-[var(--foreground)]': card().status === 'PAUSED',
                'bg-black/65 text-[var(--accent-orange)]': card().status === 'RESERVED'
              }"
            >
              {{ statusLabel(card().status) }}
            </span>
          </div>
        } @else if (card().isMine) {
          <div class="absolute top-3 left-3 pointer-events-none">
            <span
              class="px-3 py-1 text-[10.5px] font-bold tracking-wide uppercase bg-black/65 text-[var(--accent-lime)] border-none shadow-none rounded-[var(--r-badge)] backdrop-blur-md"
            >
              Mía
            </span>
          </div>
        }
      </div>

      <!-- Card Body Content (Editorial Hierarchy) -->
      <div class="p-4 flex-1 flex flex-col justify-between space-y-3">
        <div class="space-y-1.5">
          <div class="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
            <span class="font-semibold uppercase tracking-wider">
              {{ card().itemType === 'SERVICE' ? 'Servicio' : 'Producto' }}
            </span>
            @if (card().condition) {
              <span class="truncate">{{ card().condition }}</span>
            }
          </div>

          <!-- Title (Hero of the card) -->
          <h3 class="text-sm font-bold tracking-[-0.02em] text-[var(--foreground)] line-clamp-2 leading-snug group-hover:text-[var(--accent-lime)] transition-colors">
            {{ card().title }}
          </h3>

          <p class="text-[11.5px] text-[var(--text-muted)] truncate">
            {{ card().location && card().location !== '—' ? card().location : card().sellerName }}
          </p>
        </div>

        <!-- Real Price Row -->
        <div class="pt-3 border-t border-[var(--border-subtle)] flex items-baseline justify-between mt-auto">
          <div class="flex items-baseline gap-1">
            <span class="text-base font-extrabold tracking-[-0.03em] text-[var(--foreground)] group-hover:text-[var(--accent-lime)] transition-colors">
              {{ card().priceLabel }}
            </span>
            @if (card().unit && card().unit !== '/ unidad') {
              <span class="text-[11px] text-[var(--text-muted)]">
                {{ card().unit }}
              </span>
            }
          </div>
          <span class="text-[11px] text-[var(--text-muted)] font-semibold group-hover:text-[var(--foreground)] transition-colors inline-flex items-center gap-0.5">
            <span>Ver</span>
            <lucide-icon name="arrow-up-right" class="h-3.5 w-3.5"></lucide-icon>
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
