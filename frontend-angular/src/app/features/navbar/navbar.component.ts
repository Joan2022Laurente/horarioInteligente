import { Component, EventEmitter, Input, Output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '@data/services/auth.service';
import { MatrixOrbComponent } from '../../contexts/ai-gateway';
import { MobileBottomDockComponent } from './mobile-bottom-dock.component';
import { NAVBAR_STYLES } from './navbar.styles';
import { DESKTOP_NAV_TABS, NavigationTab } from './navbar.types';

export type { NavigationTab } from './navbar.types';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, MatrixOrbComponent, MobileBottomDockComponent],
  template: `
    <header class="pill-navbar-root">
      <div class="navbar-container">
        <!-- Left: Minimalist Studio Dot & Brand -->
        <div class="nav-left">
          <span class="brand-pulse-dot" aria-hidden="true"></span>
          <button
            type="button"
            class="brand-btn"
            aria-label="Ir al inicio"
            (click)="selectTab('today')"
          >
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
                [attr.aria-current]="activeTab === tab.id ? 'page' : null"
                (click)="selectTab(tab.id)"
              >
                <span>{{ tab.label }}</span>
                @if (tab.dot) {
                  <span class="tab-ping-dot" aria-hidden="true"></span>
                }
              </button>
            }
          </nav>

          <!-- Copilot Studio Action -->
          <button type="button" class="copilot-btn" (click)="openAiModal.emit()">
            <app-matrix-orb [size]="14" [state]="'idle'" [colorMode]="'monochrome'"></app-matrix-orb>
            <span>Copiloto</span>
          </button>

          <!-- Account First Name Indicator / Perfil -->
          <button
            type="button"
            class="account-pill"
            [class.active]="activeTab === 'profile'"
            [attr.aria-current]="activeTab === 'profile' ? 'page' : null"
            (click)="openSettings.emit()"
            title="Mi Perfil y Canales de Contacto"
          >
            <span class="account-dot" aria-hidden="true"></span>
            @if (firstNameLabel()) {
              <span class="account-code">{{ firstNameLabel() }}</span>
            }
          </button>
        </div>
      </div>
    </header>

    <!-- Mobile Bottom Navigation Dock (Modular 5-slot Studio Dock + Campus Sheet) -->
    <app-mobile-bottom-dock
      [activeTab]="activeTab"
      (tabChange)="selectTab($event)"
      (openAiModal)="openAiModal.emit()"
    ></app-mobile-bottom-dock>
  `,
  styles: [NAVBAR_STYLES],
})
export class NavbarComponent {
  @Input() activeTab: NavigationTab = 'today';
  @Output() tabChange = new EventEmitter<NavigationTab>();
  @Output() openAiModal = new EventEmitter<void>();
  @Output() openSettings = new EventEmitter<void>();

  readonly navTabs = DESKTOP_NAV_TABS;

  /** Único consumo reactivo de identidad: primer nombre desde el signal de AuthService. */
  readonly firstNameLabel = computed(() => {
    const student = this.authService.currentStudent();
    const raw = (student?.fullName || student?.name || '').trim();
    if (!raw) return '';
    const first = raw.split(/\s+/)[0];
    return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
  });

  constructor(public authService: AuthService) {}

  selectTab(tab: NavigationTab): void {
    this.tabChange.emit(tab);
  }
}
