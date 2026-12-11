import { classifyD1Error } from '../storage/d1-store';

export interface AdminUser {
  username: string;
  pw_salt: string;
  pw_hash: string;
  pw_iter: number;
  must_change: number;
  session_key: string;
  failed_count: number;
  locked_until: number;
}

export interface ListRow {
  group_key: string;
  id: string;
  size: number;
  preview: string;
  ext1: string | null;
  ext2: string | null;
  ext3: string | null;
}

export interface FullRow {
  group_key: string;
  id: string;
  data: string;
  ext1: string | null;
  ext2: string | null;
  ext3: string | null;
}

export type Result<T> = { ok: true; value: T } | { ok: false; status: number; error: string; message: string };

const bad = <T>(status: number, error: string, message: string): Result<T> => ({ ok: false, status, error, message });
const good = <T>(value: T): Result<T> => ({ ok: true, value });

export const MAX_LIST = 50;
const MAX_FAILED = 5;
const LOCK_MS = 5 * 60 * 1000;

export class AdminStore {
  constructor(private readonly db: D1Database) {}

  async getUser(username: string): Promise<AdminUser | null> {
    return this.db
      .prepare(
        'SELECT username, pw_salt, pw_hash, pw_iter, must_change, session_key, failed_count, locked_until FROM admin_users WHERE username = ?1',
      )
      .bind(username)
      .first<AdminUser>();
  }

  async recordFailure(username: string, now: number): Promise<void> {
    await this.db
      .prepare(
        `UPDATE admin_users SET
           failed_count = CASE WHEN failed_count + 1 >= ?2 THEN 0 ELSE failed_count + 1 END,
           locked_until = CASE WHEN failed_count + 1 >= ?2 THEN ?3 ELSE locked_until END
         WHERE username = ?1`,
      )
      .bind(username, MAX_FAILED, now + LOCK_MS)
      .run();
  }

  async recordSuccess(username: string): Promise<void> {
    await this.db.prepare('UPDATE admin_users SET failed_count = 0, locked_until = 0 WHERE username = ?1').bind(username).run();
  }

  async setPassword(username: string, salt: string, hash: string, iter: number, sessionKey: string, now: number): Promise<void> {
    await this.db
      .prepare(
        'UPDATE admin_users SET pw_salt=?2, pw_hash=?3, pw_iter=?4, must_change=0, session_key=?5, failed_count=0, locked_until=0, updated_at=?6 WHERE username=?1',
      )
      .bind(username, salt, hash, iter, sessionKey, now)
      .run();
  }

  async rotateSessionKey(username: string, sessionKey: string): Promise<void> {
    await this.db.prepare('UPDATE admin_users SET session_key=?2 WHERE username=?1').bind(username, sessionKey).run();
  }

  async getConfigRaw(): Promise<string | null> {
    const r = await this.db.prepare("SELECT value FROM app_settings WHERE key = 'config'").first<{ value: string }>();
    return r?.value ?? null;
  }

  async saveConfig(json: string, now: number): Promise<void> {
    await this.db
      .prepare("INSERT INTO app_settings(key, value, updated_at) VALUES ('config', ?1, ?2) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at")
      .bind(json, now)
      .run();
  }

  async listTables(): Promise<string[]> {
    const r = await this.db.prepare('SELECT table_name FROM kv_tables ORDER BY table_name').all<{ table_name: string }>();
    return r.results.map((x) => x.table_name);
  }

  async countRows(table: string): Promise<number> {
    const r = await this.db.prepare('SELECT COUNT(*) AS c FROM kv_data WHERE table_name = ?1').bind(table).first<{ c: number }>();
    return r?.c ?? 0;
  }

  async createTable(table: string): Promise<Result<true>> {
    const r = await this.db
      .prepare('INSERT INTO kv_tables(table_name) VALUES (?1) ON CONFLICT(table_name) DO NOTHING')
      .bind(table)
      .run();
    return r.meta.changes === 0 ? bad(409, 'exists', 'Table already exists') : good(true as const);
  }

  async deleteTable(table: string): Promise<Result<true>> {
    if (table === 'maindata') return bad(400, 'protected', 'maindata cannot be deleted');
    const r = await this.db
      .prepare('DELETE FROM kv_tables WHERE table_name = ?1 AND NOT EXISTS (SELECT 1 FROM kv_data WHERE table_name = ?1)')
      .bind(table)
      .run();
    if (r.meta.changes > 0) return good(true as const);
    const exists = await this.db.prepare('SELECT 1 AS x FROM kv_tables WHERE table_name = ?1').bind(table).first();
    return exists ? bad(409, 'not_empty', 'Table still contains data; delete the data first') : bad(404, 'not_found', 'Table not found');
  }

  async list(opts: { table: string; group?: string; idPrefix?: string; cursor?: { group: string; id: string }; limit: number }) {
    const where: string[] = ['table_name = ?'];
    const binds: unknown[] = [opts.table];
    if (opts.group !== undefined) {
      where.push('group_key = ?');
      binds.push(opts.group);
    }
    if (opts.idPrefix) {
      where.push('id >= ? AND id < ?');
      binds.push(opts.idPrefix, opts.idPrefix + '\u{10FFFF}');
    }
    if (opts.cursor) {
      where.push('(group_key > ? OR (group_key = ? AND id > ?))');
      binds.push(opts.cursor.group, opts.cursor.group, opts.cursor.id);
    }
    binds.push(opts.limit + 1);
    const r = await this.db
      .prepare(
        `SELECT group_key, id, length(data) AS size, substr(data, 1, 200) AS preview,
                substr(ext1, 1, 200) AS ext1, substr(ext2, 1, 200) AS ext2, substr(ext3, 1, 200) AS ext3
         FROM kv_data WHERE ${where.join(' AND ')} ORDER BY group_key, id LIMIT ?`,
      )
      .bind(...binds)
      .all<ListRow>();
    const rows = r.results;
    const hasMore = rows.length > opts.limit;
    if (hasMore) rows.pop();
    const last = rows[rows.length - 1];
    return { rows, nextCursor: hasMore && last ? { group: last.group_key, id: last.id } : null };
  }

