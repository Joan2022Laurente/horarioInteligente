package com.utp.horario.application.service;

import com.utp.horario.domain.model.exceptions.ResourceNotFoundException;
import com.utp.horario.infrastructure.entities.SubQApiKeyEntity;
import com.utp.horario.infrastructure.repositories.JPASubQApiKeyRepository;
import com.utp.horario.infrastructure.security.KeyEncryptionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Pool de API keys de SubQ almacenadas cifradas (AES-256-GCM) en BD, espejo del
 * {@link OpenRouterKeyPoolService}. Si la BD no tiene keys registradas, se cae a las
 * variables de entorno (`SUBQ_API_KEY` / `SUBQ_API_KEYS`), igual que el pool OpenRouter:
 * el panel admin es la vía primaria, el entorno el respaldo operativo.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SubQKeyPoolService {

    public static final String STATUS_ACTIVE = "ACTIVE";
    public static final String STATUS_DISABLED = "DISABLED";

    private final JPASubQApiKeyRepository keyRepository;
    private final KeyEncryptionService encryptionService;

    @Value("${app.subq.api-key:}")
    private String envApiKey;

    @Value("${app.subq.api-keys:}")
    private String envApiKeys;

    public record ResolvedKey(String id, String plainKey, boolean managedInDb) {}

    public record SubQKeySummary(
            String id,
            String label,
            String maskedKey,
            String status,
            int priorityOrder,
            long totalUses,
            LocalDateTime lastUsedAt,
            Integer lastErrorCode,
            String createdBy,
            LocalDateTime createdAt
    ) {}

    @Transactional(readOnly = true)
    public List<SubQKeySummary> listKeySummaries() {
        return keyRepository.findAllByOrderByPriorityOrderAscCreatedAtAsc().stream()
                .map(this::toSummary)
                .toList();
    }

    @Transactional
    public SubQKeySummary addKey(String label, String plainKey, String adminCode) {
        if (plainKey == null || plainKey.isBlank()) {
            throw new IllegalArgumentException("La API key de SubQ es obligatoria.");
        }
        String trimmedKey = plainKey.trim();
        if (trimmedKey.length() < 16) {
            throw new IllegalArgumentException("La API key ingresada es demasiado corta o inválida.");
        }

        String hash = encryptionService.sha256Hex(trimmedKey);
        if (keyRepository.findByKeyHash(hash).isPresent()) {
            throw new IllegalArgumentException("Esta API key ya se encuentra registrada en el pool.");
        }

        String effectiveLabel = (label != null && !label.isBlank()) ? label.trim() : "SubQ Key";
        if (effectiveLabel.length() > 80) {
            effectiveLabel = effectiveLabel.substring(0, 80);
        }

        int nextOrder = keyRepository.findAllByOrderByPriorityOrderAscCreatedAtAsc().stream()
                .mapToInt(SubQApiKeyEntity::getPriorityOrder)
                .max()
                .orElse(0) + 1;

        SubQApiKeyEntity entity = SubQApiKeyEntity.builder()
                .id(UUID.randomUUID().toString())
                .label(effectiveLabel)
                .maskedKey(encryptionService.maskKey(trimmedKey))
                .encryptedKey(encryptionService.encrypt(trimmedKey))
                .keyHash(hash)
                .status(STATUS_ACTIVE)
                .priorityOrder(nextOrder)
                .totalUses(0L)
                .createdBy(adminCode)
                .createdAt(LocalDateTime.now())
                .build();

        SubQApiKeyEntity saved = keyRepository.save(entity);
        log.info("[SubQKeyPool] Nueva key '{}' ({}) registrada y cifrada por admin {}",
                saved.getLabel(), saved.getMaskedKey(), adminCode);
        return toSummary(saved);
    }

    @Transactional
    public SubQKeySummary toggleKey(String id) {
        SubQApiKeyEntity entity = keyRepository.findById(id)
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
        List<SubQApiKeyEntity> allDbKeys = keyRepository.findAllByOrderByPriorityOrderAscCreatedAtAsc();
        if (!allDbKeys.isEmpty()) {
            List<ResolvedKey> resolved = new ArrayList<>();
            for (SubQApiKeyEntity entity : allDbKeys) {
                if (STATUS_DISABLED.equals(entity.getStatus())) {
                    continue;
                }
                try {
                    resolved.add(new ResolvedKey(entity.getId(), encryptionService.decrypt(entity.getEncryptedKey()), true));
                } catch (Exception e) {
                    log.error("[SubQKeyPool] Error descifrando key {}: {}", entity.getMaskedKey(), e.getMessage());
                }
            }
            return resolved;
        }

        // Respaldo temporal solo si aún no hay keys guardadas en BD (paridad con OpenRouter).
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
            entity.setTotalUses(entity.getTotalUses() + 1);
            entity.setLastUsedAt(LocalDateTime.now());
            entity.setLastErrorCode(null);
            keyRepository.save(entity);
        });
    }

    /**
     * Registra un fallo de la key. Solo un 401 (key inválida) la deshabilita: los 429/5xx
     * son congestión o caída del proveedor, no un defecto de la credencial.
     */
    @Transactional
    public synchronized void recordFailure(ResolvedKey key, int httpStatus) {
        if (key == null || !key.managedInDb() || key.id() == null) {
            return;
        }
        keyRepository.findById(key.id()).ifPresent(entity -> {
            entity.setLastErrorCode(httpStatus);
            if (httpStatus == 401) {
                entity.setStatus(STATUS_DISABLED);
                log.warn("[SubQKeyPool] Key {} deshabilitada por HTTP 401 (inválida)", entity.getMaskedKey());
            }
            keyRepository.save(entity);
        });
    }

    private SubQKeySummary toSummary(SubQApiKeyEntity e) {
        return new SubQKeySummary(
                e.getId(),
                e.getLabel(),
                e.getMaskedKey(),
                e.getStatus(),
                e.getPriorityOrder(),
                e.getTotalUses(),
                e.getLastUsedAt(),
                e.getLastErrorCode(),
                e.getCreatedBy(),
                e.getCreatedAt()
        );
    }

    private List<String> getEnvFallbackKeys() {
        List<String> pool = new ArrayList<>();
        addIfValid(pool, envApiKey);
        addIfValid(pool, System.getenv("SUBQ_API_KEY"));
        String rawList = (envApiKeys != null && !envApiKeys.isBlank()) ? envApiKeys : System.getenv("SUBQ_API_KEYS");
        if (rawList != null && !rawList.isBlank()) {
            for (String k : rawList.split(",")) {
                addIfValid(pool, k);
            }
        }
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
