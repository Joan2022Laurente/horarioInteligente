import { ChangeDetectionStrategy, Component, EventEmitter, OnInit, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { NETWORKING_PROVIDERS } from '../../networking.providers';
import { NetworkingFacade } from '../../application/facades/networking.facade';
import { DeckFilter } from '../../application/stores/networking.store';
import { BeaconsPanelComponent } from '../components/beacons-panel.component';
import { ConnectModalComponent } from '../components/connect-modal.component';
import { NetworkingProfileSheetComponent } from '../components/networking-profile-sheet.component';
import { ProfileSummaryComponent } from '../components/profile-summary.component';
import { SwipeDeckComponent } from '../components/swipe-deck.component';
import { NETWORKING_STYLES } from '../networking.styles';

@Component({
  selector: 'app-networking-view',
  standalone: true,
  imports: [
    CommonModule,
    LucideAngularModule,
    SwipeDeckComponent,
    BeaconsPanelComponent,
    ProfileSummaryComponent,
    ConnectModalComponent,
    NetworkingProfileSheetComponent,
  ],
  providers: NETWORKING_PROVIDERS,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [NETWORKING_STYLES],
  template: `
    <div class="w-full space-y-5 text-white font-sans text-left pb-6">
      <!-- Header compacto Mobile-First -->
      <header class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="text-xl sm:text-2xl font-black tracking-tight text-white">Study Match</h2>
          <p class="text-xs text-[var(--text-muted)] mt-0.5">
            Conecta con compañeros compatibles según tus cursos y ventanas libres reales.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            (click)="facade.openProfileSheet()"
            class="net-btn inline-flex items-center gap-1.5 bg-[var(--surface-card)] hover:bg-[var(--surface-card-hover)] border border-[var(--border-subtle)] text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
            style="border-radius: var(--r-control-md)"
          >
            <lucide-icon name="sliders-horizontal" class="h-3.5 w-3.5 text-[var(--accent-lime)]"></lucide-icon>
            <span>Mi Match</span>
          </button>

          <button
            type="button"
            (click)="onAskAi('Busca compañeros de estudio para mis cursos y sugiere un plan de sesiones esta semana.')"
            class="net-btn inline-flex items-center gap-1.5 bg-[var(--accent-lime)] hover:bg-[#c8f76e] text-black px-3.5 py-2 text-xs font-extrabold border-none cursor-pointer"
            style="border-radius: var(--r-control-md)"
          >
            <lucide-icon name="sparkles" class="h-3.5 w-3.5"></lucide-icon>
            <span>Resumen IA</span>
          </button>
        </div>
      </header>

      <!-- Tabs principales + Filtros rápidos en 1 toque -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          class="inline-grid grid-cols-2 gap-1 p-1 bg-[var(--surface-card)] border border-[var(--border-subtle)] w-full sm:w-auto"
          style="border-radius: var(--r-control-lg)"
        >
          <button
            type="button"
            (click)="facade.setTab('discover')"
            class="net-btn px-4 py-2 text-xs font-extrabold border-none cursor-pointer inline-flex items-center justify-center gap-1.5"
            style="border-radius: var(--r-control-md)"
            [ngClass]="facade.activeTab() === 'discover'
              ? 'bg-[var(--accent-lime)] text-black'
              : 'bg-transparent text-[var(--text-muted)] hover:text-white'"
          >
            <lucide-icon name="heart" class="h-3.5 w-3.5"></lucide-icon>
            <span>Descubrir</span>
            @if (facade.deck().length > 0) {
              <span class="px-1.5 py-0.2 text-[10px] font-black bg-black/15" style="border-radius: var(--r-control-xs)">
                {{ facade.deck().length }}
              </span>
            }
          </button>

          <button
            type="button"
            (click)="facade.setTab('beacons')"
            class="net-btn px-4 py-2 text-xs font-extrabold border-none cursor-pointer inline-flex items-center justify-center gap-1.5"
            style="border-radius: var(--r-control-md)"
            [ngClass]="facade.activeTab() === 'beacons'
              ? 'bg-[var(--accent-lime)] text-black'
              : 'bg-transparent text-[var(--text-muted)] hover:text-white'"
          >
            <lucide-icon name="map-pin" class="h-3.5 w-3.5"></lucide-icon>
            <span>Mesas en Campus</span>
            @if (facade.beacons().length > 0) {
              <span class="px-1.5 py-0.2 text-[10px] font-black bg-black/15" style="border-radius: var(--r-control-xs)">
                {{ facade.beacons().length }}
              </span>
            }
          </button>
        </div>

        @if (facade.activeTab() === 'discover') {
          <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            @for (f of filterChips; track f.id) {
              <button
                type="button"
                (click)="facade.setFilter(f.id)"
                class="net-btn px-3 py-1.5 text-xs font-bold border cursor-pointer shrink-0"
                style="border-radius: var(--r-control-md)"
                [ngClass]="facade.deckFilter() === f.id
                  ? 'bg-white/15 text-white border-[var(--border-strong)]'
                  : 'bg-[var(--surface-card)] text-[var(--text-muted)] border-[var(--border-subtle)] hover:text-white'"
              >
                {{ f.label }}
              </button>
            }
          </div>
        }
      </div>

      <!-- Contenido Principal -->
      <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
        <section class="min-w-0">
          @if (facade.activeTab() === 'discover') {
            <app-networking-swipe-deck
              [cards]="facade.deck()"
              [loading]="facade.loading()"
              [error]="facade.error()"
              [canUndo]="facade.canUndo()"
              [hasPassed]="facade.hasPassed()"
              (swiped)="facade.swipe($event.id, $event.direction)"
              (undo)="facade.undoLastSwipe()"
              (resetDeck)="facade.resetPassedDeck()"
              (retry)="facade.loadMatches(true)"
              (openBeacons)="facade.setTab('beacons')"
            />
          } @else {
            <app-networking-beacons-panel
              [beacons]="facade.beacons()"
              [loading]="facade.beaconsLoading()"
              [error]="facade.beaconsError()"
              [creating]="facade.creatingBeacon()"
              [isCreateOpen]="facade.isCreateBeaconOpen()"
              [joinedIds]="facade.joinedBeaconIds()"
              [enrolledCourses]="facade.profile()?.enrolledCourses || []"
              (retry)="facade.loadBeacons()"
              (openCreate)="facade.openCreateBeacon()"
              (closeCreate)="facade.closeCreateBeacon()"
              (create)="facade.createBeacon($event)"
              (join)="facade.joinBeacon($event)"
              (leave)="facade.leaveBeacon($event)"
              (cancel)="facade.deleteBeacon($event)"
            />
          }
        </section>

        <!-- Barra lateral (Desktop sticky / Mobile abajo) -->
        <aside class="space-y-4 lg:sticky lg:top-6 min-w-0">
          <!-- Conexiones realizadas -->
          <div class="bg-[var(--surface-card)] border border-[var(--border-subtle)] p-4 sm:p-5 space-y-3" style="border-radius: var(--r-card)">
            <div class="flex items-center justify-between">
              <h3 class="text-xs font-extrabold uppercase tracking-wider text-white">
                Mis Conexiones
              </h3>
              <span class="px-2 py-0.5 text-[10px] font-black bg-[var(--accent-lime)]/15 text-[var(--accent-lime)]" style="border-radius: var(--r-control-xs)">
                {{ facade.connections().length }}
              </span>
            </div>

            @if (facade.connections().length === 0) {
              <p class="text-xs text-[var(--text-muted)] leading-relaxed">
                Desliza a la derecha en un perfil para guardar la conexión y contactarlo por WhatsApp o Teams.
              </p>
            } @else {
              <div class="space-y-2 max-h-64 overflow-y-auto no-scrollbar">
                @for (conn of facade.connections(); track conn.id) {
                  <button
                    type="button"
                    (click)="facade.select(conn.id)"
                    class="net-btn w-full flex items-center gap-3 p-2.5 bg-[var(--surface-input)] hover:bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-left cursor-pointer"
                    style="border-radius: var(--r-control-md)"
                  >
                    <div class="h-9 w-9 circle bg-[var(--utopik-carbon-black)] text-[var(--accent-lime)] text-xs font-black flex items-center justify-center shrink-0">
                      {{ conn.avatarLetter }}
                    </div>
                    <div class="min-w-0 flex-1">
                      <p class="text-xs font-bold text-white truncate">{{ conn.name }}</p>
                      <p class="text-[11px] text-[var(--text-muted)] truncate">{{ conn.courseName || conn.campus }}</p>
                    </div>
                    <lucide-icon name="message-square" class="h-3.5 w-3.5 text-[var(--accent-lime)] shrink-0"></lucide-icon>
                  </button>
                }
              </div>
            }
          </div>

          <app-networking-profile-summary [profile]="facade.profile()" (edit)="facade.openProfileSheet()" />
        </aside>
      </div>

      <app-networking-connect-modal
        [match]="facade.selected()"
        (close)="facade.close()"
        (askAi)="onAskAi(facade.askAiPrompt())"
      />

      <app-networking-profile-sheet
        [open]="facade.isProfileSheetOpen()"
        [profile]="facade.profile()"
        [saving]="facade.savingPreferences()"
        (close)="facade.closeProfileSheet()"
        (save)="facade.savePreferences($event)"
      />
    </div>
  `,
})
export class NetworkingViewComponent implements OnInit {
  @Output() askAi = new EventEmitter<string>();
  readonly facade = inject(NetworkingFacade);

  readonly filterChips: readonly { id: DeckFilter; label: string }[] = [
    { id: 'ALL', label: 'Todos' },
    { id: 'COURSE', label: 'Mismo curso' },
    { id: 'WINDOW', label: 'Ventana libre' },
    { id: 'CAMPUS', label: 'Mi sede' },
  ];

  ngOnInit(): void { this.facade.initialize(); }

  onAskAi(prompt: string): void {
    if (prompt) this.askAi.emit(prompt);
  }
}
