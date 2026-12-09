import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
  computed,
  effect,
  inject,
  input,
} from '@angular/core';
import {
  AvatarExpression,
  AvatarGesture,
  AvatarGestureContext,
  AvatarGestureScheduler,
  ALL_AVATAR_GESTURES,
} from './avatar-motion';

export interface AvatarColorPreset {
  readonly id: 'cream' | 'lime' | 'mint' | 'sky' | 'sand' | 'lavender' | 'black';
  readonly label: string;
  readonly stop0: string;
  readonly stop1: string;
  /** Color del trazo facial: oscuro sobre fondos claros, claro sobre fondo negro. */
  readonly ink: string;
}

export const AVATAR_COLOR_PRESETS: readonly AvatarColorPreset[] = [
  { id: 'cream', label: 'Marfil', stop0: '#EEEAE3', stop1: '#E3DED5', ink: '#111111' },
  { id: 'lime', label: 'Lima utopik', stop0: '#DDF67A', stop1: '#C8F135', ink: '#111111' },
  { id: 'mint', label: 'Menta', stop0: '#D8EFE2', stop1: '#BFE2CE', ink: '#111111' },
  { id: 'sky', label: 'Cielo', stop0: '#DAE9F8', stop1: '#C1D8EE', ink: '#111111' },
  { id: 'sand', label: 'Arena', stop0: '#F2E2CC', stop1: '#E4CCA9', ink: '#111111' },
  { id: 'lavender', label: 'Lavanda', stop0: '#E7E0F8', stop1: '#D3C7EE', ink: '#111111' },
  { id: 'black', label: 'Negro', stop0: '#202020', stop1: '#050505', ink: '#F7F7F7' },
];

function resolveAvatarPalette(colorId?: string | null): AvatarColorPreset {
  return AVATAR_COLOR_PRESETS.find((p) => p.id === colorId) ?? AVATAR_COLOR_PRESETS[0];
}

