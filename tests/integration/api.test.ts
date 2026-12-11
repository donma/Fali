import { describe, expect, it } from 'vitest';
import { call, dataSig, json, store, tableSig, testEnv, unique } from './helpers';
import { md5 } from '../../src/legacy/sign';
import type { Env } from '../../src/security';
import { StorageError, type Store } from '../../src/storage/keys';

const upd = (o: Record<string, unknown>) => call('/api/Op/Update', o);

describe('GET endpoints', () => {
  it('hello texts', async () => {
    expect(await (await call('/api/Op')).text()).toBe('HELLO, I am Tatakosan Opetator,0');
    expect(await (await call('/api/Qu')).text()).toBe('HELLO, I am Tatakosan Query,0');
    expect(await (await call('/API/qu/')).text()).toBe('HELLO, I am Tatakosan Query,0');
  });
  it('ClearPool token', async () => {
    expect(await (await call('/api/Op/ClearPool?token=bad')).text()).toBe('Token is Error');
    expect(await (await call('/api/Op/ClearPool')).text()).toBe('Token is Error');
    expect(await (await call('/api/Op/ClearPool?token=TEST_CLEAR_TOKEN')).text()).toBe(
      'HELLO, I am Tatakosan Opetator Clear Pool Already,0',
    );
  });
  it('no-store header and 404/405', async () => {
    const r = await call('/api/Op');
    expect(r.headers.get('cache-control')).toBe('no-store');
    expect((await call('/nope')).status).toBe(404);
    expect((await call('/api/Op/Update')).status).toBe(405);
    expect((await call('/api/Op', {})).status).toBe(405);
  });
});

describe('CRUD and read-after-write', () => {
  it('update -> get -> exists -> delete', async () => {
    const id = unique(), g = 'G中', t = 'MainData';
    const u = await json(await upd({ Id: id, Data: '{"a":1}', Ext1: 'x', Group: g, Table: t, Sign: dataSig(t, g, id) }));
    expect(u).toMatchObject({ Content: id.toUpperCase(), Sign: md5(id.toUpperCase()), Status: 'SUCCESS', Code: '200', Message: null });

    const gq = { Table: t, Group: g, Id: id, Sign: dataSig(t, g, id) };
    const got = await json(await call('/api/Qu/GetFullData', gq));
    expect(got.Content).toEqual({ Id: id, Data: '{"a":1}', Ext1: 'x', Ext2: null, Ext3: null, Group: g });

    const ex = await json(await call('/api/Qu/IsDataExist', gq));
    expect(ex.Content).toEqual({ IsInCache: false, IsInStorage: true });

    const d = await json(await call('/api/Op/Delete', gq));
    expect(d).toMatchObject({ Content: id.toUpperCase(), Status: 'SUCCESS' });

    const after = await json(await call('/api/Qu/GetFullData', gq));
    expect(after).toMatchObject({ Content: null, Status: 'SUCCESS', Code: '200', Sign: md5('null') });
    expect((await json(await call('/api/Qu/IsDataExist', gq))).Content).toEqual({ IsInCache: false, IsInStorage: false });
  });

  it('empty Table defaults to maindata; Group/Id case sensitive; Ext null overwrites', async () => {
    const id = unique();
    await upd({ Id: id, Data: 'd', Ext1: 'a', Group: 'g', Sign: dataSig('', 'g', id) });
    await upd({ Id: id, Data: 'd2', Group: 'g', Sign: dataSig('', 'g', id) });
    const q = (gr: string, i: string, t?: string) =>
      call('/api/Qu/GetFullData', { Group: gr, Id: i, Table: t, Sign: dataSig(t ?? 'maindata', gr, i) });
    const r = await json(await q('g', id));
    expect(r.Content).toMatchObject({ Data: 'd2', Ext1: null });
    expect((await json(await q('G', id))).Content).toBeNull();
    expect((await json(await q('g', id.toUpperCase()))).Content).toBeNull();
  });

  it('GetFullData sign matches Newtonsoft form', async () => {
    const id = unique();
    await upd({ Id: id, Data: 'ü"\\\u2028', Group: 'g', Table: 'maindata', Sign: dataSig('maindata', 'g', id) });
    const r = await json(await call('/api/Qu/GetFullData', { Table: 'maindata', Group: 'g', Id: id, Sign: dataSig('maindata', 'g', id) }));
    const expected = `{"Id":"${id}","Data":"ü\\"\\\\\\u2028","Ext1":null,"Ext2":null,"Ext3":null,"Group":"g"}`;
    expect(r.Sign).toBe(md5(expected));
  });

  it('Unicode data round-trips through HTTP escaping', async () => {
    const id = unique(), data = '中文😀<tag>&\'"\n';
    await upd({ Id: id, Data: data, Group: 'g', Sign: dataSig('', 'g', id) });
    const res = await call('/api/Qu/GetFullData', { Group: 'g', Id: id, Sign: dataSig('maindata', 'g', id) });
    const raw = await res.text();
    expect(raw).not.toMatch(/[^\x00-\x7f]/);
    expect((JSON.parse(raw).Content as { Data: string }).Data).toBe(data);
  });

  it('no key collision from separators', async () => {
    const a = unique();
    await upd({ Id: 'c', Data: '1', Group: a + '|b', Sign: dataSig('', a + '|b', 'c') });
    const r = await json(await call('/api/Qu/IsDataExist', { Group: a, Id: 'b|c', Sign: dataSig('maindata', a, 'b|c') }));
    expect(r.Content).toEqual({ IsInCache: false, IsInStorage: false });
  });
});

