package com.utp.horario.application.service;

import com.utp.horario.domain.model.exceptions.ResourceNotFoundException;
import com.utp.horario.infrastructure.entities.NetworkingPostMediaEntity;
import com.utp.horario.infrastructure.repositories.JPANetworkingPostMediaRepository;
import com.utp.horario.infrastructure.storage.SupabaseStorageService;
import com.utp.horario.interfaces.rest.dto.NetworkingPostMediaDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Adjuntos de Publicaciones: subida de imagen optimizada (WebP) a Supabase
 * Storage, adjunte a un post y limpieza. Solo imágenes en V1: el video está
 * modelado (`VIDEO`) pero desactivado por flag y rechazado en el servidor.
 *
 * Reglas duras: el dueño siempre es el `student_code` del JWT (nunca el body);
 * solo se adjuntan media_ids propios en estado PENDING; sin storage
 * configurado se responde 503 sin crear filas ni simular éxito.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class NetworkingMediaService {

    public static final String KIND_IMAGE = "IMAGE";
    public static final String KIND_VIDEO = "VIDEO";
    public static final String STATUS_PENDING = "PENDING";
    public static final String STATUS_READY = "READY";
    public static final String STATUS_FAILED = "FAILED";

    private final JPANetworkingPostMediaRepository mediaRepository;
    private final SupabaseStorageService storageService;

    @Value("${app.networking.media.video-enabled:false}")
    boolean videoEnabled;

    @Value("${app.networking.media.bucket:networking}")
    String bucket;

    @Value("${app.networking.media.max-images-per-post:4}")
    int maxImagesPerPost;

    @Value("${app.networking.media.max-optimized-bytes:3145728}")
    long maxOptimizedBytes;

    @Value("${app.networking.media.max-thumbnail-bytes:524288}")
    long maxThumbnailBytes;

    @Value("${app.networking.media.max-pending-per-owner:20}")
    int maxPendingPerOwner;

    @Value("${app.networking.media.max-daily-uploads-per-owner:100}")
    int maxDailyUploadsPerOwner;

    @Value("${app.networking.media.pending-ttl-hours:24}")
    long pendingTtlHours;

    /**
     * Sube la imagen ya optimizada en cliente (original WebP + thumbnail WebP) y
     * crea la fila PENDING. El archivo fuente del usuario nunca llega al servidor:
     * solo se aceptan los blobs WebP que produce el pipeline del navegador.
     */
    public NetworkingPostMediaDto uploadImage(String ownerCode, MultipartFile original, MultipartFile thumbnail) {
        String owner = normalizeCode(ownerCode);
        if (owner == null) {
            throw new IllegalArgumentException("Identidad de estudiante requerida para subir imágenes.");
        }
        rejectVideoIfAny(original, thumbnail);
        if (original == null || original.isEmpty() || thumbnail == null || thumbnail.isEmpty()) {
            throw new IllegalArgumentException("Las imágenes original y miniatura son obligatorias.");
        }
        if (!"image/webp".equalsIgnoreCase(original.getContentType())
                || !"image/webp".equalsIgnoreCase(thumbnail.getContentType())) {
            throw new IllegalArgumentException("Las imágenes deben estar comprimidas en WebP.");
        }
        if (original.getSize() > maxOptimizedBytes) {
            throw new IllegalArgumentException("La imagen optimizada excede el tamaño máximo permitido.");
        }
        if (thumbnail.getSize() > maxThumbnailBytes) {
            throw new IllegalArgumentException("La miniatura excede el tamaño máximo permitido.");
        }
        if (!storageService.isConfigured()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Almacenamiento de imágenes no configurado en el servidor.");
        }

        byte[] originalBytes = readBytes(original);
        byte[] thumbnailBytes = readBytes(thumbnail);
        if (!isWebP(originalBytes) || !isWebP(thumbnailBytes)) {
            throw new IllegalArgumentException("El archivo no es una imagen WebP válida.");
        }

        enforceQuotas(owner);

        String mediaId = UUID.randomUUID().toString();
        LocalDateTime now = LocalDateTime.now();
        String prefix = "networking/" + owner + "/" + now.format(DateTimeFormatter.ofPattern("yyyy/MM")) + "/" + mediaId;
        String originalPath = prefix + "/original.webp";
        String thumbnailPath = prefix + "/thumb.webp";
        int[] dimensions = parseWebPDimensions(originalBytes);

        NetworkingPostMediaEntity entity = NetworkingPostMediaEntity.builder()
                .id(mediaId)
                .ownerCode(owner)
                .mediaKind(KIND_IMAGE)
                .status(STATUS_PENDING)
                .storageBucket(bucket)
                .originalPath(originalPath)
                .thumbnailPath(thumbnailPath)
                .mimeType("image/webp")
                .width(dimensions != null ? dimensions[0] : null)
                .height(dimensions != null ? dimensions[1] : null)
                .originalSizeBytes((long) originalBytes.length)
                .thumbnailSizeBytes((long) thumbnailBytes.length)
                .sortOrder(0)
                .createdAt(now)
                .build();
        mediaRepository.save(entity);

        boolean originalUploaded = false;
        try {
            storageService.upload(bucket, originalPath, originalBytes, "image/webp");
            originalUploaded = true;
            storageService.upload(bucket, thumbnailPath, thumbnailBytes, "image/webp");
        } catch (Exception e) {
            if (originalUploaded) {
                try {
                    storageService.delete(bucket, originalPath);
                } catch (Exception cleanupError) {
                    log.warn("[NetworkingMediaService] No se pudo limpiar la imagen original tras fallo de subida: {}",
                            cleanupError.getMessage());
                }
            }
            entity.setStatus(STATUS_FAILED);
            mediaRepository.save(entity);
            log.error("[NetworkingMediaService] Error subiendo imagen a Supabase Storage: {}", e.getMessage());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "No se pudo subir la imagen al almacenamiento.");
        }
        return toDto(entity);
    }

    /** Valida (sin mutar) que cada id sea adjuntable por este dueño: existe, es suyo y está PENDING. */
    public List<NetworkingPostMediaEntity> validateAttachable(String ownerCode, List<String> mediaIds) {
        if (mediaIds == null || mediaIds.isEmpty()) {
            return List.of();
        }
        String owner = normalizeCode(ownerCode);
        if (mediaIds.size() > maxImagesPerPost) {
            throw new IllegalArgumentException(
                    "Una publicación puede tener hasta " + maxImagesPerPost + " imágenes.");
        }
        if (mediaIds.stream().distinct().count() != mediaIds.size()) {
            throw new IllegalArgumentException("No puedes repetir la misma imagen en una publicación.");
        }
        List<NetworkingPostMediaEntity> result = new ArrayList<>();
        for (String rawId : mediaIds) {
            String id = trimToNull(rawId);
            if (id == null) {
                throw new IllegalArgumentException("Identificador de imagen adjunta inválido.");
            }
            NetworkingPostMediaEntity entity = mediaRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Imagen adjunta no encontrada: " + id));
            if (!owner.equalsIgnoreCase(entity.getOwnerCode())) {
                throw new AccessDeniedException("Solo puedes adjuntar imágenes que tú subiste.");
            }
            if (!STATUS_PENDING.equals(entity.getStatus()) || entity.getPostId() != null) {
                throw new IllegalArgumentException("Una de las imágenes ya está publicada o no está disponible.");
            }
            if (!KIND_IMAGE.equals(entity.getMediaKind())) {
                throw new IllegalArgumentException("Solo se pueden adjuntar imágenes.");
            }
            result.add(entity);
        }
        return result;
    }

    /** Marca las entidades validadas como READY del post indicado, preservando el orden dado. */
    public List<NetworkingPostMediaEntity> attach(List<NetworkingPostMediaEntity> entities, String postId) {
        if (entities == null || entities.isEmpty()) {
            return List.of();
        }
        LocalDateTime now = LocalDateTime.now();
        for (int i = 0; i < entities.size(); i++) {
            NetworkingPostMediaEntity entity = entities.get(i);
            entity.setPostId(postId);
            entity.setStatus(STATUS_READY);
            entity.setSortOrder(i);
            entity.setAttachedAt(now);
        }
        List<NetworkingPostMediaEntity> saved = mediaRepository.saveAll(entities);
        return saved != null ? saved : entities;
    }

    /**
     * Borra una media PENDING propia (limpieza tras publicar fallido o quitar un adjunto).
     * Si ya está adjunta a un post, se responde 409: se quita borrando el post.
     */
    public void deletePending(String ownerCode, String mediaId) {
        String owner = normalizeCode(ownerCode);
        NetworkingPostMediaEntity entity = mediaRepository.findById(trimToNull(mediaId))
                .orElseThrow(() -> new ResourceNotFoundException("Imagen no encontrada: " + mediaId));
        if (owner == null || !owner.equalsIgnoreCase(entity.getOwnerCode())) {
            throw new AccessDeniedException("Solo el dueño de la imagen puede eliminarla.");
        }
        if (!STATUS_PENDING.equals(entity.getStatus()) || entity.getPostId() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "La imagen ya está adjunta a una publicación; elimina la publicación para quitarla.");
        }
        try {
            deleteObjectFiles(entity);
        } catch (Exception e) {
            log.warn("[NetworkingMediaService] No se pudieron borrar los objetos de la imagen {}: {}",
                    entity.getId(), e.getMessage());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "No se pudo eliminar la imagen del almacenamiento.");
        }
        mediaRepository.deleteById(entity.getId());
    }

    /** Borra los objetos de storage de las entidades dadas; false si alguno falló (se declara, no se simula). */
    public boolean deleteObjectFiles(List<NetworkingPostMediaEntity> entities) {
        if (entities == null || entities.isEmpty()) {
            return true;
        }
        boolean allCleaned = true;
        for (NetworkingPostMediaEntity entity : entities) {
            try {
                deleteObjectFiles(entity);
            } catch (Exception e) {
                allCleaned = false;
                log.warn("[NetworkingMediaService] No se pudieron eliminar los objetos de la imagen [{}]: {}",
                        entity.getOriginalPath(), e.getMessage());
            }
        }
        return allCleaned;
    }

    /** Barrido de huérfanos: PENDING/FAILED vencidas (nadie las adjuntó a tiempo). */
    @Scheduled(cron = "0 15 * * * *")
    public void sweepExpiredPending() {
        LocalDateTime threshold = LocalDateTime.now().minusHours(pendingTtlHours);
        List<NetworkingPostMediaEntity> expired = new ArrayList<>();
        List<NetworkingPostMediaEntity> pending = mediaRepository.findByStatusAndCreatedAtBefore(STATUS_PENDING, threshold);
        if (pending != null) expired.addAll(pending);
        List<NetworkingPostMediaEntity> failed = mediaRepository.findByStatusAndCreatedAtBefore(STATUS_FAILED, threshold);
        if (failed != null) expired.addAll(failed);
        if (expired.isEmpty()) {
            return;
        }
        log.info("[NetworkingMediaService] Barriendo {} imágenes huérfanas vencidas.", expired.size());
        for (NetworkingPostMediaEntity entity : expired) {
            try {
                deleteObjectFiles(entity);
            } catch (Exception e) {
                log.warn("[NetworkingMediaService] Barrido: no se pudieron borrar objetos de [{}]: {}",
                        entity.getOriginalPath(), e.getMessage());
                continue;
            }
            mediaRepository.deleteById(entity.getId());
        }
    }

    public NetworkingPostMediaDto toDto(NetworkingPostMediaEntity entity) {
        if (entity == null) {
            return null;
        }
        String bucketOf = entity.getStorageBucket() != null ? entity.getStorageBucket() : bucket;
        return NetworkingPostMediaDto.builder()
                .id(entity.getId())
                .kind(entity.getMediaKind())
                .originalUrl(storageService.publicUrl(bucketOf, entity.getOriginalPath()))
                .thumbnailUrl(storageService.publicUrl(bucketOf, entity.getThumbnailPath()))
                .width(entity.getWidth())
                .height(entity.getHeight())
                .build();
    }

    private void deleteObjectFiles(NetworkingPostMediaEntity entity) throws Exception {
        String bucketOf = entity.getStorageBucket() != null ? entity.getStorageBucket() : bucket;
        storageService.delete(bucketOf, entity.getOriginalPath());
        if (entity.getThumbnailPath() != null && !entity.getThumbnailPath().isBlank()) {
            storageService.delete(bucketOf, entity.getThumbnailPath());
        }
    }

    private void enforceQuotas(String owner) {
        long pending = mediaRepository.countByOwnerCodeAndStatus(owner, STATUS_PENDING);
        if (pending >= maxPendingPerOwner) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Tienes demasiadas imágenes sin publicar. Publica o elimina algunas e inténtalo de nuevo.");
        }
        long today = mediaRepository.countByOwnerCodeAndCreatedAtAfter(owner, LocalDate.now().atStartOfDay());
        if (today >= maxDailyUploadsPerOwner) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Alcanzaste el máximo de imágenes por hoy. Inténtalo mañana.");
        }
    }

    private void rejectVideoIfAny(MultipartFile original, MultipartFile thumbnail) {
        if (isVideo(original) || isVideo(thumbnail)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, videoDisabledMessage());
        }
        if (!videoEnabled) {
            String type = original != null ? original.getContentType() : null;
            if (type != null && type.toLowerCase().contains("video")) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, videoDisabledMessage());
            }
        }
    }

    private boolean isVideo(MultipartFile file) {
        if (file == null) {
            return false;
        }
        String type = file.getContentType();
        return type != null && type.toLowerCase().startsWith("video/");
    }

    private String videoDisabledMessage() {
        return videoEnabled
                ? "La subida de videos aún no está implementada."
                : "La subida de videos está desactivada temporalmente.";
    }

    private byte[] readBytes(MultipartFile file) {
        try {
            return file.getBytes();
        } catch (IOException e) {
            throw new IllegalArgumentException("No se pudo leer la imagen recibida.");
        }
    }

    /** Cabecera mínima WebP: `RIFF....WEBP` en los primeros 12 bytes. */
    static boolean isWebP(byte[] bytes) {
        return bytes != null && bytes.length >= 12
                && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P';
    }

    /**
     * Lee ancho/alto de la cabecera WebP (chunks VP8X, VP8 y VP8L) sin decodificar
     * la imagen. Devuelve null si el formato no se reconoce: el llamante guarda
     * null y la UI usa aspecto por defecto (nunca se inventan dimensiones).
     */
    static int[] parseWebPDimensions(byte[] bytes) {
        if (!isWebP(bytes) || bytes.length < 21) {
            return null;
        }
        String chunk = new String(bytes, 12, 4, java.nio.charset.StandardCharsets.US_ASCII);
        try {
            if ("VP8X".equals(chunk) && bytes.length >= 30) {
                int width = (bytes[24] & 0xFF) | ((bytes[25] & 0xFF) << 8) | ((bytes[26] & 0xFF) << 16);
                int height = (bytes[27] & 0xFF) | ((bytes[28] & 0xFF) << 8) | ((bytes[29] & 0xFF) << 16);
                return new int[]{width + 1, height + 1};
            }
            if ("VP8 ".equals(chunk) && bytes.length >= 30) {
                int width = (bytes[26] & 0x3F) | ((bytes[27] & 0xFF) << 6);
                int height = (bytes[28] & 0x3F) | ((bytes[29] & 0xFF) << 6);
                return new int[]{width, height};
            }
            if ("VP8L".equals(chunk) && bytes.length >= 25) {
                long packed = (bytes[21] & 0xFFL)
                        | (((long) bytes[22] & 0xFF) << 8)
                        | (((long) bytes[23] & 0xFF) << 16)
                        | (((long) bytes[24] & 0xFF) << 24);
                int width = (int) (packed & 0x3FFF) + 1;
                int height = (int) ((packed >> 14) & 0x3FFF) + 1;
                return new int[]{width, height};
            }
        } catch (RuntimeException ignored) {
            return null;
        }
        return null;
    }

    private String normalizeCode(String raw) {
        String value = trimToNull(raw);
        return value == null ? null : value.toUpperCase();
    }

    private String trimToNull(String raw) {
        if (raw == null) {
            return null;
        }
        String value = raw.trim();
        return value.isEmpty() ? null : value;
    }
}
