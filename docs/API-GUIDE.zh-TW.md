# FALI DataStore — API 指南(給開發者與 AI coding agent)

Base URL:`{{BASE_URL}}`

FALI 是跑在 Cloudflare Workers + D1 上的持久化 Key-Value 服務,與 Tatakosan DataStore API 完全相容:
為 Tatakosan 寫的 Client 只要換掉網址就能使用。回傳 SUCCESS 的寫入,資料一定已經提交到資料庫。
**沒有任何快取**:讀取永遠是最新已提交的值。

## 給 AI Agent 的重點摘要(先讀這段)

1. 所有 POST 都要帶 `Sign`,算法:`MD5(內容 + Salt)` 取小寫十六進位;**Salt 預設 `no2don`**,HashToken 向營運者索取。
2. 資料類端點(Update / Delete / GetFullData / IsDataExist)簽章內容 = `Table + Group + Id + "," + HashToken`;資料表類端點(CreateTable / IsTableExisted)= `Table + "," + HashToken`。
3. **業務結果一律 HTTP 200**,必須檢查回應的 `Status` 與 `Code`(`SUCCESS`/`200` 才算成功),不能只看 HTTP 狀態碼。
4. `Table` 儲存時轉小寫,`Group` / `Id` **區分大小寫**。`maindata` 已存在,其他資料表要先 `CreateTable`。
5. `Update` 的 `Data` 必須是非空字串;`Ext1-3` 省略或 `null` 會清除舊值。
6. 沒有快取、沒有列舉 / 掃描 API。要瀏覽資料請用後台 `{{BASE_URL}}/cp`。
7. 請求一律使用 HTTPS。

## 1. 資料模型

* **Table**:邏輯命名空間,儲存時一律轉小寫。`maindata` 永遠存在,其他資料表使用前必須先 `CreateTable`。
* **Group**(分區)與 **Id**(列鍵):合起來在同一個 Table 內唯一識別一筆資料。區分大小寫,原樣儲存。
* **Data**:必填、非空字串(可以把 JSON 當字串存,FALI 不會解析它)。
* **Ext1、Ext2、Ext3**:選填字串。更新時省略或傳 `null` 會**清除**它們。

資料鍵 =(Table 轉小寫、Group、Id)。不同的 Group / Id 絕不會互相碰撞,即使內容含有 `|` 或其他分隔符號。

## 2. 簽章(每個 POST 都必須)

下文的 `MD5(x)` 指:對 `x + Salt` 的 UTF-8 位元組做 MD5,取小寫十六進位。`Salt` 預設為 `no2don`(原版 Client 使用的值)。營運者可以在後台(安全設定)修改它,所以請向營運者確認目前的 Salt,並且**同時**用於「請求簽章」與「驗證回應 `Sign`」。

`HashToken` 是伺服器上的共用密鑰:若後台有儲存值就以後台為準,否則使用 Worker secret `HASH_TOKEN`。請向營運者索取,**不要**把它放進公開的 Client 程式碼。它只用於請求簽章;回應簽章只使用 `Salt`。

| 端點 | Sign |
|---|---|
| CreateTable、IsTableExisted | `MD5(Table + "," + HashToken)` |
| Update、Delete、GetFullData、IsDataExist | `MD5(Table + Group + Id + "," + HashToken)` |

重要規則:
* 簽章使用**原樣傳入的 Table**(不要先轉小寫)。GetFullData / IsDataExist 的 Table 若為空或未提供,會**在簽章前**視為 `maindata`,所以要用 `maindata` 簽。**Update** 則用原樣傳入的 Table 簽(空或未提供時以空字串簽章,資料存入 `maindata`)。
* 簽章比對為精確比對:小寫十六進位。
* 簽章不涵蓋 Data / Ext 的內容,也沒有時間戳與 nonce。請一律使用 HTTPS。

### 程式碼範例

