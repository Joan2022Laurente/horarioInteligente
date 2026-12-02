/**
 * Estilos encapsulados del preview móvil del Landing (Pro Dark Studio · 0px).
 * Garantiza contención estricta en 375px (min-w-0, minmax(0, 1fr), overflow-hidden)
 * y animaciones GPU-only (transform + opacity) sin desbordamientos.
 */
export const LANDING_MOBILE_STAGE_STYLES = `
  :host {
    display: block;
    width: 100%;
    max-width: 100%;
    min-width: 0;
  }

  .mobile-stage-frame,
  .mobile-stage-frame * {
    box-sizing: border-box;
  }

  .mobile-stage-frame {
    position: relative;
    width: 100%;
    max-width: 100%;
    min-width: 0;
    background: var(--utopik-platinum);
    color: var(--utopik-onyx);
    padding: 12px;
    border-radius: 0px;
    overflow: hidden;
    select: none;
    user-select: none;
    -webkit-user-select: none;
  }

  .stage-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-width: 0;
    padding-bottom: 8px;
    margin-bottom: 10px;
    border-bottom: 1px solid rgba(10, 10, 12, 0.12);
  }

  .stage-kicker {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 0.1em;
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

  .stage-meta {
    font-size: 10px;
    font-weight: 700;
    color: #42434a;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    flex-shrink: 0;
  }

  .stage-stack {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
    width: 100%;
    min-width: 0;
  }

  .stage-card {
    width: 100%;
    max-width: 100%;
    min-width: 0;
    overflow: hidden;
    border-radius: 0px;
    opacity: 0;
    transform: translate3d(0, 12px, 0);
    transition:
      opacity 420ms cubic-bezier(0.22, 1, 0.36, 1),
      transform 460ms cubic-bezier(0.22, 1, 0.36, 1);
    will-change: transform, opacity;
  }

  .is-visible .stage-card {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }

  .is-visible .stage-card:nth-child(1) { transition-delay: 40ms; }
  .is-visible .stage-card:nth-child(2) { transition-delay: 110ms; }
  .is-visible .stage-card:nth-child(3) { transition-delay: 180ms; }

  /* ===================================================================== */
  /* SECTOR 0: HOY (PREVIEW FIEL A TODAY-VIEW)                             */
  /* ===================================================================== */
  .today-hero {
    background: var(--utopik-carbon-black);
    color: var(--utopik-platinum);
    padding: 13px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .today-progress-track {
    width: 100%;
    height: 3px;
    background: rgba(232, 233, 235, 0.14);
    overflow: hidden;
  }

  .today-progress-fill {
    height: 100%;
    width: 62%;
    background: var(--utopik-green-yellow);
    transform-origin: left center;
    transform: scaleX(0);
    transition: transform 640ms cubic-bezier(0.22, 1, 0.36, 1) 180ms;
  }

  .is-visible .today-progress-fill {
    transform: scaleX(1);
  }

  .today-meta-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    padding-top: 9px;
    border-top: 1px solid rgba(232, 233, 235, 0.1);
  }

  .today-next-row {
    background: var(--utopik-onyx);
    color: var(--utopik-platinum);
    padding: 10px 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-width: 0;
  }

  /* ===================================================================== */
  /* SECTOR 1: HORARIO SEMANAL (COLUMNAS POR DÍA)                          */
  /* ===================================================================== */
  .day-strip {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    background: rgba(10, 10, 12, 0.08);
    margin-bottom: 8px;
  }

  .day-btn {
    padding: 7px 0;
    border: none;
    border-radius: 0px;
    background: transparent;
    color: #323339;
    font-size: 10.5px;
    font-weight: 800;
    cursor: pointer;
    touch-action: manipulation;
    transition: background-color 150ms ease, color 150ms ease;
  }

  .day-btn.active {
    background: var(--utopik-onyx);
    color: var(--utopik-green-yellow);
  }

  .week-mini-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
    width: 100%;
    min-width: 0;
  }

  .week-col {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .week-col-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    padding-bottom: 5px;
    border-bottom: 1px solid rgba(10, 10, 12, 0.14);
    font-size: 10px;
    font-weight: 800;
    color: #42434a;
  }

  .week-col-head.is-today {
    color: var(--utopik-onyx);
  }

  .week-block {
    padding: 8px;
    background: var(--utopik-onyx);
    color: var(--utopik-platinum);
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .week-block.is-highlight {
    background: var(--utopik-carbon-black);
    box-shadow: inset 0 2px 0 var(--utopik-green-yellow);
  }

  /* ===================================================================== */
  /* SECTOR 2: STUDY MATCH (PREVIEW FIEL A SWIPE-DECK)                     */
  /* ===================================================================== */
  .match-card {
    background: var(--utopik-onyx);
    color: var(--utopik-platinum);
    padding: 13px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .match-affinity-box {
    background: var(--utopik-carbon-black);
    padding: 10px 11px;
    display: flex;
    flex-direction: column;
    gap: 7px;
    min-width: 0;
  }

  /* ===================================================================== */
  /* SECTOR 3: MARKETPLACE (FILAS CONTENIDAS CON MIN-W-0)                  */
  /* ===================================================================== */
  .market-row {
    width: 100%;
    max-width: 100%;
    min-width: 0;
    padding: 10px 11px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    overflow: hidden;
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
    width: 34px;
    height: 34px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    .stage-card,
    .today-progress-fill {
      opacity: 1 !important;
      transform: none !important;
      transition: none !important;
    }
  }
`;
