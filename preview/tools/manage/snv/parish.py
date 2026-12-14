import re,json,sys
sys.path.insert(0,'/tmp/snv/tools')
pages=open('/tmp/snv/raw.txt').read().split('\f')
exec(open('/tmp/snv/tools/fixsp.py').read())
GD='૦૧૨૩૪૫૬૭૮૯'
g2i=lambda s:int(''.join(str(GD.index(c)) for c in s))
REF=re.compile(r'([૦-૯]{1,2})/([૦-૯]{1,3}(?:\s*-\s*[૦-૯]{1,3})*)')
REFTAIL=re.compile(r'[\s;,.]*((?:[૦-૯]{1,2}/[૦-૯]{1,3}(?:\s*-\s*[૦-૯]{1,3})*[\s;,-]*)+)\s*;?\s*$')
def refs(s):
    out=[]
    for m in REF.finditer(s):
        p=g2i(m.group(1))
        for v in re.split(r'\s*-\s*',m.group(2)):out.append([p,g2i(v)])
    return out
def body(a,b,skip_title=True):
    L=[]
    for i in range(a,b+1):
        ls=[l for l in pages[i].split('\n') if l.strip() and not re.fullmatch(r'\s*–\s*\d+\s*–\s*',l)]
        if ls and (ls[0].startswith('સ્વામીની વાતો') or ls[0].startswith('પરિશિષ્ટ')):ls=ls[1:]
        L+=ls
    # drop title block lines up to ॥ and the italic intro in parentheses
    if '॥' in [l.strip() for l in L[:6]]:
        k=[l.strip() for l in L].index('॥');L=L[k+1:]
    return L
F=lambda s:fixsp(re.sub(r'\s+',' ',s).strip())
R={}
# P2 shabdarth
L=body(911,947);E=[]
for l in L:
    m=re.match(r'^([^–]{1,45}?)\s+–\s+(.*)$',l)
    if m and not REF.match(l):E.append([m.group(1),m.group(2)])
    elif E:E[-1][1]+=' '+l
sh={}
for w,m in E:
    w=F(w);t=re.sub(r'\s+',' ',m).strip();mm=REFTAIL.search(t);r=refs(mm.group(1)) if mm else []
    if mm:t=t[:mm.start()]
    t=F(t).rstrip(' ;,')
    k=re.sub(r'\W','',w)
    if k in sh:
        if r and not sh[k]['r']:sh[k].update(m=t,r=r)
        elif r:sh[k]['r']+= [x for x in r if x not in sh[k]['r']]
        continue
    sh[k]={'w':w,'m':t,'r':r}
R['shabd']=list(sh.values())
# P3 lists, P7 prasangs  ("head :- text refs;")
def colon_entries(a,b):
    L=body(a,b);E=[]
    for l in L:
        m=re.match(r'^([^:]{1,60}?)\s*:-\s*(.*)$',l)
        if m:E.append([m.group(1),m.group(2)])
        elif E:E[-1][1]+=' '+l
    out={};
    for w,t in E:
        t=re.sub(r'\s+',' ',t).strip();mm=REFTAIL.search(t);r=refs(mm.group(1)) if mm else []
        if mm:t=t[:mm.start()]
        w=F(w);t=F(t).rstrip(' ;,');k=re.sub(r'\W','',w)
        if k in out:
            if len(t)>len(out[k]['t'])+20 and not r:pass
            for x in r:
                if x not in out[k]['r']:out[k]['r'].append(x)
            continue
        out[k]={'w':w,'t':t,'r':r}
    return list(out.values())
R['lists']=colon_entries(948,953)
R['prasang']=colon_entries(977,985)
# P4 people, P8 topics: "name (note) refs"
def line_entries(a,b,note=True):
    L=body(a,b);E=[]
    for l in L:
        if E and (REF.match(l.strip()) or re.search(r'[-;]\s*$',E[-1]) or (not REFTAIL.search(E[-1]) and not (len(E[-1].strip())<=25 and '(' not in E[-1]))):E[-1]+=' '+l;continue
        E.append(l)
    out={}
    for e in E:
        e=re.sub(r'\s+',' ',e).strip();mm=REFTAIL.search(e);r=refs(mm.group(1)) if mm else []
        if mm:e=e[:mm.start()]
        e=e.rstrip(' ;,.')
        d=''
        if note:
            m=re.search(r'\s*(\([^)]*\.\))\s*$',e)
            if m:d=m.group(1).strip('().');e=e[:m.start()]
        w=F(e);k=re.sub(r'\W','',w)
        if not w:continue
        if not r:out['g'+k]={'g':w};continue
        if k in out:
            for x in r:
                if x not in out[k]['r']:out[k]['r'].append(x)
            continue
        out[k]={'w':w,'d':F(d),'r':r}
    return list(out.values())
R['people']=line_entries(954,968)
R['topics']=line_entries(986,990,note=False)
# P9
L=body(991,994)
while L and not (len(L[0].strip())<45 and '(' not in L[0] and not L[0].strip().startswith('સ્વામીએ') and L[0].strip()!='છે .'):L=L[1:]
S=[];cur=None;buf=''
for l in L:
    s=l.strip()
    if not buf and not re.search(r'\([૦-૯]{1,2}/[૦-૯]{1,3}\)',s) and len(s)<60 and not s.startswith('…') and not s.startswith('‘') and (len(s)<45):
        cur={'h':F(s),'items':[]};S.append(cur);continue
    buf+=' '+s
    m=re.search(r'\(([૦-૯]{1,2}/[૦-૯]{1,3})\)\s*$',buf)
    if m:
        if cur is None:cur={'h':'','items':[]};S.append(cur)
        cur['items'].append({'t':F(buf[:m.start()]),'r':refs(m.group(1))});buf=''
R['swami']=S
# P1 yogi vani
L=body(907,910);Y=[];cur=None;buf=''
for l in L:
    s=l.strip()
    if s.startswith('‘યોગી વાણી') or s.startswith('કરવાથી'):continue
    if not buf and '(' not in s and len(s)<40:
        cur={'w':F(s),'items':[]};Y.append(cur);continue
    buf+=' '+s
    m=re.search(r'\((યો\.વા\.[^)]*)\)\s*$',buf)
    if m and cur:
        t=buf[:m.start()].strip();rr=[]
        for g in re.finditer(r'\(ગુ\.વા\.([^)]*)\)',t):
            for part in g.group(1).split(','):
                part=part.strip()
                mm=re.match(r'([૦-૯]{1,2})/([૦-૯]{1,3})',part)
                if mm:last=g2i(mm.group(1));rr.append([last,g2i(mm.group(2))])
                elif re.fullmatch(r'[૦-૯]{1,3}',part) and rr:rr.append([rr[-1][0],g2i(part)])
        t=re.sub(r'\s*\(ગુ\.વા\.[^)]*\)','',t)
        cur['items'].append({'t':F(t),'src':m.group(1),'r':rr});buf=''
R['yogi']=Y
json.dump(R,open('/tmp/snv/parish.json','w'),ensure_ascii=False)
for k,v in R.items():print(k,len(v),json.dumps(v[:2],ensure_ascii=False)[:300])