/** Mezcla un color hex con otro (blanco para aclarar, negro para oscurecer) para el volumen 3D. */
function mixHex(hex: string, target: string, amount: number): string {
  const parse = (value: string): [number, number, number] => [
    parseInt(value.slice(1, 3), 16),
    parseInt(value.slice(3, 5), 16),
    parseInt(value.slice(5, 7), 16),
  ];
  const from = parse(hex);
  const to = parse(target);
  const mixed = from.map((channel, i) => Math.round(channel + (to[i] - channel) * amount));
  return `#${mixed.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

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
      --avatar-ink: #111111;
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

    .ink { fill: var(--avatar-ink); }
    /* Sombra de contacto pequeña, cae un poco a la derecha/abajo (luz arriba-izquierda). */
    .vol-features { filter: drop-shadow(2px 4px 3px rgb(0 0 0 / 0.28)); }
    .st {
      fill: none;
      stroke: var(--avatar-ink);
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
      [style.--avatar-ink]="palette().ink"
      [attr.aria-label]="name() ? 'Avatar de ' + name() : 'Avatar por defecto'"
    >
      <defs>
        <radialGradient [attr.id]="gradId" cx="50%" cy="46%" r="70%">
          <stop offset="0" [attr.stop-color]="palette().stop0" />
          <stop offset="1" [attr.stop-color]="palette().stop1" />
        </radialGradient>
        @if (volume()) {
          <radialGradient [attr.id]="gradId + '-gSphere'" cx="0.4" cy="0.32" r="0.85">
            <stop offset="0" [attr.stop-color]="vt().c0" />
            <stop offset="0.25" [attr.stop-color]="vt().c1" />
            <stop offset="0.55" [attr.stop-color]="vt().c2" />
            <stop offset="0.85" [attr.stop-color]="vt().base" />
            <stop offset="1" [attr.stop-color]="vt().deep" />
          </radialGradient>
          <linearGradient [attr.id]="gradId + '-gShade'" x1="0.3" y1="0.4" x2="1" y2="0.78">
            <stop offset="0" [attr.stop-color]="vt().shade" stop-opacity="0" />
            <stop offset="0.3" [attr.stop-color]="vt().shade" stop-opacity="0" />
            <stop offset="0.5" [attr.stop-color]="vt().shade" stop-opacity="0.1" />
            <stop offset="0.72" [attr.stop-color]="vt().shade" stop-opacity="0.26" />
            <stop offset="0.9" [attr.stop-color]="vt().shade" stop-opacity="0.45" />
            <stop offset="1" [attr.stop-color]="vt().shade" stop-opacity="0.55" />
          </linearGradient>
          <linearGradient [attr.id]="gradId + '-gShadeB'" x1="0.45" y1="0" x2="0.55" y2="1">
            <stop offset="0" [attr.stop-color]="vt().shade" stop-opacity="0" />
            <stop offset="0.55" [attr.stop-color]="vt().shade" stop-opacity="0" />
            <stop offset="0.8" [attr.stop-color]="vt().shade" stop-opacity="0.1" />
            <stop offset="1" [attr.stop-color]="vt().shade" stop-opacity="0.26" />
          </linearGradient>
          <radialGradient [attr.id]="gradId + '-gEdge'" cx="0.4" cy="0.4" r="0.68">
            <stop offset="0" [attr.stop-color]="vt().shade" stop-opacity="0" />
            <stop offset="0.72" [attr.stop-color]="vt().shade" stop-opacity="0" />
            <stop offset="0.9" [attr.stop-color]="vt().shade" stop-opacity="0.12" />
            <stop offset="1" [attr.stop-color]="vt().shade" stop-opacity="0.32" />
          </radialGradient>
          @if (vt().dark) {
            <radialGradient [attr.id]="gradId + '-gRim'" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" [attr.stop-color]="vt().rim" stop-opacity="0" />
              <stop offset="0.88" [attr.stop-color]="vt().rim" stop-opacity="0" />
              <stop offset="0.96" [attr.stop-color]="vt().rim" stop-opacity="0.28" />
              <stop offset="1" [attr.stop-color]="vt().rim" stop-opacity="0.12" />
            </radialGradient>
          }
          <radialGradient [attr.id]="gradId + '-gWash'" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" [attr.stop-color]="vt().glow" stop-opacity="0.32" />
            <stop offset="0.4" [attr.stop-color]="vt().glow" stop-opacity="0.18" />
            <stop offset="0.75" [attr.stop-color]="vt().glow" stop-opacity="0.06" />
            <stop offset="1" [attr.stop-color]="vt().glow" stop-opacity="0" />
          </radialGradient>
          <radialGradient [attr.id]="gradId + '-gCore'" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" [attr.stop-color]="vt().glow" stop-opacity="0.9" />
            <stop offset="0.25" [attr.stop-color]="vt().glow" stop-opacity="0.55" />
            <stop offset="0.55" [attr.stop-color]="vt().glow" stop-opacity="0.2" />
            <stop offset="1" [attr.stop-color]="vt().glow" stop-opacity="0" />
          </radialGradient>
          <radialGradient [attr.id]="gradId + '-gFloor'" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stop-color="#000000" stop-opacity="0.34" />
            <stop offset="0.3" stop-color="#000000" stop-opacity="0.24" />
            <stop offset="0.55" stop-color="#000000" stop-opacity="0.12" />
            <stop offset="0.8" stop-color="#000000" stop-opacity="0.04" />
            <stop offset="1" stop-color="#000000" stop-opacity="0" />
          </radialGradient>
          <radialGradient [attr.id]="gradId + '-gContact'" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stop-color="#000000" stop-opacity="0.4" />
            <stop offset="0.5" stop-color="#000000" stop-opacity="0.2" />
            <stop offset="1" stop-color="#000000" stop-opacity="0" />
          </radialGradient>
          <radialGradient [attr.id]="gradId + '-gVig'" cx="0.5" cy="0.46" r="0.72">
            <stop offset="0" stop-color="#000000" stop-opacity="0" />
            <stop offset="0.55" stop-color="#000000" stop-opacity="0" />
            <stop offset="1" stop-color="#000000" stop-opacity="0.14" />
          </radialGradient>
          <linearGradient [attr.id]="gradId + '-feat'" x1="0" y1="0" x2="0.12" y2="1">
            <stop offset="0" [attr.stop-color]="vt().featTop" />
            <stop offset="0.3" [attr.stop-color]="palette().ink" />
            <stop offset="1" [attr.stop-color]="vt().featBot" />
          </linearGradient>
          <linearGradient [attr.id]="gradId + '-gloss'" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#FFFFFF" [attr.stop-opacity]="vt().glossA" />
            <stop offset="0.25" stop-color="#FFFFFF" stop-opacity="0.25" />
            <stop offset="0.5" stop-color="#FFFFFF" stop-opacity="0" />
          </linearGradient>
          <linearGradient [attr.id]="gradId + '-glossB'" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.5" stop-color="#FFFFFF" stop-opacity="0" />
            <stop offset="1" stop-color="#FFFFFF" [attr.stop-opacity]="vt().glossB" />
          </linearGradient>
          <path [attr.id]="gradId + '-pPup'" d="M118 180L117.14 196C118.11 198.8 120 208.32 122.95 212.78C125.9 217.24 130.78 222.67 134.86 222.76C138.94 222.86 144.5 217.83 147.41 213.37C150.32 208.91 151.53 198.9 152.35 196L152.5 180Z" />
          <path [attr.id]="gradId + '-pLid'" d="M90.43 184.33C105.59 180.54 119.55 178.96 133.68 178.77C148.89 178.68 162.77 179.27 177.43 183.18C186.54 182.4 186.46 198.2 177.34 198.2C162.9 194.09 148.75 191.95 133.65 192.07C119.76 193.5 105.68 196.73 90.77 200.11C79.05 200.11 78.71 185.29 90.43 184.33Z" />
          <path [attr.id]="gradId + '-pMouth'" d="M170.83 267.62C180.37 273.71 190.69 275.45 200.32 274.34C210.24 274.47 219.89 271.58 229.48 265.17C236.04 264.98 235.88 278.08 229.32 278.08C219.98 284.25 209.26 288.98 199.63 289.4C190.8 289.15 181.15 285.07 170.52 278.51C163.17 278.51 163.49 268.99 170.83 267.62Z" />
          <clipPath [attr.id]="gradId + '-cPup'"><use [attr.href]="'#' + gradId + '-pPup'" /></clipPath>
          <clipPath [attr.id]="gradId + '-cLid'"><use [attr.href]="'#' + gradId + '-pLid'" /></clipPath>
          <clipPath [attr.id]="gradId + '-cMouth'"><use [attr.href]="'#' + gradId + '-pMouth'" /></clipPath>
        }
      </defs>

      <rect width="400" height="400" [attr.fill]="volume() && volumeBg() ? volumeBg() : 'url(#' + gradId + ')'" />

      @if (volume()) {
        <rect width="400" height="400" [attr.fill]="'url(#' + gradId + '-gVig)'" />
      }

      <!-- En volumen la esfera rellena el círculo del avatar sin padding: radio 204 (>200)
           para que no quede ni una línea de fondo al recortar; centro del lienzo. -->
      <g [attr.transform]="volume() ? 'translate(200 200) scale(1.36) translate(-200 -208)' : null">
        @if (volume()) {
          <ellipse [attr.id]="gradId + '-shadow'" cx="200" cy="362" rx="122" ry="20" [attr.fill]="'url(#' + gradId + '-gFloor)'" />
          <ellipse cx="200" cy="359" rx="80" ry="8" [attr.fill]="'url(#' + gradId + '-gContact)'" />
        }

        <g #headGroup>
          @if (volume()) {
            <circle cx="200" cy="208" r="150" [attr.fill]="'url(#' + gradId + '-gSphere)'" />
            <circle cx="200" cy="208" r="150" [attr.fill]="'url(#' + gradId + '-gShade)'" />
            <circle cx="200" cy="208" r="150" [attr.fill]="'url(#' + gradId + '-gShadeB)'" />
            <g [attr.id]="gradId + '-spec'">
              <ellipse cx="200" cy="122" rx="120" ry="66" [attr.fill]="'url(#' + gradId + '-gWash)'" transform="rotate(-10 200 122)" />
              <ellipse cx="134" cy="108" rx="44" ry="30" [attr.fill]="'url(#' + gradId + '-gCore)'" transform="rotate(-35 134 108)" />
            </g>
            <circle cx="200" cy="208" r="150" [attr.fill]="'url(#' + gradId + '-gEdge)'" />
            @if (vt().dark) {
              <circle cx="200" cy="208" r="150" [attr.fill]="'url(#' + gradId + '-gRim)'" />
            }
          }
        <!-- Ojo izquierdo -->
        <g #leftEyePos transform="translate(135 190)">
          <g #leftBlink [class.vol-features]="volume()">
            <g [attr.transform]="volume() ? 'translate(-126 -186)' : 'translate(-135 -190)'">
              <g #leftPupil>
                @if (volume()) {
                  <g transform="translate(135 201) scale(1.11 1) translate(-135 -201)">
                    <use [attr.href]="'#' + gradId + '-pPup'" transform="translate(0 3)" [attr.fill]="vt().ext" />
                    <use [attr.href]="'#' + gradId + '-pPup'" [attr.fill]="'url(#' + gradId + '-feat)'" />
                    <g [attr.clip-path]="'url(#' + gradId + '-cPup)'">
                      <use [attr.href]="'#' + gradId + '-pPup'" transform="translate(0 3)" fill="none" [attr.stroke]="'url(#' + gradId + '-gloss)'" stroke-width="3.4" />
                      <use [attr.href]="'#' + gradId + '-pPup'" transform="translate(0 -3)" fill="none" [attr.stroke]="'url(#' + gradId + '-glossB)'" stroke-width="3.4" />
                    </g>
                  </g>
                } @else {
                  <path class="ink" d="M118 180L117.14 196C118.11 198.8 120 208.32 122.95 212.78C125.9 217.24 130.78 222.67 134.86 222.76C138.94 222.86 144.5 217.83 147.41 213.37C150.32 208.91 151.53 198.9 152.35 196L152.5 180Z" />
                }
              </g>
              @if (volume()) {
                <g transform="translate(133 189) scale(0.78 0.85) translate(-133 -189)">
                  <use [attr.href]="'#' + gradId + '-pLid'" transform="translate(0 3)" [attr.fill]="vt().ext" />
                  <use [attr.href]="'#' + gradId + '-pLid'" [attr.fill]="'url(#' + gradId + '-feat)'" />
                  <g [attr.clip-path]="'url(#' + gradId + '-cLid)'">
                    <use [attr.href]="'#' + gradId + '-pLid'" transform="translate(0 3)" fill="none" [attr.stroke]="'url(#' + gradId + '-gloss)'" stroke-width="3.4" />
                    <use [attr.href]="'#' + gradId + '-pLid'" transform="translate(0 -3)" fill="none" [attr.stroke]="'url(#' + gradId + '-glossB)'" stroke-width="3.4" />
                  </g>
                </g>
              } @else {
                <path class="ink" d="M90.43 184.33C105.59 180.54 119.55 178.96 133.68 178.77C148.89 178.68 162.77 179.27 177.43 183.18C186.54 182.4 186.46 198.2 177.34 198.2C162.9 194.09 148.75 191.95 133.65 192.07C119.76 193.5 105.68 196.73 90.77 200.11C79.05 200.11 78.71 185.29 90.43 184.33Z" />
              }
              @if (variant() === 'female') {
                <g [attr.transform]="volume() ? 'translate(133 189) scale(0.78 0.85) translate(-133 -189)' : null">
                  <path class="st" stroke-width="5" d="M90.5 190.5Q85 182.4 79.5 181.5" />
                  <path class="st" stroke-width="4.5" d="M89 196Q83.5 195.3 76.5 192.5" />
                </g>
              }
            </g>
          </g>
        </g>

        <!-- Ojo derecho -->
        <g #rightEyePos transform="translate(265 190)">
          <g #rightBlink [class.vol-features]="volume()">
            <g [attr.transform]="volume() ? 'translate(-274 -186)' : 'translate(-265 -190)'">
              <g #rightPupil>
                @if (volume()) {
                  <g transform="matrix(-1 0 0 1 400 0)">
                    <g transform="translate(135 201) scale(1.11 1) translate(-135 -201)">
                      <use [attr.href]="'#' + gradId + '-pPup'" transform="translate(0 3)" [attr.fill]="vt().ext" />
                      <use [attr.href]="'#' + gradId + '-pPup'" [attr.fill]="'url(#' + gradId + '-feat)'" />
                      <g [attr.clip-path]="'url(#' + gradId + '-cPup)'">
                        <use [attr.href]="'#' + gradId + '-pPup'" transform="translate(0 3)" fill="none" [attr.stroke]="'url(#' + gradId + '-gloss)'" stroke-width="3.4" />
                        <use [attr.href]="'#' + gradId + '-pPup'" transform="translate(0 -3)" fill="none" [attr.stroke]="'url(#' + gradId + '-glossB)'" stroke-width="3.4" />
                      </g>
                    </g>
                  </g>
                } @else {
                  <path class="ink" d="M248 180L246.49 196C247.42 198.88 249.1 208.91 252.04 213.25C254.99 217.59 260.02 221.96 264.16 222.04C268.31 222.13 274.06 218.13 276.91 213.79C279.76 209.44 280.53 198.96 281.25 196L282.5 180Z" />
                }
              </g>
              @if (volume()) {
                <g transform="matrix(-1 0 0 1 400 0)">
                  <g transform="translate(133 189) scale(0.78 0.85) translate(-133 -189)">
                    <use [attr.href]="'#' + gradId + '-pLid'" transform="translate(0 3)" [attr.fill]="vt().ext" />
                    <use [attr.href]="'#' + gradId + '-pLid'" [attr.fill]="'url(#' + gradId + '-feat)'" />
                    <g [attr.clip-path]="'url(#' + gradId + '-cLid)'">
                      <use [attr.href]="'#' + gradId + '-pLid'" transform="translate(0 3)" fill="none" [attr.stroke]="'url(#' + gradId + '-gloss)'" stroke-width="3.4" />
                      <use [attr.href]="'#' + gradId + '-pLid'" transform="translate(0 -3)" fill="none" [attr.stroke]="'url(#' + gradId + '-glossB)'" stroke-width="3.4" />
                    </g>
                  </g>
                  @if (variant() === 'female') {
                    <g transform="translate(133 189) scale(0.78 0.85) translate(-133 -189)">
                      <path class="st" stroke-width="5" d="M90.5 190.5Q85 182.4 79.5 181.5" />
                      <path class="st" stroke-width="4.5" d="M89 196Q83.5 195.3 76.5 192.5" />
                    </g>
                  }
                </g>
              } @else {
                <path class="ink" d="M222.59 183.63C237.22 179.02 251.5 178.05 266.17 178.11C280.44 178.71 295.28 180.6 309.83 183.92C320.28 183.45 321.31 201.32 310.86 201.32C296.33 196.47 281.1 193.96 266.52 193.25C251.18 192.14 236.68 194.73 222.29 197.89C212.32 197.89 212.62 183.76 222.59 183.63Z" />
                @if (variant() === 'female') {
                  <path class="st" stroke-width="5" d="M310.5 190.5Q316.5 183.3 322.5 182.5" />
                  <path class="st" stroke-width="4.5" d="M312 196Q317 195.1 323.5 191.5" />
                }
              }
            </g>
          </g>
        </g>

        <!-- Boca -->
        <g #mouthGroup [class.vol-features]="volume()">
          @if (volume()) {
            <g transform="translate(0 -22)">
              <g transform="translate(200 277) scale(0.77 0.85) translate(-200 -277)">
                <use [attr.href]="'#' + gradId + '-pMouth'" transform="translate(0 3)" [attr.fill]="vt().ext" />
                <use [attr.href]="'#' + gradId + '-pMouth'" [attr.fill]="'url(#' + gradId + '-feat)'" />
                <g [attr.clip-path]="'url(#' + gradId + '-cMouth)'">
                  <use [attr.href]="'#' + gradId + '-pMouth'" transform="translate(0 3)" fill="none" [attr.stroke]="'url(#' + gradId + '-gloss)'" stroke-width="3.4" />
                  <use [attr.href]="'#' + gradId + '-pMouth'" transform="translate(0 -3)" fill="none" [attr.stroke]="'url(#' + gradId + '-glossB)'" stroke-width="3.4" />
                </g>
              </g>
            </g>
          } @else {
            <path class="ink" d="M170.83 267.62C180.37 273.71 190.69 275.45 200.32 274.34C210.24 274.47 219.89 271.58 229.48 265.17C236.04 264.98 235.88 278.08 229.32 278.08C219.98 284.25 209.26 288.98 199.63 289.4C190.8 289.15 181.15 285.07 170.52 278.51C163.17 278.51 163.49 268.99 170.83 267.62Z" />
          }
        </g>
        </g>
      </g>
    </svg>
  `,
})
export class DefaultAvatarComponent implements AfterViewInit, OnDestroy {
  readonly name = input<string>('');
  readonly gender = input<'male' | 'female' | 'auto'>('auto');
  readonly color = input<string | null>(null);
  readonly interactive = input<boolean>(true);
  /** Permite desactivar el seguimiento del mouse y dejar solo gestos aleatorios. */
  readonly followPointer = input<boolean>(true);
  /** Controla si la animación corre; úsalo con visibilidad real (IntersectionObserver). */
  readonly active = input<boolean>(true);
  /** Permite reemplazar el conjunto de gestos, por ejemplo en el laboratorio de avatares. Por defecto, base + candidatos aprobados. */
  readonly gestures = input<readonly AvatarGesture[]>(ALL_AVATAR_GESTURES);
  /** Modo volumen 3D: esfera con luz/sombra y rasgos con relieve. Activo por defecto en la app (aprobado); el laboratorio puede volver a plano. */
  readonly volume = input(true);
  /** Fondo sólido opcional solo en modo volumen (p. ej. '#0B0B0B' como la referencia). Por defecto, el degradado del preset. */
  readonly volumeBg = input<string | null>(null);

