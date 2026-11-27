package com.utp.horario.infrastructure.security;

import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;

/**
 * Cifrado autenticado AES-256-GCM para credenciales almacenadas en base de datos.
 * Cada registro utiliza un IV aleatorio de 12 bytes y tag de autenticación de 128 bits.
 */
@Slf4j
@Service
public class KeyEncryptionService {

    private static final String ALGORITHM = "AES/GCM/NoPadding";
    private static final int IV_LENGTH_BYTES = 12;
    private static final int TAG_LENGTH_BITS = 128;

    @Value("${app.security.key-vault-secret:}")
    private String vaultSecret;

    @Value("${app.jwt.secret:}")
    private String fallbackJwtSecret;

    private SecretKey masterKey;
    private final SecureRandom secureRandom = new SecureRandom();

    @PostConstruct
    void init() {
        String effectiveSecret = (vaultSecret != null && !vaultSecret.isBlank())
                ? vaultSecret.trim()
                : fallbackJwtSecret;
        if (effectiveSecret == null || effectiveSecret.isBlank()) {
            throw new IllegalStateException("No se configuró APP_KEY_VAULT_SECRET ni app.jwt.secret para cifrar llaves.");
        }
        if (vaultSecret == null || vaultSecret.isBlank()) {
            log.warn("[KeyEncryptionService] APP_KEY_VAULT_SECRET no está definido; usando derivación desde app.jwt.secret. Configura APP_KEY_VAULT_SECRET en producción.");
        }
        try {
            MessageDigest sha256 = MessageDigest.getInstance("SHA-256");
            byte[] keyBytes = sha256.digest(effectiveSecret.getBytes(StandardCharsets.UTF_8));
            this.masterKey = new SecretKeySpec(keyBytes, "AES");
        } catch (Exception e) {
            throw new IllegalStateException("Error inicializando llave maestra AES-256", e);
        }
    }

    public String encrypt(String plainText) {
        if (plainText == null || plainText.isBlank()) {
            throw new IllegalArgumentException("El secreto a cifrar no puede estar vacío.");
        }
        try {
            byte[] iv = new byte[IV_LENGTH_BYTES];
            secureRandom.nextBytes(iv);
            Cipher cipher = Cipher.getInstance(ALGORITHM);
            cipher.init(Cipher.ENCRYPT_MODE, masterKey, new GCMParameterSpec(TAG_LENGTH_BITS, iv));
            byte[] cipherText = cipher.doFinal(plainText.trim().getBytes(StandardCharsets.UTF_8));
            byte[] combined = ByteBuffer.allocate(iv.length + cipherText.length)
                    .put(iv)
                    .put(cipherText)
                    .array();
            return Base64.getEncoder().encodeToString(combined);
        } catch (Exception e) {
            throw new IllegalStateException("No se pudo cifrar la credencial.", e);
        }
    }

    public String decrypt(String encryptedPayload) {
        if (encryptedPayload == null || encryptedPayload.isBlank()) {
            throw new IllegalArgumentException("Payload cifrado vacío.");
        }
        try {
            byte[] decoded = Base64.getDecoder().decode(encryptedPayload);
            if (decoded.length <= IV_LENGTH_BYTES) {
                throw new IllegalArgumentException("Payload cifrado inválido.");
            }
            byte[] iv = new byte[IV_LENGTH_BYTES];
            byte[] cipherText = new byte[decoded.length - IV_LENGTH_BYTES];
            System.arraycopy(decoded, 0, iv, 0, IV_LENGTH_BYTES);
            System.arraycopy(decoded, IV_LENGTH_BYTES, cipherText, 0, cipherText.length);

            Cipher cipher = Cipher.getInstance(ALGORITHM);
            cipher.init(Cipher.DECRYPT_MODE, masterKey, new GCMParameterSpec(TAG_LENGTH_BITS, iv));
            byte[] plainBytes = cipher.doFinal(cipherText);
            return new String(plainBytes, StandardCharsets.UTF_8);
        } catch (Exception e) {
            throw new IllegalStateException("No se pudo descifrar la credencial (clave maestra incorrecta o datos alterados).", e);
        }
    }

    public String sha256Hex(String value) {
        try {
            MessageDigest sha256 = MessageDigest.getInstance("SHA-256");
            byte[] digest = sha256.digest(value.trim().getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (Exception e) {
            throw new IllegalStateException("Error calculando hash SHA-256", e);
        }
    }

    public String maskKey(String plainKey) {
        if (plainKey == null || plainKey.isBlank()) {
            return "••••";
        }
        String trimmed = plainKey.trim();
        if (trimmed.length() <= 12) {
            return "••••" + trimmed.substring(Math.max(0, trimmed.length() - 4));
        }
        String prefix = trimmed.substring(0, Math.min(9, trimmed.length()));
        String suffix = trimmed.substring(trimmed.length() - 4);
        return prefix + "••••" + suffix;
    }
}
