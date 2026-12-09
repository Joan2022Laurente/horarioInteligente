import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { NetworkingPostCategory, NetworkingPostRow } from '@domain/models/matching';
import { DefaultAvatarComponent } from '../../../../core/components/default-avatar.component';
import { MatrixOrbComponent } from '../../../ai-gateway/ui/components/matrix-orb.component';
import { VerifiedBadgeComponent } from '../../../../core/components/verified-badge.component';
import { InViewDirective } from '../../../../core/directives/in-view.directive';
import { NetworkingFacade } from '../../application/facades/networking.facade';
import { BeaconVm } from '../../application/view-models/match.view-model';
import { NETWORKING_STYLES } from '../networking.styles';
import { PostMediaGalleryComponent } from './post-media-gallery.component';
import { ImageProcessingService, ProcessedImage } from '../../../../core/services/image-processing.service';

interface PendingAttachment {
  key: string;
  fileName: string;
  previewUrl: string;
  status: 'processing' | 'ready' | 'error';
  error?: string;
  processed?: ProcessedImage;
}

const POST_CATEGORIES: readonly { id: NetworkingPostCategory; label: string }[] = [
  { id: 'PROYECTO', label: 'Proyecto' },
  { id: 'IDEA', label: 'Idea' },
  { id: 'AVISO', label: 'Aviso' },
  { id: 'EQUIPO', label: 'Equipo' },
  { id: 'REUNION', label: 'Reunión' },
];

const CATEGORY_LABELS: Record<string, string> = {
  PROYECTO: 'Proyecto',
  IDEA: 'Idea',
  AVISO: 'Aviso',
  EQUIPO: 'Equipo',
  REUNION: 'Reunión',
  ESTUDIO: 'Estudio',
  SOCIAL: 'Social',
  CAFE: 'Café',
};

