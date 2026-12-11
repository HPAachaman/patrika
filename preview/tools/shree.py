# Shree-Lipi SAN7 (legacy Devanagari font encoding) -> Unicode Devanagari. Mapping derived from known verses.
import re
H='्'
# half consonants (need '"' or 'p' bar to become full)
HALF={'A':'ख','B':'ग','C':'घ','E':'च','G':'ज','I':'ञ','N':'ण','O':'त','P':'थ','R':'ध','S':'न','T':'प','V':'ब','W':'भ','X':'म','Y':'य','\\':'व','ð':'श','^':'ष','_':'स','b':'क्ष','c':'ज्ञ','e':'त्र','f':'त्त','×':'क','Ú':'ल','Ð':'ग्न','Ñ':'त्न','Ç':'श्ल','Ä':'श्व','Æ':'श्च','ß':'न्न','D':'ङ','H':'झ'}
# glyphs that are always full consonants (no bar)
FULL={'@':'क','Q':'द','Z':'र','`':'ह','“':'ल','Ÿ':'द्व','Ï':'ह्म','Œ':'ङ्ग','˜':'क्त','ç':'द्र','«':'द्ध','¬':'द्भ','d':'श्र','®':'स्त्र','±':'क्ल','¢':'ह्न','„':'ल्ल','ü':'द्य','Š':'ङ्क','å':'ह्य','F':'छ','J':'ट','K':'ठ','L':'ड','M':'ढ','Í':'ष्ट','Î':'ष्ठ','á':'रू','à':'रु','‰':'ङ्ख','U':'फ','¬':'द्भ','â':'हृ','ú':'ञ्च','ª':'दृ','©':'द्द','Ò':'क्त्','Ê':'प्त','ƒ':'ज्ज','Ã':'स्न','É':'क्व','è':'द्म','‚':'च्च','¾':'स्र','†':'ह्ण','ã':'ह्न','¯':'द्ध','Å':'श्न','ˆ':'ज्ञ','Þ':'ह्ल'}
VOW={'ì':'अ','ò':'इ','ó':'ई','í':'उ','î':'ऊ','ï':'ए','ñ':'ऋ'}
MAT={'n':H+'न','s':'ु','t':'ू','l':'ु','m':'ू','u':'े','v':'ै','w':'ृ','r':'ी','”':'ी','z':'ं','y':'ँ','#':'ः','o':H,'ø':H+'र','÷':H+'य'}
IGN={'¡','>','"'}
PUN={'$':'।','&':'ऽ'}
FIX={'्य्र':'्र्य','द्भभ':'द्भ','घ्न्नन्ति':'घ्नन्ति','कीद्दशः':'कीदृशः','ब्रह्मरुपं':'ब्रह्मरूपं','स्वध्याय':'स्वाध्याय'}
def conv(s):
    s=s.replace('\x01','').replace('\x02','')
    out=[];cs=None;pend_i=0;unk=[]
    i=0;n=len(s)
    def put_cons(c):
        nonlocal cs,pend_i
        if out and out[-1].endswith(H) and cs is not None: pass
        else:
            if pend_i==2: out.append('ि');pend_i=0
            cs=len(out)
        out.append(c)
        if pend_i==1: pend_i=2
    def flush(force=False):
        nonlocal pend_i
        if pend_i==2 or (pend_i and force): out.append('ि');pend_i=0
    while i<n:
        ch=s[i];nx=s[i+1] if i+1<n else ''
        if ch in IGN:
            i+=1;continue
        if ch in('{','[','q'):
            flush();pend_i=1;i+=1;continue
        if ch in HALF:
            if pend_i and not(out and out[-1].endswith(H)): pass
            base=HALF[ch]
            if nx=='"' or (nx=='p' and ch in 'BNðÐ'):
                put_cons(base);i+=2;continue
            if nx=='p' and ch not in 'BNðÐ':
                put_cons(base);i+=1;continue  # bar acts as vowel aa? handled below
            put_cons(base+H);i+=1;continue
        if ch in FULL:
            put_cons(FULL[ch]);i+=1;continue
        if ch in VOW:
            flush();cs=None;out.append(VOW[ch]);i+=1;continue
        if ch=='p':
            # pu = o, pv = au, else aa
            if out and out[-1].endswith(H):  # bar completing a half form
                out[-1]=out[-1][:-1];i+=1;continue
            flush()
            if nx=='u': out.append('ो');i+=2;continue
            if nx=='v': out.append('ौ');i+=2;continue
            out.append('ा');i+=1;continue
        if ch in('ø','÷'):
            if out and out[-1].endswith(H): out[-1]=out[-1][:-1]
            out.append(MAT[ch]);i+=1;continue
        if ch=='o' and out and out[-1].endswith(H):
            i+=1;continue
        if ch in MAT:
            flush();out.append(MAT[ch]);i+=1;continue
        if ch=='ê' and out and out[-1]=='इ':
            out[-1]='ई';i+=1;continue
        if ch=='ê' or ch=='|':
            flush()
            if cs is not None and not (cs>0 and out[cs-1]=='र'+H):
                out.insert(cs,'र'+H)
            if ch=='|': out.append('ं')
            i+=1
            while i<n and s[i]=='ê': i+=1
            continue
        if ch in PUN:
            flush();cs=None
            if ch=='$' and nx=='$': out.append('॥');i+=2;continue
            out.append(PUN[ch]);i+=1;continue
        if ch in ' ,.-?!;:()0123456789\'‘’“” ':
            flush();cs=None;out.append(ch);i+=1;continue
        flush();cs=None;out.append('⟦'+ch+'⟧');unk.append(ch);i+=1
    flush(True)
    t=''.join(out)
    t=t.replace('अा','आ').replace('अो','ओ').replace('अौ','औ').replace('एै','ऐ').replace('एे','ऐ').replace('ाे','ो').replace('ाै','ौ')
    t=re.sub(r'(्र)+','्र',t)
    t=re.sub(r'^[\u093e-\u094d\u0902\u0903]+','',t)
    t=re.sub(r'([\u0902\u0948\u0947])\1+',r'\1',t)
    for a,b in FIX.items(): t=t.replace(a,b)
    return t,unk
