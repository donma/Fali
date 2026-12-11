# FALI DataStore — API Guide (for developers and coding agents)

Base URL: `{{BASE_URL}}`

FALI is a persistent key-value store running on Cloudflare Workers + D1. It is wire-compatible with the Tatakosan DataStore API:
clients written for Tatakosan work unchanged once the base URL is switched. Every write that returns SUCCESS is already committed to the database.
There is **no cache**: reads always return the latest committed value.

A Traditional Chinese version of this guide is available at `{{BASE_URL}}/cp/docs.zh-tw.md` (and in the admin console, API Guide page).

## TL;DR for AI agents (read this first)

1. Every POST needs a `Sign`: `MD5(content + Salt)` as lower-case hex. **The default Salt is `no2don`**; ask the operator for the HashToken.
2. Data endpoints (Update / Delete / GetFullData / IsDataExist) sign `Table + Group + Id + "," + HashToken`; table endpoints (CreateTable / IsTableExisted) sign `Table + "," + HashToken`.
3. **Business results are always HTTP 200**: check the response `Status` and `Code` (`SUCCESS` / `200` means success), never just the HTTP status.
4. `Table` is stored lower-cased; `Group` / `Id` are **case-sensitive**. `maindata` exists; any other table needs `CreateTable` first.
5. `Update` needs a non-empty string `Data`; omitting `Ext1-3` (or sending `null`) clears them.
6. There is no cache and no list/scan API. Browse data in the admin console at `{{BASE_URL}}/cp`.
7. Always use HTTPS.

## 1. Data model

* **Table**: logical namespace. Stored lower-cased. `maindata` always exists. Other tables must be created with `CreateTable` before use.
* **Group** (partition) and **Id** (row key): together identify an item inside a table. Case-sensitive, stored exactly as sent.
* **Data**: required, non-empty string (store JSON as a string if you like; FALI never parses it).
* **Ext1, Ext2, Ext3**: optional strings. An update that omits them (or sends null) **clears** them.

Item key = (Table lower-cased, Group, Id). Different Group/Id values never collide, even if they contain `|` or other separators.

## 2. Signing (required on every POST)

`MD5(x)` below means: lower-case hex of MD5 over the UTF-8 bytes of `x + Salt`. The default `Salt` is `no2don`, the value the original clients use. The operator can change it in the admin console (Security tab), so ask the operator for the current Salt and use it for **both** request signing and verifying response `Sign` values.

`HashToken` is the shared secret on the server: the value saved in the admin console if there is one, otherwise the `HASH_TOKEN` Worker secret. Ask the operator for it and never ship it in public client code. It is used only for request signatures; response signatures use `Salt` only.

| Endpoint | Sign |
|---|---|
| CreateTable, IsTableExisted | `MD5(Table + "," + HashToken)` |
| Update, Delete, GetFullData, IsDataExist | `MD5(Table + Group + Id + "," + HashToken)` |

Rules that matter:
* Sign with the **Table exactly as sent** (not lower-cased). For GetFullData/IsDataExist an empty or missing Table is treated as `maindata` *before* signing, so sign with `maindata`. For **Update**, sign with the Table as sent (an empty/missing Table is signed as the empty string, and data is stored in `maindata`).
* Sign comparison is exact: lower-case hex.
* The signature does not cover Data/Ext values, has no timestamp and no nonce. Always use HTTPS.

### Code samples

JavaScript (Node 18+ / Workers with `nodejs_compat`):
```js
import { createHash } from 'node:crypto';
const SALT = 'no2don'; // default; use the operator's Salt if changed
const md5 = (s) => createHash('md5').update(s + SALT, 'utf8').digest('hex');
const signData = (table, group, id, token) => md5(table + group + id + ',' + token);
const signTable = (table, token) => md5(table + ',' + token);
```

Python:
```python
import hashlib
def md5(s): return hashlib.md5((s + "no2don").encode("utf-8")).hexdigest()
def sign_data(table, group, id_, token): return md5(table + group + id_ + "," + token)
def sign_table(table, token): return md5(table + "," + token)
```

C#:
```csharp
static string ToMD5(this string input, string salt = "no2don") {
  using var md5 = System.Security.Cryptography.MD5.Create();
  return string.Concat(md5.ComputeHash(System.Text.Encoding.UTF8.GetBytes(input + salt)).Select(b => b.ToString("x2")));
}
// sign = (table + group + id + "," + hashToken).ToMD5()
```

## 3. HTTP conventions

* POST endpoints take `Content-Type: application/json`. Property names are case-insensitive; unknown properties are ignored; all values must be strings or null.
* Paths are case-insensitive and tolerate a trailing slash.
* **Business results are always HTTP 200** with an envelope. Check `Status` / `Code`, not the HTTP status.
* Framework-level problems use real HTTP codes: 400 (malformed JSON / wrong value types / body is `null`), 405 (wrong method), 413 (body too large, never truncated), 415 (not JSON).
* Plain `http://` requests are redirected (307) to `https://`.

