import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { ClassDetailVm } from '../../domain/entities/class-detail.entity';

/** Dumb: ficha de aula, horario, modalidad y enlace Zoom oficial. */
@Component({
  selector: 'app-class-info-panel',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="transition-all duration-300 ease-in-out"
         [class.-translate-y-4]="hidden()" [class.opacity-0]="hidden()"
         [class.max-h-0]="hidden()" [class.overflow-hidden]="hidden()"
         [class.pointer-events-none]="hidden()" [class.-my-2]="hidden()">
      <div class="space-y-3 pb-3">
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div class="p-3 sm:p-3.5 r-panel bg-[var(--surface-input)] border border-[var(--border-subtle)] space-y-0.5">
            <span class="text-[10px] text-[var(--text-muted)] uppercase font-semibold tracking-wider">Horario</span>
            <p class="font-bold text-[var(--foreground)] tracking-[-0.02em]">{{ detail().dayName }}</p>
            <p class="font-mono font-medium text-[11px] text-[var(--text-muted)]">{{ detail().startTime }} – {{ detail().finishTime }}</p>
          </div>
          <div class="p-3 sm:p-3.5 r-panel bg-[var(--surface-input)] border border-[var(--border-subtle)] space-y-0.5">
            <span class="text-[10px] text-[var(--text-muted)] uppercase font-semibold tracking-wider">{{ detail().isPresencial ? 'Aula y Piso' : 'Plataforma' }}</span>
            <p class="font-bold text-[var(--foreground)] tracking-[-0.02em]">{{ detail().isPresencial ? (detail().location.aula || 'Sin aula asignada') : detail().isRemoteZoom ? 'Zoom UTP' : 'Canvas LMS' }}</p>
            <p class="text-[11px] text-[var(--text-muted)]">{{ detail().isPresencial ? (detail().location.piso ? 'Piso ' + detail().location.piso : 'Por definir') : 'Sesión Virtual' }}</p>
          </div>
          <div class="p-3 sm:p-3.5 r-panel bg-[var(--surface-input)] border border-[var(--border-subtle)] space-y-0.5">
            <span class="text-[10px] text-[var(--text-muted)] uppercase font-semibold tracking-wider">{{ detail().isPresencial ? 'Pabellón' : 'Modalidad' }}</span>
            <p class="font-bold text-[var(--foreground)] tracking-[-0.02em]">{{ detail().isPresencial ? (detail().location.pabellon || 'Sede oficial') : detail().isRemoteZoom ? 'Virtual en vivo' : 'Virtual 24/7' }}</p>
            <p class="text-[11px] text-[var(--text-muted)] truncate" [title]="detail().location.tipo">{{ detail().isPresencial ? (detail().location.tipo || 'Presencial') : 'Digital' }}</p>
          </div>
          <div class="p-3 sm:p-3.5 r-panel bg-[var(--surface-input)] border border-[var(--border-subtle)] space-y-0.5">
            <span class="text-[10px] text-[var(--text-muted)] uppercase font-semibold tracking-wider">Campus & Sección</span>
            <p class="font-bold text-[var(--foreground)] tracking-[-0.02em]">{{ detail().location.campus || 'UTP Oficial' }}</p>
            <p class="text-[11px] text-[var(--text-muted)] font-mono font-medium">{{ detail().sectionCode ? 'Sec. ' + detail().sectionCode!.value : (detail().courseCode?.value || 'Oficial') }}</p>
          </div>
        </div>
        @if (detail().isRemoteZoom && detail().zoomLink) {
          <div class="flex items-center justify-between gap-3 p-3.5 r-panel bg-[var(--utopik-carbon-black)] border border-[var(--border-subtle)]">
            <div class="flex items-center gap-2 text-xs">
              <lucide-icon name="video" class="h-4 w-4 text-[var(--utopik-sandy-brown)]"></lucide-icon>
              <span class="text-[var(--foreground)] font-medium">Clase remota en vivo programada por Zoom</span>
            </div>
            <a [href]="detail().zoomLink!" target="_blank" rel="noopener noreferrer"
               class="inline-flex items-center gap-1.5 rounded-[var(--r-button)] border-none shadow-none bg-[var(--accent-lime)] px-4 py-2 text-xs font-bold text-[var(--bg-main)] hover:bg-[var(--accent-lime-hover)] transition active:scale-[0.97] no-underline cursor-pointer shrink-0">
              <span>Entrar a Zoom</span><lucide-icon name="external-link" class="h-3 w-3"></lucide-icon>
            </a>
          </div>
        }
      </div>
    </div>
  `,
})
export class ClassInfoPanelComponent {
  readonly detail = input.required<ClassDetailVm>();
  readonly hidden = input(false);
}
