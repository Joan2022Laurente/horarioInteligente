package com.utp.horario.infrastructure.security;

import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/**
 * Resuelve el Bearer token del alumno que origina la peticion HTTP actual.
 *
 * <p>No almacena tokens: solo lee la cabecera {@code Authorization} del request
 * en curso a traves del contexto de Spring. Sustituye al antiguo registro global
 * de tokens por codigo de alumno, que permitia reutilizar identidades ajenas.</p>
 */
@Component
public class CurrentRequestToken {

    private static final String BEARER_PREFIX = "Bearer ";
    private static final ThreadLocal<String> ASYNC_TOKEN = new ThreadLocal<>();

    /** Registra temporalmente el token Bearer para ejecuciones asíncronas fuera del hilo HTTP. */
    public static void setAsyncToken(String token) {
        if (token == null || token.isBlank()) {
            ASYNC_TOKEN.remove();
            return;
        }
        String cleaned = token.trim();
        if (cleaned.regionMatches(true, 0, BEARER_PREFIX, 0, BEARER_PREFIX.length())) {
            cleaned = cleaned.substring(BEARER_PREFIX.length()).trim();
        }
        if (cleaned.isBlank()) {
            ASYNC_TOKEN.remove();
        } else {
            ASYNC_TOKEN.set(cleaned);
        }
    }

    /** Limpia el token propagado al concluir la ejecución asíncrona. */
    public static void clearAsyncToken() {
        ASYNC_TOKEN.remove();
    }

    /** Devuelve el JWT limpio de la request actual (o hilo async vinculado), o {@code null} si no hay uno. */
    public String bearerToken() {
        if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attrs) {
            String header = attrs.getRequest().getHeader("Authorization");
            if (header != null && header.trim().regionMatches(true, 0, BEARER_PREFIX, 0, BEARER_PREFIX.length())) {
                String token = header.trim().substring(BEARER_PREFIX.length()).trim();
                if (!token.isBlank()) {
                    return token;
                }
            }
        }
        String async = ASYNC_TOKEN.get();
        return (async != null && !async.isBlank()) ? async : null;
    }
}
