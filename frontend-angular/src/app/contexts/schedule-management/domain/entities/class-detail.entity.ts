import { ChatMessage } from '@domain/models/utp.model';
import { CourseCode, SectionId } from '../../../../kernel/index';

export interface ClassDetailVm {
  readonly isOpen: boolean;
  readonly cleanTitle: string;
  readonly courseCode: CourseCode | null;
  readonly sectionCode: SectionId | null;
  /** 0 = semana aún no conocida: nunca se muestra una semana inventada. */
  readonly week: number;
  readonly isPresencial: boolean;
  readonly isRemoteZoom: boolean;
  readonly dayName: string;
  readonly startTime: string;
  readonly finishTime: string;
  readonly location: {
    readonly aula: string;
    readonly piso: string;
    readonly pabellon: string;
    readonly tipo: string;
    readonly campus: string;
  };
  readonly zoomLink: string | null;
}

export interface SyllabusFacts {
  readonly topic: string | null;
  readonly evaluation: { readonly type: string; readonly description: string; readonly weightPercent: number } | null;
}

export interface ClassChatResponse {
  readonly success: boolean;
  readonly content: string;
  readonly suggestions: readonly string[];
  readonly error: string | null;
}

export interface ChatState {
  readonly messages: readonly ChatMessage[];
  readonly isLoading: boolean;
  readonly isExpanded: boolean;
}
