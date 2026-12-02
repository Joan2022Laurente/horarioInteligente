import { Component, EventEmitter, Input, Output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '@data/services/auth.service';
import { MatrixOrbComponent } from '../../contexts/ai-gateway';
import { NAVBAR_STYLES } from './navbar.styles';

export type NavigationTab = 'today' | 'weekly' | 'courses' | 'networking' | 'marketplace' | 'profile';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, MatrixOrbComponent],
  template: `
    <header class="pill-navbar-root">
      <div class="navbar-container">
        
        <!-- Left: Minimalist Studio Dot & Brand -->
        <div class="nav-left">
          <span class="brand-pulse-dot"></span>
          <button class="brand-btn" (click)="selectTab('today')">
            <span class="brand-text">UTP</span>
          </button>
        </div>

        <!-- Right: Studio Segmented Navigation + Copilot + Account -->
        <div class="nav-right">
          <nav class="nav-links" aria-label="Navegación principal">
            @for (tab of navTabs; track tab.id) {
              <button 
                type="button"
                class="tab-link" 
                [class.active]="activeTab === tab.id"
                (click)="selectTab(tab.id)"
              >
                <span>{{ tab.label }}</span>
                @if (tab.dot) {
                  <span class="tab-ping-dot"></span>
                }
              </button>
            }
          </nav>

          <!-- Copilot Studio Action -->
          <button type="button" class="copilot-btn" (click)="openAiModal.emit()">
            <app-matrix-orb [size]="14" [state]="'idle'" [colorMode]="'monochrome'"></app-matrix-orb>
            <span>Copiloto</span>
          </button>

          <!-- Account Code Indicator / Perfil -->
          <div 
            class="account-pill" 
            [class.active]="activeTab === 'profile'"
            (click)="selectTab('profile')" 
            title="Mi Perfil y Canales de Contacto"
          >
            <span class="account-dot"></span>
            @if (codeLabel()) { <span class="account-code mono">{{ codeLabel() }}</span> }
          </div>
        </div>

      </div>
    </header>

    <!-- Mobile Bottom Navigation Dock (Fixed to viewport bottom) -->
    <nav class="mobile-bottom-dock" aria-label="Navegación móvil">
      <div class="dock-container">
        @for (tab of navTabs; track tab.id) {
          <button 
            type="button"
            class="dock-item" 
            [class.active]="activeTab === tab.id"
            (click)="selectTab(tab.id)"
          >
            <div class="dock-icon-wrapper">
              @if (tab.id === 'today') {
                <lucide-icon name="calendar-check" class="dock-icon"></lucide-icon>
              } @else if (tab.id === 'weekly') {
                <lucide-icon name="calendar" class="dock-icon"></lucide-icon>
              } @else if (tab.id === 'courses') {
                <lucide-icon name="book-open" class="dock-icon"></lucide-icon>
              } @else if (tab.id === 'networking') {
                <lucide-icon name="users" class="dock-icon"></lucide-icon>
              } @else if (tab.id === 'marketplace') {
                <lucide-icon name="shopping-bag" class="dock-icon"></lucide-icon>
              }
              @if (tab.dot) {
                <span class="dock-ping-dot"></span>
              }
            </div>
            <span class="dock-label">{{ tab.mobileLabel || tab.label }}</span>
          </button>
        }

        <!-- Mobile Copilot Button -->
        <button type="button" class="dock-item copilot-dock-item" (click)="openAiModal.emit()">
          <div class="dock-icon-wrapper copilot-orb-wrapper">
            <app-matrix-orb [size]="16" [state]="'idle'" [colorMode]="'monochrome'"></app-matrix-orb>
          </div>
          <span class="dock-label copilot-label">IA</span>
        </button>

        <!-- Mobile Profile Button -->
        <button 
          type="button"
          class="dock-item" 
          [class.active]="activeTab === 'profile'"
          (click)="selectTab('profile')"
        >
          <div class="dock-icon-wrapper">
            <lucide-icon name="user" class="dock-icon"></lucide-icon>
          </div>
          <span class="dock-label">Perfil</span>
        </button>
      </div>
    </nav>
  `,
  styles: [NAVBAR_STYLES],
})
export class NavbarComponent {
  @Input() activeTab: NavigationTab = 'today';
  @Output() tabChange = new EventEmitter<NavigationTab>();
  @Output() openAiModal = new EventEmitter<void>();
  @Output() openSettings = new EventEmitter<void>();

  navTabs: { id: NavigationTab; label: string; mobileLabel?: string; dot?: boolean }[] = [
    { id: 'today',       label: 'Hoy' },
    { id: 'weekly',      label: 'Horario' },
    { id: 'courses',     label: 'Cursos' },
    { id: 'networking',  label: 'Match' },
    { id: 'marketplace', label: 'Marketplace', mobileLabel: 'Tienda' },
  ];

  /** Único consumo reactivo de identidad: signal del AuthService. */
  readonly codeLabel = computed(() => {
    const student = this.authService.currentStudent();
    return (student?.studentCode || student?.username || '').trim();
  });

  constructor(public authService: AuthService) {}

  selectTab(tab: NavigationTab): void {
    this.activeTab = tab;
    this.tabChange.emit(tab);
  }
}
