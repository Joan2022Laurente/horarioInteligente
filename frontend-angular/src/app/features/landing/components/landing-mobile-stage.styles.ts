/**
 * Estilos encapsulados del escenario visual móvil (Pro Dark Studio · 0px Brutalist Minimalist).
 * Solo animaciones GPU-only (transform + opacity) con soporte para prefers-reduced-motion.
 */
export const LANDING_MOBILE_STAGE_STYLES = `
  :host {
    display: block;
    width: 100%;
  }

  .mobile-stage-frame {
    position: relative;
    width: 100%;
    background: var(--utopik-platinum);
    color: var(--utopik-onyx);
    padding: 14px;
    border-radius: 0px;
    overflow: hidden;
    select: none;
    user-select: none;
    -webkit-user-select: none;
  }

  /* Barra superior de metadatos tipo consola editorial */
  .stage-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-bottom: 10px;
    margin-bottom: 10px;
    border-bottom: 1px solid rgba(10, 10, 12, 0.12);
  }

  .stage-kicker {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 10px;
    font-weight: 900;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--utopik-onyx);
  }

  .stage-kicker-dot {
    width: 6px;
    height: 6px;
    border-radius: 9999px;
    background: var(--utopik-onyx);
    flex-shrink: 0;
  }

  .stage-kicker-dot.is-lime {
    background: var(--utopik-onyx);
    box-shadow: 0 0 0 3px var(--utopik-green-yellow);
  }

  .stage-badge {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 8px;
    font-size: 9.5px;
    font-weight: 900;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    border-radius: 0px;
    background: var(--utopik-onyx);
    color: var(--utopik-green-yellow);
  }

  .stage-badge.is-lime {
    background: var(--utopik-green-yellow);
    color: var(--utopik-onyx);
  }

  /* ===================================================================== */
  /* SECTOR 0: HERO BENTO OS                                               */
  /* ===================================================================== */
  .hero-bento {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: 8px;
  }

  .bento-tile {
    padding: 13px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    min-height: 118px;
    border-radius: 0px;
    opacity: 0;
    transform: translate3d(0, 14px, 0) scale(0.985);
    transition:
      opacity 460ms cubic-bezier(0.22, 1, 0.36, 1),
      transform 520ms cubic-bezier(0.22, 1, 0.36, 1);
    will-change: transform, opacity;
  }

  .is-visible .bento-tile {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }

  .is-visible .bento-tile:nth-child(1) { transition-delay: 40ms; }
  .is-visible .bento-tile:nth-child(2) { transition-delay: 110ms; }
  .is-visible .bento-tile:nth-child(3) { transition-delay: 180ms; }
  .is-visible .bento-tile:nth-child(4) { transition-delay: 250ms; }

  .bento-lime {
    grid-column: span 7;
    background: var(--utopik-green-yellow);
    color: var(--utopik-onyx);
  }

  .bento-carbon {
    grid-column: span 5;
    background: var(--utopik-carbon-black);
    color: var(--utopik-platinum);
  }

  .bento-sandy {
    grid-column: span 5;
    background: var(--utopik-sandy-brown);
    color: var(--utopik-onyx);
  }

  .bento-onyx {
    grid-column: span 7;
    background: var(--utopik-onyx);
    color: var(--utopik-platinum);
  }

  .pulse-live-dot {
    position: relative;
    width: 7px;
    height: 7px;
    border-radius: 9999px;
    background: var(--utopik-green-yellow);
    flex-shrink: 0;
  }

  .pulse-live-dot::after {
    content: '';
    position: absolute;
    inset: -3px;
    border-radius: 9999px;
    border: 1.5px solid var(--utopik-green-yellow);
    animation: utopikRadarPing 2.1s cubic-bezier(0.22, 1, 0.36, 1) infinite;
  }

  /* ===================================================================== */
  /* SECTOR 1: HORARIO INTERACTIVO                                         */
  /* ===================================================================== */
  .day-strip {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    background: rgba(10, 10, 12, 0.08);
    margin-bottom: 10px;
  }

  .day-btn {
    padding: 9px 0;
    border: none;
    border-radius: 0px;
    background: transparent;
    color: #323339;
    font-size: 11px;
    font-weight: 900;
    cursor: pointer;
    touch-action: manipulation;
    transition: background-color 150ms ease, color 150ms ease, transform 120ms ease;
  }

  .day-btn:active {
    transform: scale(0.94);
  }

  .day-btn.active {
    background: var(--utopik-onyx);
    color: var(--utopik-green-yellow);
  }

  .schedule-stack {
    display: grid;
    gap: 8px;
  }

  .stage-card {
    opacity: 0;
    transform: translate3d(0, 14px, 0);
    transition:
      opacity 440ms cubic-bezier(0.22, 1, 0.36, 1),
      transform 500ms cubic-bezier(0.22, 1, 0.36, 1);
    will-change: transform, opacity;
  }

  .is-visible .stage-card {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }

  .is-visible .stage-card:nth-child(1) { transition-delay: 50ms; }
  .is-visible .stage-card:nth-child(2) { transition-delay: 130ms; }
  .is-visible .stage-card:nth-child(3) { transition-delay: 210ms; }

  .session-hero-card {
    padding: 15px;
    background: var(--utopik-green-yellow);
    color: var(--utopik-onyx);
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .session-progress-track {
    width: 100%;
    height: 3px;
    background: rgba(10, 10, 12, 0.16);
    overflow: hidden;
  }

  .session-progress-fill {
    height: 100%;
    width: 68%;
    background: var(--utopik-onyx);
    transform-origin: left center;
    transform: scaleX(0);
    transition: transform 720ms cubic-bezier(0.22, 1, 0.36, 1) 240ms;
  }

  .is-visible .session-progress-fill {
    transform: scaleX(1);
  }

  .session-secondary-card {
    padding: 12px 14px;
    background: var(--utopik-carbon-black);
    color: var(--utopik-platinum);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  /* ===================================================================== */
  /* SECTOR 2: NETWORKING / STUDY BEACON                                   */
  /* ===================================================================== */
  .beacon-hero-card {
    position: relative;
    padding: 15px;
    background: var(--utopik-sandy-brown);
    color: var(--utopik-onyx);
    display: flex;
    flex-direction: column;
    gap: 11px;
    overflow: hidden;
  }

  .beacon-radar-ring {
    position: relative;
    width: 8px;
    height: 8px;
    border-radius: 9999px;
    background: var(--utopik-onyx);
    flex-shrink: 0;
  }

  .beacon-radar-ring::after {
    content: '';
    position: absolute;
    inset: -4px;
    border-radius: 9999px;
    border: 1.5px solid var(--utopik-onyx);
    animation: utopikRadarPing 2s cubic-bezier(0.22, 1, 0.36, 1) infinite;
  }

  .beacon-footer-row {
    padding: 12px 14px;
    background: var(--utopik-carbon-black);
    color: var(--utopik-platinum);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  /* ===================================================================== */
  /* SECTOR 3: MARKETPLACE                                                 */
  /* ===================================================================== */
  .market-row {
    padding: 12px 13px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 11px;
  }

  .market-row-carbon {
    background: var(--utopik-carbon-black);
    color: var(--utopik-platinum);
  }

  .market-row-onyx {
    background: var(--utopik-onyx);
    color: var(--utopik-platinum);
  }

  .market-row-sandy {
    background: var(--utopik-sandy-brown);
    color: var(--utopik-onyx);
  }

  .market-icon-box {
    width: 40px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  @keyframes utopikRadarPing {
    0% {
      transform: scale(0.9);
      opacity: 0.9;
    }
    100% {
      transform: scale(2.4);
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .bento-tile,
    .stage-card,
    .session-progress-fill {
      opacity: 1 !important;
      transform: none !important;
      transition: none !important;
    }
    .pulse-live-dot::after,
    .beacon-radar-ring::after {
      animation: none !important;
    }
  }
`;
