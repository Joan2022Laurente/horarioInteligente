package com.utp.horario.interfaces.rest;

import com.utp.horario.application.service.OpenRouterKeyPoolService;
import com.utp.horario.application.service.OpenRouterKeyPoolService.OpenRouterKeySummary;
import com.utp.horario.infrastructure.security.AdminAccessService;
import com.utp.horario.infrastructure.security.CurrentStudent;
import com.utp.horario.interfaces.rest.dto.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Tag(name = "07. Administración OpenRouter", description = "Gestión cifrada de API keys de OpenRouter y métricas de rotación (solo ADMIN)")
@RestController
@RequestMapping({"/admin/openrouter-keys", "/api/v1/admin/openrouter-keys"})
@RequiredArgsConstructor
public class AdminOpenRouterKeyController {

    private final AdminAccessService adminAccessService;
    private final OpenRouterKeyPoolService keyPoolService;

    public record CreateOpenRouterKeyRequest(
            @Size(max = 80, message = "La etiqueta no puede superar 80 caracteres.")
            String label,
            @NotBlank(message = "La API key de OpenRouter es obligatoria.")
            String apiKey
    ) {}

    @Operation(summary = "Listar API keys de OpenRouter registradas (enmascaradas) y sus contadores")
    @GetMapping
    public ResponseEntity<ApiResponse<List<OpenRouterKeySummary>>> listKeys(@CurrentStudent String studentCode) {
        adminAccessService.requireAdmin(studentCode);
        return ResponseEntity.ok(ApiResponse.ok(keyPoolService.listKeySummaries()));
    }

    @Operation(summary = "Registrar y cifrar una nueva API key de OpenRouter en la base de datos")
    @PostMapping
    public ResponseEntity<ApiResponse<OpenRouterKeySummary>> createKey(
            @CurrentStudent String studentCode,
            @Valid @RequestBody CreateOpenRouterKeyRequest request) {
        adminAccessService.requireAdmin(studentCode);
        OpenRouterKeySummary created = keyPoolService.addKey(request.label(), request.apiKey(), studentCode);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("API key cifrada y guardada correctamente.", created));
    }

    @Operation(summary = "Habilitar o deshabilitar una API key del pool")
    @PatchMapping("/{id}/toggle")
    public ResponseEntity<ApiResponse<OpenRouterKeySummary>> toggleKey(
            @CurrentStudent String studentCode,
            @PathVariable String id) {
        adminAccessService.requireAdmin(studentCode);
        OpenRouterKeySummary updated = keyPoolService.toggleKey(id);
        return ResponseEntity.ok(ApiResponse.ok("Estado de API key actualizado.", updated));
    }

    @Operation(summary = "Eliminar una API key del pool")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteKey(
            @CurrentStudent String studentCode,
            @PathVariable String id) {
        adminAccessService.requireAdmin(studentCode);
        keyPoolService.deleteKey(id);
        return ResponseEntity.ok(ApiResponse.ok("API key eliminada del pool.", null));
    }
}
