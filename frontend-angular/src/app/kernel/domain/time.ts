/** Helpers puros de tiempo del Shared Kernel. Un único parseo, una única fuente de verdad. */

/** Fecha inválida o ausente = null. Nunca Date(0) ni Date(NaN) filtrándose como dato. */
export function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const normalized = value.includes('T') ? value : value.replace(' ', 'T');
  const date = new Date(normalized);
  if (isNaN(date.getTime()) || date.getTime() === 0) return null;
  return date;
}

/** Formato 12 horas con AM/PM a partir de un Date ya validado. */
export function formatTime12(date: Date): string {
  const hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 || 12;
  return `${h12.toString().padStart(2, '0')}:${minutes} ${ampm}`;
}

/** Formato 12 horas a partir de texto; '' si no hay fecha válida. */
export function formatTime(value: string | null | undefined): string {
  const date = parseDate(value);
  return date ? formatTime12(date) : '';
}

/** Minutos entre dos instantes; null si alguno es inválido. */
export function minutesBetween(from: Date, to: Date): number | null {
  if (isNaN(from.getTime()) || isNaN(to.getTime())) return null;
  return Math.floor((to.getTime() - from.getTime()) / 60_000);
}

/** Rango horario legible, o 'Asíncrono / 24/7' si falta alguna fecha. */
export function formatTimeRange(startStr: string, finishStr: string): string {
  const start = parseDate(startStr);
  const finish = parseDate(finishStr);
  if (!start || !finish) return 'Asíncrono / 24/7';
  const left = formatTime12(start);
  const right = formatTime12(finish);
  const leftAmPm = left.slice(-2);
  const rightAmPm = right.slice(-2);
  return leftAmPm === rightAmPm
    ? `${left.slice(0, -3)} – ${right}`
    : `${left} – ${right}`;
}

/** Etiqueta corta de fecha para presentación. */
export function formatDateShort(value: string | null | undefined): string {
  const date = parseDate(value);
  return date ? date.toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short' }) : '';
}
