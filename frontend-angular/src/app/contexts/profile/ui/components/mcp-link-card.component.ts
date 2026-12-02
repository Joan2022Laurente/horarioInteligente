import { ChangeDetectionStrategy, Component, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { PROFILE_STYLES } from '../profile.styles';

/** Dumb: tarjeta de vinculación MCP. Expuesta por ai-gateway en fases posteriores. */
@Component({
  selector: 'app-profile-mcp-link-card',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [PROFILE_STYLES],
  template: `
    <div class="profile-card p-6 space-y-3.5">
      <div class="studio-panel-head pb-2 border-b border-[var(--border-subtle)]">
        <span class="studio-section-label"><span class="studio-dot studio-dot-sandy"></span><span>Copiloto y agentes externos</span></span>
        <span class="studio-meta">MCP</span>
      </div>
      <p class="text-xs text-[var(--text-muted)] leading-relaxed">
        Conecta Claude, ChatGPT o Gemini al servidor MCP institucional usando tu sesión UTP.
      </p>
      <button
        type="button"
        (click)="openGuide.emit()"
        class="btn-primary-action w-full px-4 py-2.5 text-xs font-bold cursor-pointer"
      >
        Ver guía de vinculación
      </button>
    </div>
  `,
})
export class McpLinkCardComponent {
  readonly openGuide = output<void>();
}
