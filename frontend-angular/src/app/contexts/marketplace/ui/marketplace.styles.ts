/**
 * Estilos encapsulados del módulo Marketplace.
 * Implementa tokens oficiales de :root y principios de Craft / Motion:
 * - Curvas cubic-bezier(0.23, 1, 0.32, 1) para entradas y hover.
 * - Feedback táctil inmediato en botones (:active scale(0.97)).
 * - Apertura centrada de modales desde scale(0.95) -> scale(1).
 * - Respeto a prefers-reduced-motion y prevención de artefactos táctiles en móvil.
 */
export const MARKETPLACE_STYLES = `
  :host {
    --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
    --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
    display: block;
    width: 100%;
  }

  @keyframes mktFadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  @keyframes mktModalPop {
    from {
      opacity: 0;
      transform: scale(0.95) translateY(8px);
    }
    to {
      opacity: 1;
      transform: scale(1) translateY(0);
    }
  }

  @keyframes mktSheetUp {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes mktCardReveal {
    from {
      opacity: 0;
      transform: translateY(6px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes mktShimmer {
    0% { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }

  .mkt-backdrop {
    animation: mktFadeIn 180ms var(--ease-out) both;
  }

  .mkt-modal {
    animation: mktModalPop 220ms var(--ease-out) both;
    transform-origin: center center;
  }

  .mkt-sheet {
    animation: mktSheetUp 240ms var(--ease-drawer) both;
  }

  .mkt-card {
    animation: mktCardReveal 200ms var(--ease-out) both;
    transition:
      transform 160ms var(--ease-out),
      background-color 160ms var(--ease-out);
    -webkit-tap-highlight-color: transparent;
  }

  .mkt-card:active {
    transform: scale(0.985);
  }

  .mkt-btn {
    transition:
      transform 140ms var(--ease-out),
      background-color 140ms var(--ease-out),
      opacity 140ms var(--ease-out);
    touch-action: manipulation;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
  }

  .mkt-btn:active:not(:disabled) {
    transform: scale(0.97);
  }

  .mkt-skeleton {
    background: linear-gradient(
      90deg,
      var(--surface-card) 25%,
      var(--surface-subtle) 50%,
      var(--surface-card) 75%
    );
    background-size: 200% 100%;
    animation: mktShimmer 1.4s infinite linear;
  }

  @media (pointer: coarse) {
    .mkt-btn {
      min-height: 40px;
      min-width: 40px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .mkt-backdrop,
    .mkt-modal,
    .mkt-sheet,
    .mkt-card {
      animation: mktFadeIn 120ms ease both !important;
    }
    .mkt-skeleton {
      animation: none;
    }
  }
`;
