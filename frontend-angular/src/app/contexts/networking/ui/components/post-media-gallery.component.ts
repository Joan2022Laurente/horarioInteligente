import { ChangeDetectionStrategy, Component, HostListener, computed, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { NetworkingPostMediaRow } from '@domain/models/matching';

/**
 * Galería de adjuntos de una publicación: miniaturas en el feed (lazy) y
 * lightbox con el original optimizado al hacer clic. Sin videos en V1:
 * la subida de video está desactivada y el servidor la rechaza.
 */
@Component({
  selector: 'app-post-media-gallery',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (media().length === 1) {
      @let item = media()[0];
      <button
        type="button"
        (click)="open(0)"
        class="block w-full cursor-pointer overflow-hidden bg-[var(--surface-subtle)]"
        style="border-radius: var(--r-control-md)"
        [attr.aria-label]="'Ver imagen adjunta de ' + authorName()">
        <img
          [src]="item.thumbnail_url || item.original_url"
          [alt]="altText()"
          loading="lazy"
          decoding="async"
          class="block h-auto w-full object-cover"
          [style.aspect-ratio]="aspect(item)"
          [class.max-h-96]="item.width != null && item.height != null" />
      </button>
    } @else if (media().length > 1) {
      <div class="grid grid-cols-2 gap-2" role="group" [attr.aria-label]="'Imágenes adjuntas de ' + authorName()">
        @for (item of media(); track item.id; let i = $index) {
          <button
            type="button"
            (click)="open(i)"
            class="block cursor-pointer overflow-hidden bg-[var(--surface-subtle)]"
            style="border-radius: var(--r-control-md)"
            [attr.aria-label]="'Ver imagen ' + (i + 1) + ' adjunta de ' + authorName()">
            <img
              [src]="item.thumbnail_url || item.original_url"
              [alt]="altText()"
              loading="lazy"
              decoding="async"
              class="block h-auto w-full object-cover"
              [style.aspect-ratio]="aspect(item) ?? '4 / 3'"/>
          </button>
        }
      </div>
    }

    @if (selectedIndex() !== null) {
      @let current = media()[selectedIndex()!];
      <div
        class="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="altText()"
        (click)="close()">
        <button
          type="button"
          (click)="$event.stopPropagation(); close()"
          class="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center bg-[var(--surface-card)] text-[var(--foreground)] cursor-pointer"
          style="border-radius: var(--r-badge)"
          aria-label="Cerrar vista ampliada">
          <lucide-icon name="x" class="h-5 w-5"></lucide-icon>
        </button>

        @if (media().length > 1) {
          <button
            type="button"
            (click)="$event.stopPropagation(); step(-1)"
            class="absolute left-4 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center bg-[var(--surface-card)] text-[var(--foreground)] cursor-pointer"
            style="border-radius: var(--r-badge)"
            aria-label="Imagen anterior">
            <lucide-icon name="chevron-left" class="h-5 w-5"></lucide-icon>
          </button>
          <button
            type="button"
            (click)="$event.stopPropagation(); step(1)"
            class="absolute right-4 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center bg-[var(--surface-card)] text-[var(--foreground)] cursor-pointer"
            style="border-radius: var(--r-badge)"
            aria-label="Imagen siguiente">
            <lucide-icon name="chevron-right" class="h-5 w-5"></lucide-icon>
          </button>
        }

        <figure class="max-w-5xl" (click)="$event.stopPropagation()">
          <img
            [src]="current.original_url"
            [alt]="altText()"
            class="max-h-[84vh] w-auto max-w-full object-contain"
            style="border-radius: var(--r-control-md)" />
          <figcaption class="mt-2 flex items-center justify-between text-[11px] text-white/80">
            <span>{{ authorName() }}</span>
            @if (media().length > 1) {
              <span class="tabular-nums">{{ selectedIndex()! + 1 }} / {{ media().length }}</span>
            }
          </figcaption>
        </figure>
      </div>
    }
  `,
})
export class PostMediaGalleryComponent {
  readonly media = input.required<readonly NetworkingPostMediaRow[]>();
  readonly authorName = input('');

  readonly selectedIndex = signal<number | null>(null);
  readonly altText = computed(() =>
    this.authorName() ? `Imagen adjunta en la publicación de ${this.authorName()}` : 'Imagen adjunta en la publicación');

  aspect(item: NetworkingPostMediaRow): string | null {
    return item.width && item.height ? `${item.width} / ${item.height}` : null;
  }

  thumbOf(item: NetworkingPostMediaRow): string {
    return item.thumbnail_url || item.original_url;
  }

  open(index: number): void {
    this.selectedIndex.set(index);
  }

  close(): void {
    this.selectedIndex.set(null);
  }

  step(delta: number): void {
    const current = this.selectedIndex();
    const total = this.media().length;
    if (current === null || total <= 1) return;
    this.selectedIndex.set((current + delta + total) % total);
  }

  @HostListener('window:keydown.escape')
  onEscape(): void {
    this.close();
  }

  @HostListener('window:keydown.arrowleft')
  onArrowLeft(): void {
    if (this.selectedIndex() !== null) this.step(-1);
  }

  @HostListener('window:keydown.arrowright')
  onArrowRight(): void {
    if (this.selectedIndex() !== null) this.step(1);
  }
}
