import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { StepItem } from '../../domain/entities/session.entity';

/** Dumb: stepper de onboarding con el estado real devuelto por el backend. */
@Component({
  selector: 'app-identity-onboarding-stepper',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-4 py-2">
      <div class="text-left space-y-1">
        <h3 class="text-sm sm:text-base font-bold text-white tracking-tight flex items-center gap-2">
          <span class="inline-block h-2 w-2 circle bg-[var(--accent-lime)] animate-ping"></span>
          Preparando tu espacio universitario
        </h3>
        <p class="text-[11px] sm:text-xs text-neutral-400">Sincronizando tus datos oficiales de UTP Class en tiempo real</p>
      </div>
      <div class="space-y-2.5 pt-2">
        @for (step of steps(); track step.id) {
          <div class="flex items-start gap-3 p-2.5 sm:p-3 r-control-lg transition-all duration-300"
               [ngClass]="{
                 'bg-[var(--surface-card)] border border-[var(--border-subtle)] opacity-40': step.status === 'pending',
                 'bg-[var(--surface-subtle)] border border-[rgba(187,244,81,0.3)]': step.status === 'active',
                 'bg-[var(--surface-card)] border border-emerald-500/20': step.status === 'completed',
                 'bg-rose-500/10 border border-rose-500/30': step.status === 'failed'
               }">
            <div class="mt-0.5 shrink-0">
              @if (step.status === 'completed') {
                <lucide-icon name="check" class="h-4 w-4 text-[var(--accent-lime)] stroke-[2.5]"></lucide-icon>
              } @else if (step.status === 'active') {
                <div class="h-4 w-4 border-2 border-[var(--accent-lime)] border-t-transparent circle animate-spin"></div>
              } @else if (step.status === 'failed') {
                <lucide-icon name="alert-circle" class="h-4 w-4 text-rose-400"></lucide-icon>
              } @else {
                <div class="h-4 w-4 circle border border-neutral-600 bg-neutral-800"></div>
              }
            </div>
            <div class="text-left flex-1 min-w-0">
              <p class="text-xs font-semibold text-white truncate">{{ step.label }}</p>
              @if (step.detail) {
                <p class="text-[10px] sm:text-[11px] text-neutral-400 tracking-wide mt-0.5 font-medium truncate">{{ step.detail }}</p>
              }
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class OnboardingStepperComponent {
  readonly steps = input.required<readonly StepItem[]>();
}
