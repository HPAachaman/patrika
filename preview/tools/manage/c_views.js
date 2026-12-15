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
