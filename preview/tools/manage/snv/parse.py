import re,json,sys
GD='૦૧૨૩૪૫૬૭૮૯'
g2i=lambda s:int(''.join(str(GD.index(c)) if c in GD else c for c in s))
pages=open('/tmp/snv/raw.txt').read().split('\f')
END=907
out={};pr=0;FN={};fid=0;stream=[]
for pi in range(2,END):
    L=[l for l in pages[pi].split('\n') if not re.fullmatch(r'\s*–\s*\d+\s*–\s*',l)]
    while L and not L[-1].strip():L.pop()
    if not L:continue
    m=re.match(r'સ્વામીની વાતો પ્રકરણ\s*-\s*([૦-૯]+)',L[0])
    if m:
        pr=g2i(m.group(1));out[pr]={'title':L[1].strip(),'vato':[]};L=L[2:];stream.append(('PR',pr))
    else:L=L[1:]
    L=[l for l in L if l.strip()!='॥']
    cut=len(L)
    for i,l in enumerate(L):
        if l.strip()=='1' and i+1<len(L) and '–' in L[i+1]:cut=i;break
    b,f=L[:cut],L[cut:]
    F={};k=None
    for l in f:
        s=l.strip()
        if re.fullmatch(r'\d{1,2}',s):k=int(s);F[k]='';continue
        if k is not None:F[k]=(F[k]+' '+s).strip()
    loc={}
    for k,v in F.items():
        fid+=1;loc[k]=fid;FN[fid]=v
    txt=''
    for l in b:
        l=l.rstrip()
        mm=re.search(r'(?<![0-9])(\d{1,2})$',l)
        if mm and int(mm.group(1)) in loc:
            l=l[:mm.start()]+'⟦%d⟧'%loc[int(mm.group(1))]
        txt+=l+'\n'
    stream.append(('T',txt,pi+1))
# now split stream into vato
pr=0
for s in stream:
    if s[0]=='PR':pr=s[1];continue
    parts=re.split(r'(?m)^\(([૦-૯]+)\)\s*',s[1])
    V=out[pr]['vato']
    if parts[0].strip():
        if V:V[-1]['raw']+=parts[0]
        else:out[pr].setdefault('pre','');out[pr]['pre']+=parts[0]
    for j in range(1,len(parts),2):
        V.append({'n':g2i(parts[j]),'raw':parts[j+1],'page':s[2]})
json.dump({'pr':out,'fn':FN},open('/tmp/snv/parsed.json','w'),ensure_ascii=False)
tot=0
for k,v in out.items():
    ns=[x['n'] for x in v['vato']];bad=[(a,b) for a,b in zip(ns,ns[1:]) if b!=a+1]
    tot+=len(ns);print(k,v['title'],len(ns),ns[-1],bad[:5],repr(v.get('pre',''))[:60])
print('total',tot,'fn',len(FN))
