import { computed, inject, Injectable } from '@angular/core';
import { MatchIntent } from '@domain/models/matching';
import { UI_FEEDBACK } from '../../../../kernel/index';
import { NETWORKING_REPOSITORY } from '../../networking.tokens';
import { NetworkingRepositoryPort } from '../../domain/ports/networking-repository.port';
import { DeckFilter, NetworkingStore, NetworkingTab } from '../stores/networking.store';
import { toBeaconVm, toMatchVm, toProfileVm } from '../view-models/match.view-model';

const SWIPES_STORAGE_PREFIX = 'utp_study_match_swipes_';

@Injectable()
export class NetworkingFacade {
  private readonly store = inject(NetworkingStore);
  private readonly repository = inject(NETWORKING_REPOSITORY) as NetworkingRepositoryPort;
  private readonly feedback = inject(UI_FEEDBACK);

  readonly activeTab = this.store.activeTab.asReadonly();
  readonly deckFilter = this.store.deckFilter.asReadonly();
  readonly loading = this.store.loading.asReadonly();
  readonly error = this.store.error.asReadonly();
  readonly beaconsLoading = this.store.beaconsLoading.asReadonly();
  readonly beaconsError = this.store.beaconsError.asReadonly();
  readonly creatingBeacon = this.store.creatingBeacon.asReadonly();
  readonly isCreateBeaconOpen = this.store.isCreateBeaconOpen.asReadonly();
  readonly isProfileSheetOpen = this.store.isProfileSheetOpen.asReadonly();
  readonly savingPreferences = this.store.savingPreferences.asReadonly();
  readonly joinedBeaconIds = this.store.joinedBeaconIds.asReadonly();
  readonly receivedRequests = this.store.receivedRequests.asReadonly();
  readonly sentRequests = this.store.sentRequests.asReadonly();
  readonly respondingRequestId = this.store.respondingRequestId.asReadonly();
  readonly pendingRequestsCount = computed(() => this.store.receivedRequests().length);

  readonly profile = computed(() => {
    this.store.profileVersion();
    return toProfileVm(this.repository.profile());
  });

  readonly allMatches = computed(() => this.store.matches().map(toMatchVm));

  readonly filteredMatches = computed(() => {
    const filter = this.store.deckFilter();
    const myCampus = (this.profile()?.campus || '').trim().toLowerCase();
    return this.allMatches().filter((m) => {
      if (filter === 'COURSE') return m.hasSharedCourse;
      if (filter === 'WINDOW') return m.hasSharedWindow;
      if (filter === 'CAMPUS') return Boolean(myCampus) && (m.campus || '').trim().toLowerCase() === myCampus;
      return true;
    });
  });

  readonly deck = computed(() => {
    const passed = new Set(this.store.passedIds());
    const accepted = new Set(this.store.acceptedCodes().map((c) => c.toUpperCase()));
    const sent = new Set(this.store.sentRequests().map((r) => r.targetCode.toUpperCase()));
    return this.filteredMatches().filter(
      (m) => !passed.has(m.id) && !accepted.has(m.studentCode) && !sent.has(m.studentCode)
    );
  });

  readonly connections = computed(() => {
    const accepted = new Set(this.store.acceptedCodes().map((c) => c.toUpperCase()));
    return this.allMatches().filter((m) => accepted.has(m.studentCode));
  });

  readonly canUndo = computed(() => this.store.swipeHistory().length > 0);
  readonly hasPassed = computed(() => {
    const passed = new Set(this.store.passedIds());
    if (passed.size === 0) return false;
    const accepted = new Set(this.store.acceptedCodes().map((c) => c.toUpperCase()));
    const sent = new Set(this.store.sentRequests().map((r) => r.targetCode.toUpperCase()));
    return this.filteredMatches().some(
      (m) => passed.has(m.id) && !accepted.has(m.studentCode) && !sent.has(m.studentCode)
    );
  });

  readonly beacons = computed(() => {
    const myCode = this.profile()?.studentCode || '';
    return this.store.beacons().map((b) => toBeaconVm(b, myCode));
  });

  readonly selected = computed(() => {
    const item = this.store.selected();
    return item ? toMatchVm(item) : null;
  });

  initialize(): void {
    this.restoreSwipes();
    this.repository.syncProfile().subscribe();
    this.loadMatches(false);
    this.loadMatchOverview();
    this.loadBeacons();
  }

