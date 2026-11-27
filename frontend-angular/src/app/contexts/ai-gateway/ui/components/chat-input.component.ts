import { ChangeDetectionStrategy, Component, ElementRef, ViewChild, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { CHAT_HOST_BLOCK } from '../ai-chat.styles';

/** Dumb: compositor del copiloto con foco gestionado y protección táctil móvil. */
@Component({
  selector: 'app-ai-chat-input',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [CHAT_HOST_BLOCK],
  template: `
    <form class="chat-composer" (submit)="send.emit($event)" novalidate>
      <div class="chat-input-shell">
        <input
          #field
          type="text"
          class="chat-input-field"
          [value]="value()"
          (input)="valueChange.emit(field.value)"
          placeholder="Pregunta sobre tu sílabo, horarios o tareas…"
          enterkeyhint="send"
          autocomplete="off"
          autocapitalize="sentences"
          aria-label="Mensaje para el copiloto" />
        <button
          type="submit"
          class="btn-send-action"
          [disabled]="loading() || !value().trim()"
          [attr.aria-label]="loading() ? 'Enviando mensaje' : 'Enviar mensaje'"
          [title]="loading() ? 'Enviando…' : 'Enviar'">
          <span class="send-glyph" [class.animate-spin]="loading()">
            <lucide-icon [name]="loading() ? 'loader-2' : 'arrow-up'" class="h-4 w-4"></lucide-icon>
          </span>
        </button>
      </div>

      <p class="chat-hint">
        <span class="chat-hint-keys"><kbd>Enter</kbd> para enviar</span>
        <span class="chat-hint-note">Responde con tu horario y sílabo oficiales</span>
      </p>
    </form>
  `,
})
export class ChatInputComponent {
  @ViewChild('field') private fieldRef?: ElementRef<HTMLInputElement>;

  readonly value = input('');
  readonly loading = input(false);
  readonly valueChange = output<string>();
  readonly send = output<Event>();

  /** Enfoca el campo sin arrastrar el scroll del contenedor. */
  focus(): void {
    this.fieldRef?.nativeElement.focus({ preventScroll: true });
  }
}
