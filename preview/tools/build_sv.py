"""Build Swamini Vato prakaran JSON files from the RTF sources.
usage: build_sv.py RTFDIR OUTDIR   (writes OUTDIR/sv-NN.json and OUTDIR/index.json)"""
import sys,os,re,json,glob
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from rtfparse import parse
from extract import process
GU=r'઀-૿'
DEV=re.compile(r'[ऀ-ॿ]')
NUMWORD=['પહેલું','બીજું','ત્રીજું','ચોથું','પાંચમું','છઠ્ઠું','સાતમું','આઠમું','નવમું','દશમું','અગિયારમું','બારમું','તેરમું','ચૌદમું','પંદરમું','સોળમું']
SRC=re.compile(r'^\((?!\d+\)$)[^()]{2,80}\)\s*$')
def clean(t):
    t=re.sub(r'[\x00-\x08\x0b-\x1f]','',t)
    t=re.sub(r'(?<=['+GU+r'])[1-9]\d?(?![\d/.:])','',t)   # footnote markers (no footnote text in source)
    t=re.sub(r'[ \t ]+',' ',t).strip()
    t=t.replace(' ,',',') if False else t
    return t
def build(path,n):
    raw,_,_=parse(path)
    raw=process(raw.replace('\x01','').replace('\x02',''))
    lines=[]
    for l in raw.split('\n'):
        c='\x03' in l
        l=clean(l.replace('\x03',''))
        l=re.sub(r'^(#|\d)\s*(?=\(\d+\))','',l).strip()
        if not l or l=='#': continue
        lines.append([l,c])
    # title line + colophon
    assert re.match(r'^સ્વામીની વાતો પ્રકરણ',lines[0][0]),lines[0]
    lines=lines[1:]
    ci=next(i for i,(l,c) in enumerate(lines) if l.startswith('ઇતિ શ્રી'))
    colo=[l for l,c in lines[ci:]];lines=lines[:ci]
    theme=next(l for l in colo if l.startswith('‘')).strip('‘’ ')
    # classify
    kinds=[]
    for i,(l,c) in enumerate(lines):
        if re.match(r'^\(\d+\)',l): k='p'
        elif DEV.search(l) and len(DEV.findall(l))>len(re.findall('['+GU+']',l)): k='v'
        elif SRC.match(l) and not re.match(r'^\((જુઓ|નહિતર)',l): k='s'
        elif re.match(r'^સંવત \d{4}',l) and len(l)<160: k='h'
        else: k='p'
        kinds.append(k)
    # Gujarati verse lines: short lines right before a source line or centred
    for i,k in enumerate(kinds):
        if k=='s':
            j=i-1
            while j>=0 and kinds[j]=='p' and len(lines[j][0])<=120 and not re.match(r'^\(\d+\)',lines[j][0]) and not lines[j][0].startswith('અર્થ') and i-j<=8:
                kinds[j]='v';j-=1
        if k=='p' and lines[i][1] and len(lines[i][0])<=120 and not re.match(r'^\(\d+\)',lines[i][0]): kinds[i]='v'
    blocks=[];pend=None;count=0;last=0
    for (l,c),k in zip(lines,kinds):
        m=re.match(r'^\((\d+)\)\s*',l)
        if l.startswith('(જુઓ') and blocks and blocks[-1]['k']=='p':
            blocks[-1]['x']+=' '+l;continue
        if m and k=='p' and int(m.group(1))>last:
            num=int(m.group(1));last=num
            if not l[m.end():].strip(): pend=num;continue
            b={'k':'p','x':l,'n':num};count+=1;blocks.append(b);continue
        if k=='s':
            if blocks and blocks[-1]['k']=='v': blocks[-1]['x']+='\n'+l
            else: blocks.append({'k':'v','x':l})
            continue
        if k=='v' and blocks and blocks[-1]['k']=='v' and not SRC.match(blocks[-1]['x'].split('\n')[-1]) and pend is None:
            blocks[-1]['x']+='\n'+l;continue
        if k=='p' and pend is None and blocks and blocks[-1]['k']=='p' and not re.search(r'[.!?’”:;)।॥"\'।]\s*$',blocks[-1]['x']) and not blocks[-1]['x'].endswith(')'):
            blocks[-1]['x']+=' '+l;continue
        b={'k':k,'x':l}
        if pend is not None:
            b['n']=pend;count+=1
            if k=='p': b['x']=f'({pend}) '+l
            else: blocks.append({'k':'p','x':f'({pend})','n':pend});b.pop('n')
            pend=None
        blocks.append(b)
    blocks.append({'k':'c','x':'\n'.join(colo)})
    nums=[b['n'] for b in blocks if 'n' in b]
    return {'id':f'sv-{n:02d}','book':'sv','n':n,'name':f'Prakaran {n}','theme':theme,
            'articles':[{'id':'a1','title':f'સ્વામીની વાતો · પ્રકરણ {n}','subs':[],'pages':[],'blocks':blocks}]},nums
def main(rtfdir,out):
    os.makedirs(out,exist_ok=True);idx=[]
    for f in sorted(glob.glob(os.path.join(rtfdir,'*.rtf'))):
        n=int(re.search(r'ch-(\d+)',f).group(1))
        d,nums=build(f,n)
        json.dump(d,open(os.path.join(out,f'sv-{n:02d}.json'),'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
        gaps=[a for a,b in zip(nums,nums[1:]) if b!=a+1]
        idx.append({'id':d['id'],'n':n,'name':d['name'],'theme':d['theme'],'vato':len(nums),'last':nums[-1] if nums else 0})
        print(d['id'],d['theme'],'vato',len(nums),'last',nums[-1] if nums else None,'gaps',gaps[:8],'blocks',len(d['articles'][0]['blocks']))
    idx.sort(key=lambda x:x['n'])
    json.dump({'title':'સ્વામીની વાતો','prakarans':idx},open(os.path.join(out,'index.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=1)
main(*sys.argv[1:])
