package com.utp.horario.application.service;

import com.utp.horario.infrastructure.entities.TelemetryEventEntity;
import com.utp.horario.infrastructure.repositories.TelemetryEventJpaRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.io.PrintWriter;
import java.io.StringWriter;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

/**
 * Servicio ligero y no bloqueante para persistir eventos y errores reales
 * del flujo inicial (login, bootstrap, horario, sílabos, tareas y errores HTTP).
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class TelemetryService {

    private static final ZoneId LIMA_ZONE = ZoneId.of("America/Lima");
    private static final DateTimeFormatter TS_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
    private static final int MAX_STACK_LENGTH = 2000;

    public record TelemetryIssueItem(
            Long id,
            String timestamp,
            String studentCode,
            String flow,
            String severity,
            Integer httpStatus,
            String exceptionType,
            String endpoint,
            String message,
            Long durationMs
    ) {}

    public record TelemetrySummary(
            int windowHours,
            String generatedAt,
            int totalEvents,
            Map<String, Long> countsByFlowAndSeverity,
            List<TelemetryIssueItem> recentIssues
    ) {}

    private final TelemetryEventJpaRepository repository;

    public void recordAsync(
            String studentCode,
            String flow,
            String severity,
            Integer httpStatus,
            String exceptionType,
            String endpoint,
            String message,
            String detail,
            Long durationMs) {
        LocalDateTime now = LocalDateTime.now(LIMA_ZONE);
        CompletableFuture.runAsync(() -> {
            try {
                TelemetryEventEntity entity = TelemetryEventEntity.builder()
                        .studentCode(truncate(normalizeStudentCode(studentCode), 64))
                        .flow(truncate(flow != null ? flow : "UNKNOWN", 48))
                        .severity(truncate(severity != null ? severity : "ERROR", 16))
                        .httpStatus(httpStatus)
                        .exceptionType(truncate(exceptionType, 120))
                        .endpoint(truncate(endpoint, 200))
                        .message(message)
                        .detail(truncate(detail, MAX_STACK_LENGTH))
                        .durationMs(durationMs)
                        .createdAt(now)
                        .build();
                repository.save(entity);
            } catch (Exception ex) {
                log.debug("[Telemetry] No se pudo persistir evento {}: {}", flow, ex.getMessage());
            }
        });
    }

    public void recordExceptionAsync(
            String studentCode,
            String flow,
            Integer httpStatus,
            String endpoint,
            Throwable error) {
        if (error == null) return;
        recordAsync(
                studentCode,
                flow,
                httpStatus != null && httpStatus >= 500 ? "ERROR" : "WARN",
                httpStatus,
                error.getClass().getSimpleName(),
                endpoint,
                error.getMessage(),
                compactStackTrace(error),
                null
        );
    }

    public List<TelemetryEventEntity> listRecent(String flow, String studentCode, int limit) {
        int safeLimit = Math.max(1, Math.min(limit, 200));
        var page = PageRequest.of(0, safeLimit);
        boolean hasFlow = flow != null && !flow.isBlank();
        boolean hasStudent = studentCode != null && !studentCode.isBlank();

        if (hasFlow && hasStudent) {
            return repository.findByFlowAndStudentCodeOrderByCreatedAtDesc(
                    flow.trim().toUpperCase(), studentCode.trim().toUpperCase(), page);
        }
        if (hasFlow) {
            return repository.findByFlowOrderByCreatedAtDesc(flow.trim().toUpperCase(), page);
        }
        if (hasStudent) {
            return repository.findByStudentCodeOrderByCreatedAtDesc(studentCode.trim().toUpperCase(), page);
        }
        return repository.findByOrderByCreatedAtDesc(page);
    }

    public TelemetrySummary summarizeRecent(int hours) {
        int safeHours = Math.max(1, Math.min(hours, 168));
        LocalDateTime now = LocalDateTime.now(LIMA_ZONE);
        List<TelemetryEventEntity> events = repository.findByCreatedAtAfterOrderByCreatedAtDesc(now.minusHours(safeHours));

        Map<String, Long> counts = new LinkedHashMap<>();
        for (TelemetryEventEntity ev : events) {
            String key = ev.getFlow() + ":" + ev.getSeverity();
            counts.merge(key, 1L, Long::sum);
        }

        List<TelemetryIssueItem> issues = events.stream()
                .filter(ev -> "ERROR".equalsIgnoreCase(ev.getSeverity()) || "WARN".equalsIgnoreCase(ev.getSeverity()))
                .limit(25)
                .map(ev -> new TelemetryIssueItem(
                        ev.getId(),
                        ev.getCreatedAt() != null ? ev.getCreatedAt().format(TS_FMT) : null,
                        ev.getStudentCode(),
                        ev.getFlow(),
                        ev.getSeverity(),
                        ev.getHttpStatus(),
                        ev.getExceptionType(),
                        ev.getEndpoint(),
                        ev.getMessage(),
                        ev.getDurationMs()
                ))
                .toList();

        return new TelemetrySummary(safeHours, now.format(TS_FMT), events.size(), counts, issues);
    }

    public static String resolveFlowFromUri(String uri) {
        if (uri == null || uri.isBlank()) return "API_ERROR";
        String lower = uri.toLowerCase();
        if (lower.contains("/auth/login")) return "AUTH_LOGIN";
        if (lower.contains("/auth/bootstrap")) return "AUTH_BOOTSTRAP";
        if (lower.contains("/auth/me") || lower.contains("/auth/profile")) return "AUTH_ME";
        if (lower.contains("/schedule")) return "SCHEDULE_SYNC";
        if (lower.contains("/syllabus")) return "SYLLABUS_SYNC";
        if (lower.contains("/tasks")) return "TASKS_SYNC";
        if (lower.contains("/chat") || lower.contains("/mcp")) return "AI_GATEWAY";
        return "API_ERROR";
    }

    private static String normalizeStudentCode(String code) {
        if (code == null || code.isBlank()) return null;
        String trimmed = code.trim().toUpperCase();
        return "ANONYMOUS_USER".equals(trimmed) ? null : trimmed;
    }

    private static String compactStackTrace(Throwable error) {
        StringWriter sw = new StringWriter();
        error.printStackTrace(new PrintWriter(sw));
        return truncate(sw.toString(), MAX_STACK_LENGTH);
    }

    private static String truncate(String value, int maxLen) {
        if (value == null) return null;
        return value.length() <= maxLen ? value : value.substring(0, maxLen);
    }
}
