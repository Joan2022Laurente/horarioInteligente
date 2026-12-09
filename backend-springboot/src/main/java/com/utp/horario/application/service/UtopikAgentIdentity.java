package com.utp.horario.application.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Identidad oficial del asistente de la aplicación. No es un estudiante:
 * no tiene horario, notas ni credenciales UTP, y solo participa en Publicaciones.
 */
@Component
public class UtopikAgentIdentity {

    @Value("${app.agent.code}")
    private String code;

    @Value("${app.agent.display-name}")
    private String displayName;

    @Value("${app.agent.avatar-color}")
    private String avatarColor;

    public String code() {
        return code.trim().toUpperCase();
    }

    public String displayName() {
        return displayName;
    }

    public String avatarColor() {
        return avatarColor;
    }

    public boolean isAgent(String candidate) {
        return candidate != null && code().equalsIgnoreCase(candidate.trim());
    }
}
