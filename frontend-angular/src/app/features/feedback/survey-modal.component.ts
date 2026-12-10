import { ChangeDetectionStrategy, Component, HostListener, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { LucideAngularModule } from 'lucide-angular';
import { environment } from '@env/environment';
import { getCachedStudentProfile } from '@data/syllabus/client-storage';
import { ApiResponse } from '@domain/models/utp.model';

const SURVEY_CATEGORIES: readonly { id: string; label: string }[] = [
  { id: 'GENERAL', label: 'General' },
  { id: 'HORARIO', label: 'Horario y cursos' },
  { id: 'COPILOTO', label: 'Copiloto IA' },
  { id: 'MATCH', label: 'Study Match' },
  { id: 'MARKETPLACE', label: 'Marketplace' },
];

/** Encuesta in-app: valoración 1 a 5, categoría y comentario opcional. */
@Component({
  selector: 'app-survey-modal',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[var(--overlay-scrim)] backdrop-blur-sm"
           (click)="close.emit()" role="dialog" aria-modal="true" aria-labelledby="survey-title">
        <div class="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[var(--surface-card)] text-[var(--foreground)] text-left shadow-none"
             style="border-radius: var(--r-overlay)" (click)="$event.stopPropagation()">
          <div class="flex items-start justify-between gap-3 p-5 pb-3">
            <div class="space-y-0.5 min-w-0">
              <h3 id="survey-title" class="text-base font-bold tracking-tight">Danos tu opinión</h3>
              <p class="text-[11px] text-[var(--text-muted)]">Tu respuesta llega al equipo y mejora la app. Es breve.</p>
            </div>
            <button type="button" (click)="close.emit()" aria-label="Cerrar encuesta"
                    class="h-8 w-8 shrink-0 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--text-muted)] hover:text-[var(--foreground)] border-none flex items-center justify-center cursor-pointer shadow-none active:scale-[0.97] transition"
                    style="border-radius: var(--r-circle)">
              <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
            </button>
          </div>

          @if (done()) {
            <div class="px-5 pb-6 text-center space-y-2">
              <lucide-icon name="check-circle-2" class="h-8 w-8 mx-auto text-[var(--accent-lime)]"></lucide-icon>
              <p class="text-sm font-bold">Gracias por tu respuesta</p>
              <p class="text-xs text-[var(--text-muted)]">La registramos correctamente.</p>
            </div>
          } @else {
            <div class="px-5 pb-5 space-y-4">
              <div class="space-y-1.5">
                <span class="text-xs font-semibold text-[var(--foreground)]">¿Cómo valoras tu experiencia?</span>
                <div class="grid grid-cols-5 gap-2" role="radiogroup" aria-label="Valoración de 1 a 5">
                  @for (value of [1, 2, 3, 4, 5]; track value) {
                    <button type="button" role="radio" [attr.aria-checked]="rating() === value"
                            [attr.aria-label]="value + ' de 5'" (click)="rating.set(value)"
                            class="py-2.5 text-sm font-bold border cursor-pointer transition active:scale-[0.97] w-full text-center"
                            style="border-radius: var(--r-button)"
                            [ngClass]="rating() === value
                              ? 'bg-[var(--accent-lime)] text-[var(--bg-main)] border-transparent'
                              : 'bg-[var(--surface-subtle)] text-[var(--foreground)] border-[var(--border-subtle)] hover:bg-[var(--surface-card-hover)]'">
                      {{ value }}
                    </button>
                  }
                </div>
                <p class="text-[10px] text-[var(--text-muted)]">1 = Muy mala · 5 = Excelente</p>
              </div>

              <div class="space-y-1.5">
                <span class="text-xs font-semibold text-[var(--foreground)]">¿Sobre qué trata?</span>
                <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  @for (category of categories; track category.id) {
                    <button type="button" (click)="selectedCategory.set(category.id)"
                            class="px-2.5 py-2 text-[11px] font-semibold border cursor-pointer transition active:scale-[0.97]"
                            style="border-radius: var(--r-button)"
                            [ngClass]="selectedCategory() === category.id
                              ? 'bg-[var(--accent-lime)] text-[var(--bg-main)] border-transparent'
                              : 'bg-[var(--surface-subtle)] text-[var(--foreground)] border-[var(--border-subtle)] hover:bg-[var(--surface-card-hover)]'">
                      {{ category.label }}
                    </button>
                  }
                </div>
              </div>

              <label class="block space-y-1.5">
                <span class="text-xs font-semibold text-[var(--foreground)]">Cuéntanos más <span class="font-normal text-[var(--text-muted)]">(opcional)</span></span>
                <textarea #commentArea rows="3" maxlength="1000"
                          placeholder="¿Qué funcionó bien y qué mejorarías?"
                          class="w-full bg-[var(--surface-input)] px-3 py-2 text-xs text-[var(--foreground)] outline-none border border-[var(--border-subtle)] resize-none"
                          style="border-radius: var(--r-control-md)"></textarea>
              </label>

              @if (error()) {
                <p class="text-xs text-[var(--accent-rose)]">{{ error() }}</p>
              }

              <div class="flex justify-end gap-2 pt-1">
                <button type="button" (click)="close.emit()"
                        class="px-4 py-2 bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--foreground)] text-xs font-semibold border-none cursor-pointer shadow-none active:scale-[0.97] transition"
                        style="border-radius: var(--r-button)">
                  Ahora no
                </button>
                <button type="button" [disabled]="rating() === null || saving()" (click)="submit(commentArea.value)"
                        class="px-5 py-2 bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] text-[var(--bg-main)] text-xs font-bold border-none cursor-pointer shadow-none active:scale-[0.97] transition disabled:opacity-40"
                        style="border-radius: var(--r-button)">
                  {{ saving() ? 'Enviando…' : 'Enviar opinión' }}
                </button>
              </div>
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class SurveyModalComponent {
  readonly isOpen = input(false);
  readonly close = output<void>();

  private readonly http = inject(HttpClient);
  readonly categories = SURVEY_CATEGORIES;
  readonly rating = signal<number | null>(null);
  readonly selectedCategory = signal('GENERAL');
  readonly saving = signal(false);
  readonly done = signal(false);
  readonly error = signal<string | null>(null);

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isOpen()) this.close.emit();
  }

  submit(comment: string): void {
    const picked = this.rating();
    if (picked === null || this.saving()) return;
    this.saving.set(true);
    this.error.set(null);
    const token = getCachedStudentProfile()?.token;
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
    }
    this.http.post<ApiResponse<unknown>>(`${environment.academicApiUrl}/survey`, {
      rating: picked,
      category: this.selectedCategory(),
      comment: comment.trim() ? comment.trim() : null,
    }, { headers }).subscribe({
      next: (res) => {
        this.saving.set(false);
        if (res.success) {
          this.done.set(true);
        } else {
          this.error.set(res.message || 'El servidor no confirmó el envío.');
        }
      },
      error: () => {
        this.saving.set(false);
        this.error.set('No se pudo enviar la encuesta. Revisa tu conexión e inténtalo de nuevo.');
      },
    });
  }
}
