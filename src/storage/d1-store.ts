import { StorageError, type DataRow, type Store, type UpsertInput } from './keys';

export function classifyD1Error(e: unknown): StorageError {
  if (e instanceof StorageError) return e;
  const msg = e instanceof Error ? e.message : String(e);
  const lower = msg.toLowerCase();
  if (lower.includes('overloaded')) return new StorageError('overloaded', 'Storage is overloaded');
  if (lower.includes('quota') || lower.includes('limit exceeded')) return new StorageError('quota', 'Storage quota exceeded');
  if (lower.includes('timeout') || lower.includes('timed out')) return new StorageError('timeout', 'Storage timeout');
  return new StorageError('unknown', 'Storage error');
}

const READ_RETRIES = 2;

export class D1Store implements Store {
  constructor(private readonly db: D1Database) {}

  private async read<T>(fn: () => Promise<T>): Promise<T> {
    let last: unknown;
    for (let i = 0; i <= READ_RETRIES; i++) {
      try {
        return await fn();
      } catch (e) {
        last = e;
        const k = classifyD1Error(e).kind;
        if (k === 'quota') break;
      }
    }
    throw classifyD1Error(last);
  }

  private async write<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (e) {
      throw classifyD1Error(e);
    }
  }

  getConfig(): Promise<string | null> {
    return this.read(async () => {
      const r = await this.db.prepare("SELECT value FROM app_settings WHERE key = 'config'").first<{ value: string }>();
      return r?.value ?? null;
    });
  }

  tableExists(table: string): Promise<boolean> {
    return this.read(async () => {
      const r = await this.db.prepare('SELECT 1 AS x FROM kv_tables WHERE table_name = ?1 LIMIT 1').bind(table).first();
      return r !== null;
    });
  }

  createTable(table: string): Promise<void> {
    return this.write(async () => {
      await this.db.prepare('INSERT INTO kv_tables(table_name) VALUES (?1) ON CONFLICT(table_name) DO NOTHING').bind(table).run();
    });
  }

  get(table: string, group: string, id: string): Promise<DataRow | null> {
    return this.read(() =>
      this.db
        .prepare('SELECT group_key, id, data, ext1, ext2, ext3 FROM kv_data WHERE table_name = ?1 AND group_key = ?2 AND id = ?3')
        .bind(table, group, id)
        .first<DataRow>(),
    );
  }

  exists(table: string, group: string, id: string): Promise<boolean> {
    return this.read(async () => {
      const r = await this.db
        .prepare('SELECT 1 AS x FROM kv_data WHERE table_name = ?1 AND group_key = ?2 AND id = ?3 LIMIT 1')
        .bind(table, group, id)
        .first();
      return r !== null;
    });
  }

  upsert(i: UpsertInput): Promise<void> {
    return this.write(async () => {
      const res = await this.db
        .prepare(
          `INSERT INTO kv_data(table_name, group_key, id, data, ext1, ext2, ext3)
           SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7 FROM kv_tables WHERE table_name = ?1
           ON CONFLICT(table_name, group_key, id) DO UPDATE SET
             data = excluded.data, ext1 = excluded.ext1, ext2 = excluded.ext2, ext3 = excluded.ext3`,
        )
        .bind(i.table, i.group, i.id, i.data, i.ext1, i.ext2, i.ext3)
        .run();
      if (res.meta.changes === 0) {
        throw new StorageError('not_found_table', 'The table specified does not exist.');
      }
    });
  }

  delete(table: string, group: string, id: string): Promise<void> {
    return this.write(async () => {
      await this.db
        .prepare('DELETE FROM kv_data WHERE table_name = ?1 AND group_key = ?2 AND id = ?3')
        .bind(table, group, id)
        .run();
    });
  }
}
