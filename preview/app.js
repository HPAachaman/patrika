{
'use strict';
const $=id=>document.getElementById(id);
const app=$('app'),act=$('act'),sheet=$('sheet'),panel=$('panel'),toast=$('toast');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}if(window.PSync&&SYNCED.includes(k))window.PSync.touch()}};
const SYNCED=[];const SYNCED_LIVE=['pv.hl','pv.tags','pv.pos','pv.seen','pv.last','pv.hldel'];
const K={seen:'pv.seen',theme:'patrika.theme',fs:'patrika.fs',pos:'pv.pos',last:'pv.last',hl:'pv.hl',tags:'pv.tags'};
const say=(t,ms=2600)=>{toast.textContent=t;toast.style.display='block';clearTimeout(say.t);say.t=setTimeout(()=>toast.style.display='none',ms)};

/* ---------- font size ---------- */
let fs=store.get(K.fs,17);
const setFs=v=>{fs=Math.max(14,Math.min(30,v));document.documentElement.style.setProperty('--fs',fs+'px');store.set(K.fs,fs)};
setFs(fs);
const THEMES=[['auto','Auto'],['light','Light'],['sepia','Sepia'],['dark','Night']];
let theme=store.get(K.theme,'auto');
const setTheme=t=>{theme=t;const r=document.documentElement;if(t==='auto')r.removeAttribute('data-theme');else r.dataset.theme=t;store.set(K.theme,t);
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=t==='dark'?'#3d0f1d':t==='sepia'?'#7a2e1f':'#8a1538'};
setTheme(theme);

/* ---------- data ---------- */
let lib=null;const cache={};
const getJSON=async u=>{const r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw new Error(u+' '+r.status);return r.json()};
const loadLib=async(force)=>{if(force||!lib){lib=await getJSON('../issues/index.json');
  let seen=store.get(K.seen,null);
  if(!seen){seen=lib.slice(1).map(x=>x.id);store.set(K.seen,seen)} // first visit: only the newest issue counts as new
}return lib};
let extras=null;
const loadExtras=async()=>{if(!extras){try{extras=await getJSON('../issues/extras.json')}catch(e){extras={thoughts:[],prasangs:[]}}}return extras};
const plain=x=>String(x||'').replace(/\{\{pg:\d+\}\}/g,'');
const swamiOf=a=>{const l=(a.subs||[]).find(x=>/આશિષ/.test(x));return l?l.replace(/^\s*આશિષ\s*:\s*/,''):(a.subs||[]).slice(-1)[0]||''};
const articleOf=(is,b)=>is.articles.find(a=>a.id===String(b).split('-')[0]);
const todayIndex=n=>{const d=new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)%n};
const isNew=id=>{const s=store.get(K.seen,[]);return !s.includes(id)};
/* ---------- anonymous usage counts (no reader identity): daily totals in Firestore stats/YYYY-MM-DD ---------- */
const ADMIN_H='fcde43cce3aee50e70067e20eabd0810bd48564d2037ce45f965b5111d97c205';
const isAdmin=()=>localStorage.getItem('patrika.admin')==='1';
const sk=x=>String(x).replace(/[^A-Za-z0-9]/g,'_').slice(0,80);
const hit=(...keys)=>{return;try{if(isAdmin()||!navigator.onLine||location.hostname!=='hpaachaman.github.io')return;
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
const loadIssue=async id=>cache[id]||(cache[id]=await getJSON((isSV(id)?'sv/':'../issues/')+encodeURIComponent(id)+'.json'));
/* ---------- Swamini Vato ---------- */
let svIdx=null;const loadSV=async()=>svIdx||(svIdx=await getJSON('sv/index.json'));
const svNum=x=>+String(typeof x==='string'?x:x.id).slice(3);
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
const snapshot=()=>({app:'patrika',v:1,at:Date.now(),hl:HL,hldel:store.get('pv.hldel',{}),tags:store.get(K.tags,[]),pos:store.get(K.pos,{}),seen:store.get(K.seen,[]),last:store.get(K.last,null)});
const mergeData=(a,b)=>{const del={...(a.hldel||{})};for(const[k,v]of Object.entries(b.hldel||{}))del[k]=Math.max(del[k]||0,v);
  const m=new Map();for(const h of [...(a.hl||[]),...(b.hl||[])]){const o=m.get(h.id);if(!o||(h.u||h.ts)>(o.u||o.ts))m.set(h.id,h)}
  const hl=[...m.values()].filter(h=>!(del[h.id]&&del[h.id]>=(h.u||h.ts)));
  const pos={...(a.pos||{})};for(const[k,p]of Object.entries(b.pos||{})){const o=pos[k];if(!o||(p.t||0)>(o.t||0))pos[k]={...p,done:!!(p.done||o&&o.done)};else if(p.done)pos[k]={...o,done:true}}
  return{hl,hldel:del,tags:[...new Set([...(a.tags||[]),...(b.tags||[])])],pos,seen:[...new Set([...(a.seen||[]),...(b.seen||[])])],last:a.last||b.last}};
const applyData=d=>{HL=d.hl;store.set(K.hl,HL);store.set('pv.hldel',d.hldel);store.set(K.tags,d.tags);store.set(K.pos,d.pos);store.set(K.seen,d.seen);if(d.last)store.set(K.last,d.last)};
const saveBackup=async()=>{const blob=new Blob([JSON.stringify(snapshot())],{type:'application/json'});const name='patrika-backup-'+new Date().toISOString().slice(0,10)+'.json';const file=new File([blob],name,{type:'application/json'});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file]});return}}catch(e){if(e&&e.name==='AbortError')return}
  const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);say('Backup saved to Downloads')};
const restoreBackup=f=>{const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(d.app!=='patrika'||!Array.isArray(d.hl))throw 0;const before=HL.length;applyData(mergeData(snapshot(),d));say(`Restored · ${HL.length-before} highlights added`);route()}catch(e){say("That file isn't a backup from this app")}};r.readAsText(f)};
let LIKES=store.get('pv.likes',[]);const saveLikes=()=>store.set('pv.likes',LIKES);
let faxIdx=null;const loadFax=async()=>faxIdx||(faxIdx=await getJSON('faxes/index.json'));
const faxLike=fid=>LIKES.find(x=>x.fax===fid);
const catName=c=>(faxIdx&&faxIdx.cats.find(x=>x.id===c)||{name:c}).name;
const faxLabel=f=>[catName(f.cat),f.date].filter(Boolean).join(' · ');
const likeOf=(issue,n)=>LIKES.find(x=>x.issue===issue&&x.n===n);
const allTags=()=>{const c={};for(const h of [...HL,...LIKES])for(const t of h.tags||[])c[t]=(c[t]||0)+1;for(const t of store.get(K.tags,[]))c[t]=c[t]||0;return Object.keys(c).sort((a,b)=>c[b]-c[a]||a.localeCompare(b,'gu'))};

/* text offset helpers: offsets count only real text (page chips are CSS-only) */
const offsetIn=(el,node,off)=>{const r=document.createRange();r.selectNodeContents(el);try{r.setEnd(node,off)}catch(e){return 0}return r.toString().length};
const wrapRange=(el,s,e,hid)=>{
  const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let pos=0,n;const todo=[];
  while(n=w.nextNode()){const L=n.data.length,a=Math.max(s,pos),b=Math.min(e,pos+L);if(a<b)todo.push([n,a-pos,b-pos]);pos+=L;if(pos>=e)break}
  for(const [node,a,b] of todo){let t=node;if(a>0)t=t.splitText(a);if(b-a<t.data.length)t.splitText(b-a);const m=document.createElement('mark');m.className='hl';m.dataset.h=hid;t.parentNode.insertBefore(m,t);m.appendChild(t)}
};
const paintHL=()=>{if(!cur)return;for(const h of HL){if(h.issue!==cur.id)continue;const el=app.querySelector(`[data-b="${CSS.escape(h.b)}"]`);if(el)wrapRange(el,h.s,h.e,h.id)}};

