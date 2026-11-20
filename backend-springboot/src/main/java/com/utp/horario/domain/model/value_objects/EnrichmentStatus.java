package com.utp.horario.domain.model.value_objects;

import com.fasterxml.jackson.annotation.JsonCreator;

/**
 * Describe el contenido del horario institucional: si todas las asignaturas
 * y sesiones de clase cuentan con sus respectivos códigos de catálogo oficiales.
 */
public enum EnrichmentStatus {
    COMPLETE,
    PARTIAL;

    /** Fail-closed: todo lo que no sea "COMPLETE" explícito es PARTIAL. */
    @JsonCreator
    public static EnrichmentStatus fromWire(String raw) {
        return raw != null && raw.trim().equalsIgnoreCase("COMPLETE") ? COMPLETE : PARTIAL;
    }
}
