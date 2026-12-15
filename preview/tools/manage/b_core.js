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
