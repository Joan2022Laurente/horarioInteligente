import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NgStyle } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { UTPEvent } from '@domain/models/utp.model';
import { parseEventTitle } from '../../infrastructure/acl/pao-event-parser';
import { formatScheduleTimeRange } from '../../infrastructure/acl/graphql-time-parser';

/** Dumb: tarjeta de sesión semanal. Reemplaza al componente legado. */
@Component({
  selector: 'app-context-schedule-card',
  standalone: true,
  imports: [NgStyle, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div (click)="cardClick.emit(event())"
         class="group rounded-[var(--r-card)] border border-[var(--border-subtle)] hover:border-[var(--border-medium)] p-4 transition-all duration-300 space-y-3 shadow-none cursor-pointer hover:-translate-y-0.5 active:translate-y-0"
         [class.aurora-ambient-card]="isToday() || isActive()"
         [class]="(isToday() || isActive()) ? '' : 'bg-[var(--surface-card)] hover:bg-[var(--surface-card-hover)]'"
         [ngStyle]="auroraStyle()">
      <div class="flex items-center justify-between gap-1.5">
        @if (event().modality === 'P') {
          <span class="inline-flex items-center px-2.5 py-0.5 rounded-[var(--r-badge)] border-none text-[10.5px] font-semibold whitespace-nowrap bg-[var(--badge-solid-presencial-bg)] text-[var(--badge-solid-presencial-text)]">Presencial</span>
        } @else if (event().modality === 'R') {
          <span class="inline-flex items-center px-2.5 py-0.5 rounded-[var(--r-badge)] border-none text-[10.5px] font-semibold whitespace-nowrap bg-[var(--badge-solid-zoom-bg)] text-[var(--badge-solid-zoom-text)]">En vivo</span>
        } @else {
          <span class="inline-flex items-center px-2.5 py-0.5 rounded-[var(--r-badge)] border-none text-[10.5px] font-semibold whitespace-nowrap bg-[var(--badge-solid-virtual-bg)] text-[var(--badge-solid-virtual-text)]">24/7</span>
        }
        @if (event().modality === 'R' && event().metadata?.zoomLink) {
          <button (click)="zoomClick.emit(event().metadata!.zoomLink!); $event.stopPropagation()"
                  aria-label="Unirse a Zoom"
                  class="flex h-6 w-6 items-center justify-center rounded-[var(--r-control-sm)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] border border-[var(--border-subtle)] text-[var(--utopik-sandy-brown)] cursor-pointer shadow-none transition active:scale-[0.97] shrink-0">
            <lucide-icon name="video" class="h-3 w-3"></lucide-icon>
          </button>
        }
      </div>
      <h4 class="text-[13px] font-bold text-[var(--foreground)] group-hover:text-[var(--accent-lime)] leading-snug line-clamp-2 tracking-[-0.02em]">
        {{ parseTitle(event().title) }}
      </h4>
      <p class="text-[11.5px] font-mono font-medium text-[var(--text-muted)] tabular-nums">{{ range(event().startAt, event().finishAt) }}</p>
    </div>
  `,
})
export class ScheduleCardComponent {
  readonly event = input.required<UTPEvent>();
  readonly isToday = input(false);
  readonly isActive = input(false);
  readonly auroraStyle = input<Record<string, string> | null>(null);

  readonly cardClick = output<UTPEvent>();
  readonly zoomClick = output<string>();

  parseTitle(title: string): string { return parseEventTitle(title).cleanTitle; }
  range(start: string, finish: string): string { return formatScheduleTimeRange(start, finish); }
}
