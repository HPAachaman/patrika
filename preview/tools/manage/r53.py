# round 53: Thought of the day chosen in Manage (tod/picks*.json) + highlight schedule (tod/auto*.json)
import re
s=open(p).read()
def rep(a,b):
  global s;assert s.count(a)==1,(a[:80],s.count(a));s=s.replace(a,b)
i=s.index('const tdPick=(is,seed)=>{');j=s.index('const tdKey=',i)
src=s[i:j]
a='if(!C.length)return null;const top=Math.max(...C.map(c=>c.s));const T=C.filter(c=>c.s>=top-1);return T[seed%T.length]};'
assert a in src
alls=src.replace('const tdPick=(is,seed)=>{','const tdAll=is=>{').replace(a,'return C.sort((x,y)=>y.s-x.s)};')
J=r"""
const tdChosen=async(auto)=>{const d=new Date();const k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const F=auto?['tod/auto.json','tod/auto-avm.json']:['tod/picks.json','tod/picks-avm.json'];
  for(const f of GEN?[F[0]]:F){if(!CMETA[f]&&GATED)continue;try{const v=(JSON.parse(await cget(f)).days||{})[k];if(v&&!(GEN&&v.avm))return v}catch(e){}}return null};
"""
s=s[:j]+alls+J+s[j:]
rep("const todDay=async()=>{const now=new Date(),M=now.getMonth()+1,D=now.getDate(),Y=now.getFullYear(),dk=tdKey(),g=GEN?1:0;",
 "const todDay=async()=>{const now=new Date(),M=now.getMonth()+1,D=now.getDate(),Y=now.getFullYear(),dk=tdKey(),g=GEN?1:0;\n  {const P=await tdChosen().catch(()=>null);if(P){store.set('pv.tod2',{d:dk,g,...P,pk:1});todNow=P.share;const el=document.querySelector('.tod');if(el)el.outerHTML=todHtml(P);return}}")
rep("  const R={d:dk,g,...(T||{t:null})};store.set('pv.tod2',R);",
 "  if(!T){const A=await tdChosen(1).catch(()=>null);if(A)T=A}\n  const R={d:dk,g,...(T||{t:null})};store.set('pv.tod2',R);")
rep("{const TD=store.get('pv.tod2',null);if(TD&&TD.d===tdKey()&&TD.g===(GEN?1:0)){if(TD.t){tod=todHtml(TD);todNow=TD.share}}else if(!mode)setTimeout(()=>todDay().catch(()=>{}),80)}",
 "{const TD=store.get('pv.tod2',null);if(TD&&TD.d===tdKey()&&TD.g===(GEN?1:0)){if(TD.t){tod=todHtml(TD);todNow=TD.share}if(!mode&&!TD.pk)setTimeout(()=>tdChosen().then(P=>{if(P)todDay()}).catch(()=>{}),150)}else if(!mode)setTimeout(()=>todDay().catch(()=>{}),80)}")
open(p,'w').write(s);print('r53 ok')
