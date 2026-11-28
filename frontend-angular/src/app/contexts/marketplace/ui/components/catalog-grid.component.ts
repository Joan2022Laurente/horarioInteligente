import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { ListingCardVm } from '../../application/view-models/listing.view-model';
import { ListingCardComponent } from './listing-card.component';
import { MARKETPLACE_STYLES } from '../marketplace.styles';

/** Dumb: rejilla del catálogo, skeleton de carga, estados vacíos y de error. */
@Component({
  selector: 'app-marketplace-catalog-grid',
  standalone: true,
  imports: [ListingCardComponent, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [MARKETPLACE_STYLES],
  template: `
    @if (loading()) {
      <div class="p-3.5 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" aria-busy="true" aria-label="Cargando publicaciones">
        @for (item of skeletons; track item) {
          <div class="bg-[var(--surface-card)] border border-[var(--border-subtle)] overflow-hidden shadow-none" style="border-radius: var(--r-panel)">
            <div class="aspect-square w-full mkt-skeleton"></div>
            <div class="p-4 space-y-2.5">
              <div class="flex justify-between">
                <div class="h-3 w-16 mkt-skeleton" style="border-radius: var(--r-control-xs)"></div>
                <div class="h-3 w-20 mkt-skeleton" style="border-radius: var(--r-control-xs)"></div>
              </div>
              <div class="h-4 w-4/5 mkt-skeleton" style="border-radius: var(--r-control-xs)"></div>
              <div class="h-4 w-2/3 mkt-skeleton" style="border-radius: var(--r-control-xs)"></div>
              <div class="pt-2 border-t border-[var(--border-subtle)] flex justify-between">
                <div class="h-5 w-16 mkt-skeleton" style="border-radius: var(--r-control-xs)"></div>
                <div class="h-3 w-12 mkt-skeleton" style="border-radius: var(--r-control-xs)"></div>
              </div>
            </div>
          </div>
        }
      </div>
    } @else if (error()) {
      <div class="p-10 sm:p-14 text-center space-y-3 max-w-md mx-auto">
        <div
          class="h-11 w-11 mx-auto bg-[var(--surface-subtle)] flex items-center justify-center text-[var(--accent-orange)] border-none"
          style="border-radius: var(--r-control-lg)"
        >
          <lucide-icon name="info" class="h-5 w-5"></lucide-icon>
        </div>
        <p class="text-sm font-bold tracking-tight text-[var(--foreground)]">No se pudo cargar el marketplace</p>
        <p class="text-xs text-[var(--text-muted)] leading-relaxed">{{ error() }}</p>
        <div class="pt-2">
          <button
            type="button"
            (click)="retry.emit()"
            class="mkt-btn px-4 py-2 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] font-bold text-xs border-none shadow-none cursor-pointer inline-flex items-center gap-1.5 active:scale-[0.97] rounded-[var(--r-button)]"
          >
            <lucide-icon name="refresh-cw" class="h-3.5 w-3.5"></lucide-icon>
            <span>Reintentar</span>
          </button>
        </div>
      </div>
    } @else if (listings().length === 0) {
      <div class="p-10 sm:p-14 text-center space-y-3 max-w-md mx-auto">
        <div
          class="h-11 w-11 mx-auto bg-[var(--surface-subtle)] flex items-center justify-center text-[var(--accent-lime)] border-none"
          style="border-radius: var(--r-control-lg)"
        >
          <lucide-icon name="store" class="h-5 w-5"></lucide-icon>
        </div>
        <p class="text-sm font-bold tracking-tight text-[var(--foreground)]">No hay publicaciones disponibles</p>
        <p class="text-xs text-[var(--text-muted)] leading-relaxed">
          Prueba cambiando los filtros activos o publica un producto o asesoría para la comunidad UTP.
        </p>
        <div class="flex items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            (click)="reset.emit()"
            class="mkt-btn px-4 py-2 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] font-bold text-xs border-none shadow-none cursor-pointer active:scale-[0.97] rounded-[var(--r-button)]"
          >
            Limpiar filtros
          </button>
          <button
            type="button"
            (click)="publish.emit()"
            class="mkt-btn px-4 py-2 bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] text-[var(--bg-main)] font-bold text-xs border-none shadow-none cursor-pointer inline-flex items-center gap-1.5 active:scale-[0.97] rounded-[var(--r-button)]"
          >
            <lucide-icon name="plus" class="h-3.5 w-3.5"></lucide-icon>
            <span>Publicar</span>
          </button>
        </div>
      </div>
    } @else {
      <div class="p-3.5 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        @for (card of listings(); track card.id) {
          <app-marketplace-listing-card [card]="card" (select)="open.emit($event)" />
        }
      </div>
    }
  `,
})
export class CatalogGridComponent {
  readonly listings = input.required<readonly ListingCardVm[]>();
  readonly loading = input(false);
  readonly error = input<string | null>(null);
  readonly open = output<string>();
  readonly reset = output<void>();
  readonly publish = output<void>();
  readonly retry = output<void>();

  readonly skeletons = [1, 2, 3, 4, 5, 6];
}
