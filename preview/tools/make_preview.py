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
# ---------- round 3: Swamini Vato one vat per screen; like + tag a vat ----------
s=open(os.path.join(P,'app.js'),encoding='utf-8').read()
# likes store
s=rep(s,"const allTags=()=>{const c={};for(const h of HL)","""let LIKES=store.get('pv.likes',[]);const saveLikes=()=>store.set('pv.likes',LIKES);
const likeOf=(issue,n)=>LIKES.find(x=>x.issue===issue&&x.n===n);
const allTags=()=>{const c={};for(const h of [...HL,...LIKES])""")
# tag sheet saves likes too
s=rep(s,"if(x.dataset.x==='ok'){for(const h of hs){const o=HL.find(y=>y.id===h.id);if(o){o.tags=[...chosen];o.u=Date.now()}}saveHL();say(chosen.size?'Topics saved':'Highlight saved')}",
"if(x.dataset.x==='ok'){for(const h of hs){const o=HL.find(y=>y.id===h.id)||LIKES.find(y=>y.id===h.id);if(o){o.tags=[...chosen];o.u=Date.now()}}saveHL();saveLikes();say(chosen.size?'Topics saved':'Saved')}")
# render a Prakaran as vat cards
s=rep(s,"  const arts=is.articles.map((a,k)=>{","""  const arts=sv?svArts(is):is.articles.map((a,k)=>{""")
s=rep(s,"const restoreReading=id=>{","""const svArts=is=>{const a=is.articles[0],gs=[];let pre=[];
  a.blocks.forEach((b,i)=>{const h=blockHTML(b,a.id+'-'+i);if(b.n){gs.push({n:b.n,html:pre.join('')+h});pre=[]}else if(b.k==='h'||pre.length||!gs.length)pre.push(h);else gs[gs.length-1].html+=h});
  if(pre.length&&gs.length)gs[gs.length-1].html+=pre.join('');
  const N=gs.length;svN=gs.map(g=>g.n);
  return `<section class="art sva" id="a1"><h2>${esc(a.title)}</h2><div class="txt">${gs.map(g=>`<section class="vatc" data-v="${g.n}" hidden><div class="vtools"><b class="vno">Vat ${g.n} <small>of ${N}</small></b>${likeBtns(is.id,g.n)}</div>${g.html}</section>`).join('')}</div></section>
  <div class="vnav" id="vnav"><button class="ib" data-vstep="-1" aria-label="Previous vat">←</button><button class="vmid" data-do="index" id="vmid">Vat</button><button class="ib" data-vstep="1" aria-label="Next vat">→</button></div>`};
let svN=[],svAt=0;
const likeBtns=(iss,n)=>{const L=likeOf(iss,n);return `<button class="vb${L?' on':''}" data-like="${n}" aria-pressed="${!!L}">${L?'♥ Liked':'♡ Like'}</button><button class="vb" data-vtag="${n}">Tags${L&&L.tags.length?' ('+L.tags.length+')':''}</button>`};
const showVat=(n,top=true)=>{if(!cur||!isSV(cur))return;const k=svN.indexOf(n);if(k<0)return;svAt=k;
  app.querySelectorAll('section.vatc').forEach(s=>{s.hidden=+s.dataset.v!==n});
  const m=$('vmid');if(m)m.innerHTML=`Vat ${n} <small>of ${svN.length}</small>`;
  app.querySelectorAll('[data-vstep]').forEach(b=>{const d=+b.dataset.vstep;const end=d<0?k===0:k===svN.length-1;b.classList.toggle('edge',end)});
  app.querySelectorAll('.end,.issnav').forEach(e=>e.style.display=k!==svN.length-1?'none':'');
  if(top){const sec=app.querySelector(`section.vatc[data-v="${n}"]`);if(sec){const y=sec.getBoundingClientRect().top+scrollY-62;scrollTo(0,k===0?0:Math.max(0,y))}}onScroll()};
const vatForBlock=b=>{const el=app.querySelector(`[data-b="${CSS.escape(b)}"]`);const s=el&&el.closest('section.vatc');return s?+s.dataset.v:null};
const stepVat=d=>{if(!cur||!isSV(cur))return;const k=svAt+d;
  if(k<0){const p=svNum(cur)-1;if(p>=1){location.hash='issue-sv-'+String(p).padStart(2,'0')}else say('This is the first vat');return}
  if(k>=svN.length){const p=svNum(cur)+1;if(svIdx&&svIdx.prakarans.some(x=>x.n===p)){location.hash='issue-sv-'+String(p).padStart(2,'0')}else say('This is the last vat');return}
  showVat(svN[k])};
const toggleLike=n=>{const iss=cur.id;const L=likeOf(iss,n);
  if(L){LIKES=LIKES.filter(x=>x!==L);say('Removed from liked vato')}
  else{const sec=app.querySelector(`section.vatc[data-v="${n}"]`);const p=sec&&sec.querySelector('p.vat');const t=sec?[...sec.querySelectorAll('[data-b]')].map(e=>e.textContent).join('\\n'):'';
    LIKES.push({id:'lk'+Date.now().toString(36),issue:iss,n,b:p?p.dataset.b:'a1-0',t:t.slice(0,600),tags:[],ts:Date.now()});say('♥ Liked · find it in My highlights')}
  saveLikes();redrawLike(n)};
const redrawLike=n=>{const sec=app.querySelector(`section.vatc[data-v="${n}"] .vtools`);if(sec)sec.innerHTML=`<b class="vno">Vat ${n} <small>of ${svN.length}</small></b>${likeBtns(cur.id,n)}`};
const tagVat=n=>{let L=likeOf(cur.id,n);if(!L){toggleLike(n);L=likeOf(cur.id,n)}tagSheet([L],()=>redrawLike(n),true)};
app.addEventListener('click',e=>{const lb=e.target.closest('[data-like]');if(lb&&cur){toggleLike(+lb.dataset.like);return}
  const tb=e.target.closest('[data-vtag]');if(tb&&cur){tagVat(+tb.dataset.vtag);return}
  const st=e.target.closest('[data-vstep]');if(st){stepVat(+st.dataset.vstep)}});
addEventListener('keydown',e=>{if(!cur||!isSV(cur)||sheet.classList.contains('on')||/INPUT|TEXTAREA/.test(document.activeElement&&document.activeElement.tagName))return;
  if(e.key==='ArrowRight'){e.preventDefault();stepVat(1)}if(e.key==='ArrowLeft'){e.preventDefault();stepVat(-1)}});
{let tx=null,ty=0;app.addEventListener('touchstart',e=>{if(e.touches.length!==1){tx=null;return}tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
 app.addEventListener('touchend',e=>{if(tx==null||!cur||!isSV(cur))return;const t=e.changedTouches[0],dx=t.clientX-tx,dy=t.clientY-ty;tx=null;
  if(Math.abs(dx)>70&&Math.abs(dy)<45&&getSelection().isCollapsed&&!e.target.closest('.vgrid'))stepVat(dx<0?1:-1)},{passive:true})}
const restoreReading=id=>{
  if(isSV(id)){const p=store.get(K.pos,{})[id];const n=(p&&vatForBlock(p.b))||svN[0];showVat(n);return Promise.resolve()}""")