  loadMatchOverview(): void {
    this.repository.matchOverview().subscribe({
      next: (overview) => {
        this.store.receivedRequests.set(overview.received || []);
        this.store.sentRequests.set(overview.sent || []);
        this.store.acceptedCodes.set(overview.acceptedCodes || []);
      },
      error: () => {
        // Mantiene estado actual sin inventar solicitudes.
      },
    });
  }

  loadMatches(forceRefresh = true): void {
    this.store.loading.set(true);
    this.store.error.set(null);
    this.repository.matches(forceRefresh).subscribe({
      next: (matches) => {
        this.store.matches.set(matches);
        this.store.loading.set(false);
      },
      error: (err: unknown) => {
        this.store.error.set(err instanceof Error ? err.message : 'No fue posible cargar los perfiles compatibles.');
        this.store.loading.set(false);
      },
    });
  }

  loadBeacons(): void {
    this.store.beaconsLoading.set(true);
    this.store.beaconsError.set(null);
    this.repository.beacons().subscribe({
      next: (beacons) => {
        this.store.beacons.set(beacons);
        this.store.beaconsLoading.set(false);
      },
      error: (err: unknown) => {
        this.store.beaconsError.set(err instanceof Error ? err.message : 'No fue posible cargar las mesas de estudio.');
        this.store.beaconsLoading.set(false);
      },
    });
  }

  setTab(tab: NetworkingTab): void {
    this.store.activeTab.set(tab);
  }

  setFilter(filter: DeckFilter): void {
    this.store.deckFilter.set(filter);
  }

  swipe(id: string, direction: 'left' | 'right'): void {
    if (direction === 'left') {
      this.store.passedIds.update((list) => (list.includes(id) ? list : [...list, id]));
      this.store.swipeHistory.update((h) => [...h, { id, direction }]);
      this.persistSwipes();
      return;
    }

    const found = this.store.matches().find((m) => m.id === id) ?? null;
    if (!found) return;

    this.repository.requestMatch(found.studentCode).subscribe({
      next: (res) => {
        this.store.likedIds.update((list) => (list.includes(id) ? list : [...list, id]));
        this.store.swipeHistory.update((h) => [...h, { id, direction }]);
        this.persistSwipes();

        if (res.status === 'ACCEPTED') {
          this.store.acceptedCodes.update((codes) =>
            codes.includes(found.studentCode) ? codes : [...codes, found.studentCode]
          );
          this.loadMatches(true);
          this.loadMatchOverview();
          const unlocked: typeof found = res.peer
            ? {
                ...found,
                whatsappPhone: res.peer.contact_channels?.whatsapp,
                discordTag: res.peer.contact_channels?.discord,
                email: res.peer.contact_channels?.email,
              }
            : found;
          this.store.selected.set(unlocked);
        } else {
          this.store.sentRequests.update((list) => [res, ...list.filter((r) => r.id !== res.id)]);
          this.feedback.info(`Solicitud enviada a ${found.name}. Cuando acepte se desbloqueará su contacto.`);
        }
      },
      error: () => {
        // Error ya notificado por NetworkingService; no mutar el deck.
      },
    });
  }

  respondToRequest(requestId: string, action: 'ACCEPT' | 'REJECT'): void {
    this.store.respondingRequestId.set(requestId);
    this.repository.respondToMatch(requestId, action).subscribe({
      next: (res) => {
        this.store.respondingRequestId.set(null);
        this.store.receivedRequests.update((list) => list.filter((r) => r.id !== requestId));
        if (res.status === 'ACCEPTED') {
          this.loadMatches(true);
          this.loadMatchOverview();
          this.feedback.success('Match mutuo confirmado. Ya puedes ver sus canales de contacto en Conexiones.');
        } else {
          this.feedback.info('Solicitud rechazada.');
        }
      },
      error: () => {
        this.store.respondingRequestId.set(null);
      },
    });
  }

  undoLastSwipe(): void {
    const history = this.store.swipeHistory();
    if (history.length === 0) return;
    const last = history[history.length - 1];
    this.store.swipeHistory.set(history.slice(0, -1));
    if (last.direction === 'left') {
      this.store.passedIds.update((list) => list.filter((x) => x !== last.id));
    } else {
      this.store.likedIds.update((list) => list.filter((x) => x !== last.id));
    }
    this.persistSwipes();
  }

