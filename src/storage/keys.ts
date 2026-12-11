export interface DataRow {
  group_key: string;
  id: string;
  data: string;
  ext1: string | null;
  ext2: string | null;
  ext3: string | null;
}

export interface UpsertInput {
  table: string;
  group: string;
  id: string;
  data: string;
  ext1: string | null;
  ext2: string | null;
  ext3: string | null;
}

export type StorageErrorKind = 'not_found_table' | 'overloaded' | 'quota' | 'timeout' | 'unknown';

export class StorageError extends Error {
  constructor(
    public readonly kind: StorageErrorKind,
    message: string,
  ) {
    super(message);
  }
}

export interface Store {
  tableExists(table: string): Promise<boolean>;
  createTable(table: string): Promise<void>;
  get(table: string, group: string, id: string): Promise<DataRow | null>;
  exists(table: string, group: string, id: string): Promise<boolean>;
  upsert(input: UpsertInput): Promise<void>;
  delete(table: string, group: string, id: string): Promise<void>;
  /** Raw JSON of app_settings 'config', or null if never saved in the admin console. */
  getConfig(): Promise<string | null>;
}
