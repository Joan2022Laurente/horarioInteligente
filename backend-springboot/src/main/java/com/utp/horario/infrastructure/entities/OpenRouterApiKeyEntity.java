package com.utp.horario.infrastructure.entities;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "openrouter_api_keys")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OpenRouterApiKeyEntity {

    @Id
    @Column(length = 36)
    private String id;

    @Column(nullable = false, length = 80)
    private String label;

    @Column(name = "masked_key", nullable = false, length = 48)
    private String maskedKey;

    @Column(name = "encrypted_key", nullable = false, columnDefinition = "TEXT")
    private String encryptedKey;

    @Column(name = "key_hash", nullable = false, unique = true, length = 64)
    private String keyHash;

    @Column(nullable = false, length = 30)
    @Builder.Default
    private String status = "ACTIVE";

    @Column(name = "priority_order", nullable = false)
    @Builder.Default
    private Integer priorityOrder = 0;

    @Column(name = "current_streak_uses", nullable = false)
    @Builder.Default
    private Long currentStreakUses = 0L;

    @Column(name = "last_streak_uses", nullable = false)
    @Builder.Default
    private Long lastStreakUses = 0L;

    @Column(name = "total_uses", nullable = false)
    @Builder.Default
    private Long totalUses = 0L;

    @Column(name = "rotation_count", nullable = false)
    @Builder.Default
    private Long rotationCount = 0L;

    @Column(name = "last_used_at")
    private LocalDateTime lastUsedAt;

    @Column(name = "last_rotated_at")
    private LocalDateTime lastRotatedAt;

    @Column(name = "last_error_code")
    private Integer lastErrorCode;

    @Column(name = "created_by", length = 32)
    private String createdBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}
