import { StudentCode } from '../../../../kernel/index';

/** Máquina de estados de sesión, sin booleanos sueltos. */
export type SessionPhase =
  | 'ANONYMOUS'
  | 'AUTHENTICATING'
  | 'BOOTSTRAPPING'
  | 'AUTHENTICATED'
  | 'FAILED';

export interface StudentIdentity {
  readonly studentCode: StudentCode;
  readonly fullName: string;
  readonly email: string;
  readonly career: string | null;
  readonly campus: string | null;
  readonly currentCycle: number | null;
}

export interface BootstrapSummary {
  readonly coursesCount: number;
  readonly syllabiSynced: number;
  readonly syllabiTotal: number;
}

export interface StepItem {
  readonly id: 'auth' | 'schedule' | 'syllabi' | 'ready';
  readonly label: string;
  readonly detail: string | null;
  readonly status: 'pending' | 'active' | 'completed' | 'failed';
}

export const INITIAL_STEPS: readonly StepItem[] = [
  { id: 'auth', label: 'Credenciales institucionales', detail: null, status: 'pending' },
  { id: 'schedule', label: 'Horario académico', detail: null, status: 'pending' },
  { id: 'syllabi', label: 'Sílabos y evaluaciones', detail: null, status: 'pending' },
  { id: 'ready', label: 'Copiloto Académico IA', detail: null, status: 'pending' },
];

export function withStepStatus(
  steps: readonly StepItem[],
  id: StepItem['id'],
  status: StepItem['status'],
  detail: string | null = null,
): StepItem[] {
  return steps.map((step) => (step.id === id ? { ...step, status, detail: detail ?? step.detail } : step));
}
