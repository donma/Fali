# FALI DataStore

> **FALI** 取自阿美族語 *fali*,意思是「**風**」。
> 跑在 Cloudflare 邊緣網路上的持久化 Key-Value API 伺服器,與 [Tatakosan](https://github.com/donma/Tatakosan) 相容。

[English summary](#english-summary) ・ [名稱由來](#名稱由來) ・ [功能特色](#功能特色) ・ [安裝與部署](#安裝與部署) ・ [使用方式](#使用方式) ・ [後台管理 /cp](#後台管理-cp) ・ [設定參考](#設定參考)

---

## 名稱由來

**FALI** 來自臺灣原住民族**阿美族**(Pangcah / ʼAmis)的語言,*fali* 的意思是「**風**」。

- 阿美族語辭典與原住民族語言研究發展基金會的族語詞表都收錄 *fali* = 風(例如 *ma-fali* 〔刮風〕)。
- 花蓮的「Fali Fali 音樂節」也以此命名,官方說明為「*fali* 是阿美族語『風』的意思」。

> 阿美族人口為臺灣原住民族之冠,自稱 *Pangcah*(人、同族人),「阿美」(*ʼAmis*,意指「北方」)則是外界較熟知的稱呼。

**命名寓意**:風輕盈、無所不在、不受邊界限制。FALI 同樣輕量、沒有自己的伺服器,直接跑在 Cloudflare 全球邊緣網路上,資料像風一樣隨處可達。

---

## 這是什麼

FALI 是一個**只靠一支 Cloudflare Worker 加一顆 D1 資料庫**實現的持久化 Key-Value 服務。

它完整保留 [Tatakosan](https://github.com/donma/Tatakosan) 的九個 API、資料格式與 MD5 簽章機制,所以**既有的 Client 只要把網址換成 FALI 就能用**,不需要改程式。原本 Tatakosan 需要自己的伺服器加 Azure Table Storage,FALI 則不需要任何伺服器,Cloudflare **Free Plan** 即可運作。

```
Client ──(HTTPS + MD5 簽章)──▶ Cloudflare Worker (FALI) ──▶ D1 (SQLite)
                                      │
                                      └── /cp  後台管理介面 (雙語、響應式、深淺色)
```

---

## 功能特色

**相容性與核心**
- 保留 Tatakosan 全部 **9 個 API**(`/api/Op/*`、`/api/Qu/*`)、DTO、簽章與純文字訊息。
- **成功即已提交**:回傳成功時資料一定已寫入 D1,沒有背景寫入佇列。
- **無應用層快取**:讀取永遠是最新值,不會回傳過期資料(`IsInCache` 恆為 `false`)。
- 只用 **Workers + D1**,不依賴 KV、R2、Durable Objects、Azure 或任何付費服務。
- TypeScript strict、無執行期相依套件、整個 Worker 壓縮後約 42 KB。

**後台管理(`/cp`)**
- 繁體中文(預設)/ English 切換,淺色 / 深色主題,手機到桌機的響應式版面。
- **總覽**:資料表數量、資料庫大小、簽章來源、各資料表筆數。
- **資料管理**:分頁瀏覽、搜尋、新增 / 編輯 / 刪除、批次刪除、JSON / CSV **匯入與匯出**。
- **Monaco 編輯器**:Data 欄位自動辨識 JSON、語法高亮、格式化 / 壓縮、一鍵複製。
- **API 簽章測試工具**:自動算簽章、直接送出請求、驗證回應簽章,並產生 curl / JavaScript / C# / Python 範例(範例會帶入後台目前設定的 HashToken 與 Salt)。
- **安全設定**:線上修改 HashToken 與 Salt,支援舊值保留期(秒)。
- **API 文件**:內建給開發者與 AI coding agent 的完整指南(繁體中文版與英文版),可預覽、下載、一鍵複製當 prompt。
- 登入保護:預設帳密強制改密碼、PBKDF2-SHA256 雜湊、連續錯誤鎖定、**Cloudflare Turnstile** 人機驗證、CSRF 防護、CSP。

---

## 安裝與部署

### 需求

| 項目 | 說明 |
|---|---|
| Node.js | 20 以上(開發環境使用 24) |
| Cloudflare 帳號 | **Free Plan 即可**。部署在付費帳號上會依用量計費 |
| Cloudflare API Token | 見下方「建立 API Token」 |
| Git | 取得原始碼 |

### 1. 取得原始碼並安裝相依套件

```bash
git clone https://github.com/donma/Fali.git
cd Fali
npm ci
```

### 2. 驗證本機環境

```bash
npm run test:all     # 型別檢查 + 在 Workers 執行環境跑測試 + 機密隔離檢查
```

### 3. 建立 Cloudflare API Token 與本機憑證檔

1. 到 Cloudflare Dashboard → **My Profile → API Tokens → Create Token**,建立**只限你的帳號**的自訂 Token,最小權限建議:
   - Account → **Workers Scripts: Edit**
   - Account → **D1: Edit**
   - Account → **Account Settings: Read**(部署工具用來確認帳號)
   - (選用)Account → **Turnstile: Edit**(想用 API 建立登入驗證小工具時)
2. 在 Dashboard 右側(或網址 `dash.cloudflare.com/<這串>/...`)找到 **Account ID**。
3. 複製憑證範本並填入:

```bash
cp appsetting.example.json appsetting.json     # Windows: copy appsetting.example.json appsetting.json
```

```json
{
  "Cloudflare": {
    "AccountId": "你的 Account ID",
    "ApiToken": "你的 API Token"
  }
}
```

> `appsetting.json` 已被 `.gitignore` 排除,**只在你的電腦上使用**,不會被部署、打包或提交。請勿把 Token 貼到聊天、Issue 或任何公開位置。

### 4. 預檢(不會改動雲端)

```bash
npm run deploy:check
```

會檢查:憑證檔格式、Git 排除設定、帳號是否正確、是否已有 `fali-db`、型別檢查、測試、打包內容不含憑證。任何一項失敗都會安全停止且不顯示 Token。

### 5. 部署

```bash
npm run deploy:cf -- --authorize --create-db
```

- `--authorize`:明確授權遠端變更(沒有它工具只會預檢)。
- `--create-db`:允許在帳號內建立 `fali-db`;已存在時不會重複建立。

流程:確認帳號 → 建立 D1 → 寫入 `wrangler.jsonc` 的 `database_id` → 套用遠端 migration → 部署 Worker → 冒煙測試 `GET /api/Op`。

部署成功後網址為 `https://<Worker 名稱>.<你的帳號子網域>.workers.dev`。Worker 名稱預設是 `falidb`,可改 `wrangler.jsonc` 的 `name`(同時修改 `tools/deploy/deploy.mjs` 開頭的 `WORKER`)。

### 6. 設定簽章密鑰與後台密碼(重要)

**簽章密鑰(HashToken)** 必須和你現有 Client 簽章用的值一致。兩種設定方式擇一:

```bash
# 方式 A:Worker secret(部署工具會提示你輸入,不會出現在命令列)
node tools/deploy/deploy.mjs secret HASH_TOKEN --authorize
```

或 **方式 B**:登入後台 `/cp` → 「安全設定」直接填入(存在 D1,可隨時線上修改)。

然後:

1. 開啟 `https://你的網址/cp`,用預設帳密 **`admin` / `root`** 登入,系統會**強制你立刻改密碼**。
2. 確認 `GET https://你的網址/api/Op` 回傳 `HELLO, I am Tatakosan Opetator,0`。

### 7.(建議)啟用登入人機驗證 Cloudflare Turnstile

1. Dashboard → **Turnstile → Add widget**,Hostname 填你的網域(如 `xxx.workers.dev`)。
2. 把 **Site Key**(公開)填入 `wrangler.jsonc` 的 `vars.TURNSTILE_SITE_KEY`。
3. 設定密鑰:`node tools/deploy/deploy.mjs secret TURNSTILE_SECRET --authorize`
4. 重新部署。兩個值都設定後,登入頁才會要求驗證;缺任何一個則自動略過。

> 本機開發可使用 Cloudflare 官方測試金鑰:Site Key `1x00000000000000000000AA`、Secret `1x0000000000000000000000000000000AA`(寫在 `.dev.vars`)。

### 手動部署(不使用部署工具)

```bash
npx wrangler login                                   # 或設定 CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID 環境變數
npx wrangler d1 create fali-db                       # 把輸出的 database_id 填進 wrangler.jsonc
npx wrangler d1 migrations apply fali-db --remote
npx wrangler secret put HASH_TOKEN
npx wrangler deploy
```

### 本機開發

```bash
# .dev.vars(已被 gitignore,請勿提交)
HASH_TOKEN=TATAKOSAN

npx wrangler d1 migrations apply fali-db --local
npm run dev            # http://localhost:8787
```

---

## 使用方式

### 資料模型

| 概念 | 說明 |
|---|---|
| **Table** | 邏輯資料表,儲存時一律轉小寫。`maindata` 永遠存在,其他資料表須先 `CreateTable` |
| **Group**(分區) + **Id** | 在同一個 Table 內唯一識別一筆資料。**區分大小寫**,原樣儲存 |
| **Data** | 必填、非空字串(可存 JSON 字串,FALI 不會解析它) |
| **Ext1 / Ext2 / Ext3** | 選填字串。更新時省略或傳 `null` 會**清除**舊值 |

### 簽章(每個 POST 都必須)

```
MD5(x) = 小寫十六進位( MD5( UTF8( x + Salt ) ) )        # Salt 預設為 "no2don"
```

| 端點 | Sign |
|---|---|
| `CreateTable`、`IsTableExisted` | `MD5(Table + "," + HashToken)` |
| `Update`、`Delete`、`GetFullData`、`IsDataExist` | `MD5(Table + Group + Id + "," + HashToken)` |

規則:
- 簽章用的 **Table 是原樣傳入的值**(不轉小寫)。`GetFullData` / `IsDataExist` 的 Table 為空時視為 `maindata`,並**先於簽章**處理;`Update` 的 Table 為空時簽章用空字串,資料存入 `maindata`。
- `Delete` 的 Table **必填**。
- **回應簽章只用 Salt、不含 HashToken**,可用來驗證回應(見下表)。
- 簽章不涵蓋 Data / Ext、沒有時間戳與 nonce,**請務必使用 HTTPS**。

### 九個 API

| 方法 | 路徑 | 請求欄位 | 成功時的 Content |
|---|---|---|---|
| GET | `/api/Op` | — | 純文字 `HELLO, I am Tatakosan Opetator,0` |
| GET | `/api/Op/ClearPool?token=` | — | 純文字(FALI 沒有快取,不會清除任何東西) |
| POST | `/api/Op/Update` | Table, Group, Id, Data, Ext1-3, Sign | `Id.ToUpper()` |
| POST | `/api/Op/Delete` | Table, Group, Id, Sign | `Id.ToUpper()` |
| POST | `/api/Op/CreateTable` | Table, Sign | `Table.ToLower()` |
| GET | `/api/Qu` | — | 純文字 `HELLO, I am Tatakosan Query,0` |
| POST | `/api/Qu/IsTableExisted` | Table, Sign | `true` / `false` |
| POST | `/api/Qu/GetFullData` | Table, Group, Id, Sign | 資料物件或 `null` |
| POST | `/api/Qu/IsDataExist` | Table, Group, Id, Sign | `{IsInCache:false, IsInStorage:bool}` |

(純文字裡的 `Opetator` 拼字為相容性刻意保留。)

### 回應格式

業務結果**一律 HTTP 200**,請檢查 `Status` / `Code`,不要只看 HTTP 狀態:

```json
{"Content":"A1","Sign":"…","Status":"SUCCESS","Code":"200","Message":null,"TimeStamp":null}
```

| Code | 意義 | Message |
|---|---|---|
| 200 | 成功 | `null` |
| 400 | 缺必填欄位 | `Group , Id or Data null`(Update / Delete)・`Group or Id  null`(查詢類,兩個空格)・`TableName null` |
| 403 | 簽章錯誤 | `Not Auth` |
| 500 | 儲存層錯誤,或對不存在的 Table 做 Update | 已淨化的簡短訊息 |

框架層錯誤使用真實狀態碼:`400`(JSON 格式或型別錯誤)、`405`、`413`(超過 body 上限,不會截斷)、`415`(非 JSON)。

### 範例

**curl(bash)**

```bash
TOKEN='你的HashToken'; SALT='no2don'; T=maindata; G=users; I=u1
SIGN=$(printf '%s' "${T}${G}${I},${TOKEN}${SALT}" | md5sum | cut -d' ' -f1)

curl -s https://你的網址/api/Op/Update \
  -H 'Content-Type: application/json' \
  -d "{\"Table\":\"$T\",\"Group\":\"$G\",\"Id\":\"$I\",\"Data\":\"{\\\"name\\\":\\\"Amy\\\"}\",\"Sign\":\"$SIGN\"}"
```

**JavaScript(Node 18+)**

```js
import { createHash } from 'node:crypto';

const BASE = 'https://你的網址', TOKEN = '你的HashToken', SALT = 'no2don';
const md5 = (s) => createHash('md5').update(s + SALT, 'utf8').digest('hex');

async function call(path, body, signed) {
  const res = await fetch(BASE + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...body, Sign: signed }),
  });
  return res.json();                      // 檢查 Status / Code,不要只看 HTTP 狀態
}

const t = 'maindata', g = 'users', id = 'u1';
await call('/api/Op/Update', { Table: t, Group: g, Id: id, Data: '{"name":"Amy"}' }, md5(t + g + id + ',' + TOKEN));
const got = await call('/api/Qu/GetFullData', { Table: t, Group: g, Id: id }, md5(t + g + id + ',' + TOKEN));
console.log(got.Content);                 // { Id, Data, Ext1, Ext2, Ext3, Group }
```

**Python**

```python
import hashlib, requests
BASE, TOKEN, SALT = "https://你的網址", "你的HashToken", "no2don"
md5 = lambda s: hashlib.md5((s + SALT).encode("utf-8")).hexdigest()

t, g, i = "maindata", "users", "u1"
body = {"Table": t, "Group": g, "Id": i, "Sign": md5(t + g + i + "," + TOKEN)}
print(requests.post(BASE + "/api/Qu/GetFullData", json=body).json())
```

**C#**

```csharp
using System.Net.Http.Json; using System.Security.Cryptography; using System.Text;
const string HashToken = "你的HashToken", Salt = "no2don";
static string Md5(string s) => Convert.ToHexString(MD5.HashData(Encoding.UTF8.GetBytes(s + Salt))).ToLowerInvariant();

var body = new Dictionary<string, string?> { ["Table"] = "maindata", ["Group"] = "users", ["Id"] = "u1" };
body["Sign"] = Md5("maindata" + "users" + "u1" + "," + HashToken);
using var http = new HttpClient();
var res = await http.PostAsJsonAsync("https://你的網址/api/Qu/GetFullData", body);
Console.WriteLine(await res.Content.ReadAsStringAsync());
```

> 不想自己算簽章?用後台的 **API 工具** 分頁:輸入 Table / Group / Id,它會用目前的密鑰算簽章、送出請求,並驗證回應簽章,還能產生以上四種語言的範例。

### 從 Tatakosan 遷移

1. 把 Client 的 API 網址換成 FALI 的網址。
2. HashToken 設成與舊服務**相同**的值,Salt 保持 `no2don`(除非你原本就自訂過)。
3. 用後台 **匯入** 功能匯入舊資料。支援 JSON 與 CSV,並接受 Azure Table 的欄位名稱:`PartitionKey`(= Group)、`RowKey`(= Id)、`Data`、`Ext1`-`Ext3`。
4. 對不存在的 Table 做 `Update` 會回 500(需先 `CreateTable`),詳見[相容性報告](docs/compatibility.md)。

---

## 後台管理 /cp

開啟 `https://你的網址/cp`。

| 頁面 | 功能 |
|---|---|
| **總覽** | 資料表數量、資料庫大小、簽章來源、(手動載入)各資料表筆數長條圖 |
| **資料** | 資料表切換 / 建立 / 刪除(僅空表,`maindata` 不可刪);Group + Id 前綴搜尋;新增、編輯、刪除;勾選批次刪除;匯入 / 匯出;Monaco 編輯器;程式碼範例 |
| **API 工具** | 計算簽章、送出真實請求、驗證回應簽章、產生 curl / JS / C# / Python 範例 |
| **安全設定** | 查看與修改 HashToken、Salt;舊值保留秒數(0 = 立即失效,最長 2,592,000);修改前需再輸入登入密碼 |
| **API 文件** | 預覽、下載或一鍵複製 API 指南(**繁體中文版 `FALI-API-GUIDE.zh-TW.md` 與英文版 `FALI-API-GUIDE.md`**),可直接當作提示(prompt)交給開發者與 AI coding agent;預覽跟著介面語言切換 |

快捷鍵:`/` 聚焦搜尋、`n` 新增資料、`?` 顯示說明。

**安全機制**:首次登入強制改密碼(至少 8 字元)・密碼以 PBKDF2-SHA256 雜湊存於 D1・連續 5 次失敗鎖定 5 分鐘・Session 8 小時、登出或改密碼即全部失效・Turnstile 人機驗證・CSRF 防護(自訂標頭 + Origin 檢查)・嚴格 CSP・Cookie `HttpOnly` / `Secure` / `SameSite=Strict`。

> ⚠️ **請在部署後立刻修改預設密碼 `admin / root`**。安全設定頁會以**明碼**顯示目前的 HashToken 與 Salt,請勿在公開場合或螢幕分享時開啟。

> 注意:後台存的 HashToken / Salt 在 D1 中為明文,**D1 的匯出檔與 Time Travel 快照也會包含它們**,請當成機密保管。

---

## 設定參考

### Worker 設定

| 名稱 | 類型 | 必填 | 說明 |
|---|---|---|---|
| `DB` | D1 綁定 | ✅ | 資料庫,綁定名稱固定為 `DB` |
| `HASH_TOKEN` | Secret | 與後台設定二擇一 | 簽章密鑰。後台「安全設定」存過值後,以資料庫的值為準 |
| `CLEAR_TOKEN` | Secret | 選填 | `ClearPool` 端點的 token。未設定時該端點一律回 `Token is Error`。後台不提供設定 |
| `TURNSTILE_SITE_KEY` | Var | 選填 | Turnstile 公開 Site Key(`wrangler.jsonc`) |
| `TURNSTILE_SECRET` | Secret | 選填 | Turnstile 密鑰。與 Site Key 同時設定才會啟用人機驗證 |
| `MAX_BODY_BYTES` | Var | 選填 | 請求 body 上限,預設 `1900000`;超過回 413,不截斷 |
| `LOG_SAMPLE` | Var | 選填 | 成功請求的日誌取樣率 `0`-`1`,預設 `0.01`(錯誤一律記錄) |

> 兩組憑證**用途完全不同,請勿混用**:`appsetting.json` 的 Cloudflare Token 只在你電腦上給部署工具用;`HASH_TOKEN` 等是 Worker 執行期的應用層密鑰。

### 常用指令

| 指令 | 說明 |
|---|---|
| `npm run test:all` | 型別檢查 + 測試 + 機密隔離檢查 |
| `npm test` | 只跑測試(Workers 執行環境 + 本機 D1) |
| `npm run deploy:check` | 部署預檢,不改動雲端 |
| `npm run deploy:cf -- --authorize [--create-db]` | 部署 |
| `npm run dev` | 本機開發伺服器 |
| `npm run backup -- backups/fali.sql` | 匯出遠端 D1(`backups/` 內含使用者資料,請勿提交) |

---

## 免費額度與容量

以 Cloudflare Free Plan 為準(2026-12 查證,請以官方文件為準):

- Workers:每日 100,000 次請求、每次 10 ms CPU。
- D1:每日 5,000,000 次讀取列、100,000 次寫入列;單庫 500 MB。
- 額度由帳號共用,每日 UTC 00:00(臺灣 08:00)重置。
- 建議每日 API 請求控制在 80,000 以內。1 KB 的資料約可存 37–38 萬筆(估算值)。

後台功能與額度:**計算筆數**、**匯出**每列耗 1 次讀取;**匯入**每筆約耗 1–2 次寫入;批次刪除也算寫入。介面上都有提示。

---

## 專案結構

```
src/
  index.ts              Worker 入口與路由分派
  legacy/               Tatakosan 相容層:路由、DTO、簽章、序列化
  storage/              D1 資料存取
  admin/                後台:API、介面(HTML/CSS/JS)、驗證、Turnstile
  config.ts             HashToken / Salt 的解析(資料庫優先,其次 secret)
  home.ts               首頁
migrations/             D1 schema(0001 資料、0002 管理員、0003 設定)
tests/                  契約、整合(Workers 環境)、機密隔離、k6 負載腳本
tools/deploy/           本機部署工具(不會被打包進 Worker)
tools/migration/        Azure Table → D1 的離線遷移輔助工具
docs/                   API 指南、相容性報告、營運手冊
```

---

## 相容性、限制與已知事項

- **相容性狀態**:行為依 Tatakosan 原始碼(commit `416c7c8`)實作並有完整測試,但**尚未用原版 .NET 服務逐位元比對**。細節與待驗證項目請看[相容性報告](docs/compatibility.md)。
- **零快取**:`IsInCache` 恆為 `false`、兩個 GET 的快取數量恆為 `0`、`ClearPool` 驗證後不清除任何東西。
- **IsTableExisted** 改為查詢資料表登記(不再做原版的暫存資料寫入再刪除);儲存層故障時回錯誤包裝,不會假裝「不存在」。
- **儲存錯誤訊息**經過淨化,不會洩漏 SQL 或內部資訊。
- 簽章採用舊版 MD5 僅為相容用途:不涵蓋 Data / Ext、無時間戳與 nonce,存在重放風險,請務必使用 HTTPS。
- 平台層的配額或 CPU 限制可能在 Worker 執行前就拒絕請求,此時無法回傳 Legacy 錯誤格式。
- 後台的 Monaco 編輯器從 jsDelivr CDN 載入(固定版本並以 SRI 驗證載入器),載入失敗會自動退回一般文字框。

更多營運資訊(備份、還原、HashToken 輪替、遷移、回滾、負載測試)請看 [docs/operations.md](docs/operations.md)。

---

## 常見問題

**簽章類 API 回 `Server misconfigured`?**
還沒有設定 HashToken。設定 `HASH_TOKEN` secret,或到後台「安全設定」填入。

**`403 Not Auth`?**
簽章不符。請確認 HashToken、Salt、Table 的處理方式(見[簽章](#簽章每個-post-都必須)),或用後台「API 工具」比對。

**Update 回 500「The table specified does not exist.」?**
該 Table 尚未建立,先呼叫 `CreateTable`。

**新部署的網址連不上(憑證錯誤 / DNS)?**
新的 `workers.dev` 子網域通常需要數分鐘才會完成憑證發放與 DNS 傳播,稍候再試。

**登入頁沒有出現人機驗證?**
需要 `TURNSTILE_SITE_KEY` 與 `TURNSTILE_SECRET` 都設定才會啟用。

**部署工具說找不到 / 格式錯誤的 `appsetting.json`?**
複製 `appsetting.example.json` 並填入 `Cloudflare.AccountId` 與 `Cloudflare.ApiToken`,值不可為空。

---

## 致謝與授權

- 相容對象與原始設計:[**Tatakosan**](https://github.com/donma/Tatakosan) by [donma](https://github.com/donma)。
- 首頁版型靈感:[Toomuchome 的 CodePen 範本](https://codepen.io/toomuchome/pen/QZPYqm)。
- 名稱 *fali*(風)出自阿美族語,謹向阿美族語言與文化致意。
- 授權條款:[MIT License](LICENSE)。

© DONMA 2026

---

## English summary

**FALI DataStore** is a Cloudflare-native persistent key-value API server — one Worker plus one D1 database, Free Plan friendly — that is wire-compatible with [Tatakosan](https://github.com/donma/Tatakosan). The name comes from the Amis (Pangcah) word *fali*, meaning **"wind"**.

- All nine Tatakosan endpoints, DTOs and MD5 signatures are preserved; existing clients only need a new base URL.
- Writes are committed to D1 before success is returned; there is no application cache.
- Built-in admin console at `/cp` (bilingual zh-TW/en, light/dark, responsive): table and item CRUD, bulk delete, JSON/CSV import/export, Monaco JSON editor, API signature tester, HashToken/Salt management, downloadable API guide for developers and coding agents, Cloudflare Turnstile login protection.

**Quick start**

```bash
git clone https://github.com/donma/Fali.git && cd Fali && npm ci
cp appsetting.example.json appsetting.json        # fill Cloudflare AccountId + ApiToken (local only, git-ignored)
npm run deploy:check
npm run deploy:cf -- --authorize --create-db
node tools/deploy/deploy.mjs secret HASH_TOKEN --authorize
# open https://<your-worker>.<your-subdomain>.workers.dev/cp  (admin / root, you must change the password)
```

Signature: `MD5(Table + Group + Id + "," + HashToken + Salt)` (default `Salt = "no2don"`); table endpoints use `MD5(Table + "," + HashToken + Salt)`. See the sections above and `docs/API-GUIDE.md` for details.
