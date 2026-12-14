import json,re,difflib,unicodedata
exec(open('/tmp/snv/tools/fixsp.py').read())
GD='૦૧૨૩૪૫૬૭૮૯'
B=json.load(open('/tmp/snv/built.json'));P=B['pr'];FN=B['fn'];R=json.load(open('/tmp/snv/parish.json'))
def nz(s):return re.sub(r'[\s\W_]+','',s)
def span_of(text,phrase):
    """find phrase in text ignoring spaces/punct; return (s,e) char offsets"""
    idx=[i for i,c in enumerate(text) if nz(c)];flat=''.join(text[i] for i in idx)
    p=nz(phrase)
    if len(p)<2:return None
    k=flat.find(p)
    if k<0:return None
    e=idx[k+len(p)-1]+1
    while e<len(text) and unicodedata.category(text[e]).startswith('M'):e+=1
    return idx[k],e
def variants(w):
    w=re.sub(r'\([^)]*\)','',w);out=[]
    for v in re.split(r'\s*/\s*',w):
        v=v.strip(' -–.')
        if len(nz(v))>=2:out.append(v)
    return out
# index of entries per vat
per={}
def add(kind,i,refs,words):
    for p,v in refs:per.setdefault((p,v),[]).append((kind,i,words))
for i,x in enumerate(R['yogi']):
    for it in x['items']:add('y',i,it['r'],variants(x['w']))
for i,x in enumerate(R['people']):
    if 'w' in x:add('pe',i,x['r'],variants(x['w']))
for i,x in enumerate(R['prasang']):add('pr',i,x['r'],variants(x['w']))
for i,x in enumerate(R['lists']):add('l',i,x['r'],variants(x['w']))
stats={'fn':0,'fn_anch':0,'ex':0,'ex_found':0}
out={}
for k in range(1,17):
    pr=P[str(k)];blocks=[];vcount=0
    for it in pr['items']:
        if 'k' in it:blocks.append({'k':'h','x':it['x']});continue
        n=it['n'];vcount+=1;bl=[dict(b) for b in it['bl']]
        if bl[0]['k']=='p':bl[0]['x']='(%d) '%n+bl[0]['x'];bl[0]['n']=n
        else:bl.insert(0,{'k':'p','x':'(%d)'%n,'n':n})
        for b in bl:
            if '⟦' not in b['x']:continue
            spans=[];x=b['x'];clean='';pos=0
            for m in re.finditer(r'⟦(\d+)⟧',x):
                clean+=x[pos:m.start()];pos=m.end()
                stats['fn']+=1
                raw=FN[m.group(1)];hm=re.match(r'^(.*?)\s+–\s+(.*)$',raw)
                head,mean=(fixsp(hm.group(1)),fixsp(hm.group(2))) if hm else ('',fixsp(raw))
                from_tool=None
                # choose k words before marker best matching head
                words=list(re.finditer(r'\S+',clean));best=(0,1)
                for kk in range(1,min(6,len(words))+1):
                    seg=clean[words[-kk].start():]
                    r=difflib.SequenceMatcher(None,nz(seg),nz(head)).ratio()
                    if r>best[0]+0.02:best=(r,kk)
                if words:
                    s=words[-best[1]].start();e=len(clean.rstrip())
                    while e>s and clean[e-1] in '.,;:!?’”‘“)(':e-=1
                    while s<e and clean[s] in '‘“(':s+=1
                    if best[0]>=0.5:stats['fn_anch']+=1
                    spans.append([s,e,[['n',head,mean]]])
            clean+=x[pos:];b['x']=clean;b['f']=spans
        # extras
        for kind,i,ws in per.get((k,n),[]):
            stats['ex']+=1;done=False
            for b in bl:
                if b['k'] not in ('p','v'):continue
                for w in sorted(ws,key=len,reverse=True):
                    sp=span_of(b['x'],w)
                    if sp:
                        f=b.setdefault('f',[])
                        hit=[q for q in f if not (q[1]<=sp[0] or q[0]>=sp[1])]
                        if hit:hit[0][2].append([kind,i])
                        else:f.append([sp[0],sp[1],[[kind,i]]])
                        done=True;break
                if done:break
            if done:stats['ex_found']+=1
            else:
                bl[0].setdefault('xr',[]).append([kind,i])  # shown under vat as "See also"
        for b in bl:
            if 'f' in b:b['f'].sort()
        blocks+=bl
    out[k]={'title':pr['title'],'blocks':blocks,'vato':vcount}
json.dump(out,open('/tmp/snv/svnew.json','w'),ensure_ascii=False)
print(stats)
