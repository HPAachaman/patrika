{
'use strict';
const $=id=>document.getElementById(id);
const app=$('app'),act=$('act'),sheet=$('sheet'),panel=$('panel'),toast=$('toast');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const gu=n=>String(n).replace(/\d/g,d=>'૦૧૨૩૪૫૬૭૮૯'[d]);
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const K={seen:'patrika.seen',theme:'patrika.theme',fs:'patrika.fs',pos:'patrika.pos',last:'patrika.last',hl:'patrika.hl',tags:'patrika.tags'};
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
const loadLib=async(force)=>{if(force||!lib){lib=await getJSON('issues/index.json');
  let seen=store.get(K.seen,null);
  if(!seen){seen=lib.slice(1).map(x=>x.id);store.set(K.seen,seen)} // first visit: only the newest issue counts as new
}return lib};
let extras=null;
const loadExtras=async()=>{if(!extras){try{extras=await getJSON('issues/extras.json')}catch(e){extras={thoughts:[],prasangs:[]}}}return extras};
const plain=x=>String(x||'').replace(/\{\{pg:\d+\}\}/g,'');
const swamiOf=a=>{const l=(a.subs||[]).find(x=>/આશિષ/.test(x));return l?l.replace(/^\s*આશિષ\s*:\s*/,''):(a.subs||[]).slice(-1)[0]||''};
const articleOf=(is,b)=>is.articles.find(a=>a.id===String(b).split('-')[0]);
const spokenOf=(a,is)=>{const l=a&&(a.subs||[]).find(x=>/^\s*તા\./.test(x));return l?l.trim():(is?is.name:'')};
const todayIndex=n=>{const d=new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)%n};
const isNew=id=>{const s=store.get(K.seen,[]);return !s.includes(id)};
const markSeen=id=>{const s=store.get(K.seen,[]);if(!s.includes(id)){s.push(id);store.set(K.seen,s)}};
const pct=id=>{const p=store.get(K.pos,{})[id];return p&&p.pc||0};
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

let todNow=null;
const libraryView=async()=>{
  cur=null;const l=await loadLib(true);const fresh=l.filter(x=>isNew(x.id));const last=store.get(K.last,null);
  const lastIssue=last&&l.find(x=>x.id===last);
  const years=[...new Set(l.map(x=>x.year))].sort((a,b)=>b-a);
  const body=years.map(y=>`<div class="yr">${gu(y)}</div><div class="issues">${l.filter(x=>x.year===y).sort((a,b)=>b.month-a.month).map(x=>
    `<a class="row" href="#issue-${esc(x.id)}"><span class="cover" aria-hidden="true"></span><span style="flex:1"><b>${esc(x.name)}${isNew(x.id)?'<span class="new">New</span>':''}</b><small>${esc((x.titles||[]).join(' · '))}</small>${pct(x.id)?`<span class="mini" aria-label="${pct(x.id)}% read"><i style="width:${pct(x.id)}%"></i></span>`:''}</span>${pct(x.id)?`<small class="pc">${pct(x.id)>=99?'Read':pct(x.id)+'%'}</small>`:''}</a>`).join('')}</div>`).join('');
  const ex=await loadExtras();let tod='';
  const pool=ex.thoughts.filter(t=>l.some(x=>x.id===t.issue));
  if(pool.length){const t=pool[todayIndex(pool.length)];try{const is=await loadIssue(t.issue);const a=articleOf(is,t.b);
    tod=`<div class="tod"><small>Thought of the day</small><a href="#issue-${esc(t.issue)}--${esc(t.b)}" class="todq">${esc(t.t)}</a>
      <div class="todm"><span>${esc(swamiOf(a))}<br>${esc(a.title)} · ${esc(spokenOf(a,is))}</span><button class="ib" data-tod="1" aria-label="Share as image">Share</button></div></div>`;
    todNow={t:t.t,title:a.title,name:spokenOf(a,is)}}catch(e){}}
  app.innerHTML=`<div class="mast"><div class="wrap"><h1>હરિપ્રબોધમ્ આચમન</h1><p>Patrika Reading Must</p><i></i></div></div>
  <div class="wrap">${tod}${fresh.length?`<a class="resume newbar" href="#issue-${esc(fresh[0].id)}"><span style="flex:1"><small>New issue is here</small><b>${esc(fresh[0].name)}</b></span><span aria-hidden="true">→</span></a>`:''}${lastIssue&&!fresh.some(x=>x.id===lastIssue.id)?`<a class="resume" href="#issue-${esc(lastIssue.id)}"><span style="flex:1"><small>Continue reading where you left off · ${pct(lastIssue.id)}% read</small><b>${esc(lastIssue.name)}</b></span><span aria-hidden="true">→</span></a>`:''}
  <a class="row" href="#highlights" style="margin-top:14px"><span style="font-size:26px;width:46px;text-align:center" aria-hidden="true">✎</span><span><b>My highlights</b><small>${HL.length?HL.length+(HL.length===1?' highlight':' highlights')+' · search by topic':'Select text while reading to highlight it'}</small></span></a>
  <div class="two"><a class="row" href="#search"><span class="ico" aria-hidden="true">⌕</span><span><b>Search</b><small>Every issue</small></span></a><a class="row" href="#prasang"><span class="ico" aria-hidden="true">❦</span><span><b>Prasang index</b><small>${ex.prasangs.length} stories</small></span></a></div>
  ${body||'<p class="empty">No issues yet.</p>'}<div class="foot">New issues appear here automatically, sorted by year and month.</div></div>`;
  document.title='HP Aachaman';scrollTo(0,0);
};

