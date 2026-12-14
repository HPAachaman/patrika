import re,glob,json,collections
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
SKT=set('ચ તુ હિ સ વા ન'.split())
ELS=set('લું લો લી લા લાં લવા લવું લવી લવાની લવાનો'.split())
def fixsp(t):
    t=re.sub(r' +([.,;:])',r'\1',t)
    toks=t.split(' ');o=[]
    for i,w in enumerate(toks):
        nx=re.match(r'[઀-૿]+',toks[i+1]) if i+1<len(toks) else None
        if o:
            a=o[-1];aw=re.sub(r'^.*[^઀-૿]','',a);bw=re.match(r'[઀-૿]+',w)
            bw=bw.group(0) if bw else ''
            if bw in SKT or (nx and bw==w and voc[bw+nx.group(0)]>0 and voc[aw+bw]==0):bw=''
            if aw and bw and aw[-1] in MARKS and re.fullmatch(r'[઀-૿]+',aw):
                j=aw+bw
                if voc[j]>0 and (voc[aw]==0 or voc[bw]==0 or voc[j]>=min(voc[aw],voc[bw])):
                    o[-1]=a+w;continue
                if voc[aw]==0 and voc[bw]==0 and (len(aw)<=3 or len(bw)<=2):o[-1]=a+w;continue
                if voc[j]>=3 and bw in SUF:o[-1]=a+w;continue
            if aw and bw and re.fullmatch(r'[઀-૿]+',aw):
                j=aw+bw
                if voc[j]>=5 and (voc[aw]==0 or voc[bw]==0):o[-1]=a+w;continue
                if len(aw)>=3 and aw[-1]=='ે' and bw in ELS:o[-1]=a+w;continue
        o.append(w)
    return ' '.join(o)
