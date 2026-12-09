package com.utp.horario.application.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.utp.horario.application.service.tool.AcademicToolDispatcher;
import com.utp.horario.application.service.tool.AcademicToolRegistry;
import com.utp.horario.application.service.tool.AcademicToolService;
import com.utp.horario.domain.model.value_objects.AiChatMessage;
import com.utp.horario.domain.model.value_objects.DailyQuotaStatus;
import com.utp.horario.domain.model.value_objects.ScheduleInterval;
import com.utp.horario.domain.model.aggregate.Syllabus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.function.Consumer;
import java.util.regex.Pattern;

@Slf4j
@Primary
@Service
@RequiredArgsConstructor
public class AgentOrchestratorServiceImpl implements AiAssistantService {

    private static final java.time.ZoneId LIMA_ZONE = java.time.ZoneId.of("America/Lima");
    private static final java.time.format.DateTimeFormatter DATE_ES_FMT =
            java.time.format.DateTimeFormatter.ofPattern("EEEE, d 'de' MMMM 'de' yyyy", java.util.Locale.forLanguageTag("es-PE"));
    private static final java.time.format.DateTimeFormatter TIME_FMT =
            java.time.format.DateTimeFormatter.ofPattern("HH:mm");

    private final AcademicToolService toolService;
    private final DailyQuotaService quotaService;
    private final ObjectMapper objectMapper;
    private final AcademicToolDispatcher toolDispatcher;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private OpenRouterKeyPoolService keyPoolService;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.utp.horario.application.service.SubQKeyPoolService subQKeyPoolService;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.utp.horario.infrastructure.external.SubQChatClient subQChatClient;

    @Value("${app.openrouter.api-url:https://openrouter.ai/api/v1/chat/completions}")
    private String openRouterApiUrl;

    @Value("${app.openrouter.api-key:}")
    private String openRouterApiKey;

    @Value("${app.openrouter.api-key-2:}")
    private String configuredApiKey2;

    @Value("${app.openrouter.api-key-3:}")
    private String configuredApiKey3;

    @Value("${app.openrouter.api-key-4:}")
    private String configuredApiKey4;

    @Value("${app.openrouter.api-key-5:}")
    private String configuredApiKey5;

    @Value("${app.openrouter.api-keys:}")
    private String configuredApiKeys;

    @Value("${app.openrouter.model:meta-llama/llama-3.3-70b-instruct}")
    private String defaultModelName;

    private static final int MAX_ITERATIONS = 8;
    private static final Pattern PATTERN_2_REPEAT = Pattern.compile("^(..)\\1{5,}$");
    private static final Pattern PATTERN_3_REPEAT = Pattern.compile("^(...)\\1{4,}$");

    /**
     * Guía local del Pre-Flight Guard (Fase 0.7.1): respuesta instantánea y a costo $0.00
     * cuando el estudiante aún no registra horario ni asignaturas en este ciclo.
     */
    private static final String PREFLIGHT_BLOCK_MESSAGE = "¡Hola! No detectamos un horario ni asignaturas "
            + "registradas para tu cuenta en este ciclo. Por favor, ve a la sección de Horarios y sincroniza "
            + "tu información institucional para que pueda ayudarte con tus clases, aulas, temas y evaluaciones.";

    // ─── Inner class: acumula los deltas de tool_call durante el streaming ───────

    private static class ToolCallAccumulator {
        String id = "";
        String type = "function";
        String name = "";
        StringBuilder arguments = new StringBuilder();

        Map<String, Object> toAssistantToolCall() {
            Map<String, Object> fn = new LinkedHashMap<>();
            fn.put("name", name);
            fn.put("arguments", arguments.toString());
            Map<String, Object> tc = new LinkedHashMap<>();
            tc.put("id", id);
            tc.put("type", type);
            tc.put("function", fn);
            return tc;
        }
    }

    // ─── Key pool ──────────────────────────────────────────────────────────────

    /** Llave ejecutable de cualquier proveedor, con callbacks de métricas de su pool. */
    private record RouteKey(String plainKey, Runnable onSuccess, java.util.function.IntConsumer onFailure) {}

    private List<RouteKey> resolveOpenRouterRouteKeys() {
        return resolveExecutableKeys().stream()
                .map(rk -> new RouteKey(rk.plainKey(),
                        () -> { if (keyPoolService != null) keyPoolService.recordSuccess(rk); },
                        code -> { if (keyPoolService != null) keyPoolService.recordRotation(rk, code); }))
                .toList();
    }

    /** Keys de SubQ (primario) si el proveedor está habilitado y tiene credenciales. */
    private List<RouteKey> resolveSubQRouteKeys() {
        if (subQChatClient == null || !subQChatClient.isAvailable()) {
            return List.of();
        }
        return subQChatClient.availableKeys().stream()
                .map(rk -> new RouteKey(rk.plainKey(),
                        () -> { if (subQKeyPoolService != null) subQKeyPoolService.recordSuccess(rk); },
                        code -> { if (subQKeyPoolService != null) subQKeyPoolService.recordFailure(rk, code); }))
                .toList();
    }

    private List<OpenRouterKeyPoolService.ResolvedKey> resolveExecutableKeys() {
        if (keyPoolService != null) {
            List<OpenRouterKeyPoolService.ResolvedKey> managed = keyPoolService.getOrderedExecutableKeys();
            if (!managed.isEmpty()) {
                return managed;
            }
        }
        return getOrderedKeyPool().stream()
                .map(k -> new OpenRouterKeyPoolService.ResolvedKey(null, k, false))
                .toList();
    }

    private List<String> getOrderedKeyPool() {
        List<String> pool = new ArrayList<>();
        addIfValid(pool, configuredApiKey2);
        addIfValid(pool, System.getenv("OPENROUTER_API_KEY_2"));
        addIfValid(pool, System.getProperty("OPENROUTER_API_KEY_2"));
        addIfValid(pool, configuredApiKey3);
        addIfValid(pool, System.getenv("OPENROUTER_API_KEY_3"));
        addIfValid(pool, System.getProperty("OPENROUTER_API_KEY_3"));
        addIfValid(pool, configuredApiKey4);
        addIfValid(pool, System.getenv("OPENROUTER_API_KEY_4"));
        addIfValid(pool, System.getProperty("OPENROUTER_API_KEY_4"));
        addIfValid(pool, configuredApiKey5);
        addIfValid(pool, System.getenv("OPENROUTER_API_KEY_5"));
        addIfValid(pool, System.getProperty("OPENROUTER_API_KEY_5"));

        String envKeys = System.getenv("OPENROUTER_API_KEYS");
        if (envKeys == null || envKeys.isBlank()) envKeys = System.getProperty("OPENROUTER_API_KEYS");
        if (envKeys != null && !envKeys.isBlank()) {
            for (String k : envKeys.split(",")) addIfValid(pool, k);
        }
        if (configuredApiKeys != null && !configuredApiKeys.isBlank()) {
            for (String k : configuredApiKeys.split(",")) addIfValid(pool, k);
        }
        for (int i = 1; i <= 10; i++) {
            addIfValid(pool, System.getenv("OPENROUTER_API_KEY_" + i));
            addIfValid(pool, System.getProperty("OPENROUTER_API_KEY_" + i));
        }
        addIfValid(pool, openRouterApiKey);
        addIfValid(pool, System.getenv("OPENROUTER_API_KEY"));
        addIfValid(pool, System.getProperty("OPENROUTER_API_KEY"));
        return pool;
    }