@Component({
  selector: 'app-networking-feed',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, DefaultAvatarComponent, VerifiedBadgeComponent, InViewDirective, MatrixOrbComponent, PostMediaGalleryComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [NETWORKING_STYLES],
  template: `
    <div class="space-y-5 text-left">
      <!-- Compositor -->
      <section class="bg-[var(--surface-card)] p-4 sm:p-5 space-y-3" style="border-radius: var(--r-card)">
        <div class="flex items-start gap-3">
          <div class="h-10 w-10 circle bg-[var(--surface-subtle)] text-[var(--accent-lime)] font-bold flex items-center justify-center shrink-0 overflow-hidden">
            @if (facade.actAsAgent()) {
              <app-matrix-orb [size]="40" [state]="'idle'" [colorMode]="'monochrome'" />
            } @else if (facade.profile()?.name) {
              <app-default-avatar [name]="facade.profile()!.name" [color]="facade.profile()!.avatarColor" [interactive]="false" />
            } @else {
              <lucide-icon name="user" class="h-5 w-5"></lucide-icon>
            }
          </div>
          <div class="min-w-0 flex-1 space-y-2">
            <textarea
              #composer
              rows="3"
              maxlength="500"
              [value]="draft()"
              (input)="draft.set(composer.value)"
              placeholder="Comparte un proyecto, una idea, un aviso o convoca un equipo…"
              class="net-input w-full resize-none bg-[var(--surface-input)] px-3 py-2.5 text-xs text-[var(--foreground)] outline-none"
              style="border-radius: var(--r-control-md)"
            ></textarea>

            @if (attachments().length > 0) {
              <div class="flex flex-wrap gap-2" aria-label="Imágenes adjuntas">
                @for (att of attachments(); track att.key) {
                  <div class="w-20 space-y-1">
                    <div class="relative h-16 w-16 overflow-hidden bg-[var(--surface-subtle)]" style="border-radius: var(--r-control-sm)">
                      <img [src]="att.previewUrl" [alt]="att.fileName" class="h-full w-full object-cover" />
                      <button
                        type="button"
                        (click)="removeAttachment(att.key)"
                        class="absolute right-0.5 top-0.5 inline-flex h-5 w-5 items-center justify-center bg-[var(--surface-card)] text-[var(--foreground)] cursor-pointer border border-[var(--border-subtle)]"
                        style="border-radius: var(--r-badge)"
                        [attr.aria-label]="'Quitar ' + att.fileName">
                        <lucide-icon name="x" class="h-3 w-3 pointer-events-none"></lucide-icon>
                      </button>
                    </div>
                    @switch (att.status) {
                      @case ('processing') {
                        <p class="text-[10px] leading-tight text-[var(--text-muted)]">Optimizando…</p>
                      }
                      @case ('error') {
                        <p class="text-[10px] leading-tight text-[var(--accent-rose)]">{{ att.error || 'No se pudo procesar' }}</p>
                      }
                      @default {
                        <p class="text-[10px] leading-tight tabular-nums text-[var(--text-muted)]">{{ optimizedSizeLabel(att) }}</p>
                      }
                    }
                  </div>
                }
              </div>
            }

            <input
              #imageInput
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              class="hidden"
              aria-label="Seleccionar imágenes para adjuntar"
              (change)="onFilesSelected($event)" />
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                (click)="imageInput.click()"
                [disabled]="attachments().length >= maxAttachments || facade.creatingPost() || facade.uploadingPostMedia()"
                class="net-btn px-3 py-2 bg-[var(--surface-subtle)] text-[var(--foreground)] text-[11px] font-semibold border-none cursor-pointer inline-flex items-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                style="border-radius: var(--r-badge)"
                aria-label="Adjuntar imágenes">
                <lucide-icon name="image" class="h-4 w-4 text-[var(--accent-lime)]"></lucide-icon>
                <span>Imágenes {{ attachments().length }}/{{ maxAttachments }}</span>
              </button>
              <select
                #categorySelect
                [value]="category()"
                (change)="category.set(asCategory(categorySelect.value))"
                aria-label="Categoría de la publicación"
                class="net-input bg-[var(--surface-subtle)] border-none px-3 py-2 text-[11px] font-semibold text-[var(--foreground)] outline-none"
                style="border-radius: var(--r-badge)"
              >
                @for (option of postCategories; track option.id) {
                  <option [value]="option.id">{{ option.label }}</option>
                }
              </select>

              @if (!facade.actAsAgent() && myBeacons().length > 0) {
                <select
                  #beaconSelect
                  [value]="selectedBeaconId() ?? ''"
                  (change)="selectedBeaconId.set(beaconSelect.value || null)"
                  aria-label="Adjuntar una reunión"
                  class="net-input min-w-0 bg-[var(--surface-subtle)] border-none px-3 py-2 text-[11px] font-semibold text-[var(--foreground)] outline-none"
                  style="border-radius: var(--r-badge)"
                >
                  <option value="">Sin reunión adjunta</option>
                  @for (beacon of myBeacons(); track beacon.id) {
                    <option [value]="beacon.id">{{ beacon.courseName }} · {{ beacon.locationName }}</option>
                  }
                </select>
              }

              @if (facade.isAdmin()) {
                <button
                  type="button"
                  (click)="toggleAgentMode()"
                  [attr.aria-pressed]="facade.actAsAgent()"
                  class="net-btn px-3 py-2 text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1.5 transition-colors"
                  style="border-radius: var(--r-badge)"
                  [ngClass]="facade.actAsAgent()
                    ? 'bg-[var(--accent-lime)]/15 text-[var(--accent-lime)]'
                    : 'bg-[var(--surface-subtle)] text-[var(--text-muted)] hover:text-[var(--foreground)]'"
                >
                  <lucide-icon name="bot" class="h-3.5 w-3.5"></lucide-icon>
                  <span>{{ facade.actAsAgent() ? 'Utopik Agent activo' : 'Publicar como Utopik Agent' }}</span>
                </button>
              }

              <span class="ml-auto text-[10px] tabular-nums text-[var(--text-muted)]">{{ draft().length }}/500</span>
              <button
                type="button"
                [disabled]="!canPublish()"
                (click)="submit()"
                class="net-btn px-4 py-2 bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] text-[var(--bg-main)] text-xs font-bold border-none cursor-pointer inline-flex items-center gap-1.5 shadow-none active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed"
                style="border-radius: var(--r-button)"
              >
                @if (facade.uploadingPostMedia() || facade.creatingPost()) {
                  <lucide-icon name="loader-circle" class="h-3.5 w-3.5 animate-spin"></lucide-icon>
                } @else {
                  <lucide-icon name="send" class="h-3.5 w-3.5"></lucide-icon>
                }
                <span>{{ facade.uploadingPostMedia() ? 'Subiendo imágenes…' : facade.creatingPost() ? 'Publicando…' : 'Publicar' }}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      @if (facade.postActionError()) {
        <p class="text-xs text-[var(--accent-rose)] leading-relaxed">{{ facade.postActionError() }}</p>
      }

      <!-- Feed -->
      @if (facade.postsLoading()) {
        <div class="space-y-3">
          @for (item of [1, 2]; track item) {
            <div class="h-32 bg-[var(--surface-card)] animate-pulse" style="border-radius: var(--r-card)"></div>
          }
        </div>
      } @else if (facade.postsError()) {
        <div class="bg-[var(--surface-card)] p-6 text-center space-y-3" style="border-radius: var(--r-card)">
          <p class="text-xs text-[var(--text-muted)]">{{ facade.postsError() }}</p>
          <button
            type="button"
            (click)="facade.loadPosts()"
            class="net-btn px-4 py-2 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-xs font-semibold border-none cursor-pointer inline-flex items-center gap-1.5 shadow-none active:scale-[0.97]"
            style="border-radius: var(--r-button)"
          >
            <lucide-icon name="refresh-cw" class="h-3.5 w-3.5"></lucide-icon>
            <span>Reintentar</span>
          </button>
        </div>
      } @else if (facade.posts().length === 0) {
        <div class="bg-[var(--surface-card)] p-8 text-center space-y-2" style="border-radius: var(--r-card)">
          <lucide-icon name="message-square" class="h-6 w-6 mx-auto text-[var(--accent-lime)]"></lucide-icon>
          <p class="text-sm font-bold text-[var(--foreground)]">Sin publicaciones con estos filtros</p>
          <p class="text-xs text-[var(--text-muted)]">Publica la primera o limpia los filtros de comunidad.</p>
        </div>
      } @else {
        <div class="space-y-4">
          @for (post of rootPosts(); track post.id) {
            <article class="bg-[var(--surface-card)] p-4 sm:p-5 space-y-3" style="border-radius: var(--r-card)">
              <header class="flex items-start gap-3">
                <button
                  type="button"
                  (click)="openAuthorProfile(post)"
                  [attr.aria-label]="'Ver perfil de ' + (post.author_name || post.author_code)"
                  class="cursor-pointer border-none p-0 shrink-0"
                >
                <div appInView #postAvatarView="appInView" class="h-10 w-10 circle bg-[var(--surface-subtle)] text-[var(--accent-lime)] font-bold flex items-center justify-center shrink-0 overflow-hidden">
                  @if (post.is_official_agent) {
                    <app-matrix-orb [size]="40" [state]="'idle'" [colorMode]="'monochrome'" />
                  } @else if (post.avatar_url) {
                    <img [src]="post.avatar_url" [alt]="post.author_name || post.author_code" class="w-full h-full object-cover" />
                  } @else {
                    <app-default-avatar
                      [name]="post.author_name || post.author_code"
                      [color]="post.avatar_color ?? null"
                      [followPointer]="false"
                      [active]="postAvatarView.visible()"
                    />
                  }
                </div>
                </button>
                <div class="min-w-0 flex-1">
                  <p class="flex items-center gap-1.5 text-sm font-bold text-[var(--foreground)] min-w-0">
                    <button
                      type="button"
                      (click)="openAuthorProfile(post)"
                      class="truncate cursor-pointer border-none bg-transparent p-0 text-left font-bold text-[var(--foreground)] hover:underline"
                      [attr.aria-label]="'Ver perfil de ' + (post.author_name || post.author_code)"
                    >{{ post.author_name || post.author_code }}</button>
                    @if (post.is_official_agent) {
                      <app-verified-badge size="xs" label="Agente oficial" tooltip="Utopik Agent, asistente oficial de la aplicación" />
                    } @else if (post.is_verified) {
                      <app-verified-badge size="xs" />
                    }
                  </p>
                  @if (post.is_official_agent) {
                    <p class="text-[11px] text-[var(--text-muted)] truncate">Actualizaciones oficiales de la aplicación</p>
                  } @else {
                    <p class="text-[11px] text-[var(--text-muted)] truncate">
                      {{ post.author_career || 'Carrera no registrada' }}
                      @if (post.author_cycle) { · Ciclo {{ post.author_cycle }} }
                      @if (post.author_campus) { · {{ post.author_campus }} }
                    </p>
                  }
                </div>
                <span class="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide bg-[var(--surface-subtle)] text-[var(--text-muted)] shrink-0" style="border-radius: var(--r-badge)">
                  {{ categoryLabel(post.category) }}
                </span>
              </header>

              @if (post.content) {
                <p class="text-[13px] leading-relaxed text-[var(--foreground)] whitespace-pre-line break-words">{{ post.content }}</p>
              }

              @if (post.media.length) {
                <app-post-media-gallery [media]="post.media" [authorName]="post.author_name || post.author_code" />
              }

              @if (post.course_name) {
                <p class="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold bg-[var(--surface-subtle)] text-[var(--text-muted)]" style="border-radius: var(--r-badge)">
                  <lucide-icon name="book-open" class="h-3 w-3 text-[var(--accent-lime)]"></lucide-icon>
                  <span>{{ post.course_name }}</span>
                </p>
              }

              @if (post.beacon_id) {
                <div class="bg-[var(--surface-subtle)] p-3.5 space-y-2" style="border-radius: var(--r-control-md)">
                  <div class="flex items-center justify-between gap-2">
                    <p class="text-xs font-bold text-[var(--foreground)] truncate">{{ post.beacon_title || 'Reunión vinculada' }}</p>
                    <span class="text-[10px] font-bold uppercase text-[var(--accent-lime)] shrink-0">{{ categoryLabel(post.beacon_category) }}</span>
                  </div>
                  <p class="text-[11px] text-[var(--text-muted)] flex items-center gap-1.5">
                    <lucide-icon name="map-pin" class="h-3 w-3 shrink-0"></lucide-icon>
                    <span class="truncate">{{ post.beacon_location || 'Ubicación no registrada' }}</span>
                  </p>
                  <div class="flex flex-wrap items-center gap-2 pt-1">
                    @if (canJoinBeacon(post)) {
                      <button
                        type="button"
                        [disabled]="facade.actingBeaconId() !== null"
                        (click)="facade.joinBeacon(post.beacon_id!)"
                        class="net-btn px-3 py-1.5 bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] text-[var(--bg-main)] text-[11px] font-bold border-none cursor-pointer shadow-none active:scale-[0.97] disabled:opacity-40"
                        style="border-radius: var(--r-button)"
                      >
                        Unirme
                      </button>
                    }
                    <button
                      type="button"
                      (click)="facade.setTab('beacons')"
                      class="net-btn px-3 py-1.5 bg-[var(--surface-card)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-[11px] font-semibold cursor-pointer shadow-none active:scale-[0.97]"
                      style="border-radius: var(--r-button)"
                    >
                      Ver reunión
                    </button>
                  </div>
                </div>
              }

              <footer class="flex flex-wrap items-center gap-2 pt-2">
                <button
                  type="button"
                  [disabled]="facade.likingPostId() === post.id"
                  (click)="facade.togglePostLike(post.id)"
                  [attr.aria-pressed]="isLiked(post)"
                  class="net-btn px-3 py-1.5 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[11px] font-semibold border-none cursor-pointer inline-flex items-center gap-1.5 shadow-none active:scale-[0.97] disabled:opacity-40"
                  style="border-radius: var(--r-badge)"
                  [class.text-[var(--accent-lime)]]="isLiked(post)"
                >
                  <lucide-icon name="heart" class="h-3.5 w-3.5"></lucide-icon>
                  <span class="tabular-nums">{{ post.like_count }}</span>
                </button>

                @if (!post.is_official_agent && post.author_code !== facade.myStudentCode()) {
                  @switch (facade.postConnectionState(post.author_code)) {
                    @case ('PENDING') {
                      <span class="px-3 py-1.5 text-[11px] font-semibold bg-[var(--surface-subtle)] text-[var(--text-muted)]" style="border-radius: var(--r-badge)">Pendiente</span>
                    }
                    @case ('ACCEPTED') {
                      <button
                        type="button"
                        (click)="facade.connectFromPost(post)"
                        class="net-btn px-3 py-1.5 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-[11px] font-semibold border-none cursor-pointer inline-flex items-center gap-1.5 shadow-none active:scale-[0.97]"
                        style="border-radius: var(--r-badge)"
                      >
                        <lucide-icon name="message-square" class="h-3.5 w-3.5 text-[var(--accent-lime)]"></lucide-icon>
                        Ver contacto
                      </button>
                    }
                    @default {
                      <button
                        type="button"
                        [disabled]="facade.connectingPostId() !== null"
                        (click)="facade.connectFromPost(post)"
                        class="net-btn px-3 py-1.5 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-[11px] font-semibold border-none cursor-pointer inline-flex items-center gap-1.5 shadow-none active:scale-[0.97] disabled:opacity-40"
                        style="border-radius: var(--r-badge)"
                      >
                        @if (facade.connectingPostId() === post.id) {
                          <lucide-icon name="loader-circle" class="h-3.5 w-3.5 animate-spin"></lucide-icon>
                        } @else {
                          <lucide-icon name="user-plus" class="h-3.5 w-3.5"></lucide-icon>
                        }
                        Conectar
                      </button>
                    }
                  }
                }

                @if (!post.parent_post_id) {
                  <button
                    type="button"
                    (click)="startReply(post)"
                    class="net-btn px-3 py-1.5 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-[11px] font-semibold border-none cursor-pointer inline-flex items-center gap-1.5 shadow-none active:scale-[0.97]"
                    style="border-radius: var(--r-badge)"
                  >
                    <lucide-icon name="reply" class="h-3.5 w-3.5"></lucide-icon>
                    Responder
                  </button>
                }

                @if (post.can_delete) {
                  <button
                    type="button"
                    [disabled]="facade.deletingPostId() === post.id"
                    (click)="facade.deletePost(post.id)"
                    class="net-btn ml-auto px-3 py-1.5 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--accent-rose)] text-[11px] font-semibold border-none cursor-pointer inline-flex items-center gap-1.5 shadow-none active:scale-[0.97] disabled:opacity-40"
                    style="border-radius: var(--r-badge)"
                  >
                    <lucide-icon name="trash-2" class="h-3.5 w-3.5"></lucide-icon>
                    Eliminar
                  </button>
                }
              </footer>

              @if (repliesFor(post.id).length) {
                <div class="space-y-2 pt-2">
                  @for (reply of repliesFor(post.id); track reply.id) {
                    <div class="ml-4 sm:ml-6 bg-[var(--surface-subtle)] p-3 space-y-2" style="border-radius: var(--r-control-md)">
                      <div class="flex items-center gap-2 min-w-0">
                        <div class="h-6 w-6 circle bg-[var(--surface-card)] text-[var(--accent-lime)] text-[9px] font-bold flex items-center justify-center shrink-0 overflow-hidden">
                          @if (reply.is_official_agent) {
                            <app-matrix-orb [size]="24" [state]="'idle'" [colorMode]="'monochrome'" />
                          } @else if (reply.avatar_url) {
                            <img [src]="reply.avatar_url" [alt]="reply.author_name || reply.author_code" class="w-full h-full object-cover" />
                          } @else {
                            <app-default-avatar
                              [name]="reply.author_name || reply.author_code"
                              [color]="reply.avatar_color ?? null"
                              [interactive]="false" />
                          }
                        </div>
                        <p class="flex items-center gap-1 text-[11px] font-bold text-[var(--foreground)] min-w-0">
                          <span class="truncate">{{ reply.author_name || reply.author_code }}</span>
                          @if (reply.is_official_agent) {
                            <app-verified-badge size="xs" label="Agente oficial" tooltip="Utopik Agent, asistente oficial de la aplicación" />
                          } @else if (reply.is_verified) {
                            <app-verified-badge size="xs" />
                          }
                        </p>
                      </div>
                      <p class="text-[12px] leading-relaxed text-[var(--foreground)] whitespace-pre-line break-words">{{ reply.content }}</p>
                      <div class="flex items-center gap-2">
                        <button
                          type="button"
                          [disabled]="facade.likingPostId() === reply.id"
                          (click)="facade.togglePostLike(reply.id)"
                          [attr.aria-pressed]="isLiked(reply)"
                          class="net-btn px-2.5 py-1 bg-[var(--surface-card)] hover:bg-[var(--surface-card-hover)] text-[10px] font-semibold border-none cursor-pointer inline-flex items-center gap-1 shadow-none active:scale-[0.97] disabled:opacity-40"
                          style="border-radius: var(--r-badge)"
                          [class.text-[var(--accent-lime)]]="isLiked(reply)"
                        >
                          <lucide-icon name="heart" class="h-3 w-3"></lucide-icon>
                          <span class="tabular-nums">{{ reply.like_count }}</span>
                        </button>
                        @if (reply.can_delete) {
                          <button
                            type="button"
                            [disabled]="facade.deletingPostId() === reply.id"
                            (click)="facade.deletePost(reply.id)"
                            class="net-btn px-2.5 py-1 bg-[var(--surface-card)] hover:bg-[var(--surface-card-hover)] text-[var(--accent-rose)] text-[10px] font-semibold border-none cursor-pointer inline-flex items-center gap-1 shadow-none active:scale-[0.97] disabled:opacity-40"
                            style="border-radius: var(--r-badge)"
                          >
                            <lucide-icon name="trash-2" class="h-3 w-3"></lucide-icon>
                            Eliminar
                          </button>
                        }
                      </div>
                    </div>
                  }
                </div>
              }

              @if (replyingTo() === post.id) {
                <div class="pt-2 space-y-2">
                  <textarea
                    #replyInput
                    rows="2"
                    maxlength="500"
                    [value]="replyDraft()"
                    (input)="replyDraft.set(replyInput.value)"
                    [placeholder]="'Responder a ' + (post.author_name || post.author_code)"
                    class="net-input w-full resize-none bg-[var(--surface-input)] px-3 py-2 text-xs text-[var(--foreground)] outline-none"
                    style="border-radius: var(--r-control-md)"
                  ></textarea>
                  <div class="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      (click)="cancelReply()"
                      class="net-btn px-3 py-1.5 bg-[var(--surface-subtle)] text-[var(--text-muted)] text-[11px] font-semibold cursor-pointer"
                      style="border-radius: var(--r-badge)"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      [disabled]="facade.creatingPost() || !replyDraft().trim()"
                      (click)="submitReply()"
                      class="net-btn px-3 py-1.5 bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] text-[var(--bg-main)] text-[11px] font-bold cursor-pointer disabled:opacity-40"
                      style="border-radius: var(--r-badge)"
                    >
                      {{ facade.creatingPost() ? 'Respondiendo…' : 'Responder' }}
                    </button>
                  </div>
                </div>
              }
            </article>
          }
        </div>
      }
    </div>
  `,
})
export class NetworkingFeedComponent {
  readonly facade = inject(NetworkingFacade);
  private readonly imageProcessing = inject(ImageProcessingService);
  readonly postCategories = POST_CATEGORIES;
  readonly maxAttachments = 4;

