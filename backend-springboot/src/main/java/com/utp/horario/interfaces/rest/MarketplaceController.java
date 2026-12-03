package com.utp.horario.interfaces.rest;

import com.utp.horario.application.command.PublishMarketplaceCommand;
import com.utp.horario.application.dtos.MarketplaceDto;
import com.utp.horario.application.handle.PublishMarketplaceCommandHandler;
import com.utp.horario.domain.model.aggregate.StudentProfile;
import com.utp.horario.domain.model.repositories.IStudentRepository;
import com.utp.horario.infrastructure.security.CurrentStudent;
import com.utp.horario.interfaces.rest.dto.ApiResponse;
import com.utp.horario.interfaces.rest.dto.MarketplacePublishRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Tag(name = "06. Marketplace Estudiantil", description = "Publicación y gestión de materiales académicos y tutorías")
@Slf4j
@RestController
@RequestMapping({"/marketplace", "/api/v1/marketplace"})
@RequiredArgsConstructor
public class MarketplaceController {

    private final PublishMarketplaceCommandHandler marketplaceCommandHandler;
    private final IStudentRepository studentRepository;

    @Value("${SUPABASE_URL:https://vngkmsmyuuukyzvqbovs.supabase.co}")
    private String supabaseUrl;

    @Value("${SUPABASE_SERVICE_ROLE_KEY:}")
    private String supabaseServiceRoleKey;

    private final HttpClient storageHttpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    @Operation(summary = "Catálogo unificado con filtros por tipo, categoría, estado y búsqueda")
    @GetMapping
    public ResponseEntity<ApiResponse<List<MarketplaceDto>>> getItems(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String course) {
        List<MarketplaceDto> items = marketplaceCommandHandler.search(q, type, category, status, course);
        return ResponseEntity.ok(ApiResponse.ok(items));
    }

    @Operation(summary = "Listado de publicaciones del estudiante autenticado")
    @GetMapping("/mine")
    public ResponseEntity<ApiResponse<List<MarketplaceDto>>> getMyListings(
            @CurrentStudent String studentId) {
        List<MarketplaceDto> items = marketplaceCommandHandler.findByStudentCode(studentId);
        return ResponseEntity.ok(ApiResponse.ok(items));
    }

    @Operation(summary = "Detalle de una publicación específica")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<MarketplaceDto>> getItemById(@PathVariable String id) {
        return marketplaceCommandHandler.findById(id)
                .map(item -> ResponseEntity.ok(ApiResponse.ok(item)))
                .orElseGet(() -> ResponseEntity.status(404).body(ApiResponse.fail("Publicación no encontrada")));
    }

    @Operation(summary = "Transición de estado: AVAILABLE <-> RESERVED -> SOLD (productos) o AVAILABLE <-> PAUSED (servicios)")
    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<MarketplaceDto>> updateStatus(
            @CurrentStudent String studentId,
            @PathVariable String id,
            @RequestBody Map<String, String> body) {
        String newStatus = body.get("status");
        if (newStatus == null || newStatus.isBlank()) {
            return ResponseEntity.badRequest().body(ApiResponse.fail("El campo 'status' es obligatorio."));
        }
        try {
            return marketplaceCommandHandler.updateStatus(id, newStatus, studentId)
                    .map(updated -> ResponseEntity.ok(ApiResponse.ok("Estado actualizado correctamente", updated)))
                    .orElseGet(() -> ResponseEntity.status(404).body(ApiResponse.fail("Publicación no encontrada")));
        } catch (IllegalStateException e) {
            return ResponseEntity.badRequest().body(ApiResponse.fail(e.getMessage()));
        }
    }

