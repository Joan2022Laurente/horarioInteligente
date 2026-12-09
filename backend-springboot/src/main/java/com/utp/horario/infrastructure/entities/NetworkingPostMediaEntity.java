package com.utp.horario.infrastructure.entities;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Adjunto multimedia de una publicación de Study Match (tabla normalizada 1:N).
 * La BD guarda SOLO metadatos y rutas de storage; los binarios viven en
 * Supabase Storage (bucket {@code networking}). El video queda modelado
 * (kind/duration/poster) pero desactivado: en V1 solo se crean filas IMAGE.
 *
 * Ciclo de vida: PENDING (subida, aún sin post) -> READY (adjunta a un post);
 * FAILED si la subida a storage quedó a medias (no adjuntable, se barre).
 */
@Entity
@Table(name = "networking_post_media", indexes = {
        @Index(name = "idx_net_media_post", columnList = "post_id"),
        @Index(name = "idx_net_media_owner", columnList = "owner_code"),
        @Index(name = "idx_net_media_status_created", columnList = "status, created_at")
})
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NetworkingPostMediaEntity {

    @Id
    @Column(length = 36)
    private String id;

    /** Publicación a la que está adjunta; null mientras está PENDING. */
    @Column(name = "post_id", length = 36)
    private String postId;

    /** student_code del JWT que subió el archivo (aislamiento multi-tenant). */
    @Column(name = "owner_code", length = 32, nullable = false)
    private String ownerCode;

    @Column(name = "media_kind", length = 16, nullable = false)
    private String mediaKind;

    @Column(length = 16, nullable = false)
    private String status;

    @Column(name = "storage_bucket", length = 64, nullable = false)
    private String storageBucket;

    @Column(name = "original_path", length = 255, nullable = false)
    private String originalPath;

    @Column(name = "thumbnail_path", length = 255)
    private String thumbnailPath;

    @Column(name = "mime_type", length = 64, nullable = false)
    private String mimeType;

    private Integer width;

    private Integer height;

    @Column(name = "original_size_bytes", nullable = false)
    private Long originalSizeBytes;

    @Column(name = "thumbnail_size_bytes")
    private Long thumbnailSizeBytes;

    /** Siempre null en V1 (video desactivado). */
    @Column(name = "duration_seconds")
    private Integer durationSeconds;

    /** Siempre null en V1 (poster de video futuro). */
    @Column(name = "poster_path", length = 255)
    private String posterPath;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "attached_at")
    private LocalDateTime attachedAt;
}
