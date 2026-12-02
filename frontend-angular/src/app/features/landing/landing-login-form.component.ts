import { Component, EventEmitter, OnDestroy, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '@data/services/auth.service';
import { ScheduleService } from '@data/services/schedule.service';
import { LandingLoginStepperComponent, LoginStep, StepItem } from './landing-login-stepper.component';

export type { LoginStep, StepItem };

@Component({
  selector: 'app-landing-login-form',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule, LandingLoginStepperComponent],
  template: `
    <div class="w-full max-w-md mx-auto relative select-none bg-[var(--surface-card)] rounded-none p-6 sm:p-8 landing-fade-up">
      <div class="relative z-10 text-center mb-8">
        <h3 class="text-4xl sm:text-5xl font-black text-[var(--utopik-platinum)] tracking-tight lowercase">
          utopik<span class="text-[var(--utopik-green-yellow)]">.</span>
        </h3>
        <p class="text-xs sm:text-sm text-[#a6a7ad] mt-2 max-w-sm mx-auto font-medium">
          Código institucional y contraseña del portal.
        </p>
      </div>

      @if (!isBootstrapping) {
        <form (ngSubmit)="handleLogin()" class="relative z-10 space-y-4 landing-stage-in">
          @if (errorMessage) {
            <div class="p-3.5 rounded-none bg-red-500/12 text-red-300 text-xs font-semibold flex items-start gap-2.5">
              <lucide-icon name="alert-circle" class="w-4 h-4 shrink-0 mt-0.5 text-red-400"></lucide-icon>
              <span>{{ errorMessage }}</span>
            </div>
          }

          <div class="space-y-1.5">
            <label class="block text-xs font-semibold text-[var(--utopik-platinum)] uppercase tracking-wider">
              Código de estudiante
            </label>
            <input
              type="text"
              [(ngModel)]="username"
              name="username"
              placeholder="Ej. U23307609"
              required
              autocomplete="username"
              class="w-full px-4 py-3.5 rounded-none bg-[var(--surface-input)] focus:bg-[#18181d] border-none text-[var(--utopik-platinum)] placeholder-[#7c7d85] text-sm focus:outline-none transition font-sans tabular-nums font-medium uppercase"
            />
          </div>

          <div class="space-y-1.5">
            <label class="block text-xs font-semibold text-[var(--utopik-platinum)] uppercase tracking-wider">
              Contraseña
            </label>
            <div class="relative">
              <input
                [type]="showPassword ? 'text' : 'password'"
                [(ngModel)]="password"
                name="password"
                placeholder="Tu contraseña del portal"
                required
                autocomplete="current-password"
                class="w-full px-4 py-3.5 rounded-none bg-[var(--surface-input)] focus:bg-[#18181d] border-none text-[var(--utopik-platinum)] placeholder-[#7c7d85] text-sm focus:outline-none transition pr-16 font-sans"
              />
              <button
                type="button"
                (click)="showPassword = !showPassword"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-[#a6a7ad] hover:text-[var(--utopik-platinum)] text-xs font-bold cursor-pointer bg-transparent border-none p-1"
              >
                {{ showPassword ? 'Ocultar' : 'Ver' }}
              </button>
            </div>
          </div>

          <button
            type="submit"
            [disabled]="isLoading || !username || !password"
            class="w-full py-4 px-6 rounded-none bg-[var(--utopik-green-yellow)] hover:bg-[var(--accent-lime-hover)] disabled:opacity-40 disabled:cursor-not-allowed text-[var(--utopik-onyx)] font-black text-sm uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2 border-none mt-4"
          >
            @if (isLoading) {
              <lucide-icon name="loader-2" class="animate-spin h-4 w-4 text-[var(--utopik-onyx)]"></lucide-icon>
              <span>Verificando...</span>
            } @else {
              <span>Acceder</span>
              <lucide-icon name="arrow-right" class="w-4 h-4 text-[var(--utopik-onyx)] stroke-[2.5]"></lucide-icon>
            }
          </button>
        </form>
      } @else {
        <div class="landing-stage-in">
          <app-landing-login-stepper
            [steps]="steps"
            [failedStep]="failedStep"
            (retry)="resetLoginState()"
          ></app-landing-login-stepper>
        </div>
      }

      <div class="relative z-10 mt-8 pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[#a6a7ad] font-semibold">
        <button
          type="button"
          (click)="openPrivacy.emit()"
          class="hover:text-[var(--utopik-platinum)] transition bg-transparent border-none cursor-pointer p-0 font-bold"
        >
          Políticas & Privacidad
        </button>
        <span class="font-sans font-bold text-[11px] text-[#8e8f96]">utopik</span>
      </div>
    </div>
  `
})
export class LandingLoginFormComponent implements OnDestroy {
  @Output() openPrivacy = new EventEmitter<void>();

  username = '';
  password = '';
  showPassword = false;
  isLoading = false;
  errorMessage: string | null = null;

