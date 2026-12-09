"""Build issues/<YYYY-MM>.json from source text files, and rebuild issues/index.json sorted by date.
usage: build_issue.py APPDIR META.json
META: {"year":2026,"month":12,"vol":"...","articles":[{"src":"a01.txt","extra":"a01_tail.txt","pages":[3,4,...]}...], "srcdir": "..."}
Source format: '# title', '## subline', '@page N', '@cont note', '> verse', '- bullet', '### in-article heading', blank lines ignored."""
import json, sys, os, re
TERM=('.','!','?','’','”','…','***',':','-')
GM=['જાન્યુઆરી','ફેબ્રુઆરી','માર્ચ','એપ્રિલ','મે','જૂન','જુલાઈ','ઑગસ્ટ','સપ્ટેમ્બર','ઑક્ટોબર','નવેમ્બર','ડિસેમ્બર']
G=str.maketrans('0123456789','૦૧૨૩૪૫૬૭૮૯')
def parse(path):
    title=None;subs=[];blocks=[];pend=None;pages=[]
    for raw in open(path,encoding='utf-8'):
        line=raw.rstrip('\n')
        if not line.strip(): continue
        if line.startswith('# '): title=line[2:].strip(); continue
        if line.startswith('### '):
            mark=('{{pg:%d}}'%pend) if pend else ''; pend=None
            blocks.append({'k':'h','x':mark+line[4:].strip()}); continue
        if line.startswith('## '): subs.append(line[3:].strip()); continue
        if line.startswith('@page '): pend=int(line[6:].strip()); pages.append(pend); continue
        if line.startswith('@cont '): continue   # user asked: no continuation notes
        k='p'
        if line.startswith('> '): k='v'; line=line[2:]
        elif line.startswith('- '): k='b'; line=line[2:]
        mark=('{{pg:%d}}'%pend) if pend else ''; pend=None
        if k=='p' and blocks and blocks[-1]['k']=='p' and not blocks[-1]['x'].rstrip().endswith(TERM):
            blocks[-1]['x']+=' '+mark+line
        elif k=='v' and blocks and blocks[-1]['k']=='v' and not mark:
            blocks[-1]['x']+='\n'+line
        else:
            blocks.append({'k':k,'x':mark+line})
    return title,subs,blocks,pages
def main(app,metap):
    meta=json.load(open(metap,encoding='utf-8'))
    y,m=int(meta['year']),int(meta['month']);iid=f'{y:04d}-{m:02d}'
    arts=[]
    for i,a in enumerate(meta['articles'],1):
        t,s,b,pg=parse(os.path.join(meta['srcdir'],a['src']))
        if a.get('extra'):
            _,_,b2,pg2=parse(os.path.join(meta['srcdir'],a['extra']));b+=b2;pg+=pg2
        arts.append({'id':f'a{i}','title':t,'subs':s,'pages':pg,'blocks':b})
    issue={'id':iid,'year':y,'month':m,'name':f"{GM[m-1]} {str(y).translate(G)}",'vol':meta.get('vol',''),'articles':arts}
    d=os.path.join(app,'issues');os.makedirs(d,exist_ok=True)
    json.dump(issue,open(os.path.join(d,iid+'.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=0)
    idx=[]
    for f in os.listdir(d):
        if re.fullmatch(r'\d{4}-\d{2}\.json',f):
            j=json.load(open(os.path.join(d,f),encoding='utf-8'))
            idx.append({'id':j['id'],'year':j['year'],'month':j['month'],'name':j['name'],'titles':[a['title'] for a in j['articles']]})
    idx.sort(key=lambda e:(e['year'],e['month']),reverse=True)
    json.dump(idx,open(os.path.join(d,'index.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=1)
    print(iid,len(arts),'articles;',len(idx),'issues in library')
main(*sys.argv[1:])
