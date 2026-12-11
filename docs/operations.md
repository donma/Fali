# Operations

## Free Plan budget (as of 2026-12-11; re-verify)

Workers 100,000 requests/day, D1 5M rows read/day, 100,000 rows written/day, 500 MB/DB. Shared per account, reset 00:00 UTC.
Plan ≤ 80,000 API calls/day. Alert at 400 MB DB size. Check usage in the Cloudflare dashboard (Workers & D1 analytics);
FALI does not write per-request logs to D1. Measure real `rows_written` per Update on the remote DB and record it here.

## Observability

Structured JSON log per request (errors always; successes sampled by `LOG_SAMPLE`, default 0.01): route, method, status, Legacy code,
durationMs, traceId, storage error class. No Data, Sign, token or query string is logged. Every response carries `X-Trace-Id`.
Platform-level rejections (quota, CPU limit) happen outside the Worker and cannot produce Legacy envelopes.

## Deploy / secrets

See README. Deployment uses only `appsetting.json` (local) via `tools/deploy`. Set Worker secrets `HASH_TOKEN` and `CLEAR_TOKEN`
with `node tools/deploy/deploy.mjs secret <NAME> --authorize`. If `appsetting.json` is ever tracked or leaked: stop, untrack, rotate the token.

## Rotating HashToken / Salt

Admin console -> Security. Values are stored in D1 (pp_settings, key config) and read on every Legacy request (one extra single-row read; no cache, so changes apply instantly). Use *keep old values for seconds* (0 to 2,592,000) to give clients time to switch; the old pair is dropped on the next change. Exports and Time Travel snapshots contain these values.

## Backup and restore

* D1 Time Travel (Free: 7 days): `npx wrangler d1 time-travel info fali-db`.
* Manual export: `npm run backup -- backups/fali-YYYYMMDD.sql` (store outside the repo; `backups/` contains user data).
* Restore SOP: (1) create a scratch DB `fali-restore-test`; (2) `wrangler d1 execute fali-restore-test --remote --file backup.sql`;
  (3) verify counts/hashes; (4) only then restore into production, via Time Travel (`wrangler d1 time-travel restore`) or import. Never drop production first.

## Migration from Azure Table (optional)

1. Export Azure rows to JSONL (`Table, PartitionKey, RowKey, Data, Ext1..3`).
2. `node tools/migration/jsonl-to-sql.mjs export.jsonl out/` → review `out/report.json` (errors, duplicates, content hash).
3. Test on a non-production D1 first. Apply `batch-00000-tables.sql`, then batches in order, with `wrangler d1 execute <db> --remote --file`. Respect the 100k rows/day write budget; the statements are idempotent, so resume from the last applied batch.
4. Freeze old writes, apply the last delta, verify counts and sample/full comparison, then switch clients. Keep the old service read-only until confirmed.

## Rollback

Switch clients back only after reconciling data written to FALI since cutover (export FALI rows, import into Azure); otherwise those writes are lost.

## Load testing

`tests/load/k6.js` (fixed arrival rate). Ladder 10/50/100/200/500 in-flight, 5–10 s steps, 1KB/10KB/100KB values, random vs hot key.
Run only against a test deployment and stop before exhausting the daily quota. Record P50/P95/P99, success RPS, error rate, rows read/written.
No benchmark results exist yet; none are claimed.

## Concurrency notes

Update is one atomic `INSERT … ON CONFLICT DO UPDATE`; success is returned only after D1 commits (no `waitUntil`). A client timeout can leave an
uncertain outcome (write committed, response lost); FALI is not exactly-once.
