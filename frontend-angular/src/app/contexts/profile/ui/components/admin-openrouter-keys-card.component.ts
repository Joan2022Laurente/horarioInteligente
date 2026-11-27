import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { OpenRouterKeySummary } from '../../domain/entities/student-profile.entity';
import { AdminOpenRouterKeysService } from '../../infrastructure/http/admin-openrouter-keys.service';
import { PROFILE_STYLES } from '../profile.styles';

@Component({
  selector: 'app-admin-openrouter-keys-card',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [PROFILE_STYLES],
  template: `
    <section class="profile-card stagger-3 p-5 sm:p-7 shadow-sm space-y-5" aria-labelledby="admin-openrouter-title">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div class="space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <span
              class="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--accent-lime)] bg-[var(--accent-lime)]/10 border border-[var(--accent-lime)]/25"
              style="border-radius: var(--r-control-sm)"
            >
              <lucide-icon name="lock" class="h-3 w-3"></lucide-icon>
              <span>Solo Admin · AES-256-GCM</span>
            </span>
          </div>
          <h2 id="admin-openrouter-title" class="text-base sm:text-lg font-extrabold text-white tracking-tight pt-1">
            Bóveda de API Keys OpenRouter
          </h2>
          <p class="text-xs text-[var(--text-muted)] leading-relaxed max-w-2xl">
            Registra y rota las credenciales de OpenRouter cifradas directamente en la base de datos.
            El contador mide cuántas consultas atendió cada llave antes de rotar por límite o error.
          </p>
        </div>

        <button
          type="button"
          (click)="loadKeys()"
          [disabled]="loading()"
          class="btn-outline-action px-3.5 py-2 text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
        >
          <lucide-icon name="refresh-cw" class="h-3.5 w-3.5" [class.animate-spin]="loading()"></lucide-icon>
          <span>Actualizar</span>
        </button>
      </div>

      <form
        (ngSubmit)="onAddKey($event)"
        class="p-4 bg-[var(--surface-input)] border border-[var(--border-subtle)] space-y-3.5"
        style="border-radius: var(--r-panel)"
      >
        <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div class="sm:col-span-4 space-y-1">
            <label for="or-key-label" class="block text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
              Etiqueta
            </label>
            <input
              id="or-key-label"
              name="label"
              type="text"
              maxlength="80"
              [ngModel]="label()"
              (ngModelChange)="label.set($event)"
              placeholder="Ej. Cuenta Principal UTP"
              class="w-full px-3 py-2 text-xs text-white bg-[var(--surface-card)] border border-[var(--border-subtle)] focus:border-[var(--accent-lime)] focus:outline-none transition-colors"
              style="border-radius: var(--r-control-md)"
            />
          </div>

          <div class="sm:col-span-6 space-y-1">
            <label for="or-key-secret" class="block text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
              API Key OpenRouter
            </label>
            <div class="relative">
              <input
                id="or-key-secret"
                name="apiKey"
                [type]="showSecret() ? 'text' : 'password'"
                [ngModel]="apiKey()"
                (ngModelChange)="apiKey.set($event)"
                placeholder="sk-or-v1-..."
                autocomplete="off"
                spellcheck="false"
                class="w-full pl-3 pr-9 py-2 text-xs font-mono text-white bg-[var(--surface-card)] border border-[var(--border-subtle)] focus:border-[var(--accent-lime)] focus:outline-none transition-colors"
                style="border-radius: var(--r-control-md)"
              />
              <button
                type="button"
                (click)="showSecret.set(!showSecret())"
                [attr.aria-label]="showSecret() ? 'Ocultar API key' : 'Mostrar API key'"
                class="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-white cursor-pointer"
              >
                <lucide-icon [name]="showSecret() ? 'eye-off' : 'eye'" class="h-3.5 w-3.5"></lucide-icon>
              </button>
            </div>
          </div>

          <div class="sm:col-span-2 flex items-end">
            <button
              type="submit"
              [disabled]="saving() || !apiKey().trim()"
              class="btn-primary-action w-full py-2 px-3 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <lucide-icon name="plus" class="h-3.5 w-3.5"></lucide-icon>
              <span>{{ saving() ? 'Cifrando...' : 'Guardar' }}</span>
            </button>
          </div>
        </div>
      </form>

      @if (errorMsg()) {
        <div
          class="px-3.5 py-2.5 text-xs text-rose-300 bg-rose-500/10 border border-rose-500/25 flex items-center justify-between gap-2"
          style="border-radius: var(--r-control-md)"
          role="alert"
        >
          <span>{{ errorMsg() }}</span>
          <button type="button" (click)="errorMsg.set(null)" class="text-rose-200 hover:text-white font-bold cursor-pointer">
            Cerrar
          </button>
        </div>
      }

      @if (successMsg()) {
        <div
          class="px-3.5 py-2.5 text-xs text-[var(--accent-lime)] bg-[var(--accent-lime)]/10 border border-[var(--accent-lime)]/25"
          style="border-radius: var(--r-control-md)"
        >
          {{ successMsg() }}
        </div>
      }

      @if (loading() && keys().length === 0) {
        <div class="space-y-3" aria-busy="true">
          @for (item of [1, 2]; track item) {
            <div class="h-24 bg-[var(--surface-input)] border border-[var(--border-subtle)] animate-pulse" style="border-radius: var(--r-panel)"></div>
          }
        </div>
      } @else if (keys().length === 0) {
        <div
          class="p-6 text-center bg-[var(--surface-input)] border border-[var(--border-subtle)] space-y-1.5"
          style="border-radius: var(--r-panel)"
        >
          <lucide-icon name="key-round" class="h-6 w-6 mx-auto text-[var(--text-muted)]"></lucide-icon>
          <p class="text-xs font-semibold text-white">No hay API keys registradas en la base de datos</p>
          <p class="text-[11px] text-[var(--text-muted)]">
            Agrega tu primera llave OpenRouter arriba para dejar de depender de variables de entorno.
          </p>
        </div>
      } @else {
        <div class="space-y-3">
          @for (k of keys(); track k.id) {
            <article
              class="p-4 bg-[var(--surface-input)] border border-[var(--border-subtle)] hover:border-[var(--border-medium)] transition-colors space-y-3"
              style="border-radius: var(--r-panel)"
            >
              <div class="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div class="min-w-0 space-y-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-sm font-bold text-white truncate">{{ k.label }}</span>
                    <span
                      class="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border"
                      style="border-radius: var(--r-control-xs)"
                      [ngClass]="statusBadgeClass(k.status)"
                    >
                      {{ statusLabel(k.status) }}
                    </span>
                    @if (k.lastErrorCode) {
                      <span
                        class="px-2 py-0.5 text-[10px] font-mono text-amber-300 bg-amber-500/10 border border-amber-500/25"
                        style="border-radius: var(--r-control-xs)"
                      >
                        HTTP {{ k.lastErrorCode }}
                      </span>
                    }
                  </div>
                  <p class="text-xs font-mono text-[var(--text-muted)] break-all">{{ k.maskedKey }}</p>
                </div>

                <div class="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    (click)="onToggle(k)"
                    [disabled]="busyId() === k.id"
                    class="btn-outline-action px-3 py-1.5 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <lucide-icon name="power" class="h-3.5 w-3.5"></lucide-icon>
                    <span>{{ k.status === 'DISABLED' ? 'Activar' : 'Desactivar' }}</span>
                  </button>

                  @if (confirmDeleteId() === k.id) {
                    <button
                      type="button"
                      (click)="onDelete(k.id)"
                      [disabled]="busyId() === k.id"
                      class="px-3 py-1.5 text-[11px] font-bold text-white bg-rose-600 hover:bg-rose-500 border border-rose-500 transition cursor-pointer"
                      style="border-radius: var(--r-control-md)"
                    >
                      Confirmar borrado
                    </button>
                    <button
                      type="button"
                      (click)="confirmDeleteId.set(null)"
                      class="btn-outline-action px-2.5 py-1.5 text-[11px] font-bold cursor-pointer"
                    >
                      Cancelar
                    </button>
                  } @else {
                    <button
                      type="button"
                      (click)="confirmDeleteId.set(k.id)"
                      [disabled]="busyId() === k.id"
                      aria-label="Eliminar API key"
                      class="btn-outline-action px-2.5 py-1.5 text-[11px] font-bold text-rose-400 hover:text-rose-300 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <lucide-icon name="trash-2" class="h-3.5 w-3.5"></lucide-icon>
                      <span>Eliminar</span>
                    </button>
                  }
                </div>
              </div>

              <dl
                class="grid grid-cols-1 sm:grid-cols-3 gap-px overflow-hidden bg-[var(--border-subtle)] border border-[var(--border-subtle)]"
                style="border-radius: var(--r-control-md)"
              >
                <div class="bg-[var(--surface-card)] px-3 py-2.5">
                  <dt class="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Usos en racha actual
                  </dt>
                  <dd class="text-sm font-extrabold text-[var(--accent-lime)] font-mono mt-0.5">
                    {{ k.currentStreakUses }}
                  </dd>
                </div>
                <div class="bg-[var(--surface-card)] px-3 py-2.5">
                  <dt class="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Última racha pre-rotación
                  </dt>
                  <dd class="text-sm font-extrabold text-white font-mono mt-0.5">
                    {{ k.lastStreakUses }}
                  </dd>
                </div>
                <div class="bg-[var(--surface-card)] px-3 py-2.5">
                  <dt class="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Total usos / Rotaciones
                  </dt>
                  <dd class="text-sm font-extrabold text-white font-mono mt-0.5">
                    {{ k.totalUses }} <span class="text-xs font-normal text-[var(--text-muted)]">· {{ k.rotationCount }} rot.</span>
                  </dd>
                </div>
              </dl>
            </article>
          }
        </div>
      }
    </section>
  `,
})
export class AdminOpenRouterKeysCardComponent implements OnInit {
  private readonly service = inject(AdminOpenRouterKeysService);

