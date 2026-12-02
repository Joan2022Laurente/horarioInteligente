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
    background: transparent;
    color: var(--utopik-platinum);
    padding: 0;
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
    padding-bottom: 9px;
    margin-bottom: 11px;
    border-bottom: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.1));
  }

  .stage-kicker {
    display: inline-flex;
    align-items: center;
    min-width: 0;
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--utopik-platinum);
  }

  .stage-meta {
    font-size: 11px;
    font-weight: 700;
    color: #90929a;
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
    border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.08));
    padding: 14px;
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
    background: #141519;
    color: var(--utopik-platinum);
    border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.08));
    padding: 11px 13px;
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
    background: #141519;
    border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.08));
    margin-bottom: 10px;
  }

  .day-btn {
    padding: 8px 0;
    border: none;
    border-radius: 0px;
    background: transparent;
    color: #90929a;
    font-size: 11px;
    font-weight: 800;
    cursor: pointer;
    touch-action: manipulation;
    transition: background-color 150ms ease, color 150ms ease;
  }

  .day-btn.active {
    background: var(--utopik-green-yellow);
    color: var(--utopik-onyx);
  }

  .week-mini-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    width: 100%;
    min-width: 0;
  }

  .week-col {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 7px;
  }

  .week-col-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding-bottom: 6px;
    border-bottom: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.1));
    font-size: 11.5px;
    font-weight: 800;
    color: #90929a;
  }

  .week-col-head.is-today {
    color: var(--utopik-platinum);
  }

  .week-today-pill {
    padding: 2px 6px;
    background: var(--utopik-green-yellow);
    color: var(--utopik-onyx);
    font-size: 9.5px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    line-height: 1.1;
  }

  .week-block {
    padding: 10px;
    background: #141519;
    border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.08));
    color: var(--utopik-platinum);
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .week-block.is-highlight {
    background: var(--utopik-carbon-black);
    border-color: rgba(187, 244, 81, 0.25);
    box-shadow: inset 0 2px 0 var(--utopik-green-yellow);
  }

  .week-badge {
    display: inline-block;
    align-self: flex-start;
    padding: 2px 6px;
    font-size: 9.5px;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    line-height: 1.2;
  }

  .week-badge.is-presencial {
    background: #1e2019;
    color: var(--utopik-green-yellow);
  }

  .week-badge.is-live {
    background: rgba(238, 150, 75, 0.14);
    color: var(--utopik-sandy-brown);
  }

  .week-badge.is-async {
    background: #1f2026;
    color: #b8b9bf;
  }

  .week-title {
    font-size: 13px;
    font-weight: 800;
    line-height: 1.25;
    color: var(--utopik-platinum);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .week-time {
    font-size: 11px;
    font-weight: 600;
    color: #a6a7ad;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  /* ===================================================================== */
  /* SECTOR 2: STUDY MATCH (PREVIEW FIEL A SWIPE-DECK)                     */
  /* ===================================================================== */
  .match-card {
    background: #141519;
    color: var(--utopik-platinum);
    border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.08));
    padding: 14px;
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
    border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.08));
  }

  .market-row-onyx {
    background: #141519;
    color: var(--utopik-platinum);
    border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.08));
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
