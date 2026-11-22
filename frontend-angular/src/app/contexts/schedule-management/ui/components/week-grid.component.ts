import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UTPEvent } from '@domain/models/utp.model';
import { ScheduleCardComponent } from './schedule-card.component';
import { getAuroraStyle } from '@data/aurora.helper';

export interface WeekDayVm {
  readonly dayNumber: number;
  readonly dayName: string;
  readonly isToday: boolean;
  readonly sessions: readonly UTPEvent[];
  readonly activeIds: ReadonlySet<string>;
}

/** Dumb: cuadrícula semanal. Sólo presenta; calcula estilos visuales puros. */
@Component({
  selector: 'app-week-grid',
  standalone: true,
  imports: [CommonModule, ScheduleCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-7 gap-3.5 sm:gap-4.5">
      @for (day of days(); track day.dayNumber) {
        <div class="flex flex-col">
          <div class="pb-2.5 flex items-center justify-between">
            <div class="flex items-center gap-1.5">
              <span class="text-xs font-bold tracking-tight"
                    [class.text-white]="day.isToday" [class.text-neutral-400]="!day.isToday">
                {{ day.dayName }}
              </span>
              @if (day.isToday) {
                <span class="inline-flex items-center px-2 py-0.5 r-control-xs text-[10px] font-bold bg-[var(--utopik-green-yellow)]/15 text-[var(--utopik-green-yellow)] leading-none">Hoy</span>
              }
            </div>
          </div>
          <div class="flex flex-col gap-4 flex-1">
            @if (day.sessions.length === 0) {
              <div class="h-28 r-card bg-[var(--utopik-carbon-black)]/60 flex items-center justify-center text-center text-xs text-neutral-600 font-medium select-none">Sin clases</div>
            } @else {
              @for (event of day.sessions; track event.id) {
                <app-context-schedule-card
                  [event]="event"
                  [isActive]="day.activeIds.has(event.id)"
                  [auroraStyle]="day.activeIds.has(event.id) ? auroraFor(event) : null"
                  (cardClick)="openEvent.emit($event)"
                  (zoomClick)="openZoom.emit($event)"
                />
              }
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class WeekGridComponent {
  readonly days = input.required<readonly WeekDayVm[]>();
  readonly openEvent = output<UTPEvent>();
  readonly openZoom = output<string>();

  auroraFor(event: UTPEvent): Record<string, string> {
    const seed = event.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return getAuroraStyle(seed);
  }
}
