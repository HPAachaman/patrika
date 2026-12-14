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
# ---------- round 5: real faxes (multi-page images, typed text, cover photo) ----------
s=open(os.path.join(P,'app.js'),encoding='utf-8').read()
s=rep(s,"let faxIdx=null;const loadFax=async()=>faxIdx||(faxIdx=await getJSON('faxes/index.json'));",
"""let faxIdx=null;const loadFax=async()=>{if(faxIdx)return faxIdx;const d=await getJSON('faxes/index.json');
  for(const f of d.faxes){f.imgs=(f.imgs||[]).map(p=>'faxes/'+p);f.img=f.imgs[0]||'';f.title=f.title||f.to||''}if(d.cover)d.cover='faxes/'+d.cover;return faxIdx=d};
const faxText=t=>esc(t).replace(/\\*\\*(.+?)\\*\\*/g,'<b>$1</b>').split(/\\n{2,}/).map(p=>`<p>${p.replace(/\\n/g,'<br>')}</p>`).join('');""")
s=rep(s,"const faxLabel=f=>[catName(f.cat),f.date].filter(Boolean).join(' · ');","const faxLabel=f=>[catName(f.cat),f.date,f.place].filter(Boolean).join(' · ');")
s=rep(s,"""<div class="ihead"><h1>Faxes</h1><p>Handwritten faxes from Swamishree, kept as written.</p></div>""","""${fx.cover?`<img class="fxcover" src="${esc(fx.cover)}" alt="Swamishree writing a fax">`:''}<div class="ihead"><h1>Faxes</h1><p>Faxes from Swamishree, kept as written. Oldest first in each category.</p></div>""")
s=rep(s,"""`<a class="fxt" href="#fax-${esc(f.id)}"><img src="${esc(f.img)}" alt="${esc(f.title||'Fax')}" loading="lazy">""","""`<a class="fxt" href="#fax-${esc(f.id)}">${f.img?`<img src="${esc(f.img)}" alt="Fax" loading="lazy">`:`<span class="fxtx">${esc((f.text||'').slice(0,180))}…</span>`}""")
s=rep(s,"""<div class="fximg" id="fximg"><img src="${esc(f.img)}" alt="${esc(f.title||'Fax')}"></div><p class="hint">Pinch or double-tap the fax to zoom.</p>""","""${f.imgs.length?`<div class="fximg" id="fximg">${f.imgs.map((u,i)=>`<img src="${esc(u)}" alt="Fax page ${i+1}">`).join('')}</div><p class="hint">${f.imgs.length>1?f.imgs.length+' pages · ':''}Pinch or double-tap the fax to zoom.</p>`:''}
    ${f.text?`<div class="txt fxtext">${faxText(f.text)}</div>`:''}""")
s=rep(s,"const box=$('fximg');let z=1;box.ondblclick=()=>{z=z>1?1:2.2;box.classList.toggle('zoom',z>1);box.querySelector('img').style.width=(z*100)+'%'};",
"const box=$('fximg')||app.querySelector('.fxv');let z=1;if($('fximg'))box.ondblclick=()=>{z=z>1?1:2.2;box.querySelectorAll('img').forEach(i=>i.style.width=(z*100)+'%')};")
s=rep(s,"""${f?`<a href="#fax-${esc(f.id)}"><img class="fxthumb" src="${esc(f.img)}" alt="Fax"></a>`:''}""","""${f&&f.img?`<a href="#fax-${esc(f.id)}"><img class="fxthumb" src="${esc(f.img)}" alt="Fax"></a>`:''}""")
open(os.path.join(P,'app.js'),'w',encoding='utf-8').write(s)
h=open(os.path.join(P,'index.html'),encoding='utf-8').read()
h=rep(h,"</style>",""".fxcover{display:block;width:100%;max-height:300px;object-fit:cover;border-radius:14px;margin-top:16px}
.fximg img+img{border-top:6px solid var(--line)}.fxtext{margin-top:14px}
.fxtx{display:block;aspect-ratio:3/4;overflow:hidden;padding:10px;font-size:13px;line-height:1.5;background:var(--bg);color:var(--ink)}
</style>""")
open(os.path.join(P,'index.html'),'w',encoding='utf-8').write(h)
print('round5 ok')
# ---------- round 6: full cover photo; fax number + date under each fax ----------
s=open(os.path.join(P,'app.js'),encoding='utf-8').read()
s=rep(s,"for(const f of d.faxes){f.imgs=","const cn={};for(const f of d.faxes){f.no=cn[f.cat]=(cn[f.cat]||0)+1;f.dt=faxDate(f.date);f.imgs=")
s=rep(s,"const faxText=t=>","""const faxDate=t=>{const M=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],p=(t||'').split('.').map(x=>x.trim());
  if(p.length===3)return `${+p[0]} ${M[+p[1]-1]||p[1]} ${p[2]}`;if(p.length===2)return p[1].length===4?`${M[+p[0]-1]||p[0]} ${p[1]}`:`${+p[0]} ${M[+p[1]-1]||p[1]}`;return t||''};
const faxText=t=>""")
s=rep(s,"const faxLabel=f=>[catName(f.cat),f.date,f.place].filter(Boolean).join(' · ');","const faxLabel=f=>[catName(f.cat),'Fax '+f.no,f.dt,f.place].filter(Boolean).join(' · ');\nconst faxCap=f=>`<p class=\"fxcap\">Fax No. ${f.no}${f.dt?' · '+esc(f.dt):''}${f.place?' · '+esc(f.place):''}</p>`;")
s=rep(s,"""<span><b>${esc(f.title||catName(f.cat))}</b><small>${esc(faxLabel(f))}""","""<span><b>Fax ${f.no}${f.dt?' · '+esc(f.dt):''}</b><small>${esc(f.title||catName(f.cat))}""")
s=rep(s,"""`<img src="${esc(u)}" alt="Fax page ${i+1}">`).join('')}</div>""","""`<img src="${esc(u)}" alt="Fax page ${i+1}">`).join('')}</div>${faxCap(f)}""")
s=rep(s,"""${f.text?`<div class="txt fxtext">${faxText(f.text)}</div>`:''}""","""${f.text?`<div class="txt fxtext">${faxText(f.text)}</div>${f.imgs.length?'':faxCap(f)}`:''}""")
open(os.path.join(P,'app.js'),'w',encoding='utf-8').write(s)
h=open(os.path.join(P,'index.html'),encoding='utf-8').read()
h=rep(h,".fxcover{display:block;width:100%;max-height:300px;object-fit:cover;border-radius:14px;margin-top:16px}",".fxcover{display:block;width:100%;max-width:440px;height:auto;margin:16px auto 0;border-radius:14px}\n.fxcap{text-align:center;margin:10px 0 2px;font-weight:600;color:var(--deep)}")
open(os.path.join(P,'index.html'),'w',encoding='utf-8').write(h)
print('round6 ok')
# ---------- round 7: no recipient names shown; title = Fax N ----------
s=open(os.path.join(P,'app.js'),encoding='utf-8').read()
s=rep(s,"f.title=f.title||f.to||''","f.title='Fax '+f.no")
s=rep(s,"[catName(f.cat),'Fax '+f.no,f.dt,f.place]","[catName(f.cat),f.dt,f.place]")
s=rep(s,"""<small>${esc(f.title||catName(f.cat))}""","""<small>${esc(catName(f.cat))}""")
open(os.path.join(P,'app.js'),'w',encoding='utf-8').write(s)
print('round7 ok')
# ---------- round 8: Paravani PDFs section (sections > sub-sections > PDFs) ----------
s=open(os.path.join(P,'app.js'),encoding='utf-8').read()
s=rep(s,"let faxIdx=null;","""let pvIdx=null;const loadPV=async()=>pvIdx||(pvIdx=await getJSON('paravani/index.json'));
const pvCount=d=>d.sections.reduce((t,s)=>t+s.subs.reduce((u,b)=>u+(b.pdfs||[]).length,0),0);
const paravaniView=async()=>{cur=null;const d=await loadPV();
  app.innerHTML=bar('Paravani PDFs')+`<div class="wrap"><div class="ihead"><h1>Paravani PDFs</h1><p>${d.sections.length} sections · ${pvCount(d)} PDFs</p></div>
  ${d.sections.map(x=>`<div class="yr">${esc(x.name)}</div><div class="issues">${x.subs.length?x.subs.map(b=>`<a class="row" href="#pvs-${esc(x.id)}-${esc(b.id)}"><span class="cover pvc" aria-hidden="true"></span><span style="flex:1"><b>${esc(b.name)}</b><small>${(b.pdfs||[]).length} PDFs</small></span><span aria-hidden="true">→</span></a>`).join(''):'<p class="empty">Sub-sections coming soon.</p>'}</div>`).join('')}<div class="foot"></div></div>`;
  document.title='Paravani PDFs · HP Aachaman'};
const pvSubView=async k=>{cur=null;const d=await loadPV();let x,b;for(const s of d.sections)for(const u of s.subs)if(s.id+'-'+u.id===k){x=s;b=u}
  if(!b){app.innerHTML=bar('Paravani PDFs')+'<div class="wrap"><p class="empty">Not found.</p></div>';return}const L=b.pdfs||[];
  app.innerHTML=bar(b.name,{sub:x.name})+`<div class="wrap"><div class="ihead"><h1>${esc(b.name)}</h1><p>${esc(x.name)} · ${L.length} PDFs</p></div>
  <div class="issues">${L.length?L.map((p,i)=>`<a class="row" href="${esc('paravani/'+p.file)}" target="_blank" rel="noopener"><span class="pnum">${i+1}</span><span style="flex:1"><b>${esc(p.title||p.file)}</b>${p.date?`<small>${esc(p.date)}</small>`:''}</span><span aria-hidden="true">PDF</span></a>`).join(''):'<p class="empty">No PDFs here yet.</p>'}</div><div class="foot"></div></div>`;
  document.title=b.name+' · HP Aachaman'};
let faxIdx=null;""")
s=rep(s,"let svx=null,fx=null;try{svx=await loadSV()}catch(e){}","let svx=null,fx=null,pvx=null;try{pvx=await loadPV()}catch(e){}try{svx=await loadSV()}catch(e){}")
s=rep(s,"""<small>${fx.cats.map(c=>esc(c.name)).join(' · ')}</small></span><span class="arr" aria-hidden="true">→</span></a>`:''}""","""<small>${fx.cats.map(c=>esc(c.name)).join(' · ')}</small></span><span class="arr" aria-hidden="true">→</span></a>`:''}
    ${pvx?`<a class="sec" href="#paravani"><span class="cover pvc" aria-hidden="true"></span><span style="flex:1"><b>Paravani PDFs</b><small>${pvCount(pvx)} PDFs</small><small>${pvx.sections.map(c=>esc(c.name)).join(' · ')}</small></span><span class="arr" aria-hidden="true">→</span></a>`:''}""")
