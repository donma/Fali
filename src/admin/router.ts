import { parseStored, resolveConfig, type Effective, type StoredConfig } from '../config';
import { DEFAULT_SALT, dataSign, md5, tableSign } from '../legacy/sign';
import { signJson } from '../legacy/serialization';
import type { Content } from '../legacy/contracts';
import { maxBodyBytes, type Env } from '../security';
import { AdminStore, MAX_LIST, storageMessage, type AdminUser, type FullRow } from './admin-store';
import { PBKDF2_ITERATIONS, constantTimeEqual, pbkdf2, randomHex, signSession, verifySession } from './crypto';
import { GUIDE_MD, GUIDE_ZH_MD } from './guide.generated';
import { adminPage } from './ui';
import { captchaEnabled, verifyTurnstile } from './turnstile';

const COOKIE = 'fali_session';
const SESSION_SEC = 8 * 60 * 60;

function secHeaders(traceId: string): Headers {
  const h = new Headers();
  h.set('Cache-Control', 'no-store');
  h.set('X-Trace-Id', traceId);
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('X-Frame-Options', 'DENY');
  h.set('Referrer-Policy', 'no-referrer');
  return h;
}

function json(traceId: string, status: number, body: unknown, extra?: Headers): Response {
  const h = secHeaders(traceId);
  h.set('Content-Type', 'application/json; charset=utf-8');
  extra?.forEach((v, k) => h.append(k, v));
  return new Response(JSON.stringify(body), { status, headers: h });
}

const fail = (traceId: string, status: number, error: string, message: string): Response =>
  json(traceId, status, { error, message });

function cookieValue(req: Request): string | null {
  const raw = req.headers.get('cookie');
  if (!raw) return null;
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === COOKIE) return part.slice(i + 1).trim();
  }
  return null;
}

const sessionCookie = (value: string, maxAge: number): string =>
  `${COOKIE}=${value}; Path=/cp; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

async function readJson(req: Request, limit: number): Promise<Record<string, unknown> | null> {
  const buf = await req.arrayBuffer();
  if (buf.byteLength > limit) return null;
  try {
    const v: unknown = JSON.parse(new TextDecoder().decode(buf));
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);
const optStr = (v: unknown): string | null | undefined => (v === null || v === undefined ? null : typeof v === 'string' ? v : undefined);

export function validatePassword(pw: string, username: string): string | null {
  if (pw.length < 8) return 'Password must be at least 8 characters';
  if (pw.length > 128) return 'Password must be at most 128 characters';
  if (pw === 'root' || pw.toLowerCase() === username.toLowerCase()) return 'Password is too easy to guess';
  return null;
}

export async function adminRoute(req: Request, env: Env, traceId: string, path: string): Promise<Response> {
  const url = new URL(req.url);
  const store = new AdminStore(env.DB);

  if (path === '/cp') {
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response(null, { status: 405, headers: { Allow: 'GET' } });
    const nonce = btoa(crypto.randomUUID());
    const h = secHeaders(traceId);
    h.set('Content-Type', 'text/html; charset=utf-8');
    h.set(
      'Content-Security-Policy',
      [
        "default-src 'none'",
        `script-src 'nonce-${nonce}' https://cdn.jsdelivr.net https://challenges.cloudflare.com`,
        "style-src 'unsafe-inline' https://cdn.jsdelivr.net",
        'font-src https://cdn.jsdelivr.net',
        'worker-src blob:',
        'frame-src https://challenges.cloudflare.com',
        "connect-src 'self' https://challenges.cloudflare.com",
        "img-src 'self' data:",
        "base-uri 'none'",
        "form-action 'none'",
        "frame-ancestors 'none'",
      ].join('; '),
    );
    return new Response(req.method === 'HEAD' ? null : adminPage(nonce, captchaEnabled(env) ? env.TURNSTILE_SITE_KEY : ''), { status: 200, headers: h });
  }

  if (!path.startsWith('/cp/')) return new Response(null, { status: 404, headers: secHeaders(traceId) });

  try {
    const isRead = req.method === 'GET' || req.method === 'HEAD';
    if (!isRead) {
      const origin = req.headers.get('origin');
      if ((origin && origin !== url.origin) || req.headers.get('x-fali-admin') !== '1') {
        return fail(traceId, 403, 'csrf', 'Missing or invalid request origin');
      }
    }

    if (path === '/cp/api/login' && req.method === 'POST') return login(req, env, store, traceId);

    const user = await authenticate(req, store);
    if (!user) return fail(traceId, 401, 'unauthorized', 'Login required');

    if (path === '/cp/api/logout' && req.method === 'POST') {
      await store.rotateSessionKey(user.username, randomHex(32));
      return json(traceId, 200, { ok: true }, new Headers({ 'Set-Cookie': sessionCookie('', 0) }));
    }
    if (path === '/cp/api/me' && req.method === 'GET') {
      return json(traceId, 200, { username: user.username, mustChangePassword: user.must_change === 1 });
    }
    if (path === '/cp/api/change-password' && req.method === 'POST') return changePassword(req, store, user, traceId);

    if (user.must_change === 1) return fail(traceId, 403, 'password_change_required', 'Change the default password first');

    if (path === '/cp/api/settings' && (req.method === 'GET' || req.method === 'PUT')) return await settings(req, env, store, user, traceId);

    return await adminData(req, env, store, url, path, traceId);
  } catch (e) {
    console.error(JSON.stringify({ traceId, adminError: e instanceof Error ? e.name : 'unknown' }));
    return fail(traceId, 500, 'storage_error', storageMessage(e));
  }
}

