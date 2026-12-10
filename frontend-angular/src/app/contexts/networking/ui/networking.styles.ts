/**
 * Estilos encapsulados del módulo Networking (0px recto, superficies sin bordes · UTOPIK).
 */
export const NETWORKING_STYLES = `
  :host {
    --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
    --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
    display: block;
    width: 100%;
  }

  @keyframes netFadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  @keyframes netModalPop {
    from {
      opacity: 0;
      transform: scale(0.95) translateY(8px);
    }
    to {
      opacity: 1;
      transform: scale(1) translateY(0);
    }
  }

  @keyframes netSheetUp {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .net-backdrop {
    animation: netFadeIn 180ms var(--ease-out) both;
  }

  .net-modal {
    animation: netModalPop 220ms var(--ease-out) both;
    transform-origin: center center;
  }

  .net-sheet {
    animation: netSheetUp 240ms var(--ease-drawer) both;
  }

  .deck-stage {
    position: relative;
    width: 100%;
    max-width: 400px;
    margin: 0 auto;
    perspective: 1200px;
  }

  .swipe-card {
    position: relative;
    z-index: 2;
    width: 100%;
    background: var(--surface-card);
    border: none;
    border-radius: 0px;
    touch-action: pan-y;
    user-select: none;
    -webkit-user-select: none;
    -webkit-tap-highlight-color: transparent;
    will-change: transform, opacity;
    transition: transform 280ms var(--ease-out), opacity 220ms var(--ease-out);
  }

  .swipe-card.is-dragging {
    transition: none !important;
    cursor: grabbing;
  }

  .swipe-card-behind {
    position: absolute;
    inset: 0;
    z-index: 1;
    background: var(--surface-card);
    border: none;
    border-radius: 0px;
    transform: scale(0.95) translateY(10px);
    opacity: 0.45;
    pointer-events: none;
    overflow: hidden;
    transition: transform 260ms var(--ease-out), opacity 260ms var(--ease-out);
  }

  .stamp-badge {
    position: absolute;
    top: 20px;
    padding: 6px 14px;
    font-size: 13px;
    font-weight: 900;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    border-radius: 0px;
    pointer-events: none;
    opacity: 0;
    z-index: 20;
  }

  .stamp-like {
    left: 20px;
    color: var(--utopik-onyx);
    border: none;
    background: var(--accent-lime);
    transform: rotate(-10deg);
  }

  .stamp-pass {
    right: 20px;
    color: var(--utopik-platinum);
    border: none;
    background: var(--surface-elevated);
    transform: rotate(10deg);
  }

  .net-sidebar-swap {
    position: relative;
    display: grid;
    overflow: hidden;
    max-width: 100%;
  }

  .net-sidebar-layer {
    grid-area: 1 / 1;
    transition:
      opacity 200ms var(--ease-out),
      transform 200ms var(--ease-out),
      visibility 0s linear 0s;
  }

  .net-sidebar-layer-hidden {
    position: absolute;
    inset: 0;
    opacity: 0;
    transform: translateY(6px);
    pointer-events: none;
    visibility: hidden;
    transition:
      opacity 200ms var(--ease-out),
      transform 200ms var(--ease-out),
      visibility 0s linear 200ms;
  }

  .net-btn {
    transition:
      transform 140ms var(--ease-out),
      background-color 140ms var(--ease-out),
      opacity 140ms var(--ease-out);
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-tap-highlight-color: transparent;
  }

  .net-btn:active:not(:disabled) {
    transform: scale(0.94);
  }

  .deck-action-circle {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 0px;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
    transition: transform 160ms var(--ease-out), background-color 160ms var(--ease-out), opacity 160ms var(--ease-out);
  }

  .deck-action-circle:active:not(:disabled) {
    transform: scale(0.91);
  }

  @media (hover: hover) and (pointer: fine) {
    .deck-action-circle:hover:not(:disabled) {
      transform: translateY(-2px);
    }
    .deck-action-circle:active:not(:disabled) {
      transform: scale(0.93);
    }
  }

  @media (pointer: coarse) {
    .net-input {
      font-size: 16px !important;
    }
    .net-btn {
      min-height: 40px;
      min-width: 40px;
    }
    .deck-action-circle {
      min-width: 44px;
      min-height: 44px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .net-backdrop,
    .net-modal,
    .net-sheet {
      animation: netFadeIn 120ms ease both !important;
    }
    .swipe-card {
      transition: opacity 140ms ease !important;
    }
    .net-sidebar-layer {
      transition-duration: 1ms !important;
    }
  }
`;
