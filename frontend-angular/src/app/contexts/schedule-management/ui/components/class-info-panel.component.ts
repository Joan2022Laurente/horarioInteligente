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
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div class="p-3 sm:p-3.5 r-card bg-[var(--utopik-carbon-black)] space-y-0.5">
            <span class="text-[10px] text-neutral-500 uppercase font-semibold">Horario</span>
            <p class="font-bold text-white">{{ detail().dayName }}</p>
            <p class="font-sans font-medium text-[11px] text-neutral-400">{{ detail().startTime }} – {{ detail().finishTime }}</p>
          </div>
          <div class="p-3 sm:p-3.5 r-card bg-[var(--utopik-carbon-black)] space-y-0.5">
            <span class="text-[10px] text-neutral-500 uppercase font-semibold">{{ detail().isPresencial ? 'Aula y Piso' : 'Plataforma' }}</span>
            <p class="font-bold text-white">{{ detail().isPresencial ? (detail().location.aula || 'Sin aula asignada') : detail().isRemoteZoom ? 'Zoom UTP' : 'Canvas LMS' }}</p>
            <p class="text-[11px] text-neutral-400">{{ detail().isPresencial ? (detail().location.piso ? 'Piso ' + detail().location.piso : 'Por definir') : 'Sesión Virtual' }}</p>
          </div>
          <div class="p-3 sm:p-3.5 r-card bg-[var(--utopik-carbon-black)] space-y-0.5">
            <span class="text-[10px] text-neutral-500 uppercase font-semibold">{{ detail().isPresencial ? 'Pabellón' : 'Modalidad' }}</span>
            <p class="font-bold text-white">{{ detail().isPresencial ? (detail().location.pabellon || 'Sede oficial') : detail().isRemoteZoom ? 'Virtual en vivo' : 'Virtual 24/7' }}</p>
            <p class="text-[11px] text-neutral-400 truncate" [title]="detail().location.tipo">{{ detail().isPresencial ? (detail().location.tipo || 'Presencial') : 'Digital' }}</p>
          </div>
          <div class="p-3 sm:p-3.5 r-card bg-[var(--utopik-carbon-black)] space-y-0.5">
            <span class="text-[10px] text-neutral-500 uppercase font-semibold">Campus & Sección</span>
            <p class="font-bold text-white">{{ detail().location.campus || 'UTP Oficial' }}</p>
            <p class="text-[11px] text-neutral-400 font-sans font-medium">{{ detail().sectionCode ? 'Sec. ' + detail().sectionCode!.value : (detail().courseCode?.value || 'Oficial') }}</p>
          </div>
        </div>
        @if (detail().isRemoteZoom && detail().zoomLink) {
          <div class="flex items-center justify-between p-3.5 r-card bg-[var(--utopik-carbon-black)]">
            <div class="flex items-center gap-2 text-xs">
              <lucide-icon name="video" class="h-4 w-4 text-[var(--utopik-platinum)]"></lucide-icon>
              <span class="text-neutral-300 font-medium">Clase remota en vivo programada por Zoom</span>
            </div>
            <a [href]="detail().zoomLink!" target="_blank" rel="noopener noreferrer"
               class="inline-flex items-center gap-1.5 r-control-md bg-white hover:bg-neutral-200 px-4 py-2 text-xs font-bold text-black shadow transition active:scale-95 no-underline cursor-pointer">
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