async function authenticate(req: Request, store: AdminStore): Promise<AdminUser | null> {
  const token = cookieValue(req);
  if (!token) return null;
  const username = token.split('.')[0];
  if (!username) return null;
  const user = await store.getUser(username);
  if (!user) return null;
  const ok = await verifySession(user.session_key, token, Math.floor(Date.now() / 1000));
  return ok ? user : null;
}

async function login(req: Request, env: Env, store: AdminStore, traceId: string): Promise<Response> {
  const body = await readJson(req, 4096);
  const username = str(body?.username);
  const password = str(body?.password);
  if (!username || password === undefined || username.includes('.')) return fail(traceId, 400, 'bad_request', 'username and password required');
  if (captchaEnabled(env)) {
    const token = str(body?.captcha);
    if (!token) return fail(traceId, 400, 'captcha_required', 'Human verification required');
    const verdict = await verifyTurnstile(env.TURNSTILE_SECRET!, token, req.headers.get('cf-connecting-ip'));
    if (verdict === 'failed') return fail(traceId, 400, 'captcha_failed', 'Human verification failed');
    if (verdict === 'unavailable') return fail(traceId, 503, 'captcha_unavailable', 'Human verification unavailable');
  }
  const user = await store.getUser(username);
  const now = Date.now();
  if (user && user.locked_until > now) {
    return fail(traceId, 429, 'locked', 'Too many failed attempts. Try again in a few minutes.');
  }
  const salt = user?.pw_salt ?? '00'.repeat(16);
  const iter = user?.pw_iter ?? PBKDF2_ITERATIONS;
  const hash = await pbkdf2(password, salt, iter);
  if (!user || !constantTimeEqual(hash, user.pw_hash)) {
    if (user) await store.recordFailure(user.username, now);
    return fail(traceId, 401, 'invalid_credentials', 'Invalid username or password');
  }
  await store.recordSuccess(user.username);
  const exp = Math.floor(now / 1000) + SESSION_SEC;
  const token = await signSession(user.session_key, user.username, exp);
  return json(
    traceId,
    200,
    { username: user.username, mustChangePassword: user.must_change === 1 },
    new Headers({ 'Set-Cookie': sessionCookie(token, SESSION_SEC) }),
  );
}

