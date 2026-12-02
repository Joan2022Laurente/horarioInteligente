package com.utp.horario.interfaces.rest;

import com.utp.horario.application.service.TelemetryService;
import com.utp.horario.domain.model.exceptions.AuthenticationException;
import com.utp.horario.domain.model.exceptions.ResourceNotFoundException;
import com.utp.horario.domain.model.exceptions.ScheduleUnavailableException;
import com.utp.horario.domain.model.exceptions.StudentNotFoundException;
import com.utp.horario.domain.model.exceptions.UpstreamServiceException;
import com.utp.horario.domain.model.exceptions.SyllabusUnavailableException;
import com.utp.horario.infrastructure.security.SecurityIdentityResolver;
import com.utp.horario.interfaces.rest.dto.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import lombok.extern.slf4j.Slf4j;

/**
 * Mapeo centralizado de excepciones hacia respuestas HTTP semánticas con el sobre
 * estándar {@link ApiResponse}. Toda la traducción de errores de una sola capa
 * (interfaces) vive aquí; las capas de abajo solo lanzan excepciones de dominio o
 * de Java estándar, nunca construyen envelopes HTTP.
 */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @Autowired(required = false)
    private TelemetryService telemetryService;

    @Autowired(required = false)
    private SecurityIdentityResolver identityResolver;

    private void record(HttpServletRequest request, int status, Throwable e) {
        if (telemetryService == null) return;
        String uri = request != null ? request.getRequestURI() : null;
        if (uri != null && uri.endsWith("/auth/login") && status == HttpStatus.UNAUTHORIZED.value()) {
            return;
        }
        String studentCode = request != null ? request.getHeader("x-user-id") : null;
        if ((studentCode == null || studentCode.isBlank()) && request != null && identityResolver != null) {
            try {
                String authHeader = request.getHeader("Authorization");
                if (authHeader != null && !authHeader.isBlank()) {
                    studentCode = identityResolver.resolveStudentCode(authHeader, null, null);
                }
            } catch (Exception ignored) {
                // Token expirado o inválido: intentar decodificar payload sin validar firma solo para diagnóstico? Mejor dejar null si inválido.
            }
        }
        telemetryService.recordExceptionAsync(
                studentCode,
                TelemetryService.resolveFlowFromUri(uri),
                status,
                uri,
                e
        );
    }

    /**
     * Regla de honestidad de datos: la ausencia de sílabo oficial se declara como
     * indisponibilidad reintentable (503) y nunca se enmascara con datos inventados.
     */
    @ExceptionHandler(SyllabusUnavailableException.class)
    public ResponseEntity<ApiResponse<Void>> handleSyllabusUnavailable(SyllabusUnavailableException e, HttpServletRequest request) {
        record(request, HttpStatus.SERVICE_UNAVAILABLE.value(), e);
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(ApiResponse.fail(e.getMessage()));
    }

    /**
     * Regla de honestidad de datos: la ausencia del horario oficial se declara como
     * indisponibilidad reintentable (503) y nunca se enmascara con datos inventados.
     */
    @ExceptionHandler(ScheduleUnavailableException.class)
    public ResponseEntity<ApiResponse<Void>> handleScheduleUnavailable(ScheduleUnavailableException e, HttpServletRequest request) {
        record(request, HttpStatus.SERVICE_UNAVAILABLE.value(), e);
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(ApiResponse.fail(e.getMessage()));
    }

    /** Credenciales rechazadas por la pasarela: 401 honesto, sin datos sustitutos. */
    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ApiResponse<Void>> handleAuthentication(AuthenticationException e, HttpServletRequest request) {
        record(request, HttpStatus.UNAUTHORIZED.value(), e);
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(ApiResponse.fail(e.getMessage()));
    }

    /** Privilegios insuficientes: 403 Forbidden explícito. */
    @ExceptionHandler(org.springframework.security.access.AccessDeniedException.class)
    public ResponseEntity<ApiResponse<Void>> handleAccessDenied(org.springframework.security.access.AccessDeniedException e) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ApiResponse.fail(e.getMessage()));
    }

    /** Recurso inexistente en la pasarela: 404 honesto. */
    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiResponse<Void>> handleResourceNotFound(ResourceNotFoundException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.fail(e.getMessage()));
    }

    /** Caída de la pasarela institucional: 502 honesto, nunca 200 vacío. */
    @ExceptionHandler(UpstreamServiceException.class)
    public ResponseEntity<ApiResponse<Void>> handleUpstream(UpstreamServiceException e, HttpServletRequest request) {
        log.error("[GlobalExceptionHandler] Pasarela institucional no disponible: {}", e.getMessage());
        record(request, HttpStatus.BAD_GATEWAY.value(), e);
        return ResponseEntity.status(HttpStatus.BAD_GATEWAY).body(ApiResponse.fail(e.getMessage()));
    }

    /**
     * Datos de entrada inválidos (parámetros requeridos, identidad mal formada): 400
     * explícito, distinto de errores internos.
     */
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiResponse<Void>> handleIllegalArgument(IllegalArgumentException e) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.fail(e.getMessage()));
    }

    /**
     * Validación de Bean Validation (@Valid en request bodies): 400 con mensaje específico.
     */
    @ExceptionHandler(org.springframework.web.bind.MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Void>> handleMethodArgumentNotValid(org.springframework.web.bind.MethodArgumentNotValidException e) {
        String msg = e.getBindingResult().getFieldErrors().stream()
                .map(err -> err.getDefaultMessage())
                .findFirst()
                .orElse("Parámetros de solicitud inválidos");
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.fail(msg));
    }

    /**
     * Entidad de dominio no encontrada en una consulta de identidad real: 404.
     */
    @ExceptionHandler(StudentNotFoundException.class)
    public ResponseEntity<ApiResponse<Void>> handleStudentNotFound(StudentNotFoundException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.fail(e.getMessage()));
    }

    @ExceptionHandler(SecurityException.class)
    public ResponseEntity<ApiResponse<Void>> handleSecurityException(SecurityException e) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ApiResponse.fail(e.getMessage()));
    }

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<ApiResponse<Void>> handleRuntimeException(RuntimeException e, HttpServletRequest request) {
        log.error("[GlobalExceptionHandler] RuntimeException capturada: {}", e.getMessage(), e);
        record(request, HttpStatus.BAD_REQUEST.value(), e);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.fail(e.getMessage() != null ? e.getMessage() : "Error en la solicitud"));
    }

    @ExceptionHandler(org.springframework.web.servlet.resource.NoResourceFoundException.class)
    public ResponseEntity<ApiResponse<Void>> handleNoResourceFound(org.springframework.web.servlet.resource.NoResourceFoundException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.fail("Recurso no encontrado: " + e.getResourcePath()));
    }

    @ExceptionHandler(org.springframework.web.server.ResponseStatusException.class)
    public ResponseEntity<ApiResponse<Void>> handleResponseStatusException(org.springframework.web.server.ResponseStatusException e) {
        return ResponseEntity.status(e.getStatusCode()).body(ApiResponse.fail(e.getReason() != null ? e.getReason() : e.getMessage()));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleException(Exception e, HttpServletRequest request) {
        record(request, HttpStatus.INTERNAL_SERVER_ERROR.value(), e);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ApiResponse.fail("Error interno del servidor: " + e.getMessage()));
    }
}