### Response envelope

```json
{"Content": <value>, "Sign": "<md5 or null>", "Status": "SUCCESS|ERROR", "Code": "200|400|403|500", "Message": null, "TimeStamp": null}
```

| Code | Meaning | Message |
|---|---|---|
| 200 | success | null |
| 400 | missing field | `Group , Id or Data null` (Update, Delete) · `Group or Id  null` (GetFullData, IsDataExist; two spaces) · `TableName null` (tables) |
| 403 | bad signature | `Not Auth` |
| 500 | storage failure or unknown table on Update | sanitized text, e.g. `The table specified does not exist.`, `Storage is overloaded`, `Storage error` |

Validation order: required fields (400) first, then signature (403), then the database.

The response `Sign` lets clients verify the reply: for Update/Delete it is `MD5(Content)`, for CreateTable `MD5(Content)`, for IsTableExisted `MD5("\"True\"")` or `MD5("\"False\"")` (the JSON string, not a boolean), for GetFullData/IsDataExist `MD5(JSON of Content)` using compact JSON with property order as documented below.

## 4. Endpoints

### GET /api/Op  ·  GET /api/Qu
Health text: `HELLO, I am Tatakosan Opetator,0` and `HELLO, I am Tatakosan Query,0` (spelling is intentional, kept for compatibility; the trailing 0 is a fixed cache count).

### GET /api/Op/ClearPool?token=…
Uses the CLEAR_TOKEN Worker secret (optional; if unset the endpoint always answers Token is Error). Returns `HELLO, I am Tatakosan Opetator Clear Pool Already,0` for the right token, otherwise `Token is Error`. FALI has no cache, so nothing is cleared.

### POST /api/Op/CreateTable
Request: `{"Table":"orders","Sign":"…"}` → `Content` = table lower-cased. Creating an existing table succeeds (idempotent).

### POST /api/Qu/IsTableExisted
Request: `{"Table":"orders","Sign":"…"}` → `Content` is boolean `true`/`false`.

### POST /api/Op/Update   (insert or replace)
Request: `{"Table":"orders","Group":"2026","Id":"a1","Data":"…","Ext1":"…","Ext2":null,"Ext3":null,"Sign":"…"}`
Success: `Content` = `Id.ToUpper()`, e.g. `"A1"`. Table empty → `maindata`. The table must exist (else Code 500).

### POST /api/Op/Delete
Request: `{"Table":"orders","Group":"2026","Id":"a1","Sign":"…"}` (Table is **required** here). Success: `Content` = `Id.ToUpper()`. Deleting a non-existing item also succeeds.

### POST /api/Qu/GetFullData
Request: `{"Table":"orders","Group":"2026","Id":"a1","Sign":"…"}`
Success: `Content` = `{"Id":"a1","Data":"…","Ext1":"…","Ext2":null,"Ext3":null,"Group":"2026"}` (this property order) or `null` when no such item (still SUCCESS).

### POST /api/Qu/IsDataExist
Same request as GetFullData. `Content` = `{"IsInCache":false,"IsInStorage":true}`. `IsInCache` is always false (no cache).

### Example (curl, bash)
```bash
TOKEN='your-hash-token'; T=orders; G=2026; I=a1
SIGN=$(printf '%s' "${T}${G}${I},${TOKEN}no2don" | md5sum | cut -d' ' -f1)
curl -s {{BASE_URL}}/api/Op/Update -H 'Content-Type: application/json' \
  -d "{\"Table\":\"$T\",\"Group\":\"$G\",\"Id\":\"$I\",\"Data\":\"hello\",\"Sign\":\"$SIGN\"}"
```

## 5. Behaviour notes and limits

* Concurrent updates to the same key: the last committed write wins; there is no versioning or compare-and-set.
* A client timeout may hide a write that did commit. Retrying Update is safe (idempotent); retry Delete likewise.
* Max request body ≈ 1.9 MB (D1 row limit is 2 MB). Larger requests get HTTP 413.
* Free Cloudflare plan budget is shared per account (≈100,000 requests/day). Over-quota requests are rejected by the platform before FALI runs.
* No list/scan API exists for clients. Use the admin console to browse data.

## 6. Admin console

Open `{{BASE_URL}}/cp`. First login: `admin` / `root`; you are forced to choose a new password (min 8 chars). Five wrong passwords lock the account for 5 minutes. When Cloudflare Turnstile is configured (`TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET`), the login also requires a human-verification token (`captcha` field); a failed captcha does not count toward the lockout. Sessions last 8 hours and end on password change or logout.

