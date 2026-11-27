/**
 * Estilos encapsulados del módulo Networking (Study Match estilo Tinder).
 * Implementa tokens oficiales de :root y principios de gestos 1:1 y mobile-native:
 * - touch-action: pan-y sobre el área de swipe horizontal.
 * - Transición desactivada en fase TRACK (.is-dragging) para seguimiento 1:1 sin lag.
 * - Transición con curva cubic-bezier(0.23, 1, 0.32, 1) en fase RELEASE.
 * - Hitboxes >= 44x44px, touch-action: manipulation, hover gated por pointer fine.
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
    border: 1px solid var(--border-subtle);
    border-radius: var(--r-card);
    touch-action: pan-y;
    user-select: none;
    -webkit-user-select: none;
    -webkit-tap-highlight-color: transparent;
    will-change: transform, opacity;
    transition: transform 280ms var(--ease-out), opacity 220ms var(--ease-out), border-color 160ms var(--ease-out);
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
    border: 1px solid var(--border-subtle);
    border-radius: var(--r-card);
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
    border-radius: var(--r-control-md);
    pointer-events: none;
    opacity: 0;
    z-index: 20;
  }

  .stamp-like {
    left: 20px;
    color: var(--accent-lime);
    border: 2px solid var(--accent-lime);
    background: rgba(10, 10, 12, 0.85);
    transform: rotate(-10deg);
  }

  .stamp-pass {
    right: 20px;
    color: #a1a1aa;
    border: 2px solid rgba(255, 255, 255, 0.35);
    background: rgba(10, 10, 12, 0.85);
    transform: rotate(10deg);
  }

  .net-btn {
    transition:
      transform 140ms var(--ease-out),
      background-color 140ms var(--ease-out),
      border-color 140ms var(--ease-out),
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
    border-radius: var(--r-circle);
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
    transition: transform 160ms var(--ease-out), background-color 160ms var(--ease-out), border-color 160ms var(--ease-out), opacity 160ms var(--ease-out);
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
  }
`;