async function changePassword(req: Request, store: AdminStore, user: AdminUser, traceId: string): Promise<Response> {
  const body = await readJson(req, 4096);
  const oldPw = str(body?.oldPassword);
  const newPw = str(body?.newPassword);
  if (oldPw === undefined || newPw === undefined) return fail(traceId, 400, 'bad_request', 'oldPassword and newPassword required');
  const current = await pbkdf2(oldPw, user.pw_salt, user.pw_iter);
  if (!constantTimeEqual(current, user.pw_hash)) return fail(traceId, 403, 'invalid_credentials', 'Current password is incorrect');
  const problem = validatePassword(newPw, user.username);
  if (problem) return fail(traceId, 400, 'weak_password', problem);
  const salt = randomHex(16);
  const hash = await pbkdf2(newPw, salt, PBKDF2_ITERATIONS);
  const sessionKey = randomHex(32);
  await store.setPassword(user.username, salt, hash, PBKDF2_ITERATIONS, sessionKey, Date.now());
  const exp = Math.floor(Date.now() / 1000) + SESSION_SEC;
  const token = await signSession(sessionKey, user.username, exp);
  return json(traceId, 200, { ok: true }, new Headers({ 'Set-Cookie': sessionCookie(token, SESSION_SEC) }));
}

async function adminData(req: Request, env: Env, store: AdminStore, url: URL, path: string, traceId: string): Promise<Response> {
  const q = url.searchParams;
  const limitBody = maxBodyBytes(env);
  const lowerName = (s: string | null): string | null => (s && s.length <= 128 ? s.toLowerCase() : null);

  if ((path === '/cp/docs.md' || path === '/cp/docs.zh-tw.md') && req.method === 'GET') {
    const zh = path === '/cp/docs.zh-tw.md';
    const h = secHeaders(traceId);
    h.set('Content-Type', 'text/markdown; charset=utf-8');
    h.set('Content-Disposition', `attachment; filename="${zh ? 'FALI-API-GUIDE.zh-TW.md' : 'FALI-API-GUIDE.md'}"`);
    return new Response((zh ? GUIDE_ZH_MD : GUIDE_MD).replaceAll('{{BASE_URL}}', url.origin), { status: 200, headers: h });
  }

  if (path === '/cp/api/tables') {
    if (req.method === 'GET') return json(traceId, 200, { tables: await store.listTables() });
    if (req.method === 'POST') {
      const body = await readJson(req, limitBody);
      const name = lowerName(str(body?.name) ?? null);
      if (!name) return fail(traceId, 400, 'bad_request', 'name required (max 128 chars)');
      const r = await store.createTable(name);
      return r.ok ? json(traceId, 201, { name }) : fail(traceId, r.status, r.error, r.message);
    }
    if (req.method === 'DELETE') {
      const name = lowerName(q.get('name'));
      if (!name) return fail(traceId, 400, 'bad_request', 'name required');
      const r = await store.deleteTable(name);
      return r.ok ? json(traceId, 200, { ok: true }) : fail(traceId, r.status, r.error, r.message);
    }
  }

  if (path === '/cp/api/tables/count' && req.method === 'GET') {
    const name = lowerName(q.get('name'));
    if (!name) return fail(traceId, 400, 'bad_request', 'name required');
    return json(traceId, 200, { name, count: await store.countRows(name) });
  }

  if (path === '/cp/api/data' && req.method === 'GET') {
    const table = lowerName(q.get('table'));
    if (!table) return fail(traceId, 400, 'bad_request', 'table required');
    const group = q.get('group');
    const idPrefix = q.get('idPrefix') ?? '';
    if (idPrefix && group === null) return fail(traceId, 400, 'bad_request', 'idPrefix requires group');
    const cg = q.get('cursorGroup');
    const ci = q.get('cursorId');
    const rawLimit = Number(q.get('limit') ?? 25);
    const limit = Number.isInteger(rawLimit) ? Math.min(Math.max(rawLimit, 1), MAX_LIST) : 25;
    const r = await store.list({
      table,
      group: group ?? undefined,
      idPrefix: idPrefix || undefined,
      cursor: cg !== null && ci !== null ? { group: cg, id: ci } : undefined,
      limit,
    });
    return json(traceId, 200, r);
  }

  if (path === '/cp/api/item') {
    const table = lowerName(q.get('table'));
    if (!table) return fail(traceId, 400, 'bad_request', 'table required');

    if (req.method === 'GET') {
      const group = q.get('group');
      const id = q.get('id');
      if (!group || !id) return fail(traceId, 400, 'bad_request', 'group and id required');
      const row = await store.getItem(table, group, id);
      return row ? json(traceId, 200, row) : fail(traceId, 404, 'not_found', 'Item not found');
    }
    if (req.method === 'DELETE') {
      const group = q.get('group');
      const id = q.get('id');
      if (!group || !id) return fail(traceId, 400, 'bad_request', 'group and id required');
      const r = await store.deleteItem(table, group, id);
      return r.ok ? json(traceId, 200, { ok: true }) : fail(traceId, r.status, r.error, r.message);
    }
    if (req.method === 'POST' || req.method === 'PUT') {
      const body = await readJson(req, limitBody);
      if (!body) return fail(traceId, 400, 'bad_request', 'JSON object body required (or body too large)');
      const group = str(body.group);
      const id = str(body.id);
      const data = str(body.data);
      const ext1 = optStr(body.ext1);
      const ext2 = optStr(body.ext2);
      const ext3 = optStr(body.ext3);
      if (!group || !id || !data) return fail(traceId, 400, 'bad_request', 'group, id and data must be non-empty strings');
      if (ext1 === undefined || ext2 === undefined || ext3 === undefined) return fail(traceId, 400, 'bad_request', 'ext1-3 must be string or null');
      const row: FullRow = { group_key: group, id, data, ext1, ext2, ext3 };
      const r = req.method === 'POST' ? await store.createItem(table, row) : await store.updateItem(table, row);
      return r.ok ? json(traceId, req.method === 'POST' ? 201 : 200, { ok: true }) : fail(traceId, r.status, r.error, r.message);
    }
  }

  const extra = await adminExtra(req, env, store, url, path, traceId, limitBody);
  if (extra) return extra;

  return fail(traceId, 404, 'not_found', 'Unknown admin endpoint or method');
}


