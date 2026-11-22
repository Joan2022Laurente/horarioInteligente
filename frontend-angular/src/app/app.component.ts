import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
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
    ProfileViewComponent
  ],
  template: `
    @if (showPrivacy) {
      <app-privacy-page (goBack)="showPrivacy = false"></app-privacy-page>
    } @else if (!authService.isAuthenticated()) {
      <app-landing-page (openPrivacy)="showPrivacy = true"></app-landing-page>
    } @else {
      <div class="min-h-screen bg-[#070709] text-white flex flex-col font-sans selection:bg-[var(--accent-lime)] selection:text-black">
        <app-navbar 
          [activeTab]="activeTab"
          (tabChange)="activeTab = $event" 
          (openAiModal)="isAiModalOpen = true"
          (openSettings)="activeTab = 'profile'">
        </app-navbar>

        <main class="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-6">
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

        <!-- Contenedor flotante de notificaciones Toasts desacoplado -->
        <div class="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
          @for (toast of feedbackService.toasts(); track toast.id) {
            <div 
              class="pointer-events-auto flex items-center gap-3 px-4 py-3 r-card border text-xs font-semibold shadow-2xl backdrop-blur-xl transition-all duration-300 animate-in fade-in slide-in-from-bottom-2"
              [ngClass]="{
                'bg-emerald-950/90 border-emerald-500/30 text-emerald-200': toast.type === 'success',
                'bg-rose-950/90 border-rose-500/30 text-rose-200': toast.type === 'error',
                'bg-amber-950/90 border-amber-500/30 text-amber-200': toast.type === 'warning',
                'bg-[#16161a]/95 border-white/15 text-neutral-200': toast.type === 'info'
              }"
            >
              <span class="flex-1">{{ toast.message }}</span>
              <button (click)="feedbackService.dismiss(toast.id)" aria-label="Cerrar notificación" class="text-white/60 hover:text-white border-none bg-transparent cursor-pointer p-0.5 text-[11px]">Cerrar</button>
            </div>
          }
        </div>
      </div>
    }
  `
})
export class AppComponent implements OnInit {
  showPrivacy = false;
  activeTab: NavigationTab = 'today';
  isAiModalOpen = false;
  isSettingsModalOpen = false;
  aiPrompt = '';
  selectedCourseForSyllabus = '';

  constructor(
    public authService: AuthService,
    public scheduleService: ScheduleService,
    public feedbackService: UiFeedbackService
  ) {}

  ngOnInit(): void {
    // Cargar y verificar horario del estudiante autenticado
    if (this.authService.isAuthenticated()) {
      this.scheduleService.getSchedule().subscribe();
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