    private void addIfValid(List<String> list, String key) {
        if (key != null && !key.isBlank()) {
            String trimmed = key.trim();
            if (!list.contains(trimmed)) list.add(trimmed);
        }
    }

    // ─── Non-streaming path (mantiene compatibilidad) ──────────────────────────

    @Override
    public AiChatMessage processUserQuery(String studentCode, String message,
            ScheduleInterval ignoredSchedule, Map<String, Syllabus> ignoredSyllabi) {
        return processUserQuery(studentCode, message, ignoredSchedule, ignoredSyllabi, null, null);
    }

    @Override
    public AiChatMessage processUserQuery(String studentCode, String message,
            ScheduleInterval ignoredSchedule, Map<String, Syllabus> ignoredSyllabi, String requestedModel) {
        return processUserQuery(studentCode, message, ignoredSchedule, ignoredSyllabi, requestedModel, null);
    }

    @Override
    public AiChatMessage processUserQuery(String studentCode, String message,
            ScheduleInterval schedule, Map<String, Syllabus> syllabi,
            String requestedModel, List<Map<String, String>> history) {

        // ─── Pre-Flight Guard (Fase 0.7.1) ────────────────────────────────────────
        // Sin datos académicos reales NO se gasta cuota ni se llama a OpenRouter:
        // el estudiante recibe la guía de sincronización localmente (0 ms, $0.00).
        if (!hasRealAcademicData(studentCode, schedule)) {
            log.info("[AgentOrchestrator] 🛡️ Pre-Flight Guard: sin datos académicos para [{}] — respuesta local", studentCode);
            return AiChatMessage.builder()
                    .id(UUID.randomUUID().toString()).role("assistant")
                    .content(PREFLIGHT_BLOCK_MESSAGE)
                    .timestamp(LocalDateTime.now())
                    .metadata(Map.of("preflightBlocked", true))
                    .build();
        }

        DailyQuotaStatus quota = quotaService.consumeQuota(studentCode);
        if (!quota.getAllowed()) {
            return AiChatMessage.builder()
                    .id(UUID.randomUUID().toString()).role("assistant")
                    .content("Has alcanzado tu límite de " + quota.getMax() + " consultas diarias.")
                    .timestamp(LocalDateTime.now()).metadata(Map.of("rateLimitReached", true)).build();
        }

        String effectiveModel = resolveModel(requestedModel);
        Integer currentWeek = resolveCurrentWeek(studentCode, schedule);
        List<Map<String, Object>> messages = buildMessages(message, history, currentWeek, schedule);
        List<String> toolsExecuted = new ArrayList<>();
        List<Map<String, Object>> toolDetails = new ArrayList<>();
        String lastRouteModel = effectiveModel;

        try {
            for (int iteration = 0; iteration < MAX_ITERATIONS; iteration++) {
                if (iteration > 0) log.info("[AgentOrchestrator] 🔄 Enviando resultado de herramienta a OpenRouter para síntesis final...");

                JsonNode responseNode;
                List<RouteKey> subQKeys = resolveSubQRouteKeys();
                if (!subQKeys.isEmpty()) {
                    try {
                        Map<String, Object> subQPayload = buildPayload(effectiveModel, messages, false, studentCode, true);
                        responseNode = callWithFailover(subQPayload, subQChatClient.apiUrl(), subQKeys, "SubQ");
                        lastRouteModel = subQChatClient.modelId();
                    } catch (Exception subEx) {
                        log.warn("[AgentOrchestrator] SubQ no respondió ({}); respaldo OpenRouter.", subEx.getMessage());
                        responseNode = callOpenRouterWithFailover(
                                buildPayload(effectiveModel, messages, false, studentCode));
                        lastRouteModel = effectiveModel;
                    }
                } else {
                    responseNode = callOpenRouterWithFailover(
                            buildPayload(effectiveModel, messages, false, studentCode));
                }
                JsonNode choiceMessage = responseNode.at("/choices/0/message");
                JsonNode toolCalls = choiceMessage.get("tool_calls");

                if (toolCalls == null || !toolCalls.isArray() || toolCalls.isEmpty()) {
                    // Respaldo: ciertos proveedores no materializan la estructura nativa
                    // tool_calls y el modelo emite la invocacion como bloque JSON en el texto.
                    JsonNode rescued = rescueToolCalls(choiceMessage.path("content").asText(""));
                    if (rescued != null && !rescued.isEmpty()) {
                        toolCalls = rescued;
                    }
                }

                if (toolCalls == null || !toolCalls.isArray() || toolCalls.isEmpty()) {
                    String finalContent = choiceMessage.path("content").asText();
                    log.info("[AgentOrchestrator] ✅ Síntesis final generada por OpenRouter ({} caracteres)", finalContent.length());
                    return AiChatMessage.builder()
                            .id(UUID.randomUUID().toString()).role("assistant").content(finalContent)
                            .timestamp(LocalDateTime.now())
                            .metadata(Map.of("toolsUsed", toolsExecuted, "toolDetails", toolDetails,
                                    "iterations", iteration + 1, "model", lastRouteModel))
                            .build();
                }

                messages.add(objectMapper.convertValue(choiceMessage, Map.class));
                for (JsonNode call : toolCalls) {
                    String toolCallId = call.path("id").asText();
                    String functionName = call.at("/function/name").asText();
                    JsonNode argsNode;
                    try {
                        String rawArgs = call.at("/function/arguments").asText("{}");
                        argsNode = objectMapper.readTree(rawArgs == null || rawArgs.isBlank() ? "{}" : rawArgs);
                        if (argsNode == null || !argsNode.isObject()) {
                            throw new IllegalArgumentException("arguments no es un objeto JSON");
                        }
                    } catch (Exception parseEx) {
                        // ORC-01: argumentos inválidos NO abortan el ciclo; el modelo recibe
                        // un resultado de herramienta con error y puede corregirse.
                        toolsExecuted.add(functionName);
                        String errJson = serializeToolError(
                                "Argumentos inválidos para " + functionName + ": el modelo no emitió un objeto JSON válido.");
                        Map<String, Object> errDetail = new LinkedHashMap<>();
                        errDetail.put("name", functionName);
                        errDetail.put("arguments", call.at("/function/arguments").asText(""));
                        errDetail.put("result", errJson);
                        errDetail.put("isError", true);
                        toolDetails.add(errDetail);
                        messages.add(Map.of("role", "tool", "tool_call_id", toolCallId, "content", errJson));
                        continue;
                    }
                    toolsExecuted.add(functionName);
                    // El despachador nunca lanza: un fallo de herramienta degenera en JSON con
                    // isError=true que el LLM explica al estudiante (el ciclo ReAct no se aborta).
                    String toolResultJson = toolDispatcher.dispatch(functionName, argsNode, studentCode).json();
                    Map<String, Object> detail = new LinkedHashMap<>();
                    detail.put("name", functionName); detail.put("arguments", argsNode); detail.put("result", toolResultJson);
                    toolDetails.add(detail);
                    messages.add(Map.of("role", "tool", "tool_call_id", toolCallId, "content", toolResultJson));
                }
            }
            return fallbackMessage("Se alcanzó el límite de pasos sin consolidar una respuesta final.");
        } catch (Exception e) {
            log.error("[AgentOrchestrator] Error en ciclo de agente: {}", e.getMessage(), e);
            return fallbackMessage("Ocurrió una incidencia de conexión con el copiloto.");
        }
    }