# jumps into a hidden vat: show it first
s=rep(s,"const jump=(t,mark)=>{const el=findTarget(t);if(!el)return;","""const jump=(t,mark)=>{if(cur&&isSV(cur)){const n=/^v\\d+$/.test(t)?+t.slice(1):/^a\\d+-\\d+$/.test(t)?vatForBlock(t):null;if(n){showVat(n);if(/^v\\d+$/.test(t)){return}}}
  const el=findTarget(t);if(!el)return;""")
# progress for a Prakaran = position among its vato
s=rep(s,"let pc=0;if(p){const d=document.documentElement,max=d.scrollHeight-innerHeight;pc=max>0?Math.min(100,Math.round(scrollY/max*100)):0;p.style.width=pc+'%'}",
"let pc=0;if(p){const d=document.documentElement,max=d.scrollHeight-innerHeight;pc=cur&&isSV(cur)&&svN.length?Math.round((svAt+1)/svN.length*100):max>0?Math.min(100,Math.round(scrollY/max*100)):0;p.style.width=pc+'%'}")
s=rep(s,"if(bs)bs.textContent=(isSV(cur)?(curVat()?'Vat '+curVat()+' · ':''):","if(bs)bs.textContent=(isSV(cur)?(svN.length?'Vat '+svN[svAt]+' of '+svN.length+' · ':''):")
# position save: in a Prakaran remember the vat (its first block)
s=rep(s,"    if(!pick)return;const all=store.get(K.pos,{});","    if(cur&&isSV(cur)){const sec=app.querySelector('section.vatc:not([hidden]) [data-b]');if(sec)pick={b:sec.dataset.b,d:0}}\n    if(!pick)return;const all=store.get(K.pos,{});")
# read aloud: follow into the next vat
s=rep(s,"const mark=()=>{app.querySelectorAll('.speaking').forEach(e=>e.classList.remove('speaking'));const el=spk&&spk.els[spk.i];if(!el)return;",
"const mark=()=>{app.querySelectorAll('.speaking').forEach(e=>e.classList.remove('speaking'));const el=spk&&spk.els[spk.i];if(!el)return;{const sc=el.closest('section.vatc');if(sc&&sc.hidden)showVat(+sc.dataset.v,true)}")
s=rep(s,"let i=els.findIndex(el=>el.getBoundingClientRect().bottom>80);","let i=els.findIndex(el=>!el.closest('section.vatc[hidden]')&&el.getBoundingClientRect().bottom>80);")
# My highlights: liked vato too
s=rep(s,"for(const id of [...new Set(HL.map(h=>h.issue))]){","let likedOnly=false;for(const id of [...new Set([...HL,...LIKES].map(h=>h.issue))]){")
s=rep(s,"""<button data-sort="issue">By issue</button></div>""","""<button data-sort="issue">By issue</button></div> <div class="seg"><button data-liked="1" aria-pressed="false">♥ Liked vato only</button></div>""")
s=rep(s,"    const list=hlGroups().filter(h=>","    const list=[...(likedOnly?[]:hlGroups()),...LIKES.map(x=>({...x,like:true}))].filter(h=>")
s=rep(s,"""    $('hlist').innerHTML=list.length?list.map(h=>{const is=meta[h.issue];const a=is&&articleOf(is,h.b);return `<div class="row hcard">""","""    const lb=app.querySelector('[data-liked]');lb&&lb.setAttribute('aria-pressed',likedOnly);
    $('hlist').innerHTML=list.length?list.map(h=>{const is=meta[h.issue];const a=is&&articleOf(is,h.b);if(h.like)return `<div class="row hcard lcard">
      <div class="htext">${esc(h.t.length>420?h.t.slice(0,420)+'…':h.t).split('\\n').join('<br>')}</div>
      <small>♥ Liked vat · Swamini Vato · ${esc(issueName(h.issue))} · Vat ${h.n}</small>
      <div class="hrow">${(h.tags||[]).map(t=>`<span class="tagp">${esc(t)}</span>`).join('')}
      <a href="#issue-${esc(h.issue)}--v${h.n}" class="hbtn" style="margin-inline-start:auto">Open →</a>
      <a href="#highlights" data-edit="${esc(h.id)}" class="hbtn">Topics</a></div></div>`;return `<div class="row hcard">""")
