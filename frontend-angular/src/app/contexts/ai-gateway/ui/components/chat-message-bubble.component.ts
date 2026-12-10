import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ChatMessage, AgentActivity } from '@domain/models/utp.model';
import { MatrixOrbComponent } from './matrix-orb.component';
import { MarkdownRendererComponent } from './markdown-renderer.component';
import { getStickerById, MemeSticker } from '@data/constants/stickers.config';
import { LucideAngularModule } from 'lucide-angular';
import { CHAT_HOST_BLOCK } from '../ai-chat.styles';

interface ToolBadge {
  readonly label: string;
}

const TOOL_MAP: Record<string, ToolBadge> = {
  get_today_schedule: { label: 'Horario' },
  get_remaining_classes_today: { label: 'Clases restantes' },
  get_syllabus_details: { label: 'Sílabo' },
  get_enrolled_courses: { label: 'Cursos' },
  get_upcoming_evaluations: { label: 'Evaluaciones' },
  get_course_tasks_and_activities: { label: 'Tareas y Actividades' },
  get_task_detail: { label: 'Consigna y Rúbrica' },
  get_week_context: { label: 'Contexto Semanal' },
  read_material_text: { label: 'Lectura de Material' },
  search_marketplace: { label: 'Marketplace' },
};

@Component({
  selector: 'app-chat-message-bubble',
  standalone: true,
  imports: [MatrixOrbComponent, MarkdownRendererComponent, LucideAngularModule],
  styles: [CHAT_HOST_BLOCK],
  template: `
    @if (msg.role === 'user') {
      <!-- Mensaje del usuario -->
      <div class="msg-user">
        @if (userSticker) {
          <img class="msg-sticker" [src]="userSticker.src" [alt]="userSticker.name" />
        }
        @if (userTextClean) {
          <div class="msg-user-bubble">{{ userTextClean }}</div>
        }
        <div class="msg-user-meta">
          <button
            type="button"
            class="msg-icon-btn"
            (click)="handleCopy()"
            [title]="copied ? 'Copiado' : 'Copiar mensaje'">
            @if (copied) {
              <lucide-icon name="check" class="h-3 w-3 text-[var(--accent-lime)]"></lucide-icon>
            } @else {
              <lucide-icon name="copy" class="h-3 w-3"></lucide-icon>
            }
          </button>
          <span class="msg-time-inline">{{ msg.timestamp }}</span>
        </div>
      </div>
    } @else {
      <!-- Respuesta del asistente -->
      <article class="msg-assistant">
        <header class="msg-assistant-head">
          <app-matrix-orb
            [size]="20"
            [state]="isThinkingState ? 'thinking' : 'idle'"
            [colorMode]="'monochrome'"></app-matrix-orb>
          <span class="msg-assistant-name">Copiloto UTP</span>

          @if (isThinkingState && assistantContent) {
            <span class="msg-writing">
              <span class="typing-dots" aria-hidden="true"><i></i><i></i><i></i></span>
              <span>Escribiendo…</span>
            </span>
          }
        </header>

        <!-- Actividad del agente en tiempo real -->
        @if (activeStatusText) {
          <div class="msg-activity-status" role="status">
            <span class="msg-activity-pulse" aria-hidden="true"></span>
            <span>{{ activeStatusText }}</span>
          </div>
        }

        <!-- Resumen colapsable de consultas completadas -->
        @if (completedActivities.length > 0) {
          <div>
            <button
              type="button"
              class="msg-activities-toggle"
              (click)="toggleActivities()"
              [attr.aria-expanded]="activitiesOpen">
              <lucide-icon name="check" class="h-3 w-3 shrink-0 text-[var(--accent-lime)]" aria-hidden="true"></lucide-icon>
              <span class="summary">{{ completedSummary }}</span>
              <span class="chevron" [class.is-open]="activitiesOpen" aria-hidden="true">
                <lucide-icon name="chevron-down" class="h-3 w-3"></lucide-icon>
              </span>
            </button>

            @if (activitiesOpen) {
              <div class="msg-activities">
                @for (act of groupedActivities; track act.label) {
                  <div class="msg-activity">
                    @if (!act.hasError) {
                      <lucide-icon name="check" class="h-2.5 w-2.5 shrink-0 text-[var(--accent-lime)]" aria-hidden="true"></lucide-icon>
                    } @else {
                      <lucide-icon name="x" class="h-2.5 w-2.5 shrink-0 text-rose-400" aria-hidden="true"></lucide-icon>
                    }
                    <span class="msg-activity-label">{{ act.label }}@if (act.count > 1) { <span class="msg-activity-ms">×{{ act.count }}</span> }</span>
                    @if (act.totalDurationMs) {
                      <span class="msg-activity-ms">{{ act.totalDurationMs }} ms</span>
                    }
                  </div>
                }
              </div>
            }
          </div>
        }

        <!-- Contenido -->
        @if (assistantContent) {
          <div class="msg-assistant-body">
            <app-markdown-renderer [content]="assistantContent"></app-markdown-renderer>
          </div>
        }

        <!-- Fuentes consultadas (solo cuando no hay actividad detallada) -->
        @if (toolBadges().length > 0) {
          <div class="msg-sources">
            <span class="msg-sources-label">Fuentes</span>
            @for (badge of toolBadges(); track badge.label) {
              <span class="source-chip">{{ badge.label }}</span>
            }
          </div>
        }

        <!-- Enlace a Zoom -->
        @if (msg.contextInfo?.zoomLink) {
          <a
            class="msg-cta"
            [href]="msg.contextInfo?.zoomLink"
            target="_blank"
            rel="noopener noreferrer">
            <lucide-icon name="video" class="h-3.5 w-3.5" aria-hidden="true"></lucide-icon>
            <span>Unirse a Zoom</span>
          </a>
        }

        <!-- Sugerencias de seguimiento -->
        @if (chips.length > 0) {
          <div class="chat-chips">
            @for (action of chips; track action) {
              <button type="button" class="chip-suggestion" (click)="sendAction.emit(action)">
                <span>{{ action }}</span>
                <lucide-icon name="arrow-up-right" class="chip-arrow h-3 w-3" aria-hidden="true"></lucide-icon>
              </button>
            }
          </div>
        }

        <!-- Acciones del mensaje (ocultas mientras el modelo sigue pensando/respondiendo) -->
        @if (!isWelcome && !isThinkingState) {
          <div class="msg-actions">
            @if (assistantContent) {
              <button type="button" class="msg-action" [class.is-active]="copied" (click)="handleCopy()" title="Copiar respuesta">
                @if (copied) {
                  <lucide-icon name="check" class="h-3 w-3" aria-hidden="true"></lucide-icon>
                  <span>Copiado</span>
                } @else {
                  <lucide-icon name="copy" class="h-3 w-3" aria-hidden="true"></lucide-icon>
                  <span>Copiar</span>
                }
              </button>
            }

            @if (assistantContent) {
              <button type="button" class="msg-action" [class.is-active]="ratedUseful === true" (click)="handleRate(true)" title="Útil">
                <lucide-icon name="thumbs-up" class="h-3 w-3" aria-hidden="true"></lucide-icon>
                <span>Útil</span>
              </button>
              <button type="button" class="msg-action" [class.is-active]="ratedUseful === false" (click)="handleRate(false)" title="No útil">
                <lucide-icon name="thumbs-down" class="h-3 w-3" aria-hidden="true"></lucide-icon>
                <span>No útil</span>
              </button>
            }

            <button type="button" class="msg-action" (click)="retry.emit()" title="Reintentar respuesta">
              <lucide-icon name="rotate-cw" class="h-3 w-3" aria-hidden="true"></lucide-icon>
              <span>Reintentar</span>
            </button>

            <span class="msg-time">{{ msg.timestamp }}</span>
          </div>
        }
      </article>
    }
  `,
})
export class ChatMessageBubbleComponent {
  @Input({ required: true }) msg!: ChatMessage;
  @Output() sendAction = new EventEmitter<string>();
  @Output() retry = new EventEmitter<void>();
  @Output() rateMessage = new EventEmitter<{ id: string; useful: boolean }>();

