import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { DefaultAvatarComponent } from '../../../../core/components/default-avatar.component';
import { VerifiedBadgeComponent } from '../../../../core/components/verified-badge.component';
import { ListingCardVm, listingStatusLabel, ownershipBadgeLabel } from '../../application/view-models/listing.view-model';
import { MARKETPLACE_STYLES } from '../marketplace.styles';

/** Dumb: tarjeta de publicación. Sin servicios, sin datos de relleno. */
@Component({
  selector: 'app-marketplace-listing-card',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, DefaultAvatarComponent, VerifiedBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [MARKETPLACE_STYLES],
  template: `
 <article
 (click)="select.emit(card().id)"
 (keydown.enter)="select.emit(card().id)"
 tabindex="0"
 role="button"
 class="mkt-card group relative flex flex-col bg-[var(--surface-card)] hover:bg-[var(--surface-card-hover)] overflow-hidden cursor-pointer text-left shadow-none outline-none "
 style="border-radius: var(--r-card)"
 >
 <!-- Card Image Aspect Square Frame -->
 <div class="relative aspect-square w-full bg-[var(--surface-input)] flex items-center justify-center overflow-hidden">
 @if (imageUrl(); as src) {
 <img
 [src]="src"
 [alt]="card().title"
 (error)="imageFailed.set(true)"
 loading="lazy"
 class="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300 ease-out"
 />
 } @else {
 <div class="flex flex-col items-center justify-center gap-2 text-[var(--text-muted)]">
 <lucide-icon name="image-off" class="h-7 w-7"></lucide-icon>
 <span class="text-[11px]">Sin imagen</span>
 </div>
 }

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
 {{ ownershipLabel(card().itemType) }}
 </span>
 </div>
 }
 </div>

 <!-- Card Body Content (Editorial Hierarchy) -->
 <div class="p-4 flex-1 flex flex-col justify-between space-y-3">
 <div class="space-y-1.5">
 <div class="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
 <span class="font-semibold uppercase tracking-wider">
 {{ itemTypeLabel() }}
 </span>
 @if (card().condition) {
 <span class="truncate">{{ card().condition }}</span>
 }
 </div>

 <h3 class="text-sm font-bold tracking-[-0.02em] text-[var(--foreground)] line-clamp-2 leading-snug group-hover:text-[var(--accent-lime)] transition-colors">
 {{ card().title }}
 </h3>

 @if (card().courseName) {
 <p class="text-[10px] font-semibold text-[var(--accent-lime)] truncate">{{ card().courseName }}</p>
 }
 </div>

 <!-- Real Seller Row -->
 <div class="flex items-center gap-2 min-w-0">
 <div class="h-7 w-7 circle bg-[var(--surface-subtle)] text-[var(--accent-lime)] text-[10px] font-bold flex items-center justify-center shrink-0 overflow-hidden">
 @if (card().sellerAvatarUrl) {
 <img [src]="card().sellerAvatarUrl!" [alt]="card().sellerName" class="w-full h-full object-cover" />
 } @else {
 <app-default-avatar
 [name]="card().sellerName"
 [color]="card().sellerAvatarColor"
 [interactive]="false" />
 }
 </div>
 <div class="min-w-0">
 <p class="flex items-center gap-1 text-[11px] font-bold text-[var(--foreground)] min-w-0">
 <span class="truncate">{{ card().sellerName }}</span>
 <app-verified-badge size="xs" />
 </p>
 <p class="text-[10px] text-[var(--text-muted)] truncate">
 {{ card().location !== '—' ? card().location : (card().sellerCampus || 'Sede no registrada') }}
 </p>
 </div>
 </div>

 <!-- Real Price Row -->
 <div class="pt-3 flex items-baseline justify-between mt-auto">
 <div class="flex items-baseline gap-1">
 <span class="text-base font-extrabold tracking-[-0.03em] tabular-nums text-[var(--foreground)] group-hover:text-[var(--accent-lime)] transition-colors">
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

  readonly imageFailed = signal(false);
  readonly imageUrl = computed(() => {
    if (this.imageFailed()) return null;
    return this.card().thumbnailUrl || this.card().imageUrl;
  });

  itemTypeLabel(): string {
    if (this.card().itemType === 'SERVICE') return 'Servicio';
    if (this.card().itemType === 'PRODUCT') return 'Producto';
    return 'Publicación';
  }

  statusLabel(status: string | null): string {
    return listingStatusLabel(status);
  }

  ownershipLabel(itemType: string | null): string {
    return ownershipBadgeLabel(itemType);
  }
}
