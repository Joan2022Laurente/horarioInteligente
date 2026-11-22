import { Injectable, computed, signal } from '@angular/core';
import { BootstrapSummary, INITIAL_STEPS, SessionPhase, StepItem, StudentIdentity } from '../../domain/entities/session.entity';

/** Estado de sesión y del pipeline de onboarding. Una sola fuente de verdad. */
@Injectable()
export class SessionStore {
  readonly phase = signal<SessionPhase>('ANONYMOUS');
  readonly identity = signal<StudentIdentity | null>(null);
  readonly steps = signal<readonly StepItem[]>(INITIAL_STEPS);
  readonly failedStep = signal<StepItem['id'] | null>(null);
  readonly bootstrapError = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly username = signal('');
  readonly password = signal('');
  readonly isModalOpen = signal(false);
  readonly summary = signal<BootstrapSummary | null>(null);

  readonly isBootstrapping = computed(() =>
    this.phase() === 'AUTHENTICATING' || this.phase() === 'BOOTSTRAPPING',
  );
  readonly hasFailed = computed(() => this.failedStep() !== null);
  readonly isClosable = computed(() => !this.isBootstrapping() || this.hasFailed() || this.isReadyCompleted());

  private isReadyCompleted(): boolean {
    return this.steps().find((step) => step.id === 'ready')?.status === 'completed';
  }
}
