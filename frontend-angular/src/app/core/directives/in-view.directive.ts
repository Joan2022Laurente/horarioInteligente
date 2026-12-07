import {
  AfterViewInit,
  Directive,
  ElementRef,
  NgZone,
  OnDestroy,
  inject,
  input,
  signal,
} from '@angular/core';

/**
 * Expone `visible` según IntersectionObserver para activar animaciones solo
 * cuando el elemento está realmente en pantalla.
 */
@Directive({
  selector: '[appInView]',
  standalone: true,
  exportAs: 'appInView',
})
export class InViewDirective implements AfterViewInit, OnDestroy {
  readonly rootMargin = input('120px');
  readonly visible = signal(false);

  private readonly element = inject(ElementRef<HTMLElement>);
  private readonly zone = inject(NgZone);
  private observer?: IntersectionObserver;

  ngAfterViewInit(): void {
    if (typeof IntersectionObserver === 'undefined') {
      this.visible.set(true);
      return;
    }
    this.zone.runOutsideAngular(() => {
      this.observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          this.zone.run(() => this.visible.set(entry.isIntersecting));
        },
        { rootMargin: this.rootMargin() }
      );
      this.observer.observe(this.element.nativeElement);
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
