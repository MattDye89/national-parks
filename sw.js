// Keeps the planner working without a signal. Online, it always fetches the newest files first.
const C='parks27-10',FILES=['./','index.html','style.css','geo.js','data.js','info.js','hikes.js','far.js','art.js','calc.js','sync.js','firebase-config.js','hub.js','ideas.js','app.js',
  ...'acad arch badl bibe bisc blca brca cany care cave chis cong crla cuva dena deva drto ever gaar glac glba grba grca grsa grsm grte gumo hale havo hosp indu isro jeff jotr katm kefj kica kova lacl lavo maca meve mora neri noca npsa olym pefo pinn redw romo sagu sequ shen thro viis voya whsa wica wrst yell yose zion'.split(' ').map(k=>'emblems/'+k+'.webp')];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./'))));
});
