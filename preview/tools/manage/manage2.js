const sha8=async str=>[...new Uint8Array(await crypto.subtle.digest('SHA-1',new TextEncoder().encode(str)))].slice(0,8).map(b=>b.toString(16).padStart(2,'0')).join('');
const rawJ=async p=>JSON.parse(await cget(p));
const GEMINI=`Convert this Gujarati PDF into clean Unicode Gujarati plain text, exactly as written. Do not summarise, translate, correct or rephrase anything.

Rules:
- Skip the cover page, the અનુક્રમણિકા (index) pages and all page numbers.
- Start each pravachan / sabha with a line in this exact form:
### DD-MM-YYYY | <time or place> | <short topic>
- After that, write the body paragraph by paragraph, with one blank line between paragraphs. Join lines that were only wrapped by the page width, and join paragraphs that continue across a page break.
- Keep જય lines, પત્ર : lines and any સ્વાધ્યાય: section with its • bullets as they are.
- If a word is unreadable, write it as [?word?].
- Return everything as one .txt file.`;
const MON3=['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const parseTxt=(txt,fname)=>{txt=txt.replace(/\r/g,'').replace(/૫\.પૂ/g,'પ.પૂ');const secs=txt.split(/^### /m);const out=[];
  const mk=(head,body)=>{let [date,when,topic]=head.split('|').map(x=>(x||'').trim());let dt='',m=date.match(/^(\d{1,2})[-./](\d{1,2})[-./](\d{4})$/);
    if(m)dt=`${+m[1]} ${MON3[+m[2]]} ${m[3]}`;else if(date){topic=topic||date}
    const title=(topic||fname||'Pravachan').split(/[,.]/)[0].trim().slice(0,80)||'Pravachan';
    const blocks=body.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>/^સ્વાધ્યાય\s*[:ઃ]?$/.test(l)?{k:'h',x:'સ્વાધ્યાય'}:{k:'p',x:l});
    return {title,dt,when,blocks}};
  if(secs.length<2){out.push(mk('|'+'|'+(fname||''),txt))}else for(const s of secs.slice(1)){const i=s.indexOf('\n');out.push(mk(i<0?s:s.slice(0,i),i<0?'':s.slice(i+1)))}
  return out.filter(x=>x.blocks.length)};
const slug=s=>(s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40))||('f'+Date.now().toString(36));
const toDataURL=f=>new Promise((res,rej)=>{const img=new Image();img.onload=()=>{let w=img.naturalWidth,h=img.naturalHeight;const s=Math.min(1,1600/Math.max(w,h));w=Math.round(w*s);h=Math.round(h*s);
  const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);let q=.85,u=c.toDataURL('image/jpeg',q);while(u.length>590000&&q>.5){q-=.08;u=c.toDataURL('image/jpeg',q)}URL.revokeObjectURL(img.src);res(u)};img.onerror=rej;img.src=URL.createObjectURL(f)});
const GMN=['જાન્યુઆરી','ફેબ્રુઆરી','માર્ચ','એપ્રિલ','મે','જૂન','જુલાઈ','ઑગસ્ટ','સપ્ટેમ્બર','ઑક્ટોબર','નવેમ્બર','ડિસેમ્બર'];
const guD=n=>String(n).replace(/\d/g,d=>'૦૧૨૩૪૫૬૭૮૯'[d]);
const GEMINI_P=`These are the pages of one monthly issue of a Gujarati magazine (screenshots, a PDF or a screen recording). Copy the articles into clean Unicode Gujarati text, exactly as printed. Do not summarise, translate, correct or rephrase anything.

Include every article. Skip the cover, the page-2 preface/editorial, photo-only pages, advertisements and boxed side quotes.

Write each article in this format:
# <article title>
## <line under the title, e.g. the date/topic line or the "આશિષ" line> (one ## line each, keep them as printed)
@page <printed page number>   (put this line where each new printed page starts)
<paragraph>
<blank line>
<paragraph>

Other rules:
- In-article sub-headings (e.g. પ્રસંગ-૧) start with ### .
- Verse / kirtan lines start with > (one line each).
- Bullet points start with - .
- If an article continues on a later page ("અનુસંધાન પાન …"), join the continuation into that article, with its @page line.
- Join lines that were only wrapped by the column width.
- If a word is unreadable, write it as [?word?].
- Return everything as one .txt file.`;
const parseIssueTxt=txt=>{const TERM=['.','!','?','’','”','…','***',':','-'];const arts=[];let a=null,pend=null;
  for(let line of txt.replace(/\r/g,'').split('\n')){if(!line.trim())continue;
    if(line.startsWith('# ')){a={title:line.slice(2).trim(),subs:[],pages:[],blocks:[]};arts.push(a);pend=null;continue}
    if(!a){a={title:'',subs:[],pages:[],blocks:[]};arts.push(a)}
    const mark=()=>{const m=pend?`{{pg:${pend}}}`:'';pend=null;return m};
    if(line.startsWith('### ')){a.blocks.push({k:'h',x:mark()+line.slice(4).trim()});continue}
    if(line.startsWith('## ')){a.subs.push(line.slice(3).trim());continue}
    const pm=line.match(/^@page\s+(\d+)/);if(pm){pend=+pm[1];a.pages.push(pend);continue}
    if(line.startsWith('@'))continue;
    let k='p';if(line.startsWith('> ')){k='v';line=line.slice(2)}else if(line.startsWith('- ')){k='b';line=line.slice(2)}
    const L=a.blocks[a.blocks.length-1],mk=mark();
    if(k==='p'&&L&&L.k==='p'&&!TERM.some(t=>L.x.trimEnd().endsWith(t)))L.x+=' '+mk+line;
    else if(k==='v'&&L&&L.k==='v'&&!mk)L.x+='\n'+line;else a.blocks.push({k,x:mk+line})}
  return arts.filter(x=>x.blocks.length).map((x,i)=>({id:'a'+(i+1),title:x.title||'લેખ '+(i+1),subs:x.subs,pages:x.pages,blocks:x.blocks}))};
const MGLOG='manage/log.json',MGCH='manage/changes.json';
const mgReset=()=>{lib=null;extras=null;pvIdx=null;faxIdx=null;grIdx=null;ppIdx=null;svIdx=null;for(const k in PK)delete PK[k];for(const k in cache)delete cache[k];};
const mgPut=async(files,msg)=>{const meta=await PSync.meta();let log=[],ch=[];try{log=JSON.parse(await PSync.content(MGLOG))}catch(e){}try{ch=JSON.parse(await PSync.content(MGCH))}catch(e){}
  for(const [path,obj] of files){const str=typeof obj==='string'?obj:JSON.stringify(obj);const h=await sha8(str);
    let err=null;for(let t=0;t<3;t++){try{await PSync.putContent(path,str,h);err=null;break}catch(e){err=e;try{await PSync.refresh()}catch(x){}await new Promise(r=>setTimeout(r,2000*(t+1)))}}if(err)throw err;
    meta[path]=h;if(!log.includes(path))log.push(path)}
  await PSync.putContent(MGLOG,JSON.stringify(log),'');if(msg){ch.unshift({t:Date.now(),m:msg});await PSync.putContent(MGCH,JSON.stringify(ch.slice(0,40)),'')}
  await PSync.setMeta(meta);CMETA=meta;store.set('pv.cmeta',meta);
  if(files.some(([p])=>p==='paravani/index.json'||p==='faxes/index.json'))await mgAcl(files);mgReset()};
/* AVM-only: content/_acl lists every file General readers may not open (Firestore rules check it) */
const mgAcl=async(files=[])=>{const pick=(p,d)=>{const f=files.find(x=>x[0]===p);const v=f?f[1]:d;return typeof v==='string'?JSON.parse(v):v};
  const pv=pick('paravani/index.json',MG.pv)||{sections:[]},fx=pick('faxes/index.json',MG.fx)||{cats:[],faxes:[]};const m={};const id=p=>p.replace(/\//g,'|');
  for(const s of pv.sections||[])for(const u of s.subs||[])if(u.avm){for(const it of u.items||[]){const pk=packOf(it.id);m[id('books/'+(pk||it.id)+'.json')]=true}if(u.book)m[id('books/'+u.book+'.json')]=true}
  const hid=new Set((fx.cats||[]).filter(c=>c.avm).map(c=>c.id));for(const f of fx.faxes||[])if(hid.has(f.cat))for(const p of f.imgs||[])m[id('faxes/'+p)]=true;
  m[id('tod/picks-avm.json')]=true;m[id('tod/auto-avm.json')]=true;await PSync.setAcl(m);return Object.keys(m).length};
const MGERR=x=>(x&&(x.code||x.message))||String(x);
/* --- Gemini --- */
const GK='hpa.gkey',GMD='hpa.gmodel',GAPI='https://generativelanguage.googleapis.com/v1beta/';
const gKey=()=>localStorage.getItem(GK)||'';
const gModels=async key=>{const r=await fetch(GAPI+'models?pageSize=200',{headers:{'x-goog-api-key':key}});if(!r.ok)throw new Error(r.status===400||r.status===403?'Google did not accept this key':'Gemini error '+r.status);
  const d=await r.json();return (d.models||[]).filter(m=>(m.supportedGenerationMethods||[]).includes('generateContent')).map(m=>m.name.replace(/^models\//,''))};
const gPick=L=>{const c=L.map(n=>{const m=n.match(/^gemini-(\d+(?:\.\d+)?)-(flash|pro)$/);return m?{n,v:+m[1],f:m[2]==='flash'}:null}).filter(Boolean);c.sort((a,b)=>(b.f-a.f)||(b.v-a.v));return c.length?c[0].n:'gemini-2.5-flash'};
const gGen=async(parts,st)=>{const key=gKey();if(!key)throw new Error('Set up Gemini first');const model=localStorage.getItem(GMD)||'gemini-2.5-flash';
  const cfgs=[{temperature:0,maxOutputTokens:65536,thinkingConfig:{thinkingBudget:0}},{temperature:0,maxOutputTokens:65536},{temperature:0}];
  let ci=0;for(let t=0;t<6;t++){let r;try{r=await fetch(GAPI+'models/'+model+':generateContent',{method:'POST',headers:{'content-type':'application/json','x-goog-api-key':key},body:JSON.stringify({contents:[{role:'user',parts}],generationConfig:cfgs[ci]})})}catch(e){if(t<5){await new Promise(z=>setTimeout(z,5000));continue}throw new Error('No connection to Gemini')}
    if(r.ok){const d=await r.json();const c=(d.candidates||[])[0];if(!c||!c.content)throw new Error('Gemini returned nothing'+(d.promptFeedback&&d.promptFeedback.blockReason?' ('+d.promptFeedback.blockReason+')':''));
      let txt=(c.content.parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join('');txt=txt.replace(/^\s*```[a-z]*\n/,'').replace(/\n```\s*$/,'');return {txt,cut:c.finishReason==='MAX_TOKENS'}}
    if(r.status===400&&ci<cfgs.length-1){ci++;t--;continue}
    if(r.status===429||r.status>=500){if(st)st(`Gemini is busy, trying again in ${20*(t+1)} seconds…`);await new Promise(z=>setTimeout(z,20000*(t+1)));continue}
    let m='';try{m=(await r.json()).error.message}catch(e){}throw new Error('Gemini error '+r.status+(m?': '+m:''))}
  throw new Error('Gemini is too busy right now. Try again in a few minutes.')};
const loadScript=src=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('Could not load '+src));document.head.appendChild(s)});
const pdfLibJ=async()=>window.PDFLib||(await loadScript('lib/pdf-lib.min.js'),window.PDFLib);
const pdfJs=async()=>{const m=await import(new URL('lib/pdf.min.mjs',location.href).href);m.GlobalWorkerOptions.workerSrc=new URL('lib/pdf.worker.min.mjs',location.href).href;return m};
const b64=buf=>{let s='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
const PER=6;
const pdfUnits=async(buf,name)=>{try{const {PDFDocument}=await pdfLibJ();const src=await PDFDocument.load(buf,{ignoreEncryption:true});const n=src.getPageCount();const out=[];
    for(let a=0;a<n;a+=PER){const d=await PDFDocument.create();const idx=[...Array(Math.min(PER,n-a)).keys()].map(i=>a+i);(await d.copyPages(src,idx)).forEach(p=>d.addPage(p));out.push({parts:[{inline_data:{mime_type:'application/pdf',data:b64(await d.save())}}],a:a+1,b:a+idx.length,n,name})}
    return out}catch(e){if(buf.byteLength>18e6)throw new Error(name+' could not be split and is too big to send whole');return [{parts:[{inline_data:{mime_type:'application/pdf',data:b64(buf)}}],a:0,b:0,n:0,name}]}};
const imgB64=f=>new Promise((res,rej)=>{const img=new Image();img.onload=()=>{let w=img.naturalWidth,h=img.naturalHeight;const s=Math.min(1,2200/Math.max(w,h));w=Math.round(w*s);h=Math.round(h*s);const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);URL.revokeObjectURL(img.src);res(c.toDataURL('image/jpeg',.88).split(',')[1])};img.onerror=()=>rej(new Error(f.name+' is not a picture the browser can open'));img.src=URL.createObjectURL(f)});
const TERMS=['.','!','?','’','”','…','***',':','-','॥','।',')'];
/* PDF -> text in the browser (works for PDFs with real Gujarati text; old-font or scanned PDFs are refused) */
const pdfText=async f=>{const pj=await pdfJs();const doc=await pj.getDocument({data:await f.arrayBuffer()}).promise;const lines=[];
  for(let p=1;p<=doc.numPages;p++){const tc=await (await doc.getPage(p)).getTextContent();let ln=null;
    for(const it of tc.items){if(!('str' in it))continue;const y=it.transform[5],h=Math.abs(it.transform[3])||it.height||10;
      if(!ln||Math.abs(ln.y-y)>h*.5){ln={p,y,h,s:''};lines.push(ln)}ln.s+=it.str;if(it.hasEOL)ln=null}}
  const L=lines.map(l=>({...l,s:l.s.replace(/\s+/g,' ').trim()})).filter(l=>l.s&&!/^[\d૦-૯\s\-–.|]+$/.test(l.s));
  const gaps=[];for(let i=1;i<L.length;i++)if(L[i].p===L[i-1].p){const g=L[i-1].y-L[i].y;if(g>0)gaps.push(g)}gaps.sort((a,b)=>a-b);const med=gaps.length?gaps[gaps.length>>1]:14;
  let out='';for(let i=0;i<L.length;i++){const l=L[i],pv=L[i-1];let brk=!pv;if(pv){if(pv.s.startsWith('###')||l.s.startsWith('###'))brk=true;else if(pv.p===l.p)brk=(pv.y-l.y)>med*1.45;else brk=TERMS.some(t=>pv.s.endsWith(t))}
    out+=(i?(brk?(pv.s.startsWith('###')?'\n':'\n\n'):' '):'')+l.s}
  const gu=(out.match(/[઀-૿]/g)||[]).length,la=(out.match(/[A-Za-z]/g)||[]).length;
  if(out.length<40*doc.numPages||gu<(gu+la)*.5)throw new Error('OLDFONT');return out};
/* files -> text: .txt files as they are, PDFs through pdfText */
const readDocs=async(files,prompt,st,hdr)=>{const fl=[...files].sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));let out='';
  for(const f of fl){let t;if(/\.txt$/i.test(f.name)||f.type==='text/plain')t=await f.text();
    else if(/\.pdf$/i.test(f.name)||f.type==='application/pdf'){st('Reading '+f.name+'…');try{t=await pdfText(f)}catch(e){if(MGERR(e)==='OLDFONT'){const x=new Error('OLDFONT');x.file=f.name;throw x}throw e}}
    else throw new Error(f.name+' is not a PDF or a .txt file');
    t=t.replace(/\r/g,'').trim();if(hdr&&!/^### /m.test(t)){const nm=f.name.replace(/\.(txt|pdf)$/i,''),m=nm.match(/(\d{1,2})[-_.](\d{1,2})[-_.](\d{4})/);
      t='### '+(m?`${m[1]}-${m[2]}-${m[3]}`:'')+' | | '+nm.replace(/(\d{1,2})[-_.](\d{1,2})[-_.](\d{4})/,'').replace(/[-_]+/g,' ').trim()+'\n'+t}
    out+=(out?'\n\n':'')+t}
  return {txt:out,warn:[]}};
