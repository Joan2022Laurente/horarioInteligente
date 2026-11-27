package com.utp.horario.application.service;

import com.utp.horario.domain.model.exceptions.ResourceNotFoundException;
import com.utp.horario.infrastructure.entities.OpenRouterApiKeyEntity;
import com.utp.horario.infrastructure.repositories.JPAOpenRouterApiKeyRepository;
import com.utp.horario.infrastructure.security.KeyEncryptionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

/**
 * Pool centralizado de API keys de OpenRouter almacenadas cifradas (AES-256-GCM) en BD,
 * con conteo exacto de usos por racha hasta rotación y métricas históricas.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class OpenRouterKeyPoolService {

    public static final String STATUS_ACTIVE = "ACTIVE";
    public static final String STATUS_ROTATED = "ROTATED_COOLDOWN";
    public static final String STATUS_DISABLED = "DISABLED";

    private final JPAOpenRouterApiKeyRepository keyRepository;
    private final KeyEncryptionService encryptionService;

    @Value("${app.openrouter.api-key:}")
    private String envApiKey;

    @Value("${app.openrouter.api-key-2:}")
    private String envApiKey2;

    @Value("${app.openrouter.api-key-3:}")
    private String envApiKey3;

    @Value("${app.openrouter.api-key-4:}")
    private String envApiKey4;

    @Value("${app.openrouter.api-key-5:}")
    private String envApiKey5;

    @Value("${app.openrouter.api-keys:}")
    private String envApiKeys;

    public record ResolvedKey(String id, String plainKey, boolean managedInDb) {}

    public record OpenRouterKeySummary(
            String id,
            String label,
            String maskedKey,
            String status,
            int priorityOrder,
            long currentStreakUses,
            long lastStreakUses,
            long totalUses,
            long rotationCount,
            LocalDateTime lastUsedAt,
            LocalDateTime lastRotatedAt,
            Integer lastErrorCode,
            String createdBy,
            LocalDateTime createdAt
    ) {}

    @Transactional(readOnly = true)
    public List<OpenRouterKeySummary> listKeySummaries() {
        return keyRepository.findAllByOrderByPriorityOrderAscCreatedAtAsc().stream()
                .map(this::toSummary)
                .toList();
    }

    @Transactional
    public OpenRouterKeySummary addKey(String label, String plainKey, String adminCode) {
        if (plainKey == null || plainKey.isBlank()) {
            throw new IllegalArgumentException("La API key de OpenRouter es obligatoria.");
        }
        String trimmedKey = plainKey.trim();
        if (trimmedKey.length() < 16) {
            throw new IllegalArgumentException("La API key ingresada es demasiado corta o inválida.");
        }

        String hash = encryptionService.sha256Hex(trimmedKey);
        if (keyRepository.findByKeyHash(hash).isPresent()) {
            throw new IllegalArgumentException("Esta API key ya se encuentra registrada en el pool.");
        }

        String effectiveLabel = (label != null && !label.isBlank()) ? label.trim() : "OpenRouter Key";
        if (effectiveLabel.length() > 80) {
            effectiveLabel = effectiveLabel.substring(0, 80);
        }

        int nextOrder = keyRepository.findAllByOrderByPriorityOrderAscCreatedAtAsc().stream()
                .mapToInt(OpenRouterApiKeyEntity::getPriorityOrder)
                .max()
                .orElse(0) + 1;

        OpenRouterApiKeyEntity entity = OpenRouterApiKeyEntity.builder()
                .id(UUID.randomUUID().toString())
                .label(effectiveLabel)
                .maskedKey(encryptionService.maskKey(trimmedKey))
                .encryptedKey(encryptionService.encrypt(trimmedKey))
                .keyHash(hash)
                .status(STATUS_ACTIVE)
                .priorityOrder(nextOrder)
                .currentStreakUses(0L)
                .lastStreakUses(0L)
                .totalUses(0L)
                .rotationCount(0L)
                .createdBy(adminCode)
                .createdAt(LocalDateTime.now())
                .build();

        OpenRouterApiKeyEntity saved = keyRepository.save(entity);
        log.info("[OpenRouterKeyPool] Nueva key '{}' ({}) registrada y cifrada por admin {}",
                saved.getLabel(), saved.getMaskedKey(), adminCode);
        return toSummary(saved);
    }

    @Transactional
    public OpenRouterKeySummary toggleKey(String id) {
        OpenRouterApiKeyEntity entity = keyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("API key no encontrada: " + id));
        String nextStatus = STATUS_DISABLED.equals(entity.getStatus()) ? STATUS_ACTIVE : STATUS_DISABLED;
        entity.setStatus(nextStatus);
        if (STATUS_ACTIVE.equals(nextStatus)) {
            entity.setLastErrorCode(null);
        }
        return toSummary(keyRepository.save(entity));
    }

    @Transactional
    public void deleteKey(String id) {
        if (!keyRepository.existsById(id)) {
            throw new ResourceNotFoundException("API key no encontrada: " + id);
        }
        keyRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public List<ResolvedKey> getOrderedExecutableKeys() {
        List<OpenRouterApiKeyEntity> allDbKeys = keyRepository.findAllByOrderByPriorityOrderAscCreatedAtAsc();
        if (!allDbKeys.isEmpty()) {
            List<OpenRouterApiKeyEntity> runnable = allDbKeys.stream()
                    .filter(k -> !STATUS_DISABLED.equals(k.getStatus()))
                    .sorted(Comparator
                            .comparingInt((OpenRouterApiKeyEntity k) -> STATUS_ACTIVE.equals(k.getStatus()) ? 0 : 1)
                            .thenComparingInt(OpenRouterApiKeyEntity::getPriorityOrder)
                            .thenComparing(OpenRouterApiKeyEntity::getCreatedAt))
                    .toList();

            List<ResolvedKey> resolved = new ArrayList<>();
            for (OpenRouterApiKeyEntity entity : runnable) {
                try {
                    resolved.add(new ResolvedKey(entity.getId(), encryptionService.decrypt(entity.getEncryptedKey()), true));
                } catch (Exception e) {
                    log.error("[OpenRouterKeyPool] Error descifrando key {}: {}", entity.getMaskedKey(), e.getMessage());
                }
            }
            return resolved;
        }

        // Respaldo temporal solo si aún no hay keys guardadas en BD
        return getEnvFallbackKeys().stream()
                .map(k -> new ResolvedKey(null, k, false))
                .toList();
    }

    @Transactional
    public synchronized void recordSuccess(ResolvedKey key) {
        if (key == null || !key.managedInDb() || key.id() == null) {
            return;
        }
        keyRepository.findById(key.id()).ifPresent(entity -> {
            entity.setCurrentStreakUses(entity.getCurrentStreakUses() + 1);
            entity.setTotalUses(entity.getTotalUses() + 1);
            entity.setLastUsedAt(LocalDateTime.now());
            entity.setStatus(STATUS_ACTIVE);
            entity.setLastErrorCode(null);
            keyRepository.save(entity);
        });
    }

    @Transactional
    public synchronized void recordRotation(ResolvedKey key, int httpStatus) {
        if (key == null || !key.managedInDb() || key.id() == null) {
            return;
        }
        keyRepository.findById(key.id()).ifPresent(entity -> {
            long streakBeforeRotation = entity.getCurrentStreakUses();
            entity.setLastStreakUses(streakBeforeRotation);
            entity.setCurrentStreakUses(0L);
            entity.setRotationCount(entity.getRotationCount() + 1);
            entity.setLastRotatedAt(LocalDateTime.now());
            entity.setLastErrorCode(httpStatus);
            entity.setStatus(STATUS_ROTATED);
            keyRepository.save(entity);
            log.warn("[OpenRouterKeyPool] Key {} rotada por HTTP {} tras {} usos en su racha actual (total={})",
                    entity.getMaskedKey(), httpStatus, streakBeforeRotation, entity.getTotalUses());
        });
    }

    private OpenRouterKeySummary toSummary(OpenRouterApiKeyEntity e) {
        return new OpenRouterKeySummary(
                e.getId(),
                e.getLabel(),
                e.getMaskedKey(),
                e.getStatus(),
                e.getPriorityOrder(),
                e.getCurrentStreakUses(),
                e.getLastStreakUses(),
                e.getTotalUses(),
                e.getRotationCount(),
                e.getLastUsedAt(),
                e.getLastRotatedAt(),
                e.getLastErrorCode(),
                e.getCreatedBy(),
                e.getCreatedAt()
        );
    }

    private List<String> getEnvFallbackKeys() {
        List<String> pool = new ArrayList<>();
        addIfValid(pool, envApiKey2);
        addIfValid(pool, System.getenv("OPENROUTER_API_KEY_2"));
        addIfValid(pool, envApiKey3);
        addIfValid(pool, System.getenv("OPENROUTER_API_KEY_3"));
        addIfValid(pool, envApiKey4);
        addIfValid(pool, System.getenv("OPENROUTER_API_KEY_4"));
        addIfValid(pool, envApiKey5);
        addIfValid(pool, System.getenv("OPENROUTER_API_KEY_5"));
        String rawList = (envApiKeys != null && !envApiKeys.isBlank()) ? envApiKeys : System.getenv("OPENROUTER_API_KEYS");
        if (rawList != null && !rawList.isBlank()) {
            for (String k : rawList.split(",")) {
                addIfValid(pool, k);
            }
        }
        for (int i = 1; i <= 10; i++) {
            addIfValid(pool, System.getenv("OPENROUTER_API_KEY_" + i));
        }
        addIfValid(pool, envApiKey);
        addIfValid(pool, System.getenv("OPENROUTER_API_KEY"));
        return pool;
    }

    private void addIfValid(List<String> list, String key) {
        if (key != null && !key.isBlank()) {
            String trimmed = key.trim();
            if (!list.contains(trimmed)) {
                list.add(trimmed);
            }
        }
    }
}
