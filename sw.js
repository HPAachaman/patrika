// Live app (scope /patrika/): only touches its own hpa-live-* and old patrika-* caches (never hpa-content, hpa-fonts or hpa-test-*).
// The app opens from the copy saved here, so it is quick on weak internet. Issues and books are saved by app.js ('hpa-content').
// ALWAYS change V when any file in SHELL changes: that is the only thing that brings a new version to readers.
// A new version is downloaded whole, waits, and takes over when the app is put away (app.js sends 'use') or closed.
const V='hpa-live-v41',FONTS='hpa-fonts';
const SHELL=['./','index.html','app.js','manifest.webmanifest','sync.js','gujcal.json','guwords.txt'];
const url=p=>new URL(p,self.registration.scope).href;
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(p=>new Request(url(p),{cache:'reload'})))))});
self.addEventListener('message',e=>{if(e.data==='use')e.waitUntil(self.skipWaiting())});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&(k.startsWith('hpa-live-')||k.startsWith('patrika-'))).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const keep=(name,r,res)=>{if(res.ok||res.type==='opaque'){const cp=res.clone();caches.open(name).then(c=>c.put(r,cp)).catch(()=>{})}return res};
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url),font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(u.origin!==location.origin&&!font)return; // sign-in and sync go straight to the network
  if(font){e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>keep(FONTS,r,res))));return} // kept across versions
  const here=u.origin+u.pathname;
  if(SHELL.some(p=>url(p)===here)||/\/lib\/|\.png$/.test(u.pathname)){ // this version's own files: saved copy first
    e.respondWith(caches.open(V).then(c=>c.match(r,{ignoreSearch:true})).then(m=>m||fetch(r).then(res=>keep(V,r,res))));return}
  e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>keep(V,r,res)).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||Response.error())));
});
