package com.utp.horario.infrastructure.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.ByteArrayInputStream;
import java.math.BigInteger;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.cert.CertificateFactory;
import java.security.cert.X509Certificate;
import java.security.interfaces.RSAPublicKey;
import java.security.spec.RSAPublicKeySpec;
import java.time.Duration;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Proveedor de claves públicas del JWKS institucional (realm Xpedition) para verificar
 * la firma RS256 de los tokens de sesión UTP en este servicio.
 *
 * <p>Cachea las claves por {@code kid} durante {@link #CACHE_TTL_MS}. Si el JWKS no puede
 * descargarse pero existe caché previa, se sirve la caché (las claves rotan rara vez y un
 * corte del SSO no debe dejar fuera a estudiantes con tokens válidos); si no hay caché,
 * se señala indisponibilidad y el llamador rechaza (fail-closed).</p>
 */
@Slf4j
@Component
public class UtpJwksKeyProvider {

    static final long CACHE_TTL_MS = 6L * 60 * 60 * 1000;

    /** El JWKS no pudo obtenerse y no hay caché utilizable. */
    public static class JwksUnavailableException extends RuntimeException {
        public JwksUnavailableException(String message) {
            super(message);
        }
    }

    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;
    private final String jwksUrl;

    private volatile Map<String, PublicKey> cachedKeys = Map.of();
    private volatile long fetchedAtMs = 0L;

    @org.springframework.beans.factory.annotation.Autowired
    public UtpJwksKeyProvider(ObjectMapper objectMapper,
                              @Value("${app.jwt.jwks-url:https://auth.utp.edu.pe/realms/Xpedition/protocol/openid-connect/certs}") String jwksUrl) {
        this(objectMapper, jwksUrl, HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(3))
                .build());
    }

    UtpJwksKeyProvider(ObjectMapper objectMapper, String jwksUrl, HttpClient httpClient) {
        this.objectMapper = objectMapper;
        this.jwksUrl = jwksUrl;
        this.httpClient = httpClient;
    }

    /**
     * Resuelve la clave pública para un {@code kid}. Devuelve {@code null} si el JWKS
     * respondió pero no publica ese kid; lanza {@link JwksUnavailableException} si no
     * pudo obtenerse el JWKS y no hay caché.
     */
    public PublicKey resolveForKid(String kid) {
        PublicKey cached = freshCache().get(kid);
        if (cached != null) {
            return cached;
        }
        Map<String, PublicKey> refreshed = refresh();
        PublicKey key = refreshed.get(kid);
        return key != null ? key : cachedKeys.get(kid);
    }

    private Map<String, PublicKey> freshCache() {
        if (System.currentTimeMillis() - fetchedAtMs < CACHE_TTL_MS) {
            return cachedKeys;
        }
        return Map.of();
    }

    private synchronized Map<String, PublicKey> refresh() {
        if (System.currentTimeMillis() - fetchedAtMs < CACHE_TTL_MS && !cachedKeys.isEmpty()) {
            return cachedKeys;
        }
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(jwksUrl))
                    .timeout(Duration.ofSeconds(3))
                    .header("Accept", "application/json")
                    .GET()
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                throw new JwksUnavailableException("JWKS institucional respondió HTTP " + response.statusCode());
            }
            Map<String, PublicKey> parsed = parseJwks(response.body());
            if (!parsed.isEmpty()) {
                cachedKeys = parsed;
                fetchedAtMs = System.currentTimeMillis();
                log.info("[JWKS] Claves públicas cargadas: {} (kid(s): {})", parsed.size(), parsed.keySet());
                return parsed;
            }
            throw new JwksUnavailableException("JWKS institucional sin claves utilizables.");
        } catch (JwksUnavailableException e) {
            if (!cachedKeys.isEmpty()) {
                log.warn("[JWKS] No se pudo refrescar el JWKS ({}); se sirve la caché previa.", e.getMessage());
                return cachedKeys;
            }
            throw e;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            if (!cachedKeys.isEmpty()) {
                return cachedKeys;
            }
            throw new JwksUnavailableException("Refresco del JWKS interrumpido.");
        } catch (Exception e) {
            if (!cachedKeys.isEmpty()) {
                log.warn("[JWKS] No se pudo refrescar el JWKS ({}); se sirve la caché previa.", e.getMessage());
                return cachedKeys;
            }
            throw new JwksUnavailableException("No se pudo descargar el JWKS institucional: " + e.getMessage());
        }
    }

    Map<String, PublicKey> parseJwks(String body) throws Exception {
        JsonNode root = objectMapper.readTree(body);
        JsonNode keys = root.path("keys");
        Map<String, PublicKey> result = new LinkedHashMap<>();
        if (!keys.isArray()) {
            return result;
        }
        for (JsonNode keyNode : keys) {
            String kid = keyNode.path("kid").asText("");
            if (kid.isBlank()) {
                continue;
            }
            PublicKey publicKey = parsePublicKey(keyNode);
            if (publicKey != null) {
                result.put(kid, publicKey);
            }
        }
        return result;
    }

    private PublicKey parsePublicKey(JsonNode keyNode) throws Exception {
        JsonNode x5c = keyNode.path("x5c");
        if (x5c.isArray() && x5c.size() > 0) {
            byte[] certBytes = Base64.getDecoder().decode(x5c.get(0).asText(""));
            CertificateFactory factory = CertificateFactory.getInstance("X.509");
            X509Certificate certificate = (X509Certificate) factory.generateCertificate(
                    new ByteArrayInputStream(certBytes));
            return certificate.getPublicKey();
        }
        String n = keyNode.path("n").asText("");
        String e = keyNode.path("e").asText("");
        if (!n.isBlank() && !e.isBlank()) {
            BigInteger modulus = new BigInteger(1, Base64.getUrlDecoder().decode(n));
            BigInteger exponent = new BigInteger(1, Base64.getUrlDecoder().decode(e));
            return KeyFactory.getInstance("RSA").generatePublic(new RSAPublicKeySpec(modulus, exponent));
        }
        return null;
    }
}