s=rep(s,"    if(h==='faxes'){await faxesView();return restore()}","    if(h==='faxes'){await faxesView();return restore()}\n    if(h==='paravani'){await paravaniView();return restore()}\n    if(h.startsWith('pvs-')){await pvSubView(h.slice(4));return restore()}")
open(os.path.join(P,'app.js'),'w',encoding='utf-8').write(s)
h=open(os.path.join(P,'index.html'),encoding='utf-8').read()
h=rep(h,"</style>",".pvc{background:linear-gradient(160deg,#3d5a80,#1d3557)}\n</style>")
open(os.path.join(P,'index.html'),'w',encoding='utf-8').write(h)
print('round8 ok')
# ---------- round 9: Paravani text entries (converted goshtis) ----------
s=open(os.path.join(P,'app.js'),encoding='utf-8').read()
s=rep(s,"""<a class="row" href="${esc('paravani/'+p.file)}" target="_blank" rel="noopener"><span class="pnum">${i+1}</span><span style="flex:1"><b>${esc(p.title||p.file)}</b>${p.date?`<small>${esc(p.date)}</small>`:''}</span><span aria-hidden="true">PDF</span></a>""",
"""${p.text?`<a class="row" href="#pvd-${esc(k)}--${esc(p.id)}">`:`<a class="row" href="${esc('paravani/'+p.file)}" target="_blank" rel="noopener">`}<span class="pnum">${i+1}</span><span style="flex:1"><b>${esc(p.title||p.file)}</b>${p.date?`<small>${esc(p.date)}</small>`:''}</span><span aria-hidden="true">${p.text?'→':'PDF'}</span></a>""")
s=rep(s,"const pvSubView=async k=>{","""const pvDocView=async key=>{cur=null;const [k,id]=key.split('--');const d=await loadPV();let x,b;for(const s of d.sections)for(const u of s.subs)if(s.id+'-'+u.id===k){x=s;b=u}
  const L=b?b.pdfs||[]:[],i=L.findIndex(p=>p.id===id),p=L[i];if(!p){app.innerHTML=bar('Paravani')+'<div class="wrap"><p class="empty">Not found.</p></div>';return}
  const doc=await getJSON('paravani/'+p.text);const prev=L[i-1],next=L[i+1];
  const para=t=>esc(t).replace(/\\[\\?(.+?)\\?\\]/g,'<mark class="unsure" title="Please check this word">$1</mark>');
  app.innerHTML=bar(p.title,{sub:b.name+' · '+(i+1)+' of '+L.length})+`<div class="wrap"><div class="ihead"><h1>${esc(p.title)}</h1><p>${esc(x.name)} · ${esc(b.name)}${p.date?' · '+esc(p.date):''}</p></div>
  ${p.doubt?`<p class="hint">${p.doubt} word${p.doubt>1?'s':''} marked <mark class="unsure">like this</mark> may be wrongly converted from the old font. Please check.</p>`:''}
  <div class="txt">${doc.paras.map(t=>`<p>${para(t)}</p>`).join('')}</div>
  <div class="vnav"><button class="ib${prev?'':' edge'}" data-pvgo="${prev?esc(k+'--'+prev.id):''}" aria-label="Previous">←</button><a class="vmid" href="#pvs-${esc(k)}">${esc(b.name)}</a><button class="ib${next?'':' edge'}" data-pvgo="${next?esc(k+'--'+next.id):''}" aria-label="Next">→</button></div><div class="foot"></div></div>`;
  app.querySelectorAll('[data-pvgo]').forEach(e=>e.onclick=()=>{if(e.dataset.pvgo)location.replace('#pvd-'+e.dataset.pvgo)});
  document.title=p.title+' · HP Aachaman'};
const pvSubView=async k=>{""")
s=rep(s,"    if(h.startsWith('pvs-')){await pvSubView(h.slice(4));return restore()}","    if(h.startsWith('pvs-')){await pvSubView(h.slice(4));return restore()}\n    if(h.startsWith('pvd-')){await pvDocView(h.slice(4));return restore()}")
open(os.path.join(P,'app.js'),'w',encoding='utf-8').write(s)
h=open(os.path.join(P,'index.html'),encoding='utf-8').read()
h=rep(h,"</style>","mark.unsure{background:#ffe680;color:inherit;border-radius:3px;padding:0 2px}\n</style>")
open(os.path.join(P,'index.html'),'w',encoding='utf-8').write(h)
print('round9 ok')
# ---------- round 10: books (Paravani + Granths) read in the full Patrika reader ----------
s=open(os.path.join(P,'app.js'),encoding='utf-8').read()
s=rep(s,"const isSV=x=>/^sv-\\d{2}$/.test(typeof x==='string'?x:x&&x.id);","const isSV=x=>/^sv-\\d{2}$/.test(typeof x==='string'?x:x&&x.id);\nconst isBK=x=>/^bk-/.test(typeof x==='string'?x:x&&x.id);const BKN={},BKBY={};")
s=rep(s,"getJSON((isSV(id)?'sv/':'../issues/')+encodeURIComponent(id)+'.json'));","getJSON((isSV(id)?'sv/':isBK(id)?'books/':'../issues/')+encodeURIComponent(id)+'.json').then(d=>{if(isBK(id)){BKN[id]=d.name;if(d.by)BKBY[id]=d.by}return d}));")
s=rep(s,"const issueName=x=>{if(isSV(x))return 'Prakaran '+svNum(x);","const issueName=x=>{if(isSV(x))return 'Prakaran '+svNum(x);if(isBK(x)){const i=typeof x==='string'?x:x.id;return BKN[i]||(typeof x==='object'&&x.name)||'Book'}")
s=rep(s,"const m=h.match(/^issue-(\\d{4}-\\d{2}|sv-\\d{2})(?:--(.+))?$/);","const m=h.match(/^issue-(\\d{4}-\\d{2}|sv-\\d{2}|bk-[a-z0-9-]+)(?:--(.+))?$/);")
s=rep(s,"  const x=esc(b.x).replace(/\\{\\{pg:(\\d+)\\}\\}/g,(m,p)=>`<span class=\"pg\" id=\"pg-${p}\"></span>`);","  const x=esc(b.x).replace(/\\{\\{pg:(\\d+)\\}\\}/g,(m,p)=>`<span class=\"pg\" id=\"pg-${p}\"></span>`).replace(/\\[\\?(.+?)\\?\\]/g,'<mark class=\"unsure\" title=\"Please check this word\">$1</mark>');")
s=rep(s,"const guBy=a=>{","const guBy=a=>{if(cur&&isBK(cur)&&BKBY[cur.id||cur])return BKBY[cur.id||cur];")
# catalogs
s=rep(s,"const loadPV=async()=>pvIdx||(pvIdx=await getJSON('paravani/index.json'));","""const bkReg=d=>{for(const s of d.sections||[])for(const u of s.subs||[])if(u.book)BKN[u.book]=u.name;for(const b of d.books||[])BKN[b.id]=b.name;return d};
const loadPV=async()=>pvIdx||(pvIdx=bkReg(await getJSON('paravani/index.json')));
let grIdx=null;const loadGR=async()=>grIdx||(grIdx=bkReg(await getJSON('granths/index.json')));
const pvBooks=d=>d.sections.flatMap(s=>s.subs.filter(u=>u.book).map(u=>({id:u.book})));
const granthsView=async()=>{cur=null;const d=await loadGR();
  app.innerHTML=bar('Granths')+`<div class="wrap"><div class="ihead"><h1>Granths</h1><p>${d.books.length} granths</p></div>
  <div class="issues">${d.books.length?d.books.map(b=>`<a class="row" href="#issue-${esc(b.id)}"><span class="cover grc" aria-hidden="true"></span><span style="flex:1"><b>${esc(b.name)}</b>${b.sub?`<small>${esc(b.sub)}</small>`:''}${libPct(b.id)?`<span class="mini"><i style="width:${libPct(b.id)}%"></i></span>`:''}</span><span aria-hidden="true">→</span></a>`).join(''):'<p class="empty">Granths will appear here once you add them.</p>'}</div><div class="foot"></div></div>`;
  document.title='Granths · HP Aachaman'};""")
s=rep(s,"const pvCount=d=>d.sections.reduce((t,s)=>t+s.subs.reduce((u,b)=>u+(b.pdfs||[]).length,0),0);","const pvCount=d=>d.sections.reduce((t,s)=>t+s.subs.reduce((u,b)=>u+(b.book?b.n||0:(b.pdfs||[]).length),0),0);")
s=rep(s,"""x.subs.length?x.subs.map(b=>`<a class="row" href="#pvs-${esc(x.id)}-${esc(b.id)}"><span class="cover pvc" aria-hidden="true"></span><span style="flex:1"><b>${esc(b.name)}</b><small>${(b.pdfs||[]).length} PDFs</small></span><span aria-hidden="true">→</span></a>`""",
"""x.subs.length?x.subs.map(b=>`<a class="row" href="${b.book?'#issue-'+esc(b.book):'#pvs-'+esc(x.id)+'-'+esc(b.id)}"><span class="cover pvc" aria-hidden="true"></span><span style="flex:1"><b>${esc(b.name)}</b><small>${b.book?(b.sub?esc(b.sub)+' · ':'')+(b.n||0)+' pravachans':(b.pdfs||[]).length+' PDFs'}</small>${b.book&&libPct(b.book)?`<span class="mini"><i style="width:${libPct(b.book)}%"></i></span>`:''}</span><span aria-hidden="true">→</span></a>`""")
s=rep(s,"<h1>Paravani PDFs</h1><p>${d.sections.length} sections · ${pvCount(d)} PDFs","<h1>Paravani PDFs</h1><p>${d.sections.length} sections · ${pvCount(d)} pravachans")
s=rep(s,"<b>Paravani PDFs</b><small>${pvCount(pvx)} PDFs</small>","<b>Paravani PDFs</b><small>${pvCount(pvx)} pravachans</small>")
s=rep(s,"""<small>${pvx.sections.map(c=>esc(c.name)).join(' · ')}</small></span><span class="arr" aria-hidden="true">→</span></a>`:''}""","""<small>${pvx.sections.map(c=>esc(c.name)).join(' · ')}</small></span><span class="arr" aria-hidden="true">→</span></a>`:''}
    <a class="sec" href="#granths"><span class="cover grc" aria-hidden="true"></span><span style="flex:1"><b>Granths</b><small>${grx?grx.books.length+' granths':'Coming soon'}</small></span><span class="arr" aria-hidden="true">→</span></a>""")
s=rep(s,"let svx=null,fx=null,pvx=null;try{pvx=await loadPV()}catch(e){}","let svx=null,fx=null,pvx=null,grx=null;try{pvx=await loadPV()}catch(e){}try{grx=await loadGR()}catch(e){}")
s=rep(s,"    if(h==='paravani'){await paravaniView();return restore()}","    if(h==='paravani'){await paravaniView();return restore()}\n    if(h==='granths'){await granthsView();return restore()}")
# search scopes
s=rep(s,"""<button data-scope="sv">Swamini Vato</button></div>""","""<button data-scope="sv">Swamini Vato</button><button data-scope="pv">Paravani</button><button data-scope="gr">Granths</button></div>""")
s=rep(s,"const l=scope==='sv'?(await loadSV()).prakarans:await loadLib();all=[];if(scope==='sv')$('sinfo').textContent='Loading Swamini Vato (first time takes a moment)…';",
"const l=scope==='sv'?(await loadSV()).prakarans:scope==='pv'?pvBooks(await loadPV()):scope==='gr'?(await loadGR()).books:await loadLib();all=[];if(scope!=='pat')$('sinfo').textContent='Loading (first time takes a moment)…';")
s=rep(s,"Find a word or phrase in every issue, or in Swamini Vato.","Find a word or phrase in Patrika, Swamini Vato, Paravani or Granths.")
s=rep(s,"plain=x=>String(x||'').replace(/\\{\\{pg:\\d+\\}\\}/g,'');","plain=x=>String(x||'').replace(/\\{\\{pg:\\d+\\}\\}/g,'').replace(/\\[\\?(.+?)\\?\\]/g,'$1');")
open(os.path.join(P,'app.js'),'w',encoding='utf-8').write(s)
h=open(os.path.join(P,'index.html'),encoding='utf-8').read()
h=rep(h,"</style>",".grc{background:linear-gradient(160deg,#5b7f3a,#2f4a1f)}\n</style>")
open(os.path.join(P,'index.html'),'w',encoding='utf-8').write(h)
print('round10 ok')
# ---------- round 11: Samarth Ni Sadhuta quote credit (Prabodh Swamiji only when the prasang says so, else book + page) ----------
s=open(os.path.join(P,'app.js'),encoding='utf-8').read()
s=rep(s,"const guBy=a=>{if(cur&&isBK(cur)&&BKBY[cur.id||cur])return BKBY[cur.id||cur];","""const guDig=n=>String(n).replace(/\\d/g,d=>'૦૧૨૩૪૫૬૭૮૯'[d]);
const guBy=(a,bid)=>{if(cur&&isBK(cur)){const is=typeof cur==='object'?cur:cache[cur];if(is&&is.byRule==='samarth'){const blk=bid&&a?a.blocks[+String(bid).split('-').pop()]:null;const t=blk?plain(blk.x):'';return /પ્રબોધ/.test(t)&&/(કહ્યું|કહે|બોલ્યા|કહેતા|કહેલું|જણાવ્યું|બોલે)/.test(t)?'પ. પૂ. પ્રબોધ સ્વામી મહારાજ':'સમર્થની સાધુતા'+(blk&&blk.p?' · પાન '+guDig(blk.p):'')}if(BKBY[cur.id||cur])return BKBY[cur.id||cur]}""")
s=rep(s,"guBy(artOf(h.b))","guBy(artOf(h.b),h.b)")
s=rep(s,"guBy(artOf(segs[0].b))","guBy(artOf(segs[0].b),segs[0].b)")
open(os.path.join(P,'app.js'),'w',encoding='utf-8').write(s)
print('round11 ok')
# ---------- round 12: Pardarshi Paravani home section ----------
s=open(os.path.join(P,'app.js'),encoding='utf-8').read()
s=rep(s,"let grIdx=null;const loadGR=async()=>grIdx||(grIdx=bkReg(await getJSON('granths/index.json')));","""let grIdx=null;const loadGR=async()=>grIdx||(grIdx=bkReg(await getJSON('granths/index.json')));
let ppIdx=null;const loadPP=async()=>ppIdx||(ppIdx=bkReg(await getJSON('pardarshi/index.json')));
const pardarshiView=async()=>{cur=null;const d=await loadPP();
  app.innerHTML=bar('Pardarshi Paravani')+`<div class="wrap"><div class="ihead"><h1>Pardarshi Paravani</h1><p>${d.books.length} ${d.books.length===1?'book':'books'}</p></div>
  <div class="issues">${d.books.length?d.books.map(b=>`<a class="row" href="#issue-${esc(b.id)}"><span class="cover ppc" aria-hidden="true"></span><span style="flex:1"><b>${esc(b.name)}</b>${b.sub?`<small>${esc(b.sub)}</small>`:''}${libPct(b.id)?`<span class="mini"><i style="width:${libPct(b.id)}%"></i></span>`:''}</span><span aria-hidden="true">→</span></a>`).join(''):'<p class="empty">Coming soon.</p>'}</div><div class="foot"></div></div>`;
  document.title='Pardarshi Paravani · HP Aachaman'};""")
s=rep(s,"""    <a class="sec" href="#granths">""","""    ${ppx?`<a class="sec" href="#pardarshi"><span class="cover ppc" aria-hidden="true"></span><span style="flex:1"><b>Pardarshi Paravani</b><small>${ppx.books.map(b=>esc(b.sub||b.name)).join(' · ')}</small></span><span class="arr" aria-hidden="true">→</span></a>`:''}
    <a class="sec" href="#granths">""")
