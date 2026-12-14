# round 42: granth "vat books" (sv-91+) read one vat per screen
import os
p=os.path.join(sys.argv[1],'preview','app.js');s=open(p).read()
def rep(a,b,cnt=1):
  global s;n=s.count(a);assert n==cnt,(a[:70],n);s=s.replace(a,b)
rep("const isND=x=>isSV(x)&&svNum(x)>=90;","const isND=x=>isSV(x)&&svNum(x)>=90;const isVB=x=>isSV(x)&&svNum(x)>90;")
rep("if(isND(id))return [H];","if(isVB(id))return [H,['Granths','granths']];if(isND(id))return [H];")
rep("const issueName=x=>{if(isND(x))return 'Nididhyaas Vaato';","const issueName=x=>{if(isVB(x)){const i=typeof x==='string'?x:x.id;return BKN[i]||(typeof x==='object'&&x.name)||'Book'}if(isND(x))return 'Nididhyaas Vaato';")
rep("return (isND(is)?'નિદિધ્યાસ વાતો'","return (isVB(is)?(is.theme||is.name):isND(is)?'નિદિધ્યાસ વાતો'")
rep("${isND(cur)?'Nididhyaas Vaato':'Prakaran '+svNum(cur)} · go to vat","${isND(cur)?issueName(cur):'Prakaran '+svNum(cur)} · go to vat")
rep("sec=isND(id)?'nd':","sec=isVB(id)?'granths':isND(id)?'nd':")
rep("if(cur&&isSV(cur)&&a&&/પ્રકરણ/.test(a.title))return 'શ્રી ગુણાતીતાનંદ સ્વામી';","if(cur&&isVB(cur))return cur.by||'';if(cur&&isSV(cur)&&a&&/પ્રકરણ/.test(a.title))return 'શ્રી ગુણાતીતાનંદ સ્વામી';")
rep("♥ Liked vat · Swamini Vato · ${esc(issueName(h.issue))}","♥ Liked vat · ${isVB(h.issue)?'':'Swamini Vato · '}${esc(issueName(h.issue))}")
rep(".then(d=>{if(isBK(id)){BKN[id]=d.name;",".then(d=>{if(isVB(id))BKN[id]=d.name;if(isBK(id)){BKN[id]=d.name;")
open(p,'w').write(s);print('r42 ok')