  readonly gradId = `utopik-av-g-${++nextAvatarUid}`;
  readonly variant = computed(() => inferAvatarVariant(this.name(), this.gender()));
  readonly palette = computed(() => resolveAvatarPalette(this.color()));
  /** Tonos derivados del volumen 3D v2 (proporciones corregidas, ver laboratorio). */
  protected readonly vt = computed(() => {
    const p = this.palette();
    const dark = p.ink.toUpperCase() === '#F7F7F7';
    const lite = p.stop0;
    const base = p.stop1;
    return {
      dark,
      // Cuerpo saturado: la base domina, la luz es un parche aparte
      c0: mixHex(lite, '#FFFFFF', 0.15),
      c1: mixHex(lite, base, 0.35),
      c2: mixHex(lite, base, 0.8),
      base,
      deep: mixHex(base, '#000000', dark ? 0.5 : 0.12),
      // Sombra con matiz (lima -> verde oliva), no gris
      shade: dark ? '#000000' : mixHex(base, '#000000', 0.5),
      // Parche de luz: tono pálido del propio color, no blanco
      glow: mixHex(lite, '#FFFFFF', dark ? 0.35 : 0.5),
      // Rim solo para el preset negro (separa la esfera del fondo)
      rim: '#A8A8A8',
      // Rasgos
      featTop: dark ? '#FFFFFF' : mixHex(p.ink, '#FFFFFF', 0.2),
      featBot: dark ? mixHex(p.ink, '#000000', 0.22) : '#000000',
      ext: dark ? mixHex(p.ink, '#000000', 0.55) : '#000000',
      glossA: dark ? 0.85 : 0.6,
      glossB: dark ? 0.3 : 0.2,
    };
  });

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
  private lastFrameAt = 0;
  private mouseListener?: (e: MouseEvent) => void;
  private lastMouseAt = Number.NEGATIVE_INFINITY;
  private gestureScheduler?: AvatarGestureScheduler;
  private gestureSchedulerGestures?: readonly AvatarGesture[];
  private blinkGeneration = 0;
  private targetExpression: AvatarExpression = {};
  private currentExpression: Required<Omit<AvatarExpression, 'durationMs'>> = {
    mouthX: 0,
    mouthY: 0,
    mouthScaleX: 1,
    mouthScaleY: 1,
    mouthRotate: 0,
    leftEyeScaleY: 1,
    rightEyeScaleY: 1,
    headTilt: 0,
    headY: 0,
    headScale: 1,
  };
  private expressionTimer?: ReturnType<typeof setTimeout>;

