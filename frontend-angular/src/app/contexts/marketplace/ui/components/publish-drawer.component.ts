import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { PublishDraft } from '../../application/use-cases/publish-listing';
@Component({
  selector: 'app-marketplace-publish-drawer',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md" (click)="close.emit()">
      <div class="relative w-full max-w-xl r-card bg-[var(--surface-card)] border border-[var(--border-subtle)] p-6 space-y-3 max-h-[90vh] overflow-y-auto" (click)="$event.stopPropagation()">
        <div class="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <h3 class="text-base font-bold text-[var(--foreground)]">Publicar en el Marketplace</h3>
          <button (click)="close.emit()" aria-label="Cerrar" class="h-8 w-8 r-control-md bg-white/5 text-[var(--text-muted)] cursor-pointer border-none">
            <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
          </button>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <label class="space-y-1 text-xs font-semibold text-[var(--text-muted)]">Categoría
            <select #cat class="w-full r-control-md bg-[var(--surface-input)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-[var(--foreground)]">
              @for (c of categories(); track c.id) { <option [value]="c.id" [selected]="c.id === 'CLOTHING_THRIFT'">{{ c.label }}</option> }
            </select>
          </label>
          <label class="space-y-1 text-xs font-semibold text-[var(--text-muted)]">Tipo
            <select #kind class="w-full r-control-md bg-[var(--surface-input)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-[var(--foreground)]">
              <option value="PRODUCT">Producto</option><option value="SERVICE">Servicio</option>
            </select>
          </label>
        </div>
        <label class="block space-y-1 text-xs font-semibold text-[var(--text-muted)]">Título
          <input #title type="text" class="w-full r-control-md bg-[var(--surface-input)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-[var(--foreground)]" />
        </label>
        <label class="block space-y-1 text-xs font-semibold text-[var(--text-muted)]">Descripción
          <textarea #desc rows="2" class="w-full r-control-md bg-[var(--surface-input)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-[var(--foreground)] resize-none"></textarea>
        </label>
        <div class="grid grid-cols-2 gap-3">
          <label class="space-y-1 text-xs font-semibold text-[var(--text-muted)]">Precio (S/)
            <input #price type="number" min="0.01" step="0.01" class="w-full r-control-md bg-[var(--surface-input)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-[var(--foreground)]" />
          </label>
          <label class="space-y-1 text-xs font-semibold text-[var(--text-muted)]">Unidad
            <input #unit type="text" class="w-full r-control-md bg-[var(--surface-input)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-[var(--foreground)]" />
          </label>
          <label class="space-y-1 text-xs font-semibold text-[var(--text-muted)]">Punto de entrega en campus
            <input #location type="text" maxlength="100" placeholder="Punto de entrega" class="w-full r-control-md bg-[var(--surface-input)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-[var(--foreground)]" />
          </label>
          <label class="space-y-1 text-xs font-semibold text-[var(--text-muted)]">Condición
            <select #condition class="w-full r-control-md bg-[var(--surface-input)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-[var(--foreground)]">
              <option value="NUEVO">Nuevo</option><option value="SEMINUEVO">Seminuevo</option><option value="USADO">Usado</option><option value="CASERO">Casero / del día</option>
            </select>
          </label>
        </div>
        <label class="block space-y-1 text-xs font-semibold text-[var(--text-muted)]">Foto real
          <input type="file" accept="image/png,image/jpeg,image/webp" (change)="onFile($event)" class="w-full text-[11px] file:mr-3 file:r-control-sm file:bg-white/10 file:text-[var(--foreground)] file:border-none file:px-3 file:py-1.5 file:cursor-pointer" />
        </label>
        @if (uploading()) { <p class="text-[11px] text-[var(--accent-lime)]">Procesando imagen…</p> }
        @if (previewUrl()) { <img [src]="previewUrl()!" alt="Vista previa" class="h-20 w-20 r-control-md object-cover border border-[var(--border-subtle)]" /> }
        @if (error()) { <p class="text-xs text-rose-400">{{ error() }}</p> }
        <div class="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
          <button (click)="close.emit()" class="px-4 py-2 r-control-md bg-white/10 text-[var(--foreground)] text-xs font-bold border-none cursor-pointer">Cancelar</button>
          <button [disabled]="publishing()" (click)="submitDraft(cat.value, kind.value, title.value, desc.value, price.value, unit.value, location.value, condition.value)"
                  class="px-5 py-2 r-control-md bg-[var(--accent-lime)] text-black text-xs font-bold border-none cursor-pointer disabled:opacity-40">
            {{ publishing() ? 'Publicando…' : 'Publicar' }}
          </button>
        </div>
      </div>
    </div>
  `,
})
export class PublishDrawerComponent {
  readonly categories = input.required<readonly { id: string; label: string }[]>();
  readonly publishing = input(false);
  readonly uploading = input(false);
  readonly previewUrl = input<string | null>(null);
  readonly error = input<string | null>(null);

  readonly close = output<void>();
  readonly submit = output<PublishDraft>();
  readonly fileSelected = output<File>();

  private selectedFile: File | null = null;

  onFile(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) { this.selectedFile = file; this.fileSelected.emit(file); }
  }

  submitDraft(category: string, itemType: string, title: string, description: string, price: string, unit: string, location: string, condition: string): void {
    this.submit.emit({
      category,
      itemType: itemType === 'SERVICE' ? 'SERVICE' : 'PRODUCT',
      title, description,
      price: Number(price),
      unit: unit.trim() || null,
      condition: condition.trim() || null,
      location: location.trim() || null,
      file: this.selectedFile,
      manualUrl: null,
    });
  }
}