s=rep(s,"""`<p class="empty">${HL.length?'Nothing found""","""`<p class="empty">${HL.length||LIKES.length?'Nothing found""")
s=rep(s,"""  app.querySelector('.seg').addEventListener('click',e=>{const b=e.target.closest('[data-sort]');""","""  app.querySelector('[data-liked]').onclick=()=>{likedOnly=!likedOnly;draw()};
  app.querySelector('.seg').addEventListener('click',e=>{const b=e.target.closest('[data-sort]');""")
s=rep(s,"const h=HL.find(x=>x.id===ed.dataset.edit);if(h)tagSheet(hlGroup(h),()=>draw(),true)}","const h=HL.find(x=>x.id===ed.dataset.edit);if(h)tagSheet(hlGroup(h),()=>draw(),true);else{const L=LIKES.find(x=>x.id===ed.dataset.edit);if(L)tagSheet([L],()=>draw(),true)}}")
s=rep(s,"<b>Highlights</b><small>${hlGroups().length||'None yet'}</small>","<b>Highlights</b><small>${(hlGroups().length+LIKES.length)||'None yet'}</small>")
s=rep(s,"<h1>My highlights</h1><p>Pick a topic or type a word to search.</p>","<h1>My highlights</h1><p>Your highlights and liked vato. Pick a topic or type a word to search.</p>")
s=rep(s,"      else if(isBack&&scrollMem[h]!=null){scrollTo(0,scrollMem[h]);onScroll()}","      else if(isBack&&scrollMem[h]!=null&&!isSV(id)){scrollTo(0,scrollMem[h]);onScroll()}")
# svHead text
s=rep(s,"""<p class="hint">${is.articles[0].blocks.filter(b=>b.n).length} vato · tap ${I.list} to go to a vat by number</p>""","""<p class="hint">${is.articles[0].blocks.filter(b=>b.n).length} vato · one vat at a time: use ← → or swipe. Tap the vat number to jump.</p>""")
# help text
s=rep(s,"Tap ${I.list} to jump to a vat by its number.","Each vat shows on its own screen: tap ← → at the bottom, swipe left or right, or use the arrow keys. Tap the vat number to jump to any vat. Tap <b>♡ Like</b> to keep a vat, and <b>Tags</b> to give it topics; liked vato appear in <b>My highlights</b>.")
open(os.path.join(P,'app.js'),'w',encoding='utf-8').write(s)
h=open(os.path.join(P,'index.html'),encoding='utf-8').read()
h=rep(h,"</style>",""".vtools{display:flex;align-items:center;gap:8px;margin:2px 0 14px;padding-bottom:10px;border-bottom:1px solid var(--line)}
.vno{flex:1;font:700 18px/1.2 "Noto Serif",serif;color:var(--deep)}.vno small{font:400 13px system-ui,sans-serif;color:var(--mute)}
.vb{min-height:40px;padding:0 12px;border-radius:99px;border:1px solid var(--line);background:var(--card);cursor:pointer;font-size:14px;white-space:nowrap}
.vb.on{background:var(--mast);color:var(--mastInk);border-color:transparent}
.sva .txt{min-height:52vh}.sva h2{font-size:calc(var(--fs)*1.15)}
.vnav{position:sticky;bottom:calc(10px + env(safe-area-inset-bottom));z-index:4;display:grid;grid-template-columns:56px 1fr 56px;gap:8px;margin:18px 0 10px;padding:6px;border-radius:16px;background:var(--bg);box-shadow:0 4px 18px #0002;border:1px solid var(--line)}
.vnav .ib{height:50px;font-size:22px;background:var(--mast);color:var(--mastInk);border-color:transparent}.vnav .ib.edge{opacity:.45}
.vmid{border:0;background:transparent;font:700 17px/1.2 "Noto Serif",serif;color:var(--deep);cursor:pointer}.vmid small{font:400 13px system-ui,sans-serif;color:var(--mute)}
.lcard{border-inline-start:4px solid var(--acc)}
body.playing .vnav{bottom:calc(84px + env(safe-area-inset-bottom))}
</style>""")
open(os.path.join(P,'index.html'),'w',encoding='utf-8').write(h)
print('round3 ok')
# ---------- round 4: Faxes section (handwritten fax images; like + tag) ----------
s=open(os.path.join(P,'app.js'),encoding='utf-8').read()
s=rep(s,"const likeOf=(issue,n)=>","""let faxIdx=null;const loadFax=async()=>faxIdx||(faxIdx=await getJSON('faxes/index.json'));
const faxLike=fid=>LIKES.find(x=>x.fax===fid);
const catName=c=>(faxIdx&&faxIdx.cats.find(x=>x.id===c)||{name:c}).name;
const faxLabel=f=>[catName(f.cat),f.date].filter(Boolean).join(' · ');
const likeOf=(issue,n)=>""")
# home tile
s=rep(s,"""<small>${svx.prakarans.length} Prakarans</small></span><span class="arr" aria-hidden="true">→</span></a>`:''}</div>`;""","""<small>${svx.prakarans.length} Prakarans</small></span><span class="arr" aria-hidden="true">→</span></a>`:''}
    ${fx?`<a class="sec" href="#faxes"><span class="cover fxc" aria-hidden="true"></span><span style="flex:1"><b>Faxes</b><small>From Swamishree · ${fx.faxes.length} ${fx.faxes.length===1?'fax':'faxes'}</small><small>${fx.cats.map(c=>esc(c.name)).join(' · ')}</small></span><span class="arr" aria-hidden="true">→</span></a>`:''}</div>`;""")
