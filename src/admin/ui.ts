import { CSS } from './ui-css';
import { clientScript } from './ui-js';

const ICON = {
  overview: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/></svg>',
  data: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5"/><path d="M3 12c0 1.7 4 3 9 3s9-1.3 9-3"/></svg>',
  tools: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
  security: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  docs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/></svg>',
  empty: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8V21H3V8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg>',
};

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function adminPage(nonce: string, siteKey = ''): string {
  const nav = (id: keyof typeof ICON, key: string, zh: string) =>
    `<button class="navbtn" id="nav_${id}" type="button">${ICON[id]}<span data-i18n="${key}">${zh}</span></button>`;
  return `<!DOCTYPE html>
<html lang="zh-Hant"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light dark"><meta name="robots" content="noindex,nofollow">
<title>FALI 後台</title><style nonce="${nonce}">${CSS}</style></head>
<body data-sitekey="${esc(siteKey)}">
<header class="top"><div class="logo">F</div><h1 id="pageTitle">FALI</h1>
<button class="btn sm" id="helpBtn" type="button">?</button>
<button class="btn sm" id="langBtn" type="button">English</button>
<button class="btn sm" id="themeBtn" type="button">Theme</button></header>

<section id="loginView" class="center hidden"><form id="loginForm" class="card form" autocomplete="on">
<div class="brandline"><div class="logo">F</div>FALI DataStore</div>
<h2 data-i18n="sign_in">登入</h2>
<label><span data-i18n="username">帳號</span><input id="lu" name="username" autocomplete="username" required></label>
<label><span data-i18n="password">密碼</span><input id="lp" name="password" type="password" autocomplete="current-password" required></label>
<div id="tsBox"></div>
<div id="loginMsg" class="hidden"></div><button class="btn primary" type="submit" data-i18n="sign_in">登入</button></form></section>

<section id="pwView" class="center hidden"><form id="pwForm" class="card form"><h2 data-i18n="change_pw">變更密碼</h2>
<div id="pwHint" class="msg ok hidden" data-i18n="pw_hint">您目前使用預設密碼,請先設定新密碼才能繼續。</div>
<label><span data-i18n="cur_pw">目前密碼</span><input id="op" type="password" autocomplete="current-password" required></label>
<label><span data-i18n="new_pw">新密碼(至少 8 個字元)</span><input id="np" type="password" autocomplete="new-password" required minlength="8"></label>
<label><span data-i18n="new_pw2">再次輸入新密碼</span><input id="np2" type="password" autocomplete="new-password" required minlength="8"></label>
<div id="pwMsg" class="hidden"></div>
<div class="row"><button class="btn primary" type="submit" data-i18n="save">儲存</button><button class="btn" id="pwCancel" type="button" data-i18n="cancel">取消</button></div></form></section>

<div id="appShell" class="shell hidden">
<aside class="sidebar"><div class="brandline"><div class="logo">F</div><span>FALI</span></div>
<nav class="nav">${nav('overview', 'nav_overview', '總覽')}${nav('data', 'nav_data', '資料')}${nav('tools', 'nav_tools', 'API 工具')}${nav('security', 'nav_security', '安全設定')}${nav('docs', 'nav_docs', 'API 文件')}</nav>
<div class="sidefoot"><span class="badge" id="who"></span><button class="btn sm" id="pwBtn" type="button" data-i18n="password">密碼</button><button class="btn sm" id="logoutBtn" type="button" data-i18n="logout">登出</button></div></aside>
<main class="content"><div id="appMsg" class="hidden"></div>

<section id="view_overview" class="grid hidden"><div id="ovWarn" class="hidden"></div><div id="ovCards" class="cards"></div>
<div class="card pad grid"><strong data-i18n="ov_quick">快速操作</strong><div class="row"><button class="btn primary" id="qaData" type="button" data-i18n="ov_go_data">管理資料</button><button class="btn" id="qaTools" type="button" data-i18n="ov_go_tools">測試 API</button><button class="btn" id="qaSec" type="button" data-i18n="ov_go_sec">安全設定</button></div></div>
<div class="card"><div class="pad row"><strong data-i18n="ov_counts">各資料表筆數</strong><button class="btn sm ml-auto" id="ovLoadCounts" type="button" data-i18n="ov_load_counts">載入筆數</button></div><div class="pad muted" data-i18n="ov_counts_hint"></div><div id="ovBars" class="bars"></div></div></section>

<section id="view_data" class="grid hidden">
<div class="row"><div id="chips" class="chips"></div><button class="btn sm" id="addTable" type="button" data-i18n="add_table">+ 資料表</button><button class="btn sm danger" id="delTable" type="button" data-i18n="del_table">刪除資料表</button></div>
<form id="searchForm" class="card toolbar"><div class="grow"><label><span data-i18n="group_exact">Group(完全符合)</span><input id="fg" data-i18n-ph="ph_all" placeholder="全部 Group"></label></div>
<div class="grow"><label><span data-i18n="id_prefix">Id 前綴(需指定 Group)</span><input id="fi" data-i18n-ph="ph_opt" placeholder="選填"></label></div>
<div class="w90"><label><span data-i18n="page">每頁</span><select id="lim"><option>10</option><option selected>25</option><option>50</option></select></label></div>
<button class="btn primary" type="submit" data-i18n="search">搜尋</button><button class="btn" id="addItem" type="button" data-i18n="add">+ 新增</button>
<button class="btn" id="importBtn" type="button" data-i18n="import">匯入</button><button class="btn" id="exportBtn" type="button" data-i18n="export">匯出</button></form>
<div class="row"><button class="btn sm" id="countBtn" type="button" data-i18n="count_rows">計算筆數</button><span class="muted" id="cnt"></span></div>
<div id="bulkBar" class="bulkbar hidden"><strong id="selN"></strong><button class="btn sm danger" id="bulkDel" type="button" data-i18n="bulk_delete">刪除所選</button><button class="btn sm" id="clearSel" type="button" data-i18n="clear_sel">取消選取</button></div>
<div class="card tablewrap"><table><thead><tr><th class="cb"><input type="checkbox" id="selAll"></th><th data-i18n="th_group">Group</th><th data-i18n="th_id">Id</th><th data-i18n="th_size">大小</th><th data-i18n="th_data">內容</th></tr></thead><tbody id="rows"></tbody></table>
<div id="empty" class="empty hidden">${ICON.empty}<strong data-i18n="empty_title">這個資料表還沒有資料</strong><span data-i18n="empty_hint"></span><button class="btn primary" id="emptyAdd" type="button" data-i18n="add">+ 新增</button></div>
<div id="noTable" class="empty hidden"><span data-i18n="no_table">請先選擇資料表</span></div></div>
<div class="row"><button class="btn hidden" id="more" type="button" data-i18n="load_more">載入更多</button></div></section>

<section id="view_tools" class="grid hidden"><div class="card pad grid"><h2 class="m0" data-i18n="tl_title">API 簽章測試</h2><p class="muted m0" data-i18n="tl_hint"></p>
<label><span data-i18n="tl_endpoint">端點</span><select id="tEp"><option value="update">POST /api/Op/Update</option><option value="delete">POST /api/Op/Delete</option><option value="createtable">POST /api/Op/CreateTable</option><option value="istableexisted">POST /api/Qu/IsTableExisted</option><option value="getfulldata" selected>POST /api/Qu/GetFullData</option><option value="isdataexist">POST /api/Qu/IsDataExist</option></select></label>
<label>Table<input id="tTable" placeholder="maindata"></label>
<label id="tfGroup">Group<input id="tGroup"></label><label id="tfId">Id<input id="tId"></label>
<label id="tfData" class="hidden">Data<textarea id="tData"></textarea></label>
<div class="row"><label id="tfExt1" class="f150 hidden">Ext1<input id="tE1"></label><label id="tfExt2" class="f150 hidden">Ext2<input id="tE2"></label><label id="tfExt3" class="f150 hidden">Ext3<input id="tE3"></label></div>
<div id="tMsg" class="hidden"></div>
<div class="row"><button class="btn" id="tSignBtn" type="button" data-i18n="tl_sign">計算簽章</button><button class="btn primary" id="tSendBtn" type="button" data-i18n="tl_send">送出請求</button></div></div>
<div id="tOut" class="card pad grid hidden"><div id="tSig" class="mono muted"></div><strong data-i18n="tl_req">請求內容</strong><pre class="out mono" id="tReq"></pre>
<div id="tRespBox" class="grid hidden"><strong data-i18n="tl_resp">回應</strong><pre class="out mono" id="tResp"></pre><div id="tVerdict" class="verdict hidden"></div></div></div>
<div class="card pad grid"><div class="row"><strong data-i18n="tl_code">程式碼範例</strong><select id="tLang" class="w90"><option value="curl">curl</option><option value="js">JavaScript</option><option value="csharp">C#</option><option value="python">Python</option></select><button class="btn sm ml-auto" id="tCopy" type="button" data-i18n="copy">複製</button></div>
<pre class="out mono" id="tCode"></pre><span class="muted" data-i18n="snip_note"></span></div></section>

<section id="view_security" class="card pad hidden"><div class="grid"><p class="muted m0" data-i18n="sec_hint"></p><div class="msg warn" data-i18n="sec_warn"></div><div id="secStatus" class="grid"></div>
<form id="secForm" class="grid" autocomplete="off"><label><span data-i18n="f_hash"></span><input id="sh" type="text" autocomplete="off" spellcheck="false" class="mono"></label>
<label><span data-i18n="f_salt"></span><input id="ss" type="text" autocomplete="off" spellcheck="false" class="mono"></label>
<label><span data-i18n="f_grace"></span><input id="sg" type="number" min="0" max="2592000" step="1" value="0"></label>
<label><span data-i18n="f_pw"></span><input id="sp" type="password" autocomplete="current-password" required></label>
<div id="secMsg" class="hidden"></div><div class="row"><button class="btn primary" type="submit" data-i18n="save"></button></div></form></div></section>

<section id="view_docs" class="card pad docs hidden"><div class="row mb10"><a class="btn primary" id="dlZh" href="/cp/docs.zh-tw.md" download="FALI-API-GUIDE.zh-TW.md" data-i18n="docs_dl_zh">下載中文版</a><a class="btn primary" id="dlEn" href="/cp/docs.md" download="FALI-API-GUIDE.md" data-i18n="docs_dl">下載英文版</a><button class="btn" id="docsCopy" type="button" data-i18n="docs_copy">複製全文</button></div><p class="muted m0 mb10" data-i18n="docs_hint"></p><pre id="guide"></pre></section>
</main></div>

<dialog id="dlg"><form id="dForm" method="dialog"><h2 id="dTitle" class="m0"></h2>
<div class="row"><label class="f200">Group<input id="eg" required></label><label class="f200">Id<input id="ei" required></label></div>
<div class="row"><strong>Data</strong><span id="jsonState" class="hidden"></span><span id="monNote" class="muted hidden"></span>
<span class="ml-auto row"><button class="btn sm" id="fmtJson" type="button" data-i18n="fmt_json">格式化</button><button class="btn sm" id="minJson" type="button" data-i18n="min_json">壓縮</button><button class="btn sm" id="copyData" type="button" data-i18n="copy_data">複製內容</button></span></div>
<div id="mon" class="hidden"></div><textarea id="ed" class="hidden"></textarea>
<div class="row"><label class="f150">Ext1<input id="e1"></label><label class="f150">Ext2<input id="e2"></label><label class="f150">Ext3<input id="e3"></label></div>
<details id="snipDetails"><summary data-i18n="snippet">程式碼範例</summary><div class="grid pad"><div class="row"><label><span data-i18n="snip_action">動作</span><select id="snipAct"><option value="getfulldata">GetFullData</option><option value="update">Update</option><option value="delete">Delete</option></select></label>
<label><span data-i18n="snip_lang">語言</span><select id="snipLang"><option value="curl">curl</option><option value="js">JavaScript</option><option value="csharp">C#</option><option value="python">Python</option></select></label>
<button class="btn sm" id="snipCopy" type="button" data-i18n="snip_copy">複製範例</button></div><pre class="out mono" id="snipOut"></pre><span class="muted" data-i18n="snip_note"></span></div></details>
<div id="dMsg" class="hidden"></div>
<div class="row"><button class="btn primary" type="submit" data-i18n="save">儲存</button><button class="btn" id="dCancel" type="button" data-i18n="close">關閉</button><button class="btn danger ml-auto" id="dDel" type="button" data-i18n="del">刪除</button></div></form></dialog>

<dialog id="dlgEx" class="narrow"><div class="dbody"><h2 class="m0" data-i18n="ex_title">匯出資料</h2><div class="msg warn" data-i18n="ex_warn"></div>
<label><span data-i18n="ex_format">格式</span><select id="exFmt"><option value="json">JSON</option><option value="csv">CSV</option></select></label>
<div class="progress"><i id="exBar"></i></div><div id="exMsg" class="hidden"></div>
<div class="row"><button class="btn primary" id="exStart" type="button" data-i18n="ex_start">開始匯出</button><button class="btn hidden" id="exStop" type="button" data-i18n="stop">停止</button><button class="btn ml-auto" id="exClose" type="button" data-i18n="close">關閉</button></div></div></dialog>

<dialog id="dlgIm" class="narrow"><div class="dbody"><h2 class="m0" data-i18n="im_title">匯入資料</h2><div class="msg warn" data-i18n="im_warn"></div><p class="muted m0" data-i18n="im_hint"></p>
<label><span data-i18n="im_file">選擇檔案</span><input id="imFile" type="file" accept=".json,.csv,application/json,text/csv"></label>
<label><span data-i18n="im_mode">遇到相同 Group/Id 時</span><select id="imMode"><option value="skip" data-i18n="im_skip">略過</option><option value="overwrite" data-i18n="im_overwrite">覆蓋</option></select></label>
<div id="imPrev" class="hidden"></div><div class="progress"><i id="imBar"></i></div><div id="imMsg" class="hidden"></div>
<div class="row"><button class="btn primary" id="imStart" type="button" data-i18n="im_start" disabled>開始匯入</button><button class="btn ml-auto" id="imClose" type="button" data-i18n="close">關閉</button></div></div></dialog>

<dialog id="dlgHelp" class="narrow"><div class="dbody"><h2 class="m0" data-i18n="kb_title">快捷鍵</h2>
<div class="row"><kbd>/</kbd><span data-i18n="kb_search"></span></div><div class="row"><kbd>n</kbd><span data-i18n="kb_new"></span></div>
<div class="row"><kbd>?</kbd><span data-i18n="kb_help"></span></div><div class="row"><kbd>Esc</kbd><span data-i18n="kb_esc"></span></div>
<div class="row"><button class="btn ml-auto" id="hClose" type="button" data-i18n="close">關閉</button></div></div></dialog>
<script nonce="${nonce}">${clientScript()}</script></body></html>`;
}
