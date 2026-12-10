import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { ChatMessage, DailyQuotaStatus, AiChatRequest, AgentActivity } from '@domain/models/ai.model';
import { ApiResponse } from '@domain/models/utp.model';
import { getCachedStudentProfile } from '@data/syllabus/client-storage';
import { environment } from '@env/environment';

@Injectable({
  providedIn: 'root',
})
export class AiAssistantService {
  private get baseUrl(): string {
    if (typeof window !== 'undefined' && !window.location.hostname.includes('localhost') && !window.location.hostname.includes('127.0.0.1')) {
      return '/api/v1/ai';
    }
    return `${environment.businessApiUrl}/ai`;
  }

  private isThinkingSignal = signal<boolean>(false);
  private quotaSignal = signal<DailyQuotaStatus | null>(null);

  readonly isThinking = this.isThinkingSignal.asReadonly();
  readonly quota = this.quotaSignal.asReadonly();

  private streamAbortController: AbortController | null = null;

  /** Cancela la lectura SSE activa al cerrar el modal o destruir el componente. */
  abortStream(): void {
    this.streamAbortController?.abort();
    this.streamAbortController = null;
  }

  constructor(private http: HttpClient) {}

  sendMessage(
    userPrompt: string,
    userId: string,
    studentProfile?: unknown,
    calendarData?: unknown,
    syllabiData?: unknown,
    liveContext?: unknown
  ): Observable<ApiResponse<ChatMessage>> {
    this.isThinkingSignal.set(true);

    const payload: AiChatRequest = {
      message: userPrompt,
      userId,
      studentProfile,
      calendarData,
      syllabiData,
      liveContext,
      schedule: calendarData,
      syllabi: syllabiData,
    };

    return this.http.post<ApiResponse<ChatMessage>>(`${this.baseUrl}/chat`, payload).pipe(
      tap({
        next: () => this.isThinkingSignal.set(false),
        error: () => this.isThinkingSignal.set(false),
      })
    );
  }