s=rep(s,"const newest=l[0];let svx=null;try{svx=await loadSV()}catch(e){}","const newest=l[0];let svx=null,fx=null;try{svx=await loadSV()}catch(e){}try{fx=await loadFax()}catch(e){}")
# views
s=rep(s,"const svView=async()=>{","""const faxesView=async()=>{cur=null;const fx=await loadFax();let cat=ss.get('pv.faxcat','all');
  app.innerHTML=bar('Faxes')+`<div class="wrap"><div class="ihead"><h1>Faxes</h1><p>Handwritten faxes from Swamishree, kept as written.</p></div>
    <div class="seg fxseg" role="group" aria-label="Category"><button data-cat="all">All</button>${fx.cats.map(c=>`<button data-cat="${esc(c.id)}">${esc(c.name)}</button>`).join('')}</div><div id="fxg" class="fxgrid"></div><div class="foot"></div></div>`;
  const draw=()=>{app.querySelectorAll('[data-cat]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.cat===cat));
    const list=fx.faxes.filter(f=>cat==='all'||f.cat===cat);
    $('fxg').innerHTML=list.length?list.map(f=>`<a class="fxt" href="#fax-${esc(f.id)}"><img src="${esc(f.img)}" alt="${esc(f.title||'Fax')}" loading="lazy"><span><b>${esc(f.title||catName(f.cat))}</b><small>${esc(faxLabel(f))}${faxLike(f.id)?' · ♥':''}</small></span></a>`).join(''):'<p class="empty">No faxes in this category yet.</p>'};
  app.querySelector('.fxseg').onclick=e=>{const b=e.target.closest('[data-cat]');if(!b)return;cat=b.dataset.cat;ss.set('pv.faxcat',cat);draw()};draw();document.title='Faxes · HP Aachaman'};
const faxView=async fid=>{cur=null;const fx=await loadFax();const cat=ss.get('pv.faxcat','all');const list=fx.faxes.filter(f=>cat==='all'||f.cat===cat);let k=list.findIndex(f=>f.id===fid);
  const f=fx.faxes.find(x=>x.id===fid);if(!f){app.innerHTML=bar('Fax')+'<div class="wrap"><p class="empty">This fax was not found.</p></div>';return}
  if(k<0)k=0;const prev=list[k-1],next=list[k+1];
  const L=faxLike(f.id);
  app.innerHTML=bar(f.title||'Fax',{sub:faxLabel(f)})+`<div class="wrap fxv"><div class="vtools"><b class="vno">${esc(catName(f.cat))} <small>${list.length>1?(k+1)+' of '+list.length:''}</small></b>
    <button class="vb${L?' on':''}" data-flike="${esc(f.id)}" aria-pressed="${!!L}">${L?'♥ Liked':'♡ Like'}</button><button class="vb" data-ftag="${esc(f.id)}">Tags${L&&L.tags.length?' ('+L.tags.length+')':''}</button></div>
    ${f.sample?'<p class="hint">This is a sample page to show the layout. Your real faxes will replace it.</p>':''}
    <div class="fximg" id="fximg"><img src="${esc(f.img)}" alt="${esc(f.title||'Fax')}"></div><p class="hint">Pinch or double-tap the fax to zoom.</p>
    ${L&&L.tags.length?`<div class="hrow">${L.tags.map(t=>`<span class="tagp">${esc(t)}</span>`).join('')}</div>`:''}
    <div class="vnav"><button class="ib${prev?'':' edge'}" data-fstep="${prev?esc(prev.id):''}" aria-label="Previous fax">←</button><a class="vmid" href="#faxes">All faxes</a><button class="ib${next?'':' edge'}" data-fstep="${next?esc(next.id):''}" aria-label="Next fax">→</button></div></div>`;
  document.title=(f.title||'Fax')+' · HP Aachaman';
  const box=$('fximg');let z=1;box.ondblclick=()=>{z=z>1?1:2.2;box.classList.toggle('zoom',z>1);box.querySelector('img').style.width=(z*100)+'%'};
  {let tx=null,ty=0;box.parentNode.addEventListener('touchstart',e=>{if(e.touches.length!==1||z>1){tx=null;return}tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
   box.parentNode.addEventListener('touchend',e=>{if(tx==null)return;const t=e.changedTouches[0],dx=t.clientX-tx,dy=t.clientY-ty;tx=null;if(Math.abs(dx)>70&&Math.abs(dy)<45&&(visualViewport?visualViewport.scale<=1.01:true)){const g=dx<0?next:prev;if(g)location.hash='fax-'+g.id}},{passive:true})}};
const toggleFaxLike=fid=>{const L=faxLike(fid);if(L){LIKES=LIKES.filter(x=>x!==L);say('Removed from liked faxes')}else{const f=faxIdx.faxes.find(x=>x.id===fid);LIKES.push({id:'lk'+Date.now().toString(36),issue:'fax',fax:fid,b:'',n:0,t:(f&&(f.title||''))+' '+catName(f&&f.cat),tags:[],ts:Date.now()});say('♥ Liked · find it in My highlights')}saveLikes()};
app.addEventListener('click',e=>{const a=e.target.closest('[data-flike]');if(a){toggleFaxLike(a.dataset.flike);faxView(a.dataset.flike);return}
  const t=e.target.closest('[data-ftag]');if(t){const fid=t.dataset.ftag;if(!faxLike(fid))toggleFaxLike(fid);tagSheet([faxLike(fid)],()=>faxView(fid),true);return}
  const st=e.target.closest('[data-fstep]');if(st){if(st.dataset.fstep)location.hash='fax-'+st.dataset.fstep;return}});
addEventListener('keydown',e=>{if(!location.hash.startsWith('#fax-')||sheet.classList.contains('on'))return;const b=app.querySelector(`[data-fstep][aria-label^="${e.key==='ArrowRight'?'Next':e.key==='ArrowLeft'?'Previous':'x'}"]`);if(b&&b.dataset.fstep)location.hash='fax-'+b.dataset.fstep});
const svView=async()=>{""")
s=rep(s,"    if(h==='patrika'){await libraryView('patrika');return restore()}","    if(h==='patrika'){await libraryView('patrika');return restore()}\n    if(h==='faxes'){await faxesView();return restore()}\n    if(h.startsWith('fax-')){await faxView(h.slice(4));return scrollTo(0,0)}")
s=rep(s,"const SRC={sv:'Swamini Vato',","const SRC={faxes:'Faxes',sv:'Swamini Vato',")
# My highlights: liked faxes
s=rep(s,"let likedOnly=false;for(const id of [...new Set([...HL,...LIKES].map(h=>h.issue))]){","let likedOnly=false;try{await loadFax()}catch(e){}for(const id of [...new Set([...HL,...LIKES].map(h=>h.issue))]){if(id==='fax')continue;")
s=rep(s,"""if(h.like)return `<div class="row hcard lcard">""","""if(h.like&&h.fax){const f=faxIdx&&faxIdx.faxes.find(x=>x.id===h.fax);return `<div class="row hcard lcard">
      ${f?`<a href="#fax-${esc(f.id)}"><img class="fxthumb" src="${esc(f.img)}" alt="Fax"></a>`:''}
      <small>♥ Liked fax · ${f?esc([f.title,faxLabel(f)].filter(Boolean).join(' · ')):'Fax'}</small>
      <div class="hrow">${(h.tags||[]).map(t=>`<span class="tagp">${esc(t)}</span>`).join('')}
      <a href="#fax-${esc(h.fax)}" class="hbtn" style="margin-inline-start:auto">Open →</a>
      <a href="#highlights" data-edit="${esc(h.id)}" class="hbtn">Topics</a></div></div>`}
      if(h.like)return `<div class="row hcard lcard">""")
