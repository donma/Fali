import { adminRoute } from './admin/router';
import { parseStored, resolveConfig, type Effective } from './config';
import { homePage } from './home';
import { normalizePath, route, type Ctx } from './legacy/routes';
import { logRequest, newTraceId, sampleRate } from './observability';
import { baseHeaders, isInsecureRemote, maxBodyBytes, type Env } from './security';
import { D1Store } from './storage/d1-store';
import { StorageError, type Store } from './storage/keys';

export async function handle(request: Request, env: Env, store: Store): Promise<Response> {
  const start = Date.now();
  const traceId = newTraceId();
  const url = new URL(request.url);

  if (isInsecureRemote(url)) {
    url.protocol = 'https:';
    const h = baseHeaders(traceId);
    h.set('Location', url.toString());
    return new Response(null, { status: 307, headers: h });
  }

  const path = normalizePath(url.pathname);
  if (path === '/') {
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { Allow: 'GET' } });
    const nonce = btoa(crypto.randomUUID());
    const h = baseHeaders(traceId);
    h.set('Content-Type', 'text/html; charset=utf-8');
    h.set(
      'Content-Security-Policy',
      `default-src 'none'; style-src 'nonce-${nonce}' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; base-uri 'none'; frame-ancestors 'none'`,
    );
    return new Response(request.method === 'HEAD' ? null : homePage(nonce), { status: 200, headers: h });
  }
  if (path === '/cp' || path.startsWith('/cp/')) {
    try {
      return await adminRoute(request, env, traceId, path);
    } catch {
      return new Response(null, { status: 500, headers: baseHeaders(traceId) });
    }
  }

  let pending: Promise<Effective> | undefined;
  const config = (): Promise<Effective> => {
    pending ??= (async () => {
      const stored = parseStored(await store.getConfig());
      const eff = resolveConfig(stored, env, Date.now());
      if (!eff) {
        console.error(JSON.stringify({ traceId, error: 'signing credentials not configured' }));
        throw new StorageError('unknown', 'Server misconfigured');
      }
      return eff;
    })();
    return pending;
  };

  const ctx: Ctx = {
    store,
    config,
    maxBody: maxBodyBytes(env),
    headers: () => baseHeaders(traceId),
  };

  let status = 500;
  try {
    const out = await route(request, ctx);
    status = out.response.status;
    logRequest(
      { route: out.route, method: request.method, status, code: out.code, durationMs: Date.now() - start, traceId, storageError: out.storageError },
      sampleRate(env.LOG_SAMPLE),
    );
    return out.response;
  } catch (e) {
    console.error(JSON.stringify({ traceId, error: e instanceof Error ? e.name : 'unknown' }));
    return new Response(null, { status: 500, headers: baseHeaders(traceId) });
  }
}

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    return handle(request, env, new D1Store(env.DB));
  },
} satisfies ExportedHandler<Env>;