    // ─── Streaming real path ───────────────────────────────────────────────────

    @Override
    public void streamProcessUserQuery(
            String studentCode, String message, String requestedModel,
            List<Map<String, String>> history,
            Consumer<String> onToken,
            Consumer<Map<String, Object>> onToolEvent,
            Runnable onDone,
            Consumer<Throwable> onError) {

        // ─── Pre-Flight Guard (Fase 0.7.1) ────────────────────────────────────────
        // Sin datos académicos (el canal de streaming no recibe schedule: se consulta
        // el snapshot persistido) NO se gasta cuota ni inferencia; la guía de
        // sincronización se emite localmente por el canal de tokens.
        if (!hasRealAcademicData(studentCode, null)) {
            log.info("[AgentOrchestrator] 🛡️ Pre-Flight Guard (stream): sin datos académicos para [{}] — respuesta local", studentCode);
            onToken.accept(PREFLIGHT_BLOCK_MESSAGE);
            onDone.run();
            return;
        }

        DailyQuotaStatus quota = quotaService.consumeQuota(studentCode);
        if (!quota.getAllowed()) {
            onToken.accept("Has alcanzado tu límite de " + quota.getMax() + " consultas diarias.");
            onDone.run();
            return;
        }

        String effectiveModel = resolveModel(requestedModel);
        Integer currentWeek = resolveCurrentWeek(studentCode, null);
        List<Map<String, Object>> messages = buildMessages(message, history, currentWeek, null);

        try {
            int lengthContinuations = 0;
            for (int iteration = 0; iteration < MAX_ITERATIONS; iteration++) {
                StreamIterationResult result;
                java.util.concurrent.atomic.AtomicBoolean emittedAnyToken = new java.util.concurrent.atomic.AtomicBoolean(false);
                Consumer<String> trackedToken = token -> {
                    emittedAnyToken.set(true);
                    onToken.accept(token);
                };
                List<RouteKey> subQKeys = resolveSubQRouteKeys();
                if (!subQKeys.isEmpty()) {
                    try {
                        result = streamOneIteration(
                                buildPayload(effectiveModel, messages, true, studentCode, true),
                                trackedToken, onToolEvent, subQChatClient.apiUrl(), subQKeys, "SubQ");
                    } catch (Exception subEx) {
                        if (emittedAnyToken.get()) {
                            throw subEx;
                        }
                        log.warn("[AgentOrchestrator] SubQ streaming no respondió ({}); respaldo OpenRouter.", subEx.getMessage());
                        result = streamOneIteration(
                                buildPayload(effectiveModel, messages, true, studentCode),
                                trackedToken, onToolEvent, openRouterApiUrl, resolveOpenRouterRouteKeys(), "OpenRouter");
                    }
                } else {
                    result = streamOneIteration(
                            buildPayload(effectiveModel, messages, true, studentCode),
                            trackedToken, onToolEvent, openRouterApiUrl, resolveOpenRouterRouteKeys(), "OpenRouter");
                }

                if (result.isToolCall()) {
                    // Añadir respuesta del asistente (con tool_calls) y resultados al historial
                    Map<String, Object> assistantMsg = new LinkedHashMap<>();
                    assistantMsg.put("role", "assistant");
                    assistantMsg.put("content", result.contentSoFar().isBlank() ? null : result.contentSoFar());
                    assistantMsg.put("tool_calls", result.toolCallNodes());
                    messages.add(assistantMsg);

                    for (ToolCallAccumulator acc : result.toolCalls()) {
                        log.info("[AgentOrchestrator] 🔧 Ejecutando tool: {} args={}", acc.name, acc.arguments);
                        JsonNode argsNode;
                        try {
                            argsNode = objectMapper.readTree(
                                    acc.arguments.isEmpty() ? "{}" : acc.arguments.toString());
                            if (argsNode == null || !argsNode.isObject()) {
                                throw new IllegalArgumentException("arguments no es un objeto JSON");
                            }
                        } catch (Exception ex) {
                            // ORC-01 (streaming): nada de {} silencioso; error de herramienta
                            // visible para el modelo y el ciclo continúa.
                            String errJson = serializeToolError(
                                    "Argumentos inválidos para " + acc.name + ": el modelo no emitió un objeto JSON válido.");
                            if (onToolEvent != null) {
                                onToolEvent.accept(buildFriendlyActivityEvent(
                                        acc.id, "error", acc.name, objectMapper.createObjectNode(), null));
                            }
                            messages.add(Map.of("role", "tool", "tool_call_id", acc.id, "content", errJson));
                            continue;
                        }

                        long startMs = System.currentTimeMillis();
                        if (onToolEvent != null) {
                            onToolEvent.accept(buildFriendlyActivityEvent(acc.id, "start", acc.name, argsNode, null));
                        }

                        try {
                            // El despachador nunca lanza; el catch se mantiene como red de seguridad.
                            String toolResult = toolDispatcher.dispatch(acc.name, argsNode, studentCode).json();
                            long duration = System.currentTimeMillis() - startMs;
                            if (onToolEvent != null) {
                                onToolEvent.accept(buildFriendlyActivityEvent(acc.id, "done", acc.name, argsNode, duration));
                            }
                            messages.add(Map.of("role", "tool", "tool_call_id", acc.id, "content", toolResult));
                        } catch (Exception te) {
                            log.warn("[AgentOrchestrator] ⚠️ Error ejecutando {}: {}", acc.name, te.getMessage());
                            if (onToolEvent != null) {
                                onToolEvent.accept(buildFriendlyActivityEvent(acc.id, "error", acc.name, argsNode, null));
                            }
                            messages.add(Map.of("role", "tool", "tool_call_id", acc.id,
                                    "content", serializeToolError("Error ejecutando " + acc.name + ": " + te.getMessage())));
                        }
                    }
                    // Continuar el loop para que el modelo genere la respuesta con los tool results
                } else if ("length".equals(result.finishReason())
                        && lengthContinuations < 2
                        && !result.contentSoFar().isBlank()) {
                    lengthContinuations++;
                    log.info("[AgentOrchestrator] ⏩ Respuesta truncada por max_tokens (finish_reason=length). Continuando automáticamente ({}/2)...",
                            lengthContinuations);
                    messages.add(Map.of("role", "assistant", "content", result.contentSoFar()));
                    messages.add(Map.of("role", "user",
                            "content", "Continúa exactamente desde la última palabra o carácter donde se cortó tu respuesta, sin repetir lo anterior ni añadir saludos."));
                } else {
                    // finish_reason: stop → streaming completado
                    log.info("[AgentOrchestrator] ✅ Stream completado tras {} iteración(es)", iteration + 1);
                    onDone.run();
                    return;
                }
            }
            onToken.accept("\n\nSe alcanzó el límite de pasos.");
            onDone.run();
        } catch (Exception e) {
            log.error("[AgentOrchestrator] ❌ Error en stream ReAct: {}", e.getMessage(), e);
            onError.accept(e);
        }
    }

