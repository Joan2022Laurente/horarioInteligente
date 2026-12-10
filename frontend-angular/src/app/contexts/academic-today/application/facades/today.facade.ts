import { computed, effect, inject, Injectable } from '@angular/core';
import { UI_FEEDBACK } from '../../../../kernel/index';
import { TODAY_EVALUATION_READER, TODAY_PREFERENCES, TODAY_SCHEDULE_READER, TODAY_TASK_READER } from '../../academic-today.tokens';
import { AudioCueService } from '../../infrastructure/audio/audio-cue.service';
import { TodayClass, TodaySnapshot } from '../../domain/entities/today-class.entity';
import { TaskFilter, TodayPreferences, TodayTab } from '../../domain/ports/today-preferences.port';
import { extractEnrollmentKeys } from '../../domain/services/enrollment-key-extractor';
import { toLegacyEvent, toLegacyInterval } from '../../infrastructure/mappers/today.mapper';
import { getCurrentAndNextClass } from '../../domain/services/class-progress-policy';
import { buildWeekLoadAlerts } from '../../domain/services/week-load-policy';
import { TodayStore } from '../stores/today.store';
import { buildHeaderVm, buildHeroVm } from '../view-models/hero.view-model';
import {
  buildAsyncCourseVms,
  buildClassTimelineVms,
  buildEvaluationVms,
  buildTaskVms,
  countTasks,
} from '../view-models/tabs.view-model';

/** Única API que ve la UI. Oculta store, puertos y adaptadores. */
@Injectable()
export class TodayFacade {
  private readonly store = inject(TodayStore);
  private readonly scheduleReader = inject(TODAY_SCHEDULE_READER);
  private readonly taskReader = inject(TODAY_TASK_READER);
  private readonly evaluationReader = inject(TODAY_EVALUATION_READER);
  private readonly preferences = inject(TODAY_PREFERENCES);
  private readonly audio = inject(AudioCueService);
  private readonly feedback = inject(UI_FEEDBACK);

  private lastDataKey = '';

  /** Cálculo temporal único compartido: evita tres resoluciones por tick. */
  private readonly classStatus = computed(() =>
    getCurrentAndNextClass(this.store.snapshot().interval.classes, this.store.now()),
  );

  readonly header = computed(() => {
    const snapshot = this.store.snapshot();
    return buildHeaderVm(this.store.now(), snapshot.interval.week, this.classStatus().currentClass !== null);
  });

  readonly hero = computed(() => {
    const snapshot = this.store.snapshot();
    const now = this.store.now();
    const status = this.classStatus();
    return buildHeroVm({
      snapshot,
      classes: snapshot.interval.classes,
      currentClass: status.currentClass,
      nextClass: status.nextClass,
      minutesToNext: status.minutesToNext,
      now,
      manualLoading: this.store.manualLoading(),
    });
  });

  readonly classTimeline = computed(() =>
    buildClassTimelineVms(this.store.snapshot().interval.classes, this.store.now(), this.classStatus().nextClass),
  );

  readonly asyncCourses = computed(() =>
    buildAsyncCourseVms(this.store.snapshot().interval.classes),
  );

  readonly taskCounts = computed(() => countTasks(this.store.tasks()));
  readonly tasks = computed(() =>
    buildTaskVms(this.store.tasks(), this.store.taskFilter(), this.store.now(), this.store.expandedTaskIds()),
  );
  readonly evaluations = computed(() =>
    buildEvaluationVms(this.store.evaluations(), this.store.snapshot().interval.week),
  );

  readonly weekLoadAlerts = computed(() =>
    buildWeekLoadAlerts(this.store.tasks(), this.store.evaluations(), this.store.snapshot().interval.week),
  );

  readonly statusBanner = computed(() => {
    const snapshot = this.store.snapshot();
    const hasClasses = snapshot.interval.classes.length > 0;
    if (snapshot.loadState.status !== 'error' || hasClasses) return null;
    return {
      message: snapshot.loadState.error || 'La pasarela institucional no devolvió el horario.',
      retrying: this.store.manualLoading(),
    };
  });

  readonly staleBanner = computed(() => {
    const snapshot = this.store.snapshot();
    if (snapshot.loadState.status !== 'success' || snapshot.loadState.freshness !== 'STALE') return null;
    if (snapshot.interval.classes.length === 0) return null;
    return { snapshotDate: snapshot.loadState.snapshotDate || 'sincronización previa' };
  });

