import { UTPEvent } from '@domain/models/utp.model';

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function formatUtc(value: string): string | null {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}00Z`;
}

/** Arma un calendario iCalendar (RFC 5545) con las sesiones dadas, en UTC. */
export function buildScheduleIcs(events: readonly UTPEvent[], now: Date = new Date()): string {
  const stamp = formatUtc(now.toISOString()) ?? '';
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Utopik//Horario//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];
  let included = 0;
  for (const event of events) {
    const start = formatUtc(event.startAt);
    const finish = formatUtc(event.finishAt);
    if (!start || !finish) continue;
    const isExam = (event.metadata?.sessionType || '').toUpperCase() === 'EXAM';
    const summary = escapeIcsText(isExam ? `${event.title} (Examen final)` : event.title);
    const locationParts = [event.metadata?.building, event.metadata?.classroom, event.metadata?.floor]
      .filter((part): part is string => Boolean(part && part.trim()));
    const descriptionParts = [
      event.metadata?.teacher ? `Docente: ${event.metadata.teacher}` : null,
      event.metadata?.zoomLink ? `Zoom: ${event.metadata.zoomLink}` : null,
      event.metadata?.classLink ? `Aula virtual: ${event.metadata.classLink}` : null,
    ].filter((part): part is string => Boolean(part));
    lines.push(
      'BEGIN:VEVENT',
      `UID:${event.id.replace(/[^A-Za-z0-9@._-]/g, '-')}@utopik`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${start}`,
      `DTEND:${finish}`,
      `SUMMARY:${summary}`,
    );
    if (locationParts.length > 0) lines.push(`LOCATION:${escapeIcsText(locationParts.join(' · '))}`);
    if (descriptionParts.length > 0) lines.push(`DESCRIPTION:${escapeIcsText(descriptionParts.join('\n'))}`);
    lines.push('END:VEVENT');
    included += 1;
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

/** Descarga el .ics de las sesiones; devuelve cuántas se incluyeron (0 si ninguna fecha era válida). */
export function downloadScheduleIcs(events: readonly UTPEvent[], fileName: string): number {
  const content = buildScheduleIcs(events);
  const included = (content.match(/BEGIN:VEVENT/g) ?? []).length;
  if (included === 0) return 0;
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  return included;
}
