import re,sys,glob,collections
import os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shree import conv
LEG=re.compile(r'[^઀-૿\n]+')
def is_leg(r): return bool(re.search(r'[A-Za-z{}\\`^@ìòíïê¡ø][\"p¡]|[{}\\`^@#$]|[¡øê“”Ïð]',r)) and bool(re.search(r'[A-Za-z{\\`@ìòíïð]',r))
def process(t,log=None):
    def rep(m):
        r=m.group()
        if not is_leg(r): return r
        # keep leading (N) and trailing ' (' etc as is
        lm=re.match(r'^([\s(\d)]*\(\d+\)\s*|\s*)',r);lead=lm.group()
        core=r[len(lead):]
        tm=re.search(r'(\s*\(?\s*)$',core);trail=tm.group();core=core[:len(core)-len(trail)]
        c,u=conv(core)
        if log is not None: log.append((core,c,u))
        return lead+c+trail
    return LEG.sub(rep,t)
