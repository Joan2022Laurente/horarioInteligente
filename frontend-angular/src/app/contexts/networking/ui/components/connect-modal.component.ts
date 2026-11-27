import { ChangeDetectionStrategy, Component, HostListener, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { MatchVm } from '../../application/view-models/match.view-model';
import { NETWORKING_STYLES } from '../networking.styles';

/** Modal de conexión instantánea tras hacer match con un estudiante. */
@Component({
  selector: 'app-networking-connect-modal',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [NETWORKING_STYLES],
  template: `
    @if (match(); as value) {
      <div
        class="net-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm"
        (click)="close.emit()"
        role="dialog"
        aria-modal="true"
      >
        <div
          class="net-modal w-full max-w-md bg-[var(--surface-card)] border border-[var(--border-subtle)] p-5 sm:p-6 space-y-4 shadow-2xl text-left"
          style="border-radius: var(--r-card)"
          (click)="$event.stopPropagation()"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <div class="h-12 w-12 circle bg-[var(--utopik-carbon-black)] border border-[var(--accent-lime)]/40 text-[var(--accent-lime)] font-black text-lg flex items-center justify-center shrink-0">
                {{ value.avatarLetter }}
              </div>
              <div class="min-w-0">
                <span class="text-[10px] font-extrabold uppercase tracking-wider text-[var(--accent-lime)]">
                  Conexión lista
                </span>
                <h3 class="text-base font-extrabold text-white truncate">{{ value.name }}</h3>
                <p class="text-xs text-[var(--text-muted)] truncate">
                  {{ value.career || 'Estudiante UTP' }}
                  @if (value.cycleLabel) { · {{ value.cycleLabel }} }
                </p>
              </div>
            </div>
            <button
              type="button"
              (click)="close.emit()"
              aria-label="Cerrar modal"
              class="net-btn h-8 w-8 bg-white/5 hover:bg-white/10 text-[var(--text-muted)] hover:text-white flex items-center justify-center border border-[var(--border-subtle)] cursor-pointer shrink-0"
              style="border-radius: var(--r-control-md)"
            >
              <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
            </button>
          </div>

          <div class="p-3.5 bg-[var(--surface-input)] border border-[var(--border-subtle)] space-y-2 text-xs" style="border-radius: var(--r-control-lg)">
            @if (value.courseName) {
              <p class="text-white font-semibold flex items-center gap-2">
                <lucide-icon name="book-open" class="h-3.5 w-3.5 text-[var(--accent-lime)] shrink-0"></lucide-icon>
                <span class="truncate">{{ value.courseName }}</span>
              </p>
            }
            <p class="text-neutral-300 flex items-center gap-2">
              <lucide-icon name="calendar" class="h-3.5 w-3.5 text-[var(--utopik-sandy-brown)] shrink-0"></lucide-icon>
              <span>{{ value.sharedWindow }}</span>
            </p>
            @if (value.compatibility !== null) {
              <p class="text-[var(--accent-lime)] font-bold">
                Compatibilidad calculada: {{ value.compatibility }}%
              </p>
            }
          </div>

          <!-- Acciones directas reales -->
          <div class="space-y-2.5 pt-1">
            @if (value.whatsappUrl) {
              <a
                [href]="value.whatsappUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="net-btn w-full py-2.5 px-4 bg-[var(--utopik-sandy-brown)] text-[#1a0f05] font-extrabold text-xs flex items-center justify-center gap-2 no-underline"
                style="border-radius: var(--r-control-md)"
              >
                <lucide-icon name="message-square" class="h-4 w-4"></lucide-icon>
                <span>Escribir por WhatsApp (+51 {{ value.whatsappPhone }})</span>
              </a>
            }

            <div class="flex flex-col sm:flex-row gap-2">
              @if (value.teamsUrl) {
                <a
                  [href]="value.teamsUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="net-btn flex-1 py-2.5 px-4 bg-[var(--accent-lime)] hover:bg-[#c8f76e] text-black text-xs font-extrabold flex items-center justify-center gap-1.5 no-underline"
                  style="border-radius: var(--r-control-md)"
                >
                  <lucide-icon name="external-link" class="h-3.5 w-3.5"></lucide-icon>
                  <span>Abrir Teams UTP</span>
                </a>
              }
              <button
                type="button"
                (click)="askAi.emit()"
                class="net-btn flex-1 py-2.5 px-4 bg-white/5 hover:bg-white/10 border border-[var(--border-medium)] text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
                style="border-radius: var(--r-control-md)"
              >
                <lucide-icon name="sparkles" class="h-3.5 w-3.5 text-[var(--accent-lime)]"></lucide-icon>
                <span>Planear con IA</span>
              </button>
            </div>

            @if (!value.whatsappUrl) {
              <p class="text-[11px] text-center text-[var(--text-muted)]">
                Este estudiante no registró WhatsApp aún; coordina directo por Microsoft Teams ({{ value.email }}).
              </p>
            }
          </div>
        </div>
      </div>
    }
  `,
})
export class ConnectModalComponent {
  readonly match = input<MatchVm | null>(null);
  readonly close = output<void>();
  readonly askAi = output<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.match()) {
      this.close.emit();
    }
  }
}
