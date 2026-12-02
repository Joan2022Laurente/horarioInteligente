import { ChangeDetectionStrategy, Component, OnInit, inject, input, output } from '@angular/core';
import { UTPCurrentInterval, ProcessedCourse } from '@domain/models/utp.model';
import { EXTERNAL_LINKS, ExternalLinks } from '../../../../kernel/index';
import { SCHEDULE_MANAGEMENT_PROVIDERS } from '../../schedule-management.providers';
import { ScheduleFacade } from '../../application/facades/schedule.facade';
import { ScheduleStore } from '../../application/stores/schedule.store';
import { ContextScheduleControlsComponent } from '../components/schedule-controls.component';
import { ScheduleStatusBannersComponent } from '../components/schedule-status-banners.component';
import { VirtualCoursesPanelComponent } from '../components/virtual-courses-panel.component';
import { WeekGridComponent } from '../components/week-grid.component';
import { ContextClassDetailModalComponent } from './class-detail-modal.component';
@Component({
  selector: 'app-weekly-schedule',
  standalone: true,
  imports: [
    ContextScheduleControlsComponent, ScheduleStatusBannersComponent,
    WeekGridComponent, VirtualCoursesPanelComponent, ContextClassDetailModalComponent,
  ],
  providers: [...SCHEDULE_MANAGEMENT_PROVIDERS, ScheduleStore, ScheduleFacade],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col pt-2 sm:pt-3 text-[var(--foreground)] font-sans text-left">
      <app-context-schedule-controls class="block"
        [currentWeek]="facade.currentWeek" [totalWeeks]="facade.totalWeeks"
        [selectedWeek]="facade.selectedWeek" [selectedModality]="facade.selectedModality"
        (weekChange)="facade.setWeek($event)" (modalityChange)="facade.setModality($event)" />
      <app-schedule-status-banners class="block" [banner]="facade.statusBanner()" [retrying]="facade.isLoading"
                                   (retry)="facade.retrySchedule()" />
      <app-week-grid class="block mt-6 sm:mt-8" [days]="facade.days()" (openEvent)="facade.selectEvent($event)" (openZoom)="openZoom($event)" />
      <app-virtual-courses-panel class="block mt-6 sm:mt-8" [courses]="facade.virtualCourses()" (openCourse)="facade.openVirtualCourse($event)" />
      <app-context-class-detail-modal
        [isOpen]="!!facade.selectedEvent" [event]="facade.selectedEvent"
        [weekNumber]="facade.selectedWeek" [interval]="interval()"
        (close)="facade.closeEvent()" (openGlobalAi)="openAi.emit($event)" />
    </div>
  `,
})
export class WeeklyScheduleViewComponent implements OnInit {
  readonly facade = inject(ScheduleFacade);
  private readonly links = inject(EXTERNAL_LINKS) as ExternalLinks;
  readonly interval = input<UTPCurrentInterval | null>(null);
  readonly courses = input<readonly ProcessedCourse[]>([]);
  readonly openAi = output<string>();
  readonly openSyllabus = output<string>();

  ngOnInit(): void {
    this.facade.initialize();
  }

  openZoom(link: string): void {
    if (link) this.links.openNewTab(link);
  }
}
