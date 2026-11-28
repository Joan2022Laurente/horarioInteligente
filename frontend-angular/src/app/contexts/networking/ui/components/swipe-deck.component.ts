import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  ViewChild,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { MatchVm } from '../../application/view-models/match.view-model';
import { NETWORKING_STYLES } from '../networking.styles';

const SWIPE_DISTANCE_THRESHOLD = 95;
const SWIPE_VELOCITY_THRESHOLD = 0.55;

/**
 * Deck swipeable estilo Tinder con seguimiento 1:1 en GPU transform.
 * Cero re-renders de Angular durante el arrastre; física al soltar.
 */
@Component({
  selector: 'app-networking-swipe-deck',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [NETWORKING_STYLES],
  template: `
    @if (loading()) {
      <div class="deck-stage flex items-center justify-center">
        <div class="w-full bg-[var(--surface-card)] border border-[var(--border-subtle)] p-6 space-y-4 animate-pulse" style="border-radius: var(--r-card)">
          <div class="flex items-center justify-between">
            <div class="h-6 w-24 bg-[var(--surface-subtle)]" style="border-radius: var(--r-control-sm)"></div>
            <div class="h-6 w-20 bg-[var(--surface-subtle)]" style="border-radius: var(--r-control-sm)"></div>
          </div>
          <div class="flex items-center gap-4 pt-2">
            <div class="h-16 w-16 circle bg-[var(--surface-subtle)] shrink-0"></div>
            <div class="space-y-2 flex-1">
              <div class="h-5 w-3/4 bg-[var(--surface-subtle)]" style="border-radius: var(--r-control-xs)"></div>
              <div class="h-3.5 w-1/2 bg-[var(--surface-subtle)]" style="border-radius: var(--r-control-xs)"></div>
            </div>
          </div>
          <div class="h-24 w-full bg-[var(--surface-input)]" style="border-radius: var(--r-control-lg)"></div>
          <div class="flex gap-2">
            <div class="h-6 w-16 bg-[var(--surface-subtle)]" style="border-radius: var(--r-control-xs)"></div>
            <div class="h-6 w-20 bg-[var(--surface-subtle)]" style="border-radius: var(--r-control-xs)"></div>
          </div>
        </div>
      </div>
    } @else if (error()) {
      <div class="max-w-md mx-auto bg-[var(--surface-card)] border border-[var(--border-subtle)] p-8 text-center space-y-3" style="border-radius: var(--r-card)">
        <div class="h-11 w-11 mx-auto bg-[var(--surface-subtle)] flex items-center justify-center text-[var(--accent-rose)]" style="border-radius: var(--r-control-lg)">
          <lucide-icon name="info" class="h-5 w-5"></lucide-icon>
        </div>
        <h3 class="text-sm font-bold tracking-tight text-[var(--foreground)]">No se pudo cargar Study Match</h3>
        <p class="text-xs text-[var(--text-muted)] leading-relaxed">{{ error() }}</p>
        <button
          type="button"
          (click)="retry.emit()"
          class="net-btn px-4 py-2 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-xs font-semibold border-none cursor-pointer inline-flex items-center gap-1.5 shadow-none active:scale-[0.97]"
          style="border-radius: var(--r-button)"
        >
          <lucide-icon name="refresh-cw" class="h-3.5 w-3.5"></lucide-icon>
          <span>Reintentar</span>
        </button>
      </div>
    } @else if (!topCard()) {
      <div class="max-w-md mx-auto bg-[var(--surface-card)] border border-[var(--border-subtle)] p-8 text-center space-y-4" style="border-radius: var(--r-card)">
        <div class="h-12 w-12 mx-auto bg-[var(--surface-subtle)] flex items-center justify-center text-[var(--accent-lime)]" style="border-radius: var(--r-control-lg)">
          <lucide-icon name="users" class="h-6 w-6"></lucide-icon>
        </div>
        <div class="space-y-1.5">
          <h3 class="text-base font-bold tracking-tight text-[var(--foreground)]">
            {{ hasPassed() ? 'Revisaste todos los perfiles' : 'No hay perfiles disponibles ahora' }}
          </h3>
          <p class="text-xs text-[var(--text-muted)] leading-relaxed">
            {{ hasPassed()
              ? 'Puedes volver a revisar los perfiles que pasaste, cambiar los filtros o crear una Mesa de Estudio en tu campus.'
              : 'A medida que más estudiantes sincronicen su horario y preferencias, aparecerán aquí según compatibilidad.' }}
          </p>
        </div>
        <div class="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          @if (hasPassed()) {
            <button
              type="button"
              (click)="resetDeck.emit()"
              class="net-btn px-4 py-2 bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] text-[var(--bg-main)] text-xs font-bold border-none cursor-pointer inline-flex items-center gap-1.5 shadow-none active:scale-[0.97]"
              style="border-radius: var(--r-button)"
            >
              <lucide-icon name="rotate-ccw" class="h-3.5 w-3.5"></lucide-icon>
              <span>Reiniciar pila</span>
            </button>
          }
          <button
            type="button"
            (click)="openBeacons.emit()"
            class="net-btn px-4 py-2 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-xs font-semibold border-none cursor-pointer inline-flex items-center gap-1.5 shadow-none active:scale-[0.97]"
            style="border-radius: var(--r-button)"
          >
            <lucide-icon name="map-pin" class="h-3.5 w-3.5 text-[var(--accent-lime)]"></lucide-icon>
            <span>Ver Mesas en Campus</span>
          </button>
        </div>
      </div>
    } @else {
      <div class="space-y-5">
        <div class="deck-stage">
          <!-- Tarjeta siguiente detrás -->
          @if (nextCard(); as behind) {
            <div class="swipe-card-behind p-5 flex flex-col justify-between">
              <div class="flex items-center justify-between">
                <span class="px-2.5 py-1 text-[11px] font-semibold bg-[var(--accent-lime)]/10 text-[var(--accent-lime)] border-none" style="border-radius: var(--r-badge)">
                  {{ behind.compatibility ?? '—' }}% compatible
                </span>
                <span class="text-[11px] text-[var(--text-muted)]">{{ behind.campus || 'UTP' }}</span>
              </div>
              <div class="flex items-center gap-3.5 my-auto opacity-80">
                <div class="h-14 w-14 circle bg-[var(--surface-subtle)] text-[var(--accent-lime)] font-bold text-xl flex items-center justify-center">
                  {{ behind.avatarLetter }}
                </div>
                <div class="min-w-0">
                  <h4 class="text-base font-bold tracking-tight text-[var(--foreground)] truncate">{{ behind.name }}</h4>
                  <p class="text-xs text-[var(--text-muted)] truncate">{{ behind.career || 'Estudiante UTP' }}</p>
                </div>
              </div>
            </div>
          }

          <!-- Tarjeta activa arrastrable -->
          @if (topCard(); as card) {
            <article
              #activeCard
              class="swipe-card p-5 sm:p-6 shadow-none cursor-grab"
              [class.is-dragging]="isDragging()"
              (pointerdown)="onPointerDown($event)"
              (pointermove)="onPointerMove($event)"
              (pointerup)="onPointerUp($event)"
              (pointercancel)="onPointerCancel($event)"
            >
              <!-- Sellos dinámicos al deslizar -->
              <span #likeStamp class="stamp-badge stamp-like">Conectar</span>
              <span #passStamp class="stamp-badge stamp-pass">Pasar</span>

              <!-- Cabecera de afinidad -->
              <div class="flex items-center justify-between gap-2 pb-4 border-b border-[var(--border-subtle)]">
                @if (card.compatibility !== null) {
                  <span
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold bg-[var(--accent-lime)]/10 text-[var(--accent-lime)] border-none"
                    style="border-radius: var(--r-badge)"
                  >
                    <lucide-icon name="zap" class="h-3.5 w-3.5"></lucide-icon>
                    <span>{{ card.compatibility }}% Match</span>
                  </span>
                } @else {
                  <span class="text-xs font-bold text-[var(--accent-lime)]">Estudiante UTP</span>
                }

                <span
                  class="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[var(--text-muted)] bg-[var(--surface-subtle)] border-none"
                  style="border-radius: var(--r-badge)"
                >
                  <lucide-icon name="map-pin" class="h-3 w-3 text-[var(--accent-lime)]"></lucide-icon>
                  <span>{{ card.campus || 'Campus UTP' }}</span>
                </span>
              </div>

              <!-- Identidad del estudiante -->
              <div class="flex items-center gap-4 py-5">
                <div class="h-16 w-16 sm:h-[72px] sm:w-[72px] circle bg-[var(--surface-card)] border-2 border-[var(--accent-lime)]/35 text-[var(--accent-lime)] font-bold text-2xl flex items-center justify-center shrink-0">
                  {{ card.avatarLetter }}
                </div>
                <div class="min-w-0 flex-1">
                  <h3 class="text-lg sm:text-xl font-bold tracking-tight text-[var(--foreground)] leading-tight break-words">
                    {{ card.name }}
                  </h3>
                  <p class="text-xs text-[var(--text-muted)] mt-1 truncate">
                    {{ card.career || 'Pregrado UTP' }}
                    @if (card.cycleLabel) { · <span class="text-[var(--foreground)] font-semibold">{{ card.cycleLabel }}</span> }
                  </p>
                  <div class="flex items-center gap-2 mt-2 flex-wrap">
                    @if (card.whatsappPhone) {
                      <span class="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-lime)] bg-[var(--accent-lime)]/10 border-none px-2.5 py-1" style="border-radius: var(--r-badge)">
                        <lucide-icon name="message-square" class="h-2.5 w-2.5"></lucide-icon>
                        <span>WhatsApp activo</span>
                      </span>
                    }
                    <span class="text-[10px] font-mono text-[var(--text-muted)]">{{ card.studentCode }}</span>
                  </div>
                </div>
              </div>

              <!-- Contexto de compatibilidad (Curso + Ventana libre) -->
              <div class="space-y-2.5 pt-3 border-t border-[var(--border-subtle)]">
                @if (card.courseName) {
                  <div class="flex items-start gap-2.5">
                    <lucide-icon name="book-open" class="h-4 w-4 text-[var(--accent-lime)] mt-0.5 shrink-0"></lucide-icon>
                    <div class="min-w-0">
                      <p class="text-[10px] uppercase font-bold tracking-wider text-[var(--text-muted)]">Curso destacado</p>
                      <p class="text-xs font-bold text-[var(--foreground)] leading-snug">{{ card.courseName }}</p>
                    </div>
                  </div>
                }

                <div class="flex items-start gap-2.5">
                  <lucide-icon name="calendar" class="h-4 w-4 text-[var(--utopik-sandy-brown)] mt-0.5 shrink-0"></lucide-icon>
                  <div class="min-w-0">
                    <p class="text-[10px] uppercase font-bold tracking-wider text-[var(--text-muted)]">Ventana libre</p>
                    <p class="text-xs font-semibold text-[var(--foreground)]">
                      {{ card.sharedWindow }}
                      @if (card.windowLocation) { · {{ card.windowLocation }} }
                    </p>
                  </div>
                </div>

                @if (card.goal) {
                  <p class="text-[11px] text-[var(--text-muted)] pt-1 border-t border-[var(--border-subtle)]">
                    {{ card.goal }}
                  </p>
                }
              </div>

              <!-- Skills -->
              <div class="pt-4">
                @if (card.skills.length) {
                  <div class="flex flex-wrap gap-1.5">
                    @for (skill of card.skills.slice(0, 5); track skill) {
                      <span
                        class="px-2.5 py-1 text-[11px] font-semibold bg-[var(--surface-subtle)] border-none text-[var(--foreground)]"
                        style="border-radius: var(--r-badge)"
                      >
                        {{ skill }}
                      </span>
                    }
                  </div>
                } @else {
                  <p class="text-[11px] text-[var(--text-muted)]">Sin habilidades específicas declaradas.</p>
                }
              </div>
            </article>
          }
        </div>

        <!-- Zona inferior de pulgar (Botones grandes mobile-first) -->
        <div class="flex items-center justify-center gap-4 sm:gap-5 pt-1">
          <button
            type="button"
            (click)="triggerButtonSwipe('left')"
            aria-label="Pasar perfil"
            title="Pasar (Flecha izquierda)"
            class="deck-action-circle h-14 w-14 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--text-muted)] hover:text-[var(--foreground)] border-none shadow-none"
          >
            <lucide-icon name="x" class="h-6 w-6"></lucide-icon>
          </button>

          <button
            type="button"
            (click)="undo.emit()"
            [disabled]="!canUndo()"
            aria-label="Deshacer último swipe"
            title="Deshacer (Tecla Z)"
            class="deck-action-circle h-11 w-11 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--text-muted)] hover:text-[var(--foreground)] border-none shadow-none disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <lucide-icon name="rotate-ccw" class="h-4 w-4"></lucide-icon>
          </button>

          <button
            type="button"
            (click)="triggerButtonSwipe('right')"
            aria-label="Conectar con este estudiante"
            title="Conectar (Flecha derecha)"
            class="deck-action-circle h-16 w-16 bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] text-[var(--bg-main)] border-none shadow-none"
          >
            <lucide-icon name="heart" class="h-7 w-7"></lucide-icon>
          </button>
        </div>

        <p class="text-center text-[11px] text-[var(--text-muted)] select-none">
          Desliza la tarjeta o usa los botones · {{ cards().length }} {{ cards().length === 1 ? 'perfil restante' : 'perfiles restantes' }}
        </p>
      </div>
    }
  `,
})
export class SwipeDeckComponent {
  readonly cards = input.required<readonly MatchVm[]>();
  readonly loading = input(false);
  readonly error = input<string | null>(null);
  readonly canUndo = input(false);
  readonly hasPassed = input(false);