  async getItem(table: string, group: string, id: string): Promise<FullRow | null> {
    return this.db
      .prepare('SELECT group_key, id, data, ext1, ext2, ext3 FROM kv_data WHERE table_name=?1 AND group_key=?2 AND id=?3')
      .bind(table, group, id)
      .first<FullRow>();
  }

  async createItem(table: string, i: FullRow): Promise<Result<true>> {
    const r = await this.db
      .prepare(
        `INSERT INTO kv_data(table_name, group_key, id, data, ext1, ext2, ext3)
         SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7 FROM kv_tables WHERE table_name = ?1
         ON CONFLICT(table_name, group_key, id) DO NOTHING`,
      )
      .bind(table, i.group_key, i.id, i.data, i.ext1, i.ext2, i.ext3)
      .run();
    if (r.meta.changes > 0) return good(true as const);
    const t = await this.db.prepare('SELECT 1 AS x FROM kv_tables WHERE table_name = ?1').bind(table).first();
    return t ? bad(409, 'exists', 'Item already exists') : bad(404, 'table_not_found', 'Table not found');
  }

  async updateItem(table: string, i: FullRow): Promise<Result<true>> {
    const r = await this.db
      .prepare('UPDATE kv_data SET data=?4, ext1=?5, ext2=?6, ext3=?7 WHERE table_name=?1 AND group_key=?2 AND id=?3')
      .bind(table, i.group_key, i.id, i.data, i.ext1, i.ext2, i.ext3)
      .run();
    return r.meta.changes > 0 ? good(true as const) : bad(404, 'not_found', 'Item not found');
  }

  async deleteItem(table: string, group: string, id: string): Promise<Result<true>> {
    const r = await this.db
      .prepare('DELETE FROM kv_data WHERE table_name=?1 AND group_key=?2 AND id=?3')
      .bind(table, group, id)
      .run();
    return r.meta.changes > 0 ? good(true as const) : bad(404, 'not_found', 'Item not found');
  }
  async dbSize(): Promise<number | null> {
    const r = await this.db.prepare('SELECT 1').run();
    const m = r.meta as { size_after?: number };
    return typeof m.size_after === 'number' ? m.size_after : null;
  }

  async counts(): Promise<{ table_name: string; count: number }[]> {
    const r = await this.db
      .prepare('SELECT t.table_name AS table_name, (SELECT COUNT(*) FROM kv_data d WHERE d.table_name = t.table_name) AS count FROM kv_tables t ORDER BY t.table_name')
      .all<{ table_name: string; count: number }>();
    return r.results;
  }

  async tableExists(table: string): Promise<boolean> {
    return (await this.db.prepare('SELECT 1 AS x FROM kv_tables WHERE table_name = ?1').bind(table).first()) !== null;
  }

  /** Full rows for export. Stops early once ~1M characters of data were collected so responses stay small. */
  async exportPage(table: string, cursor: { group: string; id: string } | undefined, limit: number) {
    const where = cursor ? 'table_name = ?1 AND (group_key > ?2 OR (group_key = ?2 AND id > ?3))' : 'table_name = ?1';
    const stmt = this.db.prepare(
      `SELECT group_key, id, data, ext1, ext2, ext3 FROM kv_data WHERE ${where} ORDER BY group_key, id LIMIT ${cursor ? '?4' : '?2'}`,
    );
    const r = await (cursor ? stmt.bind(table, cursor.group, cursor.id, limit + 1) : stmt.bind(table, limit + 1)).all<FullRow>();
    const rows: FullRow[] = [];
    let chars = 0;
    let more = false;
    for (const row of r.results) {
      if (rows.length >= limit || (rows.length > 0 && chars + row.data.length > 1_000_000)) {
        more = true;
        break;
      }
      rows.push(row);
      chars += row.data.length;
    }
    const last = rows[rows.length - 1];
    return { rows, nextCursor: more && last ? { group: last.group_key, id: last.id } : null };
  }

  async importRows(table: string, rows: FullRow[], overwrite: boolean): Promise<number> {
    const sql = overwrite
      ? `INSERT INTO kv_data(table_name, group_key, id, data, ext1, ext2, ext3) VALUES (?1,?2,?3,?4,?5,?6,?7)
         ON CONFLICT(table_name, group_key, id) DO UPDATE SET data=excluded.data, ext1=excluded.ext1, ext2=excluded.ext2, ext3=excluded.ext3`
      : `INSERT INTO kv_data(table_name, group_key, id, data, ext1, ext2, ext3) VALUES (?1,?2,?3,?4,?5,?6,?7)
         ON CONFLICT(table_name, group_key, id) DO NOTHING`;
    const results = await this.db.batch(rows.map((r) => this.db.prepare(sql).bind(table, r.group_key, r.id, r.data, r.ext1, r.ext2, r.ext3)));
    return results.reduce((n, x) => n + (x.meta.changes ?? 0), 0);
  }

  async deleteMany(table: string, keys: { group: string; id: string }[]): Promise<number> {
    const results = await this.db.batch(
      keys.map((k) => this.db.prepare('DELETE FROM kv_data WHERE table_name=?1 AND group_key=?2 AND id=?3').bind(table, k.group, k.id)),
    );
    return results.reduce((n, x) => n + (x.meta.changes ?? 0), 0);
  }
}

export function storageMessage(e: unknown): string {
  return classifyD1Error(e).message;
}