const blockHTML=(b,bid)=>{
  const x=esc(b.x).replace(/\{\{pg:(\d+)\}\}/g,(m,p)=>`<span class="pg" id="pg-${p}" data-pg="પાન ${gu(p)}"></span>`);
  const cls=b.k==='v'?'v':b.k==='b'?'b':b.k==='h'?'h':'';
  return `<p${cls?` class="${cls}"`:''} data-b="${bid}">${x}</p>`;
};
const issueView=async(id,target)=>{
  const is=await loadIssue(id);cur=is;store.set(K.last,id);markSeen(id);
  const toc=is.articles.map(a=>`<li><a class="tt" href="#issue-${esc(id)}--${esc(a.id)}">${esc(a.title)}</a>
    ${a.subs&&a.subs.length?`<div class="ts">${a.subs.map(esc).join('<br>')}</div>`:''}
    <div class="chips"><span>Pages</span>${(a.pages||[]).map(p=>`<a href="#issue-${esc(id)}--pg-${p}">${p}</a>`).join('')}</div></li>`).join('');
  const arts=is.articles.map(a=>`<section class="art" id="${esc(a.id)}"><h2>${esc(a.title)}</h2>${(a.subs||[]).map(s=>`<div class="sub">${esc(s)}</div>`).join('')}<button class="lnk" data-link="${esc(a.id)}">↗ Share link to this article</button>
    <div class="txt">${a.blocks.map((b,i)=>blockHTML(b,a.id+'-'+i)).join('')}</div></section>`).join('');
  const extra=`<button class="ib" data-do="index" aria-label="Contents">☰</button><button class="ib" data-do="speak" aria-label="Read aloud">🔊</button><span class="pct" id="pct" aria-live="off"></span><button class="ib" data-do="look" aria-label="Text size and theme">Aa</button>`;
  app.innerHTML=bar(is.name,'library',extra)+`<div class="wrap"><div class="ihead"><h1>${esc(is.name)}</h1>${is.vol?`<p>${esc(is.vol)}</p>`:''}</div>
    <h3 style="margin:18px 0 0;color:var(--mute);font-size:15px">Contents</h3><ol class="toc" id="toc">${toc}</ol>${arts}<div class="end">— End of issue —</div></div>`;
  document.title=is.name+' · HP Aachaman';
  paintHL();
  const fr=document.fonts&&document.fonts.ready||Promise.resolve();
  if(!target)fr.then(()=>requestAnimationFrame(()=>{
    if(!target){const p=store.get(K.pos,{})[id];const el=p&&app.querySelector(`[data-b="${CSS.escape(p.b)}"]`);if(el){el.scrollIntoView({block:'start'});scrollBy(0,p.d||0)}else scrollTo(0,0)}
    onScroll();
  }));
};

