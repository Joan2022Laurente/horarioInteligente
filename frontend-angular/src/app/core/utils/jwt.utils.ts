/**
 * Utilidades ligeras para inspeccionar expiración de tokens JWT en el cliente
 * sin depender de librerías externas.
 */
export function isJwtExpired(token?: string | null, clockSkewSeconds = 5): boolean {
  if (!token || typeof token !== 'string') {
    return false;
  }
  const parts = token.split('.');
  if (parts.length !== 3 || !parts[1]) {
    return false;
  }
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const payloadJson = atob(padded);
    const payload = JSON.parse(payloadJson) as { exp?: unknown };
    if (typeof payload.exp !== 'number') {
      return false;
    }
    const nowSeconds = Math.floor(Date.now() / 1000);
    return payload.exp <= nowSeconds + clockSkewSeconds;
  } catch {
    return false;
  }
}
