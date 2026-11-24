/**
 * Estrategia de host para los componentes del Copiloto Académico.
 *
 * El sistema visual del copiloto vive en `src/styles.src.css` (sección
 * "COPILOTO ACADÉMICO"), junto a los tokens globales. Se mantiene ahí para
 * no duplicar ~28 KB de CSS por componente (presupuesto `anyComponentStyle`).
 *
 * Aquí solo se declara cómo participa cada host en el layout:
 * - El modal no genera caja (se posiciona con `position: fixed`).
 * - Los componentes internos son bloques dentro del layout del modal.
 */

/** El modal necesita que su host no genere caja para posicionarse con `position: fixed`. */
export const CHAT_HOST_CONTENTS = ':host { display: contents; }';

/** Los componentes internos del chat sí son bloques dentro del layout del modal. */
export const CHAT_HOST_BLOCK = ':host { display: block; }';