JavaScript(Node 18+ / 啟用 `nodejs_compat` 的 Workers):
```js
import { createHash } from 'node:crypto';
const SALT = 'no2don'; // 預設值;若營運者改過請用實際的 Salt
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

## 3. HTTP 慣例

* POST 端點使用 `Content-Type: application/json`。屬性名稱不分大小寫;未知屬性會被忽略;所有值必須是字串或 null。
* 路徑不分大小寫,可有結尾斜線。
* **業務結果一律 HTTP 200**,並帶有回應包裝(envelope)。請檢查 `Status` / `Code`,不要只看 HTTP 狀態。
* 框架層問題使用真實 HTTP 狀態碼:400(JSON 格式錯誤 / 值型別錯誤 / body 為 `null`)、405(方法錯誤)、413(body 過大,不會截斷)、415(非 JSON)。
* 純 `http://` 請求會被 307 轉址到 `https://`。

### 回應格式(envelope)

```json
{"Content": <值>, "Sign": "<md5 或 null>", "Status": "SUCCESS|ERROR", "Code": "200|400|403|500", "Message": null, "TimeStamp": null}
```

| Code | 意義 | Message |
|---|---|---|
| 200 | 成功 | null |
| 400 | 缺少必填欄位 | `Group , Id or Data null`(Update、Delete)・`Group or Id  null`(GetFullData、IsDataExist;注意是**兩個空格**)・`TableName null`(資料表類) |
| 403 | 簽章錯誤 | `Not Auth` |
| 500 | 儲存層錯誤,或對不存在的 Table 做 Update | 已淨化的簡短訊息,例如 `The table specified does not exist.`、`Storage is overloaded`、`Storage error` |

驗證順序:先檢查必填欄位(400),再檢查簽章(403),最後才操作資料庫。

回應的 `Sign` 可讓 Client 驗證回覆:Update / Delete / CreateTable 為 `MD5(Content)`;IsTableExisted 為 `MD5("\"True\"")` 或 `MD5("\"False\"")`(是 JSON 字串,不是布林值);GetFullData / IsDataExist 為 `MD5(Content 的 JSON)`,使用精簡 JSON,屬性順序如下方端點說明。

## 4. 端點

### GET /api/Op  ·  GET /api/Qu
健康檢查純文字:`HELLO, I am Tatakosan Opetator,0` 與 `HELLO, I am Tatakosan Query,0`(拼字刻意保留以維持相容;結尾的 0 是固定的快取數量)。

### GET /api/Op/ClearPool?token=…
使用 Worker secret `CLEAR_TOKEN`(選填;未設定時此端點一律回 `Token is Error`)。token 正確時回傳 `HELLO, I am Tatakosan Opetator Clear Pool Already,0`,否則回傳 `Token is Error`。FALI 沒有快取,所以不會清除任何東西。

### POST /api/Op/CreateTable
請求:`{"Table":"orders","Sign":"…"}` → `Content` = 轉小寫的資料表名稱。重複建立已存在的資料表也會成功(冪等)。

### POST /api/Qu/IsTableExisted
請求:`{"Table":"orders","Sign":"…"}` → `Content` 為布林值 `true` / `false`。

### POST /api/Op/Update(新增或取代)
請求:`{"Table":"orders","Group":"2026","Id":"a1","Data":"…","Ext1":"…","Ext2":null,"Ext3":null,"Sign":"…"}`
成功:`Content` = `Id.ToUpper()`,例如 `"A1"`。Table 為空 → `maindata`。資料表必須已存在(否則 Code 500)。

### POST /api/Op/Delete
請求:`{"Table":"orders","Group":"2026","Id":"a1","Sign":"…"}`(這裡 Table **必填**)。成功:`Content` = `Id.ToUpper()`。刪除不存在的資料也會成功。