  constructor() {
    // Efecto hacia el exterior: aviso sonoro sólo en transiciones reales de fase.
    effect(() => this.audio.observe(this.hero().phase, !this.store.initialized()));
  }

  get activeTab(): TodayTab {
    return this.store.activeTab();
  }

  get taskFilter(): TaskFilter {
    return this.store.taskFilter();
  }

  get activeRubric() {
    return this.store.activeRubric();
  }

  get selectedTaskForInstructions() {
    return this.store.selectedTaskForInstructions();
  }

  get currentInterval() {
    return this.store.snapshot().interval;
  }

  /** DTO legado para el modal de detalle, traducido en la ACL del contexto. */
  get selectedLegacyEvent() {
    const selected = this.store.selectedClass();
    return selected ? toLegacyEvent(selected) : null;
  }

  get legacyInterval() {
    return toLegacyInterval(this.store.snapshot().interval);
  }

  findTask(id: string) {
    return this.store.tasks().find((task) => task.id === id) ?? null;
  }

  openBannerClass(): void {
    const status = this.classStatus();
    const banner = status.currentClass ?? status.nextClass;
    if (banner) this.store.selectClass(banner);
  }

  selectClassById(id: string): void {
    const found = this.store.snapshot().interval.classes.find((event) => event.id === id);
    if (found) this.store.selectClass(found);
  }

  get errorMessage(): string | null {
    return this.statusBanner()?.message ?? null;
  }

  initialize(): void {
    const saved = this.preferences.read();
    if (saved) {
      this.store.setActiveTab(saved.activeTab);
      this.store.setTaskFilter(saved.taskFilter);
    }
    this.scheduleReader.observe().subscribe((snapshot) => this.onSnapshot(snapshot));

    if (!this.scheduleReader.cached()) {
      this.scheduleReader.load();
    }
    this.store.markInitialized();
  }

  private onSnapshot(snapshot: TodaySnapshot): void {
    this.store.setSnapshot(snapshot);
    if (!snapshot.loading) this.store.setManualLoading(false);

    const classes = snapshot.interval.classes;
    const dataKey = `${snapshot.interval.week}|${classes.map((event) => event.id).join(',')}`;
    if (dataKey === this.lastDataKey) return;
    this.lastDataKey = dataKey;
    this.reloadDerived(classes, snapshot.interval.week);
  }

  private reloadDerived(classes: readonly TodayClass[], week: number): void {
    if (week <= 0 && classes.length === 0) return;
    const enrolledKeys = extractEnrollmentKeys(classes);
    this.taskReader.load(week, enrolledKeys).subscribe((tasks) => this.store.setTasks(tasks));
    this.store.setEvaluations(this.evaluationReader.read(enrolledKeys, week));
  }

  retrySchedule(): void {
    this.store.setManualLoading(true);
    this.scheduleReader.sync();
    this.feedback.info('Reintentando sincronización con la pasarela institucional.');
  }

  setTab(tab: TodayTab): void {
    this.store.setActiveTab(tab);
    this.persistPreferences();
  }

  setTaskFilter(filter: TaskFilter): void {
    this.store.setTaskFilter(filter);
    this.persistPreferences();
  }

  private persistPreferences(): void {
    const preferences: TodayPreferences = {
      activeTab: this.store.activeTab(),
      taskFilter: this.store.taskFilter(),
      soundEnabled: this.preferences.read()?.soundEnabled ?? false,
    };
    this.preferences.write(preferences);
  }

  toggleExpanded(taskId: string): void {
    this.store.toggleExpanded(taskId);
  }

  closeClass(): void {
    this.store.selectClass(null);
  }

  openRubric(value: { rubric: import('../../domain/entities/today-task.entity').TodayRubric; taskTitle: string; courseName: string }): void {
    this.store.openRubric(value);
  }

  closeRubric(): void {
    this.store.openRubric(null);
  }

  openInstructions(task: import('../../domain/entities/today-task.entity').TodayTask): void {
    this.store.openInstructions(task);
  }

  closeInstructions(): void {
    this.store.openInstructions(null);
  }

  openSyllabus(courseName: string): void {
    this.store.selectCourseForSyllabus(courseName);
  }
}