/* ---------- English labels ---------- */
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const issueName=x=>{if(isSV(x))return 'Prakaran '+svNum(x);const m=typeof x==='string'?x.match(/^(\d{4})-(\d{2})$/):null;const y=m?+m[1]:x.year,mo=m?+m[2]:x.month;return MONTHS[mo-1]+' '+y};
const latin=s=>String(s||'').replace(/[૦-૯]/g,d=>'૦૧૨૩૪૫૬૭૮૯'.indexOf(d));
const volText=v=>latin(v).replace('વર્ષ','Year').replace('અંક','Issue');
const SW_EN=[[/હરિપ્રસાદ/,'P. P. Hariprasad Swami Maharaj'],[/પ્રબોધ/,'P. P. Prabodh Swami Maharaj'],[/આનંદસાગર/,'Sadhu Anandsagardas']];
/* English attribution for quotes: only for the two Swamijis */
const guBy=a=>{if(cur&&isSV(cur)&&a&&/પ્રકરણ/.test(a.title))return 'શ્રી ગુણાતીતાનંદ સ્વામી';const s=swamiOf(a);return /હરિપ્રસાદ/.test(s)?'પ. પૂ. હરિપ્રસાદ સ્વામી મહારાજ':/પ્રબોધ/.test(s)?'પ. પૂ. પ્રબોધ સ્વામી મહારાજ':''};
const enBy=a=>{const s=swamiOf(a);for(const[r,n]of SW_EN.slice(0,2))if(r.test(s))return n;return''};
const shortSwami=a=>{const s=swamiOf(a);for(const[r,n]of SW_EN)if(r.test(s))return n;const w=s.split(/\s+/).find(x=>/સ્વામીજી/.test(x));return w||s};
const GMON={'જાન્યુઆરી':1,'ફેબ્રુઆરી':2,'માર્ચ':3,'એપ્રિલ':4,'મે':5,'જૂન':6,'જુલાઈ':7,'ઓગસ્ટ':8,'સપ્ટેમ્બર':9,'ઓક્ટોબર':10,'નવેમ્બર':11,'ડિસેમ્બર':12};
const TIMES={'સવારે':'morning','બપોરે':'afternoon','સાંજે':'evening','રાત્રે':'night'};
/* "તા. ૨૯ મે, ૨૦૨૨, place" -> "29 May 2022 · place" (date in English, place kept as written) */
const shortDate=(a,is)=>{const l=a&&(a.subs||[]).find(x=>/^\s*તા\./.test(x));if(!l)return is?issueName(is):'';
  let r=latin(l).replace(/^\s*તા\.\s*/,'').replace(/\.\s*$/,'');let date='',rest=r;
  let m=r.match(/^(\d{1,2})-(\d{1,2})-(\d{4})\s*,?\s*/);
  if(m){date=`${+m[1]} ${MONTHS[+m[2]-1].slice(0,3)} ${m[3]}`;rest=r.slice(m[0].length)}
  else if((m=r.match(/^(\d{1,2})\s+(\S+?)\s*,?\s*(\d{4})\s*,?\s*/))&&GMON[m[2]]){date=`${+m[1]} ${MONTHS[GMON[m[2]]-1].slice(0,3)} ${m[3]}`;rest=r.slice(m[0].length)}
  const bits=rest.split(/,\s*/).map(x=>x.trim()).filter(Boolean);const out=[date];
  for(const b of bits){if(TIMES[b]){continue}if(/^\S+\s+(સવારે|રાત્રે|સાંજે)$/.test(b))continue;out.push(b);break}
  return out.filter(Boolean).join(' · ')};
const spokenOf=(a,is,b)=>{if(is&&isSV(is)){const v=b?vatOf(is,b):null;return 'સ્વામીની વાતો · પ્રકરણ '+svNum(is)+(v?' · વાત '+v:'')}const l=a&&(a.subs||[]).find(x=>/^\s*તા\./.test(x));return l?l.trim():(is?issueName(is):'')};

/* ---------- icons ---------- */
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
  let main='';
  if(fresh.length){const f=fresh[0];const other=lastIssue&&lastIssue.id!==f.id&&pct(lastIssue.id)?lastIssue:null;
    main=`<div class="resume newbar"><a href="#issue-${esc(f.id)}" class="rmain"><span style="flex:1"><small>New issue is here</small><b>${esc(issueName(f))}</b></span><span aria-hidden="true">→</span></a>${other?`<a class="rsub" href="#issue-${esc(other.id)}">Or continue ${esc(issueName(other))} · ${pct(other.id)}% read →</a>`:''}</div>`}
  else if(lastIssue)main=`<div class="resume"><a href="#issue-${esc(lastIssue.id)}" class="rmain"><span style="flex:1"><small>Continue reading · ${pct(lastIssue.id)}% read</small><b>${esc(issueName(lastIssue))}</b></span><span aria-hidden="true">→</span></a></div>`;
  if(mode==='patrika'){
    app.innerHTML=bar('Patrika')+`<div class="wrap"><div class="ihead"><h1>Patrika</h1><p>Monthly issues, newest first.</p></div>${offlineNote()}${body||'<p class="empty">No issues yet.</p>'}<div class="foot">New issues appear here automatically.</div></div>`;
    document.title='Patrika · HP Aachaman';return}
  const newest=l[0];let svx=null,fx=null;try{svx=await loadSV()}catch(e){}try{fx=await loadFax()}catch(e){}
  const secs=`<div class="secs"><a class="sec" href="#patrika"><span class="cover" aria-hidden="true"></span><span style="flex:1"><b>Patrika</b><small>Monthly issues${newest?' · latest '+esc(issueName(newest)):''}</small>${fresh.length?'<span class="new">New</span>':''}</span><span class="arr" aria-hidden="true">→</span></a>
    ${svx?`<a class="sec" href="#sv"><span class="cover svc" aria-hidden="true"></span><span style="flex:1"><b>Swamini Vato</b><small class="gu">સ્વામીની વાતો</small><small>${svx.prakarans.length} Prakarans</small></span><span class="arr" aria-hidden="true">→</span></a>`:''}
    ${fx?`<a class="sec" href="#faxes"><span class="cover fxc" aria-hidden="true"></span><span style="flex:1"><b>Faxes</b><small>From Swamishree · ${fx.faxes.length} ${fx.faxes.length===1?'fax':'faxes'}</small><small>${fx.cats.map(c=>esc(c.name)).join(' · ')}</small></span><span class="arr" aria-hidden="true">→</span></a>`:''}</div>`;
  const svlast=store.get('pv.svlast',null),svlp=svx&&svlast&&svx.prakarans.find(p=>p.id===svlast);
  const svc=svlp?`<a class="row svcont" href="#issue-${esc(svlp.id)}"><span style="flex:1"><small>Continue Swamini Vato · ${pct(svlp.id)}% read</small><b class="en">${esc(svlp.name)}</b></span><span aria-hidden="true">→</span></a>`:'';
  app.innerHTML=`<div class="mast"><div class="wrap"><a class="helpbtn" href="#help" aria-label="Help">${I.help}</a><h1>હરિપ્રબોધમ્ આચમન</h1><p>કથાવાર્તાનું મનન ચિંતન <span lang="en">Must</span></p><i></i></div></div>
  <div class="wrap">${offlineNote()}${tod}${secs}${main}${svc}${installCard()}
  <div class="tools"><a href="#highlights"><span>${I.pen}</span><b>Highlights</b><small>${(hlGroups().length+LIKES.length)||'None yet'}</small></a><a href="#search"><span>${I.search}</span><b>Search</b><small>All issues</small></a><a href="#prasang"><span>${I.book}</span><b>Prasangs</b><small>${ex.prasangs.length} stories</small></a></div>
  <div class="foot"><a href="#sync">Sync across devices</a> · <a href="#help">Help</a>${isAdmin()?' · <a href="#stats">Stats</a>':''}</div></div>`;
  document.title='HP Aachaman';
};