const searchView=()=>{
  cur=null;
  app.innerHTML=bar('Search','library')+`<div class="wrap"><div class="ihead"><h1>Search</h1><p>Find a word or phrase in every issue.</p></div>
    <input id="sq" type="search" placeholder="Type a Gujarati word…" autocomplete="off" style="width:100%;font-size:18px;min-height:50px;padding:0 14px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);margin:14px 0 6px">
    <p class="hint" id="sinfo" style="color:var(--mute);font-size:14px;margin:4px 0 12px"></p><div id="sres"></div></div>`;
  let all=null,t;
  const load=async()=>{if(all)return all;const l=await loadLib();all=[];for(const x of l){try{const is=await loadIssue(x.id);for(const a of is.articles)a.blocks.forEach((b,i)=>all.push({is,a,b:a.id+'-'+i,x:plain(b.x)}))}catch(e){}}return all};
  const run=async()=>{const q=$('sq').value.trim();const info=$('sinfo'),res=$('sres');
    if(q.length<2){info.textContent='Type at least 2 letters.';res.innerHTML='';return}
    info.textContent='Searching…';const rows=await load();if($('sq').value.trim()!==q)return;
    const ql=q.toLowerCase();const hits=[];let total=0;
    for(const r of rows){const xl=r.x.toLowerCase();let i=xl.indexOf(ql);if(i<0)continue;let c=0;while(i>=0){c++;i=xl.indexOf(ql,i+ql.length)}total+=c;hits.push(r)}
    info.textContent=hits.length?`Found ${total} times in ${hits.length} paragraphs`:'Nothing found. Try a shorter word.';
    res.innerHTML=hits.slice(0,200).map(r=>{const i=r.x.toLowerCase().indexOf(ql);let st=Math.max(0,i-70),en=Math.min(r.x.length,i+q.length+110);if(st>0){const k=r.x.lastIndexOf(' ',st);st=k<0?0:k+1}if(en<r.x.length){const k=r.x.indexOf(' ',en);en=k<0?r.x.length:k}
      const snip=(st?'…':'')+esc(r.x.slice(st,i))+'<mark class="hl">'+esc(r.x.slice(i,i+q.length))+'</mark>'+esc(r.x.slice(i+q.length,en))+(en<r.x.length?'…':'');
      return `<a class="row hit" href="#issue-${esc(r.is.id)}--${esc(r.b)}"><span><small>${esc(r.is.name)} · ${esc(r.a.title)}</small><span class="snip">${snip}</span></span></a>`}).join('')+(hits.length>200?'<p class="empty">Showing the first 200. Add another word to narrow it down.</p>':'');
  };
  $('sq').addEventListener('input',()=>{clearTimeout(t);t=setTimeout(run,250)});
  const prev=store.get('patrika.lastq','');if(prev){$('sq').value=prev;run()}
  $('sq').addEventListener('change',()=>store.set('patrika.lastq',$('sq').value.trim()));
  document.title='Search · HP Aachaman';scrollTo(0,0);setTimeout(()=>{try{$('sq').focus()}catch(e){}},50);
};
const prasangView=async()=>{
  cur=null;const ex=await loadExtras();const l=await loadLib();
  const groups=l.map(x=>({x,items:ex.prasangs.filter(p=>p.issue===x.id)})).filter(g=>g.items.length);
  const parts=[];for(const g of groups){let is=null;try{is=await loadIssue(g.x.id)}catch(e){}
    parts.push(`<div class="yr" style="font-size:20px">${esc(g.x.name)}</div><ol class="plist">${g.items.map(p=>{const a=is&&articleOf(is,p.b);
      return `<li><a href="#issue-${esc(p.issue)}--${esc(p.b)}"><b>${esc(p.title)}</b><small>${esc(a?a.title:'')}</small></a></li>`}).join('')}</ol>`)}
  app.innerHTML=bar('Prasang index','library')+`<div class="wrap"><div class="ihead"><h1>Prasang index</h1><p>Every પ્રસંગ (story) in the issues. Tap one to read it.</p></div>${parts.join('')||'<p class="empty">No stories listed yet.</p>'}<div class="foot"></div></div>`;
  document.title='Prasang index · HP Aachaman';scrollTo(0,0);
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
  hideAct();closeSheet();stopSpeak();
  const h=location.hash.slice(1);
  try{
    if(h==='highlights')return hlView();
    if(h==='search')return searchView();
    if(h==='prasang')return await prasangView();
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
  const p=$('prog');let pc=0;if(p){const d=document.documentElement,max=d.scrollHeight-innerHeight;pc=max>0?Math.min(100,Math.round(scrollY/max*100)):0;p.style.width=pc+'%';const t=$('pct');if(t)t.textContent=pc+'%'}
  if(!cur)return;clearTimeout(posT);posT=setTimeout(()=>{
    const bs=app.querySelectorAll('[data-b]');let pick=null;
    for(const el of bs){const r=el.getBoundingClientRect();if(r.bottom>64){pick={b:el.dataset.b,d:Math.round(64-r.top)};break}}
    if(!pick)return;const all=store.get(K.pos,{});pick.pc=pc;all[cur.id]=pick;store.set(K.pos,all);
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
    if(a==='rm'){HL=HL.filter(x=>x.id!==h.id);saveHL();unpaint(h.id);say('Highlight removed')}
    if(a==='tag')tagSheet([h],null,true);
    if(a==='share')shareQuote(h.t,{title:h.title,name:(cur&&cur.id===h.issue)?spokenOf(artOf(h.b),cur):h.name});
    return}
  const segs=selSegs;if(!segs)return;hideAct();getSelection().removeAllRanges();
  if(a==='hl')tagSheet(addHL(segs));
  if(a==='share')shareQuote(segs.map(g=>g.t.trim()).filter(Boolean).join('\n'),{title:artOf(segs[0].b)?.title,name:spokenOf(artOf(segs[0].b),cur)});
});
const artOf=b=>cur&&cur.articles.find(a=>a.id===b.split('-')[0]);
const addHL=segs=>{const ts=Date.now();const made=segs.map((g,i)=>({id:ts.toString(36)+i,issue:cur.id,name:cur.name,title:artOf(g.b)?.title||'',b:g.b,s:g.s,e:g.e,t:g.t.trim(),tags:[],ts}));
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

/* ---------- text size and theme ---------- */
const lookSheet=()=>{
  openSheet(`<h3>Text size and theme</h3>
  <p class="hint">Text size</p><div class="btns" style="grid-template-columns:1fr auto 1fr;align-items:center"><button data-fs="-1" aria-label="Smaller text" style="font-size:15px">A−</button><b style="padding:0 10px">${fs}</b><button data-fs="1" aria-label="Larger text" style="font-size:22px">A+</button></div>
  <p class="hint" style="margin-top:16px">Theme</p><div class="themes">${THEMES.map(([k,l])=>`<button data-theme-set="${k}" class="sw sw-${k}${theme===k?' on':''}" aria-pressed="${theme===k}"><span>ક</span>${l}</button>`).join('')}</div>
  <div class="btns" style="grid-template-columns:1fr;margin-top:16px"><button data-x="close">Done</button></div>`);
  panel.querySelector('[data-x="close"]').addEventListener('click',closeSheet);
};

/* ---------- share a quote as an image ---------- */
let logoImg=null;const logo=()=>logoImg||(logoImg=new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src='icon-192.png'}));
const wrapLines=(ctx,text,W)=>{const out=[];for(const para of text.split('\n')){const words=para.split(/\s+/).filter(Boolean);let line=[];
  for(const w of words){if(line.length&&ctx.measureText([...line,w].join(' ')).width>W){out.push({w:line,last:false});line=[w]}else line.push(w)}
  if(line.length)out.push({w:line,last:true});out.push(null)}out.pop();return out};
