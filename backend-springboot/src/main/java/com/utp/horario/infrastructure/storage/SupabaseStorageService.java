package com.utp.horario.infrastructure.storage;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

/**
 * Cliente compartido de Supabase Storage (bucket por módulo: marketplace, networking).
 * Extraído de MarketplaceController sin cambio de comportamiento: mismos endpoints,
 * mismos headers y timeouts. Si no está configurado (URL o service-role vacíos),
 * {@link #isConfigured()} es false y el llamante responde 503 honesto; nunca hay
 * fallback a disco local ni a base de datos.
 */
@Slf4j
@Component
public class SupabaseStorageService {

    @Value("${SUPABASE_URL:}")
    private String supabaseUrl;

    @Value("${SUPABASE_SERVICE_ROLE_KEY:}")
    private String supabaseServiceRoleKey;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    public boolean isConfigured() {
        return supabaseUrl != null && !supabaseUrl.isBlank()
                && supabaseServiceRoleKey != null && !supabaseServiceRoleKey.isBlank();
    }

    /** URL pública derivada de la ruta del objeto; null si el almacenamiento no está configurado. */
    public String publicUrl(String bucket, String path) {
        if (supabaseUrl == null || supabaseUrl.isBlank() || path == null || path.isBlank()) {
            return null;
        }
        return cleanBase() + "/storage/v1/object/public/" + bucket + "/" + path;
    }

    public void upload(String bucket, String path, byte[] bytes, String contentType) throws Exception {
        if (!isConfigured()) {
            throw new IllegalStateException("Supabase Storage no configurado en el servidor.");
        }
        String endpoint = cleanBase() + "/storage/v1/object/" + bucket + "/" + path;
        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(endpoint))
                .timeout(Duration.ofSeconds(15))
                .header("apikey", supabaseServiceRoleKey)
                .header("Authorization", "Bearer " + supabaseServiceRoleKey)
                .header("Content-Type", contentType)
                .header("x-upsert", "true")
                .POST(HttpRequest.BodyPublishers.ofByteArray(bytes))
                .build();
        HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() < 200 || res.statusCode() >= 300) {
            throw new IllegalStateException("Supabase Storage HTTP " + res.statusCode() + ": " + res.body());
        }
    }

    /** Borra un objeto; un 404 (ya no existe) se trata como éxito, igual que en Marketplace. */
    public void delete(String bucket, String path) throws Exception {
        if (!isConfigured()) {
            throw new IllegalStateException("Supabase Storage no configurado en el servidor.");
        }
        String endpoint = cleanBase() + "/storage/v1/object/" + bucket + "/" + path;
        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(endpoint))
                .timeout(Duration.ofSeconds(15))
                .header("apikey", supabaseServiceRoleKey)
                .header("Authorization", "Bearer " + supabaseServiceRoleKey)
                .DELETE()
                .build();
        HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() != 404 && (res.statusCode() < 200 || res.statusCode() >= 300)) {
            throw new IllegalStateException("Supabase Storage HTTP " + res.statusCode() + ": " + res.body());
        }
    }

    private String cleanBase() {
        return supabaseUrl.endsWith("/") ? supabaseUrl.substring(0, supabaseUrl.length() - 1) : supabaseUrl;
    }
}