  readonly swiped = output<{ id: string; direction: 'left' | 'right' }>();
  readonly undo = output<void>();
  readonly resetDeck = output<void>();
  readonly retry = output<void>();
  readonly openBeacons = output<void>();

  @ViewChild('activeCard') activeCardRef?: ElementRef<HTMLElement>;
  @ViewChild('likeStamp') likeStampRef?: ElementRef<HTMLElement>;
  @ViewChild('passStamp') passStampRef?: ElementRef<HTMLElement>;

  readonly isDragging = signal(false);
  readonly topCard = computed(() => this.cards()[0] ?? null);
  readonly nextCard = computed(() => this.cards()[1] ?? null);

  private startX = 0;
  private startY = 0;
  private currentX = 0;
  private currentY = 0;
  private startTime = 0;
  private activePointerId: number | null = null;
  private animatingOut = false;

  @HostListener('document:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    const tag = (event.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (!this.topCard() || this.animatingOut) return;

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.triggerButtonSwipe('left');
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.triggerButtonSwipe('right');
    } else if ((event.key === 'z' || event.key === 'Z') && this.canUndo()) {
      event.preventDefault();
      this.undo.emit();
    }
  }

  onPointerDown(event: PointerEvent): void {
    if (this.animatingOut || event.button > 0) return;
    const el = this.activeCardRef?.nativeElement;
    if (!el) return;

    this.activePointerId = event.pointerId;
    el.setPointerCapture(event.pointerId);
    this.startX = event.clientX;
    this.startY = event.clientY;
    this.currentX = 0;
    this.currentY = 0;
    this.startTime = performance.now();
    this.isDragging.set(true);
  }

  onPointerMove(event: PointerEvent): void {
    if (!this.isDragging() || event.pointerId !== this.activePointerId) return;
    this.currentX = event.clientX - this.startX;
    this.currentY = event.clientY - this.startY;
    this.applyTransform(this.currentX, this.currentY);
  }

  onPointerUp(event: PointerEvent): void {
    if (!this.isDragging() || event.pointerId !== this.activePointerId) return;
    this.finishDrag(event);
  }

  onPointerCancel(event: PointerEvent): void {
    if (!this.isDragging() || event.pointerId !== this.activePointerId) return;
    this.isDragging.set(false);
    this.activePointerId = null;
    this.resetCardTransform();
  }

  triggerButtonSwipe(direction: 'left' | 'right'): void {
    const card = this.topCard();
    if (!card || this.animatingOut) return;
    this.flyOut(card.id, direction);
  }

  private finishDrag(event: PointerEvent): void {
    const card = this.topCard();
    const elapsed = Math.max(16, performance.now() - this.startTime);
    const velocityX = this.currentX / elapsed;
    const el = this.activeCardRef?.nativeElement;
    if (el && el.hasPointerCapture(event.pointerId)) {
      el.releasePointerCapture(event.pointerId);
    }

    this.isDragging.set(false);
    this.activePointerId = null;

    if (!card) return;

    if (this.currentX >= SWIPE_DISTANCE_THRESHOLD || velocityX >= SWIPE_VELOCITY_THRESHOLD) {
      this.flyOut(card.id, 'right');
    } else if (this.currentX <= -SWIPE_DISTANCE_THRESHOLD || velocityX <= -SWIPE_VELOCITY_THRESHOLD) {
      this.flyOut(card.id, 'left');
    } else {
      this.resetCardTransform();
    }
  }

  private flyOut(cardId: string, direction: 'left' | 'right'): void {
    const el = this.activeCardRef?.nativeElement;
    this.animatingOut = true;
    if (el) {
      const targetX = direction === 'right' ? 460 : -460;
      const targetRot = direction === 'right' ? 18 : -18;
      el.style.transform = `translate3d(${targetX}px, 24px, 0) rotate(${targetRot}deg)`;
      el.style.opacity = '0';
      if (this.likeStampRef?.nativeElement) {
        this.likeStampRef.nativeElement.style.opacity = direction === 'right' ? '1' : '0';
      }
      if (this.passStampRef?.nativeElement) {
        this.passStampRef.nativeElement.style.opacity = direction === 'left' ? '1' : '0';
      }
    }

    setTimeout(() => {
      this.animatingOut = false;
      this.resetCardTransformImmediate();
      this.swiped.emit({ id: cardId, direction });
    }, 200);
  }

  private applyTransform(dx: number, dy: number): void {
    const el = this.activeCardRef?.nativeElement;
    if (!el) return;
    const rotation = dx * 0.045;
    const dampY = dy * 0.2;
    el.style.transform = `translate3d(${dx}px, ${dampY}px, 0) rotate(${rotation}deg)`;

    const progress = Math.min(1, Math.abs(dx) / SWIPE_DISTANCE_THRESHOLD);
    if (this.likeStampRef?.nativeElement) {
      this.likeStampRef.nativeElement.style.opacity = dx > 12 ? String(progress) : '0';
    }
    if (this.passStampRef?.nativeElement) {
      this.passStampRef.nativeElement.style.opacity = dx < -12 ? String(progress) : '0';
    }
  }

  private resetCardTransform(): void {
    const el = this.activeCardRef?.nativeElement;
    if (el) {
      el.style.transform = 'translate3d(0, 0, 0) rotate(0deg)';
      el.style.opacity = '1';
    }
    if (this.likeStampRef?.nativeElement) this.likeStampRef.nativeElement.style.opacity = '0';
    if (this.passStampRef?.nativeElement) this.passStampRef.nativeElement.style.opacity = '0';
  }

  private resetCardTransformImmediate(): void {
    const el = this.activeCardRef?.nativeElement;
    if (el) {
      el.style.transition = 'none';
      el.style.transform = 'translate3d(0, 0, 0) rotate(0deg)';
      el.style.opacity = '1';
      void el.offsetWidth;
      el.style.transition = '';
    }
    if (this.likeStampRef?.nativeElement) this.likeStampRef.nativeElement.style.opacity = '0';
    if (this.passStampRef?.nativeElement) this.passStampRef.nativeElement.style.opacity = '0';
  }
}
