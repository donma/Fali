import {
  HELLO_OP,
  HELLO_OP_CLEARED,
  HELLO_QU,
  STRING_FIELDS,
  TOKEN_ERROR,
  type Content,
  type Envelope,
  type RequestFields,
} from './contracts';
import { dataSign, md5, signMatches, tableSign } from './sign';
import type { Effective } from '../config';
import { serializeEnvelope, signJson } from './serialization';
import { StorageError, type Store } from '../storage/keys';

export interface Ctx {
  store: Store;
  config: () => Promise<Effective>;
  maxBody: number;
  headers: () => Headers;
}

export interface Outcome {
  response: Response;
  route: string;
  code: string | null;
  storageError?: string;
}

const empty = (s: string | null | undefined): boolean => s === null || s === undefined || s === '';

function envelope(code: string, status: string, message: string | null, content: Content = null, sign: string | null = null): Envelope {
  return { Content: content, Sign: sign, Status: status, Code: code, Message: message, TimeStamp: null };
}

const err = (code: string, message: string): Envelope => envelope(code, 'ERROR', message);
const ok = (content: Content, sign: string | null, message: string | null = null): Envelope =>
  envelope('200', 'SUCCESS', message, content, sign);

function jsonResponse(ctx: Ctx, e: Envelope): Response {
  const h = ctx.headers();
  h.set('Content-Type', 'application/json; charset=utf-8');
  return new Response(serializeEnvelope(e), { status: 200, headers: h });
}

function textResponse(ctx: Ctx, s: string): Response {
  const h = ctx.headers();
  h.set('Content-Type', 'text/plain; charset=utf-8');
  return new Response(s, { status: 200, headers: h });
}

function problem(ctx: Ctx, status: number, title: string): Response {
  const h = ctx.headers();
  h.set('Content-Type', 'application/problem+json; charset=utf-8');
  return new Response(JSON.stringify({ title, status, traceId: h.get('X-Trace-Id') }), { status, headers: h });
}

function plain(ctx: Ctx, status: number, allow?: string): Response {
  const h = ctx.headers();
  if (allow) h.set('Allow', allow);
  return new Response(null, { status, headers: h });
}

const lower = (s: string): string => s.toLowerCase();

type Parsed = { ok: true; fields: RequestFields } | { ok: false; response: Response };

async function parseBody(req: Request, ctx: Ctx): Promise<Parsed> {
  const ct = (req.headers.get('content-type') ?? '').split(';')[0]!.trim().toLowerCase();
  if (!(ct === 'application/json' || ct === 'text/json' || ct === 'application/*+json' || (ct.startsWith('application/') && ct.endsWith('+json')))) {
    return { ok: false, response: plain(ctx, 415) };
  }
  const declared = Number(req.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > ctx.maxBody) return { ok: false, response: plain(ctx, 413) };
  const buf = await req.arrayBuffer();
  if (buf.byteLength > ctx.maxBody) return { ok: false, response: plain(ctx, 413) };

  let raw: unknown;
  try {
    raw = JSON.parse(new TextDecoder().decode(buf));
  } catch {
    return { ok: false, response: problem(ctx, 400, 'One or more validation errors occurred.') };
  }
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, response: problem(ctx, 400, 'One or more validation errors occurred.') };
  }
  const fields: Record<string, string | null> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const name = STRING_FIELDS.find((f) => f.toLowerCase() === k.toLowerCase());
    if (!name) continue;
    if (v !== null && typeof v !== 'string') {
      return { ok: false, response: problem(ctx, 400, 'One or more validation errors occurred.') };
    }
    fields[name] = v;
  }
  return { ok: true, fields: fields as RequestFields };
}

function storageFail(e: unknown): { env: Envelope; kind: string } {
  const se = e instanceof StorageError ? e : new StorageError('unknown', 'Storage error');
  return { env: err('500', se.message), kind: se.kind };
}

type PostHandler = (f: RequestFields, ctx: Ctx) => Promise<{ env: Envelope; storageError?: string }>;

const NOT_AUTH = (): Envelope => err('403', 'Not Auth');

function authTable(sign: string | null | undefined, cfg: Effective, table: string): boolean {
  let okAny = false;
  for (const a of cfg.accept) okAny = signMatches(sign, tableSign(table, a.hashToken, a.salt)) || okAny;
  return okAny;
}

function authData(sign: string | null | undefined, cfg: Effective, table: string, group: string, id: string): boolean {
  let okAny = false;
  for (const a of cfg.accept) okAny = signMatches(sign, dataSign(table, group, id, a.hashToken, a.salt)) || okAny;
  return okAny;
}

const update: PostHandler = async (f, ctx) => {
  if (empty(f.Id) || empty(f.Data) || empty(f.Group)) return { env: err('400', 'Group , Id or Data null') };
  const cfg = await ctx.config();
  if (!authData(f.Sign, cfg, f.Table ?? '', f.Group!, f.Id!)) return { env: NOT_AUTH() };
  try {
    await ctx.store.upsert({
      table: lower(empty(f.Table) ? 'maindata' : f.Table!),
      group: f.Group!,
      id: f.Id!,
      data: f.Data!,
      ext1: f.Ext1 ?? null,
      ext2: f.Ext2 ?? null,
      ext3: f.Ext3 ?? null,
    });
  } catch (e) {
    const r = storageFail(e);
    return { env: r.env, storageError: r.kind };
  }
  const content = f.Id!.toUpperCase();
  return { env: ok(content, md5(content, cfg.salt)) };
};