### POST /api/Qu/GetFullData
請求:`{"Table":"orders","Group":"2026","Id":"a1","Sign":"…"}`
成功:`Content` = `{"Id":"a1","Data":"…","Ext1":"…","Ext2":null,"Ext3":null,"Group":"2026"}`(屬性順序如此),找不到資料時為 `null`(仍是 SUCCESS)。

### POST /api/Qu/IsDataExist
請求與 GetFullData 相同。`Content` = `{"IsInCache":false,"IsInStorage":true}`。`IsInCache` 恆為 false(沒有快取)。

### 範例(curl,bash)
```bash
TOKEN='your-hash-token'; T=orders; G=2026; I=a1
SIGN=$(printf '%s' "${T}${G}${I},${TOKEN}no2don" | md5sum | cut -d' ' -f1)
curl -s {{BASE_URL}}/api/Op/Update -H 'Content-Type: application/json' \
  -d "{\"Table\":\"$T\",\"Group\":\"$G\",\"Id\":\"$I\",\"Data\":\"hello\",\"Sign\":\"$SIGN\"}"
```

## 5. 行為說明與限制

* 同一個 key 的並發更新:以最後提交的寫入為準;沒有版本控制,也沒有 compare-and-set。
* Client 逾時可能掩蓋一筆實際已提交的寫入。重試 Update 是安全的(冪等),重試 Delete 亦同。
* 請求 body 上限約 1.9 MB(D1 單列上限為 2 MB)。超過會得到 HTTP 413。
* Cloudflare 免費方案的額度以帳號共用(約每日 100,000 次請求)。超出額度的請求會在 FALI 執行前就被平台拒絕。
* 沒有提供給 Client 的列舉 / 掃描 API。請使用後台瀏覽資料。

## 6. 後台管理介面

開啟 `{{BASE_URL}}/cp`。首次登入:`admin` / `root`,系統會強制你立刻設定新密碼(至少 8 個字元)。連續輸錯 5 次密碼會鎖定帳號 5 分鐘。若已設定 Cloudflare Turnstile(`TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET`),登入還需要人機驗證 token(`captcha` 欄位);人機驗證失敗不會計入鎖定次數。Session 有效 8 小時,改密碼或登出後即失效。

