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
    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-7 gap-4 sm:gap-5">
      @for (day of days(); track day.dayNumber) {
        <div class="flex flex-col min-w-0">
          <div class="pb-2.5 mb-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              <span class="h-1.5 w-1.5 circle shrink-0" [class]="day.isToday ? 'bg-[var(--accent-lime)]' : 'bg-[var(--text-dim)]'"></span>
              @if (day.isToday) {
                <span class="text-xs font-bold tracking-[-0.01em] text-[var(--utopik-platinum)] truncate">{{ day.dayName }}</span>
              } @else {
                <span class="text-xs font-semibold tracking-[-0.01em] text-[var(--text-muted)] truncate">{{ day.dayName }}</span>
              }
              @if (day.isToday) {
                <span class="inline-flex items-center px-1.5 py-0.5 rounded-[var(--r-badge)] text-[10px] font-bold bg-[var(--accent-lime)]/15 text-[var(--accent-lime)]">Hoy</span>
              }
            </div>
            <span class="studio-meta">{{ day.sessions.length }}</span>
          </div>
          <div class="flex flex-col gap-4 flex-1">
            @if (day.sessions.length === 0) {
              <div class="h-28 rounded-[var(--r-card)] border border-[var(--border-subtle)] bg-[var(--surface-card)] flex items-center justify-center text-center text-xs text-[var(--text-muted)] font-medium select-none">Sin clases</div>
            } @else {
              @for (event of day.sessions; track event.id) {
                <app-context-schedule-card
                  [event]="event"
                  [isToday]="day.isToday"
                  [isActive]="day.activeIds.has(event.id)"
                  [auroraStyle]="(day.isToday || day.activeIds.has(event.id)) ? auroraFor(event) : null"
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
