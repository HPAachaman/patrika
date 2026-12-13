"""Resolve [?word?] OCR markers where the word can be repaired: unsure_fix.py FILE..."""
import json,re,sys
G='઀-૿'; S='ઁ-ઃ઼ા-્'
def undouble(w):
    o='';i=0
    while i<len(w):
        for k in (3,2,1):
            if i+2*k<=len(w) and w[i:i+k]==w[i+k:i+2*k] and re.search('[%s]'%G,w[i:i+k]): o+=w[i:i+k];i+=2*k;break
        else: o+=w[i];i+=1
    return o
def repair(w):
    w=w.replace('~','રુ')
    if re.search(r'(.)\1',re.sub('[^%s]'%G,'',w)) and len(w)>4: w=undouble(w)
    w=re.sub(r'([%s])\1+'%S,r'\1',w)
    w=re.sub(r'([ોૈૌ])ે',r'\1',w); w=w.replace('ેૈ','ૈ'); w=re.sub(r'([ીિ])ે(?![%s])'%G,r'\1',w)
    return w
def ok(w):
    core=w.strip(".,!?;:'\"…-‘’“” ")
    if not core: return False
    if not re.fullmatch('[%sA-Za-z.]+'%G,core): return False
    if re.search('[A-Za-z]',core) and not re.fullmatch(r'[A-Za-z]{2,}\.+[%s]+|[%s]*'%(G,G),core): return False
    core=core.replace('રૂા','રૂ')
    if re.search('[\u0abe-\u0acc]{2,}',core) or re.match('[%s]'%S,core): return False
    if re.search('[\u0abe-\u0acc][\u0a81-\u0a83]?[\u0abe-\u0acc]',core): return False
    return True
tot=fix=0;left=[]
def sub(m):
    global tot,fix
    tot+=1;w=m.group(1);r=repair(w)
    if ok(r): fix+=1;return r
    left.append(w);return m.group(0)
for f in sys.argv[1:]:
    s=open(f).read();t=re.sub(r'\[\?(.{0,60}?)\?\]',sub,s)
    if t!=s: json.loads(t);open(f,'w').write(t)
print('markers',tot,'fixed',fix,'left',len(left));print(left)
