import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { PROFILE_PROVIDERS } from '../../profile.providers';
import { ProfileFacade } from '../../application/facades/profile.facade';
import { AvatarUploadComponent } from '../components/avatar-upload.component';
import { ContactFormComponent } from '../components/contact-form.component';
import { McpLinkCardComponent } from '../components/mcp-link-card.component';
import { SessionCardComponent } from '../components/session-card.component';
import { PROFILE_STYLES } from '../profile.styles';

@Component({
  selector: 'app-profile-view',
  standalone: true,
  imports: [LucideAngularModule, AvatarUploadComponent, ContactFormComponent, SessionCardComponent, McpLinkCardComponent],
  providers: PROFILE_PROVIDERS,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [PROFILE_STYLES],
  template: `
    <div class="mx-auto w-full max-w-5xl px-3 sm:px-6 py-4 sm:py-8 space-y-6 text-white font-sans text-left">
      @if (facade.profile(); as profile) {
        <header class="profile-card stagger-1 p-5 sm:p-7 shadow-md shadow-black/40">
          <div class="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-6">
            <app-profile-avatar-upload [avatarUrl]="profile.avatarUrl" [initials]="initials(profile.fullName)"
                                       [uploading]="facade.uploadingAvatar()" (fileSelected)="facade.uploadAvatar($event)" />
            <div class="min-w-0">
              <h1 class="text-xl font-extrabold leading-tight sm:text-2xl break-words">{{ profile.fullName || '—' }}</h1>
              <p class="text-[var(--text-muted)] mt-1 text-sm break-all font-mono">{{ profile.email || '—' }}</p>
              <span class="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-lime)] bg-[rgba(187,244,81,0.08)] border border-[rgba(187,244,81,0.2)] rounded-[var(--r-control-md)] px-2.5 py-1">
                <lucide-icon name="shield-check" class="h-3.5 w-3.5"></lucide-icon>
                <span>Estudiante Verificado UTP</span>
              </span>
            </div>
          </div>
          <dl class="mt-6 grid grid-cols-2 gap-px overflow-hidden lg:grid-cols-4 bg-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-[var(--r-control-lg)]">
            <div class="p-3.5 bg-[var(--surface-input)]"><dt class="text-[var(--text-muted)] text-xs font-medium">Código UTP</dt><dd class="mt-1 text-sm font-bold font-mono text-[var(--accent-lime)]">{{ profile.studentCode.value }}</dd></div>
            <div class="p-3.5 bg-[var(--surface-input)]"><dt class="text-[var(--text-muted)] text-xs font-medium">Ciclo actual</dt><dd class="mt-1 text-sm font-semibold">{{ profile.currentCycle !== null ? 'Ciclo ' + profile.currentCycle : '—' }}</dd></div>
            <div class="col-span-2 p-3.5 lg:col-span-1 bg-[var(--surface-input)]"><dt class="text-[var(--text-muted)] text-xs font-medium">Carrera</dt><dd class="mt-1 text-sm font-semibold truncate" [title]="profile.career || 'Pregrado UTP'">{{ profile.career || 'Pregrado UTP' }}</dd></div>
            <div class="col-span-2 p-3.5 lg:col-span-1 bg-[var(--surface-input)]"><dt class="text-[var(--text-muted)] text-xs font-medium">Campus</dt><dd class="mt-1 text-sm font-semibold truncate" [title]="profile.campus || 'Sede UTP'">{{ profile.campus || 'Sede UTP' }}</dd></div>
          </dl>
          <p class="text-[var(--text-muted)] mt-3 flex items-center gap-1.5 text-xs">
            <lucide-icon name="lock" class="h-3.5 w-3.5 shrink-0"></lucide-icon>
            <span>Estos datos institucionales los provee la universidad y no se pueden alterar manualmente.</span>
          </p>
        </header>

        <div class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
          <section class="profile-card stagger-2 p-5 sm:p-7 shadow-md shadow-black/40">
            <h2 class="text-base font-bold">Contacto y comercio en el campus</h2>
            <p class="text-[var(--text-muted)] mt-1 text-sm">
              Esta información alimenta el Marketplace estudiantil y el módulo de Networking.
            </p>
            <app-profile-contact-form
              [phone]="facade.phone()" [socialLink]="facade.socialLink()" [campusLocation]="facade.campusLocation()" [bio]="facade.bio()"
              [phoneError]="facade.phoneError()" [socialError]="facade.socialError()" [saving]="facade.saving()" [error]="facade.error()"
              (phoneChange)="facade.setPhone($event)" (socialChange)="facade.setSocialLink($event)"
              (campusChange)="facade.setCampusLocation($event)" (bioChange)="facade.setBio($event)" (save)="onSave($event)" />
          </section>
          <aside class="stagger-3 space-y-5 lg:sticky lg:top-6">
            <div class="profile-card overflow-hidden shadow-md shadow-black/40">
              <div class="h-16 bg-gradient-to-r from-[#1a2410] to-[#141417]"></div>
              <div class="px-5 pb-5">
                <div class="profile-avatar -mt-8 h-16 w-16 text-xl font-extrabold select-none border-[3px] border-[var(--surface-card)]">
                  @if (profile.avatarUrl) {
                    <img [src]="profile.avatarUrl" alt="Avatar" class="w-full h-full object-cover">
                  } @else {
                    <span>{{ initials(profile.fullName) }}</span>
                  }
                </div>
                <div class="mt-3 flex items-center gap-1.5">
                  <h3 class="text-base font-bold leading-tight break-words">{{ profile.fullName || 'Estudiante UTP' }}</h3>
                  <lucide-icon name="shield-check" class="h-4 w-4 text-[var(--accent-lime)] shrink-0"></lucide-icon>
                </div>
                <p class="text-[var(--text-muted)] mt-0.5 text-xs">
                  {{ profile.career || 'Pregrado' }} @if (profile.currentCycle !== null) { · Ciclo {{ profile.currentCycle }} }
                </p>
                <p class="mt-3 text-sm leading-relaxed" [class.text-[var(--text-muted)]]="!facade.bio()">
                  {{ facade.bio() || 'Aún no agregaste una presentación personal.' }}
                </p>
                <ul class="mt-4 space-y-2 text-sm border-t border-[var(--border-subtle)] pt-3 list-none p-0">
                  <li class="flex items-start gap-2">
                    <lucide-icon name="map-pin" class="h-4 w-4 text-[var(--text-muted)] mt-0.5 shrink-0"></lucide-icon>
                    <span [class.text-[var(--text-muted)]]="!facade.campusLocation()">
                      {{ facade.campusLocation() || 'Sin punto de entrega definido' }}
                    </span>
                  </li>
                  <li class="flex items-start gap-2">
                    <lucide-icon name="external-link" class="h-4 w-4 text-[var(--text-muted)] mt-0.5 shrink-0"></lucide-icon>
                    <span class="min-w-0 break-all" [class.text-[var(--text-muted)]]="!facade.socialLink()">
                      {{ facade.socialLink() || 'Sin enlace social' }}
                    </span>
                  </li>
                </ul>
                <a
                  [href]="facade.phone() ? 'https://wa.me/51' + facade.phone() : '#'"
                  target="_blank" rel="noopener noreferrer"
                  [class.pointer-events-none]="!facade.phone()"
                  [class.opacity-40]="!facade.phone()"
                  class="btn-wa-action mt-5 w-full py-2.5 px-4 rounded-[var(--r-control-lg)] flex items-center justify-center gap-2 text-sm font-bold transition cursor-pointer no-underline"
                >
                  <lucide-icon name="message-square" class="h-4 w-4"></lucide-icon>
                  <span>Contactar por WhatsApp</span>
                </a>
                <p class="text-[var(--text-muted)] mt-2 break-all text-center text-xs font-mono">
                  {{ facade.phone() ? 'wa.me/51' + facade.phone() : 'Agrega tu WhatsApp para activar el botón' }}
                </p>
              </div>
            </div>
            <app-profile-session-card [studentCode]="profile.studentCode.value" [email]="profile.email"
                                      [career]="profile.career" [cycle]="profile.currentCycle" (logout)="facade.logout()" />
            <app-profile-mcp-link-card (openGuide)="facade.openMcpGuide()" />
          </aside>
        </div>
      } @else {
        <div class="profile-card p-8 text-center text-sm text-[var(--text-muted)]">Cargando perfil institucional…</div>
      }

      @if (facade.isMcpGuideOpen()) {
        <div class="modal-backdrop" (click)="facade.closeMcpGuide()" role="dialog" aria-modal="true" aria-labelledby="mcp-title">
          <div class="modal-dialog space-y-4" (click)="$event.stopPropagation()">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <lucide-icon name="plug-zap" class="h-4 w-4 text-[var(--accent-lime)]"></lucide-icon>
                <h3 id="mcp-title" class="text-base font-bold text-white">Vinculación MCP Institucional</h3>
              </div>
              <button type="button" (click)="facade.closeMcpGuide()" aria-label="Cerrar modal"
                      class="btn-outline-action h-7 w-7 flex items-center justify-center p-0 rounded-[var(--r-control-xs)] border-none">
                <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
              </button>
            </div>
            <p class="text-xs text-[var(--text-muted)] leading-relaxed">
              Usa tu código institucional como identificador en el servidor MCP y autoriza el acceso desde la consola de tu agente de IA (Claude Code, Cursor o Gemini).
            </p>
            <div class="pt-2 flex justify-end">
              <button (click)="facade.closeMcpGuide()" class="btn-primary-action px-5 py-2 text-xs font-bold">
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
  ngOnInit(): void { this.facade.initialize(); }
  onSave(event: Event): void { event.preventDefault(); this.facade.save(); }
  initials(name: string): string {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('') || 'UTP';
  }
}
