import { AfterViewInit, Component, ElementRef, EventEmitter, OnDestroy, Output, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { LandingStorySectorComponent } from './components/landing-story-sector.component';
import { LandingVisualMosaicComponent } from './components/landing-visual-mosaic.component';
import { LandingLoginFormComponent } from './landing-login-form.component';

@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [
    CommonModule,
    LucideAngularModule,
    LandingStorySectorComponent,
    LandingVisualMosaicComponent,
    LandingLoginFormComponent
  ],
  template: `
    <div class="utopik-landing bg-[var(--utopik-onyx)] text-[var(--utopik-platinum)] font-sans selection:bg-[var(--utopik-green-yellow)] selection:text-[var(--utopik-onyx)] relative overflow-x-clip">
      
      <!-- BLOQUE SCROLLYTELLING: 2 COLUMNAS (IZQUIERDA SCROLLABLE + DERECHA STICKY) -->
      <div class="relative w-full flex flex-col lg:flex-row">

        <!-- Header sólido oscuro en móvil con riel de progreso GPU (2px) y transparente en desktop -->
        <header class="sticky top-0 lg:absolute lg:top-0 lg:left-0 w-full lg:w-1/2 px-5 sm:px-10 lg:px-14 h-16 sm:h-20 flex items-center justify-between z-30 bg-[var(--utopik-onyx)] lg:bg-transparent border-b border-[var(--border-subtle)] lg:border-b-0">
          <button
            type="button"
            (click)="scrollToTop()"
            class="cursor-pointer bg-transparent border-none p-0 inline-flex items-center text-left"
          >
            <span class="text-2xl sm:text-3xl font-black tracking-tight lowercase text-[var(--utopik-platinum)]">
              utopik<span class="text-[var(--utopik-green-yellow)]">.</span>
            </span>
          </button>

          <div class="flex items-center gap-3 sm:gap-5">
            <button
              type="button"
              (click)="openPrivacy.emit()"
              class="text-xs font-semibold uppercase tracking-wider text-[#a6a7ad] hover:text-[var(--utopik-platinum)] transition cursor-pointer bg-transparent border-none py-1.5"
            >
              Políticas
            </button>
            <button
              type="button"
              (click)="scrollToLogin()"
              class="lg:hidden px-3.5 py-2 rounded-none bg-[var(--utopik-green-yellow)] text-[var(--utopik-onyx)] text-[11px] font-black uppercase tracking-wider transition active:scale-[0.98] cursor-pointer border-none"
            >
              Acceso
            </button>
          </div>

          <!-- Riel de progreso de lectura exclusivo móvil (GPU scaleX) -->
          <div
            class="lg:hidden absolute bottom-0 left-0 right-0 h-[2px] bg-transparent pointer-events-none overflow-hidden"
            aria-hidden="true"
          >
            <div
              class="h-full w-full bg-[var(--utopik-green-yellow)] origin-left transition-transform duration-150 ease-out"
              [style.transform]="'scaleX(' + scrollProgress + ')'"
            ></div>
          </div>
        </header>

        <!-- COLUMNA IZQUIERDA: 4 SECTORES NARRATIVOS (0 AL 3) -->
        <div class="w-full lg:w-1/2 flex flex-col relative z-10">
          
          <!-- Sector 0: Inicio / Hoy -->
          <app-landing-story-sector 
            [isHero]="true"
            eyebrow="Hoy"
            mobileStage="hero"
            title="Tu vida universitaria organizada en un solo lugar." 
            subtitle="Revisa tu próxima clase, encuentra compañeros de estudio en tu campus y accede al marketplace estudiantil sin fricciones." 
            cta="Comenzar" 
            color="lime"
            (ctaClick)="scrollToLogin()">
          </app-landing-story-sector>

          <!-- Sector 1: Horario -->
          <app-landing-story-sector 
            eyebrow="Horario"
            mobileStage="schedule"
            title="Llega directo a tu aula a tiempo y sin estrés." 
            subtitle="Consulta tu horario semanal actualizado con aulas, modalidades, enlaces Zoom y sílabos de cada curso." 
            color="lime">
          </app-landing-story-sector>

          <!-- Sector 2: Study Match -->
          <app-landing-story-sector 
            eyebrow="Study Match"
            mobileStage="networking"
            title="Conecta con compañeros de tu facultad hoy mismo." 
            subtitle="Encuentra estudiantes que llevan tus mismos cursos y coinciden con tus ventanas libres para repasar o armar grupo." 
            color="sandy">
          </app-landing-story-sector>

          <!-- Sector 3: Marketplace -->
          <app-landing-story-sector 
            eyebrow="Marketplace"
            mobileStage="marketplace"
            title="El marketplace hecho por y para estudiantes." 
            subtitle="Compra o vende libros, calculadoras, apuntes y tutorías directamente con otros alumnos de tu universidad." 
            color="platinum">
          </app-landing-story-sector>

        </div>

        <!-- COLUMNA DERECHA STICKY (DESKTOP): MOSAICO VISUAL DE 4 SECTORES -->
        <aside 
          class="hidden lg:flex lg:w-1/2 h-screen sticky top-0 z-20 items-center justify-center p-8 lg:p-14"
          style="background-color: var(--utopik-platinum);"
        >
          <!-- Tracker Recto Minimalista (0px) -->
          <div class="absolute top-8 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-30 select-none pointer-events-none">
            @for (step of [0, 1, 2, 3]; track step) {
              <span 
                class="h-1 rounded-none transition-all duration-300"
                [ngClass]="{
                  'w-7 bg-[var(--utopik-onyx)]': activeSector === step,
                  'w-2 bg-black/25': activeSector !== step
                }"
              ></span>
            }
          </div>

          <!-- Botón Acceso Rápido en esquina superior derecha -->
          <button
            type="button"
            (click)="scrollToLogin()"
            class="absolute top-6 right-8 sm:top-8 sm:right-12 inline-flex items-center gap-2 px-4 py-2.5 rounded-none bg-[var(--utopik-onyx)] text-[var(--utopik-platinum)] hover:bg-[#19191e] transition-all cursor-pointer border-none text-xs font-black uppercase tracking-wider active:scale-[0.98] z-30"
          >
            <span>Acceso</span>
            <lucide-icon name="arrow-down" class="w-3.5 h-3.5 text-[var(--utopik-green-yellow)] stroke-[2.5]"></lucide-icon>
          </button>

          <app-landing-visual-mosaic [active]="activeSector"></app-landing-visual-mosaic>
        </aside>

      </div>

      <!-- SECTOR 4: LOGIN SECTION -->
      <section 
        #loginSection 
        class="utopik-sector min-h-[calc(100dvh-4rem)] lg:min-h-screen w-full flex flex-col items-center justify-center py-10 sm:py-16 px-5 sm:px-10 lg:px-14 relative z-30 bg-[var(--utopik-onyx)] border-t border-[var(--border-subtle)]"
      >
        <div class="w-full max-w-md">
          <app-landing-login-form (openPrivacy)="openPrivacy.emit()"></app-landing-login-form>
        </div>
      </section>

    </div>
  `
})
export class LandingPageComponent implements AfterViewInit, OnDestroy {
  @ViewChild('loginSection') loginSection?: ElementRef<HTMLElement>;
  @Output() openPrivacy = new EventEmitter<void>();