  resetPassedDeck(): void {
    this.store.passedIds.set([]);
    this.store.swipeHistory.update((h) => h.filter((item) => item.direction === 'right'));
    this.persistSwipes();
    this.loadMatches(true);
    this.loadMatchOverview();
  }

  select(id: string): void {
    this.store.selected.set(this.store.matches().find((item) => item.id === id) ?? null);
  }

  close(): void {
    this.store.selected.set(null);
  }

  openProfileSheet(): void {
    this.store.isProfileSheetOpen.set(true);
  }

  closeProfileSheet(): void {
    this.store.isProfileSheetOpen.set(false);
  }

  savePreferences(patch: { skills: string[]; match_intent: MatchIntent; ghost_mode: boolean }): void {
    this.store.savingPreferences.set(true);
    this.repository.updatePreferences(patch).subscribe({
      next: (ok) => {
        this.store.savingPreferences.set(false);
        this.store.profileVersion.update((v) => v + 1);
        if (ok) {
          this.store.isProfileSheetOpen.set(false);
          this.loadMatches(true);
        }
      },
      error: () => {
        this.store.savingPreferences.set(false);
      },
    });
  }

  openCreateBeacon(): void {
    this.store.isCreateBeaconOpen.set(true);
  }

  closeCreateBeacon(): void {
    this.store.isCreateBeaconOpen.set(false);
  }

  createBeacon(draft: { course_name: string; location_name: string; objective: string; max_collaborators: number }): void {
    this.store.creatingBeacon.set(true);
    this.repository.createBeacon(draft).subscribe({
      next: (created) => {
        this.store.creatingBeacon.set(false);
        if (created) {
          this.store.beacons.update((list) => [created, ...list]);
          this.store.isCreateBeaconOpen.set(false);
        }
      },
      error: () => {
        this.store.creatingBeacon.set(false);
      },
    });
  }

  joinBeacon(id: string): void {
    this.repository.joinBeacon(id).subscribe({
      next: (updated) => {
        if (updated) {
          this.store.beacons.update((list) => list.map((b) => (b.id === updated.id ? updated : b)));
          this.store.joinedBeaconIds.update((ids) => (ids.includes(id) ? ids : [...ids, id]));
          this.store.beaconsError.set(null);
        }
      },
      error: (err: unknown) => {
        this.store.beaconsError.set(err instanceof Error ? err.message : 'No fue posible unirse a la mesa.');
      },
    });
  }

  leaveBeacon(id: string): void {
    this.repository.leaveBeacon(id).subscribe({
      next: (updated) => {
        if (updated) {
          this.store.beacons.update((list) => list.map((b) => (b.id === updated.id ? updated : b)));
          this.store.joinedBeaconIds.update((ids) => ids.filter((x) => x !== id));
          this.store.beaconsError.set(null);
        }
      },
      error: (err: unknown) => {
        this.store.beaconsError.set(err instanceof Error ? err.message : 'No fue posible abandonar la mesa.');
      },
    });
  }

  deleteBeacon(id: string): void {
    this.repository.deleteBeacon(id).subscribe({
      next: (ok) => {
        if (ok) {
          this.store.beacons.update((list) => list.filter((b) => b.id !== id));
          this.store.beaconsError.set(null);
        }
      },
      error: (err: unknown) => {
        this.store.beaconsError.set(err instanceof Error ? err.message : 'No fue posible cancelar la mesa.');
      },
    });
  }

  askAiPrompt(): string {
    const match = this.store.selected();
    if (!match) return '';
    return `¿Cómo puedo organizar una sesión de estudio con ${match.name} para ${match.courseName || 'nuestros cursos en común'}?`;
  }

  private storageKey(): string {
    const code = this.repository.profile()?.student_code || 'anon';
    return `${SWIPES_STORAGE_PREFIX}${code}`;
  }

  private restoreSwipes(): void {
    try {
      const raw = localStorage.getItem(this.storageKey());
      if (!raw) return;
      const parsed = JSON.parse(raw) as { passed?: string[]; liked?: string[] };
      if (Array.isArray(parsed.passed)) this.store.passedIds.set(parsed.passed);
      if (Array.isArray(parsed.liked)) this.store.likedIds.set(parsed.liked);
    } catch {}
  }

  private persistSwipes(): void {
    try {
      localStorage.setItem(
        this.storageKey(),
        JSON.stringify({ passed: this.store.passedIds(), liked: this.store.likedIds() })
      );
    } catch {}
  }
}
