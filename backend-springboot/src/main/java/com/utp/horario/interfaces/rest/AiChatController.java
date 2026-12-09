package com.utp.horario.interfaces.rest;

import com.utp.horario.domain.model.value_objects.AiChatMessage;
import com.utp.horario.domain.model.value_objects.DailyQuotaStatus;
import com.utp.horario.application.service.AiAssistantService;
import com.utp.horario.application.service.DailyQuotaService;
import com.utp.horario.infrastructure.security.CurrentStudent;
import com.utp.horario.interfaces.rest.dto.AiChatRequest;
import com.utp.horario.interfaces.rest.dto.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "07. Copiloto IA & MCP", description = "Chat síncrono y streaming SSE con orquestador OpenRouter")
@Slf4j
@RestController
@RequestMapping({"/ai", "/api/v1/ai"})
@RequiredArgsConstructor
public class AiChatController {

    private final AiAssistantService aiAssistantService;
    private final DailyQuotaService dailyQuotaService;
    private final com.fasterxml.jackson.databind.ObjectMapper objectMapper;
    private final com.utp.horario.application.service.StudentSessionService studentSessionService;
    private final com.utp.horario.application.service.tool.AcademicToolService academicToolService;
    private final com.utp.horario.infrastructure.security.SecurityIdentityResolver securityIdentityResolver;
    private final com.utp.horario.infrastructure.security.CurrentRequestToken currentRequestToken;
    private final com.utp.horario.application.service.AgentOrchestratorServiceImpl agentOrchestrator;

    @PostMapping("/chat")
    public ResponseEntity<ApiResponse<AiChatMessage>> chat(
            @CurrentStudent(required = false) String studentId,
            @RequestBody AiChatRequest request) {
        String candidate = (studentId != null && !studentId.isBlank()) ? studentId : request.getUserId();
        String effectiveStudentCode = academicToolService.resolveEffectiveStudentCode(candidate);

        AiChatMessage response = aiAssistantService.processUserQuery(
                effectiveStudentCode,
                request.getMessage(),
                request.getSchedule(),
                request.getSyllabi(),
                request.getModel(),
                request.getHistory()
        );
        return ResponseEntity.ok(ApiResponse.ok(response));
    }

    @PostMapping(value = "/chat/stream", produces = org.springframework.http.MediaType.TEXT_EVENT_STREAM_VALUE)
    public org.springframework.web.servlet.mvc.method.annotation.ResponseBodyEmitter streamChatPost(
            @CurrentStudent(required = false) String studentId,
            @RequestBody com.utp.horario.interfaces.rest.dto.AiChatStreamRequest request) {
        
        String codeCandidate = studentId;
        String tokenCandidate = null;
        if (codeCandidate == null || codeCandidate.isBlank() || "current-student".equalsIgnoreCase(codeCandidate)) {
            if (request.getToken() != null && !request.getToken().isBlank()) {
                codeCandidate = securityIdentityResolver.extractStudentCodeFromToken(request.getToken());
                tokenCandidate = request.getToken();
            }
        }

        String effectiveStudentCode = academicToolService.resolveEffectiveStudentCode(codeCandidate);

        // Capturar token Bearer real (del cuerpo o header) para propagarlo al hilo SSE asíncrono
        String aiSessionToken = (tokenCandidate != null && !tokenCandidate.isBlank()) ? tokenCandidate : request.getToken();
        if ((aiSessionToken == null || aiSessionToken.isBlank()) && currentRequestToken != null) {
            aiSessionToken = currentRequestToken.bearerToken();
        }
        studentSessionService.registerSessionToken(effectiveStudentCode, aiSessionToken);
        return executeStreamEmitter(effectiveStudentCode, request.getMessage(), request.getModel(), request.getHistory(), aiSessionToken);
    }

