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
         class="group r-control-lg p-4 transition-all duration-300 space-y-3 shadow-none cursor-pointer hover:-translate-y-0.5"
         [class]="isActive() ? 'bg-[#282c20]' : 'bg-[var(--utopik-carbon-black)]'"
         [ngStyle]="auroraStyle()">
      <div class="flex items-center justify-between gap-1.5">
        @if (event().modality === 'P') {
          <span class="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--utopik-green-yellow)]">Presencial</span>
        } @else if (event().modality === 'R') {
          <span class="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--utopik-sandy-brown)]">Virtual en vivo</span>
        } @else {
          <span class="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--utopik-platinum)]">Virtual 24/7</span>
        }
        @if (event().modality === 'R' && event().metadata?.zoomLink) {
          <button (click)="zoomClick.emit(event().metadata!.zoomLink!); $event.stopPropagation()"
                  aria-label="Unirse a Zoom"
                  class="flex h-6 w-6 items-center justify-center r-control-sm bg-white/10 hover:bg-white/20 text-white cursor-pointer border-none transition">
            <lucide-icon name="video" class="h-3 w-3"></lucide-icon>
          </button>
        }
      </div>
      <h4 class="text-xs font-bold text-white group-hover:text-[var(--utopik-green-yellow)] leading-snug line-clamp-2">
        {{ parseTitle(event().title) }}
      </h4>
      <p class="text-xs text-neutral-400">{{ range(event().startAt, event().finishAt) }}</p>
    </div>
  `,
})
export class ScheduleCardComponent {
  readonly event = input.required<UTPEvent>();
  readonly isActive = input(false);
  readonly auroraStyle = input<Record<string, string> | null>(null);

  readonly cardClick = output<UTPEvent>();
  readonly zoomClick = output<string>();

  parseTitle(title: string): string { return parseEventTitle(title).cleanTitle; }
  range(start: string, finish: string): string { return formatScheduleTimeRange(start, finish); }
}
