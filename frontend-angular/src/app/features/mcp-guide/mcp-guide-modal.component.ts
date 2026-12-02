import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  inject,
  output,
  signal,
} from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '@data/services/auth.service';
import { getCachedStudentProfile } from '@data/syllabus/client-storage';

type TabId = 'chatgpt' | 'claude' | 'gemini' | 'tools';

interface McpTool {
  name: string;
  description: string;
}

const MCP_PATH = '/api/v1/mcp';
const SSE_PATH = '/api/v1/mcp/sse';

const TOOLS: readonly McpTool[] = [
  { name: 'get_today_schedule', description: 'Horario, aulas y docentes de tus clases de hoy.' },
  { name: 'get_enrolled_courses', description: 'Catálogo de asignaturas matriculadas con sus códigos.' },
  { name: 'get_syllabus_details', description: 'Sílabo oficial: temas semanales, fórmulas y porcentajes.' },
  { name: 'get_upcoming_evaluations', description: 'Próximas evaluaciones: PC, APF, exámenes y semanas.' },
  { name: 'get_remaining_classes_today', description: 'Clases restantes de hoy enriquecidas con temas del sílabo.' },
  { name: 'get_course_tasks_and_activities', description: 'Tareas, foros y actividades de UTP+ Class correlacionadas al sílabo.' },
  { name: 'get_task_detail', description: 'Consigna completa, adjuntos, entregables y rúbrica detallada de una tarea.' },
  { name: 'get_week_context', description: 'Dossier integral de la semana: sílabo oficial, materiales (PDF/DOCX/PPTX) y tareas.' },
  { name: 'read_material_text', description: 'Extrae y lee el texto real en Markdown de materiales PDF, DOCX, PPTX o adjuntos.' },
  { name: 'search_marketplace', description: 'Tutorías 1 a 1 y recursos académicos entre compañeros.' },
];

const PROMPTS: readonly string[] = [
  '¿Qué materiales y tareas tengo en la semana 16 de Servicios Cloud según el sílabo?',
  'Lee la guía o archivo Word de esta semana de Servicios Cloud y ayúdame a resolver la tarea.',
  '¿Cuáles son los criterios de la rúbrica y qué evaluaciones tengo próximas?',
];

