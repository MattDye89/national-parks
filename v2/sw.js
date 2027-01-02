// Opens the saved copy of the site right away, with or without a signal. A new version downloads whole in the background, then waits until you choose Update.
// This folder is the third version being tried out. It only ever clears its own old copies, never the main site's.
// When you change any file, raise the number here, in phone.js and in index.html, or phones will keep the old copy.
const V='tripv2-4',SDK='parks27-sdk',CFG='../firebase-config.js';
const FILES=['./','index.html','style.css','nx.css','look.css','nx.js','duo.js','one.js','home2.js','finish.js','mapx.js','box.js','recap.js','story.js','rewind.js','rewind.css','trail.js','geo.js','data.js','info.js','hikes.js','far.js','art.js','stay.js','calc.js','sync.js',CFG,'hub.js','photos.js','areas.js','where.js','trip.js','treks.js','places.js','days.js','finds.js','lodging.js','journal.js','pinner.js','goldpark.js','badge.js','wizard.js','lost.js','sights.js','placemap.js','placefun.js','inkmap.js','album.js','book.js','atlas.js','scrap.js','print.js','bend.js','show.js','bookshow.js','show.css','view.html','gallery.js','pick.js','stops.js','google.js','gfind.js','parkinfo.js','parkpage.js','homex.js','explore.js','build.js','safe.js','maps.js','offline.js','today.js','history.js','papers.js','bin.js','search.js','fixpin.js','guide.js','kit.js','phone.js','app.js','geofar.js','manifest.json','icon-180.png','icon-192.png','icon-512.png','icon-mask.png','fonts/young-serif-latin-400-normal.woff2','fonts/young-serif-latin-ext-400-normal.woff2','fonts/caveat-latin-wght-normal.woff2','fonts/jost-latin-wght-normal.woff2','fonts/jost-latin-ext-wght-normal.woff2'];
// The PDF reader is large and never changes, so it's downloaded once and kept apart from the rest
const PDF='parks27-pdf-4.10.38',PDFS=['pdf/pdf-4.10.38.js','pdf/worker-4.10.38.js'].map(f=>new URL(f,location).href);
const pdf=async u=>{const c=await caches.open(PDF),h=await c.match(u);if(h)return h;const r=await fetch(u);if(r.ok)await c.put(u,r.clone());return r};
const FB='https://www.gstatic.com/firebasejs/',LIBS=['app','auth','firestore'].map(x=>FB+'13.5.1/firebase-'+x+'.js');
const HOME=new URL('./',location).href,OURS=new Set(FILES.map(f=>new URL(f,location).href));
const lib=async u=>{const c=await caches.open(SDK),h=await c.match(u);if(h)return h;const r=await fetch(u,{mode:'cors',credentials:'omit'});if(r.ok)await c.put(u,r.clone());return r};
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const got=await Promise.all(FILES.map(async f=>{const r=await fetch(new Request(f,{cache:'reload'}));if(!r.ok)throw Error(f);return [f,r]}));
  // Every piece has to be from this version. If the site is halfway through updating, stop and try again later.
  for(const f of ['index.html','phone.js'])if(!(await got.find(g=>g[0]===f)[1].clone().text()).includes(V))throw Error('mixed versions');
  const c=await caches.open(V);await Promise.all(got.map(([f,r])=>c.put(f,r)));await Promise.all(LIBS.map(u=>lib(u).catch(()=>{})));await Promise.all(PDFS.map(u=>pdf(u).catch(()=>{})));
})()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('tripv2-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='go')self.skipWaiting();else if(e.data==='version')e.ports[0]?.postMessage(V)});
const saved=async(k,req)=>(await (await caches.open(V)).match(k,{ignoreSearch:true}))||fetch(req);
self.addEventListener('fetch',e=>{
  const q=e.request,u=new URL(q.url);if(q.method!=='GET')return;
  if(q.url.startsWith(FB)){e.respondWith(lib(q.url));return}
  if(u.origin!==location.origin)return;const bare=u.origin+u.pathname;
  if(bare===new URL(CFG,location).href){   // your own settings file can change without a new version
    const net=fetch(q).then(async r=>{if(r.ok)await (await caches.open(V)).put(CFG,r.clone());return r});e.waitUntil(net.catch(()=>{}));
    e.respondWith(Promise.race([net,new Promise((_,no)=>setTimeout(()=>no(Error('slow')),700))]).catch(()=>saved(CFG,q)));return}
  if(PDFS.includes(bare)){e.respondWith(pdf(bare));return}
  if(bare===HOME||OURS.has(bare))e.respondWith(saved(bare===HOME?'./':bare,q));
});
