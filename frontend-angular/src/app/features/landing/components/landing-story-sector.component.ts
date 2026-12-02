import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-landing-story-sector',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <section class="utopik-sector min-h-[72vh] lg:h-screen lg:min-h-screen flex flex-col justify-center py-12 sm:py-16 lg:py-24 px-5 sm:px-10 lg:px-16">
      <div class="max-w-xl space-y-5 sm:space-y-6">
        
        @if (eyebrow) {
          <div class="inline-flex items-center gap-2 landing-fade-up landing-d1">
            <span class="h-1.5 w-1.5 circle"
                  [ngClass]="{
                    'bg-[var(--utopik-green-yellow)]': color === 'lime',
                    'bg-[var(--utopik-sandy-brown)]': color === 'sandy',
                    'bg-[var(--utopik-platinum)]': color === 'platinum'
                  }"></span>
            <span class="text-[11px] font-sans font-bold tracking-[0.18em] uppercase"
                  [ngClass]="{
                    'text-[var(--utopik-green-yellow)]': color === 'lime',
                    'text-[var(--utopik-sandy-brown)]': color === 'sandy',
                    'text-[var(--utopik-platinum)]': color === 'platinum'
                  }">
              {{ eyebrow }}
            </span>
          </div>
        }

        <h2 class="landing-reveal landing-d1 text-[32px] sm:text-5xl lg:text-[54px] xl:text-6xl font-black text-[var(--utopik-platinum)] leading-[1.05] tracking-[-0.035em] break-words">
          {{ title }}
        </h2>

        <p class="landing-fade-up landing-d2 text-[15px] sm:text-lg text-[#a6a7ad] font-normal leading-relaxed">
          {{ subtitle }}
        </p>

        @if (cta) {
          <div class="pt-2 landing-fade-up landing-d3">
            <button
              type="button"
              (click)="ctaClick.emit()"
              class="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-none bg-[var(--utopik-green-yellow)] hover:bg-[var(--accent-lime-hover)] text-[var(--utopik-onyx)] font-black text-xs sm:text-sm tracking-wider uppercase transition-all active:scale-[0.98] cursor-pointer border-none group"
            >
              <span>{{ cta }}</span>
              <lucide-icon name="arrow-right" class="w-4 h-4 text-[var(--utopik-onyx)] group-hover:translate-x-1 transition-transform stroke-[2.5]"></lucide-icon>
            </button>
          </div>
        }
      </div>

      <div class="lg:hidden mt-8 grid grid-cols-1 gap-3 landing-fade-up landing-d4">
        <ng-content></ng-content>
      </div>
    </section>
  `,
})
export class LandingStorySectorComponent {
  @Input() eyebrow = '';
  @Input() title = '';
  @Input() subtitle = '';
  @Input() cta = '';
  @Input() color: 'lime' | 'sandy' | 'platinum' = 'lime';
  @Output() ctaClick = new EventEmitter<void>();
}
