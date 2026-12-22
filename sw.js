// Live app (scope /patrika/): only touches its own hpa-live-* and old patrika-* caches (never hpa-content or hpa-test-*).
// Offline reading: app shell cached on install; issues and fonts cached as they are read.
const V='hpa-live-v24';
const SHELL=['./','index.html','app.js','manifest.webmanifest','sync.js','gujcal.json'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&(k.startsWith('hpa-live-')||k.startsWith('patrika-'))).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin!==location.origin&&!/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))return; // sign-in and sync go straight to the network
  const fresh=u.origin===location.origin&&(u.pathname.endsWith('.json')||u.pathname.endsWith('.js')||u.pathname.endsWith('/')||u.pathname.endsWith('.html'));
  if(fresh){ // network first, so new issues show up; cache as fallback
    e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>{const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));return res}).catch(()=>caches.match(r,{ignoreSearch:true})));
  }else{ // fonts, icons: cache first
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));return res})));
  }
});
