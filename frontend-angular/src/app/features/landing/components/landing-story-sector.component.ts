import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnDestroy,
  Output,
  ViewChild,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import {
  LandingMobileStageComponent,
  LandingStageVariant,
} from './landing-mobile-stage.component';

@Component({
  selector: 'app-landing-story-sector',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, LandingMobileStageComponent],
  styles: [`
    .mobile-choreo-item {
      opacity: 1;
      transform: none;
    }

    @media (max-width: 1023px) {
      .utopik-mobile-sector {
        min-height: calc(100dvh - 4rem);
        scroll-snap-align: start;
        scroll-margin-top: 4rem;
      }

      .mobile-choreo-item {
        opacity: 0;
        transform: translate3d(0, 14px, 0);
        transition:
          opacity 440ms cubic-bezier(0.22, 1, 0.36, 1),
          transform 500ms cubic-bezier(0.22, 1, 0.36, 1);
        will-change: transform, opacity;
      }

      .is-in-view .mobile-choreo-item {
        opacity: 1;
        transform: translate3d(0, 0, 0);
      }

      .is-in-view .choreo-d1 { transition-delay: 30ms; }
      .is-in-view .choreo-d2 { transition-delay: 90ms; }
      .is-in-view .choreo-d3 { transition-delay: 150ms; }
      .is-in-view .choreo-d4 { transition-delay: 200ms; }
      .is-in-view .choreo-stage { transition-delay: 170ms; }
    }

    @media (prefers-reduced-motion: reduce) {
      .mobile-choreo-item {
        opacity: 1 !important;
        transform: none !important;
        transition: none !important;
      }
    }
  `],
  template: `
    <section
      #sectorEl
      class="utopik-sector utopik-mobile-sector flex flex-col justify-center lg:h-screen lg:min-h-screen px-5 sm:px-10 lg:px-16"
      [class.is-in-view]="inView()"
      [ngClass]="isHero
        ? 'py-6 sm:py-10 lg:py-24'
        : 'py-8 sm:py-12 lg:py-24 border-t border-[var(--border-subtle)] lg:border-t-0'"
    >
      <div class="max-w-xl space-y-3 sm:space-y-5">
        @if (eyebrow) {
          <div class="inline-flex items-center gap-2 mobile-choreo-item choreo-d1">
            <span
              class="h-1.5 w-1.5 circle"
              [ngClass]="{
                'bg-[var(--utopik-green-yellow)]': color === 'lime',
                'bg-[var(--utopik-sandy-brown)]': color === 'sandy',
                'bg-[var(--utopik-platinum)]': color === 'platinum'
              }"
            ></span>
            <span
              class="text-[11px] font-sans font-bold tracking-[0.18em] uppercase"
              [ngClass]="{
                'text-[var(--utopik-green-yellow)]': color === 'lime',
                'text-[var(--utopik-sandy-brown)]': color === 'sandy',
                'text-[var(--utopik-platinum)]': color === 'platinum'
              }"
            >
              {{ eyebrow }}
            </span>
          </div>
        }

        <h2 class="mobile-choreo-item choreo-d2 text-[28px] sm:text-5xl lg:text-[54px] xl:text-6xl font-black text-[var(--utopik-platinum)] leading-[1.05] tracking-[-0.035em] break-words">
          {{ title }}
        </h2>

        <p class="mobile-choreo-item choreo-d3 text-[14px] sm:text-lg text-[#a6a7ad] font-normal leading-relaxed">
          {{ subtitle }}
        </p>

        @if (cta) {
          <div class="pt-1 sm:pt-2 mobile-choreo-item choreo-d4">
            <button
              type="button"
              (click)="ctaClick.emit()"
              class="inline-flex items-center justify-center gap-2.5 px-7 py-3 rounded-none bg-[var(--utopik-green-yellow)] hover:bg-[var(--accent-lime-hover)] text-[var(--utopik-onyx)] font-black text-xs sm:text-sm tracking-wider uppercase transition-all active:scale-[0.98] cursor-pointer border-none group w-full sm:w-auto"
            >
              <span>{{ cta }}</span>
              <lucide-icon
                name="arrow-right"
                class="w-4 h-4 text-[var(--utopik-onyx)] group-hover:translate-x-1 transition-transform stroke-[2.5]"
              ></lucide-icon>
            </button>
          </div>
        }
      </div>

      <!-- Escenario visual interactivo para móviles (< lg) -->
      @if (mobileStage) {
        <div class="lg:hidden mt-5 sm:mt-7 w-full max-w-full min-w-0 overflow-hidden mobile-choreo-item choreo-stage">
          <app-landing-mobile-stage
            [variant]="mobileStage"
            [visible]="inView()"
          ></app-landing-mobile-stage>
        </div>
      } @else {
        <div class="lg:hidden mt-5 grid grid-cols-1 gap-3 w-full max-w-full min-w-0 mobile-choreo-item choreo-stage">
          <ng-content></ng-content>
        </div>
      }
    </section>
  `,
})
export class LandingStorySectorComponent implements AfterViewInit, OnDestroy {
  @ViewChild('sectorEl', { static: true }) sectorEl?: ElementRef<HTMLElement>;

  @Input() eyebrow = '';
  @Input() title = '';
  @Input() subtitle = '';
  @Input() cta = '';
  @Input() color: 'lime' | 'sandy' | 'platinum' = 'lime';
  @Input() isHero = false;
  @Input() mobileStage?: LandingStageVariant;
  @Output() ctaClick = new EventEmitter<void>();

  readonly inView = signal(false);

  private observer?: IntersectionObserver;

  ngAfterViewInit(): void {
    if (this.isHero || typeof IntersectionObserver === 'undefined') {
      this.inView.set(true);
      return;
    }

    const el = this.sectorEl?.nativeElement;
    if (!el) {
      this.inView.set(true);
      return;
    }

    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            this.inView.set(true);
            this.observer?.disconnect();
            break;
          }
        }
      },
      { threshold: 0.14, rootMargin: '0px 0px -6% 0px' }
    );

    this.observer.observe(el);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
