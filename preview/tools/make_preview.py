"""Make /preview/ copy of the live app with the Swamini Vato section. usage: make_preview.py REPO"""
import sys,os,re,shutil,json
R=sys.argv[1];P=os.path.join(R,'preview')
os.makedirs(P,exist_ok=True)
def rep(s,a,b,cnt=1):
    n=s.count(a)
    assert n==cnt,(n,a[:80])
    return s.replace(a,b)
# ---------- app.js ----------
s=open(os.path.join(R,'app.js'),encoding='utf-8').read()
# isolate preview data from the live app (same site = same storage); settings (font, size, theme, voice) stay shared
for k in ['hl','tags','pos','seen','last','hldel','sync','lastq','hlsort','nav','navy']:
    s=s.replace(f"'patrika.{k}'",f"'pv.{k}'")
s=rep(s,"const SYNCED=[","const SYNCED=[];const SYNCED_LIVE=[")
# no sync, no usage counts in the preview
s=rep(s,"const hit=(...keys)=>{try{","const hit=(...keys)=>{return;try{")
s=rep(s,"const loadSync=()=>syncP||","const loadSync=()=>Promise.reject(new Error('preview'))||syncP||")
# data paths: live issues from the parent folder, Swamini Vato from ./sv/
s=rep(s,"lib=await getJSON('issues/index.json')","lib=await getJSON('../issues/index.json')")
s=rep(s,"extras=await getJSON('issues/extras.json')","extras=await getJSON('../issues/extras.json')")
s=rep(s,"const loadIssue=async id=>cache[id]||(cache[id]=await getJSON('issues/'+encodeURIComponent(id)+'.json'));",
"""const isSV=x=>/^sv-\\d{2}$/.test(typeof x==='string'?x:x&&x.id);
const loadIssue=async id=>cache[id]||(cache[id]=await getJSON((isSV(id)?'sv/':'../issues/')+encodeURIComponent(id)+'.json'));
/* ---------- Swamini Vato ---------- */
let svIdx=null;const loadSV=async()=>svIdx||(svIdx=await getJSON('sv/index.json'));
const svNum=x=>+String(typeof x==='string'?x:x.id).slice(3);
const vatOf=(is,b)=>{if(!is||!isSV(is))return null;const [aid,i]=String(b).split('-');const a=is.articles.find(x=>x.id===aid);if(!a)return null;for(let k=+i;k>=0;k--){if(a.blocks[k]&&a.blocks[k].n)return a.blocks[k].n}return null};""")
s=rep(s,"const issueName=x=>{","const issueName=x=>{if(isSV(x))return 'Prakaran '+svNum(x);")
s=rep(s,"const markSeen=id=>{","const markSeen=id=>{if(isSV(id))return;")
# by-line for quotes from Swamini Vato
s=rep(s,"const guBy=a=>{","const guBy=a=>{if(cur&&isSV(cur)&&a&&/પ્રકરણ/.test(a.title))return 'શ્રી ગુણાતીતાનંદ સ્વામી';")
s=rep(s,"const spokenOf=(a,is)=>{","const spokenOf=(a,is,b)=>{if(is&&isSV(is)){const v=b?vatOf(is,b):null;return 'સ્વામીની વાતો · પ્રકરણ '+svNum(is)+(v?' · વાત '+v:'')}")
s=rep(s,"name:spokenOf(artOf(segs[0].b),cur)}","name:spokenOf(artOf(segs[0].b),cur,segs[0].b),title:isSV(cur)?'':artOf(segs[0].b)?.title}")
s=rep(s,"name:(cur&&cur.id===h.issue)?spokenOf(artOf(h.b),cur):issueName(h.issue)}","name:(cur&&cur.id===h.issue)?spokenOf(artOf(h.b),cur,h.b):issueName(h.issue),...(isSV(h.issue)?{title:''}:{})}")
# block kinds: colophon
s=rep(s,"const cls=b.k==='v'?'v':b.k==='b'?'b':b.k==='h'?'h':'';","const cls=b.k==='v'?'v':b.k==='b'?'b':b.k==='h'?'h':b.k==='c'?'c':'';\n  if(b.n)return `<p class=\"vat\" data-b=\"${bid}\" id=\"v${b.n}\">${x}</p>`;")
# library: Swamini Vato entry
s=rep(s,"  ${body||'<p class=\"empty\">No issues yet.</p>'}","  ${await svCard()}<div class=\"yr\">Patrika</div>${body||'<p class=\"empty\">No issues yet.</p>'}")
s=rep(s,"const blockHTML=(b,bid)=>{","""const svCard=async()=>{let ix;try{ix=await loadSV()}catch(e){return''}const ps=ix.prakarans;const last=store.get('pv.svlast',null);const lp=last&&ps.find(p=>p.id===last);
  const done=ps.filter(p=>libPct(p.id)>=99).length;
  return `<div class="yr">Swamini Vato</div><a class="row svrow" href="#sv"><span class="cover svc" aria-hidden="true"></span><span style="flex:1"><b class="gu">સ્વામીની વાતો</b><small>${ps.length} Prakarans · ${ps.reduce((t,p)=>t+p.vato,0).toLocaleString('en-IN')} vato${done?' · '+done+' read':''}</small></span><span aria-hidden="true">→</span></a>
  ${lp?`<a class="row svcont" href="#issue-${esc(lp.id)}"><span style="flex:1"><small>Continue Swamini Vato · ${pct(lp.id)}% read</small><b class="en">${esc(lp.name)}</b></span><span aria-hidden="true">→</span></a>`:''}`};
const svView=async()=>{cur=null;const ix=await loadSV();const ps=ix.prakarans;
  app.innerHTML=bar('Swamini Vato')+`<div class="wrap"><div class="ihead"><h1 class="gu">સ્વામીની વાતો</h1><p>Talks of Gunatitanand Swami · ${ps.length} Prakarans</p></div>
  <div class="issues">${ps.map(p=>`<a class="row" href="#issue-${esc(p.id)}"><span class="pnum">${p.n}</span><span style="flex:1"><b class="en">${esc(p.name)}</b><small class="gu">${esc(p.theme)}</small><small>${p.vato} vato</small>${libPct(p.id)?`<span class="mini"><i style="width:${libPct(p.id)}%"></i></span>`:''}</span>${libPct(p.id)?`<small class="pc">${libPct(p.id)>=99?'Read':libPct(p.id)+'%'}</small>`:''}</a>`).join('')}</div><div class="foot"></div></div>`;
  document.title='Swamini Vato · HP Aachaman'};
const blockHTML=(b,bid)=>{""")
# issue view: Prakaran variant
s=rep(s,"""  const l=await loadLib();const ix=l.findIndex(x=>x.id===id);const newer=l[ix-1],older=l[ix+1];""",
"""  if(isSV(id))store.set('pv.svlast',id);
  const sv=isSV(id);let l=sv?(await loadSV()).prakarans:await loadLib();if(sv)l=[...l].reverse();const ix=l.findIndex(x=>x.id===id);const newer=ix>0?l[ix-1]:null,older=ix>=0?l[ix+1]:null;""")
