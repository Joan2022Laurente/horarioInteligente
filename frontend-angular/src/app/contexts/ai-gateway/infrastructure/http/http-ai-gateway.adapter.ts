import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { AiAssistantService } from '@data/services/ai-assistant.service';
import { getCachedCalendarData, getCachedStudentProfile, getAllCachedSyllabi } from '@data/syllabus/client-storage';
import { StudentCode } from '../../../../kernel/index';
import { AiGatewayPort, AiReply } from '../../domain/ports/ai-gateway.port';

/** Adaptador sobre AiAssistantService con contexto real del estudiante. */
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

  quota(code: StudentCode): Observable<number | null> {
    return this.ai.fetchQuota(code.value).pipe(
      map((response) => response.success && response.data ? response.data.remaining : null),
    );
  }
}