    @Operation(summary = "Registra intención de contacto y devuelve deep links seguros (Teams / WhatsApp)")
    @PostMapping("/{id}/contact")
    public ResponseEntity<ApiResponse<Map<String, String>>> getContactHandshake(
            @CurrentStudent(required = false) String studentId,
            @PathVariable String id) {
        return marketplaceCommandHandler.findById(id).map(item -> {
            String tutor = item.getTutorName() != null ? item.getTutorName() : "Estudiante UTP";
            String title = item.getTitle() != null ? item.getTitle() : "publicación";
            String contactRaw = item.getContactMethod() != null ? item.getContactMethod() : "";

            String teamsEmail = resolveInstitutionalEmail(contactRaw, tutor);
            String message = String.format("Hola %s, vi tu publicación de '%s' en el Marketplace de Horario UTP y me interesa coordinar.", tutor, title);

            Map<String, String> response = new LinkedHashMap<>();
            response.put("sellerName", tutor);
            response.put("prefilledMessage", message);
            // Solo se exponen canales reales: si no hay correo institucional válido, Teams queda vacío.
            if (teamsEmail != null && !teamsEmail.isBlank()) {
                response.put("teamsEmail", teamsEmail);
                response.put("teamsUrl", "https://teams.microsoft.com/l/chat/0/0?users=" + URLEncoder.encode(teamsEmail, StandardCharsets.UTF_8));
            }

            resolveSellerProfile(contactRaw, tutor).ifPresent(seller -> {
                String phone = seller.getPhoneWhatsapp();
                if (phone != null && phone.trim().matches("9\\d{8}")) {
                    String cleanPhone = phone.trim();
                    response.put("whatsappNumber", cleanPhone);
                    response.put("whatsappUrl", "https://wa.me/51" + cleanPhone + "?text=" + URLEncoder.encode(message, StandardCharsets.UTF_8));
                }
            });

            return ResponseEntity.ok(ApiResponse.ok("Handshake institucional generado", response));
        }).orElseGet(() -> ResponseEntity.status(404).body(ApiResponse.fail("Publicación no encontrada")));
    }

    private java.util.Optional<StudentProfile> resolveSellerProfile(String contactRaw, String tutorName) {
        java.util.regex.Matcher matcher = java.util.regex.Pattern.compile("([uU]\\d{8})").matcher(contactRaw + " " + tutorName);
        if (!matcher.find()) {
            return java.util.Optional.empty();
        }
        String code = matcher.group(1).toUpperCase();
        return studentRepository.findByStudentCode(code)
                .or(() -> studentRepository.findByStudentCode(code.toLowerCase()));
    }

    /**
     * Resuelve únicamente un correo institucional real (uXXXXXXXX@utp.edu.pe).
     * Nunca devuelve un correo genérico: si no hay identidad verificable, el canal se omite.
     */
    private String resolveInstitutionalEmail(String contactRaw, String tutorName) {
        java.util.regex.Matcher emailMatcher = java.util.regex.Pattern
                .compile("([uU]\\d{8}@utp\\.edu\\.pe)")
                .matcher(contactRaw);
        if (emailMatcher.find()) {
            return emailMatcher.group(1).toLowerCase();
        }
        if (tutorName != null && tutorName.matches("[uU]\\d{8}")) {
            return tutorName.toLowerCase() + "@utp.edu.pe";
        }
        return null;
    }

