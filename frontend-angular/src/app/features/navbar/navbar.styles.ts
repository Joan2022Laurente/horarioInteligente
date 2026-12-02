/** Estilos encapsulados del navbar (Pro Dark Studio · UTOPIK). */
export const NAVBAR_STYLES = `
    .pill-navbar-root {
      position: sticky;
      top: 0;
      z-index: 40;
      width: 100%;
      background: rgba(10, 10, 12, 0.92);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--border-subtle);
      user-select: none;
    }
    .navbar-container {
      width: 100%;
      max-width: 1280px;
      margin: 0 auto;
      padding: 0 24px;
      height: 60px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .nav-left {
      display: flex;
      align-items: center;
      gap: 9px;
      flex-shrink: 0;
    }
    .brand-pulse-dot {
      width: 7px;
      height: 7px;
      border-radius: var(--r-circle);
      background: var(--accent-lime);
      flex-shrink: 0;
    }
    .brand-btn {
      background: transparent;
      border: none;
      cursor: pointer;
      padding: 0;
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }
    .brand-text {
      font-size: 14px;
      font-weight: 800;
      letter-spacing: -0.025em;
      color: var(--utopik-platinum);
      transition: opacity 0.15s ease;
    }
    .brand-btn:hover .brand-text {
      opacity: 0.82;
    }
    .nav-right {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .nav-links {
      display: flex;
      align-items: center;
      gap: 2px;
      padding: 3px;
      background: var(--surface-card);
      border: 1px solid var(--border-subtle);
      border-radius: var(--r-panel);
    }
    .tab-link {
      background: transparent;
      border: none;
      color: var(--text-muted);
      padding: 6px 13px;
      border-radius: var(--r-control-sm);
      font-size: 12.5px;
      font-weight: 600;
      letter-spacing: -0.01em;
      cursor: pointer;
      transition: color 0.15s ease, background-color 0.15s ease;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      white-space: nowrap;
    }
    .tab-link:hover {
      color: var(--utopik-platinum);
      background: var(--surface-subtle);
    }
    .tab-link.active {
      color: var(--utopik-onyx);
      background: var(--utopik-platinum);
      font-weight: 700;
    }
    .tab-ping-dot {
      width: 5px;
      height: 5px;
      border-radius: var(--r-circle);
      background: var(--accent-lime);
    }
    .copilot-btn {
      background: var(--utopik-carbon-black);
      border: 1px solid rgba(187, 244, 81, 0.32);
      border-radius: var(--r-button);
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 6px 13px;
      font-size: 12.5px;
      font-weight: 700;
      letter-spacing: -0.01em;
      color: var(--accent-lime);
      cursor: pointer;
      transition: background-color 0.15s ease, border-color 0.15s ease, transform 0.15s ease;
      white-space: nowrap;
    }
    .copilot-btn:hover {
      background: #25281f;
      border-color: rgba(187, 244, 81, 0.52);
    }
    .copilot-btn:active {
      transform: scale(0.97);
    }
    .account-pill {
      display: flex;
      align-items: center;
      gap: 7px;
      padding: 6px 12px;
      border-radius: var(--r-button);
      background: var(--surface-card);
      border: 1px solid var(--border-subtle);
      cursor: pointer;
      transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
    }
    .account-pill:hover {
      border-color: var(--border-medium);
      background: var(--surface-card-hover);
    }
    .account-pill.active {
      background: var(--utopik-platinum);
      border-color: var(--utopik-platinum);
    }
    .account-pill.active .account-code {
      color: var(--utopik-onyx);
      font-weight: 700;
    }
    .account-pill.active .account-dot {
      background: var(--utopik-onyx);
    }
    .account-dot {
      width: 6px;
      height: 6px;
      border-radius: var(--r-circle);
      background: var(--accent-lime);
      flex-shrink: 0;
    }
    .account-code {
      font-size: 11.5px;
      font-weight: 600;
      color: var(--utopik-platinum);
      letter-spacing: 0.02em;
    }
    :host {
      display: block;
    }

    /* Mobile Bottom Navigation Dock */
    .mobile-bottom-dock {
      display: none;
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      width: 100vw;
      z-index: 40;
      background: var(--utopik-onyx);
      border-top: 1px solid var(--border-subtle);
      padding: 6px 8px;
      padding-bottom: max(10px, env(safe-area-inset-bottom, 10px));
      box-shadow: none;
      transform: translateZ(0);
      -webkit-transform: translateZ(0);
      -webkit-tap-highlight-color: transparent;
    }

    .dock-container {
      display: flex;
      align-items: center;
      justify-content: space-around;
      max-width: 460px;
      margin: 0 auto;
      width: 100%;
      gap: 2px;
    }

    .dock-item {
      background: transparent;
      border: 1px solid transparent;
      display: flex;
      flex: 1;
      min-width: 0;
      flex-direction: column;
      align-items: center;
      gap: 3px;
      padding: 6px 3px;
      border-radius: var(--r-button);
      color: var(--text-muted);
      cursor: pointer;
      transition: color 0.15s ease, background-color 0.15s ease, border-color 0.15s ease, transform 0.15s ease;
      position: relative;
      touch-action: manipulation;
      user-select: none;
    }

    .dock-item:active {
      transform: scale(0.95);
    }

    .dock-icon-wrapper {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      height: 20px;
    }

    .dock-icon {
      width: 18px;
      height: 18px;
      transition: color 0.15s ease;
    }

    .dock-label {
      font-size: 8.5px;
      font-weight: 700;
      letter-spacing: 0.02em;
      text-transform: uppercase;
      transition: color 0.15s ease;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .dock-item.active {
      color: var(--utopik-onyx);
      background: var(--utopik-platinum);
      border-color: var(--utopik-platinum);
    }

    .dock-item.active .dock-icon {
      color: var(--utopik-onyx);
    }

    .dock-item.active .dock-label {
      color: var(--utopik-onyx);
      font-weight: 800;
    }

    .dock-ping-dot {
      position: absolute;
      top: -2px;
      right: -4px;
      width: 5px;
      height: 5px;
      border-radius: var(--r-circle);
      background: var(--accent-lime);
    }

    .copilot-dock-item {
      color: var(--accent-lime);
    }

    .copilot-orb-wrapper {
      position: relative;
    }

    .copilot-label {
      color: var(--accent-lime);
    }

    @media (max-width: 860px) {
      .navbar-container { padding: 0 16px; height: 56px; }
      .nav-links { display: none; }
      .copilot-btn { display: none; }
      .mobile-bottom-dock { display: block; }
    }
`;