const svCard=async()=>{let ix;try{ix=await loadSV()}catch(e){return''}const ps=ix.prakarans;const last=store.get('pv.svlast',null);const lp=last&&ps.find(p=>p.id===last);
  const done=ps.filter(p=>libPct(p.id)>=99).length;
  return `<div class="yr">Swamini Vato</div><a class="row svrow" href="#sv"><span class="cover svc" aria-hidden="true"></span><span style="flex:1"><b class="gu">સ્વામીની વાતો</b><small>${ps.length} Prakarans · ${ps.reduce((t,p)=>t+p.vato,0).toLocaleString('en-IN')} vato${done?' · '+done+' read':''}</small></span><span aria-hidden="true">→</span></a>
  ${lp?`<a class="row svcont" href="#issue-${esc(lp.id)}"><span style="flex:1"><small>Continue Swamini Vato · ${pct(lp.id)}% read</small><b class="en">${esc(lp.name)}</b></span><span aria-hidden="true">→</span></a>`:''}`};
const faxesView=async()=>{cur=null;const fx=await loadFax();let cat=ss.get('pv.faxcat','all');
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
const svView=async()=>{cur=null;const ix=await loadSV();const ps=ix.prakarans;
  app.innerHTML=bar('Swamini Vato')+`<div class="wrap"><div class="ihead"><h1 class="gu">સ્વામીની વાતો</h1><p>Talks of Gunatitanand Swami · ${ps.length} Prakarans</p></div>
  <div class="issues">${ps.map(p=>`<a class="row" href="#issue-${esc(p.id)}"><span class="pnum">${p.n}</span><span style="flex:1"><b class="en">${esc(p.name)}</b><small class="gu">${esc(p.theme)}</small><small>${p.vato} vato</small>${libPct(p.id)?`<span class="mini"><i style="width:${libPct(p.id)}%"></i></span>`:''}</span>${libPct(p.id)?`<small class="pc">${libPct(p.id)>=99?'Read':libPct(p.id)+'%'}</small>`:''}</a>`).join('')}</div><div class="foot"></div></div>`;
  document.title='Swamini Vato · HP Aachaman'};
const blockHTML=(b,bid)=>{
  const x=esc(b.x).replace(/\{\{pg:(\d+)\}\}/g,(m,p)=>`<span class="pg" id="pg-${p}"></span>`);
  const cls=b.k==='v'?'v':b.k==='b'?'b':b.k==='h'?'h':b.k==='c'?'c':'';
  if(b.n)return `<p class="vat" data-b="${bid}" id="v${b.n}">${x}</p>`;
  return `<p${cls?` class="${cls}"`:''} data-b="${bid}">${x}</p>`;
};
const vatGrid=is=>{const ns=is.articles[0].blocks.filter(b=>b.n).map(b=>b.n);return `<div class="vgrid">${ns.map(n=>`<a href="#issue-${esc(is.id)}--v${n}" data-goto="v${n}">${n}</a>`).join('')}</div>`};
const svHead=is=>`<p class="svsub gu">${esc(is.theme)}</p><p class="hint">${is.articles[0].blocks.filter(b=>b.n).length} vato · one vat at a time: use ← → or swipe. Tap the vat number to jump.</p>`;
const tocHTML=(is,ex,here)=>is.articles.map(a=>{const ps=(ex.prasangs||[]).filter(p=>p.issue===is.id&&p.b.split('-')[0]===a.id);
  return `<li${a.id===here?' class="here"':''}><a class="tt" data-goto="${esc(a.id)}" href="#issue-${esc(is.id)}--${esc(a.id)}">${esc(a.title)}${a.id===here?'<span class="youare">You are here</span>':''}</a>
    ${a.subs&&a.subs.length?`<div class="ts">${a.subs.map(esc).join('<br>')}</div>`:''}</li>`}).join('');
const issueView=async(id,opt={})=>{
  hitOnce('i'+id,'iss_'+id);
  const is=await loadIssue(id);const ex=await loadExtras();cur=is;if(!opt.jump){store.set(K.last,id)}markSeen(id);
  if(isSV(id))store.set('pv.svlast',id);
  const sv=isSV(id);let l=sv?(await loadSV()).prakarans:await loadLib();if(sv)l=[...l].reverse();const ix=l.findIndex(x=>x.id===id);const newer=ix>0?l[ix-1]:null,older=ix>=0?l[ix+1]:null;
  const arts=sv?svArts(is):is.articles.map((a,k)=>{const nx=is.articles[k+1];return `<section class="art" id="${esc(a.id)}"><h2>${esc(a.title)}</h2>${(a.subs||[]).map(s=>`<div class="sub">${esc(s)}</div>`).join('')}${isSV(is)?'':`<button class="lnk" data-link="${esc(a.id)}">${I.share} Share link to this article</button>`}
    <div class="txt">${a.blocks.map((b,i)=>blockHTML(b,a.id+'-'+i)).join('')}</div>
    ${nx&&!isSV(is)?`<button class="nextart" data-goto="${esc(nx.id)}"><small>Next article</small><b>${esc(nx.title)}</b><span aria-hidden="true">→</span></button>`:''}</section>`}).join('');
  const extra=`<button class="ib" data-do="index" aria-label="Contents">${I.list}</button><button class="ib" data-do="speak" aria-label="Read aloud">${I.speak}</button><button class="ib" data-do="look" aria-label="Text size and theme">Aa</button>`;
  app.innerHTML=bar(issueName(is),{sub:'',extra,prog:true})+`<div class="wrap"><div class="ihead"><h1 class="en">${esc(issueName(is))}</h1>${is.vol?`<p>${esc(volText(is.vol))}</p>`:''}</div>
    ${isSV(is)?svHead(is):`<h3 class="cap">Contents</h3><ol class="toc" id="toc">${tocHTML(is,ex,null)}</ol>`}${arts}
    <div class="end">End of ${esc(sv?'Prakaran '+svNum(is):issueName(is))}</div>
    <div class="issnav">${older?`<a href="#issue-${esc(older.id)}"><small>${sv?'← Previous':'← Older issue'}</small><b>${esc(issueName(older))}</b></a>`:'<span></span>'}${newer?`<a href="#issue-${esc(newer.id)}" style="text-align:end"><small>${sv?'Next →':'Newer issue →'}</small><b>${esc(issueName(newer))}</b></a>`:'<span></span>'}</div></div>`;
  document.title=issueName(is)+' · HP Aachaman';
  paintHL();
};
const svArts=is=>{const a=is.articles[0],gs=[];let pre=[];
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
  else{const sec=app.querySelector(`section.vatc[data-v="${n}"]`);const p=sec&&sec.querySelector('p.vat');const t=sec?[...sec.querySelectorAll('[data-b]')].map(e=>e.textContent).join('\n'):'';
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
  if(isSV(id)){const p=store.get(K.pos,{})[id];const n=(p&&vatForBlock(p.b))||svN[0];showVat(n);return Promise.resolve()}
  const fr=document.fonts&&document.fonts.ready||Promise.resolve();
  return fr.then(()=>new Promise(res=>requestAnimationFrame(()=>{const p=store.get(K.pos,{})[id];const el=p&&app.querySelector(`[data-b="${CSS.escape(p.b)}"]`);if(el){el.scrollIntoView({block:'start'});scrollBy(0,p.d||0)}else scrollTo(0,0);onScroll();res()})));
};

const searchView=async()=>{
  cur=null;
  app.innerHTML=bar('Search')+`<div class="wrap"><div class="ihead"><h1>Search</h1><p>Find a word or phrase in every issue, or in Swamini Vato.</p></div>
    <input id="sq" type="search" placeholder="Type a Gujarati word…" autocomplete="off" class="field">
    <div class="seg" role="group" aria-label="Search in"><button data-scope="pat">Patrika</button><button data-scope="sv">Swamini Vato</button></div>
    <p class="hint" id="sinfo"></p><div id="sres"></div></div>`;
  let all=null,t,scope=store.get('pv.sscope','pat');const cache2={};
  const drawScope=()=>app.querySelectorAll('[data-scope]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.scope===scope));drawScope();
  app.querySelector('.seg').addEventListener('click',e=>{const b=e.target.closest('[data-scope]');if(!b)return;scope=b.dataset.scope;store.set('pv.sscope',scope);all=cache2[scope]||null;drawScope();run()});
  const load=async()=>{if(all)return all;const l=scope==='sv'?(await loadSV()).prakarans:await loadLib();all=[];if(scope==='sv')$('sinfo').textContent='Loading Swamini Vato (first time takes a moment)…';for(const x of l){try{const is=await loadIssue(x.id);for(const a of is.articles)a.blocks.forEach((b,i)=>all.push({is,a,b:a.id+'-'+i,x:plain(b.x)}))}catch(e){}}cache2[scope]=all;return all};
  const run=async()=>{const q=$('sq').value.trim();const info=$('sinfo'),res=$('sres');store.set('pv.lastq',q);
    if(q.length<2){info.textContent='Type at least 2 letters.';res.innerHTML='';return}
    info.textContent='Searching…';const rows=await load();if(!$('sq')||$('sq').value.trim()!==q)return;
    const ql=q.toLowerCase();const hits=[];let total=0;
    for(const r of rows){const xl=r.x.toLowerCase();let i=xl.indexOf(ql);if(i<0)continue;let c=0;while(i>=0){c++;i=xl.indexOf(ql,i+ql.length)}total+=c;hits.push(r)}
    info.textContent=hits.length?`Found ${total} times in ${hits.length} paragraphs`:'Nothing found. Try a shorter word.';
    res.innerHTML=hits.slice(0,200).map(r=>{const i=r.x.toLowerCase().indexOf(ql);let st=Math.max(0,i-70),en=Math.min(r.x.length,i+q.length+110);if(st>0){const k=r.x.lastIndexOf(' ',st);st=k<0?0:k+1}if(en<r.x.length){const k=r.x.indexOf(' ',en);en=k<0?r.x.length:k}
      const snip=(st?'…':'')+esc(r.x.slice(st,i))+'<mark class="hl">'+esc(r.x.slice(i,i+q.length))+'</mark>'+esc(r.x.slice(i+q.length,en))+(en<r.x.length?'…':'');
      return `<a class="row hit" href="#issue-${esc(r.is.id)}--${esc(r.b)}"><span><small>${isSV(r.is)?esc(issueName(r.is))+(vatOf(r.is,r.b)?' · Vat '+vatOf(r.is,r.b):''):esc(issueName(r.is))+' · '+esc(r.a.title)}</small><span class="snip">${snip}</span></span></a>`}).join('')+(hits.length>200?'<p class="empty">Showing the first 200. Add another word to narrow it down.</p>':'');
  };
  $('sq').addEventListener('input',()=>{clearTimeout(t);t=setTimeout(run,250)});
  const prev=store.get('pv.lastq','');if(prev){$('sq').value=prev;await run()}else setTimeout(()=>{try{$('sq').focus()}catch(e){}},50);
  document.title='Search · HP Aachaman';
};
const prasangView=async()=>{
  cur=null;const ex=await loadExtras();const l=await loadLib();
  const groups=l.map(x=>({x,items:ex.prasangs.filter(p=>p.issue===x.id)})).filter(g=>g.items.length);
  const parts=[];for(const g of groups){let is=null;try{is=await loadIssue(g.x.id)}catch(e){}
    parts.push(`<section><div class="yr sticky">${esc(issueName(g.x))}</div><ol class="plist">${g.items.map(p=>{const a=is&&articleOf(is,p.b);
      return `<li><a href="#issue-${esc(p.issue)}--${esc(p.b)}"><b>${esc(p.title)}</b><small>${esc(a?a.title:'')}</small></a></li>`}).join('')}</ol></section>`)}
  app.innerHTML=bar('Prasangs')+`<div class="wrap"><div class="ihead"><h1>Prasangs</h1><p>Every story (પ્રસંગ) in the issues. Tap one to read it.</p></div>${parts.join('')||'<p class="empty">No stories listed yet.</p>'}<div class="foot"></div></div>`;
  document.title='Prasangs · HP Aachaman';
};
const hlView=async()=>{
  cur=null;let q='',tag='',sort=store.get('pv.hlsort','new');
  const tags=allTags();const meta={};
  let likedOnly=false;try{await loadFax()}catch(e){}for(const id of [...new Set([...HL,...LIKES].map(h=>h.issue))]){if(id==='fax')continue;try{const is=await loadIssue(id);meta[id]=is}catch(e){}}
  app.innerHTML=bar('My highlights')+`<div class="wrap"><div class="ihead"><h1>My highlights</h1><p>Your highlights, liked vato and liked faxes. Pick a topic or type a word to search.</p></div>
    <input id="q" type="search" placeholder="Search your highlights…" class="field">
    <div class="seg" role="group" aria-label="Sort"><button data-sort="new">Newest first</button><button data-sort="issue">By issue</button></div> <div class="seg"><button data-liked="1" aria-pressed="false">♥ Liked only</button></div>
    <div class="chips tagf" id="tf">${tags.map(t=>`<a href="#highlights" data-tag="${esc(t)}">${esc(t)}</a>`).join('')}</div><div id="hlist"></div>
    <div class="backup"><h3>Keep a copy</h3><p>Your highlights, topics and reading progress are saved on this phone only. Save a backup file to keep them safe or move them to another phone or computer.</p>
    <a class="syncbtn" href="#sync">Sync across devices (optional sign-in) →</a>
    <div class="btns"><button data-bk="save">Save a backup</button><label class="bkin">Restore from backup<input type="file" accept="application/json,.json" hidden></label></div></div></div>`;
  app.querySelector('[data-bk=save]').onclick=saveBackup;app.querySelector('.bkin input').onchange=e=>{const f=e.target.files[0];if(f)restoreBackup(f)};
  const order=(a,b)=>sort==='issue'?(b.issue.localeCompare(a.issue)||a.b.localeCompare(b.b,undefined,{numeric:true})||a.s-b.s):b.ts-a.ts;
  const draw=()=>{
    const ql=q.trim().toLowerCase();
    const list=[...(likedOnly?[]:hlGroups()),...LIKES.map(x=>({...x,like:true}))].filter(h=>(!tag||(h.tags||[]).includes(tag))&&(!ql||h.t.toLowerCase().includes(ql)||(h.tags||[]).some(t=>t.toLowerCase().includes(ql)))).sort(order);
    app.querySelectorAll('[data-sort]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.sort===sort));
    $('tf').querySelectorAll('[data-tag]').forEach(a=>a.classList.toggle('on',a.dataset.tag===tag));
    const lb=app.querySelector('[data-liked]');lb&&lb.setAttribute('aria-pressed',likedOnly);
    $('hlist').innerHTML=list.length?list.map(h=>{const is=meta[h.issue];const a=is&&articleOf(is,h.b);if(h.like&&h.fax){const f=faxIdx&&faxIdx.faxes.find(x=>x.id===h.fax);return `<div class="row hcard lcard">
      ${f?`<a href="#fax-${esc(f.id)}"><img class="fxthumb" src="${esc(f.img)}" alt="Fax"></a>`:''}
      <small>♥ Liked fax · ${f?esc([f.title,faxLabel(f)].filter(Boolean).join(' · ')):'Fax'}</small>
      <div class="hrow">${(h.tags||[]).map(t=>`<span class="tagp">${esc(t)}</span>`).join('')}
      <a href="#fax-${esc(h.fax)}" class="hbtn" style="margin-inline-start:auto">Open →</a>
      <a href="#highlights" data-edit="${esc(h.id)}" class="hbtn">Topics</a></div></div>`}
      if(h.like)return `<div class="row hcard lcard">
      <div class="htext">${esc(h.t.length>420?h.t.slice(0,420)+'…':h.t).split('\n').join('<br>')}</div>
      <small>♥ Liked vat · Swamini Vato · ${esc(issueName(h.issue))} · Vat ${h.n}</small>
      <div class="hrow">${(h.tags||[]).map(t=>`<span class="tagp">${esc(t)}</span>`).join('')}
      <a href="#issue-${esc(h.issue)}--v${h.n}" class="hbtn" style="margin-inline-start:auto">Open →</a>
      <a href="#highlights" data-edit="${esc(h.id)}" class="hbtn">Topics</a></div></div>`;return `<div class="row hcard">
      <div class="htext">${h.t.split('\n').map(esc).join('<br>')}</div>
      <small>${isSV(h.issue)?'Swamini Vato · '+esc(issueName(h.issue))+(vatOf(is,h.b)?' · Vat '+vatOf(is,h.b):''):`${esc(issueName(h.issue))}${a?' · '+esc(a.title):''}${a?'<br>'+esc(shortDate(a,is)):''}`}</small>
      <div class="hrow">${(h.tags||[]).map(t=>`<span class="tagp">${esc(t)}</span>`).join('')}
      <a href="#issue-${esc(h.issue)}--${esc(h.b)}" class="hbtn" style="margin-inline-start:auto">Open →</a>
      <a href="#highlights" data-edit="${esc(h.id)}" class="hbtn">Topics</a></div></div>`}).join(''):`<p class="empty">${HL.length||LIKES.length?'Nothing found for this search.':'No highlights yet. While reading, select some text and tap “Highlight”.'}</p>`;
  };
  $('q').addEventListener('input',e=>{q=e.target.value;draw()});
  app.querySelector('[data-liked]').onclick=()=>{likedOnly=!likedOnly;draw()};
  app.querySelector('.seg').addEventListener('click',e=>{const b=e.target.closest('[data-sort]');if(!b)return;sort=b.dataset.sort;store.set('pv.hlsort',sort);draw()});
  $('tf').addEventListener('click',e=>{const t=e.target.closest('[data-tag]');if(t){e.preventDefault();tag=tag===t.dataset.tag?'':t.dataset.tag;draw()}});
  $('hlist').addEventListener('click',e=>{const ed=e.target.closest('[data-edit]');if(ed){e.preventDefault();const h=HL.find(x=>x.id===ed.dataset.edit);if(h)tagSheet(hlGroup(h),()=>draw(),true);else{const L=LIKES.find(x=>x.id===ed.dataset.edit);if(L)tagSheet([L],()=>draw(),true)}}});
  draw();document.title='My highlights · HP Aachaman';
};
/* ---------- optional sign-in sync (Firebase, loaded only when used) ---------- */
let syncP=null;
const loadSync=()=>Promise.reject(new Error('preview'))||syncP||(syncP=new Promise((res,rej)=>{if(window.PSync)return res(window.PSync);addEventListener('psync-ready',()=>{window.PSync.init({snapshot,mergeData,applyData,onRemote:()=>{if(!cur)route()}});window.PSync.on(async st=>{try{const e=st.user&&st.user.email;let a=false;if(e&&crypto.subtle){const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(e.toLowerCase())))].map(b=>b.toString(16).padStart(2,'0')).join('');a=h===ADMIN_H}localStorage.setItem('patrika.admin',a?'1':'0')}catch(err){}if(location.hash==='#sync')drawSync()});res(window.PSync)},{once:true});
  const sc=document.createElement('script');sc.src='sync.js';sc.onerror=()=>{syncP=null;rej(new Error('offline'))};document.head.appendChild(sc)}));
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
  cur=null;app.innerHTML=bar('Sync across devices')+`<div class="wrap"><div class="ihead"><h1>Sync across devices</h1><p>Optional. Sign in only if you read on more than one phone, tablet or computer, and your highlights, topics and reading progress will follow you.</p></div>
    <p class="hint">Only your highlights, topics and reading progress are stored with your sign-in. Nothing is shared with anyone. You can keep using the app without signing in.</p>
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
  app.innerHTML=bar('Help')+`<div class="wrap help"><div class="ihead"><h1>How to use this app</h1></div>
  <h3>Add it to your home screen</h3><p><b>iPhone:</b> open the link in Safari, tap Share ${I.ios}, then <b>Add to Home Screen</b>.<br><b>Android:</b> open it in Chrome, tap <b>⋮</b>, then <b>Add to Home screen</b> or <b>Install app</b>.<br>After that it opens like an app and works without internet.</p>
  <h3>Reading</h3><p>Each issue reads top to bottom in one column. The app remembers where you stopped. Tap ${I.list} for the contents. The line under the month shows which article you're in and how much you've read.</p>
  <h3>Text size, font and theme</h3><p>Tap <b>Aa</b> to make the text bigger or smaller, choose a font (Standard, Shrikhand, and on iPhone, iPad or Mac also Kohinoor and Gujarati MT), and pick Light, Sepia or Night.</p>
  <h3>Highlights and topics</h3><p>Press and hold a word, drag to select the lines you want, then tap <b>Highlight</b>. Pick or type a topic so you can find it later in <b>My highlights</b>. Tap a highlight to change its topics or remove it.</p>
  <h3>Share a quote</h3><p>Select some text and tap <b>Share quote</b>. It becomes a picture you can send on WhatsApp or save to Photos.</p>
  <h3>Read aloud</h3><p>Tap ${I.speak} to have the issue read to you from where you are. Android uses a Gujarati voice (you may need to install it once in Settings › Text-to-speech). iPhone has no Gujarati voice, so the app offers a Hindi voice. Tap <b>Voice</b> in the player to pick another voice. <b>No sound?</b> Turn off Silent mode on your iPhone and turn the volume up.</p>
  <h3>Swamini Vato</h3><p>On Home, tap <b>Swamini Vato</b> to see all Prakarans. Open one to read it; the app remembers your place in each Prakaran. Each vat shows on its own screen: tap ← → at the bottom, swipe left or right, or use the arrow keys. Tap the vat number to jump to any vat. Tap <b>♡ Like</b> to keep a vat, and <b>Tags</b> to give it topics; liked vato appear in <b>My highlights</b>. Highlights, Share quote and Read aloud work the same as in the patrika.</p>
  <h3>Faxes</h3><p>Tap <b>Faxes</b> on Home, pick a category (AVM Team, Staff, Others) and open a fax. Pinch or double-tap to zoom, ← → for the next fax. <b>♡ Like</b> and <b>Tags</b> work like in Swamini Vato; liked faxes appear in <b>My highlights</b>.</p>
  <h3>Search and prasangs</h3><p><b>Search</b> looks through every issue. <b>Prasangs</b> lists all the stories. Open one to read it, then tap ← to go back to the list. Your own reading place in the issue stays where it was.</p>
  <div class="foot">HP Aachaman</div></div>`;
  document.title='Help · HP Aachaman';
};
/* ---------- navigation: back returns to where you came from ---------- */
const ss={get(k,d){try{const v=sessionStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{sessionStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let stack=ss.get('pv.nav',[]),scrollMem=ss.get('pv.navy',{}),curHash=null,jumpCtx=null;
const SRC={faxes:'Faxes',sv:'Swamini Vato',patrika:'Patrika',library:'Home',prasang:'Prasangs',search:'Search results',highlights:'My highlights'};
const saveNav=()=>{ss.set('pv.nav',stack.slice(-40));ss.set('pv.navy',scrollMem)};
const goBack=()=>{if(stack.length>1)history.back();else location.hash='library'};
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
  if(/^a\d+-\d+$/.test(t)){el.scrollIntoView({block:'start'});scrollBy(0,-Math.round(innerHeight*0.18));if(mark){app.querySelectorAll('.landed').forEach(e=>e.classList.remove('landed'));el.classList.add('landed')}}
  else{el.scrollIntoView({block:'start'});if(t.startsWith('pg-'))scrollBy(0,-110);if(/^v\d+$/.test(t))scrollBy(0,-70)}onScroll()};
const route=async()=>{
  hideAct();closeSheet();stopSpeak();
  if(curHash!==null)scrollMem[curHash]=scrollY;
  const h=location.hash.slice(1);
  const isBack=stack.length>1&&stack[stack.length-2]===h;
  const from=stack[stack.length-1];
  if(isBack)stack.pop();else if(from!==h)stack.push(h);
  curHash=h;saveNav();
  const restore=()=>{if(isBack&&scrollMem[h]!=null)scrollTo(0,scrollMem[h]);else scrollTo(0,0)};
  if(jumpCtx&&!(h.startsWith('issue-'+(cur&&cur.id)))){jumpCtx=null;hidePill()}
  try{
    if(h==='highlights'){await hlView();return restore()}
    if(h==='search'){await searchView();return restore()}
    if(h==='prasang'){await prasangView();return restore()}
    if(h==='help'){helpView();return restore()}
    if(h==='sv'){await svView();return restore()}
    if(h==='patrika'){await libraryView('patrika');return restore()}
    if(h==='faxes'){await faxesView();return restore()}
    if(h.startsWith('fax-')){await faxView(h.slice(4));return scrollTo(0,0)}
    if(h==='sync'){await syncView();return restore()}
    if(h==='stats'){await statsView();return restore()}
    const m=h.match(/^issue-(\d{4}-\d{2}|sv-\d{2})(?:--(.+))?$/);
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
      else if(isBack&&scrollMem[h]!=null&&!isSV(id)){scrollTo(0,scrollMem[h]);onScroll()}
      else await restoreReading(id);
      return;
    }
    if(h==='library'||!h){
      const last=store.get(K.last,null);
      if(!h&&last&&!stack.slice(0,-1).length){history.replaceState(null,'','#issue-'+last);stack[stack.length-1]='issue-'+last;curHash='issue-'+last;saveNav();await issueView(last);return await restoreReading(last)}
      await libraryView();return restore();
    }
    await libraryView();restore();
  }catch(e){console.error(e);app.innerHTML=bar('HP Aachaman')+`<div class="wrap"><p class="empty">${navigator.onLine===false?"You're offline, and this page hasn't been saved on this phone yet. Connect to the internet and try again.":'This page could not open. Check your internet and try again.'}</p></div>`}
};
addEventListener('online',()=>{if(!cur&&(curHash==='library'||!curHash))libraryView()});
addEventListener('offline',()=>{if(!cur&&(curHash==='library'||!curHash))libraryView()});

/* ---------- reading position ---------- */
const curVat=()=>{let v=null;for(const p of app.querySelectorAll('p.vat')){if(p.getBoundingClientRect().top<innerHeight*.4)v=p.id.slice(1);else break}return v};
let posT;
const onScroll=()=>{
  const p=$('prog');let pc=0;if(p){const d=document.documentElement,max=d.scrollHeight-innerHeight;pc=cur&&isSV(cur)&&svN.length?Math.round((svAt+1)/svN.length*100):max>0?Math.min(100,Math.round(scrollY/max*100)):0;p.style.width=pc+'%'}
  if(!cur)return;
  let here=null;for(const s of app.querySelectorAll('section.art')){if(s.getBoundingClientRect().top<120)here=s.id}
  const a=here&&cur.articles.find(x=>x.id===here);const bs=$('bs');if(bs)bs.textContent=(isSV(cur)?(svN.length?'Vat '+svN[svAt]+' of '+svN.length+' · ':''):(a?a.title+' · ':'Contents · '))+pc+'% read';
  if(jumpCtx)return; // don't move the reader's own place while visiting a story
  clearTimeout(posT);posT=setTimeout(()=>{
    const bl=app.querySelectorAll('[data-b]');let pick=null;
    for(const el of bl){const r=el.getBoundingClientRect();if(r.bottom>64){pick={b:el.dataset.b,d:Math.round(64-r.top)};break}}
    if(cur&&isSV(cur)){const sec=app.querySelector('section.vatc:not([hidden]) [data-b]');if(sec)pick={b:sec.dataset.b,d:0}}
    if(!pick)return;const all=store.get(K.pos,{});pick.pc=pc;pick.t=Date.now();if(pc>=97&&!(all[cur.id]&&all[cur.id].done))hit('fin_'+cur.id);if(pc>=97||(all[cur.id]&&all[cur.id].done))pick.done=true;all[cur.id]=pick;store.set(K.pos,all);
  },300);
};
addEventListener('scroll',onScroll,{passive:true});
/* ---------- selection → action bar ---------- */
let selSegs=null,tapHL=null;
const hideAct=()=>{act.classList.remove('on');selSegs=null;tapHL=null};
const readSel=()=>{
  const s=getSelection();if(!cur||!s||s.isCollapsed||!s.rangeCount)return null;
  const r=s.getRangeAt(0);if(!app.contains(r.commonAncestorContainer))return null;
  const segs=[];
  for(const el of app.querySelectorAll('[data-b]')){
    if(!r.intersectsNode(el))continue;
    const len=el.textContent.length;
    const st=el.contains(r.startContainer)?offsetIn(el,r.startContainer,r.startOffset):0;
    const en=el.contains(r.endContainer)?offsetIn(el,r.endContainer,r.endOffset):len;
    if(en>st)segs.push({b:el.dataset.b,s:st,e:en,t:el.textContent.slice(st,en)});
  }
  return segs.length&&segs.some(x=>x.t.trim())?segs:null;
};
const showAct=html=>{act.innerHTML=html;act.classList.add('on')};
let selT;
document.addEventListener('selectionchange',()=>{clearTimeout(selT);selT=setTimeout(()=>{
  const segs=readSel();
  if(segs){selSegs=segs;tapHL=null;showAct(`<button data-a="hl">✎ Highlight</button><button data-a="share">Share quote</button>`)}
  else if(!tapHL)act.classList.remove('on');
},250)});
act.addEventListener('pointerdown',e=>e.preventDefault()); // keep the selection alive
act.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
  if(tapHL){const h=HL.find(x=>x.id===tapHL);hideAct();if(!h)return;
    const grp=hlGroup(h);
    if(a==='rm'){const ids=new Set(grp.map(x=>x.id));const dl=store.get('pv.hldel',{});ids.forEach(i=>dl[i]=Date.now());store.set('pv.hldel',dl);HL=HL.filter(x=>!ids.has(x.id));saveHL();ids.forEach(unpaint);say('Highlight removed')}
    if(a==='tag')tagSheet(grp,null,true);
    if(a==='share')shareQuote(grp.map(x=>x.t).join('\n'),{by:(cur&&cur.id===h.issue)?guBy(artOf(h.b)):'',title:h.title,name:(cur&&cur.id===h.issue)?spokenOf(artOf(h.b),cur,h.b):issueName(h.issue),...(isSV(h.issue)?{title:''}:{})});
    return}
  const segs=selSegs;if(!segs)return;hideAct();getSelection().removeAllRanges();
  if(a==='hl')tagSheet(addHL(segs));
  if(a==='share')shareQuote(segs.map(g=>g.t.trim()).filter(Boolean).join('\n'),{by:guBy(artOf(segs[0].b)),title:artOf(segs[0].b)?.title,name:spokenOf(artOf(segs[0].b),cur,segs[0].b),title:isSV(cur)?'':artOf(segs[0].b)?.title});
});
const artOf=b=>cur&&cur.articles.find(a=>a.id===b.split('-')[0]);
const addHL=segs=>{const ts=Date.now();const made=segs.map((g,i)=>({id:ts.toString(36)+i,issue:cur.id,name:issueName(cur),title:artOf(g.b)?.title||'',b:g.b,s:g.s,e:g.e,t:g.t.trim(),tags:[],ts}));
  HL.push(...made);saveHL();for(const h of made){const el=app.querySelector(`[data-b="${CSS.escape(h.b)}"]`);if(el)wrapRange(el,h.s,h.e,h.id)}return made};
const unpaint=id=>app.querySelectorAll(`mark.hl[data-h="${CSS.escape(id)}"]`).forEach(m=>{const p=m.parentNode;while(m.firstChild)p.insertBefore(m.firstChild,m);p.removeChild(m);p.normalize()});
app.addEventListener('click',e=>{
  const m=e.target.closest('mark.hl');if(!m||!getSelection().isCollapsed)return;
  tapHL=m.dataset.h;const h=HL.find(x=>x.id===tapHL);
  showAct(`<button data-a="tag">Topics${h&&h.tags.length?' ('+h.tags.length+')':''}</button><button data-a="share">Share quote</button><button data-a="rm">Remove</button>`);
});
document.addEventListener('click',e=>{if(tapHL&&!e.target.closest('mark.hl,#act'))hideAct()});

/* ---------- tag sheet ---------- */
const openSheet=html=>{panel.innerHTML=html;sheet.classList.add('on')};
const closeSheet=()=>{sheet.classList.remove('on');panel.innerHTML=''};
sheet.addEventListener('click',e=>{if(e.target===sheet)closeSheet()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&sheet.classList.contains('on'))closeSheet()});
const tagSheet=(hs,after,editing)=>{
  let chosen=new Set(hs.flatMap(h=>h.tags||[]));const pool=allTags();
  const chips=()=>[...new Set([...pool,...chosen])].map(t=>`<button data-t="${esc(t)}" style="min-height:40px;padding:0 14px;border-radius:99px;border:1px solid var(--line);cursor:pointer;${chosen.has(t)?'background:var(--mast);color:var(--mastInk);border-color:transparent':'background:var(--card)'}">${esc(t)}</button>`).join('');
  openSheet(`<h3>Topics (tags)</h3><p class="hint">What is this highlight about? You can then find it by topic in “My highlights”.</p>
    <div id="tc" style="display:flex;flex-wrap:wrap;gap:8px;margin:12px 0">${chips()}</div>
    <form id="tfm" style="display:flex;gap:8px"><input id="tn" placeholder="New topic, e.g. સુહૃદભાવ" style="flex:1;font-size:16px;min-height:46px;padding:0 12px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink)"><button class="ib" style="height:46px" type="submit">Add</button></form>
    <div class="btns"><button data-x="skip">${editing?'Cancel':'Later'}</button><button class="pri" data-x="ok">Save</button></div>`);
  const tc=$('tc');
  tc.addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;const t=b.dataset.t;chosen.has(t)?chosen.delete(t):chosen.add(t);tc.innerHTML=chips()});
  $('tfm').addEventListener('submit',e=>{e.preventDefault();const v=$('tn').value.trim().replace(/\s+/g,' ');if(!v)return;chosen.add(v);const known=store.get(K.tags,[]);if(!known.includes(v)){known.push(v);store.set(K.tags,known)}pool.includes(v)||pool.push(v);$('tn').value='';tc.innerHTML=chips()});
  panel.querySelector('.btns').addEventListener('click',e=>{const x=e.target.closest('[data-x]');if(!x)return;
    const pend=$('tn').value.trim();if(x.dataset.x==='ok'&&pend)chosen.add(pend);
    if(x.dataset.x==='ok'){for(const h of hs){const o=HL.find(y=>y.id===h.id)||LIKES.find(y=>y.id===h.id);if(o){o.tags=[...chosen];o.u=Date.now()}}saveHL();saveLikes();say(chosen.size?'Topics saved':'Saved')}
    closeSheet();if(after)after()});
};

/* ---------- text size, theme ---------- */

/* device fonts (Apple): offered only where the device has them */
const hasFont=n=>{try{const c=document.createElement('canvas').getContext('2d'),t='કલ્યાણ આપણા પ્રભુ';c.font='40px monospace';const a=c.measureText(t).width;c.font=`40px "${n}", monospace`;return Math.abs(c.measureText(t).width-a)>0.5}catch(e){return false}};
const FONTS=[['std','Standard','"Noto Sans Gujarati"'],['kohinoor','Kohinoor','"Kohinoor Gujarati"','Kohinoor Gujarati'],['gmt','Gujarati MT','"Gujarati MT"','Gujarati MT'],['shrikhand','Shrikhand','"Shrikhand"']];
const fontsHere=()=>FONTS.filter(f=>!f[3]||hasFont(f[3]));
let rfont=store.get('patrika.font','std');if(!fontsHere().some(f=>f[0]===rfont))rfont='std';const applyFont=()=>{FONTS.forEach(([k])=>document.documentElement.classList.toggle('f-'+k,k===rfont&&k!=='std'))};applyFont();
const lookSheet=()=>{
  openSheet(`<h3>Text size, font and theme</h3>
  <p class="hint">Text size</p><div class="btns" style="grid-template-columns:1fr auto 1fr;align-items:center"><button data-fs="-1" aria-label="Smaller text" style="font-size:15px">A−</button><b style="padding:0 10px">${fs}</b><button data-fs="1" aria-label="Larger text" style="font-size:22px">A+</button></div>
  <p class="hint" style="margin-top:16px">Theme</p><div class="themes">${THEMES.map(([k,l])=>`<button data-theme-set="${k}" class="sw${theme===k?' on':''}" aria-pressed="${theme===k}"><i class="tile tile-${k}">ક</i>${l}</button>`).join('')}</div>
  <p class="hint" style="margin-top:16px">Font</p><div class="fonts">${fontsHere().map(([k,l,f])=>`<button data-font="${k}"${rfont===k?' class="on"':''} aria-pressed="${rfont===k}"><i style='font-family:${f}'>કલ્યાણ</i>${l}</button>`).join('')}</div>
  <div class="btns" style="grid-template-columns:1fr;margin-top:16px"><button data-x="close">Done</button></div>`);
  panel.querySelector('[data-x="close"]').addEventListener('click',closeSheet);
  panel.querySelector('.fonts').addEventListener('click',e=>{const b=e.target.closest('[data-font]');if(!b)return;rfont=b.dataset.font;store.set('patrika.font',rfont);applyFont();lookSheet()});
};
/* ---------- share a quote as an image ---------- */
const wrapLines=(ctx,text,W)=>{const out=[];for(const para of text.split('\n')){const words=para.split(/\s+/).filter(Boolean);let line=[];
  for(const w of words){if(line.length&&ctx.measureText([...line,w].join(' ')).width>W){out.push({w:line,last:false});line=[w]}else line.push(w)}
  if(line.length)out.push({w:line,last:true});out.push(null)}out.pop();return out};
const quoteImage=async(text,meta)=>{
  /* design C: lighter maroon, faint mandala, gold lotus ornaments, centred text */
  const QF='"Noto Sans Gujarati", sans-serif',GOLD='#e2bf7a';
  let size=text.length>500?38:text.length>220?44:54;
  try{await document.fonts.load(`600 ${size}px "Noto Sans Gujarati"`,text);await document.fonts.load('700 38px "Noto Serif Gujarati"','પ. પૂ. હરિપ્રસાદ પ્રબોધ સ્વામી મહારાજ');await document.fonts.load('26px "Noto Sans Gujarati"','તા.')}catch(e){}
  const W=1080,P=130,c=document.createElement('canvas');let ctx=c.getContext('2d'),lines,LH;
  for(;;){ctx.font=`600 ${size}px ${QF}`;lines=wrapLines(ctx,text,W-2*P);LH=Math.round(size*1.65);if(lines.length*LH<4200||size<=28)break;size-=4}
  const top=290,foot=360,H=Math.max(1080,top+lines.length*LH+foot);
  c.width=W;c.height=H;ctx=c.getContext('2d');
  const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#a33d57');g.addColorStop(1,'#83283f');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.save();ctx.strokeStyle='rgba(255,255,255,.035)';ctx.lineWidth=1;for(let x=-H;x<W;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+H,H);ctx.stroke()}ctx.restore();
  const mandala=(cx,cy,r)=>{ctx.save();ctx.strokeStyle=GOLD;ctx.globalAlpha=.10;ctx.lineWidth=2.5;
    for(const[rr,n]of[[r,16],[r*.72,12],[r*.46,8]]){for(let k=0;k<n;k++){const a=2*Math.PI*k/n;ctx.beginPath();ctx.ellipse(cx+rr*.55*Math.cos(a),cy+rr*.55*Math.sin(a),rr*.45,rr*.16,a,0,2*Math.PI);ctx.stroke()}ctx.beginPath();ctx.arc(cx,cy,rr*1.02,0,2*Math.PI);ctx.stroke()}ctx.restore()};
  mandala(W/2,top+lines.length*LH/2,Math.min(520,H*.48));
  ctx.save();ctx.strokeStyle=GOLD;ctx.globalAlpha=.55;ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect?ctx.roundRect(36,36,W-72,H-72,28):ctx.rect(36,36,W-72,H-72);ctx.stroke();ctx.restore();
  const lotus=(cx,cy,s)=>{ctx.save();ctx.translate(cx,cy);ctx.scale(s,s);ctx.strokeStyle=GOLD;ctx.fillStyle=GOLD;ctx.lineWidth=2.2;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(-120,0);ctx.lineTo(-34,0);ctx.moveTo(34,0);ctx.lineTo(120,0);ctx.stroke();
    for(const x of[-128,128]){ctx.beginPath();ctx.arc(x,0,3,0,2*Math.PI);ctx.fill()}
    const p=new Path2D('M0 -20C8 -10 8 6 0 14C-8 6 -8 -10 0 -20Z');ctx.globalAlpha=.25;ctx.fill(p);ctx.globalAlpha=1;ctx.stroke(p);
    ctx.stroke(new Path2D('M0 14C-10 8 -22 -2 -26 -12C-14 -10 -6 -2 0 6'));ctx.stroke(new Path2D('M0 14C10 8 22 -2 26 -12C14 -10 6 -2 0 6'));ctx.restore()};
  lotus(W/2,170,1.3);
  ctx.fillStyle='#fff8ee';ctx.font=`600 ${size}px ${QF}`;ctx.textAlign='center';
  let y=top+Math.max(0,(H-top-foot-lines.length*LH)/2)+size;for(const ln of lines){if(ln)ctx.fillText(ln.w.join(' '),W/2,y);y+=LH}
  const fy=H-foot+60;lotus(W/2,fy,1);
  if(meta.by){ctx.fillStyle=GOLD;ctx.font='700 38px "Noto Serif Gujarati", "Noto Sans Gujarati", serif';ctx.fillText(meta.by,W/2,fy+95,W-2*P)}
  const sub=[meta.title,meta.name].filter(Boolean).join(' · ');
  ctx.fillStyle='#f3dcd2';ctx.font='26px "Noto Sans Gujarati", sans-serif';
  wrapLines(ctx,sub,W-240).filter(Boolean).slice(0,2).forEach((ln,i)=>ctx.fillText(ln.w.join(' '),W/2,fy+(meta.by?150:90)+i*40,W-240));
  return new Promise(r=>c.toBlob(r,'image/png'));
};

const shareQuote=async(text,meta)=>{
  if(!text.trim())return;say('Making the image…',1500);getSelection().removeAllRanges();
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
  const r=el.getBoundingClientRect();if(r.top<70||r.top>innerHeight*0.6)el.scrollIntoView({block:'start',behavior:'smooth'})};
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
  const f=e.target.closest('[data-fs]');if(f){const p=store.get(K.pos,{});setFs(fs+ +f.dataset.fs);if(sheet.classList.contains('on')&&panel.querySelector('.themes'))lookSheet();if(cur&&p[cur.id]&&!jumpCtx){const el=app.querySelector(`[data-b="${CSS.escape(p[cur.id].b)}"]`);el&&el.scrollIntoView({block:'start'})}return}
  const td=e.target.closest('[data-tod]');if(td&&todNow){shareQuote(todNow.t,{by:todNow.by,title:todNow.title,name:todNow.name});return}
  if(e.target.closest('[data-noinstall]')){store.set('patrika.noinstall',true);const c=app.querySelector('.install');c&&c.remove();return}
  if(e.target.closest('#instbtn')&&installEvt){installEvt.prompt();installEvt.userChoice.finally(()=>{installEvt=null;const c=app.querySelector('.install');c&&c.remove()});return}
  const ln=e.target.closest('[data-link]');if(ln&&cur){const a=cur.articles.find(x=>x.id===ln.dataset.link);const url=location.origin+location.pathname+'#issue-'+cur.id+'--'+ln.dataset.link;
    const title=(a?a.title:'')+' · '+issueName(cur);
    (async()=>{try{if(navigator.share){await navigator.share({title,text:title,url});return}}catch(err){if(err&&err.name==='AbortError')return}
      try{await navigator.clipboard.writeText(url);say('Link copied. Paste it in WhatsApp.')}catch(err){say(url,8000)}})();return}
  if(e.target.closest('[data-do="speak"]')){speakClick();return}
  const lk=e.target.closest('[data-do="look"]');if(lk){lookSheet();return}
  const th=e.target.closest('[data-theme-set]');if(th){setTheme(th.dataset.themeSet);lookSheet();return}
  const d=e.target.closest('[data-do="index"]');if(d&&cur){
    let here=null;for(const s of app.querySelectorAll('section.art')){if(s.getBoundingClientRect().top<120)here=s.id}
    if(isSV(cur)){let v=null;for(const p of app.querySelectorAll('p.vat')){if(p.getBoundingClientRect().top<innerHeight*.4)v=p.id;else break}
      openSheet(`<h3>Prakaran ${svNum(cur)} · go to vat</h3><p class="hint">${esc(cur.theme)}</p>${vatGrid(cur)}<div class="btns" style="grid-template-columns:1fr"><button data-x="close">Close</button></div>`);
      panel.querySelector('[data-x="close"]').addEventListener('click',closeSheet);const h=v&&panel.querySelector(`[data-goto="${v}"]`);if(h){h.classList.add('here');h.scrollIntoView({block:'center'})}return}
    openSheet(`<h3>Contents · ${esc(issueName(cur))}</h3><ol class="toc">${tocHTML(cur,extras||{prasangs:[]},here)}</ol><div class="btns" style="grid-template-columns:1fr"><button data-x="close">Close</button></div>`);
    panel.querySelector('[data-x="close"]').addEventListener('click',closeSheet);
    const h=panel.querySelector('li.here');if(h)h.scrollIntoView({block:'start'})}
});
addEventListener('hashchange',route);
route();

/* ---------- offline ---------- */
if(store.get('pv.sync',0)==1&&navigator.onLine!==false)loadSync().catch(()=>{});
{const tz=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'unknown'}catch(e){return'unknown'}})();const pl=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)?'iPhone_iPad':/android/i.test(navigator.userAgent)?'Android':'Computer';
 const nw=!localStorage.getItem('patrika.dev');if(nw)localStorage.setItem('patrika.dev','1');const ks=['opens','tz_'+tz,'pl_'+pl];if(nw)ks.push('new_devices');hitOnce('open',...ks)}
if(/[?&]oobCode=/.test(location.href)&&location.hash.indexOf('#sync')<0)location.hash='#sync';
if('serviceWorker' in navigator){try{const hadSW=!!navigator.serviceWorker.controller;let reloaded=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadSW&&!reloaded&&!spk){reloaded=true;location.reload()}});navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')r.update().catch(()=>{})})}).catch(()=>{})}catch(e){}}
}
