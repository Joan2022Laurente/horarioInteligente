import { ChangeDetectionStrategy, Component, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

/** Dumb: tarjeta de vinculación MCP. Expuesta por ai-gateway en fases posteriores. */
@Component({
  selector: 'app-profile-mcp-link-card',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="r-card bg-[var(--surface-card)] border border-[var(--border-subtle)] p-5 space-y-3">
      <div class="flex items-center gap-2 text-xs font-bold text-[var(--foreground)]">
        <lucide-icon name="plug-zap" class="h-4 w-4 text-[var(--accent-lime)]"></lucide-icon>
        Copiloto y agentes externos
      </div>
      <p class="text-xs text-[var(--text-muted)]">Conecta Claude, ChatGPT o Gemini al servidor MCP institucional usando tu sesión UTP.</p>
      <button (click)="openGuide.emit()"
              class="w-full r-control-md bg-[var(--accent-lime)] text-black text-xs font-bold py-2 border-none cursor-pointer">
        Ver guía de vinculación
      </button>
    </div>
  `,
})
export class McpLinkCardComponent {
  readonly openGuide = output<void>();
}
