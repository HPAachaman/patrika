# round 48: Thought of the day "on this day" (AVM gosthi > Patrika thought > any pravachan; General never AVM)
s=open(p).read()
def rep8(a,b):
  global s;assert s.count(a)==1,(a[:80],s.count(a));s=s.replace(a,b)
JS=r"""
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
const tdKey=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const todHtml=T=>`<div class="tod"><small>Thought of the day</small><a href="#${esc(T.h)}" class="todq">${esc(T.t)}</a>
      <div class="todm"><span>${esc(T.by)}<br>${esc(T.line)}</span><button class="ib" data-tod="1" aria-label="Share as image">${I.share}<span>Share</span></button></div></div>`;
const todDay=async()=>{const now=new Date(),M=now.getMonth()+1,D=now.getDate(),Y=now.getFullYear(),dk=tdKey(),g=GEN?1:0;
  const t1=[],t2=[],t3=[];
  try{const pv=await loadPV();for(const s of pv.sections||[])for(const u of s.subs||[]){if(GEN&&(s.id==='gosthi'||u.avm))continue;for(const it of u.items||[]){const dt=tdDate((it.sub||'')+' '+(it.title||''));if(!dt||dt[0]!==M||dt[1]!==D)continue;
    (s.id==='gosthi'?t1:t3).push({id:it.id,y:dt[2],col:s.id==='gosthi'?'Gosthi to AVM Team':u.name,title:it.title,by:u.id==='guruhari'||s.id==='akshar'?'પ. પૂ. પ્રબોધ સ્વામી મહારાજ':'પ. પૂ. હરિપ્રસાદ સ્વામી મહારાજ'})}}}catch(e){}
  try{const pp=await loadPP();for(const f of pp.folders||[])for(const it of f.items||[]){const dt=tdDate(it.sub);if(dt&&dt[0]===M&&dt[1]===D)t3.push({id:it.id,y:dt[2],col:'Pardarshi Paravani',title:it.title,by:'પ. પૂ. હરિપ્રસાદ સ્વામી મહારાજ'})}}catch(e){}
  try{const l=await loadLib(true),ex=await loadExtras();for(const t of ex.thoughts||[]){if(!l.some(x=>x.id===t.issue))continue;const is=await loadIssue(t.issue);const a=articleOf(is,t.b);const dt=tdDate((a.subs||[]).join(' '));
    if(dt&&dt[0]===M&&dt[1]===D)t2.push({pat:1,t:t.t,h:'issue-'+t.issue+'--'+t.b,by:guBy(a)||shortSwami(a),line:shortDate(a,is),share:{t:t.t,title:a.title,name:spokenOf(a,is),by:guBy(a)}})}}catch(e){}
  let T=null;
  for(const L of [t1,t2,t3]){if(T)break;const o=L.map((x,i)=>L[(i+Y)%L.length]);
    for(const c of o){if(c.pat){T=c;break}try{const is=await loadIssue(c.id);const k=tdPick(is,Y+D);if(!k)continue;const by=is.by||BKBY[c.id]||c.by;const line=D+' '+TDM[M]+' '+c.y+' · '+c.col;
      T={t:k.t,h:'issue-'+c.id+'--'+k.b,by,line,share:{t:k.t,title:c.title||c.col,name:line,by}};break}catch(e){}}}
  const R={d:dk,g,...(T||{t:null})};store.set('pv.tod2',R);
  if(T){todNow=T.share;const el=document.querySelector('.tod');if(el)el.outerHTML=todHtml(T)}};
"""
rep8("const libraryView=async(mode)=>{",JS+"const libraryView=async(mode)=>{")
rep8("todNow={t:t.t,title:a.title,name:spokenOf(a,is),by:guBy(a)}}catch(e){}}",
 "todNow={t:t.t,title:a.title,name:spokenOf(a,is),by:guBy(a)}}catch(e){}}\n  {const TD=store.get('pv.tod2',null);if(TD&&TD.d===tdKey()&&TD.g===(GEN?1:0)){if(TD.t){tod=todHtml(TD);todNow=TD.share}}else if(!mode)setTimeout(()=>todDay().catch(()=>{}),80)}")
open(p,'w').write(s)
s=open(p).read()
rep8("const m=h.match(/^issue-(\\d{4}-\\d{2}|sv-\\d{2}|bk-[a-z0-9-]+)(?:--(.+))?$/);","const m=h.match(/^issue-(\\d{4}-\\d{2}|sv-\\d{2}|bk-[a-z0-9]+(?:-[a-z0-9]+)*)(?:--(.+))?$/);")
open(p,'w').write(s);print('r48 ok')
