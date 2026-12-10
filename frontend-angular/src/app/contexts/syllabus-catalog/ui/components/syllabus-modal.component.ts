import { ChangeDetectionStrategy, Component, HostListener, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { SyllabusModalVm } from '../../application/view-models/syllabus.view-model';
import { EvaluationListComponent } from './evaluation-list.component';
import { WeeklyTimelineComponent } from './weekly-timeline.component';

/** Dumb: presentación del sílabo oficial. Sin servicios, sin datos quemados. */
@Component({
  selector: 'app-catalog-syllabus-modal',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, EvaluationListComponent, WeeklyTimelineComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fixed inset-0 z-50 w-screen h-screen bg-[var(--bg-main)] text-[var(--foreground)] overflow-y-auto animate-fade-in font-sans custom-scrollbar select-text">
      <header class="sticky top-0 z-40 bg-[var(--bg-main)] backdrop-blur-xl px-6 py-4 sm:px-12 flex items-center justify-between gap-3 border-b border-[var(--border-subtle)]">
        <div class="flex items-center gap-3 min-w-0">
          <button type="button" (click)="close.emit()"
                  class="inline-flex items-center gap-2 rounded-[var(--r-button)] border-none shadow-none bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--text-muted)] hover:text-[var(--foreground)] px-4 py-2 text-xs font-semibold transition active:scale-[0.97] cursor-pointer shrink-0">
            <lucide-icon name="arrow-left" class="h-4 w-4"></lucide-icon><span>Volver</span>
          </button>
          @if (vm().hasSyllabus) {
            <span class="hidden md:inline-flex items-center gap-2 text-xs text-[var(--text-muted)] truncate">
              <span class="h-1.5 w-1.5 circle bg-[var(--accent-lime)] shrink-0"></span>
              Oficial UTP · {{ vm().semesterLabel }}
            </span>
          }
        </div>
        <div class="flex items-center gap-2 shrink-0">
          @if (vm().pdfUrl) {
            <a [href]="vm().pdfUrl!" target="_blank" rel="noopener noreferrer"
               class="inline-flex items-center gap-1.5 rounded-[var(--r-button)] border-none shadow-none bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--text-muted)] hover:text-[var(--foreground)] px-4 py-2 text-xs font-semibold transition active:scale-[0.97] no-underline cursor-pointer">
              <lucide-icon name="download" class="h-3.5 w-3.5 text-[var(--accent-lime)]"></lucide-icon><span class="hidden sm:inline">Descargar PDF</span>
            </a>
          }
          <button type="button" (click)="strategy.emit()"
                  class="inline-flex items-center gap-1.5 rounded-[var(--r-button)] border-none shadow-none bg-[var(--accent-lime)] text-[var(--bg-main)] hover:bg-[var(--accent-lime-hover)] px-4 py-2 text-xs font-bold transition active:scale-[0.97] cursor-pointer">
            <lucide-icon name="sparkles" class="h-3.5 w-3.5"></lucide-icon>Estrategia IA
          </button>
          <button (click)="close.emit()" aria-label="Cerrar modal"
                  class="flex h-8 w-8 items-center justify-center rounded-[var(--r-button)] border border-[var(--border-subtle)] shadow-none bg-[var(--surface-subtle)] text-[var(--text-muted)] hover:bg-[var(--surface-card-hover)] hover:text-[var(--foreground)] transition active:scale-[0.97] cursor-pointer">
            <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
          </button>
        </div>
      </header>

      <main class="max-w-6xl mx-auto px-6 sm:px-12 pt-20 sm:pt-28 pb-32 space-y-16">
        @if (vm().syncing) {
          <div class="flex flex-col items-center justify-center py-32 space-y-4 text-center">
            <div class="h-10 w-10 circle border-2 border-[var(--accent-lime)] border-t-transparent animate-spin"></div>
            <p class="text-base font-bold text-[var(--foreground)]">{{ vm().syncStep }}</p>
          </div>
        } @else if (vm().hasSyllabus) {
          <section class="pt-4 sm:pt-8 pb-12 border-b border-[var(--border-subtle)] space-y-6">
            <div class="flex flex-wrap items-center gap-2.5 text-xs uppercase tracking-widest text-[var(--text-muted)] font-semibold">
              <span>Sílabo Oficial</span><span>•</span><span>{{ vm().courseCode }}</span><span>•</span>
              <span>{{ vm().creditsLabel }}</span><span>•</span><span>{{ vm().modalityLabel }}</span><span>•</span>
              <span>{{ vm().weeklyHoursLabel }}</span>
            </div>
            <h1 class="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.03em] text-[var(--foreground)] leading-[1.1]">{{ vm().courseName }}</h1>
            @if (vm().learningGoal) {
              <p class="text-sm sm:text-base text-[var(--text-muted)] max-w-4xl leading-relaxed">{{ vm().learningGoal }}</p>
            }
            <div class="flex flex-wrap items-center gap-2">
              @if (vm().projectionLabel) {
                <p class="text-xs font-semibold text-[var(--accent-lime)]">{{ vm().projectionLabel }}</p>
              }
              @if (vm().riskLabel) {
                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold border rounded-[var(--r-badge)]"
                      [ngClass]="{
                        'bg-emerald-500/10 text-emerald-300 border-emerald-500/20': vm().riskLevel === 'GREEN',
                        'bg-amber-500/10 text-amber-300 border-amber-500/20': vm().riskLevel === 'AMBER',
                        'bg-rose-500/10 text-rose-300 border-rose-500/20': vm().riskLevel === 'RED',
                        'bg-[var(--surface-subtle)] text-[var(--text-muted)] border-[var(--border-subtle)]': vm().riskLevel === 'NONE'
                      }">
                  <span class="h-2 w-2 rounded-full shrink-0" [ngClass]="{
                    'bg-emerald-400': vm().riskLevel === 'GREEN',
                    'bg-amber-400': vm().riskLevel === 'AMBER',
                    'bg-rose-400': vm().riskLevel === 'RED',
                    'bg-[var(--text-muted)]': vm().riskLevel === 'NONE'
                  }"></span>
                  {{ vm().riskLabel }}
                </span>
              }
            </div>
          </section>

          <app-catalog-evaluation-list [evaluations]="vm().evaluations" />
          <app-catalog-weekly-timeline [units]="vm().units" [currentWeek]="week()" />

          @if (vm().methodologySummary) {
            <section class="space-y-4 pt-4 pb-8">
              <h2 class="text-xl sm:text-2xl font-bold text-[var(--foreground)] tracking-[-0.03em]">Bibliografía y metodología</h2>
              <div class="r-panel bg-[var(--surface-card)] border border-[var(--border-subtle)] p-6 text-xs text-[var(--text-muted)] leading-relaxed whitespace-pre-line shadow-none">{{ vm().methodologySummary }}</div>
            </section>
          }
        } @else {
          <div class="py-32 text-center space-y-4">
            <lucide-icon name="file-question" class="h-12 w-12 mx-auto text-[var(--text-dim)]"></lucide-icon>
            <p class="text-base font-bold text-[var(--foreground)]">No se encontró el sílabo oficial para este curso.</p>
            @if (vm().error) { <p class="max-w-md mx-auto text-xs text-[var(--text-muted)]">{{ vm().error }}</p> }
            <button type="button" (click)="retry.emit()"
                    class="inline-flex items-center gap-2 rounded-[var(--r-button)] border-none shadow-none bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] px-4 py-2 text-xs font-semibold transition active:scale-[0.97] cursor-pointer">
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
