export const MONACO_BASE = 'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min';
export const MONACO_LOADER_SRI = 'sha384-pHG02SG8pId94Np3AbPmBEJ1yPqaH0IkJGLSNGXYmuGhkazT8Lr/57WYpbkGjJtu';

const I18N = String.raw`
{zh:{
 title:'FALI 後台',theme_light:'\u2600 淺色',theme_dark:'\u263E 深色',lang_btn:'English',
 nav_overview:'總覽',nav_data:'資料',nav_tools:'API 工具',nav_security:'安全設定',nav_docs:'API 文件',
 password:'密碼',logout:'登出',sign_in:'登入',username:'帳號',change_pw:'變更密碼',
 pw_hint:'您目前使用預設密碼,請先設定新密碼才能繼續。',cur_pw:'目前密碼',new_pw:'新密碼(至少 8 個字元)',new_pw2:'再次輸入新密碼',
 save:'儲存',cancel:'取消',close:'關閉',del:'刪除',copy:'複製',copied:'已複製',stop:'停止',help:'說明',
 ov_tables:'資料表',ov_size:'資料庫大小',ov_hash:'HashToken 來源',ov_salt:'Salt 來源',ov_clear:'ClearPool 端點',ov_ver:'版本',ov_on:'已啟用',ov_off:'未啟用',
 ov_counts:'各資料表筆數',ov_load_counts:'載入筆數',ov_counts_hint:'計算筆數會讀取整個資料表,每列消耗 1 次讀取額度。',
 ov_warn_nohash:'尚未設定 HashToken,簽章類 API 目前無法使用。請到「安全設定」設定。',ov_quick:'快速操作',ov_go_data:'管理資料',ov_go_tools:'測試 API',ov_go_sec:'安全設定',size_unknown:'未知',
 src_database:'資料庫(後台設定)',src_secret:'Worker secret',src_default:'預設值',
 tables:'資料表',add_table:'+ 資料表',del_table:'刪除資料表',group_exact:'Group(完全符合)',ph_all:'全部 Group',id_prefix:'Id 前綴(需指定 Group)',ph_opt:'選填',page:'每頁',search:'搜尋',add:'+ 新增',
 count_rows:'計算筆數',rows_n:'{0} 筆',th_group:'Group',th_id:'Id',th_size:'大小',th_data:'內容',size_chars:'{0} 字元',load_more:'載入更多',
 empty_title:'這個資料表還沒有資料',empty_hint:'按「新增」建立第一筆,或使用「匯入」。',no_table:'請先選擇資料表',
 selected_n:'已選取 {0} 筆',bulk_delete:'刪除所選',clear_sel:'取消選取',bulk_confirm:'要刪除選取的 {0} 筆資料嗎?此操作無法復原。',bulk_done:'已刪除 {0} 筆',
 export:'匯出',import:'匯入',
 d_new:'新增項目',d_edit:'編輯項目',fmt_json:'格式化',min_json:'壓縮',copy_data:'複製內容',invalid_json:'不是有效的 JSON',json_ok:'JSON 有效',lang_json:'JSON',lang_text:'純文字',mon_loading:'編輯器載入中…',mon_fallback:'無法載入進階編輯器,已改用一般文字框。',
 snippet:'程式碼範例',snip_action:'動作',snip_lang:'語言',snip_copy:'複製範例',snip_note:'範例已帶入後台目前設定的 HashToken 與 Salt(尚未設定時顯示 YOUR_HASH_TOKEN 佔位)。含密鑰的範例請勿貼到公開位置。',
 ex_title:'匯出資料',ex_format:'格式',ex_start:'開始匯出',ex_warn:'匯出會讀取整個資料表,每列消耗 1 次讀取額度。',ex_progress:'已匯出 {0} 筆…',ex_done:'匯出完成:{0} 筆',ex_cap:'已達上限 {0} 筆,請縮小範圍分批匯出',ex_empty:'這個資料表沒有資料',
 im_title:'匯入資料',im_file:'選擇檔案(JSON 或 CSV)',im_mode:'遇到相同 Group/Id 時',im_skip:'略過(保留現有)',im_overwrite:'覆蓋',im_preview:'解析結果:{0} 筆有效,{1} 筆無效',im_start:'開始匯入',
 im_warn:'匯入會消耗寫入額度(每筆約 1–2 次)。',im_hint:'JSON:物件陣列,欄位 group / id / data / ext1-3(也接受 PartitionKey / RowKey / Data / Ext1-3)。CSV:第一列為欄位名稱。',im_progress:'已處理 {0} / {1} 筆…',im_done:'匯入完成:處理 {0} 筆,實際寫入 {1} 筆',im_none:'檔案中沒有可匯入的資料',im_bad_file:'無法解析檔案',
 tl_title:'API 簽章測試',tl_hint:'用目前的 HashToken 與 Salt 產生簽章,並可直接對本站送出請求、驗證回應簽章。',tl_endpoint:'端點',tl_sign:'計算簽章',tl_send:'送出請求',tl_write_warn:'此端點會寫入或刪除真實資料,確定要送出嗎?',
 tl_req:'請求內容',tl_resp:'回應',tl_verify_ok:'回應簽章正確',tl_verify_bad:'回應簽章不符',tl_verify_na:'無法驗證(回應不是成功結果)',tl_sigline:'簽章',tl_code:'程式碼範例',tl_need_hash:'尚未設定 HashToken,請先到「安全設定」。',
 docs_dl:'下載英文版 FALI-API-GUIDE.md',docs_dl_zh:'下載中文版 FALI-API-GUIDE.zh-TW.md',docs_copy:'複製全文(可直接貼給 AI)',docs_hint:'把檔案或全文交給開發者或 coding agent 當作提示(prompt)使用;下方預覽會跟著介面語言切換。',
 pw_changed:'密碼已變更',table_created:'資料表已建立',table_deleted:'資料表已刪除',created:'已新增',saved:'已儲存',deleted:'已刪除',
 new_table_name:'新資料表名稱',confirm_del_table:'要刪除空的資料表「{0}」嗎?',confirm_del_item:'要刪除這筆資料嗎?',pw_mismatch:'兩次輸入的新密碼不一致',
 kb_title:'快捷鍵',kb_search:'聚焦搜尋(資料頁)',kb_new:'新增資料(資料頁)',kb_help:'顯示快捷鍵',kb_esc:'關閉視窗',
 tab_sec:'安全設定',sec_hint:'設定簽章用的 HashToken 與 Salt,Client 必須使用相同的值。下方欄位已帶入目前的值(明碼顯示),直接修改後儲存即可。',
 sec_warn:'變更後,仍使用舊值的 Client 會立即(或在保留時間結束後)驗證失敗。Salt 也會影響回應簽章。',sec_hash_src:'HashToken 來源',sec_salt_src:'Salt 來源',
 sec_prev:'舊值有效至 {0}',sec_prev_none:'沒有保留舊值',sec_clear_on:'ClearPool 端點已啟用(CLEAR_TOKEN)',sec_clear_off:'ClearPool 端點未啟用(未設定 CLEAR_TOKEN),一律回傳 Token is Error',
 f_hash:'HashToken',f_salt:'Salt',f_grace:'舊值保留秒數(0 = 立即失效,最多 2592000)',f_pw:'目前登入密碼(確認身分)',sec_saved:'設定已儲存',sec_none:'尚未設定 HashToken,請先輸入。',
 e_unauthorized:'請先登入',e_invalid_credentials:'帳號或密碼錯誤',e_wrong_current:'目前密碼不正確',e_locked:'失敗次數過多,請稍後再試。',
 e_weak_password:'密碼至少 8 個字元,且不可為 root 或帳號名稱',e_csrf:'請求來源無效',e_bad_request:'輸入內容不正確',e_exists:'已存在',
 e_not_found:'找不到資料',e_table_not_found:'找不到資料表',e_not_empty:'資料表內還有資料,請先刪除資料',e_protected:'maindata 無法刪除',
 e_password_change_required:'請先變更預設密碼',e_storage_error:'儲存層發生錯誤,請稍後再試。',e_unchanged:'沒有任何變更',
 e_captcha_required:'請先完成人機驗證',e_captcha_failed:'人機驗證失敗,請重試',e_captcha_unavailable:'人機驗證服務暫時無法使用,請稍後再試'
},
en:{
 title:'FALI Admin',theme_light:'\u2600 Light',theme_dark:'\u263E Dark',lang_btn:'繁體中文',
 nav_overview:'Overview',nav_data:'Data',nav_tools:'API Tools',nav_security:'Security',nav_docs:'API Guide',
 password:'Password',logout:'Logout',sign_in:'Sign in',username:'Username',change_pw:'Change password',
 pw_hint:'You are using the default password. Choose a new one to continue.',cur_pw:'Current password',new_pw:'New password (min 8 characters)',new_pw2:'Repeat new password',
 save:'Save',cancel:'Cancel',close:'Close',del:'Delete',copy:'Copy',copied:'Copied',stop:'Stop',help:'Help',
 ov_tables:'Tables',ov_size:'Database size',ov_hash:'HashToken source',ov_salt:'Salt source',ov_clear:'ClearPool endpoint',ov_ver:'Version',ov_on:'Enabled',ov_off:'Disabled',
 ov_counts:'Rows per table',ov_load_counts:'Load counts',ov_counts_hint:'Counting reads the whole table; each row uses 1 read of your quota.',
 ov_warn_nohash:'No HashToken is configured, so signed APIs cannot be used yet. Set one in Security.',ov_quick:'Quick actions',ov_go_data:'Manage data',ov_go_tools:'Test the API',ov_go_sec:'Security',size_unknown:'Unknown',
 src_database:'Database (admin setting)',src_secret:'Worker secret',src_default:'Default',
 tables:'Tables',add_table:'+ Table',del_table:'Delete table',group_exact:'Group (exact)',ph_all:'all groups',id_prefix:'Id prefix (needs group)',ph_opt:'optional',page:'Page',search:'Search',add:'+ New',
 count_rows:'Count rows',rows_n:'{0} rows',th_group:'Group',th_id:'Id',th_size:'Size',th_data:'Data',size_chars:'{0} chars',load_more:'Load more',
 empty_title:'This table has no data yet',empty_hint:'Press New to create the first item, or use Import.',no_table:'Select a table first',
 selected_n:'{0} selected',bulk_delete:'Delete selected',clear_sel:'Clear selection',bulk_confirm:'Delete the {0} selected items? This cannot be undone.',bulk_done:'Deleted {0} items',
 export:'Export',import:'Import',
 d_new:'New item',d_edit:'Edit item',fmt_json:'Format',min_json:'Minify',copy_data:'Copy data',invalid_json:'Not valid JSON',json_ok:'Valid JSON',lang_json:'JSON',lang_text:'Plain text',mon_loading:'Loading editor…',mon_fallback:'The advanced editor could not be loaded; using a plain text box.',
 snippet:'Code snippet',snip_action:'Action',snip_lang:'Language',snip_copy:'Copy snippet',snip_note:'Snippets use the HashToken and Salt currently configured in Security (YOUR_HASH_TOKEN is shown if none is set). Do not paste snippets containing secrets in public places.',
 ex_title:'Export data',ex_format:'Format',ex_start:'Start export',ex_warn:'Export reads the whole table; each row uses 1 read of your quota.',ex_progress:'Exported {0} rows…',ex_done:'Export finished: {0} rows',ex_cap:'Reached the {0}-row limit; narrow the scope and export in parts',ex_empty:'This table has no data',
 im_title:'Import data',im_file:'Choose a file (JSON or CSV)',im_mode:'When Group/Id already exists',im_skip:'Skip (keep existing)',im_overwrite:'Overwrite',im_preview:'Parsed: {0} valid, {1} invalid',im_start:'Start import',
 im_warn:'Import uses write quota (about 1-2 per row).',im_hint:'JSON: array of objects with group / id / data / ext1-3 (PartitionKey / RowKey / Data / Ext1-3 also accepted). CSV: first row is the header.',im_progress:'Processed {0} / {1} rows…',im_done:'Import finished: {0} processed, {1} actually written',im_none:'No importable rows in the file',im_bad_file:'Could not parse the file',
 tl_title:'API signature tester',tl_hint:'Generates signatures with the current HashToken and Salt, can send the request to this server and verifies the response signature.',tl_endpoint:'Endpoint',tl_sign:'Compute signature',tl_send:'Send request',tl_write_warn:'This endpoint writes or deletes real data. Send it?',
 tl_req:'Request',tl_resp:'Response',tl_verify_ok:'Response signature is valid',tl_verify_bad:'Response signature mismatch',tl_verify_na:'Cannot verify (not a success response)',tl_sigline:'Signature',tl_code:'Code snippet',tl_need_hash:'No HashToken is configured yet; set one in Security first.',
 docs_dl:'Download English FALI-API-GUIDE.md',docs_dl_zh:'Download Chinese FALI-API-GUIDE.zh-TW.md',docs_copy:'Copy full text (paste into an AI)',docs_hint:'Give the file or its text to a developer or coding agent as a prompt; the preview below follows the UI language.',
 pw_changed:'Password changed',table_created:'Table created',table_deleted:'Table deleted',created:'Created',saved:'Saved',deleted:'Deleted',
 new_table_name:'New table name',confirm_del_table:'Delete empty table "{0}"?',confirm_del_item:'Delete this item?',pw_mismatch:'New passwords do not match',
 kb_title:'Keyboard shortcuts',kb_search:'Focus search (Data page)',kb_new:'New item (Data page)',kb_help:'Show shortcuts',kb_esc:'Close dialog',
 tab_sec:'Security',sec_hint:'Set the HashToken and Salt used for signatures. Clients must use the same values. The fields below show the current values in plain text; edit them and save.',
 sec_warn:'After a change, clients still using the old values fail verification immediately (or when the keep period ends). The salt also affects response signatures.',sec_hash_src:'HashToken source',sec_salt_src:'Salt source',
 sec_prev:'Previous values valid until {0}',sec_prev_none:'No previous values kept',sec_clear_on:'ClearPool endpoint enabled (CLEAR_TOKEN)',sec_clear_off:'ClearPool endpoint disabled (CLEAR_TOKEN not set); it always returns Token is Error',
 f_hash:'HashToken',f_salt:'Salt',f_grace:'Keep old values for seconds (0 = invalidate now, max 2592000)',f_pw:'Your login password (confirm identity)',sec_saved:'Settings saved',sec_none:'No HashToken is configured yet; enter one.',
 e_unauthorized:'Login required',e_invalid_credentials:'Invalid username or password',e_wrong_current:'Current password is incorrect',e_locked:'Too many failed attempts. Try again in a few minutes.',
 e_weak_password:'Password must be at least 8 characters and not "root" or the username',e_csrf:'Invalid request origin',e_bad_request:'Invalid input',e_exists:'Already exists',
 e_not_found:'Not found',e_table_not_found:'Table not found',e_not_empty:'Table still contains data; delete the data first',e_protected:'maindata cannot be deleted',
 e_password_change_required:'Change the default password first',e_storage_error:'Storage error, please try again later.',e_unchanged:'Nothing to change',
 e_captcha_required:'Please complete the human verification',e_captcha_failed:'Human verification failed, please try again',e_captcha_unavailable:'Human verification is temporarily unavailable, try again later'
}}
`;