s=rep(s,"try{grx=await loadGR()}catch(e){}","try{grx=await loadGR()}catch(e){}let ppx=null;try{ppx=await loadPP()}catch(e){}")
s=rep(s,"    if(h==='granths'){await granthsView();return restore()}","    if(h==='granths'){await granthsView();return restore()}\n    if(h==='pardarshi'){await pardarshiView();return restore()}")
s=rep(s,"scope==='pv'?pvBooks(await loadPV())","scope==='pv'?[...pvBooks(await loadPV()),...(await loadPP().catch(()=>({books:[]}))).books]")
open(os.path.join(P,'app.js'),'w',encoding='utf-8').write(s)
h=open(os.path.join(P,'index.html'),encoding='utf-8').read()
h=rep(h,"</style>",".ppc{background:linear-gradient(160deg,#6a3d8a,#3b1f52)}\n</style>")
open(os.path.join(P,'index.html'),'w',encoding='utf-8').write(h)
print('round12 ok')
# ---------- round 13: Pardarshi tile shows folder/pravachan count ----------
s=open(os.path.join(P,'app.js'),encoding='utf-8').read()
s=rep(s,"<b>Pardarshi Paravani</b><small>${ppx.books.map(b=>esc(b.sub||b.name)).join(' · ')}</small>","<b>Pardarshi Paravani</b><small>${esc(ppx.tile||ppx.books.map(b=>b.sub||b.name).join(' · '))}</small>")
s=rep(s,"<h1>Pardarshi Paravani</h1><p>${d.books.length} ${d.books.length===1?'book':'books'}</p>","<h1>Pardarshi Paravani</h1><p>${esc(d.tile||(d.books.length+' books'))}</p>")
open(os.path.join(P,'app.js'),'w',encoding='utf-8').write(s)
print('round13 ok')
# ---------- round 14: Nididhyaas Vaato (sv-90, one vat per screen like SV) ----------
s=open(os.path.join(P,'app.js'),encoding='utf-8').read()
s=rep(s,"const svNum=x=>+String(typeof x==='string'?x:x.id).slice(3);","const svNum=x=>+String(typeof x==='string'?x:x.id).slice(3);const isND=x=>isSV(x)&&svNum(x)>=90;")
s=rep(s,"const issueName=x=>{if(isSV(x))return 'Prakaran '+svNum(x);","const issueName=x=>{if(isND(x))return 'Nididhyaas Vaato';if(isSV(x))return 'Prakaran '+svNum(x);")
s=rep(s,"return 'સ્વામીની વાતો · પ્રકરણ '+svNum(is)+(v?' · વાત '+v:'')}","return (isND(is)?'નિદિધ્યાસ વાતો':'સ્વામીની વાતો · પ્રકરણ '+svNum(is))+(v?' · વાત '+v:'')}")
s=rep(s,"<div class=\"end\">End of ${esc(sv?'Prakaran '+svNum(is):issueName(is))}</div>","<div class=\"end\">End of ${esc(sv&&!isND(is)?'Prakaran '+svNum(is):issueName(is))}</div>")
s=rep(s,"  if(k<0){const p=svNum(cur)-1;if(p>=1)","  if(k<0){const p=svNum(cur)-1;if(p>=1&&!isND(cur))")
s=rep(s,"  if(isSV(id))store.set('pv.svlast',id);","  if(isSV(id)&&!isND(id))store.set('pv.svlast',id);")
s=rep(s,"openSheet(`<h3>Prakaran ${svNum(cur)} · go to vat</h3>","openSheet(`<h3>${isND(cur)?'Nididhyaas Vaato':'Prakaran '+svNum(cur)} · go to vat</h3>")
s=rep(s,"<small>${svx.prakarans.length} Prakarans</small></span><span class=\"arr\" aria-hidden=\"true\">→</span></a>`:''}","<small>${svx.prakarans.length} Prakarans</small></span><span class=\"arr\" aria-hidden=\"true\">→</span></a>`:''}\n    ${svx&&svx.nd?`<a class=\"sec\" href=\"#issue-sv-90\"><span class=\"cover ndc\" aria-hidden=\"true\"></span><span style=\"flex:1\"><b>Nididhyaas Vaato</b></span><span class=\"arr\" aria-hidden=\"true\">→</span></a>`:''}")
open(os.path.join(P,'app.js'),'w',encoding='utf-8').write(s)
h=open(os.path.join(P,'index.html'),encoding='utf-8').read()
h=rep(h,"</style>",".ndc{background:linear-gradient(160deg,#2f6f6a,#17403d)}\n</style>")
open(os.path.join(P,'index.html'),'w',encoding='utf-8').write(h)
print('round14 ok')
# ---------- round 15: back button without history.back (artifact sandbox) ----------
s=open(os.path.join(P,'app.js'),encoding='utf-8').read()
s=rep(s,"const goBack=()=>{if(stack.length>1)history.back();else location.hash='library'};","const goBack=()=>{let t=stack.length>1?stack[stack.length-2]:'library';if(!t){stack.pop();stack[stack.length-1]='library';saveNav();t='library'}location.hash=t};")
open(os.path.join(P,'app.js'),'w',encoding='utf-8').write(s)
print('round15 ok')
# ---------- round 16: Pardarshi: one book per pravachan, folder lists, like/tags/share per pravachan ----------
s=open(os.path.join(P,'app.js'),encoding='utf-8').read()
# folder list + folder view
s=rep(s,"""const pardarshiView=async()=>{cur=null;const d=await loadPP();""","""const isPP=x=>/^bk-pp-\\d\\d-\\d{3}$/.test(typeof x==='string'?x:x&&x.id);
const ppFolderView=async fid=>{cur=null;const d=await loadPP();const f=d.folders.find(x=>x.id===fid);if(!f){location.hash='pardarshi';return}
  app.innerHTML=bar(f.name)+`<div class="wrap"><div class="ihead"><h1>${esc(f.name)}</h1>${f.sub?`<p>${esc(f.sub)}</p>`:''}</div>
  <div class="issues">${f.items.map(b=>`<a class="row" href="#issue-${esc(b.id)}"><span style="flex:1"><b class="gu">${esc(b.title)}</b><small>${esc(b.sub)}${likeOf(b.id,1)?' · ♥':''}</small>${libPct(b.id)?`<span class="mini"><i style="width:${libPct(b.id)}%"></i></span>`:''}</span><span aria-hidden="true">→</span></a>`).join('')}</div><div class="foot"></div></div>`;
  document.title=f.name+' · HP Aachaman'};
const ppLikeHTML=id=>{const L=likeOf(id,1);return `<button class="vb${L?' on':''}" data-pplike="1" aria-pressed="${!!L}">${L?'♥ Liked':'♡ Like'}</button><button class="vb" data-pptag="1">Tags${L&&L.tags.length?' ('+L.tags.length+')':''}</button>`};
const ppRedraw=()=>{const e=$('pplk');if(e&&cur)e.innerHTML=ppLikeHTML(cur.id)};
const ppToggle=()=>{const id=cur.id;const L=likeOf(id,1);
  if(L){LIKES=LIKES.filter(x=>x!==L);say('Removed from liked pravachans')}
  else{const a=cur.articles[0];LIKES.push({id:'lk'+Date.now().toString(36),issue:id,n:1,b:'a1-0',t:a.title+'\\n'+(a.subs||[]).join(' · '),tags:[],ts:Date.now()});say('♥ Liked · find it in My highlights')}
  saveLikes();ppRedraw()};
const pardarshiView=async()=>{cur=null;const d0=await loadPP();const d={...d0,books:d0.folders||d0.books};""")
s=rep(s,"""<a class="row" href="#issue-${esc(b.id)}"><span class="cover ppc" aria-hidden="true"></span>""","""<a class="row" href="#${b.items?'pardarshi-'+esc(b.id.slice(3)):'issue-'+esc(b.id)}"><span class="cover ppc" aria-hidden="true"></span>""")
s=rep(s,"""    if(h==='pardarshi'){await pardarshiView();return restore()}""","""    if(h==='pardarshi'){await pardarshiView();return restore()}
    if(/^pardarshi-\\d\\d$/.test(h)){await ppFolderView('pp-'+h.slice(10));return restore()}""")
# reader: prev/next pravachan, no TOC, like/tags + share in header
s=rep(s,"""  const sv=isSV(id);let l=sv?(await loadSV()).prakarans:await loadLib();if(sv)l=[...l].reverse();""","""  const sv=isSV(id),pp=isPP(id);let l=sv?(await loadSV()).prakarans:pp?[...(await loadPP()).books].reverse():await loadLib();if(sv)l=[...l].reverse();""")
s=rep(s,"""${isSV(is)?'':`<button class="lnk" data-link="${esc(a.id)}">${I.share} Share link to this article</button>`}""","""${isSV(is)?'':isPP(is)?`<div class="vtools" id="pplk">${ppLikeHTML(is.id)}</div><button class="lnk" data-link="${esc(a.id)}">${I.share} Share link to this pravachan</button>`:`<button class="lnk" data-link="${esc(a.id)}">${I.share} Share link to this article</button>`}""")
s=rep(s,"""    ${isSV(is)?svHead(is):`<h3 class="cap">Contents</h3><ol class="toc" id="toc">${tocHTML(is,ex,null)}</ol>`}${arts}""","""    ${isSV(is)?svHead(is):isPP(is)?'':`<h3 class="cap">Contents</h3><ol class="toc" id="toc">${tocHTML(is,ex,null)}</ol>`}${arts}""")
s=rep(s,"""<small>${sv?'← Previous':'← Older issue'}</small>""","""<small>${sv||pp?'← Previous':'← Older issue'}</small>""")
s=rep(s,"""<small>${sv?'Next →':'Newer issue →'}</small>""","""<small>${sv||pp?'Next →':'Newer issue →'}</small>""")
s=rep(s,"""app.addEventListener('click',e=>{const lb=e.target.closest('[data-like]');""","""app.addEventListener('click',e=>{if(e.target.closest('[data-pplike]')&&cur){ppToggle();return}if(e.target.closest('[data-pptag]')&&cur){let L=likeOf(cur.id,1);if(!L){ppToggle();L=likeOf(cur.id,1)}tagSheet([L],ppRedraw,true);return}
  const lb=e.target.closest('[data-like]');""")
# highlights card for liked pravachans
s=rep(s,"""      if(h.like)return `<div class="row hcard lcard">""","""      if(h.like&&isPP(h.issue))return `<div class="row hcard lcard">
      <div class="htext">${esc(h.t).split('\\n').join('<br>')}</div>
      <small>♥ Liked pravachan · ${esc(issueName(h.issue))}</small>
      <div class="hrow">${(h.tags||[]).map(t=>`<span class="tagp">${esc(t)}</span>`).join('')}
      <a href="#issue-${esc(h.issue)}" class="hbtn" style="margin-inline-start:auto">Open →</a>
      <a href="#highlights" data-edit="${esc(h.id)}" class="hbtn">Topics</a></div></div>`;
      if(h.like)return `<div class="row hcard lcard">""")
open(os.path.join(P,'app.js'),'w',encoding='utf-8').write(s)
print('round16 ok')
# ---------- round 17: 2-column home tiles + Favourites (max 10)
p=d+'/preview/app.js';s=open(p).read()
# store + helpers after ppRedraw line
s=rep(s,"const ppRedraw=()=>{","""const FAVMAX=10;let FAVS=store.get('pv.favs',[]);const saveFavs=()=>store.set('pv.favs',FAVS);
const favOf=(iid,aid)=>FAVS.find(f=>f.issue===iid&&f.a===aid);
const favHref=f=>'#issue-'+f.issue+(isPP(f.issue)?'':'--'+f.a);
const favBtn=aid=>{const on=cur&&favOf(cur.id,aid);return `<button class="vb fav${on?' on':''}" data-fav="${esc(aid)}" aria-pressed="${!!on}">${on?'★ Favourite':'☆ Favourite'}</button>`};
const favRedraw=()=>app.querySelectorAll('[data-fav]').forEach(b=>{const on=cur&&favOf(cur.id,b.dataset.fav);b.classList.toggle('on',!!on);b.setAttribute('aria-pressed',!!on);b.textContent=on?'★ Favourite':'☆ Favourite'});
const favItem=aid=>{const a=cur.articles.find(x=>x.id===aid);return {issue:cur.id,a:aid,t:a?a.title:'',s:issueName(cur)+(isPP(cur)&&a&&a.subs&&a.subs[0]?' · '+a.subs[0].replace(/^Pravachan \\d+ · /,''):''),ts:Date.now()}};
const favToggle=aid=>{const F=favOf(cur.id,aid);if(F){FAVS=FAVS.filter(x=>x!==F);saveFavs();favRedraw();say('Removed from Favourites');return}
  const it=favItem(aid);if(FAVS.length<FAVMAX){FAVS.unshift(it);saveFavs();favRedraw();say('★ Added to Favourites · '+FAVS.length+' of '+FAVMAX);return}
  openSheet(`<h3>Favourites are full</h3><p class="hint">You can keep ${FAVMAX} favourites. Remove one to add “${esc(it.t)}”.</p><div class="favfull">${FAVS.map((f,k)=>`<div class="frow"><span style="flex:1"><b class="gu">${esc(f.t)}</b><small>${esc(f.s)}</small></span><button class="vb" data-frm="${k}">Remove</button></div>`).join('')}</div><div class="btns"><button data-x="skip">Cancel</button></div>`);
  panel.onclick=ev=>{const r=ev.target.closest('[data-frm]');if(r){FAVS.splice(+r.dataset.frm,1);FAVS.unshift(it);saveFavs();closeSheet();panel.onclick=null;favRedraw();say('★ Added to Favourites');return}if(ev.target.closest('[data-x]')){closeSheet();panel.onclick=null}}};
const favView=async()=>{cur=null;
  app.innerHTML=bar('Favourites')+`<div class="wrap"><div class="ihead"><h1>Favourites</h1><p>${FAVS.length} of ${FAVMAX}</p></div>
  ${FAVS.length?`<div class="issues">${FAVS.map((f,k)=>`<div class="row frow2"><a href="${esc(favHref(f))}" style="flex:1;text-decoration:none;color:inherit"><b class="gu">${esc(f.t)}</b><small>${esc(f.s)}</small></a><button class="vb" data-funfav="${k}" aria-label="Remove from Favourites">★</button></div>`).join('')}</div>`:'<p class="empty">No favourites yet. Open a Patrika article, a pravachan or a granth and tap ☆ Favourite.</p>'}<div class="foot"></div></div>`;
  app.querySelectorAll('[data-funfav]').forEach(b=>b.onclick=()=>{FAVS.splice(+b.dataset.funfav,1);saveFavs();say('Removed from Favourites');favView()});
  document.title='Favourites · HP Aachaman'};
const ppRedraw=()=>{""")
# buttons in article header
s=rep(s,"""isPP(is)?`<div class="vtools" id="pplk">${ppLikeHTML(is.id)}</div><button class="lnk" data-link="${esc(a.id)}">${I.share} Share link to this pravachan</button>`:`<button class="lnk" data-link="${esc(a.id)}">${I.share} Share link to this article</button>`""",
"""isPP(is)?`<div class="vtools"><span id="pplk" style="display:contents">${ppLikeHTML(is.id)}</span>${favBtn(a.id)}</div><button class="lnk" data-link="${esc(a.id)}">${I.share} Share link to this pravachan</button>`:`<div class="vtools favl">${favBtn(a.id)}</div><button class="lnk" data-link="${esc(a.id)}">${I.share} Share link to this article</button>`""")
s=rep(s,"app.addEventListener('click',e=>{if(e.target.closest('[data-pplike]')&&cur){","app.addEventListener('click',e=>{{const fb=e.target.closest('[data-fav]');if(fb&&cur){favToggle(fb.dataset.fav);return}}if(e.target.closest('[data-pplike]')&&cur){")
# route
s=rep(s,"    if(h==='highlights'){await hlView();return restore()}","    if(h==='highlights'){await hlView();return restore()}\n    if(h==='favs'){await favView();return restore()}")
# home: Favourites tile first, 2-col class
s=rep(s,"""const secs=`<div class="secs"><a class="sec" href="#patrika">""","""const secs=`<div class="secs two"><a class="sec" href="#favs"><span class="cover fvc" aria-hidden="true"></span><span style="flex:1"><b>Favourites</b><small>${FAVS.length} of ${FAVMAX}</small></span><span class="arr" aria-hidden="true">→</span></a><a class="sec" href="#patrika">""")
open(p,'w').write(s)
CSS=""".secs.two{grid-template-columns:1fr 1fr;gap:10px}
.secs.two .sec{flex-direction:column;align-items:flex-start;gap:10px;padding:14px 12px;min-height:0}
.secs.two .sec .cover{width:34px;height:46px}.secs.two .sec b{font-size:18px;line-height:1.2}
.secs.two .sec small{font-size:12.5px}.secs.two .sec small.gu{font-size:14px}.secs.two .sec .arr{display:none}
.fvc{background:linear-gradient(160deg,#c8962e,#8a5a12)}
.vtools.favl{border-bottom:0;padding-bottom:0;margin-bottom:8px}.vb.fav.on{background:#c8962e;color:#fff}
.favfull{display:grid;gap:8px;margin:12px 0;max-height:55vh;overflow:auto}.frow{display:flex;gap:10px;align-items:center;padding:10px;border:1px solid var(--line);border-radius:12px;background:var(--card)}
.frow b,.frow2 b{display:block}.frow small,.frow2 small{display:block;color:var(--mute);font-size:13px}.frow2{display:flex;gap:10px;align-items:center}
"""
for ip in [d+'/preview/index.html','/home/user/art/index.html']:
  t=open(ip).read()
  if '.secs.two' not in t:t=t.replace('</style>',CSS+'</style>',1);open(ip,'w').write(t)
