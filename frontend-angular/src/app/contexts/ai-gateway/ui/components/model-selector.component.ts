import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { CHAT_HOST_BLOCK } from '../ai-chat.styles';

export interface ModelOption {
  readonly value: string;
  readonly label: string;
}

/** Dumb: selector del modelo disponible en la pasarela OpenRouter. */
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
        @for (option of options; track option.value) {
          <option [value]="option.value">{{ option.label }}</option>
        }
      </select>
      <lucide-icon name="chevron-down" class="model-chevron h-3 w-3" aria-hidden="true"></lucide-icon>
    </div>
  `,
})
export class ModelSelectorComponent {
  readonly model = input('');
  readonly change = output<string>();
  readonly options: readonly ModelOption[] = [
    { value: '', label: 'Automático (Recomendado)' },
    { value: 'nvidia/nemotron-3.5-lightning:free', label: 'Nemotron 3.5 Lightning (Free)' },
    { value: 'nvidia/nemotron-3-super-120b-a12b:free', label: 'Nemotron 3 Super 120B (Free)' },
    { value: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free', label: 'Nemotron 3 Nano 30B (Free)' },
  ];

  value(event: Event): string { return (event.target as HTMLSelectElement).value; }
}
