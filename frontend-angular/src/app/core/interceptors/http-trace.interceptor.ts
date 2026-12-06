import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { tap } from 'rxjs';

/**
 * Telemetría HTTP para auditoría en vivo (tecla F12).
 *
 * <p>Registra cada petición saliente y su respuesta con latencia exacta
 * (`performance.now()`), código de estado y alerta de cuello de botella cuando
 * excede el umbral defensivo. Los streams de larga vida (SSE/chat) se excluyen
 * para no envolver su ciclo de vida ni saturar la consola.</p>
 */

/** Umbral (ms) a partir del cual una respuesta exitosa se marca como posible cuello de botella. */
const SLOW_MS = 3000;

/** Patrones de URL de streams long-lived o telemetría que no se reportan para evitar bucles. */
const SILENCED_URL_PATTERNS = ['/chat/stream', '/sse', '/mcp', '/telemetry/client-error'];

const CRITICAL_FLOW_PATTERNS = ['/auth/', '/schedule', '/syllabus', '/tasks', '/courses'];

function resolveClientFlow(url: string): string {
  const lower = url.toLowerCase();
  if (lower.includes('/auth/login')) return 'AUTH_LOGIN';
  if (lower.includes('/auth/bootstrap')) return 'AUTH_BOOTSTRAP';
  if (lower.includes('/auth/')) return 'AUTH_ME';
  if (lower.includes('/schedule')) return 'SCHEDULE_SYNC';
  if (lower.includes('/syllabus') || lower.includes('/courses')) return 'SYLLABUS_SYNC';
  if (lower.includes('/tasks')) return 'TASKS_SYNC';
  return 'CLIENT_HTTP';
}

function sendClientErrorTelemetry(
  endpoint: string,
  status: number,
  message: string,
  durationMs: number,
  studentCode: string | null
): void {
  try {
    const isCritical = CRITICAL_FLOW_PATTERNS.some(p => endpoint.toLowerCase().includes(p));
    if (!isCritical && status !== 0 && status < 500) return;

    const payload = {
      studentCode,
      flow: resolveClientFlow(endpoint),
      httpStatus: status,
      endpoint: endpoint.slice(0, 200),
      message: (message || `HTTP ${status}`).slice(0, 1000),
      detail: `route=${typeof window !== 'undefined' ? window.location.pathname : ''} status=${status}`.slice(0, 1500),
      durationMs,
    };

    const httpMatch = endpoint.match(/https?:\/\/[^\s]+/);
    const apiBase = httpMatch ? new URL(httpMatch[0]).origin : '';
    void fetch(`${apiBase}/api/v1/telemetry/client-error`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Nunca interrumpir el flujo principal por telemetría
  }
}

export const httpTraceInterceptor: HttpInterceptorFn = (req, next) => {
  const url = req.urlWithParams || req.url;
  if (SILENCED_URL_PATTERNS.some(pattern => url.includes(pattern))) {
    return next(req);
  }

  const startedAt = performance.now();
  const label = `${req.method} ${url}`;
  console.log(`[HTTP-TRACE] ⏳ Solicitando ${label} ...`);

  let settled = false;
  const elapsedMs = () => Math.round(performance.now() - startedAt);

  return next(req).pipe(
    tap({
      next: (event) => {
        if (settled || !(event instanceof HttpResponse)) return;
        settled = true;
        const ms = elapsedMs();
        const status = event.status;
        if (ms >= SLOW_MS) {
          console.warn(`[HTTP-TRACE] ⚠️ ${req.method} ${url} respondió en ${ms}ms [Status: ${status}] (ALERTA: Posible cuello de botella)`);
        } else {
          console.log(`[HTTP-TRACE] ✅ ${req.method} ${url} respondido en ${ms}ms [Status: ${status}]`);
        }
      },
      error: (err) => {
        if (settled) return;
        settled = true;
        const ms = elapsedMs();
        const status = err?.status ?? 0;
        const msg = err?.error?.message || err?.message || '';
        console.error(`[HTTP-TRACE] ❌ ${req.method} ${url} falló en ${ms}ms [Status: ${status}] ${msg}`);
        const isExpiredAuth = status === 401 || (status === 403 && !url.includes('/admin/'));
        if (isExpiredAuth) {
          return;
        }
        const studentHeader = req.headers.get('x-user-id');
        sendClientErrorTelemetry(`${req.method} ${url}`, status, msg, ms, studentHeader);
      }
    })
  );
};
