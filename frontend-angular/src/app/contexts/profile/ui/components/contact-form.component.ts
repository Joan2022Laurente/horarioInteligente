import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { PROFILE_STYLES } from '../profile.styles';

/** Dumb: formulario de contacto y comercio. Emite cambios, no llama a red. */
@Component({
  selector: 'app-profile-contact-form',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [PROFILE_STYLES],
  template: `
    <form (submit)="save.emit($event)" class="mt-6 space-y-5" novalidate>
      <div>
        <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <label class="field-label !mb-0" for="phone">WhatsApp de contacto</label>
          @if (isValidWhatsapp()) {
            <span
              class="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold bg-[var(--accent-lime)]/10 text-[var(--accent-lime)] border border-[var(--accent-lime)]/25"
              style="border-radius: var(--r-control-xs)"
            >
              <lucide-icon name="check" class="h-3 w-3"></lucide-icon>
              <span>Activo en Marketplace</span>
            </span>
          } @else {
            <span
              class="px-2 py-0.5 text-[10px] font-semibold text-[var(--text-muted)] bg-[var(--surface-subtle)] border border-[var(--border-subtle)]"
              style="border-radius: var(--r-control-xs)"
            >
              Sin configurar
            </span>
          }
        </div>
        <div class="field-wrapper" [class.bad]="phoneError()">
          <lucide-icon name="phone" class="h-4 w-4 text-[var(--text-muted)] shrink-0"></lucide-icon>
          <span class="text-sm font-semibold text-[var(--text-muted)] select-none border-r border-[var(--border-subtle)] pr-2">+51</span>
          <input id="phone" name="phone" [value]="phone()" (input)="phoneChange.emit(phoneValue($event))"
                 inputmode="numeric" pattern="[0-9]*" maxlength="9" enterkeyhint="next" autocomplete="tel"
                 placeholder="987654321" class="field-input" />
        </div>
        @if (phoneError()) {
          <p class="text-xs text-rose-400 mt-1.5">{{ phoneError() }}</p>
        } @else {
          <p class="text-[11px] text-[var(--text-muted)] mt-1.5 leading-relaxed">
            @if (isValidWhatsapp()) {
              Enlace directo activo: <span class="font-mono text-white">wa.me/51{{ phone() }}</span> cuando soliciten tus productos.
            } @else {
              Registra tu número de 9 dígitos para recibir pedidos directos por WhatsApp desde el Marketplace.
            }
          </p>
        }
      </div>

      <div>
        <div class="flex items-center justify-between gap-2 mb-1.5">
          <label class="field-label !mb-0" for="campusLoc">Punto de entrega habitual en campus</label>
          <span class="text-[10px] font-mono text-[var(--text-muted)]">{{ campusLocation().length }}/100</span>
        </div>
        <div class="field-wrapper">
          <lucide-icon name="map-pin" class="h-4 w-4 text-[var(--text-muted)] shrink-0"></lucide-icon>
          <input id="campusLoc" name="campusLoc" [value]="campusLocation()" (input)="campusChange.emit(inputValue($event))"
                 maxlength="100" enterkeyhint="next" autocomplete="off"
                 placeholder="Ej. Torre A - Piso 3 o Biblioteca Central" class="field-input" />
        </div>
      </div>

      <div>
        <label class="field-label" for="social">Enlace social o portafolio</label>
        <div class="field-wrapper" [class.bad]="socialError()">
          <lucide-icon name="globe" class="h-4 w-4 text-[var(--text-muted)] shrink-0"></lucide-icon>
          <input id="social" name="social" type="url" [value]="socialLink()" (input)="socialChange.emit(inputValue($event))"
                 enterkeyhint="next" autocomplete="url" autocapitalize="none" autocorrect="off"
                 placeholder="https://linkedin.com/in/tu-perfil" class="field-input" />
        </div>
        @if (socialError()) { <p class="text-xs text-rose-400 mt-1.5">{{ socialError() }}</p> }
      </div>

      <div>
        <div class="flex items-center justify-between gap-2 mb-1.5">
          <label class="field-label !mb-0" for="bio">Presentación breve</label>
          <span class="text-[10px] font-mono text-[var(--text-muted)]">{{ bio().length }}/160</span>
        </div>
        <div class="field-wrapper py-1" style="align-items: flex-start">
          <textarea id="bio" name="bio" rows="2" maxlength="160" [value]="bio()" (input)="bioChange.emit(inputValue($event))"
                    enterkeyhint="done"
                    placeholder="Cuéntales qué vendes o en qué áreas te gustaría colaborar…" class="field-input resize-none"></textarea>
        </div>
      </div>

      @if (error()) {
        <div class="p-3 bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300 flex items-center gap-2" style="border-radius: var(--r-control-md)">
          <lucide-icon name="info" class="h-4 w-4 shrink-0 text-rose-400"></lucide-icon>
          <span>{{ error() }}</span>
        </div>
      }

      @if (saveSuccess()) {
        <div class="p-3 bg-[var(--accent-lime)]/10 border border-[var(--accent-lime)]/25 text-xs text-[var(--accent-lime)] flex items-center gap-2" style="border-radius: var(--r-control-md)">
          <lucide-icon name="check" class="h-4 w-4 shrink-0"></lucide-icon>
          <span>Cambios guardados y sincronizados con tu perfil y Marketplace.</span>
        </div>
      }

      <div class="pt-1 flex flex-wrap items-center gap-3">
        <button type="submit" [disabled]="saving()"
                class="btn-primary-action w-full sm:w-auto px-6 py-3 flex items-center justify-center gap-2 text-sm cursor-pointer disabled:opacity-50">
          <lucide-icon [name]="saving() ? 'loader-2' : 'check'" class="h-4 w-4" [class.animate-spin]="saving()"></lucide-icon>
          <span>{{ saving() ? 'Guardando…' : 'Guardar cambios' }}</span>
        </button>
      </div>
    </form>
  `,
})
export class ContactFormComponent {
  readonly phone = input('');
  readonly socialLink = input('');
  readonly campusLocation = input('');
  readonly bio = input('');
  readonly phoneError = input<string | null>(null);
  readonly socialError = input<string | null>(null);
  readonly saving = input(false);
  readonly saveSuccess = input(false);
  readonly error = input<string | null>(null);

  readonly phoneChange = output<string>();
  readonly socialChange = output<string>();
  readonly campusChange = output<string>();
  readonly bioChange = output<string>();
  readonly save = output<Event>();

  readonly isValidWhatsapp = computed(() => /^9\d{8}$/.test(this.phone().trim()));

  phoneValue(event: Event): string { return (event.target as HTMLInputElement).value.replace(/\D/g, ''); }
  inputValue(event: Event): string { return (event.target as HTMLInputElement).value; }
}