s=rep(s,"""<button class="lnk" data-link="${esc(a.id)}">${I.share} Share link to this article</button>""","""${isSV(is)?'':`<button class="lnk" data-link="${esc(a.id)}">${I.share} Share link to this article</button>`}""")
s=rep(s,"""${nx?`<button class="nextart\"""","""${nx&&!isSV(is)?`<button class="nextart\"""")
s=rep(s,"""<h3 class="cap">Contents</h3><ol class="toc" id="toc">${tocHTML(is,ex,null)}</ol>${arts}""","""${isSV(is)?svHead(is):`<h3 class="cap">Contents</h3><ol class="toc" id="toc">${tocHTML(is,ex,null)}</ol>`}${arts}""")
s=rep(s,"""<small>← Older issue</small>""","""<small>${sv?'← Previous':'← Older issue'}</small>""")
s=rep(s,"""<small>Newer issue →</small>""","""<small>${sv?'Next →':'Newer issue →'}</small>""")
s=rep(s,"""<div class="end">End of ${esc(issueName(is))}</div>""","""<div class="end">End of ${esc(sv?'Prakaran '+svNum(is):issueName(is))}</div>""")
s=rep(s,"const tocHTML=(is,ex,here)=>","""const vatGrid=is=>{const ns=is.articles[0].blocks.filter(b=>b.n).map(b=>b.n);return `<div class="vgrid">${ns.map(n=>`<a href="#issue-${esc(is.id)}--v${n}" data-goto="v${n}">${n}</a>`).join('')}</div>`};
const svHead=is=>`<p class="svsub gu">${esc(is.theme)}</p><p class="hint">${is.articles[0].blocks.filter(b=>b.n).length} vato · tap ${I.list} to go to a vat by number</p>`;
const tocHTML=(is,ex,here)=>""")
s=rep(s,"""    openSheet(`<h3>Contents · ${esc(issueName(cur))}</h3><ol class="toc">${tocHTML(cur,extras||{prasangs:[]},here)}</ol>""","""    if(isSV(cur)){let v=null;for(const p of app.querySelectorAll('p.vat')){if(p.getBoundingClientRect().top<innerHeight*.4)v=p.id;else break}
      openSheet(`<h3>Prakaran ${svNum(cur)} · go to vat</h3><p class="hint">${esc(cur.theme)}</p>${vatGrid(cur)}<div class="btns" style="grid-template-columns:1fr"><button data-x="close">Close</button></div>`);
      panel.querySelector('[data-x="close"]').addEventListener('click',closeSheet);const h=v&&panel.querySelector(`[data-goto="${v}"]`);if(h){h.classList.add('here');h.scrollIntoView({block:'center'})}return}
    openSheet(`<h3>Contents · ${esc(issueName(cur))}</h3><ol class="toc">${tocHTML(cur,extras||{prasangs:[]},here)}</ol>""")
