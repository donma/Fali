// Offline Azure Table -> D1 migration helper (optional, never imported by the Worker).
// Input: JSONL, one object per line: {"Table","PartitionKey","RowKey","Data","Ext1","Ext2","Ext3"}
// Output: numbered .sql batch files + report.json (counts, content hash, errors). Review, then apply with
//   wrangler d1 execute fali-db --remote --file <batch.sql>
// Usage: node tools/migration/jsonl-to-sql.mjs input.jsonl outDir [batchSize=500]
import { createHash } from 'node:crypto';
import { createReadStream, mkdirSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { join } from 'node:path';

const [input, outDir, size = '500'] = process.argv.slice(2);
if (!input || !outDir) {
  console.error('Usage: node tools/migration/jsonl-to-sql.mjs input.jsonl outDir [batchSize]');
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });
const q = (v) => (v == null ? 'NULL' : "'" + String(v).replaceAll("'", "''") + "'");
const seen = new Set();
const tables = new Set(['maindata']);
const errors = [];
const hash = createHash('sha256');
let batch = [];
let n = 0, files = 0, total = 0;

function flush() {
  if (!batch.length) return;
  writeFileSync(join(outDir, `batch-${String(++files).padStart(5, '0')}.sql`), batch.join('\n') + '\n');
  batch = [];
}

const rl = createInterface({ input: createReadStream(input, 'utf8'), crlfDelay: Infinity });
for await (const line of rl) {
  n++;
  if (!line.trim()) continue;
  let o;
  try { o = JSON.parse(line); } catch { errors.push({ line: n, error: 'invalid json' }); continue; }
  const table = String(o.Table ?? 'maindata').toLowerCase();
  if (!o.PartitionKey || !o.RowKey || o.Data == null || o.Data === '') { errors.push({ line: n, error: 'missing PartitionKey/RowKey/Data' }); continue; }
  if (Buffer.byteLength(o.Data) > 2_000_000) { errors.push({ line: n, error: 'Data exceeds D1 2MB limit' }); continue; }
  const key = JSON.stringify([table, o.PartitionKey, o.RowKey]);
  if (seen.has(key)) { errors.push({ line: n, error: 'duplicate key' }); continue; }
  seen.add(key);
  tables.add(table);
  hash.update(key + '\0' + o.Data + '\0' + (o.Ext1 ?? '') + '\0' + (o.Ext2 ?? '') + '\0' + (o.Ext3 ?? '') + '\n');
  batch.push(
    `INSERT INTO kv_data(table_name,group_key,id,data,ext1,ext2,ext3) VALUES (${q(table)},${q(o.PartitionKey)},${q(o.RowKey)},${q(o.Data)},${q(o.Ext1)},${q(o.Ext2)},${q(o.Ext3)}) ON CONFLICT(table_name,group_key,id) DO UPDATE SET data=excluded.data,ext1=excluded.ext1,ext2=excluded.ext2,ext3=excluded.ext3;`,
  );
  total++;
  if (batch.length >= Number(size)) flush();
}
// All table registrations go in the first file so later batches never violate the foreign key.
const regs = [...tables].filter((t) => t !== 'maindata').map((t) => `INSERT INTO kv_tables(table_name) VALUES (${q(t)}) ON CONFLICT(table_name) DO NOTHING;`);
writeFileSync(join(outDir, 'batch-00000-tables.sql'), regs.join('\n') + '\n');
batch.length && flush();
writeFileSync(join(outDir, 'report.json'), JSON.stringify({ inputLines: n, rows: total, batches: files, tables: [...tables], contentSha256: hash.digest('hex'), errors }, null, 2));
console.log(`rows=${total} batches=${files} errors=${errors.length}. Apply batch-00000-tables.sql first, then batches in order.`);
