import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { AiAssistantService } from '@data/services/ai-assistant.service';
import { getCachedCalendarData, getCachedStudentProfile, getAllCachedSyllabi } from '@data/syllabus/client-storage';
import { StudentCode } from '../../../../kernel/index';
import { AiGatewayPort, AiHistoryTurn, AiReply, AiStreamEvent } from '../../domain/ports/ai-gateway.port';

/** Adaptador sobre AiAssistantService con contexto real del estudiante y streaming SSE. */
@Injectable()
export class HttpAiGateway implements AiGatewayPort {
  private readonly ai = inject(AiAssistantService);

  send(prompt: string, code: StudentCode): Observable<AiReply> {
    const profile = getCachedStudentProfile();
    const calendar = getCachedCalendarData(code.value);
    const syllabi = getAllCachedSyllabi();

    return this.ai.sendMessage(prompt, code.value, profile, calendar, syllabi).pipe(
      map((response): AiReply => ({
        content: response.data?.content || '',
        suggestions: response.data?.suggestions || response.data?.suggestedActions || [],
        error: response.success ? null : response.error || response.message || 'La pasarela IA no devolvió respuesta.',
      })),
    );
  }

  stream(prompt: string, history: readonly AiHistoryTurn[], model?: string): Observable<AiStreamEvent> {
    return new Observable<AiStreamEvent>((subscriber) => {
      let aborted = false;
      this.ai
        .streamChat(
          prompt,
          (delta) => {
            if (!aborted) subscriber.next({ type: 'delta', delta });
          },
          () => {
            // los eventos estructurados se consumen en onActivity
          },
          undefined,
          history.map((h) => ({ role: h.role, content: h.content })),
          (activity) => {
            if (!aborted) subscriber.next({ type: 'activity', activity });
          },
          model,
        )
        .then(() => {
          if (!aborted) {
            subscriber.next({ type: 'done' });
            subscriber.complete();
          }
        })
        .catch((err: unknown) => {
          if (aborted) return;
          if (err instanceof DOMException && err.name === 'AbortError') {
            subscriber.complete();
            return;
          }
          subscriber.error(err);
        });

      return () => {
        aborted = true;
        this.ai.abortStream();
      };
    });
  }

  abortStream(): void {
    this.ai.abortStream();
  }

  rateFeedback(rating: 'UP' | 'DOWN', messageId?: string, context?: string): Observable<void> {
    return this.ai.rateChatFeedback(rating, messageId, context).pipe(map(() => undefined));
  }

  quota(code: StudentCode): Observable<number | null> {
    return this.ai.fetchQuota(code.value).pipe(
      map((response) => response.success && response.data ? response.data.remaining : null),
    );
  }
}