    @Operation(summary = "Sube imagen optimizada (original + thumbnail WebP) a Supabase Storage")
    @PostMapping(value = "/media", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<Map<String, String>>> uploadMedia(
            @CurrentStudent String currentStudentId,
            @RequestPart("original") MultipartFile original,
            @RequestPart("thumbnail") MultipartFile thumbnail) {
        if (original == null || original.isEmpty() || thumbnail == null || thumbnail.isEmpty()) {
            return ResponseEntity.badRequest().body(ApiResponse.fail("Las imágenes original y miniatura son obligatorias."));
        }
        if (original.getSize() > 5 * 1024 * 1024 || thumbnail.getSize() > 2 * 1024 * 1024) {
            return ResponseEntity.badRequest().body(ApiResponse.fail("La imagen excede el tamaño máximo permitido (5 MB)."));
        }
        if (supabaseServiceRoleKey == null || supabaseServiceRoleKey.isBlank()) {
            return ResponseEntity.status(503).body(ApiResponse.fail("Almacenamiento de imágenes no configurado en el servidor."));
        }

        String baseId = System.currentTimeMillis() + "_" + UUID.randomUUID().toString().substring(0, 6);
        String originalPath = "originals/" + baseId + ".webp";
        String thumbnailPath = "thumbnails/" + baseId + "_thumb.webp";

        try {
            uploadObjectToSupabase(originalPath, original.getBytes());
            uploadObjectToSupabase(thumbnailPath, thumbnail.getBytes());
        } catch (Exception e) {
            log.error("[MarketplaceController] Error subiendo imagen a Supabase Storage: {}", e.getMessage());
            return ResponseEntity.status(502).body(ApiResponse.fail("No se pudo subir la imagen al almacenamiento: " + e.getMessage()));
        }

        String cleanBase = supabaseUrl.endsWith("/") ? supabaseUrl.substring(0, supabaseUrl.length() - 1) : supabaseUrl;
        Map<String, String> urls = new LinkedHashMap<>();
        urls.put("originalUrl", cleanBase + "/storage/v1/object/public/marketplace/" + originalPath);
        urls.put("thumbnailUrl", cleanBase + "/storage/v1/object/public/marketplace/" + thumbnailPath);
        return ResponseEntity.ok(ApiResponse.ok("Imagen subida correctamente", urls));
    }

    private void uploadObjectToSupabase(String objectPath, byte[] bytes) throws Exception {
        String cleanBase = supabaseUrl.endsWith("/") ? supabaseUrl.substring(0, supabaseUrl.length() - 1) : supabaseUrl;
        String endpoint = cleanBase + "/storage/v1/object/marketplace/" + objectPath;
        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(endpoint))
                .timeout(Duration.ofSeconds(15))
                .header("apikey", supabaseServiceRoleKey)
                .header("Authorization", "Bearer " + supabaseServiceRoleKey)
                .header("Content-Type", "image/webp")
                .header("x-upsert", "true")
                .POST(HttpRequest.BodyPublishers.ofByteArray(bytes))
                .build();
        HttpResponse<String> res = storageHttpClient.send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() < 200 || res.statusCode() >= 300) {
            throw new IllegalStateException("Supabase Storage HTTP " + res.statusCode() + ": " + res.body());
        }
    }

    @Operation(summary = "Eliminar publicación propia")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteItem(
            @CurrentStudent String studentId,
            @PathVariable String id) {
        try {
            boolean deleted = marketplaceCommandHandler.delete(id, studentId);
            if (!deleted) {
                return ResponseEntity.status(404).body(ApiResponse.fail("Publicación no encontrada o ya eliminada"));
            }
            return ResponseEntity.ok(ApiResponse.ok("Publicación eliminada exitosamente", null));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(403).body(ApiResponse.fail(e.getMessage()));
        }
    }

    @Operation(summary = "Publicar un nuevo producto o servicio en el marketplace")
    @PostMapping({"", "/publish"})
    public ResponseEntity<ApiResponse<MarketplaceDto>> publishItem(
            @CurrentStudent String currentStudentId,
            @RequestBody MarketplacePublishRequest request) {
        if (request.getTitle() == null || request.getTitle().isBlank()) {
            return ResponseEntity.badRequest().body(ApiResponse.fail("El título es obligatorio"));
        }
        if (request.getImageUrl() == null || request.getImageUrl().isBlank()) {
            return ResponseEntity.badRequest().body(ApiResponse.fail("La imagen de la publicación es obligatoria."));
        }

        Double priceVal = request.getNumericPrice() != null ? request.getNumericPrice() : 0.0;
        String formattedPrice = String.format("S/ %.2f", priceVal);

        String effectiveTutor = (request.getTutorName() != null && !request.getTutorName().isBlank())
                ? request.getTutorName()
                : currentStudentId;
        // El canal institucional se deriva de la identidad autenticada, nunca del cuerpo de la petición.
        String institutionalEmail = currentStudentId.trim().toLowerCase() + "@utp.edu.pe";

        PublishMarketplaceCommand command = PublishMarketplaceCommand.builder()
                .itemType(request.getItemType() != null ? request.getItemType() : "PRODUCT")
                .category(request.getCategory() != null ? request.getCategory() : "CLOTHING_THRIFT")
                .serviceType(request.getServiceType() != null ? request.getServiceType() : "General")
                .condition(request.getCondition() != null ? request.getCondition() : "SEMINUEVO")
                .price(formattedPrice)
                .numericPrice(priceVal)
                .originalPrice(priceVal)
                .unit(request.getUnit() != null ? request.getUnit() : "/ unidad")
                .title(request.getTitle())
                .description(request.getDescription() != null ? request.getDescription() : "")
                .imageUrl(request.getImageUrl())
                .thumbnailUrl(request.getThumbnailUrl() != null && !request.getThumbnailUrl().isBlank()
                        ? request.getThumbnailUrl()
                        : request.getImageUrl())
                .badge(null)
                .location(request.getLocation() != null ? request.getLocation() : "Campus UTP")
                .tutorName(effectiveTutor)
                .tutorCareer(request.getTutorCareer() != null && !request.getTutorCareer().isBlank() ? request.getTutorCareer().trim() : null)
                .tutorCycle(request.getTutorCycle())
                .contactMethod(institutionalEmail)
                .build();

        MarketplaceDto saved = marketplaceCommandHandler.handle(command);
        log.info("[MarketplaceController] Nueva publicación registrada en base de datos: {} ({})", saved.getTitle(), saved.getId());
        return ResponseEntity.ok(ApiResponse.ok("Publicación creada exitosamente", saved));
    }
}
