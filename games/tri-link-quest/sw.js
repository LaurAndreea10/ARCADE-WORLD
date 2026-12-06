const CACHE='tri-link-v3';const ASSETS=['./','index.html','manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
// Only remove this game's own old caches: the origin is shared with other apps.
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('tri-link-')&&x!==CACHE).map(x=>caches.delete(x))))));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(x=>{if(x.ok&&x.type==='basic'){const y=x.clone();caches.open(CACHE).then(c=>c.put(e.request,y))}return x}).catch(()=>caches.match('./'))))});
