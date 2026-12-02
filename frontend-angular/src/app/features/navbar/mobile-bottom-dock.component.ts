import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { MatrixOrbComponent } from '../../contexts/ai-gateway';
import { MOBILE_BOTTOM_DOCK_STYLES } from './mobile-bottom-dock.styles';
import {
  MOBILE_CAMPUS_ITEMS,
  MOBILE_DOCK_LEFT_TABS,
  MOBILE_DOCK_RIGHT_TAB,
  NavigationTab,
} from './navbar.types';

/**
 * Barra inferior móvil modular de 5 posiciones con disparador central de IA
 * y sheet arquitectónico de Campus (Study Match, Marketplace, Perfil).
 */
@Component({
  selector: 'app-mobile-bottom-dock',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, MatrixOrbComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [MOBILE_BOTTOM_DOCK_STYLES],
  template: `
    @if (isCampusOpen()) {
      <div
        class="campus-backdrop"
        aria-hidden="true"
        (click)="closeCampus()"
      ></div>

      <section
        id="mobile-campus-sheet"
        class="campus-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Accesos de Campus UTP"
      >
        <div class="campus-sheet-head">
          <span class="campus-eyebrow">
            <span class="campus-eyebrow-dot" aria-hidden="true"></span>
            <span>Campus UTP</span>
          </span>
          <button
            type="button"
            class="campus-close-btn"
            aria-label="Cerrar menú Campus"
            (click)="closeCampus()"
          >
            <lucide-icon name="x" class="h-4 w-4" aria-hidden="true"></lucide-icon>
          </button>
        </div>

        <div class="campus-list" role="menu">
          @for (item of campusItems; track item.id) {
            <button
              type="button"
              role="menuitem"
              class="campus-row"
              [class.active]="activeTab() === item.id"
              [attr.aria-current]="activeTab() === item.id ? 'page' : null"
              (click)="selectFromCampus(item.id)"
            >
              <span class="campus-row-icon" aria-hidden="true">
                <lucide-icon [name]="item.icon" class="h-4 w-4"></lucide-icon>
              </span>
              <span class="campus-row-copy">
                <span class="campus-row-title">{{ item.label }}</span>
                @if (item.subtitle) {
                  <span class="campus-row-sub">{{ item.subtitle }}</span>
                }
              </span>
              @if (activeTab() === item.id) {
                <span class="campus-row-badge">Activo</span>
              } @else {
                <lucide-icon
                  name="chevron-right"
                  class="campus-row-chevron"
                  aria-hidden="true"
                ></lucide-icon>
              }
            </button>
          }
        </div>
      </section>
    }

    <nav class="mobile-bottom-dock" aria-label="Navegación móvil">
      <div class="dock-rail-frame">
        <div
          class="dock-active-rail"
          aria-hidden="true"
          [class.is-hidden]="activeSlotIndex() < 0"
          [class.is-campus-open]="isCampusOpen()"
          [style.transform]="'translateX(' + activeSlotIndex() * 100 + '%)'"
        ></div>

        <div class="dock-grid">
          <!-- Slots 1 y 2: Hoy & Horario -->
          @for (tab of leftTabs; track tab.id) {
            <button
              type="button"
              class="dock-item"
              [class.active]="!isCampusOpen() && activeTab() === tab.id"
              [attr.aria-current]="activeTab() === tab.id ? 'page' : null"
              (click)="selectPrimary(tab.id)"
            >
              <span class="dock-icon-wrap" aria-hidden="true">
                <lucide-icon [name]="tab.icon" class="dock-icon"></lucide-icon>
                @if (tab.dot) {
                  <span class="dock-live-dot"></span>
                }
              </span>
              <span class="dock-label">{{ tab.mobileLabel }}</span>
            </button>
          }

          <!-- Slot 3 (Centro): Disparador Hero IA -->
          <button
            type="button"
            class="dock-item dock-ai-trigger"
            aria-label="Abrir Copiloto IA"
            (click)="triggerAi()"
          >
            <span class="dock-icon-wrap" aria-hidden="true">
              <app-matrix-orb
                [size]="18"
                [state]="'idle'"
                [colorMode]="'lime'"
              ></app-matrix-orb>
            </span>
            <span class="dock-label">IA</span>
          </button>

          <!-- Slot 4: Cursos -->
          <button
            type="button"
            class="dock-item"
            [class.active]="!isCampusOpen() && activeTab() === rightTab.id"
            [attr.aria-current]="activeTab() === rightTab.id ? 'page' : null"
            (click)="selectPrimary(rightTab.id)"
          >
            <span class="dock-icon-wrap" aria-hidden="true">
              <lucide-icon [name]="rightTab.icon" class="dock-icon"></lucide-icon>
            </span>
            <span class="dock-label">{{ rightTab.mobileLabel }}</span>
          </button>

          <!-- Slot 5: Campus (Study Match, Marketplace y Perfil) -->
          <button
            type="button"
            class="dock-item"
            [class.active]="!isCampusOpen() && isCampusTabActive()"
            [class.is-sheet-open]="isCampusOpen()"
            [attr.aria-expanded]="isCampusOpen()"
            aria-controls="mobile-campus-sheet"
            aria-haspopup="dialog"
            (click)="toggleCampus()"
          >
            <span class="dock-icon-wrap" aria-hidden="true">
              <lucide-icon
                [name]="campusSlotIcon()"
                class="dock-icon"
              ></lucide-icon>
              @if (isCampusTabActive() && !isCampusOpen()) {
                <span class="dock-live-dot"></span>
              }
            </span>
            <span class="dock-label">{{ campusSlotLabel() }}</span>
          </button>
        </div>
      </div>
    </nav>
  `,
})
export class MobileBottomDockComponent {
  readonly activeTab = input.required<NavigationTab>();
  readonly tabChange = output<NavigationTab>();
  readonly openAiModal = output<void>();

