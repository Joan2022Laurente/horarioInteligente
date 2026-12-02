package com.utp.horario.interfaces.rest;

import com.utp.horario.application.service.TelemetryService;
import com.utp.horario.infrastructure.entities.TelemetryEventEntity;
import com.utp.horario.infrastructure.security.AdminAccessService;
import com.utp.horario.infrastructure.security.CurrentStudent;
import com.utp.horario.interfaces.rest.dto.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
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