function settingsView(eff: Effective | null, env: Env, reveal = false) {
  return {
    configured: eff !== null,
    hashToken: { source: eff?.sources.hashToken ?? null, ...(reveal ? { value: eff?.hashToken ?? '' } : {}) },
    salt: { source: eff?.sources.salt ?? 'default', ...(reveal ? { value: eff?.salt ?? DEFAULT_SALT } : {}) },
    previous: { active: eff?.prevUntil != null, until: eff?.prevUntil ?? null },
    updatedAt: eff?.updatedAt ?? null,
    clearPoolEnabled: Boolean(env.CLEAR_TOKEN),
  };
}

async function settings(req: Request, env: Env, store: AdminStore, user: AdminUser, traceId: string): Promise<Response> {
  const now = Date.now();
  const stored = parseStored(await store.getConfigRaw());
  const eff = resolveConfig(stored, env, now);
  if (req.method === 'GET') return json(traceId, 200, settingsView(eff, env, true));

  const body = await readJson(req, 8192);
  const password = str(body?.password);
  if (!body || password === undefined) return fail(traceId, 400, 'bad_request', 'password required');
  if (user.locked_until > now) return fail(traceId, 429, 'locked', 'Too many failed attempts');
  const hash = await pbkdf2(password, user.pw_salt, user.pw_iter);
  if (!constantTimeEqual(hash, user.pw_hash)) {
    await store.recordFailure(user.username, now);
    return fail(traceId, 403, 'invalid_credentials', 'Current password is incorrect');
  }

  const newHash = body.hashToken === undefined || body.hashToken === null || body.hashToken === '' ? undefined : str(body.hashToken);
  const newSalt = body.salt === undefined || body.salt === null || body.salt === '' ? undefined : str(body.salt);
  if ((body.hashToken && newHash === undefined) || (body.salt && newSalt === undefined)) return fail(traceId, 400, 'bad_request', 'hashToken and salt must be strings');
  if ((newHash && newHash.length > 256) || (newSalt && newSalt.length > 64)) return fail(traceId, 400, 'bad_request', 'Value too long');
  const rawGrace = body.graceSeconds === undefined ? 0 : Number(body.graceSeconds);
  if (!Number.isInteger(rawGrace) || rawGrace < 0 || rawGrace > 2_592_000) return fail(traceId, 400, 'bad_request', 'graceSeconds must be an integer between 0 and 2592000');

  const baseHash = eff?.hashToken;
  const baseSalt = eff?.salt ?? DEFAULT_SALT;
  const nextHash = newHash ?? baseHash;
  const nextSalt = newSalt ?? baseSalt;
  if (!nextHash) return fail(traceId, 400, 'bad_request', 'hashToken required: no signing secret is configured yet');
  if (nextHash === baseHash && nextSalt === baseSalt) return fail(traceId, 400, 'unchanged', 'Nothing to change');

  const next: StoredConfig = { hashToken: nextHash, salt: nextSalt, updatedAt: now };
  if (rawGrace > 0 && baseHash) next.prev = { hashToken: baseHash, salt: baseSalt, until: now + rawGrace * 1000 };
  await store.saveConfig(JSON.stringify(next), now);
  return json(traceId, 200, settingsView(resolveConfig(next, env, now), env, true));
}

