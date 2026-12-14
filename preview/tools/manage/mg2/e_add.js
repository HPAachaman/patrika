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