const nUnsure=bl=>bl.reduce((n,b)=>n+((b.x||'').match(/\[\?[^\]]*\?\]/g)||[]).length,0);
const chip=n=>n?`<span class="mgchip warn">${n} word${n===1?'':'s'} to check</span>`:'<span class="mgchip ok">Ready</span>';
/* blocks <-> editable text */
const bl2txt=bl=>bl.map(b=>b.k==='h'?'### '+b.x:b.k==='v'?b.x.split('\n').map(l=>'> '+l).join('\n'):b.k==='b'?'- '+b.x:b.x).join('\n\n');
const txt2bl=(t,old=[])=>{const out=t.replace(/\r/g,'').split(/\n\s*\n/).map(c=>c.trim()).filter(Boolean).map(c=>{const L=c.split('\n').map(x=>x.trim());
    if(c.startsWith('### '))return {k:'h',x:c.slice(4).replace(/\n/g,' ')};if(L.every(x=>x.startsWith('>')))return {k:'v',x:L.map(x=>x.replace(/^>\s?/,'')).join('\n')};
    if(c.startsWith('- '))return {k:'b',x:c.slice(2).replace(/\n/g,' ')};return {k:'p',x:L.join(' ')}});
  if(out.length===old.length)out.forEach((b,i)=>{if(old[i].k===b.k)for(const k in old[i])if(!(k in b))b[k]=old[i][k]});return out};
const dkey=s=>{const m=String(s||'').match(/(\d{1,2}) ([A-Z][a-z]{2}) (\d{4})/);return m?m[3]+String(MON3.indexOf(m[2])).padStart(2,'0')+m[1].padStart(2,'0'):''};
const pad2=n=>String(n).padStart(2,'0');
const pvPack=u=>u.id==='swamishree'?'pk-gs':'pk-pv-'+u.id;
const pvId=(u,n)=>u.id==='swamishree'?'bk-gs-'+pad2(n):'bk-pv-'+u.id+'-'+pad2(n);
const itemNo=it=>+((it.id.match(/-(\d+)$/)||[0,0])[1]);
const ddmm=s=>{const m=String(s||'').trim().match(/^(\d{1,2})[-./ ](\d{1,2})[-./ ](\d{4})$/);return m?`${+m[1]} ${MON3[+m[2]]} ${m[3]}`:''};

/* granth "vat books": sv-91, sv-92 … read one vat per screen */
const VBK=k=>/^sv-\d\d$/.test(k||'');
const vbNextId=()=>{let m=90;for(const b of MG.gr.books)if(VBK(b.id))m=Math.max(m,+b.id.slice(3));return 'sv-'+(m+1)};
const toVat=(arts,name,by,id)=>{const D='૦૧૨૩૪૫૬૭૮૯',gd=k=>String(k).replace(/\d/g,d=>D[d]);
  const run=strict=>{let n=0,cv=null;const V=[],pre=[];const push=t=>{t=t.trim();if(!t)return;if(cv)cv.x+=(cv.x?' ':'')+t;else pre.push(t)};
    for(const a of arts)for(const b of a.blocks||[]){let x=(b.x||'').replace(/\{\{pg:\d+\}\}/g,'');if(b.k==='h'){x=x.replace(/^[\s|]+/,'');if(!n&&!/[઀-૿]/.test(x))continue}
      if(b.k==='h'&&!strict){if(n){V.push({k:'h',x});cv=null}else pre.push(x);continue}
      if(!strict){n++;cv={k:'p',x:'',n};V.push(cv);push(x);continue}
      for(;;){const k=n+1;const m=x.match(new RegExp('(^|\\s)\\(?(?:'+gd(k)+'|'+k+')\\s*[.)]\\s*'));if(!m)break;push(x.slice(0,m.index));n=k;cv={k:'p',x:'',n};V.push(cv);x=x.slice(m.index+m[0].length)}
      push(x)}
    return {n,V,pre}};
  let r=run(true);if(r.n<3)r=run(false);
  let title=(arts[0]&&arts[0].title)||'';if(/^લેખ\s*[૦-૯0-9]+$/.test(title))title='';let subs=[...((arts[0]&&arts[0].subs)||[])];const pre=r.pre;
  if(!title&&pre.length){const p=pre.shift();const i=p.indexOf(' (');if(i>0){title=p.slice(0,i).trim();subs.push(p.slice(i+1).trim())}else title=p}
  subs.push(...pre);title=title||name;
  return {id,book:'sv',n:+id.slice(3),name,theme:title,by:by||'',articles:[{id:'a1',title,subs,pages:[],blocks:r.V.filter(b=>b.k!=='p'||b.x)}]}};
/* ---------- Manage area (owner only) ---------- */
const MGI={plus:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  up:'<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#8a1538" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>'};
const MGSEC=[['patrika','Patrika'],['sv','Swamini Vato'],['nd','Nididhyaas Vaato'],['paravani','Paravani'],['pardarshi','Pardarshi Paravani'],['akshar','Akshar Vani'],['granths','Granths'],['faxes','Faxes']];
const MG={};
const mgLoad=async()=>{const g=async(p,d)=>{try{return await rawJ(p)}catch(e){return d}};
  [MG.pi,MG.svi,MG.pv,MG.pp,MG.gr,MG.fx]=await Promise.all([g('issues/index.json',[]),g('sv/index.json',{prakarans:[]}),g('paravani/index.json',{sections:[]}),g('pardarshi/index.json',{folders:[]}),g('granths/index.json',{books:[]}),g('faxes/index.json',{cats:[],faxes:[]})]);
  try{MG.ch=JSON.parse(await PSync.content(MGCH))}catch(e){MG.ch=[]}};
const pvSecs=c=>MG.pv.sections.filter(s=>c==='akshar'?s.id==='akshar':s.id!=='akshar');
const mgCount=c=>{const n=a=>a.reduce((t,u)=>t+(u.items||[]).length,0);
  if(c==='patrika')return [MG.pi.length,MG.pi.length+' issue'+(MG.pi.length===1?'':'s')+(MG.pi.length?' · '+MON3[MG.pi[MG.pi.length-1].month]+' '+MG.pi[MG.pi.length-1].year+' – '+MON3[MG.pi[0].month]+' '+MG.pi[0].year:'')];
  if(c==='sv'){const p=MG.svi.prakarans;const v=p.reduce((t,x)=>t+(x.vato||0),0);return [p.length,p.length+' prakaran · '+v.toLocaleString('en-IN')+' vato']}
  if(c==='nd')return [MG.svi.nd||0,(MG.svi.nd||0)+' vato'];
  if(c==='paravani'||c==='akshar'){const S=pvSecs(c);const subs=S.flatMap(s=>s.subs);return [subs.length,subs.length+' folder'+(subs.length===1?'':'s')+' · '+n(subs)+' pravachans']}
  if(c==='pardarshi'){const f=MG.pp.folders;return [f.length,f.length+' folders · '+n(f)+' pravachans']}
  if(c==='granths')return [MG.gr.books.length,MG.gr.books.length+' books'];
  if(c==='faxes')return [MG.fx.faxes.length,MG.fx.cats.length+' categories · '+MG.fx.faxes.length+' faxes'];return [0,'']};
const mgShell=(act,main)=>{const nav=[['Overview','manage','']];
  const L=`<a href="#manage"${act==='overview'?' class="on" aria-current="page"':''}>Overview</a><h4>Content</h4>`+MGSEC.map(([c,n])=>`<a href="#${c==='patrika'?'manage/patrika':c==='faxes'?'manage/faxes':'manage/sec/'+c}"${act===c?' class="on" aria-current="page"':''}>${n}<span>${mgCount(c)[0]}</span></a>`).join('')+
    `<h4>Home page</h4><a href="#manage/tod"${act==='tod'?' class="on" aria-current="page"':''}>Thought of the day</a><h4>People</h4><a href="#manage/readers"${act==='readers'?' class="on" aria-current="page"':''}>Readers<span id="mgnr"></span></a><a href="#stats">Stats</a>`;
  return `<div class="mg2"><header class="mgtop"><div class="mgbrand"><b>HP Aachaman</b><span>Manage</span></div><a href="#library">Open the app</a><span class="mgwho" id="mgwho"></span></header>
  <div class="mgbody"><nav class="mgnav" aria-label="Manage menu">${L}</nav><main class="mgmain">${main}</main></div></div><dialog id="mgdlg" class="mgdlg"></dialog>`};
const mgCrumb=a=>`<div class="mgcrumb">${a.map(([t,h],i)=>h&&i<a.length-1?`<a href="#${h}">${esc(t)}</a>`:esc(t)).join(' › ')}</div>`;
const mgHead=(t,p,btns='')=>`<div class="mghead"><div><h1>${esc(t)}</h1>${p?`<p class="mgmute">${p}</p>`:''}</div>${btns?`<div class="mgbtns">${btns}</div>`:''}</div>`;
const mgDlg=html=>{const d=$('mgdlg');d.innerHTML=html;if(!d.open)d.showModal();return d};
const mgClose=()=>{const d=$('mgdlg');if(d&&d.open)d.close()};
const mgWhen=t=>{const d=new Date(t);return d.getDate()+' '+MON3[d.getMonth()+1]};
const mgKeyDlg=(after)=>{mgDlg(`<form method="dialog" class="mgcard mgpad mgstack" id="mgkf"><h2>Set up Gemini</h2>
  <p class="mgmute">Gemini reads PDFs and pictures for you. It needs a free key from Google, set up once on this computer. The key stays in this browser only.</p>
  <ol class="mgol"><li>Open <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a> and sign in with the HP Aachaman Google account.</li><li>Press <b>Create API key</b> and copy it.</li><li>Paste it below.</li></ol>
  <label class="mgfld">Gemini key<input id="mgkey" autocomplete="off" spellcheck="false" value="${esc(gKey())}"></label><p class="mgmute" id="mgki"></p>
  <div class="mgbtns end"><button class="mgbtn" value="cancel" formnovalidate>Cancel</button><button class="mgbtn p" id="mgksave" type="button">Save key</button></div></form>`);
  $('mgksave').onclick=async()=>{const k=$('mgkey').value.trim();if(!k){localStorage.removeItem(GK);mgClose();return}$('mgki').textContent='Checking the key…';
    try{const L=await gModels(k);localStorage.setItem(GK,k);localStorage.setItem(GMD,gPick(L));$('mgki').textContent='Key works.';mgClose();say('Gemini is set up');if(after)after()}catch(e){$('mgki').textContent=MGERR(e)}}};
const mgBusy=(b,on,t)=>{if(!b)return;if(on){b.dataset.t=b.textContent;b.disabled=true;if(t)b.textContent=t}else{b.disabled=false;if(b.dataset.t)b.textContent=b.dataset.t}};
const mgTwice=(b,t='Press again to remove')=>{if(b.dataset.sure==='1')return true;b.dataset.sure='1';b.dataset.t0=b.textContent;b.textContent=t;b.classList.add('danger');setTimeout(()=>{if(b.isConnected&&b.dataset.sure==='1'){b.dataset.sure='';b.textContent=b.dataset.t0;b.classList.remove('danger')}},5000);return false};

/* ---------- overview ---------- */
const mgOverview=()=>{const cards=[['patrika','Add issue','manage/patrika'],['sv','',''],['nd','Add vat','manage/sec/nd'],['paravani','Add pravachans','manage/add/paravani'],['pardarshi','Add pravachans','manage/add/pardarshi'],['akshar','Add pravachans','manage/add/akshar'],['granths','Add book','manage/sec/granths'],['faxes','Add faxes','manage/faxes']];
  const open=c=>c==='patrika'?'manage/patrika':c==='faxes'?'manage/faxes':'manage/sec/'+c;
  return mgHead('Manage the app','Add, check and remove what readers see. A change shows in the app the next time a reader opens it.')+
  `<a class="mgnudge" id="mgnudge" href="#manage/tod" hidden></a><section aria-label="Quick actions" class="mgquick"><a class="mgbtn p" href="#manage/patrika">${MGI.plus} Patrika issue</a><a class="mgbtn p" href="#manage/add/akshar">${MGI.plus} Pravachans</a><a class="mgbtn p" href="#manage/faxes">${MGI.plus} Faxes</a><a class="mgbtn p" href="#manage/readers">${MGI.plus} Reader</a></section>
  <section class="mgstack"><h2>Sections</h2><div class="mggrid4">${cards.map(([c,a,h])=>`<div class="mgcard mgpad mgsc"><div><h3>${esc(MGSEC.find(x=>x[0]===c)[1])}</h3><div class="mgmute">${esc(mgCount(c)[1])}</div></div><div class="mgbtns"><a class="mgbtn s" href="#${open(c)}">Open</a>${a?`<a class="mgbtn s" href="#${h}">${MGI.plus} ${a}</a>`:''}</div></div>`).join('')}</div></section>
  <div class="mggrid3"><section class="mgcard mgpad mgstack mgspan2"><h2>Recent changes</h2><div class="mglog">${MG.ch.length?MG.ch.slice(0,8).map(x=>`<div><span>${esc(x.m)}</span><span class="mgmute">${mgWhen(x.t)}</span></div>`).join(''):'<p class="mgmute">Changes you make here will be listed.</p>'}</div></section>
  <div class="mgstack"><section class="mgcard mgpad mgstack"><h2>Readers</h2><div><b class="mgbig" id="mgrc">…</b> <span class="mgmute">invited readers</span></div><a class="mgbtn s" href="#manage/readers">Manage readers</a></section>
  <section class="mgcard mgpad mgstack"><h2>Backup</h2><p class="mgmute">One file with all the app\'s content: every issue, book, pravachan, fax and list. Keep it on your Mac. If anything is ever lost, upload it again on the Upload page. Do this once a month.</p><button class="mgbtn s" type="button" data-mg="backup">Download full backup</button></section></div></div>`};