# jumping to vat anchors (#issue-sv-01--v17)
s=rep(s,"const findTarget=t=>/^a\\d+-\\d+$/.test(t)?","const findTarget=t=>/^v\\d+$/.test(t)?app.querySelector('#'+t):/^a\\d+-\\d+$/.test(t)?")
s=rep(s,"""  else{el.scrollIntoView({block:'start'});if(t.startsWith('pg-'))scrollBy(0,-110)}onScroll()};""","""  else{el.scrollIntoView({block:'start'});if(t.startsWith('pg-'))scrollBy(0,-110);if(/^v\\d+$/.test(t))scrollBy(0,-70)}onScroll()};""")
s=rep(s,"const m=h.match(/^issue-(\\d{4}-\\d{2})(?:--(.+))?$/);","const m=h.match(/^issue-(\\d{4}-\\d{2}|sv-\\d{2})(?:--(.+))?$/);")
s=rep(s,"    if(h==='help'){helpView();return restore()}","    if(h==='help'){helpView();return restore()}\n    if(h==='sv'){await svView();return restore()}")
s=rep(s,"const SRC={library:'Home',","const SRC={sv:'Swamini Vato',library:'Home',")
# bar sub-line in a Prakaran: theme instead of article title
s=rep(s,"if(bs)bs.textContent=(a?a.title+' · ':'Contents · ')+pc+'% read';","if(bs)bs.textContent=(isSV(cur)?(curVat()?'Vat '+curVat()+' · ':''):(a?a.title+' · ':'Contents · '))+pc+'% read';")
s=rep(s,"/* ---------- reading position ---------- */","/* ---------- reading position ---------- */\nconst curVat=()=>{let v=null;for(const p of app.querySelectorAll('p.vat')){if(p.getBoundingClientRect().top<innerHeight*.4)v=p.id.slice(1);else break}return v};")
# search: choose Patrika or Swamini Vato
s=rep(s,"""<input id="sq" type="search" placeholder="Type a Gujarati word…" autocomplete="off" class="field">""","""<input id="sq" type="search" placeholder="Type a Gujarati word…" autocomplete="off" class="field">
    <div class="seg" role="group" aria-label="Search in"><button data-scope="pat">Patrika</button><button data-scope="sv">Swamini Vato</button></div>""")
s=rep(s,"""  let all=null,t;
  const load=async()=>{if(all)return all;const l=await loadLib();all=[];for(const x of l){""","""  let all=null,t,scope=store.get('pv.sscope','pat');const cache2={};
  const drawScope=()=>app.querySelectorAll('[data-scope]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.scope===scope));drawScope();
  app.querySelector('.seg').addEventListener('click',e=>{const b=e.target.closest('[data-scope]');if(!b)return;scope=b.dataset.scope;store.set('pv.sscope',scope);all=cache2[scope]||null;drawScope();run()});
  const load=async()=>{if(all)return all;const l=scope==='sv'?(await loadSV()).prakarans:await loadLib();all=[];if(scope==='sv')$('sinfo').textContent='Loading Swamini Vato (first time takes a moment)…';for(const x of l){""")
