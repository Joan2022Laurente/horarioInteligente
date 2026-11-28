/** Estilos encapsulados del navbar (tokens de :root). */
export const NAVBAR_STYLES = `
    .pill-navbar-root {
      position: sticky;
      top: 0;
      z-index: 40;
      width: 100%;
      background: rgba(7, 7, 9, 0.72);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      user-select: none;
    }
    .navbar-container {
      width: 100%;
      max-width: 1280px;
      margin: 0 auto;
      padding: 0 24px;
      height: 68px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
    }
    .nav-left {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-shrink: 0;
    }
    .brand-pulse-dot {
      width: 7px;
      height: 7px;
      border-radius: var(--r-circle);
      background: var(--accent-lime);
      animation: pulse-dot 2s infinite;
    }
    .brand-btn {
      background: transparent;
      border: none;
      cursor: pointer;
      padding: 0;
    }
    .brand-text {
      font-size: 14px;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: var(--foreground);
      transition: opacity 0.15s ease;
    }
    .brand-btn:hover .brand-text {
      opacity: 0.8;
    }
    .nav-right {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .nav-links {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .tab-link {
      background: transparent;
      border: none;
      color: var(--text-muted);
      padding: 7px 14px;
      border-radius: var(--r-pill);
      font-size: 13px;
      font-weight: 500;
      letter-spacing: -0.01em;
      cursor: pointer;
      transition: color 0.15s ease, background-color 0.15s ease;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .tab-link:hover {
      color: var(--foreground);
      background: var(--surface-subtle);
    }
    .tab-link.active {
      color: var(--foreground);
      background: var(--surface-subtle);
      font-weight: 600;
    }
    .tab-ping-dot {
      width: 5px;
      height: 5px;
      border-radius: var(--r-circle);
      background: var(--accent-lime);
      animation: ping 1.5s infinite;
    }
    .copilot-btn {
      background: var(--foreground);
      border: none;
      border-radius: var(--r-pill);
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 7px 16px;
      margin-left: 6px;
      font-size: 13px;
      font-weight: 700;
      letter-spacing: -0.01em;
      color: var(--bg-main);
      cursor: pointer;
      transition: opacity 0.15s ease, transform 0.15s ease;
    }
    .copilot-btn:hover {
      opacity: 0.9;
    }
    .copilot-btn:active {
      transform: scale(0.97);
    }
    .account-pill {
      display: flex;
      align-items: center;
      gap: 7px;
      padding: 7px 14px;
      border-radius: var(--r-pill);
      background: var(--surface-card);
      border: 1px solid var(--border-subtle);
      cursor: pointer;
      transition: border-color 0.15s ease, background-color 0.15s ease;
    }
    .account-pill:hover {
      border-color: var(--border-medium);
      background: var(--surface-card-hover);
    }
    .account-pill.active {
      border-color: var(--accent-lime);
    }
    .account-pill.active .account-code {
      color: var(--accent-lime);
      font-weight: 700;
    }
    .account-dot {
      width: 6px;
      height: 6px;
      border-radius: var(--r-circle);
      background: var(--accent-lime);
    }
    .account-code {
      font-size: 12px;
      font-weight: 600;
      color: var(--foreground);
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
      background: rgba(10, 10, 14, 0.96);
      backdrop-filter: blur(24px);
      -webkit-backdrop-filter: blur(24px);
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      padding: 6px 12px;
      padding-bottom: max(12px, env(safe-area-inset-bottom, 12px));
      box-shadow: 0 -10px 30px rgba(0, 0, 0, 0.6);
      transform: translateZ(0);
      -webkit-transform: translateZ(0);
      -webkit-tap-highlight-color: transparent;
    }

    .dock-container {
      display: flex;
      align-items: center;
      justify-content: space-around;
      max-width: 440px;
      margin: 0 auto;
      width: 100%;
    }

    .dock-item {
      background: transparent;
      border: none;
      display: flex;
      flex: 1;
      min-width: 0;
      flex-direction: column;
      align-items: center;
      gap: 3px;
      padding: 6px 4px;
      border-radius: 12px;
      color: #71717a;
      cursor: pointer;
      transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      position: relative;
      touch-action: manipulation;
      user-select: none;
    }

    .dock-item:active {
      transform: scale(0.92);
    }

    .dock-icon-wrapper {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      height: 22px;
    }

    .dock-icon {
      width: 20px;
      height: 20px;
      transition: color 0.2s, transform 0.2s;
    }

    .dock-label {
      font-size: 8px;
      font-weight: 700;
      letter-spacing: 0.01em;
      text-transform: uppercase;
      transition: color 0.2s;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .dock-item.active {
      color: #ffffff;
    }

    .dock-item.active .dock-icon {
      color: var(--accent-lime, #d4ff00);
      transform: translateY(-1px);
    }

    .dock-item.active .dock-label {
      color: #ffffff;
      font-weight: 800;
    }

    .dock-ping-dot {
      position: absolute;
      top: -2px;
      right: -4px;
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: var(--accent-lime, #d4ff00);
      animation: ping 1.5s infinite;
    }

    .copilot-dock-item {
      color: #a1a1aa;
    }

    .copilot-orb-wrapper {
      position: relative;
    }

    .copilot-label {
      background: linear-gradient(135deg, #ffffff 0%, #a1a1aa 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }

    @media (max-width: 860px) {
      .nav-links { display: none; }
      .mobile-bottom-dock { display: block; }
    }
`;