@Component({
  selector: 'app-mcp-guide-modal',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- McpGuideModal · Pro Dark Studio · UTOPIK -->
    <div
      class="fixed inset-0 flex items-center justify-center p-4 backdrop-blur-md bg-[var(--overlay-scrim)]"
      style="z-index: 100;"
      (click)="closed.emit()"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mcp-modal-title"
    >
      <div
        class="relative w-full max-h-[90vh] flex flex-col overflow-hidden font-sans
               bg-[var(--bg-main)] border border-[var(--border-medium)]
               rounded-[var(--r-overlay)] shadow-none"
        style="max-width: 640px;"
        (click)="$event.stopPropagation()"
      >

        <!-- CABECERA -->
        <header class="flex items-start gap-4 px-6 sm:px-7 pt-6 pb-4 bg-[var(--surface-card)] border-b border-[var(--border-subtle)]">
          <div
            class="shrink-0 w-10 h-10 flex items-center justify-center
                   bg-[var(--surface-input)] border border-[var(--border-subtle)] rounded-[var(--r-control-md)]"
          >
            <lucide-icon name="globe" class="w-4.5 h-4.5 text-[var(--accent-lime)]"></lucide-icon>
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2.5">
              <h2 id="mcp-modal-title" class="text-[17px] font-bold tracking-tight text-[var(--utopik-platinum)]">
                Conectar a tus IAs Web
              </h2>
              <span
                class="px-2 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider
                       text-[var(--utopik-sandy-brown)] bg-[var(--surface-subtle)] border border-[var(--border-subtle)] rounded-[var(--r-badge)]"
              >
                GPTs · Claude · Gemini
              </span>
            </div>
            <p class="mt-1.5 text-[13px] leading-relaxed text-[var(--text-muted)]">
              Usa tu horario, sílabos y tareas oficiales en las versiones web de tus asistentes.
            </p>
          </div>

          <button
            type="button"
            (click)="closed.emit()"
            aria-label="Cerrar"
            class="shrink-0 w-8 h-8 flex items-center justify-center text-[var(--text-muted)]
                   hover:text-[var(--utopik-platinum)] hover:bg-[var(--surface-subtle)] border border-[var(--border-subtle)] transition-colors rounded-[var(--r-button)] cursor-pointer"
          >
            <lucide-icon name="x" class="w-4 h-4"></lucide-icon>
          </button>
        </header>

        <!-- CUERPO CON SCROLL -->
        <div class="flex-1 overflow-y-auto px-6 sm:px-7 py-5 space-y-6">

          <!-- CREDENCIALES -->
          <section class="p-5 space-y-4 bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-[var(--r-card)]">
            <div class="space-y-1.5">
              <label class="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                URL del servidor MCP
              </label>
              <div class="flex flex-col sm:flex-row items-stretch gap-2">
                <div
                  class="flex-1 min-w-0 flex items-center px-3.5 py-2.5 bg-[var(--surface-input)] border border-[var(--border-subtle)]
                         rounded-[var(--r-control-md)]"
                >
                  <span class="font-mono text-[12px] text-[var(--utopik-platinum)] truncate select-all">{{ mcpUrl }}</span>
                </div>
                <button
                  type="button"
                  (click)="copy('mcp-url', mcpUrl)"
                  class="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-0 text-[12px] font-semibold
                         transition-colors rounded-[var(--r-button)] border cursor-pointer"
                  [class]="copiedKey() === 'mcp-url'
                    ? 'bg-[var(--accent-lime)] border-[var(--accent-lime)] text-[var(--utopik-onyx)]'
                    : 'bg-[var(--surface-subtle)] border-[var(--border-subtle)] text-[var(--utopik-platinum)] hover:bg-[var(--surface-card-hover)]'"
                >
                  <lucide-icon [name]="copiedKey() === 'mcp-url' ? 'check' : 'copy'" class="w-3.5 h-3.5"></lucide-icon>
                  {{ copiedKey() === 'mcp-url' ? 'Copiado' : 'Copiar URL' }}
                </button>
              </div>
            </div>

            <div class="space-y-1.5">
              <label class="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Token de sesión
              </label>
              <div class="flex flex-col sm:flex-row items-stretch gap-2">
                <div
                  class="flex-1 min-w-0 flex items-center px-3.5 py-2.5 bg-[var(--surface-input)] border border-[var(--border-subtle)]
                         rounded-[var(--r-control-md)]"
                >
                  <span class="font-mono text-[12px] text-[var(--utopik-platinum)] truncate">{{ maskedToken() }}</span>
                </div>
                <button
                  type="button"
                  [disabled]="!token()"
                  (click)="copy('token', token())"
                  class="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-0 text-[12px] font-semibold
                         transition-colors rounded-[var(--r-button)] border disabled:opacity-40 cursor-pointer"
                  [class]="copiedKey() === 'token'
                    ? 'bg-[var(--accent-lime)] border-[var(--accent-lime)] text-[var(--utopik-onyx)]'
                    : 'bg-[var(--surface-subtle)] border-[var(--border-subtle)] text-[var(--utopik-platinum)] hover:bg-[var(--surface-card-hover)]'"
                >
                  <lucide-icon [name]="copiedKey() === 'token' ? 'check' : 'copy'" class="w-3.5 h-3.5"></lucide-icon>
                  {{ copiedKey() === 'token' ? 'Copiado' : 'Copiar Token' }}
                </button>
              </div>
            </div>

            <p class="flex items-center gap-2 pt-0.5 text-[11.5px] text-[var(--text-muted)]">
              <lucide-icon name="shield" class="w-3.5 h-3.5 text-[var(--accent-lime)]"></lucide-icon>
              Autenticación personal UTP de un solo paso
            </p>
          </section>

          <!-- PESTAÑAS SEGMENTADAS (ACTIVO PLATINUM/ONYX) -->
          <nav
            class="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-[var(--r-panel)]"
            role="tablist"
          >
            <button
              type="button" role="tab"
              [attr.aria-selected]="tab() === 'chatgpt'"
              (click)="tab.set('chatgpt')"
              class="flex items-center justify-center gap-1.5 py-2 px-3 text-[12px] font-semibold transition-colors rounded-[var(--r-control-sm)] cursor-pointer"
              [class]="tab() === 'chatgpt'
                ? 'bg-[var(--utopik-platinum)] text-[var(--utopik-onyx)] font-bold'
                : 'text-[var(--text-muted)] hover:text-[var(--utopik-platinum)]'"
            >
              <lucide-icon name="bot" class="w-3.5 h-3.5"></lucide-icon>
              <span>ChatGPT</span>
            </button>

            <button
              type="button" role="tab"
              [attr.aria-selected]="tab() === 'claude'"
              (click)="tab.set('claude')"
              class="flex items-center justify-center gap-1.5 py-2 px-3 text-[12px] font-semibold transition-colors rounded-[var(--r-control-sm)] cursor-pointer"
              [class]="tab() === 'claude'
                ? 'bg-[var(--utopik-platinum)] text-[var(--utopik-onyx)] font-bold'
                : 'text-[var(--text-muted)] hover:text-[var(--utopik-platinum)]'"
            >
              <lucide-icon name="sparkles" class="w-3.5 h-3.5"></lucide-icon>
              <span>Claude</span>
            </button>

            <button
              type="button" role="tab"
              [attr.aria-selected]="tab() === 'gemini'"
              (click)="tab.set('gemini')"
              class="flex items-center justify-center gap-1.5 py-2 px-3 text-[12px] font-semibold transition-colors rounded-[var(--r-control-sm)] cursor-pointer"
              [class]="tab() === 'gemini'
                ? 'bg-[var(--utopik-platinum)] text-[var(--utopik-onyx)] font-bold'
                : 'text-[var(--text-muted)] hover:text-[var(--utopik-platinum)]'"
            >
              <lucide-icon name="globe" class="w-3.5 h-3.5"></lucide-icon>
              <span>Gemini</span>
            </button>

            <button
              type="button" role="tab"
              [attr.aria-selected]="tab() === 'tools'"
              (click)="tab.set('tools')"
              class="flex items-center justify-center gap-1.5 py-2 px-3 text-[12px] font-semibold transition-colors rounded-[var(--r-control-sm)] cursor-pointer"
              [class]="tab() === 'tools'
                ? 'bg-[var(--utopik-platinum)] text-[var(--utopik-onyx)] font-bold'
                : 'text-[var(--text-muted)] hover:text-[var(--utopik-platinum)]'"
            >
              <lucide-icon name="plug" class="w-3.5 h-3.5"></lucide-icon>
              <span>Herramientas</span>
            </button>
          </nav>

          <!-- CONTENIDO DE PESTAÑAS -->
          <section class="min-h-[240px]">
            @switch (tab()) {

              @case ('chatgpt') {
                <div class="space-y-4">
                  <div class="flex items-center justify-between px-1">
                    <div>
                      <h3 class="text-[14px] font-semibold text-[var(--utopik-platinum)]">ChatGPT Web</h3>
                      <p class="font-mono text-[11px] text-[var(--text-muted)]">chatgpt.com</p>
                    </div>
                    <span class="px-2.5 py-0.5 rounded-[var(--r-badge)] bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[10px] font-mono font-semibold uppercase tracking-wider text-[var(--utopik-sandy-brown)]">
                      Recomendado
                    </span>
                  </div>

                  <ol class="p-4 sm:p-5 space-y-3.5 bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-[var(--r-card)]">
                    <li class="flex items-start gap-3.5">
                      <span class="shrink-0 w-6 h-6 flex items-center justify-center font-mono text-[11px] font-semibold text-[var(--accent-lime)] bg-[var(--surface-subtle)] border border-[var(--border-subtle)] rounded-[var(--r-control-xs)]">1</span>
                      <p class="text-[13px] leading-relaxed text-[var(--text-muted)] pt-0.5">
                        Ve a <strong class="font-semibold text-[var(--utopik-platinum)]">Mis GPTs</strong> &gt;
                        <strong class="font-semibold text-[var(--utopik-platinum)]">Crear un GPT</strong> &gt; pestaña
                        <strong class="font-semibold text-[var(--utopik-platinum)]">Configurar</strong>.
                      </p>
                    </li>
                    <li class="flex items-start gap-3.5">
                      <span class="shrink-0 w-6 h-6 flex items-center justify-center font-mono text-[11px] font-semibold text-[var(--accent-lime)] bg-[var(--surface-subtle)] border border-[var(--border-subtle)] rounded-[var(--r-control-xs)]">2</span>
                      <p class="text-[13px] leading-relaxed text-[var(--text-muted)] pt-0.5">
                        En <strong class="font-semibold text-[var(--utopik-platinum)]">Conector personalizado</strong> o <strong class="font-semibold text-[var(--utopik-platinum)]">Crear nueva acción</strong>,
                        pega la URL del servidor MCP (SSE).
                      </p>
                    </li>
                    <li class="flex items-start gap-3.5">
                      <span class="shrink-0 w-6 h-6 flex items-center justify-center font-mono text-[11px] font-semibold text-[var(--accent-lime)] bg-[var(--surface-subtle)] border border-[var(--border-subtle)] rounded-[var(--r-control-xs)]">3</span>
                      <p class="text-[13px] leading-relaxed text-[var(--text-muted)] pt-0.5">
                        En <strong class="font-semibold text-[var(--utopik-platinum)]">Autenticación</strong>, elige
                        <strong class="font-semibold text-[var(--utopik-platinum)]">API Key (Bearer)</strong> y pega tu Token de sesión.
                      </p>
                    </li>
                  </ol>

                  <a
                    href="https://chatgpt.com/plugins"
                    target="_blank" rel="noopener noreferrer"
                    class="inline-flex items-center gap-2 px-5 py-2.5 text-[12px] font-bold text-[var(--utopik-onyx)]
                           bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] transition rounded-[var(--r-button)] no-underline"
                  >
                    Abrir plugins y conectores de ChatGPT
                    <lucide-icon name="external-link" class="w-3.5 h-3.5"></lucide-icon>
                  </a>
                </div>
              }

              @case ('claude') {
                <div class="space-y-4">
                  <div class="px-1">
                    <h3 class="text-[14px] font-semibold text-[var(--utopik-platinum)]">Claude Web</h3>
                    <p class="font-mono text-[11px] text-[var(--text-muted)]">claude.ai</p>
                  </div>

                  <ol class="p-4 sm:p-5 space-y-3.5 bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-[var(--r-card)]">
                    <li class="flex items-start gap-3.5">
                      <span class="shrink-0 w-6 h-6 flex items-center justify-center font-mono text-[11px] font-semibold text-[var(--accent-lime)] bg-[var(--surface-subtle)] border border-[var(--border-subtle)] rounded-[var(--r-control-xs)]">1</span>
                      <p class="text-[13px] leading-relaxed text-[var(--text-muted)] pt-0.5">
                        En <strong class="font-semibold text-[var(--utopik-platinum)]">claude.ai</strong> abre
                        <strong class="font-semibold text-[var(--utopik-platinum)]">Configuración</strong> &gt;
                        <strong class="font-semibold text-[var(--utopik-platinum)]">Conectores</strong>.
                      </p>
                    </li>
                    <li class="flex items-start gap-3.5">
                      <span class="shrink-0 w-6 h-6 flex items-center justify-center font-mono text-[11px] font-semibold text-[var(--accent-lime)] bg-[var(--surface-subtle)] border border-[var(--border-subtle)] rounded-[var(--r-control-xs)]">2</span>
                      <div class="min-w-0 flex-1 space-y-2.5 pt-0.5">
                        <p class="text-[13px] leading-relaxed text-[var(--text-muted)]">
                          Elige <strong class="font-semibold text-[var(--utopik-platinum)]">Añadir conector personalizado</strong> y pega esta URL:
                        </p>
                        <div class="flex items-stretch gap-2">
                          <div class="flex-1 min-w-0 flex items-center px-3 py-2 bg-[var(--surface-input)] border border-[var(--border-subtle)] rounded-[var(--r-control-md)]">
                            <span class="font-mono text-[11px] text-[var(--utopik-platinum)] truncate select-all">{{ mcpUrl }}</span>
                          </div>
                          <button
                            type="button"
                            (click)="copy('claude-url', mcpUrl)"
                            class="shrink-0 inline-flex items-center gap-1.5 px-3.5 text-[11px] font-semibold transition-colors rounded-[var(--r-button)] border cursor-pointer"
                            [class]="copiedKey() === 'claude-url'
                              ? 'bg-[var(--accent-lime)] border-[var(--accent-lime)] text-[var(--utopik-onyx)]'
                              : 'bg-[var(--surface-subtle)] border-[var(--border-subtle)] text-[var(--utopik-platinum)] hover:bg-[var(--surface-card-hover)]'"
                          >
                            <lucide-icon [name]="copiedKey() === 'claude-url' ? 'check' : 'copy'" class="w-3.5 h-3.5"></lucide-icon>
                            {{ copiedKey() === 'claude-url' ? 'Copiado' : 'Copiar' }}
                          </button>
                        </div>
                      </div>
                    </li>
                    <li class="flex items-start gap-3.5">
                      <span class="shrink-0 w-6 h-6 flex items-center justify-center font-mono text-[11px] font-semibold text-[var(--accent-lime)] bg-[var(--surface-subtle)] border border-[var(--border-subtle)] rounded-[var(--r-control-xs)]">3</span>
                      <p class="text-[13px] leading-relaxed text-[var(--text-muted)] pt-0.5">
                        Autoriza con tu Token cuando te lo pida y activa el conector en tus chats o en un
                        <strong class="font-semibold text-[var(--utopik-platinum)]">Proyecto</strong>.
                      </p>
                    </li>
                  </ol>

                  <a
                    href="https://claude.ai/settings/connectors"
                    target="_blank" rel="noopener noreferrer"
                    class="inline-flex items-center gap-2 px-5 py-2.5 text-[12px] font-bold text-[var(--utopik-onyx)]
                           bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] transition rounded-[var(--r-button)] no-underline"
                  >
                    Abrir conectores de Claude
                    <lucide-icon name="external-link" class="w-3.5 h-3.5"></lucide-icon>
                  </a>

                  <p class="text-[11px] leading-relaxed text-[var(--text-muted)] px-1">
                    La disponibilidad de conectores personalizados depende de tu plan de Claude.
                  </p>
                </div>
              }

              @case ('gemini') {
                <div class="space-y-4">
                  <div class="px-1">
                    <h3 class="text-[14px] font-semibold text-[var(--utopik-platinum)]">Gemini Web</h3>
                    <p class="font-mono text-[11px] text-[var(--text-muted)]">gemini.google.com</p>
                  </div>

                  <ol class="p-4 sm:p-5 space-y-3.5 bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-[var(--r-card)]">
                    <li class="flex items-start gap-3.5">
                      <span class="shrink-0 w-6 h-6 flex items-center justify-center font-mono text-[11px] font-semibold text-[var(--accent-lime)] bg-[var(--surface-subtle)] border border-[var(--border-subtle)] rounded-[var(--r-control-xs)]">1</span>
                      <p class="text-[13px] leading-relaxed text-[var(--text-muted)] pt-0.5">
                        Entra a <strong class="font-semibold text-[var(--utopik-platinum)]">Conectores de Gemini</strong> (o ve a
                        <strong class="font-semibold text-[var(--utopik-platinum)]">Ajustes</strong> &gt;
                        <strong class="font-semibold text-[var(--utopik-platinum)]">Conectores</strong>).
                      </p>
                    </li>
                    <li class="flex items-start gap-3.5">
                      <span class="shrink-0 w-6 h-6 flex items-center justify-center font-mono text-[11px] font-semibold text-[var(--accent-lime)] bg-[var(--surface-subtle)] border border-[var(--border-subtle)] rounded-[var(--r-control-xs)]">2</span>
                      <div class="min-w-0 flex-1 space-y-2.5 pt-0.5">
                        <p class="text-[13px] leading-relaxed text-[var(--text-muted)]">
                          En <strong class="font-semibold text-[var(--utopik-platinum)]">URL del servidor de MCP</strong>, pega la URL del servidor:
                        </p>
                        <button
                          type="button"
                          (click)="copy('gemini-url', mcpUrl)"
                          class="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-semibold transition-colors rounded-[var(--r-button)] border cursor-pointer"
                          [class]="copiedKey() === 'gemini-url'
                            ? 'bg-[var(--accent-lime)] border-[var(--accent-lime)] text-[var(--utopik-onyx)]'
                            : 'bg-[var(--surface-subtle)] border-[var(--border-subtle)] text-[var(--utopik-platinum)] hover:bg-[var(--surface-card-hover)]'"
                        >
                          <lucide-icon [name]="copiedKey() === 'gemini-url' ? 'check' : 'copy'" class="w-3.5 h-3.5"></lucide-icon>
                          {{ copiedKey() === 'gemini-url' ? 'Copiado' : 'Copiar URL' }}
                        </button>
                      </div>
                    </li>
                    <li class="flex items-start gap-3.5">
                      <span class="shrink-0 w-6 h-6 flex items-center justify-center font-mono text-[11px] font-semibold text-[var(--accent-lime)] bg-[var(--surface-subtle)] border border-[var(--border-subtle)] rounded-[var(--r-control-xs)]">3</span>
                      <p class="text-[13px] leading-relaxed text-[var(--text-muted)] pt-0.5">
                        Guarda y pruébalo con una de las preguntas de la pestaña
                        <strong class="font-semibold text-[var(--utopik-platinum)]">Herramientas</strong>.
                      </p>
                    </li>
                  </ol>

                  <a
                    href="https://gemini.google.com/customize/connectors"
                    target="_blank" rel="noopener noreferrer"
                    class="inline-flex items-center gap-2 px-5 py-2.5 text-[12px] font-bold text-[var(--utopik-onyx)]
                           bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] transition rounded-[var(--r-button)] no-underline"
                  >
                    Abrir conectores de Gemini
                    <lucide-icon name="external-link" class="w-3.5 h-3.5"></lucide-icon>
                  </a>

                  <p class="text-[11px] leading-relaxed text-[var(--text-muted)] px-1">
                    Gemini Web aún ofrece soporte limitado para conexiones externas; las funciones pueden variar según tu cuenta.
                  </p>
                </div>
              }

              @case ('tools') {
                <div class="space-y-5">
                  <div class="space-y-2.5">
                    <div class="studio-panel-head px-1">
                      <h3 class="studio-section-label">
                        <span class="studio-dot"></span>
                        <span>Herramientas disponibles</span>
                      </h3>
                      <span class="studio-meta">{{ tools.length }} tools</span>
                    </div>
                    <ul class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      @for (t of tools; track t.name) {
                        <li class="flex items-start gap-2.5 p-3.5 bg-[var(--surface-card)] border border-[var(--border-subtle)] rounded-[var(--r-panel)]">
                          <lucide-icon name="plug" class="w-3.5 h-3.5 mt-0.5 shrink-0 text-[var(--accent-lime)]"></lucide-icon>
                          <div class="min-w-0">
                            <p class="font-mono text-[11.5px] text-[var(--utopik-platinum)] truncate">{{ t.name }}</p>
                            <p class="mt-0.5 text-[11.5px] leading-snug text-[var(--text-muted)]">{{ t.description }}</p>
                          </div>
                        </li>
                      }
                    </ul>
                  </div>

                  <div class="space-y-2.5">
                    <h3 class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] px-1">
                      Prueba preguntando
                    </h3>
                    <div class="flex flex-wrap gap-2">
                      @for (p of prompts; track $index) {
                        <button
                          type="button"
                          (click)="copy('prompt-' + $index, p)"
                          class="group inline-flex items-center gap-2 px-3.5 py-2 text-left text-[12px] transition-colors rounded-[var(--r-button)] border cursor-pointer"
                          [class]="copiedKey() === 'prompt-' + $index
                            ? 'bg-[var(--utopik-carbon-black)] border-[var(--accent-lime)]/35 text-[var(--accent-lime)]'
                            : 'bg-[var(--surface-card)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--utopik-platinum)] hover:bg-[var(--surface-subtle)]'"
                        >
                          <span>{{ p }}</span>
                          <lucide-icon
                            [name]="copiedKey() === 'prompt-' + $index ? 'check' : 'copy'"
                            class="w-3 h-3 shrink-0 opacity-60 group-hover:opacity-100"
                          ></lucide-icon>
                        </button>
                      }
                    </div>
                  </div>
                </div>
              }

            }
          </section>
        </div>

        <!-- PIE: ACCESO SECUNDARIO -->
        <footer class="px-6 sm:px-7 py-4 border-t border-[var(--border-subtle)] bg-[var(--surface-card)]">
          <details class="group">
            <summary
              class="flex items-center justify-between gap-3 cursor-pointer list-none text-[12px]
                     text-[var(--text-muted)] hover:text-[var(--utopik-platinum)] transition-colors [&::-webkit-details-marker]:hidden"
            >
              <span>¿Eres programador? Ver configuración para Claude Desktop o Cursor (npx / IDE)</span>
              <lucide-icon name="plug" class="w-3.5 h-3.5 shrink-0 transition-transform group-open:rotate-90"></lucide-icon>
            </summary>

            <div class="mt-3 space-y-2.5">
              <p class="text-[11.5px] leading-relaxed text-[var(--text-muted)]">
                Para clientes locales, usa el servidor SSE con el mismo token de sesión.
              </p>
              <div class="flex items-stretch gap-2">
                <div class="flex-1 min-w-0 flex items-center px-3 py-2 bg-[var(--surface-input)] border border-[var(--border-subtle)] rounded-[var(--r-control-md)]">
                  <span class="font-mono text-[11px] text-[var(--utopik-platinum)] truncate select-all">{{ sseUrl }}</span>
                </div>
                <button
                  type="button"
                  (click)="copy('dev-sse', sseUrl)"
                  class="shrink-0 inline-flex items-center gap-1.5 px-3.5 text-[11px] font-semibold transition-colors rounded-[var(--r-button)] border cursor-pointer"
                  [class]="copiedKey() === 'dev-sse'
                    ? 'bg-[var(--accent-lime)] border-[var(--accent-lime)] text-[var(--utopik-onyx)]'
                    : 'bg-[var(--surface-subtle)] border-[var(--border-subtle)] text-[var(--utopik-platinum)] hover:bg-[var(--surface-card-hover)]'"
                >
                  <lucide-icon [name]="copiedKey() === 'dev-sse' ? 'check' : 'copy'" class="w-3.5 h-3.5"></lucide-icon>
                  {{ copiedKey() === 'dev-sse' ? 'Copiado' : 'Copiar SSE' }}
                </button>
              </div>
            </div>
          </details>
        </footer>

      </div>
    </div>
  `
})
export class McpGuideModalComponent {
  readonly closed = output<void>();

  private readonly auth = inject(AuthService);

  readonly tools = TOOLS;
  readonly prompts = PROMPTS;

  readonly mcpUrl = window.location.origin + MCP_PATH;
  readonly sseUrl = window.location.origin + SSE_PATH;

  readonly tab = signal<TabId>('chatgpt');
  readonly copiedKey = signal<string | null>(null);

  /** Token seguro: reactivo a la sesión activa en AuthService o almacenamiento local */
  readonly token = computed(() => {
    return this.auth.currentStudent()?.token || getCachedStudentProfile()?.token || '';
  });

  readonly maskedToken = computed(() => {
    const t = this.token();
    if (!t) return 'Sin sesión activa (inicia sesión de nuevo)';
    return t.length > 12 ? `${t.slice(0, 4)}...${t.slice(-4)}` : '••••••••';
  });

  private copyTimer?: ReturnType<typeof setTimeout>;

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closed.emit();
  }

  async copy(key: string, value: string | null | undefined): Promise<void> {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      this.copiedKey.set(key);
      clearTimeout(this.copyTimer);
      this.copyTimer = setTimeout(() => this.copiedKey.set(null), 1800);
    } catch {
      this.copiedKey.set(null);
    }
  }
}
