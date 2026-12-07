import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type VerifiedBadgeSize = 'xs' | 'sm' | 'md' | 'lg';

/**
 * Insignia minimalista de verificación institucional UTP estilo red social.
 * Representa que la identidad académica (código, carrera, sede y cursos) fue
 * validada directamente contra el portal oficial, sin cuentas falsas.
 */
@Component({
  selector: 'app-verified-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host {
      display: inline-flex;
      align-items: center;
      vertical-align: middle;
      flex-shrink: 0;
    }
  `],
  template: `
    <span
      class="inline-flex items-center gap-1.5 select-none"
      [attr.title]="tooltip()"
      [attr.aria-label]="tooltip()"
    >
      <svg
        [attr.width]="px()"
        [attr.height]="px()"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M12 2L14.62 3.63L17.68 3.31L18.92 6.13L21.5 7.82L20.89 10.84L22.25 13.6L20.06 15.77L19.65 18.82L16.65 19.44L14.48 21.63L11.72 20.27L8.7 20.88L7.01 18.3L4.19 17.06L4.51 14L2.88 11.38L4.83 9.01L4.93 5.93L7.86 5.01L9.75 2.57L12 2Z"
          fill="var(--accent-lime, #C8F135)"
        />
        <path
          d="M8.75 12.25L10.95 14.45L15.45 9.65"
          stroke="#0B0B0C"
          stroke-width="2.3"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      @if (label()) {
        <span class="text-[11px] font-semibold tracking-tight text-[var(--foreground)]">
          {{ label() }}
        </span>
      }
    </span>
  `,
})
export class VerifiedBadgeComponent {
  readonly size = input<VerifiedBadgeSize>('sm');
  readonly label = input<string | null>(null);
  readonly tooltip = input('Alumno UTP verificado institucionalmente');

  protected readonly px = computed(() => {
    switch (this.size()) {
      case 'xs': return 14;
      case 'md': return 20;
      case 'lg': return 22;
      default: return 16;
    }
  });
}
