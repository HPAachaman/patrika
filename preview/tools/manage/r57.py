# round 57: search scopes for Pardarshi Paravani and Akshar Vani (own chips)
s=open(p).read()
def rep(a,b):
  global s;assert s.count(a)==1,(a[:80],s.count(a));s=s.replace(a,b)
rep('<button data-scope="pv">Paravani</button><button data-scope="gr">Granths</button>','<button data-scope="pv">Paravani</button><button data-scope="pp">Pardarshi Paravani</button><button data-scope="ak">Akshar Vani</button><button data-scope="gr">Granths</button>')
rep(",pv:'Includes Paravani, Pardarshi Paravani and Akshar Vani.'};",",pv:'Gosthis and Sadhak Shibirs.'};")
rep("sc==='pv'?[...pvBooks(await loadPV()),...(await loadPP().catch(()=>({books:[]}))).books]:",
 "sc==='pv'?pvBooks((d=>({...d,sections:d.sections.filter(x=>x.id!=='akshar')}))(await loadPV())):sc==='ak'?pvBooks((d=>({...d,sections:d.sections.filter(x=>x.id==='akshar')}))(await loadPV())):sc==='pp'?(await loadPP().catch(()=>({books:[]}))).books:")
rep("for(const p of ['pat','sv','pv','gr'])","for(const p of ['pat','sv','pv','pp','ak','gr'])")
rep("if(IX.all.done===4)setup();","if(IX.all.done===6)setup();")
rep("IX.all&&IX.all.done<4?","IX.all&&IX.all.done<6?")
s=s.replace("store.get('pv.sscope2','all');","(s0=>['all','pat','sv','pv','pp','ak','gr'].includes(s0)?s0:'all')(store.get('pv.sscope2','all'));",1)
rep("gr:['નિષ્ઠા','આજ્ઞા','સુહૃદભાવ']};","gr:['નિષ્ઠા','આજ્ઞા','સુહૃદભાવ'],pp:['સરળતા','1982','Dec 1979'],ak:['સેવા','2024','Switzerland']};")
open(p,'w').write(s)
q=p.replace('app.js','index.html');t=open(q).read()
a='.sseg button{flex:none;padding:0 13px}'
assert t.count(a)==1
t=t.replace(a,a+'\n.seg.sseg{display:flex;flex-wrap:wrap;gap:8px;border:0;border-radius:0;overflow:visible}.sseg button{min-height:40px;border:1px solid var(--line);border-radius:99px}')
open(q,'w').write(t)
