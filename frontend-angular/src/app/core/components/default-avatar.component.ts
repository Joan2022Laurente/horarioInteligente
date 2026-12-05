import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
  computed,
  inject,
  input,
} from '@angular/core';

let nextAvatarUid = 0;

const MALE_A_EXCEPTIONS = new Set([
  'luca', 'lukas', 'joshua', 'borja', 'bautista', 'ezra', 'noah', 'elijah',
  'isaiah', 'jeremias', 'josue', 'nicola', 'mika', 'sasha',
]);

const FEMALE_NON_A = new Set([
  'belen', 'maribel', 'marisol', 'flor', 'luz', 'sol', 'carmen', 'raquel',
  'esther', 'ester', 'ruth', 'abigail', 'jennifer', 'nicole', 'michelle',
  'stephanie', 'nathalie', 'nataly', 'kelly', 'wendy', 'angie', 'lesly',
  'lady', 'karen', 'sharon', 'yessenia', 'ingrid', 'astrid', 'berenice',
  'beatriz', 'liz', 'nayeli', 'araceli', 'xiomara', 'kiara', 'milagros',
  'mercedes', 'dolores', 'inés', 'ines', 'irene', 'celeste', 'dafne',
]);

function inferAvatarVariant(fullName: string, explicit: 'male' | 'female' | 'auto'): 'male' | 'female' {
  if (explicit === 'male' || explicit === 'female') return explicit;
  const first = (fullName || '')
    .trim()
    .split(/\s+/)[0]
    ?.toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') || '';

  if (!first) return 'male';
  if (MALE_A_EXCEPTIONS.has(first)) return 'male';
  if (FEMALE_NON_A.has(first)) return 'female';
  if (first.endsWith('a')) return 'female';
  return 'male';
}

/**
 * Avatar vectorial por defecto (hombre / mujer) con animación viva:
 * - En PC (pointer: fine): la cabeza y las pupilas siguen suavemente el cursor del mouse.
 * - En móvil / reposo: movimientos aleatorios de cabeza, miradas y parpadeo natural.
 */
