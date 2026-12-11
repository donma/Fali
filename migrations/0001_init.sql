CREATE TABLE kv_tables (
  table_name TEXT PRIMARY KEY NOT NULL
) WITHOUT ROWID;

CREATE TABLE kv_data (
  table_name TEXT NOT NULL,
  group_key TEXT NOT NULL,
  id TEXT NOT NULL,
  data TEXT NOT NULL,
  ext1 TEXT,
  ext2 TEXT,
  ext3 TEXT,
  PRIMARY KEY (table_name, group_key, id),
  FOREIGN KEY (table_name) REFERENCES kv_tables(table_name)
) WITHOUT ROWID;

INSERT INTO kv_tables(table_name) VALUES ('maindata');
