export const CSS = String.raw`
:root{--bg:#f4f6fb;--panel:#fff;--panel2:#eef1f8;--text:#1a1f2e;--muted:#667085;--border:#dde2ee;--accent:#5b5bf0;--accent2:#8b5cf6;--accent-text:#fff;--danger:#d92d20;--ok:#12805c;--warn:#b54708;--shadow:0 1px 2px rgba(16,24,40,.06),0 8px 24px rgba(16,24,40,.06);--radius:14px}
[data-theme=dark]{--bg:#0d1017;--panel:#151a26;--panel2:#1c2333;--text:#e6e9f2;--muted:#8b95a9;--border:#27304a;--accent:#7c83ff;--accent2:#a78bfa;--accent-text:#0d1017;--danger:#ff6b60;--ok:#3ccf91;--warn:#f5a54a;--shadow:0 1px 2px rgba(0,0,0,.4),0 10px 30px rgba(0,0,0,.3)}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--text);font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans TC",sans-serif;min-height:100vh}
button,input,textarea,select{font:inherit;color:inherit}
.hidden{display:none!important}.grid{display:grid;gap:14px}.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.w90{width:90px}.mb10{margin-bottom:10px}.m0{margin:0}.f200{flex:1 1 200px}.f150{flex:1 1 150px}.ml-auto{margin-left:auto}
.muted{color:var(--muted)}.pad{padding:16px}.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.82rem;overflow-wrap:anywhere;word-break:break-word}
.logo{width:30px;height:30px;border-radius:9px;background:linear-gradient(135deg,var(--accent),var(--accent2));display:grid;place-items:center;color:#fff;font-weight:800;font-size:.95rem;flex:none}
header.top{position:sticky;top:0;z-index:30;display:flex;align-items:center;gap:8px;padding:10px 18px;background:color-mix(in srgb,var(--panel) 88%,transparent);backdrop-filter:blur(8px);border-bottom:1px solid var(--border)}
header.top h1{font-size:1.05rem;margin:0 auto 0 0;font-weight:700}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:38px;padding:6px 14px;border:1px solid var(--border);background:var(--panel);border-radius:10px;cursor:pointer;white-space:nowrap;transition:border-color .15s,transform .05s}
a.btn{text-decoration:none;color:inherit}a.btn.primary{color:#fff}.btn:hover{border-color:var(--accent)}.btn:active{transform:translateY(1px)}
.btn.primary{background:linear-gradient(135deg,var(--accent),var(--accent2));color:#fff;border-color:transparent;font-weight:600}
.btn.danger{color:var(--danger)}.btn.sm{min-height:32px;padding:3px 10px;font-size:.85rem}.btn:disabled{opacity:.5;cursor:not-allowed}
.card{background:var(--panel);border:1px solid var(--border);border-radius:var(--radius);box-shadow:var(--shadow)}
.center{min-height:calc(100vh - 62px);display:grid;place-items:center;padding:16px}
.form{width:min(430px,100%);padding:26px;display:grid;gap:14px}.form h2{margin:0}
.brandline{display:flex;align-items:center;gap:10px;font-weight:800;font-size:1.1rem}
label{display:grid;gap:4px;font-size:.85rem;color:var(--muted)}
input,textarea,select{width:100%;padding:9px 12px;background:var(--bg);border:1px solid var(--border);border-radius:10px;outline:none}
input[type=checkbox]{width:auto;accent-color:var(--accent)}
input:focus,textarea:focus,select:focus{border-color:var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 25%,transparent)}
textarea{min-height:200px;resize:vertical;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.85rem}
.msg{padding:9px 12px;border-radius:10px;font-size:.9rem;background:color-mix(in srgb,var(--danger) 14%,transparent);color:var(--danger)}
.msg.ok{background:color-mix(in srgb,var(--ok) 14%,transparent);color:var(--ok)}
.msg.warn{background:color-mix(in srgb,var(--warn) 16%,transparent);color:var(--warn)}
.shell{display:grid;grid-template-columns:236px 1fr;min-height:calc(100vh - 62px)}
aside.sidebar{position:sticky;top:62px;height:calc(100vh - 62px);padding:16px 12px;border-right:1px solid var(--border);background:var(--panel);display:flex;flex-direction:column;gap:6px;overflow:auto}
.nav{display:grid;gap:4px}
.navbtn{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;border:0;background:none;cursor:pointer;text-align:left;width:100%;color:var(--muted);font-weight:500}
.navbtn svg{width:18px;height:18px;flex:none}
.navbtn:hover{background:var(--panel2);color:var(--text)}
.navbtn.active{background:color-mix(in srgb,var(--accent) 15%,transparent);color:var(--accent);font-weight:700}
.sidefoot{margin-top:auto;display:grid;gap:8px;padding-top:12px;border-top:1px solid var(--border)}
.content{padding:20px;max-width:1280px;width:100%;margin:0 auto;display:grid;gap:16px;align-content:start;min-width:0}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px}
.stat{padding:16px;display:grid;gap:4px}.stat .k{font-size:.78rem;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)}.stat .v{font-size:1.5rem;font-weight:800}
.bars{display:grid;gap:10px;padding:16px}.bar{display:grid;grid-template-columns:140px 1fr 70px;gap:10px;align-items:center}
.bar .track{height:10px;background:var(--panel2);border-radius:99px;overflow:hidden}.bar .fill{height:100%;background:linear-gradient(90deg,var(--accent),var(--accent2));border-radius:99px;width:0}
.chips{display:flex;gap:6px;flex-wrap:wrap}
.chip{padding:6px 12px;border-radius:99px;border:1px solid var(--border);background:var(--panel);cursor:pointer}
.chip:hover{border-color:var(--accent)}.chip.active{background:var(--accent);color:var(--accent-text);border-color:var(--accent);font-weight:600}
.toolbar{display:flex;flex-wrap:wrap;gap:8px;padding:12px;align-items:end}.toolbar .grow{flex:1 1 160px;min-width:0}
.tablewrap{overflow:hidden}table{width:100%;border-collapse:collapse}
th,td{padding:10px 12px;text-align:left;border-bottom:1px solid var(--border);vertical-align:top}
th{font-size:.75rem;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);background:var(--panel2)}
th.cb,td.cb{width:34px;padding-right:0}
tbody tr{cursor:pointer}tbody tr:hover{background:var(--panel2)}tbody tr.sel{background:color-mix(in srgb,var(--accent) 10%,transparent)}
.skel td div{height:12px;border-radius:6px;background:linear-gradient(90deg,var(--panel2),var(--border),var(--panel2));background-size:200% 100%;animation:sh 1.2s infinite}
@keyframes sh{0%{background-position:200% 0}100%{background-position:-200% 0}}
.empty{display:grid;place-items:center;gap:6px;padding:42px 16px;text-align:center;color:var(--muted)}.empty svg{width:56px;height:56px;opacity:.6}
.badge{font-size:.75rem;padding:2px 8px;border-radius:99px;background:var(--panel2);color:var(--muted)}
.bulkbar{display:flex;gap:10px;align-items:center;padding:10px 14px;background:color-mix(in srgb,var(--accent) 12%,transparent);border:1px solid var(--accent);border-radius:12px}
dialog{border:1px solid var(--border);border-radius:var(--radius);background:var(--panel);color:var(--text);padding:0;width:min(860px,calc(100vw - 24px));max-height:calc(100vh - 24px);box-shadow:var(--shadow)}
dialog.narrow{width:min(560px,calc(100vw - 24px))}dialog::backdrop{background:rgba(0,0,0,.55)}
dialog form,dialog .dbody{display:grid;gap:12px;padding:18px}
#mon{height:min(340px,45vh);border:1px solid var(--border);border-radius:10px;overflow:hidden}
.docs pre,pre.out{white-space:pre-wrap;overflow-wrap:anywhere;margin:0;max-height:62vh;overflow:auto;padding:14px;background:var(--bg);border-radius:10px;font-size:.82rem;border:1px solid var(--border)}
pre.out{max-height:300px}
.tabs{display:flex;gap:6px;flex-wrap:wrap}.tab{padding:6px 12px;border-radius:10px;border:1px solid var(--border);background:var(--panel);cursor:pointer}.tab.active{background:var(--accent);color:var(--accent-text);border-color:var(--accent)}
details{border:1px solid var(--border);border-radius:10px;padding:8px 12px}summary{cursor:pointer;color:var(--muted)}
kbd{font:inherit;font-size:.8rem;padding:1px 7px;border:1px solid var(--border);border-bottom-width:2px;border-radius:6px;background:var(--panel2)}
.progress{height:8px;background:var(--panel2);border-radius:99px;overflow:hidden}.progress i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--accent),var(--accent2))}
.verdict{padding:8px 12px;border-radius:10px;font-weight:600}
@media (max-width:900px){.shell{grid-template-columns:1fr}aside.sidebar{position:static;height:auto;flex-direction:row;align-items:center;gap:8px;padding:8px 10px;border-right:0;border-bottom:1px solid var(--border);overflow-x:auto}
 .nav{display:flex;gap:4px}.navbtn{width:auto;white-space:nowrap;padding:8px 12px}.sidefoot{margin:0 0 0 auto;display:flex;border:0;padding:0;flex:none}.sidefoot .badge{display:none}.content{padding:12px}.bar{grid-template-columns:90px 1fr 56px}}
@media (max-width:700px){
 table,thead,tbody,tr,td{display:block}thead{display:none}
 tbody tr{padding:10px 12px;border-bottom:1px solid var(--border)}
 td{border:0;padding:2px 0}td[data-label]::before{content:attr(data-label) ": ";color:var(--muted);font-size:.75rem}td.cb{width:auto}
 dialog,dialog.narrow{width:100vw;max-width:100vw;height:100vh;max-height:100vh;border-radius:0;border:0}
 .toolbar .btn,.toolbar .grow{flex:1 1 100%}header.top{padding:8px 10px}
}
`;
