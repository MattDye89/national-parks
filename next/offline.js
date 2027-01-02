// Taking a trip offline: topographic maps from the U.S. Geological Survey, saved on this device, with your pins and your own location on them.
// The Survey's maps are free to keep. The street maps on the other pages aren't, so those still need a signal.
const TOPO='https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/',MAPC='parks27-maps',PKK='parks27pack';
const topoUrl=k=>{const [z,x,y]=k.split('/');return TOPO+z+'/'+y+'/'+x};
let PKS={},tileHave=new Set(),packing=null;try{PKS=JSON.parse(localStorage.getItem(PKK)||'{}')||{}}catch{}
const packKeep=()=>{try{localStorage.setItem(PKK,JSON.stringify(PKS))}catch{}};
const packReady=(async()=>{await new Promise(ok=>addEventListener('DOMContentLoaded',ok,{once:true}));if(HOSTED||!window.caches||!Object.keys(PKS).length)return;try{for(const r of await (await caches.open(MAPC)).keys()){const m=r.url.match(/tile\/(\d+)\/(\d+)\/(\d+)$/);if(m)tileHave.add(m[1]+'/'+m[3]+'/'+m[2])}}catch{}})();
const txy=(p,z)=>{const m=mxy(p),n=2**z;return [Math.floor(m[0]*n),Math.floor(m[1]*n)]};

/* ---------- which maps a trip needs ---------- */
// The whole of each park in outline, the country around each stop, and close-ups wherever you have a pin
function packTiles(p){
  const K=new Set(),add=(z,x0,y0,x1,y1,cap)=>{if((x1-x0+1)*(y1-y0+1)>cap)return false;for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)K.add(z+'/'+x+'/'+y);return true},round=(q,z,n)=>{const [x,y]=txy(q,z);add(z,x-n,y-n,x+n,y+n,400)};
  for(const s of p.trips[0].stops){
    for(const z of [6,7,8,9,10])round(s,z,2);round(s,11,2);round(s,12,2);round(s,13,2);
    const a=AREA[s.id];if(a){const b=box(a);for(const z of [9,10,11,12,13]){const [x0,y0]=txy({lat:b[3],lon:b[0]},z),[x1,y1]=txy({lat:b[1],lon:b[2]},z);if(!add(z,x0,y0,x1,y1,z<13?260:160))break}}
  }
  const c0=cur;cur=p.id;for(const D of planDays(p)){const L=[...dayItems(D).filter(x=>x.lat!=null),bedOf(D,p),D.kind!=='stop'&&dayEnd(D)].filter(q=>q?.lat!=null&&!q.home);for(const q of L){for(const z of [11,12,13])round(q,z,1);round(q,14,1);round(q,15,1)}
    const m=planMap(D),A=[...m.S,...m.pk,...m.runs.flat()].filter(q=>q?.lat!=null);if(A.length)for(const z of [8,9,10]){const T=A.map(q=>txy(q,z)),x=T.map(t=>t[0]),y=T.map(t=>t[1]);add(z,Math.min(...x)-1,Math.min(...y)-1,Math.max(...x)+1,Math.max(...y)+1,120)}}
  cur=c0;return K;
}
const packSig=p=>canon([p.trips[0].start,p.trips[0].stops.map(s=>[s.id,s.d,Object.values(s.x||{}).map(x=>[x.n,x.lat,x.lon])])]);
const mb=n=>n<1e6?'less than 1 MB':Math.round(n/1e6)+' MB';

