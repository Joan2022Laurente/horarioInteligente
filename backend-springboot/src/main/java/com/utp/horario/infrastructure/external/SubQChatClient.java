package com.utp.horario.infrastructure.external;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.utp.horario.application.service.SubQKeyPoolService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Cliente del proveedor LLM SubQ (Savant) vía Chat Completions OpenAI-compatible.
 *
 * <p>Proveedor primario del copiloto: el orquestador y el adapter lo intentan primero y
 * caen a OpenRouter ante cualquier fallo. Las incompatibilidades documentadas de Savant
 * se respetan aquí, en un solo lugar: sin `temperature` (fija en 1), sin apagar el
 * razonamiento (`reasoning_effort` en su lugar), sin `max_tokens` bajo que el
 * razonamiento pueda consumir antes de la respuesta, y parseando solo `content`
 * (el campo `reasoning` es aparte y nunca llega al estudiante).</p>
 */
@Slf4j
@Component
public class SubQChatClient {

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private SubQKeyPoolService keyPoolService;

    @Value("${app.subq.api-url:https://api.subq.ai/v1/chat/completions}")
    private String apiUrl;

    @Value("${app.subq.model:subq-savant-1.4}")
    private String model;

    @Value("${app.subq.reasoning-effort:low}")
    private String reasoningEffort;

    @Value("${app.subq.enabled:true}")
    private boolean enabled;

    @org.springframework.beans.factory.annotation.Autowired
    public SubQChatClient(ObjectMapper objectMapper) {
        this(objectMapper, HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build());
    }

    SubQChatClient(ObjectMapper objectMapper, HttpClient httpClient) {
        this.objectMapper = objectMapper;
        this.httpClient = httpClient;
    }

    public String apiUrl() {
        return apiUrl != null && !apiUrl.isBlank() ? apiUrl : "https://api.subq.ai/v1/chat/completions";
    }

    public String modelId() {
        return model != null && !model.isBlank() ? model : "subq-savant-1.4";
    }

    public boolean isEnabled() {
        return enabled;
    }

    /** Keys ejecutables (pool BD cifrado primero; respaldo por entorno dentro del pool). */
    public List<SubQKeyPoolService.ResolvedKey> availableKeys() {
        if (!enabled) {
            return List.of();
        }
        if (keyPoolService != null) {
            return keyPoolService.getOrderedExecutableKeys();
        }
        List<SubQKeyPoolService.ResolvedKey> envKeys = new ArrayList<>();
        addEnvKey(envKeys, System.getenv("SUBQ_API_KEY"));
        String rawList = System.getenv("SUBQ_API_KEYS");
        if (rawList != null && !rawList.isBlank()) {
            for (String k : rawList.split(",")) {
                addEnvKey(envKeys, k);
            }
        }
        return envKeys;
    }

    public boolean isAvailable() {
        return enabled && !availableKeys().isEmpty();
    }

    /**
     * Payload Chat Completions para Savant. Nunca incluye `temperature` (SubQ la fija en 1
     * y cualquier otro valor es 400), ni `reasoning` apagado, ni topes bajos de tokens.
     */
    public Map<String, Object> buildPayload(List<Map<String, Object>> messages, Object tools, boolean stream) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("model", modelId());
        payload.put("messages", messages);
        if (tools != null) {
            payload.put("tools", tools);
            payload.put("tool_choice", "auto");
        }
        payload.put("reasoning_effort", reasoningEffort != null && !reasoningEffort.isBlank() ? reasoningEffort : "low");
        payload.put("stream", stream);
        return payload;
    }

    /**
     * Ejecuta una compleción no-streaming rotando keys ante fallo. Devuelve el JSON raíz
     * de la respuesta (con `choices[0].message.content` y/o `tool_calls` útiles).
     *
     * @throws IllegalStateException si ninguna key respondió utilizable
     */
    public JsonNode complete(Map<String, Object> payload) {
        List<SubQKeyPoolService.ResolvedKey> keys = availableKeys();
        if (keys.isEmpty()) {
            throw new IllegalStateException("SubQ no disponible: sin API keys configuradas (panel admin ni entorno).");
        }
        String jsonBody;
        try {
            jsonBody = objectMapper.writeValueAsString(payload);
        } catch (Exception e) {
            throw new IllegalStateException("No se pudo serializar el payload para SubQ.", e);
        }

        Exception lastException = null;
        for (SubQKeyPoolService.ResolvedKey rk : keys) {
            try {
                HttpRequest request = HttpRequest.newBuilder()
                        .uri(URI.create(apiUrl()))
                        .timeout(Duration.ofSeconds(60))
                        .header("Content-Type", "application/json")
                        .header("Authorization", "Bearer " + rk.plainKey())
                        .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                        .build();
                HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
                if (response.statusCode() >= 200 && response.statusCode() < 300) {
                    JsonNode root = objectMapper.readTree(response.body());
                    if (hasUsableContent(root)) {
                        recordSuccess(rk);
                        return root;
                    }
                    log.warn("[SubQChatClient] Respuesta sin contenido útil (finish_reason={}); rotando key...",
                            root.at("/choices/0/finish_reason").asText("?"));
                    lastException = new IllegalStateException("SubQ respondió sin contenido útil.");
                    continue;
                }
                log.warn("[SubQChatClient] HTTP {} con una key de SubQ. Rotando...", response.statusCode());
                recordFailure(rk, response.statusCode());
                lastException = new IllegalStateException("SubQ HTTP " + response.statusCode() + ": " + response.body());
            } catch (Exception e) {
                lastException = e;
                log.warn("[SubQChatClient] Error con una key de SubQ: {}", e.getMessage());
            }
        }
        throw new IllegalStateException("Todas las claves de SubQ fallaron.", lastException);
    }

    private boolean hasUsableContent(JsonNode root) {
        JsonNode message = root.at("/choices/0/message");
        if (message == null || message.isMissingNode()) {
            return false;
        }
        JsonNode toolCalls = message.get("tool_calls");
        if (toolCalls != null && toolCalls.isArray() && !toolCalls.isEmpty()) {
            return true;
        }
        String content = message.path("content").asText("");
        return content != null && !content.isBlank();
    }

    private void recordSuccess(SubQKeyPoolService.ResolvedKey rk) {
        if (keyPoolService != null && rk != null && rk.managedInDb()) {
            keyPoolService.recordSuccess(rk);
        }
    }

    private void recordFailure(SubQKeyPoolService.ResolvedKey rk, int httpStatus) {
        if (keyPoolService != null && rk != null && rk.managedInDb()) {
            keyPoolService.recordFailure(rk, httpStatus);
        }
    }

    private void addEnvKey(List<SubQKeyPoolService.ResolvedKey> list, String key) {
        if (key != null && !key.isBlank()) {
            String trimmed = key.trim();
            boolean exists = list.stream().anyMatch(k -> trimmed.equals(k.plainKey()));
            if (!exists) {
                list.add(new SubQKeyPoolService.ResolvedKey(null, trimmed, false));
            }
        }
    }
}
