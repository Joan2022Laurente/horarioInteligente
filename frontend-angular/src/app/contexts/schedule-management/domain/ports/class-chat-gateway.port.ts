import { Observable } from 'rxjs';
import { ClassChatResponse, ClassDetailVm } from '../entities/class-detail.entity';

/** Pasarela del copiloto. El adaptante reúne identidad, horario y sílabos reales. */
export interface ClassChatGateway {
  send(prompt: string, detail: ClassDetailVm): Observable<ClassChatResponse>;
}
