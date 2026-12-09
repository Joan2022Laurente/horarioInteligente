package com.utp.horario.infrastructure.external;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.utp.horario.application.service.SubQKeyPoolService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLParameters;
import java.io.IOException;
import java.net.Authenticator;
import java.net.CookieHandler;
import java.net.ProxySelector;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpHeaders;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Queue;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Flow;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Contrato del cliente SubQ (Savant) contra su Chat Completions documentado:
 * sin temperature, con reasoning_effort, parseando solo content y rotando keys.
 */
class SubQChatClientTest {

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private static SubQChatClient clientWithKeys(StubHttpClient http, List<SubQKeyPoolService.ResolvedKey> keys) {
        SubQChatClient client = new SubQChatClient(MAPPER, http) {
            @Override
            public List<SubQKeyPoolService.ResolvedKey> availableKeys() {
                return keys;
            }
        };
        ReflectionTestUtils.setField(client, "apiUrl", "https://api.subq.ai/v1/chat/completions");
        ReflectionTestUtils.setField(client, "model", "subq-savant-1.4");
        ReflectionTestUtils.setField(client, "reasoningEffort", "low");
        ReflectionTestUtils.setField(client, "enabled", true);
        return client;
    }

    private static List<Map<String, Object>> messages() {
        return List.of(Map.of("role", "user", "content", "Hola"));
    }

    @Test
    @DisplayName("buildPayload: Savant sin temperature ni topes bajos, con reasoning_effort y tools anidadas")
    void payloadMatchesSavantContract() {
        SubQChatClient client = clientWithKeys(new StubHttpClient(), List.of());
        Object tools = List.of(Map.of("type", "function",
                "function", Map.of("name", "get_today_schedule", "description", "Horario de hoy",
                        "parameters", Map.of("type", "object", "properties", Map.of()))));

        Map<String, Object> payload = client.buildPayload(messages(), tools, false);

        assertEquals("subq-savant-1.4", payload.get("model"));
        assertEquals("low", payload.get("reasoning_effort"));
        assertFalse(payload.containsKey("temperature"), "SubQ rechaza temperature != 1 con 400");
        assertFalse(payload.containsKey("max_tokens"), "topei bajo puede dejar la respuesta solo en razonamiento");
        assertFalse(payload.containsKey("repetition_penalty"));
        assertFalse(payload.containsKey("session_id"));
        assertEquals(tools, payload.get("tools"));
        assertEquals("auto", payload.get("tool_choice"));
    }

    @Test
    @DisplayName("complete devuelve content ignorando el campo reasoning de la respuesta")
    void completeReturnsContentIgnoringReasoning() throws Exception {
        StubHttpClient http = new StubHttpClient();
        http.enqueue(200, """
                {"id":"chatcmpl-1","object":"chat.completion","created":1,"model":"subq-savant-1.4",
                 "choices":[{"index":0,"message":{"role":"assistant","reasoning":"razonando en secreto",
                 "content":"Hola, estudiante."},"finish_reason":"stop"}],
                 "usage":{"prompt_tokens":10,"completion_tokens":20,"total_tokens":30}}
                """);
        SubQChatClient client = clientWithKeys(http,
                List.of(new SubQKeyPoolService.ResolvedKey("k1", "sk-subq-one", true)));

        var root = client.complete(client.buildPayload(messages(), null, false));

        assertEquals("Hola, estudiante.", root.at("/choices/0/message/content").asText());
        assertEquals("Bearer sk-subq-one", http.capturedAuthHeaders.get(0));
    }

    @Test
    @DisplayName("complete rota a la siguiente key ante 429")
    void completeRotatesKeyOn429() throws Exception {
        StubHttpClient http = new StubHttpClient();
        http.enqueue(429, "{\"error\":{\"message\":\"Requests per minute limit exceeded\",\"code\":\"rate_limit_exceeded\"}}");
        http.enqueue(200, """
                {"choices":[{"message":{"role":"assistant","content":"Segunda llave."},"finish_reason":"stop"}]}
                """);
        SubQChatClient client = clientWithKeys(http, List.of(
                new SubQKeyPoolService.ResolvedKey("k1", "sk-subq-one", true),
                new SubQKeyPoolService.ResolvedKey("k2", "sk-subq-two", true)));

        var root = client.complete(client.buildPayload(messages(), null, false));

        assertEquals("Segunda llave.", root.at("/choices/0/message/content").asText());
        assertEquals(2, http.capturedAuthHeaders.size());
        assertEquals("Bearer sk-subq-two", http.capturedAuthHeaders.get(1));
    }

