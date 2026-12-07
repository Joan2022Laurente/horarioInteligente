/**
 * Estilos encapsulados de la vista de Perfil (0px recto, superficies sin bordes · UTOPIK).
 */
export const PROFILE_STYLES = `
  :host {
    --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
    --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
    display: block;
    width: 100%;
  }

  @keyframes profileReveal {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .stagger-1 {
    animation: profileReveal 220ms var(--ease-out) 0ms both;
  }
  .stagger-2 {
    animation: profileReveal 220ms var(--ease-out) 40ms both;
  }
  .stagger-3 {
    animation: profileReveal 220ms var(--ease-out) 80ms both;
  }

  @media (prefers-reduced-motion: reduce) {
    .stagger-1, .stagger-2, .stagger-3 {
      animation: profileFade 180ms ease both !important;
    }
    @keyframes profileFade {
      from { opacity: 0; }
      to { opacity: 1; }
    }
  }

  .profile-card {
    background: var(--surface-card);
    border: none;
    border-radius: 0px;
    transition: background 160ms var(--ease-out);
  }

  .profile-avatar {
    border-radius: var(--r-circle);
    background: var(--surface-subtle);
    color: var(--accent-lime);
    display: grid;
    place-items: center;
    overflow: hidden;
    border: none;
    transition: transform 160ms var(--ease-out);
  }

  .avatar-color-switch {
    display: grid;
    align-items: center;
  }

  .avatar-color-layer {
    grid-area: 1 / 1;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    transition: opacity 180ms var(--ease-out), transform 180ms var(--ease-out);
  }

  .avatar-color-layer-hidden {
    opacity: 0;
    transform: translateY(4px);
    pointer-events: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .avatar-color-layer {
      transition-duration: 1ms;
    }
  }

  .avatar-btn {
    position: absolute;
    right: -2px;
    bottom: -2px;
    width: 32px;
    height: 32px;
    border-radius: var(--r-circle);
    background: var(--surface-elevated);
    border: 2px solid var(--surface-card);
    display: grid;
    place-items: center;
    cursor: pointer;
    box-shadow: none;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-tap-highlight-color: transparent;
    transition: transform 160ms var(--ease-out), background 160ms var(--ease-out);
  }
  .avatar-btn:not(:disabled):active {
    transform: scale(0.92);
  }
  @media (hover: hover) and (pointer: fine) {
    .avatar-btn:hover:not(:disabled) {
      background: var(--surface-card-hover);
    }
  }

  .field-label {
    display: block;
    font-size: 13px;
    font-weight: 600;
    margin-bottom: 6px;
    color: var(--foreground);
    user-select: none;
  }

  .field-wrapper {
    display: flex;
    align-items: center;
    gap: 8px;
    background: var(--surface-input);
    border: none;
    border-bottom: 1px solid transparent;
    border-radius: 0px;
    padding: 0 14px;
    transition: border-color 160ms var(--ease-out), background 160ms var(--ease-out);
  }
  @media (hover: hover) and (pointer: fine) {
    .field-wrapper:hover {
      background: #16161b;
    }
  }
  .field-wrapper:focus-within {
    border-bottom-color: rgba(232, 233, 235, 0.28);
    background: #18181d;
    outline: none;
    box-shadow: none;
  }
  .field-wrapper.bad {
    border-bottom-color: var(--accent-rose);
    box-shadow: none;
  }

  .field-input {
    flex: 1;
    min-width: 0;
    background: transparent !important;
    border: 0 !important;
    outline: 0 !important;
    color: var(--foreground) !important;
    font: inherit;
    font-size: 14px;
    padding: 11px 0;
  }
  .field-input::placeholder {
    color: var(--text-muted);
  }
  @media (pointer: coarse) {
    .field-input {
      font-size: 16px !important;
    }
  }

  .btn-primary-action {
    background: var(--accent-lime);
    color: var(--bg-main);
    border: none;
    border-radius: 0px;
    box-shadow: none;
    font-weight: 700;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    -webkit-tap-highlight-color: transparent;
    transition: transform 160ms var(--ease-out), background 160ms var(--ease-out), opacity 160ms var(--ease-out);
  }
  .btn-primary-action:not(:disabled):active {
    transform: scale(0.97);
  }
  @media (hover: hover) and (pointer: fine) {
    .btn-primary-action:hover:not(:disabled) {
      background: var(--accent-lime-hover);
    }
  }

  .btn-wa-action {
    background: var(--utopik-sandy-brown);
    color: var(--bg-main);
    border: none;
    border-radius: 0px;
    box-shadow: none;
    font-weight: 700;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    -webkit-tap-highlight-color: transparent;
    transition: transform 160ms var(--ease-out), filter 160ms var(--ease-out), opacity 160ms var(--ease-out);
  }
  .btn-wa-action:not(:disabled):active {
    transform: scale(0.97);
  }
  @media (hover: hover) and (pointer: fine) {
    .btn-wa-action:hover:not(:disabled) {
      filter: brightness(1.08);
    }
  }

  .btn-outline-action {
    background: var(--surface-subtle);
    border: none;
    border-radius: 0px;
    box-shadow: none;
    color: var(--foreground);
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    -webkit-tap-highlight-color: transparent;
    transition: transform 160ms var(--ease-out), background 160ms var(--ease-out);
  }
  .btn-outline-action:not(:disabled):active {
    transform: scale(0.97);
  }
  @media (hover: hover) and (pointer: fine) {
    .btn-outline-action:hover:not(:disabled) {
      background: var(--surface-card-hover);
    }
  }

  .modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: 50;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    background: var(--overlay-scrim);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    animation: modalFadeIn 200ms var(--ease-out) forwards;
  }
  .modal-dialog {
    background: var(--surface-card);
    border: none;
    border-radius: 0px;
    padding: 24px;
    max-width: 500px;
    width: 100%;
    transform-origin: center;
    animation: modalPopIn 200ms var(--ease-out) forwards;
    box-shadow: none;
  }

  @keyframes modalFadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  @keyframes modalPopIn {
    from {
      opacity: 0;
      transform: scale(0.95);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .modal-dialog {
      animation: modalSimpleFade 160ms ease forwards;
    }
    @keyframes modalSimpleFade {
      from { opacity: 0; }
      to { opacity: 1; }
    }
  }
`;
