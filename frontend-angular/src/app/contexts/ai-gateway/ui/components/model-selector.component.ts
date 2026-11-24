import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { CHAT_HOST_BLOCK } from '../ai-chat.styles';

/** Dumb: selector del modelo disponible en la pasarela. */
@Component({
  selector: 'app-ai-model-selector',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [CHAT_HOST_BLOCK],
  template: `
    <div class="model-select">
      <select
        class="model-native"
        [value]="model()"
        (change)="change.emit(value($event))"
        aria-label="Modelo de IA del copiloto">
        @for (option of options; track option) {
          <option [value]="option">{{ option }}</option>
        }
      </select>
      <lucide-icon name="chevron-down" class="model-chevron h-3 w-3" aria-hidden="true"></lucide-icon>
    </div>
  `,
})
export class ModelSelectorComponent {
  readonly model = input('');
  readonly change = output<string>();
  readonly options = ['gpt-4o', 'claude-3', 'gemini-pro'];

  value(event: Event): string { return (event.target as HTMLSelectElement).value; }
}
