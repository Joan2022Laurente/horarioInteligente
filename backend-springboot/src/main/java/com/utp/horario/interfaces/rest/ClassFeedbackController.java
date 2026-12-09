package com.utp.horario.interfaces.rest;

import com.utp.horario.application.service.ClassFeedbackService;
import com.utp.horario.infrastructure.entities.ClassFeedbackEntity;
import com.utp.horario.infrastructure.security.CurrentStudent;
import com.utp.horario.interfaces.rest.dto.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

/** Feedback rápido por clase (“¿se entendió el tema?”) del alumno autenticado. */
@Tag(name = "09. Feedback por clase", description = "Registro propio de comprensión por curso y semana")
@RestController
@RequestMapping({"/schedule", "/api/v1/schedule"})
@RequiredArgsConstructor
public class ClassFeedbackController {

    private final ClassFeedbackService classFeedbackService;

    public record ClassFeedbackRequest(
            @NotBlank @Size(max = 64) String courseCode,
            @Min(1) @Max(30) int weekNumber,
            @NotNull Boolean understood
    ) {}

    @Operation(summary = "Registrar o actualizar si el alumno entendió el tema de la clase")
    @PostMapping("/class-feedback")
    public ResponseEntity<ApiResponse<Map<String, Object>>> record(
            @CurrentStudent String studentCode,
            @Valid @RequestBody ClassFeedbackRequest request) {
        ClassFeedbackEntity saved = classFeedbackService.recordFeedback(
                studentCode, request.courseCode(), request.weekNumber(), request.understood());
        return ResponseEntity.ok(ApiResponse.ok("Feedback de clase registrado", toBody(saved)));
    }

    @Operation(summary = "Consultar el feedback propio de una clase (curso + semana)")
    @GetMapping("/class-feedback")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getOwn(
            @CurrentStudent String studentCode,
            @RequestParam String courseCode,
            @RequestParam int weekNumber) {
        return classFeedbackService.getOwnFeedback(studentCode, courseCode, weekNumber)
                .map(entity -> ResponseEntity.ok(ApiResponse.ok("Feedback obtenido", toBody(entity))))
                .orElseGet(() -> ResponseEntity.ok(ApiResponse.ok("Sin feedback registrado aún", null)));
    }

    private Map<String, Object> toBody(ClassFeedbackEntity entity) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("courseCode", entity.getCourseCode());
        body.put("weekNumber", entity.getWeekNumber());
        body.put("understood", entity.isUnderstood());
        body.put("updatedAt", entity.getUpdatedAt());
        return body;
    }
}
