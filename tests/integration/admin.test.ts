import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../../src/security';
import { handle } from '../../src/index';
import { testEnv, store } from './helpers';
import { GUIDE_MD } from '../../src/admin/guide.generated';
import { dataSign as dsign, md5 } from '../../src/legacy/sign';
import { call as legacyCall, json as legacyJson } from './helpers';

const H = { 'X-FALI-Admin': '1', 'Content-Type': 'application/json' };
let cookie = '';

async function adm(method: string, path: string, body?: unknown, opts: { cookie?: string | null; headers?: Record<string, string> } = {}) {
  const headers: Record<string, string> = { ...(method === 'GET' ? {} : H), ...opts.headers };
  const c = opts.cookie === undefined ? cookie : opts.cookie;
  if (c) headers.Cookie = c;
  const res = await handle(
    new Request('https://fali.test' + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }),
    testEnv,
    store,
  );
  const sc = res.headers.get('set-cookie');
  if (sc && /^fali_session=[^;]+/.test(sc)) cookie = sc.split(';')[0]!;
  return res;
}
const j = async (r: Response) => (await r.json()) as Record<string, any>;

async function resetLock() {
  await testEnv.DB.prepare('UPDATE admin_users SET failed_count=0, locked_until=0').run();
}

describe('home page', () => {
  it('serves FALI DataStore, keeps donma, no swagger/Tatakosan', async () => {
    const r = await handle(new Request('https://fali.test/'), testEnv, store);
    expect(r.status).toBe(200);
    expect(r.headers.get('content-type')).toContain('text/html');
    const html = await r.text();
    expect(html).toContain('FALI DataStore');
    expect(html).toContain('DONMA');
    expect(html).toContain('github.com/donma');
    expect(html.match(/<a[ >]/g)).toHaveLength(1);
    expect(html).toContain('<a class="purple-with-blue" href="https://github.com/donma"');
    expect(html).not.toMatch(/href="\/|\/cp|\/admin/);
    expect(html.toLowerCase()).not.toContain('swagger');
    expect(html.toLowerCase()).not.toContain('tatakosan');
    expect((await handle(new Request('https://fali.test/swagger'), testEnv, store)).status).toBe(404);
    for (const p of ['/admin', '/admin/', '/admin/api/me', '/admin/docs.md']) {
      expect((await handle(new Request('https://fali.test' + p), testEnv, store)).status).toBe(404);
    }
  });
  it('works without legacy secrets', async () => {
    const r = await handle(new Request('https://fali.test/'), { DB: testEnv.DB } as typeof testEnv, store);
    expect(r.status).toBe(200);
  });
});

describe('admin auth', () => {
  it('serves the admin shell with CSP and no inline style attributes', async () => {
    const r = await adm('GET', '/cp', undefined, { cookie: null });
    expect(r.status).toBe(200);
    const csp = r.headers.get('content-security-policy')!;
    expect(csp).toContain("script-src 'nonce-");
    const html = await r.text();
    expect(html).not.toMatch(/ style="/);
    expect(html).toContain('prefers-color-scheme');
    expect(html).toContain('<html lang="zh-Hant">');
    expect(html).toContain('fali-lang');
    const keys = (src: string) => [...src.matchAll(/(?:^|,|\n)\s*(\w+):'/g)].map((m) => m[1]).sort();
    const zh = html.slice(html.indexOf('zh:{'), html.indexOf('en:{'));
    const en = html.slice(html.indexOf('en:{'), html.indexOf('\n}}', html.indexOf('en:{')));
    expect(keys(zh)).toEqual(keys(en));
    expect(keys(zh).length).toBeGreaterThan(30);
  });
  it('rejects unauthenticated API calls', async () => {
    expect((await adm('GET', '/cp/api/tables', undefined, { cookie: null })).status).toBe(401);
    expect((await adm('GET', '/cp/docs.md', undefined, { cookie: null })).status).toBe(401);
  });
  it('requires CSRF header for mutations', async () => {
    const r = await adm('POST', '/cp/api/login', { username: 'admin', password: 'root' }, { headers: { 'X-FALI-Admin': '' } });
    expect(r.status).toBe(403);
    const r2 = await adm('POST', '/cp/api/login', { username: 'admin', password: 'root' }, { headers: { Origin: 'https://evil.test' } });
    expect(r2.status).toBe(403);
  });
  it('wrong password fails, default login forces password change', async () => {
    expect((await adm('POST', '/cp/api/login', { username: 'admin', password: 'nope' }, { cookie: null })).status).toBe(401);
    expect((await adm('POST', '/cp/api/login', { username: 'ghost', password: 'root' }, { cookie: null })).status).toBe(401);
    const r = await adm('POST', '/cp/api/login', { username: 'admin', password: 'root' }, { cookie: null });
    expect(r.status).toBe(200);
    expect(r.headers.get('set-cookie')).toMatch(/HttpOnly; Secure; SameSite=Strict/);
    expect(await j(r)).toMatchObject({ username: 'admin', mustChangePassword: true });
    const blocked = await adm('GET', '/cp/api/tables');
    expect(blocked.status).toBe(403);
    expect((await j(blocked)).error).toBe('password_change_required');
    expect((await adm('GET', '/cp/api/me')).status).toBe(200);
  });
  it('validates new password and changes it', async () => {
    expect((await adm('POST', '/cp/api/change-password', { oldPassword: 'wrong', newPassword: 'Str0ngPassw0rd' })).status).toBe(403);
    for (const weak of ['short', 'root', 'admin123'.slice(0, 7)]) {
      expect((await adm('POST', '/cp/api/change-password', { oldPassword: 'root', newPassword: weak })).status).toBe(400);
    }
    const r = await adm('POST', '/cp/api/change-password', { oldPassword: 'root', newPassword: 'Str0ngPassw0rd' });
    expect(r.status).toBe(200);
    expect((await adm('GET', '/cp/api/tables')).status).toBe(200);
    expect((await adm('POST', '/cp/api/login', { username: 'admin', password: 'root' }, { cookie: null })).status).toBe(401);
    expect((await adm('POST', '/cp/api/login', { username: 'admin', password: 'Str0ngPassw0rd' }, { cookie: null })).status).toBe(200);
  });
  it('tampered cookie is rejected', async () => {
    expect((await adm('GET', '/cp/api/me', undefined, { cookie: cookie.slice(0, -3) + 'abc' })).status).toBe(401);
  });
  it('locks after 5 failures', async () => {
    await resetLock();
    for (let i = 0; i < 5; i++) await adm('POST', '/cp/api/login', { username: 'admin', password: 'bad' + i }, { cookie: null });
    const r = await adm('POST', '/cp/api/login', { username: 'admin', password: 'Str0ngPassw0rd' }, { cookie: null });
    expect(r.status).toBe(429);
    await resetLock();
    expect((await adm('POST', '/cp/api/login', { username: 'admin', password: 'Str0ngPassw0rd' }, { cookie: null })).status).toBe(200);
  });
});

describe('admin CRUD', () => {
  it('tables: create, duplicate, count, delete rules', async () => {
    expect((await adm('POST', '/cp/api/tables', { name: 'AdminTbl' })).status).toBe(201);
    expect((await adm('POST', '/cp/api/tables', { name: 'admintbl' })).status).toBe(409);
    const list = await j(await adm('GET', '/cp/api/tables'));
    expect(list.tables).toContain('admintbl');
    expect(list.tables).toContain('maindata');
    expect((await adm('DELETE', '/cp/api/tables?name=maindata')).status).toBe(400);
    expect((await adm('DELETE', '/cp/api/tables?name=nonexistent_x')).status).toBe(404);
  });

  it('items: create, duplicate, read, update, list paging, delete', async () => {
    const t = 'admintbl';
    const mk = (id: string, extra: Record<string, unknown> = {}) => ({ group: 'g', id, data: 'd-' + id, ...extra });
    for (const id of ['a1', 'a2', 'a3', 'b1']) expect((await adm('POST', `/cp/api/item?table=${t}`, mk(id))).status).toBe(201);
    expect((await adm('POST', `/cp/api/item?table=${t}`, mk('a1'))).status).toBe(409);
    expect((await adm('POST', '/cp/api/item?table=nope_tbl', mk('x'))).status).toBe(404);
    expect((await adm('POST', `/cp/api/item?table=${t}`, { group: 'g', id: 'z' })).status).toBe(400);

    const got = await j(await adm('GET', `/cp/api/item?table=${t}&group=g&id=a1`));
    expect(got).toMatchObject({ group_key: 'g', id: 'a1', data: 'd-a1', ext1: null });

    expect((await adm('PUT', `/cp/api/item?table=${t}`, mk('a1', { data: 'new', ext1: 'e' }))).status).toBe(200);
    expect(await j(await adm('GET', `/cp/api/item?table=${t}&group=g&id=a1`))).toMatchObject({ data: 'new', ext1: 'e' });
    expect((await adm('PUT', `/cp/api/item?table=${t}`, mk('missing'))).status).toBe(404);

    const p1 = await j(await adm('GET', `/cp/api/data?table=${t}&limit=2`));
    expect(p1.rows.map((r: any) => r.id)).toEqual(['a1', 'a2']);
    expect(p1.nextCursor).toEqual({ group: 'g', id: 'a2' });
    const p2 = await j(await adm('GET', `/cp/api/data?table=${t}&limit=2&cursorGroup=g&cursorId=a2`));
    expect(p2.rows.map((r: any) => r.id)).toEqual(['a3', 'b1']);
    expect(p2.nextCursor).toBeNull();

    const pre = await j(await adm('GET', `/cp/api/data?table=${t}&group=g&idPrefix=a`));
    expect(pre.rows.map((r: any) => r.id)).toEqual(['a1', 'a2', 'a3']);
    expect((await adm('GET', `/cp/api/data?table=${t}&idPrefix=a`)).status).toBe(400);

    expect(await j(await adm('GET', `/cp/api/tables/count?name=${t}`))).toMatchObject({ count: 4 });
    expect((await adm('DELETE', `/cp/api/tables?name=${t}`)).status).toBe(409);

    for (const id of ['a1', 'a2', 'a3', 'b1']) expect((await adm('DELETE', `/cp/api/item?table=${t}&group=g&id=${id}`)).status).toBe(200);
    expect((await adm('DELETE', `/cp/api/item?table=${t}&group=g&id=a1`)).status).toBe(404);
    expect((await adm('DELETE', `/cp/api/tables?name=${t}`)).status).toBe(200);
  });

  it('data created in admin is visible to the Legacy API and vice versa', async () => {
    const { call, dataSig, json } = await import('./helpers');
    await adm('POST', '/cp/api/item?table=maindata', { group: 'xg', id: 'xi', data: 'from-admin', ext2: 'e2' });
    const r = await json(await call('/api/Qu/GetFullData', { Group: 'xg', Id: 'xi', Sign: dataSig('maindata', 'xg', 'xi') }));
    expect(r.Content).toMatchObject({ Data: 'from-admin', Ext2: 'e2', Ext1: null });
    await call('/api/Op/Update', { Group: 'xg', Id: 'yi', Data: 'from-legacy', Sign: dataSig('', 'xg', 'yi') });
    expect(await j(await adm('GET', '/cp/api/item?table=maindata&group=xg&id=yi'))).toMatchObject({ data: 'from-legacy' });
  });

  it('unicode round trip and long data preview', async () => {
    const data = '中文😀' + 'x'.repeat(500);
    await adm('POST', '/cp/api/item?table=maindata', { group: 'u', id: '鍵', data });
    const list = await j(await adm('GET', '/cp/api/data?table=maindata&group=u'));
    expect([...list.rows[0].preview].length).toBeLessThanOrEqual(200);
    expect(list.rows[0].size).toBe([...data].length);
    expect((await j(await adm('GET', `/cp/api/item?table=maindata&group=u&id=${encodeURIComponent('鍵')}`))).data).toBe(data);
  });

  it('serves the guide with base url substituted', async () => {
    const r = await adm('GET', '/cp/docs.md');
    expect(r.headers.get('content-disposition')).toContain('FALI-API-GUIDE.md');
    const t = await r.text();
    expect(t).toContain('https://fali.test');
    expect(t).not.toContain('{{BASE_URL}}');
    expect(GUIDE_MD).toContain('{{BASE_URL}}');
  });

  it('serves the Traditional Chinese guide too, with the same endpoints documented', async () => {
    expect((await adm('GET', '/cp/docs.zh-tw.md', undefined, { cookie: null })).status).toBe(401);
    const r = await adm('GET', '/cp/docs.zh-tw.md');
    expect(r.status).toBe(200);
    expect(r.headers.get('content-disposition')).toContain('FALI-API-GUIDE.zh-TW.md');
    expect(r.headers.get('content-type')).toContain('text/markdown');
    const zh = await r.text();
    expect(zh).toContain('給 AI Agent 的重點摘要');
    expect(zh).toContain('https://fali.test');
    expect(zh).not.toContain('{{BASE_URL}}');
    const en = await (await adm('GET', '/cp/docs.md')).text();
    const paths = (s: string) => [...new Set([...s.matchAll(/`(\/(?:api|cp)\/[A-Za-z/.\-]+)/g)].map((m) => m[1]))].sort();
    expect(paths(zh)).toEqual(paths(en));
    expect(en).toContain('/cp/docs.zh-tw.md');
  });

  it('admin page builds code snippets from the configured credentials instead of fixed placeholders', async () => {
    const html = await (await adm('GET', '/cp', undefined, { cookie: null })).text();
    expect(html).toContain('function creds()');
    expect(html).toContain('ensureCreds()');
    expect(html).not.toContain("SALT='YOUR_SALT'");
    expect(html).not.toContain('"YOUR_SALT"');
  });

  it('logout invalidates the session', async () => {
    const old = cookie;
    expect((await adm('POST', '/cp/api/logout')).status).toBe(200);
    expect((await adm('GET', '/cp/api/me', undefined, { cookie: old })).status).toBe(401);
  });
});

describe('security settings (HashToken / Salt)', () => {
  const PW = 'Str0ngPassw0rd';
  const put = (o: Record<string, unknown>) => adm('PUT', '/cp/api/settings', { password: PW, ...o });
  const upd = (token: string, salt: string, id: string) =>
    legacyCall('/api/Op/Update', { Group: 'sg', Id: id, Data: 'd', Sign: dsign('', 'sg', id, token, salt) }).then(legacyJson);

  it('requires login, then reports sources without revealing values', async () => {
    expect((await adm('GET', '/cp/api/settings', undefined, { cookie: null })).status).toBe(401);
    await resetLock();
    expect((await adm('POST', '/cp/api/login', { username: 'admin', password: PW }, { cookie: null })).status).toBe(200);
    const raw = await (await adm('GET', '/cp/api/settings')).text();
    const s = JSON.parse(raw);
    expect(s).toMatchObject({ configured: true, hashToken: { source: 'secret', value: 'TEST_HASH_TOKEN' }, salt: { source: 'default', value: 'no2don' }, previous: { active: false }, clearPoolEnabled: true });
    expect(raw).not.toContain('TEST_CLEAR_TOKEN');
    expect(await (await adm('GET', '/cp/api/overview')).text()).not.toContain('TEST_HASH_TOKEN');
  });

  it('rejects wrong password, empty change and bad grace', async () => {
    expect((await adm('PUT', '/cp/api/settings', { password: 'nope', salt: 'x' })).status).toBe(403);
    await resetLock();
    expect((await put({})).status).toBe(400);
    expect((await put({ salt: 'x', graceSeconds: 2_592_001 })).status).toBe(400);
    expect((await put({ salt: 'x'.repeat(65) })).status).toBe(400);
  });

  it('changing only the salt takes effect immediately and also signs responses', async () => {
    expect((await upd('TEST_HASH_TOKEN', 'no2don', 'i1')).Code).toBe('200');
    expect((await put({ salt: 'mySalt' })).status).toBe(200);
    expect((await upd('TEST_HASH_TOKEN', 'no2don', 'i2')).Code).toBe('403');
    const r = await upd('TEST_HASH_TOKEN', 'mySalt', 'i3');
    expect(r).toMatchObject({ Code: '200', Content: 'I3', Sign: md5('I3', 'mySalt') });
    const s = await j(await adm('GET', '/cp/api/settings'));
    expect(s).toMatchObject({ hashToken: { source: 'database' }, salt: { source: 'database' } });
  });

  it('changing only HashToken keeps the stored salt; grace window accepts the old pair', async () => {
    expect((await put({ hashToken: 'NewHashToken', graceSeconds: 86_400 })).status).toBe(200);
    expect((await upd('NewHashToken', 'mySalt', 'i4')).Code).toBe('200');
    expect((await upd('TEST_HASH_TOKEN', 'mySalt', 'i5')).Code).toBe('200');
    expect((await upd('OtherToken', 'mySalt', 'i6')).Code).toBe('403');
    const s = await j(await adm('GET', '/cp/api/settings'));
    expect(s.previous.active).toBe(true);
    expect(typeof s.previous.until).toBe('number');
    const resp = await upd('NewHashToken', 'mySalt', 'i7');
    expect(resp.Sign).toBe(md5('I7', 'mySalt'));
  });

  it('a later change without grace drops the previous pair', async () => {
    expect((await put({ hashToken: 'ThirdToken' })).status).toBe(200);
    expect((await upd('ThirdToken', 'mySalt', 'i8')).Code).toBe('200');
    expect((await upd('NewHashToken', 'mySalt', 'i9')).Code).toBe('403');
    expect((await upd('TEST_HASH_TOKEN', 'mySalt', 'i10')).Code).toBe('403');
    expect((await adm('GET', '/cp/api/settings').then(j)).previous.active).toBe(false);
  });

  it('the keep period is measured in seconds and expires', async () => {
    expect((await put({ hashToken: 'FourthToken', graceSeconds: 1 })).status).toBe(200);
    expect((await upd('ThirdToken', 'mySalt', 'i12')).Code).toBe('200');
    expect((await upd('FourthToken', 'mySalt', 'i13')).Code).toBe('200');
    expect((await adm('GET', '/cp/api/settings').then(j)).hashToken.value).toBe('FourthToken');
    await new Promise((r) => setTimeout(r, 1300));
    expect((await upd('ThirdToken', 'mySalt', 'i14')).Code).toBe('403');
    expect((await adm('GET', '/cp/api/settings').then(j)).previous.active).toBe(false);
  });

  it('table endpoints also follow the stored credentials; ClearPool still uses the secret', async () => {
    const t = (tok: string, salt: string) => ({ Table: 'maindata', Sign: md5('maindata,' + tok, salt) });
    expect((await legacyJson(await legacyCall('/api/Qu/IsTableExisted', t('FourthToken', 'mySalt')))).Content).toBe(true);
    expect((await legacyJson(await legacyCall('/api/Qu/IsTableExisted', t('TEST_HASH_TOKEN', 'no2don')))).Code).toBe('403');
    expect(await (await legacyCall('/api/Op/ClearPool?token=TEST_CLEAR_TOKEN')).text()).toContain('Clear Pool Already');
  });

  it('cleanup: removing the stored config falls back to secret + default salt', async () => {
    await testEnv.DB.prepare("DELETE FROM app_settings WHERE key = 'config'").run();
    expect((await upd('TEST_HASH_TOKEN', 'no2don', 'i11')).Code).toBe('200');
  });
});
describe('admin extras: overview, export/import, bulk delete, signing tools', () => {
  const key = (n: number) => ({ group: 'g', id: 'k' + n });
  const row = (n: number, extra: Record<string, unknown> = {}) => ({ ...key(n), data: 'v' + n, ...extra });

  it('overview and counts', async () => {
    await adm('POST', '/cp/api/tables', { name: 'extras' });
    const o = await j(await adm('GET', '/cp/api/overview'));
    expect(o.version).toBe('1.1.0');
    expect(o.tables).toEqual(expect.arrayContaining(['maindata', 'extras']));
    expect(o.signing).toMatchObject({ configured: true, clearPoolEnabled: true });
    const c = await j(await adm('GET', '/cp/api/stats/counts'));
    expect(c.counts.find((x: any) => x.table_name === 'extras')).toEqual({ table_name: 'extras', count: 0 });
  });

  it('import: validation, missing table, skip vs overwrite', async () => {
    const imp = (b: Record<string, unknown>) => adm('POST', '/cp/api/import', b);
    expect((await imp({ table: 'extras', mode: 'skip', rows: [] })).status).toBe(400);
    expect((await imp({ table: 'extras', mode: 'nope', rows: [row(1)] })).status).toBe(400);
    expect((await imp({ table: 'extras', mode: 'skip', rows: [{ group: 'g', id: 'x' }] })).status).toBe(400);
    expect((await imp({ table: 'nope_tbl', mode: 'skip', rows: [row(1)] })).status).toBe(404);
    expect(await j(await imp({ table: 'extras', mode: 'skip', rows: [row(1), row(2), row(3), row(4), row(5)] }))).toEqual({ processed: 5, changed: 5 });
    expect(await j(await imp({ table: 'extras', mode: 'skip', rows: [row(1, { data: 'changed' }), row(6)] }))).toEqual({ processed: 2, changed: 1 });
    expect((await store.get('extras', 'g', 'k1'))?.data).toBe('v1');
    expect(await j(await imp({ table: 'extras', mode: 'overwrite', rows: [row(1, { data: 'changed', ext1: 'e' })] }))).toEqual({ processed: 1, changed: 1 });
    expect(await store.get('extras', 'g', 'k1')).toMatchObject({ data: 'changed', ext1: 'e' });
  });

  it('export pages through every row with full data', async () => {
    const seen: string[] = [];
    let url = '/cp/api/export?table=extras&limit=4';
    for (let i = 0; i < 10; i++) {
      const p = await j(await adm('GET', url));
      for (const r of p.rows) seen.push(r.id);
      if (!p.nextCursor) break;
      url = `/cp/api/export?table=extras&limit=4&cursorGroup=${encodeURIComponent(p.nextCursor.group)}&cursorId=${encodeURIComponent(p.nextCursor.id)}`;
    }
    expect(seen).toEqual(['k1', 'k2', 'k3', 'k4', 'k5', 'k6']);
    const full = await j(await adm('GET', '/cp/api/export?table=extras&limit=1'));
    expect(full.rows[0]).toMatchObject({ group_key: 'g', id: 'k1', data: 'changed', ext1: 'e' });
  });

  it('bulk delete and counts', async () => {
    expect((await adm('POST', '/cp/api/items/delete', { table: 'extras', keys: [] })).status).toBe(400);
    const r = await j(await adm('POST', '/cp/api/items/delete', { table: 'extras', keys: [key(1), key(2), key(99)] }));
    expect(r.deleted).toBe(2);
    const c = await j(await adm('GET', '/cp/api/stats/counts'));
    expect(c.counts.find((x: any) => x.table_name === 'extras').count).toBe(4);
  });

  it('sign tool produces signatures the Legacy API accepts, and verifies responses', async () => {
    const sign = async (endpoint: string, f: Record<string, unknown>) => (await j(await adm('POST', '/cp/api/tools/sign', { endpoint, ...f }))).sign as string;
    const s = await sign('update', { table: 'extras', group: 'g', id: 'tool1' });
    const res = await legacyCall('/api/Op/Update', { Table: 'extras', Group: 'g', Id: 'tool1', Data: 'd', Sign: s });
    const text = await res.text();
    expect(JSON.parse(text).Code).toBe('200');
    expect(await j(await adm('POST', '/cp/api/tools/verify', { endpoint: 'update', response: text }))).toMatchObject({ valid: true });
    const tampered = text.replace(/"Sign":"[0-9a-f]{32}"/, '"Sign":"00000000000000000000000000000000"');
    expect(await j(await adm('POST', '/cp/api/tools/verify', { endpoint: 'update', response: tampered }))).toMatchObject({ valid: false });

    const gs = await sign('getfulldata', { table: '', group: 'g', id: 'tool1' });
    const g = await (await legacyCall('/api/Qu/GetFullData', { Group: 'g', Id: 'tool1', Table: 'extras', Sign: await sign('getfulldata', { table: 'extras', group: 'g', id: 'tool1' }) })).text();
    expect(await j(await adm('POST', '/cp/api/tools/verify', { endpoint: 'getfulldata', response: g }))).toMatchObject({ valid: true });
    expect(typeof gs).toBe('string');
    const ex = await (await legacyCall('/api/Qu/IsDataExist', { Group: 'g', Id: 'tool1', Table: 'extras', Sign: await sign('isdataexist', { table: 'extras', group: 'g', id: 'tool1' }) })).text();
    expect(await j(await adm('POST', '/cp/api/tools/verify', { endpoint: 'isdataexist', response: ex }))).toMatchObject({ valid: true });
    const te = await (await legacyCall('/api/Qu/IsTableExisted', { Table: 'extras', Sign: await sign('istableexisted', { table: 'extras' }) })).text();
    expect(await j(await adm('POST', '/cp/api/tools/verify', { endpoint: 'istableexisted', response: te }))).toMatchObject({ valid: true });
    expect((await adm('POST', '/cp/api/tools/sign', { endpoint: 'bogus' })).status).toBe(400);
    expect(await j(await adm('POST', '/cp/api/tools/verify', { endpoint: 'update', response: 'not json' }))).toMatchObject({ valid: null });
  });
});
describe('login captcha (Cloudflare Turnstile)', () => {
  const PW = 'Str0ngPassw0rd';
  const capEnv: Env = { ...testEnv, TURNSTILE_SITE_KEY: 'site-key-123', TURNSTILE_SECRET: 'secret-xyz' };
  afterEach(() => vi.unstubAllGlobals());

  const login = (body: Record<string, unknown>, env: Env = capEnv) =>
    handle(
      new Request('https://fali.test/cp/api/login', { method: 'POST', headers: H, body: JSON.stringify({ username: 'admin', password: PW, ...body }) }),
      env,
      store,
    );

  it('exposes the site key only when both keys are configured, never the secret', async () => {
    const withCap = await (await handle(new Request('https://fali.test/cp'), capEnv, store)).text();
    expect(withCap).toContain('data-sitekey="site-key-123"');
    expect(withCap).not.toContain('secret-xyz');
    const noSecret = await (await handle(new Request('https://fali.test/cp'), { ...testEnv, TURNSTILE_SITE_KEY: 'k' }, store)).text();
    expect(noSecret).toContain('data-sitekey=""');
    const csp = (await handle(new Request('https://fali.test/cp'), capEnv, store)).headers.get('content-security-policy')!;
    expect(csp).toContain('https://challenges.cloudflare.com');
    expect(csp).toContain('https://cdn.jsdelivr.net');
  });

  it('requires a token, and rejects before checking the password', async () => {
    await resetLock();
    const r = await login({});
    expect(r.status).toBe(400);
    expect((await j(r)).error).toBe('captcha_required');
  });

  it('rejects a failed verification and does not count toward the lockout', async () => {
    const spy = vi.fn(async () => new Response(JSON.stringify({ success: false }), { status: 200 }));
    vi.stubGlobal('fetch', spy);
    for (let i = 0; i < 6; i++) expect((await j(await login({ captcha: 'bad' }))).error).toBe('captcha_failed');
    vi.unstubAllGlobals();
    const user = await testEnv.DB.prepare('SELECT failed_count, locked_until FROM admin_users').first<{ failed_count: number; locked_until: number }>();
    expect(user).toEqual({ failed_count: 0, locked_until: 0 });
  });

  it('accepts a good token (sending secret and response to siteverify), then verifies the password', async () => {
    const spy = vi.fn(async (_url: unknown, init?: RequestInit) => {
      const form = init?.body as FormData;
      expect(form.get('secret')).toBe('secret-xyz');
      expect(form.get('response')).toBe('good-token');
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    });
    vi.stubGlobal('fetch', spy);
    const ok = await login({ captcha: 'good-token' });
    expect(ok.status).toBe(200);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(String(spy.mock.calls[0]![0])).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify');
    const wrong = await login({ captcha: 'good-token', password: 'wrong-password' });
    expect(wrong.status).toBe(401);
    await resetLock();
  });

  it('fails closed when the verification service is unreachable', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new Error('network down');
    });
    const r = await login({ captcha: 'whatever' });
    expect(r.status).toBe(503);
    expect((await j(r)).error).toBe('captcha_unavailable');
  });

  it('is skipped entirely when captcha is not configured', async () => {
    await resetLock();
    expect((await login({}, testEnv)).status).toBe(200);
  });
});