# round 44: pre-launch fixes (review 2026-12-14)
s=open(p).read()
def rep4(a,b,cnt=1):
  global s;n=s.count(a);assert n==cnt,(a[:80],n);s=s.replace(a,b)
# --- A2 sync likes + favourites (tombstones for removals)
rep4("let LIKES=store.get('pv.likes',[]);const saveLikes=()=>store.set('pv.likes',LIKES);",
 "let LIKES=store.get('pv.likes',[]);let LIKES0=LIKES.map(x=>x.id);const tomb=(k,before,now)=>{const d=store.get(k,{});const t=Date.now();let ch=0;for(const x of before)if(!now.includes(x)){d[x]=t;ch=1}if(ch)store.set(k,d)};const saveLikes=()=>{const ids=LIKES.map(x=>x.id);tomb('pv.likedel',LIKES0,ids);LIKES0=ids;store.set('pv.likes',LIKES)};")
rep4("let FAVS=store.get('pv.favs',[]);const saveFavs=()=>store.set('pv.favs',FAVS);",
 "let FAVS=store.get('pv.favs',[]);const fk=f=>f.issue+'|'+f.a;let FAVS0=FAVS.map(fk);const saveFavs=()=>{const ks=FAVS.map(fk);tomb('pv.favdel',FAVS0,ks);FAVS0=ks;store.set('pv.favs',FAVS)};")
rep4("const SYNCED_LIVE=['pv.hl','pv.tags','pv.pos','pv.seen','pv.last','pv.hldel'];","const SYNCED_LIVE=['pv.hl','pv.tags','pv.pos','pv.seen','pv.last','pv.hldel','pv.likes','pv.likedel','pv.favs','pv.favdel'];")
rep4("last:store.get(K.last,null)});\nconst mergeData=","last:store.get(K.last,null),likes:store.get('pv.likes',[]),likedel:store.get('pv.likedel',{}),favs:store.get('pv.favs',[]),favdel:store.get('pv.favdel',{})});\nconst mergeData=")
rep4("seen:[...new Set([...(a.seen||[]),...(b.seen||[])])],last:a.last||b.last}};",
 "seen:[...new Set([...(a.seen||[]),...(b.seen||[])])],last:a.last||b.last,...mergeKeep(a,b)}};\nconst mergeKeep=(a,b)=>{const mx=(x,y)=>{const o={...(x||{})};for(const[k,v]of Object.entries(y||{}))o[k]=Math.max(o[k]||0,v);return o};const one=(A,B,del,key,cap)=>{const m=new Map();for(const x of [...(A||[]),...(B||[])]){const k=key(x),o=m.get(k);if(!o||(x.u||x.ts||0)>(o.u||o.ts||0))m.set(k,x)}let L=[...m.values()].filter(x=>!(del[key(x)]&&del[key(x)]>=(x.u||x.ts||0)));if(cap)L=L.sort((p,q)=>(q.ts||0)-(p.ts||0)).slice(0,cap);return L};\n  const likedel=mx(a.likedel,b.likedel),favdel=mx(a.favdel,b.favdel);return{likes:one(a.likes,b.likes,likedel,x=>x.id),likedel,favs:one(a.favs,b.favs,favdel,x=>x.issue+'|'+x.a,10),favdel}};")
rep4("if(d.last)store.set(K.last,d.last)};","if(d.last)store.set(K.last,d.last);if(d.likes){LIKES=d.likes;LIKES0=LIKES.map(x=>x.id);store.set('pv.likes',LIKES);store.set('pv.likedel',d.likedel||{})}if(d.favs){FAVS=d.favs;FAVS0=FAVS.map(x=>x.issue+'|'+x.a);store.set('pv.favs',FAVS);store.set('pv.favdel',d.favdel||{})}};")
# --- A3 Nididhyaas only via its own tile
rep4("const loadGR=async()=>grIdx||(grIdx=bkReg(await getJSON('granths/index.json')));",
 "const loadGR=async()=>grIdx||(grIdx=(d=>({...d,books:(d.books||[]).filter(b=>b.id!=='bk-g-nididhyaas-vaato')}))(bkReg(await getJSON('granths/index.json'))));")
