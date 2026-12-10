const CACHE='paint-colour-v2';
const CORE=['./','./index.html','./manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))))));
// Only the app's own files: Instagram embeds and other third-party requests go straight to the network.
// Pages are network-first so a new release shows up straight away; other files are cache-first.
const save=(req,res)=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy))}return res};
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return;
  if(req.mode==='navigate'){e.respondWith(fetch(req).then(res=>save(req,res)).catch(()=>caches.match(req).then(r=>r||caches.match('./index.html'))));return}
  e.respondWith(caches.match(req).then(r=>r||fetch(req).then(res=>save(req,res))).catch(()=>caches.match('./index.html')));
});
