import { ChangeDetectionStrategy, Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { AuthService } from '@data/services/auth.service';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { MARKETPLACE_PROVIDERS } from '../../marketplace.providers';
import { MarketplaceFacade } from '../../application/facades/marketplace.facade';
import { listingStatusLabel, ownershipBadgeLabel } from '../../application/view-models/listing.view-model';
import { DefaultAvatarComponent } from '../../../../core/components/default-avatar.component';
import { VerifiedBadgeComponent } from '../../../../core/components/verified-badge.component';
import { CatalogGridComponent } from '../components/catalog-grid.component';
import { FiltersPanelComponent } from '../components/filters-panel.component';
import { PublishDrawerComponent } from '../components/publish-drawer.component';
import { MARKETPLACE_STYLES } from '../marketplace.styles';

@Component({
  selector: 'app-marketplace-view',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, DefaultAvatarComponent, VerifiedBadgeComponent, CatalogGridComponent, FiltersPanelComponent, PublishDrawerComponent],
  providers: MARKETPLACE_PROVIDERS,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [MARKETPLACE_STYLES],
  template: `
 <div class="w-full grid grid-cols-1 md:grid-cols-4 gap-8 items-start text-[var(--foreground)] font-sans text-left relative pb-12">

 <!-- ===================================================================== -->
 <!-- CENTER CONTINUOUS STREAM (Open Editorial Layout - 75%) -->
 <!-- ===================================================================== -->
 <main class="w-full md:col-span-3 space-y-6">
 <!-- Top Editorial Header Bar -->
 <header class="pt-1 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
 <div class="space-y-1.5">
 <div class="flex items-center gap-3 flex-wrap">
 <h1 class="text-3xl sm:text-4xl font-extrabold tracking-[-0.04em] leading-none text-[var(--foreground)]">
 Marketplace
 </h1>
 @if (!facade.loading()) {
 <span
 class="px-2.5 py-1 text-[11px] font-sans tabular-nums font-semibold text-[var(--text-muted)] bg-[var(--surface-card)] shadow-none rounded-[var(--r-badge)]"
 >
 {{ facade.listings().length }} {{ facade.listings().length === 1 ? 'publicación' : 'publicaciones' }}@if (facade.onlyMine()) {<span> · solo tuyas</span>}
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
 class="px-2 py-0.5 text-[10.5px] font-bold tabular-nums bg-[var(--accent-lime)]/15 text-[var(--accent-lime)] border-none shadow-none rounded-[var(--r-badge)]"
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
 <!-- RIGHT STICKY SIDEBAR (Elevated Fixed Filters - 25%) -->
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
 <!-- ITEM DETAIL & CONTACT MODAL (Split 2-Column Responsive Layout) -->
 <!-- ===================================================================== -->
 @if (facade.selected(); as item) {
 <div
 class="mkt-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[var(--overlay-scrim)] backdrop-blur-sm"
 (click)="facade.closeDetail()"
 role="dialog"
 aria-modal="true"
 >
 <div
 class="mkt-modal relative flex flex-col md:flex-row w-full max-w-3xl bg-[var(--surface-card)] text-[var(--foreground)] shadow-none overflow-hidden max-h-[90vh] text-left"
 style="border-radius: var(--r-overlay)"
 (click)="$event.stopPropagation()"
 >
 <!-- Left Modal Image Frame -->
 <div class="md:w-5/12 bg-[var(--bg-main)] relative flex items-center justify-center overflow-hidden">
 @if (item.imageUrl || item.thumbnailUrl) {
 <img
 [src]="item.imageUrl || item.thumbnailUrl!"
 [alt]="item.title"
 class="w-full h-52 md:h-full object-cover"
 />
 } @else {
 <div class="h-52 md:h-full w-full flex flex-col items-center justify-center gap-2 text-[var(--text-muted)]">
 <lucide-icon name="image-off" class="h-8 w-8"></lucide-icon>
 <span class="text-xs">Sin imagen</span>
 </div>
 }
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
 {{ statusLabel(item.status) }}
 </span>
 } @else if (item.isMine) {
 <span
 class="absolute top-4 left-4 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider bg-[var(--accent-lime)]/15 text-[var(--accent-lime)] border-none shadow-none rounded-[var(--r-badge)]"
 >
 {{ ownershipLabel(item.itemType) }}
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
 @if (item.courseName) {
 <span class="px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-lime)] bg-[var(--accent-lime)]/10 border-none shadow-none rounded-[var(--r-badge)]">
 {{ item.courseName }}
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
 <span class="text-xl sm:text-2xl font-bold tracking-[-0.03em] tabular-nums text-[var(--accent-lime)]">{{ item.priceLabel }}</span>
 @if (item.unit && item.unit !== '/ unidad') {
 <span class="text-xs text-[var(--text-muted)]">{{ item.unit }}</span>
 }
 </div>

 <!-- Seller Profile -->
 <div class="flex items-center gap-3 pt-4">
 <div class="h-9 w-9 circle bg-[var(--surface-subtle)] text-[var(--foreground)] font-bold text-xs flex items-center justify-center shrink-0 border-none overflow-hidden">
 @if (item.sellerAvatarUrl) {
 <img [src]="item.sellerAvatarUrl!" [alt]="item.sellerName" class="w-full h-full object-cover" />
 } @else {
 <app-default-avatar [name]="item.sellerName" [color]="item.sellerAvatarColor" [interactive]="false" />
 }
 </div>
 <div class="min-w-0 flex-1">
 <p class="text-xs font-bold text-[var(--foreground)] flex items-center gap-1.5 truncate">
 <span class="truncate">{{ item.sellerName }}</span>
 <app-verified-badge size="xs" />
 </p>
 <p class="text-[10px] text-[var(--text-muted)] truncate mt-0.5">
 {{ item.sellerCareer || 'Carrera no registrada' }} @if (item.sellerCycleLabel) { · {{ item.sellerCycleLabel }} }
 @if (item.sellerCampus) { · {{ item.sellerCampus }} }
 </p>
 </div>
 </div>

 <!-- Clean Description -->
 <div class=" pt-4 text-xs text-[var(--text-muted)] leading-relaxed max-h-36 overflow-y-auto no-scrollbar">
 <p>{{ item.description || 'Sin descripción adicional especificada.' }}</p>
 </div>

 <!-- Campus Trust & Direct Channel Info -->
 <div class=" pt-4 flex items-center gap-2">
 <lucide-icon name="shield-check" class="h-4 w-4 text-[var(--accent-lime)] shrink-0"></lucide-icon>
 <div class="min-w-0 flex-1">
 <p class="text-[10px] uppercase font-bold tracking-wider text-[var(--text-muted)]">Punto de entrega en campus • Canal directo</p>
 <p class="text-xs text-[var(--foreground)] truncate font-sans tabular-nums mt-0.5">{{ facade.contactChannel() || 'Coordinación directa entre estudiantes UTP' }}</p>
 @if (facade.contactUrl(); as contactUrl) {
 <a
 [href]="contactUrl"
 target="_blank"
 rel="noopener noreferrer"
 class="text-[11px] font-semibold text-[var(--accent-lime)] hover:underline break-all"
 >
 Abrir canal de contacto
 </a>
 }
 </div>
 </div>

 @if (facade.detailError()) {
 <p class="text-xs text-[var(--accent-orange)]">{{ facade.detailError() }}</p>
 }
 </div>

 <!-- Modal Action Buttons Footer -->
 <div class="pt-4 mt-4">
 @if (item.isMine) {
 <div class="flex flex-wrap gap-2">
 @if (item.status === 'PAUSED' || item.status === 'RESERVED' || item.status === 'SOLD') {
 <button
 type="button"
 [disabled]="facade.mutating()"
 (click)="facade.changeStatus('AVAILABLE')"
 class="mkt-btn flex-1 px-4 py-2 bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] text-[var(--bg-main)] text-xs font-bold border-none shadow-none cursor-pointer active:scale-[0.97] rounded-[var(--r-button)] disabled:opacity-40"
 >
 Reactivar
 </button>
 } @else if (item.status !== 'SOLD') {
 <button
 type="button"
 [disabled]="facade.mutating()"
 (click)="facade.changeStatus(item.itemType === 'SERVICE' ? 'PAUSED' : 'RESERVED')"
 class="mkt-btn flex-1 px-4 py-2 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-xs font-bold border-none shadow-none cursor-pointer active:scale-[0.97] rounded-[var(--r-button)] disabled:opacity-40"
 >
 {{ item.itemType === 'SERVICE' ? 'Pausar' : 'Apartar' }}
 </button>
 }

 @if (item.itemType !== 'SERVICE' && item.status !== 'SOLD') {
 <button
 type="button"
 [disabled]="facade.mutating()"
 (click)="facade.changeStatus('SOLD')"
 class="mkt-btn flex-1 px-4 py-2 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--text-muted)] text-xs font-bold border-none shadow-none cursor-pointer active:scale-[0.97] rounded-[var(--r-button)] disabled:opacity-40"
 >
 Marcar Vendido
 </button>
 }

 <button
 type="button"
 [disabled]="facade.mutating()"
 (click)="facade.removeSelected()"
 class="mkt-btn px-4 py-2 bg-[var(--accent-orange)]/10 hover:bg-[var(--accent-orange)]/20 text-[var(--accent-orange)] text-xs font-bold border-none shadow-none cursor-pointer active:scale-[0.97] rounded-[var(--r-button)] disabled:opacity-40"
 >
 Eliminar
 </button>
 </div>
 } @else {
 <button
 type="button"
 [disabled]="facade.contacting()"
 (click)="facade.contactSeller()"
 class="mkt-btn w-full px-4 py-2 bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] text-[var(--bg-main)] font-bold text-xs border-none shadow-none cursor-pointer flex items-center justify-center gap-2 active:scale-[0.97] rounded-[var(--r-button)] disabled:opacity-40"
 >
 @if (facade.contacting()) {
 <lucide-icon name="loader-circle" class="h-4 w-4 animate-spin"></lucide-icon>
 <span>Buscando canal…</span>
 } @else {
 <lucide-icon name="message-square" class="h-4 w-4"></lucide-icon>
 <span>{{ item.itemType === 'PRODUCT' ? 'Pedir / Contactar' : item.itemType === 'SERVICE' ? 'Coordinar Asesoría' : 'Contactar vendedor' }}</span>
 }
 </button>

  <div class="mt-3">
    @if (facade.reportDone()) {
      <p class="text-[11px] text-[var(--text-muted)] flex items-center gap-1.5">
        <lucide-icon name="check" class="h-3.5 w-3.5 text-[var(--accent-lime)] shrink-0"></lucide-icon>
        Reporte registrado. El equipo lo revisará.
      </p>
    } @else if (reportOpen()) {
      <div class="space-y-2">
        <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
          @for (reason of reportReasons; track reason.id) {
            <button type="button" (click)="selectedReason.set(reason.id)"
                    class="px-2.5 py-2 text-[11px] font-semibold border cursor-pointer transition active:scale-[0.97]"
                    style="border-radius: var(--r-button)"
                    [ngClass]="selectedReason() === reason.id
                      ? 'bg-[var(--accent-lime)] text-[var(--bg-main)] border-transparent'
                      : 'bg-[var(--surface-subtle)] text-[var(--foreground)] border-[var(--border-subtle)] hover:bg-[var(--surface-card-hover)]'">
              {{ reason.label }}
            </button>
          }
        </div>
        <input #reportDetailInput type="text" placeholder="Detalle adicional (opcional)" maxlength="500"
               class="w-full bg-[var(--surface-input)] px-3 py-2 text-xs text-[var(--foreground)] outline-none border border-[var(--border-subtle)]"
               style="border-radius: var(--r-control-md)" />
        <div class="flex flex-wrap gap-2 justify-end">
          <button type="button" (click)="reportOpen.set(false)"
                  class="mkt-btn px-3 py-2 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-xs font-semibold border-none shadow-none cursor-pointer active:scale-[0.97] rounded-[var(--r-button)]">
            Cancelar
          </button>
          <button type="button" [disabled]="facade.reporting() || !selectedReason()" (click)="submitReport(reportDetailInput.value)"
                  class="mkt-btn px-4 py-2 bg-[var(--accent-rose)]/15 hover:bg-[var(--accent-rose)]/25 text-[var(--accent-rose)] text-xs font-bold border-none shadow-none cursor-pointer active:scale-[0.97] rounded-[var(--r-button)] disabled:opacity-40">
            {{ facade.reporting() ? 'Enviando…' : 'Enviar reporte' }}
          </button>
        </div>
      </div>
    } @else {
      <button type="button" (click)="reportOpen.set(true)"
              class="text-[11px] font-semibold text-[var(--text-muted)] hover:text-[var(--accent-rose)] inline-flex items-center gap-1.5 cursor-pointer transition">
        <lucide-icon name="flag" class="h-3.5 w-3.5 shrink-0"></lucide-icon>
        <span>Reportar publicación</span>
      </button>
    }
  </div>
 }
 </div>
 </div>
 </div>
 </div>
 }

 <!-- ===================================================================== -->
 <!-- PUBLISH / OFFER ITEM DRAWER MODAL -->
 <!-- ===================================================================== -->
 @if (facade.isPublishOpen()) {
 <app-marketplace-publish-drawer
 [categories]="facade.categories"
 [publishing]="facade.publishing()"
 [uploading]="facade.uploading()"
 [previewUrl]="facade.previewUrl()"
 [error]="facade.publishError()"
 [sellerHasWhatsapp]="sellerHasWhatsapp()"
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
  readonly reportOpen = signal(false);
  readonly selectedReason = signal<string | null>(null);
  readonly reportReasons: readonly { id: string; label: string }[] = [
    { id: 'SPAM', label: 'Spam' },
    { id: 'FAKE_PRODUCT', label: 'Producto falso' },
    { id: 'MISLEADING_PRICE', label: 'Precio engañoso' },
    { id: 'INAPPROPRIATE', label: 'Contenido inapropiado' },
    { id: 'OTHER', label: 'Otro' },
  ];

  submitReport(detail: string): void {
    this.facade.reportSelected(this.selectedReason() ?? 'OTHER', detail);
  }
  private readonly auth = inject(AuthService);

  /** WhatsApp del vendedor desde su perfil de sesión; null si el dato no vino (no advertir en falso). */
  readonly sellerHasWhatsapp = computed<boolean | null>(() => {
    const phone = this.auth.currentStudent()?.phoneWhatsapp;
    if (phone === undefined) return null;
    const digits = (phone ?? '').replace(/\D/g, '');
    return digits.length >= 9;
  });

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.facade.selected()) {
      this.facade.closeDetail();
    }
  }

  categoryLabel(categoryId: string): string {
    return this.facade.categories.find((c) => c.id === categoryId)?.label ?? categoryId;
  }

  statusLabel(status: string | null): string {
    return listingStatusLabel(status);
  }

  ownershipLabel(itemType: string | null): string {
    return ownershipBadgeLabel(itemType);
  }

  ngOnInit(): void {
    this.facade.initialize();
  }
}