/* ---------- saving and removing ---------- */
async function packSave(id){
  const p=P[id];if(!p?.name||packing||HOSTED)return;if(!navigator.onLine){toast('You need a signal to save the maps. Try again when you have one.');return}
  const K=[...packTiles(p)],B=[...new Set(bmParks(id).flatMap(bmOf))],J=packing={id,n:0,all:K.length+B.length,bytes:0,bad:0,stop:false};render();keepData(true);let c,full=false;
  try{c=await caches.open(MAPC)}catch{packing=null;render();toast('This browser can\'t keep maps offline.');return}
  await pool(K,6,async k=>{
    if(J.stop||full)return;try{const u=topoUrl(k),had=tileHave.has(k)&&await c.match(u);if(had)J.bytes+=(await had.clone().blob()).size;else{let r;for(let i=0;i<2&&!r?.ok;i++){try{const a=new AbortController(),t=setTimeout(()=>a.abort(),15000);try{r=await fetch(u,{signal:a.signal})}finally{clearTimeout(t)}}catch{r=null}if(r?.status===404)break}
      if(r?.ok){const b=await r.blob();await c.put(u,new Response(b,{headers:{'content-type':b.type||'image/jpeg'}}));tileHave.add(k);J.bytes+=b.size}else if(r?.status!==404)J.bad++}}catch(e){if(e?.name==='QuotaExceededError')full=true;else J.bad++}
    J.n++;if(J.n%10===0||J.n===J.all)packSay()});
  await bmReady();await pool(B,2,async m=>{if(J.stop||full)return;if(!bmHave.has(m.id)&&!await bmGet(m))J.bad++;if(bmHave.has(m.id))J.bytes+=m.kb*1024;J.n++;packSay()});
  await weatherKeep(p).catch(()=>{});alerts(true);facts(true);packing=null;
  if(J.stop||full){render();toast(full?'This device ran out of space. Free some up, then try again.':'Stopped. What was saved so far is kept for next time.');return}
  PKS[id]={at:Date.now(),n:K.length,bytes:J.bytes,bad:J.bad,sig:packSig(p)};packKeep();render();toast(J.bad>K.length*.1?'Saved, but some maps didn\'t arrive. Press Update to get the rest.':`${p.name} is ready to use with no signal.`);
}
const packSay=()=>{const J=packing,b=$('pk-bar');if(!J||!b)return;b.firstElementChild.style.width=J.n/J.all*100+'%';$('pk-n').textContent=`Saving map ${N(J.n)} of ${N(J.all)}, ${mb(J.bytes)} so far. Keep this page open.`};
async function packDrop(id){const off=bmParks(id).flatMap(bmOf);delete PKS[id];packKeep();const keep=new Set(Object.keys(PKS).flatMap(bmParks).flatMap(bmOf));await bmDrop(off.filter(m=>!keep.has(m)));const need=new Set();for(const k of Object.keys(PKS)){if(P[k])packTiles(P[k]).forEach(t=>need.add(t))}try{const c=await caches.open(MAPC);for(const k of [...tileHave])if(!need.has(k)){await c.delete(topoUrl(k));tileHave.delete(k)}}catch{}render();toast('Offline maps removed from this device.')}
// Single parks used to save a topographic map of their own. Park pages show the official maps now, so that space goes back to the phone.
async function packOld(){const L=Object.keys(PKS).filter(k=>k.startsWith('park:')),T=Object.keys(PKS).filter(k=>!k.startsWith('park:'));if(!L.length||packing||T.some(k=>!P[k]))return;await packReady;const need=new Set(T.flatMap(k=>[...packTiles(P[k])]));for(const k of L)delete PKS[k];packKeep();try{const c=await caches.open(MAPC);for(const k of [...tileHave])if(!need.has(k)){await c.delete(topoUrl(k));tileHave.delete(k)}}catch{}}
// The box on the trip guide and Today
function packBox(p){
  if(HOSTED||!window.caches||!p.trips[0].stops.length||isH(p))return '';const k=PKS[p.id],J=packing?.id===p.id?packing:null;
  if(J)return `<div class="cbox np pkb"><div><h3>Saving for offline</h3><div class="prog" id="pk-bar"><i style="width:${J.n/J.all*100}%"></i></div><p id="pk-n">Saving map ${N(J.n)} of ${N(J.all)}. Keep this page open.</p></div><button class="b" data-pk="stop">Stop</button></div>`;
  if(!k)return `<div class="cbox np pkb"><div><h3>Take this trip offline</h3><p>Saves the official park maps and topographic maps of every stop to this device, with the forecast and alerts. Your plan and confirmation numbers are already here. About ${mb(packTiles(p).size*19e3+bmTrip(p).flatMap(bmOf).reduce((n,m)=>n+m.kb*1024,0))}, so use Wi‑Fi.</p></div><button class="b go" data-pk="${p.id}">Save for offline</button></div>`;
  const old=k.sig!==packSig(p);return `<div class="cbox np pkb${old||k.bad?'':' on'}"><div><h3>${old?'Your plan changed since you saved it':k.bad?'A few maps are missing':'Ready for no signal'}</h3><p>${old?'Update to get maps for the new stops.':'Maps, plan and confirmation numbers all open without a signal on this device.'} Saved ${ago(k.at)}, ${mb(k.bytes)}.</p></div><p class="row">${old||k.bad?`<button class="b go" data-pk="${p.id}">Update</button>`:''}<button class="b" data-topo="${p.id}">Open the map</button><button class="b sm" data-pkx="${p.id}">Remove</button></p></div>`;
}