# --- A5 first open (also after an empty sync): only the newest issue is New
rep4("if(!seen){seen=lib.slice(1).map(x=>x.id);store.set(K.seen,seen)}","if(!seen||!seen.length){seen=lib.slice(1).map(x=>x.id);store.set(K.seen,seen)}")
# --- B9 rename + drop Favourites tile
s=s.replace('Paravani PDFs','Paravani')
rep4('<div class="secs two"><a class="sec" href="#favs"><span class="cover ti fvc" aria-hidden="true">${tsvg(\'favs\')}</span><span style="flex:1"><b>Favourites</b></span><span class="arr" aria-hidden="true">→</span></a>','<div class="secs two">')
# --- B8 Continue / new issue card right under Thought of the day
rep4("${offlineNote()}${tod}${secs}${main}${installCard()}","${offlineNote()}${tod}${main}${secs}${installCard()}")
rep4('<small>All issues</small></a>','<small>Everything</small></a>')
rep4('<div class="foot"><a href="#sync">Sync across devices</a> · <a href="#help">Help</a>','<div class="foot"><a href="#sync">${GATED?\'Your account\':\'Sync across devices\'}</a> · <a href="#help">Help</a>')
# --- B10 search: All (default)
rep4('<div class="seg" role="group" aria-label="Search in"><button data-scope="pat">Patrika</button>','<div class="seg sseg" role="group" aria-label="Search in"><button data-scope="all">All</button><button data-scope="pat">Patrika</button>')
rep4('<div class="sfilt" id="sfilt"></div>','<p class="hint snote" id="snote"></p><div class="sfilt" id="sfilt"></div>')
rep4("let t,scope=store.get('pv.sscope','pat');","let t,scope=store.get('pv.sscope2','all');const NOTE={all:'Searches Patrika, Swamini Vato, Paravani, Pardarshi Paravani, Akshar Vani and Granths.',pv:'Includes Paravani, Pardarshi Paravani and Akshar Vani.'};")
rep4("const drawScope=()=>app.querySelectorAll('[data-scope]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.scope===scope));",
 "const drawScope=()=>{app.querySelectorAll('[data-scope]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.scope===scope));const n=$('snote');if(n)n.textContent=NOTE[scope]||''};")
rep4("scope=b.dataset.scope;store.set('pv.sscope',scope);","scope=b.dataset.scope;store.set('pv.sscope2',scope);")
i=s.find("  const load=async()=>{if(IX[scope])return IX[scope];");j=s.find("return IX[scope]={docs,paras}};",i)+len("return IX[scope]={docs,paras}};")
assert i>0 and j>i
L=s[i:j].replace("const load=async()=>{if(IX[scope])return IX[scope];","const load=async(sc=scope)=>{if(sc==='all')return loadAll();if(IX[sc])return IX[sc];").replace("scope===","sc===").replace("scope!==","sc!==").replace("return IX[scope]=","return IX[sc]=")
assert 'scope' not in L.replace('sc===','').replace('sc!==','').replace('sc=scope',''),L
L+="\n  const loadAll=()=>{if(!IX.all){IX.all={docs:[],paras:[],done:0};(async()=>{for(const p of ['pat','sv','pv','gr']){try{const r=await load(p);IX.all.docs.push(...r.docs);IX.all.paras.push(...r.paras)}catch(e){}IX.all.done++;if(scope==='all'&&$('sq')){if(IX.all.done===4)setup();else run()}}})()}return IX.all};"
s=s[:i]+L+s[j:]
rep4("const lab={sv:'All prakarans',pv:'All places and folders',gr:'All granths'}[scope];","const lab={sv:'All prakarans',pv:'All places and folders',gr:'All granths'}[scope];")
rep4("const d={is,a,coll,","const d={is,a,coll:coll||(sc==='pat'?'Patrika':sc==='sv'?'Swamini Vato':sc==='gr'?'Granths':''),")
rep4("info.textContent=th.length||hits.length?`${th.length} in titles · ${total} times in the text`:'Nothing found. Try a shorter word, or another section.';",
 "const still=scope==='all'&&IX.all&&IX.all.done<4?' · still searching…':'';info.textContent=th.length||hits.length?`${th.length} in titles · ${total} times in the text${still}`:still?'Searching…':'Nothing found. Try a shorter word, or another section.';")
