"""Clean OCR/extraction junk in granth books in place: granth_fix.py ART_DIR"""
import json,re,sys,os
G='઀-૿'; V='ા-ૌ'
RX=re.compile(r'(.{2,80}?)\1{2,}',re.S)
def dedup(t):
    pos=0
    while True:
        m=RX.search(t,pos)
        if not m: return t
        x=m.group(1)
        if not re.search('[%s]'%G,x) or x.strip()=='' or re.fullmatch(r'[.\s…!-]+',x) or (' ' in x and len(x.strip())<5): pos=m.start()+1;continue
        k=len(m.group(0))//len(x); end=m.end()
        if k==3 and len(x)>2 and t.startswith(x[:-1],end):  # 4th copy with its last sign moved
            t=t[:m.start()]+x[:-1]+t[end+len(x)-1:]
        else: t=t[:m.start()]+x+t[end:]
        pos=m.start()
SYM=[('ાµ','ૉ'),('આµ','ઑ'),('µ',''),('Ç','જ્ર'),('Ú','દ્મ'),('±','ૐ'),('flu S','રહી')]
def clean(t):
    t=dedup(t)
    for a,b in SYM: t=t.replace(a,b)
    t=re.sub(r'(?<=[%s])w(?=[%s])'%(G,G),'ૂ',t)
    t=re.sub(r'([ઁ-ઃ઼ા-્])\1+',r'\1',t)
    t=t.replace('ેૈ','ૈ').replace('ૈે','ૈ')
    t=re.sub(r'([ોૌ])ે',r'\1',t)
    t=re.sub(r'([ીિ])ે(?![%s])'%G,r'\1',t)
    t=re.sub(r'ેી(?![%s])'%G,'ે',t)
    t=re.sub(r'([ુૂ])ે(?=ં)',r'\1',t)
    t=re.sub(r'([ા])ુ(?=ં)',r'\1',t)
    return t
A=sys.argv[1]
ids=[b['id'] for b in json.load(open(os.path.join(A,'granths/index.json')))['books']]
for i in ids:
    f=os.path.join(A,'books',i+'.json');j=json.load(open(f));n=0
    for a in j['articles']:
        for b in a['blocks']:
            if 'x' in b:
                y=clean(b['x'])
                if y!=b['x']: b['x']=y;n+=1
    if n: json.dump(j,open(f,'w'),ensure_ascii=False,separators=(',',':'));print(i,n)
