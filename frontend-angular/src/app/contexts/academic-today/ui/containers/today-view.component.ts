import { ChangeDetectionStrategy, Component, OnInit, inject, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { ContextClassDetailModalComponent as ClassDetailModalComponent } from '@contexts/schedule-management';
import { ACADEMIC_TODAY_PROVIDERS } from '../../academic-today.providers';
import { TodayFacade } from '../../application/facades/today.facade';
import { TodayStore } from '../../application/stores/today.store';
import { ClassTimelineComponent } from '../components/class-timeline.component';
import { EvaluationsTabComponent } from '../components/evaluations-tab.component';
import { HeroClockComponent } from '../components/hero-clock.component';
import { TaskModalsComponent } from '../components/task-modals.component';
import { TasksTabComponent } from '../components/tasks-tab.component';
import { TODAY_STYLES } from '../today.styles';
@Component({
  selector: 'app-today-view',
  standalone: true,
  imports: [
    CommonModule, LucideAngularModule, ClassDetailModalComponent, HeroClockComponent,
    ClassTimelineComponent, TasksTabComponent, EvaluationsTabComponent, TaskModalsComponent,
  ],
  providers: [...ACADEMIC_TODAY_PROVIDERS, TodayStore, TodayFacade],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [TODAY_STYLES],
  template: `
    <div class="today-layout text-white font-sans text-left">
      @if (facade.statusBanner(); as banner) {
        <div class="r-card bg-rose-950/40 border border-rose-500/30 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 w-full lg:col-span-2">
          <div class="flex items-start gap-3">
            <lucide-icon name="alert-circle" class="h-5 w-5 text-rose-400 shrink-0 mt-0.5"></lucide-icon>
            <div class="space-y-1">
              <h3 class="text-sm font-bold text-white">No se pudo sincronizar el horario institucional</h3>
              <p class="text-xs text-rose-200/80">{{ banner.message }}</p>
            </div>
          </div>
          <button type="button" (click)="facade.retrySchedule()" [disabled]="banner.retrying"
                  class="px-4 py-2 r-control-md text-xs font-bold bg-white text-black hover:bg-neutral-200 transition active:scale-95 shrink-0 cursor-pointer disabled:opacity-50">
            {{ banner.retrying ? 'Reintentando...' : 'Reintentar sincronización' }}
          </button>
        </div>
      }
      @if (facade.staleBanner(); as stale) {
        <div class="r-card bg-amber-950/30 border border-amber-500/30 p-3 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 w-full lg:col-span-2">
          <div class="flex items-center gap-2.5">
            <lucide-icon name="cloud-off" class="h-4 w-4 text-amber-400 shrink-0"></lucide-icon>
            <p class="text-xs text-amber-200/90">Modo sin conexión: mostrando horario persistido ({{ stale.snapshotDate }}). La pasarela institucional no respondió.</p>
          </div>
          <button type="button" (click)="facade.retrySchedule()"
                  class="px-3 py-1.5 r-control-sm text-xs font-semibold bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 border border-amber-500/40 transition shrink-0 cursor-pointer">
            Actualizar ahora
          </button>
        </div>
      }
      @if (facade.weekLoadAlerts().length > 0) {
        <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 w-full lg:col-span-2" aria-label="Semanas con alta carga académica">
          @for (alert of facade.weekLoadAlerts(); track alert.week) {
            <div class="r-card p-3.5 sm:p-4 flex items-start gap-3 border"
                 [ngClass]="alert.level === 'red' ? 'bg-rose-950/30 border-rose-500/30' : 'bg-amber-950/30 border-amber-500/30'">
              <lucide-icon name="alert-triangle" class="h-5 w-5 shrink-0 mt-0.5"
                           [ngClass]="alert.level === 'red' ? 'text-rose-400' : 'text-amber-400'"></lucide-icon>
              <div class="space-y-0.5 min-w-0">
                <h3 class="text-sm font-bold text-white">Semana {{ alert.week }} con mucha carga</h3>
                <p class="text-xs" [ngClass]="alert.level === 'red' ? 'text-rose-200/90' : 'text-amber-200/90'">
                  {{ alert.pendingTasks }} entregas pendientes · {{ alert.evaluations }} evaluaciones
                </p>
                <p class="text-[11px] text-white/60">Prepáralas con anticipación esta semana.</p>
              </div>
            </div>
          }
        </section>
      }
      <aside class="today-sidebar">
        <app-today-hero-clock [header]="facade.header()" [hero]="facade.hero()"
                              (askAi)="askAi.emit($event)" (openClass)="facade.openBannerClass()" />
      </aside>

      <div class="today-content">
        @if (facade.hero().showSkeleton) {
          <section class="tabs-slot" aria-label="Cargando contenido">
            <div class="sk" style="height:112px;margin-bottom:12px"></div>
            <div class="sk" style="height:112px;margin-bottom:12px"></div>
            <div class="sk" style="height:112px"></div>
          </section>
        } @else {
          <section class="tabs-slot" aria-label="Contenido del día">
            <div class="seg" role="tablist">
              <i class="thumb" [style.transform]="'translateX(' + (facade.activeTab === 'todayClasses' ? '0%' : facade.activeTab === 'tasks' ? '100%' : '200%') + ')'"></i>
              <button role="tab" [attr.aria-selected]="facade.activeTab === 'todayClasses'" (click)="facade.setTab('todayClasses')">
                <span class="tab-inner"><span>Clases</span><span class="tn">{{ facade.classTimeline().length }}</span></span>
              </button>
              <button role="tab" [attr.aria-selected]="facade.activeTab === 'tasks'" (click)="facade.setTab('tasks')">
                <span class="tab-inner"><span>Tareas</span><span class="tn">{{ facade.taskCounts().all }}</span></span>
              </button>
              <button role="tab" [attr.aria-selected]="facade.activeTab === 'evaluations'" (click)="facade.setTab('evaluations')">
                <span class="tab-inner"><span>Evaluaciones</span><span class="tn">{{ facade.evaluations().length }}</span></span>
              </button>
            </div>
            <div class="panels">
              @switch (facade.activeTab) {
                @case ('todayClasses') {
                  <app-today-class-timeline [classes]="facade.classTimeline()"
                                            [asyncCourses]="facade.asyncCourses()"
                                            [errorMessage]="facade.errorMessage"
                                            (openClass)="facade.selectClassById($event)"
                                            (retry)="facade.retrySchedule()" (navigateToWeekly)="navigateToWeekly.emit()" />
                }
                @case ('tasks') {
                  <app-today-tasks-tab [tasks]="facade.tasks()" [counts]="facade.taskCounts()" [activeFilter]="facade.taskFilter"
                                       (filterChange)="facade.setTaskFilter($event)" (askAi)="askAi.emit($event)"
                                       (openRubric)="onRubric($event)" (openInstructions)="onInstructions($event)"
                                       (toggleExpanded)="facade.toggleExpanded($event)" />
                }
                @case ('evaluations') {
                  <app-today-evaluations-tab [evaluations]="facade.evaluations()" [week]="facade.currentInterval.week"
                                             (openSyllabus)="facade.openSyllabus($event)" (askAi)="askAi.emit($event)" />
                }
              }
            </div>
          </section>
        }
      </div>
    </div>
    <app-context-class-detail-modal [isOpen]="!!facade.selectedLegacyEvent" [event]="facade.selectedLegacyEvent"
                            [weekNumber]="facade.currentInterval.week" [interval]="facade.legacyInterval"
                            (close)="facade.closeClass()" (openGlobalAi)="askAi.emit($event)" />
    <app-today-task-modals [rubric]="facade.activeRubric" [instructions]="facade.selectedTaskForInstructions"
                           (closeRubric)="facade.closeRubric()" (closeInstructions)="facade.closeInstructions()" />
  `,
})
export class TodayViewComponent implements OnInit {
  readonly facade = inject(TodayFacade);

  readonly navigateToWeekly = output<void>();
  readonly askAi = output<string>();

  ngOnInit(): void {
    this.facade.initialize();
  }

  onRubric(taskId: string): void {
    const task = this.facade.findTask(taskId);
    if (task?.rubric) {
      this.facade.openRubric({ rubric: task.rubric, taskTitle: task.title, courseName: task.courseName });
    }
  }

  onInstructions(taskId: string): void {
    const task = this.facade.findTask(taskId);
    if (task) this.facade.openInstructions(task);
  }
}
