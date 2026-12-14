# round 47: Full / General readers (AVM-only folders + fax categories hidden for General)
s=open(p).read()
def rep7(a,b):
  global s;assert s.count(a)==1,(a[:80],s.count(a));s=s.replace(a,b)
rep7("const GATED=/(^|\\.)hpaachaman\\.github\\.io$/.test(location.hostname)||localStorage.getItem('hpa.gate')==='1';",
 "const GATED=/(^|\\.)hpaachaman\\.github\\.io$/.test(location.hostname)||localStorage.getItem('hpa.gate')==='1';let GEN=GATED&&store.get('pv.gen',false);")
rep7("if(allowed){store.set('pv.gate',em);","if(allowed){GEN=!!(allowed&&allowed.g==='general');store.set('pv.gen',GEN);store.set('pv.gate',em);")
rep7("const loadPV=async()=>pvIdx||(pvIdx=bkReg(await getJSON('paravani/index.json')));",
 "const avmPV=d=>GEN?{...d,sections:(d.sections||[]).map(x=>({...x,subs:(x.subs||[]).filter(u=>!u.avm)})).filter(x=>x.subs.length)}:d;\nconst loadPV=async()=>pvIdx||(pvIdx=avmPV(bkReg(await getJSON('paravani/index.json'))));")
rep7("const loadFax=async()=>{if(faxIdx)return faxIdx;const d=await getJSON('faxes/index.json');",
 "const loadFax=async()=>{if(faxIdx)return faxIdx;const d=await getJSON('faxes/index.json');if(GEN){const hid=new Set((d.cats||[]).filter(c=>c.avm).map(c=>c.id));d.cats=d.cats.filter(c=>!c.avm);d.faxes=d.faxes.filter(f=>!hid.has(f.cat))}")
rep7("tsvg('paravani')}</span><span style=\"flex:1\"><b>Paravani</b>","tsvg('paravani')}</span><span style=\"flex:1\"><b>${esc(pvTile(pvx))}</b>")
rep7("const libraryView=async(mode)=>{","const pvTile=d=>{const S=(d&&d.sections||[]).filter(x=>x.id!=='akshar');return S.length===1?S[0].name:'Paravani'};\nconst libraryView=async(mode)=>{")
rep7("TT=AK?'Akshar Vani':'Paravani';","TT=AK?'Akshar Vani':pvTile(d0);")
open(p,'w').write(s);print('r47 ok')
s=open(p).read()
rep7("${AK?'':`<p>${d.sections.length} sections · ${pvCount(d)} pravachans</p>`}</div>\n  ${d.sections.map(x=>(AK?'':`<div class=\"yr\">${esc(x.name)}</div>`)",
 "${AK?'':`<p>${d.sections.length>1?d.sections.length+' sections · ':''}${pvCount(d)} pravachans</p>`}</div>\n  ${d.sections.map(x=>(AK||d.sections.length<2?'':`<div class=\"yr\">${esc(x.name)}</div>`)")
open(p,'w').write(s);print('r47b ok')
