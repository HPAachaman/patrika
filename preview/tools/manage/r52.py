# round 52: Recent list (last 10 opened items, synced) + Home "Continue reading" card + #recent page
s=open(p).read()
def rep(a,b):
  global s;assert s.count(a)==1,(a[:80],s.count(a));s=s.replace(a,b)
rep("'pv.favs','pv.favdel'];","'pv.favs','pv.favdel','pv.recent','pv.recdel'];")
rep("favs:store.get('pv.favs',[]),favdel:store.get('pv.favdel',{})});","favs:store.get('pv.favs',[]),favdel:store.get('pv.favdel',{}),recent:store.get('pv.recent',[]),recdel:store.get('pv.recdel',{})});")
rep("favs:one(a.favs,b.favs,favdel,x=>x.issue+'|'+x.a,10),favdel}};",
 "favs:one(a.favs,b.favs,favdel,x=>x.issue+'|'+x.a,10),favdel,...(a.recent||b.recent?(()=>{const recdel=mx(a.recdel,b.recdel);return{recent:one((a.recent||[]).map(x=>({...x,ts:x.at})),(b.recent||[]).map(x=>({...x,ts:x.at})),recdel,x=>x.k,10),recdel}})():{})}};")
rep("store.set('pv.favdel',d.favdel||{})}};","store.set('pv.favdel',d.favdel||{})}if(d.recent){store.set('pv.recent',d.recent.map(({ts,...x})=>x));store.set('pv.recdel',d.recdel||{})}};")
# record
rep("store.set('pv.lastsec',ls);store.set('pv.lastany',it)};",
 "store.set('pv.lastsec',ls);store.set('pv.lastany',it);\n"
 "  const k=id||it.h;let R=store.get('pv.recent',[]).filter(x=>x.k!==k);R.unshift({...it,k});const gone=R.slice(10).map(x=>x.k);R=R.slice(0,10);store.set('pv.recent',R);if(gone.length){const d=store.get('pv.recdel',{});for(const g of gone)d[g]=Date.now();store.set('pv.recdel',d)}};\n"
 "const recRow=(x,home)=>{const tl=String(x.t||'').split('\\n');const pc=x.id?libPct(x.id):0;const st=pc>=100?(home?'Read':'<span class=\"rdone\">✓ Read</span>'):pc?pc+'% read':(x.sec==='faxes'?'':'Just opened');\n"
 "  const sn=SECN[x.sec]||'';const t1=String(tl[1]||'').split(' · ').filter(z=>z&&z!==sn&&z!==tl[0]).join(' · ');const sub=[sn,t1,st].filter(Boolean).join(' · ');const bar=pc&&pc<100?`<span class=\"rbar\"><i style=\"width:${pc}%\"></i></span>`:'';\n"
 "  return home?`<a class=\"it\" href=\"#${esc(x.h)}\"><span class=\"tx\"><b class=\"gu\">${esc(tl[0])}</b><small>${sub}</small>${bar}</span><span aria-hidden=\"true\">→</span></a>`\n"
 "   :`<div class=\"row rrow\"><a href=\"#${esc(x.h)}\" style=\"flex:1;min-width:0;text-decoration:none;color:inherit\"><b class=\"gu\">${esc(tl[0])}</b><small>${sub}</small>${bar}</a><button class=\"vb rx\" data-rdel=\"${esc(x.k)}\" aria-label=\"Remove from Recent\">×</button></div>`};\n"
 "const recentView=()=>{cur=null;const R=store.get('pv.recent',[]);\n"
 "  app.innerHTML=bar('Recent')+`<div class=\"wrap\"><div class=\"ihead\">${crumbs([['Home','library']])}<h1>Recent</h1><p>Your last 10 readings from every section. The oldest drops off when you open a new one.</p></div>${R.length?`<div class=\"issues\">${R.map(x=>recRow(x,0)).join('')}</div>`:'<p class=\"empty\">Nothing yet. Whatever you open will show here.</p>'}<div class=\"foot\"></div></div>`;\n"
 "  app.querySelectorAll('[data-rdel]').forEach(b=>b.onclick=()=>{const k=b.dataset.rdel;store.set('pv.recent',store.get('pv.recent',[]).filter(x=>x.k!==k));const d=store.get('pv.recdel',{});d[k]=Date.now();store.set('pv.recdel',d);say('Removed from Recent');recentView()});\n"
 "  document.title='Recent · HP Aachaman'};")
# home card
rep("""  if(LA){const tl=String(LA.t||'').split('\\n');const pc=LA.id?pct(LA.id):0;""",
 """  const REC=store.get('pv.recent',[]);if(!REC.length&&LA){REC.push({...LA,k:LA.id||LA.h});store.set('pv.recent',REC)}
  if(REC.length){main+=`<div class="cr"><h3>Continue reading</h3>${REC.slice(0,3).map(x=>recRow(x,1)).join('')}<a class="all" href="#recent">See all recent (${REC.length}) →</a></div>`}
  if(0){const tl=String(LA.t||'').split('\\n');const pc=LA.id?pct(LA.id):0;""")
rep("    if(h==='favs'){await favView();return restore()}","    if(h==='favs'){await favView();return restore()}\n    if(h==='recent'){recentView();return restore()}")
open(p,'w').write(s)
# css
q=p.replace('app.js','index.html');t=open(q).read()
css=""".cr{margin:22px 0 0;border-radius:14px;background:var(--mast);color:var(--mastInk);overflow:hidden}
.cr h3{margin:0;padding:14px 16px 4px;font:600 13px/1.2 system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;opacity:.85}
.cr a.it{display:flex;gap:12px;align-items:center;padding:10px 16px;color:inherit;text-decoration:none;border-top:1px solid #ffffff22;min-height:44px}
.cr h3+a.it{border-top:0}
.cr .tx{flex:1;min-width:0}.cr b{display:block;font:600 17px/1.4 "Noto Serif Gujarati","Noto Serif",serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cr small{display:block;font-size:13px;opacity:.8;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cr .rbar{display:block;height:3px;background:#ffffff30;border-radius:2px;margin-top:6px}.cr .rbar i{display:block;height:3px;background:#e8b450;border-radius:2px}
.cr .all{display:block;padding:12px 16px;border-top:1px solid #ffffff33;color:inherit;font-size:14px;text-decoration:none}
.rrow small{display:block}.rrow .rbar{display:block;height:3px;background:var(--line);border-radius:2px;margin-top:7px}.rrow .rbar i{display:block;height:3px;background:var(--mast);border-radius:2px}
.rdone{color:#2e7d32;font-weight:600}.rx{font-size:20px}
</style>"""
assert t.count('</style>')>=1;i=t.rindex('</style>');t=t[:i]+css+t[i+8:];open(q,'w').write(t)
print('r52 ok')
