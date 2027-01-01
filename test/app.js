{
'use strict';
const $=id=>document.getElementById(id);
const WD={on:false,two:false};const app=$('app'),act=$('act'),sheet=$('sheet'),panel=$('panel'),toast=$('toast');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let syncIn=false; // true while a sync writes its own result here: that is not a change by the reader, so it must not start another sync
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}if(window.PSync&&!syncIn&&SYNCED.includes(k))window.PSync.touch()}};
const GATED=/(^|\.)hpaachaman\.github\.io$/.test(location.hostname)||localStorage.getItem('hpa.gate')==='1';let GEN=GATED&&store.get('pv.gen',false);let HIDE=new Set(GATED?(store.get('pv.hide',[])||[]):[]);const hidH=h=>{h=String(h||'');for(const x of HIDE)if(h.includes('bk-pv-'+x+'-'))return true;return false};
const SYNCED_LIVE=['pv.hl','pv.tags','pv.pos','pv.seen','pv.last','pv.hldel','pv.likes','pv.likedel','pv.favs','pv.favdel','pv.recent','pv.recdel'];
const SYNCED=GATED?SYNCED_LIVE:[];
if(GATED)for(const k of ['hl','hldel','pos','seen','last','tags','hlsort','lastq','nav']){try{const o=localStorage.getItem('patrika.'+k);if(o!=null&&localStorage.getItem('pv.'+k)==null)localStorage.setItem('pv.'+k,o)}catch(e){}}
const K={seen:'pv.seen',theme:'patrika.theme',fs:'patrika.fs',pos:'pv.pos',last:'pv.last',hl:'pv.hl',tags:'pv.tags'};
const say=(t,act,fn)=>{say.at=Date.now();toast.textContent=t;toast.classList.toggle('low',!!fn);if(fn){const b=document.createElement('button');b.textContent=act;b.onclick=()=>{toast.style.display='none';fn()};toast.append(b)}toast.style.display='block';clearTimeout(say.t);say.t=setTimeout(()=>toast.style.display='none',fn?6000:typeof act==='number'?act:2600)};

/* ---------- font size ---------- */
let fs=store.get(K.fs,19);
const setFs=v=>{fs=Math.max(14,Math.min(30,v));document.documentElement.style.setProperty('--fs',fs+'px');store.set(K.fs,fs)};
setFs(fs);
const LSP=[['Close',1.5,4],['Normal',1.8,6],['Wide',2.1,8],['Extra wide',2.4,10]];let lsp=store.get('patrika.lsp',1.8);
const setLsp=v=>{lsp=LSP.some(o=>o[1]===v)?v:1.8;document.documentElement.style.setProperty('--lh',lsp);store.set('patrika.lsp',lsp)};setLsp(lsp);
const THEMES=[['auto','Auto'],['light','Light'],['sepia','Sepia'],['dark','Night']];
/* colour scheme, beside the theme: name, main colour, second colour, main colour at night. The colours themselves are in index.html ([data-colour]) */
const COLOURS=[['maroon','Maroon','#8a1538','#e8b450','#3d0f1d'],['kesar','Kesar','#a33f05','#ffd88a','#5a2405'],['jamun','Jamun','#5a2a6b','#eebb8d','#351a40']];
let colour=store.get('patrika.colour','maroon');if(!COLOURS.some(c=>c[0]===colour))colour='maroon';
let theme=store.get(K.theme,'auto');
const setTheme=t=>{theme=t;const r=document.documentElement;if(t==='auto')r.removeAttribute('data-theme');else r.dataset.theme=t;store.set(K.theme,t);
  const m=document.querySelector('meta[name=theme-color]');if(m){const c=COLOURS.find(c=>c[0]===colour);m.content=t==='dark'?c[4]:t==='sepia'&&colour==='maroon'?'#7a2e1f':c[2]}};
const setColour=c=>{colour=c;const r=document.documentElement;if(c==='maroon')r.removeAttribute('data-colour');else r.dataset.colour=c;store.set('patrika.colour',c);setTheme(theme)};
setColour(colour);

/* ---------- data ---------- */
let lib=null;const cache={};
const SYNC_SRC=location.pathname.includes('/preview/')?'../sync.js':'sync.js';
let CMETA=store.get('pv.cmeta',{});const CPATH=/^(?:\.\.\/)*(issues|sv|books|paravani|pardarshi|granths|faxes|students|jaga|purva|sevan|sarva|home)\//;
/* Saved copies on this device: one per file, kept under its hash. If the newer text can't be fetched quickly, readers get the saved copy (SERVED);
   Manage and Fix always wait for the newest, so nothing old is ever written back. */
const SERVED=new Set();let STRICT=0;const ckey=(k,h)=>'/c/'+k+'?h='+(h||'');
const cprune=async(c,k,key)=>{const keep=new URL(key,location.href).href;for(const q of await c.keys(ckey(k),{ignoreSearch:true}))if(q.url!==keep)await c.delete(q)};
const cget=async u=>{const k=u.replace(/^(\.\.\/)+/,'');const key=ckey(k,CMETA[k]);let c=null;try{c=await caches.open('hpa-content')}catch(e){}
  if(c){const r=await c.match(key);if(r)return r.text()}
  const old=c&&!STRICT&&!document.body.classList.contains('mgmode')?await c.match(ckey(k),{ignoreSearch:true}):null;
  const net=(async()=>{if(!window.PSync)await loadSync();await PSync.ready;const t=await PSync.content(k);if(c)try{await c.put(key,new Response(t));await cprune(c,k,key)}catch(e){}return t})();
  // a list that isn't known to exist: don't hold the page for it on a slow line
  if(!old)return !STRICT&&!CMETA[k]&&/^home\/|\/index\.json$/.test(k)&&Object.keys(CMETA).length?Promise.race([net,new Promise((_,j)=>setTimeout(()=>j(new Error('missing '+k)),800))]):net;
  const r=await Promise.race([net.then(t=>({t}),e=>({e})),new Promise(z=>setTimeout(()=>z({}),navigator.onLine===false?50:2500))]);
  if(r.t!=null)return r.t;if(r.e&&/permission|missing/.test(String(r.e.code||r.e.message)))throw r.e;
  SERVED.add(k);net.then(()=>{if(SERVED.has(k)&&!document.body.classList.contains('mgmode'))mgReset()},()=>{});return old.text()};
const getJSON=async u=>{if(GATED&&CPATH.test(u))return JSON.parse(await cget(u));const r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw new Error(u+' '+r.status);return r.json()};
const loadLib=async(force)=>{if(force||!lib){lib=await getJSON('../issues/index.json');
  let seen=store.get(K.seen,null);
  if(!seen||!seen.length){seen=lib.slice(1).map(x=>x.id);store.set(K.seen,seen)} // first visit: only the newest issue counts as new
}return lib};
let extras=null;
const loadExtras=async()=>{if(!extras){try{extras=await getJSON('../issues/extras.json')}catch(e){extras={thoughts:[],prasangs:[]}}}return extras};
const plain=x=>String(x||'').replace(/\{\{pg:\d+\}\}/g,'').replace(/\[\?(.+?)\?\]/g,'$1');
const swamiOf=a=>{const l=(a.subs||[]).find(x=>/^\s*આશિષ\s*:/.test(x))||(a.subs||[]).find(x=>/આશિષ/.test(x));return l?l.replace(/^\s*આશિષ\s*:\s*/,''):(a.subs||[]).slice(-1)[0]||''};
const articleOf=(is,b)=>is.articles.find(a=>a.id===String(b).split('-')[0]);
const todayIndex=n=>{const d=new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)%n};
const isNew=id=>{const s=store.get(K.seen,[]);return !s.includes(id)};
/* ---------- anonymous usage counts (no reader identity): daily totals in Firestore stats/YYYY-MM-DD ---------- */
const ADMIN_H='fcde43cce3aee50e70067e20eabd0810bd48564d2037ce45f965b5111d97c205';const ADMIN_HS=[ADMIN_H,'bc753e7e35b743aad0e3fb4df3049d06d66b08391b00bd1cef853f6231fee258','ec029fe9885b6e50b9bf68d3a4ed0b61bac3b35c0ade54df7d085bb08ebc038e','5a496c51b3cf0d0a9704dd832b6e013288e184abc199eefe3bfaff34d19d6e9e'];
const isAdmin=()=>localStorage.getItem('patrika.admin')==='1';const isFixer=()=>!isAdmin()&&localStorage.getItem('patrika.fx')==='1';
const TOD_NO=['5a496c51b3cf0d0a9704dd832b6e013288e184abc199eefe3bfaff34d19d6e9e'];const isTodAdmin=()=>isAdmin()&&localStorage.getItem('patrika.tod')==='1';
const sk=x=>String(x).replace(/[^A-Za-z0-9]/g,'_').slice(0,80);
const hit=(...keys)=>{if(GATED){try{if(isAdmin()||!navigator.onLine||!/hpaachaman\.github\.io$/.test(location.hostname))return;const d=new Date(),day=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;loadSync().then(()=>PSync.ready).then(()=>{if(PSync.state().user&&!isAdmin())return PSync.bump(day,keys.map(sk))}).catch(()=>{})}catch(e){}return}return;try{if(isAdmin()||!navigator.onLine||location.hostname!=='hpaachaman.github.io')return;
  const d=new Date(),day=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const doc=`projects/hp-aachaman/databases/(default)/documents/stats/${day}`;
  fetch('https://firestore.googleapis.com/v1/projects/hp-aachaman/databases/(default)/documents:commit?key=AIzaSyD9dT6crjG2ag5M90BVTbemQ-IakDJlZqA',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},
    body:JSON.stringify({writes:[{transform:{document:doc,fieldTransforms:keys.map(k=>({fieldPath:sk(k),increment:{integerValue:'1'}}))}}]})}).catch(()=>{})}catch(e){}};
const hitOnce=(tag,...keys)=>{try{const s=JSON.parse(sessionStorage.getItem('patrika.hits')||'[]');if(s.includes(tag))return;s.push(tag);sessionStorage.setItem('patrika.hits',JSON.stringify(s))}catch(e){}hit(...keys)};
const markSeen=id=>{if(isSV(id))return;const s=store.get(K.seen,[]);if(!s.includes(id)){s.push(id);store.set(K.seen,s)}};
const pct=id=>{const p=store.get(K.pos,{})[id];return p&&p.pc||0};
/* library shows 100% for an issue read to the end once, even while re-reading */
const libPct=id=>{const p=store.get(K.pos,{})[id];return p?(p.done||p.pc>=97?100:p.pc||0):0};
const isSV=x=>/^sv-\d{2}$/.test(typeof x==='string'?x:x&&x.id);
const isBK=x=>/^bk-/.test(typeof x==='string'?x:x&&x.id);const BKN={},BKBY={};
const packOf=id=>{let m=id.match(/^bk-pp-(\d\d)-\d{3}$/);if(m)return 'pk-pp-'+m[1];if(/^bk-gs-\d\d$/.test(id))return 'pk-gs';m=id.match(/^bk-pv-(.+?)-\d{2,3}$/);return m?'pk-pv-'+m[1]:null};const PK={};
const loadIssue=async id=>cache[id]||(cache[id]=await (packOf(id)?(PK[packOf(id)]||(PK[packOf(id)]=getJSON('books/'+packOf(id)+'.json'))).then(k=>{const d=k[id];if(!d)throw new Error('missing '+id);return d}):getJSON((isSV(id)?'sv/':isBK(id)?'books/':'../issues/')+encodeURIComponent(id)+'.json')).then(d=>{if(isVB(id))BKN[id]=d.name;if(isBK(id)){BKN[id]=d.name;if(d.by)BKBY[id]=d.by}return d}));
/* ---------- Swamini Vato ---------- */
let svIdx=null;const loadSV=async()=>svIdx||(svIdx=await getJSON('sv/index.json'));
let SVI=null;const loadSVI=async()=>SVI||(SVI=await getJSON('sv/idx.json'));
const GXK={y:['yogi','યોગીવાણી'],pe:['people','વ્યક્તિ'],pr:['prasang','પ્રસંગ'],l:['lists','યાદી']};
const gxName=r=>{const L=SVI&&SVI[GXK[r[0]][0]];const e=L&&L[r[1]];return e?(e.w||''):''};
const GD2='૦૧૨૩૪૫૬૭૮૯',guN=n=>String(n).replace(/\d/g,d=>GD2[d]);
const vref=r=>`<a class="vl" href="#issue-sv-${String(r[0]).padStart(2,'0')}--v${r[1]}">${guN(r[0])}/${guN(r[1])}</a>`;
const vrefs=(rs,max=60)=>rs.slice(0,max).map(vref).join(' ')+(rs.length>max?` <small>+${rs.length-max}</small>`:'');
const gCardPart=it=>{if(it[0]==='fn')return `<div class="gpart"><div class="glab">Note in the book</div>${String(it[1]).split('\n').map(p=>`<p class="gu">${esc(p)}</p>`).join('')}</div>`;if(it[0]==='n')return `<div class="gpart"><div class="glab">Meaning</div><p class="gu">${esc(it[2])}</p></div>`;
  const e=SVI&&SVI[GXK[it[0]][0]]&&SVI[GXK[it[0]][0]][it[1]];if(!e)return '';
  if(it[0]==='y')return `<div class="gpart"><div class="glab gu">યોગીવાણી · ${esc(e.w)}</div>${e.items.map(x=>`<p class="gu">${esc(x.t)}</p><small>${esc(x.src)}</small>`).join('')}</div>`;
  if(it[0]==='pe')return `<div class="gpart"><div class="glab">Person</div><p class="gu"><b>${esc(e.w)}</b>${e.d?' · '+esc(e.d):''}</p><small>In vato: ${vrefs(e.r,24)}</small></div>`;
  if(it[0]==='pr')return `<div class="gpart"><div class="glab">Prasang</div><p class="gu"><b>${esc(e.w)}</b></p><p class="gu">${esc(e.t)}</p><small>In vato: ${vrefs(e.r,24)}</small></div>`;
  if(it[0]==='l')return `<div class="gpart"><div class="glab gu">${esc(e.w)}</div><p class="gu">${esc(e.t)}</p>${e.r.length?`<small>In vato: ${vrefs(e.r,24)}</small>`:''}</div>`;return ''};
const gCard=async(items,word)=>{const jb=!!(cur&&(isJB(cur)||isGB(cur)));if(!jb)try{await loadSVI()}catch(e){}const head=(items.find(i=>i[0]==='n')||[])[1]||word;
  openSheet(`<div class="gcard"><div class="ghead"><h3 class="gu">${esc(head)}</h3><button class="ib" data-x="close" aria-label="Close">✕</button></div>${items.map(gCardPart).join('')}${jb?'':'<a class="glink" href="#sv-index">Open the Swamini Vato index →</a>'}</div>`)};
const SVTABS=[['shabd','Shabdarth'],['people','People'],['prasang','Prasangs'],['topics','Topics'],['swami','Swami about himself'],['yogi','Yogi Vani'],['lists','Lists']];
let SVQ='';
const svIndexView=async(tab)=>{cur=null;tab=SVTABS.some(t=>t[0]===tab)?tab:'shabd';let d;try{d=await loadSVI()}catch(e){app.innerHTML=bar('Swamini Vato · Index')+'<div class="wrap"><p>The index has not been uploaded yet.</p></div>';return}
  app.innerHTML=bar('Swamini Vato · Index')+`<div class="wrap"><div class="ihead"><h1>Index</h1><p class="gu">સ્વામીની વાતો</p></div>
  <div class="gtabs">${SVTABS.map(t=>`<a class="gtab${t[0]===tab?' on':''}" href="#sv-index/${t[0]}">${t[1]}</a>`).join('')}</div>
  <label class="gsearch">Search<input id="gq" class="gu" value="${esc(SVQ)}" autocomplete="off"></label><div id="glist"></div><div class="foot"></div></div>`;
  document.title='Swamini Vato index · HP Aachaman';
  const draw=()=>{const q=SVQ.replace(/\s+/g,'');const m=t=>!q||String(t).replace(/\s+/g,'').includes(q);let L=[],html='';
    if(tab==='swami'){html=d.swami.map(g=>{const it=g.items.filter(x=>m(g.h+x.t));return it.length?`<h3 class="gh gu">${esc(g.h)}</h3>${it.map(x=>`<div class="gi"><p class="gu">${esc(x.t)}</p>${vrefs(x.r)}</div>`).join('')}`:''}).join('')}
    else if(tab==='yogi'){html=d.yogi.filter(y=>m(y.w+y.items.map(x=>x.t).join(''))).map(y=>`<div class="gi"><b class="gu">${esc(y.w)}</b>${y.items.map(x=>`<p class="gu">${esc(x.t)}</p><small>${esc(x.src)} · ${vrefs(x.r)}</small>`).join('')}</div>`).join('')}
    else{L=d[tab].filter(e=>e.g?!q:m((e.w||'')+(e.m||'')+(e.d||'')+(tab==='prasang'||tab==='lists'?'':'')));
      const lim=+(app.dataset.glim||150);html=L.slice(0,lim).map(e=>e.g?`<h3 class="gh gu">${esc(e.g)}</h3>`:`<div class="gi"><b class="gu">${esc(e.w)}</b>${e.m?`<span class="gu"> – ${esc(e.m)}</span>`:''}${e.d?`<span class="gu"> (${esc(e.d)})</span>`:''}${e.t?`<p class="gu">${esc(e.t)}</p>`:''}${e.r&&e.r.length?`<div class="grefs">${vrefs(e.r)}</div>`:''}</div>`).join('')+(L.length>lim?`<button class="vb gmore2" data-gmore="1">Show more (${L.length-lim})</button>`:'')}
    $('glist').innerHTML=html||'<p class="hint">Nothing found.</p>'};
  app.dataset.glim=150;draw();$('gq').addEventListener('input',e=>{SVQ=e.target.value;app.dataset.glim=150;draw()});
  $('glist').addEventListener('click',e=>{if(e.target.closest('[data-gmore]')){app.dataset.glim=+app.dataset.glim+300;draw()}})};
const svNum=x=>+String(typeof x==='string'?x:x.id).slice(3);const isND=x=>isSV(x)&&svNum(x)>=90;const isVB=x=>isSV(x)&&svNum(x)>90;
const vatOf=(is,b)=>{if(!is||!isSV(is))return null;const [aid,i]=String(b).split('-');const a=is.articles.find(x=>x.id===aid);if(!a)return null;for(let k=+i;k>=0;k--){if(a.blocks[k]&&a.blocks[k].n)return a.blocks[k].n}return null};
let cur=null; // current issue object when reading

/* ---------- highlights ---------- */
let HL=store.get(K.hl,[]);
const saveHL=()=>store.set(K.hl,HL);
/* one selection may span several paragraphs: those parts share issue+ts and count as ONE highlight */
const hlGroup=h=>HL.filter(x=>x.issue===h.issue&&x.ts===h.ts).sort((a,b)=>a.b.localeCompare(b.b,undefined,{numeric:true})||a.s-b.s);
const hlGroups=()=>{const m=new Map();for(const h of HL){const k=h.issue+'|'+h.ts;if(!m.has(k))m.set(k,[]);m.get(k).push(h)}
  return [...m.values()].map(g=>{g.sort((a,b)=>a.b.localeCompare(b.b,undefined,{numeric:true})||a.s-b.s);const f=g[0];return{...f,t:g.map(x=>x.t).join('\n'),tags:[...new Set(g.flatMap(x=>x.tags||[]))],parts:g}})};
/* ---------- my data: snapshot + merge (used by backup/restore and sync) ---------- */
const snapshot=()=>({app:'patrika',v:1,at:Date.now(),hl:HL,hldel:store.get('pv.hldel',{}),tags:store.get(K.tags,[]),pos:store.get(K.pos,{}),seen:store.get(K.seen,[]),last:store.get(K.last,null),likes:store.get('pv.likes',[]),likedel:store.get('pv.likedel',{}),favs:store.get('pv.favs',[]),favdel:store.get('pv.favdel',{}),recent:store.get('pv.recent',[]),recdel:store.get('pv.recdel',{})});
const mergeData=(a,b)=>{const del={...(a.hldel||{})};for(const[k,v]of Object.entries(b.hldel||{}))del[k]=Math.max(del[k]||0,v);
  const m=new Map();for(const h of [...(a.hl||[]),...(b.hl||[])]){const o=m.get(h.id);if(!o||(h.u||h.ts)>(o.u||o.ts))m.set(h.id,h)}
  const hl=[...m.values()].filter(h=>!(del[h.id]&&del[h.id]>=(h.u||h.ts)));
  const pos={...(a.pos||{})};for(const[k,p]of Object.entries(b.pos||{})){const o=pos[k];if(!o||(p.t||0)>(o.t||0))pos[k]={...p,done:!!(p.done||o&&o.done)};else if(p.done)pos[k]={...o,done:true}}
  return favLikes({hl,hldel:del,tags:[...new Set([...(a.tags||[]),...(b.tags||[])])],pos,seen:[...new Set([...(a.seen||[]),...(b.seen||[])])],last:a.last||b.last,...mergeKeep(a,b)})};
const mergeKeep=(a,b)=>{const mx=(x,y)=>{const o={...(x||{})};for(const[k,v]of Object.entries(y||{}))o[k]=Math.max(o[k]||0,v);return o};const one=(A,B,del,key,cap)=>{const m=new Map();for(const x of [...(A||[]),...(B||[])]){const k=key(x),o=m.get(k);if(!o||(x.u||x.ts||0)>(o.u||o.ts||0))m.set(k,x)}let L=[...m.values()].filter(x=>!(del[key(x)]&&del[key(x)]>=(x.u||x.ts||0)));if(cap)L=L.sort((p,q)=>(q.ts||0)-(p.ts||0)).slice(0,cap);return L};
  const likedel=mx(a.likedel,b.likedel),favdel=mx(a.favdel,b.favdel);return{likes:one(a.likes,b.likes,likedel,x=>x.id),likedel,favs:one(a.favs,b.favs,favdel,x=>x.issue+'|'+x.a,10),favdel,...(a.recent||b.recent?(()=>{const recdel=mx(a.recdel,b.recdel);return{recent:one((a.recent||[]).map(x=>({...x,ts:x.at})),(b.recent||[]).map(x=>({...x,ts:x.at})),recdel,x=>x.k,10),recdel}})():{})}};
const applyData=d=>{HL=d.hl;store.set(K.hl,HL);store.set('pv.hldel',d.hldel);store.set(K.tags,d.tags);store.set(K.pos,d.pos);store.set(K.seen,d.seen);if(d.last)store.set(K.last,d.last);if(d.likes){LIKES=d.likes;LIKES0=LIKES.map(x=>x.id);store.set('pv.likes',LIKES);store.set('pv.likedel',d.likedel||{})}if(d.favs){FAVS=d.favs;store.set('pv.favs',FAVS);store.set('pv.favdel',d.favdel||{})}if(d.recent){store.set('pv.recent',d.recent.map(({ts,...x})=>x));store.set('pv.recdel',d.recdel||{})}};
const saveBackup=async()=>{const blob=new Blob([JSON.stringify(snapshot())],{type:'application/json'});const name='patrika-backup-'+new Date().toISOString().slice(0,10)+'.json';const file=new File([blob],name,{type:'application/json'});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file]});return}}catch(e){if(e&&e.name==='AbortError')return}
  const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);say('Backup saved to Downloads')};
const restoreBackup=f=>{const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(d.app!=='patrika'||!Array.isArray(d.hl))throw 0;const before=HL.length;applyData(mergeData(snapshot(),d));say(`Restored · ${HL.length-before} highlights added`);route()}catch(e){say("That file isn't a backup from this app")}};r.readAsText(f)};
let LIKES=store.get('pv.likes',[]);let LIKES0=LIKES.map(x=>x.id);const tomb=(k,before,now)=>{const d=store.get(k,{});const t=Date.now();let ch=0;for(const x of before)if(!now.includes(x)){d[x]=t;ch=1}if(ch)store.set(k,d)};const saveLikes=()=>{const ids=LIKES.map(x=>x.id);tomb('pv.likedel',LIKES0,ids);LIKES0=ids;store.set('pv.likes',LIKES)};
let pvIdx=null;const bkReg=d=>{for(const s of d.sections||[])for(const u of s.subs||[]){if(u.book)BKN[u.book]=u.name;for(const it of u.items||[])BKN[it.id]=it.name}for(const b of d.books||[])BKN[b.id]=b.name;return d};
const avmPV=d=>(GEN||HIDE.size)?{...d,sections:(d.sections||[]).map(x=>({...x,subs:(x.subs||[]).filter(u=>!(GEN&&u.avm)&&!HIDE.has(u.id)&&!HIDE.has(hideKey(x,u)))})).filter(x=>x.subs.length)}:d;
const OWN={akshar:'Akshar Vani',students:'Gosthis to Students',jaga:'Jaga Bhakta ni Vato',purva:'Swamishree’s Purvashram’s Prasango',sevan:'મેં કરેલું બાપાનું સેવન',sarva:'Gosthi to Sarvanaman Group'};
const BOOKS=['jaga','purva','sevan']; // book-like sections, each with its own <id>/index.json: no dates, nothing to add from Manage
const FILES=[...BOOKS,'sarva']; // sections kept in their own <id>/index.json. Sarvanaman Group has dates, Add pravachans and its own fax list (sarva/faxes.json)
const isSG=x=>/^bk-pv-sarva-gosthis-\d\d$/.test(typeof x==='string'?x:x&&x.id);
const isPU=x=>/^bk-pv-purva-\d{2,3}$/.test(typeof x==='string'?x:x&&x.id); // Purvashram prasangs
const isSE=x=>/^bk-pv-sevan-\d-\d{3}$/.test(typeof x==='string'?x:x&&x.id); // Bapanu Sevan prasangs, one folder per part (sevan-1, sevan-2 …)
const isPR=x=>isPU(x)||isSE(x); // numbered prasangs: a list with jump buttons, previous/next bar
const SEDT=/^(\d{1,2}-\d{1,2}-\d{2}(?!\d).{0,34}|દક્ષામંદિર)$/; // the date and place line that ends a Sevan prasang
const hideKey=(s,u)=>s&&(s.id==='sevan'||s.id==='sarva')?s.id:u.id; // what "Hidden from these readers" stores: Bapanu Sevan and Sarvanaman Group are hidden whole (list file, every part, later parts too)
const puNo=x=>+String(typeof x==='string'?x:x.id).split('-').pop();
const puAuto=t=>/^પ્રસંગ \d+$/.test(t||''); // a prasang without its own title; lists show its opening words (it.o)
const PUQ='સ્વામીશ્રીના પૂર્વાશ્રમના પ્રસંગોમાંથી',PRQ=x=>isSE(x)?OWN.sevan:PUQ; // bottom line of a shared prasang quote (shown alone, without the prasang's title)
/* Basement Sabha Gosthi: anything shared from it carries only Guruhari's name and the date, never the folder's name */
const isBS=x=>/^bk-pv-avd-staff-2022-\d+$/.test(typeof x==='string'?x:x&&x.id);
const bsDate=is=>{const dt=is&&tdDate(((is.articles[0]||{}).subs||[]).join(' '));return dt?'તા. '+[dt[1],dt[0],dt[2]].map(guDig).join('-'):''};
const itemWord=x=>isPR(x)?'prasang':isJB(x)?'topic':'pravachan';
const isGB=x=>/^bk-g-/.test(typeof x==='string'?x:x&&x.id); // Granths books
const isJB=x=>/^bk-pv-jaga-\d-\d\d$/.test(typeof x==='string'?x:x&&x.id); // topics of the Jaga Bhakta book; list file jaga/index.json
const ST0=()=>({sections:[{id:'students',name:'Gosthis to Students',subs:[{id:'students-gosthis',name:'Gosthis to Students',sub:'',items:[]}]}]});
const SOLO=x=>!!x&&(x.id==='students'||x.id==='purva'||x.id==='sarva')&&x.subs.length===1;
/* the Sarvanaman Group's faxes live in sarva/faxes.json, so that they can be hidden with the section */
const fxJoin=(d,g)=>g&&g.cats?{...d,cats:[...(d.cats||[]).filter(c=>c.id!=='sarva'),...g.cats],faxes:[...(d.faxes||[]).filter(f=>f.cat!=='sarva'),...(g.faxes||[])]}:d;
const fxSplit=(p,o)=>{const v=typeof o==='string'?JSON.parse(o):o,own=c=>c==='sarva',C=(v.cats||[]).filter(c=>own(c.id));return [[p,{...v,cats:(v.cats||[]).filter(c=>!own(c.id)),faxes:(v.faxes||[]).filter(f=>!own(f.cat))}],...(C.length?[['sarva/faxes.json',{cats:C,faxes:v.faxes.filter(f=>own(f.cat))}]]:[])]};
const stMerge=(pv,st,bk=[])=>{const S=(st&&st.sections&&st.sections.length?st:ST0()).sections.filter(x=>x.id==='students');const B=FILES.flatMap((k,i)=>(bk[i]&&bk[i].sections||[]).filter(x=>x.id===k));return {...pv,sections:[...(pv.sections||[]).filter(x=>x.id!=='students'&&!FILES.includes(x.id)),...S,...B]}};
const stSplit=files=>files.flatMap(([p,o])=>{if(p==='faxes/index.json')return fxSplit(p,o);if(p!=='paravani/index.json')return [[p,o]];const v=typeof o==='string'?JSON.parse(o):o;const S=v.sections||[];return [[p,{...v,sections:S.filter(x=>x.id!=='students'&&!FILES.includes(x.id))}],['students/index.json',{sections:S.filter(x=>x.id==='students')}],...FILES.filter(k=>S.some(x=>x.id===k)).map(k=>[k+'/index.json',{sections:S.filter(x=>x.id===k)}])]});
const loadPV=async()=>pvIdx||(pvIdx=avmPV(bkReg(stMerge(await getJSON('paravani/index.json'),await getJSON('students/index.json').catch(()=>null),await Promise.all(FILES.map(k=>HIDE.has(k)?null:getJSON(k+'/index.json').catch(()=>null)))))));
// Books uploaded as a file are listed in granths/new.json, so the upload never overwrites a list edited in Manage. Once the list is saved there, `seen` keeps a removed book from coming back.
const grMerge=(d,nw)=>{const seen=d.seen||[],add=((nw&&nw.books)||[]).filter(b=>!seen.includes(b.id)&&!(d.books||[]).some(x=>x.id===b.id));return add.length?{...d,books:[...(d.books||[]),...add],seen:[...seen,...add.map(b=>b.id)]}:d};
let grIdx=null;const loadGR=async()=>grIdx||(grIdx=(d=>({...d,books:(d.books||[]).filter(b=>b.id!=='bk-g-nididhyaas-vaato')}))(bkReg(grMerge(await getJSON('granths/index.json'),CMETA['granths/new.json']?await getJSON('granths/new.json').catch(()=>null):null))));
let ppIdx=null;const loadPP=async()=>ppIdx||(ppIdx=bkReg(await getJSON('pardarshi/index.json')));
const isGS=x=>/^bk-(gs|pv-[a-z0-9-]+)-\d{2,3}$/.test(typeof x==='string'?x:x&&x.id);
const isPP=x=>/^bk-(pp-\d\d-\d{3}|gs-\d\d|pv-[a-z0-9-]+-\d{2,3})$/.test(typeof x==='string'?x:x&&x.id);
const crumbs=l=>l.length?`<nav class="crumbs" aria-label="You are here">${l.map(([t,h])=>h?`<a href="#${esc(h)}">${esc(t)}</a>`:`<span>${esc(t)}</span>`).join('<i aria-hidden="true">›</i>')}</nav>`:'';
const crumbFor=is=>{const id=is.id;const H=['Home','library'];
  if(isVB(id))return [H,['Granths','granths']];if(isND(id))return [H];if(isSV(id))return [H,['Swamini Vato','sv']];
  if(/^bk-pp-/.test(id)){const f=ppIdx&&ppIdx.folders&&ppIdx.folders.find(f=>f.items.some(x=>x.id===id));return [H,['Pardarshi Paravani','pardarshi'],...(f?[[f.name,'pardarshi-'+f.id.slice(3)]]:[])]}
  if(isGS(id)&&pvIdx){for(const x of pvIdx.sections)for(const u of x.subs)if((u.items||[]).some(i=>i.id===id))return [H,...(OWN[x.id]?[[OWN[x.id],x.id]]:[['Paravani','paravani'],[x.name,'']]),...(SOLO(x)?[]:u.items.length>1?[[u.name,'pvs-'+x.id+'-'+u.id]]:[]),...(x.id!=='sarva'&&yrsOf(x,u).length>1?(()=>{const y=itYear(u.items.find(i=>i.id===id));return [[y||'Other','pvs-'+x.id+'-'+u.id+'~'+(y||'other')]]})():[])]}
  if(/^bk-g-/.test(id))return [H,['Granths','granths']];if(isBK(id))return [H,['Paravani','paravani']];return [H,['Patrika','patrika']]};
const ppFolderView=async fid=>{cur=null;const d=await loadPP();const f=d.folders.find(x=>x.id===fid);if(!f){location.hash='pardarshi';return}
  app.innerHTML=bar(f.name)+`<div class="wrap"><div class="ihead">${crumbs([['Home','library'],['Pardarshi Paravani','pardarshi']])}<h1>${esc(f.name)}</h1>${f.sub?`<p>${esc(f.sub)}</p>`:''}</div>
  <div class="issues">${f.items.map(b=>`<a class="row" href="#issue-${esc(b.id)}"><span style="flex:1"><b class="gu">${esc(b.title)}</b><small>${esc(b.sub)}${likeOf(b.id,1)?' · ♥':''}</small>${libPct(b.id)?`<span class="mini"><i style="width:${libPct(b.id)}%"></i></span>`:''}</span><span aria-hidden="true">→</span></a>`).join('')}</div><div class="foot"></div></div>`;
  document.title=f.name+' · HP Aachaman'};
const ppLikeHTML=id=>{const L=likeOf(id,1);return `<button class="vb${L?' on':''}" data-pplike="1" aria-pressed="${!!L}">${L?'♥ Liked':'♡ Like'}</button>`};
/* Favourites were folded into Liked (2026-12-24). The old list stays stored and synced, and each entry gets a like with a fixed id, so two devices make the same one; an unliked one has its id in pv.likedel and does not come back. */
let FAVS=store.get('pv.favs',[]);
const favLikes=d=>{let likes=d.likes||[];const likedel={...(d.likedel||{})};
  for(const f of d.favs||[]){const id='fv-'+f.issue+'|'+f.a,ts=f.ts||1,pp=isPP(f.issue),own=likes.find(x=>x.id===id),other=likes.find(x=>x.id!==id&&x.issue===f.issue&&(pp?x.n===1:x.a===f.a));
    if(other){if(own)likes=likes.filter(x=>x!==own).map(x=>x===other&&(own.tags||[]).length?{...x,tags:[...new Set([...(x.tags||[]),...own.tags])],u:Date.now()}:x);if(own||!(likedel[id]>=ts))likedel[id]=Date.now()}
    else if(!own&&!(likedel[id]>=ts))likes=[...likes,{id,issue:f.issue,n:pp?1:+String(f.a).slice(1)||1,...(pp?{}:{a:f.a}),b:f.a+'-0',t:f.t+'\n'+(f.s||''),tags:[],ts}]}
  return {...d,likes,likedel}};
{const o=JSON.stringify([LIKES,store.get('pv.likedel',{})]),d=favLikes({likes:LIKES,likedel:store.get('pv.likedel',{}),favs:FAVS});if(JSON.stringify([d.likes,d.likedel])!==o){LIKES=d.likes;LIKES0=LIKES.map(x=>x.id);store.set('pv.likes',LIKES);store.set('pv.likedel',d.likedel)}}
/* ♡ Like on a whole article of an issue (Patrika) or of a Paravani book */
const canLikeArt=x=>{const i=typeof x==='string'?x:x&&x.id;return !!i&&!isPP(i)&&!isSV(i)&&!/^bk-g-/.test(i)};
const artLike=(iid,aid)=>LIKES.find(x=>x.issue===iid&&x.a===aid);
const artLikeHTML=aid=>{const L=artLike(cur.id,aid);return `<button class="vb${L?' on':''}" data-alike="${esc(aid)}" aria-pressed="${!!L}">${L?'♥ Liked':'♡ Like'}</button>`};
const artRedraw=aid=>{const e=app.querySelector(`[data-al="${CSS.escape(aid)}"]`);if(e&&cur)e.innerHTML=artLikeHTML(aid)};
const artToggle=aid=>{const L=artLike(cur.id,aid);if(L){LIKES=LIKES.filter(x=>x!==L);say('Removed from Liked')}
  else{const k=cur.articles.findIndex(x=>x.id===aid);LIKES.push({id:'lk'+Date.now().toString(36),issue:cur.id,n:k+1,a:aid,b:aid+'-0',t:cur.articles[k].title+'\n'+issueName(cur),tags:[],ts:Date.now()});likedSay()}
  saveLikes();artRedraw(aid)};
const likedSay=()=>say('♥ Liked','See Liked',()=>{location.hash='liked'});
const ppRedraw=()=>{const e=$('pplk');if(e&&cur)e.innerHTML=ppLikeHTML(cur.id)};
const ppToggle=()=>{const id=cur.id;const L=likeOf(id,1);
  if(L){LIKES=LIKES.filter(x=>x!==L);say(isJB(id)||isPR(id)?'Removed from liked':'Removed from liked pravachans')}
  else{const a=cur.articles[0];LIKES.push({id:'lk'+Date.now().toString(36),issue:id,n:1,b:'a1-0',t:a.title+'\n'+(a.subs||[]).join(' · '),tags:[],ts:Date.now()});likedSay()}
  saveLikes();ppRedraw()};
const pardarshiView=async()=>{cur=null;const d0=await loadPP();const d={...d0,books:d0.folders||d0.books};
  app.innerHTML=bar('Pardarshi Paravani')+`<div class="wrap"><div class="ihead"><h1>Pardarshi Paravani</h1><p>${esc(d.tile||(d.books.length+' books'))}</p></div>
  <div class="issues">${d.books.length?d.books.map(b=>`<a class="row" href="#${b.items?'pardarshi-'+esc(b.id.slice(3)):'issue-'+esc(b.id)}"><span class="cover ppc" aria-hidden="true"></span><span style="flex:1"><b>${esc(b.name)}</b>${libPct(b.id)?`<span class="mini"><i style="width:${libPct(b.id)}%"></i></span>`:''}</span><span aria-hidden="true">→</span></a>`).join(''):'<p class="empty">Coming soon.</p>'}</div><div class="foot"></div></div>`;
  document.title='Pardarshi Paravani · HP Aachaman'};
const pvBooks=d=>d.sections.flatMap(s=>s.subs.flatMap(u=>u.book?[{id:u.book}]:(u.items||[]).map(it=>({id:it.id}))));
const granthsView=async()=>{cur=null;const d=await loadGR();
  app.innerHTML=bar('Granths')+`<div class="wrap"><div class="ihead"><h1>Granths</h1><p>${d.books.length} granths</p></div>
  <div class="issues">${d.books.length?d.books.map(b=>`<a class="row" href="#issue-${esc(b.id)}"><span class="cover grc" aria-hidden="true"></span><span style="flex:1"><b>${esc(b.name)}</b>${libPct(b.id)?`<span class="mini"><i style="width:${libPct(b.id)}%"></i></span>`:''}</span><span aria-hidden="true">→</span></a>`).join(''):'<p class="empty">Granths will appear here once you add them.</p>'}</div><div class="foot"></div></div>`;
  document.title='Granths · HP Aachaman'};
const pvCount=d=>d.sections.reduce((t,s)=>t+s.subs.reduce((u,b)=>u+(b.items?b.items.length:b.book?b.n||0:(b.pdfs||[]).length),0),0);
const paravaniView=async(only)=>{cur=null;const d0=await loadPV();const AK=!!OWN[only],ST=only==='students',d={...d0,sections:d0.sections.filter(x=>AK?x.id===only:!OWN[x.id])},TT=AK?OWN[only]:pvTile(d0);if(ST&&SOLO(d.sections[0]))return pvSubView('students-'+d.sections[0].subs[0].id);
  app.innerHTML=bar(TT)+`<div class="wrap"><div class="ihead"><h1>${TT}</h1>${AK?(ST?`<p>${d.sections.reduce((n,x)=>n+x.subs.length,0)} folders</p>`:''):`<p>${d.sections.length>1?d.sections.length+' sections · ':''}${pvCount(d)} pravachans</p>`}</div>
  ${d.sections.map(x=>(AK||d.sections.length<2?'':`<div class="yr">${esc(x.name)}</div>`)+`<div class="issues">${ST?x.subs.map(b=>hasC(b)?`<a class="row" href="${b.items.length===1?'#issue-'+esc(b.items[0].id):'#pvs-'+esc(x.id)+'-'+esc(b.id)}"><span class="cover stc" aria-hidden="true"></span><span style="flex:1"><b>${esc(b.name)}</b>${b.sub?`<small class="gu">${esc(b.sub)}</small>`:''}</span><span aria-hidden="true">→</span></a>`:`<div class="row"><span class="cover stc" aria-hidden="true" style="opacity:.55"></span><span style="flex:1"><b>${esc(b.name)}</b><small>Gosthis coming soon</small></span></div>`).join(''):x.subs.filter(hasC).length?x.subs.filter(hasC).map(b=>`<a class="row" href="${b.items&&b.items.length===1?'#issue-'+esc(b.items[0].id):b.book?'#issue-'+esc(b.book):'#pvs-'+esc(x.id)+'-'+esc(b.id)}"><span class="cover pvc" aria-hidden="true"></span><span style="flex:1"><b>${esc(b.name)}</b>${b.book&&libPct(b.book)?`<span class="mini"><i style="width:${libPct(b.book)}%"></i></span>`:''}</span><span aria-hidden="true">→</span></a>`).join(''):(AK?'<p class="empty">Pravachans coming soon.</p>':'<p class="empty">Sub-sections coming soon.</p>')}</div>`).join('')}<div class="foot"></div></div>`;
  document.title=TT+' · HP Aachaman'};
const pvDocView=async key=>{cur=null;const [k,id]=key.split('--');const d=await loadPV();let x,b;for(const s of d.sections)for(const u of s.subs)if(s.id+'-'+u.id===k){x=s;b=u}
  const L=b?b.pdfs||[]:[],i=L.findIndex(p=>p.id===id),p=L[i];if(!p){app.innerHTML=bar('Paravani')+'<div class="wrap"><p class="empty">Not found.</p></div>';return}
  const doc=await getJSON('paravani/'+p.text);const prev=L[i-1],next=L[i+1];
  const para=t=>esc(t).replace(/\[\?(.+?)\?\]/g,'<mark class="unsure" title="Please check this word">$1</mark>');
  app.innerHTML=bar(p.title,{sub:b.name+' · '+(i+1)+' of '+L.length})+`<div class="wrap"><div class="ihead">${crumbs([['Home','library'],...(OWN[x.id]?[[OWN[x.id],x.id]]:[['Paravani','paravani'],[x.name,'']]),[b.name,'pvs-'+k]])}<h1>${esc(p.title)}</h1><p>${esc(x.name)} · ${esc(b.name)}${p.date?' · '+esc(p.date):''}</p></div>
  ${p.doubt?`<p class="hint">${p.doubt} word${p.doubt>1?'s':''} marked <mark class="unsure">like this</mark> may be wrongly converted from the old font. Please check.</p>`:''}
  <div class="txt">${doc.paras.map(t=>`<p>${para(t)}</p>`).join('')}</div>
  <div class="vnav"><button class="ib${prev?'':' edge'}" data-pvgo="${prev?esc(k+'--'+prev.id):''}" aria-label="Previous">←</button><a class="vmid" href="#pvs-${esc(k)}">${esc(b.name)}</a><button class="ib${next?'':' edge'}" data-pvgo="${next?esc(k+'--'+next.id):''}" aria-label="Next">→</button></div><div class="foot"></div></div>`;
  app.querySelectorAll('[data-pvgo]').forEach(e=>e.onclick=()=>{if(e.dataset.pvgo)location.replace('#pvd-'+e.dataset.pvgo)});
  document.title=p.title+' · HP Aachaman'};
const YFIX={'bk-pv-students-gosthis-02':[2,1,2024],'bk-pv-students-gosthis-07':[4,13,2024]};
const itYear=it=>{const t=tdDate((it.sub||'')+' '+(it.title||''));if(t)return String(t[2]);const m=String(it.sub||'').match(/\b(19|20)\d\d\b/);return m?m[0]:YFIX[it.id]?String(YFIX[it.id][2]):''};
const yrsOf=(x,b)=>x&&OWN[x.id]&&!BOOKS.includes(x.id)&&b.items?[...new Set(b.items.map(itYear))].sort((p,q)=>(q||'0').localeCompare(p||'0')):[];
const jbRow=(h,n,t,x='')=>`<a class="row" href="#${esc(h)}"><span class="pnum">${n}</span><span style="flex:1"><b class="gu">${esc(t)}</b>${x}</span></a>`;
const jagaView=async()=>{cur=null;const x=(await loadPV()).sections.find(s=>s.id==='jaga');
  app.innerHTML=bar(OWN.jaga)+`<div class="wrap"><div class="ihead">${crumbs([['Home','library']])}<h1 class="gu">${esc(x&&x.name||'સ્વામી શ્રી જાગાભક્તની વાતો')}</h1></div><div class="issues">${x?x.subs.filter(hasC).map((u,i)=>jbRow('pvs-jaga-'+u.id,i+1,u.name)).join(''):'<p class="empty">Coming soon.</p>'}</div><div class="foot"></div></div>`;
  document.title=OWN.jaga+' · HP Aachaman'};
/* numbered prasangs: Purvashram (one list) and Bapanu Sevan (one list per part) */
const prList=(L,ttl,cr,h1)=>{const J=[];for(let i=0;i<L.length;i+=25)J.push([i,puNo(L[i]),puNo(L[Math.min(i+24,L.length-1)])]);
  app.innerHTML=bar(ttl)+`<div class="wrap"><div class="ihead">${crumbs(cr)}<h1 class="gu">${esc(h1)}</h1></div>${J.length>1?`<div class="jump">${J.map(j=>`<button class="vb" data-jump="${j[0]}">${j[1]}–${j[2]}</button>`).join('')}</div>`:''}<div class="issues pulist">${L.map(it=>{const o=puAuto(it.title)&&it.o;return `<a class="row" href="#issue-${esc(it.id)}"><span class="pnum">${puNo(it)}</span><span style="flex:1"><b class="gu">${esc(o||it.title)}</b>${likeOf(it.id,1)?`<small>♥</small>`:''}${libPct(it.id)?`<span class="mini"><i style="width:${libPct(it.id)}%"></i></span>`:''}</span></a>`}).join('')||'<p class="empty">Coming soon.</p>'}</div><div class="foot"></div></div>`;
  app.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{const e=app.querySelectorAll('.pulist .row')[+b.dataset.jump];if(e)scrollTo({top:e.getBoundingClientRect().top+scrollY-66,behavior:'smooth'})});
  document.title=ttl+' · HP Aachaman'};
const purvaView=async()=>{cur=null;const x=(await loadPV()).sections.find(s=>s.id==='purva');prList(x&&x.subs[0]&&x.subs[0].items||[],OWN.purva,[['Home','library']],x&&x.name||'સ્વામિશ્રીજીના પૂર્વાશ્રમના પ્રસંગો')};
const sevanView=async()=>{cur=null;const x=(await loadPV()).sections.find(s=>s.id==='sevan');if(!x){location.replace('#library');return}
  app.innerHTML=bar(OWN.sevan)+`<div class="wrap"><div class="ihead">${crumbs([['Home','library']])}<h1 class="gu">${OWN.sevan}</h1></div><div class="issues">${x.subs.filter(hasC).map((u,i)=>jbRow('pvs-sevan-'+u.id,i+1,u.name,`<small class="gu">પ્રસંગ ${guDig(puNo(u.items[0]))} થી ${guDig(puNo(u.items[u.items.length-1]))}</small>`)).join('')}</div><div class="foot"></div></div>`;
  document.title=OWN.sevan+' · HP Aachaman'};
const sarvaView=async()=>{cur=null;const q=p=>p.catch(()=>null);const [pv,fx]=await Promise.all([q(loadPV()),q(loadFax())]);const x=pv&&pv.sections.find(s=>s.id==='sarva');if(!x){location.replace('#library');return}
  const b=x.subs[0],dk=i=>{const t=tdDate(i.sub);return t?t[2]*1e4+t[0]*100+t[1]:0},G=[...(b.items||[])].sort((p,q)=>dk(p)-dk(q)),F=fx?fx.faxes.filter(f=>f.cat==='sarva'):[];let tab=F.length&&ss.get('pv.sarva','g')==='f'?'f':'g';
  app.innerHTML=bar(OWN.sarva)+`<div class="wrap"><div class="ihead">${crumbs([['Home','library']])}<h1>${OWN.sarva}</h1></div>${F.length?`<div class="seg sgseg" role="group" aria-label="Show"><button data-sg="g">Gosthis (${G.length})</button><button data-sg="f">Faxes (${F.length})</button></div>`:''}<div id="sgl"></div><div class="foot"></div></div>`;
  const row=it=>`<a class="row" href="#issue-${esc(it.id)}"><span style="flex:1"><b class="gu">${esc(it.title)}</b><small>${esc([String(it.sub||'').replace(/^Pravachan \d+( · )?/,''),it.w].filter(Boolean).join(' · '))}${likeOf(it.id,1)?' · ♥':''}</small>${libPct(it.id)?`<span class="mini"><i style="width:${libPct(it.id)}%"></i></span>`:''}</span><span aria-hidden="true">→</span></a>`;
  const draw=()=>{app.querySelectorAll('[data-sg]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.sg===tab));
    $('sgl').innerHTML=tab==='f'?`<div class="fxgrid">${F.map(f=>`<a class="fxt" href="#fax-${esc(f.id)}">${f.img?`<img src="${esc(faxTh(f))}" alt="Fax" loading="lazy">`:`<span class="fxtx">${esc((f.text||'').slice(0,180))}…</span>`}<span><b>Fax ${f.no}</b><small>${esc([f.dt||'No date on it',f.place].filter(Boolean).join(' · '))}${faxLike(f.id)?' · ♥':''}</small></span></a>`).join('')}</div>`:[...new Set(G.map(itYear))].map(y=>`<div class="yr">${esc(y||'Other')}</div><div class="issues">${G.filter(i=>itYear(i)===y).map(row).join('')}</div>`).join('')||'<p class="empty">Gosthis coming soon.</p>'};
  const sg=app.querySelector('.sgseg');if(sg)sg.onclick=async e=>{const t=e.target.closest('[data-sg]');if(!t)return;tab=t.dataset.sg;ss.set('pv.sarva',tab);draw();if(tab==='g')await lastMarks('sarva')};
  draw();document.title=OWN.sarva+' · HP Aachaman'};
const pvSubView=async k=>{cur=null;const d=await loadPV();let YR=null;if(k.includes('~')){[k,YR]=k.split('~')}let x,b;for(const s of d.sections)for(const u of s.subs)if(s.id+'-'+u.id===k){x=s;b=u}
  if(x&&x.id==='sarva')return sarvaView();if(x&&x.id==='purva')return purvaView();if(x&&x.id==='sevan')return prList(b.items||[],b.name,[['Home','library'],[OWN.sevan,'sevan']],b.name);
  if(!b){app.innerHTML=bar('Paravani')+'<div class="wrap"><p class="empty">Not found.</p></div>';return}const L=b.pdfs||[];
  const YS=b&&b.items?yrsOf(x,b):[];
  if(b.items&&YS.length>1&&YR==null){app.innerHTML=(SOLO(x)?bar(b.name):bar(b.name,{sub:x.name}))+`<div class="wrap"><div class="ihead">${crumbs(SOLO(x)?[['Home','library']]:[['Home','library'],[OWN[x.id],x.id]])}<h1>${esc(b.name)}</h1><p>${SOLO(x)?b.items.length+' gosthis':esc(x.name)}</p></div>
  <div class="issues">${YS.map(y=>`<a class="row" href="#pvs-${esc(k)}~${esc(y||'other')}"><span style="flex:1"><b class="en">${esc(y||'Other')}</b></span><span aria-hidden="true">→</span></a>`).join('')}</div><div class="foot"></div></div>`;document.title=b.name+' · HP Aachaman';return}
  if(b.items&&YR!=null){const yy=YR==='other'?'':YR;const IT=b.items.filter(it=>itYear(it)===yy).sort((p,q)=>{const a=tdDate(p.sub)||YFIX[p.id],c=tdDate(q.sub)||YFIX[q.id];return a&&c?(a[2]-c[2])||(a[0]-c[0])||(a[1]-c[1]):0});const W=((b.items[0]&&b.items[0].sub||'').match(/^(Pravachan|Sabha)/)||[,'Pravachan'])[1];const nm=yy||'Other';
    app.innerHTML=bar(nm,{sub:b.name})+`<div class="wrap"><div class="ihead">${crumbs(SOLO(x)?[['Home','library'],[b.name,x.id]]:[['Home','library'],[OWN[x.id],x.id],[b.name,'pvs-'+k]])}<h1>${esc(nm)}</h1><p>${esc(b.name)}</p></div>
  <div class="issues">${IT.map((it,ix)=>`<a class="row" href="#issue-${esc(it.id)}"><span style="flex:1"><b>${esc(it.title)}</b><small>${esc(String(it.sub||'').replace(/^(Pravachan|Sabha) \d+/,()=>W+' '+(ix+1)))}${likeOf(it.id,1)?' · ♥':''}</small>${libPct(it.id)?`<span class="mini"><i style="width:${libPct(it.id)}%"></i></span>`:''}</span><span aria-hidden="true">→</span></a>`).join('')||'<p class="empty">Nothing here.</p>'}</div><div class="foot"></div></div>`;document.title=nm+' · '+b.name+' · HP Aachaman';return}
  if(b.items&&SOLO(x)){app.innerHTML=bar(b.name)+`<div class="wrap"><div class="ihead">${crumbs([['Home','library']])}<h1>${esc(b.name)}</h1></div>
  <div class="issues">${b.items.map(it=>`<a class="row" href="#issue-${esc(it.id)}"><span style="flex:1"><b>${esc(it.title)}</b><small>${esc(it.sub)}</small></span><span aria-hidden="true">→</span></a>`).join('')||'<p class="empty">Gosthis coming soon.</p>'}</div><div class="foot"></div></div>`;document.title=b.name+' · HP Aachaman';return}
  if(x.id==='jaga'){app.innerHTML=bar(b.name)+`<div class="wrap"><div class="ihead">${crumbs([['Home','library'],[OWN.jaga,'jaga']])}<h1 class="gu" style="font-size:26px">${esc(b.name)}</h1></div><div class="issues">${(b.items||[]).map((it,i)=>jbRow('issue-'+it.id,i+1,it.title,libPct(it.id)?`<span class="mini"><i style="width:${libPct(it.id)}%"></i></span>`:'')).join('')}</div><div class="foot"></div></div>`;document.title=b.name+' · HP Aachaman';return}
  if(b.items){app.innerHTML=bar(b.name,{sub:x.name})+`<div class="wrap"><div class="ihead">${crumbs([['Home','library'],...(OWN[x.id]?[[OWN[x.id],x.id]]:[['Paravani','paravani'],[x.name,'']])])}<h1>${esc(b.name)}</h1><p>${esc(x.name)}${b.sub?' · '+esc(b.sub):''}</p></div>
  <div class="issues">${b.items.map(it=>`<a class="row" href="#issue-${esc(it.id)}"><span style="flex:1"><b>${esc(it.title)}</b><small>${esc(it.sub)}${likeOf(it.id,1)?' · ♥':''}</small>${libPct(it.id)?`<span class="mini"><i style="width:${libPct(it.id)}%"></i></span>`:''}</span><span aria-hidden="true">→</span></a>`).join('')}</div><div class="foot"></div></div>`;document.title=b.name+' · HP Aachaman';return}
  app.innerHTML=bar(b.name,{sub:x.name})+`<div class="wrap"><div class="ihead">${crumbs([['Home','library'],...(OWN[x.id]?[[OWN[x.id],x.id]]:[['Paravani','paravani'],[x.name,'']])])}<h1>${esc(b.name)}</h1><p>${esc(x.name)} · ${L.length} PDFs</p></div>
  <div class="issues">${L.length?L.map((p,i)=>`${p.text?`<a class="row" href="#pvd-${esc(k)}--${esc(p.id)}">`:`<a class="row" href="${esc('paravani/'+p.file)}" target="_blank" rel="noopener">`}<span class="pnum">${i+1}</span><span style="flex:1"><b>${esc(p.title||p.file)}</b>${p.date?`<small>${esc(p.date)}</small>`:''}</span><span aria-hidden="true">${p.text?'→':'PDF'}</span></a>`).join(''):'<p class="empty">No PDFs here yet.</p>'}</div><div class="foot"></div></div>`;
  document.title=b.name+' · HP Aachaman'};
let faxIdx=null;const loadFax=async()=>{if(faxIdx)return faxIdx;const d=fxJoin(await getJSON('faxes/index.json'),HIDE.has('sarva')?null:await getJSON('sarva/faxes.json').catch(()=>null));if(GEN){const hid=new Set((d.cats||[]).filter(c=>c.avm).map(c=>c.id));d.cats=d.cats.filter(c=>!c.avm);d.faxes=d.faxes.filter(f=>!hid.has(f.cat))}
  const cn={};for(const f of d.faxes){f.no=cn[f.cat]=(cn[f.cat]||0)+1;f.dt=faxDate(f.date);f.p0=(f.imgs||[])[0]||'';f.imgs=(f.imgs||[]).map(p=>(GATED?'gc:':'')+'faxes/'+p);f.img=f.imgs[0]||'';f.title='Fax '+f.no}if(d.cover)d.cover=(GATED?'gc:':'')+'faxes/'+d.cover;return faxIdx=d};
/* small preview of a fax page: content file '<page>~t' (the access rules read the part before ~, so it is as private as the page) */
const thSrc=p=>(GATED?'gc:':'')+'faxes/'+p+(GATED&&CMETA['faxes/'+p+'~t']?'~t':'');const faxTh=f=>thSrc(f.p0);
const faxDate=t=>{const M=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],p=(t||'').split('.').map(x=>x.trim());
  if(p.length===3)return `${+p[0]} ${M[+p[1]-1]||p[1]} ${p[2]}`;if(p.length===2)return p[1].length===4?`${M[+p[0]-1]||p[0]} ${p[1]}`:`${+p[0]} ${M[+p[1]-1]||p[1]}`;return t||''};
const faxText=t=>esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').split(/\n{2,}/).map(p=>`<p>${p.replace(/\n/g,'<br>')}</p>`).join('');
const faxLike=fid=>LIKES.find(x=>x.fax===fid);
const catName=c=>(faxIdx&&faxIdx.cats.find(x=>x.id===c)||{name:c}).name;
const faxLabel=f=>[catName(f.cat),f.dt,f.place].filter(Boolean).join(' · ');
const faxCap=f=>`<p class="fxcap">Fax No. ${f.no}${f.dt?' · '+esc(f.dt):''}${f.place?' · '+esc(f.place):''}</p>`;
const likeOf=(issue,n)=>LIKES.find(x=>x.issue===issue&&x.n===n);
const tagCount=L=>{const c={};for(const h of L)for(const t of h.tags||[])c[t]=(c[t]||0)+1;return Object.keys(c).sort((a,b)=>c[b]-c[a]||a.localeCompare(b,'gu'))};
const allTags=()=>{const c={};for(const h of [...HL,...LIKES])for(const t of h.tags||[])c[t]=(c[t]||0)+1;for(const t of store.get(K.tags,[]))c[t]=c[t]||0;return Object.keys(c).sort((a,b)=>c[b]-c[a]||a.localeCompare(b,'gu'))};

/* text offset helpers: offsets count only real text (page chips are CSS-only) */
const ZWJ=/\u200d/g,LL=t=>t.replace(ZWJ,'').length,PH=(d,o)=>{let i=0,c=0;while(i<d.length&&c<o){if(d.charCodeAt(i)!==0x200d)c++;i++}return i};
/* ષ્ઠ: draw half ષ + full ઠ (font ligature looks like ઢ); ZWJ only in the page, offsets above ignore it */
const zwjFix=root=>{const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){if(n.data.indexOf('ષ્ઠ')<0)continue;const p=n.parentElement;if(!p||p.closest('textarea,input,[contenteditable]')||!p.closest('[data-b]'))continue;n.data=n.data.replace(/ષ્ઠ/g,'ષ્\u200dઠ')}};
const offsetIn=(el,node,off)=>{const r=document.createRange();r.selectNodeContents(el);try{r.setEnd(node,off)}catch(e){return 0}return LL(r.toString())};
const wrapRange=(el,s,e,hid,h)=>{
  const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let pos=0,n;const todo=[];
  while(n=w.nextNode()){const L=LL(n.data),a=Math.max(s,pos),b=Math.min(e,pos+L);if(a<b)todo.push([n,PH(n.data,a-pos),PH(n.data,b-pos)]);pos+=L;if(pos>=e)break}
  for(const [node,a,b] of todo){let t=node;if(a>0)t=t.splitText(a);if(b-a<t.data.length)t.splitText(b-a);const m=document.createElement('mark');m.className='hl'+(h&&h.k==='u'?' u':'');if(h&&h.c)m.style.setProperty('--c',h.c);m.dataset.h=hid;t.parentNode.insertBefore(m,t);m.appendChild(t)}
};
try{new MutationObserver(ms=>{for(const m of ms)for(const nd of m.addedNodes){if(nd.nodeType===1)zwjFix(nd);else if(nd.nodeType===3&&nd.parentElement)zwjFix(nd.parentElement)}}).observe(document.body,{childList:true,subtree:true})}catch(e){}
/* the text of a block as the page shows it, for highlight offsets (see blockHTML) */
const blkText=(b,is)=>{const x=String(b.x||''),jg=isJB(is)||isGB(is),sv=isSV(is)&&!isND(is);
  if(b.f&&b.f.length&&jg)return x.replace(/\[\?(.+?)\?\]/g,'$1').replace(ZWJ,'');
  if(sv&&(b.f&&b.f.length||b.xr&&b.n))return x.replace(ZWJ,'');
  return plain(x).replace(ZWJ,'')};
/* A highlight is kept as paragraph number + place. If the text was edited since (paragraphs joined or split, words added), find the same words again, nearest to the old place.
   Highlights whose own words are gone stay as they were. */
const hlFix=is=>{const L=HL.filter(h=>h.issue===is.id&&h.t);if(!L.length)return;let T=null,ch=0;
  for(const h of L){const[aid,n]=h.b.split('-'),ar=is.articles.find(a=>a.id===aid),at=ar&&ar.blocks[+n];if(at&&blkText(at,is).slice(h.s,h.e).trim()===h.t)continue;
    if(!T){T=[];for(const a of is.articles)a.blocks.forEach((b,i)=>T.push({b:a.id+'-'+i,a:a.id,i,x:blkText(b,is)}))}
    const re=new RegExp(h.t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s+'),'g');let best=null,bd=Infinity;
    for(const t of T)for(const m of t.x.matchAll(re)){const d=(t.a===aid?0:1e9)+Math.abs(t.i-n)*1e5+Math.abs(m.index-h.s);if(d<bd){bd=d;best={b:t.b,s:m.index,e:m.index+m[0].length}}}
    if(best){Object.assign(h,best);ch=1}}
  // the same words highlighted more than once: keep the newest, with the topics of all of them
  const G=new Map();for(const h of L){const k=hlGroup(h);if(k[0]===h){const q=hlKey(k);G.set(q,[...(G.get(q)||[]),k])}}
  const dl=store.get('pv.hldel',{}),out=new Set(),now=Date.now();
  for(const gs of G.values()){if(gs.length<2)continue;gs.sort((a,b)=>b[0].ts-a[0].ts);const tags=[...new Set(gs.flat().flatMap(h=>h.tags||[]))];for(const h of gs[0]){h.tags=tags;h.u=now}for(const g of gs.slice(1))for(const h of g){out.add(h.id);dl[h.id]=now}}
  if(out.size){store.set('pv.hldel',dl);HL=HL.filter(h=>!out.has(h.id));ch=1}
  if(ch)saveHL()};
/* same words in the same place, drawn the same way (highlight or underline) */
const hlKey=g=>(g[0].k||'')+'|'+g.map(h=>h.b+':'+h.s+':'+h.t).join('|');
const paintHL=()=>{if(!cur)return;for(const h of HL){if(h.issue!==cur.id)continue;const el=app.querySelector(`[data-b="${CSS.escape(h.b)}"]`);if(el)wrapRange(el,h.s,h.e,h.id,h)}};

/* ---------- English labels ---------- */
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const issueName=x=>{if(isVB(x)){const i=typeof x==='string'?x:x.id;return BKN[i]||(typeof x==='object'&&x.name)||'Book'}if(isND(x))return 'Nididhyaas Vaato';if(isSV(x))return 'Prakaran '+svNum(x);if(isBK(x)){const i=typeof x==='string'?x:x.id;return BKN[i]||(typeof x==='object'&&x.name)||'Book'}const m=typeof x==='string'?x.match(/^(\d{4})-(\d{2})$/):null;const y=m?+m[1]:x.year,mo=m?+m[2]:x.month;return MONTHS[mo-1]+' '+y};
const latin=s=>String(s||'').replace(/[૦-૯]/g,d=>'૦૧૨૩૪૫૬૭૮૯'.indexOf(d));
const volText=v=>latin(v).replace('વર્ષ','Year').replace('અંક','Issue');
const SW_EN=[[/હરિપ્રસાદ/,'P. P. Hariprasad Swami Maharaj'],[/પ્રબોધ/,'P. P. Prabodh Swami Maharaj'],[/આનંદસાગર/,'Sadhu Anandsagardas']];
/* English attribution for quotes: only for the two Swamijis */
const guDig=n=>String(n).replace(/\d/g,d=>'૦૧૨૩૪૫૬૭૮૯'[d]);
const guBy=(a,bid)=>{if(cur&&isBK(cur)){const is=typeof cur==='object'?cur:cache[cur];if(is&&is.byRule==='samarth'){const blk=bid&&a?a.blocks[+String(bid).split('-').pop()]:null;const t=blk?plain(blk.x):'';return /પ્રબોધ/.test(t)&&/(કહ્યું|કહે|બોલ્યા|કહેતા|કહેલું|જણાવ્યું|બોલે)/.test(t)?'પ. પૂ. પ્રબોધ સ્વામી મહારાજ':'સમર્થની સાધુતા'+(blk&&blk.p?' · પાન '+guDig(blk.p):'')}if(BKBY[cur.id||cur])return BKBY[cur.id||cur]}if(cur&&isVB(cur))return cur.by||'';if(cur&&isND(cur))return 'શ્રી ગુણાતીતાનંદ સ્વામી';if(cur&&isSV(cur)&&a&&/પ્રકરણ/.test(a.title))return 'શ્રી ગુણાતીતાનંદ સ્વામી';const s=swamiOf(a);return /હરિપ્રસાદ/.test(s)?'પ. પૂ. હરિપ્રસાદ સ્વામી મહારાજ':/પ્રબોધ/.test(s)?'પ. પૂ. પ્રબોધ સ્વામી મહારાજ':''};
const enBy=a=>{const s=swamiOf(a);for(const[r,n]of SW_EN.slice(0,2))if(r.test(s))return n;return''};
const shortSwami=a=>{const s=swamiOf(a);for(const[r,n]of SW_EN)if(r.test(s))return n;const w=s.split(/\s+/).find(x=>/સ્વામીજી/.test(x));return w||s};
const GMON={'જાન્યુઆરી':1,'ફેબ્રુઆરી':2,'માર્ચ':3,'એપ્રિલ':4,'મે':5,'જૂન':6,'જુલાઈ':7,'ઓગસ્ટ':8,'સપ્ટેમ્બર':9,'ઓક્ટોબર':10,'નવેમ્બર':11,'ડિસેમ્બર':12};
const TIMES={'સવારે':'morning','બપોરે':'afternoon','સાંજે':'evening','રાત્રે':'night'};
/* the line with the day a pravachan was spoken: the "તા. ..." line under the title, however it was typed, else a dated line under the title or a short "તા. ..." line at the start or end of the text */
const DAYRE=/[૦-૯\d]{1,2}\s*[-\/.]\s*[૦-૯\d]{1,2}\s*[-\/.]\s*[૦-૯\d]{4}|[૦-૯\d]{1,2}\s*(?:મી|લી|જી|થી)?\s+(?:જાન્યુ|ફેબ્રુ|માર્ચ|એપ્રિલ|મે|જૂન|જુન|જુલા|[ઓઑ]ગ|સપ્ટે|[ઓઑ]ક્ટો|નવે|ડિસે)[^\s,\d૦-૯]*\s*,?\s*[૦-૯\d]{4}/;
const dayLine=a=>{if(!a)return '';const S=(a.subs||[]).map(x=>String(x).trim());const l=S.find(x=>/^તા\./.test(x));if(l)return l;
  const cut=x=>{x=x.replace(/^[\s(\[*•–-]+|[\s)\]*]+$/g,'');const m=x.match(DAYRE);if(!m)return '';return 'તા. '+x.slice(m.index)};
  for(const x of [...S,a.title||'']){const c=cut(x);if(c)return c}
  const B=(a.blocks||[]).map(b=>plain(b.x).trim());for(const x of [...B.slice(0,3),...B.slice(-2)])if(x.length<160&&/^[(\[]?\s*(?:તા\s*\.|તા\s|તારીખ)/.test(x)){const c=cut(x);if(c)return c}
  return ''};
/* "તા. ૨૯ મે, ૨૦૨૨, place" -> "29 May 2022 · place" (date in English, place kept as written) */
const shortDate=(a,is)=>{const l=dayLine(a);if(!l)return is?issueName(is):'';
  let r=latin(l).replace(/^\s*તા\.\s*/,'').replace(/\.\s*$/,'');let date='',rest=r;
  let m=r.match(/^(\d{1,2})\s*[-\/.]\s*(\d{1,2})\s*[-\/.]\s*(\d{4})\s*,?\s*/);
  if(m){date=`${+m[1]} ${MONTHS[+m[2]-1].slice(0,3)} ${m[3]}`;rest=r.slice(m[0].length)}
  else if((m=r.match(/^(\d{1,2})\s+(\S+?)\s*,?\s*(\d{4})\s*,?\s*/))&&GMON[m[2]]){date=`${+m[1]} ${MONTHS[GMON[m[2]]-1].slice(0,3)} ${m[3]}`;rest=r.slice(m[0].length)}
  const bits=rest.split(/,\s*/).map(x=>x.trim()).filter(Boolean);const out=[date];
  for(const b of bits){if(TIMES[b]){continue}if(/^\S+\s+(સવારે|રાત્રે|સાંજે)$/.test(b))continue;out.push(b);break}
  return out.filter(Boolean).join(' · ')};
const spokenOf=(a,is,b)=>{if(is&&isPR(is))return PRQ(is);if(is&&isSV(is)){const v=b?vatOf(is,b):null;if(isND(is)&&!isVB(is)&&v){const bl=is.articles[0].blocks;const k=bl.findIndex(x=>x.n===v);for(let j=k+1;j<bl.length&&j<k+4&&!bl[j].n;j++){const m=(bl[j].x||'').match(/સ્વામીની વાતો\s*·\s*પ્રકરણ\s*(\d+)\s*·\s*વાત\s*(\d+)/);if(m)return 'સ્વામીની વાતો · પ્રકરણ '+m[1]+' · વાત '+m[2]}}return (isVB(is)?(is.theme||is.name):isND(is)?'નિદિધ્યાસ વાતો':'સ્વામીની વાતો · પ્રકરણ '+svNum(is))+(v?' · વાત '+v:'')}return dayLine(a)||(is?issueName(is):'')};

/* ---------- icons ---------- */
const TI={
 like:'<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
 patrika:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/>',
 purva:'<path d="M12 4c2 2.4 3 4 3 5.6a3 3 0 0 1-6 0C9 8 10 6.4 12 4z"/><path d="M4 14h16c-.6 3.6-3.6 6-8 6s-7.4-2.4-8-6z"/>',
 sarva:'<circle cx="12" cy="7.500" r="3"/><path d="M6.500 20v-2.500a5.500 5.500 0 0 1 11 0V20"/><circle cx="4.800" cy="10.500" r="2"/><circle cx="19.200" cy="10.500" r="2"/>',
 sevan:'<path d="M12 11C9.5 9 8 7.6 8 6a2 2 0 0 1 4-.6A2 2 0 0 1 16 6c0 1.6-1.5 3-4 5z"/><path d="M3 14c3 0 4.5 1.5 6 2.5h4M3 19.500c4 1.500 8 1.500 11 0l7-4c-1-1.500-2.500-1.500-4-.5l-4 1.500"/>',
 jaga:'<path d="M4 5h16v11H10l-4 4v-4H4z"/><path d="M8 9h8M8 12.5h5"/>',
 sv:'<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13"/>',
 nd:'<path d="M12 20c-4-2-7-5-7-9 2 0 4 1 5 3 0-4 1-7 2-9 1 2 2 5 2 9 1-2 3-3 5-3 0 4-3 7-7 9z"/>',
 faxes:'<path d="M6 3h9l3 3v15H6z"/><path d="M15 3v3h3M9 11h6M9 15h6"/>',
 paravani:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
 pardarshi:'<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4.5" height="6" rx="1.5"/><rect x="16.5" y="14" width="4.5" height="6" rx="1.5"/>',
 granths:'<path d="M5 4h4v16H5zM10 4h4v16h-4z"/><path d="M15.5 5l3.6-1 3 15.5-3.6 1z"/>',
 students:'<path d="M2 9.5l10-5 10 5-10 5z"/><path d="M6 11.5v4.5c3.5 2.5 8.5 2.5 12 0v-4.5M22 9.5v5.5"/>',
 home:'<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
 search:'<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>',
 hl:'<path d="M4 20h5l10-10-5-5L4 15z"/>',
 prasang:'<path d="M5 4h11l3 3v13H5z"/><path d="M8.5 10h7M8.5 13.5h7M8.5 17h4"/>',
 phone:'<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
 wide:'<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M9 5v12M8 21h8"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7M12 17h.01"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 20c1-4 4-6 8-6s7 2 8 6"/>',
 manage:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'};
const tsvg=(k,w=26)=>`<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TI[k]}</svg>`;
const I={
 back:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
 list:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2" fill="currentColor"/><circle cx="4.5" cy="12" r="1.2" fill="currentColor"/><circle cx="4.5" cy="18" r="1.2" fill="currentColor"/></svg>',
 speak:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" fill-opacity=".15"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
 pen:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h5l10-10-5-5L4 15z" fill="currentColor" fill-opacity=".15"/><path d="M12.5 6.5l5 5"/><path d="M3 22h18" opacity=".5"/></svg>',
 search:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6" fill="currentColor" fill-opacity=".12"/><path d="M15 15l5.5 5.5"/></svg>',
 book:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z" fill="currentColor" fill-opacity=".12"/><path d="M12 6.5v13"/></svg>',
 share:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v7h14v-7"/></svg>',
 ios:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-4px"><path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M5 11v9h14v-9"/></svg>',
 help:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7"/><circle cx="12" cy="17" r=".6" fill="currentColor"/></svg>'
};

/* ---------- views ---------- */
const bar=(title,o={})=>`<div class="bar"><div class="wrap"><button class="ib" data-back="1" aria-label="Back">${I.back}</button>${o.sub!==undefined?`<div class="t"><b id="bt">${esc(title)}</b><small id="bs">${esc(o.sub)}</small></div>`:`<div class="t">${esc(title)}</div>`}${o.extra||''}</div>${o.prog?'<div class="prog" id="prog"></div>':''}</div>`;
const offlineNote=()=>navigator.onLine===false?'<div class="offline">Offline · showing issues saved on this phone</div>':'';
const standalone=()=>{try{return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(e){return false}};
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let installEvt=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;const b=$('instbtn');if(b)b.hidden=false});
const installCard=()=>{if(standalone()||store.get('patrika.noinstall',false))return'';
  return `<div class="install"><b>Add this app to your home screen</b><p>${isIOS?`In Safari, tap the Share button ${I.ios} at the bottom, then <b>Add to Home Screen</b>.`:`In Chrome, tap the <b>⋮</b> menu at the top right, then <b>Add to Home screen</b> or <b>Install app</b>.`} It then opens like an app and works without internet.</p>
  <div class="irow"><button class="ib pri" id="instbtn" ${installEvt?'':'hidden'}>Install</button><button class="ib" data-noinstall="1">Not now</button></div></div>`};

let todNow=null;
const pvTile=d=>{const S=(d&&d.sections||[]).filter(x=>!OWN[x.id]);return S.length===1?S[0].name:'Paravani'};

const TDM=['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const TDGUM=[['જાન્યુ',1],['ફેબ્રુ',2],['માર્ચ',3],['એપ્રિલ',4],['મે',5],['જૂન',6],['જુન',6],['જુલા',7],['ઑગ',8],['ઓગ',8],['સપ્ટે',9],['ઑક્ટો',10],['ઓક્ટો',10],['નવે',11],['ડિસે',12]];
const tdDate=s=>{s=String(s||'').replace(/[૦-૯]/g,c=>String(c.charCodeAt(0)-0xAE6));let m=s.match(/(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?,?\s+(\d{4})/);if(m)return[TDM.indexOf(m[2]),+m[1],+m[3]];
  m=s.match(/(?:^|[^\d])(\d{1,2})\s*[-\/.]\s*(\d{1,2})\s*[-\/.]\s*(\d{4}|\d{2})(?!\d)/);if(m&&+m[2]>=1&&+m[2]<=12&&+m[1]>=1&&+m[1]<=31)return[+m[2],+m[1],+m[3]<100?1900+ +m[3]:+m[3]];
  for(const[k,v]of TDGUM){m=s.match(new RegExp('(\\d{1,2})\\s*'+k+'[^\\d]{0,8}(\\d{4})'));if(m)return[v,+m[1],+m[2]]}return null};
const TDSTOP=/^(પણ|એટલે|ને|અને|તો|કારણ|એ|આ|તે|પછી|હવે|બાકી|છતાં|કે|જે|એમ|એવું|એવી|એવા|ત્યારે|જ્યારે|તેથી|માટે|હા|ના|શું|કેમ)[\s,]/;
const TDKEY=/ભગવાન|પ્રભુ|ગુણાતીત|ભક્ત|સંત|ભજન|મહિમા|રાજી|નિષ્ઠા|સંબંધ|સુહૃદ|દિવ્ય|આત્મા|ગુરુ|સેવા|પ્રાર્થના|અક્ષર|બ્રહ્મ|સાધુ|દાસ|કથાવાર્તા|આશરો|મહાત્મ્ય/g;
const tdPick=(is,seed)=>{const C=[];(is.articles||[]).forEach(a=>(a.blocks||[]).forEach((b,bi)=>{if(b.k&&b.k!=='p')return;const x=plain(b.x);
  for(const s0 of x.split(/(?<=[.!।])\s+/)){const w=s0.trim(),n=w.split(/\s+/).length;if(n<7||n>24||w.length>170)continue;
    if(!/[.!।]$/.test(w)||/[?…:;]|\.\.|\(|\)/.test(w)||TDSTOP.test(w)||/[A-Za-z]{2}/.test(w)||/[0-9૦-૯]/.test(w))continue;
    if(/[‘’“”"']/.test(w))continue;
    const k=(w.match(TDKEY)||[]).length;if(!k)continue;if((w.match(/સ્વામી|ભાઈ|બેન|બહેન|દાસ\b/g)||[]).length>1||(w.match(/,/g)||[]).length>2)continue;let sc=Math.min(k,3)*2+(w.endsWith('!')?1:0)+(n>=9&&n<=18?2:0);if(/(જોઈએ|છે|રહેવું|કરવું|થવું|થાય|કરવાનું|રહેવાનું|જીવવાનું|નથી|શકાય|કહેવાય)[.!।]$/.test(w))sc+=3;if(/(હતા|હતી|હતો|હતું|ગયા|ગયો|ગઈ|આવ્યા|કહ્યું|બોલ્યા)\b|(હતા|હતી|હતો|હતું|ગયા|ગઈ)[.!।]$/.test(w))sc-=4;C.push({t:w,b:a.id+'-'+bi,s:sc})}}));
  if(!C.length)return null;const top=Math.max(...C.map(c=>c.s));const T=C.filter(c=>c.s>=top-1);return T[seed%T.length]};
const tdAll=is=>{const C=[];(is.articles||[]).forEach(a=>(a.blocks||[]).forEach((b,bi)=>{if(b.k&&b.k!=='p')return;const x=plain(b.x);
  for(const s0 of x.split(/(?<=[.!।])\s+/)){const w=s0.trim(),n=w.split(/\s+/).length;if(n<7||n>24||w.length>170)continue;
    if(!/[.!।]$/.test(w)||/[?…:;]|\.\.|\(|\)/.test(w)||TDSTOP.test(w)||/[A-Za-z]{2}/.test(w)||/[0-9૦-૯]/.test(w))continue;
    if(/[‘’“”"']/.test(w))continue;
    const k=(w.match(TDKEY)||[]).length;if(!k)continue;if((w.match(/સ્વામી|ભાઈ|બેન|બહેન|દાસ\b/g)||[]).length>1||(w.match(/,/g)||[]).length>2)continue;let sc=Math.min(k,3)*2+(w.endsWith('!')?1:0)+(n>=9&&n<=18?2:0);if(/(જોઈએ|છે|રહેવું|કરવું|થવું|થાય|કરવાનું|રહેવાનું|જીવવાનું|નથી|શકાય|કહેવાય)[.!।]$/.test(w))sc+=3;if(/(હતા|હતી|હતો|હતું|ગયા|ગયો|ગઈ|આવ્યા|કહ્યું|બોલ્યા)\b|(હતા|હતી|હતો|હતું|ગયા|ગઈ)[.!।]$/.test(w))sc-=4;C.push({t:w,b:a.id+'-'+bi,s:sc})}}));
  return C.sort((x,y)=>y.s-x.s)};

const tdChosen=async(auto)=>{const d=new Date();const k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const F=auto?['tod/auto.json','tod/auto-avm.json']:['tod/picks.json','tod/picks-avm.json'];let bad=null;
  for(const f of GEN?[F[0]]:F){if(!CMETA[f]&&GATED)continue;try{const v=(JSON.parse(await cget(f)).days||{})[k];if(v&&!(GEN&&v.avm)&&!hidH(v.h))return v}catch(e){bad=e}}if(bad)throw bad;return null};
const tdKey=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const todHtml=T=>`<div class="tod"><small>Thought of the day</small><a href="#${esc(T.h)}" class="todq">${esc(T.t)}</a>
      <div class="todm"><span>${esc(T.by)}<br>${esc(T.line)}</span><button class="ib" data-tod="1" aria-label="Share as image">${I.share}<span>Share</span></button></div></div>`;
const atHome=()=>!curHash||curHash==='library';
/* new list of content hashes; true if anything changed */
const setMeta=m=>{const ch=JSON.stringify(m)!==JSON.stringify(CMETA);cmT=Date.now();CMETA=m;store.set('pv.cmeta',m);if(ch)mgReset();return ch};
let cmT=0;const cmFresh=async()=>{if(CHK.run){await CHK.run;return}if(!GATED||!navigator.onLine||Date.now()-cmT<3e5)return;try{if(!window.PSync)await loadSync();setMeta(await PSync.meta())}catch(e){}};
/* The app opens from the saved copy; sign-in, reader access and new content are checked behind it */
const CHK={st:'',run:null};
const chkDraw=()=>{const e=$('chk');if(!e)return;const t=navigator.onLine===false?'':CHK.st==='on'?'Saved copy. Checking for updates…':CHK.st==='slow'?'Saved copy. The internet is slow, updates will follow.':'';e.textContent=t;e.hidden=!t};
const chkRun=()=>CHK.run||(CHK.run=(async()=>{if(!navigator.onLine)return;const t1=setTimeout(()=>{CHK.st='on';chkDraw()},900),t2=setTimeout(()=>{CHK.st='slow';chkDraw()},15000);
  const again=()=>{flushPos();location.reload()};
  try{await loadSync();await PSync.ready;const st=PSync.state();if(!st.user){store.set('pv.gate',null);again();return}
    const em=String(st.user.email||'').toLowerCase();let a=await ownerEmail(em);if(!a)a=await PSync.isReader(em);
    if(!a){store.set('pv.gate',null);again();return}
    const was=JSON.stringify([GEN,[...HIDE]]);gateKeep(em,a);if(was!==JSON.stringify([GEN,[...HIDE]])){again();return}
    const m=await PSync.meta();clearTimeout(t1);clearTimeout(t2);
    if(setMeta(m)&&atHome()&&app.querySelector('.homew')&&!sheet.classList.contains('on')){const y=scrollY;await libraryView('refresh');if(atHome())scrollTo(0,y)}
    CHK.ok=1}
  catch(e){console.warn('check',e)}finally{clearTimeout(t1);clearTimeout(t2);CHK.st=''}})().finally(()=>{CHK.run=null;chkDraw()}));
addEventListener('online',()=>{if(gateOK&&GATED&&store.get('pv.gate',null)&&!CHK.ok)chkRun()});
const todDay=async()=>{await cmFresh();const now=new Date(),M=now.getMonth()+1,D=now.getDate(),Y=now.getFullYear(),dk=tdKey(),g=GEN?1:0;
  {let P=null;try{P=await tdChosen()}catch(e){if(navigator.onLine)return}if(P){store.set('pv.tod2',{d:dk,g,...P,pk:1});todNow=P.share;const el=document.querySelector('.tod');if(el)el.outerHTML=todHtml(P);return}}
  {const TD=store.get('pv.tod2',null);if(TD&&TD.d===dk&&TD.g===g&&TD.t&&!TD.pk)return} // today's automatic thought stays all day
  const t1=[],t2=[],t3=[];let fail=0;
  try{const pv=await loadPV();for(const s of pv.sections||[])for(const u of s.subs||[]){if(BOOKS.includes(s.id)||GEN&&(s.id==='gosthi'||u.avm))continue;for(const it of u.items||[]){const dt=tdDate((it.sub||'')+' '+(it.title||''));if(!dt||dt[0]!==M||dt[1]!==D)continue;
    (s.id==='gosthi'?t1:t3).push({id:it.id,y:dt[2],col:s.id==='gosthi'?'Gosthi to AVM Team':u.name,title:it.title,by:/guruhari$/.test(u.id)||s.id==='akshar'||(s.id==='students'&&dt[2]>2019)?'પ. પૂ. પ્રબોધ સ્વામી મહારાજ':'પ. પૂ. હરિપ્રસાદ સ્વામી મહારાજ'})}}}catch(e){fail=1}
  try{const pp=await loadPP();for(const f of pp.folders||[])for(const it of f.items||[]){const dt=tdDate(it.sub);if(dt&&dt[0]===M&&dt[1]===D)t3.push({id:it.id,y:dt[2],col:'Pardarshi Paravani',title:it.title,by:'પ. પૂ. હરિપ્રસાદ સ્વામી મહારાજ'})}}catch(e){fail=1}
  try{const l=await loadLib(true),ex=await loadExtras();for(const t of ex.thoughts||[]){if(!l.some(x=>x.id===t.issue))continue;const is=await loadIssue(t.issue);const a=articleOf(is,t.b);const dt=tdDate((a.subs||[]).join(' '));
    if(dt&&dt[0]===M&&dt[1]===D)t2.push({pat:1,t:t.t,h:'issue-'+t.issue+'--'+t.b,by:guBy(a)||shortSwami(a),line:shortDate(a,is),share:{t:t.t,title:a.title,name:spokenOf(a,is),by:guBy(a)}})}}catch(e){fail=1}
  let T=null;
  for(const L of [t1,t2,t3]){if(T||fail)break;const o=L.map((x,i)=>L[(i+Y)%L.length]);
    for(const c of o){if(c.pat){T=c;break}try{const is=await loadIssue(c.id);const k=tdPick(is,Y+D);if(!k)continue;const by=is.by||BKBY[c.id]||c.by;const line=D+' '+TDM[M]+' '+c.y+' · '+c.col;
      T={t:k.t,h:'issue-'+c.id+'--'+k.b,by,line,share:{t:k.t,title:c.title||c.col,name:line,by}};break}catch(e){fail=1;break}}}
  if(fail&&navigator.onLine)return; // something didn't load: don't settle on another thought, try again next time
  if(!T){let A=null;try{A=await tdChosen(1)}catch(e){if(navigator.onLine)return}if(A)T=A}
  const R={d:dk,g,...(T||{t:null})};store.set('pv.tod2',R);
  if(T){todNow=T.share;const el=document.querySelector('.tod');if(el)el.outerHTML=todHtml(T)}};
/* ---------- Gujarati date (Vikram Samvat) on Home ---------- */
let GCAL=null;const GM=['ચૈત્ર','વૈશાખ','જેઠ','અષાઢ','શ્રાવણ','ભાદરવો','આસો','કારતક','માગશર','પોષ','મહા','ફાગણ'],GW=['રવિવાર','સોમવાર','મંગળવાર','બુધવાર','ગુરુવાર','શુક્રવાર','શનિવાર'];
const guNum=n=>String(n).replace(/\d/g,c=>String.fromCharCode(0xAE6+ +c));
const gdAt=(i)=>{const c=GCAL.d.substr(i*5,5);if(c.length<5)return null;const ch=c[0];return {m:ch.toLowerCase().charCodeAt(0)-97,adh:ch!==ch.toLowerCase(),t:+c.slice(1,3),s:+c.slice(3,5),f:GCAL.f[i]==='1'}};
const gdTi=t=>t===15?'પૂનમ':t===30?'અમાસ':guNum(t>15?t-15:t);
const gdHtml=()=>{if(!GCAL)return'';const n=new Date(),[y,mo,d]=GCAL.start.split('-').map(Number);
  const i=Math.round((Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())-Date.UTC(y,mo-1,d))/864e5);const D=i>=0&&gdAt(i);if(!D)return'';
  const vs=n.getFullYear()+56+(n.getMonth()>=9&&D.m>=7?1:0);
  let ti=(D.t>15?'વદ ':'સુદ ')+gdTi(D.t);if(D.s&&D.s!==1)ti+='/'+gdTi(D.s);
  const ek=x=>x.t===11||x.t===26||x.s===11||x.s===26;const T=gdAt(i+1);
  const fast=D.f?`<span class="gfast">આજે ઉપવાસ${ek(D)?' (એકાદશી)':''}</span>`:T&&T.f?`<span class="gfast2">આવતીકાલે ઉપવાસ${ek(T)?' (એકાદશી)':''}</span>`:'';
  return `<b>${D.adh?'અધિક ':''}${GM[D.m]} ${ti}</b> · ${GW[n.getDay()]} · વિ. સં. ${guNum(vs)}${fast?'<br>'+fast:''}`};
const gdFill=async()=>{try{if(!GCAL)GCAL=await getJSON('gujcal.json')}catch(e){return}const el=document.getElementById('gdate');if(el){const h=gdHtml();el.innerHTML=h;el.hidden=!h}};
/* ---------- What's new: a note at the top of Home, written in Manage ---------- */
/* home/whatsnew.json = {notes:[{id,d,h,m,items:[{k,n,t}]}]}, newest first. k = section id, granth book id, or 'news' (own title n, opens nothing).
   Closed notes are kept in pv.seen as 'wn-<id>', so they sync with the reader's account. */
const WNF='home/whatsnew.json';const WNCLS={patrika:'',sv:'svc',jaga:'jbc',nd:'ndc',purva:'ptc',sevan:'bsc',faxes:'fxc',paravani:'pvc',pardarshi:'ppc',akshar:'pvc',students:'stc',sarva:'sgc',granths:'grc'};
let WN={h:null,notes:[]};
const wnLoad=async()=>{if(!GATED)return WN;const h=CMETA[WNF]||'';if(!h){WN={h:'',notes:[]};return WN}if(WN.h===h)return WN;try{const d=JSON.parse(await cget(WNF));WN={h,notes:d.notes||[]}}catch(e){}return WN};
/* what a line can open, for this reader: sections and books they can't see are left out */
const wnTargets=async()=>{const q=p=>p.catch(()=>null);const [pv,gr,pp,sv,fx]=await Promise.all([q(loadPV()),q(loadGR()),q(loadPP()),q(loadSV()),q(loadFax())]);const has=k=>!!(pv&&pv.sections.some(x=>x.id===k));
  const ok={patrika:1,sv,jaga:has('jaga'),nd:sv&&sv.nd,purva:has('purva'),sevan:has('sevan'),faxes:fx,paravani:pv,pardarshi:pp,akshar:has('akshar'),students:has('students'),sarva:has('sarva'),granths:gr};const T={};
  for(const k in WNCLS)if(ok[k])T[k]={name:k==='paravani'?pvTile(pv):SECN[k],cls:WNCLS[k],ic:k==='akshar'?'paravani':k,go:k==='nd'?'issue-sv-90':k};
  for(const b of (gr&&gr.books)||[])T[b.id]={name:b.name,cls:'grc',ic:'granths',go:'issue-'+b.id,book:1};
  T.news={name:'App news (opens nothing)',cls:'nwc',ic:'wide',news:1};return T};
const wnDate=d=>{const [y,m,x]=String(d||'').split('-').map(Number);return x?x+' '+MON3[m]+' '+y:''};
const wnCard=(n,T,btn)=>{const L=(n.items||[]).filter(i=>T[i.k]);
  return `<section class="wn" style="--n:${L.length===4?2:Math.min(3,Math.max(1,L.length))}" aria-label="What’s new"><div class="wnh"><small>What’s new · ${esc(wnDate(n.d))}</small><h2>${esc(n.h)}</h2>${n.m?`<p>${esc(n.m)}</p>`:''}</div>${L.map(i=>{const t=T[i.k],e=t.go?'a':'div';
    return `<${e} class="wni"${t.go?` href="#${esc(t.go)}"`:''}><span class="cover ti ${t.cls}" aria-hidden="true">${tsvg(t.ic,23)}</span><span class="x"><b>${esc(t.news?i.n:t.name)}</b>${i.t?`<small>${esc(i.t)}</small>`:''}</span>${t.go?'<span class="ar" aria-hidden="true">→</span>':''}</${e}>`}).join('')}${btn?`<div class="wnf"><button type="button" data-wngot="${esc(n.id)}">Got it</button></div>`:''}</section>`};
const wnOpen=()=>{const n=WN.notes[0];return n&&!store.get(K.seen,[]).includes('wn-'+n.id)?n:null};
const wnHtml=async()=>{await wnLoad();const n=wnOpen();return n?wnCard(n,await wnTargets(),1):''};
/* brings an open Home up to date: a new, changed, closed or removed note, and the footer link */
let wnN=0;const wnFill=async()=>{const k=++wnN,html=await wnHtml();const w=app.querySelector('.homew');if(!w||k!==wnN)return;
  const o=w.querySelector(':scope>.wn'),t=document.createElement('template');t.innerHTML=html;if((o?o.outerHTML:'')!==t.innerHTML){if(o)o.remove();w.prepend(t.content)}
  const l=app.querySelector('[data-wnall]');if(l)l.hidden=!WN.notes.length};
const wnSheet=async()=>{await wnLoad();const T=await wnTargets();openSheet(`<h3>What’s new</h3>${WN.notes.map(n=>wnCard(n,T)).join('')}<div class="btns one"><button type="button" data-wnx="1">Close</button></div>`)};
document.addEventListener('click',e=>{const b=e.target.closest('[data-wngot],[data-wnall],[data-wnx],.sheet .wni[href]');if(!b)return;const d=b.dataset;
  if(d.wngot){store.set(K.seen,[...new Set([...store.get(K.seen,[]),'wn-'+d.wngot])]);wnFill();say('Closed. “What’s new” at the bottom of Home opens it again.',4000)}
  else if(d.wnall){e.preventDefault();wnSheet().catch(()=>say('Could not open the notes'))}
  else closeSheet()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&gateOK&&app.querySelector('.homew'))cmFresh().then(wnFill).catch(()=>{})});

/* Sarvanaman Group faxes: readers who get them under "On this day" (cat.otd = hashes of their emails, ticked in Manage) */
const mailH=async e=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(String(e).toLowerCase())))].map(b=>b.toString(16).padStart(2,'0')).join('');
const sgMine=async fx=>{const c=fx&&fx.cats.find(x=>x.id==='sarva'),em=GATED&&store.get('pv.gate',null);if(!c||!em||!(c.otd||[]).length)return false;try{return c.otd.includes(await mailH(em))}catch(e){return false}};
const libraryView=async(mode)=>{
  cur=null;const l=await loadLib(true);const fresh=l.filter(x=>isNew(x.id));const last=store.get(K.last,null);
  const lastIssue=last&&l.find(x=>x.id===last);
  const years=[...new Set(l.map(x=>x.year))].sort((a,b)=>b-a);
  const body=years.map(y=>`<div class="yr">${y}</div><div class="issues">${l.filter(x=>x.year===y).sort((a,b)=>b.month-a.month).map(x=>
    `<a class="row" href="#issue-${esc(x.id)}"><span class="cover" aria-hidden="true"></span><span style="flex:1"><b class="en">${esc(issueName(x))}${isNew(x.id)?'<span class="new">New</span>':''}</b><small>${esc((x.titles||[]).join(' · '))}</small>${libPct(x.id)?`<span class="mini" aria-label="${libPct(x.id)}% read"><i style="width:${libPct(x.id)}%"></i></span>`:''}</span>${libPct(x.id)?`<small class="pc">${libPct(x.id)>=99?'Read':libPct(x.id)+'%'}</small>`:''}</a>`).join('')}</div>`).join('');
  const ex=await loadExtras();let tod='';
  const pool=ex.thoughts.filter(t=>l.some(x=>x.id===t.issue));
  if(pool.length){const t=pool[todayIndex(pool.length)];try{const is=await loadIssue(t.issue);const a=articleOf(is,t.b);
    tod=`<div class="tod"><small>Thought of the day</small><a href="#issue-${esc(t.issue)}--${esc(t.b)}" class="todq">${esc(t.t)}</a>
      <div class="todm"><span>${esc(guBy(a)||shortSwami(a))}<br>${esc(shortDate(a,is))}</span><button class="ib" data-tod="1" aria-label="Share as image">${I.share}<span>Share</span></button></div></div>`;
    todNow={t:t.t,title:a.title,name:spokenOf(a,is),by:guBy(a)}}catch(e){}}
  {const TD=store.get('pv.tod2',null);if(TD&&TD.d===tdKey()&&TD.g===(GEN?1:0)&&!hidH(TD.h)){if(TD.t){tod=todHtml(TD);todNow=TD.share}if(!mode&&!TD.pk)setTimeout(()=>cmFresh().then(()=>tdChosen()).then(P=>{if(P)todDay()}).catch(()=>{}),150)}else if(!mode)setTimeout(()=>todDay().catch(()=>{}),80)}
  let main='';
  if(fresh.length){const f=fresh[0];const other=lastIssue&&lastIssue.id!==f.id&&pct(lastIssue.id)?lastIssue:null;
    main=`<div class="resume newbar"><a href="#issue-${esc(f.id)}" class="rmain"><span style="flex:1"><small>New issue is here</small><b>${esc(issueName(f))}</b></span><span aria-hidden="true">→</span></a>${other&&!store.get('pv.lastany',null)?`<a class="rsub" href="#issue-${esc(other.id)}">Or continue ${esc(issueName(other))} · ${pct(other.id)}% read →</a>`:''}</div>`}
  const LA=store.get('pv.lastany',null);
  const REC=store.get('pv.recent',[]);if(!REC.length&&LA){REC.push({...LA,k:LA.id||LA.h});store.set('pv.recent',REC)}
  if(REC.length){main+=`<div class="cr"><h3>Continue reading</h3>${REC.slice(0,3).map(x=>recRow(x,1)).join('')}<a class="all" href="#recent">See all recent (${REC.length}) →</a></div>`}
  if(0){const tl=String(LA.t||'').split('\n');const pc=LA.id?pct(LA.id):0;
    main+=`<div class="resume"><a href="#${esc(LA.h)}" class="rmain"><span style="flex:1"><small>Continue · ${esc(SECN[LA.sec]||'')}${pc?' · '+pc+'% read':''}</small><b${LA.sec==='pardarshi'?' class="gu"':''}>${esc(tl[0])}</b>${tl[1]?`<small>${esc(tl[1])}</small>`:''}</span><span aria-hidden="true">→</span></a></div>`}
  if(mode==='patrika'){
    app.innerHTML=bar('Patrika')+`<div class="wrap"><div class="ihead"><h1>Patrika</h1><p>Monthly issues, newest first.</p></div>${offlineNote()}${body||'<p class="empty">No issues yet.</p>'}<div class="foot">New issues appear here automatically.</div></div>`;
    document.title='Patrika · HP Aachaman';return}
  const newest=l[0];let svx=null,fx=null,pvx=null,grx=null;try{pvx=await loadPV()}catch(e){}try{grx=await loadGR()}catch(e){}let ppx=null;try{ppx=await loadPP()}catch(e){}try{svx=await loadSV()}catch(e){}try{fx=await loadFax()}catch(e){}
  let fod='',fodL=[];const sgMe=await sgMine(fx);if(fx){const nw=new Date();fodL=(fx.faxes||[]).filter(f=>{if(f.cat==='sarva'&&!sgMe)return false;const m=String(f.date||'').match(/(\d{1,2})\s*[.\/-]\s*(\d{1,2})\s*[.\/-]\s*(\d{2,4})/);return m&&+m[1]===nw.getDate()&&+m[2]===nw.getMonth()+1});
    if(fodL.length>1)fod=`<section class="fods" aria-label="On this day"><div class="fodh fodt"><small>On this day</small><b>Swamishree wrote ${fodL.length} faxes</b></div>${fodL.map(f=>`<a class="fodr" href="#fax-${esc(f.id)}"><span class="fodi">${f.img?`<img src="${esc(faxTh(f))}" alt="">`:''}</span><span class="fodt"><b>${esc(f.dt)}</b><small class="fodm">Fax ${f.no} · ${esc(catName(f.cat))}${f.place?' · '+esc(f.place):''}</small></span><span aria-hidden="true">→</span></a>`).join('')}</section>`;
    else if(fodL.length){const f=fodL[0];fod=`<a class="fod" href="#fax-${esc(f.id)}">${f.img?`<span class="fodi"><img src="${esc(faxTh(f))}" alt=""></span>`:`<span class="fodi"></span>`}<span class="fodt"><small>On this day</small><b>Swamishree wrote a fax</b><small class="fodm">${esc(f.dt)} · ${esc(catName(f.cat))}</small></span><span aria-hidden="true">→</span></a>`}}
  const secs=`<div class="secs two"><a class="sec" data-sec="patrika" href="#patrika"><span class="cover ti" aria-hidden="true">${tsvg('patrika')}</span><span style="flex:1"><b>Patrika</b><small>Monthly issues${newest?' · latest '+esc(issueName(newest)):''}</small>${fresh.length?'<span class="new">New</span>':''}</span><span class="arr" aria-hidden="true">→</span></a>
    ${svx?`<a class="sec" data-sec="sv" href="#sv"><span class="cover ti svc" aria-hidden="true">${tsvg('sv')}</span><span style="flex:1"><b>Swamini Vato</b></span><span class="arr" aria-hidden="true">→</span></a>`:''}
    ${pvx&&pvx.sections.some(x=>x.id==='jaga')?`<a class="sec" data-sec="jaga" href="#jaga"><span class="cover ti jbc" aria-hidden="true">${tsvg('jaga')}</span><span style="flex:1"><b>Jaga Bhakta ni Vato</b></span><span class="arr" aria-hidden="true">→</span></a>`:''}
    ${svx&&svx.nd?`<a class="sec" href="#issue-sv-90"><span class="cover ti ndc" aria-hidden="true">${tsvg('nd')}</span><span style="flex:1"><b>Nididhyaas Vaato</b></span><span class="arr" aria-hidden="true">→</span></a>`:''}
    ${pvx&&pvx.sections.some(x=>x.id==='purva')?`<a class="sec" data-sec="purva" href="#purva"><span class="cover ti ptc" aria-hidden="true">${tsvg('purva')}</span><span style="flex:1"><b>${OWN.purva}</b></span><span class="arr" aria-hidden="true">→</span></a>`:''}
    ${pvx&&pvx.sections.some(x=>x.id==='sevan')?`<a class="sec" data-sec="sevan" href="#sevan"><span class="cover ti bsc" aria-hidden="true">${tsvg('sevan')}</span><span style="flex:1"><b class="gu">${OWN.sevan}</b></span><span class="arr" aria-hidden="true">→</span></a>`:''}
    ${fx?`<a class="sec" data-sec="faxes" href="#faxes"><span class="cover ti fxc" aria-hidden="true">${tsvg('faxes')}</span><span style="flex:1"><b>Faxes</b>${fodL.some(f=>f.cat!=='sarva')?'<span class="new today">Today</span>':''}</span><span class="arr" aria-hidden="true">→</span></a>`:''}
    ${pvx?`<a class="sec" data-sec="paravani" href="#paravani"><span class="cover ti pvc" aria-hidden="true">${tsvg('paravani')}</span><span style="flex:1"><b>${esc(pvTile(pvx))}</b></span><span class="arr" aria-hidden="true">→</span></a>`:''}
    ${ppx?`<a class="sec" data-sec="pardarshi" href="#pardarshi"><span class="cover ti ppc" aria-hidden="true">${tsvg('pardarshi')}</span><span style="flex:1"><b>Pardarshi Paravani</b></span><span class="arr" aria-hidden="true">→</span></a>`:''}
    ${pvx&&pvx.sections.some(x=>x.id==='akshar')?`<a class="sec" data-sec="akshar" href="#akshar"><span class="cover ti pvc" aria-hidden="true">${tsvg('paravani')}</span><span style="flex:1"><b>Akshar Vani</b></span><span class="arr" aria-hidden="true">→</span></a>`:''}
    ${pvx&&pvx.sections.some(x=>x.id==='students')?`<a class="sec" data-sec="students" href="#students"><span class="cover ti stc" aria-hidden="true">${tsvg('students')}</span><span style="flex:1"><b>Gosthis to Students</b></span><span class="arr" aria-hidden="true">→</span></a>`:''}
    ${pvx&&pvx.sections.some(x=>x.id==='sarva')?`<a class="sec" data-sec="sarva" href="#sarva"><span class="cover ti sgc" aria-hidden="true">${tsvg('sarva')}</span><span style="flex:1"><b>${OWN.sarva}</b>${fodL.some(f=>f.cat==='sarva')?'<span class="new today">Today</span>':''}</span><span class="arr" aria-hidden="true">→</span></a>`:''}
    <a class="sec" data-sec="granths" href="#granths"><span class="cover ti grc" aria-hidden="true">${tsvg('granths')}</span><span style="flex:1"><b>Granths</b></span><span class="arr" aria-hidden="true">→</span></a>
    <a class="sec wonly" href="#prasang"><span class="cover ti prc" aria-hidden="true">${tsvg('prasang')}</span><span style="flex:1"><b>Prasangs</b></span></a></div>`;
  const svlast=store.get('pv.svlast',null),svlp=svx&&svlast&&svx.prakarans.find(p=>p.id===svlast);
  const svc=svlp?`<a class="row svcont" href="#issue-${esc(svlp.id)}"><span style="flex:1"><small>Continue Swamini Vato · ${pct(svlp.id)}% read</small><b class="en">${esc(svlp.name)}</b></span><span aria-hidden="true">→</span></a>`:'';
  const wnH=await wnHtml().catch(()=>'');if(mode==='refresh'&&!atHome())return;
  app.innerHTML=`<div class="mast"><div class="wrap"><a class="helpbtn" href="#help" aria-label="Help">${I.help}</a><h1>હરિપ્રબોધમ્ આચમન</h1><p>કથાવાર્તાનું મનન ચિંતન <span lang="en">Must</span></p><div class="gdate" id="gdate"${GCAL?'':' hidden'}>${gdHtml()}</div><a class="find wonly" href="#search">${tsvg('search',20)}Search everything</a><i></i></div><div class="chk" id="chk" role="status" hidden></div></div>
  <div class="wrap homew">${wnH}${offlineNote()}<div class="hl">${tod}${fod}</div><div class="hr">${main}</div>${secs}${installCard()}
  <div class="tools"><a href="#highlights"><span>${I.pen}</span><b>Highlights</b><small>${hlGroups().length||'None yet'}</small></a><a href="#search"><span>${I.search}</span><b>Search</b><small>Everything</small></a><a href="#prasang"><span>${I.book}</span><b>Prasangs</b><small>${ex.prasangs.length} stories</small></a></div>
  <div class="foot"><a href="#sync">${GATED?'Your account':'Sync across devices'}</a><span data-wnall="1"${WN.notes.length?'':' hidden'}> · <a href="#library">What’s new</a></span> · <button class="lnkb" data-do="look">Colours</button> · <a href="#help">Help</a>${isAdmin()?' · <a href="#stats">Stats</a>'+(GATED?' · <a href="#manage"><b>Manage</b></a>':''):isFixer()?' · <a href="#manage/review"><b>Review list</b></a>':''}</div></div>`;
  document.title='HP Aachaman';chkDraw();if(!GCAL)gdFill();cmFresh().then(wnFill).catch(()=>{});
};

const svCard=async()=>{let ix;try{ix=await loadSV()}catch(e){return''}const ps=ix.prakarans;const last=store.get('pv.svlast',null);const lp=last&&ps.find(p=>p.id===last);
  const done=ps.filter(p=>libPct(p.id)>=99).length;
  return `<div class="yr">Swamini Vato</div><a class="row svrow" href="#sv"><span class="cover svc" aria-hidden="true"></span><span style="flex:1"><b class="gu">સ્વામીની વાતો</b><small>${ps.length} Prakarans · ${ps.reduce((t,p)=>t+p.vato,0).toLocaleString('en-IN')} vato${done?' · '+done+' read':''}</small></span><span aria-hidden="true">→</span></a>
  ${lp?`<a class="row svcont" href="#issue-${esc(lp.id)}"><span style="flex:1"><small>Continue Swamini Vato · ${pct(lp.id)}% read</small><b class="en">${esc(lp.name)}</b></span><span aria-hidden="true">→</span></a>`:''}`};
const isSGF=id=>{const f=faxIdx&&faxIdx.faxes.find(x=>x.id===id);return f?f.cat==='sarva':/^sarva-/.test(id)}; // a fax of the Sarvanaman Group
const faxesView=async()=>{cur=null;const fx0=await loadFax(),fx={...fx0,cats:fx0.cats.filter(c=>c.id!=='sarva'),faxes:fx0.faxes.filter(f=>f.cat!=='sarva')};let cat=ss.get('pv.faxcat','all');
  app.innerHTML=bar('Faxes')+`<div class="wrap">${fx.cover?`<img class="fxcover" src="${esc(fx.cover)}" alt="Swamishree writing a fax">`:''}<div class="ihead"><h1>Faxes</h1><p>Faxes from Swamishree, kept as written. Oldest first in each category.</p></div>
    <div class="seg fxseg" role="group" aria-label="Category"><button data-cat="all">All</button>${fx.cats.map(c=>`<button data-cat="${esc(c.id)}">${esc(c.name)}</button>`).join('')}</div><div id="fxg" class="fxgrid"></div><div class="foot"></div></div>`;
  const draw=()=>{app.querySelectorAll('[data-cat]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.cat===cat));
    const list=fx.faxes.filter(f=>cat==='all'||f.cat===cat);
    $('fxg').innerHTML=list.length?list.map(f=>`<a class="fxt" href="#fax-${esc(f.id)}">${f.img?`<img src="${esc(faxTh(f))}" alt="Fax" loading="lazy">`:`<span class="fxtx">${esc((f.text||'').slice(0,180))}…</span>`}<span><b>Fax ${f.no}${f.dt?' · '+esc(f.dt):''}</b><small>${esc(catName(f.cat))}${faxLike(f.id)?' · ♥':''}</small></span></a>`).join(''):'<p class="empty">No faxes in this category yet.</p>'};
  app.querySelector('.fxseg').onclick=e=>{const b=e.target.closest('[data-cat]');if(!b)return;cat=b.dataset.cat;ss.set('pv.faxcat',cat);draw()};draw();document.title='Faxes · HP Aachaman'};
/* small fax tools: a pill when the phone is upright, two side columns when it is sideways (CSS picks one; wide layout keeps .vnav) */
const FXI={p:'<path d="M19 12H5M11 6l-6 6 6 6"/>',n:'<path d="M5 12h14M13 6l6 6-6 6"/>',h:'<path d="M12 20S4 15 4 9.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.3C20 15 12 20 12 20z"/>'};
const fxSvg=k=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${FXI[k]}</svg>`;
const faxTools=(f,L,prev,next,at,allH='#faxes')=>{const st=(g,k,l)=>`<button${g?'':' class="edge" disabled'} data-fstep="${g?esc(g.id):''}" aria-label="${l} fax">${fxSvg(k)}</button>`;const P=st(prev,'p','Previous'),N=st(next,'n','Next');
  return `<div class="fxp">${P}<a href="${allH}" aria-label="All faxes">${at?at[0]+' of '+at[1]:'All faxes'}</a>${N}</div>
    <div class="fxs l"><button data-back="1" aria-label="Back">${I.back}</button><span>Fax<br>${f.no}</span>${P}</div>
    <div class="fxs r"><button data-flike="${esc(f.id)}" class="${L?'on':''}" aria-pressed="${!!L}" aria-label="Like this fax">${fxSvg('h')}</button><a href="${allH}" aria-label="All faxes">${at?at[0]+'<small>of '+at[1]+'</small>':'All<small>faxes</small>'}</a>${N}</div>`};
const faxView=async fid=>{cur=null;const fx=await loadFax();const sgf=isSGF(fid),cat=sgf?'sarva':ss.get('pv.faxcat','all');if(sgf)ss.set('pv.sarva','f');const allH=sgf?'#sarva':'#faxes';const list=fx.faxes.filter(f=>cat==='all'?f.cat!=='sarva':f.cat===cat);let k=list.findIndex(f=>f.id===fid);
  const f=fx.faxes.find(x=>x.id===fid);if(!f){app.innerHTML=bar('Fax')+'<div class="wrap"><p class="empty">This fax was not found.</p></div>';return}
  if(k<0)k=0;const prev=list[k-1],next=list[k+1];
  const L=faxLike(f.id);
  app.innerHTML=bar(f.title||'Fax',{sub:faxLabel(f)})+`<div class="wrap fxv"><div class="vtools"><b class="vno">${esc(catName(f.cat))} <small>${list.length>1?(k+1)+' of '+list.length:''}</small></b>
    <button class="vb${L?' on':''}" data-flike="${esc(f.id)}" aria-pressed="${!!L}">${L?'♥ Liked':'♡ Like'}</button></div>
    ${f.sample?'<p class="hint">This is a sample page to show the layout. Your real faxes will replace it.</p>':''}
    ${f.imgs.length?`<div class="fximg" id="fximg">${f.imgs.map((u,i)=>`<img src="${esc(u)}" alt="Fax page ${i+1}">`).join('')}</div>${faxCap(f)}<p class="hint">${f.imgs.length>1?f.imgs.length+' pages · ':''}Pinch or double-tap the fax to zoom.</p>`:''}
    ${f.text?`<div class="txt fxtext">${faxText(f.text)}</div>${f.imgs.length?'':faxCap(f)}`:''}
    ${L&&L.tags.length?`<div class="hrow">${L.tags.map(t=>`<span class="tagp">${esc(t)}</span>`).join('')}</div>`:''}
    <div class="vnav"><button class="ib${prev?'':' edge'}" data-fstep="${prev?esc(prev.id):''}" aria-label="Previous fax">←</button><a class="vmid" href="${allH}">All faxes</a><button class="ib${next?'':' edge'}" data-fstep="${next?esc(next.id):''}" aria-label="Next fax">→</button></div>${faxTools(f,L,prev,next,list.length>1?[k+1,list.length]:null,allH)}</div>`;
  document.title=(f.title||'Fax')+' · HP Aachaman';
  const box=$('fximg')||app.querySelector('.fxv');let z=1;if($('fximg'))box.ondblclick=()=>{z=z>1?1:2.2;box.querySelectorAll('img').forEach(i=>i.style.width=(z*100)+'%')};
  {let tx=null,ty=0;box.parentNode.addEventListener('touchstart',e=>{if(e.touches.length!==1||z>1){tx=null;return}tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
   box.parentNode.addEventListener('touchend',e=>{if(tx==null)return;const t=e.changedTouches[0],dx=t.clientX-tx,dy=t.clientY-ty;tx=null;if(Math.abs(dx)>70&&Math.abs(dy)<45&&(visualViewport?visualViewport.scale<=1.01:true)){const g=dx<0?next:prev;if(g)location.hash='fax-'+g.id}},{passive:true})}};
const toggleFaxLike=fid=>{const L=faxLike(fid);if(L){LIKES=LIKES.filter(x=>x!==L);say('Removed from liked faxes')}else{const f=faxIdx.faxes.find(x=>x.id===fid);LIKES.push({id:'lk'+Date.now().toString(36),issue:'fax',fax:fid,b:'',n:0,t:(f&&(f.title||''))+' '+catName(f&&f.cat),tags:[],ts:Date.now()});likedSay()}saveLikes()};
app.addEventListener('click',e=>{const a=e.target.closest('[data-flike]');if(a){const id=a.dataset.flike;toggleFaxLike(id);if(app.querySelector('.fxv .hrow')){faxView(id);return}const on=!!faxLike(id);app.querySelectorAll('[data-flike]').forEach(b=>{b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);if(b.classList.contains('vb'))b.textContent=on?'♥ Liked':'♡ Like'});return}
  const st=e.target.closest('[data-fstep]');if(st){if(st.dataset.fstep)location.hash='fax-'+st.dataset.fstep;return}});
addEventListener('keydown',e=>{if(!location.hash.startsWith('#fax-')||sheet.classList.contains('on'))return;const b=app.querySelector(`[data-fstep][aria-label^="${e.key==='ArrowRight'?'Next':e.key==='ArrowLeft'?'Previous':'x'}"]`);if(b&&b.dataset.fstep)location.hash='fax-'+b.dataset.fstep});
const svView=async()=>{cur=null;const ix=await loadSV();const ps=ix.prakarans;
  app.innerHTML=bar('Swamini Vato')+`<div class="wrap"><div class="ihead"><h1 class="gu">સ્વામીની વાતો</h1><p>Talks of Gunatitanand Swami · ${ps.length} Prakarans</p></div>${ix.idx?`<a class="row gidx" href="#sv-index"><span class="cover svc" aria-hidden="true"></span><span style="flex:1"><b>Index</b><small>Shabdarth · People · Prasangs · Topics</small></span><span class="arr" aria-hidden="true">→</span></a>`:''}
  <div class="issues">${ps.map(p=>`<a class="row" href="#issue-${esc(p.id)}"><span class="pnum">${p.n}</span><span style="flex:1"><b class="en">${esc(p.name)}</b><small class="gu">${esc(p.theme)}</small>${libPct(p.id)?`<span class="mini"><i style="width:${libPct(p.id)}%"></i></span>`:''}</span>${libPct(p.id)?`<small class="pc">${libPct(p.id)>=99?'Read':libPct(p.id)+'%'}</small>`:''}</a>`).join('')}</div><div class="foot"></div></div>`;
  document.title='Swamini Vato · HP Aachaman'};
const gwHTML=(b,bid)=>{let o='',pos=0;(b.f||[]).forEach((f,i)=>{if(f[0]<pos)return;o+=esc(b.x.slice(pos,f[0]))+`<span class="gw" role="button" tabindex="0" data-gw="${bid}|${i}">${esc(b.x.slice(f[0],f[1]))}</span>`;pos=f[1]});return o+esc(b.x.slice(pos))};
const xrHTML=(b,bid)=>b.xr&&b.xr.length?`<span class="gxr">See also: ${b.xr.map((r,i)=>`<button type="button" class="gw" data-gx="${bid}|${i}">${esc(SVI?gxName(r):'…')}</button>`).join(' · ')}</span>`:'';
const blockHTML=(b,bid)=>{
  if(b.f&&b.f.length&&cur&&(isJB(cur)||isGB(cur)))return `<p${b.k==='v'||b.k==='h'?` class="${b.k}"`:''} data-b="${bid}">${gwHTML(b,bid).replace(/\[\?(.+?)\?\]/g,'<mark class="unsure" title="Please check this word">$1</mark>')}</p>`;
  if(b.f&&b.f.length&&cur&&isSV(cur)&&!isND(cur)){const x=gwHTML(b,bid)+(b.xr?xrHTML(b,bid):'');const cls=b.k==='v'?'v':'';return b.n?`<p class="vat" data-b="${bid}" id="v${b.n}">${x}</p>`:`<p${cls?` class="${cls}"`:''} data-b="${bid}">${x}</p>`}
  if(b.xr&&cur&&isSV(cur)&&!isND(cur)&&b.n)return `<p class="vat" data-b="${bid}" id="v${b.n}">${esc(b.x)}${xrHTML(b,bid)}</p>`;
  const x=esc(b.x).replace(/\{\{pg:(\d+)\}\}/g,(m,p)=>`<span class="pg" id="pg-${p}"></span>`).replace(/\[\?(.+?)\?\]/g,'<mark class="unsure" title="Please check this word">$1</mark>');
  const cls=cur&&isSE(cur)&&SEDT.test(toAsc(b.x))?'dpl':b.k==='v'?'v':b.k==='b'?'b':b.k==='h'?'h':b.k==='c'?'c':'';
  if(b.n)return `<p class="vat" data-b="${bid}" id="v${b.n}">${x}</p>`;
  return `<p${cls?` class="${cls}"`:''} data-b="${bid}">${x}</p>`;
};
const vatGrid=is=>{const ns=is.articles[0].blocks.filter(b=>b.n).map(b=>b.n);return `<div class="vgrid">${ns.map(n=>`<a href="#issue-${esc(is.id)}--v${n}" data-goto="v${n}">${n}</a>`).join('')}</div>`};
const svHead=is=>`<p class="svsub gu">${esc(is.theme)}</p><p class="hint">${is.articles[0].blocks.filter(b=>b.n).length} vato · one vat at a time: use ← → or swipe. Tap the vat number to jump.</p>`;
const tocHTML=(is,ex,here)=>is.articles.map(a=>{const ps=(ex.prasangs||[]).filter(p=>p.issue===is.id&&p.b.split('-')[0]===a.id);
  return `<li${a.id===here?' class="here"':''}><a class="tt" data-goto="${esc(a.id)}" href="#issue-${esc(is.id)}--${esc(a.id)}">${esc(a.title)}${a.id===here?'<span class="youare">You are here</span>':''}</a>
    ${a.subs&&a.subs.length?`<div class="ts">${a.subs.map(esc).join('<br>')}</div>`:''}</li>`}).join('');
const hasC=b=>!!((b.items&&b.items.length)||b.book||(b.pdfs&&b.pdfs.length));
const issueView=async(id,opt={})=>{
  hitOnce('i'+id,'iss_'+id);
  const is=await loadIssue(id);if(isSV(is)&&!isND(is))try{await loadSVI()}catch(e){}const ex=await loadExtras();cur=is;hlFix(is);if(!opt.jump){store.set(K.last,id)}markSeen(id);
  if(isSV(id)&&!isND(id))store.set('pv.svlast',id);
  if(isGS(id))await loadPV();const sv=isSV(id),pp=isPP(id);let l=sv?(await loadSV()).prakarans:pp?(isGS(id)?(()=>{for(const x of pvIdx.sections)for(const u of x.subs)if((u.items||[]).some(i=>i.id===id))return [...u.items].reverse();return []})():[...(await loadPP()).books].reverse()):await loadLib();if(sv)l=[...l].reverse();const ix=l.findIndex(x=>x.id===id);const newer=ix>0?l[ix-1]:null,older=ix>=0?l[ix+1]:null;
  const arts=sv?svArts(is):is.articles.map((a,k)=>{const nx=is.articles[k+1];return `<section class="art" id="${esc(a.id)}">${pp?'':`<h2>${esc(a.title)}</h2>${(a.subs||[]).map(s=>`<div class="sub">${esc(s)}</div>`).join('')}`}${isSV(is)?'':isPP(is)?`<div class="vtools"><span id="pplk" style="display:contents">${ppLikeHTML(is.id)}</span></div><button class="lnk" data-link="${esc(a.id)}">${I.share} Share link to this ${itemWord(is)}</button>`:`${canLikeArt(is)?`<div class="vtools favl" data-al="${esc(a.id)}">${artLikeHTML(a.id)}</div>`:''}<button class="lnk" data-link="${esc(a.id)}">${I.share} Share link to this article</button>`}
    <div class="txt">${a.blocks.map((b,i)=>blockHTML(b,a.id+'-'+i)).join('')}</div>
    ${nx&&!isSV(is)?`<button class="nextart" data-goto="${esc(nx.id)}"><small>Next article</small><b>${esc(nx.title)}</b><span aria-hidden="true">→</span></button>`:''}</section>`}).join('');
  const extra=`<button class="ib" data-do="index" aria-label="Contents">${I.list}</button><button class="ib" data-do="speak" aria-label="Read aloud">${I.speak}</button><button class="ib" data-do="look" aria-label="Text size and theme">Aa</button><button class="ib pen${pen?' on':''}" data-do="pen" aria-label="Underline with finger or pen" aria-pressed="${pen}">${I.pen}</button>`;
  const pa=pp&&is.articles[0],pcr=crumbFor(is),pcoll=(()=>{const c=pcr.filter(x=>!String(x[1]).includes('~'));return c.length>1?c[c.length-1][0]:''})();
  const pu=isPR(is),lastNo=pu&&l.length?puNo(l[0]):0;
  app.innerHTML=bar(issueName(is),{sub:pu?(isSE(is)&&pcoll?pcoll+' · ':'')+'Prasang '+puNo(is)+' of '+lastNo:'',extra:pp?extra.replace(/<button class="ib" data-do="index"[^>]*>.*?<\/button>/,''):extra,prog:true})+`<div class="wrap"><div class="ihead">${crumbs(pcr)}${pa?`${pu&&puAuto(pa.title)?'':`<h1 class="gu pph">${esc(pa.title)}</h1>`}<p${pu?' hidden':''}>${esc([pcoll,...(pa.subs||[])].filter(Boolean).filter((x,k,A)=>A.indexOf(x)===k).join(' · '))}</p>`:`<h1 class="en">${esc(issueName(is))}</h1>${is.vol?`<p>${esc(volText(is.vol))}</p>`:''}`}</div>
    ${isSV(is)?svHead(is):isPP(is)?'':`<h3 class="cap">Contents</h3><ol class="toc" id="toc">${tocHTML(is,ex,null)}</ol>`}${arts}
    ${pu?`<div class="vnav">${older?`<a class="ib" data-nav="prev" href="#issue-${esc(older.id)}" aria-label="Previous prasang">←</a>`:'<span class="ib edge" aria-hidden="true">←</span>'}<a class="vmid" href="#${esc(pcr[pcr.length-1][1])}">${puNo(is)} / ${lastNo}</a>${newer?`<a class="ib" data-nav="next" href="#issue-${esc(newer.id)}" aria-label="Next prasang">→</a>`:'<span class="ib edge" aria-hidden="true">→</span>'}</div><div class="foot"></div></div>`:`<div class="end">End of ${esc(sv&&!isND(is)?'Prakaran '+svNum(is):issueName(is))}</div>
    <div class="issnav">${older?`<a data-nav="prev" href="#issue-${esc(older.id)}"><small>${sv||pp?'← Previous':'← Older issue'}</small><b>${esc(issueName(older))}</b></a>`:'<span></span>'}${newer?`<a data-nav="next" href="#issue-${esc(newer.id)}" style="text-align:end"><small>${sv||pp?'Next →':'Newer issue →'}</small><b>${esc(issueName(newer))}</b></a>`:'<span></span>'}</div></div>`}`;
  document.title=issueName(is)+' · HP Aachaman';
  paintHL();wideView();
};
const svArts=is=>{const a=is.articles[0],gs=[];let pre=[];
  a.blocks.forEach((b,i)=>{const h=blockHTML(b,a.id+'-'+i);if(b.n){gs.push({n:b.n,html:pre.join('')+h});pre=[]}else if(b.k==='h'||pre.length||!gs.length)pre.push(h);else gs[gs.length-1].html+=h});
  if(pre.length&&gs.length)gs[gs.length-1].html+=pre.join('');
  const N=gs.length;svN=gs.map(g=>g.n);
  return `<section class="art sva" id="a1"><h2>${esc(a.title)}</h2><div class="txt">${gs.map(g=>`<section class="vatc" data-v="${g.n}" hidden><div class="vtools"><b class="vno">Vat ${g.n} <small>of ${N}</small></b>${likeBtns(is.id,g.n)}</div>${g.html}</section>`).join('')}</div></section>
  <div class="vnav" id="vnav"><button class="ib" data-vstep="-1" aria-label="Previous vat">←</button><button class="vmid" data-do="index" id="vmid">Vat</button><button class="ib" data-vstep="1" aria-label="Next vat">→</button></div>`};
let svN=[],svAt=0;
const likeBtns=(iss,n)=>{const L=likeOf(iss,n);return `<button class="vb${L?' on':''}" data-like="${n}" aria-pressed="${!!L}">${L?'♥ Liked':'♡ Like'}</button>`};
const showVat=(n,top=true)=>{if(!cur||!isSV(cur))return;const k=svN.indexOf(n);if(k<0)return;svAt=k;
  app.querySelectorAll('section.vatc').forEach(s=>{s.hidden=+s.dataset.v!==n});
  const m=$('vmid');if(m)m.innerHTML=`Vat ${n} <small>of ${svN.length}</small>`;
  app.querySelectorAll('[data-vstep]').forEach(b=>{const d=+b.dataset.vstep;const end=d<0?k===0:k===svN.length-1;b.classList.toggle('edge',end)});
  app.querySelectorAll('.end,.issnav').forEach(e=>e.style.display=k!==svN.length-1?'none':'');
  if(top&&twoOn())twoBox().scrollLeft=0;else if(top){const sec=app.querySelector(`section.vatc[data-v="${n}"]`);if(sec){const y=sec.getBoundingClientRect().top+scrollY-62;scrollTo(0,k===0?0:Math.max(0,y))}}onScroll()};
const vatForBlock=b=>{const el=app.querySelector(`[data-b="${CSS.escape(b)}"]`);const s=el&&el.closest('section.vatc');return s?+s.dataset.v:null};
const stepVat=d=>{if(!cur||!isSV(cur))return;const k=svAt+d;
  if(k<0){const p=svNum(cur)-1;if(p>=1&&!isND(cur)){location.hash='issue-sv-'+String(p).padStart(2,'0')}else say('This is the first vat');return}
  if(k>=svN.length){const p=svNum(cur)+1;if(svIdx&&svIdx.prakarans.some(x=>x.n===p)){location.hash='issue-sv-'+String(p).padStart(2,'0')}else say('This is the last vat');return}
  showVat(svN[k])};
const toggleLike=n=>{const iss=cur.id;const L=likeOf(iss,n);
  if(L){LIKES=LIKES.filter(x=>x!==L);say('Removed from liked vato')}
  else{const sec=app.querySelector(`section.vatc[data-v="${n}"]`);const p=sec&&sec.querySelector('p.vat');const t=sec?[...sec.querySelectorAll('[data-b]')].map(e=>e.textContent).join('\n'):'';
    LIKES.push({id:'lk'+Date.now().toString(36),issue:iss,n,b:p?p.dataset.b:'a1-0',t:t.slice(0,600),tags:[],ts:Date.now()});likedSay()}
  saveLikes();redrawLike(n)};
const redrawLike=n=>{const sec=app.querySelector(`section.vatc[data-v="${n}"] .vtools`);if(sec)sec.innerHTML=`<b class="vno">Vat ${n} <small>of ${svN.length}</small></b>${likeBtns(cur.id,n)}`};
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.classList&&e.target.classList.contains('gw')&&e.target.tagName==='SPAN'){e.preventDefault();e.target.click()}});app.addEventListener('click',e=>{{const gw=e.target.closest('[data-gw],[data-gx]');if(gw&&cur){const sel=getSelection();if(sel&&String(sel).trim().length>1)return;const [bid,i]=(gw.dataset.gw||gw.dataset.gx).split('|');const [aid,bi]=bid.split('-');const a=cur.articles.find(x=>x.id===aid);const b=a&&a.blocks[+bi];if(b){e.preventDefault();e.stopPropagation();if(gw.dataset.gw)gCard(b.f[+i][2],gw.textContent);else gCard([b.xr[+i]],gw.textContent)}return}}{const al=e.target.closest('[data-alike]');if(al&&cur){artToggle(al.dataset.alike);return}}if(e.target.closest('[data-pplike]')&&cur){ppToggle();return}
  const lb=e.target.closest('[data-like]');if(lb&&cur){toggleLike(+lb.dataset.like);return}
  
  const st=e.target.closest('[data-vstep]');if(st){stepVat(+st.dataset.vstep)}});
addEventListener('keydown',e=>{if(!cur||!isSV(cur)||sheet.classList.contains('on')||/INPUT|TEXTAREA/.test(document.activeElement&&document.activeElement.tagName))return;
  if(e.key==='ArrowRight'){e.preventDefault();stepVat(1)}if(e.key==='ArrowLeft'){e.preventDefault();stepVat(-1)}});
{let sx=null,sy=0;app.addEventListener('touchstart',e=>{if(e.touches.length!==1){sx=null;return}sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
 app.addEventListener('touchend',e=>{if(sx==null||!cur||!isPP(cur))return;const t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;sx=null;const sl=getSelection();if(sl&&!sl.isCollapsed)return;
  if(Math.abs(dx)>80&&Math.abs(dy)<45&&(visualViewport?visualViewport.scale<=1.01:true)){const a=app.querySelector(`[data-nav="${dx<0?'next':'prev'}"]`);if(a){say(dx<0?'Next '+itemWord(cur)+' →':'← Previous '+itemWord(cur),1200);location.hash=a.getAttribute('href').slice(1)}}},{passive:true})}
{let tx=null,ty=0;app.addEventListener('touchstart',e=>{if(e.touches.length!==1){tx=null;return}tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
 app.addEventListener('touchend',e=>{if(tx==null||!cur||!isSV(cur))return;const t=e.changedTouches[0],dx=t.clientX-tx,dy=t.clientY-ty;tx=null;
  if(Math.abs(dx)>70&&Math.abs(dy)<45&&getSelection().isCollapsed&&!e.target.closest('.vgrid'))stepVat(dx<0?1:-1)},{passive:true})}
const restoreReading=id=>{
  if(isSV(id)){const p=store.get(K.pos,{})[id];const n=(p&&vatForBlock(p.b))||svN[0];showVat(n);return Promise.resolve()}
  const fr=document.fonts&&document.fonts.ready||Promise.resolve();
  return fr.then(()=>new Promise(res=>requestAnimationFrame(()=>{const p=store.get(K.pos,{})[id];const el=p&&app.querySelector(`[data-b="${CSS.escape(p.b)}"]`);if(el){toEl(el);scrollBy(0,p.d||0)}else scrollTo(0,0);onScroll();res()})));
};

const GUM=['જાન્યુઆરી','ફેબ્રુઆરી','માર્ચ','એપ્રિલ','મે','જૂન','જુલાઈ','ઓગસ્ટ','સપ્ટેમ્બર','ઓક્ટોબર','નવેમ્બર','ડિસેમ્બર'];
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
const SEX={pu:['ગોંડલ','સેવા','ટપાલ'],bs:['સંકલ્પ','ટપાલ','પ્રીતિ'],jb:['નિષ્ઠા','મહિમા','જૂનાગઢ'],all:['સુહૃદભાવ','ગોપીભાવ','1984','Ukai'],pat:['સુહૃદભાવ','ભક્તિ','2024'],sv:['માહાત્મ્ય','મોક્ષ','અક્ષરધામ'],pv:['સુહૃદભાવ','1984','Dec 1978','Ukai','Chhavani'],gr:['નિષ્ઠા','આજ્ઞા','સુહૃદભાવ'],pp:['સરળતા','1982','Dec 1979'],ak:['સેવા','2024','Switzerland']};
const searchView=async()=>{
  cur=null;try{await loadPV()}catch(e){}
  app.innerHTML=bar('Search')+`<div class="wrap"><div class="ihead"><h1>Search</h1></div>
    <div class="seg sseg" role="group" aria-label="Search in"><button data-scope="all">All</button><button data-scope="pat">Patrika</button><button data-scope="sv">Swamini Vato</button><button data-scope="jb">Jaga Bhakta ni Vato</button><button data-scope="pu">Purvashram’s Prasango</button>${pvIdx&&pvIdx.sections.some(x=>x.id==='sevan')?`<button data-scope="bs" class="gu">${OWN.sevan}</button>`:''}<button data-scope="pv">Paravani</button><button data-scope="pp">Pardarshi Paravani</button><button data-scope="ak">Akshar Vani</button><button data-scope="st">Gosthis to Students</button>${pvIdx&&pvIdx.sections.some(x=>x.id==='sarva')?`<button data-scope="sg">${OWN.sarva}</button>`:''}<button data-scope="gr">Granths</button></div>
    <input id="sq" type="search" placeholder="A word, a year (1984) or a place (Ukai)" autocomplete="off" class="field">
    <p class="hint snote" id="snote"></p><div class="sfilt" id="sfilt"></div><div id="shint"></div>
    <p class="hint" id="sinfo"></p><div id="sres"></div></div>`;
  let t,scope=(s0=>['all','pat','sv','jb','pu',...(pvIdx&&pvIdx.sections.some(x=>x.id==='sevan')?['bs']:[]),...(pvIdx&&pvIdx.sections.some(x=>x.id==='sarva')?['sg']:[]),'pv','pp','ak','st','gr'].includes(s0)?s0:'all')(store.get('pv.sscope2','all'));const NOTE={all:`Searches Patrika, Swamini Vato, Jaga Bhakta ni Vato, Purvashram’s Prasango, ${pvIdx&&pvIdx.sections.some(x=>x.id==='sevan')?OWN.sevan+', ':''}Paravani, Pardarshi Paravani, Akshar Vani, Gosthis to Students${pvIdx&&pvIdx.sections.some(x=>x.id==='sarva')?', '+OWN.sarva:''} and Granths.`,pv:'Gosthis and Sadhak Shibirs.'};const IX={};let F={c:'',y1:'',y2:''};
  const drawScope=()=>{app.querySelectorAll('[data-scope]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.scope===scope));const n=$('snote');if(n)n.textContent=NOTE[scope]||''};drawScope();
  app.querySelector('.seg').addEventListener('click',e=>{const b=e.target.closest('[data-scope]');if(!b)return;scope=b.dataset.scope;store.set('pv.sscope2',scope);F={c:'',y1:'',y2:''};drawScope();setup()});
  const collOf=async id=>{if(isSV(id))return issueName(id);if(/^bk-pp-/.test(id)){const d=await loadPP();const f=(d.folders||[]).find(f=>f.items.some(x=>x.id===id));return f?f.name:'Pardarshi Paravani'}
    if(isBK(id)){const d=await loadPV().catch(()=>null);if(d)for(const x of d.sections)for(const u of x.subs)if((u.items||[]).some(i=>i.id===id)||u.book===id)return u.name;return BKN[id]||''}return ''};
  const load=async(sc=scope)=>{if(sc==='all')return loadAll();if(IX[sc])return IX[sc];const l=sc==='sv'?(await loadSV()).prakarans:sc==='pv'?pvBooks((d=>({...d,sections:d.sections.filter(x=>!OWN[x.id])}))(await loadPV())):sc==='ak'||sc==='st'||sc==='jb'||sc==='pu'||sc==='bs'||sc==='sg'?pvBooks((d=>({...d,sections:d.sections.filter(x=>x.id===({ak:'akshar',st:'students',jb:'jaga',pu:'purva',bs:'sevan',sg:'sarva'})[sc])}))(await loadPV())):sc==='pp'?(await loadPP().catch(()=>({books:[]}))).books:sc==='gr'?(await loadGR()).books:await loadLib();
    const docs=[],paras=[];if(sc!=='pat')$('sinfo').textContent='Loading (first time takes a moment)…';
    for(const x of l){try{const is=await loadIssue(x.id);const coll=sc==='pat'?'':await collOf(is.id);
      for(const a of is.articles){const one=isPP(is)||isSV(is);const dt=isJB(is)||isPR(is)?null:dateOf((a.subs||[]).join(' ')+' '+a.title)||(sc==='pat'?{y:is.year,m:is.month}:dateOf(is.vol||''));
        const d={is,a,coll:coll||(sc==='pat'?'Patrika':sc==='sv'?'Swamini Vato':sc==='gr'?'Granths':''),dt,href:'#issue-'+is.id+(one?'':'--'+a.id),title:a.title,ctx:(isJB(is)?OWN.jaga:isPU(is)?OWN.purva:isSE(is)?OWN.sevan:issueName(is))+((a.subs||[]).find(x=>/\d/.test(toAsc(x)))?' · '+(a.subs||[]).find(x=>/\d/.test(toAsc(x))).replace(/^(Pravachan|Gosthi) \d+ · /,''):'')};docs.push(d);
        a.blocks.forEach((b,k)=>paras.push({d,b:a.id+'-'+k,x:plain(b.x)}))}}catch(e){}}
    return IX[sc]={docs,paras}};
  const loadAll=()=>{if(!IX.all){IX.all={docs:[],paras:[],done:0};(async()=>{for(const p of ['pat','sv','jb','pu','bs','pv','pp','ak','st','sg','gr']){try{const r=await load(p);IX.all.docs.push(...r.docs);IX.all.paras.push(...r.paras)}catch(e){}IX.all.done++;if(scope==='all'&&$('sq')){if(IX.all.done===11)setup();else run()}}})()}return IX.all};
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
    const still=scope==='all'&&IX.all&&IX.all.done<7?' · still searching…':'';info.textContent=th.length||hits.length?`${th.length} in titles · ${total} times in the text${still}`:still?'Searching…':'Nothing found. Try a shorter word, or another section.';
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
const readersView=async()=>{cur=null;if(!GATED||!isAdmin()){location.hash='library';return}
  app.innerHTML=bar('Readers')+`<div class="wrap"><div class="ihead"><h1>Readers</h1><p>Only these accounts can open the app.</p></div><div id="rl"><p class="hint">Loading…</p></div>
  <h3 class="cap">Add readers</h3><p class="hint">Paste one or more email addresses, one per line. You can paste name and email columns straight from Excel.</p>
  <textarea id="radd" rows="5" class="field" style="height:auto;padding:10px;font-size:15px"></textarea><p><button class="ib pri" id="raddb" style="padding:0 18px">Add</button></p><div class="foot"></div></div>`;
  const draw=async()=>{let L=[];try{L=await PSync.readers()}catch(e){$('rl').innerHTML='<p class="empty">Could not load the list: '+esc(e&&e.code||e)+'</p>';return}L.sort((a,b)=>a.email.localeCompare(b.email));
    $('rl').innerHTML=`<p class="hint">${L.length} reader${L.length===1?'':'s'}</p><div class="issues">${L.map(r=>`<div class="row"><span style="flex:1"><b>${esc(r.name||r.email)}</b>${r.name?`<small>${esc(r.email)}</small>`:''}</span><button class="vb" data-rrm="${esc(r.email)}">Remove</button></div>`).join('')}</div>`};
  app.onclick=async e=>{const b=e.target.closest('[data-rrm]');if(b){if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Tap again to remove';return}await PSync.removeReader(b.dataset.rrm);say('Removed');draw();return}
    if(e.target.id==='raddb'){const lines=$('radd').value.split(/\n/);let n=0;for(const l of lines){const m=l.match(/[^\s<>,;]+@[^\s<>,;]+\.[a-z]{2,}/i);if(!m)continue;const name=l.replace(m[0],'').replace(/[\t,;<>]+/g,' ').trim();await PSync.addReader(m[0],name);n++}
      $('radd').value='';say(n?`Added ${n}`:'No email address found');draw()}};
  window.addEventListener('hashchange',()=>{app.onclick=null},{once:true});draw();document.title='Readers · HP Aachaman'};
const sha8=async str=>[...new Uint8Array(await crypto.subtle.digest('SHA-1',new TextEncoder().encode(str)))].slice(0,8).map(b=>b.toString(16).padStart(2,'0')).join('');
const rawJ=async p=>JSON.parse(await cget(p));
const GEMINI=`Convert this Gujarati PDF into clean Unicode Gujarati plain text, exactly as written. Do not summarise, translate, correct or rephrase anything.

Rules:
- Skip the cover page, the અનુક્રમણિકા (index) pages and all page numbers.
- Start each pravachan / sabha with a line in this exact form:
### DD-MM-YYYY | <time or place> | <short topic>
- After that, write the body paragraph by paragraph, with one blank line between paragraphs. Join lines that were only wrapped by the page width, and join paragraphs that continue across a page break.
- Keep જય lines, પત્ર : lines and any સ્વાધ્યાય: section with its • bullets as they are.
- If a word is unreadable, write it as [?word?].
- Return everything as one .txt file.`;
const MON3=['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
/* Text copied from a page keeps the page's own line ends. If a pravachan looks like that (lines of one even width, many stopping mid-sentence), join its lines back into paragraphs. */
const LEND=/[.!?’”"'…:॥।)\]*]$/;
const unwrap=bl=>{const len=s=>s.replace(/\p{M}/gu,'').length,strip=b=>{if(!('gap' in b))return b;const {gap,...r}=b;return r},P=bl.filter(b=>b.k==='p');const same=()=>bl.map(strip);
  if(P.length<8)return same();const L=P.map(b=>len(b.x)).sort((a,b)=>a-b),W=L[Math.floor(L.length*.9)],max=L[L.length-1];
  if(W<25||W>130||max>W*1.35||L.filter(n=>n>=W*.75).length<L.length*.45||P.filter(b=>!LEND.test(b.x)).length<L.length*.35)return same();
  const gaps=P.filter(b=>b.gap).length,useGap=gaps>0&&gaps<P.length*.6;const out=[];let pv=null;
  for(const b of bl){const o=out[out.length-1];
    const join=pv&&pv.k==='p'&&b.k==='p'&&!(useGap&&b.gap)&&!/^[•\-–*▪●]|^\(?[\d૦-૯]+[.)]\s/.test(b.x)&&(LEND.test(pv.x)?len(pv.x)>=W*.8:len(pv.x)>=W*.55);
    if(join)o.x+=' '+b.x;else out.push({...strip(b)});pv=b}
  return out};
const parseTxt=(txt,fname)=>{txt=txt.replace(/\r/g,'').replace(/૫\.પૂ/g,'પ.પૂ');const secs=txt.split(/^### /m);const out=[];
  const mk=(head,body)=>{let [date,when,topic]=head.split('|').map(x=>(x||'').trim());let dt='',m=date.match(/^(\d{1,2})[-./](\d{1,2})[-./](\d{4})$/);
    if(m)dt=`${+m[1]} ${MON3[+m[2]]} ${m[3]}`;else if(date){topic=topic||date}
    const title=(topic||fname||'Pravachan').split(/[,.]/)[0].trim().slice(0,80)||'Pravachan';
    let gap=false;const raw=[];for(const l0 of body.split('\n')){const l=l0.trim();if(!l){gap=true;continue}raw.push(/^સ્વાધ્યાય\s*[:ઃ]?$/.test(l)?{k:'h',x:'સ્વાધ્યાય'}:{k:'p',x:l,gap});gap=false}
    const blocks=unwrap(raw);
    return {title,dt,when,blocks}};
  if(secs.length<2){out.push(mk('|'+'|'+(fname||''),txt))}else for(const s of secs.slice(1)){const i=s.indexOf('\n');out.push(mk(i<0?s:s.slice(0,i),i<0?'':s.slice(i+1)))}
  return out.filter(x=>x.blocks.length)};
const slug=s=>(s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40))||('f'+Date.now().toString(36));
const toDataURL=f=>new Promise((res,rej)=>{const img=new Image();img.onload=()=>{let w=img.naturalWidth,h=img.naturalHeight;const s=Math.min(1,1600/Math.max(w,h));w=Math.round(w*s);h=Math.round(h*s);
  const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);let q=.85,u=c.toDataURL('image/jpeg',q);while(u.length>590000&&q>.5){q-=.08;u=c.toDataURL('image/jpeg',q)}URL.revokeObjectURL(img.src);res(u)};img.onerror=rej;img.src=URL.createObjectURL(f)});
const GMN=['જાન્યુઆરી','ફેબ્રુઆરી','માર્ચ','એપ્રિલ','મે','જૂન','જુલાઈ','ઑગસ્ટ','સપ્ટેમ્બર','ઑક્ટોબર','નવેમ્બર','ડિસેમ્બર'];
const guD=n=>String(n).replace(/\d/g,d=>'૦૧૨૩૪૫૬૭૮૯'[d]);
const GEMINI_P=`These are the pages of one monthly issue of a Gujarati magazine (screenshots, a PDF or a screen recording). Copy the articles into clean Unicode Gujarati text, exactly as printed. Do not summarise, translate, correct or rephrase anything.

Include every article. Skip the cover, the page-2 preface/editorial, photo-only pages, advertisements and boxed side quotes.

Write each article in this format:
# <article title>
## <line under the title, e.g. the date/topic line or the "આશિષ" line> (one ## line each, keep them as printed)
@page <printed page number>   (put this line where each new printed page starts)
<paragraph>
<blank line>
<paragraph>

Other rules:
- In-article sub-headings (e.g. પ્રસંગ-૧) start with ### .
- Verse / kirtan lines start with > (one line each).
- Bullet points start with - .
- If an article continues on a later page ("અનુસંધાન પાન …"), join the continuation into that article, with its @page line.
- Join lines that were only wrapped by the column width.
- If a word is unreadable, write it as [?word?].
- Return everything as one .txt file.`;
const parseIssueTxt=txt=>{const TERM=['.','!','?','’','”','…','***',':','-'];const arts=[];let a=null,pend=null;
  for(let line of txt.replace(/\r/g,'').split('\n')){if(!line.trim())continue;
    if(line.startsWith('# ')){a={title:line.slice(2).trim(),subs:[],pages:[],blocks:[]};arts.push(a);pend=null;continue}
    if(!a){a={title:'',subs:[],pages:[],blocks:[]};arts.push(a)}
    const mark=()=>{const m=pend?`{{pg:${pend}}}`:'';pend=null;return m};
    if(line.startsWith('### ')){a.blocks.push({k:'h',x:mark()+line.slice(4).trim()});continue}
    if(line.startsWith('## ')){a.subs.push(line.slice(3).trim());continue}
    const pm=line.match(/^@page\s+(\d+)/);if(pm){pend=+pm[1];a.pages.push(pend);continue}
    if(line.startsWith('@'))continue;
    let k='p';if(line.startsWith('> ')){k='v';line=line.slice(2)}else if(line.startsWith('- ')){k='b';line=line.slice(2)}
    const L=a.blocks[a.blocks.length-1],mk=mark();
    if(k==='p'&&L&&L.k==='p'&&!TERM.some(t=>L.x.trimEnd().endsWith(t)))L.x+=' '+mk+line;
    else if(k==='v'&&L&&L.k==='v'&&!mk)L.x+='\n'+line;else a.blocks.push({k,x:mk+line})}
  return arts.filter(x=>x.blocks.length).map((x,i)=>({id:'a'+(i+1),title:x.title||'લેખ '+(i+1),subs:x.subs,pages:x.pages,blocks:x.blocks}))};
const MGLOG='manage/log.json',MGCH='manage/changes.json';
const mgReset=()=>{SERVED.clear();lib=null;extras=null;pvIdx=null;faxIdx=null;grIdx=null;ppIdx=null;svIdx=null;for(const k in PK)delete PK[k];for(const k in cache)delete cache[k];};
const tryPut=async(path,str,h)=>{let err=null;for(let t=0;t<3;t++){try{await PSync.putContent(path,str,h);return}catch(e){err=e;try{await PSync.refresh()}catch(x){}await new Promise(r=>setTimeout(r,2000*(t+1)))}}throw err};
/* a JSON file that may not exist yet; any other failure is an error, so a list is never overwritten by an empty one */
const jget=async(p,d)=>{let t;try{t=await PSync.content(p)}catch(e){if(/^missing/.test(String(e&&e.message)))return d;throw e}return JSON.parse(t)};
/* adds hashes to the newest list, so two managers saving close together don't undo each other */
const metaAdd=async add=>{const m=await PSync.meta();Object.assign(m,add);await PSync.setMeta(m);cmT=Date.now();CMETA=m;store.set('pv.cmeta',m)};
const mgPut=async(files0,msg,o={})=>{const files=stSplit(files0);const meta=await PSync.meta(),kind=o.kind||(/^(Edited|Fixed|Applied)/.test(msg||'')?'edit':'other');const add={},ed=[];let V=null;
  const log=files.length?await jget(MGLOG,[]):[];
  try{for(const [path,obj] of files){const str=typeof obj==='string'?obj:JSON.stringify(obj);const h=await sha8(str);
    if(verOK(path)&&meta[path]&&meta[path]!==h){if(!V)V=await jget(VERF,{});const old=await verKeep(V,path,kind,msg,/^Edited/.test(msg||''));if(old&&/^Edited/.test(msg||''))ed.push(...await edDiff(path,JSON.parse(old),JSON.parse(str)));
      if(kind!=='edit'&&!(old&&onlyAdds(path,old,str)))V[path].hand=Date.now();await PSync.putContent(VERF,JSON.stringify(V),'')}
    await tryPut(path,str,h);add[path]=h;if(!log.includes(path))log.push(path)}
    if(files.length)await PSync.putContent(MGLOG,JSON.stringify(log),'')}
  finally{if(Object.keys(add).length)await metaAdd(add)}
  if(ed.length)await PSync.putContent(FXLOG,JSON.stringify([...ed,...await jget(FXLOG,[])].slice(0,3000)),'');
  if(msg)await mgNote(msg);
  if(files0.some(([p])=>p==='paravani/index.json'||p==='faxes/index.json'))await mgAcl(files0);mgReset()};
const mgNote=async msg=>{const ch=await jget(MGCH,[]);ch.unshift({t:Date.now(),m:msg});await PSync.putContent(MGCH,JSON.stringify(ch.slice(0,40)),'')};
/* ---------- earlier versions: the last 3 texts of each book, in content files '<file>~v0' to '~v2' (as private as the book itself) ----------
   manage/versions.json = {path:{cur:{t,k,m}, old:[{s:slot,t,m,until}] newest first, up:last upload, hand:last change that can't be put back by itself}} */
const VERF='manage/versions.json';const verOK=p=>/^(books\/|sv\/sv-|issues\/\d)/.test(p)&&!/~/.test(p);
const sameDay=(a,b)=>new Date(a).toDateString()===new Date(b).toDateString();
/* call before writing a book. Corrections made on one day count as one version */
const verKeep=async(V,path,kind,msg,need)=>{const E=V[path]||(V[path]={old:[]}),now=Date.now();const join=kind==='edit'&&E.old[0]&&E.cur&&E.cur.k==='edit'&&sameDay(E.cur.t,now);let old=null;
  if(!join||need){old=await PSync.content(path);JSON.parse(old)}
  if(!join){let s=[0,1,2].find(i=>!E.old.some(x=>x.s===i));if(s==null)s=E.old.pop().s;await tryPut(path+'~v'+s,old,'');E.old.unshift({s,t:E.cur?E.cur.t:0,m:E.cur?E.cur.m:'',until:now})}
  E.cur={t:now,k:kind,m:msg||''};if(kind==='upload')E.up=now;return old};
/* ---------- comparing two texts of a book ---------- */
const nz=x=>String(x||'').replace(/\s+/g,' ').trim();
const unitsOf=(p,d)=>/\/pk-/.test(p)?Object.entries(d).map(([id,x])=>[id,x.articles||[]]):[[p.split('/').pop().replace('.json',''),d.articles||[]]];
const parasOf=(p,d)=>unitsOf(p,d).flatMap(([id,A])=>A.flatMap(a=>a.blocks.map(b=>({id,a:a.id,title:a.title,x:nz(b.x)}))));
/* paragraphs of A that are not in B */
const parasLost=(A,B)=>{const m=new Map();for(const x of B)m.set(x.x,(m.get(x.x)||0)+1);return A.filter(x=>{const n=m.get(x.x)||0;if(n){m.set(x.x,n-1);return false}return !!x.x})};
const onlyAdds=(p,a,b)=>{if(!/\/pk-/.test(p))return false;a=JSON.parse(a);b=JSON.parse(b);return Object.keys(a).every(k=>b[k]&&JSON.stringify(a[k])===JSON.stringify(b[k]))};
const artKey=a=>sha8(a.blocks.map(b=>nz(b.x)).join('\n'));
/* what an Edit in Manage changed, written like the Fix log so a later upload can put it back */
const edDiff=async(p,a,b)=>{const out=[],A=new Map(unitsOf(p,a)),base={t:Date.now(),who:fxWho(),p};
  for(const [id,L] of unitsOf(p,b)){const O=A.get(id);if(!O)continue;for(const n of L){const o=O.find(x=>x.id===n.id);if(!o)continue;
    if(o.title!==n.title)out.push({...base,id,a:n.id,tf:o.title,tt:n.title});
    if(o.blocks.length===n.blocks.length)n.blocks.forEach((x,i)=>{if(x.x!==o.blocks[i].x)out.push({...base,id,b:n.id+'-'+i,from:o.blocks[i].x,to:x.x})});
    else out.push({...base,id,a:n.id,whole:1,fh:await artKey(o),th:await artKey(n)})}}return out};
/* moves the word positions (meanings, footnotes) of a paragraph to its new text */
const reF=(blk,old,nx)=>{if(blk.f&&blk.f.length){let d=0;blk.f=blk.f.map(f=>{const w=old.slice(f[0],f[1]);let best=-1;for(let p=nx.indexOf(w);p>=0;p=nx.indexOf(w,p+1)){if(best<0||Math.abs(p-f[0]-d)<Math.abs(best-f[0]-d))best=p}if(best<0)return null;d=best-f[0];return [best,best+w.length,...f.slice(2)]}).filter(Boolean)}};
/* ---------- upload: puts corrections made in the app back into a new file ---------- */
const upKeep=async(path,nw,cur,L)=>{if(/\/pk-/.test(path))for(const k in cur)if(!nw[k])nw[k]=cur[k];
  const U=new Map(unitsOf(path,nw)),C=new Map(unitsOf(path,cur)),G=new Map(),miss=[];let n=0,hard=0;
  for(const e of L){if((e.p||fxPath(e.id))!==path)continue;const k=e.id+'|'+(e.whole?'w'+e.a:e.tt!=null?'t'+e.a:e.b);if(!G.has(k))G.set(k,[]);G.get(k).push(e)} // newest first
  for(const g of [...G.values()].sort((a,b)=>(b[0].whole||0)-(a[0].whole||0))){const e=g[0],aid=e.a||String(e.b).split('-')[0];const ca=(C.get(e.id)||[]).find(x=>x.id===aid),na=(U.get(e.id)||[]).find(x=>x.id===aid);if(!ca||ca===na)continue;
    if(e.tt!=null){if(na&&ca.title===e.tt&&na.title!==e.tt&&g.some(x=>x.tf===na.title)){na.title=e.tt;n++}continue}
    if(e.whole){if(await artKey(ca)!==e.th)continue;const k=na?await artKey(na):'';if(k===e.th)continue;if(na&&g.some(x=>x.fh===k)){na.blocks=ca.blocks;n++}else hard++;continue}
    const to=nz(e.to);if(!ca.blocks.some(b=>nz(b.x)===to))continue; // not in the app any more
    if(!na){miss.push(e);continue}if(na.blocks.some(b=>nz(b.x)===to))continue; // the new file already has it
    const F=new Set(g.flatMap(x=>[nz(x.from),nz(x.to)])),i0=+e.b.split('-')[1];let i=na.blocks[i0]&&F.has(nz(na.blocks[i0].x))?i0:na.blocks.findIndex(b=>F.has(nz(b.x)));
    if(i<0){miss.push(e);continue}const b=na.blocks[i],o=b.x;if(b.o==null)b.o=o;b.x=e.to;reF(b,o,e.to);n++}
  return {n,miss,hard,left:parasLost(parasOf(path,cur),parasOf(path,nw)).length}};
/* lists (folders, books, issues, faxes): what was added in the app stays, and so do "AVM only" ticks and folder names */
const idxMerge=(n,c,S,keep)=>{if(Array.isArray(n)){if(!Array.isArray(c))return;const H=new Map(n.filter(x=>x&&x.id!=null).map(x=>[x.id,x]));let prev=null;
    for(const x of c){if(!x||x.id==null)continue;let y=H.get(x.id);if(y)idxMerge(y,x,S,keep);else if(keep){y=x;n.splice(prev?n.indexOf(prev)+1:0,0,y);H.set(x.id,y);S.n++}if(y)prev=y}return}
  if(!n||!c||typeof n!=='object'||typeof c!=='object')return;if(c.avm===true&&n.avm==null)n.avm=true;if(c.otd&&!n.otd){n.otd=c.otd;delete n.ask}if(keep&&(c.items||S.names)&&c.id!=null&&c.name)n.name=c.name;
  const k0=S.n;for(const k in n)if(Array.isArray(n[k]))idxMerge(n[k],c[k],S,keep);if(S.n>k0&&n.items&&typeof n.n==='number')n.n=n.items.length};
const isIdx=p=>/^(paravani|students|jaga|purva|sevan|sarva|pardarshi|granths|faxes|issues|sv)\/(index|new|extras|faxes)\.json$/.test(p);
const UP={};
const mgUpload=()=>mgCrumb([['Overview','manage'],['Upload','']])+mgHead('Upload content','Choose the content files (hpa-content-….json). You can check what will change first.')+`<div id="mgup" class="mgstack"><section class="mgcard mgpad">${mgDrop('upf','.json,application/json','Drop the content files here','Nothing changes in the app until you press Upload.')}</section></div><p class="mgmute" id="upi" role="status"></p>`;
const mgUpInit=()=>mgDropInit('upf',async fs=>{const box=$('mgup');box.innerHTML='';try{await upPlan(fs);upDraw()}catch(e){$('upi').textContent='';box.innerHTML=`<section class="mgcard mgpad mgstack"><b>These files could not be checked</b><p class="mgmute">${esc(MGERR(e))}. Nothing was changed.</p><div class="mgbtns"><button class="mgbtn" type="button" data-mg="upagain">Start again</button></div></section>`}});
const upName=(path,d)=>{const k=path.split('/').pop().replace('.json','');if(/^issues\//.test(path))return 'Patrika '+issueName(k);if(/\/pk-/.test(path)){for(const s of [...(MG.pv.sections||[]).flatMap(s=>s.subs||[]),...(MG.pp.folders||[])])if((s.items||[]).some(i=>packOf(i.id)===k))return s.name;const f=Object.values(d)[0];return f&&f.name||k}if(k==='sv-90')return 'Nididhyaas Vaato';if(/^sv-/.test(k)&&!isVB(k))return 'Swamini Vato · Prakaran '+(+k.slice(3));return d.name||k};
const upPlan=async fs=>{const inf=t=>{const e=$('upi');if(e)e.textContent=t};inf('Reading the files…');const all=new Map();for(const f of fs){let o;try{o=JSON.parse(await f.text())}catch(e){throw new Error(f.name+' is not a content file')}if(!o||typeof o!=='object'||Array.isArray(o)||Object.values(o).some(v=>typeof v!=='string')||!Object.keys(o).length)throw new Error(f.name+' is not a content file');for(const p in o)all.set(p,o[p])}
  const meta=await PSync.meta(),L=await jget(FXLOG,[]),V=await jget(VERF,{}),log=new Set(await jget(MGLOG,[]));UP.R=[];UP.same=0;UP.keep=true;let k=0;
  for(const [path,raw] of all){k++;if(path===VERF||/~v\d$/.test(path))continue;const h=await sha8(raw);if(meta[path]===h){UP.same++;continue}const r={path,raw,h,on:true};
    if(!meta[path]){r.k='new';if(/\.json$/.test(path)&&verOK(path))r.name=upName(path,JSON.parse(raw));UP.R.push(r);continue}
    if(verOK(path)){inf(`Checking ${k} of ${all.size}…`);const cur=JSON.parse(await PSync.content(path)),nw=JSON.parse(raw);r.k='book';r.name=upName(path,nw);Object.assign(r,await upKeep(path,nw,cur,L));const E=V[path]||{};
      if(/^issues\//.test(path)){r.hard+=r.miss.length;r.miss=[]}
      r.odd=r.left>0&&(r.hard>0||(E.hand||0)>(E.up||0)||(log.has(path)&&!E.up&&!L.some(e=>(e.p||fxPath(e.id))===path)));r.str=JSON.stringify(nw);r.kh=await sha8(r.str);if(r.kh===meta[path]){UP.same++;continue}if(r.odd)r.on=false}
    else if(isIdx(path)){const cur=JSON.parse(await PSync.content(path));r.k='list';for(const keep of [0,1]){const nw=JSON.parse(raw),S={n:0,names:/^granths/.test(path)};
        if(/extras/.test(path)){if(keep)for(const q of ['thoughts','prasangs']){const T=new Set((nw[q]||[]).map(x=>x.issue));const M=(cur[q]||[]).filter(x=>!T.has(x.issue));nw[q]=[...(nw[q]||[]),...M]}}else idxMerge(nw,cur,S,keep);
        const t=JSON.stringify(nw);if(keep){r.str=t;r.kh=await sha8(t);r.n=S.n}else{r.raw=t;r.h=await sha8(t)}}
      if(r.kh===meta[path]){UP.same++;continue}}
    else r.k='other';
    UP.R.push(r)}inf('')};
const upDraw=()=>{const R=UP.R,B=R.filter(r=>r.k==='book'),odd=B.filter(r=>r.odd),cor=B.reduce((t,r)=>t+r.n+r.miss.length,0),add=R.reduce((t,r)=>t+(r.k==='list'?r.n:0),0),nb=R.filter(r=>r.k==='new'&&r.name),pic=R.filter(r=>/\.jpg/.test(r.path)).length,oth=R.length-B.length-nb.length-pic;const box=$('mgup');
  if(!R.length){box.innerHTML=`<section class="mgcard mgpad mgstack"><b>Nothing to upload</b><p class="mgmute">Everything in ${UP.same===1?'this file':'these files'} is already in the app.</p><div class="mgbtns"><button class="mgbtn" type="button" data-mg="upagain">Choose other files</button></div></section>`;return}
  const pl=(n,w)=>n+' '+w+(n===1?'':'s');
  const st=r=>r.odd?`Changed by hand in Manage. ${pl(r.left,'paragraph')} would be replaced and can’t be kept automatically. Tick it to upload it anyway.`:r.n||r.miss.length?`${pl(r.n+r.miss.length,'correction')} made in the app${r.left>r.miss.length?` · ${pl(r.left-r.miss.length,'other paragraph')} will change`:''}`:r.left?`No corrections to lose · ${pl(r.left,'paragraph')} will change`:'No corrections to lose';
  const row=(r,t,c)=>`<label class="uprow${c?' warn':''}"><input type="checkbox" data-mg="uptick" data-p="${esc(r.path)}"${r.on?' checked':''}><b class="gu">${esc(r.name)}</b><span>${t}</span></label>`;
  box.innerHTML=`<section class="mgcard upl"><h2>What is in ${UP.same||R.length>1?'these files':'this file'}</h2>${B.sort((a,b)=>(b.odd||0)-(a.odd||0)||(b.n+b.miss.length)-(a.n+a.miss.length)).map(r=>row(r,st(r),r.odd||r.n||r.miss.length)).join('')}${nb.map(r=>row(r,'New')).join('')}
    ${pic||oth||UP.same?`<p class="mgmute">${[pic?pl(pic,'picture'):'',oth?pl(oth,'list or helper file'):'',UP.same?UP.same+' unchanged, will be skipped':''].filter(Boolean).join(' · ')}</p>`:''}</section>
  ${cor||add?`<fieldset class="upq"><legend>What should happen to the changes made in the app?</legend>
    <label class="upo"><input type="radio" name="upk" data-mg="upkeep" value="1"${UP.keep?' checked':''}><span><b>Keep my corrections</b><span>The new text goes in, and your corrections are put back${add?`, along with ${pl(add,'item')} added in Manage`:''}. Any that no longer fit go to the Review list.</span></span></label>
    <label class="upo"><input type="radio" name="upk" data-mg="upkeep" value="0"${UP.keep?'':' checked'}><span><b>Use the new files as they are</b><span>Your corrections are taken out. You can bring a book’s earlier version back later.</span></span></label></fieldset>`:''}
  <div class="mgbtns"><button class="mgbtn p" type="button" data-mg="upgo">Upload</button><button class="mgbtn" type="button" data-mg="upagain">Cancel</button></div>`;upBtn()};
const upBtn=()=>{const b=app.querySelector('[data-mg=upgo]'),n=UP.R.filter(r=>r.on).length;if(b){b.textContent='Upload '+n+' file'+(n===1?'':'s');b.disabled=!n}};
const upGo=async b=>{const R=UP.R.filter(r=>r.on),keep=UP.keep,inf=t=>{const e=$('upi');if(e)e.textContent=t};mgBusy(b,1,'Uploading…');$('mgup').querySelectorAll('input,button').forEach(x=>x.disabled=true);
  const ord=r=>/^manage\//.test(r.path)?3:r.k==='list'?2:1;R.sort((a,b)=>ord(a)-ord(b));let add={},done=0,kept=0,V=await jget(VERF,{}),vn=0;const miss=[];
  const flush=async()=>{if(vn){await PSync.putContent(VERF,JSON.stringify(V),'');vn=0}if(Object.keys(add).length){await metaAdd(add);add={}}};
  UP.busy=true;try{for(const r of R){if(keep&&/^manage\/(fixes|log|changes)\.json$/.test(r.path))continue;const k=keep&&r.str!=null,str=k?r.str:r.raw,h=k?r.kh:r.h;inf(`${done+1} of ${R.length} · ${r.name||r.path}`);
      if(r.k==='book'){await verKeep(V,r.path,'upload','Uploaded from a file'+(keep&&r.n?', '+r.n+' correction'+(r.n===1?'':'s')+' kept':''));vn++;await PSync.putContent(VERF,JSON.stringify(V),'');vn=0;if(keep){kept+=r.n;miss.push(...r.miss.map(e=>({r,e})))}}
      await tryPut(r.path,str,h);add[r.path]=h;done++;if(done%20===0)await flush()}
    await flush();
    if(miss.length){const Q=await jget(FXREV,[]),t=Date.now();miss.forEach(({r,e},i)=>{const u=new Map(unitsOf(r.path,JSON.parse(r.str))).get(e.id)||[],a=u.find(x=>x.id===String(e.b).split('-')[0]),x=a&&a.blocks[+String(e.b).split('-')[1]];Q.push({k:'up'+t+'-'+i,id:e.id,b:e.b,seg:'',guess:e.to,ctx:x?x.x:'',where:r.name+(a&&a.title?' · '+a.title:'')+' · your correction no longer fitted after an upload'})});await PSync.putContent(FXREV,JSON.stringify(Q),'')}
    await mgNote('Uploaded '+done+' file'+(done===1?'':'s')+(kept?', '+kept+' correction'+(kept===1?'':'s')+' kept':''));mgReset();await mgLoad();await mgAcl();mgNavCounts();TH.on=0;thRun();inf('');
    $('mgup').innerHTML=`<section class="mgcard mgpad mgstack"><h2>Uploaded</h2><p>${done} file${done===1?' is':'s are'} in the app now.${kept?` ${kept} of your corrections ${kept===1?'was':'were'} kept.`:''}${miss.length?` ${miss.length} no longer fitted, so ${miss.length===1?'it is':'they are'} in the <a href="#manage/review">Review list</a>.`:''}</p><div class="mgbtns"><button class="mgbtn" type="button" data-mg="upagain">Upload more</button></div></section>`}
  catch(e){try{await flush()}catch(x){}inf('');$('mgup').innerHTML=`<section class="mgcard mgpad mgstack"><h2>The upload stopped</h2><p>${done} of ${R.length} files went in before it stopped (${esc(MGERR(e))}). Choose the same files again to finish. What is already in will be skipped.</p><div class="mgbtns"><button class="mgbtn p" type="button" data-mg="upagain">Choose the files again</button></div></section>`}
  UP.busy=false};
/* ---------- earlier versions page: #manage/ver/<section>/<folder, book or issue> ---------- */
const VR={};
const verPaths=(c,k)=>{if(c==='patrika')return ['issues/'+k+'.json'];const f=mgFolders(c).find(x=>x.key===k);if(!f)return [];if(c==='granths'&&!VBK(k))return ['books/'+k+'.json'];if(c==='sv'||c==='nd'||VBK(k))return ['sv/'+k+'.json'];return [...new Set((f.obj.items||[]).map(i=>packOf(i.id)).filter(Boolean))].map(p=>'books/'+p+'.json')};
const verWhen=t=>new Date(t).toLocaleString('en-IN',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'});
const mgVer=(c,k)=>{const n=MGSEC.find(x=>x[0]===c)[1],nm=c==='patrika'?issueName(k):(mgFolders(c).find(x=>x.key===k)||{}).name||k;VR.c=c;VR.k=k;VR.nm=nm;const h=c==='patrika'?'manage/patrika':'manage/sec/'+c;
  return mgCrumb([['Overview','manage'],[n,h],[nm,h+'/'+encodeURIComponent(k)],['Earlier versions','']])+mgHead(nm,'The app keeps the last 3 earlier versions. Corrections made on the same day count as one.')+'<div id="mgver" class="mgstack"><p class="mgmute">Loading…</p></div>'};
const mgVerInit=async()=>{const box=$('mgver');let V;try{V=await jget(VERF,{})}catch(e){box.innerHTML='<p class="mgmute">Could not load: '+esc(MGERR(e))+'</p>';return}
  box.innerHTML=verPaths(VR.c,VR.k).map(p=>{const E=V[p]||{old:[]};return `<section class="mgcard upl"><h2>Versions</h2><div class="verrow"><div><b>${E.cur?verWhen(E.cur.t):'Now'}</b><p class="mgmute">${esc(E.cur&&E.cur.m||'The text in the app')}</p></div><span class="vernow">Readers see this now</span></div>
    ${E.old.map(o=>`<div class="verrow"><div><b>${o.t?verWhen(o.t):'Before '+verWhen(o.until)}</b><p class="mgmute">${esc(o.m||'The text as it was before the first change')}</p></div><div class="mgbtns"><button class="mgbtn s" type="button" data-mg="verdiff" data-p="${esc(p)}" data-s="${o.s}">See what differs</button><button class="mgbtn s" type="button" data-mg="verback" data-p="${esc(p)}" data-s="${o.s}">Bring this back</button></div></div>`).join('')||'<p class="mgmute">No earlier versions yet. The first one is saved the next time this text changes.</p>'}</section>`}).join('')||'<p class="mgmute">Nothing here yet.</p>'};
const verDiff=async(p,s)=>{const [a,b]=(await Promise.all([PSync.content(p+'~v'+s),PSync.content(p)])).map(x=>parasOf(p,JSON.parse(x)));const A=parasLost(a,b),B=parasLost(b,a),T=[...new Set([...A,...B].map(x=>x.id+'|'+x.a))];const sec=(L,h)=>L.length?`<div class="fxcap">${h}</div>${L.slice(0,40).map(x=>`<div class="fxo gu">${esc(x.x)}</div>`).join('')}${L.length>40?`<p class="mgmute">and ${L.length-40} more</p>`:''}`:'';
  mgDlg(`<form method="dialog" class="mgcard mgpad mgstack mgwide"><div class="mghead2"><h2>What differs</h2><button class="mgbtn s" value="cancel">Close</button></div>${T.length?T.slice(0,25).map(t=>{const f=L=>L.filter(x=>x.id+'|'+x.a===t),x=[...f(A),...f(B)][0];return `<div class="mgstack"><b class="gu">${esc(x.title||'')}</b>${sec(f(A),'IN THE EARLIER VERSION')}${sec(f(B),'IN THE APP NOW')}</div>`}).join('')+(T.length>25?`<p class="mgmute">and ${T.length-25} more chapters</p>`:''):'<p class="mgmute">The words are the same.</p>'}</form>`)};
const verBack=async(b,p,s)=>{if(!mgTwice(b,'Press again to bring it back'))return;mgBusy(b,1,'Bringing it back…');try{const v=JSON.parse(await PSync.content(p+'~v'+s));if(/\/pk-/.test(p)){const c=JSON.parse(await PSync.content(p));for(const k in c)if(!v[k])v[k]=c[k]} // pravachans added since then stay
    await mgPut([[p,v]],'Brought back an earlier version of '+VR.nm,{kind:'restore'});say('The earlier version is back');mgVerInit()}catch(e){say('Could not bring it back: '+MGERR(e));mgBusy(b,0)}};
/* ---------- small fax previews: made on the manager's computer for any fax that has none ---------- */
const TH={on:0};
const thMake=async url=>{const im=new Image();await new Promise((r,j)=>{im.onload=r;im.onerror=j;im.src=url});const W=360,H=480,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);const k=Math.max(W/im.naturalWidth,H/im.naturalHeight);x.imageSmoothingQuality='high';x.drawImage(im,(W-im.naturalWidth*k)/2,0,im.naturalWidth*k,im.naturalHeight*k);return c.toDataURL('image/jpeg',.7)};
const thRun=async()=>{if(TH.on||!GATED||!isAdmin()||UP.busy)return;const L=[...new Set((MG.fx&&MG.fx.faxes||[]).map(f=>(f.imgs||[])[0]).filter(Boolean))].map(p=>'faxes/'+p).filter(p=>CMETA[p]&&CMETA[p+'~t']!==CMETA[p]);if(!L.length)return;TH.on=1;let add={},n=0,bad=0;const show=()=>{const e=$('mgth');if(e)e.textContent=n<L.length?`Making small previews: ${n} of ${L.length}. You can carry on working.`:''};
  const flush=async()=>{if(Object.keys(add).length){const a=add;add={};await metaAdd(a)}};
  try{for(const p of L){show();const h=CMETA[p];try{await PSync.putContent(p+'~t',await thMake(await PSync.content(p)),h);add[p+'~t']=h;bad=0}catch(e){if(++bad>3)throw e}n++;if(n%15===0)await flush()}}catch(e){console.warn('previews',e)}
  try{await flush()}catch(e){}n=L.length;show();TH.on=0};
/* AVM-only: content/_acl lists every file General readers may not open (Firestore rules check it) */
const mgAcl=async(files=[])=>{const pick=(p,d)=>{const f=files.find(x=>x[0]===p);const v=f?f[1]:d;return typeof v==='string'?JSON.parse(v):v};
  const pv=pick('paravani/index.json',MG.pv)||{sections:[]},fx=pick('faxes/index.json',MG.fx)||{cats:[],faxes:[]};const m={};const id=p=>p.replace(/\//g,'|');
  for(const s of pv.sections||[])for(const u of s.subs||[])if(u.avm){for(const it of u.items||[]){const pk=packOf(it.id);m[id('books/'+(pk||it.id)+'.json')]=true}if(u.book)m[id('books/'+u.book+'.json')]=true}
  const hid=new Set((fx.cats||[]).filter(c=>c.avm).map(c=>c.id));for(const f of fx.faxes||[])if(hid.has(f.cat))for(const p of f.imgs||[])m[id('faxes/'+p)]=true;
  m[id('tod/picks-avm.json')]=true;m[id('tod/auto-avm.json')]=true;
  /* per-reader hiding: every folder file -> folder id; rules refuse it to readers whose readers/{email}.hide has that id */
  const fold={};for(const s of pv.sections||[])for(const u of s.subs||[]){for(const it of u.items||[]){const pk=packOf(it.id);fold[id('books/'+(pk||it.id)+'.json')]=hideKey(s,u)}if(u.book)fold[id('books/'+u.book+'.json')]=u.id}
  if((pv.sections||[]).some(s=>s.id==='sevan'))fold[id('sevan/index.json')]='sevan';
  fold[id('sarva/index.json')]=fold[id('sarva/faxes.json')]='sarva';for(const f of fx.faxes||[])if(f.cat==='sarva')for(const p of f.imgs||[])fold[id('faxes/'+p)]='sarva';
  await PSync.setAcl(m,fold);return Object.keys(m).length};
const MGERR=x=>(x&&(x.code||x.message))||String(x);
/* --- Gemini --- */
const GK='hpa.gkey',GMD='hpa.gmodel',GAPI='https://generativelanguage.googleapis.com/v1beta/';
const gKey=()=>localStorage.getItem(GK)||'';
const gModels=async key=>{const r=await fetch(GAPI+'models?pageSize=200',{headers:{'x-goog-api-key':key}});if(!r.ok)throw new Error(r.status===400||r.status===403?'Google did not accept this key':'Gemini error '+r.status);
  const d=await r.json();return (d.models||[]).filter(m=>(m.supportedGenerationMethods||[]).includes('generateContent')).map(m=>m.name.replace(/^models\//,''))};
const gPick=L=>{const c=L.map(n=>{const m=n.match(/^gemini-(\d+(?:\.\d+)?)-(flash|pro)$/);return m?{n,v:+m[1],f:m[2]==='flash'}:null}).filter(Boolean);c.sort((a,b)=>(b.f-a.f)||(b.v-a.v));return c.length?c[0].n:'gemini-2.5-flash'};
const gGen=async(parts,st)=>{const key=gKey();if(!key)throw new Error('Set up Gemini first');const model=localStorage.getItem(GMD)||'gemini-2.5-flash';
  const cfgs=[{temperature:0,maxOutputTokens:65536,thinkingConfig:{thinkingBudget:0}},{temperature:0,maxOutputTokens:65536},{temperature:0}];
  let ci=0;for(let t=0;t<6;t++){let r;try{r=await fetch(GAPI+'models/'+model+':generateContent',{method:'POST',headers:{'content-type':'application/json','x-goog-api-key':key},body:JSON.stringify({contents:[{role:'user',parts}],generationConfig:cfgs[ci]})})}catch(e){if(t<5){await new Promise(z=>setTimeout(z,5000));continue}throw new Error('No connection to Gemini')}
    if(r.ok){const d=await r.json();const c=(d.candidates||[])[0];if(!c||!c.content)throw new Error('Gemini returned nothing'+(d.promptFeedback&&d.promptFeedback.blockReason?' ('+d.promptFeedback.blockReason+')':''));
      let txt=(c.content.parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join('');txt=txt.replace(/^\s*```[a-z]*\n/,'').replace(/\n```\s*$/,'');return {txt,cut:c.finishReason==='MAX_TOKENS'}}
    if(r.status===400&&ci<cfgs.length-1){ci++;t--;continue}
    if(r.status===429||r.status>=500){if(st)st(`Gemini is busy, trying again in ${20*(t+1)} seconds…`);await new Promise(z=>setTimeout(z,20000*(t+1)));continue}
    let m='';try{m=(await r.json()).error.message}catch(e){}throw new Error('Gemini error '+r.status+(m?': '+m:''))}
  throw new Error('Gemini is too busy right now. Try again in a few minutes.')};
const loadScript=src=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('Could not load '+src));document.head.appendChild(s)});
const pdfLibJ=async()=>window.PDFLib||(await loadScript('lib/pdf-lib.min.js'),window.PDFLib);
const pdfJs=async()=>{const m=await import(new URL('lib/pdf.min.mjs',location.href).href);m.GlobalWorkerOptions.workerSrc=new URL('lib/pdf.worker.min.mjs',location.href).href;return m};
const b64=buf=>{let s='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
const PER=6;
const pdfUnits=async(buf,name)=>{try{const {PDFDocument}=await pdfLibJ();const src=await PDFDocument.load(buf,{ignoreEncryption:true});const n=src.getPageCount();const out=[];
    for(let a=0;a<n;a+=PER){const d=await PDFDocument.create();const idx=[...Array(Math.min(PER,n-a)).keys()].map(i=>a+i);(await d.copyPages(src,idx)).forEach(p=>d.addPage(p));out.push({parts:[{inline_data:{mime_type:'application/pdf',data:b64(await d.save())}}],a:a+1,b:a+idx.length,n,name})}
    return out}catch(e){if(buf.byteLength>18e6)throw new Error(name+' could not be split and is too big to send whole');return [{parts:[{inline_data:{mime_type:'application/pdf',data:b64(buf)}}],a:0,b:0,n:0,name}]}};
const imgB64=f=>new Promise((res,rej)=>{const img=new Image();img.onload=()=>{let w=img.naturalWidth,h=img.naturalHeight;const s=Math.min(1,2200/Math.max(w,h));w=Math.round(w*s);h=Math.round(h*s);const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);URL.revokeObjectURL(img.src);res(c.toDataURL('image/jpeg',.88).split(',')[1])};img.onerror=()=>rej(new Error(f.name+' is not a picture the browser can open'));img.src=URL.createObjectURL(f)});
const TERMS=['.','!','?','’','”','…','***',':','-','॥','।',')'];
/* PDF -> text in the browser (works for PDFs with real Gujarati text; old-font or scanned PDFs are refused) */
const pdfText=async f=>{const pj=await pdfJs();const doc=await pj.getDocument({data:await f.arrayBuffer()}).promise;const lines=[];
  for(let p=1;p<=doc.numPages;p++){const tc=await (await doc.getPage(p)).getTextContent();let ln=null;
    for(const it of tc.items){if(!('str' in it))continue;const y=it.transform[5],h=Math.abs(it.transform[3])||it.height||10;
      if(!ln||Math.abs(ln.y-y)>h*.5){ln={p,y,h,s:''};lines.push(ln)}ln.s+=it.str;if(it.hasEOL)ln=null}}
  const L=lines.map(l=>({...l,s:l.s.replace(/\s+/g,' ').trim()})).filter(l=>l.s&&!/^[\d૦-૯\s\-–.|]+$/.test(l.s));
  const gaps=[];for(let i=1;i<L.length;i++)if(L[i].p===L[i-1].p){const g=L[i-1].y-L[i].y;if(g>0)gaps.push(g)}gaps.sort((a,b)=>a-b);const med=gaps.length?gaps[gaps.length>>1]:14;
  let out='';for(let i=0;i<L.length;i++){const l=L[i],pv=L[i-1];let brk=!pv;if(pv){if(pv.s.startsWith('###')||l.s.startsWith('###'))brk=true;else if(pv.p===l.p)brk=(pv.y-l.y)>med*1.45;else brk=TERMS.some(t=>pv.s.endsWith(t))}
    out+=(i?(brk?(pv.s.startsWith('###')?'\n':'\n\n'):' '):'')+l.s}
  const gu=(out.match(/[઀-૿]/g)||[]).length,la=(out.match(/[A-Za-z]/g)||[]).length;
  if(out.length<40*doc.numPages||gu<(gu+la)*.5)throw new Error('OLDFONT');return out};
/* files -> text: .txt files as they are, PDFs through pdfText */
const readDocs=async(files,prompt,st,hdr)=>{const fl=[...files].sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));let out='';
  for(const f of fl){let t;if(/\.txt$/i.test(f.name)||f.type==='text/plain')t=await f.text();
    else if(/\.pdf$/i.test(f.name)||f.type==='application/pdf'){st('Reading '+f.name+'…');try{t=await pdfText(f)}catch(e){if(MGERR(e)==='OLDFONT'){const x=new Error('OLDFONT');x.file=f.name;throw x}throw e}}
    else throw new Error(f.name+' is not a PDF or a .txt file');
    t=t.replace(/\r/g,'').trim();if(hdr&&!/^### /m.test(t)){const nm=f.name.replace(/\.(txt|pdf)$/i,''),m=nm.match(/(\d{1,2})[-_.](\d{1,2})[-_.](\d{4})/);
      t='### '+(m?`${m[1]}-${m[2]}-${m[3]}`:'')+' | | '+nm.replace(/(\d{1,2})[-_.](\d{1,2})[-_.](\d{4})/,'').replace(/[-_]+/g,' ').trim()+'\n'+t}
    out+=(out?'\n\n':'')+t}
  return {txt:out,warn:[]}};
const nUnsure=bl=>bl.reduce((n,b)=>n+((b.x||'').match(/\[\?[^\]]*\?\]/g)||[]).length,0);
const chip=n=>n?`<span class="mgchip warn">${n} word${n===1?'':'s'} to check</span>`:'<span class="mgchip ok">Ready</span>';
/* blocks <-> editable text */
const bl2txt=bl=>bl.map(b=>b.k==='h'?'### '+b.x:b.k==='v'?b.x.split('\n').map(l=>'> '+l).join('\n'):b.k==='b'?'- '+b.x:b.x).join('\n\n');
const txt2bl=(t,old=[])=>{const out=t.replace(/\r/g,'').split(/\n\s*\n/).map(c=>c.trim()).filter(Boolean).map(c=>{const L=c.split('\n').map(x=>x.trim());
    if(c.startsWith('### '))return {k:'h',x:c.slice(4).replace(/\n/g,' ')};if(L.every(x=>x.startsWith('>')))return {k:'v',x:L.map(x=>x.replace(/^>\s?/,'')).join('\n')};
    if(c.startsWith('- '))return {k:'b',x:c.slice(2).replace(/\n/g,' ')};return {k:'p',x:L.join(' ')}});
  if(out.length===old.length)out.forEach((b,i)=>{if(old[i].k===b.k)for(const k in old[i])if(!(k in b))b[k]=old[i][k];if(b.f)b.f=b.f.map(f=>{const w=old[i].x.slice(f[0],f[1]);let q=-1;for(let p=b.x.indexOf(w);p>=0;p=b.x.indexOf(w,p+1))if(q<0||Math.abs(p-f[0])<Math.abs(q-f[0]))q=p;return q<0?null:[q,q+w.length,...f.slice(2)]}).filter(Boolean)});return out};
const dkey=s=>{const m=String(s||'').match(/(\d{1,2}) ([A-Z][a-z]{2}) (\d{4})/);return m?m[3]+String(MON3.indexOf(m[2])).padStart(2,'0')+m[1].padStart(2,'0'):''};
const pad2=n=>String(n).padStart(2,'0');
const pvPack=u=>u.id==='swamishree'?'pk-gs':'pk-pv-'+u.id;
const pvId=(u,n)=>u.id==='swamishree'?'bk-gs-'+pad2(n):'bk-pv-'+u.id+'-'+pad2(n);
const itemNo=it=>+((it.id.match(/-(\d+)$/)||[0,0])[1]);
const ddmm=s=>{const m=String(s||'').trim().match(/^(\d{1,2})[-./ ](\d{1,2})[-./ ](\d{4})$/);return m?`${+m[1]} ${MON3[+m[2]]} ${m[3]}`:''};

/* granth "vat books": sv-91, sv-92 … read one vat per screen */
const VBK=k=>/^sv-\d\d$/.test(k||'');
const vbNextId=()=>{let m=90;for(const b of MG.gr.books)if(VBK(b.id))m=Math.max(m,+b.id.slice(3));return 'sv-'+(m+1)};
const toVat=(arts,name,by,id)=>{const D='૦૧૨૩૪૫૬૭૮૯',gd=k=>String(k).replace(/\d/g,d=>D[d]);
  const run=strict=>{let n=0,cv=null;const V=[],pre=[];const push=t=>{t=t.trim();if(!t)return;if(cv)cv.x+=(cv.x?' ':'')+t;else pre.push(t)};
    for(const a of arts)for(const b of a.blocks||[]){let x=(b.x||'').replace(/\{\{pg:\d+\}\}/g,'');if(b.k==='h'){x=x.replace(/^[\s|]+/,'');if(!n&&!/[઀-૿]/.test(x))continue}
      if(b.k==='h'&&!strict){if(n){V.push({k:'h',x});cv=null}else pre.push(x);continue}
      if(!strict){n++;cv={k:'p',x:'',n};V.push(cv);push(x);continue}
      for(;;){const k=n+1;const m=x.match(new RegExp('(^|\\s)\\(?(?:'+gd(k)+'|'+k+')\\s*[.)]\\s*'));if(!m)break;push(x.slice(0,m.index));n=k;cv={k:'p',x:'',n};V.push(cv);x=x.slice(m.index+m[0].length)}
      push(x)}
    return {n,V,pre}};
  let r=run(true);if(r.n<3)r=run(false);
  let title=(arts[0]&&arts[0].title)||'';if(/^લેખ\s*[૦-૯0-9]+$/.test(title))title='';let subs=[...((arts[0]&&arts[0].subs)||[])];const pre=r.pre;
  if(!title&&pre.length){const p=pre.shift();const i=p.indexOf(' (');if(i>0){title=p.slice(0,i).trim();subs.push(p.slice(i+1).trim())}else title=p}
  subs.push(...pre);title=title||name;
  return {id,book:'sv',n:+id.slice(3),name,theme:title,by:by||'',articles:[{id:'a1',title,subs,pages:[],blocks:r.V.filter(b=>b.k!=='p'||b.x)}]}};
/* ---------- Manage area (owner only) ---------- */
const MGI={plus:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  up:'<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#8a1538" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>'};
const MGSEC=[['patrika','Patrika'],['sv','Swamini Vato'],['jaga','Jaga Bhakta ni Vato'],['purva',OWN.purva],['sevan',OWN.sevan],['nd','Nididhyaas Vaato'],['paravani','Paravani'],['pardarshi','Pardarshi Paravani'],['akshar','Akshar Vani'],['students','Gosthis to Students'],['sarva',OWN.sarva],['granths','Granths'],['faxes','Faxes']];
const MG={};
const mgLoad=async()=>{const g=async(p,d)=>{try{return await rawJ(p)}catch(e){return d}};
  [MG.pi,MG.svi,MG.pv,MG.pp,MG.gr,MG.fx]=await Promise.all([g('issues/index.json',[]),g('sv/index.json',{prakarans:[]}),g('paravani/index.json',{sections:[]}).then(async v=>stMerge(v,await g('students/index.json',null),await Promise.all(FILES.map(k=>g(k+'/index.json',null))))),g('pardarshi/index.json',{folders:[]}),g('granths/index.json',{books:[]}).then(async v=>grMerge(v,await g('granths/new.json',null))),g('faxes/index.json',{cats:[],faxes:[]}).then(async v=>fxJoin(v,await g('sarva/faxes.json',null)))]);
  try{MG.ch=JSON.parse(await PSync.content(MGCH))}catch(e){MG.ch=[]}};
const pvSecs=c=>MG.pv.sections.filter(s=>OWN[c]?s.id===c:!OWN[s.id]);
const mgCount=c=>{const n=a=>a.reduce((t,u)=>t+(u.items||[]).length,0);
  if(c==='patrika')return [MG.pi.length,MG.pi.length+' issue'+(MG.pi.length===1?'':'s')+(MG.pi.length?' · '+MON3[MG.pi[MG.pi.length-1].month]+' '+MG.pi[MG.pi.length-1].year+' – '+MON3[MG.pi[0].month]+' '+MG.pi[0].year:'')];
  if(c==='sv'){const p=MG.svi.prakarans;const v=p.reduce((t,x)=>t+(x.vato||0),0);return [p.length,p.length+' prakaran · '+v.toLocaleString('en-IN')+' vato']}
  if(c==='nd')return [MG.svi.nd||0,(MG.svi.nd||0)+' vato'];
  if(c==='paravani'||OWN[c]){const S=pvSecs(c);const subs=S.flatMap(s=>s.subs);return [subs.length,subs.length+' folder'+(subs.length===1?'':'s')+' · '+n(subs)+(c==='purva'||c==='sevan'?' prasangs':c==='jaga'?' topics':' pravachans')+(c==='sarva'?' · '+MG.fx.faxes.filter(f=>f.cat==='sarva').length+' faxes':'')]}
  if(c==='pardarshi'){const f=MG.pp.folders;return [f.length,f.length+' folders · '+n(f)+' pravachans']}
  if(c==='granths')return [MG.gr.books.length,MG.gr.books.length+' books'];
  if(c==='faxes')return [MG.fx.faxes.length,MG.fx.cats.length+' categories · '+MG.fx.faxes.length+' faxes'];return [0,'']};
const mgShell=(act,main)=>{const nav=[['Overview','manage','']];
  const L=isFixer()?`<h4>Checking</h4><a href="#manage/review" class="on" aria-current="page">Review list</a>`:`<a href="#manage"${act==='overview'?' class="on" aria-current="page"':''}>Overview</a><h4>Content</h4>`+MGSEC.map(([c,n])=>`<a href="#${c==='patrika'?'manage/patrika':c==='faxes'?'manage/faxes':'manage/sec/'+c}"${act===c?' class="on" aria-current="page"':''}>${n}<span>${mgCount(c)[0]}</span></a>`).join('')+
    `<h4>Home page</h4><a href="#manage/new"${act==='new'?' class="on" aria-current="page"':''}>What’s new</a>`+(isTodAdmin()?`<a href="#manage/tod"${act==='tod'?' class="on" aria-current="page"':''}>Thought of the day</a>`:'')+`<h4>Checking</h4><a href="#manage/review"${act==='review'?' class="on" aria-current="page"':''}>Review list</a><h4>People</h4><a href="#manage/readers"${act==='readers'?' class="on" aria-current="page"':''}>Readers<span id="mgnr"></span></a><a href="#stats">Stats</a><h4>Files</h4><a href="#manage/upload"${act==='upload'?' class="on" aria-current="page"':''}>Upload</a>`;
  return `<div class="mg2"><header class="mgtop"><div class="mgbrand"><b>HP Aachaman</b><span>${isFixer()?'Fixing text':'Manage'}</span></div><a href="#library">Open the app</a><span class="mgwho" id="mgwho"></span></header>
  <div class="mgbody"><nav class="mgnav" aria-label="Manage menu">${L}</nav><main class="mgmain">${main}</main></div></div><dialog id="mgdlg" class="mgdlg"></dialog>`};
const mgCrumb=a=>`<div class="mgcrumb">${a.map(([t,h],i)=>h&&i<a.length-1?`<a href="#${h}">${esc(t)}</a>`:esc(t)).join(' › ')}</div>`;
const mgHead=(t,p,btns='')=>`<div class="mghead"><div><h1>${esc(t)}</h1>${p?`<p class="mgmute">${p}</p>`:''}</div>${btns?`<div class="mgbtns">${btns}</div>`:''}</div>`;
const mgDlg=html=>{const d=$('mgdlg');d.innerHTML=html;if(!d.open)d.showModal();return d};
const mgClose=()=>{const d=$('mgdlg');if(d&&d.open)d.close()};
const mgWhen=t=>{const d=new Date(t);return d.getDate()+' '+MON3[d.getMonth()+1]};
const mgKeyDlg=(after)=>{mgDlg(`<form method="dialog" class="mgcard mgpad mgstack" id="mgkf"><h2>Set up Gemini</h2>
  <p class="mgmute">Gemini reads PDFs and pictures for you. It needs a free key from Google, set up once on this computer. The key stays in this browser only.</p>
  <ol class="mgol"><li>Open <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a> and sign in with the HP Aachaman Google account.</li><li>Press <b>Create API key</b> and copy it.</li><li>Paste it below.</li></ol>
  <label class="mgfld">Gemini key<input id="mgkey" autocomplete="off" spellcheck="false" value="${esc(gKey())}"></label><p class="mgmute" id="mgki"></p>
  <div class="mgbtns end"><button class="mgbtn" value="cancel" formnovalidate>Cancel</button><button class="mgbtn p" id="mgksave" type="button">Save key</button></div></form>`);
  $('mgksave').onclick=async()=>{const k=$('mgkey').value.trim();if(!k){localStorage.removeItem(GK);mgClose();return}$('mgki').textContent='Checking the key…';
    try{const L=await gModels(k);localStorage.setItem(GK,k);localStorage.setItem(GMD,gPick(L));$('mgki').textContent='Key works.';mgClose();say('Gemini is set up');if(after)after()}catch(e){$('mgki').textContent=MGERR(e)}}};
const mgBusy=(b,on,t)=>{if(!b)return;if(on){b.dataset.t=b.textContent;b.disabled=true;if(t)b.textContent=t}else{b.disabled=false;if(b.dataset.t)b.textContent=b.dataset.t}};
const mgTwice=(b,t='Press again to remove')=>{if(b.dataset.sure==='1')return true;b.dataset.sure='1';b.dataset.t0=b.textContent;b.textContent=t;b.classList.add('danger');setTimeout(()=>{if(b.isConnected&&b.dataset.sure==='1'){b.dataset.sure='';b.textContent=b.dataset.t0;b.classList.remove('danger')}},5000);return false};

/* ---------- overview ---------- */
const mgOverview=()=>{const cards=[['patrika','Add issue','manage/patrika'],['sv','',''],['jaga','',''],['purva','',''],['sevan','',''],['nd','Add vat','manage/sec/nd'],['paravani','Add pravachans','manage/add/paravani'],['pardarshi','Add pravachans','manage/add/pardarshi'],['akshar','Add pravachans','manage/add/akshar'],['students','Add pravachans','manage/add/students'],['sarva','Add pravachans','manage/add/sarva'],['granths','Add book','manage/sec/granths'],['faxes','Add faxes','manage/faxes']];
  const open=c=>c==='patrika'?'manage/patrika':c==='faxes'?'manage/faxes':'manage/sec/'+c;
  return mgHead('Manage the app','Add, check and remove what readers see. A change shows in the app the next time a reader opens it.')+
  `<a class="mgnudge" id="mgnudge" href="#manage/tod" hidden></a><section aria-label="Quick actions" class="mgquick"><a class="mgbtn p" href="#manage/patrika">${MGI.plus} Patrika issue</a><a class="mgbtn p" href="#manage/add/akshar">${MGI.plus} Pravachans</a><a class="mgbtn p" href="#manage/faxes">${MGI.plus} Faxes</a><a class="mgbtn p" href="#manage/readers">${MGI.plus} Reader</a></section>
  <section class="mgstack"><h2>Sections</h2><div class="mggrid4">${cards.map(([c,a,h])=>`<div class="mgcard mgpad mgsc"><div><h3>${esc(MGSEC.find(x=>x[0]===c)[1])}</h3><div class="mgmute">${esc(mgCount(c)[1])}</div></div><div class="mgbtns"><a class="mgbtn s" href="#${open(c)}">Open</a>${a?`<a class="mgbtn s" href="#${h}">${MGI.plus} ${a}</a>`:''}</div></div>`).join('')}</div></section>
  <div class="mggrid3"><section class="mgcard mgpad mgstack mgspan2"><h2>Recent changes</h2><div class="mglog">${MG.ch.length?MG.ch.slice(0,8).map(x=>`<div><span>${esc(x.m)}</span><span class="mgmute">${mgWhen(x.t)}</span></div>`).join(''):'<p class="mgmute">Changes you make here will be listed.</p>'}</div></section>
  <div class="mgstack"><section class="mgcard mgpad mgstack"><h2>Readers</h2><div><b class="mgbig" id="mgrc">…</b> <span class="mgmute">invited readers</span></div><a class="mgbtn s" href="#manage/readers">Manage readers</a></section>
  <section class="mgcard mgpad mgstack"><h2>Backup</h2><p class="mgmute">One file with all the app\'s content: every issue, book, pravachan, fax and list. Keep it on your Mac. If anything is ever lost, upload it again on the Upload page and choose “Use the new files as they are”. Do this once a month.</p><button class="mgbtn s" type="button" data-mg="backup">Download full backup</button></section></div></div>`};
const mgBackup=async b=>{mgBusy(b,1,'Preparing…');try{let log=[];try{log=JSON.parse(await PSync.content(MGLOG))}catch(x){}const out={};let meta={};try{meta=await PSync.meta()}catch(x){}
  const P=[...new Set([...Object.keys(meta).filter(k=>!/~t$/.test(k)),...log,'paravani/index.json','students/index.json',...[...FILES.map(k=>k+'/index.json'),'sarva/faxes.json'].filter(k=>meta[k]),'faxes/index.json','issues/index.json','issues/extras.json','pardarshi/index.json','granths/index.json','sv/index.json'])];let k=0,bad=0;
  for(const p of P){k++;if(k%10===0&&b)b.textContent='Preparing '+k+' of '+P.length+'…';try{out[p]=await PSync.content(p)}catch(x){bad++}}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(out)],{type:'application/json'}));a.download='hpa-content-backup-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();say('Backup downloaded · '+Object.keys(out).length+' files'+(bad?' · '+bad+' could not be read':''))}catch(x){say('Backup failed: '+MGERR(x))}mgBusy(b,0)};
/* ---------- one section: folders + items ---------- */
const mgFolders=c=>{if(c==='paravani'||OWN[c])return pvSecs(c).flatMap(s=>s.subs.map(u=>({key:u.id,name:u.name,n:(u.items||[]).length,group:c==='paravani'?s.name:'',arr:s.subs,obj:u,sec:s})));
  if(c==='pardarshi')return MG.pp.folders.map(f=>({key:f.id,name:f.name,n:(f.items||[]).length,arr:MG.pp.folders,obj:f}));
  if(c==='granths')return MG.gr.books.map(b=>({key:b.id,name:b.name,n:'',arr:MG.gr.books,obj:b}));
  if(c==='sv')return MG.svi.prakarans.map(p=>({key:p.id,name:p.name,n:p.vato,obj:p,fixed:1}));
  if(c==='nd')return [{key:'sv-90',name:'Nididhyaas Vaato',n:MG.svi.nd||0,fixed:1}];return []};
const mgItems=async(c,f)=>{if(c==='paravani'||OWN[c]||c==='pardarshi')return (f.obj.items||[]).map((it,i)=>({ix:i,id:it.id,title:it.title||it.name,sub:it.sub||'',it}));
  if(c==='granths'&&!VBK(f.key)){const b=await rawJ('books/'+f.key+'.json');return b.articles.map((a,i)=>({ix:i,title:a.title,sub:(a.subs||[]).join(' · '),chk:nUnsure(a.blocks)}))}
  if(c==='sv'||c==='nd'||VBK(f.key)){const d=await rawJ('sv/'+f.key+'.json');const bl=d.articles[0].blocks;return bl.map((b,i)=>b.n!=null?{ix:i,title:'Vat '+b.n,sub:b.x.slice(0,110)+(b.x.length>110?'…':''),gu:1}:null).filter(Boolean)}
  return []};
const MGS={};const MGHID='<div class="mgavm mghid" id="mghid"><p class="mgmute">Loading readers…</p></div>'; // per folder, or once at the top for a section that is hidden whole
const mgSection=async(c,fk)=>{const F=mgFolders(c);const f=F.find(x=>x.key===fk)||F[0];MGS.c=c;MGS.f=f;MGS.F=F;const name=MGSEC.find(x=>x[0]===c)[1];
  const isPV=c==='paravani'||!!OWN[c]||c==='pardarshi';
  const btns=(isPV&&!BOOKS.includes(c)?`${c==='sarva'?`<a class="mgbtn" href="#manage/faxes/sarva">${MGI.plus} Faxes</a>`:`<button class="mgbtn" type="button" data-mg="newf">${MGI.plus} New folder</button>`}<a class="mgbtn p" href="#manage/add/${c}${f?'/'+encodeURIComponent(f.key):''}">${MGI.plus} Add pravachans</a>`:'')+
    (c==='granths'?`<button class="mgbtn p" type="button" data-mg="addbook">${MGI.plus} Add book</button>`:'')+(c==='nd'?`<button class="mgbtn p" type="button" data-mg="addvat">${MGI.plus} Add vat</button>`:'');
  const desc={paravani:'Gosthis and Sadhak Shibirs. Folders show in the app in this order.',akshar:"Guruhari's pravachans. Folders show in the app in this order.",students:"Gosthis to students, shown by year. Pick who is speaking when you add them (Swamishree till 2019, Guruhari after).",pardarshi:'Folders show in the app in this order.',granths:'Each book shows its chapters. Books show in the app in this order.',purva:'Fix a word or a title in any prasang.',sarva:'Swamishree’s gosthis to the group, shown by year. Their faxes, and who gets them under On this day, are on the Faxes page.',sevan:'Fix a word or a title in any prasang. Parts show in the app in this order.',jaga:'Fix a word or a title in any topic. Parts show in the app in this order.',sv:'Fix a word in any vat. The text itself stays as it is.',nd:'One vat per screen in the app.'}[c]||'';
  let groups='',lastG=null;for(const x of F){if(x.group&&x.group!==lastG){groups+=`<h3 class="mgfg">${esc(x.group)}</h3>`;lastG=x.group}
    groups+=`<a href="#manage/sec/${c}/${encodeURIComponent(x.key)}" class="mgfrow${f&&x.key===f.key?' on':''}"${x.arr?` draggable="true" data-drag="${esc(x.key)}"`:''}><span>${esc(x.name)}</span><span class="mgmute">${x.n}</span></a>`}
  const one=F.length<2;
  return mgCrumb([['Overview','manage'],[name,'']])+mgHead(name,desc,btns)+(f&&f.sec&&hideKey(f.sec,f.obj)!==f.key?MGHID:'')+`<div class="mgsplit">${one?'':`<section class="mgcard mgfolders" aria-label="Folders"><h2 class="mgcap">${c==='granths'?'Books':c==='sv'?'Prakaran':'Folders'}</h2>${groups}${F[0]&&F[0].arr?'<p class="mgmute mgsmall">Drag a folder to change its order.</p>':''}</section>`}
  <section class="mgstack mgright" id="mgitems">${f?'<p class="mgmute">Loading…</p>':'<p class="mgmute">Nothing here yet.</p>'}</section></div>`};
const mgDrawItems=async(q='',lim=60)=>{const {c,f}=MGS;if(!f)return;const box=$('mgitems');let L;try{L=await mgItems(c,f)}catch(e){box.innerHTML='<p class="mgmute">Could not load: '+esc(MGERR(e))+'</p>';return}MGS.L=L;
  const isPV=c==='paravani'||!!OWN[c]||c==='pardarshi';const fixed=f.fixed;
  const Q=q.trim();const M=Q?L.filter(x=>(x.title+' '+x.sub).includes(Q)||x.title==='Vat '+Q):L;
  const avmT=(c==='paravani'||OWN[c])&&f.obj?`<label class="mgavm"><input type="checkbox" data-mg="avm" data-k="sec"${f.obj.avm?' checked':''}><span><b>AVM only</b><span class="mgmute">Only Full readers can see this folder. General readers won't see it in lists, search or links.</span></span></label>${hideKey(f.sec,f.obj)===f.key?MGHID:''}`:'';
  const vb=`<a class="mgbtn s" href="#manage/ver/${c}/${encodeURIComponent(f.key)}">Earlier versions</a>`;const fb=fixed?`<div class="mgbtns">${vb}</div>`:`<div class="mgbtns">${vb}<button class="mgbtn s" type="button" data-mg="renf">${c==='granths'?'Rename book':'Rename folder'}</button><button class="mgbtn s" type="button" data-mg="rmf">${c==='granths'?'Remove book':'Remove folder'}</button>${c==='granths'?(VBK(f.key)?`<button class="mgbtn s" type="button" data-mg="addvat">${MGI.plus} Add vat</button>`:`<button class="mgbtn s" type="button" data-mg="tovat" title="For books of numbered vato, like Nididhyaas">One vat per screen</button>`):''}</div>`;
  const isV=c==='sv'||c==='nd'||VBK(f.key);const what=isV?'vat':c==='granths'?'chapter':'pravachan';
  box.innerHTML=`<div class="mghead2"><h2>${esc(f.name)}</h2>${fb}</div>${avmT}<div class="mgrow2"><span class="mgmute">${L.length} ${what}${L.length===1?'':isV?'o':'s'}${isPV?' · newest added go by date':''}</span>${L.length>20?`<label class="mgsearch"><span class="mgmute">Search</span><input id="mgq" value="${esc(Q)}" aria-label="Search this list"></label>`:''}</div>
  ${M.length?`<div class="mgtw"><table class="mgt"><thead><tr><th scope="col" style="width:6%">#</th><th scope="col" style="width:${isPV?40:58}%">Title</th>${isPV?'<th scope="col" style="width:18%">Date</th>':''}<th scope="col" style="width:${isPV?36:36}%;text-align:right">Actions</th></tr></thead><tbody>
  ${M.slice(0,lim).map(x=>`<tr><td class="mgmute">${x.ix+1}</td><td><div class="gu mgtt">${esc(x.title)}</div>${!isPV&&x.sub?`<div class="mgmute mgsmall${x.gu?' gu':''}">${esc(x.sub)}</div>`:''}${x.chk?' '+chip(x.chk):''}</td>${isPV?`<td>${esc((x.sub.split(' · ')[1]||x.sub))}</td>`:''}<td><div class="mgbtns end"><button class="mgbtn s" type="button" data-mg="edit" data-ix="${x.ix}">Edit</button>${c==='paravani'||OWN[c]?`<button class="mgbtn s" type="button" data-mg="move" data-ix="${x.ix}">Move</button>`:''}${c==='sv'?'':`<button class="mgbtn s" type="button" data-mg="rmi" data-ix="${x.ix}">Remove</button>`}</div></td></tr>`).join('')}
  </tbody></table></div>${M.length>lim?`<div class="mgmute">Showing ${lim} of ${M.length} · <button class="mglink" type="button" data-mg="more" data-lim="${lim+100}">Show more</button></div>`:''}`:`<p class="mgmute">${Q?'Nothing matches.':'Nothing here yet.'}</p>`}
  <div class="mgcard mgpad mgsoft"><b>What the buttons do</b><span class="mgmute">Edit opens the text to fix a word or the title.${c==='paravani'||OWN[c]?' Move sends it to another folder.':''}${c==='sv'?'':' Remove asks once more, then takes it out of the app.'}</span></div>`;
  if($('mghid'))mgHidDraw();const qi=$('mgq');if(qi){qi.oninput=()=>{clearTimeout(qi.t);qi.t=setTimeout(async()=>{await mgDrawItems(qi.value);const n=$('mgq');n.focus();n.setSelectionRange(n.value.length,n.value.length)},350)}}};
const mgEditDlg=({head,title,sub,text,subLabel,onSave,single})=>{mgDlg(`<form method="dialog" class="mgcard mgpad mgstack mgwide"><h2>${esc(head)}</h2>
  ${title!=null?`<label class="mgfld">Title<input id="mget" class="gu" value="${esc(title)}"></label>`:''}${sub!=null?`<label class="mgfld">${esc(subLabel||'Line under the title')}<input id="mges" class="gu" value="${esc(sub)}"></label>`:''}
  <label class="mgfld">Text <span class="mgmute mgsmall">${single?'':'One blank line between paragraphs. ### starts a heading, &gt; a verse line.'} Words marked [?…?] were unclear.</span><textarea id="mgetx" class="gu" rows="16">${esc(text)}</textarea></label><p class="mgmute" id="mgei"></p>
  <div class="mgbtns end"><button class="mgbtn" value="cancel" formnovalidate>Cancel</button><button class="mgbtn p" id="mgesave" type="button">Save</button></div></form>`);
  $('mgesave').onclick=async e=>{const b=e.target;mgBusy(b,1,'Saving…');try{await onSave($('mget')?$('mget').value.trim():null,$('mges')?$('mges').value.trim():null,$('mgetx').value);mgClose();say('Saved')}catch(x){$('mgei').textContent='Could not save: '+MGERR(x)}mgBusy(b,0)}};
const mgPvSave=async(c,f,it,title,sub,blocks)=>{const pk=packOf(it.id);const pack=await rawJ('books/'+pk+'.json');const bk=pack[it.id];const a=bk.articles[0];
  a.title=title;if(isPR(it.id))it.name=bk.name=BKN[it.id]=title;if(sub!=null)a.subs=sub?[sub]:[];a.blocks=blocks;it.title=title;const GM=['જાન્યુઆરી','ફેબ્રુઆરી','માર્ચ','એપ્રિલ','મે','જૂન','જુલાઈ','ઓગસ્ટ','સપ્ટેમ્બર','ઓક્ટોબર','નવેમ્બર','ડિસેમ્બર'],S0=String(sub||'').replace(/[૦-૯]/g,c=>String(c.charCodeAt(0)-0xAE6)).replace(new RegExp('('+GM.join('|')+')(?= \\d{4})','g'),m=>MON3[GM.indexOf(m)+1]),d=(S0.match(/\d{1,2} [A-Z][a-z]{2} \d{4}/)||[])[0]||ddmm((S0.match(/\d{1,2}[-./]\d{1,2}[-./]\d{4}/)||[''])[0])||(S0.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{4}/)||[''])[0].replace(/^(\w{3})[a-z]*/,'$1');if(sub!=null&&d){const p=(it.sub||'').split(' · ');it.sub=p[0]+(p[0]&&d?' · ':'')+d;if('w' in it)it.w=String(sub).split(' · ').slice(1).join(' · ')}
  await mgPut([['books/'+pk+'.json',pack],[c==='pardarshi'?'pardarshi/index.json':'paravani/index.json',c==='pardarshi'?MG.pp:MG.pv]],'Edited '+title+' ('+f.name+')')};
const mgSecAct=async(a,b)=>{const {c,f,L}=MGS;const x=L&&b.dataset.ix!=null?L.find(y=>y.ix===+b.dataset.ix):null;const isPV=c==='paravani'||!!OWN[c]||c==='pardarshi';const idxP=c==='pardarshi'?'pardarshi/index.json':'paravani/index.json',idxO=()=>c==='pardarshi'?MG.pp:MG.pv;
  if(a==='edit'&&x){if(isPV){const pack=await rawJ('books/'+packOf(x.id)+'.json');const ar=pack[x.id].articles[0];
      mgEditDlg({head:'Edit pravachan',title:ar.title,sub:(ar.subs||[])[0]||'',subLabel:'Date line',text:bl2txt(unwrap(ar.blocks)),onSave:async(t,s,tx)=>{await mgPvSave(c,f,x.it,t,s,txt2bl(tx,ar.blocks));mgDrawItems()}})}
    else if(c==='granths'&&!VBK(f.key)){const bk=await rawJ('books/'+f.key+'.json');const ar=bk.articles[x.ix];mgEditDlg({head:'Edit chapter',title:ar.title,text:bl2txt(ar.blocks),onSave:async(t,s,tx)=>{ar.title=t;ar.blocks=txt2bl(tx,ar.blocks);await mgPut([['books/'+f.key+'.json',bk]],'Edited '+f.name+' · '+t);mgDrawItems()}})}
    else{const d=await rawJ('sv/'+f.key+'.json');const bl=d.articles[0].blocks;mgEditDlg({head:'Edit '+x.title,text:bl[x.ix].x,single:1,onSave:async(t,s,tx)=>{bl[x.ix].x=tx.replace(/\s*\n\s*/g,' ').trim();await mgPut([['sv/'+f.key+'.json',d]],'Edited '+(c==='nd'?'Nididhyaas ':f.name+' · ')+x.title);mgDrawItems()}})}return}
  if(a==='rmi'&&x){if(!mgTwice(b))return;mgBusy(b,1,'Removing…');try{
      if(isPV){f.obj.items=f.obj.items.filter(i=>i.id!==x.id);if('n' in f.obj)f.obj.n=f.obj.items.length;await mgPut([[idxP,idxO()]],'Removed '+x.title+' from '+f.name)}
      else if(c==='granths'&&!VBK(f.key)){const bk=await rawJ('books/'+f.key+'.json');bk.articles.splice(x.ix,1);bk.articles.forEach((y,i)=>y.id='a'+(i+1));await mgPut([['books/'+f.key+'.json',bk]],'Removed a chapter from '+f.name)}
      else if(c==='nd'||VBK(f.key)){const K=c==='nd'?'sv-90':f.key;const d=await rawJ('sv/'+K+'.json');const bl=d.articles[0].blocks;const nx=bl[x.ix+1];bl.splice(x.ix,c==='nd'&&nx&&nx.n==null&&nx.k==='p'&&/^\(/.test(nx.x)?2:1);const W=[['sv/'+K+'.json',d]];if(c==='nd'){MG.svi.nd=bl.filter(y=>y.n!=null).length;W.push(['sv/index.json',MG.svi])}await mgPut(W,'Removed '+(c==='nd'?'Nididhyaas ':f.name+' · ')+x.title)}
      say('Removed');mgDrawItems();mgNavCounts()}catch(e){say('Could not remove: '+MGERR(e));mgBusy(b,0)}return}
  if(a==='move'&&x){const subs=MG.pv.sections.map(s=>`<optgroup label="${esc(s.name)}">${s.subs.filter(u=>u.id!==f.key).map(u=>`<option value="${esc(u.id)}">${esc(u.name)}</option>`).join('')}</optgroup>`).join('');
    mgDlg(`<form method="dialog" class="mgcard mgpad mgstack"><h2>Move pravachan</h2><p class="gu">${esc(x.title)}</p><label class="mgfld">Move to<select id="mgmv">${subs}</select></label><p class="mgmute mgsmall">Readers' highlights in this pravachan stay behind in the old place.</p><p class="mgmute" id="mgmi"></p>
      <div class="mgbtns end"><button class="mgbtn" value="cancel" formnovalidate>Cancel</button><button class="mgbtn p" id="mgmvb" type="button">Move</button></div></form>`);
    $('mgmvb').onclick=async e=>{mgBusy(e.target,1,'Moving…');try{let to=null;for(const s of MG.pv.sections)for(const u of s.subs)if(u.id===$('mgmv').value)to={s,u};
      const from=await rawJ('books/'+packOf(x.id)+'.json');const bk=from[x.id];to.u.items=to.u.items||[];const n=to.u.items.reduce((m,i)=>Math.max(m,itemNo(i)),0)+1;if(n>99)throw new Error('That folder is full (99)');
      const nid=pvId(to.u,n),tp='books/'+pvPack(to.u)+'.json';let tpk={};if(to.u.items.length){try{tpk=await rawJ(tp)}catch(z){}}
      const nm=to.u.name+' · Pravachan '+n;tpk[nid]={...bk,id:nid,name:nm,vol:to.s.name+' · '+to.u.name};const d=(bk.articles[0].subs||[])[0]||'';
      to.u.items.push({id:nid,name:nm,title:x.title,sub:['Pravachan '+n,dkey(d.split(' · ')[0])?d.split(' · ')[0]:''].filter(Boolean).join(' · ')});to.u.n=to.u.items.length;
      f.obj.items=f.obj.items.filter(i=>i.id!==x.id);f.obj.n=f.obj.items.length;delete from[x.id];
      await mgPut([[tp,tpk],['books/'+packOf(x.id)+'.json',from],['paravani/index.json',MG.pv]],'Moved '+x.title+' to '+to.u.name);mgClose();say('Moved');mgRoute()}catch(z){$('mgmi').textContent='Could not move: '+MGERR(z);mgBusy(e.target,0)}};return}
  if(a==='more'){mgDrawItems($('mgq')?$('mgq').value:'',+b.dataset.lim);return}
  if(a==='renf'&&f){mgDlg(`<form method="dialog" class="mgcard mgpad mgstack"><h2>Rename</h2><label class="mgfld">Name<input id="mgrn" value="${esc(f.name)}"></label><p class="mgmute" id="mgri"></p><div class="mgbtns end"><button class="mgbtn" value="cancel" formnovalidate>Cancel</button><button class="mgbtn p" id="mgrnb" type="button">Save</button></div></form>`);
    $('mgrnb').onclick=async e=>{const nm=$('mgrn').value.trim();if(!nm)return;mgBusy(e.target,1,'Saving…');try{const old=f.name;f.obj.name=nm;
      if(c==='granths'){const P=(VBK(f.key)?'sv/':'books/')+f.key+'.json';const bk=await rawJ(P);bk.name=nm;await mgPut([[P,bk],['granths/index.json',MG.gr]],'Renamed '+old+' to '+nm)}else await mgPut([[idxP,idxO()]],'Renamed '+old+' to '+nm);
      mgClose();mgRoute()}catch(z){$('mgri').textContent=MGERR(z);mgBusy(e.target,0)}};return}
  if(a==='rmf'&&f){if(!mgTwice(b,'Press again to remove '+f.name))return;mgBusy(b,1,'Removing…');try{f.arr.splice(f.arr.indexOf(f.obj),1);await mgPut([[c==='granths'?'granths/index.json':idxP,c==='granths'?MG.gr:idxO()]],'Removed '+f.name);say('Removed');location.hash='manage/sec/'+c}catch(e){say('Could not remove: '+MGERR(e));mgBusy(b,0)}return}
  if(a==='newf'){const secSel=c==='paravani'?`<label class="mgfld">Where<select id="mgnfs">${pvSecs(c).map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select></label>`:'';
    mgDlg(`<form method="dialog" class="mgcard mgpad mgstack"><h2>New folder</h2>${secSel}<label class="mgfld">Folder name<input id="mgnf" placeholder="e.g. Pune Shibir 2023"></label><p class="mgmute" id="mgnfi"></p><div class="mgbtns end"><button class="mgbtn" value="cancel" formnovalidate>Cancel</button><button class="mgbtn p" id="mgnfb" type="button">Create</button></div></form>`);
    $('mgnfb').onclick=async e=>{const nm=$('mgnf').value.trim();if(!nm){$('mgnfi').textContent='Type a name.';return}mgBusy(e.target,1,'Creating…');try{const id=mgNewFolder(c,nm,$('mgnfs')?$('mgnfs').value:c);
      await mgPut([[idxP,idxO()]],'New folder '+nm);mgClose();location.hash='manage/sec/'+c+'/'+encodeURIComponent(id)}catch(z){$('mgnfi').textContent=MGERR(z);mgBusy(e.target,0)}};return}
  if(a==='addvat'){mgDlg(`<form method="dialog" class="mgcard mgpad mgstack mgwide"><h2>Add a vat${c==='nd'?' to Nididhyaas':' to '+esc(f.name)}</h2><label class="mgfld">Vat<textarea id="mgnv" class="gu" rows="8"></textarea></label><label class="mgfld">Reference line (optional)<input id="mgnvr" class="gu" placeholder="(સ્વામીની વાતો · પ્રકરણ 1 · વાત 1)"></label><p class="mgmute" id="mgnvi"></p><div class="mgbtns end"><button class="mgbtn" value="cancel" formnovalidate>Cancel</button><button class="mgbtn p" id="mgnvb" type="button">Add vat</button></div></form>`);
    $('mgnvb').onclick=async e=>{const t=$('mgnv').value.replace(/\s*\n\s*/g,' ').trim();if(!t){$('mgnvi').textContent='Type or paste the vat.';return}mgBusy(e.target,1,'Saving…');try{const K=c==='nd'?'sv-90':f.key;const d=await rawJ('sv/'+K+'.json');const bl=d.articles[0].blocks;const n=bl.reduce((m,y)=>Math.max(m,y.n||0),0)+1;
      bl.push({k:'p',x:t,n});const r=$('mgnvr').value.trim();if(r)bl.push({k:'p',x:r});const W=[['sv/'+K+'.json',d]];if(c==='nd'){MG.svi.nd=bl.filter(y=>y.n!=null).length;W.push(['sv/index.json',MG.svi])}await mgPut(W,'Added '+(c==='nd'?'Nididhyaas':f.name)+' vat '+n);mgClose();say('Added');mgDrawItems();mgNavCounts()}catch(z){$('mgnvi').textContent=MGERR(z);mgBusy(e.target,0)}};return}
  if(a==='tovat'&&f){if(!mgTwice(b,'Press again: show '+f.name+' one vat per screen'))return;mgBusy(b,1,'Changing…');try{const bk=await rawJ('books/'+f.key+'.json');const id=vbNextId();const d=toVat(bk.articles,f.name,bk.by,id);
    const nv=d.articles[0].blocks.filter(y=>y.n!=null).length;if(!nv)throw new Error('No vato found in this book');const i=MG.gr.books.indexOf(f.obj);MG.gr.books[i]={id,name:f.name};
    await mgPut([['sv/'+id+'.json',d],['granths/index.json',MG.gr]],f.name+' now shows one vat per screen ('+nv+' vato)');say(nv+' vato · one per screen');location.hash='manage/sec/granths/'+id}catch(z){say('Could not change: '+MGERR(z));mgBusy(b,0)}return}
  if(a==='addbook'){mgBookDlg();return}};
const mgNewFolder=(c,nm,sid)=>{if(c==='pardarshi'){const n=MG.pp.folders.reduce((m,f)=>Math.max(m,+(f.id.match(/(\d+)$/)||[0,0])[1]),0)+1;const id='pp-'+pad2(n);MG.pp.folders.push({id,name:nm,sub:'',items:[]});return id}
  const s=MG.pv.sections.find(x=>x.id===(OWN[c]?c:sid));let id=slug(nm);while(MG.pv.sections.some(x=>x.subs.some(y=>y.id===id))||id==='swamishree')id+='-2';s.subs.push({id,name:nm,n:0,sub:'',items:[]});return id};
const mgDragInit=()=>{let src=null;document.querySelectorAll('[data-drag]').forEach(el=>{el.ondragstart=e=>{src=el.dataset.drag;e.dataTransfer.effectAllowed='move';el.classList.add('drag')};el.ondragend=()=>el.classList.remove('drag');
  el.ondragover=e=>{e.preventDefault();el.classList.add('over')};el.ondragleave=()=>el.classList.remove('over');
  el.ondrop=async e=>{e.preventDefault();el.classList.remove('over');const dst=el.dataset.drag;if(!src||src===dst)return;const A=MGS.F.find(x=>x.key===src),B=MGS.F.find(x=>x.key===dst);if(!A||!B||A.arr!==B.arr){say('Drag within the same group');return}
    const arr=A.arr;const fi=arr.indexOf(A.obj),ti=arr.indexOf(B.obj);arr.splice(fi,1);arr.splice(ti,0,A.obj);const c=MGS.c;
    try{await mgPut([[c==='granths'?'granths/index.json':c==='pardarshi'?'pardarshi/index.json':'paravani/index.json',c==='granths'?MG.gr:c==='pardarshi'?MG.pp:MG.pv]],'Changed the order in '+MGSEC.find(x=>x[0]===c)[1]);say('Order saved');mgRoute()}catch(z){say('Could not save: '+MGERR(z))}}})};
/* ---------- add pravachans ---------- */
const GEMINI_G=`Convert this Gujarati book into clean Unicode Gujarati plain text, exactly as written. Do not summarise, translate, correct or rephrase anything.

Rules:
- Skip the cover, title and credits pages, the index (અનુક્રમણિકા) and all page numbers.
- Start each chapter with a line: # <chapter title>
- Sub-headings inside a chapter start with ### .
- Verse / kirtan lines start with > (one line each).
- One blank line between paragraphs. Join lines that were only wrapped by the page width, and paragraphs that continue across a page break.
- If a word is unreadable, write it as [?word?].`;
const BYS=['પ. પૂ. હરિપ્રસાદ સ્વામી મહારાજ','પ. પૂ. પ્રબોધ સ્વામી મહારાજ'];
const MGA={};
const mgDrop=(id,acc,label,hint)=>`<label class="mgdrop" id="${id}z">${MGI.up}<b>${label}</b><span class="mgmute">${hint}</span><span class="mgbtn s">Choose file</span><input type="file" id="${id}" accept="${acc}" multiple hidden></label>`;
const mgDropInit=(id,fn)=>{const z=$(id+'z'),inp=$(id);if(!z)return;inp.onchange=()=>{if(inp.files.length)fn([...inp.files])};
  z.ondragover=e=>{e.preventDefault();z.classList.add('over')};z.ondragleave=()=>z.classList.remove('over');z.ondrop=e=>{e.preventDefault();z.classList.remove('over');if(e.dataTransfer.files.length)fn([...e.dataTransfer.files])}};
const mgGemRow=k=>`<div class="mgrow2"><span class="mgmute">PDF in an old font or a scan? Convert it with Gemini using this prompt, then drop the .txt here.</span><button class="mgbtn s" type="button" data-mg="gprompt" data-p="${k}">Copy Gemini prompt</button></div>`;
const mgReadFiles=async(files,prompt,box,k)=>{const st=t=>{box.innerHTML=`<div class="mgsoft mgpad"><span>${esc(t)}</span></div>`};
  try{const r=await readDocs(files,prompt,st,k==='pv');box.innerHTML='';return r.txt}
  catch(e){if(MGERR(e)==='OLDFONT')box.innerHTML=`<div class="mgsoft mgpad mgstack"><b>${esc(e.file||'This PDF')} can't be read directly</b><span>It uses an old Gujarati font or is a scan. Give the PDF to Gemini with the prompt, save its answer as a .txt file, and drop that here.</span><button class="mgbtn s" type="button" data-mg="gprompt" data-p="${k}">Copy Gemini prompt</button></div>`;
    else box.innerHTML=`<div class="mgsoft mgpad">Could not read the file: ${esc(MGERR(e))}</div>`;return null}};
const mgAddTargets=()=>{const T=[];for(const s of MG.pv.sections)if(!BOOKS.includes(s.id))T.push({v:OWN[s.id]?s.id:'paravani:'+s.id,c:OWN[s.id]?s.id:'paravani',name:OWN[s.id]||'Paravani › '+s.name,subs:s.subs,sec:s});
  T.push({v:'pardarshi',c:'pardarshi',name:'Pardarshi Paravani',subs:MG.pp.folders});return T};
const mgAdd=(c,fk)=>{const T=mgAddTargets();let t=T.find(x=>x.c===c&&(!fk||x.subs.some(u=>u.id===fk)))||T.find(x=>x.c===c)||T[0];MGA.t=t;MGA.fk=fk||(t.subs[0]&&t.subs[0].id)||'';MGA.P=[];
  return mgCrumb([['Overview','manage'],[MGSEC.find(x=>x[0]===t.c)[1],'manage/sec/'+t.c],['Add pravachans','']])+mgHead('Add pravachans','Three steps. Nothing reaches readers until you press Publish.')+
  `<section class="mgcard mgpad mgstack"><div class="mgstep"><b>1</b> Where should they go?</div><div class="mggrid2">
  <label class="mgfld">Section<select id="mgas">${T.map(x=>`<option value="${esc(x.v)}"${x===t?' selected':''}>${esc(x.name)}</option>`).join('')}</select></label>
  <label class="mgfld">Folder<select id="mgaf"></select></label></div>
  <label class="mgfld" id="mganl" hidden>New folder name<input id="mgan" placeholder="e.g. Pune Shibir 2023"></label>
  <label class="mgfld" id="mgabl">Spoken by<select id="mgab">${BYS.map(b=>`<option>${b}</option>`).join('')}</select></label></section>
  <section class="mgcard mgpad mgstack"><div class="mgstep"><b>2</b> Add the PDF or text file</div>${mgDrop('mgaf1','.pdf,.txt,application/pdf,text/plain','Drop a PDF or a .txt file here','A PDF with normal Gujarati text, or a .txt file (for example from Gemini).')}<div id="mgast"></div>${mgGemRow('pv')}</section>
  <section class="mgcard mgpad mgstack"><div class="mgstep"><b>3</b> Check and publish</div><div id="mgap"><p class="mgmute">The pravachans found in your file will show here.</p></div></section>`};
const mgAddInit=()=>{const fill=()=>{const t=MGA.t=mgAddTargets().find(x=>x.v===$('mgas').value);$('mgaf').innerHTML=t.subs.map(u=>`<option value="${esc(u.id)}"${u.id===MGA.fk?' selected':''}>${esc(u.name)}</option>`).join('')+'<option value="">+ New folder…</option>';
    if(!t.subs.some(u=>u.id===MGA.fk))$('mgaf').value=t.subs[0]?t.subs[0].id:'';$('mganl').hidden=!!$('mgaf').value;$('mgabl').hidden=t.c==='pardarshi';$('mgab').value=t.c==='akshar'||t.c==='students'?BYS[1]:BYS[0]};
  fill();$('mgas').onchange=()=>{MGA.fk='';fill()};$('mgaf').onchange=()=>{MGA.fk=$('mgaf').value;$('mganl').hidden=!!$('mgaf').value};
  mgDropInit('mgaf1',async files=>{MGA.name=files.map(f=>f.name).join(', ');const txt=await mgReadFiles(files,GEMINI,$('mgast'),'pv');if(txt==null)return;MGA.P=parseTxt(txt,files[0].name.replace(/\.(txt|pdf)$/i,''));mgAddDraw()})};
const mgAddDraw=()=>{const P=MGA.P,box=$('mgap');if(!P.length){box.innerHTML='<p class="mgmute">No text found in this file.</p>';return}
  box.innerHTML=`<p class="mgmute">Found ${P.length} pravachan${P.length===1?'':'s'} in <b>${esc(MGA.name)}</b>. Fix a title or date here if needed.</p><div class="mgtw"><table class="mgt"><thead><tr><th scope="col" style="width:20%">Date</th><th scope="col" style="width:50%">Title</th><th scope="col" style="width:18%">Check</th><th scope="col" style="width:12%;text-align:right">Text</th></tr></thead><tbody>
  ${P.map((x,i)=>`<tr><td><input class="mgin" data-pd="${i}" value="${esc(x.dt)}" aria-label="Date" placeholder="23 Apr 2022"></td><td><input class="mgin gu" data-pt="${i}" value="${esc(x.title)}" aria-label="Title"></td><td>${chip(nUnsure(x.blocks))}</td><td style="text-align:right"><button class="mgbtn s" type="button" data-mg="aprev" data-ix="${i}">Preview</button></td></tr>`).join('')}</tbody></table></div>
  <p class="mgmute" id="mgai"></p><div class="mgbtns end"><a class="mgbtn" href="#manage/sec/${MGA.t.c}">Cancel</a><button class="mgbtn p" type="button" data-mg="apub">Publish ${P.length} pravachan${P.length===1?'':'s'}</button></div>`;
  box.oninput=e=>{const d=e.target.dataset;if(d.pd!=null)P[+d.pd].dt=e.target.value.trim();if(d.pt!=null)P[+d.pt].title=e.target.value.trim()}};
const mgAddPub=async b=>{const info=$('mgai');const P=MGA.P,t=MGA.t;for(const x of P){if(x.dt&&!dkey(x.dt)){const d=ddmm(x.dt);if(d)x.dt=d;else{info.textContent='Write dates like 23 Apr 2022: '+x.dt;return}}if(!x.title){info.textContent='Every pravachan needs a title.';return}}
  mgBusy(b,1,'Publishing…');try{let fid=$('mgaf').value;if(!fid){const nm=$('mgan').value.trim();if(!nm){info.textContent='Type a name for the new folder.';mgBusy(b,0);return}fid=mgNewFolder(t.c,nm,t.sec?t.sec.id:'');t.subs=t.c==='pardarshi'?MG.pp.folders:t.sec.subs}
    const u=t.subs.find(x=>x.id===fid);u.items=u.items||[];const files=[];
    if(t.c==='pardarshi'){const FF=(u.id.match(/(\d+)$/)||[0,'99'])[1].padStart(2,'0');const pk='books/pk-pp-'+FF+'.json';let pack={};if(u.items.length){try{pack=await rawJ(pk)}catch(z){}}
      let n=MG.pp.folders.reduce((m,f)=>Math.max(m,...(f.items||[]).map(i=>+((i.id.match(/-(\d{3})$/)||[0,0])[1]))),0);
      for(const x of P){n++;const id='bk-pp-'+FF+'-'+String(n).padStart(3,'0');const nm='Pardarshi Paravani · Pravachan '+n;
        pack[id]={id,name:nm,vol:u.name+(x.dt?' · '+x.dt:''),by:BYS[0],articles:[{id:'a1',title:x.title,subs:['Pravachan '+n+(x.dt?' · '+x.dt:'')],pages:[],blocks:x.blocks}]};u.items.push({id,title:x.title,sub:'Pravachan '+n+(x.dt?' · '+x.dt:'')})}
      files.push([pk,pack],['pardarshi/index.json',MG.pp])}
    else{const pk='books/'+pvPack(u)+'.json';let pack={};if(u.items.length){try{pack=await rawJ(pk)}catch(z){}}let n=u.items.reduce((m,i)=>Math.max(m,itemNo(i)),0);if(n+P.length>99)throw new Error('A folder can hold at most 99 pravachans');
      const by=$('mgab').value,vol=t.sec.name+' · '+u.name;
      for(const x of P){n++;const id=pvId(u,n);const nm=u.name+' · Pravachan '+n;pack[id]={id,name:nm,vol,by,articles:[{id:'a1',title:x.title,subs:[[x.dt,x.when].filter(Boolean).join(' · ')],pages:[],blocks:x.blocks}]};
        u.items.push({id,name:nm,title:x.title,sub:['Pravachan '+n,x.dt].filter(Boolean).join(' · ')})}
      u.n=u.items.length;files.push([pk,pack],['paravani/index.json',MG.pv])}
    if(u.items.every(i=>dkey((i.sub||'').split(' · ')[1])))u.items.sort((a,b)=>dkey(a.sub.split(' · ')[1]).localeCompare(dkey(b.sub.split(' · ')[1])));
    await mgPut(files,`Added ${P.length} pravachan${P.length===1?'':'s'} to ${u.name}`);say('Published');location.hash='manage/sec/'+t.c+'/'+encodeURIComponent(u.id)}catch(e){info.textContent='Could not publish: '+MGERR(e);mgBusy(b,0)}};
/* ---------- add a granth ---------- */
const mgBookDlg=()=>{let CH=[];mgDlg(`<form method="dialog" class="mgcard mgpad mgstack mgwide"><h2>Add a book</h2><div class="mggrid2"><label class="mgfld">Book name<input id="mgbn" placeholder="e.g. Amrut Bindu 2"></label><label class="mgfld">By<select id="mgbb">${BYS.map(b=>`<option>${b}</option>`).join('')}</select></label></div>
  ${mgDrop('mgbf','.pdf,.txt,application/pdf,text/plain','Drop the book PDF or a .txt file','Chapters are found from the headings (lines starting with #).')}<label class="mgchk"><input type="checkbox" id="mgbv"> One vat per screen (a book of numbered vato, like Nididhyaas)</label>${mgGemRow('book')}<div id="mgbst"></div><div id="mgbp"></div><p class="mgmute" id="mgbi"></p>
  <div class="mgbtns end"><button class="mgbtn" value="cancel" formnovalidate>Cancel</button><button class="mgbtn p" id="mgbsave" type="button" disabled>Add book</button></div></form>`);
  mgDropInit('mgbf',async files=>{$('mgbsave').disabled=true;const txt=await mgReadFiles(files,GEMINI_G,$('mgbst'),'book');if(txt==null)return;CH=parseIssueTxt(txt);if(!$('mgbn').value)$('mgbn').value=files[0].name.replace(/\.(txt|pdf)$/i,'');
    $('mgbp').innerHTML=CH.length?`<p class="mgmute">${CH.length} chapter${CH.length===1?'':'s'} found:</p><ol class="mgol gu">${CH.map(x=>`<li>${esc(x.title)} ${nUnsure(x.blocks)?chip(nUnsure(x.blocks)):''}</li>`).join('')}</ol>`:'<p class="mgmute">No text found.</p>';$('mgbsave').disabled=!CH.length});
  $('mgbsave').onclick=async e=>{const nm=$('mgbn').value.trim();if(!nm){$('mgbi').textContent='Type the book name.';return}mgBusy(e.target,1,'Saving…');try{let id='bk-g-'+slug(nm);while(MG.gr.books.some(b=>b.id===id))id+='-2';
    if($('mgbv').checked){id=vbNextId();const d=toVat(CH,nm,$('mgbb').value,id);MG.gr.books.push({id,name:nm});await mgPut([['sv/'+id+'.json',d],['granths/index.json',MG.gr]],'Added book '+nm+' ('+d.articles[0].blocks.filter(y=>y.n!=null).length+' vato)')}else{
    MG.gr.books.push({id,name:nm});await mgPut([['books/'+id+'.json',{id,name:nm,vol:nm,by:$('mgbb').value,articles:CH}],['granths/index.json',MG.gr]],'Added book '+nm)}mgClose();location.hash='manage/sec/granths/'+id}catch(z){$('mgbi').textContent=MGERR(z);mgBusy(e.target,0)}}};
/* ---------- Patrika ---------- */
const MGP={};
const mgPatrika=id=>{const it=MG.pi.find(x=>x.id===id);MGP.id=it?id:'';
  const list=`<section class="mgcard mgfolders" aria-label="Issues"><h2 class="mgcap">Issues</h2><a href="#manage/patrika" class="mgfrow${it?'':' on'}"><span>${MGI.plus} New issue</span></a>${MG.pi.map(x=>`<a href="#manage/patrika/${x.id}" class="mgfrow${x.id===id?' on':''}"><span>${MON3[x.month]} ${x.year}</span><span class="mgmute">Live</span></a>`).join('')}</section>`;
  if(it)return mgCrumb([['Overview','manage'],['Patrika','manage/patrika'],[MON3[it.month]+' '+it.year,'']])+mgHead(MON3[it.month]+' '+it.year,'Fix a word in any article, or remove the issue.',`<a class="mgbtn" href="#manage/ver/patrika/${it.id}">Earlier versions</a><button class="mgbtn" type="button" data-mg="rmissue">Remove issue</button>`)+`<div class="mgsplit">${list}<section class="mgstack mgright" id="mgpi"><p class="mgmute">Loading…</p></section></div>`;
  MGP.A=[];MGP.th=[];const now=new Date();
  return mgCrumb([['Overview','manage'],['Patrika','manage/patrika'],['New issue','']])+mgHead('Add a Patrika issue','Readers get a “New issue” badge once you publish.')+`<div class="mgsplit">${list}<div class="mgstack mgright">
  <section class="mgcard mgpad mgstack"><div class="mgstep"><b>1</b> Which issue?</div><div class="mggrid3"><label class="mgfld">Month<select id="mgpm">${MON3.slice(1).map((m,i)=>`<option value="${i+1}"${i===(now.getMonth()+1)%12?' selected':''}>${m}</option>`).join('')}</select></label>
  <label class="mgfld">Year<input id="mgpy" inputmode="numeric" value="${now.getMonth()===11?now.getFullYear()+1:now.getFullYear()}"></label><label class="mgfld">Volume line<input id="mgpv" class="gu" placeholder="વર્ષ ૪ · અંક ૧૨"></label></div></section>
  <section class="mgcard mgpad mgstack"><div class="mgstep"><b>2</b> Add the articles</div>${mgDrop('mgpf','.txt,text/plain','Drop the issue’s .txt file here','Make it with Gemini from the patrika pages, using the prompt below. Each article starts with a line beginning with #.')}<div id="mgpst"></div>${mgGemRow('pat')}</section>
  <section class="mgcard mgpad mgstack"><div class="mgstep"><b>3</b> Check and publish</div><div id="mgpa"><p class="mgmute">The articles found will show here.</p></div></section></div></div>`};
const mgPatrikaInit=async()=>{if(MGP.id){const box=$('mgpi');const is=await rawJ('issues/'+MGP.id+'.json');MGP.is=is;
    box.innerHTML=`<div class="mgtw"><table class="mgt"><thead><tr><th scope="col" style="width:6%">#</th><th scope="col" style="width:64%">Article</th><th scope="col" style="width:30%;text-align:right">Actions</th></tr></thead><tbody>${is.articles.map((a,i)=>`<tr><td class="mgmute">${i+1}</td><td><div class="gu mgtt">${esc(a.title)}</div><div class="mgmute mgsmall gu">${esc((a.subs||[]).join(' · '))}</div></td><td><div class="mgbtns end"><button class="mgbtn s" type="button" data-mg="pedit" data-ix="${i}">Edit</button></div></td></tr>`).join('')}</tbody></table></div>`;return}
  mgDropInit('mgpf',async files=>{MGP.name=files.length===1?files[0].name:files.length+' files';const txt=await mgReadFiles(files,GEMINI_P,$('mgpst'),'pat');if(txt==null)return;MGP.A=parseIssueTxt(txt);MGP.th=[];mgPatrikaDraw()})};
const mgPatrikaDraw=()=>{const A=MGP.A,box=$('mgpa');if(!A.length){box.innerHTML='<p class="mgmute">No articles found.</p>';return}
  const y=+$('mgpy').value,m=+$('mgpm').value,id=`${y}-${pad2(m)}`;
  box.innerHTML=`<p class="mgmute">Found ${A.length} article${A.length===1?'':'s'} in ${esc(MGP.name)}. Open one to read it as readers will, and fix a word if needed.${MG.pi.some(x=>x.id===id)?' <b>'+MON3[m]+' '+y+' already exists and will be replaced.</b>':''}</p>
  <div class="mgstack">${A.map((a,i)=>`<div class="mgart"><div><div class="gu mgat">${esc(a.title)}</div><div class="mgmute mgsmall">${a.blocks.length} paragraphs${a.pages.length?' · pages '+a.pages[0]+'–'+a.pages[a.pages.length-1]:''}</div></div><div class="mgbtns">${chip(nUnsure(a.blocks))}<button class="mgbtn s" type="button" data-mg="pread" data-ix="${i}">Read</button></div></div>`).join('')}</div>
  <div class="mgsoft mgpad mgstack"><b>Thought of the day</b><span class="mgmute">While reading an article, select a sentence and press “Use as thought”. Picked so far: ${MGP.th.length}.</span>${MGP.th.length?`<ul class="mgol gu">${MGP.th.map((t,i)=>`<li>${esc(t.t)} <button class="mglink" type="button" data-mg="pthrm" data-ix="${i}">Remove</button></li>`).join('')}</ul>`:''}</div>
  <p class="mgmute" id="mgpi2"></p><div class="mgbtns end"><button class="mgbtn p" type="button" data-mg="ppub">Publish ${MON3[m]} ${y}</button></div>`};
const mgRead=(a,ai,onEdit)=>{const d=mgDlg(`<div class="mgcard mgpad mgstack mgwide"><div class="mghead2"><h2 class="gu">${esc(a.title)}</h2><div class="mgbtns"><button class="mgbtn s" type="button" id="mgrth">Use as thought</button><button class="mgbtn s" type="button" id="mgred">Edit text</button><button class="mgbtn s" type="button" id="mgrx">Close</button></div></div>
  <div class="mgreader gu">${(a.subs||[]).map(s=>`<p class="mgmute">${esc(s)}</p>`).join('')}${a.blocks.map((b,i)=>{const x=esc(b.x.replace(/\{\{pg:\d+\}\}/g,'')).replace(/\[\?([^\]]*)\?\]/g,'<mark>$1</mark>');return b.k==='h'?`<h3 data-b="${i}">${x}</h3>`:b.k==='v'?`<p class="v" data-b="${i}">${x.replace(/\n/g,'<br>')}</p>`:`<p data-b="${i}">${b.k==='b'?'• ':''}${x}</p>`}).join('')}</div><p class="mgmute" id="mgri2"></p></div>`);
  $('mgrx').onclick=mgClose;$('mgred').onclick=()=>{mgClose();onEdit()};
  let last=null;const grab=()=>{const s=getSelection();const t=s.toString().replace(/\s+/g,' ').trim();if(!t||!s.anchorNode)return;const el=(s.anchorNode.nodeType===1?s.anchorNode:s.anchorNode.parentElement).closest('.mgreader [data-b]');if(el)last={t,b:el.dataset.b}};
  document.addEventListener('selectionchange',grab);d.addEventListener('close',()=>document.removeEventListener('selectionchange',grab),{once:true});
  $('mgrth').onmousedown=e=>e.preventDefault();
  $('mgrth').onclick=()=>{grab();if(!last){$('mgri2').textContent='Select a sentence first.';return}MGP.th.push({b:'a'+(ai+1)+'-'+last.b,t:last.t});$('mgri2').textContent='Added: '+last.t;last=null;getSelection().removeAllRanges()}};
const mgPatAct=async(a,b)=>{const ix=+b.dataset.ix;
  if(a==='pread'){const ar=MGP.A[ix];mgRead(ar,ix,()=>mgEditDlg({head:'Edit article',title:ar.title,sub:(ar.subs||[]).join(' · '),text:bl2txt(ar.blocks),onSave:async(t,s,tx)=>{ar.title=t;ar.subs=s?s.split(' · '):[];ar.blocks=txt2bl(tx,ar.blocks);mgPatrikaDraw()}}));
    $('mgdlg').addEventListener('close',()=>mgPatrikaDraw(),{once:true});return}
  if(a==='pthrm'){MGP.th.splice(ix,1);mgPatrikaDraw();return}
  if(a==='pedit'){const is=MGP.is,ar=is.articles[ix];mgEditDlg({head:'Edit article',title:ar.title,sub:(ar.subs||[]).join(' · '),text:bl2txt(ar.blocks),onSave:async(t,s,tx)=>{ar.title=t;ar.subs=s?s.split(' · '):[];ar.blocks=txt2bl(tx,ar.blocks);
    const e=MG.pi.find(x=>x.id===is.id);if(e)e.titles=is.articles.map(x=>x.title);await mgPut([['issues/'+is.id+'.json',is],['issues/index.json',MG.pi]],'Edited '+MON3[is.month]+' '+is.year+' · '+t);mgRoute()}});return}
  if(a==='rmissue'){if(!mgTwice(b,'Press again to remove this issue'))return;mgBusy(b,1,'Removing…');try{const it=MG.pi.find(x=>x.id===MGP.id);MG.pi.splice(MG.pi.indexOf(it),1);await mgPut([['issues/index.json',MG.pi]],'Removed '+MON3[it.month]+' '+it.year);say('Removed');location.hash='manage/patrika'}catch(e){say('Could not remove: '+MGERR(e));mgBusy(b,0)}return}
  if(a==='ppub'){const info=$('mgpi2');const y=+$('mgpy').value,m=+$('mgpm').value;if(!(y>1900&&y<2200)){info.textContent='Check the year.';return}mgBusy(b,1,'Publishing…');
    try{const id=`${y}-${pad2(m)}`;const A=MGP.A;const issue={id,year:y,month:m,name:GMN[m-1]+' '+guD(y),vol:$('mgpv').value.trim(),articles:A};
      const L=MG.pi.filter(x=>x.id!==id);L.push({id,year:y,month:m,name:issue.name,titles:A.map(x=>x.title)});L.sort((p,q)=>q.year-p.year||q.month-p.month);
      let ex={thoughts:[],prasangs:[]};try{ex=await rawJ('issues/extras.json')}catch(z){}ex.thoughts=(ex.thoughts||[]).filter(t=>t.issue!==id).concat(MGP.th.map(t=>({issue:id,b:t.b,t:t.t})));
      ex.prasangs=(ex.prasangs||[]).filter(t=>t.issue!==id).concat(A.flatMap((ar,ai)=>ar.blocks.map((bk,bi)=>bk.k==='h'?{issue:id,b:'a'+(ai+1)+'-'+bi,title:bk.x.replace(/\{\{pg:\d+\}\}/g,'')}:null).filter(Boolean)));
      await mgPut([['issues/'+id+'.json',issue],['issues/index.json',L],['issues/extras.json',ex]],'Added Patrika '+MON3[m]+' '+y);say('Published');location.hash='manage/patrika/'+id}catch(e){info.textContent='Could not publish: '+MGERR(e);mgBusy(b,0)}return}};
/* ---------- Faxes ---------- */
const MGF={};
const faxKey=d=>{const m=(d||'').match(/(\d+)\.(\d+)\.(\d{4})/);return m?m[3]+pad2(m[2])+pad2(m[1]):''};
const faxNorm=s=>{s=String(s||'').trim();if(!s)return '';const m=s.match(/^(\d{1,2})[-./ ](\d{1,2})[-./ ](\d{4})$/);return m&&+m[2]<=12&&+m[1]<=31?(+m[1])+'.'+(+m[2])+'.'+m[3]:null};
const faxInsert=(fx,nf)=>{const key=faxKey(nf.date);const idx=[...fx.faxes.keys()].filter(i=>fx.faxes[i].cat===nf.cat);let pos;
  if(!key){pos=idx.length?idx[idx.length-1]+1:fx.faxes.length}else{const before=idx.filter(i=>faxKey(fx.faxes[i].date)&&faxKey(fx.faxes[i].date)<=key).pop();pos=before!=null?before+1:(idx.length?idx[0]:fx.faxes.length)}fx.faxes.splice(pos,0,nf)};
const mgFaxes=cat=>{const fx=MG.fx;const c=fx.cats.find(x=>x.id===cat)||fx.cats[0];MGF.c=c;MGF.files=[];MGF.lim=12;
  return mgCrumb([['Overview','manage'],['Faxes','']])+mgHead('Faxes','Each category lists faxes oldest first. Numbers (Fax 1, Fax 2…) follow the dates.')+
  `<div class="mgbtns">${fx.cats.map(x=>`<a class="mgbtn s${x===c?' on':''}" href="#manage/faxes/${esc(x.id)}">${esc(x.name)} <span class="mgmute">${fx.faxes.filter(f=>f.cat===x.id).length}</span></a>`).join('')}<button class="mgbtn s" type="button" data-mg="newcat">${MGI.plus} New category</button></div>
  <label class="mgavm"><input type="checkbox" data-mg="avm" data-k="fax"${c.avm?' checked':''}><span><b>AVM only</b><span class="mgmute">Only Full readers can see faxes in ${esc(c.name)}. General readers won't see this category.</span></span></label>
  ${c.id==='sarva'?'<div class="mgavm mghid" id="mgotd"><p class="mgmute">Loading readers…</p></div>':''}<section class="mgcard mgpad mgstack"><h2>Add a fax to ${esc(c.name)}</h2><div class="mgfaxadd">${mgDrop('mgff','image/*,.pdf,application/pdf','Drop the fax pages here','Photos or scans (JPG, PNG) or a PDF. One fax can have several pages.')}
  <div class="mgstack"><div id="mgfprev" class="mgthumbs"></div><div class="mggrid2"><label class="mgfld">Date<input id="mgfd" placeholder="e.g. 14.2.2019"></label><label class="mgfld">Place<input id="mgfp" placeholder="optional"></label></div>
  <label class="mgfld">Typed text (optional)<textarea id="mgft" class="gu" rows="3" placeholder="Only for typed faxes, so they can be searched"></textarea></label><span class="mgmute mgsmall">It will be placed by date. With no date it goes at the end.</span><p class="mgmute" id="mgfi"></p>
  <div class="mgbtns end"><button class="mgbtn p" type="button" data-mg="faxadd">Add fax</button></div></div></div></section>
  <section class="mgstack"><p class="mgmute" id="mgth" role="status"></p><div class="mgrow2"><h2>In ${esc(c.name)}</h2><span class="mgmute">Click a fax to change its date, move it or remove it</span></div><div id="mgfgrid"></div></section>`};
const mgFaxGrid=()=>{const c=MGF.c,L=MG.fx.faxes.filter(f=>f.cat===c.id);const S=L.map((f,i)=>({f,n:i+1})).slice(-MGF.lim);
  $('mgfgrid').innerHTML=(L.length>MGF.lim?`<p class="mgmute">Showing the latest ${MGF.lim} of ${L.length} · <button class="mglink" type="button" data-mg="faxall">Show all</button></p>`:'')+`<div class="mgfaxes">${S.map(({f,n})=>`<button type="button" class="mgfax" data-mg="faxopen" data-id="${esc(f.id)}">${f.imgs&&f.imgs[0]?`<img alt="" loading="lazy" src="${esc(thSrc(f.imgs[0]))}">`:`<span class="mgfaxt gu">${esc((f.text||'').slice(0,60))}</span>`}<b>Fax ${n}</b><span class="mgmute">${esc([f.date,f.place].filter(Boolean).join(' · ')||'No date')}</span></button>`).join('')}</div>`};
const pdfToImgs=async f=>{const pj=await pdfJs();const doc=await pj.getDocument({data:await f.arrayBuffer()}).promise;const out=[];for(let i=1;i<=doc.numPages;i++){const pg=await doc.getPage(i);const v0=pg.getViewport({scale:1});const s=Math.min(3,1600/Math.max(v0.width,v0.height));const v=pg.getViewport({scale:s});
  const c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:x,viewport:v}).promise;
  let q=.85,u=c.toDataURL('image/jpeg',q);while(u.length>590000&&q>.5){q-=.08;u=c.toDataURL('image/jpeg',q)}out.push(u)}return out};
const mgFaxInit=()=>{mgFaxGrid();if($('mgotd'))mgOtdDraw();mgDropInit('mgff',async files=>{const info=$('mgfi');MGF.files=[];$('mgfprev').innerHTML='';try{for(const f of files){info.textContent='Preparing '+f.name+'…';
    if(/\.pdf$/i.test(f.name)||f.type==='application/pdf')MGF.files.push(...await pdfToImgs(f));else MGF.files.push(await toDataURL(f))}
    info.textContent=MGF.files.length+' page'+(MGF.files.length===1?'':'s')+' ready.';$('mgfprev').innerHTML=MGF.files.map(u=>`<img alt="" src="${u}">`).join('')}catch(e){info.textContent='Could not open: '+MGERR(e)}})};
const mgFaxAct=async(a,b)=>{const fx=MG.fx,c=MGF.c;
  if(a==='faxall'){MGF.lim=1e4;mgFaxGrid();return}
  if(a==='faxadd'){const info=$('mgfi');const date=faxNorm($('mgfd').value);if(date===null){info.textContent='Write the date like 14.2.2019.';return}const text=$('mgft').value.trim();
    if(!MGF.files.length&&!text){info.textContent='Add the fax pages first (or typed text).';return}mgBusy(b,1,'Saving…');
    try{const mx=fx.faxes.filter(f=>f.cat===c.id).reduce((m,f)=>Math.max(m,+(f.id.match(/-(\d+)$/)||[0,0])[1]),0)+1;const id=c.id+'-'+String(mx).padStart(3,'0');const files=[],imgs=[];
      MGF.files.forEach((u,i)=>{const p='img/'+id+'-'+(i+1)+'.jpg';imgs.push(p);files.push(['faxes/'+p,u])});const nf={id,cat:c.id,date,place:$('mgfp').value.trim(),to:'',imgs};if(text){nf.text=text;nf.typed=true}
      faxInsert(fx,nf);files.push(['faxes/index.json',fx]);await mgPut(files,'Added a fax to '+c.name+(date?' ('+date+')':''));say('Fax added');mgRoute()}catch(e){info.textContent='Could not save: '+MGERR(e);mgBusy(b,0)}return}
  if(a==='newcat'){mgDlg(`<form method="dialog" class="mgcard mgpad mgstack"><h2>New category</h2><label class="mgfld">Name<input id="mgnc" placeholder="e.g. Youth Shibir"></label><p class="mgmute" id="mgnci"></p><div class="mgbtns end"><button class="mgbtn" value="cancel" formnovalidate>Cancel</button><button class="mgbtn p" id="mgncb" type="button">Create</button></div></form>`);
    $('mgncb').onclick=async e=>{const nm=$('mgnc').value.trim();if(!nm)return;mgBusy(e.target,1,'Saving…');try{let id=slug(nm);while(fx.cats.some(x=>x.id===id))id+='-2';fx.cats.push({id,name:nm});await mgPut([['faxes/index.json',fx]],'New fax category '+nm);mgClose();location.hash='manage/faxes/'+id}catch(z){$('mgnci').textContent=MGERR(z);mgBusy(e.target,0)}};return}
  if(a==='faxopen'){const f=fx.faxes.find(x=>x.id===b.dataset.id);const n=fx.faxes.filter(x=>x.cat===f.cat).indexOf(f)+1;
    mgDlg(`<form method="dialog" class="mgcard mgpad mgstack mgwide"><div class="mghead2"><h2>Fax ${n}</h2><button class="mgbtn s" value="cancel" formnovalidate>Close</button></div><div class="mgfaxview">${(f.imgs||[]).map(p=>`<img alt="Fax page" src="${GATED?'gc:':''}faxes/${esc(p)}">`).join('')||`<div class="gu mgreader">${esc(f.text||'')}</div>`}</div>
      <div class="mggrid3"><label class="mgfld">Date<input id="mgfed" value="${esc(f.date)}" placeholder="14.2.2019"></label><label class="mgfld">Place<input id="mgfep" value="${esc(f.place)}"></label><label class="mgfld">Category<select id="mgfec">${fx.cats.map(x=>`<option value="${esc(x.id)}"${x.id===f.cat?' selected':''}>${esc(x.name)}</option>`).join('')}</select></label></div><p class="mgmute" id="mgfei"></p>
      <div class="mgbtns end"><button class="mgbtn" type="button" id="mgferm">Remove</button><button class="mgbtn p" type="button" id="mgfes">Save</button></div></form>`);
    $('mgfes').onclick=async e=>{const d=faxNorm($('mgfed').value);if(d===null){$('mgfei').textContent='Write the date like 14.2.2019.';return}mgBusy(e.target,1,'Saving…');try{fx.faxes.splice(fx.faxes.indexOf(f),1);f.date=d;f.place=$('mgfep').value.trim();f.cat=$('mgfec').value;faxInsert(fx,f);
      await mgPut([['faxes/index.json',fx]],'Changed a fax in '+(fx.cats.find(x=>x.id===f.cat)||{}).name);mgClose();mgRoute()}catch(z){$('mgfei').textContent=MGERR(z);mgBusy(e.target,0)}};
    $('mgferm').onclick=async e=>{if(!mgTwice(e.target))return;mgBusy(e.target,1,'Removing…');try{fx.faxes.splice(fx.faxes.indexOf(f),1);await mgPut([['faxes/index.json',fx]],'Removed Fax '+n+' from '+c.name);mgClose();mgRoute()}catch(z){$('mgfei').textContent=MGERR(z);mgBusy(e.target,0)}};return}};
/* ---------- Readers ---------- */
const MGR={};
const mgReaders=()=>mgCrumb([['Overview','manage'],['Readers','']])+mgHead('Readers','Only people on this list can open the app. They sign in with Google or an email link.')+
  `<section class="mgcard mgpad mgstack"><h2>Add readers</h2><label class="mgfld">Paste names and emails (copy the rows straight from Excel)<textarea id="mgrp" rows="4" placeholder="Name    email@yourschool.org"></textarea></label><div id="mgrchk"></div>
  <div class="mgrow2"><span class="mgacc"><b>Access for these people</b><span class="mgseg" role="group" aria-label="Access">${['full','general'].map(g=>`<button type="button" data-mg="rgnew" data-g="${g}" aria-pressed="${(MGR.g||'full')===g}">${g==='full'?'Full':'General'}</button>`).join('')}</span><span class="mgmute">General = everything except AVM-only folders</span></span></div>
  <div class="mgrow2"><span class="mgmute">You’ll see the list before anyone is added.</span><button class="mgbtn p" type="button" data-mg="rchk">Check list</button></div></section>
  <section class="mgstack" id="mgrl"><p class="mgmute">Loading…</p></section>`;
const mgRParse=t=>t.split(/\n/).map(l=>{const m=l.match(/[^\s<>,;]+@[^\s<>,;]+\.[a-z]{2,}/i);return m?{email:m[0].toLowerCase(),name:l.replace(m[0],'').replace(/[\t,;<>"]+/g,' ').replace(/\s+/g,' ').trim()}:null}).filter(Boolean);
const mgRDraw=async(q='')=>{const box=$('mgrl');if(!MGR.L){try{MGR.L=await PSync.readers()}catch(e){box.innerHTML='<p class="mgmute">Could not load the list: '+esc(MGERR(e))+'</p>';return}}const L=[...MGR.L].sort((a,b)=>(a.name||a.email).localeCompare(b.name||b.email));
  const Q=q.trim().toLowerCase();const M=Q?L.filter(r=>(r.name+' '+r.email).toLowerCase().includes(Q)):L;const FN={};try{for(const s of (await loadPV()).sections||[])for(const u of s.subs||[])FN[u.id]=[u.name,OWN[s.id]?s.id:'paravani'];if(((await loadPV()).sections||[]).some(s=>s.id==='sevan'))FN.sevan=[OWN.sevan,'sevan'];if(((await loadPV()).sections||[]).some(s=>s.id==='sarva'))FN.sarva=[OWN.sarva,'sarva']}catch(e){}
  box.innerHTML=`<div class="mgrow2"><h2>${L.length} reader${L.length===1?'':'s'} can open the app</h2><label class="mgsearch"><span class="mgmute">Search</span><input id="mgrq" value="${esc(q)}" aria-label="Search readers"></label></div>
  <div class="mgtw"><table class="mgt"><thead><tr><th scope="col" style="width:28%">Name</th><th scope="col" style="width:36%">Email</th><th scope="col" style="width:20%">Access</th><th scope="col" style="width:16%;text-align:right">Action</th></tr></thead><tbody>
  ${M.map(r=>`<tr><td>${esc(r.name||'')}${(r.hide||[]).length?`<div class="mghidr mgsmall">Hidden: ${r.hide.map(k=>FN[k]?`<a href="#manage/sec/${FN[k][1]}${k===FN[k][1]?'':'/'+encodeURIComponent(k)}">${esc(FN[k][0])}</a>`:esc(k)).join(', ')}</div>`:''}</td><td class="mgmute">${esc(r.email)}</td><td><span class="mgseg" role="group" aria-label="Access">${['full','general'].map(g=>`<button type="button" data-mg="rgrp" data-email="${esc(r.email)}" data-g="${g}" aria-pressed="${(r.g==='general'?'general':'full')===g}">${g==='full'?'Full':'General'}</button>`).join('')}</span><label class="mgsmall" style="display:flex;gap:6px;align-items:center;margin-top:6px"><input type="checkbox" data-mg="rfx" data-email="${esc(r.email)}"${r.fx===true?' checked':''}>Can fix text</label></td><td><div class="mgbtns end"><button class="mgbtn s" type="button" data-mg="rrm" data-email="${esc(r.email)}">Remove</button></div></td></tr>`).join('')||'<tr><td class="mgmute">No one yet.</td><td><br></td><td><br></td><td><br></td></tr>'}</tbody></table></div>
  <p class="mgmute mgsmall">You and the other admin account always have access and are not listed. Removing someone stops their access the next time they open the app. Full readers see everything. General readers see everything except folders and fax categories marked AVM only. <b>Can fix text</b> lets that reader long-press a paragraph to fix it and use the Review list, without the rest of Manage.</p>`;
  const qi=$('mgrq');qi.oninput=()=>{clearTimeout(qi.t);qi.t=setTimeout(async()=>{await mgRDraw(qi.value);const n=$('mgrq');n.focus();n.setSelectionRange(n.value.length,n.value.length)},300)}};
const mgRAct=async(a,b)=>{if(a==='rchk'){const P=mgRParse($('mgrp').value);const have=new Set((MGR.L||[]).map(r=>r.email));MGR.P=P.filter(r=>!have.has(r.email));const dup=P.length-MGR.P.length;
    $('mgrchk').innerHTML=P.length?`<div class="mgsoft mgpad mgstack"><b>${MGR.P.length} new ${(MGR.g||'full')==='general'?'General':'Full'} reader${MGR.P.length===1?'':'s'}${dup?` · ${dup} already on the list`:''}</b>${MGR.P.length?`<ul class="mgol">${MGR.P.map(r=>`<li>${esc(r.name||'(no name)')} · ${esc(r.email)}</li>`).join('')}</ul><div class="mgbtns end"><button class="mgbtn p" type="button" data-mg="radd">Add ${MGR.P.length}</button></div>`:''}</div>`:'<p class="mgmute">No email address found.</p>';return}
  if(a==='radd'){mgBusy(b,1,'Adding…');try{for(const r of MGR.P)await PSync.addReader(r.email,r.name,MGR.g||'full');await mgPut([],'Added '+MGR.P.length+' reader'+(MGR.P.length===1?'':'s'));say('Added');$('mgrp').value='';$('mgrchk').innerHTML='';MGR.L=null;mgRDraw();mgNavCounts()}catch(e){say('Could not add: '+MGERR(e));mgBusy(b,0)}return}
  if(a==='rgnew'){MGR.g=b.dataset.g;b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));if(MGR.P&&$('mgrchk').innerHTML)mgRAct('rchk');return}
  if(a==='rfx'){const em=b.dataset.email,on=b.checked;const r=(MGR.L||[]).find(x=>x.email===em);b.disabled=true;try{await PSync.setReaderFix(em,on);if(r)r.fx=on;await mgPut([],(on?'Allowed ':'Stopped ')+em.split('@')[0]+(on?' to fix text':' fixing text'));say(on?'Can now fix text':'Can no longer fix text')}catch(e){b.checked=!on;say('Could not change: '+MGERR(e))}b.disabled=false;return}
  if(a==='rgrp'){const g=b.dataset.g,em=b.dataset.email;const r=(MGR.L||[]).find(x=>x.email===em);if(!r||(r.g==='general'?'general':'full')===g)return;mgBusy(b,1,'…');try{await PSync.setReaderGroup(em,g);r.g=g;await mgPut([],'Set '+em.split('@')[0]+' to '+(g==='general'?'General':'Full'));say(g==='general'?'Now a General reader':'Now a Full reader');mgRDraw($('mgrq')?$('mgrq').value:'')}catch(e){say('Could not change: '+MGERR(e));mgBusy(b,0)}return}
  if(a==='rrm'){if(!mgTwice(b))return;mgBusy(b,1,'Removing…');try{await PSync.removeReader(b.dataset.email);await mgPut([],'Removed a reader');MGR.L=null;say('Removed');mgRDraw($('mgrq')?$('mgrq').value:'');mgNavCounts()}catch(e){say('Could not remove: '+MGERR(e));mgBusy(b,0)}}};
/* ---------- Thought of the day: weekly picker ---------- */
const TODF='tod/picks.json',TODA='tod/picks-avm.json';
const tdISO=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const TDW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const TDS={ab:0,P:null,A:null,st:{},ed:{}};
const tdLoadP=async()=>{const g=async p=>{try{return JSON.parse(await PSync.content(p)).days||{}}catch(e){return {}}};[TDS.P,TDS.A,TDS.U,TDS.UA]=await Promise.all([g(TODF),g(TODA),g('tod/auto.json'),g('tod/auto-avm.json')])};
const tdGet=k=>(TDS.P&&TDS.P[k])||(TDS.A&&TDS.A[k])||null;
const tdUsed=()=>new Set([...Object.values(TDS.P||{}),...Object.values(TDS.A||{})].map(x=>x.t));
const tdSrcs=async d=>{const M=d.getMonth()+1,D=d.getDate(),Y=d.getFullYear();const t1=[],t2=[],t3=[],any=[];
  const by0=(s,u)=>/guruhari$/.test(u.id)||s.id==='akshar'?'પ. પૂ. પ્રબોધ સ્વામી મહારાજ':'પ. પૂ. હરિપ્રસાદ સ્વામી મહારાજ';
  try{const pv=await loadPV();for(const s of pv.sections||[])if(!BOOKS.includes(s.id))for(const u of s.subs||[])for(const it of u.items||[]){const dt=tdDate((it.sub||'')+' '+(it.title||''));
    const c={id:it.id,y:dt?dt[2]:0,m:dt?dt[0]:0,dd:dt?dt[1]:0,col:s.id==='gosthi'?'Gosthi to AVM Team':u.name,title:it.title,by:s.id==='students'?(dt&&dt[2]<=2019?'પ. પૂ. હરિપ્રસાદ સ્વામી મહારાજ':'પ. પૂ. પ્રબોધ સ્વામી મહારાજ'):by0(s,u),avm:s.id==='gosthi'||!!u.avm};
    if(dt&&dt[0]===M&&dt[1]===D)(s.id==='gosthi'?t1:t3).push({...c,k:s.id==='gosthi'?'avm':'date'});else any.push({...c,k:'any'})}}catch(e){}
  try{const pp=await loadPP();for(const f of pp.folders||[])for(const it of f.items||[]){const dt=tdDate(it.sub);const c={id:it.id,y:dt?dt[2]:0,m:dt?dt[0]:0,dd:dt?dt[1]:0,col:'Pardarshi Paravani',title:it.title,by:'પ. પૂ. હરિપ્રસાદ સ્વામી મહારાજ'};
    if(dt&&dt[0]===M&&dt[1]===D)t3.push({...c,k:'date'});else any.push({...c,k:'any'})}}catch(e){}
  try{const l=await loadLib(true),ex=await loadExtras();for(const t of ex.thoughts||[]){if(!l.some(x=>x.id===t.issue))continue;const is=await loadIssue(t.issue);const a=articleOf(is,t.b);const dt=tdDate((a.subs||[]).join(' '));
    const th={k:dt&&dt[0]===M&&dt[1]===D?'pat':'any',ready:{t:t.t,h:'issue-'+t.issue+'--'+t.b,by:guBy(a)||shortSwami(a),line:shortDate(a,is),share:{t:t.t,title:a.title,name:spokenOf(a,is),by:guBy(a)}}};(th.k==='pat'?t2:any).push(th)}}catch(e){}
  let sd=Y*400+M*31+D;const rnd=()=>(sd=(sd*1103515245+12345)%2147483648)/2147483648;for(let i=any.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[any[i],any[j]]=[any[j],any[i]]}
  const rot=L=>L.map((x,i)=>L[(i+Y)%L.length]);return [...rot(t1),...t2,...rot(t3),...any]};
const tdNext=async k=>{const S=TDS.st[k]||(TDS.st[k]={srcs:null,si:0,buf:[],n:0,cur:null});if(!S.srcs){const [y,m,d]=k.split('-').map(Number);S.srcs=await tdSrcs(new Date(y,m-1,d));const au=(TDS.U||{})[k]||(TDS.UA||{})[k];if(au)S.srcs.unshift({ready:au,k:'hl'})}
  const used=tdUsed();
  for(let guard=0;guard<80;guard++){while(S.buf.length){const x=S.buf.shift();if(!used.has(x.t)){S.n++;S.cur=x;return x}}
    if(S.si>=S.srcs.length){S.si=0;if(!S.srcs.length)return null}
    const c=S.srcs[S.si++];if(c.ready){S.buf.push({...c.ready,k:c.k});continue}
    try{const is=await loadIssue(c.id);const dated=c.k==='avm'||c.k==='date';let C=tdAll(is);if(dated){const seen=new Set(C.map(z=>z.t));(is.articles||[]).forEach(ar=>(ar.blocks||[]).forEach((bl,bi)=>{if(bl.k&&bl.k!=='p')return;for(const s0 of plain(bl.x).split(/(?<=[.!।?])\s+/)){const w=s0.trim(),n=w.split(/\s+/).length;if(n>=6&&n<=32&&!seen.has(w)&&!/[A-Za-z]{3}/.test(w)){seen.add(w);C.push({t:w,b:ar.id+'-'+bi,s:-9})}}}))}if(!C.length)continue;const top=C[0].s;const by=is.by||BKBY[c.id]||c.by;const line=(c.y?c.dd+' '+TDM[c.m]+' '+c.y+' · ':'')+c.col;
      for(const x of (dated?C:C.filter(z=>z.s>=top-3).slice(0,6)))S.buf.push({t:x.t,h:'issue-'+c.id+'--'+x.b,by,line,share:{t:x.t,title:c.title||c.col,name:line,by},k:c.k,avm:!!c.avm})}catch(e){}}
  return null};
const TDL={hl:['From your highlights','avm'],avm:['AVM gosthi on this date','avm'],pat:['Patrika on this date',''],date:['Pravachan on this date',''],any:['Nothing dated · any day','rnd']};
const tdCard=k=>{const [y,m,d]=k.split('-').map(Number);const dt=new Date(y,m-1,d);const head=TDW[dt.getDay()]+' '+d+' '+MON3[m];const P=tdGet(k);const S=TDS.st[k];const E=TDS.ed[k];
  const from=x=>`<div class="tdfrom">${esc(x.by)} · ${esc(x.line)}${x.avm?' <span class="tdsrc avm">AVM</span>':''}</div>`;
  if(E!=null){const x=E.x;return `<div class="tdh"><span>${head}</span></div><textarea class="tdta gu" id="tdta-${k}">${esc(x.t)}</textarea><div class="mgmute mgsmall">Editing · the pravachan text itself is not changed</div>${from(x)}<div class="mgbtns"><button class="mgbtn p" data-mg="td" data-td="save" data-k="${k}">✓ Save and use</button><button class="mgbtn" data-mg="td" data-td="cancel" data-k="${k}">Cancel</button></div>`}
  if(P&&!(S&&S.chg))return `<div class="tdh"><span>${head}</span><span class="tdck">✓ Chosen</span></div><a class="tdq gu" href="#${esc(P.h)}" target="_blank">${esc(P.t)}</a>${from(P)}<div class="mgbtns"><button class="mgbtn s" data-mg="td" data-td="chg" data-k="${k}">Change</button><button class="mgbtn s" data-mg="td" data-td="auto" data-k="${k}">Use automatic pick</button></div>`;
  if(!S||!S.cur)return `<div class="tdh"><span>${head}</span></div><p class="mgmute">${S&&S.none?'No more suggestions.':'Finding a thought…'}</p>`;
  const x=S.cur,L=TDL[x.k]||TDL.any;
  return `<div class="tdh"><span>${head}</span><span class="tdsrc ${L[1]}">${L[0]}</span></div><div class="tdq gu">${esc(x.t)}</div>${from(x)}<div class="mgmute mgsmall">Suggestion ${S.n} · <a href="#${esc(x.h)}" target="_blank">Open the pravachan</a></div>
  <div class="mgbtns tdbt"><button class="mgbtn tdyes" data-mg="td" data-td="yes" data-k="${k}">✓ Use this</button><button class="mgbtn tdno" data-mg="td" data-td="no" data-k="${k}">✗ Another</button><button class="mgbtn" data-mg="td" data-td="edit" data-k="${k}">Edit</button>${P?`<button class="mgbtn" data-mg="td" data-td="keep" data-k="${k}">Keep chosen</button>`:''}</div>`};
const tdDraw1=k=>{const e=$('tdc-'+k);if(!e)return;e.className='mgcard mgpad mgstack tdc'+(tdGet(k)&&!(TDS.st[k]&&TDS.st[k].chg)&&TDS.ed[k]==null?' ok':'');e.innerHTML=tdCard(k)};
const tdDays=()=>{const t=new Date();t.setHours(12,0,0,0);t.setDate(t.getDate()+TDS.ab*7);return [...Array(7)].map((_,i)=>{const d=new Date(t);d.setDate(t.getDate()+i);return tdISO(d)})};
const tdOpen=()=>{const t=new Date();const L=[...Array(7)].map((_,i)=>{const d=new Date(t);d.setDate(t.getDate()+1+i);return tdISO(d)});return L.filter(k=>!tdGet(k)).length};
/* ---------- What's new: write, preview, publish ---------- */
const WNM={D:null,ed:null,T:null};
const WNFIRST={h:'New in the app',m:'',items:[{k:'jaga',t:'The full book: 5 parts, 85 topics. Tap a dotted word for its footnote.'},{k:'purva',t:'129 prasangs, each with its own title.'},{k:'bk-g-bhagatji-maharaj',t:'Now in Granths.'},{k:'news',n:'Wide layout for Windows and Mac',t:'On a computer, the app now fills the screen, with the list beside the text. Choose one page or two.'}]};
const wnToday=()=>tdISO(new Date());
const wnBlank=()=>({h:'',m:'',items:[]});
const mgNews=()=>mgHead('What’s new','A note at the top of every reader’s Home. Each reader sees it until they press “Got it”.')+
  `<p class="wnst" id="wnst" role="status"></p><div class="wngrid"><div class="mgstack"><section class="mgcard mgpad mgstack" id="wnform"></section><section class="mgcard mgpad"><h2>Published notes</h2><div class="wnpast" id="wnpast"></div></section></div><div class="wnprev" data-mg="wnpv"><h2 class="mgcap">Preview only</h2><p class="mgmute mgsmall">How the note will look. Its buttons work on Home, after you publish.</p><div id="wnp" inert></div></div></div>`;
const mgNewsInit=async()=>{await wnLoad();WNM.T=await wnTargets();if(!WNM.D){WNM.ed=null;WNM.D=WN.notes.length?wnBlank():structuredClone(WNFIRST);WNM.D.items=WNM.D.items.filter(i=>WNM.T[i.k])}wnForm();wnPast();
  const f=$('wnform');const ch=e=>{const t=e.target,d=t.dataset;if(t.id==='wnh')WNM.D.h=t.value;else if(t.id==='wnm')WNM.D.m=t.value;else if(d.f){WNM.D.items[+d.n][d.f]=t.value;if(d.f==='k'){const id=t.id;wnForm();$(id).focus();return}}wnPrev()};f.addEventListener('input',ch)};
const wnPrev=()=>{const D=WNM.D;$('wnp').innerHTML=wnCard({...D,h:D.h||'Heading',d:D.d||wnToday(),id:''},WNM.T,1);$('wnpub').disabled=!D.h.trim()||D.items.some(i=>i.k==='news'&&!(i.n||'').trim())};
const wnForm=()=>{const D=WNM.D,T=WNM.T,fix=WNM.ed!=null;const opt=k=>Object.entries(T).map(([i,t])=>`<option value="${esc(i)}"${i===k?' selected':''}>${t.book?'Granths: ':''}${esc(t.name)}</option>`).join('')+(T[k]?'':`<option value="${esc(k)}" selected>No longer in the app</option>`);
  $('wnform').innerHTML=`<h2>${fix?'Fix this note':'New note'}</h2><label class="mgfld">Heading<input id="wnh" maxlength="60" value="${esc(D.h)}" placeholder="For example: New in the app"></label><label class="mgfld">Message (optional)<textarea id="wnm" rows="2" placeholder="A sentence or two, in English or Gujarati">${esc(D.m||'')}</textarea></label>
  ${D.items.map((i,n)=>`<div class="wnl"><label class="mgfld">Opens<select id="wnk${n}" data-n="${n}" data-f="k">${opt(i.k)}</select></label><button class="mgbtn" type="button" data-mg="wndel" data-n="${n}">Remove</button>${i.k==='news'?`<label class="mgfld full">Title<input id="wnn${n}" data-n="${n}" data-f="n" maxlength="60" value="${esc(i.n||'')}"></label>`:''}<label class="mgfld full">What to say about it<textarea id="wnt${n}" data-n="${n}" data-f="t" rows="2" maxlength="140">${esc(i.t||'')}</textarea></label></div>`).join('')}
  <div class="mgbtns"><button class="mgbtn" type="button" data-mg="wnadd"${D.items.length>4?' disabled':''}>${MGI.plus} Add a line</button></div>
  <div class="mgbtns end">${fix?'<button class="mgbtn" type="button" data-mg="wncan">Cancel</button>':''}<button class="mgbtn p" type="button" data-mg="wnpub" id="wnpub">${fix?'Save correction':'Publish to readers'}</button></div>
  <p class="mgmute mgsmall">${fix?'A correction does not bring the note back for readers who already closed it.':'A new note takes the place of the last one on Home.'}</p>`;wnPrev()};
const wnPast=()=>{const n0=WN.notes[0],st=$('wnst');st.className='wnst'+(n0?' on':'');st.innerHTML=n0?`<b>On readers’ Home now:</b> ${esc(n0.h)}, published ${esc(wnDate(n0.d))}.${wnOpen()?'':' You have closed it on your own Home.'}`:'<b>Nothing is published yet.</b> The note below is a draft. Press “Publish to readers” at the end of the form to put it on Home.';$('wnpast').innerHTML=WN.notes.map((n,i)=>`<div><span><b>${esc(n.h)}</b><br><span class="mgmute mgsmall">${esc(wnDate(n.d))}${i?'':' · on Home now'}</span></span><span class="mgbtns">${i?'':'<a class="mgbtn s p" href="#library">See it on Home</a>'}<button class="mgbtn s" type="button" data-mg="wnfix" data-id="${esc(n.id)}">Fix</button><button class="mgbtn s" type="button" data-mg="wnrm" data-id="${esc(n.id)}">Remove</button></span></div>`).join('')||'<p class="mgmute">Notes you publish will be listed here.</p>'};
/* always starts from the newest saved list, so two managers don't undo each other */
const wnSave=async(f,msg)=>{const meta=await PSync.meta();let notes=[];if(meta[WNF])notes=JSON.parse(await PSync.content(WNF)).notes||[];notes=f(notes).slice(0,20);await mgPut([[WNF,{notes}]],msg);WN={h:CMETA[WNF],notes}};
const mgNewsAct=async(a,b)=>{const D=WNM.D;
  if(a==='wnadd'){D.items.push({k:Object.keys(WNM.T).find(k=>!D.items.some(i=>i.k===k)),t:''});wnForm();$('wnk'+(D.items.length-1)).focus();return}
  if(a==='wndel'){D.items.splice(+b.dataset.n,1);wnForm();return}
  if(a==='wnfix'){const n=WN.notes.find(x=>x.id===b.dataset.id);if(!n)return;WNM.ed=n.id;WNM.D=structuredClone(n);wnForm();$('wnform').scrollIntoView({block:'start'});return}
  if(a==='wncan'){WNM.ed=null;WNM.D=wnBlank();wnForm();return}
  if(a==='wnrm'){if(!mgTwice(b))return;const id=b.dataset.id;mgBusy(b,1,'Removing…');try{await wnSave(L=>L.filter(x=>x.id!==id),'Removed a What’s new note')}catch(e){mgBusy(b,0);throw e}if(WNM.ed===id){WNM.ed=null;WNM.D=wnBlank();wnForm()}wnPast();say('Note removed');return}
  if(a==='wnpub'){const fix=WNM.ed,n={...D,h:D.h.trim(),m:(D.m||'').trim(),items:D.items.map(({k,n,t})=>({k,...(k==='news'?{n:n.trim()}:{}),t:(t||'').trim()}))};mgBusy(b,1,'Saving…');
    if(!fix){n.id=Date.now().toString(36);n.d=wnToday()}
    try{await wnSave(L=>fix?L.map(x=>x.id===fix?n:x):[n,...L],(fix?'Fixed':'Published')+' the What’s new note “'+n.h+'”')}catch(e){mgBusy(b,0);throw e}
    WNM.ed=null;WNM.D=wnBlank();wnForm();wnPast();say(fix?'Correction saved':'Published. Readers see it the next time they open the app.',4000)}};
const mgTod=()=>mgHead('Thought of the day','Pick one thought for each day. Days you skip get the automatic pick, as before.')+
  `<div class="tdwk"><button class="mgbtn" data-mg="td" data-td="prev" aria-label="Earlier week">‹</button><b id="tdwk"></b><button class="mgbtn" data-mg="td" data-td="nextw" aria-label="Later week">›</button></div><p class="mgmute tdprog" id="tdprog"></p><div class="mgstack" id="tdlist"></div>`;
const tdInit=async()=>{await tdLoadP();await tdWeek()};
const tdWeek=async()=>{const D=tdDays();const f=k=>{const [y,m,d]=k.split('-').map(Number);return TDW[new Date(y,m-1,d).getDay()]+' '+d+' '+MON3[m]};
  $('tdwk').textContent=f(D[0])+' – '+f(D[6]);$('tdlist').innerHTML=D.map(k=>`<div id="tdc-${k}" class="mgcard mgpad mgstack tdc"></div>`).join('');tdProg();
  for(const k of D){tdDraw1(k);if(!tdGet(k)&&!(TDS.st[k]&&TDS.st[k].cur)){await tdNext(k).then(x=>{if(!x)TDS.st[k].none=1});tdDraw1(k)}}};
const tdProg=()=>{const D=tdDays();const e=$('tdprog');if(e)e.textContent=D.filter(tdGet).length+' of 7 days chosen'};
const tdSave=async(k,x)=>{const P=TDS.P,A=TDS.A;const was=!!A[k];delete P[k];delete A[k];if(x){const v={t:x.t,h:x.h,by:x.by,line:x.line,share:{...x.share,t:x.t},avm:!!x.avm};(x.avm?A:P)[k]=v}
  const fl=[[TODF,{days:P}]];if(x&&x.avm||was)fl.push([TODA,{days:A}]);const [y,m,d]=k.split('-').map(Number);
  await mgPut(fl,(x?'Thought of the day chosen for ':'Thought of the day set back to automatic for ')+d+' '+MON3[m]);if(x&&x.avm)await mgAcl()};
const mgTodAct=async(a,b)=>{const k=b.dataset.k;
  if(a==='prev'||a==='nextw'){TDS.ab+=a==='prev'?-1:1;await tdWeek();return}
  const S=TDS.st[k]||(TDS.st[k]={srcs:null,si:0,buf:[],n:0,cur:null});
  if(a==='no'){mgBusy(b,1,'Finding…');const x=await tdNext(k);if(!x)S.none=1;tdDraw1(k);return}
  if(a==='chg'){S.chg=1;if(!S.cur){tdDraw1(k);await tdNext(k)}tdDraw1(k);return}
  if(a==='keep'){S.chg=0;tdDraw1(k);return}
  if(a==='edit'){TDS.ed[k]={x:{...S.cur}};tdDraw1(k);$('tdta-'+k).focus();return}
  if(a==='cancel'){delete TDS.ed[k];tdDraw1(k);return}
  if(a==='yes'||a==='save'){const x=a==='save'?{...TDS.ed[k].x,t:$('tdta-'+k).value.replace(/\s+/g,' ').trim()}:S.cur;if(!x||!x.t)return;mgBusy(b,1,'Saving…');
    try{await tdSave(k,x);delete TDS.ed[k];S.chg=0;S.cur=null;say('Chosen for '+k.slice(8).replace(/^0/,'')+' '+MON3[+k.slice(5,7)])}catch(e){mgBusy(b,0);say('Could not save: '+MGERR(e));return}tdDraw1(k);tdProg();return}
  if(a==='auto'){mgBusy(b,1,'Saving…');try{await tdSave(k,null);say('This day goes back to the automatic pick')}catch(e){say('Could not save: '+MGERR(e))}S.chg=0;if(!S.cur)await tdNext(k);tdDraw1(k);tdProg()}};
/* highlights -> auto schedule for days with nothing dated (each highlight at most once a year) */
const TODU='tod/auto.json',TODUA='tod/auto-avm.json';
const tdAutoBuild=async()=>{if(!HL||!HL.length)return 0;const g=async p=>{try{return JSON.parse(await PSync.content(p)).days||{}}catch(e){return {}}};
  const [U,UA]=await Promise.all([g(TODU),g(TODUA)]);if(!TDS.P)await tdLoadP();
  const now=new Date();now.setHours(12,0,0,0);const today=tdISO(now);const old=new Date(now);old.setDate(old.getDate()-365);const oldK=tdISO(old);
  const keep={},keepA={};for(const[k,v]of Object.entries(U))if(k<today&&k>=oldK)keep[k]=v;for(const[k,v]of Object.entries(UA))if(k<today&&k>=oldK)keepA[k]=v;
  const used=new Set([...Object.values(keep),...Object.values(keepA),...Object.entries({...TDS.P,...TDS.A}).filter(([k])=>k>=oldK).map(([,v])=>v)].map(x=>x.t));
  const dated=new Set();const md=dt=>dt[0]+'-'+dt[1];
  const avmIds=new Set();try{const pv=await loadPV();for(const s of pv.sections||[])if(!BOOKS.includes(s.id))for(const u of s.subs||[])for(const it of u.items||[]){if(s.id==='gosthi'||u.avm)avmIds.add(it.id);const dt=tdDate((it.sub||'')+' '+(it.title||''));if(dt)dated.add(md(dt))}}catch(e){}
  try{const pp=await loadPP();for(const f of pp.folders||[])for(const it of f.items||[]){const dt=tdDate(it.sub);if(dt)dated.add(md(dt))}}catch(e){}
  try{const l=await loadLib(true),ex=await loadExtras();for(const t of ex.thoughts||[]){if(!l.some(x=>x.id===t.issue))continue;const is=await loadIssue(t.issue);const a=articleOf(is,t.b);const dt=tdDate((a.subs||[]).join(' '));if(dt)dated.add(md(dt))}}catch(e){}
  const pool=[];const G=hlGroups().filter(x=>{const n=x.t.trim().split(/\s+/).length;return n>=5&&n<=70}).sort((a,b)=>(a.ts||0)-(b.ts||0));
  const c0=cur;try{for(const x of G){const t=x.t.replace(/\s*\n\s*/g,' ').trim();if(used.has(t))continue;try{const is=await loadIssue(x.issue);const a=articleOf(is,x.b)||is.articles[0];cur=is;
      const by=guBy(a,x.b)||(!isBK(is)?shortSwami(a):'')||is.by||BKBY[x.issue]||'';const name=spokenOf(a,is,x.b)||issueName(is);
      pool.push({t,h:'issue-'+x.issue+'--'+x.b,by,line:name,share:{t,title:isSV(is)?'':a.title,name,by},avm:avmIds.has(x.issue),hl:1})}catch(e){}}}finally{cur=c0}
  const N={...keep},NA={...keepA};let i=0;const d=new Date(now);
  for(let n=0;n<365&&i<pool.length;n++,d.setDate(d.getDate()+1)){if(dated.has((d.getMonth()+1)+'-'+d.getDate()))continue;const k=tdISO(d);const x=pool[i++];(x.avm?NA:N)[k]=x}
  const fl=[];if(JSON.stringify(N)!==JSON.stringify(U))fl.push([TODU,{days:N}]);if(JSON.stringify(NA)!==JSON.stringify(UA))fl.push([TODUA,{days:NA}]);
  if(fl.length){await mgPut(fl,'');if(fl.some(f=>f[0]===TODUA))await mgAcl()}return pool.length};
const mgNavCounts=async()=>{try{const L=MGR.L||(MGR.L=await PSync.readers());const n=L.length;if($('mgnr'))$('mgnr').textContent=n;if($('mgrc'))$('mgrc').textContent=n}catch(e){}};
let mgH='';
const mgRoute=async()=>{const h=mgH;const p=h.split('/').map(decodeURIComponent);await mgLoad();const v=p[1]||'';let act='overview',main;
  if(v==='sec'&&MGSEC.some(x=>x[0]===p[2])){act=p[2];main=await mgSection(p[2],p[3])}
  else if(v==='add'){act=p[2]||'akshar';main=mgAdd(p[2]||'akshar',p[3])}
  else if(v==='patrika'){act='patrika';main=mgPatrika(p[2])}
  else if(v==='faxes'){act='faxes';main=mgFaxes(p[2])}
  else if(v==='readers'){act='readers';main=mgReaders()}
  else if(v==='tod'&&isTodAdmin()){act='tod';main=mgTod()}
  else if(v==='new'){act='new';main=mgNews()}
  else if(v==='upload'){act='upload';main=mgUpload()}
  else if(v==='ver'&&p[3]&&MGSEC.some(x=>x[0]===p[2])){act=p[2];main=mgVer(p[2],p[3])}
  else if(v==='review'){act='review';FXR.L=null;main=mgReview()}
  else main=mgOverview();
  app.innerHTML=mgShell(act,main);
  try{const w=await PSync.who();if(w&&$('mgwho'))$('mgwho').textContent='Signed in'}catch(e){}
  if(v==='sec'){await mgDrawItems();mgDragInit()}else if(v==='add')mgAddInit();else if(v==='patrika')await mgPatrikaInit();else if(v==='faxes')mgFaxInit();else if(v==='readers')mgRDraw();else if(v==='new')await mgNewsInit();else if(v==='upload')mgUpInit();else if(v==='ver')await mgVerInit();else if(v==='review')await fxRDraw();else if(v==='tod'&&isTodAdmin())await tdInit();else if(!v&&isTodAdmin()){try{await tdLoadP();const n=tdOpen();const e=$('mgnudge');if(e&&n){e.hidden=false;e.textContent='💭 '+n+' day'+(n>1?'s':'')+' in the next week '+(n>1?'have':'has')+' no thought chosen yet. Choose now →'}}catch(e){}}
  if(!TDS.auto&&isTodAdmin()){TDS.auto=1;setTimeout(()=>tdAutoBuild().catch(e=>console.warn('tod auto',e)),1500)}
  if(!isFixer()){mgNavCounts();setTimeout(()=>{if(document.body.classList.contains('mgmode'))thRun()},2500)}};
const mgAvm=async b=>{const on=b.checked;const fax=b.dataset.k==='fax';const o=fax?MGF.c:MGS.f&&MGS.f.obj;if(!o)return;b.disabled=true;
  try{if(on)o.avm=true;else delete o.avm;const n0=o.name;await mgPut([[fax?'faxes/index.json':'paravani/index.json',fax?MG.fx:MG.pv]],(on?'Marked ':'Unmarked ')+n0+(on?' AVM only':' (open to all)'));say(on?n0+' is now AVM only':n0+' is open to all readers')}catch(e){b.checked=!on;say('Could not save: '+MGERR(e))}b.disabled=false};
/* Hide one folder from chosen readers (readers/{email}.hide = [folder ids]) */
const mgHidDraw=async(open)=>{const box=$('mghid'),f=MGS.f;if(!box||!f||!f.obj)return;const key=hideKey(f.sec,f.obj),whole=key!==f.key;if(!MGR.L){try{MGR.L=await PSync.readers()}catch(e){box.innerHTML='<p class="mgmute">Could not load readers: '+esc(MGERR(e))+'</p>';return}}
  const nm=r=>r.name||r.email.split('@')[0];const L=[...MGR.L].sort((a,b)=>nm(a).localeCompare(nm(b)));const H=L.filter(r=>(r.hide||[]).includes(key)),O=L.filter(r=>!(r.hide||[]).includes(key));
  box.innerHTML=`<span><b>${whole?'Whole section hidden from these readers':'Hidden from these readers'}</b><span class="mgmute">${whole?(f.sec.id==='sarva'?'This covers the gosthis and the faxes. ':'This covers every part, and any part added later. '):''}They won't see ${whole?'the section':'this folder'} in lists, search, Thought of the day or links. Firestore refuses it to them too.</span></span>
  <div class="mgbtns">${H.length?H.map(r=>`<span class="mgchip">${esc(nm(r))}<button type="button" data-mg="hrm" data-email="${esc(r.email)}" aria-label="Show to ${esc(nm(r))} again">×</button></span>`).join(''):'<span class="mgmute">No one. Every reader who can open this section sees it.</span>'}</div>
  <div><button class="mgbtn s" type="button" data-mg="hadd" aria-expanded="${!!open}">${MGI.plus} Add a reader</button></div>
  ${open?`<div class="mgpick">${O.length?O.map(r=>`<label><input type="checkbox" data-mg="hpick" data-email="${esc(r.email)}">${esc(nm(r))} <span class="mgmute mgsmall">${esc(r.email)}</span></label>`).join(''):'<span class="mgmute">Everyone is already hidden.</span>'}</div>`:''}`};
const mgHide=async(b,on)=>{const em=b.dataset.email,f=MGS.f;const r=(MGR.L||[]).find(x=>x.email===em);if(!r||!f)return;b.disabled=true;
  const key=hideKey(f.sec,f.obj),nm=key!==f.key?OWN[f.sec.id]:f.name;const S=new Set(r.hide||[]);on?S.add(key):S.delete(key);try{await PSync.setReaderHide(em,[...S]);r.hide=[...S];await mgAcl();await mgPut([],(on?'Hid ':'Showed ')+nm+(on?' from ':' to ')+(r.name||em.split('@')[0]));say(on?'Hidden from '+(r.name||em):'Shown to '+(r.name||em)+' again')}catch(e){say('Could not save: '+MGERR(e))}mgHidDraw()};
/* who sees the Sarvanaman Group's faxes under "On this day". cat.ask = parts of emails to offer first, until someone is ticked */
const mgOtdDraw=async(open)=>{const box=$('mgotd'),c=MG.fx.cats.find(x=>x.id==='sarva');if(!box||!c)return;if(!MGR.L){try{MGR.L=await PSync.readers()}catch(e){box.innerHTML='<p class="mgmute">Could not load readers: '+esc(MGERR(e))+'</p>';return}}
  const nm=r=>r.name||r.email.split('@')[0],S=new Set(c.otd||[]);const L=[];for(const r of [...MGR.L].sort((a,b)=>nm(a).localeCompare(nm(b))))L.push({r,on:S.has(await mailH(r.email)),ask:(c.ask||[]).some(a=>r.email.startsWith(a))});if(!box.isConnected)return;
  const H=L.filter(x=>x.on),O=L.filter(x=>!x.on),A=O.filter(x=>x.ask),pk=x=>`<label><input type="checkbox" data-mg="opick" data-email="${esc(x.r.email)}">${esc(nm(x.r))} <span class="mgmute mgsmall">${esc(x.r.email)}</span></label>`;
  box.innerHTML=`<span><b>Show on its day to</b><span class="mgmute">On the day a fax was written, these readers see it on Home under On this day. Others can still open it in the section.</span></span>
  <div class="mgbtns">${H.length?H.map(x=>`<span class="mgchip">${esc(nm(x.r))}<button type="button" data-mg="orm" data-email="${esc(x.r.email)}" aria-label="Stop showing to ${esc(nm(x.r))}">×</button></span>`).join(''):'<span class="mgmute">No one yet, so these faxes never show on Home.</span>'}</div>
  ${A.length?`<div class="mgpick"><b>Is this right? Tick to confirm</b>${A.map(pk).join('')}</div>`:''}
  <div><button class="mgbtn s" type="button" data-mg="oadd" aria-expanded="${!!open}">${MGI.plus} Add a reader</button></div>
  ${open?`<div class="mgpick">${O.filter(x=>!x.ask).map(pk).join('')||'<span class="mgmute">Everyone is already added.</span>'}</div>`:''}`};
const mgOtd=async(b,on)=>{const em=b.dataset.email,c=MG.fx.cats.find(x=>x.id==='sarva'),r=(MGR.L||[]).find(x=>x.email===em);if(!c||!r)return;b.disabled=true;const was=[c.otd,c.ask];
  try{const h=await mailH(em),S=new Set(c.otd||[]);on?S.add(h):S.delete(h);c.otd=[...S];c.ask=(c.ask||[]).filter(a=>!em.startsWith(a));await mgPut([['faxes/index.json',MG.fx]],(on?'Sarvanaman faxes now show on their day to ':'Sarvanaman faxes no longer show on their day to ')+(r.name||em.split('@')[0]));say('Saved')}catch(e){[c.otd,c.ask]=was;say('Could not save: '+MGERR(e))}mgOtdDraw()};
/* ---------- Fix a line (managers): edit one paragraph, see the original, review list ---------- */
const FXREV='manage/review.json',FXLOG='manage/fixes.json';
const fxPath=id=>packOf(id)?'books/'+packOf(id)+'.json':isSV(id)?'sv/'+id+'.json':isBK(id)?'books/'+id+'.json':null;
const fxCan=()=>GATED&&(isAdmin()||isFixer())&&cur&&!!fxPath(cur.id);
const fxMark=(o,x)=>{const have=new Set(String(x).split(/\s+/));return String(o).split(/(\s+)/).map(w=>/^\s+$/.test(w)||have.has(w)?esc(w):`<mark class="fxm">${esc(w)}</mark>`).join('')};
const fxGet=async p=>{try{return JSON.parse(await PSync.content(p))}catch(e){return []}};
const fxFile=async id=>{const p=fxPath(id);const book=await loadIssue(id);const file=packOf(id)?await PK[packOf(id)]:book;return {p,book,file}};
const fxBlock=(book,bid)=>{const [aid,ix]=bid.split('-');const a=book.articles.find(x=>x.id===aid);return a?{a,blk:a.blocks[+ix]}:{}};
const fxWho=()=>{try{const w=PSync.who();return w?String(w.email).split('@')[0]:''}catch(e){return ''}};
/* save one paragraph; keeps the first original in blk.o and logs the change */
/* makes sure Fix works on the newest text, not on a saved copy */
const fxFresh=async id=>{const p=fxPath(id),m=await PSync.meta(),old=SERVED.has(p)||m[p]!==CMETA[p];setMeta(m);if(old)mgReset();STRICT++;try{return await fxFile(id)}finally{STRICT--}};
const fxSave=async(id,bid,nx,spot,seen)=>{const {p,book,file}=await fxFresh(id);const {a,blk}=fxBlock(book,bid);if(!blk)throw new Error('paragraph not found');
  if(seen!=null&&blk.x!==seen)throw new Error('this paragraph was changed by someone else just now. Close this and open Fix again');
  const old=blk.x;if(nx===old&&!spot)return false;if(blk.o==null)blk.o=old;blk.x=nx;reF(blk,old,nx);
  try{await mgPut([[p,file]],'Fixed a line in '+(book.name||id)+' · '+(a.title||''))}catch(e){mgReset();throw e}
  const L=await jget(FXLOG,[]);L.unshift({t:Date.now(),who:fxWho(),id,b:bid,from:old,to:nx});await PSync.putContent(FXLOG,JSON.stringify(L.slice(0,3000)),'');
  if(spot){const R=await fxGet(FXREV);const s=R.find(x=>x.k===spot.k);if(s){s.st='done';s.by=fxWho();s.at=Date.now()}await PSync.putContent(FXREV,JSON.stringify(R),'')}
  return true};
const fxHTML=(book,a,blk,bid,spot)=>{const o=spot&&spot.orig||blk.o;
  return `<div class="fx"><h3>Fix this line</h3><p class="fxmeta">${esc(book.name||'')}${a.title?' · <span class="gu">'+esc(a.title)+'</span>':''} · paragraph ${+bid.split('-')[1]+1}</p>
  <label class="fxcap on" for="fxta">IN THE APP (edit here)</label><textarea id="fxta" class="gu" rows="6">${esc(blk.x)}</textarea><div class="fxtl"><label for="fxen">Type in English</label><input id="fxen" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="e.g. nishtha"><div id="fxch" class="fxch" aria-live="polite"></div></div>
  <div class="fxcap">ORIGINAL SOURCE TEXT</div>${o&&o!==blk.x?`<div class="fxo gu">${fxMark(o,blk.x)}</div><p class="fxhint">Yellow = words the computer changed or could not read.</p>`:`<p class="fxhint">Same as the app: the computer did not change this paragraph.</p>`}
  ${/^bk-pp-/.test(book.id||'')?'<div id="fxpdf" class="fxpdf"></div><div id="fxau" class="fxau"></div>':''}
  ${FXSRC(book.id||'')?'<div id="fxpdf" class="fxpdf"></div>':''}
  ${spot&&spot.guess?`<p class="fxhint">My guess: <b class="gu">${esc(spot.guess)}</b></p>`:''}
  <p class="fxhint" id="fxinfo"></p><div class="fxbtns"><button type="button" class="fxb" id="fxno">Cancel</button><button type="button" class="fxb p" id="fxok">Save for everyone</button></div>
  <p class="fxhint">Saved straight to the app for every reader, and logged so later updates keep it.</p></div>`};
/* scanned source books (page images + OCR line index): Basement Sabha */
const FXSRC=id=>/^bk-pv-avd-staff-2022-\d+$/.test(id)?'basement':null;let FXSI={};
const fxSrc=async(id,blk)=>{const box=$('fxpdf');if(!box)return;const set=FXSRC(id);box.innerHTML='<div class="fxcap on">ORIGINAL BOOK PAGE</div><p class="fxhint" id="fxpi">Loading the page…</p>';
  let X=FXSI[set];if(!X){try{const d=JSON.parse(await PSync.content('srcpdf/'+set+'/index.json'));X={ys:Object.entries(d.years).map(([y,v])=>{let S='';const off=[];for(const l of v.lines){off.push(S.length);S+=l[3]}return {y,n:v.n,L:v.lines,S,off}})};FXSI[set]=X}catch(e){$('fxpi').textContent='The book pages have not been uploaded yet.';return}}
  const nm=String(blk.o||blk.x).replace(/[^અ-હ]/g,'');let hit=null;
  for(const f of [0,.33,.66]){const k0=Math.floor(nm.length*f),key=nm.slice(k0,k0+12);if(key.length<8)continue;for(const Y of X.ys){const j=Y.S.indexOf(key);if(j>=0){hit={Y,st:Math.max(0,j-k0)};break}}if(hit)break}
  if(!hit){$('fxpi').textContent='Could not find this paragraph in the book.';return}
  const li=o=>{let a=0,b=hit.Y.off.length-1;while(a<b){const m=(a+b+1)>>1;if(hit.Y.off[m]<=o)a=m;else b=m-1}return a};
  const L0=hit.Y.L[li(hit.st)],L1=hit.Y.L[li(Math.min(hit.Y.S.length-1,hit.st+nm.length-1))];let pg=L0[0];const Y=hit.Y;
  box.innerHTML=`<div class="fxcap on">ORIGINAL BOOK PAGE · ${esc(Y.y)}</div><div class="fxpw"><div class="fxpgw" id="fxpgw"><img id="fxpg" alt="Book page"><div class="fxbox" id="fxbox"></div></div></div><div class="fxbtns"><button type="button" class="fxb" id="fxpp">‹ Page before</button><button type="button" class="fxb" id="fxpn">Page after ›</button></div><p class="fxhint" id="fxpi"></p>`;
  let zoom=1;const draw=async()=>{$('fxpi').textContent='Loading…';let b64;try{b64=await PSync.content(`srcpdf/${set}/${Y.y}/${String(pg).padStart(3,'0')}`)}catch(e){$('fxpi').textContent='Could not load this page.';return}
    const im=$('fxpg');if(!im)return;im.src='data:image/png;base64,'+b64;$('fxpgw').style.width=(zoom*100)+'%';const bx=$('fxbox');
    const on=pg>=L0[0]&&pg<=L1[0];if(on){const t=pg===L0[0]?L0[1]:30,b=pg===L1[0]?L1[2]:970;bx.style.display='block';bx.style.top=(t/10-0.4)+'%';bx.style.height=((b-t)/10+0.8)+'%'}else bx.style.display='none';
    $('fxpi').textContent=`Page ${pg} of ${Y.n} in the ${Y.y} book.${pg===L0[0]&&L1[0]>L0[0]?' The paragraph continues on the next page.':''} Tap the page to zoom in or out.`;$('fxpp').disabled=pg<=1;$('fxpn').disabled=pg>=Y.n;
    im.onload=()=>{if(on&&pg===L0[0]){const w=$('fxpgw').parentNode;w.scrollTop=Math.max(0,im.clientHeight*L0[1]/1000-60)}};im.onclick=()=>{zoom=zoom===1?1.8:1;draw()}};
  $('fxpp').onclick=()=>{if(pg>1){pg--;draw()}};$('fxpn').onclick=()=>{if(pg<Y.n){pg++;draw()}};draw()};
/* Pardarshi only: the matching page of the original PDF, with the paragraph boxed */
let FXPM=null;const FXPF={};
const fxPdf=async(id,bid)=>{const box=$('fxpdf');if(!box)return;box.innerHTML='<div class="fxcap on">ORIGINAL BOOK PAGE</div><p class="fxhint" id="fxpi">Loading the page…</p>';
  try{if(!FXPM)FXPM=JSON.parse(await PSync.content('pardarshi/pdfmap.json'))}catch(e){$('fxpi').textContent='The book pages have not been uploaded yet.';return}
  const M=FXPM[id];if(!M){$('fxpi').textContent='No book page found for this pravachan.';return}
  let r=M.b[bid];if(!r){const ks=Object.keys(M.b);const ix=+bid.split('-')[1];let best=null;for(const k of ks){const j=+k.split('-')[1];if(j<=ix&&(!best||j>+best.split('-')[1]))best=k}r=best?M.b[best]:M.b[ks[0]]}
  let doc;try{doc=await(FXPF[M.f]||(FXPF[M.f]=(async()=>{const b64=await PSync.content('pardarshi/pdf/'+M.f);const bin=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));const pj=await pdfJs();return pj.getDocument({data:bin}).promise})()))}catch(e){delete FXPF[M.f];$('fxpi').textContent='Could not open the book page.';return}
  let pg=r[0];box.innerHTML=`<div class="fxcap on">ORIGINAL BOOK PAGE</div><div class="fxpw"><canvas id="fxcv"></canvas></div><div class="fxbtns"><button type="button" class="fxb" id="fxpp">‹ Page before</button><button type="button" class="fxb" id="fxpn">Page after ›</button></div><p class="fxhint" id="fxpi"></p>`;
  let zoom=1;const draw=async()=>{try{await draw0()}catch(e){console.warn('page',e);if($('fxpi'))$('fxpi').textContent='Could not draw this page on this browser ('+(e&&e.message||e)+'). Try Chrome, or tell Claude.'}};const draw0=async()=>{const page=await doc.getPage(pg);const cv=$('fxcv');if(!cv)return;const w=(cv.parentNode.clientWidth||340)*zoom,vp0=page.getViewport({scale:1}),sc=w/vp0.width,dpr=Math.min(2,window.devicePixelRatio||1);const vp=page.getViewport({scale:sc*dpr});
    cv.width=vp.width;cv.height=vp.height;cv.style.width=w+'px';const cx=cv.getContext('2d');await page.render({canvasContext:cx,viewport:vp}).promise;
    if(pg===r[0]||pg===r[3]){const y0=pg===r[0]?r[1]:40,y1=pg===r[0]&&r[3]===r[0]?r[2]:(pg===r[0]?vp0.height-40:r[2]);if(pg===r[0]||r[3]!==r[0]){cx.fillStyle='rgba(255,214,0,.28)';cx.strokeStyle='#c8102e';cx.lineWidth=2*dpr;const k=sc*dpr;cx.fillRect(20*k,(y0-3)*k,(vp0.width-40)*k,(y1-y0+6)*k);cx.strokeRect(20*k,(y0-3)*k,(vp0.width-40)*k,(y1-y0+6)*k)}}
    $('fxpi').textContent=`Page ${pg} of ${doc.numPages} in this part of the book. Tap the page to zoom in or out.${pg===r[0]&&r[3]!==r[0]?' The paragraph continues on the next page.':''}`;$('fxpp').disabled=pg<=1;$('fxpn').disabled=pg>=doc.numPages;
    if(pg===r[0]){const wrap=cv.parentNode;wrap.scrollTop=Math.max(0,(r[1]*sc)-60)}cv.onclick=()=>{zoom=zoom===1?1.8:1;draw()}};
  $('fxpp').onclick=()=>{if(pg>1){pg--;draw()}};$('fxpn').onclick=()=>{if(pg<doc.numPages){pg++;draw()}};draw()};
/* Pardarshi only: play the recording near this paragraph (audio on Google Drive) */
let FXA=null;const fxAudData=async()=>FXA||(FXA=await fxGet('pardarshi/audio.json').then(x=>Array.isArray(x)?null:x));
const FXDUR='manage/audio-dur.json';let FXD=null;const fxDur=async()=>{if(FXD)return FXD;const d=await fxGet(FXDUR);return FXD={'159y_jofVJzvrk3T92zwyjIGfIJ7W6JQ0':1816,...((d&&!Array.isArray(d))?d:{})}};
const fxDurSave=async(fid,sec)=>{try{const d=await fxGet(FXDUR);const o=(d&&!Array.isArray(d))?d:{};o[fid]=sec;FXD={...(FXD||{}),...o};await PSync.putContent(FXDUR,JSON.stringify(o),'')}catch(e){}};
const fxClock=t=>{t=Math.max(0,t|0);return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
const fxAudio=async(id,book,bid)=>{const box=$('fxau');if(!box)return;const D=await fxAudData();const fk=(id.match(/^bk-pp-(\d+)-/)||[])[1];const files=D&&D.folders&&D.folders['pp-'+fk];
  if(!files||!files.length){box.innerHTML='<p class="fxhint">No recording found for this pravachan.</p>';return}
  let tot=0,before=0,seen=0;for(const a of book.articles)a.blocks.forEach((b,i)=>{const n=(b.x||'').length;if(`${a.id}-${i}`===bid)seen=1;if(!seen)before+=n;tot+=n});
  const frac=tot?before/tot:0;const KP='fx.aud.'+id;let pick=localStorage.getItem(KP);pick=pick!=null?+pick:(D.map&&D.map[id]!=null?D.map[id]:-1);
  const unsure=pick<0||(D.unsure||[]).includes(id)&&localStorage.getItem(KP)==null;
  box.innerHTML=`<div class="fxcap on">LISTEN TO THE PRAVACHAN</div>
  <select id="fxsel" class="fxsel"><option value="-1">Pick the recording…</option>${files.map((f,i)=>`<option value="${i}"${i===pick?' selected':''}>${esc(f[1])}</option>`).join('')}</select>
  ${unsure?'<p class="fxhint">Not sure this is the right recording. If it does not match, pick another one.</p>':''}
  <div class="fxbtns"><button type="button" class="fxb p" id="fxplay">▶ Play near this line</button></div>
  <audio id="fxaud" controls preload="none" class="fxaudio" hidden></audio>
  <div class="fxbtns" id="fxjog" style="display:none"><button type="button" class="fxb" data-j="-15">« 15 s</button><button type="button" class="fxb" data-j="0">Back to this line</button><button type="button" class="fxb" data-j="15">15 s »</button></div>
  <p class="fxhint" id="fxat">It starts a little before where this paragraph should be, so listen for a few seconds.</p>`;
  const au=$('fxaud'),sel=$('fxsel'),info=$('fxat');let start=0,loaded=-1,want=null;const seek=t=>{want=t;au.currentTime=t};const retry=()=>{if(want==null)return;if(Math.abs(au.currentTime-want)>3)au.currentTime=want;else want=null};au.onprogress=retry;au.oncanplay=retry;au.onseeked=retry;
  const url=i=>'https://drive.google.com/uc?export=download&id='+encodeURIComponent(files[i][0]);
  const drive=i=>`<a href="https://drive.google.com/file/d/${encodeURIComponent(files[i][0])}/view" target="_blank" rel="noopener">Open it in Google Drive</a>`;
  const go=()=>{const i=+sel.value;if(i<0){info.textContent='Pick the recording first.';return}
    if(loaded!==i){loaded=i;au.hidden=false;{const f=$('fxifr');if(f)f.remove()}$('fxjog').style.display='';info.textContent='Loading the recording…';au.src=url(i);
      au.onloadedmetadata=()=>{start=Math.max(0,frac*au.duration-20);fxDur().then(D=>{if(!D[files[i][0]])fxDurSave(files[i][0],Math.round(au.duration))});seek(start);au.play().catch(()=>{});info.innerHTML=`Started at ${fxClock(start)} of ${fxClock(au.duration)}. If the line is not here, use « 15 s and 15 s ».`};
      au.onerror=async()=>{au.hidden=true;$('fxjog').style.display='none';let fr=$('fxifr');if(!fr){fr=document.createElement('iframe');fr.id='fxifr';fr.className='fxifr';fr.allow='autoplay';au.after(fr)}fr.src='https://drive.google.com/file/d/'+encodeURIComponent(files[i][0])+'/preview';
      const fid=files[i][0];const DU=await fxDur();const show=sec=>{const at=Math.max(0,frac*sec-20);$('fxwhen').innerHTML=`Go to about <b>${fxClock(at)}</b> in the player (the line should come within the next minute).`};
      info.innerHTML=`<a class="fxb p fxopen" href="https://drive.google.com/file/d/${encodeURIComponent(fid)}/view" target="_blank" rel="noopener">Open the recording in Google Drive ↗</a>If the player below stays silent, use this button: it opens Drive in a new tab where it plays.<span class="fxwhen" id="fxwhen"></span><span class="fxdur">${DU[fid]?'':`Type the total length shown in the player (for example 30:16): <input id="fxdin" inputmode="decimal" placeholder="30:16" class="fxdin"> <button type="button" class="fxb fxdok" id="fxdok">Show time</button>`}</span>`;
      if(DU[fid])show(DU[fid]);else{$('fxwhen').textContent=`The line is about ${Math.round(frac*100)}% of the way in.`;$('fxdok').onclick=async()=>{const v=String($('fxdin').value).trim();let m=v.match(/^(?:(\d+)\D+)?(\d+)\D+(\d\d)$/)||v.match(/^()(\d{1,3})(\d\d)$/);if(!m){$('fxwhen').textContent='Type the length like 30:16 (or just 3016).';return}const sec=(+(m[1]||0))*3600+(+m[2])*60+(+m[3]);show(sec);$('fxdin').parentNode.textContent='';fxDurSave(fid,sec)}}};
      au.load()}else{seek(start);au.play().catch(()=>{})}};
  $('fxplay').onclick=go;
  sel.onchange=()=>{localStorage.setItem(KP,sel.value);au.pause();loaded=-1;go()};
  $('fxjog').onclick=e=>{const b=e.target.closest('[data-j]');if(!b||!au.src)return;const j=+b.dataset.j;seek(j?Math.max(0,au.currentTime+j):start);au.play().catch(()=>{})}};
/* English letters -> Gujarati words for the Fix box (Google Input Tools, local fallback) */
const TLC={kSh:'ક્ષ',Gy:'જ્ઞ',x:'ક્ષ',GY:'જ્ઞ',gny:'જ્ઞ',chh:'છ',Ch:'છ',kh:'ખ',gh:'ઘ',ch:'ચ',jh:'ઝ',Th:'ઠ',Dh:'ઢ',th:'થ',dh:'ધ',ph:'ફ',bh:'ભ',Sh:'ષ',sh:'શ',k:'ક',g:'ગ',c:'ક',j:'જ',z:'ઝ',T:'ટ',D:'ડ',N:'ણ',t:'ત',d:'દ',n:'ન',p:'પ',f:'ફ',b:'બ',m:'મ',y:'ય',r:'ર',l:'લ',L:'ળ',v:'વ',w:'વ',s:'સ',h:'હ',q:'ક'};
const TLV=[['aa','આ','ા'],['A','આ','ા'],['ai','ઐ','ૈ'],['au','ઔ','ૌ'],['ee','ઈ','ી'],['ii','ઈ','ી'],['I','ઈ','ી'],['oo','ઊ','ૂ'],['uu','ઊ','ૂ'],['U','ઊ','ૂ'],['RRi','ઋ','ૃ'],['Ru','ઋ','ૃ'],['a','અ',''],['i','ઇ','િ'],['u','ઉ','ુ'],['e','એ','ે'],['o','ઓ','ો']];
const tlLocal=w=>{let o='',i=0,pc=false;const CK=Object.keys(TLC).sort((a,b)=>b.length-a.length);
  while(i<w.length){if(w[i]==='M'||(w[i]==='n'&&pc===false&&i>0&&/[kgcjtdpbmTD]/.test(w[i+1]||'')&&o)){o+='ં';i++;pc=false;continue}
    const v=TLV.find(x=>w.startsWith(x[0],i));if(v){o+=pc?v[2]:v[1];i+=v[0].length;pc=false;continue}
    const c=CK.find(k=>w.startsWith(k,i));if(c){if(pc)o+='્';o+=TLC[c];i+=c.length;pc=true;continue}
    o+=w[i];i++;pc=false}return o};
let TLN=0;const tlGoogle=w=>new Promise((res,rej)=>{const cb='__tl'+(++TLN);const sc=document.createElement('script');const t=setTimeout(()=>{done();rej(new Error('slow'))},2500);
  const done=()=>{clearTimeout(t);delete window[cb];sc.remove()};window[cb]=d=>{done();try{res(d[1][0][1])}catch(e){rej(e)}};sc.onerror=()=>{done();rej(new Error('net'))};
  sc.src='https://inputtools.google.com/request?text='+encodeURIComponent(w)+'&itc=gu-t-i0-und&num=6&cp=0&cs=1&ie=utf-8&oe=utf-8&app=hpa&cb='+cb;document.head.appendChild(sc)});
const fxTL=()=>{const ta=$('fxta'),en=$('fxen'),ch=$('fxch');if(!ta||!en)return;let sel=[ta.selectionStart,ta.selectionEnd],tm=0,list=[];
  const keep=()=>{sel=[ta.selectionStart,ta.selectionEnd]};['select','keyup','mouseup','touchend','input','blur'].forEach(e=>ta.addEventListener(e,keep));
  const draw=()=>{ch.innerHTML=list.map((w,i)=>`<button type="button" class="gu${i?'':' on'}" data-i="${i}">${esc(w)}</button>`).join('')};
  const put=w=>{let [a,b]=sel;const v=ta.value;if(a==null){a=b=v.length}if(a===b&&a>0&&!/\s/.test(v[a-1]))w=' '+w;ta.value=v.slice(0,a)+w+v.slice(b);const c=a+w.length;sel=[c,c];try{ta.setSelectionRange(c,c)}catch(e){}en.value='';list=[];draw();en.focus()};
  const look=async()=>{const w=en.value.trim();if(!w){list=[];draw();return}const loc=tlLocal(w);list=[loc];draw();
    try{const g=await tlGoogle(w);if(en.value.trim()!==w)return;list=[...new Set([...(g||[]),loc])].slice(0,6);draw()}catch(e){}};
  en.oninput=()=>{clearTimeout(tm);tm=setTimeout(look,220)};
  en.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&list.length&&en.value.trim()){e.preventDefault();put(list[0])}};
  ch.onclick=e=>{const b=e.target.closest('[data-i]');if(b)put(list[+b.dataset.i])}};
const fxOpen=async(id,bid,spot,done)=>{let book,a,blk,err='';const look=async()=>{try{({book}=await fxFresh(id));({a,blk}=fxBlock(book,bid));
    if(!blk&&book){const el=document.querySelector(`[data-b="${bid}"]`);const t=el&&el.textContent.replace(ZWJ,'').replace(/\s+/g,' ').trim().slice(0,40);if(t)for(const ar of book.articles||[]){const i=(ar.blocks||[]).findIndex(x=>x.x&&x.x.replace(/\s+/g,' ').includes(t));if(i>=0){a=ar;blk=ar.blocks[i];bid=`${ar.id}-${i}`;break}}}}catch(e){err=String(e&&e.message||e)}};
  await look();if(!blk){mgReset();await look()}if(!blk){say('Could not find that paragraph'+(err?' ('+err+')':''));console.warn('fx',id,bid,err);return}
  const inMg=document.body.classList.contains('mgmode');const html=fxHTML(book,a,blk,bid,spot);
  if(inMg)mgDlg(`<div class="mgcard mgpad">${html}</div>`);else openSheet(html);
  const seen=blk.x;const close=()=>{const au=$('fxaud');if(au){au.pause();au.removeAttribute('src')}inMg?mgClose():closeSheet()};$('fxno').onclick=close;fxTL();if(/^bk-pp-/.test(id)){fxPdf(id,bid);fxAudio(id,book,bid)}if(FXSRC(id))fxSrc(id,blk);
  $('fxok').onclick=async e=>{const b=e.target,nx=$('fxta').value.replace(/\s+$/,'');b.disabled=true;b.textContent='Saving…';
    try{await fxSave(id,bid,nx,spot,seen);close();say('Saved for everyone');if(done)done();else{const el=app.querySelector(`[data-b="${CSS.escape(bid)}"]`);if(el)el.textContent=nx}}catch(z){$('fxinfo').textContent='Could not save: '+MGERR(z);b.disabled=false;b.textContent='Save for everyone'}}};
/* Manage > Review list */
const FXR={L:null,tab:'open'};
const mgReview=()=>(isFixer()?'':mgCrumb([['Overview','manage'],['Review list','']]))+mgHead('Review list','Spots where the text may be wrong. Accept the guess, fix it yourself, or leave it.')+`<div id="fxauto"></div><div id="fxrv" class="mgstack"><p class="mgmute">Loading…</p></div>`;
/* one-tap corrections prepared from the source PDF (applied only where the text is still unchanged) */
const fxAuto=async()=>{const host=$('fxauto');if(!host)return;if(isFixer()){host.innerHTML='';return}let A,D;try{A=JSON.parse(await PSync.content('manage/autofix.json'))}catch(e){host.innerHTML='';return}D=await fxGet('manage/autofix-done.json');const again=D&&D.v>=A.v;
  host.innerHTML=again?`<div class="mgcard mgpad mgstack"><div class="mgmute mgsmall">Corrections list ${A.v} was applied on ${new Date(D.at).toLocaleString()}: ${D.ok} fixed, ${D.skip} skipped (already fixed or changed by hand).</div><div class="mgbtns"><button type="button" class="mgbtn s" id="fxaok">Apply again</button></div><p class="mgmute mgsmall" id="fxainf"></p></div>`:`<div class="mgcard mgpad mgstack"><b>${A.items.filter(x=>!x.find||x.to!=null).length} corrections ready to apply</b><div class="mgmute mgsmall">${esc(A.note||'')}. Lines you already changed yourself are left alone.</div><div class="mgbtns"><button type="button" class="mgbtn p" id="fxaok">Apply them</button></div><p class="mgmute mgsmall" id="fxainf"></p></div>`;
  $('fxaok').onclick=async e=>{const b=e.target;b.disabled=true;b.textContent='Applying…';try{const files={},log=[];let ok=0,skip=0;const R=await fxGet(FXREV);
    let rv=0;for(const it of A.items){if(it.find){const {p,file}=await fxFile(it.seed);const hits=[];for(const [iid,bk] of Object.entries(file))for(const a of (bk&&bk.articles)||[])(a.blocks||[]).forEach((bl,i)=>{if(bl.x&&bl.x.includes(it.find))hits.push({iid,bl,bid:`${a.id}-${i}`,a,bk})});
      if(hits.length!==1||hits[0].bl.x.split(it.find).length!==2){skip++;continue}const h=hits[0];
      if(it.to!=null){if(h.bl.o==null)h.bl.o=h.bl.x;const from=h.bl.x;h.bl.x=from.replace(it.find,it.to);files[p]=file;ok++;log.push({t:Date.now(),who:fxWho()+' (PDF)',id:h.iid,b:h.bid,from,to:h.bl.x})}
      else if(!R.some(x=>x.k===it.rk)){R.push({k:it.rk,id:h.iid,b:h.bid,seg:it.find,guess:it.guess,ctx:it.ctx,where:(it.where||'')+' · '+(h.bk.name||h.a.title||'')});rv++}continue}
      if(it.book){const {p,file}=await fxFile(it.id);const c=file[it.id];if(!c||!c.articles||c.articles[0].blocks[0].x!==it.ifFirst){skip++;continue}file[it.id]=it.book;files[p]=file;ok++;log.push({t:Date.now(),who:fxWho()+' (PDF)',id:it.id,b:'all',from:'(old text)',to:'(new text)'});continue}const {p,book,file}=await fxFile(it.id);const {blk}=fxBlock(book,it.b);if(!blk||blk.x!==it.from){skip++;continue}if(blk.o==null)blk.o=blk.x;blk.x=it.to;files[p]=file;ok++;log.push({t:Date.now(),who:fxWho()+' (PDF)',id:it.id,b:it.b,from:it.from,to:it.to});if(it.k){const s=R.find(x=>x.k===it.k);if(s&&!s.st){s.st='done';s.by=fxWho();s.at=Date.now()}}}
    if(ok){await mgPut(Object.entries(files),'Applied '+ok+' corrections from the original books');const L=await fxGet(FXLOG);await PSync.putContent(FXLOG,JSON.stringify([...log,...L].slice(0,3000)),'')}if(ok||rv)await PSync.putContent(FXREV,JSON.stringify(R),'');
    await PSync.putContent('manage/autofix-done.json',JSON.stringify({v:A.v,at:Date.now(),ok,skip}),'');say(`Applied ${ok}${rv?`, ${rv} added to the list below`:''}${skip?`, skipped ${skip}`:''}`);FXR.L=null;fxRDraw()}catch(z){$('fxainf').textContent='Could not apply: '+MGERR(z);b.disabled=false;b.textContent='Apply them'}}};
const fxRDraw=async()=>{const L=FXR.L||(FXR.L=await fxGet(FXREV));const el=$('fxrv');if(!el)return;fxAuto();const open=L.filter(x=>!x.st),dn=L.filter(x=>x.st);const show=FXR.tab==='open'?open:dn;
  el.innerHTML=`<div class="mgbtns"><button type="button" class="mgbtn ${FXR.tab==='open'?'p':'s'}" data-fxt="open">To check · ${open.length}</button><button type="button" class="mgbtn ${FXR.tab==='done'?'p':'s'}" data-fxt="done">Done · ${dn.length}</button></div>`+
  (show.length?show.map(s=>`<div class="mgcard mgpad mgstack fxcard"><div class="mgmute mgsmall">${esc(s.where||s.id)}</div>
    <div class="fxcap">ORIGINAL</div><div class="gu fxo">${esc(s.ctx||'').replace(esc(s.seg||'\u0000'),'<mark class="fxm">'+esc(s.seg||'')+'</mark>')}</div>
    ${s.guess?`<div class="fxcap on">MY GUESS</div><div class="gu">${esc(s.guess)}</div>`:'<div class="mgmute mgsmall">No guess. Please listen to the pravachan and type the word.</div>'}
    ${s.st?`<div class="mgmute mgsmall">${s.st==='done'?'Fixed':'Left as is'}${s.by?' by '+esc(s.by.split('@')[0]):''}${s.at?' · '+new Date(s.at).toLocaleDateString():''}</div>`:
    `<div class="mgbtns">${s.guess?`<button type="button" class="mgbtn p" data-fxa="ok" data-k="${esc(s.k)}">Accept</button>`:''}<button type="button" class="mgbtn s" data-fxa="ed" data-k="${esc(s.k)}">${/^bk-pp-/.test(s.id||'')?'Page, audio & edit':'Edit'}</button><button type="button" class="mgbtn s" data-fxa="left" data-k="${esc(s.k)}">Leave as is</button></div>`}</div>`).join(''):`<p class="mgmute">${FXR.tab==='open'?'Nothing to check. ':''}No spots here.</p>`);
  el.onclick=async e=>{const t=e.target.closest('[data-fxt]');if(t){FXR.tab=t.dataset.fxt;fxRDraw();return}
    const b=e.target.closest('[data-fxa]');if(!b)return;const s=(FXR.L||[]).find(x=>x.k===b.dataset.k);if(!s)return;const a=b.dataset.fxa;
    const again=()=>{FXR.L=null;fxRDraw()};
    if(a==='ed'){fxOpen(s.id,s.b,s,again);return}
    mgBusy(b,1,'Saving…');
    try{if(a==='left'){const R=await fxGet(FXREV);const r=R.find(x=>x.k===s.k);if(r){r.st='left';r.by=fxWho();r.at=Date.now()}await PSync.putContent(FXREV,JSON.stringify(R),'');say('Left as is')}
      else{const book=await loadIssue(s.id);const {blk}=fxBlock(book,s.b);if(!blk||!s.seg||!blk.x.includes(s.seg)){mgBusy(b,0);fxOpen(s.id,s.b,s,again);return}
        await fxSave(s.id,s.b,blk.x.replace(s.seg,s.guess),s);say('Fixed for everyone')}
      again()}catch(z){say('Could not save: '+MGERR(z));mgBusy(b,0)}}};
const manageView=async h=>{cur=null;if(!GATED||!(isAdmin()||isFixer())){location.hash='library';return}if(isFixer()&&!/^#?manage\/review/.test(h)){location.hash='manage/review';return}mgH=h;document.body.classList.add('mgmode');tabbar.hidden=true;document.title='Manage · HP Aachaman';MGR.L=null;
  app.innerHTML='<div class="mg2"><p class="mgmute" style="padding:40px">Loading…</p></div>';
  // opened straight from a link or a saved copy: the connection to the database may not be there yet, and everything in Manage needs it
  try{if(!window.PSync)await loadSync();await PSync.ready}catch(e){if(mgH===h&&curH()===h)app.innerHTML='<div class="mg2"><div style="padding:40px"><p class="mgmute">Manage needs the internet. Check your connection and try again.</p><button class="mgbtn p" type="button" onclick="location.reload()">Try again</button></div></div>';return}
  if(mgH!==h||curH()!==h)return;
  if(SERVED.size)mgReset();if(!UP.busy)try{setMeta(await PSync.meta())}catch(e){}
  await mgRoute();
  app.onclick=async e=>{const b=e.target.closest('[data-mg]');if(!b)return;const a=b.dataset.mg;
    try{if(a==='uptick'){const r=UP.R.find(x=>x.path===b.dataset.p);if(r)r.on=b.checked;upBtn();return}if(a==='upkeep'){UP.keep=b.value==='1';return}if(a==='upgo'){await upGo(b);return}if(a==='upagain'){mgRoute();return}
      if(a==='verdiff'){mgBusy(b,1,'Loading…');try{await verDiff(b.dataset.p,b.dataset.s)}finally{mgBusy(b,0)}return}if(a==='verback'){await verBack(b,b.dataset.p,b.dataset.s);return}
      if(a==='gprompt'){const P={pv:GEMINI,pat:GEMINI_P,book:GEMINI_G}[b.dataset.p]||GEMINI;try{await navigator.clipboard.writeText(P);say('Prompt copied. Paste it into Gemini with the PDF.')}catch(x){mgDlg(`<form method="dialog" class="mgcard mgpad mgstack mgwide"><h2>Gemini prompt</h2><textarea rows="14" readonly>${esc(P)}</textarea><div class="mgbtns end"><button class="mgbtn">Close</button></div></form>`)}return}if(a==='backup'){mgBackup(b);return}
      if(a==='aprev'){const x=MGA.P[+b.dataset.ix];mgEditDlg({head:'Check pravachan',title:x.title,sub:x.dt,subLabel:'Date',text:bl2txt(x.blocks),onSave:async(t,s,tx)=>{x.title=t;x.dt=s;x.blocks=txt2bl(tx,x.blocks);mgAddDraw()}});return}
      if(a==='apub'){await mgAddPub(b);return}
      if(['pread','pthrm','pedit','rmissue','ppub'].includes(a)){await mgPatAct(a,b);return}
      if(a.startsWith('fax')||a==='newcat'){await mgFaxAct(a,b);return}
      if(['rchk','radd','rrm','rgnew','rgrp','rfx'].includes(a)){await mgRAct(a,b);return}
      if(a==='avm'){await mgAvm(b);return}
      if(a==='oadd'){await mgOtdDraw(b.getAttribute('aria-expanded')!=='true');return}if(a==='orm'){await mgOtd(b,false);return}if(a==='opick'){await mgOtd(b,true);return}
      if(a==='hadd'){await mgHidDraw(b.getAttribute('aria-expanded')!=='true');return}if(a==='hrm'){await mgHide(b,false);return}if(a==='hpick'){await mgHide(b,true);return}
      if(a==='wnpv'){say('This is only a preview. Publish the note, then try “Got it” on Home.',4000);return}
      if(/^wn(add|del|fix|can|rm|pub)$/.test(a)){await mgNewsAct(a,b);return}
      if(b.dataset.td){await mgTodAct(b.dataset.td,b);return}
      await mgSecAct(a,b)}catch(x){say('Something went wrong: '+MGERR(x))}};
  window.addEventListener('hashchange',()=>{app.onclick=null;if(!location.hash.startsWith('#manage')){document.body.classList.remove('mgmode');tabbar.hidden=false}},{once:true})};

const prasangView=async()=>{
  cur=null;const ex=await loadExtras();const l=await loadLib();
  const groups=l.map(x=>({x,items:ex.prasangs.filter(p=>p.issue===x.id)})).filter(g=>g.items.length);
  const parts=[];for(const g of groups){let is=null;try{is=await loadIssue(g.x.id)}catch(e){}
    parts.push(`<section><div class="yr sticky">${esc(issueName(g.x))}</div><ol class="plist">${g.items.map(p=>{const a=is&&articleOf(is,p.b);
      return `<li><a href="#issue-${esc(p.issue)}--${esc(p.b)}"><b>${esc(p.title)}</b><small>${esc(a?a.title:'')}</small></a></li>`}).join('')}</ol></section>`)}
  app.innerHTML=bar('Prasangs')+`<div class="wrap"><div class="ihead"><h1>Prasangs</h1><p>Every story (પ્રસંગ) in the issues. Tap one to read it.</p></div>${parts.join('')||'<p class="empty">No stories listed yet.</p>'}<div class="foot"></div></div>`;
  document.title='Prasangs · HP Aachaman';
};
/* ---------- share from My highlights ---------- */
/* a whole vat as text: its own lines only, without its number, date headings and the "(સ્વામીની વાતો · …)" pointer */
const vatText=(is,n)=>{const bl=is.articles.flatMap(a=>a.blocks||[]);const k=bl.findIndex(x=>x.n===n);if(k<0)return '';const out=[];
  for(let j=k;j<bl.length&&(j===k||!bl[j].n);j++){const x=bl[j];if(x.k==='h'||x.k==='c')continue;const t=plain(x.x).trim();if(t&&!/^\(સ્વામીની વાતો\s*·[^)]*\)$/.test(t))out.push(t)}
  return out.join('\n').replace(/^\(\s*[\d૦-૯]+\s*\)\s*/,'')};
const VATMAX=1000; // a longer liked vat is shared as a link, not a picture
/* name and source lines of a quote, the same as in the reader (guBy and spokenOf look at the open issue, so lend them this one) */
const quoteMeta=(is,h)=>{if(!is)return{by:isPR(h.issue)?'પ. પૂ. હરિપ્રસાદ સ્વામી મહારાજ':'',title:isSV(h.issue)?'':h.title,name:isPR(h.issue)?PRQ(h.issue):h.name||issueName(h.issue)};
  const c0=cur;cur=is;try{const a=articleOf(is,h.b);return{by:guBy(a,h.b),title:isSV(is)?'':(a?a.title:h.title),name:spokenOf(a,is,h.b)}}finally{cur=c0}};
const likeVat=(h,is)=>{const t=is?vatText(is,h.n):'';return t.length<=VATMAX?t:''};
const shareCard=async(h,is)=>{
  if(!is&&h.issue!=='fax')try{is=await loadIssue(h.issue)}catch(e){}
  if(!h.like){shareQuote(h.t,quoteMeta(is,h),h.issue);return}
  if(isPP(h.issue)){shareLink(h.t.split('\n')[0]||issueName(h.issue),'issue-'+h.issue);return}
  if(h.a){shareLink(h.t.split('\n')[0],'issue-'+h.issue+'--'+h.a);return}
  const t=likeVat(h,is);if(t){const a=is.articles.find(x=>(x.blocks||[]).some(y=>y.n===h.n));shareQuote(t,quoteMeta(is,{...h,b:a.id+'-'+a.blocks.findIndex(y=>y.n===h.n)}));return}
  shareLink((isVB(h.issue)?'':'Swamini Vato · ')+issueName(h.issue)+' · Vat '+h.n,'issue-'+h.issue+'--v'+h.n)};
const hlView=async()=>{
  cur=null;let q='',tag='',sort=store.get('pv.hlsort','new');
  const tags=tagCount(hlGroups());const meta={};
  for(const id of new Set(HL.map(h=>h.issue))){try{const is=await loadIssue(id);meta[id]=is;hlFix(is)}catch(e){}}
  app.innerHTML=bar('My highlights')+`<div class="wrap"><div class="ihead"><h1>My highlights</h1><p>Only the lines you marked. Whole items you liked are in <a href="#liked">Liked</a>.</p></div>
    <input id="q" type="search" placeholder="Search your highlights…" class="field">
    <div class="seg" role="group" aria-label="Sort"><button data-sort="new">Newest first</button><button data-sort="issue">By issue</button></div>
    <div class="chips tagf" id="tf">${tags.map(t=>`<a href="#highlights" data-tag="${esc(t)}">${esc(t)}</a>`).join('')}</div><div id="hlist"></div>
    <div class="backup"><h3>Keep a copy</h3><p>${GATED?'Your highlights, likes and reading place are saved with your sign-in, so they are the same on every phone and computer you use. You can also save a backup file.':'Your highlights, topics and reading progress are saved on this phone only. Save a backup file to keep them safe or move them to another phone or computer.'}</p>
    ${GATED?'':'<a class="syncbtn" href="#sync">Sync across devices (optional sign-in) →</a>'}
    <div class="btns"><button data-bk="save">Save a backup</button><label class="bkin">Restore from backup<input type="file" accept="application/json,.json" hidden></label></div></div></div>`;
  app.querySelector('[data-bk=save]').onclick=saveBackup;app.querySelector('.bkin input').onchange=e=>{const f=e.target.files[0];if(f)restoreBackup(f)};
  const order=(a,b)=>sort==='issue'?(b.issue.localeCompare(a.issue)||a.b.localeCompare(b.b,undefined,{numeric:true})||a.s-b.s):b.ts-a.ts;
  const shBtn=h=>`<button type="button" class="hbtn hsh" data-hshare="${esc(h.id)}">${I.share}<span>Share</span></button>`;
  const draw=()=>{
    const ql=q.trim().toLowerCase();
    const list=hlGroups().filter(h=>(!tag||(h.tags||[]).includes(tag))&&(!ql||h.t.toLowerCase().includes(ql)||(h.tags||[]).some(t=>t.toLowerCase().includes(ql)))).sort(order);
    app.querySelectorAll('[data-sort]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.sort===sort));
    $('tf').querySelectorAll('[data-tag]').forEach(a=>a.classList.toggle('on',a.dataset.tag===tag));
    $('hlist').innerHTML=list.length?list.map(h=>{const is=meta[h.issue];const a=is&&articleOf(is,h.b);return `<div class="row hcard">
      <div class="htext">${h.t.split('\n').map(esc).join('<br>')}</div>
      <small>${isSV(h.issue)?'Swamini Vato · '+esc(issueName(h.issue))+(vatOf(is,h.b)?' · Vat '+vatOf(is,h.b):''):`${esc(issueName(h.issue))}${a?' · '+esc(a.title):''}${a?'<br>'+esc(shortDate(a,is)):''}`}</small>
      <div class="hrow">${(h.tags||[]).map(t=>`<span class="tagp">${esc(t)}</span>`).join('')}
      <span class="hbs"><a href="#issue-${esc(h.issue)}--${esc(h.b)}" class="hbtn">Open →</a>
      <a href="#highlights" data-edit="${esc(h.id)}" class="hbtn">Topics</a>${shBtn(h)}</span></div></div>`}).join(''):`<p class="empty">${HL.length?'Nothing found for this search.':'No highlights yet. While reading, select some text and tap “Highlight”.'}</p>`;
  };
  $('q').addEventListener('input',e=>{q=e.target.value;draw()});
  app.querySelector('.seg').addEventListener('click',e=>{const b=e.target.closest('[data-sort]');if(!b)return;sort=b.dataset.sort;store.set('pv.hlsort',sort);draw()});
  $('tf').addEventListener('click',e=>{const t=e.target.closest('[data-tag]');if(t){e.preventDefault();tag=tag===t.dataset.tag?'':t.dataset.tag;draw()}});
  $('hlist').addEventListener('click',e=>{const sb=e.target.closest('[data-hshare]');if(sb){const id=sb.dataset.hshare,h=hlGroups().find(x=>x.id===id);if(h)shareCard(h,meta[h.issue]);return}
    const ed=e.target.closest('[data-edit]');if(ed){e.preventDefault();const h=HL.find(x=>x.id===ed.dataset.edit);if(h)tagSheet(hlGroup(h),()=>draw(),true)}});
  draw();document.title='My highlights · HP Aachaman';
};
/* ---------- Liked: whole prasangs, vato, pravachans and faxes the reader liked (marked lines are in My highlights) ---------- */
const LKCAT=[['pr','Prasango',['purva','sevan']],['va','Vato',['sv','jaga','nd','granths']],['pv','Pravachans',['paravani','akshar','pardarshi','students','sarva']],['pt','Patrika',['patrika']],['fx','Faxes',['faxes']]];
const lkSec=L=>L.fax?'faxes':secOf('issue-'+L.issue);
const LKF={cat:'all',tag:''}; // kept while the app is open, so coming back from an item shows the same group
const likedView=async()=>{cur=null;const quiet=f=>f().catch(()=>null);const [pv,pp]=await Promise.all([quiet(loadPV),quiet(loadPP),quiet(loadFax),quiet(loadGR)]);if(curHash!=='liked')return;
  const IT={};if(pv)for(const x of pv.sections)for(const u of x.subs)for(const i of u.items||[])IT[i.id]={...i,u:u.name};if(pp)for(const f of pp.folders||[])for(const i of f.items)IT[i.id]=i;
  const info=L=>{const sec=lkSec(L),nm=SECN[sec]||'',join=a=>a.filter(Boolean).join(' · ');
    if(L.fax){const f=faxIdx&&faxIdx.faxes.find(x=>x.id===L.fax);return {sec,f,t:f?f.title||'Fax'+(f.no?' '+f.no:''):'Fax',src:f?faxLabel(f):'',h:'fax-'+L.fax}}
    if(isPP(L.issue)){const it=IT[L.issue],o=L.t.split('\n');return {sec,t:it?puAuto(it.title)&&it.o||it.title:o[0],src:isPR(L.issue)?join([nm,sec==='sevan'&&it&&it.u,'Prasang '+puNo(L.issue)]):join([nm,it&&it.u!==nm&&it.u,it?it.sub:o[1]]),h:'issue-'+L.issue}}
    if(L.a)return {sec,t:L.t.split('\n')[0],src:join([nm,issueName(L.issue)]),h:'issue-'+L.issue+'--'+L.a};
    return {sec,q:L.t.length>420?L.t.slice(0,420)+'…':L.t,src:join([isSV(L.issue)&&!isND(L.issue)?nm:'',issueName(L.issue),'Vat '+L.n]),h:'issue-'+L.issue+'--v'+L.n}};
  let q='';
  app.innerHTML=bar('Liked')+`<div class="wrap"><div class="ihead"><h1>Liked</h1><p>Everything you liked as a whole. Lines you marked are in <a href="#highlights">Highlights</a>.</p></div>
    <div class="lkfind"><input id="lkq" type="search" class="field" placeholder="Search liked…" aria-label="Search liked"><select id="lkt" class="field" aria-label="Topic"></select></div>
    <div class="lkcats" id="lkc" role="group" aria-label="Group"></div><div id="lkl"></div><div class="foot"></div></div>`;
  const card=({L,i})=>`<article class="row lkcard"><a href="#${esc(i.h)}">${i.f&&i.f.img?`<img class="fxthumb" src="${esc(faxTh(i.f))}" alt="" loading="lazy">`:''}${i.q!=null?`<span class="lkq">${esc(i.q).split('\n').join('<br>')}</span>`:`<b class="gu">${esc(i.t)}</b>`}<small>${esc(i.src)}</small></a>
    <div class="lkfoot"><span class="lktags">${(L.tags||[]).map(t=>`<span class="tagp">${esc(t)}</span>`).join('')}</span>${L.fax?'':`<button class="lki" data-lksh="${esc(L.id)}" aria-label="Share" title="Share">${I.share}</button>`}<button class="lki on" data-lkun="${esc(L.id)}" aria-label="Remove from Liked" title="Remove from Liked">${tsvg('like',22)}</button></div></article>`;
  const group=(t,L,more)=>`<div class="lkh"><h2>${esc(t)}</h2>${more||''}</div><div class="issues">${L.map(card).join('')}</div>`;
  const draw=()=>{const tags=tagCount(LIKES);if(!tags.includes(LKF.tag))LKF.tag='';const ql=q.trim().toLowerCase();
    $('lkt').hidden=!tags.length;$('lkt').innerHTML='<option value="">All topics</option>'+tags.map(t=>`<option value="${esc(t)}"${t===LKF.tag?' selected':''}>${esc(t)}</option>`).join('');
    const all=LIKES.map(L=>({L,i:info(L)})).filter(({L,i})=>(!LKF.tag||(L.tags||[]).includes(LKF.tag))&&(!ql||[i.t,i.src,i.q!=null?L.t:'',...(L.tags||[])].join('\n').toLowerCase().includes(ql))).sort((a,b)=>b.L.ts-a.L.ts);
    const of=c=>all.filter(x=>c[2].includes(x.i.sec));
    $('lkc').innerHTML=[['all','All'],...LKCAT].map(c=>`<button data-lkcat="${c[0]}" aria-pressed="${LKF.cat===c[0]}">${c[1]} <i>${c[2]?of(c).length:all.length}</i></button>`).join('');
    const n=WD.on?4:3,sel=LKCAT.find(c=>c[0]===LKF.cat);
    const html=sel?sel[2].map(k=>{const L=all.filter(x=>x.i.sec===k);return L.length?group(SECN[k],L):''}).join(''):LKCAT.map(c=>{const L=of(c);return L.length?group(c[1],L.slice(0,n),L.length>n?`<button data-lkcat="${c[0]}">See all ${L.length} →</button>`:''):''}).join('');
    $('lkl').innerHTML=html||`<p class="empty">${LIKES.length&&(ql||LKF.tag)?'Nothing found here.':'Nothing liked here yet. Tap ♡ Like on a prasang, a vat, a pravachan, a Patrika article or a fax and it is kept here.'}</p>`};
  $('lkq').addEventListener('input',e=>{q=e.target.value;draw()});$('lkt').addEventListener('change',e=>{LKF.tag=e.target.value;draw()});
  app.querySelector('.wrap:not(.bar .wrap)').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,by=id=>LIKES.find(x=>x.id===id);
    if(d.lkcat){LKF.cat=d.lkcat;draw();if(b.closest('.lkh'))scrollTo(0,0)}
    else if(d.lkun){const L=by(d.lkun);if(!L)return;LIKES=LIKES.filter(x=>x!==L);saveLikes();draw();say('Removed from Liked','Undo',()=>{if(!likeSame(L)){LIKES.push({...L,u:Date.now()+1});saveLikes()}if($('lkl'))draw()})}
    else if(d.lksh){const L=by(d.lksh);if(!L)return;let is=null;if(!isPP(L.issue)&&!L.a)try{is=await loadIssue(L.issue)}catch(x){}shareCard({...L,like:true,t:isPP(L.issue)?info(L).t:L.t},is)}});
  draw();document.title='Liked · HP Aachaman';
  for(const id of new Set(LIKES.filter(L=>!L.fax&&!L.a&&!isPP(L.issue)).map(L=>L.issue)))loadIssue(id).catch(()=>{}); // ready for Share
};
const likeSame=L=>L.fax?faxLike(L.fax):L.a?artLike(L.issue,L.a):likeOf(L.issue,L.n);
/* ---------- optional sign-in sync (Firebase, loaded only when used) ---------- */
let syncP=null;
const loadSync=()=>(GATED?null:Promise.reject(new Error('preview')))||syncP||(syncP=new Promise((res,rej)=>{if(window.PSync)return res(window.PSync);addEventListener('psync-ready',()=>{{const P=window.PSync;const wrap=f=>{const g=P[f];if(typeof g!=='function'||g.__w)return;const w=async(...a)=>{try{return await g.apply(P,a)}catch(e){if(!/unauthenticated|permission/i.test(String(e&&(e.code||e.message))))throw e;try{await P.ready;await P.refresh()}catch(x){}await new Promise(r=>setTimeout(r,500));return await g.apply(P,a)}};w.__w=1;P[f]=w};['content','putContent','meta','setMeta'].forEach(wrap)}window.PSync.init({snapshot,mergeData,applyData:d=>{syncIn=true;try{applyData(d)}finally{syncIn=false}},onRemote:()=>{if(!cur)route()}});window.PSync.on(async st=>{try{const e=st.user&&st.user.email;let a=false;if(e&&crypto.subtle){const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(e.toLowerCase())))].map(b=>b.toString(16).padStart(2,'0')).join('');a=ADMIN_HS.includes(h);localStorage.setItem('patrika.tod',a&&!TOD_NO.includes(h)?'1':'0')}localStorage.setItem('patrika.admin',a?'1':'0')}catch(err){}if(location.hash==='#sync')drawSync()});res(window.PSync)},{once:true});
  const sc=document.createElement('script');sc.src=SYNC_SRC;sc.onerror=()=>{syncP=null;rej(new Error('offline'))};document.head.appendChild(sc)}));
const whenAgo=t=>{if(!t)return'not yet';const m=Math.round((Date.now()-t)/60000);return m<1?'just now':m<60?m+' min ago':new Date(t).toLocaleString()};
const drawSync=()=>{const box=$('syncbox');if(!box||!window.PSync)return;const st=PSync.state();
  if(st.user){box.innerHTML=`<p class="ok">Signed in as <b>${esc(st.user.email||st.user.name||'')}</b></p>
    <p class="hint">${st.busy?'Syncing…':st.dirty&&!navigator.onLine?'Offline · changes will sync when you are back online':'Last synced: '+whenAgo(st.lastAt)}${st.error?'<br>Problem: '+esc(st.error):''}</p>
    <div class="btns"><button data-sy="now">Sync now</button><button data-sy="out">Sign out</button></div>
    <p class="hint" style="margin-top:22px">Delete everything stored in your account (highlights, topics and progress). What's on this phone stays.</p>
    <div class="btns" style="grid-template-columns:1fr"><button data-sy="del" class="danger">Delete my data</button></div>`;return}
  const wantEmail=localStorage.getItem('patrika.signinEmail');
  box.innerHTML=`<div class="btns" style="grid-template-columns:1fr"><button data-sy="google" class="pri">Sign in with Google</button></div>
    <p class="hint" style="text-align:center;margin:14px 0 8px">or get a sign-in link by email</p>
    <form id="sye" style="display:flex;gap:8px"><input type="email" id="syemail" required placeholder="your@email.com" value="${esc(wantEmail||'')}" class="field" style="margin:0;flex:1"><button class="pri" style="min-width:80px">Send</button></form>
    ${wantEmail?`<p class="hint" style="margin-top:14px">We sent a link to <b>${esc(wantEmail)}</b>. Open it on this device. ${standalone()?'If it opens in Safari or Chrome instead of this app, copy the link from the email (press and hold › Copy) and paste it here:':'If the link opened somewhere else, paste it here:'}</p>
    <form id="syl" style="display:flex;gap:8px"><input id="sylink" placeholder="Paste the link" class="field" style="margin:0;flex:1"><button class="pri" style="min-width:80px">Sign in</button></form>`:''}`};
const syncView=async()=>{
  cur=null;app.innerHTML=(GATED?bar('Your account')+`<div class="wrap"><div class="ihead"><h1>Your account</h1><p>Your highlights, likes and reading place are saved with your sign-in, so they are the same on every phone and computer you use.</p></div>
    <p class="hint">Only you can see them. Nothing is shared with anyone.</p>`:bar('Sync across devices')+`<div class="wrap"><div class="ihead"><h1>Sync across devices</h1><p>Optional. Sign in only if you read on more than one phone, tablet or computer, and your highlights, topics and reading progress will follow you.</p></div>
    <p class="hint">Only your highlights, topics and reading progress are stored with your sign-in. Nothing is shared with anyone. You can keep using the app without signing in.</p>`)+`
    <div id="syncbox"><p class="hint">Loading…</p></div></div>`;
  document.title='Sync · HP Aachaman';
  try{await loadSync()}catch(e){$('syncbox').innerHTML='<p class="empty">Sync is turned off in this preview, so nothing here mixes with the main app.</p>';return}
  if(PSync.isLink(location.href)&&!PSync.state().user){try{await PSync.finishLink(location.href);history.replaceState(null,'',location.pathname+'#sync');say('Signed in')}catch(e){}}
  drawSync();
  $('syncbox').onclick=async e=>{const b=e.target.closest('[data-sy]');if(!b)return;const a=b.dataset.sy;
    try{if(a==='google'){await PSync.google();say('Signed in · your highlights are being merged')}
      if(a==='now')await PSync.syncNow();
      if(a==='out'){await PSync.signOut();say('Signed out · everything stays on this device')}
      if(a==='del'){openSheet(`<h3>Delete my data?</h3><p class="hint">This removes your highlights, topics and progress from your account and signs you out. Everything on this device stays. This can't be undone.</p><div class="btns"><button data-x="close">Cancel</button><button class="pri danger" data-x="yes">Delete</button></div>`);
        panel.querySelector('.btns').onclick=async ev=>{const x=ev.target.closest('[data-x]');if(!x)return;closeSheet();if(x.dataset.x==='yes'){await PSync.deleteAll();say('Your account data was deleted')}};return}
    }catch(err){const c=String(err&&err.code||err);say(/popup-closed|cancelled/.test(c)?'Sign-in cancelled':/popup-blocked|operation-not-supported|web-storage/.test(c)?"Google sign-in can't open here. Use the email link instead.":'Sign-in failed: '+c,5000)}
    drawSync()};
  $('syncbox').addEventListener('submit',async e=>{e.preventDefault();
    try{if(e.target.id==='sye'){const em=$('syemail').value.trim();await PSync.sendLink(em);say('Link sent · check your email');drawSync()}
      if(e.target.id==='syl'){await PSync.finishLink($('sylink').value.trim());say('Signed in · your highlights are being merged');drawSync()}}
    catch(err){say('Could not sign in: '+String(err&&err.code||err),5000)}});
};
const TZN={'Asia/Kolkata':'India','Asia/Calcutta':'India','America/Toronto':'Canada (East)','America/Vancouver':'Canada (West)','America/Edmonton':'Canada (Central)','America/New_York':'USA (East)','America/Chicago':'USA (Central)','America/Denver':'USA (Mountain)','America/Los_Angeles':'USA (West)','Europe/London':'UK','Australia/Sydney':'Australia (Sydney)','Australia/Melbourne':'Australia (Melbourne)','Asia/Dubai':'UAE','Africa/Nairobi':'Kenya','Africa/Kampala':'Uganda','Africa/Dar_es_Salaam':'Tanzania','Pacific/Auckland':'New Zealand','Asia/Singapore':'Singapore'};
const statsView=async()=>{cur=null;app.innerHTML=bar('Stats')+`<div class="wrap"><div class="ihead"><h1>Stats</h1><p>Anonymous totals. No names or personal details are recorded.</p></div><div id="st"><p class="hint">Loading…</p></div></div>`;document.title='Stats · HP Aachaman';
  if(!isAdmin()){$('st').innerHTML='<p class="empty">This page is only for the app owner.</p>';return}
  let rows;try{await loadSync();rows=await PSync.stats()}catch(e){$('st').innerHTML='<p class="empty">Could not load stats: '+esc(String(e&&e.code||e))+'</p>';return}
  rows.sort((a,b)=>a.id<b.id?1:-1);const today=new Date();const ago=n=>{const d=new Date(today-n*864e5);return d.toISOString().slice(0,10)};
  const sum=(rs,k)=>rs.reduce((t,r)=>t+(r[k]||0),0);const agg=(rs,pre)=>{const o={};for(const r of rs)for(const[k,v]of Object.entries(r))if(k.startsWith(pre))o[k.slice(pre.length)]=(o[k.slice(pre.length)]||0)+v;return Object.entries(o).sort((a,b)=>b[1]-a[1])};
  const r7=rows.filter(r=>r.id>ago(7)),r30=rows.filter(r=>r.id>ago(30));
  const tbl=(title,list,fmt)=>list.length?`<h3>${title}</h3><table class="stt">${list.map(([k,v])=>`<tr><td>${esc(fmt?fmt(k):k)}</td><td>${v}</td></tr>`).join('')}</table>`:'';
  const iname=k=>{const m=k.match(/^(\d{4})_(\d{2})$/);return m?MONTHS[+m[2]-1]+' '+m[1]:k};
  $('st').innerHTML=`<div class="stbox"><div><b>${sum(r7,'opens')}</b><small>app opens<br>last 7 days</small></div><div><b>${sum(r30,'opens')}</b><small>app opens<br>last 30 days</small></div><div><b>${sum(rows,'new_devices')}</b><small>phones/computers<br>since start</small></div></div>
    ${tbl('Issues opened (all time)',agg(rows,'iss_'),iname)}${tbl('Issues read to the end',agg(rows,'fin_'),iname)}
    ${tbl('Where readers are (by time zone)',agg(rows,'tz_'),k=>{const z=k.replace('_','/');return TZN[z]||z.replace(/_/g,' ')})}${tbl('Devices',agg(rows,'pl_'))}
    ${tbl('App opens per day',rows.slice(0,14).map(r=>[r.id,r.opens||0]))}`};
const helpView=()=>{
  cur=null;
  app.innerHTML=bar('Help')+`<div class="wrap help"><div class="ihead"><h1>How to use this app</h1></div><p><a class="ib pri" href="#tour" style="display:inline-flex;padding:0 16px;text-decoration:none">Show the short tour</a></p>
  <h3>What's inside</h3><p><b>Patrika</b>: the monthly issues. <b>Swamini Vato</b>: all 16 Prakarans, with word meanings and an Index. <b>Jaga Bhakta ni Vato</b>: the whole book in five parts; tap a word with a dotted line to read the book’s footnote. <b>Nididhyaas Vaato</b>. <b>Purvashram’s Prasango</b>: Swamishree’s prasangs, one per page. <b>Faxes</b> from Swamishree. <b>Paravani</b>: gosthis and Sadhak Shibirs. <b>Pardarshi Paravani</b>. <b>Akshar Vani</b>: Guruhari's pravachans. <b>Granths</b>: the books.</p>
  <h3>Add it to your home screen</h3><p><b>iPhone:</b> open the link in Safari, tap Share ${I.ios}, then <b>Add to Home Screen</b>.<br><b>Android:</b> open it in Chrome, tap <b>⋮</b>, then <b>Add to Home screen</b> or <b>Install app</b>.<br>After that it opens like an app. Anything you have opened once can be read again without internet.</p>
  <h3>Reading</h3><p>Everything reads top to bottom in one column, and the app remembers where you stopped. The <b>Continue</b> card on Home takes you back to the last thing you read. In an issue or a book, tap ${I.list} for the contents. A pravachan has ← Previous and Next → at the end.</p>
  <h3>On a computer</h3><p>In a wide window the sections stay in a menu on the left, and the text gets the rest of the screen. Tap <b>List</b> to see the other articles or pravachans. <b>Two pages</b> opens the text like a book: turn pages with the ← → keys. <b>Phone layout</b> near the top of the menu goes back to the narrow look, and <b>Wide layout</b> at the bottom brings the wide one back. The app remembers your choice on each computer.</p>
  <h3>Swamini Vato and Nididhyaas</h3><p>Each vat shows on its own screen: tap ← → at the bottom, swipe, or use the arrow keys. Tap the vat number to jump to any vat. In Swamini Vato, words with a dotted line under them have a meaning: tap one to read it. The <b>Index</b> at the top of the Swamini Vato list has the word meanings, people, prasangs, topics, Swami's words about himself, Yogi Vani and lists.</p>
  <h3>Like, Highlight and Tags</h3><p><b>♡ Like</b> keeps a whole prasang, vat, pravachan, Patrika article or fax in <b>Liked</b>. <b>Highlight</b>: press and hold a word, drag over the lines you want, pick a colour, then tap Highlight. <b>Underline</b>: with an Apple Pencil, just draw a line under the words. With a finger, tap the pen button at the top first (two fingers scroll), then tap Done. Keep your finger down to go on to the next line. Right after, ↶ Undo removes it and Adjust gives you handles to change where it starts and ends. <b>Tags</b> are your own topics for the lines you mark, so you can find them later. Whole items you like are in <b>Liked</b>, grouped as Prasango, Vato, Pravachans, Patrika and Faxes; lines you mark are in <b>Highlights</b>. You can filter your highlights by topic.</p>
  <h3>Search</h3><p>Search looks through everything, or pick one section. Type a word, a year (1984), a month (Dec 1978) or a place (Ukai). Common words like સ્વામીજી appear almost everywhere, so add a second word.</p>
  <h3>Share a quote</h3><p>Select some text and tap <b>Share quote</b>. It becomes a picture you can send on WhatsApp or save to Photos. You can also tap <b>Share</b> on any card in Highlights or Liked: a highlight or a liked vat becomes a picture, and a liked pravachan or a very long vat is sent as a link. Faxes can't be shared as quotes.</p>
  <h3>Text size, font and theme</h3><p>Tap <b>Aa</b> to make the text bigger or smaller, change the line spacing, choose a font, and pick Light, Sepia or Night.</p>
  <h3>Read aloud</h3><p>Tap ${I.speak} to have the text read to you from where you are. Android uses a Gujarati voice (you may need to install it once in Settings › Text-to-speech). iPhone has no Gujarati voice, so the app offers a Hindi voice. <b>No sound?</b> Turn off Silent mode on your iPhone and turn the volume up.</p>
  <h3>What’s new</h3><p>When something is added, a note shows at the top of Home. Tap a line to open it, and <b>Got it</b> to close the note. <b>What’s new</b> at the bottom of Home shows the notes again.</p>
  <h3>Your account</h3><p>Your highlights, likes and reading place follow your sign-in on every device. <a href="#sync">Your account</a> shows who is signed in, and lets you sign out.</p>
  <div class="foot">HP Aachaman</div></div>`;
  document.title='Help · HP Aachaman';
};
/* ---------- navigation: back returns to where you came from ---------- */
const ss={get(k,d){try{const v=sessionStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{sessionStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let stack=ss.get('pv.nav',[]),scrollMem=ss.get('pv.navy',{}),curHash=null,jumpCtx=null;
const SRC={faxes:'Faxes',sv:'Swamini Vato',patrika:'Patrika',library:'Home',prasang:'Prasangs',search:'Search results',highlights:'My highlights',liked:'Liked'};
const saveNav=()=>{ss.set('pv.nav',stack.slice(-40));ss.set('pv.navy',scrollMem)};
const goBack=()=>{let t=stack.length>1?stack[stack.length-2]:'library';if(!t){stack.pop();stack[stack.length-1]='library';saveNav();t='library'}location.hash=t};
const pill=$('pill');
const hidePill=()=>{pill.classList.remove('on');pill.innerHTML=''};
const endJump=()=>{jumpCtx=null;hidePill();app.querySelectorAll('.landed').forEach(e=>e.classList.remove('landed'));if(cur){store.set(K.last,cur.id);onScroll()}};
const showPill=()=>{if(!jumpCtx)return;const c=jumpCtx;
  pill.innerHTML=`${c.src?`<button data-pill="back">← ${esc(c.src)}</button>`:''}${c.prev?`<button data-pill="mine">My reading place</button>`:''}<button data-pill="stay" aria-label="Stay here and keep reading">Keep reading here ✓</button>`;
  pill.classList.add('on')};
pill.addEventListener('click',e=>{const b=e.target.closest('[data-pill]');if(!b||!jumpCtx)return;const c=jumpCtx;
  if(b.dataset.pill==='back'){goBack();return}
  if(b.dataset.pill==='stay'){endJump();say('Your reading place is now here');return}
  if(b.dataset.pill==='mine'){jumpCtx=null;hidePill();app.querySelectorAll('.landed').forEach(e=>e.classList.remove('landed'));
    if(c.prev.issue===cur.id){restoreReading(cur.id)}else{location.hash='issue-'+c.prev.issue}}});
const findTarget=t=>/^v\d+$/.test(t)?app.querySelector('#'+t):/^a\d+-\d+$/.test(t)?app.querySelector(`[data-b="${CSS.escape(t)}"]`):$(t);
const jump=(t,mark)=>{if(cur&&isSV(cur)){const n=/^v\d+$/.test(t)?+t.slice(1):/^a\d+-\d+$/.test(t)?vatForBlock(t):null;if(n){showVat(n);if(/^v\d+$/.test(t)){return}}}
  const el=findTarget(t);if(!el)return;
  if(/^a\d+-\d+$/.test(t)){toEl(el);scrollBy(0,-Math.round(innerHeight*0.18));if(mark){app.querySelectorAll('.landed').forEach(e=>e.classList.remove('landed'));el.classList.add('landed')}}
  else{toEl(el);if(t.startsWith('pg-'))scrollBy(0,-110);if(/^v\d+$/.test(t))scrollBy(0,-70)}onScroll()};
const route=async()=>{
  flushPos();if(Date.now()-(say.at||0)>500){clearTimeout(say.t);toast.style.display='none'}
  hideAct();closeSheet();stopSpeak();
  if(curHash!==null){if(twoOn())delete scrollMem[curHash];else scrollMem[curHash]=scrollY}
  const h=location.hash.slice(1);
  const isBack=stack.length>1&&stack[stack.length-2]===h;
  const from=stack[stack.length-1];
  if(isBack)stack.pop();else if(from!==h)stack.push(h);
  curHash=h;saveNav();
  const restore=()=>{if(isBack&&scrollMem[h]!=null)scrollTo(0,scrollMem[h]);else scrollTo(0,0)};
  if(jumpCtx&&!(h.startsWith('issue-'+(cur&&cur.id)))){jumpCtx=null;hidePill()}
  try{
    if(h==='highlights'){await hlView();return restore()}
    if(h==='liked'){await likedView();return restore()}
    if(h==='favs'){location.replace('#liked');return}
    if(h==='recent'){recentView();return restore()}
    if(h==='readers'){await readersView();return restore()}
    if(h==='manage'||h.startsWith('manage/')){await manageView(h);return restore()}
    if(h==='upload'){location.hash='manage/upload';return}
    if(h==='search'){await searchView();return restore()}
    if(h==='prasang'){await prasangView();return restore()}
    if(h==='help'){helpView();return restore()}
    if(h==='sv'){await svView();await lastMarks(h);return restore()}
    if(h==='sv-index'||h.startsWith('sv-index/')){await svIndexView(h.split('/')[1]);return restore()}
    if(h==='patrika'){await libraryView('patrika');await lastMarks(h);return restore()}
    if(h==='faxes'){await faxesView();return restore()}
    if(h==='paravani'){await paravaniView();await lastMarks(h);return restore()}
    if(h==='jaga'){await jagaView();await lastMarks(h);return restore()}
    if(h==='purva'){await purvaView();await lastMarks(h);return restore()}
    if(h==='sarva'){await sarvaView();await lastMarks(h);return restore()}
    if(h==='sevan'){await sevanView();await lastMarks(h);return restore()}
    if(h==='akshar'||h==='students'){await paravaniView(h);await lastMarks(h);return restore()}
    if(h==='granths'){await granthsView();await lastMarks(h);return restore()}
    if(h==='pardarshi'){await pardarshiView();await lastMarks(h);return restore()}
    if(/^pardarshi-\d\d$/.test(h)){await ppFolderView('pp-'+h.slice(10));return restore()}
    if(h.startsWith('pvs-')){await pvSubView(h.slice(4));return restore()}
    if(h.startsWith('pvd-')){await pvDocView(h.slice(4));return restore()}
    if(h.startsWith('fax-')){await faxView(h.slice(4));return scrollTo(0,0)}
    if(h==='sync'){await syncView();return restore()}
    if(h==='stats'){await statsView();return restore()}
    const m=h.match(/^issue-(\d{4}-\d{2}|sv-\d{2}|bk-[a-z0-9]+(?:-[a-z0-9]+)*)(?:--(.+))?$/);
    if(m){
      const id=m[1],t=m[2];const block=t&&/^a\d+-\d+$/.test(t);
      if(block){ // came from a list: mark the spot, keep the reader's own place
        const prevPos=store.get(K.pos,{})[store.get(K.last,'')];const prevIssue=store.get(K.last,null);
        jumpCtx={src:SRC[from]||(from&&from.startsWith('issue-')?null:'Home'),prev:prevIssue&&prevPos?{issue:prevIssue}:null};
        if(jumpCtx.prev&&prevIssue===id){const p=prevPos;if(p&&p.b===t)jumpCtx.prev=null}
      }
      if(!(cur&&cur.id===id&&app.querySelector('[data-b]')))await issueView(id,{jump:!!block});
      await (document.fonts&&document.fonts.ready||Promise.resolve());
      if(t){jump(t,block);history.replaceState(null,'','#issue-'+id);stack[stack.length-1]='issue-'+id;curHash='issue-'+id;saveNav()}
      else if(isBack&&scrollMem[h]!=null&&!isSV(id)&&!twoOn()){scrollTo(0,scrollMem[h]);onScroll()}
      else await restoreReading(id);
      return;
    }
    if(h==='library'||!h){
      const last=store.get(K.last,null);
      
      await libraryView();return restore();
    }
    await libraryView();restore();
  }catch(e){console.error(e);const em=String(e&&(e.code||e.message)||e);
    if(GATED&&navigator.onLine!==false){const adm=isAdmin();const why=/missing/.test(em)?(adm?'The content has not been uploaded yet.':'The content is not available yet. Please try again later.'):/permission/.test(em)?'Your account does not have access to this content.':'This page could not open ('+esc(em)+').';
      app.innerHTML=bar('HP Aachaman')+`<div class="wrap"><p class="empty">${why}</p>${adm?'<p><a class="ib pri" style="display:inline-flex;padding:0 16px;text-decoration:none" href="#upload">Upload content</a> <a class="ib" style="display:inline-flex;padding:0 16px;text-decoration:none" href="#readers">Readers</a></p>':''}<p><a href="#sync">Account and sign out</a></p></div>`;return}
    app.innerHTML=bar('HP Aachaman')+`<div class="wrap"><p class="empty">${navigator.onLine===false?"You're offline, and this page hasn't been saved on this phone yet. Connect to the internet and try again.":'This page could not open. Check your internet and try again.'}</p></div>`}
};
addEventListener('online',()=>{if(!cur&&(curHash==='library'||!curHash))libraryView()});
addEventListener('offline',()=>{if(!cur&&(curHash==='library'||!curHash))libraryView()});

/* ---------- the last place read in each chapter, shown on its row in the section pages and in the list beside the text ---------- */
/* pv.pos holds the place (block id, %, time) and syncs. pv.where is only this device's cache of its label: {b: block, k: 'Vat 12', n: 432} */
const placeIn=(is,p)=>{const [aid,i]=String(p.b).split('-');const ai=is.articles.findIndex(a=>a.id===aid),a=is.articles[ai];if(!a)return null;
  if(isSV(is)){const B=a.blocks,V=B.filter(b=>b.n);let v=null;
    for(let k=+i,h=!B[k]||B[k].n?0:B[k].k==='h';k>=0;k--){if(B[k]&&B[k].n){v=h?null:B[k];break}if(B[k]&&B[k].k==='h')h=1} // a heading belongs to the vat after it
    if(!v)v=B.slice(+i).find(b=>b.n)||V[0];return v?{b:p.b,k:'Vat '+v.n,n:V.length}:null}
  if(is.articles.length>1)return {b:p.b,k:(isBK(is)?'Part ':'Article ')+(ai+1),n:is.articles.length};
  return {b:p.b,k:'',n:0}};
const whereOf=id=>{const p=store.get(K.pos,{})[id],w=store.get('pv.where',{})[id];return p&&w&&w.b===p.b?w:null};
const wherePut=(is,p)=>{const w=placeIn(is,p);if(w){const all=store.get('pv.where',{});all[is.id]=w;store.set('pv.where',all)}return w};
const readNow=id=>{const p=store.get(K.pos,{})[id];return !!p&&p.pc>=97};
const placeTxt=(id,of)=>{const w=whereOf(id),p=store.get(K.pos,{})[id];return !p?'':readNow(id)?'✓ Read':w&&w.k?(of?'Last read: ':'')+w.k+(of?' of '+w.n:''):(p.pc||0)+'% read'};
const placeFill=root=>{for(const e of root.querySelectorAll('[data-pl]'))e.textContent=placeTxt(e.dataset.pl,e.dataset.of);};
/* draws what is known at once; places read before this device kept labels are looked up in their chapters, then filled in */
const placeFind=async root=>{placeFill(root);const pos=store.get(K.pos,{});const ids=[...new Set([...root.querySelectorAll('[data-pl]')].map(e=>e.dataset.pl))].filter(id=>pos[id]&&!whereOf(id)).sort((a,b)=>(pos[b].t||0)-(pos[a].t||0));
  for(const id of ids){if(!root.isConnected)return;try{wherePut(await loadIssue(id),pos[id]);placeFill(root)}catch(e){}}};
/* what counts as a chapter in each section: a text with places inside it (id), or a folder of texts (items) */
const lastUnits=async s=>{if(s==='sv')return (await loadSV()).prakarans.map(p=>({id:p.id,name:p.name}));
  if(s==='patrika')return (await loadLib()).map(x=>({id:x.id,name:issueName(x)}));
  if(s==='granths')return (await loadGR()).books.map(b=>({id:b.id,name:b.name}));
  if(s==='pardarshi'){const d=await loadPP();return (d.folders||[]).map(f=>({h:'pardarshi-'+f.id.slice(3),name:f.name,items:f.items})).concat(d.folders?[]:d.books.map(b=>({id:b.id,name:b.name})))}
  return (await loadPV()).sections.filter(x=>s==='paravani'?!OWN[x.id]:x.id===s).flatMap(x=>x.subs.map(u=>u.book?{id:u.book,name:u.name}:{h:'pvs-'+x.id+'-'+u.id,name:u.name,items:u.items||[],sec:x.id}))};
const lastMarks=async s=>{const pos=store.get(K.pos,{}),box=app.querySelector('.ihead');if(!box)return;const units=await lastUnits(s);if(!box.isConnected)return;
  const rows=new Map([...app.querySelectorAll('.issues a.row')].map(a=>[a.getAttribute('href').slice(1),a]));
  for(const u of units){let a,h;
    if(u.id){if(!pos[u.id])continue;a=rows.get('issue-'+u.id);h=`<small class="lr" data-pl="${esc(u.id)}" data-of="1"></small>`}
    else{const L=u.items.filter(i=>pos[i.id]);if(!L.length)continue;const it=L.reduce((x,y)=>(pos[y.id].t||0)>(pos[x.id].t||0)?y:x);
      const t=u.sec==='jaga'?'No. '+(u.items.indexOf(it)+1)+' of '+u.items.length:u.sec==='sevan'?'Prasang '+puNo(it):it.title;
      a=rows.get(u.h)||rows.get(u.h+'~'+(itYear(it)||'other'));h=`<small class="lr">${u.items.every(i=>libPct(i.id)>=100)?'✓ Read':'Last read: '+esc(t)}</small>`;
      if(!a&&(a=rows.get('issue-'+it.id))&&u.items.length>1)h='<small class="lr">Last read</small>'} // one flat list: mark the item itself
    if(!a)continue;const tx=a.querySelector('b').parentElement,m=a.querySelector('.mini'),pc=a.querySelector('.pc');if(pc)pc.remove();
    if(m){m.insertAdjacentHTML('beforebegin',h);if(u.id&&!readNow(u.id))m.firstElementChild.style.width=(pos[u.id].pc||0)+'%'}else tx.insertAdjacentHTML('beforeend',h)}
  placeFind(box.parentElement)};

/* ---------- reading position ---------- */
const curVat=()=>{let v=null;for(const p of app.querySelectorAll('p.vat')){if(p.getBoundingClientRect().top<innerHeight*.4)v=p.id.slice(1);else break}return v};
let posT;
let lastY=0;const onScroll=()=>{
  const T2=twoOn()?twoFix():null;
  {const y=scrollY,b=document.body,fxp=b.classList.contains('faxpg');if(WD.on||!(cur||fxp)||y<(fxp?24:80)||y<lastY-8)b.classList.remove('immerse');else if(y>lastY+8&&!sheet.classList.contains('on'))b.classList.add('immerse');if(Math.abs(y-lastY)>8)lastY=y}
  const p=$('prog');let pc=0;if(p){const d=document.documentElement,max=d.scrollHeight-innerHeight;pc=cur&&isSV(cur)&&svN.length?Math.round((svAt+1)/svN.length*100):T2?(T2.n>1?Math.round(T2.k/(T2.n-1)*100):0):max>0?Math.min(100,Math.round(scrollY/max*100)):0;p.style.width=pc+'%'}
  if(!cur)return;
  const here=artHere();listMark(here);
  const a=here&&cur.articles.find(x=>x.id===here);const bs=$('bs');if(bs)bs.textContent=(isSV(cur)?(svN.length?'Vat '+svN[svAt]+' of '+svN.length+' · ':''):(a?a.title+' · ':'Contents · '))+pc+'% read';
  if(jumpCtx)return; // don't move the reader's own place while visiting a story
  clearTimeout(posT);posFn=()=>{posFn=null;
    const bl=app.querySelectorAll('[data-b]');let pick=T2?twoPick():null;
    if(!T2)for(const el of bl){const r=el.getBoundingClientRect();if(r.bottom>64){pick={b:el.dataset.b,d:Math.round(64-r.top)};break}}
    if(cur&&isSV(cur)){const sec=app.querySelector('section.vatc:not([hidden]) [data-b]');if(sec)pick={b:sec.dataset.b,d:0}}
    if(!pick)return;const all=store.get(K.pos,{});pick.pc=pc;pick.t=Date.now();if(pc>=97&&!(all[cur.id]&&all[cur.id].done))hit('fin_'+cur.id);if(pc>=97||(all[cur.id]&&all[cur.id].done))pick.done=true;all[cur.id]=pick;store.set(K.pos,all);if(!isPP(cur)){wherePut(cur,pick);placeFill(rlist)}
  };posT=setTimeout(()=>posFn&&posFn(),300);
};
let posFn=null;const flushPos=()=>{clearTimeout(posT);if(posFn)try{posFn()}catch(e){}};
addEventListener('pagehide',flushPos);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushPos()});
addEventListener('scroll',onScroll,{passive:true});
/* ---------- selection → action bar ---------- */
let selSegs=null,tapHL=null;
const hideAct=()=>{act.classList.remove('on');selSegs=null;tapHL=null};
const readSel=()=>{
  const s=getSelection();if(!cur||!s||s.isCollapsed||!s.rangeCount)return null;
  const r=s.getRangeAt(0);if(!app.contains(r.commonAncestorContainer))return null;
  return segsOf(r)};
const segsOf=r=>{
  const segs=[];
  for(const el of app.querySelectorAll('[data-b]')){
    if(!r.intersectsNode(el))continue;
    const tc=el.textContent.replace(ZWJ,''),len=tc.length;
    const st=el.contains(r.startContainer)?offsetIn(el,r.startContainer,r.startOffset):0;
    const en=el.contains(r.endContainer)?offsetIn(el,r.endContainer,r.endOffset):len;
    if(en>st)segs.push({b:el.dataset.b,s:st,e:en,t:tc.slice(st,en)});
  }
  return segs.length&&segs.some(x=>x.t.trim())?segs:null;
};
const showAct=html=>{act.innerHTML=html;act.classList.add('on')};
let selT;
document.addEventListener('selectionchange',()=>{clearTimeout(selT);selT=setTimeout(()=>{
  const segs=readSel();
  if(ADJ){if(segs){selSegs=segs;showAct(dotsHTML(ADJ.c)+`<button data-a="adjsave">Save</button><button data-a="adjcancel">Cancel</button>`)}else adjDone(false);return}
  if(segs){selSegs=segs;tapHL=null;showAct(dotsHTML(hlCol)+`<button data-a="hl">✎ Highlight</button><button data-a="share">Share quote</button>`+(fxCan()?`<button data-a="fix">Fix</button>`:''))}
  else if(!tapHL)act.classList.remove('on');
},250)});
act.addEventListener('pointerdown',e=>e.preventDefault()); // keep the selection alive
act.addEventListener('click',e=>{
  const cd=e.target.closest('[data-c]');if(cd){const c=cd.dataset.c;
    if(ADJ){ADJ.c=c;act.querySelectorAll('.cdot').forEach(d=>{d.classList.toggle('on',d.dataset.c===c);d.setAttribute('aria-pressed',d.dataset.c===c)});return}
    if(tapHL){const h=HL.find(x=>x.id===tapHL);if(h){const grp=hlGroup(h);const now=Date.now();grp.forEach(x=>{x.c=c;x.u=now});saveHL();grp.forEach(x=>{unpaint(x.id);const el=app.querySelector(`[data-b="${CSS.escape(x.b)}"]`);if(el)wrapRange(el,x.s,x.e,x.id,x)})}}
    setCol(c);return}
  const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='adjsave'||a==='adjcancel'){adjDone(a==='adjsave');return}
  if(tapHL){const h=HL.find(x=>x.id===tapHL);hideAct();if(!h)return;
    const grp=hlGroup(h);
    if(a==='rm'){removeHL(grp);say(h.k==='u'?'Underline removed':'Highlight removed')}
    if(a==='adj'){adjustHL(grp);return}
    if(a==='tag')tagSheet(grp,null,true);
    if(a==='share')shareQuote(grp.map(x=>x.t).join('\n'),{by:(cur&&cur.id===h.issue)?guBy(artOf(h.b),h.b):isPR(h.issue)?'પ. પૂ. હરિપ્રસાદ સ્વામી મહારાજ':'',title:h.title,name:(cur&&cur.id===h.issue)?spokenOf(artOf(h.b),cur,h.b):isPR(h.issue)?PRQ(h.issue):issueName(h.issue),...(isSV(h.issue)?{title:''}:{})},h.issue);
    return}
  const segs=selSegs;if(!segs)return;hideAct();getSelection().removeAllRanges();
  if(a==='fix'){fxOpen(cur.id,segs[0].b);return}
  if(a==='hl'){const g=addHL(segs);tagSheet(g,null,!!g.old,!g.old)}
  if(a==='share')shareQuote(segs.map(g=>g.t.trim()).filter(Boolean).join('\n'),{by:guBy(artOf(segs[0].b),segs[0].b),title:artOf(segs[0].b)?.title,name:spokenOf(artOf(segs[0].b),cur,segs[0].b),title:isSV(cur)?'':artOf(segs[0].b)?.title},cur.id);
});
const artOf=b=>cur&&cur.articles.find(a=>a.id===b.split('-')[0]);
const addHL=(segs,o={})=>{const ts=Date.now();segs=segs.filter(g=>g.t.trim()).map(g=>{const s=g.s+g.t.length-g.t.trimStart().length,t=g.t.trim();return{...g,s,e:s+t.length,t}});
  /* already highlighted: use that one again (in the colour chosen now) instead of saving a second copy */
  const key=(o.k||'')+'|'+segs.map(g=>g.b+':'+g.s+':'+g.t).join('|'),was=HL.find(h=>h.issue===cur.id&&hlKey(hlGroup(h))===key);
  if(was){const grp=hlGroup(was);for(const h of grp){h.c=o.c||hlCol;h.u=ts;if(o.tags)h.tags=[...new Set([...(h.tags||[]),...o.tags])];unpaint(h.id);const el=app.querySelector(`[data-b="${CSS.escape(h.b)}"]`);if(el)wrapRange(el,h.s,h.e,h.id,h)}saveHL();grp.old=true;return grp}
  const made=segs.map((g,i)=>({id:ts.toString(36)+i,issue:cur.id,name:issueName(cur),title:artOf(g.b)?.title||'',b:g.b,s:g.s,e:g.e,t:g.t.trim(),tags:[...(o.tags||[])],ts,c:o.c||hlCol,...(o.k?{k:o.k}:{})}));
  HL.push(...made);saveHL();for(const h of made){const el=app.querySelector(`[data-b="${CSS.escape(h.b)}"]`);if(el)wrapRange(el,h.s,h.e,h.id,h)}return made};
const removeHL=grp=>{const ids=new Set(grp.map(x=>x.id));const dl=store.get('pv.hldel',{});ids.forEach(i=>dl[i]=Date.now());store.set('pv.hldel',dl);HL=HL.filter(x=>!ids.has(x.id));saveHL();ids.forEach(unpaint)};
const unpaint=id=>app.querySelectorAll(`mark.hl[data-h="${CSS.escape(id)}"]`).forEach(m=>{const p=m.parentNode;while(m.firstChild)p.insertBefore(m.firstChild,m);p.removeChild(m);p.normalize()});
app.addEventListener('click',e=>{
  const m=e.target.closest('mark.hl');if(!m||!getSelection().isCollapsed)return;
  tapHL=m.dataset.h;const h=HL.find(x=>x.id===tapHL);
  showAct(dotsHTML(h&&h.c||'')+`<button data-a="tag">Topics${h&&h.tags.length?' ('+h.tags.length+')':''}</button><button data-a="adj">Adjust</button><button data-a="share">Share quote</button><button data-a="rm">Remove</button>`);
});
document.addEventListener('click',e=>{if(tapHL&&!e.target.closest('mark.hl,#act'))hideAct()});

/* ---------- colours + pen mode: draw a line under words (finger in pen mode, Apple Pencil any time, mouse in pen mode) ---------- */
const HLC=[['#8a1538','Maroon'],['#1f5fbf','Blue'],['#2e8b57','Green'],['#e07b00','Orange'],['#7b3fa0','Purple']];
let hlCol=store.get('pv.col',HLC[0][0]);
const dotsHTML=sel=>`<span class="cdots">${HLC.map(([c,l])=>`<button class="cdot${c===sel?' on':''}" style="--c:${c}" data-c="${c}" aria-label="${l}" aria-pressed="${c===sel}"></button>`).join('')}</span>`;
const setCol=c=>{hlCol=c;store.set('pv.col',c);document.querySelectorAll('#act .cdot,#ptray .cdot').forEach(d=>{d.classList.toggle('on',d.dataset.c===c);d.setAttribute('aria-pressed',d.dataset.c===c)})};
let pen=false,stk=null,pan=null,sty=null;
const ptray=document.createElement('div');ptray.className='ptray';ptray.id='ptray';ptray.setAttribute('role','toolbar');ptray.setAttribute('aria-label','Underline');document.body.appendChild(ptray);
const ink=document.createElement('canvas');ink.className='ink';document.body.appendChild(ink);
const penSet=v=>{pen=!!v;document.body.classList.toggle('pen',pen);document.querySelectorAll('[data-do="pen"]').forEach(b=>{b.classList.toggle('on',pen);b.setAttribute('aria-pressed',pen)});
  if(pen){hideAct();ptray.innerHTML=dotsHTML(hlCol)+`<button data-pdone="1">Done</button><small>${matchMedia('(pointer:coarse)').matches?'Draw a line under the words. Scroll with two fingers.':'Draw a line under the words with the mouse.'}</small>`}
  ptray.classList.toggle('on',pen)};
ptray.addEventListener('pointerdown',e=>e.preventDefault());
ptray.addEventListener('click',e=>{const d=e.target.closest('[data-c]');if(d){setCol(d.dataset.c);return}if(e.target.closest('[data-pdone]'))penSet(false)});
document.addEventListener('click',e=>{if(e.target.closest('[data-do="pen"]')){penSet(!pen)}});
const inkBegin=(x,y)=>{const d=devicePixelRatio||1;ink.width=innerWidth*d;ink.height=innerHeight*d;ink.style.transition='none';ink.style.opacity=1;const g=ink.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,innerWidth,innerHeight);stk=[[x,y]]};
let inkRaf=0;
const inkPaint=()=>{inkRaf=0;if(!stk)return;const g=ink.getContext('2d');g.clearRect(0,0,innerWidth,innerHeight);g.strokeStyle=hlCol;g.lineCap='round';
  g.globalAlpha=.25;g.lineWidth=4;g.beginPath();stk.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();
  const a=stk[0],b=stk[stk.length-1];if(Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1])<12)return;const r=snapR(a,b);if(!r)return;g.globalAlpha=1;g.lineWidth=3;
  for(const q of r.getClientRects()){if(q.width<2)continue;g.beginPath();g.moveTo(q.left,q.bottom-1);g.lineTo(q.right,q.bottom-1);g.stroke()}};
const inkMove=(x,y)=>{if(!stk)return;stk.push([x,y]);if(!inkRaf)inkRaf=requestAnimationFrame(inkPaint)};
const snapR=(p0,p1)=>{const a=probe(...p0),b=probe(...p1);if(!a||!b)return null;
  const r=document.createRange();r.setStart(a.n,a.o);if(r.comparePoint(b.n,b.o)<0){r.setStart(b.n,b.o);r.setEnd(a.n,a.o)}else r.setEnd(b.n,b.o);
  const ws=/[\s,.;:!?।"'“”‘’()\-–—]/;const sn=r.startContainer,en=r.endContainer;let so=r.startOffset,eo=r.endOffset;
  while(so>0&&!ws.test(sn.data[so-1]))so--;while(eo<en.data.length&&!ws.test(en.data[eo]))eo++;r.setStart(sn,so);r.setEnd(en,eo);return r};
/* Adjust: turn a highlight/underline back into a normal selection with handles; Save writes it again */
let ADJ=null;
const posAt=(el,off)=>{const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n,pos=0,last=null;while(n=w.nextNode()){last=n;const L=LL(n.data);if(pos+L>=off)return[n,PH(n.data,off-pos)];pos+=L}return last?[last,last.data.length]:[el,0]};
const adjustHL=grp=>{grp=[...grp].sort((a,b)=>a.b.localeCompare(b.b,undefined,{numeric:true})||a.s-b.s);const f=grp[0],l=grp[grp.length-1];
  const ef=app.querySelector(`[data-b="${CSS.escape(f.b)}"]`),el=app.querySelector(`[data-b="${CSS.escape(l.b)}"]`);if(!ef||!el)return;
  grp.forEach(x=>unpaint(x.id));ADJ={old:grp,c:f.c||hlCol,k:f.k,tags:[...new Set(grp.flatMap(x=>x.tags||[]))],pen};if(pen)penSet(false);hideAct();
  const r=document.createRange();r.setStart(...posAt(ef,f.s));r.setEnd(...posAt(el,l.e));const g=getSelection();g.removeAllRanges();g.addRange(r);say('Drag the handles, then tap Save')};
const adjDone=save=>{const A=ADJ;if(!A)return;ADJ=null;const segs=save&&selSegs;hideAct();
  if(segs){removeHL(A.old);addHL(segs,{c:A.c,k:A.k,tags:A.tags});say('Saved')}
  else for(const x of A.old){const e=app.querySelector(`[data-b="${CSS.escape(x.b)}"]`);if(e)wrapRange(e,x.s,x.e,x.id,x)}
  getSelection().removeAllRanges();if(A.pen)penSet(true)};
const inkFade=()=>{ink.style.transition='';ink.style.opacity=0};
const caretAt=(x,y)=>{if(document.caretPositionFromPoint){const p=document.caretPositionFromPoint(x,y);return p&&{n:p.offsetNode,o:p.offset}}const r=document.caretRangeFromPoint&&document.caretRangeFromPoint(x,y);return r&&{n:r.startContainer,o:r.startOffset}};
const probe=(x,y)=>{const fs=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fs'))||17;for(const k of [.5,.9,.2,1.3]){const c=caretAt(x,y-k*fs);if(c&&c.n&&c.n.nodeType===3&&app.contains(c.n)&&c.n.parentElement.closest('[data-b]'))return c}return null};
const inkEnd=tgt=>{const s=stk;stk=null;inkFade();if(!s||!cur)return;
  const xs=s.map(p=>p[0]);if(Math.max(...xs)-Math.min(...xs)<20){const m=tgt&&tgt.closest&&tgt.closest('mark.hl');if(m)m.click();return}
  const r=snapR(s[0],s[s.length-1]);if(!r)return;
  const segs=segsOf(r);if(segs){const g=addHL(segs,{k:'u'});tagSheet(g,null,!!g.old,!g.old)}};
const penTarget=t=>t&&t.closest&&t.closest('[data-b]')&&!t.closest('a,button,[data-gw],[data-gx],input,textarea');
app.addEventListener('touchstart',e=>{const t=e.touches;if(!cur)return;
  if(pen&&t.length===2){e.preventDefault();if(stk){stk=null;inkFade()}pan=(t[0].clientY+t[1].clientY)/2;return}
  if(t.length!==1||!penTarget(e.target))return;
  if(pen){e.preventDefault();hideAct();inkBegin(t[0].clientX,t[0].clientY);return}
  if(t[0].touchType==='stylus')sty={x:t[0].clientX,y:t[0].clientY}},{passive:false});
app.addEventListener('touchmove',e=>{const t=e.touches;
  if(pan!=null&&t.length===2){e.preventDefault();const m=(t[0].clientY+t[1].clientY)/2;scrollBy(0,pan-m);pan=m;return}
  if(sty&&t.length===1){const dx=Math.abs(t[0].clientX-sty.x),dy=Math.abs(t[0].clientY-sty.y);if(dx+dy<6)return;
    if(dx>dy&&e.cancelable){e.preventDefault();hideAct();getSelection().removeAllRanges();inkBegin(sty.x,sty.y);inkMove(t[0].clientX,t[0].clientY)}sty=null;return}
  if(stk){e.preventDefault();inkMove(t[0].clientX,t[0].clientY)}},{passive:false});
app.addEventListener('touchend',e=>{if(e.touches.length)return;pan=null;sty=null;if(stk)inkEnd(e.target)});
app.addEventListener('touchcancel',()=>{pan=null;sty=null;stk=null;inkFade()});
app.addEventListener('pointerdown',e=>{if(!pen||e.pointerType!=='mouse'||!penTarget(e.target))return;e.preventDefault();hideAct();inkBegin(e.clientX,e.clientY)});
addEventListener('pointermove',e=>{if(stk&&e.pointerType==='mouse')inkMove(e.clientX,e.clientY)});
addEventListener('pointerup',e=>{if(stk&&e.pointerType==='mouse')inkEnd(null)});

/* ---------- Gujarati typing ---------- */
/* English letters to Gujarati, offline. Words come from guwords.txt: the app's own words, most used first. */
const guType=(()=>{
  const C={'ક':'k','ખ':'kh','ગ':'g','ઘ':'gh','ઙ':'n','ચ':'ch','છ':'chh','જ':'j','ઝ':'z','ઞ':'n','ટ':'t','ઠ':'th','ડ':'d','ઢ':'dh','ણ':'n','ત':'t','થ':'th','દ':'d','ધ':'dh','ન':'n','પ':'p','ફ':'f','બ':'b','ભ':'bh','મ':'m','ય':'y','ર':'r','લ':'l','ળ':'l','વ':'v','શ':'sh','ષ':'sh','સ':'s','હ':'h'};
  const V={'અ':'a','આ':'aa','ઇ':'i','ઈ':'ee','ઉ':'u','ઊ':'oo','ઋ':'ru','એ':'e','ઐ':'ai','ઓ':'o','ઔ':'au','ઍ':'e','ઑ':'o'};
  const M={'ા':'aa','િ':'i','ી':'ee','ુ':'u','ૂ':'oo','ૃ':'r~','ે':'e','ૈ':'ai','ો':'o','ૌ':'au','ૅ':'e','ૉ':'o'};
  // how a Gujarati word sounds in English letters (the final silent "a" is left out)
  const roman=w=>{let o='';w=w.replace(/જ્ઞ/g,'ગ્ન');
    for(let i=0;i<w.length;i++){const c=w[i],n=w[i+1];
      if(C[c]){o+=C[c];if(n==='્')i++;else if(!M[n]&&i<w.length-1)o+='a'}
      else if(M[c])o+=M[c];else if(V[c])o+=V[c];else if(c==='ં'||c==='ઁ')o+=/[પફબભમ]/.test(n||'')?'m':'n'}
    return o};
  // one spelling for the many ways people write the same sound
  const norm=s=>s.toLowerCase().replace(/[^a-z~]/g,'').replace(/x/g,'ksh').replace(/w/g,'v').replace(/ph/g,'f').replace(/jh/g,'z').replace(/q/g,'k')
    .replace(/(?:j|d)n(?=y?a)|gny|gy(?=aa?n)/g,'gn').replace(/c(?!h)/g,'k').replace(/chh/g,'C').replace(/ch/g,'c').replace(/ii/g,'ee').replace(/uu/g,'oo').replace(/m(?=[pbf])/g,'n').replace(/([^aeo])\1+/g,'$1');
  // consonants only, near sounds joined: finds candidates fast, dist() then orders them
  const key=s=>s.replace(/C/g,'c').replace(/z/g,'j').replace(/f/g,'p').replace(/([bcdgjklprst])h/g,'$1').replace(/(?!^)y/g,'').replace(/[aeiou~]+/g,'').replace(/(.)\1+/g,'$1');
  const vow=s=>s.replace(/aa/g,'A').replace(/ee/g,'I').replace(/oo/g,'U').replace(/ai/g,'E').replace(/au/g,'O');
  const VS='aAiIuUeEoO',near={aA:.18,iI:.08,uU:.08,eE:.3,oO:.3,yi:.2,yI:.2,eI:.35,ei:.5,oU:.35,sh:.3,jz:.15,cC:.2,pf:.4,'~u':.1,'~i':.1,'~a':.15};
  const sub=(a,b)=>a===b?0:near[a+b]??near[b+a]??(VS.includes(a)&&VS.includes(b)?.8:1);
  const gap=c=>c==='a'?.22:c==='~'?.25:c==='h'?.35:c==='y'?.4:VS.includes(c)?.7:1;
  const dist=(a,b)=>{let p=[0];for(let j=0;j<b.length;j++)p[j+1]=p[j]+gap(b[j]);
    for(const x of a){const q=[p[0]+gap(x)];for(let j=0;j<b.length;j++)q[j+1]=Math.min(p[j]+sub(x,b[j]),p[j+1]+gap(x),q[j]+gap(b[j]));p=q}return p[b.length]};
  let W=[],K=new Map(),keys=[];
  const load=txt=>{W=txt.trim().split(/\s+/).map((w,r)=>{const n=norm(roman(w));return {w,r,n:vow(n),k:key(n)}});K=new Map();
    for(const x of W){const l=K.get(x.k);l?l.push(x):K.set(x.k,[x])}keys=[...K.keys()].sort()};
  // letter by letter, for words the list does not have
  const T=[['ksh','ક્ષ'],['chh','છ'],['gn','જ્ઞ'],['kh','ખ'],['gh','ઘ'],['ch','ચ'],['jh','ઝ'],['th','થ'],['dh','ધ'],['ph','ફ'],['bh','ભ'],['sh','શ'],['k','ક'],['g','ગ'],['c','ક'],['j','જ'],['z','ઝ'],['t','ત'],['d','દ'],['n','ન'],['p','પ'],['f','ફ'],['b','બ'],['m','મ'],['y','ય'],['r','ર'],['l','લ'],['v','વ'],['w','વ'],['s','સ'],['h','હ'],['x','ક્ષ'],['q','ક']];
  const VT=[['aa','આ','ા'],['ai','ઐ','ૈ'],['au','ઔ','ૌ'],['ee','ઈ','ી'],['ii','ઈ','ી'],['oo','ઊ','ૂ'],['uu','ઊ','ૂ'],['a','અ',''],['i','ઇ','િ'],['u','ઉ','ુ'],['e','એ','ે'],['o','ઓ','ો']];
  const spell=s=>{s=s.toLowerCase().replace(/[^a-z]/g,'');let o='',i=0,open=false;
    while(i<s.length){if(open&&i&&s.slice(i)==='ai'){o+='ાઈ';break}
      const v=VT.find(x=>s.startsWith(x[0],i));
      if(v){i+=v[0].length;const end=i===s.length;o+=open?(v[0]==='a'&&end?'ા':v[0]==='i'&&end?'ી':v[2]):v[1];open=false;continue}
      if(open)o+='્';
      if(s[i]==='n'&&/^[kgcjtdsz]/.test(s.slice(i+1))&&!open&&o){o+='ં';i++;continue}
      if(s[i]==='m'&&/^[pbf]/.test(s.slice(i+1))&&!open&&o){o+='ં';i++;continue}
      const c=T.find(x=>s.startsWith(x[0],i));if(!c){i++;continue}o+=c[1];i+=c[0].length;open=true}
    return o};
  // best Gujarati words for one English-letter word, best first
  const suggest=(s,max=4)=>{const n=norm(s);if(!n)return [];const q=vow(n),k=key(n),out=[];
    const add=(x,pre)=>{let d,v0=VS.includes(q[0])!==VS.includes(x.n[0])?1:0;if(pre){d=9;for(let e=Math.max(1,q.length-2);e<=Math.min(x.n.length,q.length+3);e++)d=Math.min(d,dist(q,x.n.slice(0,e)));d+=.55+.05*Math.max(0,x.n.length-q.length)}else d=dist(q,x.n);d+=v0;
      const lim=pre?1.5:.6+q.length*.16;if(d<=lim)out.push([d+.2*Math.log10(x.r+10),x.w,d])};
    for(const x of K.get(k)||[])add(x,0);
    if(q.length>=3&&k){let a=0,b=keys.length;while(a<b){const m=a+b>>1;keys[m]<k?a=m+1:b=m}
      for(;a<keys.length&&keys[a].startsWith(k);a++)if(keys[a]!==k)for(const x of K.get(keys[a]))add(x,1)}
    out.sort((x,y)=>x[0]-y[0]);const all=new Set(out.map(x=>x[1])),END=/(ે|ની|નો|ના|નું|નાં|ને|માં|થી|નુ|મા)$/;
    const r=[...all].filter((w,i)=>!i||!END.test(w)||!all.has(w.replace(END,''))).slice(0,max); // no case endings beside their own word
    const sp=spell(s);if(sp&&!r.includes(sp)){if(!out.length||out[0][2]>.7)r.unshift(sp);else if(r.length<max)r.push(sp)} // nothing close in the list: as spelled comes first
    return r.slice(0,max)};
  return {load,suggest,spell,roman}})();
let guReady=null;const guLoad=()=>guReady||(guReady=fetch('guwords.txt').then(r=>{if(!r.ok)throw 0;return r.text()}).then(t=>{guType.load(t);return true}).catch(()=>{guReady=null;return false}));
const GUBOX=`<div id="gsg" class="gsg" aria-label="Gujarati suggestions"></div>`,GUBTN=`<button type="button" id="glang" class="glang"></button>`;
/* Adds English-letters-to-Gujarati typing to a text box. pool = topics already in use (they are offered first). Returns settle(): turns what is left into Gujarati. */
const guField=(tn,sg,btn,pool)=>{let on=store.get('pv.gutype',true),ready=false;const kept=new Set();
  const word=()=>{const c=tn.selectionStart??tn.value.length,m=tn.value.slice(0,c).match(/[A-Za-z]+$/);return m?{w:m[0],a:c-m[0].length,b:c}:null};
  const list=w=>{const own=pool.filter(t=>t.toLowerCase()===w.toLowerCase()),all=guType.suggest(w,8);return [...new Set([...own,...all.filter(x=>pool.includes(x)),...all])].slice(0,3)};
  const isOwn=v=>pool.some(t=>t.toLowerCase()===v.trim().toLowerCase()); // an English topic already in use stays English
  const draw=()=>{const x=on&&ready&&word();sg.innerHTML=x&&!kept.has(x.w)&&!isOwn(tn.value)?list(x.w).map((s,i)=>`<button type="button" data-s="${esc(s)}"${i?'':' class="first"'}>${esc(s)}</button>`).join('')+`<button type="button" class="en" data-s="${esc(x.w)}">Keep “${esc(x.w)}”</button>`:''};
  const put=(x,s,sp)=>{const v=tn.value;tn.value=v.slice(0,x.a)+s+sp+v.slice(x.b);const p=x.a+s.length+sp.length;tn.setSelectionRange(p,p)};
  const lab=()=>{btn.textContent=on?'ગુ':'ABC';btn.setAttribute('aria-label','Gujarati typing');btn.setAttribute('aria-pressed',on);tn.placeholder=on?'New topic, e.g. suhradbhav':'New topic, e.g. સુહૃદભાવ'};
  tn.addEventListener('input',e=>{const c=tn.selectionStart,m=on&&ready&&!/^delete/.test(e.inputType||'')&&tn.value.slice(0,c).match(/([A-Za-z]+) $/);
    if(m&&!kept.has(m[1])&&!pool.some(t=>t.toLowerCase().startsWith(tn.value.toLowerCase()))){const s=list(m[1])[0];if(s)put({a:c-m[0].length,b:c},s,' ')}draw()});
  sg.addEventListener('pointerdown',e=>e.preventDefault()); // keeps the keyboard open
  sg.addEventListener('mousedown',e=>e.preventDefault());
  sg.addEventListener('click',e=>{const b=e.target.closest('[data-s]'),x=word();if(!b||!x)return;if(b.classList.contains('en')||/^[A-Za-z]+$/.test(b.dataset.s))kept.add(b.dataset.s);put(x,b.dataset.s,tn.value[x.b]===' '?'':' ');draw()});
  btn.addEventListener('click',()=>{on=!on;store.set('pv.gutype',on);lab();draw();tn.focus()});
  lab();guLoad().then(r=>{ready=r;if(tn.isConnected)draw()});
  return ()=>{const v=tn.value.trim().replace(/\s+/g,' ');tn.value='';sg.innerHTML='';
    const own=pool.find(t=>t.toLowerCase()===v.toLowerCase());const r=own||(on&&ready?v.replace(/[A-Za-z]+/g,w=>kept.has(w)?w:list(w)[0]||w):v);kept.clear();return r}};

/* ---------- tag sheet ---------- */
const openSheet=html=>{panel.innerHTML=html;sheet.classList.add('on')};
const closeSheet=()=>{sheet.classList.remove('on');panel.innerHTML=''};
sheet.addEventListener('click',e=>{if(e.target===sheet)closeSheet()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&sheet.classList.contains('on'))closeSheet()});
const tagSheet=(hs,after,editing,fresh)=>{
  let chosen=new Set(hs.flatMap(h=>h.tags||[]));const pool=allTags();
  const chips=()=>[...new Set([...pool,...chosen])].map(t=>`<button data-t="${esc(t)}" style="min-height:40px;padding:0 14px;border-radius:99px;border:1px solid var(--line);cursor:pointer;${chosen.has(t)?'background:var(--mast);color:var(--mastInk);border-color:transparent':'background:var(--card)'}">${esc(t)}</button>`).join('');
  openSheet(`<h3>Topics (tags)</h3><p class="hint">What is this highlight about? You can then find it by topic in “My highlights”.</p>
    <div id="tc" style="display:flex;flex-wrap:wrap;gap:8px;margin:12px 0">${chips()}</div>
    ${GUBOX}<form id="tfm" style="display:flex;gap:8px"><div class="gtbox">${GUBTN}<input id="tn" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="New topic"></div><button class="ib" style="height:46px" type="submit">Add</button></form>
    <div class="btns">${fresh?'<button data-x="undo">↶ Undo</button><button data-x="adj">Adjust</button>':''}<button data-x="skip">${editing?'Cancel':'Later'}</button><button class="pri" data-x="ok">Save</button></div>`);
  const tc=$('tc'),settle=guField($('tn'),$('gsg'),$('glang'),pool);
  tc.addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;const t=b.dataset.t;chosen.has(t)?chosen.delete(t):chosen.add(t);tc.innerHTML=chips()});
  $('tfm').addEventListener('submit',e=>{e.preventDefault();const v=settle();if(!v)return;chosen.add(v);const known=store.get(K.tags,[]);if(!known.includes(v)){known.push(v);store.set(K.tags,known)}pool.includes(v)||pool.push(v);tc.innerHTML=chips()});
  panel.querySelector('.btns').addEventListener('click',e=>{const x=e.target.closest('[data-x]');if(!x)return;
    if(x.dataset.x==='undo'){closeSheet();removeHL(hs);say('Undone');return}
    if(x.dataset.x==='adj'){closeSheet();adjustHL(hs);return}
    const pend=x.dataset.x==='ok'&&settle();if(pend)chosen.add(pend);
    if(x.dataset.x==='ok'){for(const h of hs){const o=HL.find(y=>y.id===h.id);if(o){o.tags=[...chosen];o.u=Date.now()}}saveHL();say(chosen.size?'Topics saved':'Saved')}
    closeSheet();if(after)after()});
};

/* ---------- text size, theme ---------- */

/* device fonts (Apple): offered only where the device has them */
const hasFont=n=>{try{const c=document.createElement('canvas').getContext('2d'),t='કલ્યાણ આપણા પ્રભુ';c.font='40px monospace';const a=c.measureText(t).width;c.font=`40px "${n}", monospace`;return Math.abs(c.measureText(t).width-a)>0.5}catch(e){return false}};
const FONTS=[['std','Standard','"Noto Sans Gujarati"'],['kohinoor','Kohinoor','"Kohinoor Gujarati"','Kohinoor Gujarati'],['gmt','Gujarati MT','"Gujarati MT"','Gujarati MT'],['shrikhand','Shrikhand','"Shrikhand"']];
const fontsHere=()=>FONTS.filter(f=>!f[3]||hasFont(f[3]));
let rfont=store.get('patrika.font','std');if(!fontsHere().some(f=>f[0]===rfont))rfont='std';const applyFont=()=>{FONTS.forEach(([k])=>document.documentElement.classList.toggle('f-'+k,k===rfont&&k!=='std'))};applyFont();
const lookSheet=()=>{
  openSheet(`<h3>Text and colours</h3>
  <p class="hint">Text size</p><div class="btns" style="grid-template-columns:1fr auto 1fr;align-items:center"><button data-fs="-1" aria-label="Smaller text" style="font-size:15px">A−</button><b style="padding:0 10px">${fs}</b><button data-fs="1" aria-label="Larger text" style="font-size:22px">A+</button></div>
  <p class="hint" style="margin-top:16px">Line spacing</p><div class="lsp">${LSP.map(([l,v,g])=>`<button data-lsp="${v}"${lsp===v?' class="on"':''} aria-pressed="${lsp===v}"><span class="ic" style="gap:${g/2}px"><i></i><i></i><i></i></span>${l}</button>`).join('')}</div>
  <p class="hint" style="margin-top:16px">Colour</p><div class="cols">${COLOURS.map(([k,l,a,b])=>`<button data-colour-set="${k}" class="sw${colour===k?' on':''}" aria-pressed="${colour===k}"><i class="dot" style="--a:${a};--b:${b}"></i>${l}</button>`).join('')}</div>
  <p class="hint" style="margin-top:16px">Theme</p><div class="themes">${THEMES.map(([k,l])=>`<button data-theme-set="${k}" class="sw${theme===k?' on':''}" aria-pressed="${theme===k}"><i class="tile tile-${k}">ક</i>${l}</button>`).join('')}</div>
  <p class="hint" style="margin-top:16px">Font</p><div class="fonts">${fontsHere().map(([k,l,f])=>`<button data-font="${k}"${rfont===k?' class="on"':''} aria-pressed="${rfont===k}"><i style='font-family:${f}'>કલ્યાણ</i>${l}</button>`).join('')}</div>
  <div class="btns" style="grid-template-columns:1fr;margin-top:16px"><button data-x="close">Done</button></div>`);
  panel.querySelector('[data-x="close"]').addEventListener('click',closeSheet);
  panel.querySelector('.lsp').addEventListener('click',e=>{const b=e.target.closest('[data-lsp]');if(!b)return;const p=store.get(K.pos,{});setLsp(+b.dataset.lsp);lookSheet();if(cur&&p[cur.id]&&!jumpCtx){const el=app.querySelector(`[data-b="${CSS.escape(p[cur.id].b)}"]`);el&&toEl(el)}});
  panel.querySelector('.fonts').addEventListener('click',e=>{const b=e.target.closest('[data-font]');if(!b)return;rfont=b.dataset.font;store.set('patrika.font',rfont);applyFont();lookSheet();if(twoOn())rePlace()});
};
/* ---------- share a quote as an image ---------- */
const wrapLines=(ctx,text,W)=>{const out=[];for(const para of text.split('\n')){const words=para.split(/\s+/).filter(Boolean);let line=[];
  for(const w of words){if(line.length&&ctx.measureText([...line,w].join(' ')).width>W){out.push({w:line,last:false});line=[w]}else line.push(w)}
  if(line.length)out.push({w:line,last:true});out.push(null)}out.pop();return out};
const quoteImage=async(text,meta)=>{
  /* design C: lighter maroon, faint mandala, gold lotus ornaments, centred text */
  const QF='"Noto Sans Gujarati", sans-serif',GOLD='#e2bf7a';
  let size=text.length>500?38:text.length>220?44:54;
  try{await document.fonts.load(`600 96px "Noto Sans Gujarati"`,text);await document.fonts.load(`600 ${size}px "Noto Sans Gujarati"`,text);await document.fonts.load('700 38px "Noto Serif Gujarati"','પ. પૂ. હરિપ્રસાદ પ્રબોધ સ્વામી મહારાજ');await document.fonts.load('26px "Noto Sans Gujarati"','તા.')}catch(e){}
  const W=1080,P=130,TP=112,c=document.createElement('canvas');let ctx=c.getContext('2d'),lines,LH;
  if(text.length<=260){let ok=0;for(size=96;size>=66;size-=4){ctx.font=`600 ${size}px ${QF}`;lines=wrapLines(ctx,text,W-2*P);LH=Math.round(size*1.5);if(lines.length*LH<=1080-290-390+40){ok=1;break}}if(!ok)for(size=66;size>54;size-=4){ctx.font=`600 ${size}px ${QF}`;lines=wrapLines(ctx,text,W-2*P);LH=Math.round(size*1.5);if(lines.length*LH<=1350-290-390)break}}
  for(;;){ctx.font=`600 ${size}px ${QF}`;lines=wrapLines(ctx,text,W-2*P);LH=Math.round(size*(size>54?1.5:1.65));if(lines.length*LH<4200||size<=28)break;size-=4}
  {ctx.font=`600 ${size}px ${QF}`;const n=lines.filter(Boolean).length;let lo=200,hi=W-2*P;while(hi-lo>6){const mid=(lo+hi)>>1;if(wrapLines(ctx,text,mid).filter(Boolean).length<=n)hi=mid;else lo=mid}lines=wrapLines(ctx,text,hi)}
  let top=290,foot=390,H=Math.max(1080,top+lines.length*LH+foot);
  /* a longer quote gets the WhatsApp status shape (9:16), with the biggest letters that fit; only a very long one grows taller than that */
  const tall=H>1350;if(tall){top=330;foot=470;const room=1920-top-foot;for(size=64;size>=32;size-=2){ctx.font=`600 ${size}px ${QF}`;LH=Math.round(size*1.62);lines=wrapLines(ctx,text,W-2*TP);if(lines.length*LH<=room)break}
    if(size<32){size=32;LH=52;ctx.font=`600 ${size}px ${QF}`;lines=wrapLines(ctx,text,W-2*TP)}
    {const n=lines.filter(Boolean).length;let lo=600,hi=W-2*TP;while(hi-lo>6){const mid=(lo+hi)>>1;if(wrapLines(ctx,text,mid).filter(Boolean).length<=n)hi=mid;else lo=mid}lines=wrapLines(ctx,text,hi)}
    H=Math.max(1920,top+lines.length*LH+foot)}
  c.width=W;c.height=H;ctx=c.getContext('2d');
  const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#a33d57');g.addColorStop(1,'#83283f');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.save();ctx.strokeStyle='rgba(255,255,255,.035)';ctx.lineWidth=1;for(let x=-H;x<W;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+H,H);ctx.stroke()}ctx.restore();
  const mandala=(cx,cy,r)=>{ctx.save();ctx.strokeStyle=GOLD;ctx.globalAlpha=.10;ctx.lineWidth=2.5;
    for(const[rr,n]of[[r,16],[r*.72,12],[r*.46,8]]){for(let k=0;k<n;k++){const a=2*Math.PI*k/n;ctx.beginPath();ctx.ellipse(cx+rr*.55*Math.cos(a),cy+rr*.55*Math.sin(a),rr*.45,rr*.16,a,0,2*Math.PI);ctx.stroke()}ctx.beginPath();ctx.arc(cx,cy,rr*1.02,0,2*Math.PI);ctx.stroke()}ctx.restore()};
  mandala(W/2,top+(tall?H-top-foot:lines.length*LH)/2,Math.min(520,H*.48));
  ctx.save();ctx.strokeStyle=GOLD;ctx.globalAlpha=.55;ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect?ctx.roundRect(36,36,W-72,H-72,28):ctx.rect(36,36,W-72,H-72);ctx.stroke();ctx.restore();
  const lotus=(cx,cy,s)=>{ctx.save();ctx.translate(cx,cy);ctx.scale(s,s);ctx.strokeStyle=GOLD;ctx.fillStyle=GOLD;ctx.lineWidth=2.2;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(-120,0);ctx.lineTo(-34,0);ctx.moveTo(34,0);ctx.lineTo(120,0);ctx.stroke();
    for(const x of[-128,128]){ctx.beginPath();ctx.arc(x,0,3,0,2*Math.PI);ctx.fill()}
    const p=new Path2D('M0 -20C8 -10 8 6 0 14C-8 6 -8 -10 0 -20Z');ctx.globalAlpha=.25;ctx.fill(p);ctx.globalAlpha=1;ctx.stroke(p);
    ctx.stroke(new Path2D('M0 14C-10 8 -22 -2 -26 -12C-14 -10 -6 -2 0 6'));ctx.stroke(new Path2D('M0 14C10 8 22 -2 26 -12C14 -10 6 -2 0 6'));ctx.restore()};
  lotus(W/2,tall?215:170,1.3);
  ctx.fillStyle='#fff8ee';ctx.font=`600 ${size}px ${QF}`;ctx.textAlign='center';
  let y=top+Math.max(0,(H-top-foot-lines.length*LH)/2)+size;for(const ln of lines){if(ln)ctx.fillText(ln.w.join(' '),W/2,y);y+=LH}
  const fy=H-foot+60;lotus(W/2,fy,1);
  if(meta.by){ctx.fillStyle=GOLD;ctx.font='700 48px "Noto Serif Gujarati", "Noto Sans Gujarati", serif';ctx.fillText(meta.by,W/2,fy+100,W-2*P)}
  const sub=[meta.name===PUQ||meta.name===OWN.sevan?'':meta.title,meta.name].filter((x,i,A)=>x&&A.indexOf(x)===i).join(' · ');
  ctx.fillStyle='#f3dcd2';ctx.font='34px "Noto Sans Gujarati", sans-serif';
  wrapLines(ctx,sub,W-200).filter(Boolean).slice(0,2).forEach((ln,i)=>ctx.fillText(ln.w.join(' '),W/2,fy+(meta.by?165:95)+i*48,W-200));
  return new Promise(r=>c.toBlob(r,'image/png'));
};

const shareLink=async(title,hash)=>{const url=location.origin+location.pathname+'#'+hash;
  try{if(navigator.share){await navigator.share({title,text:title,url});return}}catch(err){if(err&&err.name==='AbortError')return}
  try{await navigator.clipboard.writeText(url);say('Link copied. Paste it in WhatsApp.')}catch(err){say(url,8000)}};
const shareQuote=async(text,meta,id)=>{
  if(!text.trim())return;say('Making the image…',1500);getSelection().removeAllRanges();
  if(isBS(id)){let is=null;try{is=await loadIssue(id)}catch(e){}meta={by:'ગુરુહરિ પ્રબોધ સ્વામીજી',title:'',name:bsDate(is)}}
  const blob=await quoteImage(text.trim(),meta||{});if(!blob){say('Could not make the image');return}
  const file=new File([blob],'quote.png',{type:'image/png'});const url=URL.createObjectURL(blob);
  openSheet(`<h3>Share quote</h3><img src="${url}" alt="Quote image"><p class="hint">Tap Share to send it on WhatsApp or save it to Photos. You can also press and hold the picture to save it.</p>
    <div class="btns"><button data-x="close">Close</button><button class="pri" data-x="share">Share</button></div>`);
  panel.querySelector('.btns').addEventListener('click',async e=>{const x=e.target.closest('[data-x]');if(!x)return;
    if(x.dataset.x==='close'){closeSheet();URL.revokeObjectURL(url);return}
    try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file]});return}}catch(err){if(err&&err.name==='AbortError')return}
    const a=document.createElement('a');a.href=url;a.download=file.name;document.body.appendChild(a);a.click();a.remove();say('Image saved to Downloads');
  });
};

/* ---------- new issue check when the app comes back ---------- */
/* Home left open overnight: refresh today's thought (and Gujarati date) with the latest chosen picks */
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible'||!gateOK||!document.querySelector('.tod,#gdate'))return;
  const TD=store.get('pv.tod2',null);if(document.getElementById('gdate'))gdFill();if(!TD||TD.d!==tdKey()||!TD.t)todDay().catch(()=>{});else if(!TD.pk)cmFresh().then(()=>tdChosen()).then(P=>{if(P)todDay()}).catch(()=>{})});
document.addEventListener('visibilitychange',async()=>{if(document.visibilityState!=='visible')return;
  try{const before=(lib||[]).map(x=>x.id).join();const l=await loadLib(true);if(before&&l.map(x=>x.id).join()!==before){const n=l.find(x=>isNew(x.id));if(n){say('New issue: '+issueName(n)+' (see Home)',5000)}if(!cur)libraryView()}}catch(e){}});

/* ---------- read aloud ---------- */
const TTS=window.speechSynthesis;let spk=null; // {els,i,c,chunks,rate,voice,deva,paused}
const voices=()=>{try{return TTS?TTS.getVoices():[]}catch(e){return[]}};
const pickVoice=()=>{const v=voices();const nm=store.get('patrika.voice','');const mine=nm&&v.find(x=>x.name===nm);
  return{gu:(mine&&/^gu/i.test(mine.lang)&&mine)||v.find(x=>/^gu/i.test(x.lang)),hi:(mine&&/^hi/i.test(mine.lang)&&mine)||v.find(x=>/^hi/i.test(x.lang))}};
const voiceSheet=()=>{const v=voices().filter(x=>/^(gu|hi)/i.test(x.lang));const curN=spk&&spk.voice&&spk.voice.name;
  openSheet(`<h3>Choose a voice</h3>${v.length?`<div class="vlist">${v.map((x,k)=>`<button data-v="${k}"${x.name===curN?' class="on"':''}><b>${esc(x.name)}</b><small>${/^gu/i.test(x.lang)?'Gujarati':'Hindi'}</small></button>`).join('')}</div>`:'<p class="hint">No Hindi or Gujarati voices found on this phone.</p>'}
    <p class="hint"><b>More voices:</b> on iPhone, Settings › Accessibility › Spoken Content › Voices › Hindi. On Android, Settings › Text-to-speech. Download one, then reopen the app.</p>
    <div class="btns" style="grid-template-columns:1fr"><button data-x="close">Done</button></div>`);
  panel.querySelector('[data-x]').onclick=closeSheet;
  panel.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{const x=v[+b.dataset.v];store.set('patrika.voice',x.name);closeSheet();
    if(spk){spk.voice=x;spk.deva=/^hi/i.test(x.lang);spk.token=Date.now();try{TTS.cancel()}catch(e){}setTimeout(()=>{if(spk&&!spk.paused)speakNext()},80);drawPlayer()}say('Voice: '+x.name)})};
if(TTS)try{TTS.onvoiceschanged=()=>{};TTS.getVoices()}catch(e){}
/* iPhone: ask for 'playback' audio so speech isn't muted by the silent switch where Safari supports it */
const unlockAudio=()=>{try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}try{TTS.resume()}catch(e){}};
let curU=null,watch=0;
const noSound=()=>{stopSpeak();openSheet(`<h3>No sound?</h3><p class="hint">The phone didn't start speaking. On iPhone, turn off <b>Silent mode</b> (the switch on the side, or Settings › Sounds) and turn the volume up, then tap the speaker again.</p><div class="btns" style="grid-template-columns:1fr"><button data-x="close">OK</button></div>`);panel.querySelector('[data-x]').onclick=closeSheet};
const toDeva=t=>t.replace(/[\u0A80-\u0AFF]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x180));
const chunksOf=t=>{const out=[];for(const s of t.split(/(?<=[.!?।…’”])\s+/)){let x=s.trim();while(x.length>220){let k=x.lastIndexOf(' ',220);if(k<60)k=220;out.push(x.slice(0,k));x=x.slice(k).trim()}if(x)out.push(x)}return out};
const player=$('player');
const drawPlayer=()=>{document.body.classList.toggle('playing',!!spk);if(!spk){player.classList.remove('on');player.innerHTML='';return}
  player.innerHTML=`<button data-sp="toggle" aria-label="${spk.paused?'Play':'Pause'}">${spk.paused?'▶':'❚❚'}</button><span class="pl">${spk.paused?'Paused':'Reading'}<small>No sound? Silent mode off</small></span><button data-sp="voice" aria-label="Voice">Voice</button><button data-sp="rate" aria-label="Speed">${spk.rate}×</button><button data-sp="stop" aria-label="Stop">■</button>`;
  player.classList.add('on')};
const mark=()=>{app.querySelectorAll('.speaking').forEach(e=>e.classList.remove('speaking'));const el=spk&&spk.els[spk.i];if(!el)return;{const sc=el.closest('section.vatc');if(sc&&sc.hidden)showVat(+sc.dataset.v,true)}el.classList.add('speaking');
  const r=el.getBoundingClientRect();if(twoOn()){toEl(el);return}if(r.top<70||r.top>innerHeight*0.6)el.scrollIntoView({block:'start',behavior:'smooth'})};
const speakNext=()=>{
  if(!spk||spk.paused)return;
  while(spk.i<spk.els.length&&spk.c>=spk.chunks.length){spk.i++;spk.c=0;spk.chunks=spk.els[spk.i]?chunksOf(spk.els[spk.i].textContent):[];if(spk.chunks.length)mark()}
  if(spk.i>=spk.els.length){stopSpeak();say('Finished reading this issue');return}
  const u=new SpeechSynthesisUtterance(spk.deva?toDeva(spk.chunks[spk.c]):spk.chunks[spk.c]);
  u.lang=spk.deva?'hi-IN':'gu-IN';if(spk.voice)u.voice=spk.voice;u.rate=spk.rate;
  const my=spk.token;curU=u;
  u.onstart=()=>{clearTimeout(watch);spk&&(spk.ok=true)};
  u.onend=()=>{if(!spk||spk.token!==my||spk.paused)return;spk.c++;speakNext()};
  u.onerror=e=>{if(!spk||spk.token!==my||spk.paused)return;if(e.error==='interrupted'||e.error==='canceled')return;if(!spk.ok)return noSound();spk.c++;speakNext()};
  try{TTS.resume()}catch(e){}TTS.speak(u);
  if(!spk.ok){clearTimeout(watch);watch=setTimeout(()=>{if(spk&&!spk.ok&&!spk.paused&&spk.token===my)noSound()},4000)}
};
const stopSpeak=()=>{clearTimeout(watch);if(spk){spk.token=-1;spk=null;try{TTS.cancel()}catch(e){}app.querySelectorAll('.speaking').forEach(e=>e.classList.remove('speaking'))}drawPlayer()};
const startSpeak=(deva,voice)=>{unlockAudio();
  if(!cur)return;const els=[...app.querySelectorAll('[data-b]')];
  let i=els.findIndex(el=>!el.closest('section.vatc[hidden]')&&el.getBoundingClientRect().bottom>80);if(i<0)i=0;
  if(TTS.speaking||TTS.pending){try{TTS.cancel()}catch(e){}}
  spk={els,i,c:0,chunks:chunksOf(els[i].textContent),rate:store.get('patrika.rate',1),voice,deva,paused:false,token:Date.now()};
  mark();drawPlayer();
  if(TTS.speaking||TTS.pending)setTimeout(speakNext,80);else speakNext();
};
const speakClick=async()=>{
  if(!TTS){openSheet(`<h3>Read aloud</h3><p class="hint">This browser can't read text aloud. Try Chrome on Android or Safari on iPhone.</p><div class="btns" style="grid-template-columns:1fr"><button data-x="close">OK</button></div>`);panel.querySelector('[data-x]').onclick=closeSheet;return}
  if(spk){spk.paused=!spk.paused;if(spk.paused){spk.token=-1;try{TTS.cancel()}catch(e){}}else{spk.token=Date.now();speakNext()}drawPlayer();return}
  unlockAudio();
  if(!voices().length){await new Promise(r=>setTimeout(r,500))}
  const v=pickVoice();
  if(v.gu)return startSpeak(false,v.gu);
  const pref=store.get('patrika.ttsmode','');
  if(pref==='hi'&&v.hi)return startSpeak(true,v.hi);
  openSheet(`<h3>No Gujarati voice on this phone</h3>
    <p class="hint"><b>Android:</b> open Settings › Accessibility (or System) › Text-to-speech, choose Speech Services by Google, and install the Gujarati voice. Then try again.</p>
    <p class="hint"><b>iPhone:</b> Apple doesn't offer a Gujarati voice yet. You can still listen with the Hindi voice: Gujarati is read in Hindi letters, so it sounds close but the accent can differ.</p>
    <div class="btns">${v.hi?`<button class="pri" data-x="hi">Use Hindi voice</button>`:''}<button data-x="gu">Try anyway</button><button data-x="close" style="grid-column:1/-1">Cancel</button></div>`);
  panel.querySelector('.btns').addEventListener('click',e=>{const x=e.target.closest('[data-x]');if(!x)return;closeSheet();
    if(x.dataset.x==='hi'){store.set('patrika.ttsmode','hi');startSpeak(true,pickVoice().hi)}
    if(x.dataset.x==='gu')startSpeak(false,null)});
};
player.addEventListener('click',e=>{const b=e.target.closest('[data-sp]');if(!b||!spk)return;const a=b.dataset.sp;
  if(a==='stop')return stopSpeak();
  if(a==='voice')return voiceSheet();
  if(a==='toggle')return speakClick();
  if(a==='rate'){const rs=[0.8,1,1.2,1.4];spk.rate=rs[(rs.indexOf(spk.rate)+1)%rs.length];store.set('patrika.rate',spk.rate);spk.token=Date.now();try{TTS.cancel()}catch(err){}setTimeout(()=>{if(spk&&!spk.paused)speakNext()},60);drawPlayer()}});
addEventListener('pagehide',stopSpeak);

/* ---------- misc clicks ---------- */
document.addEventListener('click',e=>{
  if(e.target.closest('[data-back]')){e.preventDefault();goBack();return}
  const g=e.target.closest('[data-goto]');if(g&&cur){e.preventDefault();closeSheet();if(jumpCtx)endJump();jump(g.dataset.goto,false);return}
  const f=e.target.closest('[data-fs]');if(f){const p=store.get(K.pos,{});setFs(fs+ +f.dataset.fs);if(sheet.classList.contains('on')&&panel.querySelector('.themes'))lookSheet();if(cur&&p[cur.id]&&!jumpCtx){const el=app.querySelector(`[data-b="${CSS.escape(p[cur.id].b)}"]`);el&&toEl(el)}return}
  const td=e.target.closest('[data-tod]');if(td&&todNow){const q=td.closest('.tod')?.querySelector('.todq');shareQuote(todNow.t,{by:todNow.by,title:todNow.title,name:todNow.name},(q?q.getAttribute('href'):'').replace(/^#issue-|--.*$/g,''));return}
  if(e.target.closest('[data-noinstall]')){store.set('patrika.noinstall',true);const c=app.querySelector('.install');c&&c.remove();return}
  if(e.target.closest('#instbtn')&&installEvt){installEvt.prompt();installEvt.userChoice.finally(()=>{installEvt=null;const c=app.querySelector('.install');c&&c.remove()});return}
  const ln=e.target.closest('[data-link]');if(ln&&cur){const a=cur.articles.find(x=>x.id===ln.dataset.link);shareLink([a?a.title:'',isBS(cur)?bsDate(cur):issueName(cur)].filter(Boolean).join(' · '),'issue-'+cur.id+'--'+ln.dataset.link);return}
  if(e.target.closest('[data-do="speak"]')){speakClick();return}
  const lk=e.target.closest('[data-do="look"]');if(lk){lookSheet();return}
  const co=e.target.closest('[data-colour-set]');if(co){setColour(co.dataset.colourSet);lookSheet();return}
  const th=e.target.closest('[data-theme-set]');if(th){setTheme(th.dataset.themeSet);lookSheet();return}
  const d=e.target.closest('[data-do="index"]');if(d&&cur){
    const here=artHere();
    if(isSV(cur)){let v=null;for(const p of app.querySelectorAll('p.vat')){if(p.getBoundingClientRect().top<innerHeight*.4)v=p.id;else break}
      openSheet(`<h3>${isND(cur)?issueName(cur):'Prakaran '+svNum(cur)} · go to vat</h3><p class="hint">${esc(cur.theme)}</p>${vatGrid(cur)}<div class="btns" style="grid-template-columns:1fr"><button data-x="close">Close</button></div>`);
      panel.querySelector('[data-x="close"]').addEventListener('click',closeSheet);const h=v&&panel.querySelector(`[data-goto="${v}"]`);if(h){h.classList.add('here');h.scrollIntoView({block:'center'})}return}
    openSheet(`<h3>Contents · ${esc(issueName(cur))}</h3><ol class="toc">${tocHTML(cur,extras||{prasangs:[]},here)}</ol><div class="btns" style="grid-template-columns:1fr"><button data-x="close">Close</button></div>`);
    panel.querySelector('[data-x="close"]').addEventListener('click',closeSheet);
    const h=panel.querySelector('li.here');if(h)h.scrollIntoView({block:'start'})}
});
const SECN={patrika:'Patrika',sv:'Swamini Vato',nd:'Nididhyaas Vaato',faxes:'Faxes',paravani:'Paravani',akshar:'Akshar Vani',students:'Gosthis to Students',sarva:OWN.sarva,jaga:'Jaga Bhakta ni Vato',purva:OWN.purva,sevan:OWN.sevan,pardarshi:'Pardarshi Paravani',granths:'Granths'};
const inAK=(id,k='akshar')=>!!(pvIdx&&pvIdx.sections.some(x=>x.id===k&&x.subs.some(u=>(u.items||[]).some(i=>i.id===id))));
const secOf=h=>{const m=h.match(/^issue-(.+?)(?:--.*)?$/),id=m&&m[1];return m?(isVB(id)?'granths':isND(id)?'nd':isSV(id)?'sv':/^bk-pp-/.test(id)?'pardarshi':/^bk-g-/.test(id)?'granths':isJB(id)?'jaga':isPU(id)?'purva':isSE(id)?'sevan':isSG(id)?'sarva':inAK(id)?'akshar':inAK(id,'students')?'students':/^bk-/.test(id)?'paravani':'patrika'):h.startsWith('fax-')?(isSGF(h.slice(4))?'sarva':'faxes'):h.startsWith('pvd-')?'paravani':null};
const recordLast=()=>{const h=location.hash.slice(1);let sec=null,id=null;const m=h.match(/^issue-(.+?)(?:--.*)?$/);
  if(m)id=m[1];sec=secOf(h);
  if(!sec)return;let t=document.title.replace(/ · HP Aachaman$/,'');if(cur&&isPP(cur)&&cur.articles[0])t=cur.articles[0].title+'\n'+t;const bad=x=>!x||/^(HP Aachaman|Manage)/.test(x);if(bad(t)){const old=store.get('pv.recent',[]).find(x=>x.k===(id||h));if(old&&!bad(old.t))t=old.t;else if(/^bk-pp-\d+-\d+$/.test(id||''))t='Pravachan '+(+id.split('-').pop());else return}
  const it={h:m?'issue-'+id:h,id,sec,t,at:Date.now()};const ls=store.get('pv.lastsec',{});ls[sec]=it;store.set('pv.lastsec',ls);store.set('pv.lastany',it);
  const k=id||it.h;let R=store.get('pv.recent',[]).filter(x=>x.k!==k);R.unshift({...it,k});const gone=R.slice(10).map(x=>x.k);R=R.slice(0,10);store.set('pv.recent',R);if(gone.length){const d=store.get('pv.recdel',{});for(const g of gone)d[g]=Date.now();store.set('pv.recdel',d)}};
const recRow=(x,home)=>{const tl=String(x.t||'').split('\n');if(/^(HP Aachaman|Manage)/.test(tl[0])&&/^bk-pp-\d+-\d+$/.test(x.id||''))tl[0]='Pravachan '+(+x.id.split('-').pop());const pc=x.id?libPct(x.id):0;const st=pc>=100?(home?'Read':'<span class="rdone">✓ Read</span>'):pc?pc+'% read':(x.sec==='faxes'?'':'Just opened');
  const sn=SECN[x.sec]||'';const t1=String(tl[1]||'').split(' · ').filter(z=>z&&z!==sn&&z!==tl[0]).join(' · ');const sub=[sn,t1,st].filter(Boolean).join(' · ');const bar=pc&&pc<100?`<span class="rbar"><i style="width:${pc}%"></i></span>`:'';
  return home?`<a class="it" href="#${esc(x.h)}"><span class="tx"><b class="gu">${esc(tl[0])}</b><small>${sub}</small>${bar}</span><span aria-hidden="true">→</span></a>`
   :`<div class="row rrow"><a href="#${esc(x.h)}" style="flex:1;min-width:0;text-decoration:none;color:inherit"><b class="gu">${esc(tl[0])}</b><small>${sub}</small>${bar}</a><button class="vb rx" data-rdel="${esc(x.k)}" aria-label="Remove from Recent">×</button></div>`};
const recentView=()=>{cur=null;const R=store.get('pv.recent',[]);
  app.innerHTML=bar('Recent')+`<div class="wrap"><div class="ihead">${crumbs([['Home','library']])}<h1>Recent</h1><p>Your last 10 readings from every section. The oldest drops off when you open a new one.</p></div>${R.length?`<div class="issues">${R.map(x=>recRow(x,0)).join('')}</div>`:'<p class="empty">Nothing yet. Whatever you open will show here.</p>'}<div class="foot"></div></div>`;
  app.querySelectorAll('[data-rdel]').forEach(b=>b.onclick=()=>{const k=b.dataset.rdel;store.set('pv.recent',store.get('pv.recent',[]).filter(x=>x.k!==k));const d=store.get('pv.recdel',{});d[k]=Date.now();store.set('pv.recdel',d);say('Removed from Recent');recentView()});
  document.title='Recent · HP Aachaman'};
const TABS=[['library','home','Home'],['search','search','Search'],['liked','like','Liked'],['highlights','hl','Highlights']];
const tabbar=document.createElement('nav');tabbar.className='tabbar';tabbar.setAttribute('aria-label','Main');
tabbar.innerHTML=TABS.map(([h,k,l])=>`<a href="#${h}" data-tab="${h}">${tsvg(k,24)}<span>${l}</span></a>`).join('');document.body.appendChild(tabbar);
tabbar.addEventListener('click',e=>{const a=e.target.closest('[data-tab]');if(!a)return;const h=a.dataset.tab;if(location.hash.slice(1)===h||(!location.hash&&h==='library')){e.preventDefault();scrollTo({top:0,behavior:'smooth'})}});
const markTab=()=>{const h=location.hash.slice(1)||'library';for(const a of tabbar.children){const on=a.dataset.tab===h;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}};
const TOUR=[['like','Like and Highlight','Tap ♡ Like to keep a whole prasang, vat, pravachan or Patrika article in Liked. Select any text to highlight it; those lines are kept in Highlights. Add Tags (topics) to your lines to find them again.'],
 ['sv','Word meanings','In Swamini Vato, words with a dotted line under them have a meaning. Tap one to read it. The Index at the top of the Swamini Vato list has all meanings, people, prasangs and topics.'],
 ['share','Share','Use “Share link” to send a pravachan or article to someone. Select a few lines and tap Share to send them as a quote image.']];
const tour=(k=0)=>{const [ic,t,x]=TOUR[k];openSheet(`<div class="tour"><div class="tico">${ic==='share'?I.share.replace(/width="18" height="18"/,'width="34" height="34"'):tsvg(ic,34)}</div><h3>${t}</h3><p>${x}</p><div class="dots">${TOUR.map((_,i)=>`<i${i===k?' class="on"':''}></i>`).join('')}</div>
  <div class="btns"><button data-tour="skip">${k<TOUR.length-1?'Skip':'Close'}</button><button class="pri" data-tour="${k<TOUR.length-1?k+1:'done'}">${k<TOUR.length-1?'Next':'Start reading'}</button></div></div>`);
  panel.onclick=ev=>{const b=ev.target.closest('[data-tour]');if(!b)return;const v=b.dataset.tour;if(v==='skip'||v==='done'){store.set('pv.tour',1);panel.onclick=null;closeSheet()}else tour(+v)}};
const route2=async()=>{document.body.classList.remove('immerse');document.body.classList.toggle('faxpg',location.hash.startsWith('#fax-'));lastY=0;wideView();await route();if(pen&&!cur)penSet(false);markTab();wideView();try{recordLast()}catch(e){}
  if(location.hash==='#tour'){location.hash='library';setTimeout(()=>tour(0),300);return}
  if(!store.get('pv.tour',0)&&(location.hash===''||location.hash==='#library'))setTimeout(()=>{if(!sheet.classList.contains('on')&&!store.get('pv.tour',0))tour(0)},700)};
app.addEventListener('click',e=>{const a=e.target.closest('a.sec[data-resume]');if(!a)return;const it=store.get('pv.lastsec',{})[a.dataset.sec];if(!it)return;e.preventDefault();stack.push(a.getAttribute('href').slice(1));saveNav();location.hash=it.h});
/* ---------- wide layout for computers: menu, list beside the text, two facing pages ---------- */
/* On when the window is at least WIDE_MIN wide, unless the reader picked the phone layout on this device. */
const WIDE_MIN=1100,wideMQ=matchMedia(`(min-width:${WIDE_MIN}px)`);
WD.two=store.get('pv.two',false);WD.lists=store.get('pv.wlist2',{one:false,two:false}); // list kept beside the text, per page view; hidden until List is tapped
/* below this width there is no room beside the text, so List slides over it and closes after a pick */
const roomMQ=matchMedia('(min-width:1360px)');

const side=document.createElement('nav');side.className='side';side.setAttribute('aria-label','Sections');
const rlist=document.createElement('nav');rlist.className='rlist';rlist.setAttribute('aria-label','List');
const pager=document.createElement('div');pager.className='pager';const rshade=document.createElement('div');rshade.className='rshade';document.body.append(side,rshade,rlist,pager);
{const b=document.createElement('button');b.className='tabwide';b.dataset.wlay='wide';b.innerHTML=tsvg('wide',24)+'<span>Wide layout</span>';tabbar.appendChild(b)}
const curH=()=>location.hash.slice(1)||'library';
const secHere=h=>secOf(h)||(/^sv-index/.test(h)?'sv':/^pvs-(jaga|sevan|akshar|students|sarva)/.test(h)?h.split('-')[1]:/^pvs-/.test(h)?'paravani':/^pardarshi-/.test(h)?'pardarshi':h);
let sideN=0;
const sideDraw=async()=>{const n=++sideN,q=p=>p.catch(()=>null);const [pv,gr,pp,sv,fx]=await Promise.all([q(loadPV()),q(loadGR()),q(loadPP()),q(loadSV()),q(loadFax())]);if(n!==sideN)return;
  const has=k=>!!(pv&&pv.sections.some(x=>x.id===k)),on=secHere(curH());
  const L=[['patrika','Patrika',1],['sv','Swamini Vato',sv],['jaga',OWN.jaga,has('jaga')],['nd','Nididhyaas Vaato',sv&&sv.nd,'issue-sv-90'],['purva',OWN.purva,has('purva')],['sevan',OWN.sevan,has('sevan')],['faxes','Faxes',fx],['paravani',pv?pvTile(pv):'',pv],['pardarshi','Pardarshi Paravani',pp],['akshar','Akshar Vani',has('akshar')],['students',OWN.students,has('students')],['sarva',OWN.sarva,has('sarva')],['granths','Granths',gr],['prasang','Prasangs',1]];
  const a=(h,k,t,c)=>`<a href="#${h}"${on===c?' class="on" aria-current="page"':''}>${tsvg(k==='akshar'?'paravani':k,21)}<span>${esc(t)}</span></a>`;
  const y=(side.querySelector('.sscr')||{}).scrollTop||0;side.innerHTML=`<h2>હરિપ્રબોધમ્ આચમન</h2><div class="sscr">${TABS.map(([h,k,t])=>a(h,k,t,h)).join('')}<button data-wlay="phone">${tsvg('phone',21)}<span>Phone layout</span></button><hr>${L.filter(x=>x[2]).map(([k,t,,h])=>a(h||k,k,t,k)).join('')}<hr>
  ${a('sync','user',GATED?'Your account':'Sync across devices','sync')}${a('help','help','Help','help')}${GATED&&isAdmin()?a('stats','manage','Stats','stats')+a('manage','manage','Manage','manage'):isFixer()?a('manage/review','manage','Review list','manage/review'):''}</div>`;side.querySelector('.sscr').scrollTop=y};
/* ----- list beside the text ----- */
const lrow=(h,n,t,sub,on,pl)=>`<a href="#${esc(h)}"${on?' class="on" aria-current="true"':''}><span class="ln">${n}</span><span><b>${esc(t)}</b>${sub?`<small>${esc(sub)}</small>`:''}${pl?`<small class="lp" data-pl="${esc(pl)}"></small>`:''}</span></a>`;
const arows=()=>cur.articles.map((a,i)=>`<a href="#issue-${esc(cur.id)}--${esc(a.id)}" data-la="${esc(a.id)}"><span class="ln">${i+1}</span><span><b>${esc(a.title)}</b></span></a>`).join('');
const listFor=async h=>{const s=secOf(h),id=cur&&cur.id;
  if(s==='patrika'){const l=await loadLib();return ['patrika','Patrika',l.map(x=>`<h3>${esc(issueName(x))}</h3>`+(x.id===id?arows():(x.titles||[]).map((t,i)=>lrow(`issue-${x.id}--a${i+1}`,i+1,t)).join(''))).join('')]}
  if(s==='nd')return ['nd',issueName(cur),vatGrid(cur)];
  if(s==='sv'){const d=await loadSV();return ['sv','Swamini Vato',(d.idx?lrow('sv-index','≡','Index','Shabdarth · People · Prasangs · Topics'):'')+d.prakarans.map(p=>lrow('issue-'+p.id,p.n,p.name,p.theme,p.id===id,p.id)+(p.id===id?vatGrid(cur):'')).join('')]}
  if(s==='granths'){const d=await loadGR();return ['granths','Granths',d.books.map((b,i)=>lrow('issue-'+b.id,i+1,b.name,'',b.id===id,b.id)+(b.id===id?`<div class="lsub">${isVB(id)?vatGrid(cur):cur.articles.length>1?arows():''}</div>`:'')).join('')]}
  if(s==='faxes'){const d=await loadFax(),c=ss.get('pv.faxcat','all');return ['faxes'+c,'Faxes'+(c==='all'?'':' · '+catName(c)),d.cats.filter(x=>x.id!=='sarva'&&(c==='all'||x.id===c)).map(x=>(c==='all'?`<h3>${esc(x.name)}</h3>`:'')+d.faxes.filter(f=>f.cat===x.id).map(f=>lrow('fax-'+f.id,f.no,f.dt||'Fax '+f.no,f.place,h==='fax-'+f.id)).join('')).join('')]}
  if(s==='sarva'&&h.startsWith('fax-')){const d=await loadFax();return ['sarvaf',OWN.sarva,'<h3>Faxes</h3>'+d.faxes.filter(f=>f.cat==='sarva').map(f=>lrow('fax-'+f.id,f.no,f.dt||'Fax '+f.no,f.place,h==='fax-'+f.id)).join('')]}
  if(s==='pardarshi'){const f=((await loadPP()).folders||[]).find(f=>f.items.some(x=>x.id===id));if(f)return [f.id,f.name,f.items.map((x,i)=>lrow('issue-'+x.id,i+1,x.title,x.sub,x.id===id)).join('')];return null}
  const pv=await loadPV();
  if(h.startsWith('pvd-')){const [k,d]=h.slice(4).split('--');for(const x of pv.sections)for(const u of x.subs)if(x.id+'-'+u.id===k)return [k,u.name,(u.pdfs||[]).filter(p=>p.text).map((p,i)=>lrow('pvd-'+k+'--'+p.id,i+1,p.title,p.date,p.id===d)).join('')];return null}
  for(const x of pv.sections)for(const u of x.subs){if(!(u.items||[]).some(i=>i.id===id))continue;
    if(x.id==='purva')return ['purva',OWN.purva,u.items.map(i=>lrow('issue-'+i.id,puNo(i),puAuto(i.title)&&i.o||i.title,'',i.id===id)).join('')];
    if(x.id==='sevan')return ['sevan',OWN.sevan,x.subs.filter(hasC).map(w=>`<h3>${esc(w.name)}</h3>`+w.items.map(i=>lrow('issue-'+i.id,puNo(i),i.title,'',i.id===id)).join('')).join('')];
    if(x.id==='jaga')return ['jaga',OWN.jaga,x.subs.filter(hasC).map(w=>`<h3>${esc(w.name)}</h3>`+w.items.map((i,n)=>lrow('issue-'+i.id,n+1,i.title,'',i.id===id)).join('')).join('')];
    const Y=yrsOf(x,u),row=(i,n)=>lrow('issue-'+i.id,n+1,i.title,i.sub,i.id===id);
    if(Y.length<2)return [x.id+u.id,u.name,u.items.map(row).join('')];
    const dk=i=>{const t=tdDate(i.sub)||YFIX[i.id];return t?t[2]*1e4+t[0]*100+t[1]:0}; // same order as the year pages
    return [x.id+u.id,u.name,Y.map(y=>`<h3>${esc(y||'Other')}</h3>`+u.items.filter(i=>itYear(i)===y).sort((a,b)=>dk(a)-dk(b)).map(row).join('')).join('')]}
  return null};
let listK=null,listN=0;
const listShow=el=>{if(!el)return;const t=el.offsetTop,H=rlist.clientHeight;if(t<rlist.scrollTop+90||t+el.offsetHeight>rlist.scrollTop+H-20)rlist.scrollTop=Math.max(0,t-H/3)};
const listDraw=async()=>{const n=++listN;let L=null;try{L=await listFor(curH())}catch(e){}if(n!==listN)return;
  if(!L){rlist.innerHTML='';listK=null;document.body.classList.remove('wlist','wdraw');return}
  const y=listK===L[0]?rlist.scrollTop:0;listK=L[0];rlist.innerHTML=`<h2>${esc(L[1])}</h2>${L[2]}`;placeFind(rlist);rlist.scrollTop=y;listMark(artHere());listShow(rlist.querySelector('.on'))};
function listMark(here){if(!WD.on||!cur)return;const v=isSV(cur)&&svN.length?'v'+svN[svAt]:null;
  for(const a of rlist.querySelectorAll('[data-la],.vgrid a')){const on=a.dataset.la?a.dataset.la===(here||cur.articles[0].id):a.dataset.goto===v;const c=a.dataset.la?'on':'here';if(on&&!a.classList.contains(c)){a.classList.add(c);listShow(a)}else if(!on)a.classList.remove(c)}}

/* ----- two facing pages: the text flows in screen-high columns, one spread (two columns) at a time ----- */
const GAP=80;
function twoBox(){return app.querySelector(':scope>.wrap')}
function twoOn(){return WD.on&&WD.two&&!!cur&&document.body.classList.contains('pg2')&&!!twoBox()}
/* keeps the box on a whole spread; an empty last column is added when needed so the last spread can be reached */
function twoFix(){const b=twoBox(),step=b.clientWidth+GAP;const old=b.querySelector('.colpad'),x=b.scrollLeft;if(old)old.remove();
  const cols=Math.max(1,Math.round((b.scrollWidth+GAP)/(step/2)));if(cols%2){const p=document.createElement('div');p.className='colpad';b.appendChild(p)}
  const n=Math.ceil(cols/2),k=Math.max(0,Math.min(n-1,Math.round(x/step)));if(Math.abs(b.scrollLeft-k*step)>1)b.scrollLeft=k*step;
  const p1=2*k+1,p2=Math.min(cols,2*k+2),item=isSV(cur)?'vat':isPP(cur)?itemWord(cur):'';const edge=d=>!item&&(d<0?k<=0:k>=n-1);
  const t=(n===1?'':p1===p2?`Page ${p1} of ${cols}`:`Pages ${p1}–${p2} of ${cols}`),v=isSV(cur)&&svN.length?`Vat ${svN[svAt]} of ${svN.length}`:'';
  pager.innerHTML=`<button class="ib" data-pg="-1" aria-label="Previous pages"${edge(-1)?' disabled':''}>←</button><span>${[v,t].filter(Boolean).join(' · ')||(isPR(cur)?'Prasang '+puNo(cur):'Pages 1–2')}</span><button class="ib" data-pg="1" aria-label="Next pages"${edge(1)?' disabled':''}>→</button>`;
  return {k,n,step}}
function twoTurn(d){const T=twoFix(),k=T.k+d;if(k>=0&&k<T.n){twoBox().scrollLeft=k*T.step;onScroll();return}
  if(isSV(cur)){stepVat(d);return}if(isPP(cur)){const a=app.querySelector(`[data-nav="${d>0?'next':'prev'}"]`);if(a)location.hash=a.getAttribute('href').slice(1);else say(d>0?'This is the last one':'This is the first one')}}
/* bring a paragraph into view in either page view */
function toEl(el){if(!twoOn()){el.scrollIntoView({block:'start'});return}
  const b=twoBox(),r=el.getClientRects()[0];if(!r)return;const step=b.clientWidth+GAP;twoFix();b.scrollLeft=Math.max(0,Math.floor((r.left-b.getBoundingClientRect().left+b.scrollLeft+2)/step))*step}
function twoPick(){const x=twoBox().getBoundingClientRect(),L=[...app.querySelectorAll('[data-b]')].filter(e=>e.getClientRects().length);const at=e=>e.getClientRects()[0].left;
  const el=L.find(e=>at(e)>=x.left-2&&at(e)<x.right)||L.filter(e=>at(e)<x.left).pop();return el?{b:el.dataset.b,d:0}:null}
function artHere(){let h=null;const two=twoOn(),x=two?twoBox().getBoundingClientRect():null;
  for(const s of app.querySelectorAll('section.art')){const r=two?s.getClientRects()[0]:s.getBoundingClientRect();if(r&&(two?r.left<x.right:r.top<120))h=s.id}return h}
pager.addEventListener('click',e=>{const b=e.target.closest('[data-pg]');if(b)twoTurn(+b.dataset.pg)});
const typing=()=>/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||'');
document.addEventListener('keydown',e=>{if(!twoOn()||sheet.classList.contains('on')||typing()||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
  const d={ArrowRight:1,PageDown:1,ArrowLeft:-1,PageUp:-1}[e.key];if(d){e.preventDefault();e.stopImmediatePropagation();twoTurn(d)}},true);
{let sum=0,last=0,lock=0;app.addEventListener('wheel',e=>{if(!twoOn()||e.ctrlKey)return;e.preventDefault();const t=Date.now();if(t-last>200)sum=0;last=t;if(t<lock)return;sum+=Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX;
  if(Math.abs(sum)>60){lock=t+600;const d=sum>0?1:-1,T=twoFix();sum=0;if(T.k+d>=0&&T.k+d<T.n)twoTurn(d)}},{passive:false})}
{let x=null,y=0;const on=e=>twoOn()&&app.contains(e.target);document.addEventListener('touchstart',e=>{x=on(e)&&e.touches.length===1?e.touches[0].clientX:null;if(x!=null)y=e.touches[0].clientY},{passive:true,capture:true});
 document.addEventListener('touchend',e=>{if(x==null||!on(e))return;const t=e.changedTouches[0],dx=t.clientX-x,dy=t.clientY-y;x=null;if(Math.abs(dx)>60&&Math.abs(dy)<60&&getSelection().isCollapsed&&!pen){e.stopPropagation();twoTurn(dx<0?1:-1)}},{passive:true,capture:true})}

/* ----- switching ----- */
const wideBar=()=>{const w=app.querySelector('.bar .wrap');if(!w)return;w.querySelectorAll('.wx').forEach(e=>e.remove());if(!WD.on||!WD.read)return;
  const add=(html,before)=>{const t=document.createElement('template');t.innerHTML=html;w.insertBefore(t.content,before)};
  add(`<button class="ib wx" data-wl="1" aria-pressed="${!!WD.list}">${I.list}<span>List</span></button>`,w.querySelector('.t'));
  if(cur)add(`<div class="wseg wx" role="group" aria-label="Page view"><button data-wtwo="0" aria-pressed="${!WD.two}">One page</button><button data-wtwo="1" aria-pressed="${!!WD.two}">Two pages</button></div><button class="ib wx" data-fs="-1" aria-label="Smaller text">A−</button><button class="ib wx" data-fs="1" aria-label="Larger text">A+</button>`,w.querySelector('.t').nextSibling)};
function wideView(){const B=document.body,h=curH();WD.list=roomMQ.matches&&WD.lists[WD.two&&cur?'two':'one'];drawer(false);WD.on=wideMQ.matches&&store.get('pv.layout','wide')!=='phone'&&!tabbar.hidden&&!/^(manage|readers|upload)/.test(h);
  WD.read=!!cur||/^(fax|pvd)-/.test(h);const c=(k,v)=>B.classList.toggle(k,!!v);
  c('wide',WD.on);c('wread',WD.on&&WD.read);c('wlist',WD.on&&WD.read&&WD.list);c('pg2',WD.on&&WD.two&&cur);c('pg2sv',WD.on&&WD.two&&cur&&isSV(cur));wideBar();
  if(!WD.on)return;B.classList.remove('immerse');sideDraw();if(WD.read&&WD.list)listDraw();
  if(twoOn()){const b=twoBox();if(!b.dataset.tw){b.dataset.tw='1';b.addEventListener('scroll',()=>{if(twoOn()&&b===twoBox()&&Math.abs(b.scrollLeft/(b.clientWidth+GAP)-Math.round(b.scrollLeft/(b.clientWidth+GAP)))>.003)twoFix()})}scrollTo(0,0);twoFix()}}
function drawer(on){document.body.classList.toggle('wdraw',!!on);const b=app.querySelector('[data-wl]');if(b)b.setAttribute('aria-pressed',!!(on||WD.list));if(on)listDraw()}
rshade.addEventListener('click',()=>drawer(false));rlist.addEventListener('click',e=>{if(e.target.closest('a')&&document.body.classList.contains('wdraw'))setTimeout(()=>drawer(false))});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('wdraw'))drawer(false)});
/* change the layout without losing the reader's place */
const rePlace=(pos)=>{if(!cur)return;const p=pos||store.get(K.pos,{})[cur.id],el=p&&app.querySelector(`[data-b="${CSS.escape(p.b)}"]`);if(isSV(cur))showVat(svN[svAt]);else if(el){toEl(el);if(!twoOn())scrollBy(0,-70)}onScroll()};
const wideSwitch=f=>{let p=null;if(cur&&!isSV(cur)){p=twoOn()?twoPick():(()=>{for(const e of app.querySelectorAll('[data-b]')){if(e.getBoundingClientRect().bottom>64)return {b:e.dataset.b}}return null})();if(!twoOn()&&scrollY<80)p=null}
  const top=cur&&!p&&!isSV(cur);f();wideView();if(top){scrollTo(0,0);if(twoOn())twoBox().scrollLeft=0;onScroll()}else rePlace(p)};
document.addEventListener('click',e=>{const l=e.target.closest('[data-wlay]');if(l){wideSwitch(()=>store.set('pv.layout',l.dataset.wlay));say(l.dataset.wlay==='phone'?'Phone layout. Tap “Wide layout” at the bottom to go back.':'Wide layout');return}
  const t=e.target.closest('[data-wtwo]');if(t){wideSwitch(()=>{WD.two=t.dataset.wtwo==='1';store.set('pv.two',WD.two)});return}
  if(e.target.closest('[data-wl]')){if(!roomMQ.matches){drawer(!document.body.classList.contains('wdraw'));return}wideSwitch(()=>{WD.lists[WD.two&&cur?'two':'one']=!WD.list;store.set('pv.wlist2',WD.lists)})}});
for(const m of [wideMQ,roomMQ])m.addEventListener('change',()=>{if(gateOK)wideSwitch(()=>{})});
{let t;addEventListener('resize',()=>{if(!twoOn())return;clearTimeout(t);t=setTimeout(()=>{if(twoOn())rePlace()},120)})}
let gateOK=!GATED;
if(GATED){const BL={},NIL='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
  const url=async k=>BL[k]||(BL[k]=URL.createObjectURL(await (await fetch(await cget(k))).blob()));
  const fix=async(im,k)=>{let u='';try{u=await url(k)}catch(e){if(/~t$/.test(k))try{u=await url(k.slice(0,-2))}catch(x){}}if(u&&im.dataset.gc===k)im.src=u};
  const io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){io.unobserve(e.target);fix(e.target,e.target.dataset.gc)}},{rootMargin:'500px 0px'}); // lists: only the pictures near the screen
  new MutationObserver(()=>document.querySelectorAll('img[src^="gc:"]').forEach(im=>{const k=im.dataset.gc=im.getAttribute('src').slice(3);if(BL[k]&&BL[k].then==null){im.src=BL[k];return}im.src=NIL;im.loading==='lazy'?io.observe(im):fix(im,k)})).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['src']})}
const gateScreen=html=>{tabbar.hidden=true;app.innerHTML=`<div class="mast"><div class="wrap"><h1>હરિપ્રબોધમ્ આચમન</h1><p>કથાવાર્તાનું મનન ચિંતન <span lang="en">Must</span></p><i></i></div></div><div class="wrap gbox">${html}</div>`};
const ownerEmail=async e=>{try{const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(e.toLowerCase())))].map(b=>b.toString(16).padStart(2,'0')).join('');return ADMIN_HS.includes(h)}catch(x){return false}};
const waitAuth=want=>new Promise(r=>{const chk=st=>{if(!!st.user===want)r()};chk(PSync.state());PSync.on(chk)});
const signInScreen=()=>{gateScreen(`<h2>Welcome</h2><p>This app is for invited readers. Please sign in with the Google account you were invited with.</p>
  <button class="gbtn" id="gg">Continue with Google</button><p class="hint" id="gerr"></p>
  <details class="gmore"><summary>Or get a sign-in link by email</summary><form id="gl"><input id="gle" type="email" class="field" placeholder="Your email address" autocomplete="email" required><button class="ib pri" type="submit">Send link</button></form></details>`);
  $('gg').onclick=async()=>{$('gerr').textContent='';try{await PSync.google()}catch(e){$('gerr').textContent=e&&e.code==='auth/popup-closed-by-user'?'Sign-in was closed. Please try again.':'Could not sign in: '+(e&&e.code||e)}};
  $('gl').onsubmit=async e=>{e.preventDefault();try{await PSync.sendLink($('gle').value.trim());$('gl').innerHTML='<p class="ok">Check your email and open the link on this device.</p>'}catch(x){$('gerr').textContent='Could not send the link: '+(x&&x.code||x)}};
  return waitAuth(true)};
const blockedScreen=em=>{gateScreen(`<h2>Not on the readers list</h2><p>You are signed in as <b>${esc(em)}</b>. This app is for invited readers only. Ask the admin to add this account, or sign in with the account you were invited with.</p><button class="gbtn" id="gso">Sign out</button>`);
  $('gso').onclick=()=>PSync.signOut().catch(()=>{});return waitAuth(false)};
/* what this reader may see, remembered for the next opening */
const gateKeep=(em,a)=>{GEN=!!(a&&a.g==='general');HIDE=new Set(a&&Array.isArray(a.hide)?a.hide:[]);store.set('pv.hide',[...HIDE]);try{localStorage.setItem('patrika.fx',a&&a.fx===true?'1':'0')}catch(e){}store.set('pv.gen',GEN);store.set('pv.gate',em);if(!gateKeep.on){gateKeep.on=1;PSync.on(x=>{if(gateOK&&!x.user)location.reload()})}};
const gateBoot=async()=>{const ok=store.get('pv.gate',null);
  if(ok&&!/[?&]oobCode=/.test(location.href)){setTimeout(chkRun,0);return}
  gateScreen('<p class="hint">Loading…</p>');
  try{await loadSync()}catch(e){if(ok)return;gateScreen('<p>Connect to the internet to sign in.</p><button class="gbtn" onclick="location.reload()">Try again</button>');return new Promise(()=>{})}
  await PSync.ready;
  if(PSync.isLink(location.href)){try{await PSync.finishLink(location.href)}catch(e){if(String(e&&e.message)==='need-email'){gateScreen('<p>Enter the email address the link was sent to.</p><form id="gle2"><input id="gle3" type="email" class="field" required><button class="ib pri">Continue</button></form>');
      await new Promise(r=>{$('gle2').onsubmit=async ev=>{ev.preventDefault();try{await PSync.finishLink(location.href,$('gle3').value.trim())}catch(x){}r()}})}}
    history.replaceState(null,'',location.pathname)}
  for(;;){const st=PSync.state();if(!st.user){store.set('pv.gate',null);await signInScreen();continue}
    const em=String(st.user.email||'').toLowerCase();let allowed=await ownerEmail(em);
    if(!allowed){gateScreen('<p class="hint">Checking access…</p>');try{allowed=await PSync.isReader(em)}catch(e){if(ok===em)return;gateScreen('<p>Could not check your access. Please check your internet.</p><button class="gbtn" onclick="location.reload()">Try again</button>');return new Promise(()=>{})}}
    if(allowed){gateKeep(em,allowed);try{setMeta(await PSync.meta());CHK.ok=1}catch(e){}tabbar.hidden=false;return}
    store.set('pv.gate',null);await blockedScreen(em)}};
addEventListener('hashchange',()=>{if(gateOK)route2()});
(GATED?gateBoot():Promise.resolve()).then(()=>{gateOK=true;route2()});

/* ---------- offline ---------- */
if(store.get('pv.sync',0)==1&&navigator.onLine!==false)loadSync().catch(()=>{});
{const tz=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'unknown'}catch(e){return'unknown'}})();const pl=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)?'iPhone_iPad':/android/i.test(navigator.userAgent)?'Android':'Computer';
 const nw=!localStorage.getItem('patrika.dev');if(nw)localStorage.setItem('patrika.dev','1');const ks=['opens','tz_'+tz,'pl_'+pl];if(nw)ks.push('new_devices');hitOnce('open',...ks)}
if(/[?&]oobCode=/.test(location.href)&&location.hash.indexOf('#sync')<0)location.hash='#sync';
/* App updates: a new version downloads quietly and waits (sw.js). It takes over once the app is put away, and shows at the next opening.
   If the app was only in the background for 30 minutes or more, it reloads on return, to the same place; never in Manage or with something half done. */
if('serviceWorker' in navigator){try{const sw=navigator.serviceWorker;let reg=null,fresh=false,away=0;const had=!!sw.controller;
  const busy=()=>{const f=document.activeElement;return document.body.classList.contains('mgmode')||sheet.classList.contains('on')||!!spk||!!pen||!!(f&&/^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName))||!!String(getSelection()||'')};
  sw.addEventListener('controllerchange',()=>{if(had)fresh=true});
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='hidden'){away=Date.now();if(reg&&reg.waiting)reg.waiting.postMessage('use');return}
    if(fresh&&away&&Date.now()-away>=18e5&&!busy()){flushPos();location.reload();return}
    if(reg)reg.update().catch(()=>{})});
  sw.register('sw.js',{updateViaCache:'none'}).then(r=>{reg=r}).catch(()=>{})}catch(e){}}
}
