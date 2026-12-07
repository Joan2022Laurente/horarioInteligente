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
import java.util.Set;
import java.util.UUID;

@Tag(name = "06. Marketplace Estudiantil", description = "Publicación y gestión de materiales académicos y tutorías")
@Slf4j
@RestController
@RequestMapping({"/marketplace", "/api/v1/marketplace"})
@RequiredArgsConstructor
public class MarketplaceController {

    private final PublishMarketplaceCommandHandler marketplaceCommandHandler;
    private final IStudentRepository studentRepository;

    @Value("${SUPABASE_URL:}")
    private String supabaseUrl;

    @Value("${SUPABASE_SERVICE_ROLE_KEY:}")
    private String supabaseServiceRoleKey;

    private final HttpClient storageHttpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    @Operation(summary = "Catálogo unificado con filtros por tipo, categoría, estado y búsqueda")
    @GetMapping
    public ResponseEntity<ApiResponse<List<MarketplaceDto>>> getItems(
            @CurrentStudent(required = false) String studentId,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String course,
            @RequestParam(defaultValue = "60") int limit) {
        List<MarketplaceDto> items = marketplaceCommandHandler.search(q, type, category, status, course, limit);
        return ResponseEntity.ok(ApiResponse.ok(enrichSellerData(items, studentId)));
    }

    @Operation(summary = "Listado de publicaciones del estudiante autenticado")
    @GetMapping("/mine")
    public ResponseEntity<ApiResponse<List<MarketplaceDto>>> getMyListings(
            @CurrentStudent String studentId) {
        List<MarketplaceDto> items = marketplaceCommandHandler.findByStudentCode(studentId);
        return ResponseEntity.ok(ApiResponse.ok(enrichSellerData(items, studentId)));
    }