const quoteImage=async(text,meta)=>{
  let size=text.length>500?40:text.length>220?46:54;
  try{await document.fonts.load(`${size}px "Noto Sans Gujarati"`,text);await document.fonts.load('700 36px "Noto Serif Gujarati"','હરિ')}catch(e){}
  const W=1080,P=96,c=document.createElement('canvas');let ctx=c.getContext('2d'),lines,LH;
  for(;;){ctx.font=`${size}px "Noto Sans Gujarati", sans-serif`;lines=wrapLines(ctx,text,W-2*P);LH=Math.round(size*1.7);if(lines.length*LH<4200||size<=30)break;size-=4}
  const top=230,foot=250,H=Math.max(1080,top+lines.length*LH+foot);
  c.width=W;c.height=H;ctx=c.getContext('2d');
  const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#7a1530');g.addColorStop(1,'#4a0a14');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.strokeStyle='#d9a441';ctx.lineWidth=4;ctx.strokeRect(36,36,W-72,H-72);
  ctx.fillStyle='#e8b450';ctx.font='700 220px Georgia, serif';ctx.fillText('“',P-14,top+40);
  ctx.fillStyle='#fff6ea';ctx.font=`${size}px "Noto Sans Gujarati", sans-serif`;
  const free=H-top-foot-lines.length*LH;let y=top+Math.max(0,free/2)+size;
  for(const ln of lines){if(ln){const ws=ln.w;if(ln.last||ws.length<2)ctx.fillText(ws.join(' '),P,y);else{const ww=ws.map(w=>ctx.measureText(w).width);const gap=(W-2*P-ww.reduce((a,b)=>a+b,0))/(ws.length-1);let x=P;ws.forEach((w,i)=>{ctx.fillText(w,x,y);x+=ww[i]+gap})}}y+=LH}
  ctx.fillStyle='#d9a441';ctx.fillRect(P,H-foot+20,120,4);
  ctx.fillStyle='#fff6ea';ctx.font='700 36px "Noto Serif Gujarati", serif';ctx.fillText(meta.title||'',P,H-foot+90);
  ctx.fillStyle='#e9c9b8';ctx.font='30px "Noto Sans Gujarati", sans-serif';wrapLines(ctx,meta.name||'',W-2*P-160).filter(Boolean).slice(0,2).forEach((ln,i)=>ctx.fillText(ln.w.join(' '),P,H-foot+140+i*42,W-2*P-160));
  const L=await logo();if(L)ctx.drawImage(L,W-P-130,H-foot+40,130,130);
  return new Promise(r=>c.toBlob(r,'image/png'));
};
const shareQuote=async(text,meta)=>{
  if(!text.trim())return;say('Making the image…',1500);getSelection().removeAllRanges();
  const blob=await quoteImage(text.trim(),meta||{});if(!blob){say('Could not make the image');return}
  const file=new File([blob],'hp-aachaman-quote.png',{type:'image/png'});const url=URL.createObjectURL(blob);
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
  try{const before=(lib||[]).map(x=>x.id).join();const l=await loadLib(true);if(before&&l.map(x=>x.id).join()!==before){const n=l.find(x=>isNew(x.id));if(n){say('New issue: '+n.name+' (see Library)',5000)}if(!cur)libraryView()}}catch(e){}});