export function clientScript(): string {
  return String.raw`
(function(){
'use strict';
var MON=${JSON.stringify(MONACO_BASE)};
var MON_SRI=${JSON.stringify(MONACO_LOADER_SRI)};
var I18N=${I18N};
var ROUTES=['overview','data','tools','security','docs'];
var $=function(id){return document.getElementById(id)};
var state={lang:(localStorage.getItem('fali-lang')==='en'?'en':'zh'),route:null,table:null,tables:[],rows:[],cursor:null,sel:{},count:null,editing:null,editingNew:false,user:null,ov:null,counts:null,settings:null,toolOut:null,siteKey:document.body.getAttribute('data-sitekey')||''};
function t(k,p){var s=(I18N[state.lang][k]!==undefined?I18N[state.lang][k]:I18N.en[k])||k;return p===undefined?s:s.replace('{0}',p).replace('{1}',arguments[2]===undefined?'':arguments[2])}
function errMsg(err){var k=err.code==='invalid_credentials'&&err.status===403?'e_wrong_current':'e_'+err.code;return I18N[state.lang][k]||err.message}
function el(tag,attrs,kids){var e=document.createElement(tag);for(var k in (attrs||{})){if(k==='text')e.textContent=attrs[k];else if(k==='class')e.className=attrs[k];else e.setAttribute(k,attrs[k])}(kids||[]).forEach(function(c){e.appendChild(c)});return e}
function fmtBytes(n){if(n===null||n===undefined)return t('size_unknown');if(n<1024)return n+' B';if(n<1048576)return (n/1024).toFixed(1)+' KB';return (n/1048576).toFixed(2)+' MB'}
function note(id,text,kind){var n=$(id);n.textContent=text||'';n.className=text?('msg'+(kind==='ok'?' ok':kind==='warn'?' warn':'')):'hidden'}
function toast(text,ok){note('appMsg',text,ok?'ok':undefined);if(text)setTimeout(function(){note('appMsg','')},4000)}
function api(method,path,body){
  var o={method:method,headers:{'X-FALI-Admin':'1'},credentials:'same-origin'};
  if(body!==undefined){o.headers['Content-Type']='application/json';o.body=JSON.stringify(body)}
  return fetch(path,o).then(function(r){return r.text().then(function(x){var j=null;try{j=JSON.parse(x)}catch(e){}
    if(!r.ok){var e=new Error((j&&j.message)||('HTTP '+r.status));e.status=r.status;e.code=j&&j.error;throw e}return j})});
}
function handle(err){if(err.status===401){showView('loginView');return}if(err.code==='password_change_required'){state.user.mustChangePassword=true;enter(state.user);return}toast(errMsg(err))}
function copyText(text){return navigator.clipboard.writeText(text).then(function(){toast(t('copied'),true)}).catch(function(){})}

/* theme + language */
function currentTheme(){return document.documentElement.getAttribute('data-theme')||'light'}
function applyTheme(th){document.documentElement.setAttribute('data-theme',th);$('themeBtn').textContent=th==='dark'?t('theme_light'):t('theme_dark');if(window.monaco)window.monaco.editor.setTheme(th==='dark'?'vs-dark':'vs');capRender()}
document.documentElement.setAttribute('data-theme',localStorage.getItem('fali-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));
$('themeBtn').onclick=function(){var n=currentTheme()==='dark'?'light':'dark';localStorage.setItem('fali-theme',n);applyTheme(n)};
$('langBtn').onclick=function(){state.lang=state.lang==='zh'?'en':'zh';localStorage.setItem('fali-lang',state.lang);applyLang()};
function applyLang(){
  document.documentElement.lang=state.lang==='zh'?'zh-Hant':'en';document.title=t('title');
  Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'),function(e){e.textContent=t(e.getAttribute('data-i18n'))});
  Array.prototype.forEach.call(document.querySelectorAll('[data-i18n-ph]'),function(e){e.setAttribute('placeholder',t(e.getAttribute('data-i18n-ph')))});
  $('langBtn').textContent=t('lang_btn');applyTheme(currentTheme());
  $('dTitle').textContent=state.editingNew?t('d_new'):t('d_edit');
  if(state.route)renderCurrent();
}

/* captcha (Cloudflare Turnstile) */
var cap={id:null,token:''};
function capLoad(){if(!state.siteKey)return;var s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.async=true;s.onload=capRender;document.head.appendChild(s)}
function capRender(){
  if(!state.siteKey||!window.turnstile||$('loginView').classList.contains('hidden'))return;
  if(cap.id!==null){try{window.turnstile.remove(cap.id)}catch(e){}}
  cap.token='';$('tsBox').textContent='';
  cap.id=window.turnstile.render('#tsBox',{sitekey:state.siteKey,theme:currentTheme(),language:state.lang==='zh'?'zh-tw':'en',
    callback:function(tk){cap.token=tk},'expired-callback':function(){cap.token=''},'error-callback':function(){cap.token=''}});
}
function capReset(){cap.token='';if(cap.id!==null&&window.turnstile){try{window.turnstile.reset(cap.id)}catch(e){}}}

/* views and routing */
function showView(id){['loginView','pwView','appShell'].forEach(function(v){$(v).classList.toggle('hidden',v!==id)});$('pageTitle').textContent=id==='appShell'?t('nav_'+(state.route||'overview')):t('title');if(id==='loginView')capRender()}
function route(){var h=(location.hash||'').replace(/^#\/?/,'').split('/');return {name:ROUTES.indexOf(h[0])>=0?h[0]:'overview',arg:h[1]?decodeURIComponent(h[1]):null}}
function go(name,arg){location.hash='#/'+name+(arg?'/'+encodeURIComponent(arg):'')}
window.addEventListener('hashchange',function(){if(state.user&&!state.user.mustChangePassword&&!$('appShell').classList.contains('hidden'))renderRoute()});
function renderRoute(){
  var r=route();state.route=r.name;
  ROUTES.forEach(function(n){$('view_'+n).classList.toggle('hidden',n!==r.name);$('nav_'+n).classList.toggle('active',n===r.name)});
  $('pageTitle').textContent=t('nav_'+r.name);
  if(r.name==='overview')loadOverview();
  else if(r.name==='data')initData(r.arg);
  else if(r.name==='tools')initTools();
  else if(r.name==='security')loadSettings();
  else if(r.name==='docs')loadDocs();
}
function renderCurrent(){
  if(!state.route)return;$('pageTitle').textContent=$('appShell').classList.contains('hidden')?t('title'):t('nav_'+state.route);
  if(state.route==='overview')renderOverview();else if(state.route==='data'){renderChips();renderRows()}
  else if(state.route==='security')renderSettings();else if(state.route==='tools')renderToolOut();else if(state.route==='docs')renderDocs();
}

/* auth */
function boot(){api('GET','/cp/api/me').then(function(me){state.user=me;enter(me)}).catch(function(){showView('loginView')})}
function enter(me){
  $('who').textContent=me.username;
  if(me.mustChangePassword){$('pwCancel').classList.add('hidden');$('pwHint').classList.remove('hidden');showView('pwView')}
  else{showView('appShell');if(!location.hash)go('overview');renderRoute()}
}
$('loginForm').onsubmit=function(e){e.preventDefault();note('loginMsg','');
  if(state.siteKey&&!cap.token){note('loginMsg',t('e_captcha_required'));return}
  api('POST','/cp/api/login',{username:$('lu').value.trim(),password:$('lp').value,captcha:cap.token}).then(function(me){$('lp').value='';state.user=me;enter(me)}).catch(function(err){note('loginMsg',errMsg(err));capReset()})};
$('pwForm').onsubmit=function(e){e.preventDefault();note('pwMsg','');
  if($('np').value!==$('np2').value){note('pwMsg',t('pw_mismatch'));return}
  api('POST','/cp/api/change-password',{oldPassword:$('op').value,newPassword:$('np').value}).then(function(){$('op').value=$('np').value=$('np2').value='';state.user.mustChangePassword=false;$('pwHint').classList.add('hidden');showView('appShell');if(!location.hash)go('overview');renderRoute();toast(t('pw_changed'),true)}).catch(function(err){note('pwMsg',errMsg(err))})};
$('pwCancel').onclick=function(){showView('appShell');renderRoute()};
$('pwBtn').onclick=function(){$('pwCancel').classList.toggle('hidden',!!(state.user&&state.user.mustChangePassword));note('pwMsg','');showView('pwView')};
$('logoutBtn').onclick=function(){api('POST','/cp/api/logout').finally(function(){state.user=null;state.table=null;showView('loginView')})};
ROUTES.forEach(function(n){$('nav_'+n).onclick=function(){go(n)}});

/* overview */
function loadOverview(){api('GET','/cp/api/overview').then(function(r){state.ov=r;renderOverview()}).catch(handle)}
function statCard(k,v){return el('div',{class:'card stat'},[el('div',{class:'k',text:k}),el('div',{class:'v',text:v})])}
function renderOverview(){
  var o=state.ov,box=$('ovCards');box.textContent='';if(!o)return;
  var s=o.signing;
  box.appendChild(statCard(t('ov_tables'),String(o.tables.length)));
  box.appendChild(statCard(t('ov_size'),fmtBytes(o.dbSizeBytes)));
  box.appendChild(statCard(t('ov_hash'),s.hashToken.source?t('src_'+s.hashToken.source):'-'));
  box.appendChild(statCard(t('ov_salt'),t('src_'+s.salt.source)));
  box.appendChild(statCard(t('ov_clear'),s.clearPoolEnabled?t('ov_on'):t('ov_off')));
  box.appendChild(statCard(t('ov_ver'),o.version));
  note('ovWarn',s.configured?'':t('ov_warn_nohash'),'warn');
  var bars=$('ovBars');bars.textContent='';
  if(state.counts){var max=1;state.counts.forEach(function(c){if(c.count>max)max=c.count});
    state.counts.forEach(function(c){var fill=el('div',{class:'fill'});fill.style.width=Math.max(2,Math.round(c.count/max*100))+'%';
      bars.appendChild(el('div',{class:'bar'},[el('span',{class:'mono',text:c.table_name}),el('div',{class:'track'},[fill]),el('span',{class:'muted',text:t('rows_n',c.count)})]))})}
}
$('ovLoadCounts').onclick=function(){api('GET','/cp/api/stats/counts').then(function(r){state.counts=r.counts;renderOverview()}).catch(handle)};
$('qaData').onclick=function(){go('data')};$('qaTools').onclick=function(){go('tools')};$('qaSec').onclick=function(){go('security')};

/* data */
function initData(arg){
  api('GET','/cp/api/tables').then(function(r){
    state.tables=r.tables;
    var pick=arg&&r.tables.indexOf(arg)>=0?arg:(state.table&&r.tables.indexOf(state.table)>=0?state.table:(r.tables.indexOf('maindata')>=0?'maindata':r.tables[0]));
    renderChips();if(pick)selectTable(pick,!arg||arg!==pick)
  }).catch(handle)}
function renderChips(){var box=$('chips');box.textContent='';state.tables.forEach(function(n){var b=el('button',{class:'chip'+(n===state.table?' active':''),type:'button',text:n});b.onclick=function(){go('data',n)};box.appendChild(b)})}
function selectTable(n,silent){
  if(state.table!==n){state.table=n;state.count=null;state.sel={};$('cnt').textContent=''}
  $('delTable').disabled=(n==='maindata');renderChips();
  if(silent&&route().arg!==n)history.replaceState(null,'','#/data/'+encodeURIComponent(n));
  search()}
$('addTable').onclick=function(){var n=prompt(t('new_table_name'));if(!n||!n.trim())return;
  api('POST','/cp/api/tables',{name:n.trim()}).then(function(){toast(t('table_created'),true);state.table=n.trim().toLowerCase();go('data',state.table);initData(state.table)}).catch(handle)};
$('delTable').onclick=function(){if(!state.table||!confirm(t('confirm_del_table',state.table)))return;
  api('DELETE','/cp/api/tables?name='+encodeURIComponent(state.table)).then(function(){state.table=null;toast(t('table_deleted'),true);go('data');initData(null)}).catch(handle)};
$('countBtn').onclick=function(){if(!state.table)return;api('GET','/cp/api/tables/count?name='+encodeURIComponent(state.table)).then(function(r){state.count=r.count;$('cnt').textContent=t('rows_n',r.count)}).catch(handle)};
function query(cursor){var p=['table='+encodeURIComponent(state.table),'limit='+$('lim').value],g=$('fg').value,i=$('fi').value;
  if(g!=='')p.push('group='+encodeURIComponent(g));if(i!=='')p.push('idPrefix='+encodeURIComponent(i));
  if(cursor){p.push('cursorGroup='+encodeURIComponent(cursor.group));p.push('cursorId='+encodeURIComponent(cursor.id))}return '/cp/api/data?'+p.join('&')}
var loading=false;
function search(){state.rows=[];state.cursor=null;state.sel={};loading=true;renderRows();load()}
function load(){if(!state.table)return;loading=true;
  api('GET',query(state.cursor)).then(function(r){loading=false;state.rows=state.rows.concat(r.rows);state.cursor=r.nextCursor;renderRows()}).catch(function(e){loading=false;renderRows();handle(e)})}
function keyOf(r){return JSON.stringify([r.group_key,r.id])}
function cell(label,text,cls){var c=el('td',{'data-label':label,class:cls||''});c.textContent=text;return c}
function renderRows(){
  var body=$('rows');body.textContent='';
  if(loading&&state.rows.length===0){for(var i=0;i<5;i++){var tr=el('tr',{class:'skel'});for(var j=0;j<5;j++)tr.appendChild(el('td',{},[el('div')]));body.appendChild(tr)}}
  state.rows.forEach(function(r){
    var k=keyOf(r),tr=el('tr',{class:state.sel[k]?'sel':''}),cbtd=el('td',{class:'cb'}),cb=el('input',{type:'checkbox'});cb.checked=!!state.sel[k];
    cb.onclick=function(e){e.stopPropagation();if(cb.checked)state.sel[k]=r;else delete state.sel[k];renderRows()};cbtd.appendChild(cb);tr.appendChild(cbtd);
    tr.appendChild(cell(t('th_group'),r.group_key,'mono'));tr.appendChild(cell(t('th_id'),r.id,'mono'));
    tr.appendChild(cell(t('th_size'),t('size_chars',r.size)));tr.appendChild(cell(t('th_data'),r.preview+(r.size>200?'\u2026':''),'mono'));
    tr.onclick=function(){openEditor(r.group_key,r.id)};body.appendChild(tr)});
  var empty=!loading&&state.rows.length===0;
  $('empty').classList.toggle('hidden',!empty||!state.table);$('noTable').classList.toggle('hidden',!!state.table);
  $('more').classList.toggle('hidden',!state.cursor);
  var n=Object.keys(state.sel).length;$('bulkBar').classList.toggle('hidden',n===0);$('selN').textContent=t('selected_n',n);
  $('selAll').checked=state.rows.length>0&&n===state.rows.length;
}
$('selAll').onclick=function(){state.sel={};if($('selAll').checked)state.rows.forEach(function(r){state.sel[keyOf(r)]=r});renderRows()};
$('clearSel').onclick=function(){state.sel={};renderRows()};
$('bulkDel').onclick=function(){var keys=Object.keys(state.sel).map(function(k){var a=JSON.parse(k);return {group:a[0],id:a[1]}});if(!keys.length||!confirm(t('bulk_confirm',keys.length)))return;
  var done=0,chain=Promise.resolve();
  for(var i=0;i<keys.length;i+=50)(function(chunk){chain=chain.then(function(){return api('POST','/cp/api/items/delete',{table:state.table,keys:chunk}).then(function(r){done+=r.deleted})})})(keys.slice(i,i+50));
  chain.then(function(){toast(t('bulk_done',done),true);search()}).catch(function(e){handle(e);search()})};
$('searchForm').onsubmit=function(e){e.preventDefault();search()};$('more').onclick=load;
$('emptyAdd').onclick=function(){$('addItem').click()};

/* Monaco (lazy, from CDN, with plain-textarea fallback) */
var monP=null,editor=null;
function loadMonaco(){
  if(monP)return monP;
  monP=new Promise(function(resolve){
    var timer=setTimeout(function(){resolve(null)},12000);
    var s=document.createElement('script');s.src=MON+'/vs/loader.js';s.integrity=MON_SRI;s.crossOrigin='anonymous';
    s.onerror=function(){clearTimeout(timer);resolve(null)};
    s.onload=function(){
      try{
        window.require.config({paths:{vs:MON+'/vs'}});
        window.MonacoEnvironment={getWorkerUrl:function(){return URL.createObjectURL(new Blob(['self.MonacoEnvironment={baseUrl:"'+MON+'/"};importScripts("'+MON+'/vs/base/worker/workerMain.js");'],{type:'text/javascript'}))}};
        window.require(['vs/editor/editor.main'],function(){clearTimeout(timer);resolve(window.monaco)},function(){clearTimeout(timer);resolve(null)});
      }catch(e){clearTimeout(timer);resolve(null)}};
    document.head.appendChild(s)});
  return monP}
function isJson(v){try{var x=JSON.parse(v);return x!==null&&typeof x==='object'}catch(e){return false}}
function getData(){return editor?editor.getValue():$('ed').value}
function setData(v){if(editor)editor.setValue(v);else $('ed').value=v;updateJsonState()}
function updateJsonState(){var v=getData(),ok=v.trim()!==''&&isJson(v);$('jsonState').textContent=ok?t('json_ok'):'';$('jsonState').className=ok?'badge':'hidden';
  if(editor&&window.monaco){window.monaco.editor.setModelLanguage(editor.getModel(),ok?'json':'plaintext')}}
function ensureEditor(initial){
  $('monNote').textContent=t('mon_loading');$('monNote').classList.remove('hidden');
  loadMonaco().then(function(m){
    if(!m){$('mon').classList.add('hidden');$('ed').classList.remove('hidden');$('monNote').textContent=t('mon_fallback');$('ed').value=initial;updateJsonState();return}
    $('monNote').classList.add('hidden');$('ed').classList.add('hidden');$('mon').classList.remove('hidden');
    if(!editor){editor=m.editor.create($('mon'),{value:initial,language:'plaintext',theme:currentTheme()==='dark'?'vs-dark':'vs',automaticLayout:true,minimap:{enabled:false},wordWrap:'on',scrollBeyondLastLine:false,fontSize:13,tabSize:2});
      var timer=null;editor.onDidChangeModelContent(function(){clearTimeout(timer);timer=setTimeout(updateJsonState,250)})}
    else editor.setValue(initial);
    updateJsonState()})}
$('fmtJson').onclick=function(){var v=getData();if(!isJson(v)){toast(t('invalid_json'));return}setData(JSON.stringify(JSON.parse(v),null,2))};
$('minJson').onclick=function(){var v=getData();if(!isJson(v)){toast(t('invalid_json'));return}setData(JSON.stringify(JSON.parse(v)))};
$('copyData').onclick=function(){copyText(getData())};

/* item dialog */
var dlg=$('dlg');
function fillForm(row,isNew){
  state.editing=isNew?null:{group:row.group_key,id:row.id};state.editingNew=isNew;
  $('dTitle').textContent=isNew?t('d_new'):t('d_edit');
  $('eg').value=row.group_key||'';$('ei').value=row.id||'';$('eg').disabled=$('ei').disabled=!isNew;
  $('e1').value=row.ext1||'';$('e2').value=row.ext2||'';$('e3').value=row.ext3||'';
  $('dDel').classList.toggle('hidden',isNew);note('dMsg','');$('snipOut').textContent='';
  dlg.showModal();ensureEditor(row.data||'')}
function openEditor(g,i){api('GET','/cp/api/item?table='+encodeURIComponent(state.table)+'&group='+encodeURIComponent(g)+'&id='+encodeURIComponent(i)).then(function(r){fillForm(r,false)}).catch(handle)}
$('addItem').onclick=function(){if(state.table)fillForm({},true)};
$('dCancel').onclick=function(){dlg.close()};
function ext(v){return v===''?null:v}
$('dForm').onsubmit=function(e){e.preventDefault();var isNew=!state.editing;
  var body={group:$('eg').value,id:$('ei').value,data:getData(),ext1:ext($('e1').value),ext2:ext($('e2').value),ext3:ext($('e3').value)};
  api(isNew?'POST':'PUT','/cp/api/item?table='+encodeURIComponent(state.table),body).then(function(){dlg.close();toast(isNew?t('created'):t('saved'),true);search()}).catch(function(err){note('dMsg',errMsg(err))})};
$('dDel').onclick=function(){var s=state.editing;if(!s||!confirm(t('confirm_del_item')))return;
  api('DELETE','/cp/api/item?table='+encodeURIComponent(state.table)+'&group='+encodeURIComponent(s.group)+'&id='+encodeURIComponent(s.id)).then(function(){dlg.close();toast(t('deleted'),true);search()}).catch(function(err){note('dMsg',errMsg(err))})};

/* code snippets */
var EP={update:{path:'/api/Op/Update',fields:['Table','Group','Id','Data','Ext1','Ext2','Ext3'],kind:'data'},delete:{path:'/api/Op/Delete',fields:['Table','Group','Id'],kind:'data'},
  createtable:{path:'/api/Op/CreateTable',fields:['Table'],kind:'table'},istableexisted:{path:'/api/Qu/IsTableExisted',fields:['Table'],kind:'table'},
  getfulldata:{path:'/api/Qu/GetFullData',fields:['Table','Group','Id'],kind:'data'},isdataexist:{path:'/api/Qu/IsDataExist',fields:['Table','Group','Id'],kind:'data'}};
function shq(s){return "'"+String(s).replace(/'/g,"'\\''")+"'"}
function csq(s){return '"'+String(s).replace(/\\/g,'\\\\').replace(/"/g,'\\"').replace(/\r/g,'\\r').replace(/\n/g,'\\n')+'"'}
function pyv(v){return v===null?'None':JSON.stringify(v)}
function creds(){var s=state.settings;return {token:(s&&s.hashToken&&s.hashToken.value)||'YOUR_HASH_TOKEN',salt:(s&&s.salt&&s.salt.value)||'no2don'}}
function ensureCreds(){return api('GET','/cp/api/settings').then(function(r){state.settings=r}).catch(function(){})}
function snippet(lang,endpoint,f){
  var cr=creds(),e=EP[endpoint],origin=location.origin,body={},signTable=f.Table||'';
  if((endpoint==='getfulldata'||endpoint==='isdataexist')&&!signTable)signTable='maindata';
  e.fields.forEach(function(k){var v=f[k];body[k]=(v===undefined||v==='')?(k==='Table'||k==='Group'||k==='Id'||k==='Data'?(v===undefined?'':v):null):v});
  var url=origin+e.path,L=[],expr;
  if(lang==='curl'){
    var tbl=shq(signTable);
    L.push('HASH_TOKEN='+shq(cr.token)+'; SALT='+shq(cr.salt));
    if(e.kind==='data'){L.push('GROUP='+shq(f.Group||'')+'; ID='+shq(f.Id||'')+'; TABLE='+tbl);L.push('SIGN=$(printf \'%s\' "\${TABLE}\${GROUP}\${ID},\${HASH_TOKEN}\${SALT}" | md5sum | cut -d\' \' -f1)')}
    else{L.push('TABLE='+tbl);L.push('SIGN=$(printf \'%s\' "\${TABLE},\${HASH_TOKEN}\${SALT}" | md5sum | cut -d\' \' -f1)')}
    var bj=JSON.parse(JSON.stringify(body));bj.Sign='__SIGN__';
    L.push('curl -s '+shq(url)+" -H 'Content-Type: application/json' \\");
    L.push('  -d "$(printf \'%s\' '+shq(JSON.stringify(bj))+' | sed "s/__SIGN__/$SIGN/")"');
  }else if(lang==='js'){
    L.push("import { createHash } from 'node:crypto';");
    L.push('const HASH_TOKEN = '+JSON.stringify(cr.token)+', SALT = '+JSON.stringify(cr.salt)+';');
    L.push("const md5 = (s) => createHash('md5').update(s + SALT, 'utf8').digest('hex');");
    L.push('const body = '+JSON.stringify(body,null,2)+';');
    expr=e.kind==='data'?JSON.stringify(signTable)+" + body.Group + body.Id + ',' + HASH_TOKEN":JSON.stringify(signTable)+" + ',' + HASH_TOKEN";
    L.push('body.Sign = md5('+expr+');');
    L.push("const res = await fetch("+JSON.stringify(url)+", { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });");
    L.push('console.log(await res.json());');
  }else if(lang==='python'){
    L.push('import hashlib, requests');
    L.push('HASH_TOKEN, SALT = '+JSON.stringify(cr.token)+', '+JSON.stringify(cr.salt));
    L.push("md5 = lambda s: hashlib.md5((s + SALT).encode('utf-8')).hexdigest()");
    L.push('body = {'+Object.keys(body).map(function(k){return JSON.stringify(k)+': '+pyv(body[k])}).join(', ')+'}');
    expr=e.kind==='data'?JSON.stringify(signTable)+' + body["Group"] + body["Id"] + "," + HASH_TOKEN':JSON.stringify(signTable)+' + "," + HASH_TOKEN';
    L.push('body["Sign"] = md5('+expr+')');
    L.push('print(requests.post('+JSON.stringify(url)+', json=body).json())');
  }else{
    L.push('using System.Net.Http.Json; using System.Security.Cryptography; using System.Text;');
    L.push('const string HashToken = '+csq(cr.token)+', Salt = '+csq(cr.salt)+';');
    L.push('static string Md5(string s) => Convert.ToHexString(MD5.HashData(Encoding.UTF8.GetBytes(s + Salt))).ToLowerInvariant();');
    L.push('var body = new Dictionary<string, string?> {');
    Object.keys(body).forEach(function(k){L.push('  ['+csq(k)+'] = '+(body[k]===null?'null':csq(body[k]))+',')});
    L.push('};');
    expr=e.kind==='data'?csq(signTable)+' + body["Group"] + body["Id"] + "," + HashToken':csq(signTable)+' + "," + HashToken';
    L.push('body["Sign"] = Md5('+expr+');');
    L.push('using var http = new HttpClient();');
    L.push('var res = await http.PostAsJsonAsync('+csq(url)+', body);');
    L.push('Console.WriteLine(await res.Content.ReadAsStringAsync());');
  }
  return L.join('\n')}
function itemFields(){return {Table:state.table,Group:$('eg').value,Id:$('ei').value,Data:getData(),Ext1:$('e1').value,Ext2:$('e2').value,Ext3:$('e3').value}}
function renderSnip(){$('snipOut').textContent=snippet($('snipLang').value,$('snipAct').value,itemFields())}
$('snipLang').onchange=renderSnip;$('snipAct').onchange=renderSnip;$('snipDetails').addEventListener('toggle',function(){if($('snipDetails').open)ensureCreds().then(renderSnip)});
$('snipCopy').onclick=function(){copyText($('snipOut').textContent)};

/* export */
var exportStop=false;
$('exportBtn').onclick=function(){if(!state.table)return;$('exMsg').className='hidden';$('exBar').style.width='0';$('exStart').disabled=false;$('dlgEx').showModal()};
$('exClose').onclick=function(){exportStop=true;$('dlgEx').close()};
$('exStop').onclick=function(){exportStop=true};
function csvCell(v){if(v===null||v===undefined)return '';var s=String(v);return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}
function download(name,type,text){var a=el('a',{href:URL.createObjectURL(new Blob([text],{type:type})),download:name});document.body.appendChild(a);a.click();a.remove()}
$('exStart').onclick=function(){
  var fmt=$('exFmt').value,out=[],cursor=null,CAP=50000;exportStop=false;$('exStart').disabled=true;$('exStop').classList.remove('hidden');
  function page(){
    if(exportStop){return finish(false)}
    var u='/cp/api/export?table='+encodeURIComponent(state.table)+'&limit=100'+(cursor?'&cursorGroup='+encodeURIComponent(cursor.group)+'&cursorId='+encodeURIComponent(cursor.id):'');
    api('GET',u).then(function(r){
      r.rows.forEach(function(x){out.push({group:x.group_key,id:x.id,data:x.data,ext1:x.ext1,ext2:x.ext2,ext3:x.ext3})});
      note('exMsg',t('ex_progress',out.length),'ok');
      if(out.length>=CAP){return finish(true)}
      cursor=r.nextCursor;if(cursor)page();else finish(false)}).catch(function(e){note('exMsg',errMsg(e));$('exStart').disabled=false;$('exStop').classList.add('hidden')})}
  function finish(capped){
    $('exStop').classList.add('hidden');$('exStart').disabled=false;
    if(out.length===0){note('exMsg',t('ex_empty'),'warn');return}
    var stamp=new Date().toISOString().slice(0,10).replace(/-/g,''),name=state.table+'-'+stamp;
    if(fmt==='json')download(name+'.json','application/json',JSON.stringify(out,null,2));
    else{var lines=['group,id,data,ext1,ext2,ext3'];out.forEach(function(x){lines.push([x.group,x.id,x.data,x.ext1,x.ext2,x.ext3].map(csvCell).join(','))});download(name+'.csv','text/csv;charset=utf-8','\uFEFF'+lines.join('\r\n'))}
    note('exMsg',capped?t('ex_cap',CAP):t('ex_done',out.length),capped?'warn':'ok')}
  page()};

/* import */
var importRows=[];
function parseCSV(text){var rows=[],row=[],f='',q=false;text=text.replace(/^\uFEFF/,'');
  for(var i=0;i<text.length;i++){var c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;else if(c===','){row.push(f);f=''}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(f);f='';rows.push(row);row=[]}else f+=c}
  if(f!==''||row.length){row.push(f);rows.push(row)}return rows}
var ALIAS={group:'group',partitionkey:'group',id:'id',rowkey:'id',data:'data',ext1:'ext1',ext2:'ext2',ext3:'ext3'};
function normRow(o){var r={group:null,id:null,data:null,ext1:null,ext2:null,ext3:null};
  Object.keys(o).forEach(function(k){var a=ALIAS[String(k).toLowerCase()];if(a){var v=o[k];r[a]=(v===null||v===undefined||v==='')?null:(typeof v==='string'?v:JSON.stringify(v))}});
  return (r.group&&r.id&&r.data)?r:null}
function parseImport(name,text){
  var raw=[];
  if(/\.csv$/i.test(name)){var rows=parseCSV(text);var h=(rows.shift()||[]).map(function(x){return x.trim()});
    rows.forEach(function(r){if(r.length===1&&r[0]==='')return;var o={};h.forEach(function(k,i){o[k]=r[i]});raw.push(o)})}
  else{var j=JSON.parse(text);raw=Array.isArray(j)?j:(j&&Array.isArray(j.rows)?j.rows:null);if(!raw)throw new Error('format')}
  var ok=[],bad=0;raw.forEach(function(o){var n=(o&&typeof o==='object')?normRow(o):null;if(n)ok.push(n);else bad++});return {ok:ok,bad:bad}}
$('importBtn').onclick=function(){if(!state.table)return;importRows=[];$('imFile').value='';$('imPrev').className='hidden';$('imMsg').className='hidden';$('imBar').style.width='0';$('imStart').disabled=true;$('dlgIm').showModal()};
$('imClose').onclick=function(){$('dlgIm').close()};
$('imFile').onchange=function(){var f=$('imFile').files[0];if(!f)return;
  var rd=new FileReader();rd.onload=function(){try{var r=parseImport(f.name,String(rd.result));importRows=r.ok;note('imPrev',t('im_preview',r.ok.length,r.bad),r.ok.length?'ok':'warn');$('imStart').disabled=r.ok.length===0;if(!r.ok.length)note('imMsg',t('im_none'),'warn')}catch(e){importRows=[];$('imStart').disabled=true;note('imMsg',t('im_bad_file'))}};rd.readAsText(f)};
$('imStart').onclick=function(){
  var mode=$('imMode').value,rows=importRows,total=rows.length,done=0,changed=0,i=0;$('imStart').disabled=true;
  function next(){
    if(i>=total){note('imMsg',t('im_done',done,changed),'ok');$('imBar').style.width='100%';search();return}
    var chunk=[],size=0;while(i<total&&chunk.length<50&&size<700000){var r=rows[i];size+=r.data.length+(r.group.length+r.id.length)+64;chunk.push(r);i++}
    api('POST','/cp/api/import',{table:state.table,mode:mode,rows:chunk}).then(function(r){done+=r.processed;changed+=r.changed;$('imBar').style.width=Math.round(done/total*100)+'%';note('imMsg',t('im_progress',done,total),'ok');next()}).catch(function(e){note('imMsg',errMsg(e));$('imStart').disabled=false})}
  next()};

/* tools */
var toolInit=false;
function toolFields(){return {Table:$('tTable').value,Group:$('tGroup').value,Id:$('tId').value,Data:$('tData').value,Ext1:$('tE1').value,Ext2:$('tE2').value,Ext3:$('tE3').value}}
function toolEp(){return $('tEp').value}
function syncToolForm(){var e=EP[toolEp()];['Group','Id','Data','Ext1','Ext2','Ext3'].forEach(function(k){var box=$('tf'+k);if(box)box.classList.toggle('hidden',e.fields.indexOf(k)<0)});renderToolSnippet()}
function initTools(){if(!toolInit){toolInit=true;if(state.table)$('tTable').value=state.table}syncToolForm();ensureCreds().then(renderToolSnippet)}
$('tEp').onchange=syncToolForm;
['tTable','tGroup','tId','tData','tE1','tE2','tE3'].forEach(function(id){$(id).addEventListener('input',renderToolSnippet)});
$('tLang').onchange=renderToolSnippet;$('tCopy').onclick=function(){copyText($('tCode').textContent)};
function renderToolSnippet(){if(!$('view_tools')||$('view_tools').classList.contains('hidden'))return;$('tCode').textContent=snippet($('tLang').value,toolEp(),toolFields())}
function toolBody(sign){var e=EP[toolEp()],f=toolFields(),b={};e.fields.forEach(function(k){var v=f[k];b[k]=(k==='Ext1'||k==='Ext2'||k==='Ext3')&&v===''?null:v});b.Sign=sign;return b}
function signReq(){var f=toolFields();return api('POST','/cp/api/tools/sign',{endpoint:toolEp(),table:f.Table,group:f.Group,id:f.Id}).then(function(r){return r.sign})}
function renderToolOut(){var o=state.toolOut;$('tOut').classList.toggle('hidden',!o);if(!o)return;
  $('tReq').textContent=o.req||'';$('tSig').textContent=o.sign?t('tl_sigline')+': '+o.sign:'';
  $('tRespBox').classList.toggle('hidden',!o.resp);$('tResp').textContent=o.resp||'';
  var v=$('tVerdict');v.className='verdict hidden';
  if(o.verdict!==undefined){v.classList.remove('hidden');if(o.verdict===true){v.className='verdict msg ok';v.textContent=t('tl_verify_ok')}else if(o.verdict===false){v.className='verdict msg';v.textContent=t('tl_verify_bad')}else{v.className='verdict msg warn';v.textContent=t('tl_verify_na')}}}
$('tSignBtn').onclick=function(){note('tMsg','');signReq().then(function(sign){state.toolOut={sign:sign,req:JSON.stringify(toolBody(sign),null,2)};renderToolOut()}).catch(function(e){note('tMsg',e.status===400?t('tl_need_hash'):errMsg(e))})};
$('tSendBtn').onclick=function(){note('tMsg','');var ep=toolEp();if((ep==='update'||ep==='delete')&&!confirm(t('tl_write_warn')))return;
  signReq().then(function(sign){var body=toolBody(sign);state.toolOut={sign:sign,req:JSON.stringify(body,null,2)};
    return fetch(EP[ep].path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(function(r){return r.text().then(function(text){
      var shown=text;try{shown=JSON.stringify(JSON.parse(text),null,2)}catch(e){}
      state.toolOut.resp='HTTP '+r.status+'\n'+shown;
      return api('POST','/cp/api/tools/verify',{endpoint:ep,response:text}).then(function(v){state.toolOut.verdict=v.valid;renderToolOut()})})})}).catch(function(e){note('tMsg',e.status===400?t('tl_need_hash'):errMsg(e));renderToolOut()})};

/* security */
function fillSecInputs(){var s=state.settings;if(!s)return;$('sh').value=s.hashToken.value||'';$('ss').value=s.salt.value||''}
function loadSettings(){api('GET','/cp/api/settings').then(function(r){state.settings=r;renderSettings();fillSecInputs()}).catch(handle)}
function renderSettings(){var s=state.settings,box=$('secStatus');box.textContent='';if(!s)return;
  function line(text,cls){box.appendChild(el('div',{class:cls||'muted',text:text}))}
  line(t('sec_hash_src')+': '+(s.hashToken.source?t('src_'+s.hashToken.source):'-'));line(t('sec_salt_src')+': '+t('src_'+s.salt.source));
  line(s.previous.active?t('sec_prev',new Date(s.previous.until).toLocaleString(state.lang==='zh'?'zh-TW':'en-US')):t('sec_prev_none'));
  line(s.clearPoolEnabled?t('sec_clear_on'):t('sec_clear_off'));if(!s.configured)line(t('sec_none'),'msg')}
$('secForm').onsubmit=function(e){e.preventDefault();note('secMsg','');
  api('PUT','/cp/api/settings',{password:$('sp').value,hashToken:$('sh').value,salt:$('ss').value,graceSeconds:Number($('sg').value||0)}).then(function(r){
    $('sp').value='';$('sg').value='0';state.settings=r;renderSettings();fillSecInputs();note('secMsg',t('sec_saved'),'ok')}).catch(function(err){note('secMsg',errMsg(err))})};

/* docs */
var docsCache={};
function docsUrl(){return state.lang==='zh'?'/cp/docs.zh-tw.md':'/cp/docs.md'}
function renderDocs(){var u=docsUrl();
  if(docsCache[u]!==undefined){$('guide').textContent=docsCache[u];return}
  fetch(u,{credentials:'same-origin'}).then(function(r){return r.text()}).then(function(x){docsCache[u]=x;if(docsUrl()===u)$('guide').textContent=x})}
function loadDocs(){renderDocs()}
$('docsCopy').onclick=function(){var u=docsUrl();var go=function(){copyText(docsCache[u]||'')};if(docsCache[u]!==undefined)go();else fetch(u,{credentials:'same-origin'}).then(function(r){return r.text()}).then(function(x){docsCache[u]=x;go()})};

/* keyboard shortcuts */
document.addEventListener('keydown',function(e){
  var tag=(e.target&&e.target.tagName)||'';if(/INPUT|TEXTAREA|SELECT/.test(tag)||(e.target&&e.target.closest&&e.target.closest('.monaco-editor'))||e.ctrlKey||e.metaKey||e.altKey)return;
  if($('appShell').classList.contains('hidden'))return;
  if(e.key==='?'){$('dlgHelp').showModal();e.preventDefault()}
  else if(e.key==='/'&&state.route==='data'){$('fg').focus();e.preventDefault()}
  else if(e.key==='n'&&state.route==='data'&&state.table&&!document.querySelector('dialog[open]')){$('addItem').click();e.preventDefault()}});
$('helpBtn').onclick=function(){$('dlgHelp').showModal()};$('hClose').onclick=function(){$('dlgHelp').close()};

capLoad();applyLang();boot();
})();
`;
}
