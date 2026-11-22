import { ChangeDetectionStrategy, Component, HostListener, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { SyllabusModalVm } from '../../application/view-models/syllabus.view-model';
import { EvaluationListComponent } from './evaluation-list.component';
import { WeeklyTimelineComponent } from './weekly-timeline.component';

/** Dumb: presentación del sílabo oficial. Sin servicios, sin datos quemados. */
@Component({
  selector: 'app-catalog-syllabus-modal',
  standalone: true,
  imports: [LucideAngularModule, EvaluationListComponent, WeeklyTimelineComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fixed inset-0 z-50 w-screen h-screen bg-[#0a0a0c] text-white overflow-y-auto animate-fade-in font-sans custom-scrollbar select-text">
      <header class="sticky top-0 z-40 bg-[#0a0a0c]/90 backdrop-blur-xl px-6 py-4 sm:px-12 flex items-center justify-between gap-3 border-b border-white/[0.08]">
        <div class="flex items-center gap-3 min-w-0">
          <button type="button" (click)="close.emit()"
                  class="inline-flex items-center gap-2 r-control-sm bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white px-3 py-1.5 text-xs font-semibold transition cursor-pointer shrink-0">
            <lucide-icon name="arrow-left" class="h-4 w-4"></lucide-icon><span>Volver</span>
          </button>
          @if (vm().hasSyllabus) {
            <span class="hidden md:inline-flex items-center gap-2 text-xs text-neutral-500 truncate">
              <span class="h-1.5 w-1.5 circle bg-[var(--utopik-green-yellow)] shrink-0"></span>
              Oficial UTP · {{ vm().semesterLabel }}
            </span>
          }
        </div>
        <div class="flex items-center gap-2 shrink-0">
          @if (vm().pdfUrl) {
            <a [href]="vm().pdfUrl!" target="_blank" rel="noopener noreferrer"
               class="inline-flex items-center gap-1.5 r-control-sm bg-white/5 hover:bg-white/10 text-neutral-200 px-3.5 py-1.5 text-xs transition no-underline cursor-pointer">
              <lucide-icon name="download" class="h-3.5 w-3.5 text-[var(--utopik-green-yellow)]"></lucide-icon>Descargar PDF
            </a>
          }
          <button type="button" (click)="strategy.emit()"
                  class="inline-flex items-center gap-1.5 r-control-sm bg-[var(--utopik-green-yellow)] hover:bg-[#aef036] text-black px-3.5 py-1.5 text-xs font-bold transition cursor-pointer">
            <lucide-icon name="sparkles" class="h-3.5 w-3.5"></lucide-icon>Estrategia IA
          </button>
          <button (click)="close.emit()" aria-label="Cerrar modal"
                  class="flex h-8 w-8 items-center justify-center r-control-md text-neutral-400 hover:text-white hover:bg-white/5 transition cursor-pointer">
            <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
          </button>
        </div>
      </header>

      <main class="max-w-6xl mx-auto px-6 sm:px-12 pt-20 sm:pt-28 pb-32 space-y-16">
        @if (vm().syncing) {
          <div class="flex flex-col items-center justify-center py-32 space-y-4 text-center">
            <div class="h-10 w-10 circle border-2 border-[var(--utopik-green-yellow)] border-t-transparent animate-spin"></div>
            <p class="text-base font-bold text-white">{{ vm().syncStep }}</p>
          </div>
        } @else if (vm().hasSyllabus) {
          <section class="pt-4 sm:pt-8 pb-12 border-b border-white/[0.08] space-y-6">
            <div class="flex flex-wrap items-center gap-2.5 text-xs uppercase tracking-widest text-neutral-500 font-semibold">
              <span>Sílabo Oficial</span><span>•</span><span>{{ vm().courseCode }}</span><span>•</span>
              <span>{{ vm().creditsLabel }}</span><span>•</span><span>{{ vm().modalityLabel }}</span><span>•</span>
              <span>{{ vm().weeklyHoursLabel }}</span>
            </div>
            <h1 class="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.1]">{{ vm().courseName }}</h1>
            @if (vm().learningGoal) {
              <p class="text-sm sm:text-base text-neutral-400 max-w-4xl leading-relaxed">{{ vm().learningGoal }}</p>
            }
            @if (vm().projectionLabel) {
              <p class="text-xs font-semibold text-[var(--utopik-green-yellow)]">{{ vm().projectionLabel }}</p>
            }
          </section>

          <app-catalog-evaluation-list [evaluations]="vm().evaluations" />
          <app-catalog-weekly-timeline [units]="vm().units" [currentWeek]="week()" />

          @if (vm().methodologySummary) {
            <section class="space-y-4 pt-4 pb-8">
              <h2 class="text-xl sm:text-2xl font-black text-white tracking-tight">Bibliografía y metodología</h2>
              <div class="r-panel bg-[var(--utopik-carbon-black)] p-6 text-xs text-neutral-300 leading-relaxed whitespace-pre-line">{{ vm().methodologySummary }}</div>
            </section>
          }
        } @else {
          <div class="py-32 text-center space-y-4">
            <lucide-icon name="file-question" class="h-12 w-12 mx-auto text-neutral-600"></lucide-icon>
            <p class="text-base font-bold text-white">No se encontró el sílabo oficial para este curso.</p>
            @if (vm().error) { <p class="max-w-md mx-auto text-xs text-neutral-400">{{ vm().error }}</p> }
            <button type="button" (click)="retry.emit()"
                    class="inline-flex items-center gap-2 r-control-md bg-white/10 hover:bg-white/20 px-4 py-2 text-xs font-semibold text-white transition cursor-pointer">
              <lucide-icon name="rotate-ccw" class="h-3.5 w-3.5"></lucide-icon>Reintentar descarga
            </button>
          </div>
        }
      </main>
    </div>
  `,
})
export class SyllabusModalComponent {
  readonly vm = input.required<SyllabusModalVm>();
  readonly week = input(0);

  readonly close = output<void>();
  readonly strategy = output<void>();
  readonly retry = output<void>();

  @HostListener('window:keydown.escape')
  handleEscape(): void {
    this.close.emit();
  }
}