    @GetMapping(value = "/chat/stream", produces = org.springframework.http.MediaType.TEXT_EVENT_STREAM_VALUE)
    public org.springframework.web.servlet.mvc.method.annotation.ResponseBodyEmitter streamChatGet(
            @CurrentStudent(required = false) String studentId,
            @org.springframework.web.bind.annotation.RequestParam String message) {
        String effectiveStudentCode = academicToolService.resolveEffectiveStudentCode(studentId);
        String requestToken = currentRequestToken != null ? currentRequestToken.bearerToken() : null;
        return executeStreamEmitter(effectiveStudentCode, message, null, null, requestToken);
    }

    private org.springframework.web.servlet.mvc.method.annotation.ResponseBodyEmitter executeStreamEmitter(
            String effectiveStudentCode,
            String message,
            String model,
            java.util.List<java.util.Map<String, String>> history,
            String bearerToken) {
        var emitter = new org.springframework.web.servlet.mvc.method.annotation.ResponseBodyEmitter(300000L);

        // Modelo efectivo que atenderá la petición: se expone al cliente para que quede
        // registrado en la consola del navegador con que modelo se respondió.
        final String effectiveModel = agentOrchestrator.resolveDisplayModel(model);
        try {
            String modelPayload = objectMapper.writeValueAsString(java.util.Map.of("model", effectiveModel));
            emitter.send("event: model\ndata: " + modelPayload + "\n\n");
        } catch (Exception ex) {
            log.debug("[AiChatController] Evento de modelo no emitido: {}", ex.getMessage());
        }

        emitter.onTimeout(() -> {
            log.warn("[AiChatController] â±ï¸ Timeout en stream SSE");
            emitter.complete();
        });
        emitter.onError(e -> log.info("[AiChatController] â„¹ï¸ ConexiÃ³n SSE cerrada por cliente"));

        java.util.concurrent.CompletableFuture.runAsync(() -> {
            com.utp.horario.infrastructure.security.CurrentRequestToken.setAsyncToken(bearerToken);
            try {
                aiAssistantService.streamProcessUserQuery(
                    effectiveStudentCode,
                    message,
                    model,
                    history,
                    // onToken: emitir cada token conforme llega de OpenRouter
                    token -> {
                        try {
                            String payload = objectMapper.writeValueAsString(java.util.Map.of("delta", token));
                            emitter.send("event: delta\ndata: " + payload + "\n\n");
                        } catch (Exception ex) {
                            log.debug("[AiChatController] Token drop (cliente desconectado): {}", ex.getMessage());
                        }
                    },
                    // onToolEvent: emitir actividad enriquecida y evento tool sanitizado
                    toolEvt -> {
                        try {
                            String payload = objectMapper.writeValueAsString(toolEvt);
                            emitter.send("event: activity\ndata: " + payload + "\n\n");
                            if (toolEvt != null && toolEvt.containsKey("tool")) {
                                String legacyPayload = objectMapper.writeValueAsString(java.util.Map.of("name", toolEvt.get("tool")));
                                emitter.send("event: tool\ndata: " + legacyPayload + "\n\n");
                            }
                        } catch (Exception ex) {
                            log.debug("[AiChatController] Tool event drop: {}", ex.getMessage());
                        }
                    },
                    // onDone
                    () -> {
                        try {
                            emitter.send("event: done\ndata: [DONE]\n\n");
                            emitter.complete();
                        } catch (Exception ex) {
                            log.debug("[AiChatController] Done drop: {}", ex.getMessage());
                        }
                    },
                    // onError
                    err -> {
                        log.error("[AiChatController] Error en stream: {}", err.getMessage(), err);
                        emitter.completeWithError(err);
                    }
                );
            } finally {
                com.utp.horario.infrastructure.security.CurrentRequestToken.clearAsyncToken();
            }
        });

        return emitter;
    }

    @GetMapping("/quota")
    public ResponseEntity<ApiResponse<DailyQuotaStatus>> getQuota(
            @CurrentStudent(required = false) String studentId) {
        String effectiveUserId = (studentId != null && !studentId.isBlank()) ? studentId : "anonymous_user";
        DailyQuotaStatus status = dailyQuotaService.checkQuota(effectiveUserId);
        return ResponseEntity.ok(ApiResponse.ok(status));
    }
}

