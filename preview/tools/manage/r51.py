# round 51: Akshar Vani folders spanning several years: year list first, then that year's items
s=open(p).read()
def rep(a,b):
  global s;assert s.count(a)==1,(a[:80],s.count(a));s=s.replace(a,b)
rep("const pvSubView=async k=>{cur=null;const d=await loadPV();let x,b;for(const s of d.sections)for(const u of s.subs)if(s.id+'-'+u.id===k){x=s;b=u}",
 "const itYear=it=>{const t=tdDate((it.sub||'')+' '+(it.title||''));if(t)return String(t[2]);const m=String(it.sub||'').match(/\\b(19|20)\\d\\d\\b/);return m?m[0]:''};\n"
 "const yrsOf=(x,b)=>x&&x.id==='akshar'&&b.items?[...new Set(b.items.map(itYear))].sort((p,q)=>(q||'0').localeCompare(p||'0')):[];\n"
 "const pvSubView=async k=>{cur=null;const d=await loadPV();let YR=null;if(k.includes('~')){[k,YR]=k.split('~')}let x,b;for(const s of d.sections)for(const u of s.subs)if(s.id+'-'+u.id===k){x=s;b=u}")
rep("  if(b.items){app.innerHTML=bar(b.name,{sub:x.name})",
 "  const YS=b&&b.items?yrsOf(x,b):[];\n"
 "  if(b.items&&YS.length>1&&YR==null){app.innerHTML=bar(b.name,{sub:x.name})+`<div class=\"wrap\"><div class=\"ihead\">${crumbs([['Home','library'],['Akshar Vani','akshar']])}<h1>${esc(b.name)}</h1><p>${esc(x.name)}</p></div>\n"
 "  <div class=\"issues\">${YS.map(y=>`<a class=\"row\" href=\"#pvs-${esc(k)}~${esc(y||'other')}\"><span style=\"flex:1\"><b class=\"en\">${esc(y||'Other')}</b></span><span aria-hidden=\"true\">→</span></a>`).join('')}</div><div class=\"foot\"></div></div>`;document.title=b.name+' · HP Aachaman';return}\n"
 "  if(b.items&&YR!=null){const yy=YR==='other'?'':YR;const IT=b.items.filter(it=>itYear(it)===yy).sort((p,q)=>{const a=tdDate(p.sub),c=tdDate(q.sub);return a&&c?(a[2]-c[2])||(a[0]-c[0])||(a[1]-c[1]):0});const W=((b.items[0]&&b.items[0].sub||'').match(/^(Pravachan|Sabha)/)||[,'Pravachan'])[1];const nm=yy||'Other';\n"
 "    app.innerHTML=bar(nm,{sub:b.name})+`<div class=\"wrap\"><div class=\"ihead\">${crumbs([['Home','library'],['Akshar Vani','akshar'],[b.name,'pvs-'+k]])}<h1>${esc(nm)}</h1><p>${esc(b.name)}</p></div>\n"
 "  <div class=\"issues\">${IT.map((it,ix)=>`<a class=\"row\" href=\"#issue-${esc(it.id)}\"><span style=\"flex:1\"><b>${esc(it.title)}</b><small>${esc(String(it.sub||'').replace(/^(Pravachan|Sabha) \\d+/,()=>W+' '+(ix+1)))}${likeOf(it.id,1)?' · ♥':''}${FAVS.some(f=>f.issue===it.id)?' · ★':''}</small>${libPct(it.id)?`<span class=\"mini\"><i style=\"width:${libPct(it.id)}%\"></i></span>`:''}</span><span aria-hidden=\"true\">→</span></a>`).join('')||'<p class=\"empty\">Nothing here.</p>'}</div><div class=\"foot\"></div></div>`;document.title=nm+' · '+b.name+' · HP Aachaman';return}\n"
 "  if(b.items){app.innerHTML=bar(b.name,{sub:x.name})")
rep("...(u.items.length>1?[[u.name,'pvs-'+x.id+'-'+u.id]]:[])]}",
 "...(u.items.length>1?[[u.name,'pvs-'+x.id+'-'+u.id]]:[]),...(yrsOf(x,u).length>1?(()=>{const y=itYear(u.items.find(i=>i.id===id));return [[y||'Other','pvs-'+x.id+'-'+u.id+'~'+(y||'other')]]})():[])]}")
open(p,'w').write(s);print('r51 ok')
s=open(p).read()
rep("pcoll=pcr.length>1?pcr[pcr.length-1][0]:''","pcoll=(()=>{const c=pcr.filter(x=>!String(x[1]).includes('~'));return c.length>1?c[c.length-1][0]:''})()")
open(p,'w').write(s);print('r51b ok')
