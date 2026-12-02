import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

/** Dumb: compositor del copiloto. Emite intenciones, no llama a servicios. */
@Component({
  selector: 'app-class-chat-composer',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form (submit)="submit.emit($event)" class="flex items-center gap-2 bg-[var(--surface-input)] rounded-[var(--r-control-lg)] px-3 sm:px-4 py-1.5 sm:py-2 border border-[var(--border-subtle)]">
      <input #inputRef type="text" [value]="value()" (input)="valueChange.emit(inputRef.value)"
             [placeholder]="'Pregunta sobre la clase de ' + title() + '...'"
             class="flex-1 min-w-0 bg-transparent py-1.5 text-xs sm:text-sm text-[var(--foreground)] placeholder:text-[var(--text-muted)] focus:outline-none" />
      <button type="submit" [disabled]="!value().trim() || isLoading()" aria-label="Enviar mensaje"
              class="flex h-8 w-8 items-center justify-center rounded-[var(--r-button)] border-none shadow-none bg-[var(--accent-lime)] text-[var(--bg-main)] hover:bg-[var(--accent-lime-hover)] transition active:scale-[0.97] disabled:opacity-30 disabled:cursor-not-allowed shrink-0 cursor-pointer">
        <lucide-icon name="send" class="h-3.5 w-3.5"></lucide-icon>
      </button>
    </form>
  `,
})
export class ClassChatComposerComponent {
  readonly value = input('');
  readonly title = input('');
  readonly isLoading = input(false);

  readonly valueChange = output<string>();
  readonly submit = output<Event>();
}