const del: PostHandler = async (f, ctx) => {
  if (empty(f.Id) || empty(f.Table) || empty(f.Group)) return { env: err('400', 'Group , Id or Data null') };
  const cfg = await ctx.config();
  if (!authData(f.Sign, cfg, f.Table!, f.Group!, f.Id!)) return { env: NOT_AUTH() };
  try {
    await ctx.store.delete(lower(f.Table!), f.Group!, f.Id!);
  } catch (e) {
    const r = storageFail(e);
    return { env: r.env, storageError: r.kind };
  }
  const content = f.Id!.toUpperCase();
  return { env: ok(content, md5(content, cfg.salt)) };
};

const createTable: PostHandler = async (f, ctx) => {
  if (empty(f.Table)) return { env: err('400', 'TableName null') };
  const cfg = await ctx.config();
  if (!authTable(f.Sign, cfg, f.Table!)) return { env: NOT_AUTH() };
  const name = lower(f.Table!);
  try {
    await ctx.store.createTable(name);
  } catch (e) {
    const r = storageFail(e);
    return { env: r.env, storageError: r.kind };
  }
  return { env: ok(name, md5(name, cfg.salt)) };
};

const isTableExisted: PostHandler = async (f, ctx) => {
  if (empty(f.Table)) return { env: err('400', 'TableName null') };
  const cfg = await ctx.config();
  if (!authTable(f.Sign, cfg, f.Table!)) return { env: NOT_AUTH() };
  try {
    const exists = await ctx.store.tableExists(lower(f.Table!));
    return { env: ok(exists, md5(JSON.stringify(exists ? 'True' : 'False'), cfg.salt)) };
  } catch (e) {
    const r = storageFail(e);
    return { env: r.env, storageError: r.kind };
  }
};

const getFullData: PostHandler = async (f, ctx) => {
  const table = empty(f.Table) ? 'maindata' : f.Table!;
  if (empty(f.Id) || empty(f.Group)) return { env: err('400', 'Group or Id  null') };
  const cfg = await ctx.config();
  if (!authData(f.Sign, cfg, table, f.Group!, f.Id!)) return { env: NOT_AUTH() };
  try {
    const row = await ctx.store.get(lower(table), f.Group!, f.Id!);
    const content: Content = row
      ? { Id: row.id, Data: row.data, Ext1: row.ext1, Ext2: row.ext2, Ext3: row.ext3, Group: row.group_key }
      : null;
    return { env: ok(content, md5(signJson(content), cfg.salt)) };
  } catch (e) {
    const r = storageFail(e);
    return { env: r.env, storageError: r.kind };
  }
};

const isDataExist: PostHandler = async (f, ctx) => {
  const table = empty(f.Table) ? 'maindata' : f.Table!;
  if (empty(f.Id) || empty(f.Group)) return { env: err('400', 'Group or Id  null') };
  const cfg = await ctx.config();
  if (!authData(f.Sign, cfg, table, f.Group!, f.Id!)) return { env: NOT_AUTH() };
  try {
    const inStorage = await ctx.store.exists(lower(table), f.Group!, f.Id!);
    const content: Content = { IsInCache: false, IsInStorage: inStorage };
    return { env: ok(content, md5(signJson(content), cfg.salt)) };
  } catch (e) {
    const r = storageFail(e);
    return { env: r.env, storageError: r.kind };
  }
};

const GETS: Record<string, (req: Request, ctx: Ctx, url: URL) => Promise<string>> = {
  '/api/op': async () => HELLO_OP,
  '/api/qu': async () => HELLO_QU,
  '/api/op/clearpool': async (_r, ctx, url) => {
    const cfg = await ctx.config();
    const given = url.searchParams.get('token');
    return given !== null && cfg.clearToken !== null && signMatches(given, cfg.clearToken) ? HELLO_OP_CLEARED : TOKEN_ERROR;
  },
};

const POSTS: Record<string, PostHandler> = {
  '/api/op/update': update,
  '/api/op/delete': del,
  '/api/op/createtable': createTable,
  '/api/qu/istableexisted': isTableExisted,
  '/api/qu/getfulldata': getFullData,
  '/api/qu/isdataexist': isDataExist,
};

export function normalizePath(p: string): string {
  let s = p.toLowerCase();
  while (s.length > 1 && s.endsWith('/')) s = s.slice(0, -1);
  return s;
}

export async function route(req: Request, ctx: Ctx): Promise<Outcome> {
  const url = new URL(req.url);
  const path = normalizePath(url.pathname);
  const get = GETS[path];
  const post = POSTS[path];
  if (!get && !post) return { response: plain(ctx, 404), route: 'unknown', code: null };

  if (get) {
    if (req.method === 'GET' || req.method === 'HEAD') {
      let body: string;
      try {
        body = await get(req, ctx, url);
      } catch (e) {
        return { response: plain(ctx, 500), route: path, code: null, storageError: storageFail(e).kind };
      }
      const r = textResponse(ctx, body);
      return { response: req.method === 'HEAD' ? new Response(null, r) : r, route: path, code: null };
    }
    return { response: plain(ctx, 405, 'GET'), route: path, code: null };
  }
  if (req.method !== 'POST') return { response: plain(ctx, 405, 'POST'), route: path, code: null };

  const parsed = await parseBody(req, ctx);
  if (!parsed.ok) return { response: parsed.response, route: path, code: null };
  let r: { env: Envelope; storageError?: string };
  try {
    r = await post!(parsed.fields, ctx);
  } catch (e) {
    const f = storageFail(e);
    r = { env: f.env, storageError: f.kind };
  }
  return { response: jsonResponse(ctx, r.env), route: path, code: r.env.Code, storageError: r.storageError };
}
