import { Injectable, inject } from '@angular/core';
import { ScheduleService } from '@data/services/schedule.service';
import { PeriodReaderPort } from '../../domain/ports/period-reader.port';

@Injectable()
export class SchedulePeriodReader implements PeriodReaderPort {
  private readonly schedule = inject(ScheduleService);

  periodName(): string | null {
    return this.schedule.currentInterval()?.period_name || this.schedule.currentSchedule()?.periodName || null;
  }

  week(): number | null {
    return this.schedule.currentSchedule()?.weekNumber || this.schedule.currentInterval()?.week_number || null;
  }

  totalWeeks(): number | null {
    return this.schedule.currentSchedule()?.totalWeeks || this.schedule.currentInterval()?.total_weeks || null;
  }
}