  // Estado suavizado vs objetivo normalizado [-1, 1]
  private targetX = 0;
  private targetY = 0;
  private currentX = 0;
  private currentY = 0;
  private blinkScale = 1;

  private readonly gestureContext: AvatarGestureContext = {
    look: (x, y) => {
      if (this.followPointer() && performance.now() - this.lastMouseAt < 2800) return;
      this.targetX = x;
      this.targetY = y;
    },
    blink: () => this.runBlinkSequence([{ scale: 0.06, at: 0 }, { scale: 1, at: 115 }]),
    doubleBlink: () => this.runBlinkSequence([
      { scale: 0.06, at: 0 },
      { scale: 1, at: 115 },
      { scale: 0.06, at: 255 },
      { scale: 1, at: 360 },
    ]),
    express: (patch) => this.applyExpression(patch),
  };

  constructor() {
    effect(() => {
      if (this.interactive() && this.active()) {
        this.startMotion();
      } else {
        this.stopMotion();
      }
    });
    effect(() => {
      this.togglePointerTracking(this.interactive() && this.followPointer());
    });
  }

  ngAfterViewInit(): void {
    this.renderPose();
  }

  ngOnDestroy(): void {
    this.stopMotion();
    this.togglePointerTracking(false);
  }

  private prefersReducedMotion(): boolean {
    return typeof window !== 'undefined'
      && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  }

