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