  /** Registra valoración útil/no útil de una respuesta (telemetría CHAT_FEEDBACK). */
  rateChatFeedback(rating: 'UP' | 'DOWN', messageId?: string, context?: string): Observable<ApiResponse<unknown>> {
    const root = this.baseUrl.endsWith('/ai') ? this.baseUrl.slice(0, -3) : this.baseUrl;
    const profile = getCachedStudentProfile();
    const token = profile?.token;
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
    }
    return this.http.post<ApiResponse<unknown>>(`${root}/chat/feedback`, { rating, messageId, context }, { headers });
  }

  fetchQuota(userId: string): Observable<ApiResponse<DailyQuotaStatus>> {
    return this.http.get<ApiResponse<DailyQuotaStatus>>(`${this.baseUrl}/quota?userId=${userId}`).pipe(
      tap((res) => {
        if (res.success && res.data) {
          this.quotaSignal.set(res.data);
        }
      })
    );
  }

  /**
   * Consumo en tiempo real vía Server-Sent Events (SSE).
   * Decodifica 'event: tool' y 'event: delta' palabra por palabra.
   */
  async streamChat(
    message: string,
    onDelta: (word: string) => void,
    onTool: (toolName: string) => void,
    onToolResult?: (toolResult: unknown) => void,
    history?: { role: string; content: string }[],
    onActivity?: (activity: AgentActivity) => void,
    model?: string
  ): Promise<void> {
    this.isThinkingSignal.set(true);
    const abortController = new AbortController();
    this.streamAbortController = abortController;
    try {
      const profile = getCachedStudentProfile();
      let studentCode = (profile?.studentCode || profile?.username || '').trim().toUpperCase();
      let token = profile?.token || profile?.accessToken || '';

      if (!studentCode) {
        studentCode = (localStorage.getItem('utp_current_student_code') || '').trim().toUpperCase();
      }
      if (!studentCode || !token) {
        try {
          const rawAuth = localStorage.getItem('utp_auth_profile');
          if (rawAuth) {
            const authProfile = JSON.parse(rawAuth);
            if (!studentCode) studentCode = (authProfile?.studentCode || authProfile?.username || '').trim().toUpperCase();
            if (!token) token = authProfile?.token || authProfile?.accessToken || '';
          }
        } catch {
          // ignore
        }
      }

      const queryParam = studentCode ? `?studentId=${encodeURIComponent(studentCode)}` : '';
      const url = `${this.baseUrl}/chat/stream${queryParam}`;
      console.log("[AiChat] 🚀 Iniciando solicitud de streaming a:", url, "para estudiante:", studentCode);

      const headers: Record<string, string> = {
        'Accept': 'text/event-stream',
        'Content-Type': 'application/json'
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const bodyPayload: Record<string, unknown> = {
        message,
        studentCode,
        token,
        history: history || []
      };
      if (model && model.trim()) {
        bodyPayload['model'] = model.trim();
      }
      const body = JSON.stringify(bodyPayload);

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body,
        signal: abortController.signal,
      });

      console.log("[AiChat] 📥 Respuesta recibida. Status:", response.status, response.statusText);
      if (!response.ok || !response.body) {
        const errorText = await response.text().catch(() => "");
        console.error("[AiChat] ❌ Error en respuesta del servidor:", response.status, errorText);
        throw new Error(`Error en el servidor (${response.status}): ${errorText || response.statusText}`);
      }

      console.log("[AiChat] 🔄 Abriendo lector de flujo (reader)...");
      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        let currentEvent = 'message';
        for (const line of lines) {
          if (!line.trim()) {
            currentEvent = 'message';
            continue;
          }

          if (line.startsWith('data:')) {
            console.log('[AiChat] 📩 Evento SSE recibido:', line);
          }

          if (line.startsWith('event:')) {
            currentEvent = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            let data = line.slice(5);
            if (data.startsWith(' ')) {
              data = data.slice(1);
            }

            if (data.trim() === '[DONE]') {
              console.log("[AiChat] 🏁 Evento [DONE] recibido del servidor.");
              return;
            }

            if (currentEvent === 'model') {
              try {
                const parsed = JSON.parse(data);
                console.log('[AiChat] 🤖 Modelo que respondió:', parsed.model);
              } catch (e) {
                console.warn('[AiChat] No se pudo leer el modelo efectivo:', e);
              }
            } else if (currentEvent === 'activity') {
              try {
                const act = JSON.parse(data) as AgentActivity;
                console.log('[AiChat] ⚡ Actividad en tiempo real:', act);
                if (onActivity) onActivity(act);
                if (act.tool && onTool && !act.tool.startsWith('{')) {
                  onTool(act.tool);
                }
              } catch (e) {
                console.warn('[AiChat] Error decodificando activity:', e);
              }
            } else if (currentEvent === 'tool') {
              let toolName = data.trim();
              let toolArgs: Record<string, any> = {};
              try {
                const parsed = JSON.parse(data);
                if (parsed && typeof parsed === 'object') {
                  if (parsed.phase && onActivity) {
                    onActivity(parsed as AgentActivity);
                  }
                  toolName = parsed.tool || parsed.name || toolName;
                  toolArgs = parsed.args || {};
                }
              } catch {
                // Nombre en texto plano
              }
              console.log('[AiChat] 🛠️ Herramienta detectada:', toolName, 'Parámetros:', toolArgs);
              if (toolName && !toolName.startsWith('{')) {
                onTool(toolName);
              }
            } else if (currentEvent === 'tool_result') {
              let toolResult: any = data;
              try {
                toolResult = JSON.parse(data);
              } catch {
                // Formato texto plano
              }
              console.log('[AiChat] 📋 Resultado de herramienta:', toolResult);
              if (onToolResult) {
                onToolResult(toolResult);
              }
            } else if (currentEvent === 'delta') {
              let textDelta = data;
              try {
                const parsed = JSON.parse(data);
                if (parsed && typeof parsed.delta === 'string') {
                  textDelta = parsed.delta;
                } else if (parsed && typeof parsed.text === 'string') {
                  textDelta = parsed.text;
                }
              } catch {
                // Retrocompatibilidad con texto plano
              }
              onDelta(textDelta);
            }
          }
        }
      }
    } catch (error) {
      console.error("[AiChat] 🚨 Excepción durante el streaming:", error);
      throw error;
    } finally {
      if (this.streamAbortController === abortController) {
        this.streamAbortController = null;
      }
      this.isThinkingSignal.set(false);
      console.log("[AiChat] 🏁 Flujo de streaming finalizado.");
    }
  }
}