  copied = false;
  ratedUseful: boolean | null = null;

  handleRate(useful: boolean): void {
    this.ratedUseful = useful;
    this.rateMessage.emit({ id: this.msg.id, useful });
  }
  activitiesOpen = false;

  toggleActivities(): void {
    this.activitiesOpen = !this.activitiesOpen;
  }

  get completedActivities(): AgentActivity[] {
    return (this.msg.activities || []).filter(a => a.phase === 'done' || a.phase === 'error');
  }

  /** Actividades agrupadas por etiqueta: una fila por tipo de consulta, con conteo y duración total. */
  get groupedActivities() {
    const groups = new Map<string, { label: string; count: number; hasError: boolean; totalDurationMs: number | null }>();
    for (const act of this.completedActivities) {
      const key = act.label || 'Consulta académica';
      const group = groups.get(key) ?? { label: key, count: 0, hasError: false, totalDurationMs: null };
      group.count++;
      if (act.phase === 'error') group.hasError = true;
      if (act.durationMs) group.totalDurationMs = (group.totalDurationMs ?? 0) + act.durationMs;
      groups.set(key, group);
    }
    return [...groups.values()];
  }

  get isThinkingState(): boolean {
    return !!this.msg.isStreaming || !!this.msg.currentActivity;
  }

