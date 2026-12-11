# Compatibility report (Tatakosan commit 416c7c8)

Status: **not release-ready.** The reference .NET service was not run in this environment, so no C# golden
fixtures were recorded. Behaviour below is derived from reading the original source and is verified only against
FALI's own tests. Statuses: PASS (matches source, tested in FALI), BLOCKED (needs reference-run evidence),
APPROVED-DEVIATION (needs user sign-off before release; none are approved yet).

| # | Item | Status | Notes |
|---|---|---|---|
| 1 | Nine routes exist, case-insensitive paths, trailing slash | PASS | tests/integration/api.test.ts |
| 2 | Plain-text GET bodies (`Opetator` typo kept) | PASS | count fixed to 0 |
| 3 | ClearPool `Token is Error` | PASS | Token from `CLEAR_TOKEN` secret |
| 4 | Validation order: empty fields (400) before signature (403) | PASS | per source |
| 5 | Messages `Group , Id or Data null`, `Group or Id  null` (2 spaces), `TableName null`, `Not Auth` | PASS | |
| 6 | Update signs raw Table, then empty → `maindata`; Delete requires Table | PASS | |
| 7 | GetFullData / IsDataExist: empty Table → `maindata` before signing | PASS | |
| 8 | Content/Sign: `Id.ToUpper()`, `Table.ToLower()`, MD5(Content) | PASS | JS `toUpperCase/toLowerCase` vs .NET culture: BLOCKED for exotic Unicode (e.g. Turkish İ/ı, ß) |
| 9 | GetFullData / IsDataExist sign = MD5(Newtonsoft JSON) | BLOCKED | Escaping rules (non-ASCII literal; `\u0085 \u2028 \u2029` escaped; lowercase hex) implemented from knowledge of Newtonsoft defaults, unverified against C# fixtures |
| 10 | IsTableExisted sign = MD5(`"True"`/`"False"`) | PASS | |
| 11 | HTTP JSON: property order Content, Sign, Status, Code, Message, TimeStamp; STJ default escaping (`\uXXXX` for non-ASCII and `<>&'+\``) | BLOCKED | ASP.NET Core System.Text.Json default encoder assumed; verify with recorded responses |
| 12 | Request parsing: case-insensitive names, unknown fields ignored, wrong type / bad JSON / `null` body → 400 problem+json, non-JSON content type → 415, wrong method → 405 | BLOCKED | Body shape of ASP.NET's 400 ProblemDetails is simplified (title/status/traceId) |
| 13 | Update with Ext null overwrites stored Ext (InsertOrReplace semantics) | BLOCKED | Azure SDK / No2verse.AzureTable behaviour unconfirmed (DLL not decompiled) |
| 14 | Update into a non-existent table | BLOCKED | FALI returns Code 500 `The table specified does not exist.` (matches Azure's usual 404 TableNotFound, unconfirmed) |
| 15 | Delete of non-existent row/table | BLOCKED | FALI returns success (idempotent) |
| 16 | IsDataExist / GetFullData on non-existent table | BLOCKED | FALI returns not-found / IsInStorage=false; original may return 500 or swallow (GetFullData swallows in source) |
| 17 | CreateTable duplicate | PASS (assumed) | Idempotent success, matches `createIfNotExists` flag usage |
| 18 | Original field-length limits (Azure Table 64 KB/property) | BLOCKED | FALI accepts up to D1 limits; body cap `MAX_BODY_BYTES` default 1,900,000 → HTTP 413, never truncates |
| 19 | HTTPS redirect: non-local `http` → 307 | PASS | mirrors UseHttpsRedirection |
| 20 | Swagger / NSwag | APPROVED-DEVIATION | Removed on the owner's instruction |
| 21 | Home page / | APPROVED-DEVIATION | Same retro layout, retitled FALI DataStore; owner copyright DONMA 2021 kept; /swagger link replaced by /cp |

| 22 | Admin console /cp, Turnstile login captcha, Monaco editor from CDN | APPROVED-DEVIATION | New, non-Legacy surface requested by the owner; no effect on the nine Legacy routes |

## Deviations requiring user approval

1. **Zero cache** (spec §6): `IsInCache` always `false`; both GET counters always `0`; ClearPool validates the token but clears nothing. Clients relying on cache hits or counts must be confirmed.
2. **IsTableExisted** performs a registry lookup, not the original dummy-row write/delete; a genuine storage fault returns an ERROR envelope instead of `Content=false`. When the table is missing, `Message` is `null` (original returned an SDK exception text).
3. **Storage failures** produce `Code 500` envelopes with sanitized messages (`Storage is overloaded`, `Storage quota exceeded`, `Storage timeout`, `Storage error`); the original surfaced raw exception text.
4. **Default tokens**: no built-in `TATAKOSAN` / `token` defaults. `HASH_TOKEN` and `CLEAR_TOKEN` are mandatory; the Worker returns HTTP 500 if missing. Use the old HASH_TOKEN value to keep existing clients working.
5. **Signature comparison** is constant-time (observable behaviour unchanged).
6. `TimeStamp` is always `null` (original never set it).

## Release gate

Before release: record the reference service's responses (see spec §2) into `tests/fixtures/`, convert every BLOCKED
row to PASS/FAIL, and obtain approval for every deviation above.
