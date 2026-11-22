/** Parser puro de títulos de eventos PAO. Sin dependencias de Angular. */

export interface ParsedEventInfo {
  cleanTitle: string;
  sectionCode: string;
  weekInTitle?: number;
  dayInTitle?: string;
}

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
  return normalizeKey(name)
    .replace(/-\s*\d{4,6}$/g, '')
    .trim();
}

export function formatCourseName(rawName: string): string {
  if (!rawName) return '';
  const text = rawName.trim();
  const acronyms = new Set([
    'TI', 'TDD', 'API', 'AWS', 'IA', 'UTP', 'JWT', 'JPA', 'SQL',
    'REST', 'VPC', 'EC2', 'S3', 'ALB', 'CI/CD', 'ITIL', 'RSL',
    'PICO', 'PRISMA', 'CMDB', 'SLA', 'IAM', 'IT',
  ]);
  const lowerWords = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'en', 'para', 'por', 'con', 'y', 'e', 'o', 'u', 'a', 'al']);
  const words = text.split(/\s+/);
  const formatted = words.map((word, index) => {
    const cleanWord = word.replace(/[^a-záéíóúüñ0-9/]/gi, '').toUpperCase();
    if (acronyms.has(cleanWord)) {
      return word.replace(new RegExp(`\\b${cleanWord}\\b`, 'i'), cleanWord);
    }
    const lowerWord = word.toLowerCase();
    if (index > 0 && lowerWords.has(lowerWord)) return lowerWord;
    return lowerWord.charAt(0).toUpperCase() + lowerWord.slice(1);
  }).join(' ');
  return formatted.replace(/-\s*([a-záéíóúñ])/gi, (_, p1) => `- ${p1.toUpperCase()}`);
}

export function parseEventTitle(rawTitle: string): ParsedEventInfo {
  let cleanTitle = (rawTitle || '').trim();
  let sectionCode = '';
  let weekInTitle: number | undefined;
  let dayInTitle: string | undefined;

  const dayMatch = cleanTitle.match(/-\s*(Lunes|Martes|Mi[eé]rcoles|Jueves|Viernes|S[aá]bado|Domingo|Sesi[oó\u00f3\u00e3].*n|Sesi[oó]n)$/i);
  if (dayMatch) {
    dayInTitle = dayMatch[1].trim();
    cleanTitle = cleanTitle.replace(/-\s*(Lunes|Martes|Mi[eé]rcoles|Jueves|Viernes|S[aá]bado|Domingo|Sesi[oó\u00f3\u00e3].*n|Sesi[oó]n)$/i, '').trim();
  }
  cleanTitle = cleanTitle.replace(/-\s*Sesi[oó\u00f3\u00e3].*$/i, '').trim();

  const weekMatch = cleanTitle.match(/\(\s*semana\s*(\d+)\s*\)/i);
  if (weekMatch) {
    weekInTitle = parseInt(weekMatch[1], 10);
    cleanTitle = cleanTitle.replace(/\(\s*semana\s*\d+\s*\)/i, '').trim();
  }

  const trailingSectionMatch = cleanTitle.match(/-\s*(\d{4,6})$/);
  if (trailingSectionMatch) {
    sectionCode = trailingSectionMatch[1];
    cleanTitle = cleanTitle.replace(/-\s*(\d{4,6})$/, '').trim();
  }

  const sectionMatch = cleanTitle.match(/\(\s*(?:secci[oó]n\s+)?([a-zA-Z0-9áéíóúÁÉÍÓÚñÑ]+)\s*\)/i);
  if (sectionMatch) {
    sectionCode = sectionMatch[1].match(/^\d+$/) ? sectionMatch[1] : sectionCode;
    cleanTitle = cleanTitle.replace(/\(\s*(?:secci[oó]n\s+)?[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ]+\s*\)/i, '').trim();
  }

  return {
    cleanTitle: formatCourseName(cleanTitle),
    sectionCode,
    weekInTitle,
    dayInTitle,
  };
}