# ---------- round 17: 2-column home tiles + Favourites (max 10)
p=os.path.join(P,'app.js');s=open(p).read()
# store + helpers after ppRedraw line
s=rep(s,"const ppRedraw=()=>{","""const FAVMAX=10;let FAVS=store.get('pv.favs',[]);const saveFavs=()=>store.set('pv.favs',FAVS);
const favOf=(iid,aid)=>FAVS.find(f=>f.issue===iid&&f.a===aid);
const favHref=f=>'#issue-'+f.issue+(isPP(f.issue)?'':'--'+f.a);
const canFav=x=>{const i=typeof x==='string'?x:x&&x.id;return !!i&&!isSV(i)&&!/^bk-g-/.test(i)};
const favBtn=aid=>{if(!canFav(cur))return '';const on=cur&&favOf(cur.id,aid);return `<button class="vb fav${on?' on':''}" data-fav="${esc(aid)}" aria-pressed="${!!on}">${on?'★ Favourite':'☆ Favourite'}</button>`};
const favRedraw=()=>app.querySelectorAll('[data-fav]').forEach(b=>{const on=cur&&favOf(cur.id,b.dataset.fav);b.classList.toggle('on',!!on);b.setAttribute('aria-pressed',!!on);b.textContent=on?'★ Favourite':'☆ Favourite'});
const favItem=aid=>{const a=cur.articles.find(x=>x.id===aid);return {issue:cur.id,a:aid,t:a?a.title:'',s:issueName(cur)+(isPP(cur)&&a&&a.subs&&a.subs[0]?' · '+a.subs[0].replace(/^Pravachan \\d+ · /,''):''),ts:Date.now()}};
const favToggle=aid=>{const F=favOf(cur.id,aid);if(F){FAVS=FAVS.filter(x=>x!==F);saveFavs();favRedraw();say('Removed from Favourites');return}
  const it=favItem(aid);if(FAVS.length<FAVMAX){FAVS.unshift(it);saveFavs();favRedraw();say('★ Added to Favourites · '+FAVS.length+' of '+FAVMAX);return}
  openSheet(`<h3>Favourites are full</h3><p class="hint">You can keep ${FAVMAX} favourites. Remove one to add “${esc(it.t)}”.</p><div class="favfull">${FAVS.map((f,k)=>`<div class="frow"><span style="flex:1"><b class="gu">${esc(f.t)}</b><small>${esc(f.s)}</small></span><button class="vb" data-frm="${k}">Remove</button></div>`).join('')}</div><div class="btns"><button data-x="skip">Cancel</button></div>`);
  panel.onclick=ev=>{const r=ev.target.closest('[data-frm]');if(r){FAVS.splice(+r.dataset.frm,1);FAVS.unshift(it);saveFavs();closeSheet();panel.onclick=null;favRedraw();say('★ Added to Favourites');return}if(ev.target.closest('[data-x]')){closeSheet();panel.onclick=null}}};
const favView=async()=>{cur=null;
  app.innerHTML=bar('Favourites')+`<div class="wrap"><div class="ihead"><h1>Favourites</h1><p>${FAVS.length} of ${FAVMAX}</p></div>
  ${FAVS.length?`<div class="issues">${FAVS.map((f,k)=>`<div class="row frow2"><a href="${esc(favHref(f))}" style="flex:1;text-decoration:none;color:inherit"><b class="gu">${esc(f.t)}</b><small>${esc(f.s)}</small></a><button class="vb" data-funfav="${k}" aria-label="Remove from Favourites">★</button></div>`).join('')}</div>`:'<p class="empty">No favourites yet. Open a Patrika article or a Paravani pravachan and tap ☆ Favourite.</p>'}<div class="foot"></div></div>`;
  app.querySelectorAll('[data-funfav]').forEach(b=>b.onclick=()=>{FAVS.splice(+b.dataset.funfav,1);saveFavs();say('Removed from Favourites');favView()});
  document.title='Favourites · HP Aachaman'};
const ppRedraw=()=>{""")
# buttons in article header
s=rep(s,"""isPP(is)?`<div class="vtools" id="pplk">${ppLikeHTML(is.id)}</div><button class="lnk" data-link="${esc(a.id)}">${I.share} Share link to this pravachan</button>`:`<button class="lnk" data-link="${esc(a.id)}">${I.share} Share link to this article</button>`""",
"""isPP(is)?`<div class="vtools"><span id="pplk" style="display:contents">${ppLikeHTML(is.id)}</span>${favBtn(a.id)}</div><button class="lnk" data-link="${esc(a.id)}">${I.share} Share link to this pravachan</button>`:`${canFav(is)?`<div class="vtools favl">${favBtn(a.id)}</div>`:''}<button class="lnk" data-link="${esc(a.id)}">${I.share} Share link to this article</button>`""")
s=rep(s,"app.addEventListener('click',e=>{if(e.target.closest('[data-pplike]')&&cur){","app.addEventListener('click',e=>{{const fb=e.target.closest('[data-fav]');if(fb&&cur){favToggle(fb.dataset.fav);return}}if(e.target.closest('[data-pplike]')&&cur){")
# route
s=rep(s,"    if(h==='highlights'){await hlView();return restore()}","    if(h==='highlights'){await hlView();return restore()}\n    if(h==='favs'){await favView();return restore()}")
# home: Favourites tile first, 2-col class
s=rep(s,"""const secs=`<div class="secs"><a class="sec" href="#patrika">""","""const secs=`<div class="secs two"><a class="sec" href="#favs"><span class="cover fvc" aria-hidden="true"></span><span style="flex:1"><b>Favourites</b><small>${FAVS.length} of ${FAVMAX}</small></span><span class="arr" aria-hidden="true">→</span></a><a class="sec" href="#patrika">""")
open(p,'w').write(s)
CSS=""".secs.two{grid-template-columns:1fr 1fr;gap:10px}
.secs.two .sec{flex-direction:column;align-items:flex-start;gap:10px;padding:14px 12px;min-height:0}
.secs.two .sec .cover{width:34px;height:46px}.secs.two .sec b{font-size:18px;line-height:1.2}
.secs.two .sec small{font-size:12.5px}.secs.two .sec small.gu{font-size:14px}.secs.two .sec .arr{display:none}
.fvc{background:linear-gradient(160deg,#c8962e,#8a5a12)}
.vtools.favl{border-bottom:0;padding-bottom:0;margin-bottom:8px}.vb.fav.on{background:#c8962e;color:#fff}
.favfull{display:grid;gap:8px;margin:12px 0;max-height:55vh;overflow:auto}.frow{display:flex;gap:10px;align-items:center;padding:10px;border:1px solid var(--line);border-radius:12px;background:var(--card)}
.frow b,.frow2 b{display:block}.frow small,.frow2 small{display:block;color:var(--mute);font-size:13px}.frow2{display:flex;gap:10px;align-items:center}
"""
for ip in [os.path.join(P,'index.html'),'/home/user/art/index.html']:
  t=open(ip).read()
  if '.secs.two' not in t:t=t.replace('</style>',CSS+'</style>',1);open(ip,'w').write(t)
# ---------- round 18: home tiles show name only (except Patrika)
import re as _re
p=os.path.join(P,'app.js');s=open(p).read()
i=s.index('const secs=`<div class="secs two">');j=s.index('const svlast=',i)
blk=s[i:j];k=blk.index('<a class="sec" href="#patrika">');k2=blk.index('</a>',k)+4
def strip(t):return _re.sub(r'<small[^>]*>(?:[^<]|\$\{[^}]*\})*?</small>','',t)
new=strip(blk[:k])+blk[k:k2]+strip(blk[k2:])
assert new.count('<small')==1,new
s=s[:i]+new+s[j:];open(p,'w').write(s)
# ---------- round 19: one Continue card (last thing opened anywhere) + section tiles resume
p=os.path.join(P,'app.js');s=open(p).read()
s=rep(s,"addEventListener('hashchange',route);\nroute();","""const SECN={patrika:'Patrika',sv:'Swamini Vato',nd:'Nididhyaas Vaato',faxes:'Faxes',paravani:'Paravani PDFs',pardarshi:'Pardarshi Paravani',granths:'Granths'};
const recordLast=()=>{const h=location.hash.slice(1);let sec=null,id=null;const m=h.match(/^issue-(.+?)(?:--.*)?$/);
  if(m){id=m[1];sec=isND(id)?'nd':isSV(id)?'sv':/^bk-pp-/.test(id)?'pardarshi':/^bk-g-/.test(id)?'granths':/^bk-/.test(id)?'paravani':'patrika'}
  else if(h.startsWith('fax-'))sec='faxes';else if(h.startsWith('pvd-'))sec='paravani';
  if(!sec)return;let t=document.title.replace(/ · HP Aachaman$/,'');if(cur&&isPP(cur)&&cur.articles[0])t=cur.articles[0].title+'\\n'+t;
  const it={h:m?'issue-'+id:h,id,sec,t,at:Date.now()};const ls=store.get('pv.lastsec',{});ls[sec]=it;store.set('pv.lastsec',ls);store.set('pv.lastany',it)};
const route2=async()=>{await route();try{recordLast()}catch(e){}};
app.addEventListener('click',e=>{const a=e.target.closest('a.sec[data-sec]');if(!a)return;const it=store.get('pv.lastsec',{})[a.dataset.sec];if(!it)return;e.preventDefault();stack.push(a.getAttribute('href').slice(1));saveNav();location.hash=it.h});
addEventListener('hashchange',route2);
route2();""")
# tiles: data-sec attributes
for sec in ['patrika','sv','faxes','paravani','pardarshi','granths']:
  s=rep(s,'<a class="sec" href="#%s">'%sec,'<a class="sec" data-sec="%s" href="#%s">'%(sec,sec))
# replace old continue cards with one
s=rep(s,"""  else if(lastIssue)main=`<div class="resume"><a href="#issue-${esc(lastIssue.id)}" class="rmain"><span style="flex:1"><small>Continue reading · ${pct(lastIssue.id)}% read</small><b>${esc(issueName(lastIssue))}</b></span><span aria-hidden="true">→</span></a></div>`;""",
"""  const LA=store.get('pv.lastany',null);
  if(!fresh.length&&LA){const tl=String(LA.t||'').split('\\n');const pc=LA.id?pct(LA.id):0;
    main=`<div class="resume"><a href="#${esc(LA.h)}" class="rmain"><span style="flex:1"><small>Continue · ${esc(SECN[LA.sec]||'')}${pc?' · '+pc+'% read':''}</small><b${LA.sec==='pardarshi'?' class="gu"':''}>${esc(tl[0])}</b>${tl[1]?`<small>${esc(tl[1])}</small>`:''}</span><span aria-hidden="true">→</span></a></div>`}""")
s=rep(s,"${secs}${main}${svc}","${secs}${main}")
open(p,'w').write(s)
# ---------- round 19b: Continue card also shown under the New issue banner
p=os.path.join(P,'app.js');s=open(p).read()
s=rep(s,"if(!fresh.length&&LA){","if(LA){")
s=rep(s,"main=`<div class=\"resume\"><a href=\"#${esc(LA.h)}\"","main+=`<div class=\"resume\"><a href=\"#${esc(LA.h)}\"")
s=rep(s,"${other?`<a class=\"rsub\"","${other&&!store.get('pv.lastany',null)?`<a class=\"rsub\"")
open(p,'w').write(s)
# ---------- round 20: Swamishree gosthis as single-pravachan books (bk-gs-NN), listed under Paravani sub items
p=os.path.join(P,'app.js');s=open(p).read()
s=rep(s,"const isPP=x=>/^bk-pp-\\d\\d-\\d{3}$/.test(","const isGS=x=>/^bk-gs-\\d\\d$/.test(typeof x==='string'?x:x&&x.id);\nconst isPP=x=>/^bk-(pp-\\d\\d-\\d{3}|gs-\\d\\d)$/.test(")
s=rep(s,"a.subs[0].replace(/^Pravachan \\d+ · /,'')","a.subs[0].replace(/^(Pravachan|Gosthi) \\d+ · /,'')")
s=rep(s,"if(u.book)BKN[u.book]=u.name;","{if(u.book)BKN[u.book]=u.name;for(const it of u.items||[])BKN[it.id]=it.name}")
s=rep(s,"const pvBooks=d=>d.sections.flatMap(s=>s.subs.filter(u=>u.book).map(u=>({id:u.book})));","const pvBooks=d=>d.sections.flatMap(s=>s.subs.flatMap(u=>u.book?[{id:u.book}]:(u.items||[]).map(it=>({id:it.id}))));")
s=rep(s,"pp?[...(await loadPP()).books].reverse()","pp?(isGS(id)?(()=>{for(const x of pvIdx.sections)for(const u of x.subs)if((u.items||[]).some(i=>i.id===id))return [...u.items].reverse();return []})():[...(await loadPP()).books].reverse())")
s=rep(s,"const sv=isSV(id),pp=isPP(id);","if(isGS(id))await loadPV();const sv=isSV(id),pp=isPP(id);")
# paravani list: items subs go to #pvs-
s=rep(s,"""<b>${esc(b.name)}</b><small>${b.book?""","""<b>${esc(b.name)}</b><small>${b.items?(b.sub?esc(b.sub)+' · ':'')+b.items.length+' pravachans':b.book?""")
# sub view: items list
s=rep(s,"""const L=b.pdfs||[];
  app.innerHTML=bar(b.name,{sub:x.name})""","""const L=b.pdfs||[];
  if(b.items){app.innerHTML=bar(b.name,{sub:x.name})+`<div class="wrap"><div class="ihead"><h1>${esc(b.name)}</h1><p>${esc(x.name)}${b.sub?' · '+esc(b.sub):''}</p></div>
  <div class="issues">${b.items.map(it=>`<a class="row" href="#issue-${esc(it.id)}"><span style="flex:1"><b>${esc(it.title)}</b><small>${esc(it.sub)}${likeOf(it.id,1)?' · ♥':''}${FAVS.some(f=>f.issue===it.id)?' · ★':''}</small>${libPct(it.id)?`<span class="mini"><i style="width:${libPct(it.id)}%"></i></span>`:''}</span><span aria-hidden="true">→</span></a>`).join('')}</div><div class="foot"></div></div>`;document.title=b.name+' · HP Aachaman';return}
  app.innerHTML=bar(b.name,{sub:x.name})""")
