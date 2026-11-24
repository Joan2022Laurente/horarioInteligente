/**
 * Estilos encapsulados de la vista de Perfil y configuración de comercio/contacto.
 * Consumidos por ProfileViewComponent, ContactFormComponent, AvatarUploadComponent,
 * SessionCardComponent y McpLinkCardComponent.
 *
 * Implementa la filosofía de Craft y Design Engineering de Emil Kowalski:
 * - Curvas de aceleración intencionales (cubic-bezier(0.23, 1, 0.32, 1)).
 * - Microinteracciones con feedback táctil inmediato en :active (scale(0.97)).
 * - Apertura de modales centrada y natural (escala inicial desde 0.95, nunca desde 0).
 * - Entradas escalonadas breves (stagger) para armonía perceptiva de carga.
 * - Prevención de artefactos móviles: tap highlight, zoom involuntario en iOS y sticky hover.
 */
export const PROFILE_STYLES = `
  :host {
    --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
    --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
    display: block;
    width: 100%;
  }

  /* Entradas escalonadas sutiles (Stagger) */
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
    border: 1px solid var(--border-subtle);
    border-radius: var(--r-card);
    transition: border-color 160ms var(--ease-out);
  }

  .profile-avatar {
    border-radius: var(--r-circle);
    background: #1d2a14;
    color: var(--accent-lime);
    display: grid;
    place-items: center;
    overflow: hidden;
    border: 1px solid var(--border-medium);
    transition: transform 160ms var(--ease-out);
  }

  .avatar-btn {
    position: absolute;
    right: -2px;
    bottom: -2px;
    width: 32px;
    height: 32px;
    border-radius: var(--r-circle);
    background: var(--surface-card-hover);
    border: 1px solid var(--border-medium);
    display: grid;
    place-items: center;
    cursor: pointer;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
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
      background: #24242e;
    }
  }

  .field-label {
    display: block;
    font-size: 13px;
    font-weight: 600;
    margin-bottom: 6px;
    color: #fff;
    user-select: none;
  }

  .field-wrapper {
    display: flex;
    align-items: center;
    gap: 8px;
    background: var(--surface-input);
    border: 1px solid var(--border-subtle);
    border-radius: var(--r-control-lg);
    padding: 0 12px;
    transition: border-color 160ms var(--ease-out), box-shadow 160ms var(--ease-out);
  }
  @media (hover: hover) and (pointer: fine) {
    .field-wrapper:hover {
      border-color: var(--border-medium);
    }
  }
  .field-wrapper:focus-within {
    border-color: var(--accent-lime);
    box-shadow: 0 0 0 1px rgba(187, 244, 81, 0.25);
  }
  .field-wrapper.bad {
    border-color: rgba(251, 113, 133, 0.7);
    box-shadow: 0 0 0 1px rgba(251, 113, 133, 0.25);
  }

  .field-input {
    flex: 1;
    min-width: 0;
    background: transparent !important;
    border: 0 !important;
    outline: 0 !important;
    color: #fff !important;
    font: inherit;
    font-size: 14px;
    padding: 11px 0;
  }
  .field-input::placeholder {
    color: #5c5c62;
  }
  @media (pointer: coarse) {
    .field-input {
      font-size: 16px !important; /* Previene el auto-zoom disruptivo en Safari iOS */
    }
  }

  /* Botón Principal (Guardar / Acción Primaria) */
  .btn-primary-action {
    background: var(--accent-lime);
    color: #0a0a0c;
    border: none;
    border-radius: var(--r-control-lg);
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
      background: #c8f76e;
    }
  }

  /* Botón WhatsApp */
  .btn-wa-action {
    background: var(--utopik-sandy-brown);
    color: #1a0f05;
    border: none;
    border-radius: var(--r-control-lg);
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

  /* Botón Secundario / Outline */
  .btn-outline-action {
    background: transparent;
    border: 1px solid var(--border-medium);
    border-radius: var(--r-control-md);
    color: var(--foreground);
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    -webkit-tap-highlight-color: transparent;
    transition: transform 160ms var(--ease-out), background 160ms var(--ease-out), border-color 160ms var(--ease-out);
  }
  .btn-outline-action:not(:disabled):active {
    transform: scale(0.97);
  }
  @media (hover: hover) and (pointer: fine) {
    .btn-outline-action:hover:not(:disabled) {
      background: rgba(255, 255, 255, 0.06);
      border-color: rgba(255, 255, 255, 0.25);
    }
  }

  /* Modal de Vinculación MCP (Apertura Natural: Opacidad + Escala Centrada) */
  .modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: 50;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    background: rgba(0, 0, 0, 0.85);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    animation: modalFadeIn 200ms var(--ease-out) forwards;
  }
  .modal-dialog {
    background: var(--surface-card);
    border: 1px solid var(--border-subtle);
    border-radius: var(--r-card);
    padding: 24px;
    max-width: 500px;
    width: 100%;
    transform-origin: center;
    animation: modalPopIn 200ms var(--ease-out) forwards;
    box-shadow: 0 20px 40px -15px rgba(0, 0, 0, 0.7);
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
