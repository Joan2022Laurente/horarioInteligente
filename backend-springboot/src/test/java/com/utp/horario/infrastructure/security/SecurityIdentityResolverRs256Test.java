package com.utp.horario.infrastructure.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.jsonwebtoken.Jwts;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.net.http.HttpClient;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.PublicKey;
import java.util.Date;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;

/**
 * SEC-01: los tokens institucionales RS256 deben verificarse criptográficamente contra
 * la clave pública del JWKS. Un token sin firma válida (otra llave, otro emisor) se rechaza.
 */
class SecurityIdentityResolverRs256Test {

    private static final String ISSUER = "https://auth.utp.edu.pe/realms/Xpedition";
    private static final String KID = "test-kid-rs256";

    private static KeyPair generateRsaKeyPair() throws Exception {
        KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
        generator.initialize(2048);
        return generator.generateKeyPair();
    }

    private static String buildRs256Token(KeyPair keyPair, String issuer) {
        return Jwts.builder()
                .header().keyId(KID).and()
                .subject("U23307609")
                .claim("preferred_username", "U23307609")
                .issuer(issuer)
                .expiration(new Date(System.currentTimeMillis() + 3600_000))
                .signWith(keyPair.getPrivate(), Jwts.SIG.RS256)
                .compact();
    }

    private SecurityIdentityResolver resolverTrusting(PublicKey publicKey) {
        SecurityIdentityResolver resolver = new SecurityIdentityResolver(new ObjectMapper());
        UtpJwksKeyProvider stubProvider = new UtpJwksKeyProvider(new ObjectMapper(), "https://example.invalid/jwks", HttpClient.newHttpClient()) {
            @Override
            public PublicKey resolveForKid(String kid) {
                return KID.equals(kid) ? publicKey : null;
            }
        };
        ReflectionTestUtils.setField(resolver, "jwksKeyProvider", stubProvider);
        return resolver;
    }

    @Test
    @DisplayName("Token RS256 firmado con la clave del JWKS y emisor correcto: aceptado")
    void validRs256TokenIsAccepted() throws Exception {
        KeyPair keyPair = generateRsaKeyPair();
        SecurityIdentityResolver resolver = resolverTrusting(keyPair.getPublic());
        String token = buildRs256Token(keyPair, ISSUER);

        assertNotNull(resolver.extractBearerToken("Bearer " + token));
        assertEquals("U23307609", resolver.extractStudentCodeFromToken(token));
    }

    @Test
    @DisplayName("Token RS256 firmado con otra llave (forjado): rechazado")
    void forgedRs256TokenIsRejected() throws Exception {
        KeyPair trusted = generateRsaKeyPair();
        KeyPair attacker = generateRsaKeyPair();
        SecurityIdentityResolver resolver = resolverTrusting(trusted.getPublic());
        String forged = buildRs256Token(attacker, ISSUER);

        assertNull(resolver.extractBearerToken("Bearer " + forged));
    }

    @Test
    @DisplayName("Token RS256 con emisor distinto al realm: rechazado")
    void rs256TokenWithWrongIssuerIsRejected() throws Exception {
        KeyPair keyPair = generateRsaKeyPair();
        SecurityIdentityResolver resolver = resolverTrusting(keyPair.getPublic());
        String token = buildRs256Token(keyPair, "https://attacker.example/realms/Xpedition");

        assertNull(resolver.extractBearerToken("Bearer " + token));
    }

    @Test
    @DisplayName("Token HS256 sin secreto configurado: rechazado (SEC-01)")
    void hsTokenWithoutSecretIsRejected() {
        SecurityIdentityResolver resolver = new SecurityIdentityResolver(new ObjectMapper());
        var key = io.jsonwebtoken.security.Keys.hmacShaKeyFor(
                "un-secreto-de-prueba-suficientemente-largo-32".getBytes(java.nio.charset.StandardCharsets.UTF_8));
        String token = Jwts.builder()
                .subject("U23307609")
                .claim("preferred_username", "U23307609")
                .expiration(new Date(System.currentTimeMillis() + 3600_000))
                .signWith(key, Jwts.SIG.HS256)
                .compact();

        assertNull(resolver.extractBearerToken("Bearer " + token));
    }
}
