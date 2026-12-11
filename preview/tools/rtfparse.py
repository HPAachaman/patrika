# Minimal RTF -> paragraphs, tagging legacy (Shree-Lipi Sanskrit) font runs with \x01...\x02
import re,sys
SKIP={'fonttbl','colortbl','stylesheet','info','listtable','listoverridetable','rsidtbl','generator','xmlnstbl','mmathPr','themedata','colorschememapping','datastore','latentstyles','pgdsctbl','pict','object','header','footer','headerl','headerr','footerl','footerr','fldinst','filetbl','revtbl','userprops','wgrffmtfilter','pnseclvl','listpicture','nonshppict','shppict','bkmkstart','bkmkend','field_skip','footnote'}
tok=re.compile(rb"\\([a-zA-Z]+)(-?\d+)? ?|\\'([0-9a-fA-F]{2})|\\(.)|([{}])|(\r|\n)|([^\\{}\r\n]+)",re.S)
def fonts(data):
    m={}
    i=data.find(b'{\\fonttbl')
    if i<0: return m
    depth=0;j=i
    while True:
        c=data[j:j+1]
        if c==b'{': depth+=1
        elif c==b'}':
            depth-=1
            if depth==0: break
        j+=1
    for fm in re.finditer(rb'\{\\f(\d+)[^;{}]*?(?:\{\\\*\\panose [0-9a-f]+\})?[^;{}]*?([^\;{}]+);',data[i:j]):
        m[int(fm.group(1))]=fm.group(2).decode('latin-1').strip()
    return m
def parse(path):
    data=open(path,'rb').read()
    fm=fonts(data)
    legacy={k for k,v in fm.items() if re.search(r'SHREE-(SAN|SYM)',v,re.I)}
    st=[{'f':0,'uc':1,'skip':False,'al':'l'}];out=[];skipn=0
    def emit(s):
        g=st[-1]
        if g['skip']: return
        if g['f'] in legacy: out.append('\x01'+s+'\x02')
        else: out.append(s)
    first_in_group=False
    for m in tok.finditer(data):
        w,arg,hx,sym,br,nl,txt=m.groups()
        if br==b'{': st.append(dict(st[-1]));first_in_group=True;continue
        if br==b'}':
            if len(st)>1: st.pop()
            first_in_group=False;continue
        if nl: continue
        fig=first_in_group;first_in_group=False
        if skipn>0:
            if txt:
                n=min(skipn,len(txt));skipn-=n;txt=txt[n:]
                if not txt: continue
            elif hx: skipn-=1;continue
            else: skipn=0
        if sym:
            if sym==b'*': st[-1]['skip']=True;continue
            if sym in b'\\{}': emit(sym.decode());continue
            if sym==b'~': emit('\u00a0');continue
            if sym==b'-' : continue
            if sym==b'_': emit('-');continue
            continue
        if w:
            w=w.decode();a=int(arg) if arg else None
            if w in SKIP: st[-1]['skip']=True;continue
            if w=='f' and a is not None: st[-1]['f']=a;continue
            if w=='uc': st[-1]['uc']=a;continue
            if w=='u':
                emit(chr(a if a>=0 else a+65536));skipn=st[-1]['uc'];continue
            if w=='pard': st[-1]['al']='l';continue
            if w in('qc','qj','ql','qr'): st[-1]['al']=w[1];continue
            if w in('par','sect'):
                if st[-1]['al']=='c' and not st[-1]['skip']: out.append('\x03')
                emit('\n');continue
            if w=='line': emit('\n');continue
            if w=='tab': emit(' ');continue
            if w=='lquote': emit('‘');continue
            if w=='rquote': emit('’');continue
            if w=='ldblquote': emit('“');continue
            if w=='rdblquote': emit('”');continue
            if w=='emdash': emit('—');continue
            if w=='endash': emit('–');continue
            if w=='bullet': emit('•');continue
            continue
        if hx: emit(bytes([int(hx,16)]).decode('cp1252',errors='replace'));continue
        if txt: emit(txt.decode('cp1252',errors='replace'))
    s=''.join(out)
    s=s.replace('\x02\x01','')
    return s,fm,legacy
if __name__=='__main__':
    s,fm,leg=parse(sys.argv[1]);print(fm,leg,file=sys.stderr);sys.stdout.write(s)
