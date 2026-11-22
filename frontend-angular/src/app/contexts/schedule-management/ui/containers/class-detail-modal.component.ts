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
           [ngClass]="facade.isExpanded() ? 'p-0 bg-[var(--utopik-onyx)]' : 'p-3 sm:p-4 md:p-6 bg-black/85 backdrop-blur-md'"
           (click)="onBackdrop($event)">
        <div class="relative flex flex-col transition-all duration-300 ease-out overflow-hidden"
             [ngClass]="facade.isExpanded() ? 'w-full h-full rounded-none bg-[var(--utopik-onyx)] shadow-none' : 'w-full max-w-3xl h-[82vh] sm:h-[85vh] r-overlay bg-[var(--utopik-carbon-black)] text-white shadow-2xl'"
             (click)="$event.stopPropagation()">
          <div class="transition-all duration-300 shrink-0 bg-[var(--utopik-carbon-black)]"
               [ngClass]="facade.isExpanded() ? 'px-3 sm:px-8 py-2.5 sm:py-3' : 'px-4 sm:px-6 py-3.5 sm:py-4'">
            <div class="max-w-4xl mx-auto w-full flex items-center justify-between gap-2 sm:gap-3">
              <div class="space-y-0.5 min-w-0 flex-1">
                <div class="flex items-center gap-2">
                  @if (facade.detail().isPresencial) {
                    <span class="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold badge-solid-presencial px-2.5 py-0.5 r-control-xs shrink-0">
                      <lucide-icon name="map-pin" class="h-2.5 w-2.5 sm:h-3 sm:w-3"></lucide-icon>Presencial
                    </span>
                  } @else if (facade.detail().isRemoteZoom) {
                    <span class="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold badge-solid-zoom px-2.5 py-0.5 r-control-xs shrink-0">
                      <lucide-icon name="video" class="h-2.5 w-2.5 sm:h-3 sm:w-3"></lucide-icon>Zoom
                    </span>
                  } @else {
                    <span class="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold badge-solid-virtual px-2.5 py-0.5 r-control-xs shrink-0">
                      <lucide-icon name="wifi" class="h-2.5 w-2.5 sm:h-3 sm:w-3"></lucide-icon>Virtual
                    </span>
                  }
                  @if (facade.detail().week > 0) {
                    <span class="text-xs font-medium text-neutral-400 whitespace-nowrap">Semana {{ facade.detail().week }}</span>
                  }
                </div>
                <h2 class="font-bold text-white truncate transition-all"
                    [ngClass]="facade.isExpanded() ? 'text-xs sm:text-sm text-neutral-300 max-w-[240px] sm:max-w-[500px]' : 'text-sm sm:text-base'">
                  {{ facade.detail().cleanTitle }}
                </h2>
              </div>
              <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
                @if (facade.isExpanded()) {
                  <button (click)="facade.restore()" class="inline-flex items-center gap-1 r-control-md bg-white/10 hover:bg-white hover:text-black px-2.5 py-1 text-xs font-bold text-white transition cursor-pointer">
                    <lucide-icon name="chevron-down" class="h-3.5 w-3.5"></lucide-icon><span>Ver aula</span>
                  </button>
                } @else if (facade.messages().length > 1) {
                  <button (click)="facade.expand()" class="inline-flex items-center gap-1 r-control-md bg-white/5 hover:bg-white/15 px-2.5 py-1 text-xs font-semibold text-neutral-300 hover:text-white transition cursor-pointer">
                    <lucide-icon name="maximize-2" class="h-3.5 w-3.5"></lucide-icon><span class="hidden sm:inline">Pantalla completa</span>
                  </button>
                }
                <button (click)="close.emit()" aria-label="Cerrar modal"
                        class="flex h-8 w-8 items-center justify-center r-panel bg-white/5 text-neutral-400 hover:bg-white/10 hover:text-white transition cursor-pointer shrink-0">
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

          <div class="shrink-0 bg-[var(--utopik-carbon-black)]"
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
