import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { HeaderVm, HeroVm } from '../../application/view-models/hero.view-model';
import { TODAY_STYLES } from '../today.styles';

/** Dumb: reloj, indicador en vivo y progreso de la clase actual. */
@Component({
  selector: 'app-today-hero-clock',
  standalone: true,
  imports: [LucideAngularModule, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [TODAY_STYLES],
  template: `
    <header class="head">
      <div>
        <p class="date">{{ header().dateLabel }} · Semana {{ header().week }}</p>
        <h1>Hoy</h1>
      </div>
      <div class="clock" role="timer" aria-label="Hora actual">
        <span class="dot" [class.live]="header().isLive"></span>
        <span class="tn">{{ header().clockLabel }}</span>
      </div>
    </header>

    @if (hero().showSkeleton) {
      <div class="sk" style="height:268px"></div>
    } @else {
      @switch (hero().phase) {
        @case ('live') {
          <article class="hero live" aria-live="polite">
            <div class="hero-top">
              <span class="status"><span class="dot live"></span>{{ hero().statusLabel }}</span>
              <span [class]="'badge ' + hero().modalityClass">{{ hero().modalityLabel }}</span>
            </div>
            <span class="code">{{ hero().code }}</span>
            <h2>{{ hero().title }}</h2>
            <div class="times tn"><span>{{ hero().startLabel }}</span><span>{{ hero().finishLabel }}</span></div>
            <div class="bar" role="progressbar" [attr.aria-valuenow]="hero().progressPct" aria-valuemin="0" aria-valuemax="100">
              <i [style.width.%]="hero().progressPct"></i>
            </div>
            <div class="meta">
              <div class="cell"><small><lucide-icon name="map-pin" class="i"></lucide-icon>Aula</small><b [class.na]="!hero().aula">{{ hero().aula || 'Sin aula asignada' }}</b></div>
              <div class="cell"><small><lucide-icon name="user" class="i"></lucide-icon>Docente</small><b [class.na]="hero().teacherMissing">{{ hero().teacher || 'Sin docente asignado' }}</b></div>
            </div>
            <ng-container [ngTemplateOutlet]="actions"></ng-container>
          </article>
        }
        @case ('next') {
          <article class="hero next">
            <div class="hero-top">
              <span class="status"><lucide-icon name="clock" class="i"></lucide-icon>{{ hero().statusLabel }}</span>
              <span [class]="'badge ' + hero().modalityClass">{{ hero().modalityLabel }}</span>
            </div>
            <span class="code">{{ hero().code }}</span>
            <h2>{{ hero().title }}</h2>
            <div class="times tn"><span>{{ hero().startLabel }}</span><span>{{ hero().finishLabel }}</span></div>
            <div class="bar"><i style="width:0%"></i></div>
            <div class="meta">
              <div class="cell"><small><lucide-icon name="map-pin" class="i"></lucide-icon>Aula</small><b [class.na]="!hero().aula">{{ hero().aula || 'Sin aula asignada' }}</b></div>
              <div class="cell"><small><lucide-icon name="user" class="i"></lucide-icon>Docente</small><b [class.na]="hero().teacherMissing">{{ hero().teacher || 'Sin docente asignado' }}</b></div>
            </div>
            <ng-container [ngTemplateOutlet]="actions"></ng-container>
          </article>
        }
        @default {
          <article class="hero">
            <div class="free">
              <svg viewBox="0 0 72 72" aria-hidden="true">
                <circle cx="36" cy="36" r="34"/><circle cx="36" cy="36" r="22"/>
                <circle cx="36" cy="36" r="10"/><path d="M2 36h68"/>
              </svg>
              <div>
                <h2>{{ hero().emptyTitle }}</h2>
                <p>{{ hero().emptyMessage }}</p>
              </div>
            </div>
          </article>
        }
      }
    }

    <ng-template #actions>
      <div class="flex flex-wrap items-center gap-2.5 mt-4 pt-4 border-t border-[var(--border-subtle)]">
        @if (hero().zoomLink) {
          <a [href]="hero().zoomLink!" target="_blank" rel="noopener noreferrer"
             class="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--r-button)] bg-[var(--foreground)] hover:opacity-90 text-[var(--bg-main)] text-xs font-bold no-underline transition active:scale-[0.97]">
            <lucide-icon name="video" class="i"></lucide-icon><span>Unirse a Zoom</span>
          </a>
        }
        @if (hero().askPrompt) {
          <button (click)="askAi.emit(hero().askPrompt!)"
                  class="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--r-button)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] border border-[var(--border-subtle)] text-[var(--foreground)] text-xs font-semibold transition active:scale-[0.97] cursor-pointer">
            <lucide-icon name="sparkles" class="i" [style.color]="hero().phase === 'live' ? 'var(--accent-lime)' : 'var(--accent-orange)'"></lucide-icon>
            <span>Consultar IA</span>
          </button>
        }
        <button (click)="openClass.emit()"
                class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[var(--r-button)] bg-transparent hover:bg-[var(--surface-subtle)] text-[var(--text-muted)] hover:text-[var(--foreground)] text-xs font-semibold transition active:scale-[0.97] cursor-pointer ml-auto">
          <span>Ver detalles</span><lucide-icon name="chevron-right" class="i"></lucide-icon>
        </button>
      </div>
    </ng-template>
  `,
})
export class HeroClockComponent {
  readonly header = input.required<HeaderVm>();
  readonly hero = input.required<HeroVm>();

  readonly askAi = output<string>();
  readonly openClass = output<void>();
}