  activeSector = 0;
  scrollProgress = 0;

  private sectors: HTMLElement[] = [];
  private isWheelLocked = false;
  private isProgrammaticScroll = false;
  private wheelUnlockTimer?: ReturnType<typeof setTimeout>;
  private programmaticScrollTimer?: ReturnType<typeof setTimeout>;
  private rafId?: number;
  private wheelListener?: (e: WheelEvent) => void;
  private scrollListener?: () => void;
  private keydownListener?: (e: KeyboardEvent) => void;

  ngAfterViewInit(): void {
    document.documentElement.classList.add('utopik-snap-scroll');
    this.sectors = Array.from(document.querySelectorAll<HTMLElement>('.utopik-sector'));

    this.wheelListener = (e: WheelEvent) => {
      if (window.innerWidth < 1024) return;
      if (Math.abs(e.deltaY) < 16) return;

      e.preventDefault();
      if (this.isWheelLocked) return;

      const direction = e.deltaY > 0 ? 1 : -1;
      const next = Math.max(0, Math.min(this.sectors.length - 1, this.activeSector + direction));
      if (next !== this.activeSector) {
        this.isWheelLocked = true;
        this.goToSector(next);
        this.wheelUnlockTimer = setTimeout(() => {
          this.isWheelLocked = false;
        }, 620);
      }
    };

    window.addEventListener('wheel', this.wheelListener, { passive: false });

    this.scrollListener = () => {
      if (this.rafId) return;
      this.rafId = requestAnimationFrame(() => {
        this.rafId = undefined;
        this.syncScrollState();
      });
    };

    window.addEventListener('scroll', this.scrollListener, { passive: true });

    this.keydownListener = (event: KeyboardEvent) => {
      if (window.innerWidth < 1024) return;
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (event.key === 'ArrowDown' || event.key === 'PageDown') {
        event.preventDefault();
        this.goToSector(this.activeSector + 1);
      } else if (event.key === 'ArrowUp' || event.key === 'PageUp') {
        event.preventDefault();
        this.goToSector(this.activeSector - 1);
      }
    };

    window.addEventListener('keydown', this.keydownListener);
    this.rafId = requestAnimationFrame(() => {
      this.rafId = undefined;
      this.syncScrollState();
    });
  }