describe('tables', () => {
  it('create, duplicate create, exists', async () => {
    const t = 'Tbl' + Date.now();
    const q = () => call('/api/Qu/IsTableExisted', { Table: t, Sign: tableSig(t) });
    const before = await json(await q());
    expect(before).toMatchObject({ Content: false, Status: 'SUCCESS', Code: '200', Sign: md5('"False"') });
    for (let i = 0; i < 2; i++) {
      const c = await json(await call('/api/Op/CreateTable', { Table: t, Sign: tableSig(t) }));
      expect(c).toMatchObject({ Content: t.toLowerCase(), Sign: md5(t.toLowerCase()), Status: 'SUCCESS' });
    }
    expect(await json(await q())).toMatchObject({ Content: true, Sign: md5('"True"') });
  });
  it('update into unknown table yields 500 envelope', async () => {
    const id = unique();
    const r = await json(await upd({ Id: id, Data: 'd', Group: 'g', Table: 'missing_tbl', Sign: dataSig('missing_tbl', 'g', id) }));
    expect(r).toMatchObject({ Status: 'ERROR', Code: '500', Content: null });
  });
  it('maindata exists from migration', async () => {
    const r = await json(await call('/api/Qu/IsTableExisted', { Table: 'maindata', Sign: tableSig('maindata') }));
    expect(r.Content).toBe(true);
  });
});

