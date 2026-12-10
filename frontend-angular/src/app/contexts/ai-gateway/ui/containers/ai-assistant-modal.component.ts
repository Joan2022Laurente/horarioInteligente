import {
  AfterViewChecked,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild,
  computed,
  inject,
} from '@angular/core';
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
import { MatrixOrbComponent } from '../components/matrix-orb.component';
import { McpGuideModalComponent } from '../../../../features/mcp-guide/mcp-guide-modal.component';
import { CHAT_HOST_CONTENTS } from '../ai-chat.styles';

@Component({
  selector: 'app-ai-assistant-modal',
  standalone: true,
  imports: [
    CommonModule,
    LucideAngularModule,
    ChatHistoryComponent,
    ChatInputComponent,
    ContextDrawerComponent,
    MatrixOrbComponent,
    McpGuideModalComponent,
  ],
  providers: AI_GATEWAY_PROVIDERS,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [CHAT_HOST_CONTENTS],
  template: `
    @if (facade.isOpen()) {
      <div class="chat-modal-backdrop" (click)="onBackdrop($event)" role="dialog" aria-modal="true" aria-labelledby="chat-modal-title">
        <div class="chat-modal-dialog" [class.expanded]="facade.expanded()" (click)="$event.stopPropagation()">

          <header class="chat-header">
            <div class="chat-identity">
              <span class="chat-orb">
                <app-matrix-orb
                  [size]="30"
                  [state]="facade.loading() ? 'thinking' : 'idle'"
                  [colorMode]="'monochrome'" />
              </span>
              <div class="min-w-0">
                <div class="chat-title-row">
                  <h2 id="chat-modal-title" class="chat-title">Copiloto Académico</h2>
                  <span class="chat-status" [attr.data-state]="facade.loading() ? 'working' : 'idle'">
                    <span class="chat-status-dot" aria-hidden="true"></span>
                    {{ facade.loading() ? 'Pensando' : 'Listo' }}
                  </span>
                </div>
                <p class="chat-subtitle">
                  <span class="truncate">{{ facade.periodLabel() }}</span>
                  <span class="dot-sep" aria-hidden="true">·</span>
                  <span class="truncate">{{ facade.weekLabel() }}</span>
                </p>
              </div>
            </div>

            <div class="chat-actions">
              @if (quota().isUnlimited) {
                <span class="quota-pill is-unlimited chat-only-desktop" title="Consultas ilimitadas">
                  <lucide-icon name="sparkles" class="h-3 w-3" aria-hidden="true"></lucide-icon>
                  <span>Ilimitado</span>
                </span>
              } @else if (quota().remaining > 0) {
                <span
                  class="quota-pill chat-only-desktop"
                  [class.is-low]="quota().remaining <= 2"
                  [title]="quota().remaining + ' de ' + quota().limit + ' consultas disponibles hoy'">
                  <lucide-icon name="zap" class="h-3 w-3" aria-hidden="true"></lucide-icon>
                  <span class="quota-num">{{ quota().remaining }}/{{ quota().limit }}</span>
                </span>
              } @else {
                <span class="quota-pill is-empty chat-only-desktop" title="Cuota diaria agotada">
                  <lucide-icon name="alert-circle" class="h-3 w-3" aria-hidden="true"></lucide-icon>
                  <span>Agotada</span>
                </span>
              }

              <button
                type="button"
                class="btn-mcp-action"
                (click)="isMcpModalOpen = true"
                title="Conectar con Claude, ChatGPT o Cursor vía MCP"
                aria-label="Conectar con MCP">
                <lucide-icon name="plug" class="h-3.5 w-3.5" aria-hidden="true"></lucide-icon>
                <span class="chat-only-desktop">MCP</span>
              </button>

              <span class="chat-divider chat-only-desktop" aria-hidden="true"></span>

              <button
                type="button"
                class="btn-header-action chat-only-desktop"
                (click)="facade.toggleExpanded()"
                [title]="facade.expanded() ? 'Volver a ventana' : 'Ampliar'"
                [attr.aria-label]="facade.expanded() ? 'Volver a ventana' : 'Ampliar'"
                [attr.aria-pressed]="facade.expanded()">
                <lucide-icon [name]="facade.expanded() ? 'minimize-2' : 'maximize-2'" class="h-4 w-4"></lucide-icon>
              </button>

              <button type="button" class="btn-header-action" (click)="onNewConversation()"
                      title="Nueva conversación" aria-label="Nueva conversación">
                <lucide-icon name="rotate-ccw" class="h-4 w-4"></lucide-icon>
              </button>

              <button type="button" class="btn-header-action is-close" (click)="onClose()"
                      title="Cerrar" aria-label="Cerrar copiloto">
                <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
              </button>
            </div>
          </header>

          <div class="chat-body" #scrollArea>
            <app-ai-context-drawer
              [periodLabel]="facade.periodLabel()"
              [weekLabel]="facade.weekLabel()"
              [quotaRemaining]="quota().isUnlimited ? null : quota().remaining"
              [quotaLimit]="quota().isUnlimited ? null : quota().limit"
              [quotaUnlimited]="quota().isUnlimited"
              [model]="facade.model()"
              [open]="facade.contextOpen()"
              (toggle)="facade.toggleContext()"
              (modelChange)="facade.setModel($event)" />

            <app-ai-chat-history
              [messages]="facade.messages()"
              [loading]="facade.loading()"
              [error]="facade.error()"
              (retry)="facade.retry()"
              (rate)="facade.rateMessage($event)"
              (suggestionClick)="facade.send($event)" />
          </div>

          <div class="chat-composer-area">
            <app-ai-chat-input
              [value]="facade.input()"
              [loading]="facade.loading()"
              (valueChange)="facade.setInput($event)"
              (send)="onSubmit($event)" />
          </div>
        </div>
      </div>
    }

    @if (isMcpModalOpen) {
      <app-mcp-guide-modal (closed)="isMcpModalOpen = false"></app-mcp-guide-modal>
    }
  `,
})
export class AiAssistantModalComponent implements OnChanges, AfterViewChecked {
  @Input() isOpen = false;
  @Input() interval: UTPCurrentInterval | ScheduleInterval | null = null;
  @Input() initialPrompt = '';
  @Output() close = new EventEmitter<void>();