open(p,'w').write(s)
# ---------- round 21: all Paravani sub-books split per pravachan (bk-pv-<sub>-NN); 1-item subs open directly
p=os.path.join(P,'app.js');s=open(p).read()
s=rep(s,"const isGS=x=>/^bk-gs-\\d\\d$/.test(","const isGS=x=>/^bk-(gs|pv-[a-z0-9-]+)-\\d\\d$/.test(")
s=rep(s,"const isPP=x=>/^bk-(pp-\\d\\d-\\d{3}|gs-\\d\\d)$/.test(","const isPP=x=>/^bk-(pp-\\d\\d-\\d{3}|gs-\\d\\d|pv-[a-z0-9-]+-\\d\\d)$/.test(")
s=rep(s,"""<a class="row" href="${b.book?'#issue-'+esc(b.book):""","""<a class="row" href="${b.items&&b.items.length===1?'#issue-'+esc(b.items[0].id):b.book?'#issue-'+esc(b.book):""")
s=rep(s,"""b.items?(b.sub?esc(b.sub)+' · ':'')+b.items.length+' pravachans'""","""b.items?(b.sub?esc(b.sub)+' · ':'')+b.items.length+(b.items.length===1?' pravachan':' pravachans')""")
open(p,'w').write(s)
# ---------- round 22: single-pravachan books are served from pack files (artifact file limit)
p=os.path.join(P,'app.js');s=open(p).read()
s=rep(s,"const loadIssue=async id=>cache[id]||(cache[id]=await getJSON(","const packOf=id=>{let m=id.match(/^bk-pp-(\\d\\d)-\\d{3}$/);if(m)return 'pk-pp-'+m[1];if(/^bk-gs-\\d\\d$/.test(id))return 'pk-gs';m=id.match(/^bk-pv-(.+)-\\d\\d$/);return m?'pk-pv-'+m[1]:null};const PK={};\nconst loadIssue=async id=>cache[id]||(cache[id]=await (packOf(id)?(PK[packOf(id)]||(PK[packOf(id)]=getJSON('books/'+packOf(id)+'.json'))).then(k=>{const d=k[id];if(!d)throw new Error('missing '+id);return d}):getJSON(")
s=rep(s,"+encodeURIComponent(id)+'.json').then(d=>{if(isBK(id))","+encodeURIComponent(id)+'.json')).then(d=>{if(isBK(id))")
open(p,'w').write(s)
# ---------- round 23: tab bar, tap targets, tile icons, breadcrumbs, immersive reader, swipe, tour, font/night
import re as _re
p=os.path.join(P,'app.js');s=open(p).read()
# 8. larger default font + Auto = Night in the evening
s=rep(s,"let fs=store.get(K.fs,17);","let fs=store.get(K.fs,19);")
s=rep(s,"const THEMES=[['auto','Auto'],","const THEMES=[['auto','Auto (Night 7 PM–6 AM)'],")
s=rep(s,"if(t==='auto')r.removeAttribute('data-theme');else r.dataset.theme=t;","const ev=(()=>{const h=new Date().getHours();return h>=19||h<6})();if(t==='auto'){if(ev)r.dataset.theme='dark';else r.removeAttribute('data-theme')}else r.dataset.theme=t;")
s=rep(s,"setTheme(theme);\n","setTheme(theme);setInterval(()=>{if(theme==='auto')setTheme('auto')},300000);\n")
# icons
s=rep(s,"const I={\n","""const TI={
 favs:'<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
 patrika:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/>',
 sv:'<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13"/>',
 nd:'<path d="M12 20c-4-2-7-5-7-9 2 0 4 1 5 3 0-4 1-7 2-9 1 2 2 5 2 9 1-2 3-3 5-3 0 4-3 7-7 9z"/>',
 faxes:'<path d="M6 3h9l3 3v15H6z"/><path d="M15 3v3h3M9 11h6M9 15h6"/>',
 paravani:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
 pardarshi:'<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4.5" height="6" rx="1.5"/><rect x="16.5" y="14" width="4.5" height="6" rx="1.5"/>',
 granths:'<path d="M5 4h4v16H5zM10 4h4v16h-4z"/><path d="M15.5 5l3.6-1 3 15.5-3.6 1z"/>',
 home:'<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
 search:'<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>',
 hl:'<path d="M4 20h5l10-10-5-5L4 15z"/>'};
const tsvg=(k,w=26)=>`<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TI[k]}</svg>`;
const I={
""")
# 3. tile icons
i=s.index('const secs=`<div class="secs two">');j=s.index('const svlast=',i);blk=s[i:j]
MAP={'#favs':'favs','#patrika':'patrika','#sv':'sv','#issue-sv-90':'nd','#faxes':'faxes','#paravani':'paravani','#pardarshi':'pardarshi','#granths':'granths'}
def fix(m):
  a=m.group(0);h=_re.search(r'href="([^"]+)"',a).group(1);k=MAP[h]
  return _re.sub(r'<span class="cover( [a-z]+)?" aria-hidden="true"></span>',lambda c:'<span class="cover ti'+(c.group(1) or '')+'" aria-hidden="true">${tsvg(\''+k+'\')}</span>',a,1)
blk2=_re.sub(r'<a class="sec"[^>]*href="[^"]+">\s*<span class="cover[^"]*" aria-hidden="true"></span>',fix,blk)
assert blk2.count('tsvg(')==8,blk2.count('tsvg(')
s=s[:i]+blk2+s[j:]
# 4. breadcrumbs
s=rep(s,"const ppFolderView=async fid=>{","""const crumbs=l=>l.length?`<nav class="crumbs" aria-label="You are here">${l.map(([t,h])=>h?`<a href="#${esc(h)}">${esc(t)}</a>`:`<span>${esc(t)}</span>`).join('<i aria-hidden="true">›</i>')}</nav>`:'';
const crumbFor=is=>{const id=is.id;const H=['Home','library'];
  if(isND(id))return [H];if(isSV(id))return [H,['Swamini Vato','sv']];
  if(/^bk-pp-/.test(id)){const f=ppIdx&&ppIdx.folders&&ppIdx.folders.find(f=>f.items.some(x=>x.id===id));return [H,['Pardarshi Paravani','pardarshi'],...(f?[[f.name,'pardarshi-'+f.id.slice(3)]]:[])]}
  if(isGS(id)&&pvIdx){for(const x of pvIdx.sections)for(const u of x.subs)if((u.items||[]).some(i=>i.id===id))return [H,['Paravani PDFs','paravani'],[x.name,''],...(u.items.length>1?[[u.name,'pvs-'+x.id+'-'+u.id]]:[])]}
  if(/^bk-g-/.test(id))return [H,['Granths','granths']];if(isBK(id))return [H,['Paravani PDFs','paravani']];return [H,['Patrika','patrika']]};
const ppFolderView=async fid=>{""")
s=rep(s,"""  app.innerHTML=bar(f.name)+`<div class="wrap"><div class="ihead"><h1>${esc(f.name)}</h1>""","""  app.innerHTML=bar(f.name)+`<div class="wrap"><div class="ihead">${crumbs([['Home','library'],['Pardarshi Paravani','pardarshi']])}<h1>${esc(f.name)}</h1>""")
s=rep(s,"""  if(b.items){app.innerHTML=bar(b.name,{sub:x.name})+`<div class="wrap"><div class="ihead"><h1>""","""  if(b.items){app.innerHTML=bar(b.name,{sub:x.name})+`<div class="wrap"><div class="ihead">${crumbs([['Home','library'],['Paravani PDFs','paravani'],[x.name,'']])}<h1>""")
s=rep(s,"""  app.innerHTML=bar(b.name,{sub:x.name})+`<div class="wrap"><div class="ihead"><h1>""","""  app.innerHTML=bar(b.name,{sub:x.name})+`<div class="wrap"><div class="ihead">${crumbs([['Home','library'],['Paravani PDFs','paravani'],[x.name,'']])}<h1>""")
s=rep(s,"""+`<div class="wrap"><div class="ihead"><h1>${esc(p.title)}</h1><p>${esc(x.name)} · ${esc(b.name)}""","""+`<div class="wrap"><div class="ihead">${crumbs([['Home','library'],['Paravani PDFs','paravani'],[x.name,''],[b.name,'pvs-'+k]])}<h1>${esc(p.title)}</h1><p>${esc(x.name)} · ${esc(b.name)}""")
s=rep(s,"""+`<div class="wrap"><div class="ihead"><h1 class="en">${esc(issueName(is))}</h1>""","""+`<div class="wrap"><div class="ihead">${crumbs(crumbFor(is))}<h1 class="en">${esc(issueName(is))}</h1>""")
# 6. swipe between pravachans: mark prev/next links
s=rep(s,"""${older?`<a href="#issue-${esc(older.id)}">""","""${older?`<a data-nav="prev" href="#issue-${esc(older.id)}">""")
s=rep(s,"""${newer?`<a href="#issue-${esc(newer.id)}" style="text-align:end">""","""${newer?`<a data-nav="next" href="#issue-${esc(newer.id)}" style="text-align:end">""")
s=rep(s,"{let tx=null,ty=0;app.addEventListener('touchstart',","""{let sx=null,sy=0;app.addEventListener('touchstart',e=>{if(e.touches.length!==1){sx=null;return}sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
 app.addEventListener('touchend',e=>{if(sx==null||!cur||!isPP(cur))return;const t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;sx=null;const sl=getSelection();if(sl&&!sl.isCollapsed)return;
  if(Math.abs(dx)>80&&Math.abs(dy)<45&&(visualViewport?visualViewport.scale<=1.01:true)){const a=app.querySelector(`[data-nav="${dx<0?'next':'prev'}"]`);if(a){say(dx<0?'Next pravachan →':'← Previous pravachan',1200);location.hash=a.getAttribute('href').slice(1)}}},{passive:true})}
{let tx=null,ty=0;app.addEventListener('touchstart',""")
# 5. immersive reader: hide bars on scroll down
s=rep(s,"const onScroll=()=>{\n","""let lastY=0;const onScroll=()=>{
  {const y=scrollY,b=document.body;if(!cur||y<80||y<lastY-8)b.classList.remove('immerse');else if(y>lastY+8&&!sheet.classList.contains('on'))b.classList.add('immerse');if(Math.abs(y-lastY)>8)lastY=y}
""")
# 1. tab bar + 7. tour
s=rep(s,"const route2=async()=>{await route();try{recordLast()}catch(e){}};","""const TABS=[['library','home','Home'],['search','search','Search'],['favs','favs','Favourites'],['highlights','hl','Highlights']];
const tabbar=document.createElement('nav');tabbar.className='tabbar';tabbar.setAttribute('aria-label','Main');
tabbar.innerHTML=TABS.map(([h,k,l])=>`<a href="#${h}" data-tab="${h}">${tsvg(k,24)}<span>${l}</span></a>`).join('');document.body.appendChild(tabbar);
tabbar.addEventListener('click',e=>{const a=e.target.closest('[data-tab]');if(!a)return;const h=a.dataset.tab;if(location.hash.slice(1)===h||(!location.hash&&h==='library')){e.preventDefault();scrollTo({top:0,behavior:'smooth'})}});
const markTab=()=>{const h=location.hash.slice(1)||'library';for(const a of tabbar.children){const on=a.dataset.tab===h;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}};
const TOUR=[['favs','Favourites','Tap ☆ Favourite on a Patrika article or a pravachan you are studying. You can keep up to 10, and the Favourites tab opens them in one tap.'],
 ['hl','Like and Tags','Tap ♡ Like on a vat or a pravachan, and add Tags (topics) to group them. Select any text to highlight it. Everything you keep shows under Highlights, where you can filter by topic.'],
 ['share','Share','Use “Share link” to send a pravachan or article to someone. Select a few lines and tap Share to send them as a quote image.']];
const tour=(k=0)=>{const [ic,t,x]=TOUR[k];openSheet(`<div class="tour"><div class="tico">${ic==='share'?I.share.replace(/width="18" height="18"/,'width="34" height="34"'):tsvg(ic,34)}</div><h3>${t}</h3><p>${x}</p><div class="dots">${TOUR.map((_,i)=>`<i${i===k?' class="on"':''}></i>`).join('')}</div>
  <div class="btns"><button data-tour="skip">${k<TOUR.length-1?'Skip':'Close'}</button><button class="pri" data-tour="${k<TOUR.length-1?k+1:'done'}">${k<TOUR.length-1?'Next':'Start reading'}</button></div></div>`);
  panel.onclick=ev=>{const b=ev.target.closest('[data-tour]');if(!b)return;const v=b.dataset.tour;if(v==='skip'||v==='done'){store.set('pv.tour',1);panel.onclick=null;closeSheet()}else tour(+v)}};
const route2=async()=>{document.body.classList.remove('immerse');lastY=0;await route();markTab();try{recordLast()}catch(e){}
  if(location.hash==='#tour'){location.hash='library';setTimeout(()=>tour(0),300);return}
  if(!store.get('pv.tour',0)&&(location.hash===''||location.hash==='#library'))setTimeout(()=>{if(!sheet.classList.contains('on')&&!store.get('pv.tour',0))tour(0)},700)};""")
