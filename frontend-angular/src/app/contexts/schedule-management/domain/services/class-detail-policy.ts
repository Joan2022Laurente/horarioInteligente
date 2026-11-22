import { ChatMessage, UTPEvent } from '@domain/models/utp.model';
import { CourseCode, SectionId } from '../../../../kernel/index';
import { ClassDetailVm, SyllabusFacts } from '../entities/class-detail.entity';
import { DAYS_OF_WEEK, parseEventTitle } from '../../infrastructure/acl/pao-event-parser';
import { formatTime, parseDate } from '../../infrastructure/acl/graphql-time-parser';

/** Política pura de detalle de clase. Sin datos prefabricados. */
export function deriveClassDetail(event: UTPEvent | null, weekNumber: number, isOpen: boolean): ClassDetailVm {
  const metadata = event?.metadata;
  const parsed = event ? parseEventTitle(event.title) : null;
  const classroom = metadata?.classroom?.trim() ? metadata.classroom : '';
  const aula = classroom ? (classroom.startsWith('Aula') ? classroom : `Aula ${classroom}`) : '';
  const floor = metadata?.floor || '';
  const numericFloor = parseInt(floor.replace(/\D/g, ''), 10);
  const date = event?.startAt ? parseDate(event.startAt) : null;
  const courseCodeResult = CourseCode.tryCreate(metadata?.courseId || parsed?.cleanTitle);
  const sectionCodeResult = SectionId.tryCreate(parsed?.sectionCode || metadata?.sectionCode);

  return {
    isOpen,
    cleanTitle: parsed?.cleanTitle || event?.title || '',
    courseCode: courseCodeResult.ok ? courseCodeResult.value : null,
    sectionCode: sectionCodeResult.ok ? sectionCodeResult.value : null,
    week: parsed?.weekInTitle || weekNumber || 0,
    isPresencial: event?.modality === 'P',
    isRemoteZoom: event?.modality === 'R',
    dayName: date && !isNaN(date.getTime()) ? DAYS_OF_WEEK[date.getDay()] : '',
    startTime: event?.startAt ? formatTime(event.startAt) : '',
    finishTime: event?.finishAt ? formatTime(event.finishAt) : '',
    location: {
      aula,
      piso: !isNaN(numericFloor) && numericFloor > 0 ? String(numericFloor) : floor,
      pabellon: metadata?.building || '',
      tipo: metadata?.environmentType || '',
      campus: metadata?.building || '',
    },
    zoomLink: metadata?.zoomLink || null,
  };
}

/** Saludo inicial construido sólo con hechos del sílabo; sin temas inventados. */
export function buildGreeting(detail: ClassDetailVm, facts: SyllabusFacts, eventId: string): ChatMessage {
  const lines: string[] = [
    `¡Hola! Soy tu asistente para **${detail.cleanTitle}**${detail.week > 0 ? ` en la **Semana ${detail.week}**` : ''}.`,
  ];
  if (facts.topic) lines.push(`**Tema del Sílabo:** ${facts.topic}`);
  if (facts.evaluation) {
    lines.push(`**Evaluación Programada:** ${facts.evaluation.type} - ${facts.evaluation.description} (${facts.evaluation.weightPercent}%)`);
  }
  lines.push('¿En qué te ayudo para esta sesión?');

  return {
    id: `init-class-${eventId}`,
    role: 'assistant',
    content: lines.join('\n\n'),
    timestamp: new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }),
    suggestedActions: [
      '¿Qué temas específicos tocan en esta clase?',
      'Dame un resumen de los conceptos clave',
      facts.evaluation ? `¿Cómo prepararme para ${facts.evaluation.type}?` : '¿Qué tareas o prácticas vienen?',
      '¿Qué ejercicios o preguntas típicas vendrán?',
    ],
  };
}
