import { ChangeDetectionStrategy, Component, Input, OnChanges, Output, EventEmitter, SimpleChanges, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { UTPCurrentInterval, ScheduleInterval } from '@domain/models/utp.model';
import { AuthService } from '@data/services/auth.service';
import { getClientDailyLimitStatus, incrementClientDailyUsage } from '@data/rate-limit/daily-limiter';
import { AI_GATEWAY_PROVIDERS } from '../../ai-gateway.providers';
import { AiFacade } from '../../application/facades/ai.facade';
import { ChatHistoryComponent } from '../components/chat-history.component';
import { ChatInputComponent } from '../components/chat-input.component';
import { ContextDrawerComponent } from '../components/context-drawer.component';
import { ModelSelectorComponent } from '../components/model-selector.component';
import { MatrixOrbComponent } from '../components/matrix-orb.component';
import { McpGuideModalComponent } from '../../../../features/mcp-guide/mcp-guide-modal.component';

@Component({
  selector: 'app-ai-assistant-modal',
  standalone: true,
  imports: [
    CommonModule,
    LucideAngularModule,
    ChatHistoryComponent,
    ChatInputComponent,
    ContextDrawerComponent,
    ModelSelectorComponent,
    MatrixOrbComponent,
    McpGuideModalComponent,
  ],
  providers: AI_GATEWAY_PROVIDERS,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (facade.isOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-black/85 backdrop-blur-md" (click)="onBackdrop($event)">
        <div class="relative flex flex-col w-full max-w-3xl h-[84vh] rounded-2xl sm:rounded-3xl bg-[#0e0e12] border border-white/10 shadow-2xl overflow-hidden"
             [class.h-full]="facade.expanded()" [class.max-w-none]="facade.expanded()" [class.rounded-none]="facade.expanded()" (click)="$event.stopPropagation()">
          <header class="flex items-center justify-between gap-2 px-4 sm:px-6 py-3.5 border-b border-white/5 bg-[#141418] shrink-0">
            <div class="flex items-center gap-3 min-w-0">
              <div class="relative shrink-0 flex items-center justify-center">
                <app-matrix-orb [size]="facade.expanded() ? 28 : 30" [state]="facade.loading() ? 'thinking' : 'idle'" [colorMode]="'monochrome'"></app-matrix-orb>
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <h2 class="text-sm sm:text-base font-bold text-white tracking-tight leading-tight truncate">Copiloto Académico</h2>
                  @if (facade.expanded()) {
                    <span class="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 r-control-xs bg-white/10 text-neutral-300">
                      Pantalla Completa
                    </span>
                  }
                </div>
                <p class="text-[11px] text-[var(--text-muted)] truncate">{{ facade.periodLabel() }} · {{ facade.weekLabel() }}</p>
              </div>
            </div>
            <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <!-- Badge de Cuota de Consultas -->
              @if (quota().isUnlimited) {
                <span class="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 r-control-sm bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  <lucide-icon name="sparkles" class="h-3 w-3"></lucide-icon>
                  <span class="hidden sm:inline">Ilimitado</span>
                </span>
              } @else {
                <span 
                  class="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 r-control-sm"
                  [ngClass]="quota().remaining > 0 ? 'bg-amber-500/10 border border-amber-500/20 text-amber-400' : 'bg-rose-500/10 border border-rose-500/20 text-rose-400'"
                >
                  @if (quota().remaining > 0) {
                    <lucide-icon name="zap" class="h-3 w-3 text-amber-400 shrink-0"></lucide-icon>
                    <span>{{ quota().remaining }}/{{ quota().limit }} <span class="hidden sm:inline">consultas</span></span>
                  } @else {
                    <lucide-icon name="alert-circle" class="h-3 w-3 text-rose-400 shrink-0"></lucide-icon>
                    <span>Agotada</span>
                  }
                </span>
              }

              <!-- Botón Conectar MCP -->
              <button
                type="button"
                (click)="isMcpModalOpen = true"
                title="Conectar con Claude, ChatGPT o Cursor vía MCP"
                class="inline-flex items-center gap-1.5 h-8 px-2.5 r-control-md bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-[var(--accent-lime)] transition cursor-pointer shrink-0 border border-white/10 hover:border-[var(--accent-lime)]/40 text-xs font-semibold"
              >
                <lucide-icon name="plug" class="h-3.5 w-3.5 text-[var(--accent-lime)]"></lucide-icon>
                <span class="hidden sm:inline">Conectar MCP</span>
              </button>

              <app-ai-model-selector [model]="facade.model()" (change)="facade.setModel($event)" />

              <button (click)="facade.toggleExpanded()" [title]="facade.expanded() ? 'Modo ventana' : 'Pantalla completa'" aria-label="Expandir" class="h-8 w-8 r-control-sm bg-white/5 text-[var(--text-muted)] hover:text-white cursor-pointer border-none flex items-center justify-center transition">
                <lucide-icon [name]="facade.expanded() ? 'minimize-2' : 'maximize-2'" class="h-4 w-4"></lucide-icon>
              </button>
              <button (click)="facade.reset()" aria-label="Nueva conversación" title="Nueva conversación" class="h-8 w-8 r-control-sm bg-white/5 text-[var(--text-muted)] hover:text-white cursor-pointer border-none flex items-center justify-center transition">
                <lucide-icon name="rotate-ccw" class="h-4 w-4"></lucide-icon>
              </button>
              <button (click)="isMcpModalOpen = false; close.emit()" aria-label="Cerrar" title="Cerrar" class="h-8 w-8 r-control-sm bg-white/5 text-[var(--text-muted)] hover:text-white cursor-pointer border-none flex items-center justify-center transition">
                <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
              </button>
            </div>
          </header>
          <div class="flex-1 overflow-y-auto p-4 space-y-3">
            <app-ai-context-drawer [periodLabel]="facade.periodLabel()" [weekLabel]="facade.weekLabel()"
                                   [quota]="facade.quota()" [open]="facade.contextOpen()" (toggle)="facade.toggleContext()" />
            <app-ai-chat-history [messages]="facade.messages()" [loading]="facade.loading()" [error]="facade.error()"
                                 (retry)="facade.retry()" (suggestionClick)="facade.send($event)" />
          </div>
          <div class="p-3 border-t border-[var(--border-subtle)]">
            <app-ai-chat-input [value]="facade.input()" [loading]="facade.loading()"
                               (change)="facade.setInput($event)" (send)="onSubmit($event)" />
          </div>
        </div>
      </div>
    }

    @if (isMcpModalOpen) {
      <app-mcp-guide-modal (closed)="isMcpModalOpen = false"></app-mcp-guide-modal>
    }
  `,
})
export class AiAssistantModalComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() interval: UTPCurrentInterval | ScheduleInterval | null = null;
  @Input() initialPrompt = '';
  @Output() close = new EventEmitter<void>();

  readonly facade = inject(AiFacade);
  private readonly authService = inject(AuthService);

  isMcpModalOpen = false;

  readonly quota = computed(() =>
    getClientDailyLimitStatus(this.authService.currentStudent()?.studentCode || undefined)
  );

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen']) {
      if (this.isOpen) {
        this.facade.open(this.initialPrompt || undefined);
      } else {
        this.facade.close();
        this.isMcpModalOpen = false;
      }
    }
  }

  onBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.isMcpModalOpen = false;
      this.close.emit();
    }
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    const code = this.authService.currentStudent()?.studentCode;
    if (code) {
      incrementClientDailyUsage(code);
    }
    this.facade.send();
  }
}

