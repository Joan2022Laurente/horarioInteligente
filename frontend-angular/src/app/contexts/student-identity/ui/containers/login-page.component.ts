import { ChangeDetectionStrategy, Component, Input, OnDestroy, OnInit, Output, EventEmitter, inject, signal } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { STUDENT_IDENTITY_PROVIDERS } from '../../student-identity.providers';
import { AuthFacade } from '../../application/facades/auth.facade';
import { LandingHeroComponent } from '../components/landing-hero.component';
import { LoginFormComponent } from '../components/login-form.component';
import { OnboardingStepperComponent } from '../components/onboarding-stepper.component';
import { StepperErrorPanelComponent } from '../components/stepper-error-panel.component';
@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [LucideAngularModule, LandingHeroComponent, LoginFormComponent, OnboardingStepperComponent, StepperErrorPanelComponent],
  providers: STUDENT_IDENTITY_PROVIDERS,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="relative min-h-screen lg:h-screen w-full bg-[#070709] text-white flex flex-col justify-between overflow-x-hidden select-none font-sans">
      <app-identity-landing-hero [year]="year()" (openAccess)="facade.openModal()" (openPrivacy)="openPrivacy.emit()" />
      @if (facade.isModalOpen) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xl animate-in fade-in duration-150 font-sans" (click)="facade.attemptClose()">
          <div class="relative w-full max-w-md r-control-lg bg-[#09090c]/95 backdrop-blur-2xl border border-white/[0.08] p-6 sm:p-8 shadow-2xl space-y-4 sm:space-y-5" (click)="$event.stopPropagation()">
            <button type="button" (click)="facade.attemptClose()" [attr.aria-label]="facade.isClosable ? 'Cerrar modal' : 'Sincronización en curso'"
                    [class.pointer-events-none]="!facade.isClosable" [class.opacity-30]="!facade.isClosable"
                    class="absolute top-4 right-4 z-10 p-1.5 r-control-lg text-neutral-400 hover:text-white hover:bg-white/5 transition cursor-pointer bg-transparent border-none flex items-center justify-center">
              <lucide-icon name="x" class="h-4 w-4"></lucide-icon>
            </button>
            @if (facade.isBootstrapping) {
              <app-identity-onboarding-stepper [steps]="facade.steps" />
              <app-identity-stepper-error [message]="facade.bootstrapError" (retry)="facade.retry()" (cancel)="facade.cancel()" />
            } @else {
              <app-identity-login-form
                [username]="facade.username" [password]="facade.password"
                [isLoading]="facade.isBootstrapping" [errorMessage]="facade.errorMessage"
                (usernameChange)="facade.setUsername($event)" (passwordChange)="facade.setPassword($event)"
                (submit)="onSubmit($event)" (openPrivacy)="openPrivacy.emit()" />
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class LoginPageComponent implements OnInit, OnDestroy {
  @Input() autoOpen = false;
  @Output() openPrivacy = new EventEmitter<void>();

  readonly facade = inject(AuthFacade);
  /** Año real del reloj del sistema: nunca un copyright quemado. */
  readonly year = signal(new Date().getFullYear());

  ngOnInit(): void {
    this.facade.initialize();
    if (this.autoOpen) this.facade.openModal();
  }

  ngOnDestroy(): void {
    this.facade.destroy();
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    this.facade.login();
  }
}