  isBootstrapping = false;
  currentStep: LoginStep = 'idle';
  failedStep: LoginStep | null = null;
  bootstrapError: string | null = null;
  steps: StepItem[] = LandingLoginFormComponent.buildSteps();

  private syllabiTimer?: ReturnType<typeof setTimeout>;
  private readyTimer?: ReturnType<typeof setTimeout>;

  constructor(
    private authService: AuthService,
    private scheduleService: ScheduleService
  ) {}

  static buildSteps(): StepItem[] {
    return [
      { id: 'auth', label: '1. Validación de Identidad', detail: 'Verificando con portal oficial...', status: 'pending' },
      { id: 'schedule', label: '2. Horario y Cursos', detail: 'Sincronizando asignaturas del ciclo...', status: 'pending' },
      { id: 'syllabi', label: '3. Sílabos y Tareas', detail: 'Sincronizando evaluaciones académicas...', status: 'pending' },
      { id: 'ready', label: '4. Copiloto Activo', detail: 'Preparando tu experiencia estudiantil...', status: 'pending' }
    ];
  }

  handleLogin(): void {
    if (!this.username || !this.password) return;

    this.clearAllTimers();
    this.isLoading = true;
    this.errorMessage = null;
    this.isBootstrapping = true;
    this.failedStep = null;
    this.bootstrapError = null;
    this.currentStep = 'auth';
    this.steps = LandingLoginFormComponent.buildSteps();
    this.updateStep('auth', { status: 'active', detail: 'Validando credenciales con portal UTP...' });

    this.authService.login({ username: this.username, password: this.password }).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res.success && res.data) {
          const code = (res.data.studentCode || res.data.username || this.username).toUpperCase();
          this.updateStep('auth', { status: 'completed', detail: `Estudiante verificado (${code})` });
          this.runBootstrapPhase();
        } else {
          this.failCurrentStep(res.error || 'Credenciales o sesión no válida.');
        }
      },
      error: (err) => {
        this.isLoading = false;
        this.failCurrentStep(err.error?.error || 'No se pudo conectar con el servidor.');
      }
    });
  }

  private runBootstrapPhase(): void {
    this.currentStep = 'schedule';
    this.updateStep('schedule', { status: 'active', detail: 'Sincronizando horario oficial...' });

    this.authService.bootstrapSession().subscribe({
      next: (res) => {
        if (!res.success || !res.data) {
          this.failCurrentStep(res.error || 'Error al sincronizar datos académicos.');
          return;
        }

        const summary = res.data;
        this.updateStep('schedule', {
          status: 'completed',
          detail: `Horario listo (${summary.coursesCount} cursos matriculados)`
        });

        this.currentStep = 'syllabi';
        this.updateStep('syllabi', {
          status: 'active',
          detail: 'Cargando sílabos y tareas...'
        });

        this.syllabiTimer = setTimeout(() => {
          if (!this.isBootstrapping) return;
          this.updateStep('syllabi', {
            status: 'completed',
            detail: `Evaluaciones sincronizadas (${summary.syllabiSynced}/${summary.syllabiTotal})`
          });
          this.runReadyPhase();
        }, 350);
      },
      error: (err) => {
        this.failCurrentStep(err.error?.error || 'Fallo de conexión al sincronizar cursos.');
      }
    });
  }

  private runReadyPhase(): void {
    this.currentStep = 'ready';
    this.updateStep('ready', { status: 'active', detail: 'Activando utopik...' });

    const completeReady = () => {
      if (!this.isBootstrapping) return;
      this.updateStep('ready', { status: 'completed', detail: 'Todo listo. Bienvenido.' });

      this.readyTimer = setTimeout(() => {
        if (!this.isBootstrapping) return;
        this.authService.finalizeLogin();
      }, 250);
    };

    this.scheduleService.syncSchedule().subscribe({
      next: () => completeReady(),
      error: () => completeReady(),
    });
  }

  resetLoginState(): void {
    this.clearAllTimers();
    this.isBootstrapping = false;
    this.isLoading = false;
    this.failedStep = null;
    this.errorMessage = null;
    this.currentStep = 'idle';
    this.steps = LandingLoginFormComponent.buildSteps();
  }

  private updateStep(id: LoginStep, patch: Partial<StepItem>): void {
    this.steps = this.steps.map((s) => (s.id === id ? { ...s, ...patch } : s));
  }

  private failCurrentStep(message: string): void {
    this.failedStep = this.currentStep;
    this.bootstrapError = message;
    this.errorMessage = message;
    if (this.currentStep !== 'idle' && this.currentStep !== 'error') {
      this.updateStep(this.currentStep, { status: 'failed', detail: message });
    }
  }

  private clearAllTimers(): void {
    if (this.syllabiTimer) clearTimeout(this.syllabiTimer);
    if (this.readyTimer) clearTimeout(this.readyTimer);
  }

  ngOnDestroy(): void {
    this.clearAllTimers();
  }
}