後台(預設繁體中文,可切換英文;淺色 / 深色主題;響應式)有以下頁面:
- **總覽**:資料表數量、資料庫大小、簽章密鑰來源,以及(手動載入)各資料表筆數。
- **資料**:瀏覽 / 搜尋 / 新增 / 編輯 / 刪除資料、批次刪除、匯入(JSON 或 CSV,接受 Azure 的 `PartitionKey` / `RowKey` 欄位名稱)、匯出(JSON 或 CSV)。Data 欄位使用 Monaco 編輯器(依需求從 jsDelivr 載入,失敗時退回純文字框),具備 JSON 偵測、格式化 / 壓縮,以及可直接複製的程式碼範例(curl、JavaScript、C#、Python)。
- **API 工具**:用目前的 HashToken / Salt 計算簽章,對本伺服器送出真實請求,並驗證回應的 `Sign`。
- **安全設定**:修改 HashToken 與 Salt(變更立即套用到每一個 Legacy 請求,沒有快取)。
- **API 文件**:本文件(英文版與繁體中文版)。

快捷鍵:`/` 搜尋、`n` 新增資料、`?` 說明。

### 後台 HTTP API(使用 Cookie Session,介面所用的就是這些)
以下路徑皆位於 `{{BASE_URL}}` 底下。會修改資料的請求(POST / PUT / DELETE)必須帶標頭 `X-FALI-Admin: 1`,且 Origin(若有)必須與主機相符。錯誤為 JSON `{ "error": "<代碼>", "message": "…" }`,並使用真實 HTTP 狀態碼。

| 方法 | 路徑 | 說明 |
|---|---|---|
| POST | `/cp/api/login` | `{username,password,captcha?}` → 設定 `fali_session` cookie(啟用 Turnstile 時必須帶 `captcha`) |
| POST | `/cp/api/logout` | 使所有 session 失效 |
| GET | `/cp/api/me` | `{username, mustChangePassword}` |
| POST | `/cp/api/change-password` | `{oldPassword,newPassword}` |
| GET | `/cp/api/tables` | `{tables:[…]}` |
| POST | `/cp/api/tables` | `{name}` → 201,已存在回 409 |
| DELETE | `/cp/api/tables?name=` | 僅限空資料表;`maindata` 不可刪 |
| GET | `/cp/api/tables/count?name=` | 筆數(會讀取每一列,請節制使用) |
| GET | `/cp/api/data?table=&group=&idPrefix=&limit=&cursorGroup=&cursorId=` | keyset 分頁,limit ≤ 50,`idPrefix` 需搭配 `group`;回傳 `{rows, nextCursor}`;Data 僅顯示前 200 字元預覽 |
| GET | `/cp/api/item?table=&group=&id=` | 完整資料 |
| POST | `/cp/api/item?table=` | 新增 `{group,id,data,ext1,ext2,ext3}` → 已存在回 409 |
| PUT | `/cp/api/item?table=` | 更新既有資料 → 不存在回 404 |
| DELETE | `/cp/api/item?table=&group=&id=` | 不存在回 404 |
| GET | `/cp/api/settings` | `{configured, hashToken:{source,value}, salt:{source,value}, previous:{active,until}, updatedAt, clearPoolEnabled}`;目前的 HashToken 與 Salt 會以明碼回傳給已登入的管理員(總覽端點不會包含它們) |
| PUT | `/cp/api/settings` | `{password, hashToken?, salt?, graceSeconds?}`:需要登入密碼;空欄位表示不變更;`graceSeconds`(0–2592000,預設 0)讓舊的 HashToken / Salt 組合在該秒數內仍然有效 |
| GET | `/cp/docs.md` | 本文件英文版 |
| GET | `/cp/docs.zh-tw.md` | 本文件繁體中文版 |
| GET | `/cp/api/overview` | `{version, tables, dbSizeBytes, signing:{…}}` |
| GET | `/cp/api/stats/counts` | 各資料表筆數(會讀取每一列,請節制使用) |
| GET | `/cp/api/export?table=&limit=&cursorGroup=&cursorId=` | 完整資料列,keyset 分頁,limit ≤ 100(累積約 100 萬字元即提前結束);回傳 `{rows, nextCursor}` |
| POST | `/cp/api/import` | `{table, mode:"skip"\|"overwrite", rows:[{group,id,data,ext1,ext2,ext3}]}`(1–100 列,原子批次)→ `{processed, changed}`;資料表不存在回 404 |
| POST | `/cp/api/items/delete` | `{table, keys:[{group,id}]}`(1–50 個 key)→ `{deleted}` |
| POST | `/cp/api/tools/sign` | `{endpoint, table, group, id}` → `{sign}`,使用目前的 HashToken / Salt(不會回傳密鑰本身) |
| POST | `/cp/api/tools/verify` | `{endpoint, response}` → `{valid, expected}`,檢查 Legacy 回應的 `Sign` |

瀏覽會消耗 D1 讀取額度:每一列都算一次。免費方案請保持小的分頁。

## 7. 整合用 Agent 的檢查清單

1. 向營運者取得 base URL、`HashToken`(以及目前的 `Salt`)。
2. `GET /api/Op` 必須回傳 HELLO 文字。
3. 需要的每個邏輯資料表都先 `CreateTable`(只需一次)。`maindata` 已存在。
4. 每個 POST 都照 §2 簽章;用 Update → GetFullData 的往返來驗證。
5. HTTP 200 加 `Status:"ERROR"` 視為失敗;記錄 `Code` 與 `Message`。
6. 不要依賴快取語意(`IsInCache` 恆為 false)。