const SIGN_ENDPOINTS = ['update', 'delete', 'createtable', 'istableexisted', 'getfulldata', 'isdataexist'] as const;
type SignEndpoint = (typeof SIGN_ENDPOINTS)[number];
const isSignEndpoint = (v: unknown): v is SignEndpoint => typeof v === 'string' && (SIGN_ENDPOINTS as readonly string[]).includes(v);

async function currentConfig(env: Env, store: AdminStore): Promise<Effective | null> {
  return resolveConfig(parseStored(await store.getConfigRaw()), env, Date.now());
}

function parseRows(raw: unknown, max: number): FullRow[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > max) return null;
  const out: FullRow[] = [];
  for (const r of raw) {
    if (!r || typeof r !== 'object') return null;
    const o = r as Record<string, unknown>;
    const group = str(o.group);
    const id = str(o.id);
    const data = str(o.data);
    const e1 = optStr(o.ext1);
    const e2 = optStr(o.ext2);
    const e3 = optStr(o.ext3);
    if (!group || !id || !data || e1 === undefined || e2 === undefined || e3 === undefined) return null;
    out.push({ group_key: group, id, data, ext1: e1, ext2: e2, ext3: e3 });
  }
  return out;
}

async function adminExtra(req: Request, env: Env, store: AdminStore, url: URL, path: string, traceId: string, limitBody: number): Promise<Response | null> {
  const q = url.searchParams;
  const tableOf = (v: string | null): string | null => (v && v.length <= 128 ? v.toLowerCase() : null);

  if (path === '/cp/api/overview' && req.method === 'GET') {
    const eff = await currentConfig(env, store);
    const [tables, size] = await Promise.all([store.listTables(), store.dbSize()]);
    return json(traceId, 200, {
      version: '1.1.0',
      tables,
      dbSizeBytes: size,
      signing: settingsView(eff, env),
      now: Date.now(),
    });
  }

  if (path === '/cp/api/stats/counts' && req.method === 'GET') {
    return json(traceId, 200, { counts: await store.counts() });
  }

  if (path === '/cp/api/export' && req.method === 'GET') {
    const table = tableOf(q.get('table'));
    if (!table) return fail(traceId, 400, 'bad_request', 'table required');
    const rawLimit = Number(q.get('limit') ?? 100);
    const limit = Number.isInteger(rawLimit) ? Math.min(Math.max(rawLimit, 1), 100) : 100;
    const cg = q.get('cursorGroup');
    const ci = q.get('cursorId');
    return json(traceId, 200, await store.exportPage(table, cg !== null && ci !== null ? { group: cg, id: ci } : undefined, limit));
  }

  if (path === '/cp/api/import' && req.method === 'POST') {
    const body = await readJson(req, limitBody);
    const table = tableOf(str(body?.table) ?? null);
    const rows = parseRows(body?.rows, 100);
    if (!body || !table || !rows) return fail(traceId, 400, 'bad_request', 'table and 1-100 valid rows required');
    if (body.mode !== 'skip' && body.mode !== 'overwrite') return fail(traceId, 400, 'bad_request', 'mode must be skip or overwrite');
    if (!(await store.tableExists(table))) return fail(traceId, 404, 'table_not_found', 'Table not found');
    const changed = await store.importRows(table, rows, body.mode === 'overwrite');
    return json(traceId, 200, { processed: rows.length, changed });
  }

  if (path === '/cp/api/items/delete' && req.method === 'POST') {
    const body = await readJson(req, limitBody);
    const table = tableOf(str(body?.table) ?? null);
    const rawKeys = body?.keys;
    if (!body || !table || !Array.isArray(rawKeys) || rawKeys.length === 0 || rawKeys.length > 50) {
      return fail(traceId, 400, 'bad_request', 'table and 1-50 keys required');
    }
    const keys: { group: string; id: string }[] = [];
    for (const k of rawKeys) {
      const o = (k ?? {}) as Record<string, unknown>;
      const g = str(o.group);
      const i = str(o.id);
      if (!g || !i) return fail(traceId, 400, 'bad_request', 'each key needs group and id');
      keys.push({ group: g, id: i });
    }
    return json(traceId, 200, { deleted: await store.deleteMany(table, keys) });
  }

  if (path === '/cp/api/tools/sign' && req.method === 'POST') {
    const body = await readJson(req, 65536);
    const eff = await currentConfig(env, store);
    if (!eff) return fail(traceId, 400, 'bad_request', 'No HashToken is configured yet');
    if (!body || !isSignEndpoint(body.endpoint)) return fail(traceId, 400, 'bad_request', 'valid endpoint required');
    const table = str(body.table) ?? '';
    const group = str(body.group) ?? '';
    const id = str(body.id) ?? '';
    let sign: string;
    switch (body.endpoint) {
      case 'createtable':
      case 'istableexisted':
        if (!table) return fail(traceId, 400, 'bad_request', 'table required');
        sign = tableSign(table, eff.hashToken, eff.salt);
        break;
      case 'update':
        sign = dataSign(table, group, id, eff.hashToken, eff.salt);
        break;
      case 'delete':
        if (!table) return fail(traceId, 400, 'bad_request', 'table required');
        sign = dataSign(table, group, id, eff.hashToken, eff.salt);
        break;
      default:
        sign = dataSign(table || 'maindata', group, id, eff.hashToken, eff.salt);
    }
    return json(traceId, 200, { sign });
  }

  if (path === '/cp/api/tools/verify' && req.method === 'POST') {
    const body = await readJson(req, limitBody);
    const eff = await currentConfig(env, store);
    if (!eff) return fail(traceId, 400, 'bad_request', 'No HashToken is configured yet');
    if (!body || !isSignEndpoint(body.endpoint) || typeof body.response !== 'string') return fail(traceId, 400, 'bad_request', 'endpoint and response required');
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(body.response) as Record<string, unknown>;
    } catch {
      return json(traceId, 200, { valid: null, reason: 'not_json' });
    }
    if (parsed.Status !== 'SUCCESS' || typeof parsed.Sign !== 'string') return json(traceId, 200, { valid: null, reason: 'not_success' });
    const c = parsed.Content;
    let expected: string;
    switch (body.endpoint) {
      case 'update':
      case 'delete':
      case 'createtable':
        expected = md5(String(c), eff.salt);
        break;
      case 'istableexisted':
        expected = md5(JSON.stringify(c === true ? 'True' : 'False'), eff.salt);
        break;
      case 'getfulldata': {
        const d = c as Record<string, string | null> | null;
        const content: Content = d ? { Id: d.Id ?? '', Data: d.Data ?? '', Ext1: d.Ext1 ?? null, Ext2: d.Ext2 ?? null, Ext3: d.Ext3 ?? null, Group: d.Group ?? '' } : null;
        expected = md5(signJson(content), eff.salt);
        break;
      }
      default: {
        const d = (c ?? {}) as { IsInCache?: boolean; IsInStorage?: boolean };
        expected = md5(signJson({ IsInCache: d.IsInCache === true, IsInStorage: d.IsInStorage === true }), eff.salt);
      }
    }
    return json(traceId, 200, { valid: expected === parsed.Sign, expected });
  }

  return null;
}