rep4("const SEX={pat:","const SEX={all:['સુહૃદભાવ','ગોપીભાવ','1984','Ukai'],pat:")
# --- B11 pravachan heading: topic big, one small line
rep4("app.innerHTML=bar(issueName(is),{sub:'',extra,prog:true})+`<div class=\"wrap\"><div class=\"ihead\">${crumbs(crumbFor(is))}<h1 class=\"en\">${esc(issueName(is))}</h1>${is.vol?`<p>${esc(volText(is.vol))}</p>`:''}</div>",
 "const pa=pp&&is.articles[0],pcr=crumbFor(is),pcoll=pcr.length>1?pcr[pcr.length-1][0]:'';\n  app.innerHTML=bar(issueName(is),{sub:'',extra:pp?extra.replace(/<button class=\"ib\" data-do=\"index\"[^>]*>.*?<\\/button>/,''):extra,prog:true})+`<div class=\"wrap\"><div class=\"ihead\">${crumbs(pcr)}${pa?`<h1 class=\"gu pph\">${esc(pa.title)}</h1><p>${esc([pcoll,...(pa.subs||[])].filter(Boolean).filter((x,k,A)=>A.indexOf(x)===k).join(' · '))}</p>`:`<h1 class=\"en\">${esc(issueName(is))}</h1>${is.vol?`<p>${esc(volText(is.vol))}</p>`:''}`}</div>")
rep4("<section class=\"art\" id=\"${esc(a.id)}\"><h2>${esc(a.title)}</h2>${(a.subs||[]).map(s=>`<div class=\"sub\">${esc(s)}</div>`).join('')}",
 "<section class=\"art\" id=\"${esc(a.id)}\">${pp?'':`<h2>${esc(a.title)}</h2>${(a.subs||[]).map(s=>`<div class=\"sub\">${esc(s)}</div>`).join('')}`}")
# --- A1 wording (readers-only app: everything follows the sign-in)
rep4("<div class=\"backup\"><h3>Keep a copy</h3><p>Your highlights, topics and reading progress are saved on this phone only. Save a backup file to keep them safe or move them to another phone or computer.</p>\n    <a class=\"syncbtn\" href=\"#sync\">Sync across devices (optional sign-in) →</a>",
 "<div class=\"backup\"><h3>Keep a copy</h3><p>${GATED?'Your highlights, likes, favourites and reading place are saved with your sign-in, so they are the same on every phone and computer you use. You can also save a backup file.':'Your highlights, topics and reading progress are saved on this phone only. Save a backup file to keep them safe or move them to another phone or computer.'}</p>\n    ${GATED?'':'<a class=\"syncbtn\" href=\"#sync\">Sync across devices (optional sign-in) →</a>'}")
rep4("cur=null;app.innerHTML=bar('Sync across devices')+`<div class=\"wrap\"><div class=\"ihead\"><h1>Sync across devices</h1><p>Optional. Sign in only if you read on more than one phone, tablet or computer, and your highlights, topics and reading progress will follow you.</p></div>\n    <p class=\"hint\">Only your highlights, topics and reading progress are stored with your sign-in. Nothing is shared with anyone. You can keep using the app without signing in.</p>",
 "cur=null;app.innerHTML=(GATED?bar('Your account')+`<div class=\"wrap\"><div class=\"ihead\"><h1>Your account</h1><p>Your highlights, likes, favourites and reading place are saved with your sign-in, so they are the same on every phone and computer you use.</p></div>\n    <p class=\"hint\">Only you can see them. Nothing is shared with anyone.</p>`:bar('Sync across devices')+`<div class=\"wrap\"><div class=\"ihead\"><h1>Sync across devices</h1><p>Optional. Sign in only if you read on more than one phone, tablet or computer, and your highlights, topics and reading progress will follow you.</p></div>\n    <p class=\"hint\">Only your highlights, topics and reading progress are stored with your sign-in. Nothing is shared with anyone. You can keep using the app without signing in.</p>`)+`")