    @Operation(summary = "Detalle de una publicación específica")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<MarketplaceDto>> getItemById(
            @CurrentStudent(required = false) String studentId,
            @PathVariable String id) {
        return marketplaceCommandHandler.findById(id)
                .map(item -> ResponseEntity.ok(ApiResponse.ok(enrichSellerData(List.of(item), studentId).get(0))))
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
            @CurrentStudent String studentId,
            @PathVariable String id) {
        return marketplaceCommandHandler.findById(id).map(item -> {
            String sellerCode = trimToNull(item.getSellerCode());
            StudentProfile seller = sellerCode == null
                    ? null
                    : studentRepository.findByStudentCode(sellerCode).orElse(null);

            String sellerName = seller != null && seller.getFullName() != null
                    ? seller.getFullName()
                    : (item.getTutorName() != null ? item.getTutorName() : sellerCode);
            String title = item.getTitle() != null ? item.getTitle() : "publicación";
            String message = String.format(
                    "Hola %s, vi tu publicación de '%s' en el Marketplace de Horario UTP y me interesa coordinar.",
                    sellerName != null ? sellerName : "estudiante",
                    title);

            Map<String, String> response = new LinkedHashMap<>();
            if (sellerName != null && !sellerName.isBlank()) {
                response.put("sellerName", sellerName);
            }
            response.put("prefilledMessage", message);

            String teamsEmail = seller == null ? null : trimToNull(seller.getEmail());
            if (teamsEmail != null) {
                response.put("teamsEmail", teamsEmail);
                response.put("teamsUrl", "https://teams.microsoft.com/l/chat/0/0?users="
                        + URLEncoder.encode(teamsEmail, StandardCharsets.UTF_8));
            }

            String phone = seller == null ? null : trimToNull(seller.getPhoneWhatsapp());
            if (phone != null && phone.matches("9\\d{8}")) {
                response.put("whatsappNumber", phone);
                response.put("whatsappUrl", "https://wa.me/51" + phone
                        + "?text=" + URLEncoder.encode(message, StandardCharsets.UTF_8));
            }

            return ResponseEntity.ok(ApiResponse.ok("Handshake institucional generado", response));
        }).orElseGet(() -> ResponseEntity.status(404).body(ApiResponse.fail("Publicación no encontrada")));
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
        String originalType = original.getContentType();
        String thumbnailType = thumbnail.getContentType();
        if (!"image/webp".equalsIgnoreCase(originalType) || !"image/webp".equalsIgnoreCase(thumbnailType)) {
            return ResponseEntity.badRequest().body(ApiResponse.fail("Las imágenes deben estar comprimidas en WebP."));
        }
        if (supabaseUrl == null || supabaseUrl.isBlank()
                || supabaseServiceRoleKey == null || supabaseServiceRoleKey.isBlank()) {
            return ResponseEntity.status(503).body(ApiResponse.fail("Almacenamiento de imágenes no configurado en el servidor."));
        }

        String baseId = System.currentTimeMillis() + "_" + UUID.randomUUID().toString().substring(0, 6);
        String originalPath = "originals/" + baseId + ".webp";
        String thumbnailPath = "thumbnails/" + baseId + "_thumb.webp";

        boolean originalUploaded = false;
        try {
            uploadObjectToSupabase(originalPath, original.getBytes());
            originalUploaded = true;
            uploadObjectToSupabase(thumbnailPath, thumbnail.getBytes());
        } catch (Exception e) {
            if (originalUploaded) {
                try {
                    deleteObjectFromSupabase(originalPath);
                } catch (Exception cleanupError) {
                    log.warn("[MarketplaceController] No se pudo limpiar la imagen original tras fallo de subida: {}", cleanupError.getMessage());
                }
            }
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
        MarketplaceDto item = marketplaceCommandHandler.findById(id).orElse(null);
        boolean deleted = marketplaceCommandHandler.delete(id, studentId);
        if (!deleted) {
            return ResponseEntity.status(404).body(ApiResponse.fail("Publicación no encontrada o ya eliminada"));
        }
        boolean mediaCleaned = cleanupMarketplaceMedia(item);
        String message = mediaCleaned
                ? "Publicación eliminada exitosamente"
                : "Publicación eliminada; no se pudieron limpiar todas las imágenes almacenadas";
        return ResponseEntity.ok(ApiResponse.ok(message, null));
    }

    private boolean cleanupMarketplaceMedia(MarketplaceDto item) {
        if (item == null) return true;
        Set<String> objectPaths = new java.util.LinkedHashSet<>();
        addStoragePath(item.getImageUrl(), objectPaths);
        addStoragePath(item.getThumbnailUrl(), objectPaths);
        if (objectPaths.isEmpty()) return true;
        if (supabaseServiceRoleKey == null || supabaseServiceRoleKey.isBlank()) return false;

        boolean allCleaned = true;
        for (String objectPath : objectPaths) {
            try {
                deleteObjectFromSupabase(objectPath);
            } catch (Exception e) {
                allCleaned = false;
                log.warn("[MarketplaceController] No se pudo eliminar la imagen [{}]: {}", objectPath, e.getMessage());
            }
        }
        return allCleaned;
    }

    private void addStoragePath(String publicUrl, Set<String> target) {
        if (publicUrl == null || publicUrl.isBlank()) return;
        String marker = "/storage/v1/object/public/marketplace/";
        int index = publicUrl.indexOf(marker);
        if (index < 0) return;
        String path = publicUrl.substring(index + marker.length());
        if (!path.isBlank()) target.add(path);
    }

    private void deleteObjectFromSupabase(String objectPath) throws Exception {
        String cleanBase = supabaseUrl.endsWith("/") ? supabaseUrl.substring(0, supabaseUrl.length() - 1) : supabaseUrl;
        String endpoint = cleanBase + "/storage/v1/object/marketplace/" + objectPath;
        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(endpoint))
                .timeout(Duration.ofSeconds(15))
                .header("apikey", supabaseServiceRoleKey)
                .header("Authorization", "Bearer " + supabaseServiceRoleKey)
                .DELETE()
                .build();
        HttpResponse<String> res = storageHttpClient.send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() != 404 && (res.statusCode() < 200 || res.statusCode() >= 300)) {
            throw new IllegalStateException("Supabase Storage HTTP " + res.statusCode() + ": " + res.body());
        }
    }

    @Operation(summary = "Publicar un nuevo producto o servicio en el marketplace")
    @PostMapping({"", "/publish"})
    public ResponseEntity<ApiResponse<MarketplaceDto>> publishItem(
            @CurrentStudent String currentStudentId,
            @RequestBody MarketplacePublishRequest request) {
        String title = trimToNull(request.getTitle());
        if (title == null || title.length() > 255) {
            return ResponseEntity.badRequest().body(ApiResponse.fail("El título es obligatorio y no puede exceder 255 caracteres."));
        }
        String imageUrl = trimToNull(request.getImageUrl());
        if (imageUrl == null || !imageUrl.matches("^https?://.+")) {
            return ResponseEntity.badRequest().body(ApiResponse.fail("La imagen de la publicación es obligatoria y debe ser una URL http(s)."));
        }
        Double priceVal = request.getNumericPrice();
        if (priceVal == null || !Double.isFinite(priceVal) || priceVal <= 0) {
            return ResponseEntity.badRequest().body(ApiResponse.fail("El precio debe ser mayor a 0."));
        }
        String category = trimToNull(request.getCategory());
        if (category == null || category.length() > 64) {
            return ResponseEntity.badRequest().body(ApiResponse.fail("La categoría es obligatoria."));
        }
        String itemType = trimToNull(request.getItemType());
        if (itemType == null || (!itemType.equalsIgnoreCase("PRODUCT") && !itemType.equalsIgnoreCase("SERVICE"))) {
            return ResponseEntity.badRequest().body(ApiResponse.fail("El tipo debe ser PRODUCT o SERVICE."));
        }

        StudentProfile seller = studentRepository
                .findByStudentCode(currentStudentId.trim().toUpperCase())
                .orElseThrow(() -> new IllegalArgumentException(
                        "No existe el perfil del vendedor para la sesión autenticada."));

        String formattedPrice = String.format("S/ %.2f", priceVal);
        String thumbnailUrl = trimToNull(request.getThumbnailUrl());

        PublishMarketplaceCommand command = PublishMarketplaceCommand.builder()
                .itemType(itemType.toUpperCase())
                .category(category.toUpperCase())
                .serviceType(trimToNull(request.getServiceType()))
                .condition(trimToNull(request.getCondition()))
                .price(formattedPrice)
                .numericPrice(priceVal)
                .originalPrice(null)
                .unit(trimToNull(request.getUnit()))
                .title(title)
                .description(trimToNull(request.getDescription()))
                .imageUrl(imageUrl)
                .thumbnailUrl(thumbnailUrl != null ? thumbnailUrl : imageUrl)
                .badge(null)
                .location(trimToNull(request.getLocation()) != null
                        ? request.getLocation().trim()
                        : seller.getCampus())
                .sellerCode(seller.getStudentCode())
                .campus(seller.getCampus())
                .courseName(trimToNull(request.getCourseName()))
                .tutorName(seller.getFullName() != null ? seller.getFullName() : seller.getStudentCode())
                .tutorCareer(seller.getCareer())
                .tutorCycle(seller.getCurrentCycle())
                .contactMethod(null)
                .build();

        MarketplaceDto saved = marketplaceCommandHandler.handle(command);
        log.info("[MarketplaceController] Nueva publicación registrada en base de datos: {} ({})", saved.getTitle(), saved.getId());
        return ResponseEntity.ok(ApiResponse.ok("Publicación creada exitosamente",
                enrichSellerData(List.of(saved), currentStudentId).get(0)));
    }

    private List<MarketplaceDto> enrichSellerData(List<MarketplaceDto> items, String viewerCode) {
        if (items == null || items.isEmpty()) return List.of();

        Set<String> sellerCodes = new java.util.LinkedHashSet<>();
        for (MarketplaceDto item : items) {
            String code = trimToNull(item.getSellerCode());
            if (code != null) sellerCodes.add(code.toUpperCase());
        }

        Map<String, StudentProfile> byCode = new LinkedHashMap<>();
        if (!sellerCodes.isEmpty()) {
            for (StudentProfile profile : studentRepository.findByStudentCodeIn(sellerCodes)) {
                if (profile.getStudentCode() != null) {
                    byCode.put(profile.getStudentCode().toUpperCase(), profile);
                }
            }
        }

        String viewer = trimToNull(viewerCode);
        for (MarketplaceDto item : items) {
            String code = trimToNull(item.getSellerCode());
            StudentProfile seller = code == null ? null : byCode.get(code.toUpperCase());
            if (seller != null) {
                item.setAvatarUrl(seller.getAvatarUrl());
                item.setAvatarColor(seller.getAvatarColor());
                item.setPhoneWhatsapp(seller.getPhoneWhatsapp());
                if (item.getCampus() == null) item.setCampus(seller.getCampus());
                if (item.getTutorName() == null) item.setTutorName(seller.getFullName());
                if (item.getTutorCareer() == null) item.setTutorCareer(seller.getCareer());
                if (item.getTutorCycle() == null) item.setTutorCycle(seller.getCurrentCycle());
            }
            item.setMine(viewer != null && code != null && viewer.equalsIgnoreCase(code));
        }
        return items;
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