The admin UI (Traditional Chinese by default, English switch; light/dark theme; responsive) has these pages:
- **Overview**: table count, database size, signing-secret sources, optional per-table row counts.
- **Data**: browse/search/create/edit/delete items, bulk delete, Import (JSON or CSV; Azure `PartitionKey`/`RowKey` names accepted), Export (JSON or CSV). The Data field uses the Monaco editor (loaded on demand from jsDelivr, with a plain-text fallback), with JSON detection, format/minify and ready-to-copy code snippets (curl, JavaScript, C#, Python).
- **API Tools**: computes signatures with the current HashToken/Salt, sends real requests to this server and verifies the response `Sign`.
- **Security**: change HashToken and Salt (changes apply immediately to every Legacy request, no cache).
- **API Guide**: this document.

Keyboard shortcuts: `/` search, `n` new item, `?` help.

### Admin HTTP API (cookie session; used by the UI)
All paths below are under `{{BASE_URL}}`. Mutating requests (POST/PUT/DELETE) must send header `X-FALI-Admin: 1`, and Origin (if present) must match the host. Errors are JSON `{ "error": "<code>", "message": "…" }` with real HTTP status codes.

| Method | Path | Notes |
|---|---|---|
| POST | `/cp/api/login` | `{username,password}` → sets `fali_session` cookie |
| POST | `/cp/api/logout` | invalidates all sessions |
| GET | `/cp/api/me` | `{username, mustChangePassword}` |
| POST | `/cp/api/change-password` | `{oldPassword,newPassword}` |
| GET | `/cp/api/tables` | `{tables:[…]}` |
| POST | `/cp/api/tables` | `{name}` → 201, 409 if exists |
| DELETE | `/cp/api/tables?name=` | only if empty; not `maindata` |
| GET | `/cp/api/tables/count?name=` | row count (reads every row; use sparingly) |
| GET | `/cp/api/data?table=&group=&idPrefix=&limit=&cursorGroup=&cursorId=` | keyset paging, limit ≤ 50, `idPrefix` requires `group`; returns `{rows, nextCursor}`; data shown as 200-char preview |
| GET | `/cp/api/item?table=&group=&id=` | full item |
| POST | `/cp/api/item?table=` | create `{group,id,data,ext1,ext2,ext3}` → 409 if exists |
| PUT | `/cp/api/item?table=` | update existing → 404 if missing |
| DELETE | `/cp/api/item?table=&group=&id=` | 404 if missing |
| GET | `/cp/api/settings` | {configured, hashToken:{source,value}, salt:{source,value}, previous:{active,until}, updatedAt, clearPoolEnabled}; the current HashToken and Salt are returned in plain text to the logged-in admin (the overview endpoint never includes them) |
| PUT | `/cp/api/settings` | `{password, hashToken?, salt?, graceSeconds?}`: requires the login password; empty fields are kept; `graceSeconds` (0-2592000, default 0) keeps the previous HashToken/Salt pair valid for that many seconds |
| GET | `/cp/docs.md` | this guide (English) |
| GET | `/cp/docs.zh-tw.md` | this guide (Traditional Chinese) |
| GET | `/cp/api/overview` | `{version, tables, dbSizeBytes, signing:{…}}` |
| GET | `/cp/api/stats/counts` | rows per table (reads every row; use sparingly) |
| GET | `/cp/api/export?table=&limit=&cursorGroup=&cursorId=` | full rows, keyset paging, limit ≤ 100 (stops early after ~1M characters); returns `{rows, nextCursor}` |
| POST | `/cp/api/import` | `{table, mode:"skip"\|"overwrite", rows:[{group,id,data,ext1,ext2,ext3}]}` (1-100 rows, atomic batch) → `{processed, changed}`; 404 if the table does not exist |
| POST | `/cp/api/items/delete` | `{table, keys:[{group,id}]}` (1-50 keys) → `{deleted}` |
| POST | `/cp/api/tools/sign` | `{endpoint, table, group, id}` → `{sign}` using the current HashToken/Salt (the secret is never returned) |
| POST | `/cp/api/tools/verify` | `{endpoint, response}` → `{valid, expected}` checks a Legacy response `Sign` |

Browsing costs D1 rows read: each listed row counts. Keep pages small on the free plan.

## 7. Checklist for an integrating agent

1. Obtain base URL and `HashToken` from the operator.
2. `GET /api/Op` must return the HELLO text.
3. `CreateTable` for each logical table you need (once). `maindata` already exists.
4. Sign every POST exactly as in §2; verify with a Update → GetFullData round trip.
5. Treat HTTP 200 + `Status:"ERROR"` as failures; log `Code` and `Message`.
6. Do not rely on cache semantics (`IsInCache` is always false).