s=rep(s,"""a.blocks.forEach((b,i)=>all.push({is,a,b:a.id+'-'+i,x:plain(b.x)}))}catch(e){}}return all};""","""a.blocks.forEach((b,i)=>all.push({is,a,b:a.id+'-'+i,x:plain(b.x)}))}catch(e){}}cache2[scope]=all;return all};""")
s=rep(s,"""<small>${esc(issueName(r.is))} · ${esc(r.a.title)}</small>""","""<small>${isSV(r.is)?esc(issueName(r.is))+(vatOf(r.is,r.b)?' · Vat '+vatOf(r.is,r.b):''):esc(issueName(r.is))+' · '+esc(r.a.title)}</small>""")
s=rep(s,"<p>Find a word or phrase in every issue.</p>","<p>Find a word or phrase in every issue, or in Swamini Vato.</p>")
# highlights list label
s=rep(s,"""<small>${esc(issueName(h.issue))}${a?' · '+esc(a.title):''}${a?'<br>'+esc(shortDate(a,is)):''}</small>""","""<small>${isSV(h.issue)?'Swamini Vato · '+esc(issueName(h.issue))+(vatOf(is,h.b)?' · Vat '+vatOf(is,h.b):''):`${esc(issueName(h.issue))}${a?' · '+esc(a.title):''}${a?'<br>'+esc(shortDate(a,is)):''}`}</small>""")
# sync page: explain it is off here
s=rep(s,"""  try{await loadSync()}catch(e){$('syncbox').innerHTML='<p class="empty">Connect to the internet to set up sync.</p>';return}""","""  try{await loadSync()}catch(e){$('syncbox').innerHTML='<p class="empty">Sync is turned off in this preview, so nothing here mixes with the main app.</p>';return}""")
# help
s=rep(s,"""  <h3>Search and prasangs</h3>""","""  <h3>Swamini Vato</h3><p>On Home, tap <b>Swamini Vato</b> to see all Prakarans. Open one to read it; the app remembers your place in each Prakaran. Tap ${I.list} to jump to a vat by its number. Highlights, Share quote and Read aloud work the same as in the patrika.</p>
  <h3>Search and prasangs</h3>""")
open(os.path.join(P,'app.js'),'w',encoding='utf-8').write(s)
# ---------- index.html ----------
h=open(os.path.join(R,'index.html'),encoding='utf-8').read()
h=rep(h,'<meta name="viewport"','<meta name="robots" content="noindex,nofollow">\n<meta name="viewport"')
h=rep(h,'<title>HP Aachaman</title>','<title>HP Aachaman (preview)</title>')
for ic in ['icon-180.png','icon-32.png','icon-192.png']:
    h=h.replace(f'href="{ic}"',f'href="../{ic}"')