  readonly keys = signal<OpenRouterKeySummary[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly busyId = signal<string | null>(null);
  readonly confirmDeleteId = signal<string | null>(null);
  readonly errorMsg = signal<string | null>(null);
  readonly successMsg = signal<string | null>(null);
  readonly showSecret = signal(false);

  readonly label = signal('');
  readonly apiKey = signal('');

  ngOnInit(): void {
    this.loadKeys();
  }

  loadKeys(): void {
    this.loading.set(true);
    this.errorMsg.set(null);
    this.service.listKeys().subscribe({
      next: (list) => {
        this.keys.set(list);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.errorMsg.set(this.extractError(err, 'No se pudo cargar el pool de API keys.'));
      },
    });
  }

  onAddKey(event: Event): void {
    event.preventDefault();
    const rawKey = this.apiKey().trim();
    if (!rawKey) return;

    this.saving.set(true);
    this.errorMsg.set(null);
    this.successMsg.set(null);

    this.service.createKey({ label: this.label().trim() || 'OpenRouter Key', apiKey: rawKey }).subscribe({
      next: (created) => {
        this.keys.update((prev) => [...prev, created]);
        this.label.set('');
        this.apiKey.set('');
        this.showSecret.set(false);
        this.saving.set(false);
        this.successMsg.set(`Llave ${created.maskedKey} cifrada y guardada en la base de datos.`);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.errorMsg.set(this.extractError(err, 'No se pudo guardar la API key.'));
      },
    });
  }

  onToggle(item: OpenRouterKeySummary): void {
    this.busyId.set(item.id);
    this.errorMsg.set(null);
    this.service.toggleKey(item.id).subscribe({
      next: (updated) => {
        this.keys.update((prev) => prev.map((k) => (k.id === updated.id ? updated : k)));
        this.busyId.set(null);
      },
      error: (err: unknown) => {
        this.busyId.set(null);
        this.errorMsg.set(this.extractError(err, 'No se pudo cambiar el estado de la API key.'));
      },
    });
  }

  onDelete(id: string): void {
    this.busyId.set(id);
    this.errorMsg.set(null);
    this.service.deleteKey(id).subscribe({
      next: () => {
        this.keys.update((prev) => prev.filter((k) => k.id !== id));
        this.confirmDeleteId.set(null);
        this.busyId.set(null);
      },
      error: (err: unknown) => {
        this.busyId.set(null);
        this.errorMsg.set(this.extractError(err, 'No se pudo eliminar la API key.'));
      },
    });
  }

  statusLabel(status: string): string {
    if (status === 'ACTIVE') return 'Activa';
    if (status === 'ROTATED_COOLDOWN') return 'Rotada';
    if (status === 'DISABLED') return 'Deshabilitada';
    return status;
  }

  statusBadgeClass(status: string): string {
    if (status === 'ACTIVE') {
      return 'text-[var(--accent-lime)] bg-[var(--accent-lime)]/10 border-[var(--accent-lime)]/25';
    }
    if (status === 'ROTATED_COOLDOWN') {
      return 'text-amber-300 bg-amber-500/10 border-amber-500/25';
    }
    return 'text-[var(--text-muted)] bg-[var(--surface-subtle)] border-[var(--border-subtle)]';
  }

  private extractError(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse) {
      const apiMsg = err.error?.message;
      if (typeof apiMsg === 'string' && apiMsg.trim()) return apiMsg;
    } else if (err instanceof Error && err.message) {
      return err.message;
    }
    return fallback;
  }
}
