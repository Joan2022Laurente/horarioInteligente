import { ChangeDetectionStrategy, Component, EventEmitter, OnInit, Output, inject } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { NETWORKING_PROVIDERS } from '../../networking.providers';
import { NetworkingFacade } from '../../application/facades/networking.facade';
import { ConnectModalComponent } from '../components/connect-modal.component';
import { MatchesGridComponent } from '../components/matches-grid.component';
import { ProfileSummaryComponent } from '../components/profile-summary.component';
@Component({
  selector: 'app-networking-view',
  standalone: true,
  imports: [LucideAngularModule, MatchesGridComponent, ProfileSummaryComponent, ConnectModalComponent],
  providers: NETWORKING_PROVIDERS,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="w-full space-y-6 text-white font-sans text-left">
      <header class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="text-xl sm:text-2xl font-black tracking-tight text-[var(--foreground)]">Study Match</h2>
          <p class="text-xs text-[var(--text-muted)] mt-1">Compatibilidades calculadas con datos reales de matrícula y disponibilidad.</p>
        </div>
        <button (click)="onAskAi('Busca compañeros de estudio para mis cursos y sugiere un plan de sesiones esta semana.')"
                class="inline-flex items-center gap-2 r-control-md bg-[var(--accent-lime)] text-black px-4 py-2 text-xs font-bold border-none cursor-pointer">
          <lucide-icon name="sparkles" class="h-3.5 w-3.5"></lucide-icon>Resumen IA
        </button>
      </header>

      <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-5 items-start">
        <section class="r-card bg-[var(--surface-card)] border border-[var(--border-subtle)] p-4 sm:p-5">
          <app-networking-matches-grid [matches]="facade.matches()" [loading]="facade.loading()" [error]="facade.error()"
                                       (open)="facade.select($event)" />
        </section>
        <aside class="space-y-4 lg:sticky lg:top-6">
          <app-networking-profile-summary [profile]="facade.profile()" />
        </aside>
      </div>

      <app-networking-connect-modal [match]="facade.selected()" (close)="facade.close()"
                                    (askAi)="onAskAi(facade.askAiPrompt())" />
    </div>
  `,
})
export class NetworkingViewComponent implements OnInit {
  @Output() askAi = new EventEmitter<string>();
  readonly facade = inject(NetworkingFacade);

  ngOnInit(): void { this.facade.initialize(); }

  onAskAi(prompt: string): void {
    if (prompt) this.askAi.emit(prompt);
  }
}