# Help page: tour link
s=rep(s,"""<div class="wrap help"><div class="ihead"><h1>How to use this app</h1></div>""","""<div class="wrap help"><div class="ihead"><h1>How to use this app</h1></div><p><a class="ib pri" href="#tour" style="display:inline-flex;padding:0 16px;text-decoration:none">Show the 3-step tour</a></p>""")
open(p,'w').write(s)
CSS=""".tabbar{position:fixed;left:0;right:0;bottom:0;z-index:7;display:grid;grid-template-columns:repeat(4,1fr);background:var(--bg);border-top:1px solid var(--line);padding:4px 4px calc(4px + env(safe-area-inset-bottom));transition:transform .25s}
.tabbar a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:54px;text-decoration:none;color:var(--mute);font-size:12px;font-weight:600;border-radius:12px}
.tabbar a.on{color:var(--deep)}.tabbar a.on svg{fill:currentColor;fill-opacity:.15}
body{padding-bottom:calc(72px + env(safe-area-inset-bottom))}
body.immerse .tabbar{transform:translateY(110%)}body.immerse .bar{transform:translateY(-100%)}.bar{transition:transform .25s}
.prog{position:fixed;top:0;left:0;z-index:9;height:3px}
body:not(.immerse) .act{bottom:calc(80px + env(safe-area-inset-bottom))}body:not(.immerse) .player{bottom:calc(78px + env(safe-area-inset-bottom))}body:not(.immerse) .act.on~.player{bottom:calc(140px + env(safe-area-inset-bottom))}
body:not(.immerse) .vnav{bottom:calc(78px + env(safe-area-inset-bottom))}.pvtag{bottom:auto;top:6px;right:auto;left:6px}
.ib{min-width:48px;height:48px}.row{min-height:60px;padding:16px}.secs.two{gap:14px}.secs.two .sec{padding:16px 14px;min-height:118px}
.cover.ti{display:grid;place-items:center;color:#fff;box-shadow:none;border-radius:12px;width:46px!important;height:46px!important}.cover.ti::before,.cover.ti::after{display:none}.cover.ti svg{width:26px;height:26px}
.crumbs{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;font-size:14px;margin:0 0 6px;color:var(--mute)}.crumbs a{color:var(--acc);text-decoration:none;padding:6px 0}.crumbs i{font-style:normal;opacity:.6}
.tour{text-align:center;padding:6px 4px}.tour .tico{width:72px;height:72px;margin:6px auto 10px;border-radius:20px;display:grid;place-items:center;background:var(--mast);color:var(--mastInk)}.tour p{font-size:16px;line-height:1.6;margin:6px 4px 12px}
.tour .dots{display:flex;gap:6px;justify-content:center;margin:4px 0 12px}.tour .dots i{width:8px;height:8px;border-radius:50%;background:var(--line)}.tour .dots i.on{background:var(--acc)}
"""
for ip in [os.path.join(P,'index.html'),'/home/user/art/index.html']:
  t=open(ip).read()
  if '.tabbar{' not in t:t=t.replace('</style>',CSS+'</style>',1);open(ip,'w').write(t)
# ---------- round 24: search: titles first, date search, place/year filters, example hints
p=os.path.join(P,'app.js');s=open(p).read()
i=s.index('const searchView=async()=>{');j=s.index('const prasangView=async()=>{')
NEW=r"""const GUM=['જાન્યુઆરી','ફેબ્રુઆરી','માર્ચ','એપ્રિલ','મે','જૂન','જુલાઈ','ઓગસ્ટ','સપ્ટેમ્બર','ઓક્ટોબર','નવેમ્બર','ડિસેમ્બર'];
const ENM=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
const toAsc=t=>String(t||'').replace(/[૦-૯]/g,d=>d.charCodeAt(0)-0xAE6).replace(/ઑ/g,'ઓ');
const monOf=w=>{w=String(w).toLowerCase().replace(/\.$/,'');let k=ENM.indexOf(w.slice(0,3));if(k>=0&&/^[a-z]+$/.test(w))return k+1;k=GUM.indexOf(w);return k>=0?k+1:0};
const dateOf=t=>{t=toAsc(t);const y=t.match(/(?:^|\D)(19[3-9]\d|20[0-4]\d)(?!\d)/);if(!y)return null;const r={y:+y[1]};
  const m=t.match(/(\d{1,2})?\s*([A-Za-z]{3,9}|[઀-૿]{2,9})\.?,?\s*(?:19|20)\d\d/);if(m&&monOf(m[2])){r.m=monOf(m[2]);if(m[1])r.d=+m[1]}return r};
const qDate=q=>{const t=toAsc(q).trim();let m;
  if((m=t.match(/^((?:19|20)\d\d)\s*(?:-|–|to)\s*((?:19|20)\d\d)$/)))return {y1:+m[1],y2:+m[2]};
  if((m=t.match(/^(?:19|20)\d\d$/)))return {y1:+t,y2:+t};
  if((m=t.match(/^((?:19|20)\d\d)[-/](\d{1,2})$/)))return {y1:+m[1],y2:+m[1],m:+m[2]};
  if((m=t.match(/^(\d{1,2})?\s*([A-Za-z]{3,9}|[઀-૿]{2,9})\.?,?\s+((?:19|20)\d\d)$/))&&monOf(m[2]))return {y1:+m[3],y2:+m[3],m:monOf(m[2]),d:m[1]?+m[1]:0};
  return null};
const SEX={pat:['સુહૃદભાવ','ભક્તિ','2024'],sv:['માહાત્મ્ય','મોક્ષ','અક્ષરધામ'],pv:['સુહૃદભાવ','1984','Dec 1978','Ukai','Chhavani'],gr:['નિષ્ઠા','આજ્ઞા','સુહૃદભાવ']};
const searchView=async()=>{
  cur=null;
  app.innerHTML=bar('Search')+`<div class="wrap"><div class="ihead"><h1>Search</h1></div>
    <div class="seg" role="group" aria-label="Search in"><button data-scope="pat">Patrika</button><button data-scope="sv">Swamini Vato</button><button data-scope="pv">Paravani</button><button data-scope="gr">Granths</button></div>
    <input id="sq" type="search" placeholder="A word, a year (1984) or a place (Ukai)" autocomplete="off" class="field">
    <div class="sfilt" id="sfilt"></div><div id="shint"></div>
    <p class="hint" id="sinfo"></p><div id="sres"></div></div>`;
  let t,scope=store.get('pv.sscope','pat');const IX={};let F={c:'',y1:'',y2:''};
  const drawScope=()=>app.querySelectorAll('[data-scope]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.scope===scope));drawScope();
  app.querySelector('.seg').addEventListener('click',e=>{const b=e.target.closest('[data-scope]');if(!b)return;scope=b.dataset.scope;store.set('pv.sscope',scope);F={c:'',y1:'',y2:''};drawScope();setup()});
  const collOf=async id=>{if(isSV(id))return issueName(id);if(/^bk-pp-/.test(id)){const d=await loadPP();const f=(d.folders||[]).find(f=>f.items.some(x=>x.id===id));return f?f.name:'Pardarshi Paravani'}
    if(isBK(id)){const d=await loadPV().catch(()=>null);if(d)for(const x of d.sections)for(const u of x.subs)if((u.items||[]).some(i=>i.id===id)||u.book===id)return u.name;return BKN[id]||''}return ''};
  const load=async()=>{if(IX[scope])return IX[scope];const l=scope==='sv'?(await loadSV()).prakarans:scope==='pv'?[...pvBooks(await loadPV()),...(await loadPP().catch(()=>({books:[]}))).books]:scope==='gr'?(await loadGR()).books:await loadLib();
    const docs=[],paras=[];if(scope!=='pat')$('sinfo').textContent='Loading (first time takes a moment)…';
    for(const x of l){try{const is=await loadIssue(x.id);const coll=scope==='pat'?'':await collOf(is.id);
      for(const a of is.articles){const one=isPP(is)||isSV(is);const dt=dateOf((a.subs||[]).join(' ')+' '+a.title)||(scope==='pat'?{y:is.year,m:is.month}:dateOf(is.vol||''));
        const d={is,a,coll,dt,href:'#issue-'+is.id+(one?'':'--'+a.id),title:a.title,ctx:issueName(is)+((a.subs||[]).find(x=>/\d/.test(toAsc(x)))?' · '+(a.subs||[]).find(x=>/\d/.test(toAsc(x))).replace(/^(Pravachan|Gosthi) \d+ · /,''):'')};docs.push(d);
        a.blocks.forEach((b,k)=>paras.push({d,b:a.id+'-'+k,x:plain(b.x)}))}}catch(e){}}
    return IX[scope]={docs,paras}};
  const passF=d=>(!F.c||d.coll===F.c)&&(!F.y1||(d.dt&&d.dt.y>=+F.y1))&&(!F.y2||(d.dt&&d.dt.y<=+F.y2));
  const setup=async()=>{const sf=$('sfilt');sf.innerHTML='';$('shint').innerHTML='';const {docs}=await load();
    const colls=[...new Set(docs.map(d=>d.coll).filter(Boolean))];const yrs=[...new Set(docs.map(d=>d.dt&&d.dt.y).filter(Boolean))].sort();
    const lab={sv:'All prakarans',pv:'All places and folders',gr:'All granths'}[scope];
    sf.innerHTML=(colls.length>1&&lab?`<select id="fc" aria-label="Place or collection"><option value="">${lab}</option>${colls.map(c=>`<option${F.c===c?' selected':''}>${esc(c)}</option>`).join('')}</select>`:'')+
      (yrs.length>1?`<select id="fy1" aria-label="From year"><option value="">From year</option>${yrs.map(y=>`<option${+F.y1===y?' selected':''}>${y}</option>`).join('')}</select><select id="fy2" aria-label="To year"><option value="">To year</option>${yrs.map(y=>`<option${+F.y2===y?' selected':''}>${y}</option>`).join('')}</select>`:'');
    sf.onchange=()=>{F={c:($('fc')||{}).value||'',y1:($('fy1')||{}).value||'',y2:($('fy2')||{}).value||''};run()};run()};
  const hints=()=>`<div class="exs"><span>Try</span>${SEX[scope].map(x=>`<button data-ex="${esc(x)}">${esc(x)}</button>`).join('')}</div><p class="hint">Type a topic word, a year (1984), a month (Dec 1978) or a place (Ukai). Very common words like સ્વામીજી or મહારાજ appear almost everywhere, so add a second word or pick a place or year.</p>`;
  searchView.run=()=>run();if(!searchView.ex){searchView.ex=1;app.addEventListener('click',e=>{const b=e.target.closest('[data-ex]');if(!b||!$('sq'))return;$('sq').value=b.dataset.ex;searchView.run()})}
  const row=d=>`<a class="row hit" href="${esc(d.href)}"><span style="flex:1"><b class="gu">${esc(d.title)}</b><small>${esc(d.ctx)}${d.coll&&!d.ctx.includes(d.coll)?' · '+esc(d.coll):''}</small></span><span aria-hidden="true">→</span></a>`;
  const run=async()=>{const q=$('sq').value.trim();const info=$('sinfo'),res=$('sres'),sh=$('shint');store.set('pv.lastq',q);
    const {docs,paras}=await load();if(!$('sq')||$('sq').value.trim()!==q)return;const filt=F.c||F.y1||F.y2;
    sh.innerHTML=q?'':hints();
    if(!q){if(!filt){info.textContent='';res.innerHTML='';return}const L=docs.filter(passF);info.textContent=L.length+' found';res.innerHTML=`<div class="tlist">${L.slice(0,300).map(row).join('')}</div>`;return}
    if(q.length<2){info.textContent='Type at least 2 letters.';res.innerHTML='';return}
    const qd=qDate(q);
    if(qd){const L=docs.filter(d=>passF(d)&&d.dt&&d.dt.y>=qd.y1&&d.dt.y<=qd.y2&&(!qd.m||d.dt.m===qd.m)&&(!qd.d||d.dt.d===qd.d));
      info.textContent=L.length?`${L.length} from ${q}`:`Nothing dated ${q} here. Try another section or just the year.`;res.innerHTML=`<div class="tlist">${L.slice(0,300).map(row).join('')}</div>`;return}
    const ql=q.toLowerCase();const th=docs.filter(d=>passF(d)&&(d.title+' '+d.ctx+' '+d.coll).toLowerCase().includes(ql));
    const hits=[];let total=0;for(const r of paras){if(!passF(r.d))continue;const xl=r.x.toLowerCase();let i=xl.indexOf(ql);if(i<0)continue;let c=0;while(i>=0){c++;i=xl.indexOf(ql,i+ql.length)}total+=c;hits.push(r)}
    info.textContent=th.length||hits.length?`${th.length} in titles · ${total} times in the text`:'Nothing found. Try a shorter word, or another section.';
    const snipOf=r=>{const i=r.x.toLowerCase().indexOf(ql);let st=Math.max(0,i-70),en=Math.min(r.x.length,i+q.length+110);if(st>0){const k=r.x.lastIndexOf(' ',st);st=k<0?0:k+1}if(en<r.x.length){const k=r.x.indexOf(' ',en);en=k<0?r.x.length:k}
      return (st?'…':'')+esc(r.x.slice(st,i))+'<mark class="hl">'+esc(r.x.slice(i,i+q.length))+'</mark>'+esc(r.x.slice(i+q.length,en))+(en<r.x.length?'…':'')};
    const txt=hits.slice(0,200).map(r=>`<a class="row hit" href="#issue-${esc(r.d.is.id)}--${esc(r.b)}"><span><small>${isSV(r.d.is)?esc(issueName(r.d.is))+(vatOf(r.d.is,r.b)?' · Vat '+vatOf(r.d.is,r.b):''):esc(r.d.title)+' · '+esc(r.d.ctx)}</small><span class="snip">${snipOf(r)}</span></span></a>`).join('')+(hits.length>200?'<p class="empty">Showing the first 200. Add another word to narrow it down.</p>':'');
    res.innerHTML=(th.length?`<h3 class="cap">In titles</h3><div class="tlist">${th.slice(0,100).map(row).join('')}</div>`:'')+
      (hits.length?`<details class="tdet"${th.length?'':' open'}><summary>In the text · ${hits.length} paragraph${hits.length===1?'':'s'}</summary>${hits.length>300?'<p class="hint">This word is very common. Add another word, or pick a place or year above.</p>':''}${txt}</details>`:'');
  };
  $('sq').addEventListener('input',()=>{clearTimeout(t);t=setTimeout(run,250)});
  const prev=store.get('pv.lastq','');if(prev)$('sq').value=prev;await setup();if(!prev)setTimeout(()=>{try{$('sq').focus()}catch(e){}},50);
  document.title='Search · HP Aachaman';
};
"""
s=s[:i]+NEW+s[j:]
open(p,'w').write(s)
CSS=""".sfilt{display:flex;flex-wrap:wrap;gap:8px;margin:2px 0 8px}.sfilt select{min-height:46px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);font-size:15px;padding:0 10px;max-width:100%}
.exs{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 0}.exs span{color:var(--mute);font-size:14px}.exs button{min-height:44px;padding:0 14px;border-radius:99px;border:1px solid var(--line);background:var(--card);color:var(--ink);font-size:15px;cursor:pointer}
.tlist{display:grid;gap:8px;margin-bottom:14px}.tlist small{display:block;color:var(--mute);font-size:13px}.tdet summary{cursor:pointer;min-height:48px;display:flex;align-items:center;font-weight:700;color:var(--deep)}.tdet .row{margin-bottom:8px}
"""
for ip in [os.path.join(P,'index.html'),'/home/user/art/index.html']:
  t=open(ip).read()
  if '.sfilt{' not in t:t=t.replace('</style>',CSS+'</style>',1);open(ip,'w').write(t)
