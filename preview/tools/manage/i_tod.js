/* ---------- Thought of the day: weekly picker ---------- */
const TODF='tod/picks.json',TODA='tod/picks-avm.json';
const tdISO=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const TDW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const TDS={ab:0,P:null,A:null,st:{},ed:{}};
const tdLoadP=async()=>{const g=async p=>{try{return JSON.parse(await PSync.content(p)).days||{}}catch(e){return {}}};[TDS.P,TDS.A,TDS.U,TDS.UA]=await Promise.all([g(TODF),g(TODA),g('tod/auto.json'),g('tod/auto-avm.json')])};
const tdGet=k=>(TDS.P&&TDS.P[k])||(TDS.A&&TDS.A[k])||null;
const tdUsed=()=>new Set([...Object.values(TDS.P||{}),...Object.values(TDS.A||{})].map(x=>x.t));
const tdSrcs=async d=>{const M=d.getMonth()+1,D=d.getDate(),Y=d.getFullYear();const t1=[],t2=[],t3=[],any=[];
  const by0=(s,u)=>u.id==='guruhari'||s.id==='akshar'?'પ. પૂ. પ્રબોધ સ્વામી મહારાજ':'પ. પૂ. હરિપ્રસાદ સ્વામી મહારાજ';
  try{const pv=await loadPV();for(const s of pv.sections||[])for(const u of s.subs||[])for(const it of u.items||[]){const dt=tdDate((it.sub||'')+' '+(it.title||''));
    const c={id:it.id,y:dt?dt[2]:0,m:dt?dt[0]:0,dd:dt?dt[1]:0,col:s.id==='gosthi'?'Gosthi to AVM Team':u.name,title:it.title,by:by0(s,u),avm:s.id==='gosthi'||!!u.avm};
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
  const avmIds=new Set();try{const pv=await loadPV();for(const s of pv.sections||[])for(const u of s.subs||[])for(const it of u.items||[]){if(s.id==='gosthi'||u.avm)avmIds.add(it.id);const dt=tdDate((it.sub||'')+' '+(it.title||''));if(dt)dated.add(md(dt))}}catch(e){}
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
