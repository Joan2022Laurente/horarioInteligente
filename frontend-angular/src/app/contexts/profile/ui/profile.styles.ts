/**
 * Estilos encapsulados de la vista de Perfil y configuración de comercio/contacto.
 * Consumidos por ProfileViewComponent, ContactFormComponent y AvatarUploadComponent.
 */
export const PROFILE_STYLES = `
  .profile-card {
    background: var(--surface-card);
    border: 1px solid var(--border-subtle);
    border-radius: var(--r-card);
  }
  .profile-avatar {
    border-radius: var(--r-circle);
    background: #1d2a14;
    color: var(--accent-lime);
    display: grid;
    place-items: center;
    overflow: hidden;
    border: 1px solid var(--border-medium);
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
    box-shadow: 0 2px 8px rgba(0,0,0,0.4);
    transition: background 0.15s ease;
  }
  .avatar-btn:hover:not(:disabled) {
    background: #24242e;
  }
  .field-label {
    display: block;
    font-size: 13px;
    font-weight: 600;
    margin-bottom: 6px;
    color: #fff;
  }
  .field-wrapper {
    display: flex;
    align-items: center;
    gap: 8px;
    background: var(--surface-input);
    border: 1px solid var(--border-subtle);
    border-radius: var(--r-control-lg);
    padding: 0 12px;
    transition: border-color 0.15s ease;
  }
  .field-wrapper:hover {
    border-color: var(--border-medium);
  }
  .field-wrapper:focus-within {
    border-color: var(--accent-lime);
  }
  .field-wrapper.bad {
    border-color: rgba(251, 113, 133, 0.6);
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
  .btn-primary-action {
    background: var(--accent-lime);
    color: #0a0a0c;
    border: none;
    transition: background 0.15s ease;
  }
  .btn-primary-action:hover:not(:disabled) {
    background: #c8f76e;
  }
  .btn-wa-action {
    background: var(--utopik-sandy-brown);
    color: #1a0f05;
    border: none;
    transition: filter 0.15s ease;
  }
  .btn-wa-action:hover:not(:disabled) {
    filter: brightness(1.07);
  }
`;
