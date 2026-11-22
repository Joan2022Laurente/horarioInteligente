import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

/** Dumb: compositor del copiloto. */
@Component({
  selector: 'app-ai-chat-input',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form (submit)="send.emit($event)" class="flex items-center gap-2 r-control-md border border-[var(--border-subtle)] focus-within:border-[var(--accent-lime)] bg-[var(--surface-input)] px-3.5 py-2 transition">
      <input #field type="text" [value]="value()" (input)="change.emit(field.value)" placeholder="Pregunta sobre tu sílabo, horarios o tareas…"
             class="flex-1 bg-transparent text-xs text-white placeholder:text-[var(--text-muted)] outline-none border-none p-0" />
      <button type="submit" [disabled]="loading() || !value().trim()" aria-label="Enviar mensaje"
              class="h-8 w-8 r-control-sm bg-[var(--accent-lime)] hover:bg-[#c8f76e] text-black border-none cursor-pointer disabled:opacity-40 transition flex items-center justify-center shrink-0">
        <lucide-icon name="send" class="h-4 w-4"></lucide-icon>
      </button>
    </form>
  `,
})
export class ChatInputComponent {
  readonly value = input('');
  readonly loading = input(false);
  readonly change = output<string>();
  readonly send = output<Event>();
}
