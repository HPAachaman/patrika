{
'use strict';
const $=id=>document.getElementById(id);
const app=$('app'),act=$('act'),sheet=$('sheet'),panel=$('panel'),toast=$('toast');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const gu=n=>String(n).replace(/\d/g,d=>'૦૧૨૩૪૫૬૭૮૯'[d]);
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const K={fs:'patrika.fs',pos:'patrika.pos',last:'patrika.last',hl:'patrika.hl',tags:'patrika.tags'};
const say=(t,ms=2600)=>{toast.textContent=t;toast.style.display='block';clearTimeout(say.t);say.t=setTimeout(()=>toast.style.display='none',ms)};

/* ---------- font size ---------- */
let fs=store.get(K.fs,17);
const setFs=v=>{fs=Math.max(14,Math.min(30,v));document.documentElement.style.setProperty('--fs',fs+'px');store.set(K.fs,fs)};
setFs(fs);

/* ---------- data ---------- */
let lib=null;const cache={};
const getJSON=async u=>{const r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw new Error(u+' '+r.status);return r.json()};
const loadLib=async()=>lib||(lib=await getJSON('issues/index.json'));
const loadIssue=async id=>cache[id]||(cache[id]=await getJSON('issues/'+encodeURIComponent(id)+'.json'));
let cur=null; // current issue object when reading

/* ---------- highlights ---------- */
let HL=store.get(K.hl,[]);
const saveHL=()=>store.set(K.hl,HL);
const allTags=()=>{const c={};for(const h of HL)for(const t of h.tags||[])c[t]=(c[t]||0)+1;for(const t of store.get(K.tags,[]))c[t]=c[t]||0;return Object.keys(c).sort((a,b)=>c[b]-c[a]||a.localeCompare(b,'gu'))};

/* text offset helpers: offsets count only real text (page chips are CSS-only) */
const offsetIn=(el,node,off)=>{const r=document.createRange();r.selectNodeContents(el);try{r.setEnd(node,off)}catch(e){return 0}return r.toString().length};
const wrapRange=(el,s,e,hid)=>{
  const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let pos=0,n;const todo=[];
  while(n=w.nextNode()){const L=n.data.length,a=Math.max(s,pos),b=Math.min(e,pos+L);if(a<b)todo.push([n,a-pos,b-pos]);pos+=L;if(pos>=e)break}
  for(const [node,a,b] of todo){let t=node;if(a>0)t=t.splitText(a);if(b-a<t.data.length)t.splitText(b-a);const m=document.createElement('mark');m.className='hl';m.dataset.h=hid;t.parentNode.insertBefore(m,t);m.appendChild(t)}
};
const paintHL=()=>{if(!cur)return;for(const h of HL){if(h.issue!==cur.id)continue;const el=app.querySelector(`[data-b="${CSS.escape(h.b)}"]`);if(el)wrapRange(el,h.s,h.e,h.id)}};

/* ---------- views ---------- */
const bar=(title,back,extra='')=>`<div class="bar"><div class="wrap">${back?`<a class="ib" href="#${esc(back)}" aria-label="Back" style="display:grid;place-items:center;text-decoration:none">←</a>`:''}<div class="t">${esc(title)}</div>${extra}</div><div class="prog" id="prog"></div></div>`;

const libraryView=async()=>{
  cur=null;const l=await loadLib();const last=store.get(K.last,null);
  const lastIssue=last&&l.find(x=>x.id===last);
  const years=[...new Set(l.map(x=>x.year))].sort((a,b)=>b-a);
  const body=years.map(y=>`<div class="yr">${gu(y)}</div><div class="issues">${l.filter(x=>x.year===y).sort((a,b)=>b.month-a.month).map(x=>
    `<a class="row" href="#issue-${esc(x.id)}"><span class="cover" aria-hidden="true"></span><span><b>${esc(x.name)}</b><small>${esc((x.titles||[]).join(' · '))}</small></span></a>`).join('')}</div>`).join('');
  app.innerHTML=`<div class="mast"><div class="wrap"><h1>હરિપ્રબોધમ્</h1><p>Mobile edition · single column, large text</p><i></i></div></div>
  <div class="wrap">${lastIssue?`<a class="resume" href="#issue-${esc(lastIssue.id)}"><span style="flex:1"><small>Continue reading where you left off</small><b>${esc(lastIssue.name)}</b></span><span aria-hidden="true">→</span></a>`:''}
  <a class="row" href="#highlights" style="margin-top:14px"><span style="font-size:26px;width:46px;text-align:center" aria-hidden="true">✎</span><span><b>My highlights</b><small>${HL.length?HL.length+(HL.length===1?' highlight':' highlights')+' · search by topic':'Select text while reading to highlight it'}</small></span></a>
  ${body||'<p class="empty">No issues yet.</p>'}<div class="foot">New issues appear here automatically, sorted by year and month.</div></div>`;
  document.title='હરિપ્રબોધમ્';scrollTo(0,0);
};

const blockHTML=(b,bid)=>{
  const x=esc(b.x).replace(/\{\{pg:(\d+)\}\}/g,(m,p)=>`<span class="pg" id="pg-${p}" data-pg="પાન ${gu(p)}"></span>`);
  const cls=b.k==='v'?'v':b.k==='b'?'b':'';
  return `<p${cls?` class="${cls}"`:''} data-b="${bid}">${x}</p>`;
};
const issueView=async(id,target)=>{
  const is=await loadIssue(id);cur=is;store.set(K.last,id);
  const toc=is.articles.map(a=>`<li><a class="tt" href="#issue-${esc(id)}--${esc(a.id)}">${esc(a.title)}</a>
    ${a.subs&&a.subs.length?`<div class="ts">${a.subs.map(esc).join('<br>')}</div>`:''}
    <div class="chips"><span>Pages</span>${(a.pages||[]).map(p=>`<a href="#issue-${esc(id)}--pg-${p}">${p}</a>`).join('')}</div></li>`).join('');
  const arts=is.articles.map(a=>`<section class="art" id="${esc(a.id)}"><h2>${esc(a.title)}</h2>${(a.subs||[]).map(s=>`<div class="sub">${esc(s)}</div>`).join('')}
    <div class="txt">${a.blocks.map((b,i)=>blockHTML(b,a.id+'-'+i)).join('')}</div></section>`).join('');
  const extra=`<button class="ib" data-do="index" aria-label="Contents">☰</button><button class="ib" data-fs="-1" aria-label="Smaller text">A−</button><button class="ib" data-fs="1" aria-label="Larger text">A+</button>`;
  app.innerHTML=bar(is.name,'library',extra)+`<div class="wrap"><div class="ihead"><h1>${esc(is.name)}</h1>${is.vol?`<p>${esc(is.vol)}</p>`:''}</div>
    <h3 style="margin:18px 0 0;color:var(--mute);font-size:15px">Contents</h3><ol class="toc" id="toc">${toc}</ol>${arts}<div class="end">— End of issue —</div></div>`;
  document.title=is.name+' · હરિપ્રબોધમ્';
  paintHL();
  const fr=document.fonts&&document.fonts.ready||Promise.resolve();
  if(!target)fr.then(()=>requestAnimationFrame(()=>{
    if(!target){const p=store.get(K.pos,{})[id];const el=p&&app.querySelector(`[data-b="${CSS.escape(p.b)}"]`);if(el){el.scrollIntoView({block:'start'});scrollBy(0,p.d||0)}else scrollTo(0,0)}
    onScroll();
  }));
};

const hlView=()=>{
  cur=null;let q='',tag='';
  const tags=allTags();
  app.innerHTML=bar('My highlights','library')+`<div class="wrap"><div class="ihead"><h1>My highlights</h1><p>Pick a topic or type a word to search.</p></div>
    <input id="q" type="search" placeholder="Search…" style="width:100%;font-size:17px;min-height:48px;padding:0 14px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);margin:14px 0 10px">
    <div class="chips" id="tf" style="margin:0 0 14px">${tags.map(t=>`<a href="#highlights" data-tag="${esc(t)}" style="padding:0 12px">${esc(t)}</a>`).join('')}</div><div id="hlist"></div></div>`;
  const draw=()=>{
    const ql=q.trim().toLowerCase();
    const list=HL.filter(h=>(!tag||(h.tags||[]).includes(tag))&&(!ql||h.t.toLowerCase().includes(ql)||(h.tags||[]).some(t=>t.toLowerCase().includes(ql)))).sort((a,b)=>b.ts-a.ts);
    $('tf').querySelectorAll('[data-tag]').forEach(a=>{const on=a.dataset.tag===tag;a.style.background=on?'var(--mast)':'';a.style.color=on?'var(--mastInk)':''});
    $('hlist').innerHTML=list.length?list.map(h=>`<div class="row" style="display:block;margin-bottom:12px">
      <div style="font-size:var(--fs);line-height:1.7;text-align:justify">${esc(h.t)}</div>
      <small style="margin-top:8px">${esc(h.name||h.issue)}${h.title?' · '+esc(h.title):''}</small>
      <div class="chips" style="margin:8px 0 0">${(h.tags||[]).map(t=>`<span style="background:var(--bg);border:1px solid var(--line);border-radius:99px;padding:2px 10px;color:var(--ink)">${esc(t)}</span>`).join('')}
      <a href="#issue-${esc(h.issue)}--${esc(h.b)}" style="padding:0 12px;margin-inline-start:auto">Open →</a>
      <a href="#highlights" data-edit="${esc(h.id)}" style="padding:0 12px">Topics</a></div></div>`).join(''):`<p class="empty">${HL.length?'Nothing found for this search.':'No highlights yet. While reading, select some text and tap “Highlight”.'}</p>`;
  };
  $('q').addEventListener('input',e=>{q=e.target.value;draw()});
  app.addEventListener('click',function f(e){
    if(!location.hash.startsWith('#highlights')){app.removeEventListener('click',f);return}
    const t=e.target.closest('[data-tag]');if(t){e.preventDefault();tag=tag===t.dataset.tag?'':t.dataset.tag;draw();return}
    const ed=e.target.closest('[data-edit]');if(ed){e.preventDefault();const h=HL.find(x=>x.id===ed.dataset.edit);if(h)tagSheet([h],()=>hlView(),true)}
  });
  draw();document.title='My highlights';scrollTo(0,0);
};

/* ---------- routing ---------- */
const jump=t=>{const el=/^a\d+-\d+$/.test(t)?app.querySelector(`[data-b="${CSS.escape(t)}"]`):$(t);if(!el)return;
  if(/^a\d+-\d+$/.test(t)){el.scrollIntoView({block:'center'});el.animate&&el.animate([{background:'var(--hl)'},{background:'transparent'}],{duration:1600})}
  else{el.scrollIntoView({block:'start'});if(t.startsWith('pg-'))scrollBy(0,-110)}onScroll()};
const route=async()=>{
  hideAct();closeSheet();
  const h=location.hash.slice(1);
  try{
    if(h==='highlights')return hlView();
    const m=h.match(/^issue-(\d{4}-\d{2})(?:--(.+))?$/);
    if(m){
      if(!(cur&&cur.id===m[1]&&app.querySelector('[data-b]')))await issueView(m[1],!!m[2]);
      if(m[2]){jump(m[2]);history.replaceState(null,'','#issue-'+m[1])}
      return;
    }
    if(h==='library')return await libraryView();
    const last=store.get(K.last,null);
    if(!h&&last){history.replaceState(null,'','#issue-'+last);return await issueView(last)}
    return await libraryView();
  }catch(e){console.error(e);app.innerHTML=bar('હરિપ્રબોધમ્','library')+`<div class="wrap"><p class="empty">This page could not open. Check your internet and try again.</p></div>`}
};

/* ---------- reading position ---------- */
let posT;
const onScroll=()=>{
  const p=$('prog');if(p){const d=document.documentElement,max=d.scrollHeight-innerHeight;p.style.width=(max>0?Math.min(100,scrollY/max*100):0)+'%'}
  if(!cur)return;clearTimeout(posT);posT=setTimeout(()=>{
    const bs=app.querySelectorAll('[data-b]');let pick=null;
    for(const el of bs){const r=el.getBoundingClientRect();if(r.bottom>64){pick={b:el.dataset.b,d:Math.round(64-r.top)};break}}
    if(!pick)return;const all=store.get(K.pos,{});all[cur.id]=pick;store.set(K.pos,all);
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
  if(segs){selSegs=segs;tapHL=null;showAct(`<button data-a="hl">✎ Highlight</button>`)}
  else if(!tapHL)act.classList.remove('on');
},250)});
act.addEventListener('pointerdown',e=>e.preventDefault()); // keep the selection alive
act.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
  if(tapHL){const h=HL.find(x=>x.id===tapHL);hideAct();if(!h)return;
    if(a==='rm'){HL=HL.filter(x=>x.id!==h.id);saveHL();unpaint(h.id);say('Highlight removed')}
    if(a==='tag')tagSheet([h],null,true);
    return}
  const segs=selSegs;if(!segs)return;hideAct();getSelection().removeAllRanges();
  if(a==='hl')tagSheet(addHL(segs));
});
const artOf=b=>cur&&cur.articles.find(a=>a.id===b.split('-')[0]);
const addHL=segs=>{const ts=Date.now();const made=segs.map((g,i)=>({id:ts.toString(36)+i,issue:cur.id,name:cur.name,title:artOf(g.b)?.title||'',b:g.b,s:g.s,e:g.e,t:g.t.trim(),tags:[],ts}));
  HL.push(...made);saveHL();for(const h of made){const el=app.querySelector(`[data-b="${CSS.escape(h.b)}"]`);if(el)wrapRange(el,h.s,h.e,h.id)}return made};
