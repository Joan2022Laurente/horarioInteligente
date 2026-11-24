import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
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
        <label class="field-label" for="phone">WhatsApp de contacto</label>
        <div class="field-wrapper" [class.bad]="phoneError()">
          <lucide-icon name="phone" class="h-4 w-4 text-[var(--text-muted)] shrink-0"></lucide-icon>
          <span class="text-sm font-semibold text-[var(--text-muted)] select-none">+51</span>
          <input id="phone" name="phone" [value]="phone()" (input)="phoneChange.emit(phoneValue($event))"
                 inputmode="numeric" pattern="[0-9]*" maxlength="9" enterkeyhint="next" autocomplete="tel"
                 placeholder="987654321" class="field-input" />
        </div>
        @if (phoneError()) { <p class="text-xs text-rose-400 mt-1">{{ phoneError() }}</p> }
      </div>
      <div>
        <label class="field-label" for="campusLoc">Punto de entrega en campus</label>
        <div class="field-wrapper">
          <lucide-icon name="map-pin" class="h-4 w-4 text-[var(--text-muted)] shrink-0"></lucide-icon>
          <input id="campusLoc" name="campusLoc" [value]="campusLocation()" (input)="campusChange.emit(inputValue($event))"
                 maxlength="100" enterkeyhint="next" autocomplete="off"
                 placeholder="Punto de entrega en campus" class="field-input" />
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
        @if (socialError()) { <p class="text-xs text-rose-400 mt-1">{{ socialError() }}</p> }
      </div>
      <div>
        <label class="field-label" for="bio">Presentación breve</label>
        <div class="field-wrapper py-1" style="align-items: flex-start">
          <textarea id="bio" name="bio" rows="2" maxlength="160" [value]="bio()" (input)="bioChange.emit(inputValue($event))"
                    enterkeyhint="done"
                    placeholder="Cuéntales qué vendes o en qué áreas te gustaría colaborar…" class="field-input resize-none"></textarea>
        </div>
      </div>
      @if (error()) { <p class="text-xs text-rose-400">{{ error() }}</p> }
      <button type="submit" [disabled]="saving()"
              class="btn-primary-action px-6 py-3 flex items-center gap-2 text-sm cursor-pointer disabled:opacity-50">
        <lucide-icon [name]="saving() ? 'loader-2' : 'check'" class="h-4 w-4" [class.animate-spin]="saving()"></lucide-icon>
        {{ saving() ? 'Guardando…' : 'Guardar cambios' }}
      </button>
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
  readonly error = input<string | null>(null);

  readonly phoneChange = output<string>();
  readonly socialChange = output<string>();
  readonly campusChange = output<string>();
  readonly bioChange = output<string>();
  readonly save = output<Event>();

  phoneValue(event: Event): string { return (event.target as HTMLInputElement).value.replace(/\D/g, ''); }
  inputValue(event: Event): string { return (event.target as HTMLInputElement).value; }
}
