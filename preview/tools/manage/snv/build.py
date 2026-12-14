import re,json,glob,collections
GD='૦૧૨૩૪૫૬૭૮૯'
g2i=lambda s:int(''.join(str(GD.index(c)) if c in GD else c for c in s))
rawp=json.load(open('/tmp/snv/rawp.json'))
# vocab from current clean SV text + other corpora
voc=collections.Counter()
for f in glob.glob('/tmp/snv/oldsv/sv-*.json')+glob.glob('/home/user/art/issues/*.json'):
    try:j=json.load(open(f))
    except:continue
    if not isinstance(j,dict):continue
    for a in j.get('articles',[]):
        for b in a.get('blocks',[]):
            for w in re.findall(r'[઀-૿]+',b.get('x','')):voc[w]+=1
MARKS=set('ેૈોૌુૂૃંઃ્ાિી')
SUF=set('લો લી લું લા લાં વું વા વી વાં ઠ ત દ ર ડ ઓ'.split())
def fixsp(t):
    t=re.sub(r' +([.,;:])',r'\1',t)
    toks=t.split(' ');o=[]
    for w in toks:
        if o:
            a=o[-1];aw=re.sub(r'^[^઀-૿]+','',a);bw=re.match(r'[઀-૿]+',w)
            bw=bw.group(0) if bw else ''
            if aw and bw and aw[-1] in MARKS and re.fullmatch(r'[઀-૿]+',aw):
                j=aw+bw
                if voc[j]>0 and (voc[aw]==0 or voc[bw]==0 or voc[j]>=min(voc[aw],voc[bw])):
                    o[-1]=a+w;continue
                if voc[aw]==0 and voc[bw]==0 and (len(aw)<=3 or len(bw)<=2):o[-1]=a+w;continue
                if voc[j]>=3 and bw in SUF:o[-1]=a+w;continue
        o.append(w)
    return ' '.join(o)
out={};pr=0;FN={};fid=0;stream=[]
for pi in range(2,907):
    L=[l for l in rawp[str(pi)].split('\n') if not re.fullmatch(r'\s*–\s*\d+\s*–\s*¶?',l)]
    while L and not L[-1].strip():L.pop()
    if not L:continue
    m=re.match(r'સ્વામીની વાતો પ્રકરણ\s*-\s*([૦-૯]+)',L[0])
    if m:
        pr=g2i(m.group(1));out[pr]={'title':fixsp(L[1].replace('¶','').strip()),'vato':[]};L=L[2:];stream.append(('PR',pr))
    else:L=L[1:]
    L=[l for l in L if l.replace('¶','').strip()!='॥']
    cut=len(L)
    for i,l in enumerate(L):
        if l.replace('¶','').strip()=='1' and i+1<len(L) and '–' in L[i+1]:cut=i;break
    b,f=L[:cut],L[cut:]
    if b:b[-1]=b[-1].replace('¶','')
    F={};k=None
    for l in f:
        s=l.replace('¶','').strip()
        if re.fullmatch(r'\d{1,2}',s):k=int(s);F[k]='';continue
        if k is not None:F[k]=(F[k]+' '+s).strip()
    loc={}
    for k2,v in F.items():
        fid+=1;loc[k2]=fid;FN[fid]=v
    txt=''
    for l in b:
        l=l.rstrip();p=''
        if l.endswith('¶'):l=l[:-1].rstrip();p='¶'
        mm=re.search(r'(?<![0-9])(\d{1,2})$',l)
        if mm and int(mm.group(1)) in loc:l=l[:mm.start()].rstrip()+'⟦%d⟧'%loc[int(mm.group(1))]
        elif re.fullmatch(r'\d{1,2}',l.strip()) and int(l.strip()) in loc:l='⟦%d⟧'%loc[int(l.strip())]
        txt+=l+p+'\n'
    stream.append(('T',txt,pi+1))
for s in stream:
    if s[0]=='PR':pr=s[1];continue
    parts=re.split(r'(?m)^\(([૦-૯]+)\)\s*',s[1])
    V=out[pr]['vato']
    if parts[0].strip():
        if V:V[-1]['raw']+=parts[0]
        else:out[pr]['pre']=out[pr].get('pre','')+parts[0]
    for j in range(1,len(parts),2):V.append({'n':g2i(parts[j]),'raw':parts[j+1]})
V=out[8]['vato'];nv=V[:31]
for x in V[31:36]:nv[30]['raw']+='¶\n(%s) '%GD[x['n']]+x['raw']
for i,x in enumerate(V[36:],32):x['n']=i;nv.append(x)
out[8]['vato']=nv
def join_lines(t):
    t=re.sub(r'\n(?=⟦)','',t)        # marker on own line
    t=re.sub(r'\s*\n\s*',' ',t)
    t=re.sub(r' +',' ',t).strip()
    t=re.sub(r'\s+(⟦\d+⟧)',r'\1',t)
    t=re.sub(r'(⟦\d+⟧)\s+([.,;:’”!?])',r'\1\2',t)
    return fixsp(t)
DATE=re.compile(r'^સં ?વત\s')
json.dump({'pr':{k:v for k,v in out.items()},'fn':FN},open('/tmp/snv/parsed3.json','w'),ensure_ascii=False)
# to paragraphs
res={}
for k,v in out.items():
    items=[]
    if v.get('pre','').strip():
        for p in v['pre'].split('¶'):
            p=join_lines(p)
            if p:items.append({'k':'h','x':p})
    for x in v['vato']:
        paras=[p for p in x['raw'].split('¶') if p.strip()]
        bl=[]
        for p in paras:
            lines=[l.strip() for l in p.split('\n') if l.strip()]
            runs=[];cur=None
            for i,l in enumerate(lines):
                isv=('।' in l or '॥' in l) or (cur and cur[0]=='v' and re.fullmatch(r'\([^)]{2,40}\)',l))
                if not isv and i+1<len(lines) and '।' in lines[i+1] and not re.search(r'[.?]$',l) and len(l)<70 and cur and cur[0]=='v':isv=True
                kind='v' if isv else 'p'
                if re.match(r'અર્થ\s*[:ઃ]',l):kind='p';cur=None
                if not cur or cur[0]!=kind:cur=[kind,[]];runs.append(cur)
                cur[1].append(l)
            for kind,ls in runs:
                if kind=='v':bl.append({'k':'v','x':'\n'.join(fixsp(re.sub(r' +',' ',l)) for l in ls)});continue
                t=join_lines('\n'.join(ls))
                if DATE.match(t) and len(t)<120 and re.search(r'\([૦-૯/]+\)$',t):bl.append({'k':'h','x':t});continue
                bl.append({'k':'p','x':t})
        # trailing date header belongs to NEXT vat
        tail=[]
        while bl and bl[-1]['k']=='h':tail.insert(0,bl.pop())
        items.append({'n':x['n'],'bl':bl});items+=tail
    res[k]={'title':v['title'],'items':items}
json.dump({'pr':res,'fn':FN},open('/tmp/snv/built.json','w'),ensure_ascii=False)
print('ok',len(FN))
