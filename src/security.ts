export interface Env {
  DB: D1Database;
  HASH_TOKEN?: string;
  CLEAR_TOKEN?: string;
  MAX_BODY_BYTES?: string;
  LOG_SAMPLE?: string;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET?: string;
}

export const DEFAULT_MAX_BODY_BYTES = 1_900_000;

export function maxBodyBytes(env: Env): number {
  const n = Number(env.MAX_BODY_BYTES);
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_MAX_BODY_BYTES;
}

export function isInsecureRemote(url: URL): boolean {
  if (url.protocol !== 'http:') return false;
  const h = url.hostname;
  return !(h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h === '::1');
}

export function baseHeaders(traceId: string): Headers {
  const h = new Headers();
  h.set('Cache-Control', 'no-store');
  h.set('X-Trace-Id', traceId);
  h.set('X-Content-Type-Options', 'nosniff');
  return h;
}