s=rep(s,"""<button data-liked="1" aria-pressed="false">♥ Liked vato only</button>""","""<button data-liked="1" aria-pressed="false">♥ Liked only</button>""")
s=rep(s,"<p>Your highlights and liked vato. Pick","<p>Your highlights, liked vato and liked faxes. Pick")
s=rep(s,"  <h3>Search and prasangs</h3>","""  <h3>Faxes</h3><p>Tap <b>Faxes</b> on Home, pick a category (AVM Team, Staff, Others) and open a fax. Pinch or double-tap to zoom, ← → for the next fax. <b>♡ Like</b> and <b>Tags</b> work like in Swamini Vato; liked faxes appear in <b>My highlights</b>.</p>
  <h3>Search and prasangs</h3>""")
open(os.path.join(P,'app.js'),'w',encoding='utf-8').write(s)
h=open(os.path.join(P,'index.html'),encoding='utf-8').read()
h=rep(h,"</style>",""".fxc{background:linear-gradient(160deg,#f4ead8,#d9c7a6);box-shadow:3px 3px 0 var(--line)}.fxc::after{background:#8a1538;box-shadow:0 9px 0 #8a153855,0 16px 0 #8a153855,0 23px 0 #8a153855}
.fxseg{display:flex;flex-wrap:wrap}.fxgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
.fxt{display:block;border-radius:12px;overflow:hidden;border:1px solid var(--line);background:var(--card);text-decoration:none}
.fxt img{display:block;width:100%;aspect-ratio:3/4;object-fit:cover;object-position:top;background:#fff}
.fxt span{display:block;padding:8px 10px}.fxt b{display:block;font-size:14px;line-height:1.3}.fxt small{color:var(--mute);font-size:12px}
a.vmid{display:grid;place-items:center;text-decoration:none}
.fxv{padding-top:14px}.fximg{overflow:auto;border:1px solid var(--line);border-radius:8px;background:#fff;touch-action:pan-x pan-y pinch-zoom}
.fximg img{display:block;width:100%;height:auto}.fxthumb{display:block;width:120px;border-radius:6px;border:1px solid var(--line);margin-bottom:6px}
</style>""")
open(os.path.join(P,'index.html'),'w',encoding='utf-8').write(h)
print('round4 ok')