  readonly draft = signal('');
  readonly category = signal<NetworkingPostCategory>('PROYECTO');
  readonly selectedBeaconId = signal<string | null>(null);
  readonly replyingTo = signal<string | null>(null);
  readonly replyDraft = signal('');
  readonly attachments = signal<PendingAttachment[]>([]);
  readonly myBeacons = computed(() =>
    this.facade.beacons().filter((beacon) =>
      beacon.isHost && beacon.status !== 'CANCELLED' && beacon.status !== 'EXPIRED'
    )
  );
  readonly rootPosts = computed(() => {
    const posts = this.facade.posts();
    const ids = new Set(posts.map((post) => post.id));
    return posts.filter((post) => !post.parent_post_id || !ids.has(post.parent_post_id));
  });
  private readonly repliesByParent = computed(() => {
    const map = new Map<string, NetworkingPostRow[]>();
    for (const post of this.facade.posts()) {
      if (!post.parent_post_id) continue;
      const list = map.get(post.parent_post_id) ?? [];
      list.push(post);
      map.set(post.parent_post_id, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''));
    }
    return map;
  });

  private lastComposerReset = 0;

  constructor() {
    effect(() => {
      const tick = this.facade.postComposerReset();
      // Guard por valor: sin esto, clearAttachments() (que lee attachments()) dentro
      // del efecto re-dispara el ciclo al escribir la misma señal.
      if (tick > 0 && tick !== this.lastComposerReset) {
        this.lastComposerReset = tick;
        this.draft.set('');
        this.selectedBeaconId.set(null);
        this.replyDraft.set('');
        this.replyingTo.set(null);
        this.clearAttachments();
      }
    }, { allowSignalWrites: true });
  }

  asCategory(value: string): NetworkingPostCategory {
    return (POST_CATEGORIES.find((option) => option.id === value)?.id ?? 'PROYECTO');
  }

  categoryLabel(category: string | null | undefined): string {
    if (!category) return '';
    return CATEGORY_LABELS[category.toUpperCase()] ?? category;
  }

  async onFilesSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    const room = this.maxAttachments - this.attachments().length;
    if (room <= 0 || files.length === 0) return;

    for (const file of files.slice(0, room)) {
      const key = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const att: PendingAttachment = {
        key,
        fileName: file.name,
        previewUrl: URL.createObjectURL(file),
        status: 'processing',
      };
      this.attachments.update((list) => [...list, att]);
      try {
        const processed = await this.imageProcessing.processImage(file, {
          maxOriginalPx: 1600,
          originalQuality: 0.82,
          maxThumbnailPx: 480,
          thumbnailQuality: 0.72,
          maxSourceBytes: 15 * 1024 * 1024,
        });
        this.attachments.update((list) =>
          list.map((item) => (item.key === key ? { ...item, status: 'ready' as const, processed } : item)));
      } catch (err) {
        this.attachments.update((list) =>
          list.map((item) => (item.key === key
            ? { ...item, status: 'error' as const, error: err instanceof Error ? err.message : 'No se pudo procesar la imagen.' }
            : item)));
      }
    }
  }

  removeAttachment(key: string): void {
    const att = this.attachments().find((item) => item.key === key);
    if (att) URL.revokeObjectURL(att.previewUrl);
    this.attachments.update((list) => list.filter((item) => item.key !== key));
  }

  clearAttachments(): void {
    for (const att of this.attachments()) {
      URL.revokeObjectURL(att.previewUrl);
    }
    this.attachments.set([]);
  }

  optimizedSizeLabel(att: PendingAttachment): string {
    const bytes = att.processed?.originalSizeBytes ?? 0;
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  canPublish(): boolean {
    if (this.facade.creatingPost() || this.facade.uploadingPostMedia()) return false;
    const atts = this.attachments();
    if (atts.some((att) => att.status !== 'ready')) return false;
    return this.draft().trim().length > 0 || atts.length > 0;
  }

  submit(): void {
    if (!this.canPublish()) return;
    const content = this.draft().trim();
    const beacon = this.beaconFor(this.selectedBeaconId());
    const draft = {
      category: this.category(),
      content,
      course_name: beacon?.courseName ?? null,
      beacon_id: this.selectedBeaconId(),
    };
    const ready = this.attachments()
      .filter((att) => att.status === 'ready' && att.processed)
      .map((att) => ({
        originalBlob: att.processed!.originalBlob,
        thumbnailBlob: att.processed!.thumbnailBlob,
        fileName: att.fileName,
      }));
    if (ready.length > 0) {
      this.facade.createPostWithMedia(draft, ready);
    } else {
      this.facade.createPost(draft);
    }
  }

  private beaconFor(id: string | null | undefined): BeaconVm | undefined {
    if (!id) return undefined;
    return this.facade.beacons().find((beacon) => beacon.id === id);
  }

  openAuthorProfile(post: NetworkingPostRow): void {
    if (post.is_official_agent) {
      this.facade.openAgentProfile();
      return;
    }
    this.facade.openPublicProfile(post.author_code);
  }

  repliesFor(postId: string): readonly NetworkingPostRow[] {
    return this.repliesByParent().get(postId) ?? [];
  }

  isLiked(post: NetworkingPostRow): boolean {
    return post.liked_by_me || (this.facade.actAsAgent() && post.liked_by_agent);
  }

  toggleAgentMode(): void {
    this.facade.toggleActAsAgent();
    this.selectedBeaconId.set(null);
  }

  startReply(post: NetworkingPostRow): void {
    this.replyingTo.set(post.id);
    this.replyDraft.set('');
  }

  cancelReply(): void {
    this.replyingTo.set(null);
    this.replyDraft.set('');
  }

  submitReply(): void {
    const parentId = this.replyingTo();
    const content = this.replyDraft().trim();
    if (!parentId || !content || this.facade.creatingPost()) return;
    this.facade.createPost({ content, parent_post_id: parentId });
  }

  canJoinBeacon(post: NetworkingPostRow): boolean {
    if (!post.beacon_id || post.beacon_status !== 'ACTIVE') return false;
    const beacon = this.beaconFor(post.beacon_id);
    if (!beacon) return true;
    return !beacon.isHost && !beacon.isMember && !beacon.isFull;
  }
}
