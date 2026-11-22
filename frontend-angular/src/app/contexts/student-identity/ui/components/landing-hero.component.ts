import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

/** Dumb: cabecera, hero, tarjetas y pie de la portada. Sin textos prefabricados de datos. */
@Component({
  selector: 'app-identity-landing-hero',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fixed inset-0 pointer-events-none overflow-hidden z-0">
      <div class="absolute -top-40 left-1/2 -translate-x-1/2 w-[40rem] h-[20rem] bg-[var(--accent-lime)]/[0.04] rounded-full blur-[140px]"></div>
      <div class="absolute top-1/3 -right-40 w-[24rem] h-[24rem] bg-blue-500/[0.03] circle blur-[160px]"></div>
    </div>
    <header class="relative z-10 w-full px-4 sm:px-8 lg:px-12 h-14 sm:h-16 flex items-center justify-between gap-3 bg-gradient-to-b from-black/60 via-black/20 to-transparent backdrop-blur-md shrink-0">
      <div class="flex items-center gap-2 sm:gap-2.5 shrink-0">
        <span class="h-1.5 w-1.5 circle bg-white animate-pulse"></span>
        <span class="text-[10px] sm:text-[11px] tracking-wider text-neutral-300 uppercase font-semibold">Estudiantes UTP</span>
      </div>
      <nav class="flex items-center gap-4 sm:gap-6 lg:gap-8 text-[11px] sm:text-xs font-semibold tracking-wider uppercase shrink-0">
        <button type="button" (click)="openAccess.emit()"
                class="text-white border-b border-dashed border-white pb-0.5 cursor-pointer hover:text-[var(--accent-lime)] transition bg-transparent border-t-0 border-l-0 border-r-0">Acceso</button>
        <button type="button" (click)="openPrivacy.emit()"
                class="hidden sm:inline-block text-neutral-400 hover:text-white transition-colors cursor-pointer bg-transparent border-none uppercase font-semibold text-xs tracking-wider">Políticas & Seguridad</button>
      </nav>
    </header>

    <main class="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-8 lg:px-12 py-3 sm:py-6 flex-1 flex flex-col justify-center items-start text-left">
      <div class="w-full space-y-3 sm:space-y-4">
        <h1 class="text-4xl sm:text-5xl lg:text-6xl font-black text-[#f5f2eb] tracking-tight uppercase leading-[1.05]">
          HORARIO<span class="text-[var(--accent-lime)]">.UTP</span>
        </h1>
        <p class="text-xs sm:text-sm lg:text-base text-neutral-400 font-normal leading-relaxed max-w-2xl">
          Organiza, conecta y sincroniza tu ciclo universitario. Horarios oficiales en tiempo real, copiloto de IA académica y red de estudio entre compañeros de la universidad.
        </p>
        <div class="pt-2 sm:pt-4 flex flex-row items-center gap-3 sm:gap-4 w-full sm:w-auto">
          <button type="button" (click)="openAccess.emit()"
                  class="inline-flex items-center justify-center gap-2 sm:gap-3 px-6 sm:px-8 py-3 sm:py-3.5 r-control-lg bg-[var(--accent-lime)] hover:bg-[#a8e63b] text-[#0a0a0c] font-bold text-xs sm:text-sm tracking-wide uppercase shadow-sm transition-all active:scale-95 cursor-pointer group shrink-0 border-none">
            <span>Empezar</span><lucide-icon name="arrow-right" class="h-4 w-4 group-hover:translate-x-1 transition-transform stroke-[2.5]"></lucide-icon>
          </button>
          <button type="button" (click)="openPrivacy.emit()"
                  class="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-4 sm:px-5 py-3 sm:py-3.5 r-control-lg bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-300 hover:text-white font-medium text-xs tracking-wide uppercase transition cursor-pointer shrink-0">
            <lucide-icon name="shield" class="h-3.5 w-3.5 text-[var(--accent-lime)] shrink-0"></lucide-icon><span>Seguridad</span>
          </button>
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3.5 w-full pt-6 sm:pt-8">
        <div class="p-3 sm:p-4 r-card bg-white/[0.02] border border-white/5 space-y-1">
          <div class="flex items-center gap-2 text-white font-semibold text-xs sm:text-sm">
            <lucide-icon name="bot" class="h-3.5 w-3.5 text-[var(--accent-lime)] shrink-0"></lucide-icon>Copiloto de IA
          </div>
          <p class="text-[11px] sm:text-xs text-neutral-400">Analiza rúbricas, cronogramas y prepara tus evaluaciones.</p>
        </div>
        <div class="p-3 sm:p-4 r-card bg-white/[0.02] border border-white/5 space-y-1">
          <div class="flex items-center gap-2 text-white font-semibold text-xs sm:text-sm">
            <lucide-icon name="calendar" class="h-3.5 w-3.5 text-blue-400 shrink-0"></lucide-icon>Sincronización en Vivo
          </div>
          <p class="text-[11px] sm:text-xs text-neutral-400">Horarios de clase, aulas, docentes y tareas desde la UTP.</p>
        </div>
        <div class="p-3 sm:p-4 r-card bg-white/[0.02] border border-white/5 space-y-1">
          <div class="flex items-center gap-2 text-white font-semibold text-xs sm:text-sm">
            <lucide-icon name="graduation-cap" class="h-3.5 w-3.5 text-purple-400 shrink-0"></lucide-icon>Red de Estudio
          </div>
          <p class="text-[11px] sm:text-xs text-neutral-400">Faros de estudio con alumnos de tu carrera y campus.</p>
        </div>
      </div>
    </main>
    <footer class="relative z-10 w-full px-4 sm:px-8 lg:px-12 py-3 sm:h-14 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-neutral-500 bg-gradient-to-t from-black/60 via-black/20 to-transparent backdrop-blur-md shrink-0">
      <div class="flex items-center gap-3 sm:gap-4 text-[11px] sm:text-xs font-normal">
        <span>© {{ year() }} UTP.HORARIO</span>
        <button type="button" (click)="openPrivacy.emit()" class="hover:text-white underline underline-offset-4 cursor-pointer bg-transparent border-none text-neutral-500 text-[11px]">Políticas de Privacidad & Seguridad</button>
      </div>
      <div class="text-[11px] sm:text-xs uppercase tracking-wider font-medium">Estudiantes UTP</div>
    </footer>
  `,
})
export class LandingHeroComponent {
  readonly year = input.required<number>();
  readonly openAccess = output<void>();
  readonly openPrivacy = output<void>();
}
