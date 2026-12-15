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
