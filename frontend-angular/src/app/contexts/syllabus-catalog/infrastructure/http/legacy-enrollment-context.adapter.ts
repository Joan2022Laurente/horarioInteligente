import { Injectable, inject } from '@angular/core';
import { ScheduleService } from '@data/services/schedule.service';
import { EnrollmentContextPort } from '../../domain/ports/enrollment-context.port';

/** Adaptador strangler hacia el ScheduleService hasta migrar schedule-management. */
@Injectable()
export class LegacyEnrollmentContextAdapter implements EnrollmentContextPort {
  private readonly schedule = inject(ScheduleService);

  courses() {
    return this.schedule.processedCourses();
  }

  currentWeek(): number {
    return this.schedule.currentSchedule()?.weekNumber || this.schedule.currentInterval()?.week_number || 0;
  }

  periodName(): string | null {
    return this.schedule.currentInterval()?.period_name || this.schedule.currentSchedule()?.periodName || null;
  }
}
