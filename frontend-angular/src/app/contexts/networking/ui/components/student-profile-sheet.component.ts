import { ChangeDetectionStrategy, Component, HostListener, computed, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { PublicStudentProfile } from '@domain/models/matching';
import { DefaultAvatarComponent } from '../../../../core/components/default-avatar.component';
import { VerifiedBadgeComponent } from '../../../../core/components/verified-badge.component';
import { MatrixOrbComponent } from '../../../ai-gateway/ui/components/matrix-orb.component';
import { NETWORKING_STYLES } from '../networking.styles';

const INTENT_LABELS: Record<string, string> = {
  PROJECT_TEAM: 'Busca equipo de proyecto',
  STUDY_BUDDY: 'Busca compañero de estudio 1 a 1',
  EXAM_PREP: 'Repaso de examen',
  COFFEE_CHAT: 'Café / networking',
};

/**
 * Ficha pública de un estudiante (dumb): renderiza SOLO lo que el servidor ya recortó
 * según la relación. Sin conexión no existen canales en el payload, así que tampoco
 * pueden aparecer en pantalla. La identidad del agente usa el orb del Copiloto.
 */
@Component({
  selector: 'app-student-profile-sheet',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, DefaultAvatarComponent, VerifiedBadgeComponent, MatrixOrbComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [NETWORKING_STYLES],
  template: `
    @if (profile() || loading() || error()) {
      <div
        class="net-backdrop fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[var(--overlay-scrim)] backdrop-blur-sm text-left"
        (click)="close.emit()"
        role="dialog"
        aria-modal="true"
        aria-label="Perfil del estudiante"
      >
        <div
          class="net-sheet w-full max-w-lg bg-[var(--surface-card)] p-5 sm:p-6 space-y-4 shadow-none max-h-[90vh] overflow-y-auto"
          style="border-radius: var(--r-card)"
          (click)="$event.stopPropagation()"
        >
          <div class="flex items-start justify-between gap-3">
            <p class="text-[10px] uppercase font-bold tracking-wider text-[var(--text-muted)]">Perfil del estudiante</p>
            <button
              type="button"
              (click)="close.emit()"
              aria-label="Cerrar perfil"
              class="net-btn h-8 w-8 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] border-none flex items-center justify-center cursor-pointer shrink-0 shadow-none active:scale-[0.97]"
              style="border-radius: var(--r-circle)"
            >
              <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
            </button>
          </div>

          @let p = profile();
          @if (loading()) {
            <div class="flex items-center gap-2 py-8 justify-center text-[var(--text-muted)]">
              <lucide-icon name="loader-circle" class="h-5 w-5 animate-spin"></lucide-icon>
              <span class="text-xs font-semibold">Cargando perfil…</span>
            </div>
          } @else if (error()) {
            <div class="py-6 space-y-3 text-center">
              <p class="text-xs text-[var(--accent-rose)] leading-relaxed">{{ error() }}</p>
              <button
                type="button"
                (click)="retry.emit()"
                class="net-btn px-4 py-2 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-xs font-semibold border-none cursor-pointer inline-flex items-center gap-1.5 shadow-none active:scale-[0.97]"
                style="border-radius: var(--r-button)"
              >
                <lucide-icon name="refresh-cw" class="h-3.5 w-3.5"></lucide-icon>
                <span>Reintentar</span>
              </button>
            </div>
          } @else if (p) {
            <div class="flex items-center gap-3">
              <div class="h-14 w-14 circle bg-[var(--surface-subtle)] text-[var(--accent-lime)] font-bold text-lg flex items-center justify-center shrink-0 overflow-hidden">
                @if (isAgent()) {
                  <app-matrix-orb [size]="56" [state]="'idle'" [colorMode]="'monochrome'" />
                } @else if (p.avatar_url) {
                  <img [src]="p.avatar_url" [alt]="p.full_name" class="w-full h-full object-cover" />
                } @else {
                  <app-default-avatar [name]="p.full_name" [color]="p.avatar_color ?? null" [interactive]="false" />
                }
              </div>
              <div class="min-w-0">
                <h3 class="flex items-center gap-1.5 text-base font-bold tracking-tight text-[var(--foreground)]">
                  <span class="truncate">{{ p.full_name }}</span>
                  @if (isAgent()) {
                    <app-verified-badge size="xs" label="Agente oficial" tooltip="Utopik Agent, asistente oficial de la aplicación" />
                  } @else {
                    <app-verified-badge size="xs" />
                  }
                </h3>
                <p class="text-xs text-[var(--text-muted)] leading-snug">
                  @if (isAgent()) {
                    Actualizaciones oficiales de la aplicación
                  } @else {
                    {{ p.career || 'Carrera no registrada' }}@if (p.cycle) { · Ciclo {{ p.cycle }} }@if (p.campus) { · {{ p.campus }} }
                  }
                </p>
                @if (relationLabel()) {
                  <p class="text-[11px] font-semibold text-[var(--accent-lime)] mt-0.5">{{ relationLabel() }}</p>
                }
              </div>
            </div>

            @if (p.bio) {
              <p class="text-[13px] leading-relaxed text-[var(--foreground)] whitespace-pre-line break-words">{{ p.bio }}</p>
            }

            @if (intentLabel()) {
              <p class="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                <lucide-icon name="target" class="h-3.5 w-3.5 text-[var(--accent-lime)] shrink-0"></lucide-icon>
                <span>{{ intentLabel() }}</span>
              </p>
            }

            @if (p.skills?.length) {
              <div class="flex flex-wrap gap-1.5">
                @for (skill of p.skills; track skill) {
                  <span class="px-2.5 py-1 text-[11px] font-semibold bg-[var(--surface-subtle)] text-[var(--foreground)]" style="border-radius: var(--r-badge)">{{ skill }}</span>
                }
              </div>
            }

            @if (p.shared_courses.length) {
              <div class="flex items-start gap-2.5">
                <lucide-icon name="book-open" class="h-4 w-4 text-[var(--accent-lime)] mt-0.5 shrink-0"></lucide-icon>
                <div class="min-w-0 space-y-0.5">
                  <p class="text-[10px] uppercase font-bold tracking-wider text-[var(--text-muted)]">
                    {{ relation() === 'SELF' ? 'Tus cursos' : (p.shared_courses.length > 1 ? 'Cursos en común' : 'Curso en común') }}
                  </p>
                  @for (course of p.shared_courses; track course) {
                    <p class="text-xs font-bold text-[var(--foreground)] leading-snug">{{ course }}</p>
                  }
                </div>
              </div>
            }

            @if (p.shared_window_label) {
              <p class="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                <lucide-icon name="calendar" class="h-3.5 w-3.5 text-[var(--utopik-sandy-brown)] shrink-0"></lucide-icon>
                <span>Ventana en común: <span class="tabular-nums font-semibold text-[var(--foreground)]">{{ p.shared_window_label }}</span></span>
              </p>
            }

            @if (p.stats) {
              <div class="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
                <span class="inline-flex items-center gap-1"><lucide-icon name="message-square" class="h-3.5 w-3.5"></lucide-icon><span class="tabular-nums font-semibold text-[var(--foreground)]">{{ p.stats.posts_count }}</span> publicaciones</span>
                <span class="inline-flex items-center gap-1"><lucide-icon name="users" class="h-3.5 w-3.5"></lucide-icon><span class="tabular-nums font-semibold text-[var(--foreground)]">{{ p.stats.beacons_hosted_count }}</span> mesas</span>
                <span class="inline-flex items-center gap-1"><lucide-icon name="shopping-bag" class="h-3.5 w-3.5"></lucide-icon><span class="tabular-nums font-semibold text-[var(--foreground)]">{{ p.stats.listings_count }}</span> productos</span>
              </div>
            }

            <!-- Canales: solo existen en el payload para SELF/CONNECTION -->
            @if (relation() === 'SELF' || relation() === 'CONNECTION') {
              <div class="space-y-2 pt-1">
                @if (whatsappUrl()) {
                  <a [href]="whatsappUrl()" target="_blank" rel="noopener noreferrer"
                    class="net-btn w-full px-4 py-2.5 bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] text-[var(--bg-main)] text-xs font-bold border-none flex items-center justify-center gap-2 no-underline shadow-none active:scale-[0.97]"
                    style="border-radius: var(--r-button)">
                    <lucide-icon name="message-circle" class="h-4 w-4"></lucide-icon>
                    <span>Escribir por WhatsApp</span>
                  </a>
                }
                @if (teamsUrl()) {
                  <a [href]="teamsUrl()" target="_blank" rel="noopener noreferrer"
                    class="net-btn w-full px-4 py-2.5 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-xs font-bold border-none flex items-center justify-center gap-2 no-underline shadow-none active:scale-[0.97]"
                    style="border-radius: var(--r-button)">
                    <lucide-icon name="message-square" class="h-4 w-4"></lucide-icon>
                    <span>Abrir Teams UTP</span>
                  </a>
                }
                @if (!whatsappUrl() && !teamsUrl()) {
                  <p class="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                    <lucide-icon name="info" class="h-3.5 w-3.5 shrink-0"></lucide-icon>
                    <span>{{ relation() === 'SELF' ? 'Aún no registraste canales de contacto.' : 'Este estudiante no registró canales de contacto aún.' }}</span>
                  </p>
                } @else if (!whatsappUrl() && email()) {
                  <p class="text-[11px] text-[var(--text-muted)]">Este estudiante no registró WhatsApp aún; puedes escribirle a {{ email() }}.</p>
                }
                @if (discordTag()) {
                  <p class="text-[11px] text-[var(--text-muted)] flex items-center gap-1.5">
                    <lucide-icon name="gamepad-2" class="h-3.5 w-3.5 shrink-0"></lucide-icon>
                    <span>Discord: <span class="font-semibold text-[var(--foreground)]">{{ discordTag() }}</span></span>
                  </p>
                }
              </div>
            } @else if (!isAgent()) {
              <p class="text-[11px] text-[var(--text-muted)] flex items-start gap-1.5">
                <lucide-icon name="lock" class="h-3.5 w-3.5 shrink-0 mt-0.5"></lucide-icon>
                <span>Los canales de contacto se muestran cuando ambos acepten un match.</span>
              </p>
            }

            <div class="flex flex-wrap gap-2 pt-2">
              @switch (relation()) {
                @case ('NONE') {
                  @if (!isAgent()) {
                    <button type="button" (click)="connect.emit()" class="net-btn flex-1 px-4 py-2.5 bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] text-[var(--bg-main)] text-xs font-bold border-none cursor-pointer inline-flex items-center justify-center gap-1.5 shadow-none active:scale-[0.97]" style="border-radius: var(--r-button)">
                      <lucide-icon name="user-plus" class="h-4 w-4"></lucide-icon><span>Conectar</span>
                    </button>
                  }
                }
                @case ('PENDING_OUT') {
                  <span class="flex-1 text-center px-4 py-2.5 text-xs font-semibold bg-[var(--surface-subtle)] text-[var(--text-muted)]" style="border-radius: var(--r-button)">Solicitud enviada · pendiente</span>
                }
                @case ('PENDING_IN') {
                  <button type="button" (click)="accept.emit()" class="net-btn flex-1 px-4 py-2.5 bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] text-[var(--bg-main)] text-xs font-bold border-none cursor-pointer inline-flex items-center justify-center gap-1.5 shadow-none active:scale-[0.97]" style="border-radius: var(--r-button)">
                    <lucide-icon name="check" class="h-4 w-4"></lucide-icon><span>Aceptar match</span>
                  </button>
                  <button type="button" (click)="reject.emit()" class="net-btn px-4 py-2.5 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-xs font-semibold border-none cursor-pointer shadow-none active:scale-[0.97]" style="border-radius: var(--r-button)">Rechazar</button>
                }
              }
              <button type="button" (click)="viewPosts.emit()" class="net-btn flex-1 px-4 py-2.5 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-xs font-semibold border-none cursor-pointer inline-flex items-center justify-center gap-1.5 shadow-none active:scale-[0.97]" style="border-radius: var(--r-button)">
                <lucide-icon name="message-square" class="h-4 w-4"></lucide-icon><span>Ver publicaciones</span>
              </button>
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class StudentProfileSheetComponent {
  readonly profile = input<PublicStudentProfile | null>(null);
  readonly loading = input(false);
  readonly error = input<string | null>(null);

  readonly close = output<void>();
  readonly retry = output<void>();
  readonly connect = output<void>();
  readonly accept = output<void>();
  readonly reject = output<void>();
  readonly viewPosts = output<void>();

  readonly isAgent = computed(() => this.profile()?.student_code === 'UTOPIK_AGENT');
  readonly relation = computed(() => this.profile()?.relation ?? 'NONE');
  readonly intentLabel = computed(() => {
    const intent = this.profile()?.match_intent;
    return intent ? (INTENT_LABELS[intent] ?? null) : null;
  });
  readonly relationLabel = computed(() => {
    switch (this.relation()) {
      case 'SELF': return 'Tu perfil';
      case 'CONNECTION': return 'Conexión';
      case 'PENDING_IN': return 'Te envió una solicitud';
      case 'PENDING_OUT': return 'Solicitud enviada';
      default: return null;
    }
  });
  readonly email = computed(() => {
    const value = this.profile()?.contact_channels?.['email']?.trim();
    return value && /@utp\.edu\.pe$/i.test(value) ? value : null;
  });
  readonly whatsappUrl = computed(() => {
    const digits = (this.profile()?.contact_channels?.['whatsapp'] || '').replace(/\D/g, '');
    return /^9\d{8}$/.test(digits) ? `https://wa.me/51${digits}` : null;
  });
  readonly teamsUrl = computed(() => {
    const email = this.email();
    return email ? `https://teams.microsoft.com/l/chat/0/0?users=${encodeURIComponent(email)}` : null;
  });
  readonly discordTag = computed(() => this.profile()?.contact_channels?.['discord']?.trim() || null);

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.profile() || this.loading() || this.error()) {
      this.close.emit();
    }
  }
}
