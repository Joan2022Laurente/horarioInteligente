/** Estilos encapsulados del header superior (Viggle Studio Brutalist Minimalist · UTOPIK). */
export const NAVBAR_STYLES = `
    :host {
      display: block;
    }
    .pill-navbar-root {
      position: sticky;
      top: 0;
      z-index: 40;
      width: 100%;
      background: rgba(10, 10, 12, 0.94);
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
      height: 58px;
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
      gap: 0;
      padding: 0;
      background: var(--surface-card);
      border: none;
      border-radius: 0px;
    }
    .tab-link {
      background: transparent;
      border: none;
      color: var(--text-muted);
      padding: 8px 16px;
      border-radius: 0px;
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
    .tab-link.active .tab-ping-dot {
      background: var(--utopik-onyx);
    }
    .copilot-btn {
      background: var(--utopik-carbon-black);
      border: none;
      border-radius: 0px;
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 8px 14px;
      font-size: 12.5px;
      font-weight: 700;
      letter-spacing: -0.01em;
      color: var(--accent-lime);
      cursor: pointer;
      transition: background-color 0.15s ease, transform 0.15s ease;
      white-space: nowrap;
    }
    .copilot-btn:hover {
      background: #25281f;
    }
    .copilot-btn:active {
      transform: scale(0.97);
    }
    .account-pill {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 8px 13px;
      border-radius: 0px;
      background: var(--surface-card);
      border: none;
      cursor: pointer;
      touch-action: manipulation;
      transition: background-color 0.15s ease, color 0.15s ease, transform 0.15s ease;
    }
    .account-pill:hover {
      background: var(--surface-card-hover);
    }
    .account-pill:active {
      transform: scale(0.97);
    }
    .account-pill.active {
      background: var(--utopik-platinum);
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
      font-variant-numeric: tabular-nums;
    }

    /* Compact tablet range (768px - 960px) para evitar desborde antes del breakpoint móvil */
    @media (max-width: 960px) {
      .navbar-container { padding: 0 16px; gap: 10px; }
      .nav-right { gap: 8px; }
      .tab-link { padding: 8px 11px; font-size: 12px; }
      .copilot-btn { padding: 8px 11px; font-size: 12px; }
      .account-pill { padding: 8px 10px; }
    }

    /* Breakpoint móvil alineado 1:1 con Tailwind md: (768px) */
    @media (max-width: 767px) {
      .navbar-container { padding: 0 16px; height: 54px; }
      .nav-links { display: none; }
      .copilot-btn { display: none; }
    }
`;
