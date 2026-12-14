# round 43: Swamini Vato word meanings (tap card) + SV Index page
import os
p=os.path.join(sys.argv[1],'preview','app.js');s=open(p).read()
def rep(a,b,cnt=1):
  global s;n=s.count(a);assert n==cnt,(a[:70],n);s=s.replace(a,b)
# 1. blockHTML: wrap meaning spans
rep("""const blockHTML=(b,bid)=>{
  const x=esc(b.x)""","""const gwHTML=(b,bid)=>{let o='',pos=0;(b.f||[]).forEach((f,i)=>{if(f[0]<pos)return;o+=esc(b.x.slice(pos,f[0]))+`<span class="gw" role="button" tabindex="0" data-gw="${bid}|${i}">${esc(b.x.slice(f[0],f[1]))}</span>`;pos=f[1]});return o+esc(b.x.slice(pos))};
const xrHTML=(b,bid)=>b.xr&&b.xr.length?`<span class="gxr">See also: ${b.xr.map((r,i)=>`<button type="button" class="gw" data-gx="${bid}|${i}">${esc(SVI?gxName(r):'…')}</button>`).join(' · ')}</span>`:'';
const blockHTML=(b,bid)=>{
  if(b.f&&b.f.length&&cur&&isSV(cur)&&!isND(cur)){const x=gwHTML(b,bid)+(b.xr?xrHTML(b,bid):'');const cls=b.k==='v'?'v':'';return b.n?`<p class="vat" data-b="${bid}" id="v${b.n}">${x}</p>`:`<p${cls?` class="${cls}"`:''} data-b="${bid}">${x}</p>`}
  if(b.xr&&cur&&isSV(cur)&&!isND(cur)&&b.n)return `<p class="vat" data-b="${bid}" id="v${b.n}">${esc(b.x)}${xrHTML(b,bid)}</p>`;
  const x=esc(b.x)""")