/* ---------- showing saved maps ---------- */
const blobs=new Map();   // saved pictures already opened, newest last
async function topoSrc(k){if(blobs.has(k))return blobs.get(k);try{const r=await (await caches.open(MAPC)).match(topoUrl(k));if(!r)return navigator.onLine?topoUrl(k):'';const u=URL.createObjectURL(await r.blob());blobs.set(k,u);if(blobs.size>500){const [a,b]=blobs.entries().next().value;URL.revokeObjectURL(b);blobs.delete(a)}return u}catch{return navigator.onLine?topoUrl(k):''}}
// The closest zoom at which every square of a view is saved, or 0
function topoLevel(z,need){for(let q=Math.min(15,z);q>=6;q--)if(need(q).every(k=>tileHave.has(k)))return q;return 0}
const topoFill=el=>el.querySelectorAll('img[data-tk]').forEach(async m=>{const u=await topoSrc(m.dataset.tk);if(u&&m.isConnected)m.src=u});

// One big map of the trip that slides and zooms, works with or without a signal, and shows where you are
const OM=Object.assign(Object.create(SM),{el:null,mode:'o',v:null,mt:0,raf:0,me:null,watch:null,sel:'',
  frame:'<div class="mz"><button class="b" type="button" data-omz="1.8" aria-label="Zoom in">+</button><button class="b" type="button" data-omz=".55" aria-label="Zoom out">−</button></div><div class="spc" hidden></div>',
  src(k,m){m.dataset.tk=k;m.onerror=()=>m.style.visibility='hidden';topoSrc(k).then(u=>{if(u&&m.dataset.tk===k)m.src=u})},credit:'<a class="osm" href="https://www.usgs.gov/programs/national-geospatial-program/national-map" target="_blank" rel="noopener">Map: U.S. Geological Survey</a>',
  lev(z){z=Math.min(15,z);if(navigator.onLine)return z;const at=v=>{const n=2**v;return v+'/'+Math.floor(this.v.x*n)+'/'+Math.floor(this.v.y*n)};while(z>6&&!tileHave.has(at(z)))z--;return z},
  open(p,k){this.p=p;this.sel='';const c0=cur;cur=p.id;const A=planDays(p),S=new Map();for(const s of p.trips[0].stops)S.set('s'+s.k,{id:'s'+s.k,n:s.n,c:'poi',lat:s.lat,lon:s.lon,big:true,s:s.k});
    for(const D of A)for(const x of [...dayItems(D).filter(x=>!bed(x)),bedOf(D,p)])if(x?.lat!=null&&!x.home)S.set(x.n+x.lat,{id:x.n+x.lat,n:x.n,c:KIND[x.c]?x.c:'hotel',lat:x.lat,lon:x.lon,s:D.r.s.k,d:`${dow(D.d)} ${md(D.d)}`,x});cur=c0;this.L=[...S.values()];
    $('om-t').textContent=p.name;$('om-s').innerHTML='<option value="">Whole trip</option>'+p.trips[0].stops.map(s=>`<option value="${s.k}">${E(s.n)}</option>`).join('');$('om-s').value=k||'';$('omd').showModal();const h=$('omap'),d=document.createElement('div');d.id='omap';h.replaceWith(d);this.el=d;d.className='smp o';this.osm();d.querySelector('svg').setAttribute('aria-label','Topographic map of this trip');packReady.then(()=>requestAnimationFrame(()=>{this.fit();if(lvOn()&&LV.trip===p.id)this.me=LV.me;this.draw()}))},
  fit(){const k=$('om-s').value;const L=(k?this.L.filter(x=>x.s===k):this.L),A=(L.length?L:this.L).map(wx),x=A.map(a=>a[0]),y=A.map(a=>a[1]),x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y),y1=Math.max(...y),W=this.el.clientWidth||400,H=this.el.clientHeight||500;this.v={x:(x0+x1)/2,y:(y0+y1)/2,k:Math.min((W-90)/Math.max(x1-x0,1e-9),(H-140)/Math.max(y1-y0,1e-9),256*2**(k?12:9))}},
  moved(){},tap(){this.sel='';this.draw()},pick(e){const g=e.target.closest('[data-om]');if(g){this.sel=g.dataset.om;this.draw()}},
  card(){const c=this.el.querySelector('.spc'),x=this.L.find(x=>x.id===this.sel);c.hidden=!x;if(!x)return;const far=this.me?crow(this.me,x):null;c.innerHTML=`<div><b>${E(x.n)}</b><p class="m">${E([x.d,x.x?.at&&tm(x.x.at),x.x?.conf&&'Confirmation '+x.x.conf,far!==null?`${far<10?far.toFixed(1):Math.round(far)} miles from you`:''].filter(Boolean).join(', '))}</p>${x.x?.note?`<p class="m">${E(x.x.note)}</p>`:''}</div>`},
  svg(xy,W,H){this.at=this.L.map(x=>[x.id,...xy(x)]);const m=this.me,out=(a,b)=>a<-30||b<-30||a>W+30||b>H+30;
    return this.L.map(x=>{const [a,b]=xy(x);if(out(a,b))return '';const on=x.id===this.sel,r=x.big?11:8;return `<g class="spn" data-om="${E(x.id)}" tabindex="0" role="button" aria-label="${E(x.n)}"><circle cx="${a}" cy="${b}" r="17" fill="transparent"/><circle cx="${a}" cy="${b}" r="${on?r+3:r}" fill="${x.big?'#355a40':KIND[x.c][2]}" stroke="${on?'#ffd97d':'#fffdf6'}" stroke-width="${on?4:2.5}"/>${x.big?`<text x="${a}" y="${b+4.5}" text-anchor="middle" fill="#fff" font-size="13">★</text>`:''}${this.v.k>256*2**(x.big?5:11)?`<text x="${a+r+5}" y="${b+4.5}" class="pet">${E(x.n)}</text>`:''}</g>`}).join('')+(m?(([a,b])=>`<g pointer-events="none"><circle cx="${a}" cy="${b}" r="${Math.min(90,Math.max(14,m.acc/40075017/Math.cos(rad(m.lat))*this.v.k))}" fill="#2f6fd033"/><circle cx="${a}" cy="${b}" r="8" fill="#2f6fd0" stroke="#fff" stroke-width="3"/></g>`)(xy(m)):'')},
  here(){if(!navigator.geolocation){toast('This device can\'t share its location.');return}const go=()=>{if(this.me){const c=wx(this.me);this.v.x=c[0];this.v.y=c[1];this.v.k=Math.max(this.v.k,256*2**13);this.draw()}};if(this.watch!==null){go();return}
    $('om-m').textContent='Finding you';this.watch=navigator.geolocation.watchPosition(q=>{const one=!this.me;this.me={lat:q.coords.latitude,lon:q.coords.longitude,acc:q.coords.accuracy||30};$('om-m').textContent='';one?go():this.draw()},e=>{this.stop();$('om-m').textContent=e.code===1?'Location is off for this site. Turn it on in your phone\'s settings.':'Couldn\'t find you. Try again with a clear view of the sky.'},{enableHighAccuracy:true,maximumAge:15000,timeout:40000})},
  stop(){if(this.watch!==null)navigator.geolocation.clearWatch(this.watch);this.watch=null;this.me=null}
});
function offClick(D){
  if(D.pk==='stop'){if(packing)packing.stop=true;return true}if(D.pk){packSave(D.pk);return true}
  if(D.pkx){sure('Remove the offline maps?','They come off this device only, and you can save them again.',()=>packDrop(D.pkx),'Remove');return true}
  if(D.topo){OM.open(P[D.topo],D.tstop||'');return true}if(D.omz){OM.zoom(+D.omz);return true}return false;
}
const OFACT={'om-x':()=>$('omd').close(),'om-h':()=>OM.here()};
function offInit(){setTimeout(()=>packOld().catch(()=>{}),9000);$('omd').addEventListener('close',()=>{OM.stop();$('om-m').textContent=''});$('om-s').addEventListener('change',()=>{OM.sel='';OM.fit();OM.draw()})}
addEventListener('resize',()=>{if($('omd')?.open)OM.draw()});
