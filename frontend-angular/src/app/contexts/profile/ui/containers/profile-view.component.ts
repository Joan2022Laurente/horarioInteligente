import { ChangeDetectionStrategy, Component, HostListener, inject, OnInit } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { PROFILE_PROVIDERS } from '../../profile.providers';
import { ProfileFacade } from '../../application/facades/profile.facade';
import { AdminOpenRouterKeysCardComponent } from '../components/admin-openrouter-keys-card.component';
import { AvatarUploadComponent } from '../components/avatar-upload.component';
import { ContactFormComponent } from '../components/contact-form.component';
import { McpLinkCardComponent } from '../components/mcp-link-card.component';
import { SessionCardComponent } from '../components/session-card.component';
import { PROFILE_STYLES } from '../profile.styles';

@Component({
  selector: 'app-profile-view',
  standalone: true,
  imports: [
    LucideAngularModule,
    AvatarUploadComponent,
    ContactFormComponent,
    SessionCardComponent,
    McpLinkCardComponent,
    AdminOpenRouterKeysCardComponent,
  ],
  providers: PROFILE_PROVIDERS,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [PROFILE_STYLES],
  template: `
    <div class="mx-auto w-full max-w-5xl px-3 sm:px-6 py-4 sm:py-8 space-y-6 text-[var(--foreground)] font-sans text-left">
      @if (facade.loading()) {
        <div class="profile-card p-6 sm:p-8 space-y-5" aria-busy="true" aria-label="Cargando perfil">
          <div class="flex items-center gap-5">
            <div class="h-20 w-20 circle bg-[var(--surface-subtle)] animate-pulse shrink-0"></div>
            <div class="space-y-2.5 flex-1">
              <div class="h-5 w-48 bg-[var(--surface-subtle)] animate-pulse" style="border-radius: var(--r-control-xs)"></div>
              <div class="h-3.5 w-36 bg-[var(--surface-subtle)] animate-pulse" style="border-radius: var(--r-control-xs)"></div>
            </div>
          </div>
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
            @for (i of [1, 2, 3, 4]; track i) {
              <div class="h-16 bg-[var(--surface-input)] border border-[var(--border-subtle)] animate-pulse" style="border-radius: var(--r-control-md)"></div>
            }
          </div>
        </div>
      } @else if (facade.loadError()) {
        <div class="profile-card p-6 sm:p-10 text-center space-y-4 max-w-lg mx-auto">
          <div
            class="h-11 w-11 mx-auto bg-[var(--accent-rose)]/10 border border-[var(--accent-rose)]/25 flex items-center justify-center text-[var(--accent-rose)]"
            style="border-radius: var(--r-control-lg)"
          >
            <lucide-icon name="info" class="h-5 w-5"></lucide-icon>
          </div>
          <div class="space-y-1.5">
            <h2 class="text-base font-bold tracking-tight text-[var(--foreground)]">
              {{ facade.sessionExpired() ? 'Sesión institucional expirada' : 'No se pudo cargar tu perfil' }}
            </h2>
            <p class="text-xs text-[var(--text-muted)] leading-relaxed">{{ facade.loadError() }}</p>
          </div>
          <div class="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              (click)="facade.initialize()"
              class="btn-outline-action px-4 py-2 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
            >
              <lucide-icon name="refresh-cw" class="h-3.5 w-3.5"></lucide-icon>
              <span>Reintentar</span>
            </button>
            @if (facade.sessionExpired()) {
              <button
                type="button"
                (click)="facade.logout()"
                class="btn-primary-action px-4 py-2 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
              >
                <lucide-icon name="log-out" class="h-3.5 w-3.5"></lucide-icon>
                <span>Cerrar sesión y reingresar</span>
              </button>
            }
          </div>
        </div>
      } @else {
        @if (facade.profile(); as profile) {
        <header class="stagger-1 space-y-6 pb-2">
          <div class="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-6">
            <app-profile-avatar-upload [avatarUrl]="profile.avatarUrl" [initials]="initials(profile.fullName)"
                                       [uploading]="facade.uploadingAvatar()" (fileSelected)="facade.uploadAvatar($event)" />
            <div class="min-w-0 flex-1 space-y-2">
              <div class="flex flex-wrap items-center gap-2.5">
                <span class="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--accent-lime)]">
                  Cuenta UTP
                </span>
                <span class="text-white/20">·</span>
                <span class="text-[11px] font-medium text-[var(--text-muted)]">
                  Verificado institucionalmente
                </span>
              </div>
              <h1 class="text-2xl font-extrabold leading-tight tracking-[-0.03em] sm:text-3xl break-words">
                {{ profile.fullName || '—' }}
              </h1>
              <p class="text-[var(--text-muted)] text-sm break-all font-mono">{{ profile.email || '—' }}</p>
            </div>
          </div>

          <dl class="profile-card p-5 sm:p-6 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            <div>
              <dt class="text-[var(--text-muted)] text-[11px] font-semibold uppercase tracking-wider">Código</dt>
              <dd class="mt-1 text-sm font-bold font-mono text-[var(--accent-lime)]">{{ profile.studentCode.value }}</dd>
            </div>
            <div>
              <dt class="text-[var(--text-muted)] text-[11px] font-semibold uppercase tracking-wider">Ciclo actual</dt>
              <dd class="mt-1 text-sm font-semibold">{{ profile.currentCycle !== null ? 'Ciclo ' + profile.currentCycle : '—' }}</dd>
            </div>
            <div class="col-span-2 lg:col-span-1">
              <dt class="text-[var(--text-muted)] text-[11px] font-semibold uppercase tracking-wider">Carrera</dt>
              <dd class="mt-1 text-sm font-semibold truncate" [title]="profile.career || 'Pregrado UTP'">{{ profile.career || 'Pregrado UTP' }}</dd>
            </div>
            <div class="col-span-2 lg:col-span-1">
              <dt class="text-[var(--text-muted)] text-[11px] font-semibold uppercase tracking-wider">Campus</dt>
              <dd class="mt-1 text-sm font-semibold truncate" [title]="profile.campus || 'Sede UTP'">{{ profile.campus || 'Sede UTP' }}</dd>
            </div>
          </dl>
        </header>

        <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
          <section class="profile-card stagger-2 p-6 sm:p-8 min-w-0">
            <div class="space-y-1">
              <div class="studio-panel-head pb-3 mb-2 border-b border-[var(--border-subtle)]">
                <h2 class="inline-flex items-center gap-2 text-base sm:text-lg font-bold tracking-tight text-[var(--utopik-platinum)]">
                  <span class="studio-dot"></span>
                  <span>Contacto y comercio en el campus</span>
                </h2>
                <span class="studio-meta">Marketplace</span>
              </div>
              <p class="text-[var(--text-muted)] text-sm leading-relaxed">
                Configura tu WhatsApp y punto de entrega para recibir mensajes desde el Marketplace.
              </p>
            </div>
            <app-profile-contact-form
              [phone]="facade.phone()"
              [socialLink]="facade.socialLink()"
              [campusLocation]="facade.campusLocation()"
              [bio]="facade.bio()"
              [phoneError]="facade.phoneError()"
              [socialError]="facade.socialError()"
              [saving]="facade.saving()"
              [saveSuccess]="facade.saveSuccess()"
              [error]="facade.error()"
              (phoneChange)="facade.setPhone($event)"
              (socialChange)="facade.setSocialLink($event)"
              (campusChange)="facade.setCampusLocation($event)"
              (bioChange)="facade.setBio($event)"
              (save)="onSave($event)"
            />
          </section>

          <aside class="stagger-3 space-y-5 lg:sticky lg:top-6 min-w-0">
            <div class="profile-card p-6 space-y-4">
              <div class="flex items-center justify-between gap-2">
                <div class="profile-avatar h-12 w-12 text-base font-bold select-none">
                  @if (profile.avatarUrl) {
                    <img [src]="profile.avatarUrl" alt="Avatar" class="w-full h-full object-cover">
                  } @else {
                    <span>{{ initials(profile.fullName) }}</span>
                  }
                </div>
                <span class="rounded-[var(--r-badge)] bg-[var(--surface-subtle)] border border-[var(--border-subtle)] px-2.5 py-1 text-[10px] font-mono font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Vista previa
                </span>
              </div>
              <div>
                <h3 class="text-[15px] font-bold leading-snug tracking-tight break-words">{{ profile.fullName || 'Estudiante UTP' }}</h3>
                <p class="text-[var(--text-muted)] mt-0.5 text-xs">
                  {{ profile.career || 'Pregrado' }} @if (profile.currentCycle !== null) { · Ciclo {{ profile.currentCycle }} }
                </p>
                <p class="mt-3 text-sm leading-relaxed break-words" [class.text-[var(--text-muted)]]="!facade.bio()">
                  {{ facade.bio() || 'Aún no agregaste una presentación personal.' }}
                </p>
              </div>
              <dl class="space-y-2 text-xs border-t border-[var(--border-subtle)] pt-4 m-0">
                <div class="flex items-baseline justify-between gap-3">
                  <dt class="text-[var(--text-muted)] shrink-0">Entrega</dt>
                  <dd class="min-w-0 truncate text-right" [class.text-[var(--text-muted)]]="!facade.campusLocation()">
                    {{ facade.campusLocation() || 'Sin definir' }}
                  </dd>
                </div>
                <div class="flex items-baseline justify-between gap-3">
                  <dt class="text-[var(--text-muted)] shrink-0">Enlace</dt>
                  <dd class="min-w-0 truncate text-right" [class.text-[var(--text-muted)]]="!facade.socialLink()">
                    {{ facade.socialLink() || 'Sin enlace' }}
                  </dd>
                </div>
              </dl>
              <div class="pt-1">
                <a
                  [href]="facade.phone() ? 'https://wa.me/51' + facade.phone() : '#'"
                  target="_blank" rel="noopener noreferrer"
                  [class.pointer-events-none]="!facade.phone()"
                  [class.opacity-40]="!facade.phone()"
                  class="btn-wa-action w-full px-4 py-2.5 flex items-center justify-center gap-2 text-xs font-bold transition cursor-pointer no-underline"
                >
                  <span>Contactar por WhatsApp</span>
                </a>
                <p class="text-[var(--text-muted)] mt-2 break-all text-center text-[11px] font-mono">
                  {{ facade.phone() ? 'wa.me/51' + facade.phone() : 'Agrega tu WhatsApp para activar' }}
                </p>
              </div>
            </div>

            <app-profile-session-card [studentCode]="profile.studentCode.value" (logout)="facade.logout()" />
            <app-profile-mcp-link-card (openGuide)="facade.openMcpGuide()" />
          </aside>
        </div>

        @if (profile.role === 'ADMIN') {
          <app-admin-openrouter-keys-card />
        }
        }
      }

      @if (facade.isMcpGuideOpen()) {
        <div class="modal-backdrop" (click)="facade.closeMcpGuide()" role="dialog" aria-modal="true" aria-labelledby="mcp-title">
          <div class="modal-dialog space-y-4" (click)="$event.stopPropagation()">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <lucide-icon name="plug-zap" class="h-4 w-4 text-[var(--accent-lime)]"></lucide-icon>
                <h3 id="mcp-title" class="text-base font-bold tracking-tight text-[var(--foreground)]">Vinculación MCP Institucional</h3>
              </div>
              <button type="button" (click)="facade.closeMcpGuide()" aria-label="Cerrar modal"
                      class="btn-outline-action h-7 w-7 flex items-center justify-center p-0">
                <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
              </button>
            </div>
            <p class="text-xs text-[var(--text-muted)] leading-relaxed">
              Usa tu código institucional como identificador en el servidor MCP (/api/v1/mcp) y autoriza el acceso OAuth 2.1 desde ChatGPT Web, Claude Web o Gemini.
            </p>
            <div class="pt-2 flex justify-end">
              <button type="button" (click)="facade.closeMcpGuide()" class="btn-primary-action px-4 py-2 text-xs font-bold cursor-pointer">
                Entendido
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class ProfileViewComponent implements OnInit {
  readonly facade = inject(ProfileFacade);

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.facade.isMcpGuideOpen()) {
      this.facade.closeMcpGuide();
    }
  }

  ngOnInit(): void { this.facade.initialize(); }
  onSave(event: Event): void { event.preventDefault(); this.facade.save(); }
  initials(name: string): string {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('') || 'UTP';
  }
}
