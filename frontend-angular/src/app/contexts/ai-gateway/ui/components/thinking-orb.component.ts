import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatrixOrbComponent } from './matrix-orb.component';

/** Indicador 3D Simplex Matrix Orb para estado de pensamiento del Copiloto. */
@Component({
  selector: 'app-ai-thinking-orb',
  standalone: true,
  imports: [MatrixOrbComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-matrix-orb [size]="size()" [state]="state()" [colorMode]="'monochrome'"></app-matrix-orb>
  `,
})
export class ThinkingOrbComponent {
  readonly size = input(16);
  readonly state = input<'idle' | 'thinking' | 'streaming'>('thinking');
}

