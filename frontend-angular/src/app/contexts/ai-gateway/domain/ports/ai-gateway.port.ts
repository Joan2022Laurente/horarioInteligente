import { Observable } from 'rxjs';
import { ChatMessage } from '@domain/models/utp.model';
import { StudentCode } from '../../../../kernel/index';

export interface AiReply {
  readonly content: string;
  readonly suggestions: readonly string[];
  readonly error: string | null;
}

/** Pasarela IA. Exige identidad real; rechaza cualquier usuario anónimo. */
export interface AiGatewayPort {
  send(prompt: string, code: StudentCode): Observable<AiReply>;
  quota(code: StudentCode): Observable<number | null>;
}