const mgBackup=async b=>{mgBusy(b,1,'Preparing…');try{let log=[];try{log=JSON.parse(await PSync.content(MGLOG))}catch(x){}const out={};let meta={};try{meta=await PSync.meta()}catch(x){}
  const P=[...new Set([...Object.keys(meta),...log,'paravani/index.json','faxes/index.json','issues/index.json','issues/extras.json','pardarshi/index.json','granths/index.json','sv/index.json'])];let k=0,bad=0;
  for(const p of P){k++;if(k%10===0&&b)b.textContent='Preparing '+k+' of '+P.length+'…';try{out[p]=await PSync.content(p)}catch(x){bad++}}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(out)],{type:'application/json'}));a.download='hpa-content-backup-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();say('Backup downloaded · '+Object.keys(out).length+' files'+(bad?' · '+bad+' could not be read':''))}catch(x){say('Backup failed: '+MGERR(x))}mgBusy(b,0)};
/* ---------- one section: folders + items ---------- */
const mgFolders=c=>{if(c==='paravani'||c==='akshar')return pvSecs(c).flatMap(s=>s.subs.map(u=>({key:u.id,name:u.name,n:(u.items||[]).length,group:c==='paravani'?s.name:'',arr:s.subs,obj:u,sec:s})));
  if(c==='pardarshi')return MG.pp.folders.map(f=>({key:f.id,name:f.name,n:(f.items||[]).length,arr:MG.pp.folders,obj:f}));
  if(c==='granths')return MG.gr.books.map(b=>({key:b.id,name:b.name,n:'',arr:MG.gr.books,obj:b}));
  if(c==='sv')return MG.svi.prakarans.map(p=>({key:p.id,name:p.name,n:p.vato,obj:p,fixed:1}));
  if(c==='nd')return [{key:'sv-90',name:'Nididhyaas Vaato',n:MG.svi.nd||0,fixed:1}];return []};
const mgItems=async(c,f)=>{if(c==='paravani'||c==='akshar'||c==='pardarshi')return (f.obj.items||[]).map((it,i)=>({ix:i,id:it.id,title:it.title||it.name,sub:it.sub||'',it}));
  if(c==='granths'&&!VBK(f.key)){const b=await rawJ('books/'+f.key+'.json');return b.articles.map((a,i)=>({ix:i,title:a.title,sub:(a.subs||[]).join(' · '),chk:nUnsure(a.blocks)}))}
  if(c==='sv'||c==='nd'||VBK(f.key)){const d=await rawJ('sv/'+f.key+'.json');const bl=d.articles[0].blocks;return bl.map((b,i)=>b.n!=null?{ix:i,title:'Vat '+b.n,sub:b.x.slice(0,110)+(b.x.length>110?'…':''),gu:1}:null).filter(Boolean)}
  return []};
const MGS={};
const mgSection=async(c,fk)=>{const F=mgFolders(c);const f=F.find(x=>x.key===fk)||F[0];MGS.c=c;MGS.f=f;MGS.F=F;const name=MGSEC.find(x=>x[0]===c)[1];
  const isPV=c==='paravani'||c==='akshar'||c==='pardarshi';
  const btns=(isPV?`<button class="mgbtn" type="button" data-mg="newf">${MGI.plus} New folder</button><a class="mgbtn p" href="#manage/add/${c}${f?'/'+encodeURIComponent(f.key):''}">${MGI.plus} Add pravachans</a>`:'')+
    (c==='granths'?`<button class="mgbtn p" type="button" data-mg="addbook">${MGI.plus} Add book</button>`:'')+(c==='nd'?`<button class="mgbtn p" type="button" data-mg="addvat">${MGI.plus} Add vat</button>`:'');
  const desc={paravani:'Gosthis and Sadhak Shibirs. Folders show in the app in this order.',akshar:"Guruhari's pravachans. Folders show in the app in this order.",pardarshi:'Folders show in the app in this order.',granths:'Each book shows its chapters. Books show in the app in this order.',sv:'Fix a word in any vat. The text itself stays as it is.',nd:'One vat per screen in the app.'}[c]||'';
  let groups='',lastG=null;for(const x of F){if(x.group&&x.group!==lastG){groups+=`<h3 class="mgfg">${esc(x.group)}</h3>`;lastG=x.group}
    groups+=`<a href="#manage/sec/${c}/${encodeURIComponent(x.key)}" class="mgfrow${f&&x.key===f.key?' on':''}"${x.arr?` draggable="true" data-drag="${esc(x.key)}"`:''}><span>${esc(x.name)}</span><span class="mgmute">${x.n}</span></a>`}
  const one=F.length<2;
  return mgCrumb([['Overview','manage'],[name,'']])+mgHead(name,desc,btns)+`<div class="mgsplit">${one?'':`<section class="mgcard mgfolders" aria-label="Folders"><h2 class="mgcap">${c==='granths'?'Books':c==='sv'?'Prakaran':'Folders'}</h2>${groups}${F[0]&&F[0].arr?'<p class="mgmute mgsmall">Drag a folder to change its order.</p>':''}</section>`}
  <section class="mgstack mgright" id="mgitems">${f?'<p class="mgmute">Loading…</p>':'<p class="mgmute">Nothing here yet.</p>'}</section></div>`};
const mgDrawItems=async(q='',lim=60)=>{const {c,f}=MGS;if(!f)return;const box=$('mgitems');let L;try{L=await mgItems(c,f)}catch(e){box.innerHTML='<p class="mgmute">Could not load: '+esc(MGERR(e))+'</p>';return}MGS.L=L;
  const isPV=c==='paravani'||c==='akshar'||c==='pardarshi';const fixed=f.fixed;
  const Q=q.trim();const M=Q?L.filter(x=>(x.title+' '+x.sub).includes(Q)||x.title==='Vat '+Q):L;
  const avmT=(c==='paravani'||c==='akshar')&&f.obj?`<label class="mgavm"><input type="checkbox" data-mg="avm" data-k="sec"${f.obj.avm?' checked':''}><span><b>AVM only</b><span class="mgmute">Only Full readers can see this folder. General readers won't see it in lists, search or links.</span></span></label>`:'';
  const fb=fixed?'':`<div class="mgbtns"><button class="mgbtn s" type="button" data-mg="renf">${c==='granths'?'Rename book':'Rename folder'}</button><button class="mgbtn s" type="button" data-mg="rmf">${c==='granths'?'Remove book':'Remove folder'}</button>${c==='granths'?(VBK(f.key)?`<button class="mgbtn s" type="button" data-mg="addvat">${MGI.plus} Add vat</button>`:`<button class="mgbtn s" type="button" data-mg="tovat" title="For books of numbered vato, like Nididhyaas">One vat per screen</button>`):''}</div>`;
  const isV=c==='sv'||c==='nd'||VBK(f.key);const what=isV?'vat':c==='granths'?'chapter':'pravachan';
  box.innerHTML=`<div class="mghead2"><h2>${esc(f.name)}</h2>${fb}</div>${avmT}<div class="mgrow2"><span class="mgmute">${L.length} ${what}${L.length===1?'':isV?'o':'s'}${isPV?' · newest added go by date':''}</span>${L.length>20?`<label class="mgsearch"><span class="mgmute">Search</span><input id="mgq" value="${esc(Q)}" aria-label="Search this list"></label>`:''}</div>
  ${M.length?`<div class="mgtw"><table class="mgt"><thead><tr><th scope="col" style="width:6%">#</th><th scope="col" style="width:${isPV?40:58}%">Title</th>${isPV?'<th scope="col" style="width:18%">Date</th>':''}<th scope="col" style="width:${isPV?36:36}%;text-align:right">Actions</th></tr></thead><tbody>
  ${M.slice(0,lim).map(x=>`<tr><td class="mgmute">${x.ix+1}</td><td><div class="gu mgtt">${esc(x.title)}</div>${!isPV&&x.sub?`<div class="mgmute mgsmall${x.gu?' gu':''}">${esc(x.sub)}</div>`:''}${x.chk?' '+chip(x.chk):''}</td>${isPV?`<td>${esc((x.sub.split(' · ')[1]||x.sub))}</td>`:''}<td><div class="mgbtns end"><button class="mgbtn s" type="button" data-mg="edit" data-ix="${x.ix}">Edit</button>${c==='paravani'||c==='akshar'?`<button class="mgbtn s" type="button" data-mg="move" data-ix="${x.ix}">Move</button>`:''}${c==='sv'?'':`<button class="mgbtn s" type="button" data-mg="rmi" data-ix="${x.ix}">Remove</button>`}</div></td></tr>`).join('')}
  </tbody></table></div>${M.length>lim?`<div class="mgmute">Showing ${lim} of ${M.length} · <button class="mglink" type="button" data-mg="more" data-lim="${lim+100}">Show more</button></div>`:''}`:`<p class="mgmute">${Q?'Nothing matches.':'Nothing here yet.'}</p>`}
  <div class="mgcard mgpad mgsoft"><b>What the buttons do</b><span class="mgmute">Edit opens the text to fix a word or the title.${c==='paravani'||c==='akshar'?' Move sends it to another folder.':''}${c==='sv'?'':' Remove asks once more, then takes it out of the app.'}</span></div>`;
  const qi=$('mgq');if(qi){qi.oninput=()=>{clearTimeout(qi.t);qi.t=setTimeout(async()=>{await mgDrawItems(qi.value);const n=$('mgq');n.focus();n.setSelectionRange(n.value.length,n.value.length)},350)}}};
const mgEditDlg=({head,title,sub,text,subLabel,onSave,single})=>{mgDlg(`<form method="dialog" class="mgcard mgpad mgstack mgwide"><h2>${esc(head)}</h2>
  ${title!=null?`<label class="mgfld">Title<input id="mget" class="gu" value="${esc(title)}"></label>`:''}${sub!=null?`<label class="mgfld">${esc(subLabel||'Line under the title')}<input id="mges" class="gu" value="${esc(sub)}"></label>`:''}
  <label class="mgfld">Text <span class="mgmute mgsmall">${single?'':'One blank line between paragraphs. ### starts a heading, &gt; a verse line.'} Words marked [?…?] were unclear.</span><textarea id="mgetx" class="gu" rows="16">${esc(text)}</textarea></label><p class="mgmute" id="mgei"></p>
  <div class="mgbtns end"><button class="mgbtn" value="cancel" formnovalidate>Cancel</button><button class="mgbtn p" id="mgesave" type="button">Save</button></div></form>`);
  $('mgesave').onclick=async e=>{const b=e.target;mgBusy(b,1,'Saving…');try{await onSave($('mget')?$('mget').value.trim():null,$('mges')?$('mges').value.trim():null,$('mgetx').value);mgClose();say('Saved')}catch(x){$('mgei').textContent='Could not save: '+MGERR(x)}mgBusy(b,0)}};
const mgPvSave=async(c,f,it,title,sub,blocks)=>{const pk=packOf(it.id);const pack=await rawJ('books/'+pk+'.json');const bk=pack[it.id];const a=bk.articles[0];
  a.title=title;if(sub!=null)a.subs=sub?[sub]:[];a.blocks=blocks;it.title=title;const d=(sub||'').split(' · ')[0];if(sub!=null&&dkey(d)){const p=(it.sub||'').split(' · ');it.sub=p[0]+(p[0]&&d?' · ':'')+d}
  await mgPut([['books/'+pk+'.json',pack],[c==='pardarshi'?'pardarshi/index.json':'paravani/index.json',c==='pardarshi'?MG.pp:MG.pv]],'Edited '+title+' ('+f.name+')')};