/* ---------- read aloud ---------- */
const TTS=window.speechSynthesis;let spk=null; // {els,i,c,chunks,rate,voice,deva,paused}
const voices=()=>{try{return TTS?TTS.getVoices():[]}catch(e){return[]}};
const pickVoice=()=>{const v=voices();return{gu:v.find(x=>/^gu/i.test(x.lang)),hi:v.find(x=>/^hi/i.test(x.lang))}};
if(TTS)try{TTS.onvoiceschanged=()=>{}}catch(e){}
const toDeva=t=>t.replace(/[\u0A80-\u0AFF]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x180));
const chunksOf=t=>{const out=[];for(const s of t.split(/(?<=[.!?।…’”])\s+/)){let x=s.trim();while(x.length>220){let k=x.lastIndexOf(' ',220);if(k<60)k=220;out.push(x.slice(0,k));x=x.slice(k).trim()}if(x)out.push(x)}return out};
const player=$('player');
const drawPlayer=()=>{if(!spk){player.classList.remove('on');player.innerHTML='';return}
  player.innerHTML=`<button data-sp="toggle" aria-label="${spk.paused?'Play':'Pause'}">${spk.paused?'▶':'❚❚'}</button><span class="pl">${spk.paused?'Paused':'Reading aloud'}${spk.deva?' · Hindi voice':''}</span><button data-sp="rate" aria-label="Speed">${spk.rate}×</button><button data-sp="stop" aria-label="Stop">■</button>`;
  player.classList.add('on')};
const mark=()=>{app.querySelectorAll('.speaking').forEach(e=>e.classList.remove('speaking'));const el=spk&&spk.els[spk.i];if(!el)return;el.classList.add('speaking');
  const r=el.getBoundingClientRect();if(r.top<70||r.top>innerHeight*0.6)el.scrollIntoView({block:'start',behavior:'smooth'})};
