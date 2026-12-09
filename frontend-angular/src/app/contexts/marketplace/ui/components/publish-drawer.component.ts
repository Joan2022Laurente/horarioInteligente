import { ChangeDetectionStrategy, Component, HostListener, computed, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { PublishDraft } from '../../application/use-cases/publish-listing';
import { MARKETPLACE_STYLES } from '../marketplace.styles';

interface CategoryFormConfig {
  readonly itemType: 'PRODUCT' | 'SERVICE';
  readonly conditionLabel: string;
  readonly conditions: readonly { readonly value: string; readonly label: string }[];
  readonly defaultUnit: string;
  readonly titlePlaceholder: string;
}

const SERVICE_CONDITIONS: readonly { readonly value: string; readonly label: string }[] = [
  { value: 'PRESENCIAL', label: 'Presencial en campus' },
  { value: 'VIRTUAL', label: 'Virtual (Teams / Zoom)' },
  { value: 'HIBRIDO', label: 'Híbrido' },
];

const TECH_CONDITIONS: readonly { readonly value: string; readonly label: string }[] = [
  { value: 'NUEVO', label: 'Nuevo / sellado' },
  { value: 'SEMINUEVO', label: 'Seminuevo' },
  { value: 'USADO', label: 'Usado operativo' },
];

const CATEGORY_FORM_CONFIG: Record<string, CategoryFormConfig> = {
  SNACKS_FOOD: {
    itemType: 'PRODUCT',
    conditionLabel: 'Preparación / Disponibilidad',
    conditions: [
      { value: 'CASERO', label: 'Casero / hecho hoy' },
      { value: 'SELLADO', label: 'Empaque sellado' },
      { value: 'BAJO_PEDIDO', label: 'Bajo pedido' },
    ],
    defaultUnit: '/ porción',
    titlePlaceholder: 'Ej. Empanadas caseras o brownies',
  },
  CLOTHING_THRIFT: {
    itemType: 'PRODUCT',
    conditionLabel: 'Estado de la prenda',
    conditions: [
      { value: 'NUEVO', label: 'Nuevo con etiqueta' },
      { value: 'SEMINUEVO', label: 'Seminuevo' },
      { value: 'USADO', label: 'Buen estado / usado' },
    ],
    defaultUnit: '/ prenda',
    titlePlaceholder: 'Ej. Polera UTP talla M o casaca',
  },
  SECOND_HAND_TECH: {
    itemType: 'PRODUCT',
    conditionLabel: 'Estado del equipo',
    conditions: TECH_CONDITIONS,
    defaultUnit: '/ unidad',
    titlePlaceholder: 'Ej. Laptop, tablet o monitor seminuevo',
  },
  TECH_GADGETS: {
    itemType: 'PRODUCT',
    conditionLabel: 'Estado del equipo',
    conditions: TECH_CONDITIONS,
    defaultUnit: '/ unidad',
    titlePlaceholder: 'Ej. Calculadora Científica Casio fx-991LA X',
  },
  PRINTING_SUPPLIES: {
    itemType: 'PRODUCT',
    conditionLabel: 'Tipo / Estado',
    conditions: [
      { value: 'NUEVO', label: 'Nuevo' },
      { value: 'A_PEDIDO', label: 'Impresión al momento' },
      { value: 'SEMINUEVO', label: 'Seminuevo' },
    ],
    defaultUnit: '/ unidad',
    titlePlaceholder: 'Ej. Impresiones a color o anillado de tesis',
  },
  TUTORING: {
    itemType: 'SERVICE',
    conditionLabel: 'Modalidad',
    conditions: SERVICE_CONDITIONS,
    defaultUnit: '/ hora',
    titlePlaceholder: 'Ej. Asesoría en Cálculo Integral y Ecuaciones',
  },
  EXAM_PREP: {
    itemType: 'SERVICE',
    conditionLabel: 'Modalidad',
    conditions: SERVICE_CONDITIONS,
    defaultUnit: '/ hora',
    titlePlaceholder: 'Ej. Repaso intensivo para PC2 de Física II',
  },
  PROJECT_HELP: {
    itemType: 'SERVICE',
    conditionLabel: 'Modalidad de apoyo',
    conditions: [
      { value: 'VIRTUAL', label: 'Virtual (Teams / Zoom)' },
      { value: 'PRESENCIAL', label: 'Presencial en campus' },
      { value: 'HIBRIDO', label: 'Híbrido' },
    ],
    defaultUnit: '/ proyecto',
    titlePlaceholder: 'Ej. Revisión de proyecto Spring Boot o RSL',
  },
};

const DEFAULT_UNITS = new Set(['/ unidad', '/ hora', '/ porción', '/ prenda', '/ proyecto']);

@Component({
  selector: 'app-marketplace-publish-drawer',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [MARKETPLACE_STYLES],
  template: `
    <div
      class="mkt-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[var(--bg-main)] backdrop-blur-sm"
      (click)="close.emit()"
      role="dialog"
      aria-modal="true"
      aria-labelledby="publish-modal-title"
    >
      <div
        class="mkt-modal relative w-full max-w-xl bg-[var(--surface-card)] shadow-none overflow-hidden flex flex-col max-h-[90vh]"
        style="border-radius: var(--r-overlay)"
        (click)="$event.stopPropagation()"
      >
        <!-- Header -->
        <div class="flex items-center justify-between px-5 py-4">
          <div>
            <h3 id="publish-modal-title" class="text-base font-bold tracking-[-0.03em] text-[var(--foreground)]">
              Publicar en el Marketplace
            </h3>
            <p class="text-[11px] text-[var(--text-muted)] mt-0.5">
              Comparte productos, apuntes o asesorías con estudiantes UTP
            </p>
          </div>
          <button
            type="button"
            (click)="close.emit()"
            aria-label="Cerrar modal de publicación"
            class="mkt-btn h-8 w-8 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--text-muted)] hover:text-[var(--foreground)] flex items-center justify-center border-none shadow-none cursor-pointer"
            style="border-radius: var(--r-control-md)"
          >
            <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
          </button>
        </div>

        <!-- Body -->
        <div class="p-5 space-y-4 overflow-y-auto no-scrollbar text-left">
          @if (sellerHasWhatsapp() === false) {
            <div
              class="flex items-start gap-2.5 p-3.5 bg-[var(--surface-subtle)] border border-[var(--border-subtle)]"
              style="border-radius: var(--r-control-md)"
              role="status"
            >
              <lucide-icon name="info" class="h-4 w-4 text-[var(--utopik-sandy-brown)] shrink-0 mt-0.5"></lucide-icon>
              <div class="space-y-1">
                <p class="text-xs font-bold text-[var(--foreground)]">No tienes un número de WhatsApp registrado</p>
                <p class="text-[11px] leading-relaxed text-[var(--text-muted)]">
                  Sin WhatsApp, los compradores solo podrán escribirte por Teams o correo institucional, que suele tardar más.
                  La mayoría coordina ventas por WhatsApp: agrega tu número en tu perfil para vender más rápido.
                  Tu número nunca aparece en el catálogo: solo se entrega a quien te contacte desde este producto.
                </p>
              </div>
            </div>
          }
          <!-- Tipo de publicación (Segmented Control) -->
          <div class="space-y-1.5">
            <span class="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Tipo de publicación
            </span>
            <div
              class="grid grid-cols-2 gap-1 p-1 bg-[var(--surface-input)]"
              style="border-radius: var(--r-control-lg)"
            >
              <button
                type="button"
                (click)="setItemType('PRODUCT')"
                class="mkt-btn px-4 py-2 rounded-[var(--r-button)] text-xs font-bold border-none shadow-none cursor-pointer flex items-center justify-center gap-1.5 active:scale-[0.97]"
                [ngClass]="itemType() === 'PRODUCT'
                  ? 'bg-[var(--accent-lime)] text-[var(--bg-main)]'
                  : 'bg-transparent text-[var(--text-muted)] hover:text-[var(--foreground)]'"
              >
                <lucide-icon name="package" class="h-3.5 w-3.5"></lucide-icon>
                <span>Producto</span>
              </button>
              <button
                type="button"
                (click)="setItemType('SERVICE')"
                class="mkt-btn px-4 py-2 rounded-[var(--r-button)] text-xs font-bold border-none shadow-none cursor-pointer flex items-center justify-center gap-1.5 active:scale-[0.97]"
                [ngClass]="itemType() === 'SERVICE'
                  ? 'bg-[var(--accent-lime)] text-[var(--bg-main)]'
                  : 'bg-transparent text-[var(--text-muted)] hover:text-[var(--foreground)]'"
              >
                <lucide-icon name="graduation-cap" class="h-3.5 w-3.5"></lucide-icon>
                <span>Servicio / Tutoría</span>
              </button>
            </div>
          </div>

          <!-- Categoría y Condición -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label class="block space-y-1.5 text-xs font-semibold text-[var(--text-muted)]">
              <span>Categoría</span>
              <div class="relative">
                <select
                  #cat
                  [value]="selectedCategory()"
                  (change)="onCategoryChange(cat.value)"
                  class="w-full bg-[var(--surface-input)] px-3 py-2 text-xs text-[var(--foreground)] outline-none appearance-none pr-8 cursor-pointer transition"
                  style="border-radius: var(--r-control-md)"
                >
                  @for (c of publishableCategories(); track c.id) {
                    <option [value]="c.id" class="bg-[var(--surface-input)] text-[var(--foreground)]">{{ c.label }}</option>
                  }
                </select>
                <lucide-icon name="chevron-down" class="h-3.5 w-3.5 text-[var(--text-muted)] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"></lucide-icon>
              </div>
            </label>

            @if (activeConfig(); as cfg) {
              <label class="block space-y-1.5 text-xs font-semibold text-[var(--text-muted)]">
                <span>{{ cfg.conditionLabel }}</span>
                <div class="relative">
                  <select
                    #conditionSelect
                    [value]="selectedCondition()"
                    (change)="selectedCondition.set(conditionSelect.value)"
                    class="w-full bg-[var(--surface-input)] px-3 py-2 text-xs text-[var(--foreground)] outline-none appearance-none pr-8 cursor-pointer transition"
                    style="border-radius: var(--r-control-md)"
                  >
                    @for (opt of cfg.conditions; track opt.value) {
                      <option [value]="opt.value" class="bg-[var(--surface-input)] text-[var(--foreground)]">{{ opt.label }}</option>
                    }
                  </select>
                  <lucide-icon name="chevron-down" class="h-3.5 w-3.5 text-[var(--text-muted)] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"></lucide-icon>
                </div>
              </label>
            }
          </div>

          <!-- Título -->
          <label class="block space-y-1.5 text-xs font-semibold text-[var(--text-muted)]">
            <span>Título <span class="text-[var(--accent-orange)]">*</span></span>
            <input
              #titleInput
              type="text"
              maxlength="120"
              [value]="title()"
              (input)="title.set(titleInput.value); validationError.set(null)"
              [placeholder]="activeConfig().titlePlaceholder"
              class="w-full bg-[var(--surface-input)] px-3 py-2.5 text-xs text-[var(--foreground)] placeholder:text-[var(--text-muted)] outline-none transition"
              style="border-radius: var(--r-control-md)"
            />
          </label>

          <!-- Descripción -->
          <label class="block space-y-1.5 text-xs font-semibold text-[var(--text-muted)]">
            <span>Descripción</span>
            <textarea
              #descInput
              rows="3"
              maxlength="600"
              [value]="description()"
              (input)="description.set(descInput.value)"
              placeholder="Detalla características, horarios disponibles o condiciones de entrega..."
              class="w-full bg-[var(--surface-input)] px-3 py-2 text-xs text-[var(--foreground)] placeholder:text-[var(--text-muted)] outline-none resize-none transition"
              style="border-radius: var(--r-control-md)"
            ></textarea>
          </label>

          <!-- Asignatura -->
           <label class="block space-y-1.5 text-xs font-semibold text-[var(--text-muted)]">
             <span>Asignatura (opcional)</span>
             <input
               #courseInput
               type="text"
               maxlength="128"
               [value]="courseName()"
               (input)="courseName.set(courseInput.value)"
               placeholder="Ej. Servicios Cloud"
               class="w-full bg-[var(--surface-input)] px-3 py-2 text-xs text-[var(--foreground)] placeholder:text-[var(--text-muted)] outline-none transition"
               style="border-radius: var(--r-control-md)"
             />
           </label>

           <!-- Precio, Unidad y Entrega -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label class="block space-y-1.5 text-xs font-semibold text-[var(--text-muted)]">
              <span>Precio (S/) <span class="text-[var(--accent-orange)]">*</span></span>
              <input
                #priceInput
                type="number"
                min="0.10"
                step="0.50"
                [value]="price()"
                (input)="price.set(priceInput.value); validationError.set(null)"
                placeholder="25.00"
                class="w-full bg-[var(--surface-input)] px-3 py-2 text-xs text-[var(--foreground)] placeholder:text-[var(--text-muted)] outline-none transition"
                style="border-radius: var(--r-control-md)"
              />
            </label>

            <label class="block space-y-1.5 text-xs font-semibold text-[var(--text-muted)]">
              <span>Unidad</span>
              <input
                #unitInput
                type="text"
                maxlength="30"
                [value]="unit()"
                (input)="unit.set(unitInput.value)"
                [placeholder]="activeConfig().defaultUnit"
                class="w-full bg-[var(--surface-input)] px-3 py-2 text-xs text-[var(--foreground)] placeholder:text-[var(--text-muted)] outline-none transition"
                style="border-radius: var(--r-control-md)"
              />
            </label>

            <label class="block space-y-1.5 text-xs font-semibold text-[var(--text-muted)]">
              <span>Punto de entrega</span>
              <input
                #locationInput
                type="text"
                maxlength="100"
                [value]="location()"
                (input)="location.set(locationInput.value)"
                placeholder="Torre A, Biblioteca..."
                class="w-full bg-[var(--surface-input)] px-3 py-2 text-xs text-[var(--foreground)] placeholder:text-[var(--text-muted)] outline-none transition"
                style="border-radius: var(--r-control-md)"
              />
            </label>
          </div>

          <!-- Imagen Real (Archivo o URL) -->
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-[var(--text-muted)]">
                Foto real <span class="text-[var(--accent-orange)]">*</span>
              </span>
              <button
                type="button"
                (click)="toggleUrlMode()"
                class="mkt-btn text-[11px] font-medium text-[var(--accent-lime)] hover:underline bg-transparent border-none cursor-pointer p-0 rounded-[var(--r-button)]"
              >
                {{ useManualUrl() ? 'Subir archivo desde dispositivo' : 'Usar enlace URL de imagen' }}
              </button>
            </div>

            @if (!useManualUrl()) {
              @if (previewUrl()) {
                <div
                  class="flex items-center gap-3 p-2.5 bg-[var(--surface-input)]"
                  style="border-radius: var(--r-control-md)"
                >
                  <img
                    [src]="previewUrl()!"
                    alt="Vista previa de publicación"
                    class="h-16 w-16 object-cover shrink-0"
                    style="border-radius: var(--r-control-sm)"
                  />
                  <div class="min-w-0 flex-1">
                    <p class="text-xs font-semibold text-[var(--foreground)] truncate">{{ selectedFileName() || 'Imagen lista' }}</p>
                    <p class="text-[11px] text-[var(--text-muted)] mt-0.5">
                      {{ uploading() ? 'Optimizando a WebP…' : 'Imagen optimizada y lista para publicar' }}
                    </p>
                  </div>
                  <button
                    type="button"
                    (click)="clearSelectedFile()"
                    class="mkt-btn px-4 py-2 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-[11px] font-semibold border-none shadow-none cursor-pointer active:scale-[0.97] rounded-[var(--r-button)]"
                  >
                    Quitar
                  </button>
                </div>
              } @else {
                <label
                  class="flex flex-col items-center justify-center gap-1.5 p-5 bg-[var(--surface-input)] cursor-pointer transition text-center"
                  style="border-radius: var(--r-control-lg)"
                  (dragover)="onDragOver($event)"
                  (drop)="onDrop($event)"
                >
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    (change)="onFile($event)"
                    class="hidden"
                  />
                  <div
                    class="h-9 w-9 bg-[var(--surface-subtle)] flex items-center justify-center text-[var(--accent-lime)] border-none"
                    style="border-radius: var(--r-control-md)"
                  >
                    <lucide-icon name="image-plus" class="h-4 w-4"></lucide-icon>
                  </div>
                  <span class="text-xs font-semibold text-[var(--foreground)]">Haz clic o arrastra una imagen aquí</span>
                  <span class="text-[11px] text-[var(--text-muted)]">PNG, JPG o WebP. Se comprime automáticamente.</span>
                </label>
              }
            } @else {
              <div class="space-y-2">
                <input
                  #manualUrlInput
                  type="url"
                  [value]="manualUrl()"
                  (input)="manualUrl.set(manualUrlInput.value); validationError.set(null)"
                  placeholder="https://..."
                  class="w-full bg-[var(--surface-input)] px-3 py-2 text-xs text-[var(--foreground)] placeholder:text-[var(--text-muted)] outline-none transition"
                  style="border-radius: var(--r-control-md)"
                />
                @if (manualUrl().trim().startsWith('http')) {
                  <div class="flex items-center gap-2.5">
                    <img
                      [src]="manualUrl().trim()"
                      alt="Vista previa URL"
                      class="h-14 w-14 object-cover bg-[var(--surface-input)]"
                      style="border-radius: var(--r-control-sm)"
                    />
                    <span class="text-[11px] text-[var(--text-muted)]">Vista previa desde URL externa</span>
                  </div>
                }
              </div>
            }
          </div>

          <!-- Mensajes de Error -->
          @if (validationError() || error()) {
            <div
              class="p-3 bg-[var(--surface-subtle)] flex items-center gap-2 text-xs text-[var(--foreground)] shadow-none"
              style="border-radius: var(--r-control-md)"
            >
              <lucide-icon name="info" class="h-4 w-4 shrink-0 text-[var(--accent-orange)]"></lucide-icon>
              <span>{{ validationError() || error() }}</span>
            </div>
          }
        </div>

        <!-- Footer -->
        <div class="flex items-center justify-end gap-2.5 px-5 py-3.5">
          <button
            type="button"
            (click)="close.emit()"
            class="mkt-btn px-4 py-2 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-xs font-bold border-none shadow-none cursor-pointer active:scale-[0.97] rounded-[var(--r-button)]"
          >
            Cancelar
          </button>
          <button
            type="button"
            [disabled]="publishing() || uploading()"
            (click)="submitDraft()"
            class="mkt-btn px-4 py-2 bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] text-[var(--bg-main)] text-xs font-bold border-none shadow-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5 active:scale-[0.97] rounded-[var(--r-button)]"
          >
            @if (publishing()) {
              <span>Publicando…</span>
            } @else {
              <lucide-icon name="check" class="h-3.5 w-3.5"></lucide-icon>
              <span>Publicar ahora</span>
            }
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
  /** null = dato desconocido (no advertir); false = sin WhatsApp registrado. */
  readonly sellerHasWhatsapp = input<boolean | null>(null);

  readonly close = output<void>();
  readonly submit = output<PublishDraft>();
  readonly fileSelected = output<File>();
  readonly fileCleared = output<void>();

  readonly itemType = signal<'PRODUCT' | 'SERVICE'>('PRODUCT');
  readonly selectedCategory = signal('TECH_GADGETS');
  readonly selectedCondition = signal('SEMINUEVO');
  readonly title = signal('');
  readonly description = signal('');
  readonly price = signal('');
  readonly unit = signal('/ unidad');
  readonly location = signal('');
  readonly courseName = signal('');
  readonly useManualUrl = signal(false);
  readonly manualUrl = signal('');
  readonly selectedFileName = signal<string | null>(null);
  readonly validationError = signal<string | null>(null);

  readonly publishableCategories = computed(() => {
    const type = this.itemType();
    return this.categories().filter((c) => c.id !== 'ALL' && CATEGORY_FORM_CONFIG[c.id]?.itemType === type);
  });

  readonly activeConfig = computed<CategoryFormConfig>(() => {
    const config = CATEGORY_FORM_CONFIG[this.selectedCategory()];
    if (!config) throw new Error(`Categoría de Marketplace sin configuración: ${this.selectedCategory()}`);
    return config;
  });

  private selectedFile: File | null = null;

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.close.emit();
  }

  setItemType(type: 'PRODUCT' | 'SERVICE'): void {
    this.itemType.set(type);
    const valid = this.publishableCategories();
    if (!valid.some((c) => c.id === this.selectedCategory()) && valid.length > 0) {
      this.onCategoryChange(valid[0].id);
      return;
    }
    this.syncDefaultsForCategory(this.selectedCategory());
  }

  onCategoryChange(categoryId: string): void {
    this.selectedCategory.set(categoryId);
    this.syncDefaultsForCategory(categoryId);
  }

  private syncDefaultsForCategory(categoryId: string): void {
    const cfg = CATEGORY_FORM_CONFIG[categoryId];
    if (!cfg) return;
    if (!cfg.conditions.some((opt) => opt.value === this.selectedCondition())) {
      this.selectedCondition.set(cfg.conditions[0].value);
    }
    const currentUnit = this.unit().trim();
    if (!currentUnit || DEFAULT_UNITS.has(currentUnit)) {
      this.unit.set(cfg.defaultUnit);
    }
  }

  toggleUrlMode(): void {
    this.useManualUrl.update((v) => !v);
    this.validationError.set(null);
  }

  onFile(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      this.acceptFile(file);
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    const file = event.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('image/')) {
      this.acceptFile(file);
    }
  }

  clearSelectedFile(): void {
    this.selectedFile = null;
    this.selectedFileName.set(null);
    this.fileCleared.emit();
  }

  private acceptFile(file: File): void {
    if (!file.type.startsWith('image/')) {
      this.validationError.set('El archivo debe ser una imagen PNG, JPG o WebP.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      this.validationError.set('La imagen no puede exceder 10 MB.');
      return;
    }
    this.selectedFile = file;
    this.selectedFileName.set(file.name);
    this.validationError.set(null);
    this.fileSelected.emit(file);
  }

  submitDraft(): void {
    const cleanTitle = this.title().trim();
    if (!cleanTitle) {
      this.validationError.set('Ingresa un título para tu publicación.');
      return;
    }

    const numericPrice = Number(this.price());
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      this.validationError.set('Ingresa un precio válido mayor a S/ 0.00.');
      return;
    }

    const trimmedUrl = this.useManualUrl() ? this.manualUrl().trim() : '';
    if (!this.selectedFile && !trimmedUrl) {
      this.validationError.set('Agrega una foto real o una URL de imagen válida.');
      return;
    }

    if (this.useManualUrl() && trimmedUrl && !/^https?:\/\/.+/i.test(trimmedUrl)) {
      this.validationError.set('La URL de la imagen debe comenzar con http:// o https://.');
      return;
    }

    this.validationError.set(null);
    this.submit.emit({
      category: this.selectedCategory(),
      itemType: this.itemType(),
      title: cleanTitle,
      description: this.description().trim(),
      price: numericPrice,
      unit: this.unit().trim() || null,
      condition: this.selectedCondition().trim() || null,
      location: this.location().trim() || null,
      courseName: this.courseName().trim() || null,
      file: this.useManualUrl() ? null : this.selectedFile,
      manualUrl: this.useManualUrl() ? trimmedUrl : null,
    });
  }
}