  @ViewChild('scrollArea') private scrollArea?: ElementRef<HTMLElement>;
  @ViewChild(ChatInputComponent) private chatInput?: ChatInputComponent;

  readonly facade = inject(AiFacade);
  private readonly authService = inject(AuthService);

  isMcpModalOpen = false;

  /** Cantidad de mensajes ya evaluada por el auto-scroll. */
  private renderedMessages = -1;

  readonly quota = computed(() =>
    getClientDailyLimitStatus(this.authService.currentStudent()?.studentCode || undefined)
  );

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['isOpen']) return;

    if (this.isOpen) {
      this.renderedMessages = -1;
      this.facade.open(this.initialPrompt || undefined);
      this.focusComposer();
    } else {
      this.isMcpModalOpen = false;
      this.facade.close();
    }
  }

  /**
   * Mantiene la conversación pegada al último mensaje sin secuestrar el scroll:
   * solo baja si el usuario ya estaba cerca del final. Al reiniciar, vuelve arriba.
   */
  ngAfterViewChecked(): void {
    const count = this.facade.messages().length;
    if (count === this.renderedMessages) return;

    const grew = count > this.renderedMessages;
    this.renderedMessages = count;

    const host = this.scrollArea?.nativeElement;
    if (!host) return;

    const distanceToBottom = host.scrollHeight - host.scrollTop - host.clientHeight;
    const wasNearBottom = distanceToBottom < 220;

    requestAnimationFrame(() => {
      if (grew && wasNearBottom) {
        host.scrollTo({ top: host.scrollHeight, behavior: 'smooth' });
      } else if (!grew) {
        host.scrollTo({ top: 0, behavior: 'auto' });
      }
    });
  }

  @HostListener('document:keydown.escape', ['$event'])
  onEscape(event: KeyboardEvent): void {
    if (!this.isOpen || event.defaultPrevented || this.isMcpModalOpen) return;
    this.onClose();
  }

  onBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.onClose();
    }
  }

  onClose(): void {
    this.isMcpModalOpen = false;
    this.close.emit();
  }

  onNewConversation(): void {
    this.facade.reset();
    this.focusComposer();
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    const code = this.authService.currentStudent()?.studentCode;
    if (code) {
      incrementClientDailyUsage(code);
    }
    this.facade.send();
  }

  private focusComposer(): void {
    if (typeof window === 'undefined') return;
    // En pantallas táctiles no forzamos el teclado virtual al abrir.
    const finePointer = window.matchMedia?.('(pointer: fine)').matches ?? false;
    if (!finePointer) return;
    requestAnimationFrame(() => this.chatInput?.focus());
  }
}
