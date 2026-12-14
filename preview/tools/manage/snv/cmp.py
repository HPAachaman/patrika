import json,re,difflib
GD='૦૧૨૩૪૫૬૭૮૯'
def norm(s):
    s=re.sub(r'⟦\d+⟧','',s)
    s=''.join(chr(ord(c)+0x80) if 'ऀ'<=c<='ॿ' else c for c in s)
    s=''.join(str(GD.index(c)) if c in GD else c for c in s)
    s=s.replace('શ્ર્','શ્ર').replace('ઐશ્ર્વ','ઐશ્વ')
    return re.sub(r'[\s\W_]+','',s)
d=json.load(open('parsed.json'));P=d['pr']
DATE=re.compile(r'(?m)^સં ?વત[^\n]*$')
res={};tot=same=0;samples=[]
for k in range(1,17):
    j=json.load(open('/home/user/art/sv/sv-%02d.json'%k));b=j['articles'][0]['blocks']
    cur={};n=None
    for x in b:
        if x.get('n'):n=x['n'];cur[n]=[];
        if x['k']=='h':n=None;continue
        if n:cur[n].append(x['x'])
    V=P[str(k)]['vato']
    if k==8:  # merge inner restart into vat 31
        nv=V[:31];
        for x in V[31:36]:nv[30]['raw']+='\n(%s) '%GD[x['n']]+x['raw']
        nv+=V[36:];
        for i,x in enumerate(nv[31:],32):x['n']=i
        V=P['8']['vato']=nv
    for v in V:
        tot+=1;a=norm(DATE.sub('',v['raw']));c=norm(' '.join(cur.get(v['n'],[])).replace('('+str(v['n'])+')','',1))
        if a==c:same+=1
        else:
            r=difflib.SequenceMatcher(None,a,c,autojunk=False).ratio()
            samples.append((k,v['n'],round(r,3),len(a),len(c)))
json.dump(P,open('parsed2.json','w'),ensure_ascii=False)
print(tot,same)
samples.sort(key=lambda x:x[2])
print(samples[:15]);print(len([s for s in samples if s[2]<0.98]))