h=rep(h,"</style>",""".vat{position:relative}
.txt .c{text-align:center;white-space:pre-line;color:var(--deep);margin:2em 0 1em;font-size:calc(var(--fs)*.9)}
.txt .h{font-size:calc(var(--fs)*.92)}
.svsub{font:700 20px/1.4 "Noto Serif Gujarati",serif;color:var(--deep);margin:6px 0 2px}
.vgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(52px,1fr));gap:6px;margin:10px 0}
.vgrid a{display:grid;place-items:center;min-height:44px;border:1px solid var(--line);border-radius:10px;background:var(--card);text-decoration:none;font-size:15px;font-variant-numeric:tabular-nums}
.vgrid a.here{background:var(--mast);color:var(--mastInk);border-color:transparent}
.pnum{flex:none;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:var(--mast);color:var(--mastInk);font:700 18px/1 "Noto Serif",serif}
.row small.gu{color:var(--deep);font-size:15px}
.svc{background:linear-gradient(160deg,#b0602a,#7a2e1f)}
.svrow b{font-family:"Noto Serif Gujarati",serif}
.svcont{margin-top:10px;background:var(--mast);color:var(--mastInk);border-color:transparent}.svcont small{color:inherit;opacity:.8}
.pvtag{position:fixed;bottom:calc(8px + env(safe-area-inset-bottom));right:8px;z-index:3;font:600 11px/1 system-ui,sans-serif;background:#b3261e;color:#fff;border-radius:99px;padding:5px 9px;opacity:.85;pointer-events:none}
</style>""")
h=rep(h,'<script src="app.js"></script>','<div class="pvtag">PREVIEW</div>\n<script src="app.js"></script>')
open(os.path.join(P,'index.html'),'w',encoding='utf-8').write(h)
# ---------- manifest + service worker (own scope, own cache) ----------
m=json.load(open(os.path.join(R,'manifest.webmanifest')))
m['name']=m['short_name']='HP Aachaman Preview'
for i in m['icons']: i['src']='../'+i['src']
json.dump(m,open(os.path.join(P,'manifest.webmanifest'),'w'),ensure_ascii=False)
w=open(os.path.join(R,'sw.js'),encoding='utf-8').read()
w=re.sub(r"const V='patrika-v\d+';","const V='hpa-preview-v1';",w)
w=rep(w,"const SHELL=['./','index.html','app.js','manifest.webmanifest','icon-192.png'];","const SHELL=['./','index.html','app.js','manifest.webmanifest','sv/index.json'];")
w=rep(w,"ks.filter(k=>k!==V)","ks.filter(k=>k!==V&&k.startsWith('hpa-preview-'))")
w=w.replace("// Offline reading:","// PREVIEW copy (scope /preview/): only touches its own hpa-preview-* caches.\n// Offline reading:")
open(os.path.join(P,'sw.js'),'w',encoding='utf-8').write(w)
print('ok')
# ---------- round 2: home shows only the two sections; Patrika gets its own page ----------
s=open(os.path.join(P,'app.js'),encoding='utf-8').read()
s=rep(s,"<p>Patrika Reading Must</p>","<p>કથાવાર્તાનું મનન ચિંતન <span lang=\"en\">Must</span></p>")
s=rep(s,"const libraryView=async()=>{","const libraryView=async(mode)=>{")
s=rep(s,"""  app.innerHTML=`<div class="mast"><div class="wrap"><a class="helpbtn\"""","""  if(mode==='patrika'){
    app.innerHTML=bar('Patrika')+`<div class="wrap"><div class="ihead"><h1>Patrika</h1><p>Monthly issues, newest first.</p></div>${offlineNote()}${body||'<p class="empty">No issues yet.</p>'}<div class="foot">New issues appear here automatically.</div></div>`;
    document.title='Patrika · HP Aachaman';return}
  const newest=l[0];let svx=null;try{svx=await loadSV()}catch(e){}
  const secs=`<div class="secs"><a class="sec" href="#patrika"><span class="cover" aria-hidden="true"></span><span style="flex:1"><b>Patrika</b><small>Monthly issues${newest?' · latest '+esc(issueName(newest)):''}</small>${fresh.length?'<span class="new">New</span>':''}</span><span class="arr" aria-hidden="true">→</span></a>
    ${svx?`<a class="sec" href="#sv"><span class="cover svc" aria-hidden="true"></span><span style="flex:1"><b>Swamini Vato</b><small class="gu">સ્વામીની વાતો</small><small>${svx.prakarans.length} Prakarans</small></span><span class="arr" aria-hidden="true">→</span></a>`:''}</div>`;
  const svlast=store.get('pv.svlast',null),svlp=svx&&svlast&&svx.prakarans.find(p=>p.id===svlast);
  const svc=svlp?`<a class="row svcont" href="#issue-${esc(svlp.id)}"><span style="flex:1"><small>Continue Swamini Vato · ${pct(svlp.id)}% read</small><b class="en">${esc(svlp.name)}</b></span><span aria-hidden="true">→</span></a>`:'';
  app.innerHTML=`<div class="mast"><div class="wrap"><a class="helpbtn\"""")
s=rep(s,"""  <div class="wrap">${offlineNote()}${installCard()}${tod}${main}""","""  <div class="wrap">${offlineNote()}${tod}${secs}${main}${svc}${installCard()}""")
s=rep(s,"""  ${await svCard()}<div class="yr">Patrika</div>${body||'<p class="empty">No issues yet.</p>'}<div class="foot">New issues appear here automatically.<br>""","""  <div class="foot">""")
s=rep(s,"    if(h==='sv'){await svView();return restore()}","    if(h==='sv'){await svView();return restore()}\n    if(h==='patrika'){await libraryView('patrika');return restore()}")
s=rep(s,"const SRC={sv:'Swamini Vato',","const SRC={sv:'Swamini Vato',patrika:'Patrika',")
s=rep(s,"""const hlView=async()=>{""","""const hlView=async()=>{""")
open(os.path.join(P,'app.js'),'w',encoding='utf-8').write(s)
h=open(os.path.join(P,'index.html'),encoding='utf-8').read()
h=rep(h,"<p>Patrika Reading Must</p>","<p>કથાવાર્તાનું મનન ચિંતન <span lang=\"en\">Must</span></p>")
h=rep(h,"</style>",""".secs{display:grid;gap:12px;margin-top:22px}
.sec{display:flex;gap:16px;align-items:center;padding:18px 16px;border-radius:16px;background:var(--card);border:1px solid var(--line);text-decoration:none;min-height:96px}
.sec .cover{width:54px;height:72px}.sec b{display:block;font:700 24px/1.25 "Noto Serif","Noto Serif Gujarati",serif;color:var(--deep)}
.sec small{display:block;color:var(--mute);font-size:14px}.sec small.gu{color:var(--ink);font-size:16px}.sec .new{margin:6px 0 0}.sec .arr{font-size:22px;color:var(--acc)}
</style>""")
open(os.path.join(P,'index.html'),'w',encoding='utf-8').write(h)
print('round2 ok')
