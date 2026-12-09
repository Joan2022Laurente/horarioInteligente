package com.utp.horario.application.service;

import com.utp.horario.infrastructure.entities.SubQApiKeyEntity;
import com.utp.horario.infrastructure.repositories.JPASubQApiKeyRepository;
import com.utp.horario.infrastructure.security.KeyEncryptionService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

/**
 * Bóveda de keys de SubQ: cifrado en reposo, duplicados por hash, fallback de entorno
 * solo con pool vacío y deshabilitado únicamente ante 401 (key inválida).
 */
@ExtendWith(MockitoExtension.class)
@org.mockito.junit.jupiter.MockitoSettings(strictness = org.mockito.quality.Strictness.LENIENT)
class SubQKeyPoolServiceTest {

    @Mock
    private JPASubQApiKeyRepository keyRepository;

    @Mock
    private KeyEncryptionService encryptionService;

    private SubQKeyPoolService service;

    @BeforeEach
    void setUp() {
        service = new SubQKeyPoolService(keyRepository, encryptionService);
        when(encryptionService.encrypt(anyString())).thenAnswer(inv -> "enc:" + inv.getArgument(0));
        when(encryptionService.decrypt(anyString())).thenAnswer(inv -> {
            String value = inv.getArgument(0);
            return value.startsWith("enc:") ? value.substring(4) : value;
        });
        when(encryptionService.maskKey(anyString())).thenReturn("sk-…****");
        when(encryptionService.sha256Hex(anyString())).thenAnswer(inv -> {
            String raw = inv.getArgument(0);
            try {
                byte[] digest = MessageDigest.getInstance("SHA-256")
                        .digest(raw.getBytes(StandardCharsets.UTF_8));
                return HexFormat.of().formatHex(digest);
            } catch (Exception e) {
                throw new IllegalStateException(e);
            }
        });
    }

    @Test
    @DisplayName("addKey cifra la key, nunca la guarda en plano y registra al admin")
    void addKeyEncryptsAndAudits() {
        when(keyRepository.findByKeyHash(anyString())).thenReturn(Optional.empty());
        when(keyRepository.findAllByOrderByPriorityOrderAscCreatedAtAsc()).thenReturn(List.of());
        when(keyRepository.save(any(SubQApiKeyEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        var summary = service.addKey("Principal", "sk-subq-super-secreta-1234", "U23307609");

        ArgumentCaptor<SubQApiKeyEntity> captor = ArgumentCaptor.forClass(SubQApiKeyEntity.class);
        org.mockito.Mockito.verify(keyRepository).save(captor.capture());
        SubQApiKeyEntity saved = captor.getValue();
        assertEquals("enc:sk-subq-super-secreta-1234", saved.getEncryptedKey());
        assertFalse(saved.getEncryptedKey().contains("sk-subq-super-secreta-1234") && saved.getEncryptedKey().equals("sk-subq-super-secreta-1234"),
                "el texto cifrado nunca es la key en plano");
        assertEquals("U23307609", saved.getCreatedBy());
        assertEquals("sk-…****", summary.maskedKey());
    }

    @Test
    @DisplayName("addKey rechaza una key ya registrada (mismo hash)")
    void addKeyRejectsDuplicate() {
        when(keyRepository.findByKeyHash(anyString())).thenReturn(Optional.of(SubQApiKeyEntity.builder().build()));

        assertThrows(IllegalArgumentException.class,
                () -> service.addKey("Duplicada", "sk-subq-super-secreta-1234", "U23307609"));
    }

    @Test
    @DisplayName("getOrderedExecutableKeys: con pool vacío cae a la key de entorno (no gestionada)")
    void envFallbackWhenPoolEmpty() {
        when(keyRepository.findAllByOrderByPriorityOrderAscCreatedAtAsc()).thenReturn(List.of());
        ReflectionTestUtils.setField(service, "envApiKey", "sk-subq-env-fallback-9999");

        var keys = service.getOrderedExecutableKeys();

        assertEquals(1, keys.size());
        assertEquals("sk-subq-env-fallback-9999", keys.get(0).plainKey());
        assertFalse(keys.get(0).managedInDb());
    }

    @Test
    @DisplayName("recordFailure(401) deshabilita la key; recordFailure(429) solo registra el error")
    void failure401DisablesBut429DoesNot() {
        SubQApiKeyEntity entity = SubQApiKeyEntity.builder()
                .id("k1").label("Principal").maskedKey("sk-…****").encryptedKey("enc:x")
                .keyHash("h").status("ACTIVE").priorityOrder(1).totalUses(0L).build();
        when(keyRepository.findById("k1")).thenReturn(Optional.of(entity));
        when(keyRepository.save(any(SubQApiKeyEntity.class))).thenAnswer(inv -> inv.getArgument(0));
        var resolved = new SubQKeyPoolService.ResolvedKey("k1", "sk-subq-one", true);

        service.recordFailure(resolved, 429);
        assertEquals("ACTIVE", entity.getStatus());
        assertEquals(429, entity.getLastErrorCode());

        service.recordFailure(resolved, 401);
        assertEquals("DISABLED", entity.getStatus());

        assertTrue(true);
    }
}
