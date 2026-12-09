import { ChangeDetectionStrategy, Component, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { AVATAR_COLOR_PRESETS, DefaultAvatarComponent } from './default-avatar.component';
import {
  AvatarGesture,
  CANDIDATE_AVATAR_GESTURES,
  DEFAULT_AVATAR_GESTURES,
} from './avatar-motion';

interface GestureDemo {
  readonly id: string;
  readonly group: 'Activo' | 'Candidato';
  readonly gesture: AvatarGesture;
  readonly gestureSet: readonly AvatarGesture[];
}

@Component({
  selector: 'app-avatar-lab',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, DefaultAvatarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-[var(--utopik-onyx)] text-[var(--utopik-platinum)] px-4 sm:px-6 lg:px-8 py-6 sm:py-10 pb-24">
      <div class="max-w-6xl mx-auto space-y-8 text-left">
        <header class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div class="space-y-2">
            <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--accent-lime)]">Página oculta</p>
            <h1 class="text-3xl sm:text-4xl font-extrabold tracking-[-0.04em] leading-none">Laboratorio de avatares</h1>
            <p class="text-xs sm:text-sm text-[var(--text-muted)] max-w-2xl leading-relaxed">
              Cada tarjeta repite un gesto para compararlo. Los gestos marcados como candidato ya están activos en la app junto con los base.
              Abre esta página con <span class="font-sans text-[var(--foreground)]">#avatar-lab</span> en la URL.
            </p>
          </div>
          <button
            type="button"
            (click)="close.emit()"
            class="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-xs font-bold cursor-pointer transition-colors shrink-0"
            style="border-radius: var(--r-button)"
          >
            <lucide-icon name="arrow-left" class="h-4 w-4"></lucide-icon>
            <span>Volver a la app</span>
          </button>
        </header>

        <section class="bg-[var(--surface-card)] p-5 sm:p-6 space-y-4" style="border-radius: var(--r-card)">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 class="text-sm font-bold tracking-tight">Mezcla aleatoria completa</h2>
              <p class="text-[11px] text-[var(--text-muted)] mt-0.5">Activos + candidatos compitiendo por peso.</p>
            </div>
            <div class="flex flex-wrap items-center gap-3">
              <div class="flex items-center gap-1 bg-[var(--surface-subtle)] p-1" role="group" aria-label="Estilo del avatar" style="border-radius: var(--r-button)">
                <button
                  type="button"
                  (click)="volume.set(false)"
                  class="px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors"
                  [class.bg-[var(--accent-lime)]]="!volume()"
                  [class.text-[var(--utopik-carbon-black)]]="!volume()"
                  [class.text-[var(--text-muted)]]="volume()"
                  style="border-radius: var(--r-badge)"
                >Plano</button>
                <button
                  type="button"
                  (click)="volume.set(true)"
                  class="px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors"
                  [class.bg-[var(--accent-lime)]]="volume()"
                  [class.text-[var(--utopik-carbon-black)]]="volume()"
                  [class.text-[var(--text-muted)]]="!volume()"
                  style="border-radius: var(--r-badge)"
                >3D</button>
              </div>
              <div class="flex items-center gap-1 bg-[var(--surface-subtle)] p-1" style="border-radius: var(--r-button)">
                <button
                  type="button"
                  (click)="gender.set('male')"
                  class="px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors"
                  [class.bg-[var(--accent-lime)]]="gender() === 'male'"
                  [class.text-[var(--utopik-carbon-black)]]="gender() === 'male'"
                  [class.text-[var(--text-muted)]]="gender() !== 'male'"
                  style="border-radius: var(--r-badge)"
                >Chico</button>
                <button
                  type="button"
                  (click)="gender.set('female')"
                  class="px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors"
                  [class.bg-[var(--accent-lime)]]="gender() === 'female'"
                  [class.text-[var(--utopik-carbon-black)]]="gender() === 'female'"
                  [class.text-[var(--text-muted)]]="gender() !== 'female'"
                  style="border-radius: var(--r-badge)"
                >Chica</button>
              </div>
              <div class="flex items-center gap-1.5">
                @for (preset of colorPresets; track preset.id) {
                  <button
                    type="button"
                    (click)="color.set(preset.id)"
                    [title]="preset.label"
                    [attr.aria-label]="'Color ' + preset.label"
                    class="h-4 w-4 rounded-full border border-[var(--border-subtle)] cursor-pointer transition-transform hover:scale-110"
                    [class.ring-2]="color() === preset.id"
                    [class.ring-[var(--accent-lime)]]="color() === preset.id"
                    [style.background]="preset.stop1"
                  ></button>
                }
              </div>
              <span class="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-lime)]">{{ allGestures.length }} gestos</span>
            </div>
          </div>
          <div class="h-48 w-48 sm:h-56 sm:w-56 mx-auto overflow-hidden" style="border-radius: var(--r-circle)">
            <app-default-avatar [gestures]="allGestures" [followPointer]="false" [gender]="gender()" [color]="color()" [volume]="volume()" />
          </div>
        </section>

        <section class="bg-[var(--surface-card)] p-5 sm:p-6 space-y-4" style="border-radius: var(--r-card)">
          <div>
            <h2 class="text-sm font-bold tracking-tight">Tamaños reales en la app</h2>
            <p class="text-[11px] text-[var(--text-muted)] mt-0.5">Tal como se verá en la app: círculo sin padding interior. El volumen debe seguir leyéndose a 24–56px (posts, tarjetas y listas).</p>
          </div>
          <div class="flex flex-wrap items-end gap-6">
            @for (size of [56, 48, 36, 24]; track size) {
              <div class="space-y-1.5 text-center">
                <div class="mx-auto overflow-hidden" [style.width.px]="size" [style.height.px]="size" style="border-radius: var(--r-circle)">
                  <app-default-avatar [gender]="gender()" [color]="color()" [volume]="volume()" />
                </div>
                <p class="text-[10px] tabular-nums text-[var(--text-muted)]">{{ size }}px</p>
              </div>
            }
          </div>
        </section>

        @for (group of groups; track group) {
          <section class="space-y-3">
            <div class="flex items-center justify-between gap-3">
              <h2 class="text-sm font-bold tracking-tight">{{ group === 'Activo' ? 'Gestos activos hoy' : 'Gestos candidatos' }}</h2>
              <span class="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {{ group === 'Activo' ? defaultGestures.length : candidateGestures.length }}
              </span>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              @for (demo of demosFor(group); track demo.id) {
                <article class="bg-[var(--surface-card)] p-3 space-y-2" style="border-radius: var(--r-card)">
                  <div class="h-28 w-28 sm:h-32 sm:w-32 mx-auto overflow-hidden" style="border-radius: var(--r-circle)">
                    <app-default-avatar [gestures]="demo.gestureSet" [followPointer]="false" [gender]="gender()" [color]="color()" [volume]="volume()" />
                  </div>
                  <div class="text-center">
                    <p class="text-[11px] font-bold text-[var(--foreground)] truncate">{{ demo.id }}</p>
                    <p class="text-[10px] text-[var(--text-muted)]">{{ demo.group }}</p>
                  </div>
                </article>
              }
            </div>
          </section>
        }
      </div>
    </div>
  `,
})
export class AvatarLabComponent {
  readonly close = output<void>();
  readonly gender = signal<'male' | 'female'>('male');
  readonly color = signal<string>('cream');
  /** El 3D es el avatar por defecto también en la app; este interruptor permite comparar contra el plano original. */
  readonly volume = signal(true);
  readonly colorPresets = AVATAR_COLOR_PRESETS;

  readonly defaultGestures = DEFAULT_AVATAR_GESTURES;
  readonly candidateGestures = CANDIDATE_AVATAR_GESTURES;
  readonly allGestures = [...DEFAULT_AVATAR_GESTURES, ...CANDIDATE_AVATAR_GESTURES];
  readonly groups: readonly ('Activo' | 'Candidato')[] = ['Activo', 'Candidato'];

  private readonly demos: readonly GestureDemo[] = [
    ...DEFAULT_AVATAR_GESTURES.map((gesture) => ({
      id: gesture.id, group: 'Activo' as const, gesture, gestureSet: [gesture],
    })),
    ...CANDIDATE_AVATAR_GESTURES.map((gesture) => ({
      id: gesture.id, group: 'Candidato' as const, gesture, gestureSet: [gesture],
    })),
  ];

  demosFor(group: 'Activo' | 'Candidato'): readonly GestureDemo[] {
    return this.demos.filter((demo) => demo.group === group);
  }
}