    // ─── Streaming de una iteración, retorna si fue tool_call o stop ───────────

    private StreamIterationResult streamOneIteration(
            Map<String, Object> payload,
            Consumer<String> onToken,
            Consumer<Map<String, Object>> onToolEvent,
            String apiUrl,
            List<RouteKey> keys,
            String providerLabel) throws Exception {

        if (keys.isEmpty()) throw new IllegalStateException("No se encontraron claves de " + providerLabel + ".");

        HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(15)).build();
        String jsonBody = objectMapper.writeValueAsString(payload);

        Exception lastEx = null;
        for (RouteKey rk : keys) {
            String key = rk.plainKey();
            try {
                HttpRequest.Builder requestBuilder = HttpRequest.newBuilder()
                        .uri(URI.create(apiUrl))
                        .header("Content-Type", "application/json")
                        .header("Authorization", "Bearer " + key)
                        .timeout(Duration.ofSeconds(90))
                        .POST(HttpRequest.BodyPublishers.ofString(jsonBody));
                if ("OpenRouter".equals(providerLabel)) {
                    requestBuilder.header("HTTP-Referer", "https://horario-inteligente.utp.edu.pe")
                            .header("X-Title", "Horario Inteligente UTP");
                }
                HttpRequest request = requestBuilder.build();

                HttpResponse<java.util.stream.Stream<String>> resp =
                        client.send(request, HttpResponse.BodyHandlers.ofLines());

                if (resp.statusCode() == 429 || resp.statusCode() == 401
                        || resp.statusCode() == 402 || resp.statusCode() == 403) {
                    log.warn("[AgentOrchestrator] {} key falló con status {}. Rotando...", providerLabel, resp.statusCode());
                    safeRouteFailure(rk, resp.statusCode());
                    resp.body().close();
                    continue;
                }
                if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
                    throw new RuntimeException(providerLabel + " HTTP " + resp.statusCode());
                }
                safeRouteSuccess(rk);

                // Acumuladores para tool_calls
                Map<Integer, ToolCallAccumulator> toolCallMap = new LinkedHashMap<>();
                StringBuilder contentBuilder = new StringBuilder();
                boolean isToolCall = false;
                String finishReason = null;

                try (var lines = resp.body()) {
                    // Watchdog de stall: si el proveedor deja de emitir líneas (ej. razonamiento
                    // prolongado sin contenido), se aborta el intento y rota/falla-al-respaldo
                    // en vez de colgar el stream hasta el timeout del emitter SSE.
                    var lineQueue = new java.util.concurrent.LinkedBlockingQueue<Object>();
                    Object streamEnd = new Object();
                    Thread producer = new Thread(() -> {
                        try {
                            for (String produced : (Iterable<String>) lines::iterator) {
                                lineQueue.put(produced);
                            }
                        } catch (Exception ignored) {
                            // cierre del stream o interrupción al abortar: fin del productor
                        } finally {
                            lineQueue.offer(streamEnd);
                        }
                    });
                    producer.setDaemon(true);
                    producer.start();
                    while (true) {
                        Object item;
                        try {
                            item = lineQueue.poll(45, java.util.concurrent.TimeUnit.SECONDS);
                        } catch (InterruptedException ie) {
                            Thread.currentThread().interrupt();
                            throw ie;
                        }
                        if (item == null) {
                            throw new RuntimeException(providerLabel + " sin actividad en el stream por 45s; se aborta el intento");
                        }
                        if (item == streamEnd) break;
                        String line = (String) item;
                        if (line.isBlank() || line.startsWith(":")) continue; // keep-alive SSE comment
                        if (!line.startsWith("data:")) continue;
                        String data = line.substring(5).trim();
                        if ("[DONE]".equals(data)) break;

                        try {
                            JsonNode chunk = objectMapper.readTree(data);
                            JsonNode delta = chunk.at("/choices/0/delta");
                            String fr = chunk.at("/choices/0/finish_reason").asText(null);
                            if (fr != null && !fr.equals("null")) finishReason = fr;

                            // Texto de respuesta → emitir inmediatamente al frontend
                            if (delta.has("content") && !delta.path("content").isNull()) {
                                String token = delta.path("content").asText("");
                                if (!token.isEmpty()) {
                                    contentBuilder.append(token);
                                    if (isDegenerateRepetition(contentBuilder)) {
                                        log.warn("[AgentOrchestrator] ⚠️ Bucle degenerativo detectado en stream ('{}'). Cortando respuesta de forma segura.", token);
                                        break;
                                    }
                                    onToken.accept(token);
                                }
                            }

                            // Tool call deltas → acumular
                            if (delta.has("tool_calls")) {
                                isToolCall = true;
                                for (JsonNode tc : delta.path("tool_calls")) {
                                    int idx = tc.path("index").asInt(0);
                                    ToolCallAccumulator acc = toolCallMap.computeIfAbsent(idx, i -> new ToolCallAccumulator());
                                    if (!tc.path("id").isMissingNode()) acc.id = tc.path("id").asText(acc.id);
                                    if (!tc.path("type").isMissingNode()) acc.type = tc.path("type").asText(acc.type);
                                    JsonNode fn = tc.path("function");
                                    if (!fn.isMissingNode()) {
                                        if (fn.has("name") && !fn.path("name").asText("").isBlank()) {
                                            acc.name = fn.path("name").asText(acc.name);
                                            // Emitir evento de herramienta al frontend tan pronto como sepamos el nombre
                                            Map<String, Object> toolEvt = new LinkedHashMap<>();
                                            toolEvt.put("name", acc.name);
                                            toolEvt.put("args", Map.of());
                                            onToolEvent.accept(toolEvt);
                                        }
                                        if (fn.has("arguments")) {
                                            acc.arguments.append(fn.path("arguments").asText(""));
                                        }
                                    }
                                }
                            }
                        } catch (Exception parseEx) {
                            log.debug("[AgentOrchestrator] Chunk no parseable (ignorado): {}", parseEx.getMessage());
                        }
                    }
                }

                List<ToolCallAccumulator> toolCalls = new ArrayList<>(toolCallMap.values());

                // Respaldo: si el proveedor no materializo tool_calls nativos, el modelo pudo
                // emitir la invocacion como bloque JSON dentro del contenido transmitido.
                if (toolCalls.isEmpty()) {
                    JsonNode rescued = rescueToolCalls(contentBuilder.toString());
                    if (rescued != null && !rescued.isEmpty()) {
                        JsonNode call = rescued.get(0);
                        ToolCallAccumulator acc = new ToolCallAccumulator();
                        acc.id = call.path("id").asText("call_txt_" + UUID.randomUUID().toString().substring(0, 8));
                        acc.type = call.path("type").asText("function");
                        acc.name = call.at("/function/name").asText("");
                        acc.arguments.append(call.at("/function/arguments").asText("{}"));
                        if (!acc.name.isBlank()) {
                            toolCalls.add(acc);
                            isToolCall = true;
                        }
                    }
                }
                List<Map<String, Object>> toolCallNodes = toolCalls.stream()
                        .map(ToolCallAccumulator::toAssistantToolCall).toList();

                boolean wasToolCall = "tool_calls".equals(finishReason) || (!isToolCall == false && !toolCalls.isEmpty());
                return new StreamIterationResult(wasToolCall || !toolCalls.isEmpty(), contentBuilder.toString(), toolCalls, toolCallNodes, finishReason);

            } catch (Exception e) {
                lastEx = e;
                log.warn("[AgentOrchestrator] ⚠️ Fallo streaming con clave: {}", e.getMessage());
            }
        }
        throw lastEx != null ? lastEx : new RuntimeException("Todas las claves de " + providerLabel + " fallaron en streaming");
    }

    private record StreamIterationResult(
            boolean isToolCall,
            String contentSoFar,
            List<ToolCallAccumulator> toolCalls,
            List<Map<String, Object>> toolCallNodes,
            String finishReason) {}

    // ─── Helpers ───────────────────────────────────────────────────────────────

    /**
     * Resuelve el modelo efectivo de inferencia.
     *
     * <p>Prioridad: el modelo solicitado por el cliente, la configuracion del backend
     * ({@code app.openrouter.model}) y, en ultimo termino, un modelo gratuito por defecto.</p>
     *
     * @param requestedModel modelo solicitado por el cliente, puede ser nulo
     * @return identificador del modelo que atendera la peticion
     */
    /**
     * Modelo a declarar al cliente en el evento SSE inicial: el de la ruta que se intentará
     * primero (SubQ si está disponible; si no, el de OpenRouter). Sin esto el frontend
     * anunciaba siempre el modelo OpenRouter aunque hubiera respondido Savant.
     */
    public String resolveDisplayModel(String requestedModel) {
        if (!resolveSubQRouteKeys().isEmpty()) {
            if (requestedModel != null && requestedModel.startsWith("subq-")) {
                return requestedModel;
            }
            return subQChatClient.modelId();
        }
        return resolveModel(requestedModel);
    }

    public String resolveModel(String requestedModel) {
        String effective = (requestedModel != null && !requestedModel.isBlank()) ? requestedModel
                : (defaultModelName != null && !defaultModelName.isBlank() ? defaultModelName
                        : "nvidia/nemotron-3.5-lightning:free");
        log.info("[AgentOrchestrator] 🤖 Modelo efectivo de inferencia: {}", effective);
        return effective;
    }

    /**
     * Respaldo ante proveedores que no materializan la estructura nativa {@code tool_calls}.
     *
     * <p>Algunos modelos de OpenRouter responden con la invocacion de la herramienta
     * serializada como un bloque JSON dentro del contenido, en lugar de emitirla en el
     * canal {@code tool_calls}. En ese caso el orquestador no detecta la llamada y el
     * modelo se limita a narrar su plan. Este metodo rescata esa invocacion y la
     * devuelve con la forma estandar de OpenAI para que el flujo continue con normalidad.</p>
     *
     * @param content contenido textual generado por el modelo
     * @return arreglo con la invocacion recuperada, o {@code null} si no hay ninguna
     */
    JsonNode rescueToolCalls(String content) {
        if (content == null || content.isBlank()) return null;
        String json = extractToolCallJson(content);
        if (json == null) return null;
        try {
            JsonNode node = objectMapper.readTree(json);
            if (node == null || !node.isObject()) return null;

            String name = node.path("name").asText("").trim();
            if (name.isEmpty() || !AcademicToolRegistry.getSupportedToolNames().contains(name)) {
                return null;
            }
            JsonNode params = node.has("parameters") ? node.path("parameters") : node.path("arguments");
            String args = (params != null && params.isObject()) ? params.toString() : "{}";

            var calls = objectMapper.createArrayNode();
            var call = calls.addObject();
            call.put("id", "call_txt_" + UUID.randomUUID().toString().substring(0, 8));
            call.put("type", "function");
            var fn = call.putObject("function");
            fn.put("name", name);
            fn.put("arguments", args);

            log.info("[AgentOrchestrator] 🛟 Invocación de herramienta recuperada del texto del modelo: {} args={}", name, args);
            return calls;
        } catch (Exception e) {
            log.debug("[AgentOrchestrator] El contenido del modelo no contenía una invocación de herramienta: {}", e.getMessage());
            return null;
        }
    }

    /**
     * Extrae el primer objeto JSON del contenido, priorizando los bloques cercados por
     * codigo json y usando, como alternativa, el primer objeto JSON suelto del texto.
     */
    private String extractToolCallJson(String content) {
        int fence = content.indexOf("```");
        if (fence >= 0) {
            int end = content.indexOf("```", fence + 3);
            if (end > fence) {
                String block = content.substring(fence + 3, end).trim();
                if (block.toLowerCase().startsWith("json")) {
                    block = block.substring(4).trim();
                }
                if (block.startsWith("{")) {
                    return block;
                }
            }
        }
        int first = content.indexOf('{');
        int last = content.lastIndexOf('}');
        if (first >= 0 && last > first) {
            return content.substring(first, last + 1);
        }
        return null;
    }

    /**
     * Resuelve la semana lectiva vigente para anclar temporalmente las respuestas del agente.
     *
     * <p>Prioridad: el horario recibido en la peticion (fuente de la interfaz) y, en su
     * defecto, el snapshot persistido del horario en la base de datos relacional.</p>
     */
    private Integer resolveCurrentWeek(String studentCode, ScheduleInterval schedule) {
        if (schedule != null && schedule.getWeekNumber() != null && schedule.getWeekNumber() > 0) {
            return schedule.getWeekNumber();
        }
        try {
            return toolService.resolveCurrentWeek(studentCode);
        } catch (Exception e) {
            log.debug("[AgentOrchestrator] No se pudo resolver la semana lectiva vigente: {}", e.getMessage());
            return null;
        }
    }

    private List<Map<String, Object>> buildMessages(String message, List<Map<String, String>> history) {
        return buildMessages(message, history, null, null);
    }

    private List<Map<String, Object>> buildMessages(String message, List<Map<String, String>> history,
            Integer currentWeek, ScheduleInterval schedule) {
        List<Map<String, Object>> messages = new ArrayList<>();
        String periodName = schedule != null ? schedule.getPeriodName() : null;
        Integer totalWeeks = schedule != null ? schedule.getTotalWeeks() : null;
        messages.add(Map.of("role", "system",
                "content", getSystemPrompt(currentWeek, periodName, totalWeeks)));
        if (history != null && !history.isEmpty()) {
            int startIdx = Math.max(0, history.size() - 8);
            for (int i = startIdx; i < history.size(); i++) {
                Map<String, String> prev = history.get(i);
                if (prev == null) continue;
                String role = prev.get("role"), content = prev.get("content");
                if (content != null && !content.isBlank() && ("user".equals(role) || "assistant".equals(role))) {
                    messages.add(Map.of("role", role, "content", content.trim()));
                }
            }
        }
        if (messages.isEmpty() || !"user".equals(messages.get(messages.size() - 1).get("role"))
                || !message.trim().equals(messages.get(messages.size() - 1).get("content"))) {
            messages.add(Map.of("role", "user", "content", message.trim()));
        }
        return messages;
    }

    private Map<String, Object> buildPayload(String model, List<Map<String, Object>> messages,
            boolean stream, String studentCode) {
        return buildPayload(model, messages, stream, studentCode, false);
    }

    private Map<String, Object> buildPayload(String model, List<Map<String, Object>> messages,
            boolean stream, String studentCode, boolean subQ) {
        if (subQ && subQChatClient != null) {
            // SubQ Savant: sin temperature (fija en 1), sin repetition_penalty ni session_id
            // (propios de OpenRouter); el razonamiento va en reasoning_effort y el corte de
            // tokens no se fija bajo (razonamiento y respuesta comparten el presupuesto).
            Map<String, Object> payload = subQChatClient.buildPayload(
                    messages, AcademicToolRegistry.getOpenAiToolDefinitions(), stream);
            if (model != null && model.startsWith("subq-")) {
                payload.put("model", model);
            }
            return payload;
        }
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("model", model);
        payload.put("messages", messages);
        payload.put("tools", AcademicToolRegistry.getOpenAiToolDefinitions());
        payload.put("tool_choice", "auto");
        payload.put("temperature", 0.3);
        payload.put("max_tokens", 8192);
        payload.put("frequency_penalty", 0.25);
        payload.put("repetition_penalty", 1.08);
        payload.put("stream", stream);
        // session_id para sticky routing → mayor hit de prompt cache en el proveedor
        if (studentCode != null && !studentCode.isBlank()) {
            payload.put("session_id", studentCode + "_" + LocalDate.now(java.time.ZoneId.of("America/Lima")));
        }
        return payload;
    }

    /**
     * Pre-Flight Guard (Fase 0.7.1): determina si el estudiante muestra datos académicos
     * reales antes de gastar cuota o inferencia. Fuente 1: el schedule que el cliente
     * adjuntó a la petición (clases o cursos declarados). Fuente 2: el snapshot persistido
     * del periodo vigente ({@link AcademicToolService#hasPersistedSchedule(String)}).
     * La identidad `anonymous_user` o ausente se trata como sin datos (nunca se consulta
     * nada, ni se fabrican respuestas académicas a nombre de nadie).
     */
    private boolean hasRealAcademicData(String studentCode, ScheduleInterval clientSchedule) {
        if (clientSchedule != null) {
            boolean hasClasses = clientSchedule.getClasses() != null && !clientSchedule.getClasses().isEmpty();
            boolean hasCourses = clientSchedule.getCourses() != null && !clientSchedule.getCourses().isEmpty();
            if (hasClasses || hasCourses) {
                return true;
            }
        }
        String code = toolService.resolveEffectiveStudentCode(studentCode);
        if (code == null || "anonymous_user".equalsIgnoreCase(code)) {
            return false;
        }
        return toolService.hasPersistedSchedule(code);
    }

    private String getSystemPrompt() {
        return getSystemPrompt(null, null, null);
    }

    /**
     * Construye el prompt del sistema enriquecido con el contexto academico vigente.
     *
     * <p>El ancla temporal (semana lectiva) es indispensable: sin ella el agente no puede
     * responder consultas de alcance semanal como "que temas tocan esta semana" y solo puede
     * volcar el cronograma integro o pedir precision al estudiante.</p>
     *
     * @param currentWeek semana lectiva vigente (1 a 18), o {@code null} si se desconoce
     * @param periodName  periodo lectivo vigente
     * @param totalWeeks  total de semanas del periodo
     */
    private String getSystemPrompt(Integer currentWeek, String periodName, Integer totalWeeks) {
        java.time.ZonedDateTime nowLima = java.time.ZonedDateTime.now(LIMA_ZONE);
        String formattedDate = nowLima.format(DATE_ES_FMT) + " (" + nowLima.toLocalDate().toString() + ")";
        String formattedTime = nowLima.format(TIME_FMT);

        String weekLine = (currentWeek != null && currentWeek > 0)
                ? "- Semana lectiva actual: " + currentWeek
                        + (totalWeeks != null && totalWeeks > 0 ? " de " + totalWeeks : "")
                        + (periodName != null && !periodName.isBlank() ? " (periodo " + periodName + ")" : "")
                : "- Semana lectiva actual: NO CONOCIDA. Si el estudiante pregunta por 'esta semana', "
                        + "consulta 'get_today_schedule' y declara que no dispone del numero de semana.";
        return """
        Eres el Copiloto Académico de Horario Inteligente UTP, un asistente universitario inteligente, proactivo, empático y muy resolutivo para estudiantes de la Universidad Tecnológica del Perú.
        Preséntate siempre como el Copiloto Académico de Horario Inteligente UTP. Solo menciona al proveedor o modelo subyacente (SubQ Savant) si el estudiante pregunta explícitamente qué modelo eres; en ese caso respóndele con precisión.

        Tienes acceso completo a herramientas en tiempo real para consultar:
        - Dossier integral de una semana por curso (`get_week_context`): consolida en una sola llamada el **tema oficial mandatorio del sílabo**, los temas subidos por el docente en UTP+ Class con sus materiales (PDF, Word `.docx`, PowerPoint `.pptx`, enlaces URL), y las tareas/entregables de esa semana con sus adjuntos y rúbricas.
        - Lectura determinista del contenido de documentos (`read_material_text`): extrae el texto real en Markdown de materiales del aula y adjuntos de tareas (PDF, `.docx`, `.pptx`, texto).
        - Especificación completa, consigna y rúbrica de una tarea (`get_task_detail`).
        - Tareas, foros y entregables de un curso correlacionados con los rubros del sílabo (`get_course_tasks_and_activities`).
        - Clases que quedan por cursar hoy enriquecidas con sus temas oficiales del sílabo (`get_remaining_classes_today`).
        - Horarios y aulas del estudiante para hoy o fechas específicas (`get_today_schedule`).
        - Temarios semanales completos, fórmulas de evaluación y sílabos oficiales (`get_syllabus_details`).
        - Cursos matriculados del ciclo actual (`get_enrolled_courses`).
        - Evaluaciones próximas y porcentajes (`get_upcoming_evaluations`).
        - Búsqueda de tutorías, libros o artículos publicados por compañeros (`search_marketplace`).

        CONTEXTO ACADÉMICO VIGENTE (datos verificados por el sistema: no los pidas, no los supongas, no los contradigas):
        - Fecha y día actual: %s (Zona horaria: Lima, Perú).
        - Hora actual: %s (Lima).
        %s

        DIRECTIVA CRÍTICA SOBRE DÍAS Y HORAS:
        - El día de la semana oficial (ej. "lunes", "martes", etc.) es EXACTAMENTE el indicado en el contexto o en las herramientas. NUNCA calcules ni supongas un día de la semana diferente.

        DIRECTRICES DE PRECISIÓN Y RAZONAMIENTO PROACTIVO:
        1. Memoria Conversacional Continua:
           - Mantén siempre la coherencia del diálogo. Si en un turno previo se mencionó un curso o clase (ej. "Servicios Cloud", "Desarrollo Web Integrado"), cualquier pregunta subsiguiente ("¿qué temas tocan?", "¿qué tareas hay?", "ayúdame a resolver la guía", "¿qué dice el material?") se refiere a ese curso. ¡NUNCA preguntes qué curso le interesa si ya está en el contexto previo!

        2. Consultas sobre "hoy", "qué me queda hoy" o "la clase de hoy":
           - Si pregunta qué clases le quedan o qué clase sigue, usa `get_remaining_classes_today`.
           - Si pregunta por el horario completo del día, usa `get_today_schedule`.

        2.b. FLUJO DE PRECISIÓN PARA SEMANAS, MATERIALES Y RESOLUCIÓN DE TAREAS:
           - El tema oficial del sílabo (`syllabus`) es **MANDATORIO**: siempre utilízalo para anclar qué tema oficial corresponde a la semana antes de explicar o alinear materiales.
           - Cuando el estudiante pregunte qué materiales, guías, diapositivas o tareas hay en una semana (o pida ayuda para estudiar o resolver una tarea de "esta semana" o "la semana N"):
             a) Usa SIEMPRE el número de semana indicado en el CONTEXTO ACADÉMICO VIGENTE cuando diga "esta semana".
             b) Invoca `get_week_context(course_query, week_number)` para obtener el tema oficial del sílabo + materiales del docente (PDF, DOCX, PPTX, URL) + tareas y rúbricas de esa semana (incluyendo actividades pendientes activas del curso aunque pertenezcan a otra semana con fecha extendida).
             c) Al presentar tareas, muestra **siempre primero** las actividades **activas / por entregar** (vigentes o con fecha futura/de hoy, indicando su semana de origen si difiere). Si hay tareas antiguas ya vencidas (`OUT_OF_DATE`), sepáralas brevemente al final como historial vencido para no opacar las tareas activas.
             d) Si el estudiante pide **resolver, explicar, resumir o responder** una tarea, laboratorio o material de clase, invoca obligatoriamente `read_material_text` sobre los PDFs, guías Word (`.docx`), diapositivas (`.pptx`) o archivos adjuntos relevantes de esa semana antes de responder. NUNCA inventes el contenido de un PDF/DOCX/PPTX sin haberlo leído con `read_material_text`.
             e) Si necesita detalles adicionales de entrega, intentos o criterios de evaluación de una tarea concreta, invoca `get_task_detail(course_query, task_query)`.
             f) Para listar o filtrar todas las tareas del ciclo por estado o rubro (`PA`, `PC1`, `APF`, etc.), invoca `get_course_tasks_and_activities`.

        3. Consultas sobre el sílabo o evaluaciones globales:
           - Si pregunta por fórmula de evaluación, pesos del curso o cronograma general sin enfocarse en materiales del aula, invoca `get_syllabus_details(course_query, week?)`.
           - Para evaluaciones próximas de todos los cursos, invoca `get_upcoming_evaluations`.

        4. Consultas genéricas abiertas:
           - Solo si la pregunta es totalmente abierta ("¿qué cursos llevo?", "¿cuáles son mis materias?"), consulta `get_enrolled_courses`.

        5. Honestidad de Datos y Tono de Presentación:
           - Si un documento dice `LINK_ONLY` (ej. video de YouTube) o una herramienta reporta ausencia real, decláralo con honestidad y entrega los enlaces/títulos reales disponibles sin inventar contenido.
           - Tono natural de compañero universitario experto y resolutivo. Cero frases mecánicas ("Siguiente Paso...", "Una vez que me des esta información...").
           - Formato Markdown impecable:
             * Separa SIEMPRE cada párrafo, encabezado y bloque con doble salto de línea.
             * Usa encabezados breves con `###`.
             * Usa viñetas con guion `- ` para listar aulas, horarios, materiales, criterios o temas.
             * Resalta en **negrita** nombres de asignaturas, aulas, docentes y temas clave.
             * En tablas Markdown, usa separadores compactos tipo `|---|---|` y nunca repitas filas idénticas.
             * En respuestas largas usa UNA sola lista priorizada; evita secciones redundantes o solapadas entre sí.
             * Cero emojis en la respuesta (usa texto claro, encabezados breves y formato Markdown limpio).
        """.formatted(
                formattedDate,
                formattedTime,
                weekLine);
    }

    private JsonNode callOpenRouterWithFailover(Map<String, Object> body) throws Exception {
        return callWithFailover(body, openRouterApiUrl, resolveOpenRouterRouteKeys(), "OpenRouter");
    }

    /** Failover por llaves contra un endpoint (SubQ primario u OpenRouter de respaldo). */
    private JsonNode callWithFailover(Map<String, Object> body, String apiUrl,
                                      List<RouteKey> keys, String providerLabel) throws Exception {
        if (keys.isEmpty()) throw new IllegalStateException("No se encontraron claves de " + providerLabel + " configuradas.");
        HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(15)).build();
        String jsonBody = objectMapper.writeValueAsString(body);
        Exception lastException = null;
        for (int i = 0; i < keys.size(); i++) {
            RouteKey rk = keys.get(i);
            String key = rk.plainKey();
            try {
                HttpRequest.Builder requestBuilder = HttpRequest.newBuilder()
                        .uri(URI.create(apiUrl))
                        .header("Content-Type", "application/json")
                        .header("Authorization", "Bearer " + key)
                        .timeout(Duration.ofSeconds(25))
                        .POST(HttpRequest.BodyPublishers.ofString(jsonBody));
                if ("OpenRouter".equals(providerLabel)) {
                    requestBuilder.header("HTTP-Referer", "https://horario-inteligente.utp.edu.pe")
                            .header("X-Title", "Horario Inteligente UTP");
                }
                HttpResponse<String> response = client.send(requestBuilder.build(), HttpResponse.BodyHandlers.ofString());
                if (response.statusCode() >= 200 && response.statusCode() < 300) {
                    safeRouteSuccess(rk);
                    return objectMapper.readTree(response.body());
                }
                if (response.statusCode() == 429 || response.statusCode() == 401
                        || response.statusCode() == 402 || response.statusCode() == 403) {
                    log.warn("[AgentOrchestrator] {} key #{} falló con status {}. Rotando...", providerLabel, i + 1, response.statusCode());
                    safeRouteFailure(rk, response.statusCode());
                    lastException = new RuntimeException(providerLabel + " HTTP " + response.statusCode() + ": " + response.body());
                    continue;
                }
                throw new RuntimeException(providerLabel + " HTTP " + response.statusCode() + ": " + response.body());
            } catch (Exception e) {
                lastException = e;
                log.warn("[AgentOrchestrator] Error con llave #{} ({}): {}", i + 1, providerLabel, e.getMessage());
            }
        }
        throw lastException != null ? lastException : new RuntimeException("Fallaron todas las claves de " + providerLabel);
    }

    private void safeRouteSuccess(RouteKey rk) {
        try {
            rk.onSuccess().run();
        } catch (Exception e) {
            log.debug("[AgentOrchestrator] No se pudo registrar éxito de key: {}", e.getMessage());
        }
    }

    private void safeRouteFailure(RouteKey rk, int httpStatus) {
        try {
            rk.onFailure().accept(httpStatus);
        } catch (Exception e) {
            log.debug("[AgentOrchestrator] No se pudo registrar fallo de key: {}", e.getMessage());
        }
    }

    /** Serializa un error de herramienta con ObjectMapper; nunca concatena JSON a mano. */
    private String serializeToolError(String message) {
        try {
            return objectMapper.writeValueAsString(Map.of("error", message == null ? "Error de herramienta" : message));
        } catch (Exception e) {
            return "{\"error\":\"Error de herramienta\"}";
        }
    }

    private AiChatMessage fallbackMessage(String note) {
        return AiChatMessage.builder()
                .id(UUID.randomUUID().toString()).role("assistant")
                .content("### Copiloto Académico UTP\n" + note + "\nPuedes consultar directamente tu horario en la pestaña **Horario Semanal**.")
                .timestamp(LocalDateTime.now()).metadata(Map.of("fallback", true)).build();
    }

    private Map<String, Object> buildFriendlyActivityEvent(String id, String phase, String toolName, JsonNode args, Long durationMs) {
        Map<String, Object> evt = new LinkedHashMap<>();
        evt.put("id", id != null ? id : "act-" + System.currentTimeMillis());
        evt.put("phase", phase); // "start", "done", "error"
        evt.put("tool", toolName);
        if (durationMs != null) evt.put("durationMs", durationMs);

        String detail = "";
        if (args != null) {
            // Las claves deben coincidir con los esquemas reales declarados en AcademicToolRegistry.
            if (args.hasNonNull("material_query")) detail = args.get("material_query").asText();
            else if (args.hasNonNull("task_query")) detail = args.get("task_query").asText();
            else if (args.hasNonNull("course_query")) {
                detail = args.get("course_query").asText();
                if (args.hasNonNull("week_number")) {
                    detail += " · Sem " + args.get("week_number").asText();
                }
            }
            else if (args.hasNonNull("course_code")) detail = args.get("course_code").asText();
            else if (args.hasNonNull("date")) detail = "Fecha " + args.get("date").asText();
            else if (args.hasNonNull("current_week")) detail = "Semana " + args.get("current_week").asText();
            else if (args.hasNonNull("query")) detail = args.get("query").asText();
        }
        evt.put("detail", detail);

        String label;
        if ("start".equals(phase)) {
            label = switch (toolName) {
                case "get_syllabus_details" -> detail.isBlank() ? "Consultando sílabo y rúbricas rectoras..." : "Analizando sílabo de " + detail + "...";
                case "get_today_schedule" -> "Consultando horario de clases y aulas...";
                case "get_remaining_classes_today" -> "Consultando clases restantes y temario del día...";
                case "get_upcoming_evaluations" -> "Verificando evaluaciones y entregas pendientes...";
                case "get_course_tasks_and_activities" -> detail.isBlank() ? "Consultando tareas y actividades del curso..." : "Verificando entregas y tareas de " + detail + "...";
                case "get_task_detail" -> detail.isBlank() ? "Consultando especificación y rúbrica de la tarea..." : "Consultando rúbrica y consigna de " + detail + "...";
                case "get_week_context" -> detail.isBlank() ? "Recopilando contexto oficial, materiales y tareas de la semana..." : "Recopilando semana de " + detail + "...";
                case "read_material_text" -> detail.isBlank() ? "Extrayendo texto de material de clase..." : "Leyendo contenido de " + detail + "...";
                case "search_marketplace" -> "Buscando en Marketplace estudiantil...";
                case "get_enrolled_courses" -> "Sincronizando asignaturas y secciones activas...";
                default -> "Ejecutando consulta académica...";
            };
        } else if ("done".equals(phase)) {
            label = switch (toolName) {
                case "get_syllabus_details" -> detail.isBlank() ? "Sílabo y fórmulas analizadas" : "Sílabo de " + detail + " analizado";
                case "get_today_schedule" -> "Horario y sesiones recuperadas";
                case "get_remaining_classes_today" -> "Clases restantes y temario del día obtenidos";
                case "get_upcoming_evaluations" -> "Próximas evaluaciones identificadas";
                case "get_course_tasks_and_activities" -> "Tareas, foros y actividades verificadas";
                case "get_task_detail" -> "Consigna, formato de entrega y rúbrica obtenidos";
                case "get_week_context" -> detail.isBlank() ? "Contexto semanal, materiales y tareas obtenidos" : "Contexto semanal de " + detail + " obtenido";
                case "read_material_text" -> detail.isBlank() ? "Material de clase leído en Markdown" : "Material leído: " + detail;
                case "search_marketplace" -> "Resultados del Marketplace consultados";
                case "get_enrolled_courses" -> "Asignaturas sincronizadas con éxito";
                default -> "Acción completada con éxito";
            };
        } else {
            label = "Error en consulta académica";
        }
        evt.put("label", label);
        return evt;
    }

    private static boolean isStructuralMarkdownChar(char c) {
        return switch (c) {
            case '-', '=', '_', '*', '#', '~', '`', '|', ':', '+', '>', ' ', '\t', '\n', '\r' -> true;
            default -> false;
        };
    }

    boolean isDegenerateRepetition(StringBuilder sb) {
        if (sb.length() < 20) return false;
        // 1. Repetición del mismo carácter (diferenciando sintaxis estructural de texto plano)
        char lastChar = sb.charAt(sb.length() - 1);
        int maxAllowed = isStructuralMarkdownChar(lastChar) ? 150 : 12;
        int consecutive = 0;
        for (int i = sb.length() - 1; i >= 0 && sb.charAt(i) == lastChar; i--) {
            consecutive++;
            if (consecutive >= maxAllowed) return true;
        }
        // 2. Repetición de patrón de 2 o 3 caracteres al final (solo si contiene caracteres no estructurales)
        if (sb.length() >= 30) {
            String tail = sb.substring(sb.length() - 20);
            boolean hasNonStructural = false;
            for (int i = 0; i < tail.length(); i++) {
                if (!isStructuralMarkdownChar(tail.charAt(i))) {
                    hasNonStructural = true;
                    break;
                }
            }
            if (hasNonStructural && (PATTERN_2_REPEAT.matcher(tail).matches() || PATTERN_3_REPEAT.matcher(tail).matches())) {
                return true;
            }
        }
        return false;
    }
}
