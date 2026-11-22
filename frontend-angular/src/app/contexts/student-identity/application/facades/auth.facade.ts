import { inject, Injectable } from '@angular/core';
import { DomainError, SCHEDULER, Scheduler } from '../../../../kernel/index';
import { AUTH_GATEWAY, SESSION_STORAGE } from '../../student-identity.tokens';
import { AuthGatewayPort } from '../../domain/ports/auth-gateway.port';
import { SessionStoragePort } from '../../domain/ports/session-storage.port';
import { Credentials } from '../../domain/value-objects/credentials.vo';
import { INITIAL_STEPS, StepItem, withStepStatus } from '../../domain/entities/session.entity';
import { SessionStore } from '../stores/session.store';

/** Orquesta el pipeline login → bootstrap → ready con estados explícitos. */
@Injectable()
export class AuthFacade {
  private readonly store = inject(SessionStore);
  private readonly gateway = inject(AUTH_GATEWAY) as AuthGatewayPort;
  private readonly storage = inject(SESSION_STORAGE) as SessionStoragePort;
  private readonly scheduler = inject(SCHEDULER) as Scheduler;
  private readonly cancellations: Array<() => void> = [];

  get phase() { return this.store.phase(); }
  get steps(): readonly StepItem[] { return this.store.steps(); }
  get failedStep() { return this.store.failedStep(); }
  get bootstrapError(): string | null { return this.store.bootstrapError(); }
  get errorMessage(): string | null { return this.store.errorMessage(); }
  get username(): string { return this.store.username(); }
  get password(): string { return this.store.password(); }
  get isModalOpen(): boolean { return this.store.isModalOpen(); }
  get isBootstrapping(): boolean { return this.store.isBootstrapping(); }
  get isClosable(): boolean { return this.store.isClosable(); }
  get identity() { return this.store.identity(); }

  initialize(): void {
    const saved = this.storage.read();
    if (saved) {
      this.store.identity.set(saved);
      this.store.phase.set('AUTHENTICATED');
    }
  }

  openModal(): void { this.store.isModalOpen.set(true); }

  attemptClose(): void {
    if (!this.store.isClosable()) return;
    this.cancel();
  }

  setUsername(value: string): void { this.store.username.set(value); }
  setPassword(value: string): void { this.store.password.set(value); }

  login(): void {
    if (this.store.isBootstrapping() && !this.store.hasFailed()) return;
    let credentials: Credentials;
    try {
      credentials = Credentials.create(this.store.username(), this.store.password());
    } catch (error) {
      this.store.errorMessage.set(error instanceof DomainError ? error.message : 'Credenciales inválidas.');
      return;
    }

    this.clearTimers();
    this.store.errorMessage.set(null);
    this.store.bootstrapError.set(null);
    this.store.failedStep.set(null);
    this.store.summary.set(null);
    this.store.steps.set(INITIAL_STEPS);
    this.store.phase.set('AUTHENTICATING');
    this.updateStep('auth', 'active', 'Verificando credenciales institucionales...');

    this.gateway.login(credentials.username, credentials.password).subscribe({
      next: (result) => {
        if (!result.success || !result.identity) {
          this.fail('auth', result.error || 'Error al validar credenciales.');
          return;
        }
        const code = result.identity.studentCode.value;
        this.updateStep('auth', 'completed', `Identidad verificada (${code})`);
        this.store.identity.set(result.identity);
        this.storage.setStudentCode(code);
        this.bootstrap();
      },
      error: (error: unknown) => this.fail('auth', this.errorText(error)),
    });
  }

  private bootstrap(): void {
    this.store.phase.set('BOOTSTRAPPING');
    this.updateStep('schedule', 'active', 'Sincronizando horario y asignaturas...');
    this.gateway.bootstrap().subscribe({
      next: (result) => {
        if (!result.success || !result.summary) {
          this.fail('schedule', result.error || 'No se pudo sincronizar tu información académica.');
          return;
        }
        const summary = result.summary;
        this.store.summary.set(summary);
        this.updateStep('schedule', 'completed', `Horario detectado (${summary.coursesCount} asignaturas matriculadas)`);
        this.updateStep('syllabi', 'active', 'Sincronizando sílabos y evaluaciones...');
        this.schedule(() => {
          this.updateStep('syllabi', 'completed', `Sílabos y evaluaciones sincronizados (${summary.syllabiSynced}/${summary.syllabiTotal})`);
          this.ready();
        }, 400);
      },
      error: (error: unknown) => this.fail('schedule', this.errorText(error)),
    });
  }

  private ready(): void {
    this.updateStep('ready', 'active', 'Inicializando Copiloto Académico IA...');
    this.gateway.refreshSchedule();
    this.schedule(() => {
      this.updateStep('ready', 'completed', 'Copiloto Académico IA listo para operar');
      this.schedule(() => {
        const identity = this.store.identity();
        if (!identity) {
          this.fail('ready', 'La sesión no pudo activarse: el backend no devolvió identidad válida.');
          return;
        }
        this.gateway.finalize();
        this.storage.write(identity);
        this.reset();
        this.store.isModalOpen.set(false);
      }, 800);
    }, 400);
  }

  retry(): void {
    if (!this.store.hasFailed()) return;
    const step = this.store.failedStep();
    this.store.failedStep.set(null);
    this.store.bootstrapError.set(null);
    if (step === 'auth') {
      this.login();
    } else {
      this.bootstrap();
    }
  }

  cancel(): void {
    this.gateway.cancel();
    this.storage.clear();
    this.reset();
    this.store.identity.set(null);
    this.store.phase.set('ANONYMOUS');
    this.store.isModalOpen.set(false);
  }

  logout(): void {
    this.gateway.logout();
    this.storage.clearAllStudentData();
    this.reset();
    this.store.identity.set(null);
    this.store.phase.set('ANONYMOUS');
  }

  private updateStep(id: StepItem['id'], status: StepItem['status'], detail = ''): void {
    this.store.steps.set(withStepStatus(this.store.steps(), id, status, detail));
  }

  private fail(step: StepItem['id'], message: string): void {
    this.updateStep(step, 'failed');
    this.store.failedStep.set(step);
    this.store.bootstrapError.set(message);
    this.store.phase.set('FAILED');
  }

  private reset(): void {
    this.clearTimers();
    this.store.steps.set(INITIAL_STEPS);
    this.store.failedStep.set(null);
    this.store.bootstrapError.set(null);
    this.store.phase.set(this.store.identity() ? 'AUTHENTICATED' : 'ANONYMOUS');
  }

  private schedule(callback: () => void, delayMs: number): void {
    this.cancellations.push(this.scheduler.delay(callback, delayMs));
  }

  private clearTimers(): void {
    this.cancellations.forEach((cancel) => cancel());
    this.cancellations.length = 0;
  }

  destroy(): void {
    this.clearTimers();
  }

  private errorText(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}