  private startMotion(): void {
    if (typeof window === 'undefined' || this.prefersReducedMotion()) return;
    const gestures = this.gestures();
    this.ngZone.runOutsideAngular(() => {
      if (!this.gestureScheduler || this.gestureSchedulerGestures !== gestures) {
        this.gestureScheduler?.stop();
        this.gestureScheduler = new AvatarGestureScheduler(this.gestureContext, gestures);
        this.gestureSchedulerGestures = gestures;
      }
      this.gestureScheduler.start();
      this.startLoop();
    });
  }

  private stopMotion(): void {
    this.gestureScheduler?.stop();
    this.blinkGeneration++;
    this.blinkScale = 1;
    this.targetX = 0;
    this.targetY = 0;
    this.currentX = 0;
    this.currentY = 0;
    this.targetExpression = {};
    this.currentExpression = {
      mouthX: 0, mouthY: 0, mouthScaleX: 1, mouthScaleY: 1, mouthRotate: 0,
      leftEyeScaleY: 1, rightEyeScaleY: 1, headTilt: 0, headY: 0, headScale: 1,
    };
    if (this.expressionTimer) {
      clearTimeout(this.expressionTimer);
      this.expressionTimer = undefined;
    }
    this.stopLoop();
    this.renderPose();
  }

  private applyExpression(patch: AvatarExpression): void {
    this.targetExpression = { ...patch };
    if (this.expressionTimer) clearTimeout(this.expressionTimer);
    const holdMs = patch.durationMs ?? 780;
    this.expressionTimer = setTimeout(() => {
      this.targetExpression = {};
      this.expressionTimer = undefined;
    }, holdMs);
  }

