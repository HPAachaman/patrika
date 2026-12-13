# Build hpa-content-N.json bundles ({path: string}) for the owner's Upload page. Text JSON as-is, fax images as data URLs.
import json,os,sys,base64,glob,io
ART=sys.argv[1];LIVE=sys.argv[2];OUT=sys.argv[3];LIM=14_000_000
files={}
G={b['id'] for b in json.load(open(ART+'/granths/index.json'))['books']}
for f in sorted(glob.glob(LIVE+'/issues/*.json')):files['issues/'+os.path.basename(f)]=open(f).read()
for sub in ['sv','books','paravani','pardarshi','granths','faxes']:
  for f in sorted(glob.glob(ART+'/'+sub+'/**/*.json',recursive=True)):
    if os.path.basename(f).startswith('bk-g-') and os.path.basename(f)[:-5] not in G:continue
    files[os.path.relpath(f,ART)]=open(f).read()
from PIL import Image
for f in sorted(glob.glob(ART+'/faxes/**/*.jpg',recursive=True)):
  b=open(f,'rb').read()
  if len(b)>450_000:
    im=Image.open(io.BytesIO(b));im.thumbnail((1600,1600));q=82
    while True:
      o=io.BytesIO();im.convert('RGB').save(o,'JPEG',quality=q,optimize=True);b2=o.getvalue()
      if len(b2)<=450_000 or q<=55:break
      q-=7
    b=b2
  files[os.path.relpath(f,ART)]='data:image/jpeg;base64,'+base64.b64encode(b).decode()
# json validity
for k,v in files.items():
  if k.endswith('.json'):json.loads(v)
os.makedirs(OUT,exist_ok=True)
for f in glob.glob(OUT+'/hpa-content-*.json'):os.remove(f)
part,sz,n=[{}],0,1
for k,v in files.items():
  if sz+len(v.encode())>LIM and part[-1]:part.append({});sz=0
  part[-1][k]=v;sz+=len(v.encode())
for i,pt in enumerate(part,1):json.dump(pt,open(f'{OUT}/hpa-content-{i}.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(files),'files in',len(part),'bundles',sum(len(v.encode()) for v in files.values())//1_000_000,'MB')