# ---------- round 25: remove automatic evening Night mode (user choice only; Auto follows system)
p=os.path.join(P,'app.js');s=open(p).read()
s=rep(s,"const THEMES=[['auto','Auto (Night 7 PM–6 AM)'],","const THEMES=[['auto','Auto'],")
s=rep(s,"const ev=(()=>{const h=new Date().getHours();return h>=19||h<6})();if(t==='auto'){if(ev)r.dataset.theme='dark';else r.removeAttribute('data-theme')}else r.dataset.theme=t;","if(t==='auto')r.removeAttribute('data-theme');else r.dataset.theme=t;")
s=rep(s,"setTheme(theme);setInterval(()=>{if(theme==='auto')setTheme('auto')},300000);\n","setTheme(theme);\n")
open(p,'w').write(s)
# ---------- round 26: readers-only gate (Firebase allowlist), content from Firestore, owner Readers/Upload pages
p=os.path.join(P,'app.js');s=open(p).read()
s=rep(s,"const SYNCED=[];const SYNCED_LIVE=","const GATED=/(^|\\.)hpaachaman\\.github\\.io$/.test(location.hostname)||localStorage.getItem('hpa.gate')==='1';\nconst SYNCED_LIVE=")
s=rep(s,"const K={seen:'pv.seen',","const SYNCED=GATED?SYNCED_LIVE:[];\nconst K={seen:'pv.seen',")
s=rep(s,"const getJSON=async u=>{","""const SYNC_SRC=location.pathname.includes('/preview/')?'../sync.js':'sync.js';
let CMETA=store.get('pv.cmeta',{});const CPATH=/^(?:\\.\\.\\/)*(issues|sv|books|paravani|pardarshi|granths|faxes)\\//;
const cget=async u=>{const k=u.replace(/^(\\.\\.\\/)+/,'');const key='/c/'+k+'?h='+(CMETA[k]||'');let c=null;try{c=await caches.open('hpa-content')}catch(e){}
  if(c){const r=await c.match(key);if(r)return r.text()}
  if(!window.PSync)await loadSync();const t=await PSync.content(k);if(c)try{await c.put(key,new Response(t))}catch(e){}return t};
const getJSON=async u=>{if(GATED&&CPATH.test(u))return JSON.parse(await cget(u));""")
# fax images via content store
s=rep(s,"f.imgs=(f.imgs||[]).map(p=>'faxes/'+p);","f.imgs=(f.imgs||[]).map(p=>(GATED?'gc:':'')+'faxes/'+p);")
s=rep(s,"if(d.cover)d.cover='faxes/'+d.cover;","if(d.cover)d.cover=(GATED?'gc:':'')+'faxes/'+d.cover;")
# sync loader
s=rep(s,"const loadSync=()=>Promise.reject(new Error('preview'))||","const loadSync=()=>(GATED?null:Promise.reject(new Error('preview')))||")
s=rep(s,"sc.src='sync.js';sc.onerror=","sc.src=SYNC_SRC;sc.onerror=")
# owner links
s=rep(s,"""${isAdmin()?' · <a href="#stats">Stats</a>':''}</div></div>`;""","""${isAdmin()?' · <a href="#stats">Stats</a>'+(GATED?' · <a href="#readers">Readers</a> · <a href="#upload">Upload content</a>':''):''}</div></div>`;""")
s=rep(s,"    if(h==='favs'){await favView();return restore()}","    if(h==='favs'){await favView();return restore()}\n    if(h==='readers'){await readersView();return restore()}\n    if(h==='upload'){uploadView();return restore()}")
# gate + boot
s=rep(s,"addEventListener('hashchange',route2);\nroute2();","""let gateOK=!GATED;
if(GATED){const BL={};const fix=async im=>{const k=im.getAttribute('src').slice(3);im.removeAttribute('src');try{const url=BL[k]||(BL[k]=URL.createObjectURL(await (await fetch(await cget(k))).blob()));im.src=url}catch(e){}};
  new MutationObserver(()=>document.querySelectorAll('img[src^="gc:"]').forEach(fix)).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['src']})}
const gateScreen=html=>{tabbar.hidden=true;app.innerHTML=`<div class="mast"><div class="wrap"><h1>હરિપ્રબોધમ્ આચમન</h1><p>કથાવાર્તાનું મનન ચિંતન <span lang="en">Must</span></p><i></i></div></div><div class="wrap gbox">${html}</div>`};
const ownerEmail=async e=>{try{const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(e.toLowerCase())))].map(b=>b.toString(16).padStart(2,'0')).join('');return h===ADMIN_H}catch(x){return false}};
const waitAuth=want=>new Promise(r=>{const chk=st=>{if(!!st.user===want)r()};chk(PSync.state());PSync.on(chk)});
const signInScreen=()=>{gateScreen(`<h2>Welcome</h2><p>This app is for invited readers. Please sign in with the Google account you were invited with.</p>
  <button class="gbtn" id="gg">Continue with Google</button><p class="hint" id="gerr"></p>
  <details class="gmore"><summary>Or get a sign-in link by email</summary><form id="gl"><input id="gle" type="email" class="field" placeholder="Your email address" autocomplete="email" required><button class="ib pri" type="submit">Send link</button></form></details>`);
  $('gg').onclick=async()=>{$('gerr').textContent='';try{await PSync.google()}catch(e){$('gerr').textContent=e&&e.code==='auth/popup-closed-by-user'?'Sign-in was closed. Please try again.':'Could not sign in: '+(e&&e.code||e)}};
  $('gl').onsubmit=async e=>{e.preventDefault();try{await PSync.sendLink($('gle').value.trim());$('gl').innerHTML='<p class="ok">Check your email and open the link on this device.</p>'}catch(x){$('gerr').textContent='Could not send the link: '+(x&&x.code||x)}};
  return waitAuth(true)};
const blockedScreen=em=>{gateScreen(`<h2>Not on the readers list</h2><p>You are signed in as <b>${esc(em)}</b>. This app is for invited readers only. Ask the admin to add this account, or sign in with the account you were invited with.</p><button class="gbtn" id="gso">Sign out</button>`);
  $('gso').onclick=()=>PSync.signOut().catch(()=>{});return waitAuth(false)};
const gateBoot=async()=>{const ok=store.get('pv.gate',null);
  if(ok&&!navigator.onLine)return;
  gateScreen('<p class="hint">Loading…</p>');
  try{await loadSync()}catch(e){if(ok)return;gateScreen('<p>Connect to the internet to sign in.</p><button class="gbtn" onclick="location.reload()">Try again</button>');return new Promise(()=>{})}
  await PSync.ready;
  if(PSync.isLink(location.href)){try{await PSync.finishLink(location.href)}catch(e){if(String(e&&e.message)==='need-email'){gateScreen('<p>Enter the email address the link was sent to.</p><form id="gle2"><input id="gle3" type="email" class="field" required><button class="ib pri">Continue</button></form>');
      await new Promise(r=>{$('gle2').onsubmit=async ev=>{ev.preventDefault();try{await PSync.finishLink(location.href,$('gle3').value.trim())}catch(x){}r()}})}}
    history.replaceState(null,'',location.pathname)}
  for(;;){const st=PSync.state();if(!st.user){store.set('pv.gate',null);await signInScreen();continue}
    const em=String(st.user.email||'').toLowerCase();let allowed=await ownerEmail(em);
    if(!allowed){gateScreen('<p class="hint">Checking access…</p>');try{allowed=await PSync.isReader(em)}catch(e){if(ok===em)return}}
    if(allowed){store.set('pv.gate',em);try{CMETA=await PSync.meta();store.set('pv.cmeta',CMETA)}catch(e){}tabbar.hidden=false;PSync.on(x=>{if(gateOK&&!x.user)location.reload()});return}
    store.set('pv.gate',null);await blockedScreen(em)}};
addEventListener('hashchange',()=>{if(gateOK)route2()});
(GATED?gateBoot():Promise.resolve()).then(()=>{gateOK=true;route2()});""")
# owner pages
s=rep(s,"const prasangView=async()=>{","""const readersView=async()=>{cur=null;if(!GATED||!isAdmin()){location.hash='library';return}
  app.innerHTML=bar('Readers')+`<div class="wrap"><div class="ihead"><h1>Readers</h1><p>Only these accounts can open the app.</p></div><div id="rl"><p class="hint">Loading…</p></div>
  <h3 class="cap">Add readers</h3><p class="hint">Paste one or more email addresses, one per line. You can paste name and email columns straight from Excel.</p>
  <textarea id="radd" rows="5" class="field" style="height:auto;padding:10px;font-size:15px"></textarea><p><button class="ib pri" id="raddb" style="padding:0 18px">Add</button></p><div class="foot"></div></div>`;
  const draw=async()=>{let L=[];try{L=await PSync.readers()}catch(e){$('rl').innerHTML='<p class="empty">Could not load the list: '+esc(e&&e.code||e)+'</p>';return}L.sort((a,b)=>a.email.localeCompare(b.email));
    $('rl').innerHTML=`<p class="hint">${L.length} reader${L.length===1?'':'s'}</p><div class="issues">${L.map(r=>`<div class="row"><span style="flex:1"><b>${esc(r.name||r.email)}</b>${r.name?`<small>${esc(r.email)}</small>`:''}</span><button class="vb" data-rrm="${esc(r.email)}">Remove</button></div>`).join('')}</div>`};
  app.onclick=async e=>{const b=e.target.closest('[data-rrm]');if(b){if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Tap again to remove';return}await PSync.removeReader(b.dataset.rrm);say('Removed');draw();return}
    if(e.target.id==='raddb'){const lines=$('radd').value.split(/\\n/);let n=0;for(const l of lines){const m=l.match(/[^\\s<>,;]+@[^\\s<>,;]+\\.[a-z]{2,}/i);if(!m)continue;const name=l.replace(m[0],'').replace(/[\\t,;<>]+/g,' ').trim();await PSync.addReader(m[0],name);n++}
      $('radd').value='';say(n?`Added ${n}`:'No email address found');draw()}};
  window.addEventListener('hashchange',()=>{app.onclick=null},{once:true});draw();document.title='Readers · HP Aachaman'};
const uploadView=()=>{cur=null;if(!GATED||!isAdmin()){location.hash='library';return}
  app.innerHTML=bar('Upload content')+`<div class="wrap"><div class="ihead"><h1>Upload content</h1><p>Choose the content files (hpa-content-*.json). Only changed files are uploaded.</p></div>
  <input type="file" id="upf" accept=".json,application/json" multiple class="field" style="padding:10px"><p class="hint" id="upi"></p><div class="foot"></div></div>`;
  $('upf').onchange=async()=>{const fs=[...$('upf').files];const info=$('upi');let up=0,skip=0;let meta={};try{meta=await PSync.meta()}catch(e){}
    for(const f of fs){let obj;try{obj=JSON.parse(await f.text())}catch(e){info.textContent=f.name+' is not a content file';return}const E=Object.entries(obj);let k=0;
      for(const [path,str] of E){k++;const h=[...new Uint8Array(await crypto.subtle.digest('SHA-1',new TextEncoder().encode(str)))].slice(0,8).map(b=>b.toString(16).padStart(2,'0')).join('');
        if(meta[path]===h){skip++;continue}info.textContent=`${f.name}: ${k} of ${E.length} · ${path}`;
        try{await PSync.putContent(path,str,h)}catch(e){info.textContent='Upload stopped at '+path+': '+(e&&e.code||e);await PSync.setMeta(meta);return}meta[path]=h;up++;if(up%25===0)await PSync.setMeta(meta)}}
    await PSync.setMeta(meta);CMETA=meta;store.set('pv.cmeta',meta);info.textContent=`Done · ${up} uploaded, ${skip} unchanged.`};
  document.title='Upload · HP Aachaman'};
const prasangView=async()=>{""")
open(p,'w').write(s)
CSS=""".gbox{padding-top:26px}.gbox h2{font:700 24px/1.3 "Noto Serif",serif;color:var(--deep);margin:0 0 10px}.gbox p{font-size:16px;line-height:1.6}
.gbtn{display:block;width:100%;min-height:54px;border-radius:14px;border:0;background:var(--mast);color:var(--mastInk);font-size:17px;font-weight:700;cursor:pointer;margin:18px 0 8px}
.gmore{margin-top:18px}.gmore summary{cursor:pointer;min-height:44px;display:flex;align-items:center;color:var(--acc)}.gmore form{display:flex;gap:8px;align-items:center}.gmore .field{margin:8px 0}
"""
for ip in [os.path.join(P,'index.html'),'/home/user/art/index.html']:
  t=open(ip).read()
  if '.gbox{' not in t:t=t.replace('</style>',CSS+'</style>',1);open(ip,'w').write(t)