const mgSecAct=async(a,b)=>{const {c,f,L}=MGS;const x=L&&b.dataset.ix!=null?L.find(y=>y.ix===+b.dataset.ix):null;const isPV=c==='paravani'||c==='akshar'||c==='pardarshi';const idxP=c==='pardarshi'?'pardarshi/index.json':'paravani/index.json',idxO=()=>c==='pardarshi'?MG.pp:MG.pv;
  if(a==='edit'&&x){if(isPV){const pack=await rawJ('books/'+packOf(x.id)+'.json');const ar=pack[x.id].articles[0];
      mgEditDlg({head:'Edit pravachan',title:ar.title,sub:(ar.subs||[])[0]||'',subLabel:'Date line',text:bl2txt(ar.blocks),onSave:async(t,s,tx)=>{await mgPvSave(c,f,x.it,t,s,txt2bl(tx,ar.blocks));mgDrawItems()}})}
    else if(c==='granths'&&!VBK(f.key)){const bk=await rawJ('books/'+f.key+'.json');const ar=bk.articles[x.ix];mgEditDlg({head:'Edit chapter',title:ar.title,text:bl2txt(ar.blocks),onSave:async(t,s,tx)=>{ar.title=t;ar.blocks=txt2bl(tx,ar.blocks);await mgPut([['books/'+f.key+'.json',bk]],'Edited '+f.name+' · '+t);mgDrawItems()}})}
    else{const d=await rawJ('sv/'+f.key+'.json');const bl=d.articles[0].blocks;mgEditDlg({head:'Edit '+x.title,text:bl[x.ix].x,single:1,onSave:async(t,s,tx)=>{bl[x.ix].x=tx.replace(/\s*\n\s*/g,' ').trim();await mgPut([['sv/'+f.key+'.json',d]],'Edited '+(c==='nd'?'Nididhyaas ':f.name+' · ')+x.title);mgDrawItems()}})}return}
  if(a==='rmi'&&x){if(!mgTwice(b))return;mgBusy(b,1,'Removing…');try{
      if(isPV){f.obj.items=f.obj.items.filter(i=>i.id!==x.id);if('n' in f.obj)f.obj.n=f.obj.items.length;await mgPut([[idxP,idxO()]],'Removed '+x.title+' from '+f.name)}
      else if(c==='granths'&&!VBK(f.key)){const bk=await rawJ('books/'+f.key+'.json');bk.articles.splice(x.ix,1);bk.articles.forEach((y,i)=>y.id='a'+(i+1));await mgPut([['books/'+f.key+'.json',bk]],'Removed a chapter from '+f.name)}
      else if(c==='nd'||VBK(f.key)){const K=c==='nd'?'sv-90':f.key;const d=await rawJ('sv/'+K+'.json');const bl=d.articles[0].blocks;const nx=bl[x.ix+1];bl.splice(x.ix,c==='nd'&&nx&&nx.n==null&&nx.k==='p'&&/^\(/.test(nx.x)?2:1);const W=[['sv/'+K+'.json',d]];if(c==='nd'){MG.svi.nd=bl.filter(y=>y.n!=null).length;W.push(['sv/index.json',MG.svi])}await mgPut(W,'Removed '+(c==='nd'?'Nididhyaas ':f.name+' · ')+x.title)}
      say('Removed');mgDrawItems();mgNavCounts()}catch(e){say('Could not remove: '+MGERR(e));mgBusy(b,0)}return}
  if(a==='move'&&x){const subs=MG.pv.sections.map(s=>`<optgroup label="${esc(s.name)}">${s.subs.filter(u=>u.id!==f.key).map(u=>`<option value="${esc(u.id)}">${esc(u.name)}</option>`).join('')}</optgroup>`).join('');
    mgDlg(`<form method="dialog" class="mgcard mgpad mgstack"><h2>Move pravachan</h2><p class="gu">${esc(x.title)}</p><label class="mgfld">Move to<select id="mgmv">${subs}</select></label><p class="mgmute mgsmall">Readers' highlights in this pravachan stay behind in the old place.</p><p class="mgmute" id="mgmi"></p>
      <div class="mgbtns end"><button class="mgbtn" value="cancel" formnovalidate>Cancel</button><button class="mgbtn p" id="mgmvb" type="button">Move</button></div></form>`);
    $('mgmvb').onclick=async e=>{mgBusy(e.target,1,'Moving…');try{let to=null;for(const s of MG.pv.sections)for(const u of s.subs)if(u.id===$('mgmv').value)to={s,u};
      const from=await rawJ('books/'+packOf(x.id)+'.json');const bk=from[x.id];to.u.items=to.u.items||[];const n=to.u.items.reduce((m,i)=>Math.max(m,itemNo(i)),0)+1;if(n>99)throw new Error('That folder is full (99)');
      const nid=pvId(to.u,n),tp='books/'+pvPack(to.u)+'.json';let tpk={};if(to.u.items.length){try{tpk=await rawJ(tp)}catch(z){}}
      const nm=to.u.name+' · Pravachan '+n;tpk[nid]={...bk,id:nid,name:nm,vol:to.s.name+' · '+to.u.name};const d=(bk.articles[0].subs||[])[0]||'';
      to.u.items.push({id:nid,name:nm,title:x.title,sub:['Pravachan '+n,dkey(d.split(' · ')[0])?d.split(' · ')[0]:''].filter(Boolean).join(' · ')});to.u.n=to.u.items.length;
      f.obj.items=f.obj.items.filter(i=>i.id!==x.id);f.obj.n=f.obj.items.length;delete from[x.id];
      await mgPut([[tp,tpk],['books/'+packOf(x.id)+'.json',from],['paravani/index.json',MG.pv]],'Moved '+x.title+' to '+to.u.name);mgClose();say('Moved');mgRoute()}catch(z){$('mgmi').textContent='Could not move: '+MGERR(z);mgBusy(e.target,0)}};return}
  if(a==='more'){mgDrawItems($('mgq')?$('mgq').value:'',+b.dataset.lim);return}
  if(a==='renf'&&f){mgDlg(`<form method="dialog" class="mgcard mgpad mgstack"><h2>Rename</h2><label class="mgfld">Name<input id="mgrn" value="${esc(f.name)}"></label><p class="mgmute" id="mgri"></p><div class="mgbtns end"><button class="mgbtn" value="cancel" formnovalidate>Cancel</button><button class="mgbtn p" id="mgrnb" type="button">Save</button></div></form>`);
    $('mgrnb').onclick=async e=>{const nm=$('mgrn').value.trim();if(!nm)return;mgBusy(e.target,1,'Saving…');try{const old=f.name;f.obj.name=nm;
      if(c==='granths'){const P=(VBK(f.key)?'sv/':'books/')+f.key+'.json';const bk=await rawJ(P);bk.name=nm;await mgPut([[P,bk],['granths/index.json',MG.gr]],'Renamed '+old+' to '+nm)}else await mgPut([[idxP,idxO()]],'Renamed '+old+' to '+nm);
      mgClose();mgRoute()}catch(z){$('mgri').textContent=MGERR(z);mgBusy(e.target,0)}};return}
  if(a==='rmf'&&f){if(!mgTwice(b,'Press again to remove '+f.name))return;mgBusy(b,1,'Removing…');try{f.arr.splice(f.arr.indexOf(f.obj),1);await mgPut([[c==='granths'?'granths/index.json':idxP,c==='granths'?MG.gr:idxO()]],'Removed '+f.name);say('Removed');location.hash='manage/sec/'+c}catch(e){say('Could not remove: '+MGERR(e));mgBusy(b,0)}return}
  if(a==='newf'){const secSel=c==='paravani'?`<label class="mgfld">Where<select id="mgnfs">${pvSecs(c).map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select></label>`:'';
    mgDlg(`<form method="dialog" class="mgcard mgpad mgstack"><h2>New folder</h2>${secSel}<label class="mgfld">Folder name<input id="mgnf" placeholder="e.g. Pune Shibir 2023"></label><p class="mgmute" id="mgnfi"></p><div class="mgbtns end"><button class="mgbtn" value="cancel" formnovalidate>Cancel</button><button class="mgbtn p" id="mgnfb" type="button">Create</button></div></form>`);
    $('mgnfb').onclick=async e=>{const nm=$('mgnf').value.trim();if(!nm){$('mgnfi').textContent='Type a name.';return}mgBusy(e.target,1,'Creating…');try{const id=mgNewFolder(c,nm,$('mgnfs')?$('mgnfs').value:'akshar');
      await mgPut([[idxP,idxO()]],'New folder '+nm);mgClose();location.hash='manage/sec/'+c+'/'+encodeURIComponent(id)}catch(z){$('mgnfi').textContent=MGERR(z);mgBusy(e.target,0)}};return}
  if(a==='addvat'){mgDlg(`<form method="dialog" class="mgcard mgpad mgstack mgwide"><h2>Add a vat${c==='nd'?' to Nididhyaas':' to '+esc(f.name)}</h2><label class="mgfld">Vat<textarea id="mgnv" class="gu" rows="8"></textarea></label><label class="mgfld">Reference line (optional)<input id="mgnvr" class="gu" placeholder="(સ્વામીની વાતો · પ્રકરણ 1 · વાત 1)"></label><p class="mgmute" id="mgnvi"></p><div class="mgbtns end"><button class="mgbtn" value="cancel" formnovalidate>Cancel</button><button class="mgbtn p" id="mgnvb" type="button">Add vat</button></div></form>`);
    $('mgnvb').onclick=async e=>{const t=$('mgnv').value.replace(/\s*\n\s*/g,' ').trim();if(!t){$('mgnvi').textContent='Type or paste the vat.';return}mgBusy(e.target,1,'Saving…');try{const K=c==='nd'?'sv-90':f.key;const d=await rawJ('sv/'+K+'.json');const bl=d.articles[0].blocks;const n=bl.reduce((m,y)=>Math.max(m,y.n||0),0)+1;
      bl.push({k:'p',x:t,n});const r=$('mgnvr').value.trim();if(r)bl.push({k:'p',x:r});const W=[['sv/'+K+'.json',d]];if(c==='nd'){MG.svi.nd=bl.filter(y=>y.n!=null).length;W.push(['sv/index.json',MG.svi])}await mgPut(W,'Added '+(c==='nd'?'Nididhyaas':f.name)+' vat '+n);mgClose();say('Added');mgDrawItems();mgNavCounts()}catch(z){$('mgnvi').textContent=MGERR(z);mgBusy(e.target,0)}};return}
  if(a==='tovat'&&f){if(!mgTwice(b,'Press again: show '+f.name+' one vat per screen'))return;mgBusy(b,1,'Changing…');try{const bk=await rawJ('books/'+f.key+'.json');const id=vbNextId();const d=toVat(bk.articles,f.name,bk.by,id);
    const nv=d.articles[0].blocks.filter(y=>y.n!=null).length;if(!nv)throw new Error('No vato found in this book');const i=MG.gr.books.indexOf(f.obj);MG.gr.books[i]={id,name:f.name};
    await mgPut([['sv/'+id+'.json',d],['granths/index.json',MG.gr]],f.name+' now shows one vat per screen ('+nv+' vato)');say(nv+' vato · one per screen');location.hash='manage/sec/granths/'+id}catch(z){say('Could not change: '+MGERR(z));mgBusy(b,0)}return}
  if(a==='addbook'){mgBookDlg();return}};
const mgNewFolder=(c,nm,sid)=>{if(c==='pardarshi'){const n=MG.pp.folders.reduce((m,f)=>Math.max(m,+(f.id.match(/(\d+)$/)||[0,0])[1]),0)+1;const id='pp-'+pad2(n);MG.pp.folders.push({id,name:nm,sub:'',items:[]});return id}
  const s=MG.pv.sections.find(x=>x.id===(c==='akshar'?'akshar':sid));let id=slug(nm);while(MG.pv.sections.some(x=>x.subs.some(y=>y.id===id))||id==='swamishree')id+='-2';s.subs.push({id,name:nm,n:0,sub:'',items:[]});return id};
const mgDragInit=()=>{let src=null;document.querySelectorAll('[data-drag]').forEach(el=>{el.ondragstart=e=>{src=el.dataset.drag;e.dataTransfer.effectAllowed='move';el.classList.add('drag')};el.ondragend=()=>el.classList.remove('drag');
  el.ondragover=e=>{e.preventDefault();el.classList.add('over')};el.ondragleave=()=>el.classList.remove('over');
  el.ondrop=async e=>{e.preventDefault();el.classList.remove('over');const dst=el.dataset.drag;if(!src||src===dst)return;const A=MGS.F.find(x=>x.key===src),B=MGS.F.find(x=>x.key===dst);if(!A||!B||A.arr!==B.arr){say('Drag within the same group');return}
    const arr=A.arr;const fi=arr.indexOf(A.obj),ti=arr.indexOf(B.obj);arr.splice(fi,1);arr.splice(ti,0,A.obj);const c=MGS.c;
    try{await mgPut([[c==='granths'?'granths/index.json':c==='pardarshi'?'pardarshi/index.json':'paravani/index.json',c==='granths'?MG.gr:c==='pardarshi'?MG.pp:MG.pv]],'Changed the order in '+MGSEC.find(x=>x[0]===c)[1]);say('Order saved');mgRoute()}catch(z){say('Could not save: '+MGERR(z))}}})};
/* ---------- add pravachans ---------- */
const GEMINI_G=`Convert this Gujarati book into clean Unicode Gujarati plain text, exactly as written. Do not summarise, translate, correct or rephrase anything.

Rules:
- Skip the cover, title and credits pages, the index (અનુક્રમણિકા) and all page numbers.
- Start each chapter with a line: # <chapter title>
- Sub-headings inside a chapter start with ### .
- Verse / kirtan lines start with > (one line each).
- One blank line between paragraphs. Join lines that were only wrapped by the page width, and paragraphs that continue across a page break.
- If a word is unreadable, write it as [?word?].`;
const BYS=['પ. પૂ. હરિપ્રસાદ સ્વામી મહારાજ','પ. પૂ. પ્રબોધ સ્વામી મહારાજ'];
const MGA={};
const mgDrop=(id,acc,label,hint)=>`<label class="mgdrop" id="${id}z">${MGI.up}<b>${label}</b><span class="mgmute">${hint}</span><span class="mgbtn s">Choose file</span><input type="file" id="${id}" accept="${acc}" multiple hidden></label>`;
const mgDropInit=(id,fn)=>{const z=$(id+'z'),inp=$(id);if(!z)return;inp.onchange=()=>{if(inp.files.length)fn([...inp.files])};
  z.ondragover=e=>{e.preventDefault();z.classList.add('over')};z.ondragleave=()=>z.classList.remove('over');z.ondrop=e=>{e.preventDefault();z.classList.remove('over');if(e.dataTransfer.files.length)fn([...e.dataTransfer.files])}};
const mgGemRow=k=>`<div class="mgrow2"><span class="mgmute">PDF in an old font or a scan? Convert it with Gemini using this prompt, then drop the .txt here.</span><button class="mgbtn s" type="button" data-mg="gprompt" data-p="${k}">Copy Gemini prompt</button></div>`;
const mgReadFiles=async(files,prompt,box,k)=>{const st=t=>{box.innerHTML=`<div class="mgsoft mgpad"><span>${esc(t)}</span></div>`};
  try{const r=await readDocs(files,prompt,st,k==='pv');box.innerHTML='';return r.txt}
  catch(e){if(MGERR(e)==='OLDFONT')box.innerHTML=`<div class="mgsoft mgpad mgstack"><b>${esc(e.file||'This PDF')} can't be read directly</b><span>It uses an old Gujarati font or is a scan. Give the PDF to Gemini with the prompt, save its answer as a .txt file, and drop that here.</span><button class="mgbtn s" type="button" data-mg="gprompt" data-p="${k}">Copy Gemini prompt</button></div>`;
    else box.innerHTML=`<div class="mgsoft mgpad">Could not read the file: ${esc(MGERR(e))}</div>`;return null}};
const mgAddTargets=()=>{const T=[];for(const s of MG.pv.sections)T.push({v:s.id==='akshar'?'akshar':'paravani:'+s.id,c:s.id==='akshar'?'akshar':'paravani',name:s.id==='akshar'?'Akshar Vani':'Paravani › '+s.name,subs:s.subs,sec:s});
  T.push({v:'pardarshi',c:'pardarshi',name:'Pardarshi Paravani',subs:MG.pp.folders});return T};
const mgAdd=(c,fk)=>{const T=mgAddTargets();let t=T.find(x=>x.c===c&&(!fk||x.subs.some(u=>u.id===fk)))||T.find(x=>x.c===c)||T[0];MGA.t=t;MGA.fk=fk||(t.subs[0]&&t.subs[0].id)||'';MGA.P=[];
  return mgCrumb([['Overview','manage'],[MGSEC.find(x=>x[0]===t.c)[1],'manage/sec/'+t.c],['Add pravachans','']])+mgHead('Add pravachans','Three steps. Nothing reaches readers until you press Publish.')+
  `<section class="mgcard mgpad mgstack"><div class="mgstep"><b>1</b> Where should they go?</div><div class="mggrid2">
  <label class="mgfld">Section<select id="mgas">${T.map(x=>`<option value="${esc(x.v)}"${x===t?' selected':''}>${esc(x.name)}</option>`).join('')}</select></label>
  <label class="mgfld">Folder<select id="mgaf"></select></label></div>
  <label class="mgfld" id="mganl" hidden>New folder name<input id="mgan" placeholder="e.g. Pune Shibir 2023"></label>
  <label class="mgfld" id="mgabl">Spoken by<select id="mgab">${BYS.map(b=>`<option>${b}</option>`).join('')}</select></label></section>
  <section class="mgcard mgpad mgstack"><div class="mgstep"><b>2</b> Add the PDF or text file</div>${mgDrop('mgaf1','.pdf,.txt,application/pdf,text/plain','Drop a PDF or a .txt file here','A PDF with normal Gujarati text, or a .txt file (for example from Gemini).')}<div id="mgast"></div>${mgGemRow('pv')}</section>
  <section class="mgcard mgpad mgstack"><div class="mgstep"><b>3</b> Check and publish</div><div id="mgap"><p class="mgmute">The pravachans found in your file will show here.</p></div></section>`};
const mgAddInit=()=>{const fill=()=>{const t=MGA.t=mgAddTargets().find(x=>x.v===$('mgas').value);$('mgaf').innerHTML=t.subs.map(u=>`<option value="${esc(u.id)}"${u.id===MGA.fk?' selected':''}>${esc(u.name)}</option>`).join('')+'<option value="">+ New folder…</option>';
    if(!t.subs.some(u=>u.id===MGA.fk))$('mgaf').value=t.subs[0]?t.subs[0].id:'';$('mganl').hidden=!!$('mgaf').value;$('mgabl').hidden=t.c==='pardarshi';$('mgab').value=t.c==='akshar'?BYS[1]:BYS[0]};
  fill();$('mgas').onchange=()=>{MGA.fk='';fill()};$('mgaf').onchange=()=>{MGA.fk=$('mgaf').value;$('mganl').hidden=!!$('mgaf').value};
  mgDropInit('mgaf1',async files=>{MGA.name=files.map(f=>f.name).join(', ');const txt=await mgReadFiles(files,GEMINI,$('mgast'),'pv');if(txt==null)return;MGA.P=parseTxt(txt,files[0].name.replace(/\.(txt|pdf)$/i,''));mgAddDraw()})};
const mgAddDraw=()=>{const P=MGA.P,box=$('mgap');if(!P.length){box.innerHTML='<p class="mgmute">No text found in this file.</p>';return}
  box.innerHTML=`<p class="mgmute">Found ${P.length} pravachan${P.length===1?'':'s'} in <b>${esc(MGA.name)}</b>. Fix a title or date here if needed.</p><div class="mgtw"><table class="mgt"><thead><tr><th scope="col" style="width:20%">Date</th><th scope="col" style="width:50%">Title</th><th scope="col" style="width:18%">Check</th><th scope="col" style="width:12%;text-align:right">Text</th></tr></thead><tbody>
  ${P.map((x,i)=>`<tr><td><input class="mgin" data-pd="${i}" value="${esc(x.dt)}" aria-label="Date" placeholder="23 Apr 2022"></td><td><input class="mgin gu" data-pt="${i}" value="${esc(x.title)}" aria-label="Title"></td><td>${chip(nUnsure(x.blocks))}</td><td style="text-align:right"><button class="mgbtn s" type="button" data-mg="aprev" data-ix="${i}">Preview</button></td></tr>`).join('')}</tbody></table></div>
  <p class="mgmute" id="mgai"></p><div class="mgbtns end"><a class="mgbtn" href="#manage/sec/${MGA.t.c}">Cancel</a><button class="mgbtn p" type="button" data-mg="apub">Publish ${P.length} pravachan${P.length===1?'':'s'}</button></div>`;
  box.oninput=e=>{const d=e.target.dataset;if(d.pd!=null)P[+d.pd].dt=e.target.value.trim();if(d.pt!=null)P[+d.pt].title=e.target.value.trim()}};
const mgAddPub=async b=>{const info=$('mgai');const P=MGA.P,t=MGA.t;for(const x of P){if(x.dt&&!dkey(x.dt)){const d=ddmm(x.dt);if(d)x.dt=d;else{info.textContent='Write dates like 23 Apr 2022: '+x.dt;return}}if(!x.title){info.textContent='Every pravachan needs a title.';return}}
  mgBusy(b,1,'Publishing…');try{let fid=$('mgaf').value;if(!fid){const nm=$('mgan').value.trim();if(!nm){info.textContent='Type a name for the new folder.';mgBusy(b,0);return}fid=mgNewFolder(t.c,nm,t.sec?t.sec.id:'');t.subs=t.c==='pardarshi'?MG.pp.folders:t.sec.subs}
    const u=t.subs.find(x=>x.id===fid);u.items=u.items||[];const files=[];
    if(t.c==='pardarshi'){const FF=(u.id.match(/(\d+)$/)||[0,'99'])[1].padStart(2,'0');const pk='books/pk-pp-'+FF+'.json';let pack={};if(u.items.length){try{pack=await rawJ(pk)}catch(z){}}
      let n=MG.pp.folders.reduce((m,f)=>Math.max(m,...(f.items||[]).map(i=>+((i.id.match(/-(\d{3})$/)||[0,0])[1]))),0);
      for(const x of P){n++;const id='bk-pp-'+FF+'-'+String(n).padStart(3,'0');const nm='Pardarshi Paravani · Pravachan '+n;
        pack[id]={id,name:nm,vol:u.name+(x.dt?' · '+x.dt:''),by:BYS[0],articles:[{id:'a1',title:x.title,subs:['Pravachan '+n+(x.dt?' · '+x.dt:'')],pages:[],blocks:x.blocks}]};u.items.push({id,title:x.title,sub:'Pravachan '+n+(x.dt?' · '+x.dt:'')})}
      files.push([pk,pack],['pardarshi/index.json',MG.pp])}
    else{const pk='books/'+pvPack(u)+'.json';let pack={};if(u.items.length){try{pack=await rawJ(pk)}catch(z){}}let n=u.items.reduce((m,i)=>Math.max(m,itemNo(i)),0);if(n+P.length>99)throw new Error('A folder can hold at most 99 pravachans');
      const by=$('mgab').value,vol=t.sec.name+' · '+u.name;
      for(const x of P){n++;const id=pvId(u,n);const nm=u.name+' · Pravachan '+n;pack[id]={id,name:nm,vol,by,articles:[{id:'a1',title:x.title,subs:[[x.dt,x.when].filter(Boolean).join(' · ')],pages:[],blocks:x.blocks}]};
        u.items.push({id,name:nm,title:x.title,sub:['Pravachan '+n,x.dt].filter(Boolean).join(' · ')})}
      u.n=u.items.length;files.push([pk,pack],['paravani/index.json',MG.pv])}
    if(u.items.every(i=>dkey((i.sub||'').split(' · ')[1])))u.items.sort((a,b)=>dkey(a.sub.split(' · ')[1]).localeCompare(dkey(b.sub.split(' · ')[1])));
    await mgPut(files,`Added ${P.length} pravachan${P.length===1?'':'s'} to ${u.name}`);say('Published');location.hash='manage/sec/'+t.c+'/'+encodeURIComponent(u.id)}catch(e){info.textContent='Could not publish: '+MGERR(e);mgBusy(b,0)}};
/* ---------- add a granth ---------- */
const mgBookDlg=()=>{let CH=[];mgDlg(`<form method="dialog" class="mgcard mgpad mgstack mgwide"><h2>Add a book</h2><div class="mggrid2"><label class="mgfld">Book name<input id="mgbn" placeholder="e.g. Amrut Bindu 2"></label><label class="mgfld">By<select id="mgbb">${BYS.map(b=>`<option>${b}</option>`).join('')}</select></label></div>
  ${mgDrop('mgbf','.pdf,.txt,application/pdf,text/plain','Drop the book PDF or a .txt file','Chapters are found from the headings (lines starting with #).')}<label class="mgchk"><input type="checkbox" id="mgbv"> One vat per screen (a book of numbered vato, like Nididhyaas)</label>${mgGemRow('book')}<div id="mgbst"></div><div id="mgbp"></div><p class="mgmute" id="mgbi"></p>
  <div class="mgbtns end"><button class="mgbtn" value="cancel" formnovalidate>Cancel</button><button class="mgbtn p" id="mgbsave" type="button" disabled>Add book</button></div></form>`);
  mgDropInit('mgbf',async files=>{$('mgbsave').disabled=true;const txt=await mgReadFiles(files,GEMINI_G,$('mgbst'),'book');if(txt==null)return;CH=parseIssueTxt(txt);if(!$('mgbn').value)$('mgbn').value=files[0].name.replace(/\.(txt|pdf)$/i,'');
    $('mgbp').innerHTML=CH.length?`<p class="mgmute">${CH.length} chapter${CH.length===1?'':'s'} found:</p><ol class="mgol gu">${CH.map(x=>`<li>${esc(x.title)} ${nUnsure(x.blocks)?chip(nUnsure(x.blocks)):''}</li>`).join('')}</ol>`:'<p class="mgmute">No text found.</p>';$('mgbsave').disabled=!CH.length});
  $('mgbsave').onclick=async e=>{const nm=$('mgbn').value.trim();if(!nm){$('mgbi').textContent='Type the book name.';return}mgBusy(e.target,1,'Saving…');try{let id='bk-g-'+slug(nm);while(MG.gr.books.some(b=>b.id===id))id+='-2';
    if($('mgbv').checked){id=vbNextId();const d=toVat(CH,nm,$('mgbb').value,id);MG.gr.books.push({id,name:nm});await mgPut([['sv/'+id+'.json',d],['granths/index.json',MG.gr]],'Added book '+nm+' ('+d.articles[0].blocks.filter(y=>y.n!=null).length+' vato)')}else{
    MG.gr.books.push({id,name:nm});await mgPut([['books/'+id+'.json',{id,name:nm,vol:nm,by:$('mgbb').value,articles:CH}],['granths/index.json',MG.gr]],'Added book '+nm)}mgClose();location.hash='manage/sec/granths/'+id}catch(z){$('mgbi').textContent=MGERR(z);mgBusy(e.target,0)}}};
/* ---------- Patrika ---------- */
const MGP={};
const mgPatrika=id=>{const it=MG.pi.find(x=>x.id===id);MGP.id=it?id:'';
  const list=`<section class="mgcard mgfolders" aria-label="Issues"><h2 class="mgcap">Issues</h2><a href="#manage/patrika" class="mgfrow${it?'':' on'}"><span>${MGI.plus} New issue</span></a>${MG.pi.map(x=>`<a href="#manage/patrika/${x.id}" class="mgfrow${x.id===id?' on':''}"><span>${MON3[x.month]} ${x.year}</span><span class="mgmute">Live</span></a>`).join('')}</section>`;
  if(it)return mgCrumb([['Overview','manage'],['Patrika','manage/patrika'],[MON3[it.month]+' '+it.year,'']])+mgHead(MON3[it.month]+' '+it.year,'Fix a word in any article, or remove the issue.',`<button class="mgbtn" type="button" data-mg="rmissue">Remove issue</button>`)+`<div class="mgsplit">${list}<section class="mgstack mgright" id="mgpi"><p class="mgmute">Loading…</p></section></div>`;
  MGP.A=[];MGP.th=[];const now=new Date();
  return mgCrumb([['Overview','manage'],['Patrika','manage/patrika'],['New issue','']])+mgHead('Add a Patrika issue','Readers get a “New issue” badge once you publish.')+`<div class="mgsplit">${list}<div class="mgstack mgright">
  <section class="mgcard mgpad mgstack"><div class="mgstep"><b>1</b> Which issue?</div><div class="mggrid3"><label class="mgfld">Month<select id="mgpm">${MON3.slice(1).map((m,i)=>`<option value="${i+1}"${i===(now.getMonth()+1)%12?' selected':''}>${m}</option>`).join('')}</select></label>
  <label class="mgfld">Year<input id="mgpy" inputmode="numeric" value="${now.getMonth()===11?now.getFullYear()+1:now.getFullYear()}"></label><label class="mgfld">Volume line<input id="mgpv" class="gu" placeholder="વર્ષ ૪ · અંક ૧૨"></label></div></section>
  <section class="mgcard mgpad mgstack"><div class="mgstep"><b>2</b> Add the articles</div>${mgDrop('mgpf','.txt,text/plain','Drop the issue’s .txt file here','Make it with Gemini from the patrika pages, using the prompt below. Each article starts with a line beginning with #.')}<div id="mgpst"></div>${mgGemRow('pat')}</section>
  <section class="mgcard mgpad mgstack"><div class="mgstep"><b>3</b> Check and publish</div><div id="mgpa"><p class="mgmute">The articles found will show here.</p></div></section></div></div>`};
const mgPatrikaInit=async()=>{if(MGP.id){const box=$('mgpi');const is=await rawJ('issues/'+MGP.id+'.json');MGP.is=is;
    box.innerHTML=`<div class="mgtw"><table class="mgt"><thead><tr><th scope="col" style="width:6%">#</th><th scope="col" style="width:64%">Article</th><th scope="col" style="width:30%;text-align:right">Actions</th></tr></thead><tbody>${is.articles.map((a,i)=>`<tr><td class="mgmute">${i+1}</td><td><div class="gu mgtt">${esc(a.title)}</div><div class="mgmute mgsmall gu">${esc((a.subs||[]).join(' · '))}</div></td><td><div class="mgbtns end"><button class="mgbtn s" type="button" data-mg="pedit" data-ix="${i}">Edit</button></div></td></tr>`).join('')}</tbody></table></div>`;return}
  mgDropInit('mgpf',async files=>{MGP.name=files.length===1?files[0].name:files.length+' files';const txt=await mgReadFiles(files,GEMINI_P,$('mgpst'),'pat');if(txt==null)return;MGP.A=parseIssueTxt(txt);MGP.th=[];mgPatrikaDraw()})};
const mgPatrikaDraw=()=>{const A=MGP.A,box=$('mgpa');if(!A.length){box.innerHTML='<p class="mgmute">No articles found.</p>';return}
  const y=+$('mgpy').value,m=+$('mgpm').value,id=`${y}-${pad2(m)}`;
  box.innerHTML=`<p class="mgmute">Found ${A.length} article${A.length===1?'':'s'} in ${esc(MGP.name)}. Open one to read it as readers will, and fix a word if needed.${MG.pi.some(x=>x.id===id)?' <b>'+MON3[m]+' '+y+' already exists and will be replaced.</b>':''}</p>
  <div class="mgstack">${A.map((a,i)=>`<div class="mgart"><div><div class="gu mgat">${esc(a.title)}</div><div class="mgmute mgsmall">${a.blocks.length} paragraphs${a.pages.length?' · pages '+a.pages[0]+'–'+a.pages[a.pages.length-1]:''}</div></div><div class="mgbtns">${chip(nUnsure(a.blocks))}<button class="mgbtn s" type="button" data-mg="pread" data-ix="${i}">Read</button></div></div>`).join('')}</div>
  <div class="mgsoft mgpad mgstack"><b>Thought of the day</b><span class="mgmute">While reading an article, select a sentence and press “Use as thought”. Picked so far: ${MGP.th.length}.</span>${MGP.th.length?`<ul class="mgol gu">${MGP.th.map((t,i)=>`<li>${esc(t.t)} <button class="mglink" type="button" data-mg="pthrm" data-ix="${i}">Remove</button></li>`).join('')}</ul>`:''}</div>
  <p class="mgmute" id="mgpi2"></p><div class="mgbtns end"><button class="mgbtn p" type="button" data-mg="ppub">Publish ${MON3[m]} ${y}</button></div>`};
const mgRead=(a,ai,onEdit)=>{const d=mgDlg(`<div class="mgcard mgpad mgstack mgwide"><div class="mghead2"><h2 class="gu">${esc(a.title)}</h2><div class="mgbtns"><button class="mgbtn s" type="button" id="mgrth">Use as thought</button><button class="mgbtn s" type="button" id="mgred">Edit text</button><button class="mgbtn s" type="button" id="mgrx">Close</button></div></div>
  <div class="mgreader gu">${(a.subs||[]).map(s=>`<p class="mgmute">${esc(s)}</p>`).join('')}${a.blocks.map((b,i)=>{const x=esc(b.x.replace(/\{\{pg:\d+\}\}/g,'')).replace(/\[\?([^\]]*)\?\]/g,'<mark>$1</mark>');return b.k==='h'?`<h3 data-b="${i}">${x}</h3>`:b.k==='v'?`<p class="v" data-b="${i}">${x.replace(/\n/g,'<br>')}</p>`:`<p data-b="${i}">${b.k==='b'?'• ':''}${x}</p>`}).join('')}</div><p class="mgmute" id="mgri2"></p></div>`);
  $('mgrx').onclick=mgClose;$('mgred').onclick=()=>{mgClose();onEdit()};
  let last=null;const grab=()=>{const s=getSelection();const t=s.toString().replace(/\s+/g,' ').trim();if(!t||!s.anchorNode)return;const el=(s.anchorNode.nodeType===1?s.anchorNode:s.anchorNode.parentElement).closest('.mgreader [data-b]');if(el)last={t,b:el.dataset.b}};
  document.addEventListener('selectionchange',grab);d.addEventListener('close',()=>document.removeEventListener('selectionchange',grab),{once:true});
  $('mgrth').onmousedown=e=>e.preventDefault();
  $('mgrth').onclick=()=>{grab();if(!last){$('mgri2').textContent='Select a sentence first.';return}MGP.th.push({b:'a'+(ai+1)+'-'+last.b,t:last.t});$('mgri2').textContent='Added: '+last.t;last=null;getSelection().removeAllRanges()}};
const mgPatAct=async(a,b)=>{const ix=+b.dataset.ix;
  if(a==='pread'){const ar=MGP.A[ix];mgRead(ar,ix,()=>mgEditDlg({head:'Edit article',title:ar.title,sub:(ar.subs||[]).join(' · '),text:bl2txt(ar.blocks),onSave:async(t,s,tx)=>{ar.title=t;ar.subs=s?s.split(' · '):[];ar.blocks=txt2bl(tx,ar.blocks);mgPatrikaDraw()}}));
    $('mgdlg').addEventListener('close',()=>mgPatrikaDraw(),{once:true});return}
  if(a==='pthrm'){MGP.th.splice(ix,1);mgPatrikaDraw();return}
  if(a==='pedit'){const is=MGP.is,ar=is.articles[ix];mgEditDlg({head:'Edit article',title:ar.title,sub:(ar.subs||[]).join(' · '),text:bl2txt(ar.blocks),onSave:async(t,s,tx)=>{ar.title=t;ar.subs=s?s.split(' · '):[];ar.blocks=txt2bl(tx,ar.blocks);
    const e=MG.pi.find(x=>x.id===is.id);if(e)e.titles=is.articles.map(x=>x.title);await mgPut([['issues/'+is.id+'.json',is],['issues/index.json',MG.pi]],'Edited '+MON3[is.month]+' '+is.year+' · '+t);mgRoute()}});return}
  if(a==='rmissue'){if(!mgTwice(b,'Press again to remove this issue'))return;mgBusy(b,1,'Removing…');try{const it=MG.pi.find(x=>x.id===MGP.id);MG.pi.splice(MG.pi.indexOf(it),1);await mgPut([['issues/index.json',MG.pi]],'Removed '+MON3[it.month]+' '+it.year);say('Removed');location.hash='manage/patrika'}catch(e){say('Could not remove: '+MGERR(e));mgBusy(b,0)}return}
  if(a==='ppub'){const info=$('mgpi2');const y=+$('mgpy').value,m=+$('mgpm').value;if(!(y>1900&&y<2200)){info.textContent='Check the year.';return}mgBusy(b,1,'Publishing…');
    try{const id=`${y}-${pad2(m)}`;const A=MGP.A;const issue={id,year:y,month:m,name:GMN[m-1]+' '+guD(y),vol:$('mgpv').value.trim(),articles:A};
      const L=MG.pi.filter(x=>x.id!==id);L.push({id,year:y,month:m,name:issue.name,titles:A.map(x=>x.title)});L.sort((p,q)=>q.year-p.year||q.month-p.month);
      let ex={thoughts:[],prasangs:[]};try{ex=await rawJ('issues/extras.json')}catch(z){}ex.thoughts=(ex.thoughts||[]).filter(t=>t.issue!==id).concat(MGP.th.map(t=>({issue:id,b:t.b,t:t.t})));
      ex.prasangs=(ex.prasangs||[]).filter(t=>t.issue!==id).concat(A.flatMap((ar,ai)=>ar.blocks.map((bk,bi)=>bk.k==='h'?{issue:id,b:'a'+(ai+1)+'-'+bi,title:bk.x.replace(/\{\{pg:\d+\}\}/g,'')}:null).filter(Boolean)));
      await mgPut([['issues/'+id+'.json',issue],['issues/index.json',L],['issues/extras.json',ex]],'Added Patrika '+MON3[m]+' '+y);say('Published');location.hash='manage/patrika/'+id}catch(e){info.textContent='Could not publish: '+MGERR(e);mgBusy(b,0)}return}};
/* ---------- Faxes ---------- */
const MGF={};
const faxKey=d=>{const m=(d||'').match(/(\d+)\.(\d+)\.(\d{4})/);return m?m[3]+pad2(m[2])+pad2(m[1]):''};
const faxNorm=s=>{s=String(s||'').trim();if(!s)return '';const m=s.match(/^(\d{1,2})[-./ ](\d{1,2})[-./ ](\d{4})$/);return m&&+m[2]<=12&&+m[1]<=31?(+m[1])+'.'+(+m[2])+'.'+m[3]:null};
const faxInsert=(fx,nf)=>{const key=faxKey(nf.date);const idx=[...fx.faxes.keys()].filter(i=>fx.faxes[i].cat===nf.cat);let pos;
  if(!key){pos=idx.length?idx[idx.length-1]+1:fx.faxes.length}else{const before=idx.filter(i=>faxKey(fx.faxes[i].date)&&faxKey(fx.faxes[i].date)<=key).pop();pos=before!=null?before+1:(idx.length?idx[0]:fx.faxes.length)}fx.faxes.splice(pos,0,nf)};
const mgFaxes=cat=>{const fx=MG.fx;const c=fx.cats.find(x=>x.id===cat)||fx.cats[0];MGF.c=c;MGF.files=[];MGF.lim=12;
  return mgCrumb([['Overview','manage'],['Faxes','']])+mgHead('Faxes','Each category lists faxes oldest first. Numbers (Fax 1, Fax 2…) follow the dates.')+
  `<div class="mgbtns">${fx.cats.map(x=>`<a class="mgbtn s${x===c?' on':''}" href="#manage/faxes/${esc(x.id)}">${esc(x.name)} <span class="mgmute">${fx.faxes.filter(f=>f.cat===x.id).length}</span></a>`).join('')}<button class="mgbtn s" type="button" data-mg="newcat">${MGI.plus} New category</button></div>
  <label class="mgavm"><input type="checkbox" data-mg="avm" data-k="fax"${c.avm?' checked':''}><span><b>AVM only</b><span class="mgmute">Only Full readers can see faxes in ${esc(c.name)}. General readers won't see this category.</span></span></label>
  <section class="mgcard mgpad mgstack"><h2>Add a fax to ${esc(c.name)}</h2><div class="mgfaxadd">${mgDrop('mgff','image/*,.pdf,application/pdf','Drop the fax pages here','Photos or scans (JPG, PNG) or a PDF. One fax can have several pages.')}
  <div class="mgstack"><div id="mgfprev" class="mgthumbs"></div><div class="mggrid2"><label class="mgfld">Date<input id="mgfd" placeholder="e.g. 14.2.2019"></label><label class="mgfld">Place<input id="mgfp" placeholder="optional"></label></div>
  <label class="mgfld">Typed text (optional)<textarea id="mgft" class="gu" rows="3" placeholder="Only for typed faxes, so they can be searched"></textarea></label><span class="mgmute mgsmall">It will be placed by date. With no date it goes at the end.</span><p class="mgmute" id="mgfi"></p>
  <div class="mgbtns end"><button class="mgbtn p" type="button" data-mg="faxadd">Add fax</button></div></div></div></section>
  <section class="mgstack"><div class="mgrow2"><h2>In ${esc(c.name)}</h2><span class="mgmute">Click a fax to change its date, move it or remove it</span></div><div id="mgfgrid"></div></section>`};
const mgFaxGrid=()=>{const c=MGF.c,L=MG.fx.faxes.filter(f=>f.cat===c.id);const S=L.map((f,i)=>({f,n:i+1})).slice(-MGF.lim);
  $('mgfgrid').innerHTML=(L.length>MGF.lim?`<p class="mgmute">Showing the latest ${MGF.lim} of ${L.length} · <button class="mglink" type="button" data-mg="faxall">Show all</button></p>`:'')+`<div class="mgfaxes">${S.map(({f,n})=>`<button type="button" class="mgfax" data-mg="faxopen" data-id="${esc(f.id)}">${f.imgs&&f.imgs[0]?`<img alt="" loading="lazy" src="${GATED?'gc:':''}faxes/${esc(f.imgs[0])}">`:`<span class="mgfaxt gu">${esc((f.text||'').slice(0,60))}</span>`}<b>Fax ${n}</b><span class="mgmute">${esc([f.date,f.place].filter(Boolean).join(' · ')||'No date')}</span></button>`).join('')}</div>`};
const pdfToImgs=async f=>{const pj=await pdfJs();const doc=await pj.getDocument({data:await f.arrayBuffer()}).promise;const out=[];for(let i=1;i<=doc.numPages;i++){const pg=await doc.getPage(i);const v0=pg.getViewport({scale:1});const s=Math.min(3,1600/Math.max(v0.width,v0.height));const v=pg.getViewport({scale:s});
  const c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:x,viewport:v}).promise;
  let q=.85,u=c.toDataURL('image/jpeg',q);while(u.length>590000&&q>.5){q-=.08;u=c.toDataURL('image/jpeg',q)}out.push(u)}return out};
