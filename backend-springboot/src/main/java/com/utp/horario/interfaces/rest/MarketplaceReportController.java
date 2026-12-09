package com.utp.horario.interfaces.rest;

import com.utp.horario.infrastructure.entities.MarketplaceReportEntity;
import com.utp.horario.infrastructure.repositories.JPAMarketplaceReportRepository;
import com.utp.horario.infrastructure.repositories.JPAMarketplaceRepository;
import com.utp.horario.infrastructure.security.AdminAccessService;
import com.utp.horario.infrastructure.security.CurrentStudent;
import com.utp.horario.interfaces.rest.dto.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/** Reportes de publicaciones del Marketplace: creación del alumno y revisión admin. */
@Tag(name = "10. Reportes Marketplace", description = "Denuncias de publicaciones y cola de moderación")
@RestController
@RequestMapping({"/marketplace", "/api/v1/marketplace"})
@RequiredArgsConstructor
public class MarketplaceReportController {

    private final JPAMarketplaceReportRepository reportRepository;
    private final JPAMarketplaceRepository itemRepository;
    private final AdminAccessService adminAccessService;

    public record ReportRequest(
            @NotBlank @Pattern(regexp = "SPAM|FAKE_PRODUCT|MISLEADING_PRICE|INAPPROPRIATE|OTHER") String reason,
            @Size(max = 500) String detail
    ) {}

    @Operation(summary = "Reportar una publicación del Marketplace")
    @PostMapping("/items/{id}/report")
    public ResponseEntity<ApiResponse<MarketplaceReportEntity>> report(
            @CurrentStudent String studentCode,
            @PathVariable String id,
            @Valid @RequestBody ReportRequest request) {
        if (!itemRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        MarketplaceReportEntity saved = reportRepository.save(MarketplaceReportEntity.builder()
                .id(UUID.randomUUID().toString())
                .itemId(id)
                .reporterCode(studentCode.trim().toUpperCase())
                .reason(request.reason())
                .detail(request.detail())
                .status("NEW")
                .createdAt(LocalDateTime.now())
                .build());
        return ResponseEntity.ok(ApiResponse.ok("Reporte registrado. Lo revisará el equipo.", saved));
    }

    @Operation(summary = "Listar reportes recientes (solo ADMIN)")
    @GetMapping("/admin/reports")
    public ResponseEntity<ApiResponse<List<MarketplaceReportEntity>>> listReports(
            @CurrentStudent String studentCode,
            @RequestParam(defaultValue = "50") int limit) {
        adminAccessService.requireAdmin(studentCode);
        int safeLimit = Math.max(1, Math.min(limit, 200));
        return ResponseEntity.ok(ApiResponse.ok(
                reportRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(0, safeLimit))));
    }
}
