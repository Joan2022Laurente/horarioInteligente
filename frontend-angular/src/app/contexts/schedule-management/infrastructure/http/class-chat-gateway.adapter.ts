import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { AiAssistantService } from '@data/services/ai-assistant.service';
import { AuthService } from '@data/services/auth.service';
import { ScheduleService } from '@data/services/schedule.service';
import { getAllCachedSyllabi } from '@data/syllabus/client-storage';
import { ClassChatGateway } from '../../domain/ports/class-chat-gateway.port';
import { ClassChatResponse, ClassDetailVm } from '../../domain/entities/class-detail.entity';

/** Sin userId ficticio: si no hay estudiante autenticado, se reporta el fallo. */
@Injectable()
export class HttpClassChatGateway implements ClassChatGateway {
  private readonly ai = inject(AiAssistantService);
  private readonly auth = inject(AuthService);
  private readonly schedule = inject(ScheduleService);

  send(prompt: string, detail: ClassDetailVm): Observable<ClassChatResponse> {
    const student = this.auth.currentStudent();
    const userId = student?.studentCode || student?.username || student?.email || student?.userId || '';
    if (!userId) {
      return new Observable<ClassChatResponse>((subscriber) => {
        subscriber.next({ success: false, content: '', suggestions: [], error: 'No hay una sesión de estudiante activa.' });
        subscriber.complete();
      });
    }
    const enriched = detail.week > 0
      ? `Para el curso "${detail.cleanTitle}" en la Semana ${detail.week}: ${prompt}`
      : `Para el curso "${detail.cleanTitle}": ${prompt}`;

    return this.ai.sendMessage(enriched, userId, student, this.schedule.currentSchedule(), getAllCachedSyllabi()).pipe(
      map((response): ClassChatResponse => ({
        success: Boolean(response.success && response.data),
        content: response.data?.content ?? '',
        suggestions: response.data?.suggestions || response.data?.suggestedActions || [],
        error: response.error || response.message || null,
      })),
    );
  }
}