const unpaint=id=>app.querySelectorAll(`mark.hl[data-h="${CSS.escape(id)}"]`).forEach(m=>{const p=m.parentNode;while(m.firstChild)p.insertBefore(m.firstChild,m);p.removeChild(m);p.normalize()});
app.addEventListener('click',e=>{
  const m=e.target.closest('mark.hl');if(!m||!getSelection().isCollapsed)return;
  tapHL=m.dataset.h;const h=HL.find(x=>x.id===tapHL);
  showAct(`<button data-a="tag">Topics${h&&h.tags.length?' ('+h.tags.length+')':''}</button><button data-a="rm">Remove</button>`);
});
document.addEventListener('click',e=>{if(tapHL&&!e.target.closest('mark.hl,#act'))hideAct()});

/* ---------- tag sheet ---------- */
const openSheet=html=>{panel.innerHTML=html;sheet.classList.add('on')};
const closeSheet=()=>{sheet.classList.remove('on');panel.innerHTML=''};
sheet.addEventListener('click',e=>{if(e.target===sheet)closeSheet()});
const tagSheet=(hs,after,editing)=>{
  let chosen=new Set(hs[0].tags||[]);const pool=allTags();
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
    if(x.dataset.x==='ok'){for(const h of hs){const o=HL.find(y=>y.id===h.id);if(o)o.tags=[...chosen]}saveHL();say(chosen.size?'Topics saved':'Highlight saved')}
    closeSheet();if(after)after()});
};

/* ---------- misc clicks ---------- */
document.addEventListener('click',e=>{
  const f=e.target.closest('[data-fs]');if(f){const p=store.get(K.pos,{});setFs(fs+ +f.dataset.fs);if(cur&&p[cur.id]){const el=app.querySelector(`[data-b="${CSS.escape(p[cur.id].b)}"]`);el&&el.scrollIntoView({block:'start'})}return}
  const d=e.target.closest('[data-do="index"]');if(d&&cur){
    openSheet(`<h3>Contents</h3><ol class="toc">${$('toc').innerHTML}</ol><div class="btns" style="grid-template-columns:1fr"><button data-x="close">Close</button></div>`);
    panel.addEventListener('click',ev=>{if(ev.target.closest('a,[data-x]'))closeSheet()},{once:false});}
});
addEventListener('hashchange',route);
route();

/* ---------- offline ---------- */
if('serviceWorker' in navigator){try{navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}}
}