describe('validation & auth', () => {
  it('missing fields (400 before sign check)', async () => {
    expect(await json(await upd({ Id: 'a', Group: 'g' }))).toMatchObject({ Code: '400', Message: 'Group , Id or Data null', Status: 'ERROR', Content: null, Sign: null });
    expect(await json(await call('/api/Op/Delete', { Id: 'a', Group: 'g', Sign: 'x' }))).toMatchObject({ Code: '400', Message: 'Group , Id or Data null' });
    expect(await json(await call('/api/Qu/GetFullData', { Group: 'g' }))).toMatchObject({ Code: '400', Message: 'Group or Id  null' });
    expect(await json(await call('/api/Qu/IsDataExist', { Id: 'g' }))).toMatchObject({ Code: '400', Message: 'Group or Id  null' });
    expect(await json(await call('/api/Op/CreateTable', {}))).toMatchObject({ Code: '400', Message: 'TableName null' });
    expect(await json(await call('/api/Qu/IsTableExisted', { Table: '' }))).toMatchObject({ Code: '400', Message: 'TableName null' });
  });
  it('bad signature -> 403 Not Auth and nothing written', async () => {
    const id = unique();
    const r = await json(await upd({ Id: id, Data: 'd', Group: 'g', Sign: 'bad' }));
    expect(r).toMatchObject({ Code: '403', Message: 'Not Auth', Status: 'ERROR' });
    expect(await store.exists('maindata', 'g', id)).toBe(false);
    const up = await json(await upd({ Id: id, Data: 'd', Group: 'g', Sign: dataSig('', 'g', id).toUpperCase() }));
    expect(up.Code).toBe('403');
  });
  it('Update signature uses the raw Table value', async () => {
    const id = unique();
    const r = await json(await upd({ Id: id, Data: 'd', Group: 'g', Table: '', Sign: dataSig('maindata', 'g', id) }));
    expect(r.Code).toBe('403');
  });
  it('property names are case-insensitive; unknown fields ignored', async () => {
    const id = unique();
    const r = await json(await call('/api/Op/Update', { id, DATA: 'd', group: 'g', sign: dataSig('', 'g', id), extra: 1 }));
    expect(r.Code).toBe('200');
  });
  it('framework-level errors', async () => {
    expect((await call('/api/Op/Update', '{bad')).status).toBe(400);
    expect((await call('/api/Op/Update', 'null')).status).toBe(400);
    expect((await call('/api/Op/Update', { Id: 5 })).status).toBe(400);
    const r = await call('/api/Op/Update', undefined, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '{}' });
    expect(r.status).toBe(415);
  });
  it('oversized body rejected, not truncated', async () => {
    const small = { ...testEnv, MAX_BODY_BYTES: '50' } as Env;
    const r = await call('/api/Op/Update', { Id: 'a', Data: 'x'.repeat(200), Group: 'g' }, {}, small);
    expect(r.status).toBe(413);
  });
  it('fails closed when no signing secret is configured; hello still works', async () => {
    const bare = { DB: testEnv.DB } as Env;
    expect((await call('/api/Op', undefined, {}, bare)).status).toBe(200);
    const r = await json(await call('/api/Op/CreateTable', { Table: 't', Sign: tableSig('t') }, {}, bare));
    expect(r).toMatchObject({ Status: 'ERROR', Code: '500', Message: 'Server misconfigured' });
  });
  it('ClearPool without CLEAR_TOKEN always says Token is Error', async () => {
    const noClear = { DB: testEnv.DB, HASH_TOKEN: 'x' } as Env;
    expect(await (await call('/api/Op/ClearPool?token=', undefined, {}, noClear)).text()).toBe('Token is Error');
    expect(await (await call('/api/Op/ClearPool?token=anything', undefined, {}, noClear)).text()).toBe('Token is Error');
  });
  it('redirects insecure remote http to https', async () => {
    const { handle } = await import('../../src/index');
    const r = await handle(new Request('http://fali.test/api/Op'), testEnv, store);
    expect(r.status).toBe(307);
    expect(r.headers.get('location')).toBe('https://fali.test/api/Op');
  });
});

describe('concurrency', () => {
  it('parallel upserts to the same key keep one row, last committed wins', async () => {
    const id = unique();
    await Promise.all(
      Array.from({ length: 20 }, (_, i) => upd({ Id: id, Data: 'v' + i, Group: 'g', Sign: dataSig('', 'g', id) })),
    );
    const row = await store.get('maindata', 'g', id);
    expect(row?.data).toMatch(/^v\d+$/);
  });
  it('parallel writes to different keys all persist', async () => {
    const ids = Array.from({ length: 20 }, unique);
    await Promise.all(ids.map((id) => upd({ Id: id, Data: id, Group: 'g', Sign: dataSig('', 'g', id) })));
    for (const id of ids) expect((await store.get('maindata', 'g', id))?.data).toBe(id);
  });
});

describe('storage failure', () => {
  const failing: Store = {
    tableExists: () => Promise.reject(new StorageError('overloaded', 'Storage is overloaded')),
    createTable: () => Promise.reject(new StorageError('quota', 'Storage quota exceeded')),
    get: () => Promise.reject(new Error('SQL secret details')),
    exists: () => Promise.reject(new StorageError('timeout', 'Storage timeout')),
    upsert: () => Promise.reject(new StorageError('unknown', 'Storage error')),
    delete: () => Promise.reject(new StorageError('unknown', 'Storage error')),
    getConfig: () => Promise.resolve(null),
  };
  it('maps to ERROR envelope without leaking details and never fakes "not found"', async () => {
    const r = await json(await call('/api/Qu/IsTableExisted', { Table: 't', Sign: tableSig('t') }, {}, testEnv, failing));
    expect(r).toMatchObject({ Status: 'ERROR', Code: '500', Message: 'Storage is overloaded' });
    const g = await json(await call('/api/Qu/GetFullData', { Group: 'g', Id: 'i', Sign: dataSig('maindata', 'g', 'i') }, {}, testEnv, failing));
    expect(g).toMatchObject({ Status: 'ERROR', Code: '500', Message: 'Storage error' });
    expect(JSON.stringify(g)).not.toContain('SQL');
  });
});
