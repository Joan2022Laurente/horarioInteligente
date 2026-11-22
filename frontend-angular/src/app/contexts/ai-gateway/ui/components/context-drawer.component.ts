import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

/** Dumb: contexto académico real (o ausencia explícita). */
@Component({
  selector: 'app-ai-context-drawer',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="r-card bg-[var(--surface-card)] border border-[var(--border-subtle)] p-3 space-y-2">
      <button (click)="toggle.emit()" class="flex items-center justify-between w-full text-xs font-bold text-[var(--foreground)] bg-transparent border-none cursor-pointer">
        <span class="inline-flex items-center gap-1.5"><lucide-icon name="book-open" class="h-3.5 w-3.5 text-[var(--accent-lime)]"></lucide-icon>Contexto académico</span>
        <lucide-icon [name]="open() ? 'chevron-up' : 'chevron-down'" class="h-3.5 w-3.5"></lucide-icon>
      </button>
      @if (open()) {
        <p class="text-[11px] text-[var(--text-muted)]">{{ periodLabel() }}</p>
        <p class="text-[11px] text-[var(--text-muted)]">{{ weekLabel() }}</p>
        <p class="text-[11px] text-[var(--text-muted)]">Cuota diaria: {{ quota() !== null ? quota() : 'no disponible' }}</p>
      }
    </div>
  `,
})
export class ContextDrawerComponent {
  readonly periodLabel = input('');
  readonly weekLabel = input('');
  readonly quota = input<number | null>(null);
  readonly open = input(false);
  readonly toggle = output<void>();
}
