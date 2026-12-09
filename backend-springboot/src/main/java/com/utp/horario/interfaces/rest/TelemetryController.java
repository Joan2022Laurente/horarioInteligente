package com.utp.horario.interfaces.rest;

import com.utp.horario.application.service.TelemetryService;
import com.utp.horario.infrastructure.entities.TelemetryEventEntity;
import com.utp.horario.infrastructure.security.AdminAccessService;
import com.utp.horario.infrastructure.security.CurrentStudent;
import com.utp.horario.interfaces.rest.dto.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "08. Telemetría", description = "Captura de errores de flujo inicial en BD y consulta administrativa")
@RestController
@RequiredArgsConstructor
public class TelemetryController {

    private final TelemetryService telemetryService;
    private final AdminAccessService adminAccessService;

    public record ClientErrorReport(
            @Size(max = 64) String studentCode,
            @NotBlank @Size(max = 48) String flow,
            Integer httpStatus,
            @NotBlank @Size(max = 200) String endpoint,
            @Size(max = 1000) String message,
            @Size(max = 1500) String detail,
            Long durationMs
    ) {}

    @Operation(summary = "Registrar error HTTP o de flujo reportado por el cliente Angular")
    @PostMapping({"/telemetry/client-error", "/api/v1/telemetry/client-error"})
    public ResponseEntity<ApiResponse<Void>> reportClientError(
            @CurrentStudent(required = false) String authenticatedStudent,
            @Valid @RequestBody ClientErrorReport report) {
        String effectiveStudent = (authenticatedStudent != null && !authenticatedStudent.isBlank())
                ? authenticatedStudent
                : report.studentCode();

        telemetryService.recordAsync(
                effectiveStudent,
                report.flow(),
                "ERROR",
                report.httpStatus(),
                "ClientHttpError",
                report.endpoint(),
                report.message(),
                report.detail(),
                report.durationMs()
        );
        return ResponseEntity.accepted().body(ApiResponse.ok("Evento de telemetría registrado", null));
    }

    public record ChatFeedbackReport(
            @NotBlank @Pattern(regexp = "UP|DOWN") String rating,
            @Size(max = 64) String messageId,
            @Size(max = 300) String context
    ) {}

    public record SurveyReport(
            @Min(1) @Max(5) int rating,
            @Size(max = 48) String category,
            @Size(max = 1000) String comment
    ) {}

    @Operation(summary = "Registrar si una respuesta del Copiloto fue útil (UP/DOWN)")
    @PostMapping({"/chat/feedback", "/api/v1/chat/feedback"})
    public ResponseEntity<ApiResponse<Void>> recordChatFeedback(
            @CurrentStudent String studentCode,
            @Valid @RequestBody ChatFeedbackReport report) {
        telemetryService.recordAsync(
                studentCode,
                "CHAT_FEEDBACK",
                "INFO",
                200,
                null,
                "/api/v1/chat/feedback",
                "rating=" + report.rating() + (report.messageId() != null ? " messageId=" + report.messageId() : ""),
                report.context(),
                null
        );
        return ResponseEntity.ok(ApiResponse.ok("Feedback registrado", null));
    }

    @Operation(summary = "Registrar respuesta de la encuesta in-app")
    @PostMapping({"/survey", "/api/v1/survey"})
    public ResponseEntity<ApiResponse<Void>> recordSurvey(
            @CurrentStudent String studentCode,
            @Valid @RequestBody SurveyReport report) {
        telemetryService.recordAsync(
                studentCode,
                "SURVEY_RESPONSE",
                "INFO",
                200,
                null,
                "/api/v1/survey",
                "rating=" + report.rating() + " category=" + (report.category() != null ? report.category() : "GENERAL"),
                report.comment(),
                null
        );
        return ResponseEntity.ok(ApiResponse.ok("Encuesta registrada", null));
    }

    @Operation(summary = "Listar eventos recientes de telemetría (solo ADMIN)")
    @GetMapping({"/admin/telemetry/events", "/api/v1/admin/telemetry/events"})
    public ResponseEntity<ApiResponse<List<TelemetryEventEntity>>> listEvents(
            @CurrentStudent String studentCode,
            @RequestParam(required = false) String flow,
            @RequestParam(required = false) String filterStudent,
            @RequestParam(defaultValue = "50") int limit) {
        adminAccessService.requireAdmin(studentCode);
        return ResponseEntity.ok(ApiResponse.ok(
                telemetryService.listRecent(flow, filterStudent, limit)));
    }

    @Operation(summary = "Resumen agrupado de incidencias recientes con fecha/hora Lima (solo ADMIN)")
    @GetMapping({"/admin/telemetry/summary", "/api/v1/admin/telemetry/summary"})
    public ResponseEntity<ApiResponse<TelemetryService.TelemetrySummary>> getSummary(
            @CurrentStudent String studentCode,
            @RequestParam(defaultValue = "24") int hours) {
        adminAccessService.requireAdmin(studentCode);
        return ResponseEntity.ok(ApiResponse.ok(
                telemetryService.summarizeRecent(hours)));
    }
}