# 2. index data + card + index view
rep("let svIdx=null;const loadSV=async()=>svIdx||(svIdx=await getJSON('sv/index.json'));","""let svIdx=null;const loadSV=async()=>svIdx||(svIdx=await getJSON('sv/index.json'));
let SVI=null;const loadSVI=async()=>SVI||(SVI=await getJSON('sv/idx.json'));
const GXK={y:['yogi','યોગીવાણી'],pe:['people','વ્યક્તિ'],pr:['prasang','પ્રસંગ'],l:['lists','યાદી']};
const gxName=r=>{const L=SVI&&SVI[GXK[r[0]][0]];const e=L&&L[r[1]];return e?(e.w||''):''};
const GD2='૦૧૨૩૪૫૬૭૮૯',guN=n=>String(n).replace(/\\d/g,d=>GD2[d]);
const vref=r=>`<a class="vl" href="#issue-sv-${String(r[0]).padStart(2,'0')}--v${r[1]}">${guN(r[0])}/${guN(r[1])}</a>`;
const vrefs=(rs,max=60)=>rs.slice(0,max).map(vref).join(' ')+(rs.length>max?` <small>+${rs.length-max}</small>`:'');
const gCardPart=it=>{if(it[0]==='n')return `<div class="gpart"><div class="glab">Meaning</div><p class="gu">${esc(it[2])}</p></div>`;
  const e=SVI&&SVI[GXK[it[0]][0]]&&SVI[GXK[it[0]][0]][it[1]];if(!e)return '';
  if(it[0]==='y')return `<div class="gpart"><div class="glab gu">યોગીવાણી · ${esc(e.w)}</div>${e.items.map(x=>`<p class="gu">${esc(x.t)}</p><small>${esc(x.src)}</small>`).join('')}</div>`;
  if(it[0]==='pe')return `<div class="gpart"><div class="glab">Person</div><p class="gu"><b>${esc(e.w)}</b>${e.d?' · '+esc(e.d):''}</p><small>In vato: ${vrefs(e.r,24)}</small></div>`;
  if(it[0]==='pr')return `<div class="gpart"><div class="glab">Prasang</div><p class="gu"><b>${esc(e.w)}</b></p><p class="gu">${esc(e.t)}</p><small>In vato: ${vrefs(e.r,24)}</small></div>`;
  if(it[0]==='l')return `<div class="gpart"><div class="glab gu">${esc(e.w)}</div><p class="gu">${esc(e.t)}</p>${e.r.length?`<small>In vato: ${vrefs(e.r,24)}</small>`:''}</div>`;return ''};
const gCard=async(items,word)=>{try{await loadSVI()}catch(e){}const head=(items.find(i=>i[0]==='n')||[])[1]||word;
  openSheet(`<div class="gcard"><div class="ghead"><h3 class="gu">${esc(head)}</h3><button class="ib" data-x="close" aria-label="Close">✕</button></div>${items.map(gCardPart).join('')}<a class="glink" href="#sv-index">Open the Swamini Vato index →</a></div>`)};
const SVTABS=[['shabd','Shabdarth'],['people','People'],['prasang','Prasangs'],['topics','Topics'],['swami','Swami about himself'],['yogi','Yogi Vani'],['lists','Lists']];
let SVQ='';
const svIndexView=async(tab)=>{cur=null;tab=SVTABS.some(t=>t[0]===tab)?tab:'shabd';let d;try{d=await loadSVI()}catch(e){app.innerHTML=bar('Swamini Vato · Index')+'<div class="wrap"><p>The index has not been uploaded yet.</p></div>';return}
  app.innerHTML=bar('Swamini Vato · Index')+`<div class="wrap"><div class="ihead"><h1>Index</h1><p class="gu">સ્વામીની વાતો</p></div>
  <div class="gtabs">${SVTABS.map(t=>`<a class="gtab${t[0]===tab?' on':''}" href="#sv-index/${t[0]}">${t[1]}</a>`).join('')}</div>
  <label class="gsearch">Search<input id="gq" class="gu" value="${esc(SVQ)}" autocomplete="off"></label><div id="glist"></div><div class="foot"></div></div>`;
  document.title='Swamini Vato index · HP Aachaman';
  const draw=()=>{const q=SVQ.replace(/\\s+/g,'');const m=t=>!q||String(t).replace(/\\s+/g,'').includes(q);let L=[],html='';
    if(tab==='swami'){html=d.swami.map(g=>{const it=g.items.filter(x=>m(g.h+x.t));return it.length?`<h3 class="gh gu">${esc(g.h)}</h3>${it.map(x=>`<div class="gi"><p class="gu">${esc(x.t)}</p>${vrefs(x.r)}</div>`).join('')}`:''}).join('')}
    else if(tab==='yogi'){html=d.yogi.filter(y=>m(y.w+y.items.map(x=>x.t).join(''))).map(y=>`<div class="gi"><b class="gu">${esc(y.w)}</b>${y.items.map(x=>`<p class="gu">${esc(x.t)}</p><small>${esc(x.src)} · ${vrefs(x.r)}</small>`).join('')}</div>`).join('')}
    else{L=d[tab].filter(e=>e.g?!q:m((e.w||'')+(e.m||'')+(e.d||'')+(tab==='prasang'||tab==='lists'?'':'')));
      const lim=+(app.dataset.glim||150);html=L.slice(0,lim).map(e=>e.g?`<h3 class="gh gu">${esc(e.g)}</h3>`:`<div class="gi"><b class="gu">${esc(e.w)}</b>${e.m?`<span class="gu"> – ${esc(e.m)}</span>`:''}${e.d?`<span class="gu"> (${esc(e.d)})</span>`:''}${e.t?`<p class="gu">${esc(e.t)}</p>`:''}${e.r&&e.r.length?`<div class="grefs">${vrefs(e.r)}</div>`:''}</div>`).join('')+(L.length>lim?`<button class="vb gmore2" data-gmore="1">Show more (${L.length-lim})</button>`:'')}
    $('glist').innerHTML=html||'<p class="hint">Nothing found.</p>'};
  app.dataset.glim=150;draw();$('gq').addEventListener('input',e=>{SVQ=e.target.value;app.dataset.glim=150;draw()});
  $('glist').addEventListener('click',e=>{if(e.target.closest('[data-gmore]')){app.dataset.glim=+app.dataset.glim+300;draw()}})};""")