const mgFaxInit=()=>{mgFaxGrid();mgDropInit('mgff',async files=>{const info=$('mgfi');MGF.files=[];$('mgfprev').innerHTML='';try{for(const f of files){info.textContent='Preparing '+f.name+'…';
    if(/\.pdf$/i.test(f.name)||f.type==='application/pdf')MGF.files.push(...await pdfToImgs(f));else MGF.files.push(await toDataURL(f))}
    info.textContent=MGF.files.length+' page'+(MGF.files.length===1?'':'s')+' ready.';$('mgfprev').innerHTML=MGF.files.map(u=>`<img alt="" src="${u}">`).join('')}catch(e){info.textContent='Could not open: '+MGERR(e)}})};
const mgFaxAct=async(a,b)=>{const fx=MG.fx,c=MGF.c;
  if(a==='faxall'){MGF.lim=1e4;mgFaxGrid();return}
  if(a==='faxadd'){const info=$('mgfi');const date=faxNorm($('mgfd').value);if(date===null){info.textContent='Write the date like 14.2.2019.';return}const text=$('mgft').value.trim();
    if(!MGF.files.length&&!text){info.textContent='Add the fax pages first (or typed text).';return}mgBusy(b,1,'Saving…');
    try{const mx=fx.faxes.filter(f=>f.cat===c.id).reduce((m,f)=>Math.max(m,+(f.id.match(/-(\d+)$/)||[0,0])[1]),0)+1;const id=c.id+'-'+String(mx).padStart(3,'0');const files=[],imgs=[];
      MGF.files.forEach((u,i)=>{const p='img/'+id+'-'+(i+1)+'.jpg';imgs.push(p);files.push(['faxes/'+p,u])});const nf={id,cat:c.id,date,place:$('mgfp').value.trim(),to:'',imgs};if(text){nf.text=text;nf.typed=true}
      faxInsert(fx,nf);files.push(['faxes/index.json',fx]);await mgPut(files,'Added a fax to '+c.name+(date?' ('+date+')':''));say('Fax added');mgRoute()}catch(e){info.textContent='Could not save: '+MGERR(e);mgBusy(b,0)}return}
  if(a==='newcat'){mgDlg(`<form method="dialog" class="mgcard mgpad mgstack"><h2>New category</h2><label class="mgfld">Name<input id="mgnc" placeholder="e.g. Youth Shibir"></label><p class="mgmute" id="mgnci"></p><div class="mgbtns end"><button class="mgbtn" value="cancel" formnovalidate>Cancel</button><button class="mgbtn p" id="mgncb" type="button">Create</button></div></form>`);
    $('mgncb').onclick=async e=>{const nm=$('mgnc').value.trim();if(!nm)return;mgBusy(e.target,1,'Saving…');try{let id=slug(nm);while(fx.cats.some(x=>x.id===id))id+='-2';fx.cats.push({id,name:nm});await mgPut([['faxes/index.json',fx]],'New fax category '+nm);mgClose();location.hash='manage/faxes/'+id}catch(z){$('mgnci').textContent=MGERR(z);mgBusy(e.target,0)}};return}
  if(a==='faxopen'){const f=fx.faxes.find(x=>x.id===b.dataset.id);const n=fx.faxes.filter(x=>x.cat===f.cat).indexOf(f)+1;
    mgDlg(`<form method="dialog" class="mgcard mgpad mgstack mgwide"><div class="mghead2"><h2>Fax ${n}</h2><button class="mgbtn s" value="cancel" formnovalidate>Close</button></div><div class="mgfaxview">${(f.imgs||[]).map(p=>`<img alt="Fax page" src="${GATED?'gc:':''}faxes/${esc(p)}">`).join('')||`<div class="gu mgreader">${esc(f.text||'')}</div>`}</div>
      <div class="mggrid3"><label class="mgfld">Date<input id="mgfed" value="${esc(f.date)}" placeholder="14.2.2019"></label><label class="mgfld">Place<input id="mgfep" value="${esc(f.place)}"></label><label class="mgfld">Category<select id="mgfec">${fx.cats.map(x=>`<option value="${esc(x.id)}"${x.id===f.cat?' selected':''}>${esc(x.name)}</option>`).join('')}</select></label></div><p class="mgmute" id="mgfei"></p>
      <div class="mgbtns end"><button class="mgbtn" type="button" id="mgferm">Remove</button><button class="mgbtn p" type="button" id="mgfes">Save</button></div></form>`);
    $('mgfes').onclick=async e=>{const d=faxNorm($('mgfed').value);if(d===null){$('mgfei').textContent='Write the date like 14.2.2019.';return}mgBusy(e.target,1,'Saving…');try{fx.faxes.splice(fx.faxes.indexOf(f),1);f.date=d;f.place=$('mgfep').value.trim();f.cat=$('mgfec').value;faxInsert(fx,f);
      await mgPut([['faxes/index.json',fx]],'Changed a fax in '+(fx.cats.find(x=>x.id===f.cat)||{}).name);mgClose();mgRoute()}catch(z){$('mgfei').textContent=MGERR(z);mgBusy(e.target,0)}};
    $('mgferm').onclick=async e=>{if(!mgTwice(e.target))return;mgBusy(e.target,1,'Removing…');try{fx.faxes.splice(fx.faxes.indexOf(f),1);await mgPut([['faxes/index.json',fx]],'Removed Fax '+n+' from '+c.name);mgClose();mgRoute()}catch(z){$('mgfei').textContent=MGERR(z);mgBusy(e.target,0)}};return}};
