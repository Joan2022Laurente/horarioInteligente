import { ChangeDetectionStrategy, Component, EventEmitter, OnInit, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { DefaultAvatarComponent } from '../../../../core/components/default-avatar.component';
import { VerifiedBadgeComponent } from '../../../../core/components/verified-badge.component';
import { NETWORKING_PROVIDERS } from '../../networking.providers';
import { NetworkingFacade } from '../../application/facades/networking.facade';
import { DeckFilter } from '../../application/stores/networking.store';
import { NetworkingPostCategory } from '@domain/models/matching';
import { BeaconsPanelComponent } from '../components/beacons-panel.component';
import { ConnectModalComponent } from '../components/connect-modal.component';
import { NetworkingFeedComponent } from '../components/networking-feed.component';
import { NetworkingProfileSheetComponent } from '../components/networking-profile-sheet.component';
import { StudentProfileSheetComponent } from '../components/student-profile-sheet.component';
import { ProfileSummaryComponent } from '../components/profile-summary.component';
import { SwipeDeckComponent } from '../components/swipe-deck.component';
import { NETWORKING_STYLES } from '../networking.styles';

@Component({
  selector: 'app-networking-view',
  standalone: true,
  imports: [
    CommonModule,
    LucideAngularModule,
    DefaultAvatarComponent,
    VerifiedBadgeComponent,
    SwipeDeckComponent,
    BeaconsPanelComponent,
    ProfileSummaryComponent,
    ConnectModalComponent,
    NetworkingProfileSheetComponent,
    NetworkingFeedComponent,
    StudentProfileSheetComponent,
  ],
  providers: NETWORKING_PROVIDERS,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [NETWORKING_STYLES],
  template: `
 <div class="w-full space-y-6 text-[var(--foreground)] font-sans text-left pb-10">
 <!-- Header Editorial Mobile-First -->
 <header class="pt-1 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
 <div class="space-y-1.5">
 <h1 class="text-3xl sm:text-4xl font-extrabold tracking-[-0.04em] leading-none text-[var(--foreground)]">Study Match</h1>
 <p class="text-xs sm:text-[13px] text-[var(--text-muted)]">
 Conecta con compañeros compatibles según tus cursos y ventanas libres reales.
 </p>
 </div>

 <div class="flex flex-wrap items-center gap-2.5 shrink-0">
 <button
 type="button"
 (click)="facade.openProfileSheet()"
 class="net-btn inline-flex items-center gap-1.5 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] border-none text-[var(--foreground)] px-4 py-2 text-xs font-semibold cursor-pointer shadow-none active:scale-[0.97]"
 style="border-radius: var(--r-button)"
 >
 <lucide-icon name="sliders-horizontal" class="h-3.5 w-3.5 text-[var(--accent-lime)]"></lucide-icon>
 <span>Mi Match</span>
 </button>

 <button
 type="button"
 (click)="onAskAi('Busca compañeros de estudio para mis cursos y sugiere un plan de sesiones esta semana.')"
 class="net-btn inline-flex items-center gap-1.5 bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] text-[var(--bg-main)] px-5 py-2 text-xs font-bold border-none cursor-pointer shadow-none active:scale-[0.97]"
 style="border-radius: var(--r-button)"
 >
 <lucide-icon name="sparkles" class="h-3.5 w-3.5"></lucide-icon>
 <span>Resumen IA</span>
 </button>
 </div>
 </header>

 <!-- Tabs principales + Filtros rápidos en 1 toque -->
 <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
 <div
 class="inline-grid grid-cols-2 sm:grid-cols-4 gap-0 p-0 bg-[var(--surface-card)] w-full sm:w-auto"
 style="border-radius: var(--r-panel)"
 >
 <button
 type="button"
 (click)="facade.setTab('discover')"
 class="net-btn min-w-0 px-3 sm:px-3.5 py-2 text-[11px] sm:text-xs font-bold border-none cursor-pointer inline-flex items-center justify-center gap-1 sm:gap-1.5 shadow-none active:scale-[0.97]"
 style="border-radius: var(--r-button)"
 [ngClass]="facade.activeTab() === 'discover'
 ? 'bg-[var(--utopik-platinum)] text-[var(--utopik-onyx)]'
 : 'bg-transparent text-[var(--text-muted)] hover:text-[var(--foreground)]'"
 >
 <lucide-icon name="heart" class="h-3.5 w-3.5" [class.text-[var(--utopik-onyx)]]="facade.activeTab() === 'discover'"></lucide-icon>
 <span class="truncate">Descubrir</span>
 @if (facade.deck().length > 0) {
 <span class="px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-semibold tabular-nums bg-[var(--surface-card)] text-[var(--text-muted)] border-none" style="border-radius: var(--r-badge)">
 {{ facade.deck().length }}
 </span>
 }
 </button>

 <button
 type="button"
 (click)="facade.setTab('posts')"
 class="net-btn min-w-0 px-3 sm:px-3.5 py-2 text-[11px] sm:text-xs font-bold border-none cursor-pointer inline-flex items-center justify-center gap-1 sm:gap-1.5 shadow-none active:scale-[0.97]"
 style="border-radius: var(--r-button)"
 [ngClass]="facade.activeTab() === 'posts'
 ? 'bg-[var(--utopik-platinum)] text-[var(--utopik-onyx)]'
 : 'bg-transparent text-[var(--text-muted)] hover:text-[var(--foreground)]'"
 >
 <lucide-icon name="message-square" class="h-3.5 w-3.5" [class.text-[var(--utopik-onyx)]]="facade.activeTab() === 'posts'"></lucide-icon>
 <span class="truncate">Publicaciones</span>
 </button>

 <button
 type="button"
 (click)="facade.setTab('requests')"
 class="net-btn min-w-0 px-3 sm:px-3.5 py-2 text-[11px] sm:text-xs font-bold border-none cursor-pointer inline-flex items-center justify-center gap-1 sm:gap-1.5 shadow-none active:scale-[0.97]"
 style="border-radius: var(--r-button)"
 [ngClass]="facade.activeTab() === 'requests'
 ? 'bg-[var(--utopik-platinum)] text-[var(--utopik-onyx)]'
 : 'bg-transparent text-[var(--text-muted)] hover:text-[var(--foreground)]'"
 >
 <lucide-icon name="inbox" class="h-3.5 w-3.5" [class.text-[var(--utopik-onyx)]]="facade.activeTab() === 'requests'"></lucide-icon>
 <span class="truncate">Solicitudes</span>
 @if (facade.pendingRequestsCount() > 0 && !facade.overviewError()) {
 <span class="px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-bold tabular-nums bg-[var(--accent-lime)] text-[var(--bg-main)] border-none" style="border-radius: var(--r-badge)">
 {{ facade.pendingRequestsCount() }}
 </span>
 }
 </button>

 <button
 type="button"
 (click)="facade.setTab('beacons')"
 class="net-btn min-w-0 px-3 sm:px-3.5 py-2 text-[11px] sm:text-xs font-bold border-none cursor-pointer inline-flex items-center justify-center gap-1 sm:gap-1.5 shadow-none active:scale-[0.97]"
 style="border-radius: var(--r-button)"
 [ngClass]="facade.activeTab() === 'beacons'
 ? 'bg-[var(--utopik-platinum)] text-[var(--utopik-onyx)]'
 : 'bg-transparent text-[var(--text-muted)] hover:text-[var(--foreground)]'"
 >
 <lucide-icon name="map-pin" class="h-3.5 w-3.5" [class.text-[var(--utopik-onyx)]]="facade.activeTab() === 'beacons'"></lucide-icon>
 <span class="truncate">Reuniones</span>
 @if (facade.beacons().length > 0) {
 <span class="px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-semibold tabular-nums bg-[var(--surface-card)] text-[var(--text-muted)] border-none" style="border-radius: var(--r-badge)">
 {{ facade.beaconsError() ? '—' : facade.beacons().length }}
 </span>
 }
 </button>
 </div>

 @if (facade.activeTab() === 'discover') {
 <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
 @for (f of filterChips; track f.id) {
 <button
 type="button"
 (click)="facade.setFilter(f.id)"
 [disabled]="filterDisabled(f.id)"
 class="net-btn px-3.5 py-1.5 text-[11px] font-semibold border-none cursor-pointer shrink-0 shadow-none active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed"
 style="border-radius: var(--r-badge)"
 [ngClass]="facade.deckFilter() === f.id
 ? 'bg-[var(--accent-lime)]/15 text-[var(--accent-lime)]'
 : 'bg-[var(--surface-subtle)] text-[var(--text-muted)] hover:bg-[var(--surface-card-hover)] hover:text-[var(--foreground)]'"
 >
 {{ f.label }}
 </button>
 }
 </div>
 }
 </div>

 <!-- Contenido Principal -->
 <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-7 items-start">
 <section class="min-w-0">
 @if (facade.activeTab() === 'discover') {
 <app-networking-swipe-deck
 [cards]="facade.deck()"
 [loading]="facade.loading()"
 [error]="facade.error()"
 [canUndo]="facade.canUndo()"
 [hasPassed]="facade.hasPassed()"
 [hasFilteredOut]="facade.hasFilteredOut()"
 [busy]="facade.sendingMatchId() !== null"
 (swiped)="facade.swipe($event.id, $event.direction)"
 (undo)="facade.undoLastSwipe()"
 (resetDeck)="facade.resetPassedDeck()"
 (retry)="facade.loadMatches(true)"
 (openBeacons)="facade.setTab('beacons')"
 (clearFilter)="facade.clearFilter()"
 (viewPosts)="facade.openPostsForAuthor($event)"
 (viewProfile)="facade.openPublicProfile($event)"
 />
 } @else if (facade.activeTab() === 'posts') {
 <app-networking-feed />
 } @else if (facade.activeTab() === 'requests') {
 <div class="space-y-5">
   @if (facade.overviewError()) {
     <div class="bg-[var(--surface-card)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3" style="border-radius: var(--r-card)">
       <p class="text-xs text-[var(--accent-rose)] leading-relaxed">{{ facade.overviewError() }}</p>
       <button
         type="button"
         (click)="facade.loadMatchOverview()"
         class="net-btn px-4 py-2 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-xs font-semibold border-none cursor-pointer shrink-0 shadow-none active:scale-[0.97]"
         style="border-radius: var(--r-button)"
       >
         Reintentar
       </button>
     </div>
   }
   <div class="bg-[var(--surface-card)] p-5 space-y-4" style="border-radius: var(--r-card)">
     <div class="flex items-center justify-between pb-3">
       <div>
         <h2 class="text-sm font-bold text-[var(--foreground)]">Solicitudes recibidas</h2>
         <p class="text-xs text-[var(--text-muted)]">Tus canales de WhatsApp y Teams permanecen ocultos hasta que aceptes.</p>
       </div>
       <span class="px-2.5 py-1 text-[11px] font-bold tabular-nums bg-[var(--surface-subtle)] text-[var(--foreground)]">
         {{ facade.overviewError() ? '—' : facade.receivedRequests().length }}
       </span>
     </div>

     @if (facade.receivedRequests().length === 0) {
       @if (!facade.overviewError()) {
         <p class="text-xs text-[var(--text-muted)] py-4">No tienes solicitudes pendientes por responder.</p>
       }
     } @else {
       <div class="space-y-3">
         @for (req of facade.receivedRequests(); track req.id) {
           <div class="p-4 bg-[var(--surface-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
             <div class="flex items-center gap-3 min-w-0">
               <div class="h-10 w-10 circle bg-[var(--utopik-carbon-black)] text-[var(--accent-lime)] font-bold text-sm flex items-center justify-center shrink-0 overflow-hidden">
                 @if (req.peer?.avatar_url) {
                   <img [src]="req.peer!.avatar_url!" [alt]="req.peer?.full_name || req.requesterCode" class="w-full h-full object-cover" />
                 } @else {
                   <app-default-avatar [name]="req.peer?.full_name || req.requesterCode" [color]="req.peer?.avatar_color ?? null" [interactive]="false" />
                 }
               </div>
               <div class="min-w-0">
                 <p class="flex items-center gap-1.5 text-sm font-bold text-[var(--foreground)] min-w-0">
                    <span class="truncate">{{ req.peer?.full_name || req.requesterCode }}</span>
                    <app-verified-badge size="xs" />
                  </p>
                 <p class="text-xs text-[var(--text-muted)] truncate">
                   {{ req.peer?.career || 'Carrera no registrada' }}
                   @if (req.peer?.campus) { · {{ req.peer?.campus }} }
                 </p>
               </div>
             </div>
             <div class="flex items-center gap-2 shrink-0">
               <button
                 type="button"
                 [disabled]="facade.respondingRequestId() !== null"
                 (click)="facade.respondToRequest(req.id, 'REJECT')"
                 class="net-btn px-3.5 py-2 bg-[var(--surface-card)] hover:bg-[var(--surface-card-hover)] text-[var(--text-muted)] text-xs font-semibold cursor-pointer disabled:opacity-40"
               >
                 Rechazar
               </button>
               <button
                 type="button"
                 [disabled]="facade.respondingRequestId() !== null"
                 (click)="facade.respondToRequest(req.id, 'ACCEPT')"
                 class="net-btn px-4 py-2 bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] text-[var(--bg-main)] text-xs font-bold border-none cursor-pointer disabled:opacity-40"
               >
                 Aceptar match
               </button>
             </div>
           </div>
         }
       </div>
     }
   </div>

   @if (facade.sentRequests().length > 0) {
     <div class="bg-[var(--surface-card)] p-5 space-y-3" style="border-radius: var(--r-card)">
       <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Solicitudes enviadas</h3>
       <div class="space-y-2">
         @for (req of facade.sentRequests(); track req.id) {
           <div class="p-3 bg-[var(--surface-subtle)] flex items-center justify-between gap-3">
             <div class="min-w-0">
               <p class="text-xs font-bold text-[var(--foreground)] truncate">{{ req.peer?.full_name || req.targetCode }}</p>
               <p class="text-[11px] text-[var(--text-muted)] truncate">{{ req.peer?.campus || 'Sede no registrada' }}</p>
             </div>
             <span class="px-2.5 py-1 text-[10px] font-bold uppercase bg-[var(--surface-card)] text-[var(--text-muted)] shrink-0">
               Pendiente
             </span>
           </div>
         }
       </div>
     </div>
   }
 </div>
 } @else {
 <app-networking-beacons-panel
 [beacons]="facade.beacons()"
 [loading]="facade.beaconsLoading()"
 [error]="facade.beaconsError()"
 [creating]="facade.creatingBeacon()"
 [isCreateOpen]="facade.isCreateBeaconOpen()"
 [actionError]="facade.beaconActionError()"
 [actingId]="facade.actingBeaconId()"
 [enrolledCourses]="facade.profile()?.enrolledCourses || []"
 [evaluationOptions]="facade.beaconEvaluations()"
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
 <div class="net-sidebar-swap">
 <div
 class="net-sidebar-layer space-y-4 w-full max-w-full box-border overflow-hidden"
 [class.net-sidebar-layer-hidden]="facade.activeTab() === 'posts'"
 [inert]="facade.activeTab() === 'posts'">
 <!-- Conexiones realizadas -->
 <div class="bg-[var(--surface-card)] p-4 sm:p-5 space-y-3 w-full max-w-full box-border" style="border-radius: var(--r-card)">
 <div class="studio-panel-head pb-2.5">
 <h3 class="studio-section-label">
 <span class="studio-dot"></span>
 <span>Mis Conexiones</span>
 </h3>
 <span class="studio-meta">
 {{ facade.connections().length }}
 </span>
 </div>

 @if (facade.connections().length === 0) {
 <p class="text-xs text-[var(--text-muted)] leading-relaxed">
 Envía una solicitud de match y, cuando ambos acepten, verás aquí sus canales de WhatsApp y Teams.
 </p>
 } @else {
 <div class="space-y-2 max-h-64 overflow-y-auto no-scrollbar">
 @for (conn of facade.connections(); track conn.id) {
 <button
 type="button"
 (click)="facade.openPublicProfile(conn.studentCode)"
 class="net-btn w-full flex items-center gap-3 px-3 py-2 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] border-none text-left cursor-pointer shadow-none active:scale-[0.97]"
 style="border-radius: var(--r-button)"
 >
 <div class="h-9 w-9 circle bg-[var(--utopik-carbon-black)] text-[var(--accent-lime)] text-xs font-bold flex items-center justify-center shrink-0 overflow-hidden">
 @if (conn.avatarUrl) {
 <img [src]="conn.avatarUrl" [alt]="conn.name" class="w-full h-full object-cover" />
 } @else {
 <app-default-avatar [name]="conn.name" [color]="conn.avatarColor" [interactive]="false" />
 }
 </div>
 <div class="min-w-0 flex-1">
 <p class="flex items-center gap-1.5 text-xs font-bold text-[var(--foreground)] min-w-0">
 <span class="truncate">{{ conn.name }}</span>
 <app-verified-badge size="xs" />
 </p>
 <p class="text-[11px] text-[var(--text-muted)] truncate">{{ conn.sharedCourses.length ? conn.sharedCourses.join(' · ') : (conn.courseName || conn.campus) }}</p>
 </div>
 <lucide-icon name="message-square" class="h-3.5 w-3.5 text-[var(--accent-lime)] shrink-0"></lucide-icon>
 </button>
 }
 </div>
 }
 </div>

 <app-networking-profile-summary [profile]="facade.profile()" (edit)="facade.openProfileSheet()" />
 </div>

 <div
 class="net-sidebar-layer space-y-4"
 [class.net-sidebar-layer-hidden]="facade.activeTab() !== 'posts'"
 [inert]="facade.activeTab() !== 'posts'">
 <div class="bg-[var(--surface-card)] p-4 sm:p-5 space-y-4" style="border-radius: var(--r-card)">
 <div class="studio-panel-head pb-2.5">
 <h3 class="studio-section-label">
 <span class="studio-dot"></span>
 <span>Filtros de Comunidad</span>
 </h3>
 <span class="studio-meta">{{ facade.posts().length }}</span>
 </div>

 <div class="space-y-2">
 <span class="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Categoría</span>
 <div class="flex flex-wrap gap-1.5">
 @for (chip of postFilterChips; track chip.label) {
 <button
 type="button"
 (click)="facade.setPostCategoryFilter(chip.id)"
 class="net-btn px-3 py-1.5 text-[11px] font-semibold border-none cursor-pointer shadow-none active:scale-[0.97]"
 style="border-radius: var(--r-badge)"
 [ngClass]="facade.postCategoryFilter() === chip.id
 ? 'bg-[var(--accent-lime)]/15 text-[var(--accent-lime)]'
 : 'bg-[var(--surface-subtle)] text-[var(--text-muted)] hover:bg-[var(--surface-card-hover)] hover:text-[var(--foreground)]'"
 >
 {{ chip.label }}
 </button>
 }
 </div>
 </div>

 <div class="flex items-center justify-between gap-3 pt-3">
 <div class="min-w-0">
 <p class="text-xs font-bold text-[var(--foreground)]">Mi sede</p>
 <p class="text-[11px] text-[var(--text-muted)] truncate">{{ facade.profile()?.campus || 'Sede no registrada' }}</p>
 </div>
 <button
 type="button"
 (click)="facade.togglePostCampusFilter()"
 [disabled]="!facade.profile()?.campus"
 [attr.aria-pressed]="facade.postCampusMine()"
 class="net-btn px-3 py-1.5 text-[11px] font-semibold border-none cursor-pointer shrink-0 shadow-none active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed"
 style="border-radius: var(--r-button)"
 [ngClass]="facade.postCampusMine()
 ? 'bg-[var(--accent-lime)]/15 text-[var(--accent-lime)]'
 : 'bg-[var(--surface-subtle)] text-[var(--text-muted)] hover:bg-[var(--surface-card-hover)] hover:text-[var(--foreground)]'"
 >
 {{ facade.postCampusMine() ? 'Activado' : 'Desactivado' }}
 </button>
 </div>

 @if (facade.postAuthorFilter(); as authorCode) {
 <div class="flex items-center justify-between gap-2 pt-3">
 <span class="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold bg-[var(--surface-subtle)] text-[var(--foreground)] min-w-0" style="border-radius: var(--r-badge)">
 <lucide-icon name="user-round" class="h-3 w-3 shrink-0 text-[var(--accent-lime)]"></lucide-icon>
 <span class="truncate">{{ authorCode }}</span>
 </span>
 <button
 type="button"
 (click)="facade.clearPostAuthorFilter()"
 aria-label="Limpiar filtro de autor"
 class="net-btn h-8 w-8 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--text-muted)] border-none flex items-center justify-center cursor-pointer shrink-0 shadow-none active:scale-[0.97]"
 style="border-radius: var(--r-circle)"
 >
 <lucide-icon name="x" class="h-3.5 w-3.5"></lucide-icon>
 </button>
 </div>
 }
 </div>
 </div>
 </div>
 </aside>
 </div>

 <app-networking-connect-modal
 [match]="facade.selected()"
 (close)="facade.close()"
 (askAi)="onAskAi(facade.askAiPrompt())"
 />

 <app-student-profile-sheet
 [profile]="facade.publicProfile()"
 [loading]="facade.publicProfileLoading()"
 [error]="facade.publicProfileError()"
 (close)="facade.closePublicProfile()"
 (retry)="facade.retryPublicProfile()"
 (connect)="facade.connectFromPublicProfile()"
 (accept)="facade.acceptFromPublicProfile()"
 (reject)="facade.rejectFromPublicProfile()"
 (viewPosts)="facade.viewPostsFromPublicProfile()"
 />

 <app-networking-profile-sheet
 [open]="facade.isProfileSheetOpen()"
 [profile]="facade.profile()"
 [saving]="facade.savingPreferences()"
 [error]="facade.preferencesError()"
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

  readonly postFilterChips: readonly { id: NetworkingPostCategory | null; label: string }[] = [
    { id: null, label: 'Todas' },
    { id: 'PROYECTO', label: 'Proyectos' },
    { id: 'IDEA', label: 'Ideas' },
    { id: 'AVISO', label: 'Avisos' },
    { id: 'EQUIPO', label: 'Equipo' },
    { id: 'REUNION', label: 'Reuniones' },
  ];

  ngOnInit(): void { this.facade.initialize(); }

  filterDisabled(id: DeckFilter): boolean {
    const profile = this.facade.profile();
    if (id === 'CAMPUS') return !profile?.campus;
    if (id === 'COURSE') return !profile?.hasCourses;
    if (id === 'WINDOW') return !profile?.hasFreeWindows;
    return false;
  }

  onAskAi(prompt: string): void {
    if (prompt) this.askAi.emit(prompt);
  }
}