  private togglePointerTracking(enabled: boolean): void {
    if (typeof window === 'undefined') return;
    const shouldTrack = enabled && !this.prefersReducedMotion();
    if (shouldTrack && !this.mouseListener) {
      this.mouseListener = (event: MouseEvent) => this.onMouseMove(event);
      this.ngZone.runOutsideAngular(() => {
        window.addEventListener('mousemove', this.mouseListener!, { passive: true });
      });
      return;
    }
    if (!shouldTrack && this.mouseListener) {
      window.removeEventListener('mousemove', this.mouseListener);
      this.mouseListener = undefined;
      this.targetX = 0;
      this.targetY = 0;
    }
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

  private runBlinkSequence(steps: readonly { scale: number; at: number }[]): void {
    const generation = ++this.blinkGeneration;
    for (const step of steps) {
      setTimeout(() => {
        if (generation === this.blinkGeneration) {
          this.blinkScale = step.scale;
        }
      }, step.at);
    }
  }

  private startLoop(): void {
    if (this.rafId) return;
    this.lastFrameAt = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameAt) / 1000));
      this.lastFrameAt = now;
      const alphaLook = 1 - Math.exp(-dt / 0.09);
      const alphaEye = 1 - Math.exp(-dt / 0.055);
      const alphaMouth = 1 - Math.exp(-dt / 0.09);
      const alphaHead = 1 - Math.exp(-dt / 0.13);

      this.currentX += (this.targetX - this.currentX) * alphaLook;
      this.currentY += (this.targetY - this.currentY) * alphaLook;
      const e = this.currentExpression;
      const t = this.targetExpression;
      e.mouthX += ((t.mouthX ?? 0) - e.mouthX) * alphaMouth;
      e.mouthY += ((t.mouthY ?? 0) - e.mouthY) * alphaMouth;
      e.mouthScaleX += ((t.mouthScaleX ?? 1) - e.mouthScaleX) * alphaMouth;
      e.mouthScaleY += ((t.mouthScaleY ?? 1) - e.mouthScaleY) * alphaMouth;
      e.mouthRotate += ((t.mouthRotate ?? 0) - e.mouthRotate) * alphaMouth;
      e.leftEyeScaleY += ((t.leftEyeScaleY ?? 1) - e.leftEyeScaleY) * alphaEye;
      e.rightEyeScaleY += ((t.rightEyeScaleY ?? 1) - e.rightEyeScaleY) * alphaEye;
      e.headTilt += ((t.headTilt ?? 0) - e.headTilt) * alphaHead;
      e.headY += ((t.headY ?? 0) - e.headY) * alphaHead;
      e.headScale += ((t.headScale ?? 1) - e.headScale) * alphaHead;
      this.renderPose();
      this.rafId = requestAnimationFrame(step);
    };
    this.rafId = requestAnimationFrame(step);
  }

  private stopLoop(): void {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = undefined;
  }

  private renderPose(): void {
    const x = this.currentX;
    const y = this.currentY;
    const e = this.currentExpression;

    const headTilt = x * 3.4 + e.headTilt;
    const faceShiftX = x * 16;
    const faceShiftY = y * 11;
    const pupilX = x * 8.5;
    const pupilY = y * 5.2;
    const leftScaleY = Math.min(1.28, Math.max(0.06, this.blinkScale * e.leftEyeScaleY));
    const rightScaleY = Math.min(1.28, Math.max(0.06, this.blinkScale * e.rightEyeScaleY));

    this.headGroup?.nativeElement.setAttribute(
      'transform',
      `translate(200 ${(212 + e.headY).toFixed(2)}) rotate(${headTilt.toFixed(2)}) scale(${e.headScale.toFixed(3)}) translate(-200 -212)`
    );

    this.leftEyePos?.nativeElement.setAttribute(
      'transform',
      `translate(${(135 + faceShiftX).toFixed(2)} ${(190 + faceShiftY).toFixed(2)})`
    );
    this.rightEyePos?.nativeElement.setAttribute(
      'transform',
      `translate(${(265 + faceShiftX).toFixed(2)} ${(190 + faceShiftY).toFixed(2)})`
    );

    this.leftBlink?.nativeElement.setAttribute(
      'transform',
      `scale(1 ${leftScaleY.toFixed(3)})`
    );
    this.rightBlink?.nativeElement.setAttribute(
      'transform',
      `scale(1 ${rightScaleY.toFixed(3)})`
    );

    const pupilAttr = `translate(${pupilX.toFixed(2)} ${pupilY.toFixed(2)})`;
    this.leftPupil?.nativeElement.setAttribute('transform', pupilAttr);
    this.rightPupil?.nativeElement.setAttribute('transform', pupilAttr);

    this.mouthGroup?.nativeElement.setAttribute(
      'transform',
      `translate(${(faceShiftX * 0.72 + e.mouthX).toFixed(2)} ${(faceShiftY * 0.65 + e.mouthY).toFixed(2)}) `
      + `translate(200 275) rotate(${e.mouthRotate.toFixed(2)}) scale(${e.mouthScaleX.toFixed(2)} ${e.mouthScaleY.toFixed(2)}) translate(-200 -275)`
    );

    // Volumen 3D: el brillo se desplaza apenas en contra de la mirada y la sombra
    // de suelo respira con la escala de la cabeza. Solo en modo volumen.
    if (this.volume()) {
      const svg = this.svgEl?.nativeElement;
      const spec = svg?.querySelector(`[id="${this.gradId}-spec"]`);
      spec?.setAttribute('transform', `translate(${(-x * 7).toFixed(2)} ${(-y * 5).toFixed(2)})`);
      const shadow = svg?.querySelector(`[id="${this.gradId}-shadow"]`);
      const shadowScaleX = Math.min(1.12, Math.max(0.88, 1 + (e.headScale - 1) * 0.7 - Math.abs(e.headY) * 0.004));
      shadow?.setAttribute(
        'transform',
        `translate(200 362) scale(${shadowScaleX.toFixed(3)} 1) translate(-200 -362)`,
      );
    }
  }
}
