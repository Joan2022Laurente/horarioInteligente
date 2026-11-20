package com.utp.horario.domain.model.value_objects;

/**
 * Procedencia del horario devuelto: obtenido en vivo desde la pasarela o servido
 * desde la persistencia relacional local.
 */
public enum DataSource {
    GATEWAY,
    LOCAL_SNAPSHOT
}
