import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ListingCardVm } from '../../application/view-models/listing.view-model';
import { ListingCardComponent } from './listing-card.component';

/** Dumb: rejilla del catálogo, estados vacíos y de error. */
@Component({
  selector: 'app-marketplace-catalog-grid',
  standalone: true,
  imports: [ListingCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading()) {
      <div class="p-12 text-center text-sm text-[var(--text-muted)]">Cargando publicaciones reales…</div>
    } @else if (error()) {
      <div class="p-12 text-center space-y-2">
        <p class="text-sm font-bold text-[var(--foreground)]">No se pudo cargar el marketplace</p>
        <p class="text-xs text-[var(--text-muted)]">{{ error() }}</p>
      </div>
    } @else if (listings().length === 0) {
      <div class="p-12 text-center space-y-2">
        <p class="text-sm font-bold text-white">No hay publicaciones disponibles</p>
        <p class="text-xs text-neutral-500">Prueba cambiando los filtros o sé el primero en publicar un producto o asesoría.</p>
        <div class="flex items-center justify-center gap-2 mt-2 pt-2">
          <button 
            type="button"
            (click)="reset.emit()"
            class="px-4 py-1.5 r-control-sm bg-white text-black font-bold text-xs border-none cursor-pointer hover:bg-neutral-200 transition"
          >
            Limpiar filtros
          </button>
          <button 
            type="button"
            (click)="publish.emit()"
            class="px-4 py-1.5 r-control-sm bg-[var(--accent-lime)] hover:bg-[#c8f76e] text-black font-extrabold text-xs border-none cursor-pointer transition shadow-sm"
          >
            + Publicar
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
}
