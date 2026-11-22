/**
 * ACL - Formato PAO. Parsea títulos y agrupa eventos del portal institucional.
 * Los DTO del portal se traducen aquí; nunca llegan a domain/ ni a ui/.
 */

export interface ParsedEventInfo {
  cleanTitle: string;
  sectionCode: string;
  weekInTitle?: number;
  dayInTitle?: string;
}

export const DAYS_OF_WEEK = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

export const getDayName = (dayIndex: number): string => DAYS_OF_WEEK[dayIndex] || '';

export function normalizeKey(str: string): string {
  return (str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getCanonicalCourseKey(name: string): string {
  return normalizeKey(name).replace(/-\s*\d{4,6}$/g, '').trim();
}

export function formatCourseName(rawName: string): string {
  if (!rawName) return '';
  const acronyms = new Set([
    'TI', 'TDD', 'API', 'AWS', 'IA', 'UTP', 'JWT', 'JPA', 'SQL', 'REST',
    'VPC', 'EC2', 'S3', 'ALB', 'CI/CD', 'ITIL', 'RSL', 'PICO', 'PRISMA',
    'CMDB', 'SLA', 'IAM', 'IT',
  ]);
  const lowerWords = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'en', 'para', 'por', 'con', 'y', 'e', 'o', 'u', 'a', 'al']);
  const words = rawName.trim().split(/\s+/);
  const formatted = words.map((word, index) => {
    const cleanWord = word.replace(/[^a-záéíóúüñ0-9/]/gi, '').toUpperCase();
    if (acronyms.has(cleanWord)) return word.replace(new RegExp(`\\b${cleanWord}\\b`, 'i'), cleanWord);
    const lower = word.toLowerCase();
    if (index > 0 && lowerWords.has(lower)) return lower;
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  }).join(' ');
  return formatted.replace(/-\s*([a-záéíóúñ])/gi, (_, p1) => `- ${p1.toUpperCase()}`);
}

export function parseEventTitle(rawTitle: string): ParsedEventInfo {
  let cleanTitle = (rawTitle || '').trim();
  let sectionCode = '';
  let weekInTitle: number | undefined;
  let dayInTitle: string | undefined;

  const day = cleanTitle.match(/-\s*(Lunes|Martes|Mi[eé]rcoles|Jueves|Viernes|S[aá]bado|Domingo|Sesi[oó\u00f3\u00e3].*n|Sesi[oó]n)$/i);
  if (day) {
    dayInTitle = day[1].trim();
    cleanTitle = cleanTitle.replace(/-\s*(Lunes|Martes|Mi[eé]rcoles|Jueves|Viernes|S[aá]bado|Domingo|Sesi[oó\u00f3\u00e3].*n|Sesi[oó]n)$/i, '').trim();
  }
  cleanTitle = cleanTitle.replace(/-\s*Sesi[oó\u00f3\u00e3].*$/i, '').trim();
  const week = cleanTitle.match(/\(\s*semana\s*(\d+)\s*\)/i);
  if (week) {
    weekInTitle = parseInt(week[1], 10);
    cleanTitle = cleanTitle.replace(/\(\s*semana\s*\d+\s*\)/i, '').trim();
  }
  const trailing = cleanTitle.match(/-\s*(\d{4,6})$/);
  if (trailing) {
    sectionCode = trailing[1];
    cleanTitle = cleanTitle.replace(/-\s*(\d{4,6})$/, '').trim();
  }
  const section = cleanTitle.match(/\(\s*(?:secci[oó]n\s+)?([a-zA-Z0-9áéíóúÁÉÍÓÚñÑ]+)\s*\)/i);
  if (section) {
    sectionCode = section[1].match(/^\d+$/) ? section[1] : sectionCode;
    cleanTitle = cleanTitle.replace(/\(\s*(?:secci[oó]n\s+)?[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ]+\s*\)/i, '').trim();
  }

  return { cleanTitle: formatCourseName(cleanTitle), sectionCode, weekInTitle, dayInTitle };
}

interface DatedEvent {
  readonly startAt: string;
  readonly finishAt: string;
  readonly isLongLasting?: boolean;
  readonly modality: string;
}

function isRegular<T extends DatedEvent>(event: T): boolean {
  return !event.isLongLasting && event.modality !== 'VT' && !!event.startAt && !!event.finishAt;
}

type DateParser = (value: string) => Date | null;

const toMs = (parse: DateParser, value: string): number => parse(value)?.getTime() ?? 0;

export function getEventsForDay<T extends DatedEvent & { startAt: string }>(
  events: readonly T[],
  targetDate: Date,
  parseDate: DateParser,
): T[] {
  return events
    .filter((event) => {
      if (!isRegular(event)) return false;
      const date = parseDate(event.startAt);
      if (!date) return false;
      return date.getFullYear() === targetDate.getFullYear()
        && date.getMonth() === targetDate.getMonth()
        && date.getDate() === targetDate.getDate();
    })
    .sort((a, b) => toMs(parseDate, a.startAt) - toMs(parseDate, b.startAt));
}

/** Rango inclusivo en el inicio, exclusivo en el fin. Canónico frente a `(Semana N)`. */
export function getEventsByDateRange<T extends DatedEvent>(
  events: readonly T[],
  startMs: number,
  endMs: number,
  parseDate: DateParser,
): T[] {
  return events
    .filter((event) => {
      if (!isRegular(event)) return false;
      const time = toMs(parseDate, event.startAt);
      return time > 0 && time >= startMs && time < endMs;
    })
    .sort((a, b) => toMs(parseDate, a.startAt) - toMs(parseDate, b.startAt));
}

export function getEventsByWeek<T extends DatedEvent>(
  events: readonly T[],
  weekNumber: number,
  parseDate: DateParser,
): T[] {
  return events
    .filter((event) => !event.isLongLasting && parseEventTitle((event as unknown as { title: string }).title).weekInTitle === weekNumber)
    .sort((a, b) => toMs(parseDate, a.startAt) - toMs(parseDate, b.startAt));
}
