package com.utp.horario.application.service;

import com.utp.horario.domain.model.aggregate.StudentProfile;
import com.utp.horario.domain.model.repositories.IStudentRepository;
import com.utp.horario.infrastructure.entities.OpenRouterApiKeyEntity;
import com.utp.horario.infrastructure.repositories.JPAOpenRouterApiKeyRepository;
import com.utp.horario.infrastructure.security.AdminAccessService;
import com.utp.horario.infrastructure.security.KeyEncryptionService;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class OpenRouterKeyVaultTest {

    @Test
    void aes256GcmEncryptsWithRandomIvAndDecryptsCleanly() {
        KeyEncryptionService svc = new KeyEncryptionService();
        ReflectionTestUtils.setField(svc, "vaultSecret", "super-secret-master-vault-key-2026");
        ReflectionTestUtils.invokeMethod(svc, "init");

        String plain = "sk-or-v1-test-key-9876543210abcdef";
        String enc1 = svc.encrypt(plain);
        String enc2 = svc.encrypt(plain);

        assertNotEquals(enc1, enc2, "Random 12-byte IV must produce distinct ciphertexts");
        assertEquals(plain, svc.decrypt(enc1));
        assertEquals(plain, svc.decrypt(enc2));
        assertEquals("sk-or-v1-••••cdef", svc.maskKey(plain));
    }

    @Test
    void adminAccessServiceRejectsNonAdminStudents() {
        IStudentRepository studentRepo = mock(IStudentRepository.class);
        when(studentRepo.findByStudentCode("U23999999"))
                .thenReturn(Optional.of(StudentProfile.builder().studentCode("U23999999").role("STUDENT").build()));

        AdminAccessService guard = new AdminAccessService(studentRepo);
        ReflectionTestUtils.setField(guard, "configuredAdminCodes", "U23307609");

        assertTrue(guard.isAdmin("u23307609"));
        assertFalse(guard.isAdmin("U23999999"));
        assertThrows(AccessDeniedException.class, () -> guard.requireAdmin("U23999999"));
    }

    @Test
    void keyPoolTracksStreakUsesUntilRotation() {
        KeyEncryptionService enc = new KeyEncryptionService();
        ReflectionTestUtils.setField(enc, "vaultSecret", "vault-secret-for-unit-test");
        ReflectionTestUtils.invokeMethod(enc, "init");

        JPAOpenRouterApiKeyRepository repo = mock(JPAOpenRouterApiKeyRepository.class);
        when(repo.findByKeyHash(any())).thenReturn(Optional.empty());
        when(repo.save(any())).thenAnswer(inv -> inv.getArgument(0));

        OpenRouterKeyPoolService pool = new OpenRouterKeyPoolService(repo, enc);
        var created = pool.addKey("Principal", "sk-or-v1-11112222333344445555", "U23307609");

        OpenRouterApiKeyEntity stored = OpenRouterApiKeyEntity.builder()
                .id(created.id())
                .label(created.label())
                .maskedKey(created.maskedKey())
                .encryptedKey(enc.encrypt("sk-or-v1-11112222333344445555"))
                .keyHash(enc.sha256Hex("sk-or-v1-11112222333344445555"))
                .status(OpenRouterKeyPoolService.STATUS_ACTIVE)
                .priorityOrder(1)
                .currentStreakUses(0L)
                .lastStreakUses(0L)
                .totalUses(0L)
                .rotationCount(0L)
                .build();
        when(repo.findById(created.id())).thenReturn(Optional.of(stored));

        var rk = new OpenRouterKeyPoolService.ResolvedKey(created.id(), "sk-or-v1-11112222333344445555", true);
        pool.recordSuccess(rk);
        pool.recordSuccess(rk);
        pool.recordSuccess(rk);
        assertEquals(3L, stored.getCurrentStreakUses());
        assertEquals(3L, stored.getTotalUses());

        pool.recordRotation(rk, 429);
        assertEquals(0L, stored.getCurrentStreakUses());
        assertEquals(3L, stored.getLastStreakUses());
        assertEquals(1L, stored.getRotationCount());
        assertEquals(429, stored.getLastErrorCode());
        assertEquals(OpenRouterKeyPoolService.STATUS_ROTATED, stored.getStatus());
    }
}