# 3. click handler for words
rep("app.addEventListener('click',e=>{{const fb","""app.addEventListener('click',e=>{{const gw=e.target.closest('[data-gw],[data-gx]');if(gw&&cur){const sel=getSelection();if(sel&&String(sel).trim().length>1)return;const [bid,i]=(gw.dataset.gw||gw.dataset.gx).split('|');const [aid,bi]=bid.split('-');const a=cur.articles.find(x=>x.id===aid);const b=a&&a.blocks[+bi];if(b){e.preventDefault();e.stopPropagation();if(gw.dataset.gw)gCard(b.f[+i][2],gw.textContent);else gCard([b.xr[+i]],gw.textContent)}return}}{const fb""")
# 4. route + SV list button
rep("    if(h==='sv'){await svView();return restore()}","    if(h==='sv'){await svView();return restore()}\n    if(h==='sv-index'||h.startsWith('sv-index/')){await svIndexView(h.split('/')[1]);return restore()}")
rep("""<div class="ihead"><h1 class="gu">સ્વામીની વાતો</h1><p>Talks of Gunatitanand Swami · ${ps.length} Prakarans</p></div>""","""<div class="ihead"><h1 class="gu">સ્વામીની વાતો</h1><p>Talks of Gunatitanand Swami · ${ps.length} Prakarans</p></div>${ix.idx?`<a class="row gidx" href="#sv-index"><span class="cover svc" aria-hidden="true"></span><span style="flex:1"><b>Index</b><small>Shabdarth · People · Prasangs · Topics</small></span><span class="arr" aria-hidden="true">→</span></a>`:''}""")
open(p,'w').write(s)
q=os.path.join(sys.argv[1],'preview','index.html');h=open(q).read()
css='''button.gw{all:unset;cursor:pointer}.gw{cursor:pointer;text-decoration:underline;-webkit-text-decoration:underline;text-decoration-style:dotted;-webkit-text-decoration-style:dotted;text-decoration-color:var(--deep);-webkit-text-decoration-color:var(--deep);text-decoration-thickness:2px;text-underline-offset:5px;-webkit-tap-highlight-color:transparent}.gw:focus-visible{outline:2px solid var(--deep);outline-offset:2px}.gw:focus-visible{outline:2px solid var(--deep);border-radius:4px}
.gxr{display:block;margin-top:10px;font-size:15px;color:var(--mute)}
.gcard{display:flex;flex-direction:column;gap:12px}.ghead{display:flex;gap:10px;align-items:flex-start}.ghead h3{flex:1;margin:0;font-size:24px;color:var(--deep)}
.gpart{border-top:1px solid var(--line);padding-top:10px}.gpart:first-of-type{border-top:0;padding-top:0}.gpart p{margin:4px 0;font-size:18px;line-height:1.65}.gpart small{color:var(--mute);font-size:14px}
.glab{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--mute)}.glink{font-weight:600;font-size:15px}
.vl{color:var(--deep);font-weight:600;margin-right:6px;white-space:nowrap}
.gtabs{display:flex;gap:8px;overflow-x:auto;padding:4px 0 12px}.gtab{flex:none;min-height:40px;display:inline-flex;align-items:center;padding:0 14px;border-radius:99px;border:1px solid var(--line);background:var(--card);color:var(--ink);text-decoration:none;font-weight:600;font-size:14px}.gtab.on{background:var(--mast);color:#fff;border-color:var(--mast)}
.gsearch{display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:600;margin-bottom:8px}.gsearch input{font:inherit;font-size:17px;min-height:44px;padding:0 12px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink)}
.gi{padding:12px 0;border-bottom:1px solid var(--line)}.gi p{margin:6px 0 4px;line-height:1.6}.gi b{font-size:18px}.grefs{margin-top:4px;font-size:14px}.gh{margin:18px 0 4px;color:var(--deep)}.gmore2{margin:14px 0}
'''
k=h.index('</style>');h=h[:k]+css+h[k:];open(q,'w').write(h)
print('r43 ok')
# Nididhyaas quote footer: Gunatitanand Swami + SV prakaran/vat ref (from the ref line after the vat)
s=open(p).read()
def rep2(a,b):
  global s;assert s.count(a)==1,a[:60];s=s.replace(a,b)
rep2("return (isVB(is)?(is.theme||is.name):isND(is)?'નિદિધ્યાસ વાતો'","if(isND(is)&&!isVB(is)&&v){const bl=is.articles[0].blocks;const k=bl.findIndex(x=>x.n===v);for(let j=k+1;j<bl.length&&j<k+4&&!bl[j].n;j++){const m=(bl[j].x||'').match(/સ્વામીની વાતો\\s*·\\s*પ્રકરણ\\s*(\\d+)\\s*·\\s*વાત\\s*(\\d+)/);if(m)return 'સ્વામીની વાતો · પ્રકરણ '+m[1]+' · વાત '+m[2]}}return (isVB(is)?(is.theme||is.name):isND(is)?'નિદિધ્યાસ વાતો'")
rep2("if(cur&&isVB(cur))return cur.by||'';","if(cur&&isVB(cur))return cur.by||'';if(cur&&isND(cur))return 'શ્રી ગુણાતીતાનંદ સ્વામી';")
open(p,'w').write(s);print('r43b ok')
s=open(p).read()
rep2("const is=await loadIssue(id);const ex=await loadExtras();cur=is;","const is=await loadIssue(id);if(isSV(is)&&!isND(is))try{await loadSVI()}catch(e){}const ex=await loadExtras();cur=is;")
open(p,'w').write(s);print('r43c ok')

s=open(p).read()
rep2("app.addEventListener('click',e=>{{const gw=","document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.classList&&e.target.classList.contains('gw')&&e.target.tagName==='SPAN'){e.preventDefault();e.target.click()}});app.addEventListener('click',e=>{{const gw=")
open(p,'w').write(s);print('r43d ok')