/* ---------- Readers ---------- */
const MGR={};
const mgReaders=()=>mgCrumb([['Overview','manage'],['Readers','']])+mgHead('Readers','Only people on this list can open the app. They sign in with Google or an email link.')+
  `<section class="mgcard mgpad mgstack"><h2>Add readers</h2><label class="mgfld">Paste names and emails (copy the rows straight from Excel)<textarea id="mgrp" rows="4" placeholder="Name    email@yourschool.org"></textarea></label><div id="mgrchk"></div>
  <div class="mgrow2"><span class="mgacc"><b>Access for these people</b><span class="mgseg" role="group" aria-label="Access">${['full','general'].map(g=>`<button type="button" data-mg="rgnew" data-g="${g}" aria-pressed="${(MGR.g||'full')===g}">${g==='full'?'Full':'General'}</button>`).join('')}</span><span class="mgmute">General = everything except AVM-only folders</span></span></div>
  <div class="mgrow2"><span class="mgmute">You’ll see the list before anyone is added.</span><button class="mgbtn p" type="button" data-mg="rchk">Check list</button></div></section>
  <section class="mgstack" id="mgrl"><p class="mgmute">Loading…</p></section>`;
const mgRParse=t=>t.split(/\n/).map(l=>{const m=l.match(/[^\s<>,;]+@[^\s<>,;]+\.[a-z]{2,}/i);return m?{email:m[0].toLowerCase(),name:l.replace(m[0],'').replace(/[\t,;<>"]+/g,' ').replace(/\s+/g,' ').trim()}:null}).filter(Boolean);
const mgRDraw=async(q='')=>{const box=$('mgrl');if(!MGR.L){try{MGR.L=await PSync.readers()}catch(e){box.innerHTML='<p class="mgmute">Could not load the list: '+esc(MGERR(e))+'</p>';return}}const L=[...MGR.L].sort((a,b)=>(a.name||a.email).localeCompare(b.name||b.email));
  const Q=q.trim().toLowerCase();const M=Q?L.filter(r=>(r.name+' '+r.email).toLowerCase().includes(Q)):L;
  box.innerHTML=`<div class="mgrow2"><h2>${L.length} reader${L.length===1?'':'s'} can open the app</h2><label class="mgsearch"><span class="mgmute">Search</span><input id="mgrq" value="${esc(q)}" aria-label="Search readers"></label></div>
  <div class="mgtw"><table class="mgt"><thead><tr><th scope="col" style="width:28%">Name</th><th scope="col" style="width:36%">Email</th><th scope="col" style="width:20%">Access</th><th scope="col" style="width:16%;text-align:right">Action</th></tr></thead><tbody>
  ${M.map(r=>`<tr><td>${esc(r.name||'')}</td><td class="mgmute">${esc(r.email)}</td><td><span class="mgseg" role="group" aria-label="Access">${['full','general'].map(g=>`<button type="button" data-mg="rgrp" data-email="${esc(r.email)}" data-g="${g}" aria-pressed="${(r.g==='general'?'general':'full')===g}">${g==='full'?'Full':'General'}</button>`).join('')}</span></td><td><div class="mgbtns end"><button class="mgbtn s" type="button" data-mg="rrm" data-email="${esc(r.email)}">Remove</button></div></td></tr>`).join('')||'<tr><td class="mgmute">No one yet.</td><td><br></td><td><br></td><td><br></td></tr>'}</tbody></table></div>
  <p class="mgmute mgsmall">You and the other admin account always have access and are not listed. Removing someone stops their access the next time they open the app. Full readers see everything. General readers see everything except folders and fax categories marked AVM only.</p>`;
  const qi=$('mgrq');qi.oninput=()=>{clearTimeout(qi.t);qi.t=setTimeout(async()=>{await mgRDraw(qi.value);const n=$('mgrq');n.focus();n.setSelectionRange(n.value.length,n.value.length)},300)}};
const mgRAct=async(a,b)=>{if(a==='rchk'){const P=mgRParse($('mgrp').value);const have=new Set((MGR.L||[]).map(r=>r.email));MGR.P=P.filter(r=>!have.has(r.email));const dup=P.length-MGR.P.length;
    $('mgrchk').innerHTML=P.length?`<div class="mgsoft mgpad mgstack"><b>${MGR.P.length} new ${(MGR.g||'full')==='general'?'General':'Full'} reader${MGR.P.length===1?'':'s'}${dup?` · ${dup} already on the list`:''}</b>${MGR.P.length?`<ul class="mgol">${MGR.P.map(r=>`<li>${esc(r.name||'(no name)')} · ${esc(r.email)}</li>`).join('')}</ul><div class="mgbtns end"><button class="mgbtn p" type="button" data-mg="radd">Add ${MGR.P.length}</button></div>`:''}</div>`:'<p class="mgmute">No email address found.</p>';return}
  if(a==='radd'){mgBusy(b,1,'Adding…');try{for(const r of MGR.P)await PSync.addReader(r.email,r.name,MGR.g||'full');await mgPut([],'Added '+MGR.P.length+' reader'+(MGR.P.length===1?'':'s'));say('Added');$('mgrp').value='';$('mgrchk').innerHTML='';MGR.L=null;mgRDraw();mgNavCounts()}catch(e){say('Could not add: '+MGERR(e));mgBusy(b,0)}return}
  if(a==='rgnew'){MGR.g=b.dataset.g;b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));if(MGR.P&&$('mgrchk').innerHTML)mgRAct('rchk');return}
  if(a==='rgrp'){const g=b.dataset.g,em=b.dataset.email;const r=(MGR.L||[]).find(x=>x.email===em);if(!r||(r.g==='general'?'general':'full')===g)return;mgBusy(b,1,'…');try{await PSync.setReaderGroup(em,g);r.g=g;await mgPut([],'Set '+em.split('@')[0]+' to '+(g==='general'?'General':'Full'));say(g==='general'?'Now a General reader':'Now a Full reader');mgRDraw($('mgrq')?$('mgrq').value:'')}catch(e){say('Could not change: '+MGERR(e));mgBusy(b,0)}return}
  if(a==='rrm'){if(!mgTwice(b))return;mgBusy(b,1,'Removing…');try{await PSync.removeReader(b.dataset.email);await mgPut([],'Removed a reader');MGR.L=null;say('Removed');mgRDraw($('mgrq')?$('mgrq').value:'');mgNavCounts()}catch(e){say('Could not remove: '+MGERR(e));mgBusy(b,0)}}};
/* ---------- Thought of the day: weekly picker ---------- */
const TODF='tod/picks.json',TODA='tod/picks-avm.json';
const tdISO=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const TDW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const TDS={ab:0,P:null,A:null,st:{},ed:{}};
const tdLoadP=async()=>{const g=async p=>{try{return JSON.parse(await PSync.content(p)).days||{}}catch(e){return {}}};[TDS.P,TDS.A,TDS.U,TDS.UA]=await Promise.all([g(TODF),g(TODA),g('tod/auto.json'),g('tod/auto-avm.json')])};
const tdGet=k=>(TDS.P&&TDS.P[k])||(TDS.A&&TDS.A[k])||null;
const tdUsed=()=>new Set([...Object.values(TDS.P||{}),...Object.values(TDS.A||{})].map(x=>x.t));
const tdSrcs=async d=>{const M=d.getMonth()+1,D=d.getDate(),Y=d.getFullYear();const t1=[],t2=[],t3=[],any=[];
  const by0=(s,u)=>u.id==='guruhari'||s.id==='akshar'?'પ. પૂ. પ્રબોધ સ્વામી મહારાજ':'પ. પૂ. હરિપ્રસાદ સ્વામી મહારાજ';
  try{const pv=await loadPV();for(const s of pv.sections||[])for(const u of s.subs||[])for(const it of u.items||[]){const dt=tdDate((it.sub||'')+' '+(it.title||''));
    const c={id:it.id,y:dt?dt[2]:0,m:dt?dt[0]:0,dd:dt?dt[1]:0,col:s.id==='gosthi'?'Gosthi to AVM Team':u.name,title:it.title,by:by0(s,u),avm:s.id==='gosthi'||!!u.avm};
    if(dt&&dt[0]===M&&dt[1]===D)(s.id==='gosthi'?t1:t3).push({...c,k:s.id==='gosthi'?'avm':'date'});else any.push({...c,k:'any'})}}catch(e){}
  try{const pp=await loadPP();for(const f of pp.folders||[])for(const it of f.items||[]){const dt=tdDate(it.sub);const c={id:it.id,y:dt?dt[2]:0,m:dt?dt[0]:0,dd:dt?dt[1]:0,col:'Pardarshi Paravani',title:it.title,by:'પ. પૂ. હરિપ્રસાદ સ્વામી મહારાજ'};
    if(dt&&dt[0]===M&&dt[1]===D)t3.push({...c,k:'date'});else any.push({...c,k:'any'})}}catch(e){}
  try{const l=await loadLib(true),ex=await loadExtras();for(const t of ex.thoughts||[]){if(!l.some(x=>x.id===t.issue))continue;const is=await loadIssue(t.issue);const a=articleOf(is,t.b);const dt=tdDate((a.subs||[]).join(' '));
    const th={k:dt&&dt[0]===M&&dt[1]===D?'pat':'any',ready:{t:t.t,h:'issue-'+t.issue+'--'+t.b,by:guBy(a)||shortSwami(a),line:shortDate(a,is),share:{t:t.t,title:a.title,name:spokenOf(a,is),by:guBy(a)}}};(th.k==='pat'?t2:any).push(th)}}catch(e){}
  let sd=Y*400+M*31+D;const rnd=()=>(sd=(sd*1103515245+12345)%2147483648)/2147483648;for(let i=any.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[any[i],any[j]]=[any[j],any[i]]}
  const rot=L=>L.map((x,i)=>L[(i+Y)%L.length]);return [...rot(t1),...t2,...rot(t3),...any]};
const tdNext=async k=>{const S=TDS.st[k]||(TDS.st[k]={srcs:null,si:0,buf:[],n:0,cur:null});if(!S.srcs){const [y,m,d]=k.split('-').map(Number);S.srcs=await tdSrcs(new Date(y,m-1,d));const au=(TDS.U||{})[k]||(TDS.UA||{})[k];if(au)S.srcs.unshift({ready:au,k:'hl'})}
  const used=tdUsed();
  for(let guard=0;guard<80;guard++){while(S.buf.length){const x=S.buf.shift();if(!used.has(x.t)){S.n++;S.cur=x;return x}}
    if(S.si>=S.srcs.length){S.si=0;if(!S.srcs.length)return null}
    const c=S.srcs[S.si++];if(c.ready){S.buf.push({...c.ready,k:c.k});continue}
    try{const is=await loadIssue(c.id);const C=tdAll(is);if(!C.length)continue;const top=C[0].s;const by=is.by||BKBY[c.id]||c.by;const line=(c.y?c.dd+' '+TDM[c.m]+' '+c.y+' · ':'')+c.col;
      for(const x of C.filter(z=>z.s>=top-3).slice(0,6))S.buf.push({t:x.t,h:'issue-'+c.id+'--'+x.b,by,line,share:{t:x.t,title:c.title||c.col,name:line,by},k:c.k,avm:!!c.avm})}catch(e){}}
  return null};
const TDL={hl:['From your highlights','avm'],avm:['AVM gosthi on this date','avm'],pat:['Patrika on this date',''],date:['Pravachan on this date',''],any:['Nothing dated · any day','rnd']};
const tdCard=k=>{const [y,m,d]=k.split('-').map(Number);const dt=new Date(y,m-1,d);const head=TDW[dt.getDay()]+' '+d+' '+MON3[m];const P=tdGet(k);const S=TDS.st[k];const E=TDS.ed[k];
  const from=x=>`<div class="tdfrom">${esc(x.by)} · ${esc(x.line)}${x.avm?' <span class="tdsrc avm">AVM</span>':''}</div>`;
  if(E!=null){const x=E.x;return `<div class="tdh"><span>${head}</span></div><textarea class="tdta gu" id="tdta-${k}">${esc(x.t)}</textarea><div class="mgmute mgsmall">Editing · the pravachan text itself is not changed</div>${from(x)}<div class="mgbtns"><button class="mgbtn p" data-mg="td" data-td="save" data-k="${k}">✓ Save and use</button><button class="mgbtn" data-mg="td" data-td="cancel" data-k="${k}">Cancel</button></div>`}
  if(P&&!(S&&S.chg))return `<div class="tdh"><span>${head}</span><span class="tdck">✓ Chosen</span></div><a class="tdq gu" href="#${esc(P.h)}" target="_blank">${esc(P.t)}</a>${from(P)}<div class="mgbtns"><button class="mgbtn s" data-mg="td" data-td="chg" data-k="${k}">Change</button><button class="mgbtn s" data-mg="td" data-td="auto" data-k="${k}">Use automatic pick</button></div>`;
  if(!S||!S.cur)return `<div class="tdh"><span>${head}</span></div><p class="mgmute">${S&&S.none?'No more suggestions.':'Finding a thought…'}</p>`;
  const x=S.cur,L=TDL[x.k]||TDL.any;
  return `<div class="tdh"><span>${head}</span><span class="tdsrc ${L[1]}">${L[0]}</span></div><div class="tdq gu">${esc(x.t)}</div>${from(x)}<div class="mgmute mgsmall">Suggestion ${S.n} · <a href="#${esc(x.h)}" target="_blank">Open the pravachan</a></div>
  <div class="mgbtns tdbt"><button class="mgbtn tdyes" data-mg="td" data-td="yes" data-k="${k}">✓ Use this</button><button class="mgbtn tdno" data-mg="td" data-td="no" data-k="${k}">✗ Another</button><button class="mgbtn" data-mg="td" data-td="edit" data-k="${k}">Edit</button>${P?`<button class="mgbtn" data-mg="td" data-td="keep" data-k="${k}">Keep chosen</button>`:''}</div>`};
const tdDraw1=k=>{const e=$('tdc-'+k);if(!e)return;e.className='mgcard mgpad mgstack tdc'+(tdGet(k)&&!(TDS.st[k]&&TDS.st[k].chg)&&TDS.ed[k]==null?' ok':'');e.innerHTML=tdCard(k)};
const tdDays=()=>{const t=new Date();t.setHours(12,0,0,0);t.setDate(t.getDate()+TDS.ab*7);return [...Array(7)].map((_,i)=>{const d=new Date(t);d.setDate(t.getDate()+i);return tdISO(d)})};
const tdOpen=()=>{const t=new Date();const L=[...Array(7)].map((_,i)=>{const d=new Date(t);d.setDate(t.getDate()+1+i);return tdISO(d)});return L.filter(k=>!tdGet(k)).length};
const mgTod=()=>mgHead('Thought of the day','Pick one thought for each day. Days you skip get the automatic pick, as before.')+
  `<div class="tdwk"><button class="mgbtn" data-mg="td" data-td="prev" aria-label="Earlier week">‹</button><b id="tdwk"></b><button class="mgbtn" data-mg="td" data-td="nextw" aria-label="Later week">›</button></div><p class="mgmute tdprog" id="tdprog"></p><div class="mgstack" id="tdlist"></div>`;
const tdInit=async()=>{await tdLoadP();await tdWeek()};
const tdWeek=async()=>{const D=tdDays();const f=k=>{const [y,m,d]=k.split('-').map(Number);return TDW[new Date(y,m-1,d).getDay()]+' '+d+' '+MON3[m]};
  $('tdwk').textContent=f(D[0])+' – '+f(D[6]);$('tdlist').innerHTML=D.map(k=>`<div id="tdc-${k}" class="mgcard mgpad mgstack tdc"></div>`).join('');tdProg();
  for(const k of D){tdDraw1(k);if(!tdGet(k)&&!(TDS.st[k]&&TDS.st[k].cur)){await tdNext(k).then(x=>{if(!x)TDS.st[k].none=1});tdDraw1(k)}}};
const tdProg=()=>{const D=tdDays();const e=$('tdprog');if(e)e.textContent=D.filter(tdGet).length+' of 7 days chosen'};
const tdSave=async(k,x)=>{const P=TDS.P,A=TDS.A;const was=!!A[k];delete P[k];delete A[k];if(x){const v={t:x.t,h:x.h,by:x.by,line:x.line,share:{...x.share,t:x.t},avm:!!x.avm};(x.avm?A:P)[k]=v}
  const fl=[[TODF,{days:P}]];if(x&&x.avm||was)fl.push([TODA,{days:A}]);const [y,m,d]=k.split('-').map(Number);
  await mgPut(fl,(x?'Thought of the day chosen for ':'Thought of the day set back to automatic for ')+d+' '+MON3[m]);if(x&&x.avm)await mgAcl()};
const mgTodAct=async(a,b)=>{const k=b.dataset.k;
  if(a==='prev'||a==='nextw'){TDS.ab+=a==='prev'?-1:1;await tdWeek();return}
  const S=TDS.st[k]||(TDS.st[k]={srcs:null,si:0,buf:[],n:0,cur:null});
  if(a==='no'){mgBusy(b,1,'Finding…');const x=await tdNext(k);if(!x)S.none=1;tdDraw1(k);return}
  if(a==='chg'){S.chg=1;if(!S.cur){tdDraw1(k);await tdNext(k)}tdDraw1(k);return}
  if(a==='keep'){S.chg=0;tdDraw1(k);return}
  if(a==='edit'){TDS.ed[k]={x:{...S.cur}};tdDraw1(k);$('tdta-'+k).focus();return}
  if(a==='cancel'){delete TDS.ed[k];tdDraw1(k);return}
  if(a==='yes'||a==='save'){const x=a==='save'?{...TDS.ed[k].x,t:$('tdta-'+k).value.replace(/\s+/g,' ').trim()}:S.cur;if(!x||!x.t)return;mgBusy(b,1,'Saving…');
    try{await tdSave(k,x);delete TDS.ed[k];S.chg=0;S.cur=null;say('Chosen for '+k.slice(8).replace(/^0/,'')+' '+MON3[+k.slice(5,7)])}catch(e){mgBusy(b,0);say('Could not save: '+MGERR(e));return}tdDraw1(k);tdProg();return}
  if(a==='auto'){mgBusy(b,1,'Saving…');try{await tdSave(k,null);say('This day goes back to the automatic pick')}catch(e){say('Could not save: '+MGERR(e))}S.chg=0;if(!S.cur)await tdNext(k);tdDraw1(k);tdProg()}};
/* highlights -> auto schedule for days with nothing dated (each highlight at most once a year) */
const TODU='tod/auto.json',TODUA='tod/auto-avm.json';
const tdAutoBuild=async()=>{if(!HL||!HL.length)return 0;const g=async p=>{try{return JSON.parse(await PSync.content(p)).days||{}}catch(e){return {}}};
  const [U,UA]=await Promise.all([g(TODU),g(TODUA)]);if(!TDS.P)await tdLoadP();
  const now=new Date();now.setHours(12,0,0,0);const today=tdISO(now);const old=new Date(now);old.setDate(old.getDate()-365);const oldK=tdISO(old);
  const keep={},keepA={};for(const[k,v]of Object.entries(U))if(k<today&&k>=oldK)keep[k]=v;for(const[k,v]of Object.entries(UA))if(k<today&&k>=oldK)keepA[k]=v;
  const used=new Set([...Object.values(keep),...Object.values(keepA),...Object.entries({...TDS.P,...TDS.A}).filter(([k])=>k>=oldK).map(([,v])=>v)].map(x=>x.t));
  const dated=new Set();const md=dt=>dt[0]+'-'+dt[1];
  const avmIds=new Set();try{const pv=await loadPV();for(const s of pv.sections||[])for(const u of s.subs||[])for(const it of u.items||[]){if(s.id==='gosthi'||u.avm)avmIds.add(it.id);const dt=tdDate((it.sub||'')+' '+(it.title||''));if(dt)dated.add(md(dt))}}catch(e){}
  try{const pp=await loadPP();for(const f of pp.folders||[])for(const it of f.items||[]){const dt=tdDate(it.sub);if(dt)dated.add(md(dt))}}catch(e){}
  try{const l=await loadLib(true),ex=await loadExtras();for(const t of ex.thoughts||[]){if(!l.some(x=>x.id===t.issue))continue;const is=await loadIssue(t.issue);const a=articleOf(is,t.b);const dt=tdDate((a.subs||[]).join(' '));if(dt)dated.add(md(dt))}}catch(e){}
  const pool=[];const G=hlGroups().filter(x=>{const n=x.t.trim().split(/\s+/).length;return n>=5&&n<=70}).sort((a,b)=>(a.ts||0)-(b.ts||0));
  const c0=cur;try{for(const x of G){const t=x.t.replace(/\s*\n\s*/g,' ').trim();if(used.has(t))continue;try{const is=await loadIssue(x.issue);const a=articleOf(is,x.b)||is.articles[0];cur=is;
      const by=guBy(a,x.b)||(!isBK(is)?shortSwami(a):'')||is.by||BKBY[x.issue]||'';const name=spokenOf(a,is,x.b)||issueName(is);
      pool.push({t,h:'issue-'+x.issue+'--'+x.b,by,line:name,share:{t,title:isSV(is)?'':a.title,name,by},avm:avmIds.has(x.issue),hl:1})}catch(e){}}}finally{cur=c0}
  const N={...keep},NA={...keepA};let i=0;const d=new Date(now);
  for(let n=0;n<365&&i<pool.length;n++,d.setDate(d.getDate()+1)){if(dated.has((d.getMonth()+1)+'-'+d.getDate()))continue;const k=tdISO(d);const x=pool[i++];(x.avm?NA:N)[k]=x}
  const fl=[];if(JSON.stringify(N)!==JSON.stringify(U))fl.push([TODU,{days:N}]);if(JSON.stringify(NA)!==JSON.stringify(UA))fl.push([TODUA,{days:NA}]);
  if(fl.length){await mgPut(fl,'');if(fl.some(f=>f[0]===TODUA))await mgAcl()}return pool.length};
const mgNavCounts=async()=>{try{const L=MGR.L||(MGR.L=await PSync.readers());const n=L.length;if($('mgnr'))$('mgnr').textContent=n;if($('mgrc'))$('mgrc').textContent=n}catch(e){}};
let mgH='';
const mgRoute=async()=>{const h=mgH;const p=h.split('/').map(decodeURIComponent);await mgLoad();const v=p[1]||'';let act='overview',main;
  if(v==='sec'&&MGSEC.some(x=>x[0]===p[2])){act=p[2];main=await mgSection(p[2],p[3])}
  else if(v==='add'){act=p[2]||'akshar';main=mgAdd(p[2]||'akshar',p[3])}
  else if(v==='patrika'){act='patrika';main=mgPatrika(p[2])}
  else if(v==='faxes'){act='faxes';main=mgFaxes(p[2])}
  else if(v==='readers'){act='readers';main=mgReaders()}
  else if(v==='tod'){act='tod';main=mgTod()}
  else main=mgOverview();
  app.innerHTML=mgShell(act,main);
  try{const w=await PSync.who();if(w&&$('mgwho'))$('mgwho').textContent='Signed in'}catch(e){}
  if(v==='sec'){await mgDrawItems();mgDragInit()}else if(v==='add')mgAddInit();else if(v==='patrika')await mgPatrikaInit();else if(v==='faxes')mgFaxInit();else if(v==='readers')mgRDraw();else if(v==='tod')await tdInit();else if(!v){try{await tdLoadP();const n=tdOpen();const e=$('mgnudge');if(e&&n){e.hidden=false;e.textContent='💭 '+n+' day'+(n>1?'s':'')+' in the next week '+(n>1?'have':'has')+' no thought chosen yet. Choose now →'}}catch(e){}}
  if(!TDS.auto){TDS.auto=1;setTimeout(()=>tdAutoBuild().catch(e=>console.warn('tod auto',e)),1500)}
  mgNavCounts()};
const mgAvm=async b=>{const on=b.checked;const fax=b.dataset.k==='fax';const o=fax?MGF.c:MGS.f&&MGS.f.obj;if(!o)return;b.disabled=true;
  try{if(on)o.avm=true;else delete o.avm;const n0=o.name;await mgPut([[fax?'faxes/index.json':'paravani/index.json',fax?MG.fx:MG.pv]],(on?'Marked ':'Unmarked ')+n0+(on?' AVM only':' (open to all)'));say(on?n0+' is now AVM only':n0+' is open to all readers')}catch(e){b.checked=!on;say('Could not save: '+MGERR(e))}b.disabled=false};
const manageView=async h=>{cur=null;if(!GATED||!isAdmin()){location.hash='library';return}mgH=h;document.body.classList.add('mgmode');tabbar.hidden=true;document.title='Manage · HP Aachaman';MGR.L=null;
  app.innerHTML='<div class="mg2"><p class="mgmute" style="padding:40px">Loading…</p></div>';
  await mgRoute();
  app.onclick=async e=>{const b=e.target.closest('[data-mg]');if(!b)return;const a=b.dataset.mg;
    try{if(a==='gprompt'){const P={pv:GEMINI,pat:GEMINI_P,book:GEMINI_G}[b.dataset.p]||GEMINI;try{await navigator.clipboard.writeText(P);say('Prompt copied. Paste it into Gemini with the PDF.')}catch(x){mgDlg(`<form method="dialog" class="mgcard mgpad mgstack mgwide"><h2>Gemini prompt</h2><textarea rows="14" readonly>${esc(P)}</textarea><div class="mgbtns end"><button class="mgbtn">Close</button></div></form>`)}return}if(a==='backup'){mgBackup(b);return}
      if(a==='aprev'){const x=MGA.P[+b.dataset.ix];mgEditDlg({head:'Check pravachan',title:x.title,sub:x.dt,subLabel:'Date',text:bl2txt(x.blocks),onSave:async(t,s,tx)=>{x.title=t;x.dt=s;x.blocks=txt2bl(tx,x.blocks);mgAddDraw()}});return}
      if(a==='apub'){await mgAddPub(b);return}
      if(['pread','pthrm','pedit','rmissue','ppub'].includes(a)){await mgPatAct(a,b);return}
      if(a.startsWith('fax')||a==='newcat'){await mgFaxAct(a,b);return}
      if(['rchk','radd','rrm','rgnew','rgrp'].includes(a)){await mgRAct(a,b);return}
      if(a==='avm'){await mgAvm(b);return}
      if(b.dataset.td){await mgTodAct(b.dataset.td,b);return}
      await mgSecAct(a,b)}catch(x){say('Something went wrong: '+MGERR(x))}};
  window.addEventListener('hashchange',()=>{app.onclick=null;if(!location.hash.startsWith('#manage')){document.body.classList.remove('mgmode');tabbar.hidden=false}},{once:true})};
