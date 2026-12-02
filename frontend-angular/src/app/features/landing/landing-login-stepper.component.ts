import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';

export type LoginStep = 'idle' | 'auth' | 'schedule' | 'syllabi' | 'ready' | 'error';

export interface StepItem {
  id: LoginStep;
  label: string;
  detail?: string;
  status: 'pending' | 'active' | 'completed' | 'failed';
}

@Component({
  selector: 'app-landing-login-stepper',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div class="relative z-10 space-y-4 py-2 select-none">
      <div class="space-y-2">
        @for (step of steps; track step.id; let i = $index) {
          <div
            class="p-3.5 rounded-none bg-[var(--surface-input)] transition-colors landing-step-in"
            [style.animation-delay.ms]="i * 60"
            [class.bg-[var(--utopik-carbon-black)]]="step.status === 'active'"
          >
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                @if (step.status === 'completed') {
                  <div class="w-5 h-5 circle bg-[var(--utopik-green-yellow)] text-[var(--utopik-onyx)] flex items-center justify-center shrink-0">
                    <lucide-icon name="check" class="w-3 h-3 stroke-[3]"></lucide-icon>
                  </div>
                } @else if (step.status === 'active') {
                  <div class="w-5 h-5 circle border-2 border-[var(--utopik-green-yellow)] border-t-transparent animate-spin shrink-0"></div>
                } @else if (step.status === 'failed') {
                  <div class="w-5 h-5 circle bg-red-500 text-white flex items-center justify-center shrink-0">
                    <lucide-icon name="x" class="w-3 h-3 stroke-[3]"></lucide-icon>
                  </div>
                } @else {
                  <div class="w-5 h-5 circle bg-neutral-800 text-[#a6a7ad] flex items-center justify-center text-[10px] font-bold shrink-0">
                    ·
                  </div>
                }

                <div class="min-w-0">
                  <div class="text-xs font-bold"
                       [ngClass]="{
                         'text-[var(--utopik-green-yellow)]': step.status === 'active' || step.status === 'completed',
                         'text-red-400': step.status === 'failed',
                         'text-[#b8b9bf]': step.status === 'pending'
                       }">
                    {{ step.label }}
                  </div>
                  @if (step.detail) {
                    <div class="text-[11px] text-[#a6a7ad] mt-0.5 tabular-nums">{{ step.detail }}</div>
                  }
                </div>
              </div>
            </div>
          </div>
        }
      </div>

      @if (failedStep) {
        <button
          type="button"
          (click)="retry.emit()"
          class="w-full py-3 px-4 rounded-none bg-[var(--surface-subtle)] hover:bg-[var(--surface-card-hover)] text-[var(--utopik-platinum)] font-bold text-xs uppercase tracking-wider border-none transition active:scale-[0.98] cursor-pointer mt-3"
        >
          Reintentar acceso
        </button>
      }
    </div>
  `
})
export class LandingLoginStepperComponent {
  @Input() steps: StepItem[] = [];
  @Input() failedStep: LoginStep | null = null;
  @Output() retry = new EventEmitter<void>();
}