  ngOnDestroy(): void {
    document.documentElement.classList.remove('utopik-snap-scroll');
    if (this.wheelListener) window.removeEventListener('wheel', this.wheelListener);
    if (this.scrollListener) window.removeEventListener('scroll', this.scrollListener);
    if (this.keydownListener) window.removeEventListener('keydown', this.keydownListener);
    if (this.wheelUnlockTimer) clearTimeout(this.wheelUnlockTimer);
    if (this.programmaticScrollTimer) clearTimeout(this.programmaticScrollTimer);
    if (this.rafId) cancelAnimationFrame(this.rafId);
  }

  private lockProgrammaticScroll(durationMs = 700): void {
    this.isProgrammaticScroll = true;
    if (this.programmaticScrollTimer) clearTimeout(this.programmaticScrollTimer);
    this.programmaticScrollTimer = setTimeout(() => {
      this.isProgrammaticScroll = false;
    }, durationMs);
  }

  private syncScrollState(): void {
    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    this.scrollProgress = Math.max(0, Math.min(1, window.scrollY / maxScroll));

    if (this.isProgrammaticScroll || !this.sectors.length) return;
    const midY = window.innerHeight * 0.45;
    let closestIdx = this.activeSector;
    let minDistance = Number.POSITIVE_INFINITY;

    this.sectors.forEach((sec, idx) => {
      const rect = sec.getBoundingClientRect();
      const center = rect.top + rect.height * 0.5;
      const dist = Math.abs(center - midY);
      if (dist < minDistance) {
        minDistance = dist;
        closestIdx = idx;
      }
    });

    if (closestIdx !== this.activeSector) {
      this.activeSector = closestIdx;
    }
  }

  goToSector(index: number): void {
    const clamped = Math.max(0, Math.min(this.sectors.length - 1, index));
    this.lockProgrammaticScroll();
    this.activeSector = clamped;
    const target = this.sectors[clamped];
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  scrollToTop(): void {
    this.lockProgrammaticScroll();
    this.activeSector = 0;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  scrollToLogin(): void {
    if (this.loginSection?.nativeElement) {
      this.lockProgrammaticScroll();
      this.activeSector = Math.max(0, this.sectors.length - 1);
      this.loginSection.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    this.goToSector(4);
  }
}
