/**
 * Estilos encapsulados del Mobile Bottom Dock (Pro Dark Studio · 0px Brutalist Minimalist).
 * Alinea su breakpoint (max-width: 767px) con el breakpoint `md:` de Tailwind en el App Shell.
 */
export const MOBILE_BOTTOM_DOCK_STYLES = `
  :host {
    display: contents;
  }

  /* ===================================================================== */
  /* 1. MOBILE BOTTOM DOCK (5-SLOT ARCHITECTURAL STUDIO GRID)              */
  /* ===================================================================== */
  .mobile-bottom-dock {
    display: none;
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    z-index: 45;
    background: rgba(10, 10, 12, 0.94);
    backdrop-filter: blur(20px) saturate(140%);
    -webkit-backdrop-filter: blur(20px) saturate(140%);
    border-top: 1px solid var(--border-subtle);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
    padding: 0 6px max(8px, env(safe-area-inset-bottom, 8px));
    transform: translateZ(0);
    -webkit-transform: translateZ(0);
    -webkit-tap-highlight-color: transparent;
  }

  .dock-rail-frame {
    position: relative;
    max-width: 520px;
    margin: 0 auto;
    width: 100%;
  }

  /* Indicador deslizante de precisión de 2px en el borde superior */
  .dock-active-rail {
    position: absolute;
    top: -1px;
    left: 0;
    width: 20%;
    height: 2px;
    background: var(--utopik-platinum);
    pointer-events: none;
    z-index: 3;
    transition:
      transform 260ms cubic-bezier(0.22, 1, 0.36, 1),
      background-color 180ms ease,
      opacity 180ms ease;
    will-change: transform;
  }

  .dock-active-rail.is-campus-open {
    background: var(--accent-lime);
  }

  .dock-active-rail.is-hidden {
    opacity: 0;
  }

  .dock-grid {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    align-items: stretch;
    gap: 2px;
    padding-top: 4px;
  }

  .dock-item {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-height: 54px;
    padding: 7px 4px 6px;
    background: transparent;
    border: none;
    border-radius: 0px;
    color: var(--text-muted);
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    transition:
      color 160ms ease,
      background-color 160ms ease,
      transform 140ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .dock-item:active {
    transform: scale(0.95);
  }

  .dock-item:focus-visible {
    outline: 1px solid var(--accent-lime);
    outline-offset: -2px;
  }

  .dock-icon-wrap {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
  }

  .dock-icon {
    width: 19px;
    height: 19px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1), color 160ms ease;
  }

  .dock-label {
    font-size: 10px;
    line-height: 1;
    font-weight: 700;
    letter-spacing: 0.03em;
    text-transform: uppercase;
    white-space: nowrap;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* Estado activo invertido Platinum (coherente con el segmented navbar de escritorio) */
  .dock-item.active {
    background: var(--utopik-platinum);
    color: var(--utopik-onyx);
  }

  .dock-item.active .dock-icon {
    color: var(--utopik-onyx);
    transform: translateY(-0.5px);
  }

  .dock-item.active .dock-label {
    color: var(--utopik-onyx);
    font-weight: 800;
  }

  .dock-live-dot {
    position: absolute;
    top: 0;
    right: -3px;
    width: 5px;
    height: 5px;
    border-radius: var(--r-circle);
    background: var(--accent-lime);
  }

  .dock-item.active .dock-live-dot {
    background: var(--utopik-onyx);
  }

  /* ===================================================================== */
  /* 2. CENTER HERO AI TRIGGER (CARBON BLACK + LIME HAIRLINE)              */
  /* ===================================================================== */
  .dock-ai-trigger {
    background: var(--utopik-carbon-black);
    color: var(--accent-lime);
    box-shadow: inset 0 2px 0 var(--accent-lime);
  }

  .dock-ai-trigger .dock-label {
    color: var(--accent-lime);
    font-weight: 800;
    letter-spacing: 0.08em;
  }

  .dock-ai-trigger:active {
    background: #23271c;
  }

  /* Estado Campus abierto */
  .dock-item.is-sheet-open {
    background: var(--surface-card);
    color: var(--accent-lime);
  }

  .dock-item.is-sheet-open .dock-icon,
  .dock-item.is-sheet-open .dock-label {
    color: var(--accent-lime);
  }

  /* ===================================================================== */
  /* 3. CAMPUS COMMAND SHEET (BRUTALIST OVERLAY ANCHORED ABOVE DOCK)       */
  /* ===================================================================== */
  .campus-backdrop {
    display: none;
    position: fixed;
    inset: 0;
    z-index: 44;
    background: rgba(5, 5, 7, 0.72);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    animation: dockFadeIn 180ms ease-out;
  }

  .campus-sheet {
    display: none;
    position: fixed;
    left: 0;
    right: 0;
    bottom: calc(66px + max(8px, env(safe-area-inset-bottom, 8px)));
    z-index: 46;
    max-width: 520px;
    margin: 0 auto;
    background: #0f1014;
    border-top: 1px solid var(--border-medium);
    border-bottom: 1px solid var(--border-subtle);
    padding: 14px 14px 16px;
    animation: dockSheetRise 220ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .campus-sheet-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 10px;
    margin-bottom: 10px;
    border-bottom: 1px solid var(--border-subtle);
  }

  .campus-eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-size: 10.5px;
    font-weight: 800;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--text-muted);
  }

  .campus-eyebrow-dot {
    width: 6px;
    height: 6px;
    border-radius: var(--r-circle);
    background: var(--accent-lime);
  }

  .campus-close-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    background: var(--surface-subtle);
    border: none;
    border-radius: 0px;
    color: var(--text-muted);
    cursor: pointer;
    touch-action: manipulation;
    transition: background-color 140ms ease, color 140ms ease;
  }

  .campus-close-btn:active {
    background: var(--surface-card-hover);
    color: var(--utopik-platinum);
  }

  .campus-list {
    display: grid;
    gap: 6px;
  }

  .campus-row {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px;
    background: var(--surface-card);
    border: none;
    border-radius: 0px;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
    transition: background-color 150ms ease, transform 140ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .campus-row:active {
    transform: scale(0.985);
    background: var(--surface-card-hover);
  }

  .campus-row.active {
    background: var(--utopik-platinum);
  }

  .campus-row-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    flex-shrink: 0;
    background: var(--surface-subtle);
    color: var(--utopik-platinum);
  }

  .campus-row.active .campus-row-icon {
    background: var(--utopik-onyx);
    color: var(--accent-lime);
  }

  .campus-row-copy {
    min-width: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .campus-row-title {
    font-size: 13px;
    font-weight: 800;
    letter-spacing: -0.015em;
    color: var(--utopik-platinum);
    line-height: 1.2;
  }

  .campus-row-sub {
    font-size: 11px;
    color: var(--text-muted);
    line-height: 1.3;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .campus-row.active .campus-row-title {
    color: var(--utopik-onyx);
  }

  .campus-row.active .campus-row-sub {
    color: rgba(10, 10, 12, 0.72);
  }

  .campus-row-badge {
    font-size: 9.5px;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    padding: 3px 7px;
    background: var(--utopik-onyx);
    color: var(--accent-lime);
    flex-shrink: 0;
  }

  .campus-row-chevron {
    width: 16px;
    height: 16px;
    color: var(--text-muted);
    flex-shrink: 0;
  }

  @keyframes dockFadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  @keyframes dockSheetRise {
    from {
      opacity: 0;
      transform: translateY(14px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @media (max-width: 767px) {
    .mobile-bottom-dock,
    .campus-backdrop,
    .campus-sheet {
      display: block;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .dock-active-rail,
    .dock-item,
    .dock-icon,
    .campus-backdrop,
    .campus-sheet,
    .campus-row {
      animation: none !important;
      transition: none !important;
    }
  }
`;
