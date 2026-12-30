// Keeps the planner working without a signal. Online, it always fetches the newest files first.
const C='parks27-12',FILES=['./','index.html','style.css','geo.js','data.js','info.js','hikes.js','far.js','art.js','calc.js','sync.js','firebase-config.js','hub.js','photos.js','places.js','ideas.js','app.js','geofar.js','fonts/young-serif-latin-400-normal.woff2','fonts/young-serif-latin-ext-400-normal.woff2','fonts/jost-latin-wght-normal.woff2','fonts/jost-latin-ext-wght-normal.woff2'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./'))));
});
