import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { UTPCurrentInterval, UTPEvent } from '@domain/models/utp.model';
import { SCHEDULE_MANAGEMENT_PROVIDERS } from '../../schedule-management.providers';
import { ClassDetailFacade } from '../../application/facades/class-detail.facade';
import { ClassChatComposerComponent } from '../components/class-chat-composer.component';
import { ClassChatMessagesComponent } from '../components/class-chat-messages.component';
import { ClassInfoPanelComponent } from '../components/class-info-panel.component';

/** Smart container: layout del modal, ciclo del chat y enrutado de intenciones. */
@Component({
  selector: 'app-context-class-detail-modal',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, ClassInfoPanelComponent, ClassChatMessagesComponent, ClassChatComposerComponent],
  providers: SCHEDULE_MANAGEMENT_PROVIDERS,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (facade.detail().isOpen && event) {
      <div class="fixed inset-0 z-50 flex items-center justify-center transition-all duration-300 font-sans"
           [ngClass]="facade.isExpanded() ? 'p-0 bg-[var(--bg-main)]' : 'p-3 sm:p-4 md:p-6 bg-[var(--overlay-scrim)] backdrop-blur-md'"
           (click)="onBackdrop($event)">
        <div class="relative flex flex-col transition-all duration-300 ease-out overflow-hidden shadow-none"
             [ngClass]="facade.isExpanded() ? 'w-full h-full rounded-none bg-[var(--bg-main)] text-[var(--foreground)]' : 'w-full max-w-3xl h-[82vh] sm:h-[85vh] r-overlay bg-[var(--surface-card)] border border-[var(--border-medium)] text-[var(--foreground)]'"
             (click)="$event.stopPropagation()">
          <div class="transition-all duration-300 shrink-0 bg-[var(--surface-card)] border-b border-[var(--border-subtle)]"
               [ngClass]="facade.isExpanded() ? 'px-3 sm:px-8 py-2.5 sm:py-3' : 'px-4 sm:px-6 py-3.5 sm:py-4'">
            <div class="max-w-4xl mx-auto w-full flex items-center justify-between gap-2 sm:gap-3">
              <div class="space-y-0.5 min-w-0 flex-1">
                <div class="flex items-center gap-2">
                  @if (facade.detail().isPresencial) {
                    <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-[var(--r-badge)] border-none text-[11px] font-semibold bg-[var(--badge-solid-presencial-bg)] text-[var(--badge-solid-presencial-text)] shrink-0">
                      <lucide-icon name="map-pin" class="h-2.5 w-2.5 sm:h-3 sm:w-3"></lucide-icon>Presencial
                    </span>
                  } @else if (facade.detail().isRemoteZoom) {
                    <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-[var(--r-badge)] border-none text-[11px] font-semibold bg-[var(--badge-solid-zoom-bg)] text-[var(--badge-solid-zoom-text)] shrink-0">
                      <lucide-icon name="video" class="h-2.5 w-2.5 sm:h-3 sm:w-3"></lucide-icon>Zoom
                    </span>
                  } @else {
                    <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-[var(--r-badge)] border-none text-[11px] font-semibold bg-[var(--badge-solid-virtual-bg)] text-[var(--badge-solid-virtual-text)] shrink-0">
                      <lucide-icon name="wifi" class="h-2.5 w-2.5 sm:h-3 sm:w-3"></lucide-icon>Virtual
                    </span>
                  }
                  @if (facade.detail().week > 0) {
                    <span class="text-xs font-mono font-medium text-[var(--text-muted)] whitespace-nowrap">Semana {{ facade.detail().week }}</span>
                  }
                </div>
                <h2 class="font-bold text-[var(--foreground)] truncate transition-all tracking-[-0.03em]"
                    [ngClass]="facade.isExpanded() ? 'text-xs sm:text-sm text-[var(--text-muted)] max-w-[240px] sm:max-w-[500px]' : 'text-sm sm:text-base'">
                  {{ facade.detail().cleanTitle }}
                </h2>
              </div>
              <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
                @if (facade.isExpanded()) {
                  <button (click)="facade.restore()" class="inline-flex items-center gap-1 rounded-[var(--r-button)] border-none shadow-none bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] px-4 py-2 text-xs font-semibold transition active:scale-[0.97] cursor-pointer">
                    <lucide-icon name="chevron-down" class="h-3.5 w-3.5"></lucide-icon><span>Ver aula</span>
                  </button>
                } @else if (facade.messages().length > 1) {
                  <button (click)="facade.expand()" class="inline-flex items-center gap-1 rounded-[var(--r-button)] border-none shadow-none bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] px-4 py-2 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--foreground)] transition active:scale-[0.97] cursor-pointer">
                    <lucide-icon name="maximize-2" class="h-3.5 w-3.5"></lucide-icon><span class="hidden sm:inline">Pantalla completa</span>
                  </button>
                }
                <button (click)="close.emit()" aria-label="Cerrar modal"
                        class="flex h-8 w-8 items-center justify-center rounded-[var(--r-button)] border border-[var(--border-subtle)] shadow-none bg-[var(--surface-subtle)] text-[var(--text-muted)] hover:bg-[var(--surface-card-hover)] hover:text-[var(--foreground)] transition active:scale-[0.97] cursor-pointer shrink-0">
                  <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
                </button>
              </div>
            </div>
          </div>

          <div #scrollContainer (scroll)="handleScroll($event)" class="flex-1 overflow-y-auto custom-scrollbar transition-all"
               [ngClass]="facade.isExpanded() ? 'px-4 sm:px-8 py-4 sm:py-6' : 'px-4 sm:px-6 py-4'">
            <div class="max-w-4xl mx-auto w-full space-y-4">
              <app-class-info-panel [detail]="facade.detail()" [hidden]="facade.isExpanded()" />
              <app-class-chat-messages [messages]="facade.messages()" [isLoading]="facade.isLoading()"
                                       [expanded]="facade.isExpanded()" [week]="facade.detail().week"
                                       (sendAction)="facade.send($event)" (retry)="facade.retry()" />
            </div>
          </div>

          <div class="shrink-0 bg-[var(--surface-card)] border-t border-[var(--border-subtle)]"
               [ngClass]="facade.isExpanded() ? 'px-4 sm:px-8 py-3 sm:py-3.5' : 'p-3 sm:p-4'">
            <div class="max-w-4xl mx-auto w-full">
              <app-class-chat-composer [value]="facade.input()" [title]="facade.detail().cleanTitle" [isLoading]="facade.isLoading()"
                                       (valueChange)="facade.setInput($event)" (submit)="onSubmit($event)" />
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class ContextClassDetailModalComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() event: UTPEvent | null = null;
  @Input() weekNumber = 0;
  @Input() interval: UTPCurrentInterval | null = null;
  @Output() close = new EventEmitter<void>();
  @Output() openGlobalAi = new EventEmitter<string>();

  readonly facade = inject(ClassDetailFacade);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen'] || changes['event'] || changes['weekNumber']) {
      this.facade.setContext(this.isOpen, this.event, this.weekNumber, this.interval);
    }
  }

  onBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget && !this.facade.isExpanded()) this.close.emit();
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    this.facade.send();
  }

  handleScroll(event: Event): void {
    const element = event.target as HTMLElement;
    const top = element.scrollTop;
    if (!this.facade.isExpanded() && top > 30 && this.facade.messages().length > 1) this.facade.expand();
    if (this.facade.isExpanded() && top <= 15) this.facade.restore();
  }
}
