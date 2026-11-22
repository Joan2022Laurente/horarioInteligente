/** Salida de feedback hacia el usuario, desacoplada del servicio Angular de toasts. */
export interface UiFeedback {
  info(message: string): void;
  success(message: string): void;
  warning(message: string): void;
  error(message: string): void;
}
