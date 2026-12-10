import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, concatMap, forkJoin, from, of, tap, toArray } from 'rxjs';
import { AuthService } from '@data/services/auth.service';
import { TaskService } from '@data/services/task.service';
import type { BeaconEvaluationOption } from '@data/services/networking-beacon.helper';
import {
  BeaconCategory,
  CreateNetworkingPostDraft,
  MatchIntent,
  NetworkingPostCategory,
  NetworkingPostRow,
} from '@domain/models/matching';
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
  private readonly auth = inject(AuthService);
  private readonly taskService = inject(TaskService);

  /** Próximas evaluaciones oficiales para ligar una mesa de repaso (vacío si la consulta falla). */
  readonly beaconEvaluations = signal<readonly BeaconEvaluationOption[]>([]);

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
  readonly preferencesError = this.store.preferencesError.asReadonly();
  readonly receivedRequests = this.store.receivedRequests.asReadonly();
  readonly sentRequests = this.store.sentRequests.asReadonly();
  readonly respondingRequestId = this.store.respondingRequestId.asReadonly();
  readonly overviewError = this.store.overviewError.asReadonly();
  readonly sendingMatchId = this.store.sendingMatchId.asReadonly();
  readonly beaconActionError = this.store.beaconActionError.asReadonly();
  readonly actingBeaconId = this.store.actingBeaconId.asReadonly();
  readonly pendingRequestsCount = computed(() => this.store.receivedRequests().length);

  readonly publicProfile = this.store.publicProfile.asReadonly();
  readonly publicProfileLoading = this.store.publicProfileLoading.asReadonly();
  readonly publicProfileError = this.store.publicProfileError.asReadonly();

  readonly posts = this.store.posts.asReadonly();
  readonly postsLoading = this.store.postsLoading.asReadonly();
  readonly postsError = this.store.postsError.asReadonly();
  readonly postActionError = this.store.postActionError.asReadonly();
  readonly creatingPost = this.store.creatingPost.asReadonly();
  readonly uploadingPostMedia = this.store.uploadingPostMedia.asReadonly();
  readonly likingPostId = this.store.likingPostId.asReadonly();
  readonly deletingPostId = this.store.deletingPostId.asReadonly();
  readonly connectingPostId = this.store.connectingPostId.asReadonly();
  readonly postCategoryFilter = this.store.postCategoryFilter.asReadonly();
  readonly postCampusMine = this.store.postCampusMine.asReadonly();
  readonly postAuthorFilter = this.store.postAuthorFilter.asReadonly();
  readonly postComposerReset = this.store.postComposerReset.asReadonly();
  readonly myStudentCode = computed(() => this.profile()?.studentCode ?? '');
  readonly isAdmin = computed(() => (this.auth.currentStudent()?.role || '').toUpperCase() === 'ADMIN');
  readonly actAsAgent = this.store.actAsAgent.asReadonly();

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

  readonly hasFilteredOut = computed(
    () => this.store.deckFilter() !== 'ALL'
      && this.allMatches().length > 0
      && this.filteredMatches().length === 0
  );
  readonly canUndo = computed(() => this.store.swipeHistory().at(-1)?.direction === 'left');
  readonly hasPassed = computed(() => {
    const passed = new Set(this.store.passedIds());
    if (passed.size === 0) return false;
    const accepted = new Set(this.store.acceptedCodes().map((c) => c.toUpperCase()));
    const sent = new Set(this.store.sentRequests().map((r) => r.targetCode.toUpperCase()));
    return this.filteredMatches().some(
      (m) => passed.has(m.id) && !accepted.has(m.studentCode) && !sent.has(m.studentCode)
    );
  });

  readonly beacons = computed(() => this.store.beacons().map(toBeaconVm));

  readonly selected = computed(() => {
    const item = this.store.selected();
    return item ? toMatchVm(item) : null;
  });

  initialize(): void {
    this.repository.loadProfileFromServer().subscribe({
      next: () => this.afterProfileLoaded(true),
      // Sin perfil remoto no se sincroniza: evita sobrescribir preferencias reales con valores locales.
      error: () => this.afterProfileLoaded(false),
    });
  }

  private afterProfileLoaded(syncPreferences: boolean): void {
    this.restoreSwipes();
    if (syncPreferences) {
      this.repository.syncProfile().subscribe();
    }
    // Siempre revalida contra el backend: la caché puede tener contactos aún ocultos.
    this.loadMatches(true);
    this.loadMatchOverview();
    this.loadBeacons();
    this.loadPosts();
  }

  loadMatchOverview(): void {
    this.store.overviewError.set(null);
    this.repository.matchOverview().subscribe({
      next: (overview) => {
        if (!overview
          || !Array.isArray(overview.received)
          || !Array.isArray(overview.sent)
          || !Array.isArray(overview.acceptedCodes)) {
          this.store.overviewError.set('El servidor devolvió un estado de solicitudes inválido.');
          return;
        }
        this.store.receivedRequests.set(overview.received);
        this.store.sentRequests.set(overview.sent);
        this.store.acceptedCodes.set(overview.acceptedCodes);
      },
      error: (err: unknown) => {
        this.store.overviewError.set(
          err instanceof Error ? err.message : 'No fue posible cargar tus solicitudes de match.'
        );
      },
    });
  }

  loadMatches(forceRefresh = true, openStudentCode?: string): void {
    this.store.loading.set(true);
    this.store.error.set(null);
    this.repository.matches(forceRefresh).subscribe({
      next: (matches) => {
        this.store.matches.set(matches);
        this.store.loading.set(false);
        if (openStudentCode) {
          const code = openStudentCode.trim().toUpperCase();
          const found = matches.find((item) => item.studentCode.toUpperCase() === code);
          if (found) this.store.selected.set(found);
        }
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
    this.store.beaconActionError.set(null);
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
    if (tab === 'posts' && this.store.posts().length === 0 && !this.store.postsLoading()) {
      this.loadPosts();
    }
  }

  setFilter(filter: DeckFilter): void {
    this.store.deckFilter.set(filter);
  }

  clearFilter(): void {
    this.store.deckFilter.set('ALL');
  }

  swipe(id: string, direction: 'left' | 'right'): void {
    if (direction === 'left') {
      this.store.passedIds.update((list) => (list.includes(id) ? list : [...list, id]));
      this.store.swipeHistory.update((h) => [...h, { id, direction }]);
      this.persistSwipes();
      return;
    }

    const found = this.store.matches().find((m) => m.id === id) ?? null;
    if (!found || this.store.sendingMatchId()) return;

    this.store.sendingMatchId.set(id);
    this.repository.requestMatch(found.studentCode).subscribe({
      next: (res) => {
        this.store.sendingMatchId.set(null);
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
                avatarUrl: res.peer.avatar_url ?? found.avatarUrl,
                avatarColor: res.peer.avatar_color ?? found.avatarColor,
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
        this.store.sendingMatchId.set(null);
        // El servicio ya mostró el error real; la tarjeta permanece en el deck.
      },
    });
  }

  respondToRequest(requestId: string, action: 'ACCEPT' | 'REJECT'): void {
    if (this.store.respondingRequestId()) return;
    this.store.respondingRequestId.set(requestId);
    this.store.overviewError.set(null);
    this.repository.respondToMatch(requestId, action).subscribe({
      next: (res) => {
        this.store.respondingRequestId.set(null);
        this.store.receivedRequests.update((list) => list.filter((r) => r.id !== requestId));
        this.loadMatchOverview();
        if (res.status === 'ACCEPTED') {
          this.loadMatches(true);
          this.feedback.success('Match mutuo confirmado. Ya puedes ver sus canales de contacto en Conexiones.');
        } else {
          this.feedback.info('Solicitud rechazada.');
        }
      },
      error: (err: unknown) => {
        this.store.respondingRequestId.set(null);
        this.store.overviewError.set(
          err instanceof Error ? err.message : 'No fue posible responder la solicitud.'
        );
      },
    });
  }

  /** Solo revierte descartes locales; una solicitud enviada no se puede deshacer sin cancelarla en el servidor. */
  undoLastSwipe(): void {
    const history = this.store.swipeHistory();
    const last = history[history.length - 1];
    if (!last || last.direction !== 'left') return;
    this.store.swipeHistory.set(history.slice(0, -1));
    this.store.passedIds.update((list) => list.filter((x) => x !== last.id));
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
    this.store.preferencesError.set(null);
    this.store.isProfileSheetOpen.set(true);
  }

  closeProfileSheet(): void {
    this.store.isProfileSheetOpen.set(false);
  }

  savePreferences(patch: { skills: string[]; match_intent: MatchIntent; ghost_mode: boolean }): void {
    if (this.store.savingPreferences()) return;
    this.store.savingPreferences.set(true);
    this.store.preferencesError.set(null);
    this.repository.updatePreferences(patch).subscribe({
      next: (ok) => {
        this.store.savingPreferences.set(false);
        if (!ok) {
          this.store.preferencesError.set('El servidor no confirmó tus preferencias. Intenta nuevamente.');
          return;
        }
        this.store.profileVersion.update((v) => v + 1);
        this.store.isProfileSheetOpen.set(false);
        this.loadMatches(true);
      },
      error: (err: unknown) => {
        this.store.savingPreferences.set(false);
        this.store.preferencesError.set(
          err instanceof Error ? err.message : 'No fue posible guardar tus preferencias.'
        );
      },
    });
  }

  openCreateBeacon(): void {
    this.store.beaconActionError.set(null);
    this.store.isCreateBeaconOpen.set(true);
    this.taskService.getUpcomingTasks(15).subscribe({
      next: (res) => {
        if (!res.success || !res.data) {
          this.beaconEvaluations.set([]);
          return;
        }
        const options: BeaconEvaluationOption[] = res.data
          .filter((item: { title?: string; courseName?: string }) => Boolean(item.title && item.courseName))
          .map((item: { id?: string; title: string; courseName: string; startAt?: string; activityType?: string }) => ({
            code: item.id || item.title,
            name: item.title,
            date: item.startAt ?? null,
            courseName: item.courseName,
          }));
        this.beaconEvaluations.set(options);
      },
      error: () => this.beaconEvaluations.set([]),
    });
  }

  closeCreateBeacon(): void {
    this.store.isCreateBeaconOpen.set(false);
  }

  createBeacon(draft: { course_name: string; location_name: string; objective: string; max_collaborators: number; category: BeaconCategory; evaluation_code?: string | null; evaluation_name?: string | null; evaluation_date?: string | null }): void {
    if (this.store.creatingBeacon()) return;
    this.store.creatingBeacon.set(true);
    this.store.beaconActionError.set(null);
    this.repository.createBeacon(draft).subscribe({
      next: (created) => {
        this.store.creatingBeacon.set(false);
        if (!created) {
          this.store.beaconActionError.set('El servidor no confirmó la creación de la mesa.');
          return;
        }
        this.store.beacons.update((list) => [created, ...list]);
        this.store.isCreateBeaconOpen.set(false);
      },
      error: (err: unknown) => {
        this.store.creatingBeacon.set(false);
        this.store.beaconActionError.set(
          err instanceof Error ? err.message : 'No fue posible crear la mesa de estudio.'
        );
      },
    });
  }

  joinBeacon(id: string): void {
    if (this.store.actingBeaconId()) return;
    this.store.actingBeaconId.set(id);
    this.store.beaconActionError.set(null);
    this.repository.joinBeacon(id).subscribe({
      next: (updated) => {
        this.store.actingBeaconId.set(null);
        if (!updated) {
          this.store.beaconActionError.set('El servidor no confirmó tu ingreso a la mesa.');
          return;
        }
        this.store.beacons.update((list) =>
          list.some((b) => b.id === updated.id)
            ? list.map((b) => (b.id === updated.id ? updated : b))
            : [updated, ...list]
        );
      },
      error: (err: unknown) => {
        this.store.actingBeaconId.set(null);
        this.store.beaconActionError.set(
          err instanceof Error ? err.message : 'No fue posible unirse a la mesa.'
        );
      },
    });
  }

  leaveBeacon(id: string): void {
    if (this.store.actingBeaconId()) return;
    this.store.actingBeaconId.set(id);
    this.store.beaconActionError.set(null);
    this.repository.leaveBeacon(id).subscribe({
      next: (updated) => {
        this.store.actingBeaconId.set(null);
        if (!updated) {
          this.store.beaconActionError.set('El servidor no confirmó tu salida de la mesa.');
          return;
        }
        this.store.beacons.update((list) => list.map((b) => (b.id === updated.id ? updated : b)));
      },
      error: (err: unknown) => {
        this.store.actingBeaconId.set(null);
        this.store.beaconActionError.set(
          err instanceof Error ? err.message : 'No fue posible abandonar la mesa.'
        );
      },
    });
  }

  deleteBeacon(id: string): void {
    if (this.store.actingBeaconId()) return;
    this.store.actingBeaconId.set(id);
    this.store.beaconActionError.set(null);
    this.repository.deleteBeacon(id).subscribe({
      next: (ok) => {
        this.store.actingBeaconId.set(null);
        if (!ok) {
          this.store.beaconActionError.set('El servidor no confirmó la cancelación de la mesa.');
          return;
        }
        this.store.beacons.update((list) => list.filter((b) => b.id !== id));
      },
      error: (err: unknown) => {
        this.store.actingBeaconId.set(null);
        this.store.beaconActionError.set(
          err instanceof Error ? err.message : 'No fue posible cancelar la mesa.'
        );
      },
    });
  }

  loadPosts(): void {
    this.store.postsLoading.set(true);
    this.store.postsError.set(null);
    this.store.postActionError.set(null);
    this.repository.posts({
      category: this.store.postCategoryFilter(),
      campus: this.store.postCampusMine() ? this.profile()?.campus ?? null : null,
      authorCode: this.store.postAuthorFilter(),
    }).subscribe({
      next: (posts) => {
        this.store.posts.set(posts);
        this.store.postsLoading.set(false);
      },
      error: (err: unknown) => {
        this.store.postsLoading.set(false);
        this.store.postsError.set(
          err instanceof Error ? err.message : 'No fue posible cargar las publicaciones.'
        );
      },
    });
  }

  setPostCategoryFilter(category: NetworkingPostCategory | null): void {
    this.store.postCategoryFilter.set(category);
    this.loadPosts();
  }

  togglePostCampusFilter(): void {
    if (!this.profile()?.campus) return;
    this.store.postCampusMine.update((value) => !value);
    this.loadPosts();
  }

  openPostsForAuthor(studentCode: string): void {
    this.store.postAuthorFilter.set(studentCode.trim().toUpperCase() || null);
    this.store.postCategoryFilter.set(null);
    this.store.postCampusMine.set(false);
    this.store.activeTab.set('posts');
    this.loadPosts();
  }

  clearPostAuthorFilter(): void {
    this.store.postAuthorFilter.set(null);
    this.loadPosts();
  }

  toggleActAsAgent(): void {
    if (!this.isAdmin()) return;
    this.store.actAsAgent.update((value) => !value);
  }

  createPost(draft: CreateNetworkingPostDraft): void {
    if (this.store.creatingPost()) return;
    this.store.creatingPost.set(true);
    this.store.postActionError.set(null);
    this.repository.createPost(draft, this.store.actAsAgent() && this.isAdmin()).subscribe({
      next: (post) => {
        this.store.creatingPost.set(false);
        this.store.posts.update((list) => [post, ...list.filter((item) => item.id !== post.id)]);
        this.store.postComposerReset.update((value) => value + 1);
      },
      error: (err: unknown) => {
        this.store.creatingPost.set(false);
        this.store.postActionError.set(
          err instanceof Error ? err.message : 'No fue posible crear la publicación.'
        );
      },
    });
  }

  /**
   * Publica con imágenes: sube cada pareja optimizada (queda PENDING), luego crea el
   * post con los media_ids. Solo el 200 del post inserta en el feed y resetea el
   * composer. Si algo falla, se muestra el error real, el borrador se conserva y se
   * limpian las PENDING ya subidas (best-effort); nunca se simula éxito.
   */
  createPostWithMedia(
    draft: CreateNetworkingPostDraft,
    attachments: readonly { originalBlob: Blob; thumbnailBlob: Blob; fileName: string }[],
  ): void {
    if (this.store.creatingPost() || this.store.uploadingPostMedia() || attachments.length === 0) return;
    const asAgent = this.store.actAsAgent() && this.isAdmin();
    this.store.creatingPost.set(true);
    this.store.uploadingPostMedia.set(true);
    this.store.postActionError.set(null);

    const uploadedIds: string[] = [];
    const fail = (err: unknown) => {
      this.store.creatingPost.set(false);
      this.store.uploadingPostMedia.set(false);
      this.store.postActionError.set(
        err instanceof Error ? err.message : 'No fue posible publicar con las imágenes.'
      );
      this.cleanupPendingMedia(uploadedIds);
    };

    from(attachments).pipe(
      concatMap((att) => this.repository.uploadPostMedia(att.originalBlob, att.thumbnailBlob, att.fileName)
        .pipe(tap((uploaded) => uploadedIds.push(uploaded.id)))),
      toArray(),
      catchError((err) => { fail(err); return of(null); }),
    ).subscribe({
      next: (uploaded) => {
        if (!uploaded) return; // ya tratado en fail()
        this.store.uploadingPostMedia.set(false);
        const finalDraft: CreateNetworkingPostDraft = {
          ...draft,
          media_ids: uploaded.map((item) => item.id),
        };
        this.repository.createPost(finalDraft, asAgent).subscribe({
          next: (post) => {
            this.store.creatingPost.set(false);
            this.store.posts.update((list) => [post, ...list.filter((item) => item.id !== post.id)]);
            this.store.postComposerReset.update((value) => value + 1);
          },
          error: fail,
        });
      },
      error: fail,
    });
  }

  private cleanupPendingMedia(mediaIds: readonly string[]): void {
    if (mediaIds.length === 0) return;
    forkJoin(mediaIds.map((id) => this.repository.deletePendingMedia(id)
      .pipe(catchError(() => of(false))))).subscribe();
  }

  togglePostLike(postId: string): void {
    if (this.store.likingPostId()) return;
    this.store.likingPostId.set(postId);
    this.store.postActionError.set(null);
    this.repository.togglePostLike(postId, this.store.actAsAgent() && this.isAdmin()).subscribe({
      next: (updated) => {
        this.store.likingPostId.set(null);
        this.store.posts.update((list) => list.map((post) => (post.id === updated.id ? updated : post)));
      },
      error: (err: unknown) => {
        this.store.likingPostId.set(null);
        this.store.postActionError.set(
          err instanceof Error ? err.message : 'No fue posible actualizar el like.'
        );
      },
    });
  }

  deletePost(postId: string): void {
    if (this.store.deletingPostId()) return;
    this.store.deletingPostId.set(postId);
    this.store.postActionError.set(null);
    this.repository.deletePost(postId).subscribe({
      next: () => {
        this.store.deletingPostId.set(null);
        this.store.posts.update((list) => list.filter((post) => post.id !== postId));
      },
      error: (err: unknown) => {
        this.store.deletingPostId.set(null);
        this.store.postActionError.set(
          err instanceof Error ? err.message : 'No fue posible eliminar la publicación.'
        );
      },
    });
  }

  postConnectionState(studentCode: string): 'ACCEPTED' | 'PENDING' | 'NONE' {
    const code = studentCode.trim().toUpperCase();
    if (this.store.acceptedCodes().some((item) => item.toUpperCase() === code)) return 'ACCEPTED';
    if (this.store.sentRequests().some((item) => item.targetCode.toUpperCase() === code)) return 'PENDING';
    return 'NONE';
  }

  connectFromPost(post: NetworkingPostRow): void {
    const code = post.author_code.trim().toUpperCase();
    const state = this.postConnectionState(code);
    if (state === 'ACCEPTED') {
      this.openConnectionByCode(code);
      return;
    }
    if (state === 'PENDING' || this.store.connectingPostId()) return;

    this.store.connectingPostId.set(post.id);
    this.store.postActionError.set(null);
    this.repository.requestMatch(code).subscribe({
      next: (res) => {
        this.store.connectingPostId.set(null);
        if (res.status === 'ACCEPTED') {
          this.store.acceptedCodes.update((codes) =>
            codes.includes(code) ? codes : [...codes, code]
          );
          this.loadMatches(true, code);
          this.loadMatchOverview();
        } else {
          this.store.sentRequests.update((list) => [res, ...list.filter((item) => item.id !== res.id)]);
          this.feedback.info(`Solicitud enviada a ${post.author_name || code}.`);
        }
      },
      error: (err: unknown) => {
        this.store.connectingPostId.set(null);
        this.store.postActionError.set(
          err instanceof Error ? err.message : 'No fue posible conectar con el autor.'
        );
      },
    });
  }

  /**
   * Abre la ficha pública de un estudiante (recortada por relación en el servidor).
   * El agente oficial no tiene perfil de networking: su ficha se arma localmente,
   * sin llamada de red ni datos inventados más allá de su identidad oficial.
   */
  private lastPublicProfileCode: string | null = null;

  retryPublicProfile(): void {
    if (this.lastPublicProfileCode) {
      this.openPublicProfile(this.lastPublicProfileCode);
    }
  }

  openPublicProfile(studentCode: string): void {
    const code = (studentCode || '').trim().toUpperCase();
    if (!code) return;
    this.lastPublicProfileCode = code;
    if (code === 'UTOPIK_AGENT') {
      this.openAgentProfile();
      return;
    }
    this.store.publicProfile.set(null);
    this.store.publicProfileError.set(null);
    this.store.publicProfileLoading.set(true);
    this.repository.getPublicProfile(code).subscribe({
      next: (profile) => {
        this.store.publicProfile.set(profile);
        this.store.publicProfileLoading.set(false);
      },
      error: (err: unknown) => {
        this.store.publicProfileLoading.set(false);
        this.store.publicProfileError.set(
          err instanceof Error ? err.message : 'No fue posible cargar el perfil.'
        );
      },
    });
  }

  openAgentProfile(): void {
    this.store.publicProfileError.set(null);
    this.store.publicProfileLoading.set(false);
    this.store.publicProfile.set({
      student_code: 'UTOPIK_AGENT',
      full_name: 'Utopik Agent',
      avatar_letter: 'U',
      avatar_color: 'lime',
      bio: 'Asistente oficial de la aplicación. Publica novedades y actualizaciones para todos los estudiantes.',
      relation: 'NONE',
      shared_courses: [],
      shared_window_label: null,
      contact_channels: null,
      stats: null,
    });
  }

  closePublicProfile(): void {
    this.store.publicProfile.set(null);
    this.store.publicProfileError.set(null);
    this.store.publicProfileLoading.set(false);
  }

  /** Envía solicitud desde la ficha; al éxito refresca la relación mostrada. */
  connectFromPublicProfile(): void {
    const profile = this.store.publicProfile();
    if (!profile || profile.relation !== 'NONE') return;
    const code = profile.student_code.trim().toUpperCase();
    this.repository.requestMatch(code).subscribe({
      next: (res) => {
        this.store.sentRequests.update((list) => [res, ...list.filter((item) => item.id !== res.id)]);
        if (res.status === 'ACCEPTED') {
          this.store.acceptedCodes.update((codes) => (codes.includes(code) ? codes : [...codes, code]));
          this.loadMatches(true, code);
        }
        this.loadMatchOverview();
        this.openPublicProfile(code);
      },
      error: () => {
        // El repositorio ya surfaceó el error real; la ficha conserva su estado.
        this.openPublicProfile(code);
      },
    });
  }

  acceptFromPublicProfile(): void {
    this.respondFromPublicProfile('ACCEPT');
  }

  rejectFromPublicProfile(): void {
    this.respondFromPublicProfile('REJECT');
  }

  private respondFromPublicProfile(action: 'ACCEPT' | 'REJECT'): void {
    const profile = this.store.publicProfile();
    if (!profile) return;
    const code = profile.student_code.trim().toUpperCase();
    const request = this.store.receivedRequests()
      .find((item) => item.requesterCode.trim().toUpperCase() === code);
    if (!request) {
      this.store.publicProfileError.set('No se encontró la solicitud recibida de este estudiante.');
      return;
    }
    this.respondToRequest(request.id, action);
    this.openPublicProfile(code);
  }

  viewPostsFromPublicProfile(): void {
    const profile = this.store.publicProfile();
    if (!profile) return;
    this.closePublicProfile();
    this.openPostsForAuthor(profile.student_code);
  }

  private openConnectionByCode(studentCode: string): void {
    const code = studentCode.trim().toUpperCase();
    const found = this.store.matches().find((item) => item.studentCode.toUpperCase() === code);
    if (found) {
      this.store.selected.set(found);
      return;
    }
    this.loadMatches(true, code);
  }

  askAiPrompt(): string {
    const match = this.store.selected();
    if (match) {
      return `¿Cómo puedo organizar una sesión de estudio con ${match.name} para ${match.courseName || 'nuestros cursos en común'}?`;
    }
    const cards = this.deck();
    const courses = Array.from(new Set(cards.flatMap((c) => (c.courseName ? [c.courseName] : [])))).slice(0, 3);
    if (cards.length === 0) {
      return 'No tengo coincidencias disponibles ahora en Study Match. Dame una estrategia para ampliar mi red de estudio y encontrar compañeros de mis cursos.';
    }
    return `Tengo ${cards.length} compañeros compatibles en Study Match${courses.length ? ` y cursos en común como ${courses.join(', ')}` : ''}. Sugiere un plan de sesiones de estudio para esta semana.`;
  }

  private storageKey(): string | null {
    const code = this.repository.profile()?.student_code?.trim().toUpperCase();
    return code ? `${SWIPES_STORAGE_PREFIX}${code}` : null;
  }

  private restoreSwipes(): void {
    try {
      const key = this.storageKey();
      const raw = key ? localStorage.getItem(key) : null;
      if (!raw) return;
      const parsed = JSON.parse(raw) as { passed?: string[] };
      if (Array.isArray(parsed.passed)) this.store.passedIds.set(parsed.passed);
    } catch {}
  }

  private persistSwipes(): void {
    try {
      const key = this.storageKey();
      if (!key) return;
      localStorage.setItem(
        key,
        JSON.stringify({ passed: this.store.passedIds() })
      );
    } catch {}
  }
}