    @Test
    @DisplayName("complete falla declarado cuando ninguna key responde utilizable")
    void completeThrowsWhenAllKeysFail() {
        StubHttpClient http = new StubHttpClient();
        http.enqueue(500, "{\"error\":{\"message\":\"backend\"}}");
        SubQChatClient client = clientWithKeys(http,
                List.of(new SubQKeyPoolService.ResolvedKey("k1", "sk-subq-one", true)));

        assertThrows(IllegalStateException.class,
                () -> client.complete(client.buildPayload(messages(), null, false)));
    }

    @Test
    @DisplayName("sin keys disponibles no está disponible (el copiloto cae a OpenRouter)")
    void unavailableWithoutKeys() {
        SubQChatClient client = clientWithKeys(new StubHttpClient(), List.of());
        assertFalse(client.isAvailable());
    }

    /** HttpClient stub con respuestas en cola y captura de cabeceras/cuerpos enviados. */
    private static final class StubHttpClient extends HttpClient {
        private record StubResponse(int status, String body) {}

        private final Queue<StubResponse> responses = new ArrayDeque<>();
        final List<String> capturedAuthHeaders = new ArrayList<>();
        final List<String> capturedBodies = new ArrayList<>();

        void enqueue(int status, String body) {
            responses.add(new StubResponse(status, body));
        }

        @Override
        public <T> HttpResponse<T> send(HttpRequest request, HttpResponse.BodyHandler<T> handler)
                throws IOException, InterruptedException {
            capturedAuthHeaders.add(request.headers().firstValue("Authorization").orElse(""));
            capturedBodies.add(readBody(request));
            StubResponse stub = responses.remove();
            @SuppressWarnings("unchecked")
            T body = (T) stub.body();
            return new StubHttpResponse(request, stub.status(), body);
        }

        private static String readBody(HttpRequest request) throws InterruptedException {
            StringBuilder sb = new StringBuilder();
            CountDownLatch latch = new CountDownLatch(1);
            request.bodyPublisher().ifPresent(publisher -> publisher.subscribe(new Flow.Subscriber<ByteBuffer>() {
                @Override public void onSubscribe(Flow.Subscription s) { s.request(Long.MAX_VALUE); }
                @Override public void onNext(ByteBuffer item) {
                    byte[] bytes = new byte[item.remaining()];
                    item.get(bytes);
                    sb.append(StandardCharsets.UTF_8.decode(ByteBuffer.wrap(bytes)));
                }
                @Override public void onError(Throwable t) { latch.countDown(); }
                @Override public void onComplete() { latch.countDown(); }
            }));
            latch.await(5, TimeUnit.SECONDS);
            return sb.toString();
        }

        @Override public <T> CompletableFuture<HttpResponse<T>> sendAsync(HttpRequest request, HttpResponse.BodyHandler<T> handler) {
            throw new UnsupportedOperationException();
        }

        @Override public <T> CompletableFuture<HttpResponse<T>> sendAsync(HttpRequest request, HttpResponse.BodyHandler<T> handler, HttpResponse.PushPromiseHandler<T> handler2) {
            throw new UnsupportedOperationException();
        }

        @Override public Optional<CookieHandler> cookieHandler() { return Optional.empty(); }
        @Override public Optional<Duration> connectTimeout() { return Optional.of(Duration.ofSeconds(5)); }
        @Override public Redirect followRedirects() { return Redirect.NORMAL; }
        @Override public Optional<ProxySelector> proxy() { return Optional.empty(); }
        @Override public SSLContext sslContext() { return null; }
        @Override public SSLParameters sslParameters() { return null; }
        @Override public Optional<Authenticator> authenticator() { return Optional.empty(); }
        @Override public Version version() { return Version.HTTP_1_1; }
        @Override public Optional<java.util.concurrent.Executor> executor() { return Optional.empty(); }
    }

    private static final class StubHttpResponse<T> implements HttpResponse<T> {
        private final HttpRequest request;
        private final int status;
        private final T body;

        StubHttpResponse(HttpRequest request, int status, T body) {
            this.request = request;
            this.status = status;
            this.body = body;
        }

        @Override public int statusCode() { return status; }
        @Override public HttpRequest request() { return request; }
        @Override public Optional<HttpResponse<T>> previousResponse() { return Optional.empty(); }
        @Override public HttpHeaders headers() { return HttpHeaders.of(Map.of(), (a, b) -> true); }
        @Override public T body() { return body; }
        @Override public Optional<javax.net.ssl.SSLSession> sslSession() { return Optional.empty(); }
        @Override public URI uri() { return request.uri(); }
        @Override public HttpClient.Version version() { return HttpClient.Version.HTTP_1_1; }
    }
}
