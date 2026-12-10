import { ChangeDetectionStrategy, Component, Input, OnChanges, SimpleChanges, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { LucideAngularModule } from 'lucide-angular';
import { environment } from '@env/environment';
import { getCachedStudentProfile } from '@data/syllabus/client-storage';
import { ApiResponse } from '@domain/models/utp.model';

interface ClassFeedbackBody {
  readonly courseCode: string;
  readonly weekNumber: number;
  readonly understood: boolean;
}

/** Feedback rápido por clase: “¿se entendió el tema?” para el curso/semana abiertos. */
@Component({
  selector: 'app-class-feedback',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 sm:p-4 text-left"
             style="border-radius: var(--r-card)" aria-label="Feedback de la clase">
      <div class="grid grid-cols-1 sm:grid-cols-[1fr_auto] items-center gap-3">
        <div class="space-y-0.5 min-w-0">
          <h4 class="text-xs font-bold text-[var(--foreground)] flex items-center gap-1.5">
            <lucide-icon name="message-circle" class="h-3.5 w-3.5 text-[var(--accent-lime)] shrink-0"></lucide-icon>
            ¿Se entendió el tema de esta clase?
          </h4>
          <p class="text-[11px] text-[var(--text-muted)]">
            @if (current() === null && !error()) {
              Cuéntanos para ajustar el repaso de la Semana {{ weekNumber }}.
            } @else if (current() === true) {
              Registrado: sí entendiste el tema.
            } @else if (current() === false) {
              Registrado: el tema quedó pendiente de repaso.
            }
          </p>
        </div>
        <div class="grid grid-cols-2 gap-2 w-full sm:w-auto">
          <button type="button" (click)="rate(true)" [disabled]="saving() || loading()"
                  class="px-4 py-2 text-xs font-bold border cursor-pointer transition active:scale-[0.97] disabled:opacity-40"
                  style="border-radius: var(--r-button)"
                  [ngClass]="current() === true
                    ? 'bg-[var(--accent-lime)] text-[var(--bg-main)] border-transparent'
                    : 'bg-[var(--surface-card)] text-[var(--foreground)] border-[var(--border-subtle)] hover:bg-[var(--surface-card-hover)]'">
            Sí, entendí
          </button>
          <button type="button" (click)="rate(false)" [disabled]="saving() || loading()"
                  class="px-4 py-2 text-xs font-bold border cursor-pointer transition active:scale-[0.97] disabled:opacity-40"
                  style="border-radius: var(--r-button)"
                  [ngClass]="current() === false
                    ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                    : 'bg-[var(--surface-card)] text-[var(--foreground)] border-[var(--border-subtle)] hover:bg-[var(--surface-card-hover)]'">
            Me costó
          </button>
        </div>
      </div>
      @if (error()) {
        <p class="text-[11px] text-[var(--accent-rose)] mt-2">{{ error() }}</p>
      }
    </section>
  `,
})
export class ClassFeedbackComponent implements OnChanges {
  @Input() courseCode = '';
  @Input() weekNumber = 0;

  private readonly http = inject(HttpClient);
  readonly current = signal<boolean | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['courseCode'] || changes['weekNumber']) {
      this.current.set(null);
      this.error.set(null);
      if (this.courseCode && this.weekNumber > 0) this.load();
    }
  }

  private headers(): Record<string, string> {
    const token = getCachedStudentProfile()?.token;
    return token ? { Authorization: token.startsWith('Bearer ') ? token : `Bearer ${token}` } : {};
  }

  private load(): void {
    this.loading.set(true);
    const url = `${environment.academicApiUrl}/schedule/class-feedback?courseCode=${encodeURIComponent(this.courseCode)}&weekNumber=${this.weekNumber}`;
    this.http.get<ApiResponse<ClassFeedbackBody | null>>(url, { headers: this.headers() }).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.current.set(res.data ? res.data.understood : null);
      },
      error: () => {
        this.loading.set(false);
        this.error.set('No se pudo cargar tu respuesta anterior. Puedes intentarlo de nuevo.');
      },
    });
  }

  rate(understood: boolean): void {
    if (this.saving() || !this.courseCode || this.weekNumber <= 0) return;
    this.saving.set(true);
    this.error.set(null);
    this.http.post<ApiResponse<ClassFeedbackBody>>(
      `${environment.academicApiUrl}/schedule/class-feedback`,
      { courseCode: this.courseCode, weekNumber: this.weekNumber, understood },
      { headers: this.headers() },
    ).subscribe({
      next: (res) => {
        this.saving.set(false);
        if (res.success && res.data) {
          this.current.set(res.data.understood);
        } else {
          this.error.set(res.message || 'El servidor no confirmó el registro.');
        }
      },
      error: () => {
        this.saving.set(false);
        this.error.set('No se pudo guardar tu respuesta. Revisa tu conexión e inténtalo de nuevo.');
      },
    });
  }
}
