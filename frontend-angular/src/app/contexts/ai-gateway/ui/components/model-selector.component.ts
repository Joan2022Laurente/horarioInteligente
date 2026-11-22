import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** Dumb: selector de modelo disponible en la pasarela. */
@Component({
  selector: 'app-ai-model-selector',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label class="text-[11px] text-[var(--text-muted)] inline-flex items-center gap-2">
      Modelo
      <select [value]="model()" (change)="change.emit(value($event))"
              class="r-control-xs bg-[var(--surface-input)] border border-[var(--border-subtle)] px-2 py-1 text-[11px] text-[var(--foreground)]">
        @for (option of options; track option) { <option [value]="option">{{ option }}</option> }
      </select>
    </label>
  `,
})
export class ModelSelectorComponent {
  readonly model = input('');
  readonly change = output<string>();
  readonly options = ['gpt-4o', 'claude-3', 'gemini-pro'];

  value(event: Event): string { return (event.target as HTMLSelectElement).value; }
}