@Component({
  selector: 'app-default-avatar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host {
      display: block;
      width: 100%;
      height: 100%;
      overflow: hidden;
    }

    svg {
      display: block;
      width: 100%;
      height: 100%;
    }

    .ink { fill: #111111; }
    .st {
      fill: none;
      stroke: #111111;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `],
  template: `
    <svg
      #svgEl
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 400 400"
      role="img"
      [attr.aria-label]="name() ? 'Avatar de ' + name() : 'Avatar por defecto'"
    >
      <defs>
        <radialGradient [attr.id]="gradId" cx="50%" cy="46%" r="70%">
          <stop offset="0" stop-color="#EEEAE3" />
          <stop offset="1" stop-color="#E3DED5" />
        </radialGradient>
      </defs>

      <rect width="400" height="400" [attr.fill]="'url(#' + gradId + ')'" />

      <g #headGroup>
        <!-- Ojo izquierdo -->
        <g #leftEyePos transform="translate(135 190)">
          <g #leftBlink>
            <g transform="translate(-135 -190)">
              <g #leftPupil>
                <path class="ink" d="M118 180L117.14 196C118.11 198.8 120 208.32 122.95 212.78C125.9 217.24 130.78 222.67 134.86 222.76C138.94 222.86 144.5 217.83 147.41 213.37C150.32 208.91 151.53 198.9 152.35 196L152.5 180Z" />
              </g>
              <path class="ink" d="M90.43 184.33C105.59 180.54 119.55 178.96 133.68 178.77C148.89 178.68 162.77 179.27 177.43 183.18C186.54 182.4 186.46 198.2 177.34 198.2C162.9 194.09 148.75 191.95 133.65 192.07C119.76 193.5 105.68 196.73 90.77 200.11C79.05 200.11 78.71 185.29 90.43 184.33Z" />
              @if (variant() === 'female') {
                <path class="st" stroke-width="5" d="M90.5 190.5Q85 182.4 79.5 181.5" />
                <path class="st" stroke-width="4.5" d="M89 196Q83.5 195.3 76.5 192.5" />
              }
            </g>
          </g>
        </g>

        <!-- Ojo derecho -->
        <g #rightEyePos transform="translate(265 190)">
          <g #rightBlink>
            <g transform="translate(-265 -190)">
              <g #rightPupil>
                <path class="ink" d="M248 180L246.49 196C247.42 198.88 249.1 208.91 252.04 213.25C254.99 217.59 260.02 221.96 264.16 222.04C268.31 222.13 274.06 218.13 276.91 213.79C279.76 209.44 280.53 198.96 281.25 196L282.5 180Z" />
              </g>
              <path class="ink" d="M222.59 183.63C237.22 179.02 251.5 178.05 266.17 178.11C280.44 178.71 295.28 180.6 309.83 183.92C320.28 183.45 321.31 201.32 310.86 201.32C296.33 196.47 281.1 193.96 266.52 193.25C251.18 192.14 236.68 194.73 222.29 197.89C212.32 197.89 212.62 183.76 222.59 183.63Z" />
              @if (variant() === 'female') {
                <path class="st" stroke-width="5" d="M310.5 190.5Q316.5 183.3 322.5 182.5" />
                <path class="st" stroke-width="4.5" d="M312 196Q317 195.1 323.5 191.5" />
              }
            </g>
          </g>
        </g>

        <!-- Boca -->
        <g #mouthGroup>
          <path class="ink" d="M170.83 267.62C180.37 273.71 190.69 275.45 200.32 274.34C210.24 274.47 219.89 271.58 229.48 265.17C236.04 264.98 235.88 278.08 229.32 278.08C219.98 284.25 209.26 288.98 199.63 289.4C190.8 289.15 181.15 285.07 170.52 278.51C163.17 278.51 163.49 268.99 170.83 267.62Z" />
        </g>
      </g>
    </svg>
  `,
})
export class DefaultAvatarComponent implements AfterViewInit, OnDestroy {
  readonly name = input<string>('');
  readonly gender = input<'male' | 'female' | 'auto'>('auto');
  readonly interactive = input<boolean>(true);

  readonly gradId = `utopik-av-g-${++nextAvatarUid}`;
  readonly variant = computed(() => inferAvatarVariant(this.name(), this.gender()));

  @ViewChild('svgEl', { static: true }) private svgEl?: ElementRef<SVGSVGElement>;
  @ViewChild('headGroup', { static: true }) private headGroup?: ElementRef<SVGGElement>;
  @ViewChild('leftEyePos', { static: true }) private leftEyePos?: ElementRef<SVGGElement>;
  @ViewChild('rightEyePos', { static: true }) private rightEyePos?: ElementRef<SVGGElement>;
  @ViewChild('leftBlink', { static: true }) private leftBlink?: ElementRef<SVGGElement>;
  @ViewChild('rightBlink', { static: true }) private rightBlink?: ElementRef<SVGGElement>;
  @ViewChild('leftPupil', { static: true }) private leftPupil?: ElementRef<SVGGElement>;
  @ViewChild('rightPupil', { static: true }) private rightPupil?: ElementRef<SVGGElement>;
  @ViewChild('mouthGroup', { static: true }) private mouthGroup?: ElementRef<SVGGElement>;

  private readonly ngZone = inject(NgZone);
  private rafId?: number;
  private wanderTimer?: ReturnType<typeof setTimeout>;
  private blinkTimer?: ReturnType<typeof setTimeout>;
  private blinkCloseTimer?: ReturnType<typeof setTimeout>;
  private mouseListener?: (e: MouseEvent) => void;
  private lastMouseAt = 0;

  // Estado suavizado vs objetivo normalizado [-1, 1]
  private targetX = 0;
  private targetY = 0;
  private currentX = 0;
  private currentY = 0;
  private blinkScale = 1;

  ngAfterViewInit(): void {
    if (typeof window === 'undefined' || !this.interactive()) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    this.ngZone.runOutsideAngular(() => {
      const hasFinePointer = window.matchMedia?.('(pointer: fine)').matches;
      if (hasFinePointer) {
        this.mouseListener = (e: MouseEvent) => this.onMouseMove(e);
        window.addEventListener('mousemove', this.mouseListener, { passive: true });
      }

      this.scheduleWander();
      this.scheduleBlink();
      this.startLoop();
    });
  }

  ngOnDestroy(): void {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.wanderTimer) clearTimeout(this.wanderTimer);
    if (this.blinkTimer) clearTimeout(this.blinkTimer);
    if (this.blinkCloseTimer) clearTimeout(this.blinkCloseTimer);
    if (this.mouseListener) window.removeEventListener('mousemove', this.mouseListener);
  }

  private onMouseMove(event: MouseEvent): void {
    const svg = this.svgEl?.nativeElement;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const span = Math.max(240, Math.min(window.innerWidth, window.innerHeight) * 0.55);

    this.targetX = Math.max(-1, Math.min(1, (event.clientX - cx) / span));
    this.targetY = Math.max(-1, Math.min(1, (event.clientY - cy) / span));
    this.lastMouseAt = performance.now();
  }

  private scheduleWander(): void {
    const delay = 1300 + Math.random() * 2200;
    this.wanderTimer = setTimeout(() => {
      // En móvil o si el mouse lleva > 2.8s quieto, realiza movimientos aleatorios vivos.
      if (performance.now() - this.lastMouseAt > 2800) {
        const snapCenter = Math.random() < 0.25;
        this.targetX = snapCenter ? 0 : (Math.random() * 2 - 1) * 0.92;
        this.targetY = snapCenter ? 0 : (Math.random() * 2 - 1) * 0.72;
      }
      this.scheduleWander();
    }, delay);
  }

  private scheduleBlink(): void {
    const delay = 2200 + Math.random() * 3400;
    this.blinkTimer = setTimeout(() => {
      this.triggerBlink(Math.random() < 0.18);
      this.scheduleBlink();
    }, delay);
  }

  private triggerBlink(doubleBlink: boolean): void {
    this.blinkScale = 0.06;
    this.blinkCloseTimer = setTimeout(() => {
      this.blinkScale = 1;
      if (doubleBlink) {
        this.blinkCloseTimer = setTimeout(() => {
          this.blinkScale = 0.06;
          this.blinkCloseTimer = setTimeout(() => {
            this.blinkScale = 1;
          }, 105);
        }, 140);
      }
    }, 115);
  }

  private startLoop(): void {
    const step = () => {
      // Interpolación orgánica suave
      this.currentX += (this.targetX - this.currentX) * 0.11;
      this.currentY += (this.targetY - this.currentY) * 0.11;

      const x = this.currentX;
      const y = this.currentY;

      const headTilt = x * 3.4;
      const faceShiftX = x * 16;
      const faceShiftY = y * 11;
      const pupilX = x * 8.5;
      const pupilY = y * 5.2;

      this.headGroup?.nativeElement.setAttribute(
        'transform',
        `rotate(${headTilt.toFixed(2)} 200 212)`
      );

      this.leftEyePos?.nativeElement.setAttribute(
        'transform',
        `translate(${(135 + faceShiftX).toFixed(2)} ${(190 + faceShiftY).toFixed(2)})`
      );
      this.rightEyePos?.nativeElement.setAttribute(
        'transform',
        `translate(${(265 + faceShiftX).toFixed(2)} ${(190 + faceShiftY).toFixed(2)})`
      );

      const blinkAttr = `scale(1 ${this.blinkScale})`;
      this.leftBlink?.nativeElement.setAttribute('transform', blinkAttr);
      this.rightBlink?.nativeElement.setAttribute('transform', blinkAttr);

      const pupilAttr = `translate(${pupilX.toFixed(2)} ${pupilY.toFixed(2)})`;
      this.leftPupil?.nativeElement.setAttribute('transform', pupilAttr);
      this.rightPupil?.nativeElement.setAttribute('transform', pupilAttr);

      this.mouthGroup?.nativeElement.setAttribute(
        'transform',
        `translate(${(faceShiftX * 0.72).toFixed(2)} ${(faceShiftY * 0.65).toFixed(2)})`
      );

      this.rafId = requestAnimationFrame(step);
    };

    this.rafId = requestAnimationFrame(step);
  }
}