# --- A4 tour + help for all sections
rep4(" ['share','Share','Use “Share link”"," ['sv','Word meanings','In Swamini Vato, words with a dotted line under them have a meaning. Tap one to read it. The Index at the top of the Swamini Vato list has all meanings, people, prasangs and topics.'],\n ['share','Share','Use “Share link”")
i=s.find("const helpView=()=>{");j=s.find("\n/* ---------- navigation: back returns",i);assert i>0 and j>i
H='''const helpView=()=>{
  cur=null;
  app.innerHTML=bar('Help')+`<div class="wrap help"><div class="ihead"><h1>How to use this app</h1></div><p><a class="ib pri" href="#tour" style="display:inline-flex;padding:0 16px;text-decoration:none">Show the short tour</a></p>
  <h3>What's inside</h3><p><b>Patrika</b>: the monthly issues. <b>Swamini Vato</b>: all 16 Prakarans, with word meanings and an Index. <b>Nididhyaas Vaato</b>. <b>Faxes</b> from Swamishree. <b>Paravani</b>: gosthis and Sadhak Shibirs. <b>Pardarshi Paravani</b>. <b>Akshar Vani</b>: Guruhari's pravachans. <b>Granths</b>: the books.</p>
  <h3>Add it to your home screen</h3><p><b>iPhone:</b> open the link in Safari, tap Share ${I.ios}, then <b>Add to Home Screen</b>.<br><b>Android:</b> open it in Chrome, tap <b>⋮</b>, then <b>Add to Home screen</b> or <b>Install app</b>.<br>After that it opens like an app. Anything you have opened once can be read again without internet.</p>
  <h3>Reading</h3><p>Everything reads top to bottom in one column, and the app remembers where you stopped. The <b>Continue</b> card on Home takes you back to the last thing you read. In an issue or a book, tap ${I.list} for the contents. A pravachan has ← Previous and Next → at the end.</p>
  <h3>Swamini Vato and Nididhyaas</h3><p>Each vat shows on its own screen: tap ← → at the bottom, swipe, or use the arrow keys. Tap the vat number to jump to any vat. In Swamini Vato, words with a dotted line under them have a meaning: tap one to read it. The <b>Index</b> at the top of the Swamini Vato list has the word meanings, people, prasangs, topics, Swami's words about himself, Yogi Vani and lists.</p>
  <h3>Like, Favourite, Highlight and Tags</h3><p><b>♡ Like</b> keeps a vat, a pravachan or a fax. <b>☆ Favourite</b> is for up to 10 things you are studying now; the Favourites tab opens them in one tap. <b>Highlight</b>: press and hold a word, drag over the lines you want, then tap Highlight. <b>Tags</b> are your own topics, so you can find things later. Likes, highlights and tags all show under <b>Highlights</b>.</p>
  <h3>Search</h3><p>Search looks through everything, or pick one section. Type a word, a year (1984), a month (Dec 1978) or a place (Ukai). Common words like સ્વામીજી appear almost everywhere, so add a second word.</p>
  <h3>Share a quote</h3><p>Select some text and tap <b>Share quote</b>. It becomes a picture you can send on WhatsApp or save to Photos. Faxes can't be shared as quotes.</p>
  <h3>Text size, font and theme</h3><p>Tap <b>Aa</b> to make the text bigger or smaller, choose a font, and pick Light, Sepia or Night.</p>
  <h3>Read aloud</h3><p>Tap ${I.speak} to have the text read to you from where you are. Android uses a Gujarati voice (you may need to install it once in Settings › Text-to-speech). iPhone has no Gujarati voice, so the app offers a Hindi voice. <b>No sound?</b> Turn off Silent mode on your iPhone and turn the volume up.</p>
  <h3>Your account</h3><p>Your highlights, likes, favourites and reading place follow your sign-in on every device. <a href="#sync">Your account</a> shows who is signed in, and lets you sign out.</p>
  <div class="foot">HP Aachaman</div></div>`;
  document.title='Help · HP Aachaman';
};'''

s=s[:i]+H+s[j:]
open(p,'w').write(s)
q=os.path.join(sys.argv[1],'preview','index.html');h=open(q).read()
css='''.pph{font-size:28px;line-height:1.35;margin-top:4px}
.sseg{flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none}.sseg button{flex:none;padding:0 13px}.snote{margin:4px 0 8px}
'''
k=h.index('</style>');h=h[:k]+css+h[k:];open(q,'w').write(h)
print('r44 ok')
s=open(p).read()
rep4("$('upf').onchange=async()=>{const fs=[...$('upf').files];const info=$('upi');let up=0,skip=0;","$('upf').onchange=async()=>{const fs=[...$('upf').files];const info=$('upi');let up=0,skip=0;$('upf').disabled=true;")
rep4("info.textContent=`Done · ${up} uploaded, ${skip} unchanged.`};","info.textContent=`Done · ${up} uploaded, ${skip} unchanged.`;$('upf').disabled=false};")
open(p,'w').write(s);print('r44b ok')