# ---------- round 27: gated (live) build keeps readers' existing data from the old app (patrika.* -> pv.*)
p=os.path.join(P,'app.js');s=open(p).read()
s=rep(s,"const SYNCED=GATED?SYNCED_LIVE:[];\n","const SYNCED=GATED?SYNCED_LIVE:[];\nif(GATED)for(const k of ['hl','hldel','pos','seen','last','tags','hlsort','lastq','nav']){try{const o=localStorage.getItem('patrika.'+k);if(o!=null&&localStorage.getItem('pv.'+k)==null)localStorage.setItem('pv.'+k,o)}catch(e){}}\n")
open(p,'w').write(s)
# ---------- round 28: stats counts in the gated app go through the signed-in Firestore client (rules: write if reader)
p=os.path.join(P,'app.js');s=open(p).read()
s=rep(s,"const hit=(...keys)=>{return;try{","const hit=(...keys)=>{if(GATED){try{if(isAdmin()||!navigator.onLine||!window.PSync||!PSync.state().user||!/hpaachaman\\.github\\.io$/.test(location.hostname))return;const d=new Date(),day=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;PSync.bump(day,keys.map(sk)).catch(()=>{})}catch(e){}return}return;try{")
open(p,'w').write(s)
# ---------- round 29: gated errors say the real reason; admin links always reachable
p=os.path.join(P,'app.js');s=open(p).read()
s=rep(s,"""  }catch(e){console.error(e);app.innerHTML=bar('HP Aachaman')+`<div class="wrap"><p class="empty">${navigator.onLine===false?""","""  }catch(e){console.error(e);const em=String(e&&(e.code||e.message)||e);
    if(GATED&&navigator.onLine!==false){const adm=isAdmin();const why=/missing/.test(em)?(adm?'The content has not been uploaded yet.':'The content is not available yet. Please try again later.'):/permission/.test(em)?'Your account does not have access to this content.':'This page could not open ('+esc(em)+').';
      app.innerHTML=bar('HP Aachaman')+`<div class="wrap"><p class="empty">${why}</p>${adm?'<p><a class="ib pri" style="display:inline-flex;padding:0 16px;text-decoration:none" href="#upload">Upload content</a> <a class="ib" style="display:inline-flex;padding:0 16px;text-decoration:none" href="#readers">Readers</a></p>':''}<p><a href="#sync">Account and sign out</a></p></div>`;return}
    app.innerHTML=bar('HP Aachaman')+`<div class="wrap"><p class="empty">${navigator.onLine===false?""")
open(p,'w').write(s)
# ---------- round 30: two admin accounts (personal + HP Aachaman), matched by SHA-256 hash only
p=os.path.join(P,'app.js');s=open(p).read()
s=rep(s,"const ADMIN_H='fcde43cce3aee50e70067e20eabd0810bd48564d2037ce45f965b5111d97c205';","const ADMIN_H='fcde43cce3aee50e70067e20eabd0810bd48564d2037ce45f965b5111d97c205';const ADMIN_HS=[ADMIN_H,'bc753e7e35b743aad0e3fb4df3049d06d66b08391b00bd1cef853f6231fee258','ec029fe9885b6e50b9bf68d3a4ed0b61bac3b35c0ade54df7d085bb08ebc038e'];")
assert s.count('h===ADMIN_H')==2
s=s.replace('h===ADMIN_H','ADMIN_HS.includes(h)')
open(p,'w').write(s)
# ---------- round 31: upload retries each file (3 tries, token refresh) before stopping
p=os.path.join(P,'app.js');s=open(p).read()
s=rep(s,"try{await PSync.putContent(path,str,h)}catch(e){info.textContent='Upload stopped at '+path+': '+(e&&e.code||e);await PSync.setMeta(meta);return}",
"{let err=null;for(let t=0;t<3;t++){try{await PSync.putContent(path,str,h);err=null;break}catch(e){err=e;try{await PSync.refresh()}catch(x){}await new Promise(r=>setTimeout(r,2500*(t+1)))}}if(err){info.textContent='Upload stopped at '+path+': '+(err&&err.code||err)+'. Run it again; finished files are skipped.';await PSync.setMeta(meta);return}}")
open(p,'w').write(s)

# ---------- round 32: upload failure shows who is signed in + a tiny test write
p=os.path.join(P,'app.js');s=open(p).read()
s=rep(s,"if(err){info.textContent='Upload stopped at '+path+': '+(err&&err.code||err)+'. Run it again; finished files are skipped.';await PSync.setMeta(meta);return}",
"if(err){let w=null,pg='';try{w=PSync.who&&PSync.who()}catch(x){}try{pg=await PSync.ping()}catch(x){pg=x&&x.code||String(x)}info.textContent='Upload stopped at '+path+': '+(err&&err.code||err)+'. Signed in as '+(w?w.email:'nobody')+'. Small test write: '+pg+'. Run it again; finished files are skipped.';try{await PSync.setMeta(meta)}catch(x){}return}")
open(p,'w').write(s)

# ---------- round 33: save reading place at once on leave, toast does not follow to next page, hide empty Paravani sub-folders
p=os.path.join(P,'app.js');s=open(p).read()
s=rep(s,"clearTimeout(posT);posT=setTimeout(()=>{","clearTimeout(posT);posFn=()=>{posFn=null;")
s=rep(s,"  },300);\n};\naddEventListener('scroll',onScroll","  };posT=setTimeout(()=>posFn&&posFn(),300);\n};\nlet posFn=null;const flushPos=()=>{clearTimeout(posT);if(posFn)try{posFn()}catch(e){}};\naddEventListener('pagehide',flushPos);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushPos()});\naddEventListener('scroll',onScroll")
s=rep(s,"const route=async()=>{\n  hideAct();","const route=async()=>{\n  flushPos();if(Date.now()-(say.at||0)>500){clearTimeout(say.t);toast.style.display='none'}\n  hideAct();")
s=rep(s,"const say=(t,ms=2600)=>{toast.textContent=t;","const say=(t,ms=2600)=>{say.at=Date.now();toast.textContent=t;")
s=rep(s,"${x.subs.length?x.subs.map(b=>","${x.subs.filter(hasC).length?x.subs.filter(hasC).map(b=>")
s=rep(s,"const issueView=async(id,opt={})=>{","const hasC=b=>!!((b.items&&b.items.length)||b.book||(b.pdfs&&b.pdfs.length));\nconst issueView=async(id,opt={})=>{")
open(p,'w').write(s)

# ---------- round 34: Paravani page count includes single-pravachan items
p=os.path.join(P,'app.js');s=open(p).read()
s=rep(s,"u+(b.book?b.n||0:(b.pdfs||[]).length),0),0);","u+(b.items?b.items.length:b.book?b.n||0:(b.pdfs||[]).length),0),0);")
open(p,'w').write(s)

# ---------- round 35: book/collection rows show the name only (user 2026-12-13: no "N parts"/counts tag lines)
p=os.path.join(P,'app.js');s=open(p).read()
s=rep(s,"${b.sub?`<small>${esc(b.sub)}</small>`:''}","",2)
s=rep(s,"<small>${b.items?(b.sub?esc(b.sub)+' · ':'')+b.items.length+(b.items.length===1?' pravachan':' pravachans'):b.book?(b.sub?esc(b.sub)+' · ':'')+(b.n||0)+' pravachans':(b.pdfs||[]).length+' PDFs'}</small>","")
s=rep(s,"<small>${p.vato} vato</small>","")
open(p,'w').write(s)

# ---------- round 36: Akshar Vani home tile (user 2026-12-13); Paravani page without the akshar section; odd last tile spans 2 columns
p=os.path.join(P,'app.js');s=open(p).read()
s=rep(s,"const paravaniView=async()=>{cur=null;const d=await loadPV();\n  app.innerHTML=bar('Paravani PDFs')+`<div class=\"wrap\"><div class=\"ihead\"><h1>Paravani PDFs</h1><p>${d.sections.length} sections · ${pvCount(d)} pravachans</p></div>\n  ${d.sections.map(",
"const paravaniView=async(only)=>{cur=null;const d0=await loadPV();const AK=only==='akshar',d={...d0,sections:d0.sections.filter(x=>AK?x.id==='akshar':x.id!=='akshar')},TT=AK?'Akshar Vani':'Paravani PDFs';\n  app.innerHTML=bar(TT)+`<div class=\"wrap\"><div class=\"ihead\"><h1>${TT}</h1>${AK?'':`<p>${d.sections.length} sections · ${pvCount(d)} pravachans</p>`}</div>\n  ${d.sections.map(")
s=rep(s,"x=>`<div class=\"yr\">${esc(x.name)}</div><div class=\"issues\">${x.subs.filter(hasC).length?","x=>(AK?'':`<div class=\"yr\">${esc(x.name)}</div>`)+`<div class=\"issues\">${x.subs.filter(hasC).length?")
s=rep(s,"'<p class=\"empty\">Sub-sections coming soon.</p>'}</div>`).join('')}<div class=\"foot\"></div></div>`;\n  document.title='Paravani PDFs · HP Aachaman'};",
"(AK?'<p class=\"empty\">Pravachans coming soon.</p>':'<p class=\"empty\">Sub-sections coming soon.</p>')}</div>`).join('')}<div class=\"foot\"></div></div>`;\n  document.title=TT+' · HP Aachaman'};")
s=rep(s,"if(h==='paravani'){await paravaniView();return restore()}","if(h==='paravani'){await paravaniView();return restore()}\n    if(h==='akshar'){await paravaniView('akshar');return restore()}")
s=rep(s,"<span style=\"flex:1\"><b>Pardarshi Paravani</b></span><span class=\"arr\" aria-hidden=\"true\">→</span></a>`:''}",
"<span style=\"flex:1\"><b>Pardarshi Paravani</b></span><span class=\"arr\" aria-hidden=\"true\">→</span></a>`:''}\n    ${pvx&&pvx.sections.some(x=>x.id==='akshar')?`<a class=\"sec\" href=\"#akshar\"><span class=\"cover ti pvc\" aria-hidden=\"true\">${tsvg('paravani')}</span><span style=\"flex:1\"><b>Akshar Vani</b></span><span class=\"arr\" aria-hidden=\"true\">→</span></a>`:''}")
open(p,'w').write(s)
p=os.path.join(P,'index.html');s=open(p).read()
s=rep(s,".secs.two{grid-template-columns:1fr 1fr;gap:10px}",".secs.two{grid-template-columns:1fr 1fr;gap:10px}\n.secs.two .sec:last-child:nth-child(odd){grid-column:1/-1}")
open(p,'w').write(s)

# ---------- round 37: Akshar Vani items: crumbs, Continue label, tile resume
p=os.path.join(P,'app.js');s=open(p).read()
s=rep(s,"['Paravani PDFs','paravani'],[x.name,'']","...(x.id==='akshar'?[['Akshar Vani','akshar']]:[['Paravani PDFs','paravani'],[x.name,'']])",4)
s=rep(s,"paravani:'Paravani PDFs',pardarshi:'Pardarshi Paravani',granths:'Granths'};","paravani:'Paravani PDFs',akshar:'Akshar Vani',pardarshi:'Pardarshi Paravani',granths:'Granths'};\nconst inAK=id=>!!(pvIdx&&pvIdx.sections.some(x=>x.id==='akshar'&&x.subs.some(u=>(u.items||[]).some(i=>i.id===id))));")
s=rep(s,"/^bk-g-/.test(id)?'granths':/^bk-/.test(id)?'paravani':'patrika'}","/^bk-g-/.test(id)?'granths':inAK(id)?'akshar':/^bk-/.test(id)?'paravani':'patrika'}")
s=rep(s,"`<a class=\"sec\" href=\"#akshar\">","`<a class=\"sec\" data-sec=\"akshar\" href=\"#akshar\">")
open(p,'w').write(s)

# ---------- round 38: section tiles always open their list (user 2026-12-13); Continue card still resumes
p=os.path.join(P,'app.js');s=open(p).read()
s=rep(s,"const a=e.target.closest('a.sec[data-sec]');if(!a)return;const it=store.get('pv.lastsec',{})[a.dataset.sec];","const a=e.target.closest('a.sec[data-resume]');if(!a)return;const it=store.get('pv.lastsec',{})[a.dataset.sec];")
open(p,'w').write(s)

# ---------- round 39: owner-only Manage page (#manage): readers/upload/stats links, add pravachans from .txt, add fax, content tree with remove, backup
p=os.path.join(P,'app.js');s=open(p).read()
s=rep(s,"const prasangView=async()=>{",open('/tmp/mg/manage.js').read()+"const prasangView=async()=>{")
s=rep(s,"    if(h==='readers'){await readersView();return restore()}","    if(h==='readers'){await readersView();return restore()}\n    if(h==='manage'){await manageView();return restore()}")
s=rep(s,"(GATED?' · <a href=\"#readers\">Readers</a> · <a href=\"#upload\">Upload content</a>':'')","(GATED?' · <a href=\"#manage\"><b>Manage</b></a>':'')")
open(p,'w').write(s)
p=os.path.join(P,'index.html');s=open(p).read()
s=rep(s,".secs.two{grid-template-columns:1fr 1fr;gap:10px}",".secs.two{grid-template-columns:1fr 1fr;gap:10px}\n.mg .mgl{display:block;margin:10px 0;font-size:14px;color:var(--mute,#666)}.mg .mgl .field{display:block;width:100%;margin-top:4px;color:var(--ink,inherit)}.mg .mgpre{white-space:pre-wrap;font-size:13px;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px}.mg .mgsub{margin-left:12px}.mg .tdet{margin:8px 0}.mg .mgl[hidden]{display:none}")
open(p,'w').write(s)

# ---------- round 40: new Manage area (desktop layout, sections, add pravachans/books/issues from PDF via Gemini, faxes, readers)
p=os.path.join(P,'app.js');s=open(p).read()
_i=s.index('/* ---------- Manage (owner only, gated app) ---------- */');_j=s.index('const prasangView=async()=>{')
s=s[:_i]+open('/tmp/mg2/manage2.js').read()+'\n'+s[_j:]
s=rep(s,"    if(h==='manage'){await manageView();return restore()}","    if(h==='manage'||h.startsWith('manage/')){await manageView(h);return restore()}")
open(p,'w').write(s)
p=os.path.join(P,'index.html');s=open(p).read()
s=rep(s,".secs.two{grid-template-columns:1fr 1fr;gap:10px}",".secs.two{grid-template-columns:1fr 1fr;gap:10px}\n"+open('/tmp/mg2/mg.css').read())
open(p,'w').write(s)