  get activeStatusText(): string | null {
    if (this.msg.currentActivity?.label) {
      return this.msg.currentActivity.label;
    }
    if (this.msg.isStreaming && !this.assistantContent) {
      return this.completedActivities.length > 0
        ? 'Sintetizando respuesta con los datos obtenidos…'
        : 'Consultando y razonando…';
    }
    return null;
  }

  get completedSummary(): string {
    const count = this.completedActivities.length;
    if (count === 1) {
      return this.completedActivities[0].label || '1 consulta académica realizada';
    }
    return `${count} consultas académicas realizadas`;
  }

  get isWelcome(): boolean {
    return this.msg.id === 'welcome' || this.msg.id === 'init-class-ai' || this.msg.id.startsWith('init-');
  }

  get chips(): string[] {
    return this.msg.suggestedActions || this.msg.suggestions || [];
  }

  get toolsUsedList(): string[] {
    const raw = this.msg.metadata?.['toolsUsed'];
    if (Array.isArray(raw)) {
      return raw
        .map(t => String(t))
        .filter(t => !t.startsWith('{') && !t.includes('"phase"'));
    }
    return [];
  }

  /** Etiquetas legibles de las herramientas usadas, solo si no hay panel de actividades. */
  toolBadges(): ToolBadge[] {
    if (this.completedActivities.length > 0) return [];
    return this.toolsUsedList
      .filter(name => !name.startsWith('{') && !name.includes('"phase"'))
      .map(name => TOOL_MAP[name] ?? { label: name });
  }

  get userSticker(): MemeSticker | undefined {
    if (this.msg.role !== 'user') return undefined;
    const match = this.msg.content.match(/\[STICKER:([a-zA-Z0-9_-]+)\]/i);
    if (match) return getStickerById(match[1]);
    return undefined;
  }

  get userTextClean(): string {
    if (this.msg.role !== 'user') return this.msg.content;
    const cleaned = this.msg.content.replace(/\[STICKER:([a-zA-Z0-9_-]+)\]/gi, '').trim();
    return cleaned || (this.userSticker ? '' : this.msg.content);
  }

  get assistantContent(): string {
    if (!this.msg.content) return '';
    // Colapsa bucles degenerativos de repetición infinita del LLM
    return this.msg.content.replace(/(.)\1{10,}/g, '$1$1$1');
  }

  handleCopy(): void {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    const textToCopy = this.msg.role === 'user' ? this.userTextClean : this.assistantContent;
    navigator.clipboard.writeText(textToCopy).then(() => {
      this.copied = true;
      setTimeout(() => this.copied = false, 2000);
    }).catch(() => { });
  }
}
