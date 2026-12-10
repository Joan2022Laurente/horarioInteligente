import { Observable } from 'rxjs';
import { AgentActivity } from '@domain/models/utp.model';
import { StudentCode } from '../../../../kernel/index';

export interface AiReply {
  readonly content: string;
  readonly suggestions: readonly string[];
  readonly error: string | null;
}

export interface AiStreamEvent {
  readonly type: 'delta' | 'activity' | 'done';
  readonly delta?: string;
  readonly activity?: AgentActivity;
}

export interface AiHistoryTurn {
  readonly role: 'user' | 'assistant';
  readonly content: string;
}

/** Pasarela IA. Exige identidad real; rechaza cualquier usuario anónimo. */
export interface AiGatewayPort {
  send(prompt: string, code: StudentCode): Observable<AiReply>;
  stream(prompt: string, history: readonly AiHistoryTurn[], model?: string): Observable<AiStreamEvent>;
  abortStream(): void;
  quota(code: StudentCode): Observable<number | null>;
  rateFeedback(rating: 'UP' | 'DOWN', messageId?: string, context?: string): Observable<void>;
}
