import { Component, HostListener, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AvatarLabComponent } from './core/components/avatar-lab.component';
import { AuthService } from '@data/services/auth.service';
import { ScheduleService } from '@data/services/schedule.service';
import { NavbarComponent, NavigationTab } from './features/navbar/navbar.component';
// Strangler Fase 2: único punto de cambio de ruta (revertible en un commit).
import { TodayViewComponent } from './contexts/academic-today';
// Strangler Fase 3: único punto de cambio de ruta (revertible en un commit).
import { WeeklyScheduleViewComponent as WeeklyScheduleComponent } from './contexts/schedule-management';
// Strangler Fase 4: único punto de cambio de ruta (revertible en un commit).
import { SyllabusViewComponent } from './contexts/syllabus-catalog';
import { SettingsModalComponent } from './features/settings/settings-modal.component';
// Strangler Fase 6: único punto de cambio de ruta (revertible en un commit).
import { AiAssistantModalComponent } from './contexts/ai-gateway';
import { LandingPageComponent } from './features/landing/landing-page.component';
import { PrivacyPageComponent } from './features/privacy/privacy-page.component';
// Strangler Fase 6: único punto de cambio de ruta (revertible en un commit).
import { NetworkingViewComponent } from './contexts/networking';
// Strangler Fase 5: único punto de cambio de ruta (revertible en un commit).
import { MarketplaceViewComponent } from './contexts/marketplace';
// Strangler Fase 5: único punto de cambio de ruta (revertible en un commit).
import { ProfileViewComponent } from './contexts/profile';

import { UiFeedbackService } from './core/services/ui-feedback.service';
import { SurveyModalComponent } from './features/feedback/survey-modal.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    NavbarComponent,
    TodayViewComponent,
    WeeklyScheduleComponent,
    SyllabusViewComponent,
    SettingsModalComponent,
    AiAssistantModalComponent,
    LandingPageComponent,
    PrivacyPageComponent,
    NetworkingViewComponent,
    MarketplaceViewComponent,
    ProfileViewComponent,
    AvatarLabComponent,
    SurveyModalComponent
  ],
  template: `
 @if (showAvatarLab) {
 <app-avatar-lab (close)="closeAvatarLab()"></app-avatar-lab>
 } @else if (showPrivacy) {
 <app-privacy-page (goBack)="showPrivacy = false"></app-privacy-page>
 } @else if (!authService.isAuthenticated()) {
 <app-landing-page (openPrivacy)="showPrivacy = true"></app-landing-page>
 } @else {
 <div class="min-h-screen bg-[var(--utopik-onyx)] text-[var(--utopik-platinum)] flex flex-col font-sans selection:bg-[var(--utopik-green-yellow)] selection:text-[var(--utopik-onyx)]">
 <app-navbar 
 [activeTab]="activeTab"
 (tabChange)="activeTab = $event" 
 (openAiModal)="isAiModalOpen = true"
 (openSettings)="activeTab = 'profile'">
 </app-navbar>

 <main class="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-8">
 @if (activeTab === 'today') {
 <app-today-view (askAi)="openAiWithPrompt($event)"></app-today-view>
 } @else if (activeTab === 'weekly') {
 <app-weekly-schedule 
 (openAi)="openAiWithPrompt($event)"
 (openSyllabus)="openSyllabusForCourse($event)">
 </app-weekly-schedule>
 } @else if (activeTab === 'courses') {
 <app-syllabus-view [initialCourseToOpen]="selectedCourseForSyllabus" (askAi)="openAiWithPrompt($event)"></app-syllabus-view>
 } @else if (activeTab === 'networking') {
 <app-networking-view (askAi)="openAiWithPrompt($event)"></app-networking-view>
 } @else if (activeTab === 'marketplace') {
 <app-marketplace-view></app-marketplace-view>
 } @else if (activeTab === 'profile') {
 <app-profile-view></app-profile-view>
 }
 </main>

 <app-ai-assistant-modal 
 [isOpen]="isAiModalOpen" 
 [interval]="scheduleService.currentSchedule()"
 [initialPrompt]="aiPrompt"
 (close)="isAiModalOpen = false; aiPrompt = ''">
 </app-ai-assistant-modal>

 <app-settings-modal
 [isOpen]="isSettingsModalOpen"
 (close)="isSettingsModalOpen = false">
 </app-settings-modal>

 <button type="button" (click)="isSurveyOpen.set(true)"
         class="fixed bottom-5 left-5 z-40 inline-flex items-center gap-1.5 px-3 py-2 r-card border-0 bg-[var(--utopik-carbon-black)] text-[var(--utopik-green-yellow)] text-[11px] font-bold shadow-none cursor-pointer active:scale-[0.97] transition hover:opacity-90"
         aria-label="Abrir encuesta de opinión">
   Danos tu opinión
 </button>
 <app-survey-modal [isOpen]="isSurveyOpen()" (close)="isSurveyOpen.set(false)"></app-survey-modal>

 <!-- Contenedor flotante de notificaciones Toasts desacoplado -->
 <div class="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
 @for (toast of feedbackService.toasts(); track toast.id) {
 <div 
 class="pointer-events-auto flex items-center gap-3 px-4 py-3 r-card border-0 text-xs font-semibold transition-all duration-200"
 [ngClass]="{
 'bg-[var(--utopik-carbon-black)] text-[var(--utopik-green-yellow)]': toast.type === 'success',
 'bg-[var(--surface-card)] text-rose-300': toast.type === 'error',
 'bg-[var(--surface-card)] text-[var(--utopik-sandy-brown)]': toast.type === 'warning',
 'bg-[var(--surface-card)] text-[var(--utopik-platinum)]': toast.type === 'info'
 }"
 >
 <span class="flex-1">{{ toast.message }}</span>
 <button (click)="feedbackService.dismiss(toast.id)" aria-label="Cerrar notificación" class="text-[var(--text-muted)] hover:text-[var(--utopik-platinum)] border-none bg-transparent cursor-pointer p-0.5 text-[11px] font-sans tabular-nums">Cerrar</button>
 </div>
 }
 </div>
 </div>
 }
 `
})
export class AppComponent {
  readonly isSurveyOpen = signal(false);
  showPrivacy = false;
  showAvatarLab = typeof window !== 'undefined' && window.location.hash === '#avatar-lab';
  activeTab: NavigationTab = 'today';
  isAiModalOpen = false;
  isSettingsModalOpen = false;
  aiPrompt = '';
  selectedCourseForSyllabus = '';
  private scheduleRequestedForSession = false;

  constructor(
    public authService: AuthService,
    public scheduleService: ScheduleService,
    public feedbackService: UiFeedbackService
  ) {
    effect(() => {
      const authenticated = this.authService.isAuthenticated();
      if (authenticated && !this.scheduleRequestedForSession) {
        this.scheduleRequestedForSession = true;
        this.scheduleService.getSchedule().subscribe();
      } else if (!authenticated) {
        this.scheduleRequestedForSession = false;
      }
    });
  }

  @HostListener('window:hashchange')
  onHashChange(): void {
    if (typeof window !== 'undefined') {
      this.showAvatarLab = window.location.hash === '#avatar-lab';
    }
  }

  closeAvatarLab(): void {
    this.showAvatarLab = false;
    if (typeof window !== 'undefined') {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }

  openAiWithPrompt(prompt: string): void {
    this.aiPrompt = prompt;
    this.isAiModalOpen = true;
  }

  openSyllabusForCourse(courseName: string): void {
    this.selectedCourseForSyllabus = courseName;
    this.activeTab = 'courses';
  }
}
