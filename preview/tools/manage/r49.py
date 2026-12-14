# round 49: "On this day" fax card under Thought of the day + "Today" badge on Faxes tile
s=open(p).read()
def rep9(a,b):
  global s;assert s.count(a)==1,(a[:80],s.count(a));s=s.replace(a,b)
rep9("try{fx=await loadFax()}catch(e){}",
 "try{fx=await loadFax()}catch(e){}\n  let fod='',fodL=[];if(fx){const nw=new Date();fodL=(fx.faxes||[]).filter(f=>{const m=String(f.date||'').match(/(\\d{1,2})\\s*[.\\/-]\\s*(\\d{1,2})\\s*[.\\/-]\\s*(\\d{2,4})/);return m&&+m[1]===nw.getDate()&&+m[2]===nw.getMonth()+1});\n    if(fodL.length){const f=fodL[0];fod=`<a class=\"fod\" href=\"#fax-${esc(f.id)}\">${f.img?`<span class=\"fodi\"><img src=\"${esc(f.img)}\" alt=\"\"></span>`:`<span class=\"fodi\"></span>`}<span class=\"fodt\"><small>On this day</small><b>${fodL.length>1?'Swamishree wrote '+fodL.length+' faxes':'Swamishree wrote a fax'}</b><small class=\"fodm\">${esc(f.dt)} · ${esc(catName(f.cat))}</small></span><span aria-hidden=\"true\">→</span></a>`}}")
rep9("<span style=\"flex:1\"><b>Faxes</b></span>","<span style=\"flex:1\"><b>Faxes</b>${fodL.length?'<span class=\"new today\">Today</span>':''}</span>")
rep9("${offlineNote()}${tod}${main}${secs}","${offlineNote()}${tod}${fod}${main}${secs}")
open(p,'w').write(s)
q=p.replace('app.js','index.html');h=open(q).read()
css=".fod{display:flex;align-items:center;gap:14px;margin:14px 0 0;padding:12px 16px;border-radius:14px;background:#fbf3e8;border:1px solid #ecd9bd;color:#4a0a14;text-decoration:none}.fodi{width:44px;height:56px;border-radius:6px;background:#fff;border:1px solid #e3d6c6;flex:none;overflow:hidden}.fodi img{width:100%;height:100%;object-fit:cover;object-position:top}.fodt{flex:1;display:flex;flex-direction:column;gap:2px}.fodt small{color:#a0522d;font-weight:600;font-size:13px}.fodt b{font-size:16px}.fodt .fodm{color:#6b5b55;font-weight:400}.new.today{display:table;margin:6px 0 0}\n"
assert h.count('</style>')>=1;h=h.replace('</style>',css+'</style>',1);open(q,'w').write(h)
print('r49 ok')
