# mark paragraph breaks in raw page text using bbox line gaps
import re,json
raw=open('/tmp/snv/raw.txt').read().split('\f')
s=open('/tmp/snv/bbox.html').read()
pages=re.findall(r'<page [^>]*>(.*?)</page>',s,re.S)
out={};bad=0
for k,pg in enumerate(pages):
    pi=k+2  # raw index
    lines=[]
    for m in re.finditer(r'<line xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</line>',pg,re.S):
        w=re.findall(r'>([^<]*)</word>',m.group(5))
        lines.append((float(m.group(1)),float(m.group(4)),float(m.group(3)),''.join(w)))
    lines.sort(key=lambda l:(round(l[1]),l[0]))
    # merge same y
    L=[]
    for l in lines:
        if L and abs(L[-1][1]-l[1])<10:L[-1]=(min(L[-1][0],l[0]),max(L[-1][1],l[1]),max(L[-1][2],l[2]),L[-1][3]+l[3])
        else:L.append(l)
    # break after line i if gap to next > 26 (normal 22.5)
    brk=set();acc=0;ends=[]
    for i,l in enumerate(L):
        acc+=len(re.sub(r'\s','',l[3]));ends.append(acc)
        if i+1<len(L) and L[i+1][1]-l[1]>26:brk.add(acc)
    r=raw[pi];ns=[c for c in r if not c.isspace()]
    if len(ns)!=acc:bad+=1
    # insert ¶ into raw after the brk-th nonspace char
    o=[];cnt=0
    for c in r:
        o.append(c)
        if not c.isspace():
            cnt+=1
            if cnt in brk:o.append('¶')
    out[pi]=''.join(o)
json.dump(out,open('/tmp/snv/rawp.json','w'),ensure_ascii=False)
print('pages',len(pages),'count mismatches',bad)