const speakNext=()=>{
  if(!spk||spk.paused)return;
  while(spk.i<spk.els.length&&spk.c>=spk.chunks.length){spk.i++;spk.c=0;spk.chunks=spk.els[spk.i]?chunksOf(spk.els[spk.i].textContent):[];if(spk.chunks.length)mark()}
  if(spk.i>=spk.els.length){stopSpeak();say('Finished reading this issue');return}
  const u=new SpeechSynthesisUtterance(spk.deva?toDeva(spk.chunks[spk.c]):spk.chunks[spk.c]);
  u.lang=spk.deva?'hi-IN':'gu-IN';if(spk.voice)u.voice=spk.voice;u.rate=spk.rate;
  const my=spk.token;
  u.onend=()=>{if(!spk||spk.token!==my||spk.paused)return;spk.c++;speakNext()};
  u.onerror=e=>{if(!spk||spk.token!==my||spk.paused)return;if(e.error==='interrupted'||e.error==='canceled')return;spk.c++;speakNext()};
  TTS.speak(u);
};
const stopSpeak=()=>{if(spk){spk.token=-1;spk=null;try{TTS.cancel()}catch(e){}app.querySelectorAll('.speaking').forEach(e=>e.classList.remove('speaking'))}drawPlayer()};
const startSpeak=(deva,voice)=>{
  if(!cur)return;const els=[...app.querySelectorAll('[data-b]')];
  let i=els.findIndex(el=>el.getBoundingClientRect().bottom>80);if(i<0)i=0;
  try{TTS.cancel()}catch(e){}
  spk={els,i,c:0,chunks:chunksOf(els[i].textContent),rate:store.get('patrika.rate',1),voice,deva,paused:false,token:Date.now()};
  mark();drawPlayer();speakNext();
};
const speakClick=async()=>{
  if(!TTS){openSheet(`<h3>Read aloud</h3><p class="hint">This browser can't read text aloud. Try Chrome on Android or Safari on iPhone.</p><div class="btns" style="grid-template-columns:1fr"><button data-x="close">OK</button></div>`);panel.querySelector('[data-x]').onclick=closeSheet;return}
  if(spk){spk.paused=!spk.paused;if(spk.paused){spk.token=-1;try{TTS.cancel()}catch(e){}}else{spk.token=Date.now();speakNext()}drawPlayer();return}
  if(!voices().length)await new Promise(r=>setTimeout(r,500));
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
  if(a==='toggle')return speakClick();
  if(a==='rate'){const rs=[0.8,1,1.2,1.4];spk.rate=rs[(rs.indexOf(spk.rate)+1)%rs.length];store.set('patrika.rate',spk.rate);spk.token=Date.now();try{TTS.cancel()}catch(err){}setTimeout(()=>{if(spk&&!spk.paused)speakNext()},60);drawPlayer()}});
addEventListener('pagehide',stopSpeak);

/* ---------- misc clicks ---------- */
document.addEventListener('click',e=>{
  const f=e.target.closest('[data-fs]');if(f){const p=store.get(K.pos,{});setFs(fs+ +f.dataset.fs);if(sheet.classList.contains('on')&&panel.querySelector('.themes'))lookSheet();if(cur&&p[cur.id]){const el=app.querySelector(`[data-b="${CSS.escape(p[cur.id].b)}"]`);el&&el.scrollIntoView({block:'start'})}return}
  const td=e.target.closest('[data-tod]');if(td&&todNow){shareQuote(todNow.t,{title:todNow.title,name:todNow.name});return}
  const ln=e.target.closest('[data-link]');if(ln&&cur){const a=cur.articles.find(x=>x.id===ln.dataset.link);const url=location.origin+location.pathname+'#issue-'+cur.id+'--'+ln.dataset.link;
    const title=(a?a.title:'')+' · '+cur.name;
    (async()=>{try{if(navigator.share){await navigator.share({title,text:title,url});return}}catch(err){if(err&&err.name==='AbortError')return}
      try{await navigator.clipboard.writeText(url);say('Link copied. Paste it in WhatsApp.')}catch(err){say(url,8000)}})();return}
  if(e.target.closest('[data-do="speak"]')){speakClick();return}
  const lk=e.target.closest('[data-do="look"]');if(lk){lookSheet();return}
  const th=e.target.closest('[data-theme-set]');if(th){setTheme(th.dataset.themeSet);lookSheet();return}
  const d=e.target.closest('[data-do="index"]');if(d&&cur){
    openSheet(`<h3>Contents</h3><ol class="toc">${$('toc').innerHTML}</ol><div class="btns" style="grid-template-columns:1fr"><button data-x="close">Close</button></div>`);
    panel.addEventListener('click',ev=>{if(ev.target.closest('a,[data-x]'))closeSheet()},{once:false});}
});
addEventListener('hashchange',route);
route();

/* ---------- offline ---------- */
if('serviceWorker' in navigator){try{navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}}
}
