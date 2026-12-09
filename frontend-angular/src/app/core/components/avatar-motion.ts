/**
 * Motor de gestos aleatorios del avatar por defecto.
 * Cada gesto es una pieza independiente que devuelve el retraso hasta el siguiente.
 * Para agregar un gesto nuevo basta con sumarlo a DEFAULT_AVATAR_GESTURES.
 */

export interface AvatarExpression {
  mouthX?: number;
  mouthY?: number;
  mouthScaleX?: number;
  mouthScaleY?: number;
  mouthRotate?: number;
  leftEyeScaleY?: number;
  rightEyeScaleY?: number;
  headTilt?: number;
  headY?: number;
  headScale?: number;
  durationMs?: number;
}

export interface AvatarGestureContext {
  look(x: number, y: number): void;
  blink(): void;
  doubleBlink(): void;
  express(patch: AvatarExpression): void;
}

export interface AvatarGesture {
  readonly id: string;
  readonly weight: number;
  run(context: AvatarGestureContext, random: () => number): number;
}

function between(random: () => number, min: number, max: number): number {
  return min + random() * (max - min);
}

export const DEFAULT_AVATAR_GESTURES: readonly AvatarGesture[] = [
  {
    id: 'look-around',
    weight: 5,
    run: (context, random) => {
      context.look((random() * 2 - 1) * 0.92, (random() * 2 - 1) * 0.72);
      return between(random, 1300, 3500);
    },
  },
  {
    id: 'settle-center',
    weight: 2,
    run: (context, random) => {
      context.look(0, 0);
      return between(random, 1800, 3600);
    },
  },
  {
    id: 'quick-glance',
    weight: 3,
    run: (context, random) => {
      context.look(
        (random() < 0.5 ? -1 : 1) * between(random, 0.2, 0.5),
        (random() * 2 - 1) * 0.25
      );
      return between(random, 900, 1800);
    },
  },
  {
    id: 'blink',
    weight: 3,
    run: (context, random) => {
      context.blink();
      return between(random, 900, 1800);
    },
  },
  {
    id: 'double-blink',
    weight: 1,
    run: (context, random) => {
      context.doubleBlink();
      return between(random, 1400, 2400);
    },
  },
];

/** Gestos validados en el laboratorio y aprobados para la app (activos junto a DEFAULT, ver ALL_AVATAR_GESTURES). */
export const CANDIDATE_AVATAR_GESTURES: readonly AvatarGesture[] = [
  {
    id: 'wink-left',
    weight: 2,
    run: (context, random) => {
      context.look(0.18, 0.04);
      context.express({
        leftEyeScaleY: 0.08,
        rightEyeScaleY: 1.06,
        mouthX: -3,
        mouthY: -1,
        mouthScaleX: 1.1,
        mouthScaleY: 1.0,
        mouthRotate: 5,
        headTilt: -4,
        headY: -1.5,
        durationMs: 480,
      });
      return between(random, 1100, 1800);
    },
  },
  {
    id: 'skeptical',
    weight: 2,
    run: (context, random) => {
      context.look(-0.52, -0.18);
      context.express({
        leftEyeScaleY: 1.1,
        rightEyeScaleY: 0.54,
        mouthScaleX: 0.86,
        mouthScaleY: 0.95,
        mouthRotate: -5,
        headTilt: 4,
        durationMs: 1150,
      });
      return between(random, 1400, 2200);
    },
  },
  {
    id: 'smirk',
    weight: 2,
    run: (context, random) => {
      context.look(0.32, -0.05);
      context.express({
        leftEyeScaleY: 1.02,
        rightEyeScaleY: 0.78,
        mouthX: 5,
        mouthY: -2,
        mouthScaleX: 1.12,
        mouthScaleY: 0.98,
        mouthRotate: -6,
        headTilt: 2.5,
        durationMs: 1000,
      });
      return between(random, 1200, 1900);
    },
  },
  {
    id: 'surprised',
    weight: 1,
    run: (context, random) => {
      context.look(0, -0.32);
      context.express({
        leftEyeScaleY: 1.24,
        rightEyeScaleY: 1.24,
        mouthScaleX: 0.82,
        mouthScaleY: 1.42,
        mouthY: 3,
        headY: -5.5,
        headScale: 1.025,
        durationMs: 880,
      });
      return between(random, 1200, 2000);
    },
  },
  {
    id: 'curious-tilt',
    weight: 2,
    run: (context, random) => {
      const dir = random() < 0.5 ? -1 : 1;
      context.look(dir * 0.55, -0.26);
      context.express({
        leftEyeScaleY: dir < 0 ? 1.12 : 1.02,
        rightEyeScaleY: dir > 0 ? 1.12 : 1.02,
        mouthX: dir * 1.5,
        mouthScaleX: 1.02,
        mouthScaleY: 1.0,
        headTilt: dir * 7.5,
        headY: 2,
        durationMs: 1200,
      });
      return between(random, 1400, 2200);
    },
  },
  {
    id: 'nod-yes',
    weight: 2,
    run: (context, random) => {
      context.look(0, 0.14);
      context.express({
        leftEyeScaleY: 0.9,
        rightEyeScaleY: 0.9,
        headY: 10,
        mouthScaleX: 1.06,
        mouthScaleY: 1.04,
        mouthY: 1.5,
        durationMs: 420,
      });
      return between(random, 1000, 1700);
    },
  },
  {
    id: 'sleepy-sigh',
    weight: 1,
    run: (context, random) => {
      context.look(0, 0.32);
      context.express({
        leftEyeScaleY: 0.38,
        rightEyeScaleY: 0.34,
        mouthScaleX: 0.82,
        mouthScaleY: 1.3,
        mouthY: 3.5,
        headY: 5.5,
        headTilt: 2.5,
        durationMs: 1200,
      });
      return between(random, 1500, 2300);
    },
  },
  {
    id: 'cheeky-grin',
    weight: 1,
    run: (context, random) => {
      context.look(0, 0);
      context.express({
        leftEyeScaleY: 0.8,
        rightEyeScaleY: 0.84,
        mouthScaleX: 1.18,
        mouthScaleY: 1.18,
        mouthY: -1.5,
        headY: -1.5,
        durationMs: 950,
      });
      return between(random, 1100, 1800);
    },
  },
];

/** Conjunto completo aprobado para la app: gestos base + candidatos ya activados. */
export const ALL_AVATAR_GESTURES: readonly AvatarGesture[] = [
  ...DEFAULT_AVATAR_GESTURES,
  ...CANDIDATE_AVATAR_GESTURES,
];

export class AvatarGestureScheduler {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private running = false;

  constructor(
    private readonly context: AvatarGestureContext,
    private readonly gestures: readonly AvatarGesture[] = ALL_AVATAR_GESTURES,
    private readonly random: () => number = Math.random
  ) {}

  start(): void {
    if (this.running || this.gestures.length === 0) return;
    this.running = true;
    this.scheduleNext(0);
  }

  stop(): void {
    this.running = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private scheduleNext(delay: number): void {
    if (!this.running) return;
    this.timer = setTimeout(() => {
      if (!this.running) return;
      const gesture = this.pickGesture();
      const nextDelay = gesture.run(this.context, this.random);
      this.scheduleNext(nextDelay);
    }, delay);
  }

  private pickGesture(): AvatarGesture {
    const total = this.gestures.reduce((sum, gesture) => sum + gesture.weight, 0);
    let threshold = this.random() * total;
    for (const gesture of this.gestures) {
      threshold -= gesture.weight;
      if (threshold <= 0) return gesture;
    }
    return this.gestures[this.gestures.length - 1];
  }
}
