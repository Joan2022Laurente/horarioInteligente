package com.utp.horario.domain.model.value_objects;

/**
 * Frescura de los datos: FRESH = todo el pipeline upstream tuvo éxito en esta petición
 * (o el snapshot se sincronizó hoy). STALE = datos servidos desde persistencia
 * local ante fallo/degradación de la pasarela institucional.
 */
public enum Freshness {
    FRESH,
    STALE
}
