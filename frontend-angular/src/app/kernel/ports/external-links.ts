/** Apertura de enlaces externos. Mantiene `window` fuera de la capa UI. */
export interface ExternalLinks {
  openNewTab(url: string): void;
}