  readonly leftTabs = MOBILE_DOCK_LEFT_TABS;
  readonly rightTab = MOBILE_DOCK_RIGHT_TAB;
  readonly campusItems = MOBILE_CAMPUS_ITEMS;

  readonly isCampusOpen = signal(false);

  readonly isCampusTabActive = computed(() => {
    const current = this.activeTab();
    return current === 'networking' || current === 'marketplace';
  });

  readonly campusSlotLabel = computed(() => {
    const current = this.activeTab();
    if (current === 'networking') return 'Match';
    if (current === 'marketplace') return 'Tienda';
    return 'Campus';
  });

  readonly campusSlotIcon = computed(() => {
    if (this.isCampusOpen()) return 'x';
    const current = this.activeTab();
    if (current === 'networking') return 'users';
    if (current === 'marketplace') return 'store';
    return 'grid-2x2';
  });

  readonly activeSlotIndex = computed(() => {
    if (this.isCampusOpen()) return 4;
    switch (this.activeTab()) {
      case 'today':
        return 0;
      case 'weekly':
        return 1;
      case 'courses':
        return 3;
      case 'networking':
      case 'marketplace':
        return 4;
      default:
        return -1;
    }
  });

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.isCampusOpen()) {
      this.closeCampus();
    }
  }

  selectPrimary(tab: NavigationTab): void {
    this.isCampusOpen.set(false);
    this.tabChange.emit(tab);
  }

  toggleCampus(): void {
    this.isCampusOpen.update((open) => !open);
  }

  closeCampus(): void {
    this.isCampusOpen.set(false);
  }

  selectFromCampus(tab: NavigationTab): void {
    this.isCampusOpen.set(false);
    this.tabChange.emit(tab);
  }

  triggerAi(): void {
    this.isCampusOpen.set(false);
    this.openAiModal.emit();
  }
}
