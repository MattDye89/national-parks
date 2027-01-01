// Everything beyond the driving planner: home page, travel log, photos, past trips, reservations and live park alerts.
// Each item is its own document, saved on this device first and then shared, so it works without a signal.
const HUB={log:{},stays:{},past:{},parks:{},pics:{},hikes:{},sights:{},papers:{},picks:{},bin:{}},COLL=Object.keys(HUB),HB={},hdirty=new Set(),hpush=new Set();
const today=()=>iso(Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/DAY)),tday=()=>toD(today()),okDate=v=>/^(19|20)\d\d-\d\d-\d\d$/.test(v)&&!isNaN(toD(v));
const longDate=d=>F(d,{weekday:'short',month:'long',day:'numeric',year:'numeric'}),dates=(a,b)=>{const y=d=>F(d,{year:'numeric'});return y(a)===y(b)?span(a,b)+', '+y(b):md(a)+', '+y(a)+' – '+md(b)+', '+y(b)};
const str=(v,n)=>String(v??'').slice(0,n),web=v=>/^https:\/\/\S+$/.test(v||'')?str(v,500):'',pk=a=>[...new Set((Array.isArray(a)?a:[]).filter(k=>PARKS[k]))].slice(0,64),coord=(v,m)=>v!==null&&v!==''&&Number.isFinite(+v)&&Math.abs(+v)<=m?+(+v).toFixed(5):null;
const KINDS=['Lodging','Campsite','Permit or tour','Ferry or boat','Rental car','Flight','Other'];
const TMAX=200000;   // letters in one entry
const tidyHub=(c,id,v)=>{
  if(!v||typeof v!=='object')return null;const o={id:key(id),at:num(v.at,0,1e15,0)};
  if(c==='bin'){const w=BINC[v.c]&&(v.c==='plans'?clean(v.v):tidyHub(v.c,v.v?.id,v.v));return w?{...o,c:v.c,when:num(v.when,0,1e15,0),by:str(v.by,40),v:w}:null}
  if(c==='log'||c==='pics'){if(!okDate(v.date)||c==='pics'&&!v.photos?.[0]?.id)return null;return {...o,date:v.date,title:str(v.title,120),text:str(v.text,TMAX),parks:pk(v.parks),place:str(v.place,120),places:withBed(spots(v.places),c==='log'&&v.bed?spots([v.bed])[0]:null),lat:coord(v.lat,90),lon:coord(v.lon,180),trip:v.trip?key(v.trip):'',...(v.geo?{geo:1}:{}),...(v.nl?{nl:1}:{}),...(v.todo?{todo:1}:{}),...(v.out?{out:str(v.out,3000)}:{}),...((b=>b?{bed:b}:{})(spots(v.bed?[v.bed]:[])[0])),...(Array.isArray(v.no)&&v.no.length?{no:v.no.slice(-60).map(x=>str(x,80))}:{}),by:str(v.by,40),photos:(Array.isArray(v.photos)?v.photos:[]).slice(0,c==='pics'?1:80).filter(p=>/^[\w-]{1,80}$/.test(p?.id)).map(p=>({id:p.id,cap:str(p.cap,200),...(coord(p.la,90)!==null&&coord(p.lo,180)!==null?{la:coord(p.la,90),lo:coord(p.lo,180)}:{}),...(p.pn?{pn:str(p.pn,120)}:{})}))}}
  if(c==='papers')return paperTidy(o,v);if(c==='picks')return pkTidy(o,v);
  if(c==='hikes')return !str(v.n,1).trim()?null:{...o,n:str(v.n,100).trim(),park:PARKS[v.park]?v.park:'',date:okDate(v.date)?v.date:'',trip:v.trip?key(v.trip):'',mi:Math.round(num(v.mi,0,500,0)*100)/100,rate:Math.round(num(v.rate,0,5,0)),url:ATOK(v.url),note:str(v.note,2000),by:str(v.by,40)};
  if(c==='sights'){const p=spots([v])[0];return p?{...o,...p,date:okDate(v.date)?v.date:'',park:PARKS[v.park]?v.park:'',note:str(v.note,4000),...(/^[\w-]{1,80}$/.test(v.pic||'')?{pic:v.pic}:{}),...(v.own?{own:1}:{}),...(v.hide?{hide:1}:{}),by:str(v.by,40)}:null}
  if(c==='stays')return {...o,kind:KINDS.includes(v.kind)?v.kind:'Other',name:str(v.name,120)||'Reservation',park:PARKS[v.park]?v.park:'',trip:v.trip?key(v.trip):'',start:okDate(v.start)?v.start:today(),end:okDate(v.end)?v.end:'',conf:str(v.conf,80),cost:num(v.cost,0,1e6,0),cancel:okDate(v.cancel)?v.cancel:'',url:web(v.url),note:str(v.note,2000),...(/^\d\d:\d\d$/.test(v.t1||'')?{t1:v.t1}:{}),...(/^\d\d:\d\d$/.test(v.t2||'')?{t2:v.t2}:{}),...(v.pa?{pa:str(v.pa,120)}:{}),...(v.pb?{pb:str(v.pb,120)}:{})};
  if(c==='past'){if(!okDate(v.start))return null;return {...o,name:str(v.name,60)||'Past trip',start:v.start,end:okDate(v.end)&&v.end>=v.start?v.end:v.start,parks:pk(v.parks),url:web(v.url),note:str(v.note,5000),...(num(v.mi,0,1e5,0)>0?{mi:Math.round(num(v.mi,0,1e5,0))}:{}),...(bookOk(v.book)?{book:v.book}:{}),...(k=>k?{pb:k}:{})(pbTidy(v.pb)),...(k=>k?{kit:k}:{})(kitClean(v.kit)),...(plain(v.books)&&Object.keys(v.books).length?{books:Object.fromEntries(Object.entries(v.books).slice(0,400).filter(([k])=>/^[\w-]{1,60}$/.test(k)).map(([k,b])=>[k,{done:!!b?.done,ref:str(b?.ref,60)}]))}:{}),...(plain(v.was)?{was:Object.fromEntries(Object.entries(v.was).filter(([d,L])=>okDate(d)&&Array.isArray(L)).slice(0,200).map(([d,L])=>[d,L.slice(0,14).map(x=>PARKS[x?.k]?{k:x.k}:(p=>p&&{...p,...(x.bed?{bed:1}:{})})(spots([x])[0])).filter(Boolean)]))}:{})}}
  return {...o,note:str(v.note,5000)};
};

/* ---------- storage on this device ---------- */
const idb=(()=>{let p;const open=()=>p??=new Promise((ok,no)=>{const r=indexedDB.open('parks27hub',1);r.onupgradeneeded=()=>{r.result.createObjectStore('docs');r.result.createObjectStore('img')};r.onsuccess=()=>{const d=r.result;d.onclose=()=>p=null;d.onversionchange=()=>{d.close();p=null};ok(d)};r.onerror=()=>{p=null;no(r.error)}});
  const go=(s,m,f)=>open().then(d=>new Promise((ok,no)=>{const t=d.transaction(s,m),q=f(t.objectStore(s));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error||q?.error||Error('storage'))}));
  // iPhones can drop this connection while the app is in the background, so a failure opens a new one and tries once more.
  const run=(s,m,f)=>go(s,m,f).catch(e=>{if(e?.name==='QuotaExceededError')throw e;p=null;return go(s,m,f)});
  return {get:(s,k)=>run(s,'readonly',o=>o.get(k)),put:(s,k,v)=>run(s,'readwrite',o=>o.put(v,k)),del:(s,k)=>run(s,'readwrite',o=>o.delete(k)),keys:s=>run(s,'readonly',o=>o.getAllKeys()),
    // [[store, key, value or undefined to delete]], saved together. Much quicker than one at a time on a phone.
    many:L=>{const f=()=>open().then(d=>new Promise((ok,no)=>{const t=d.transaction(['docs','img'],'readwrite');for(const [s,k,v] of L)v===undefined?t.objectStore(s).delete(k):t.objectStore(s).put(v,k);t.oncomplete=()=>ok();t.onerror=t.onabort=()=>no(t.error||Error('storage'))}));return L.length?f().catch(e=>{if(e?.name==='QuotaExceededError')throw e;p=null;return f()}):Promise.resolve()}}})();
const pool=async(L,n,f)=>{let i=0;await Promise.all(Array.from({length:Math.min(n,L.length)},async()=>{while(i<L.length){const k=i++;await f(L[k],k)}}))};
let nostore=false;const keepDoc=k=>{const [c,id]=k.split('/'),v=HUB[c][id];return (v||hdirty.has(k)?idb.put('docs',k,{v:v||null,b:HB[k]||null,d:hdirty.has(k)}):idb.del('docs',k)).catch(()=>{if(!nostore&&!live){nostore=true;toast('This browser blocks storage, so entries last only until you close the page.')}})};
async function hubLoad(){
  try{for(const k of await idb.keys('docs')){const r=await idb.get('docs',k),[c,id]=k.split('/');if(!HUB[c]||!r)continue;const v=r.v&&tidyHub(c,id,r.v);if(v&&!HUB[c][id])HUB[c][id]=v;if(r.b)HB[k]=r.b;if(r.d)hdirty.add(k)}
  }catch{}
  render();if(live)hubPush();else if(!CLOUD&&!HOSTED)binSweep();
}
// Several changes with one redraw and one share
function hubMany(L){const ks=[];for(const [c,id,v] of L){const k=c+'/'+id;if(v){v.at=Date.now();HUB[c][id]=tidyHub(c,id,v)}else delete HUB[c][id];hdirty.add(k);ks.push(k)}
  const p=idb.many(ks.map(k=>{const [c,id]=k.split('/');return ['docs',k,HUB[c][id]||HB[k]?{v:HUB[c][id]||null,b:HB[k]||null,d:true}:undefined]})).catch(()=>Promise.all(ks.map(keepDoc)));
  render();clearTimeout(hubSet.t);if(live){sync('Saving');hubSet.t=setTimeout(hubPush,300)}else sync(CLOUD&&!user?'Saved here. Sign in to share':'Saved in this browser');return p}
function hubSet(c,id,v){const k=c+'/'+id;if(v){v.at=Date.now();HUB[c][id]=tidyHub(c,id,v)}else delete HUB[c][id];hdirty.add(k);const p=keepDoc(k);render();clearTimeout(hubSet.t);if(live){sync('Saving');hubSet.t=setTimeout(hubPush,400)}else sync(CLOUD&&!user?'Saved here. Sign in to share':'Saved in this browser');return p}

/* ---------- sharing ---------- */
let hbusy=false;const soon=(p,ms)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(Error('offline')),ms))]);
let dbusy=false;
// The shared copy can still send a list from just before our own change, more so when many change at once.
// That older version is passed over until the list catches up, or a deleted photo would come back for a moment.
const pushed=new Map(),lastSnap={};
function oldNews(c,k,v){
  const q=pushed.get(k);if(!q)return false;const now=v?!!q.v&&same(v,q.v):!q.v,left=15000-(Date.now()-q.t);
  if(now||left<=0||!q.was.some(x=>v?!!x&&same(x,v):!x)){pushed.delete(k);return false}
  clearTimeout(oldNews[c]);oldNews[c]=setTimeout(()=>{if(live&&lastSnap[c])hubTake(c,lastSnap[c])},left+200);return true;
}
async function pushDocs(){
  if(dbusy)return false;dbusy=true;let bad=false,ch=false;
  await pool([...hdirty],6,async k=>{if(pushDocs.stop)return;const [c,id]=k.split('/'),mine=HUB[c][id]?cl(HUB[c][id]):null,b=HB[k];let was=[b||null];hdirty.delete(k);hpush.add(k);
    try{let out=mine;
      if(db.update)out=await soon(db.update(k,raw=>{const t=raw&&tidyHub(c,id,raw);was=[b||null,t||null];if(!mine)return null;if(!t||b&&same(t,b))return mine;return tidyHub(c,id,joinHub(c,b,mine,t))||mine}),15000);
      else if(mine)await db.doc(k).set(mine);else await db.doc(k).delete();
      const now=HUB[c][id];if(out){HB[k]=cl(out);if(now&&!same(now,out)){HUB[c][id]=same(now,mine)?cl(out):tidyHub(c,id,joinHub(c,mine,now,out));ch=true}}else delete HB[k];pushed.set(k,{v:out||null,was,t:Date.now()})}
    catch(e){bad=true;hdirty.add(k);if(e?.code==='permission-denied'&&!pushDocs.stop){pushDocs.stop=true;toast('That could not be shared. Check that your Firestore rules cover the whole database.')}}
    hpush.delete(k);keepDoc(k)});
  pushDocs.stop=false;dbusy=false;if(ch&&!dg)render();return bad;
}
async function pushImgs(L,n){
  let bad=false,stop=false;await pool(L,n,async k=>{if(stop||!live)return;let r;try{r=await idb.get('img',k)}catch{bad=stop=true;return}if(!r){await unmark(k);return}
    try{await soon(db.put?db.put(k,{d:r.d}):db.doc(k).set({d:r.d}),60000);UP.delete(k);await idb.many([['img',k,{d:r.d,up:true}],['docs','up/'+k,undefined]])}catch(e){bad=true;if(!/invalid-argument|resource-exhausted/.test(e?.code||''))stop=true}
    pendUI();if(hdirty.size&&!dbusy)await pushDocs()});return bad;
}
async function hubPush(){
  if(!live||!db)return;if(hbusy){hubPush.again=true;return}hbusy=true;let bad=false;
  if(UP.size&&!navigator.onLine)bad=true;else{const n=upN();if(n){upNow={n};lock(true);pendUI()}
    if(n)bad=await pushImgs([...UP].filter(k=>k[0]==='t'),6);
    bad=await pushDocs()||bad;
    if(n&&!bad){sync('Sharing photos');bad=await pushImgs([...UP].filter(k=>k[0]==='p'),3);if(!bad)bad=await pushImgs([...UP].filter(k=>k[0]==='f'),2)}
    if(n){upNow=null;lock(false);pendUI()}}
  if(!navigator.onLine&&hdirty.size)bad=true;hbusy=false;if(!dirty.size)sync(bad?'Saved here. Will share when connected':'All changes saved');
  clearTimeout(hubPush.t);if(bad)hubPush.t=setTimeout(hubPush,10000);else if(hubPush.again||UP.size||hdirty.size){hubPush.again=false;hubPush.t=setTimeout(hubPush,50)}
}
// When both of you changed the same thing, words, photos, places and parks from both sides are kept.
const joinHub=(c,b,m,t)=>{const o=merge(b,m,t),f=(k,g)=>{if(m[k]!==undefined||t[k]!==undefined)o[k]=g(b?.[k],m[k],t[k])};if(c==='bin'||!plain(m)||!plain(t))return o;
  for(const k of ['text','note'])f(k,mergeText);f('photos',(b,m,t)=>mergeList(b,m,t,x=>x.id));f('places',(b,m,t)=>mergeList(b,m,t,x=>x.n));f('parks',(b,m,t)=>mergeList(b,m,t,x=>x));if(c==='papers')f('to',(b,m,t)=>mergeList(b,m,t,x=>x));if(m.no||t.no)o.no=[...new Set([...(t.no||[]),...(m.no||[])])];return o};
// A form can sit open while the other person saves. b is what the form opened with, v is what's in it now.
const rebase=(c,b,v)=>{const t=HUB[c][v.id];if(!t||!b)return v;b=tidyHub(c,v.id,b);return same({...t,at:0},{...b,at:0})?v:joinHub(c,b,tidyHub(c,v.id,v),t)};
function hubListen(){later=false;pushed.clear();for(const c of COLL)delete lastSnap[c];car.bad.clear();setTimeout(()=>{document.querySelectorAll('.ph.none').forEach(x=>x.classList.remove('none'));hydrate();carLoad()},50);for(const c of COLL)offs.push(db.collection(c).onSnapshot(s=>hubTake(c,s),()=>{}))}
function hubTake(c,s){
  if(s.metadata?.fromCache&&CLOUD)return;lastSnap[c]=s;const seen=new Set();let ch=false;
  for(const d of s.docs){const k=c+'/'+d.id,v=tidyHub(c,d.id,d.data());seen.add(k);if(!v||oldNews(c,k,v))continue;const b=HB[k],mine=HUB[c][d.id];
    if(hdirty.has(k)||hpush.has(k)){if(mine){const n=tidyHub(c,d.id,joinHub(c,b,mine,v));if(!same(n,mine)){HUB[c][d.id]=n;ch=true}}}else if(!same(mine,v)){HUB[c][d.id]=v;ch=true}
    HB[k]=v;keepDoc(k)}
  for(const k of Object.keys(HB))if(k.startsWith(c+'/')&&!seen.has(k)&&!hdirty.has(k)&&!hpush.has(k)&&!oldNews(c,k,null)){const id=k.split('/')[1],old=HUB[c][id];delete HB[k];delete HUB[c][id];if(c==='bin')for(const p of old?.v.photos||[])if(!picUsed(p.id)&&!UP.has('photos/'+p.id)&&!UP.has('thumbs/'+p.id))dropImg(p.id,true);if(old?.c==='papers'&&!paperUsed(old.v.id))paperDrop(old.v,true);keepDoc(k);ch=true}
  if(ch&&!dg)render();if(c==='bin')binSweep();if(c==='papers')paperSoon();if(hdirty.size||UP.size)hubPush();
}

/* ---------- photos ---------- */
const JPG=/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/,imgMem=new Map();let assets=null;
const asset=id=>id.startsWith('a_'),dropImg=(id,local)=>{for(const s of ['thumbs/','photos/']){imgMem.delete(s+id);idb.del('img',s+id).catch(()=>{});idb.del('docs','hold/'+s+id).catch(()=>{});if(UP.has(s+id))unmark(s+id);if(!local&&live&&!asset(id))(db.update?db.update(s+id,()=>null):db.doc(s+id).delete()).catch(()=>{})}if(!local&&asset(id))assets?.delete(id.slice(2)).catch(()=>{})};
async function imgGet(k){
  const id=k.split('/')[1];if(asset(id))return '/_blob/'+encodeURIComponent(id.slice(2));if(imgMem.has(k))return imgMem.get(k);let d;try{d=(await idb.get('img',k))?.d}catch{}
  if(!d&&live){try{const s=await db.doc(k).get();if(s.exists){d=s.data().d;if(JPG.test(d))idb.put('img',k,{d,up:true}).catch(()=>{})}}catch{}}
  if(!JPG.test(d||''))return null;if(k.startsWith('thumbs/'))imgMem.set(k,d);return d;
}
// A picture asked for before sharing has connected is asked for again once it has
let later=false;const noCloud=()=>!navigator.onLine||!!fb&&!user;
async function pull(el){
  const s=await imgGet(el.dataset.img),inCar=el.closest('#cars');
  if(s){el.src=s;el.closest('.cs')?.classList.remove('wait');const f=el.dataset.full;if(f){delete el.dataset.full;const b=await imgGet(f);if(b&&el.isConnected)el.src=b}return}
  if(CLOUD&&!live&&!noCloud()){later=true;return}
  if(inCar){car.bad.add(el.dataset.img.split('/')[1]);clearTimeout(car.t);car.t=setTimeout(carousel,120)}else el.closest('.ph')?.classList.add('none');
}
const lazy=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){lazy.unobserve(e.target);pull(e.target)}}),{rootMargin:'200px'});
// A picture already in memory goes straight in, so redrawing a page doesn't blank it first
const hydrate=()=>document.querySelectorAll('img[data-img]:not([src])').forEach(i=>{if(i.closest('#cars'))return;const s=!i.dataset.full&&imgMem.get(i.dataset.img);if(s)i.src=s;else lazy.observe(i)});
const thumb=(e,i)=>`<button class="ph" data-photo="${e.id}:${i}" aria-label="Open photo${e.photos[i].cap?': '+E(e.photos[i].cap):' '+(i+1)}"><img data-img="thumbs/${e.photos[i].id}" alt="${E(e.photos[i].cap)}"></button>`;
// Reads the date and place a camera stored in a JPEG, when it kept them.
async function exif(file){
  try{let v=new DataView(await file.slice(0,262144).arrayBuffer()),t=-1;
    if(v.getUint16(0)===0xFFD8){let p=2;while(p<v.byteLength-10){const m=v.getUint16(p),n=v.getUint16(p+2);if(m===0xFFE1&&v.getUint32(p+4)===0x45786966){t=p+10;break}if((m&0xFF00)!==0xFF00)break;p+=2+n}}
    else{const b=new Uint8Array(await file.slice(0,3e7).arrayBuffer());for(let i=0;i<b.length-12;i++)if(b[i]===0x45&&b[i+1]===0x78&&b[i+2]===0x69&&b[i+3]===0x66&&!b[i+4]&&!b[i+5]&&(b[i+6]===0x4D&&b[i+7]===0x4D||b[i+6]===0x49&&b[i+7]===0x49)){t=i+6;v=new DataView(b.buffer);break}}
    const size=()=>{try{const d=new DataView(v.buffer);if(d.getUint16(0)!==0xFFD8)return {};let p=2;while(p<d.byteLength-10){if(d.getUint8(p)!==0xFF){p++;continue}const m=d.getUint8(p+1);if(m===0xFF){p++;continue}if(m>=0xC0&&m<=0xCF&&m!==0xC4&&m!==0xC8&&m!==0xCC)return {h:d.getUint16(p+5),w:d.getUint16(p+7)};if(m===0xD8||m>=0xD0&&m<=0xD7){p+=2;continue}if(m===0xDA)break;p+=2+d.getUint16(p+2)}}catch{}return {}},px=size();if(t<0)return px;const L=v.getUint16(t)===0x4949,u16=o=>v.getUint16(t+o,L),u32=o=>v.getUint32(t+o,L);
    const dir=o=>{const r={};for(let i=0,c=u16(o);i<c;i++){const q=o+2+i*12;r[u16(q)]={n:u32(q+4),v:q+8}}return r},a=dir(u32(4)),out={...px},text=x=>{let s='';const o=x.n>4?u32(x.v):x.v;for(let i=0;i<x.n-1;i++)s+=String.fromCharCode(v.getUint8(t+o+i));return s};
    try{if(a[0x8769]){const x=dir(u32(a[0x8769].v))[0x9003];const s=x&&text(x).slice(0,10).replace(/:/g,'-');if(okDate(s))out.date=s}}catch{}
    try{if(a[0x8825]){const g=dir(u32(a[0x8825].v)),deg=x=>{const o=u32(x.v),r=i=>u32(o+i*8)/(u32(o+i*8+4)||1);return r(0)+r(1)/60+r(2)/3600};if(g[2]&&g[4]){const la=deg(g[2])*(text(g[1])[0]==='S'?-1:1),lo=deg(g[4])*(text(g[3])[0]==='W'?-1:1);if((la||lo)&&Math.abs(la)<=90&&Math.abs(lo)<=180)Object.assign(out,{lat:la,lon:lo})}}}catch{}
    return out}catch{return {}}
}
// Two helpers shrink photos in the background, so the screen never freezes. Each photo is opened once, and both sizes come from that.
// The largest version that fits in one saved record (1 MB) wins.
const SIZES=[[2560,.84],[2560,.76],[2300,.76],[2048,.76],[2048,.68],[1800,.66],[1500,.62],[1100,.6]],WMAX=745000,SMALL=[560,.72];
const WSRC=`self.onmessage=async e=>{const {n,f,S,M,T}=e.data;try{const b=await createImageBitmap(f),R=new FileReaderSync(),mk=(s,w,h,max)=>{const k=Math.min(1,max/Math.max(w,h)),c=new OffscreenCanvas(Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k))),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(s,0,0,c.width,c.height);return c};
let c=mk(b,b.width,b.height,S[0][0]),o;b.close();for(const [m,q] of S){const d=m===S[0][0]?c:mk(c,c.width,c.height,m);o=await d.convertToBlob({type:'image/jpeg',quality:q});if(o.type!=='image/jpeg')throw Error('type');if(o.size<M)break}
const t=await mk(c,c.width,c.height,T[0]).convertToBlob({type:'image/jpeg',quality:T[1]});postMessage({n,full:R.readAsDataURL(o),small:R.readAsDataURL(t)})}catch(x){postMessage({n,err:String(x)})}}`;
let wks=null,wnum=0;const wwait=new Map(),wbad=new Set();
function wkAsk(f){
  if(wks===null){wks=[];if(typeof Worker!=='undefined'&&typeof OffscreenCanvas!=='undefined'&&typeof createImageBitmap!=='undefined')try{const u=URL.createObjectURL(new Blob([WSRC],{type:'text/javascript'}));for(let i=0;i<2;i++){const w=new Worker(u);w.onmessage=e=>{const p=wwait.get(e.data.n);wwait.delete(e.data.n);if(p){clearTimeout(p.t);e.data.err?p.no(Error(e.data.err)):p.ok(e.data)}};w.onerror=()=>{wks=[];for(const p of wwait.values())p.no(Error('worker'));wwait.clear()};wks.push(w)}}catch{wks=[]}}
  if(!wks.length||wbad.has(f.type))return Promise.reject(Error('none'));const n=++wnum;return new Promise((ok,no)=>{wwait.set(n,{ok,no,t:setTimeout(()=>{wwait.delete(n);no(Error('slow'))},30000)});wks[n%wks.length].postMessage({n,f,S:SIZES,M:WMAX,T:SMALL})});
}
let slowLane=Promise.resolve();   // phones run out of memory if several photos open at once here, so these go one by one
const shrink=file=>wkAsk(file).catch(e=>{if(!/none|slow|worker/.test(e.message))wbad.add(file.type);const p=slowLane.then(()=>shrink1(file));slowLane=p.catch(()=>{});return p});
async function shrink1(file){
  const im=new Image(),u=URL.createObjectURL(file);im.src=u;try{await im.decode()}finally{setTimeout(()=>URL.revokeObjectURL(u),2000)}
  const mk=(s,w,h,max)=>{const k=Math.min(1,max/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(s,0,0,c.width,c.height);return c};
  const c=mk(im,im.naturalWidth,im.naturalHeight,SIZES[0][0]);let full;for(const [m,q] of SIZES){full=(m===SIZES[0][0]?c:mk(c,c.width,c.height,m)).toDataURL('image/jpeg',q);if(full.length<WMAX*1.37)break}return {full,small:mk(c,c.width,c.height,SMALL[0]).toDataURL('image/jpeg',SMALL[1])};
}
// Shrinks a photo and holds it on this device until the form is saved
async function stash(f){const {full,small}=await shrink(f),id='p'+uid()+uid();
  if(HOSTED){const b=await (await fetch(full)).blob();return 'a_'+(await assets.upload(b)).id}
  try{await idb.many([['docs','hold/thumbs/'+id,{t:1}],['docs','hold/photos/'+id,{t:1}],['img','thumbs/'+id,{d:small,up:'hold'}],['img','photos/'+id,{d:full,up:'hold'}]])}catch{dropImg(id,true);throw Error('store')}imgMem.set('thumbs/'+id,small);return id}
const keepImgs=async L=>{const K=L.filter(id=>!asset(id)).flatMap(id=>['thumbs/'+id,'photos/'+id]);K.forEach(k=>UP.add(k));await idb.many(K.flatMap(k=>[['docs','up/'+k,{t:Date.now()}],['docs','hold/'+k,undefined]])).catch(()=>{});pendUI();if(STAND)keepData(true)};

/* ---------- what a park has ---------- */
const entries=()=>Object.values(HUB.log).sort((a,b)=>b.date.localeCompare(a.date)||b.at-a.at),tripName=id=>P[id]&&!P[id].gone?P[id].name:HUB.past[id]?.name||'';
const goodMonths=(s,c='3')=>{const m=[...s].map((x,i)=>x===c?i:-1).filter(i=>i>=0);if(!m.length)return c==='3'?goodMonths(s,'2'):'';if(m.length===12)return 'All year';const h=new Set(m),out=[],nm=i=>F(toD('2027-'+String(i%12+1).padStart(2,'0')+'-01'),{month:'short'});for(const i of m)if(!h.has((i+11)%12)){let e=i;while(h.has((e+1)%12))e++;out.push(e===i?nm(i):nm(i)+' to '+nm(e))}return out.join(', ')};
const planSpan=p=>{const c=p.trips.filter(t=>t.stops.length).map(calc);const h=p.trips[0];if(!c.length&&h.h)return [toD(h.start),toD(h.fin||h.start)];return c.length?[Math.min(...c.map(x=>x.start)),Math.max(...c.map(x=>x.end),...p.trips.map(t=>t.h&&t.fin?toD(t.fin):0))]:[lead(p),lead(p)]};
function evidence(){EV.clear();const d=today();for(const e of Object.values(HUB.log))if(e.date<=d)e.parks.forEach(k=>EV.add(k));for(const h of Object.values(HUB.hikes))if(h.park&&h.date&&h.date<=d)EV.add(h.park);for(const t of Object.values(HUB.past))if(t.start<=d)t.parks.forEach(k=>EV.add(k));for(const p of plans())if(p.status==='done')p.trips.forEach(t=>t.stops.forEach(s=>PARKS[s.id]&&EV.add(s.id)))}
function visits(id){
  const v=[];for(const t of Object.values(HUB.past))if(t.parks.includes(id))v.push({d:toD(t.start),txt:dates(toD(t.start),toD(t.end)),n:t.name});
  for(const p of plans())if(p.status==='done')p.trips.forEach(t=>calc(t).rows.forEach(r=>{if(r.s.id===id)v.push({d:r.a,txt:dates(r.a,r.b),n:p.name})}));return v.sort((a,b)=>b.d-a.d);
}
let pall=null;

/* ---------- live alerts from the National Park Service ---------- */
const NA='parks27alerts',code=id=>id==='kica'||id==='sequ'?'seki':id;let AL={at:0,by:{}},alBusy=false,alErr='';
try{const a=JSON.parse(localStorage.getItem(NA)||'null');if(a?.by)AL=a}catch{}
const npsGet=async q=>{const r=await fetch('https://developer.nps.gov/api/v1/'+q+'&api_key='+encodeURIComponent(SET.nps));if(!r.ok)throw Error(r.status);return r.json()};
async function alerts(force){
  facts();
  if(HOSTED||!SET.nps||alBusy||!force&&(Date.now()-AL.at<36e5||Date.now()-(alerts.tried||0)<3e5))return;alBusy=true;alErr='';alerts.tried=Date.now();
  try{const by={},codes=[...new Set(Object.keys(PARKS).map(code))].join(',');let start=0,total=1;
    while(start<total&&start<3000){const j=await npsGet(`alerts?parkCode=${codes}&limit=200&start=${start}`);total=+j.total||0;if(!j.data?.length)break;for(const a of j.data)(by[a.parkCode]??=[]).push({t:str(a.title,200),d:str(a.description,900),c:str(a.category,40),u:web(a.url)});start+=j.data.length}
    AL={at:Date.now(),by};try{localStorage.setItem(NA,JSON.stringify(AL))}catch{}}
  catch(e){alErr=/40[13]/.test(e.message)?'The Park Service did not accept the key. Check it in Settings.':/429/.test(e.message)?'Too many requests for now. Try again in an hour.':'Could not reach the Park Service. '+(AL.at?'Showing the last alerts saved here.':'')}
  alBusy=false;render();
}
// Hours and fees for every park, read from the Park Service once a day when the app is open, and kept for days with no signal
const FK0='parks27facts';let FC={at:0,by:{}},fcBusy=false;try{const a=JSON.parse(localStorage.getItem(FK0)||'null');if(a?.by)FC=a}catch{}
const WD=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'],hrTxt=v=>/^all day$/i.test(v)?'open all day':/^closed$/i.test(v)?'closed':String(v||'').replace(/(\d)(AM|PM)/g,(_,a,b)=>a+(b==='AM'?' a.m.':' p.m.')).replace(/ - /,' to ');
const opHours=H=>(H||[]).slice(0,5).map(h=>({n:str(h.name,90),s:WD.map(d=>str(h.standardHours?.[d],40)),x:(h.exceptions||[]).filter(x=>okDate(x.startDate)&&okDate(x.endDate)&&x.endDate>=iso(tday())).slice(0,8).map(x=>({n:str(x.name,90),a:x.startDate,b:x.endDate,h:WD.map(d=>str(x.exceptionHours?.[d],40))}))}));
async function facts(force){
  if(HOSTED||!SET.nps||fcBusy||!navigator.onLine||!force&&(iso(tday())===FC.day||Date.now()-(facts.tried||0)<3e5))return;fcBusy=true;facts.tried=Date.now();
  try{const by={},C=[...new Set(Object.keys(PARKS).map(code))];
    for(let i=0;i<C.length;i+=22){const j=await npsGet(`parks?parkCode=${C.slice(i,i+22).join(',')}&limit=50`);for(const p of j.data||[])if(p.parkCode)by[p.parkCode]={fees:(p.entranceFees||[]).slice(0,6).map(x=>[str(x.title,120),str(x.cost,12)]),hrs:opHours(p.operatingHours)}}
    if(Object.keys(by).length){FC={at:Date.now(),day:iso(tday()),by:{...FC.by,...by}};try{localStorage.setItem(FK0,JSON.stringify(FC))}catch{}}}catch{}
  fcBusy=false;if(view==='plan'&&!openDlg()&&!typed0(document.activeElement))render();else parkDraw();
}
const wday=d=>new Date(d*DAY).getUTCDay(),hoursOn=(f,d)=>f.hrs.map(h=>{const x=h.x.find(x=>toD(x.a)<=d&&d<=toD(x.b)),v=x?x.h[wday(d)]||(/clos/i.test(x.n)?'Closed':''):h.s[wday(d)];return [h.n,v?hrTxt(v)+(x?` (${x.n})`:''):'']}).filter(x=>x[1]);
const soonHours=f=>f.hrs.flatMap(h=>h.x.filter(x=>toD(x.a)>tday()&&toD(x.a)<tday()+45).map(x=>({d:toD(x.a),t:`${x.a===x.b?md(toD(x.a)):md(toD(x.a))+' to '+md(toD(x.b))}: ${x.n}, ${h.n} ${[...new Set(x.h.filter(Boolean).map(hrTxt))].slice(0,2).join(' or ')||'hours change'}`}))).sort((a,b)=>a.d-b.d).slice(0,4).map(x=>x.t);
const factsSay=()=>HOSTED||!SET.nps?'':FC.at?`Hours and fees came from the National Park Service ${ago(FC.at)}, and refresh every day you open the app. `:'';
setInterval(()=>{if(document.visibilityState==='visible'&&!openDlg()&&!typed0(document.activeElement))alerts()},18e5);   // for a screen left open all day
const rank=c=>/danger/i.test(c)?0:/clos/i.test(c)?1:/caution/i.test(c)?2:3,parkAlerts=id=>[...(AL.by[code(id)]||[])].sort((a,b)=>rank(a.c)-rank(b.c)),ago=t=>{const m=Math.round((Date.now()-t)/6e4);return m<2?'just now':m<90?m+' minutes ago':m<2880?Math.round(m/60)+' hours ago':Math.round(m/1440)+' days ago'};
const alertRow=(a,id)=>`<li><span class="tg ${rank(a.c)<2?'x':rank(a.c)===2?'w':''}">${E(a.c||'Notice')}</span> ${id?`<button class="lk" data-info="${id}">${E(PARKS[id].n)}</button>: `:''}<b>${E(a.t)}</b>${id?'':`<p>${E(a.d)}</p>`}${a.u&&!id?`<a href="${E(a.u)}" target="_blank" rel="noopener">More from the park</a>`:''}</li>`;
const npsOff=()=>HOSTED?'Live alerts work on your own site. Claude blocks outside data here.':SET.nps?'':CLOUD&&!user?'Sign in to see live alerts. The Park Service key you two share comes with your account.':'<a href="#settings" data-stab="parks">Add a free Park Service key in Settings</a> to see live alerts.';
function alertsFor(id){facts();
  if(HOSTED)return '';if(!SET.nps)return `<div class="w"><h3>Current alerts</h3><p class="m">${npsOff()}</p></div>`;
  const L=parkAlerts(id),f=FC.by[code(id)],fees=f?.fees||[],H=f?hoursOn(f,tday()):[],X=f?soonHours(f):[];
  return `<div class="w"><h3>Current alerts</h3>${L.length?`<ul class="al">${L.slice(0,3).map(a=>alertRow(a)).join('')}</ul>${L.length>3?`<details><summary>${L.length-3} more</summary><ul class="al">${L.slice(3).map(a=>alertRow(a)).join('')}</ul></details>`:''}`:`<p>${AL.at?'None posted.':'Checking.'}</p>`}<p class="m">${alErr?E(alErr):AL.at?'From the National Park Service, checked '+ago(AL.at)+'.':''}</p>${H.length?`<h3 style="margin-top:14px">Hours today</h3><ul>${H.map(x=>`<li>${E(x[0])}: ${E(x[1])}</li>`).join('')}</ul>`:''}${X.length?`<h3 style="margin-top:14px">Changed hours coming up</h3><ul>${X.map(x=>`<li>${E(x)}</li>`).join('')}</ul>`:''}${fees.length?`<h3 style="margin-top:14px">Current entrance fees</h3><ul>${fees.map(x=>`<li>${E(x[0])}: $${E(x[1])}</li>`).join('')}</ul>`:''}</div>`;
}

/* ---------- home ---------- */
// Committed trips whose last day has passed. They count once you say you went.
const ended=()=>plans().filter(p=>p.status==='next'&&p.trips.some(t=>t.stops.length)&&planSpan(p)[1]<tday());
// The next planned outing: the earliest leg of a committed trip that hasn't ended.
function nextUp(){let b=null;for(const p of plans())if(p.status==='next')p.trips.forEach((t,i)=>{if(!t.stops.length)return;const c=calc(t);if(c.end>=tday()&&(!b||c.start<b.c.start))b={p,t,i,c}});return b}
function comingUp(){
  const d=tday(),o=[];for(const p of plans())if(p.status==='next')for(const t of p.trips)for(const r of calc(t).rows)if(r.b>=d)for(const x of permits(r,p))if(x.ok&&x.p.need&&!x.b.done&&x.o.d!==null)o.push({d:Math.max(d,x.o.d),k:'p'+x.k,w:x.o.now?'Book now':'Opens '+md(x.o.d),n:x.p.n,s:`${r.s.n}, ${span(r.a,r.b)}`,u:x.p.url,go:x.p.go,hot:x.o.now});
  for(const s of Object.values(HUB.stays)){if(s.cancel&&toD(s.cancel)>=d)o.push({d:toD(s.cancel),k:'c'+s.id,w:'Cancel by '+md(toD(s.cancel)),n:s.name,s:'Last day to cancel',hot:toD(s.cancel)-d<8,stay:s.id});if(toD(s.start)>=d)o.push({d:toD(s.start),k:'s'+s.id,w:md(toD(s.start)),n:s.name,s:s.kind+(s.conf?', '+s.conf:''),stay:s.id})}
  return o.sort((a,b)=>a.d-b.d);
}
const VH=730,mproj=p=>{const f=farAt(p);return f?FARP[f](p):proj(p)},onMap=p=>!!farAt(p)||p.lat>24&&p.lat<50&&p.lon>-126&&p.lon<-66;
const MV={};   // what part of each map is showing
// Dots that would sit on top of each other are nudged apart so each can be pressed
const spread=(p,gap)=>{for(let n=0;n<40;n++){let hit=false;for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++){const a=p[i],b=p[j],dx=b[0]-a[0]||.01,dy=b[1]-a[1],d=Math.hypot(dx,dy);if(d<gap){const m=(gap-d)/2/d;a[0]-=dx*m;a[1]-=dy*m;b[0]+=dx*m;b[1]+=dy*m;hit=true}}if(!hit)break}};
const mclamp=v=>{v[2]=Math.min(975,Math.max(70,v[2]));v[3]=v[2]*VH/975;v[0]=Math.min(975-v[2],Math.max(0,v[0]));v[1]=Math.min(VH-v[3],Math.max(0,v[1]));return v};
const mdraw=id=>{const el=$(id);if(el._m)usMap(el,...el._m)};
// f under 1 zooms in, over 1 zooms out, 0 shows everything. x and y stay put on screen, from 0 to 1.
const mzoom=(id,f,x=.5,y=.5)=>{const v=MV[id];if(!v)return;hidePop();if(!f)MV[id]=[0,0,975,VH];else{const w=Math.min(975,Math.max(70,v[2]*f)),h=w*VH/975;MV[id]=mclamp([v[0]+(v[2]-w)*x,v[1]+(v[3]-h)*y,w,h])}mdraw(id)};
function mapInit(id){
  const el=$(id),P=new Map();let g=null;if(el._on)return;el._on=true;const pos=e=>{const r=el.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]},pair=()=>{const [a,b]=[...P.values()];return {d:Math.hypot(a[0]-b[0],a[1]-b[1])||.01,c:[(a[0]+b[0])/2,(a[1]+b[1])/2]}};
  const begin=()=>{const v=[...MV[id]];g=P.size===2?{v,...pair()}:P.size===1?{v,c:[...P.values()][0]}:null};
  el.addEventListener('pointerdown',e=>{if(e.button||P.size>1)return;P.set(e.pointerId,pos(e));const on=g?.on;begin();if(g)g.on=on});
  addEventListener('pointermove',e=>{if(!P.has(e.pointerId)||!g)return;P.set(e.pointerId,pos(e));const two=P.size===2,q=two?pair():{c:[...P.values()][0]},v=g.v;
    if(!g.on){if(!two&&(v[2]>=970||Math.hypot((q.c[0]-g.c[0])*el.clientWidth,(q.c[1]-g.c[1])*el.clientHeight)<6))return;g.on=true;hidePop()}
    const w=Math.min(975,Math.max(70,two?v[2]*g.d/q.d:v[2])),h=w*VH/975;MV[id]=mclamp([v[0]+v[2]*g.c[0]-w*q.c[0],v[1]+v[3]*g.c[1]-h*q.c[1],w,h]);el.setAttribute('viewBox',MV[id].join(' '))});
  const end=e=>{if(!P.delete(e.pointerId))return;const on=g?.on;if(on){supp=true;setTimeout(()=>supp=false,80);if(!P.size)mdraw(id)}begin();if(g)g.on=on};addEventListener('pointerup',end);addEventListener('pointercancel',end);
  el.addEventListener('wheel',e=>{e.preventDefault();mzoom(id,Math.exp(Math.max(-40,Math.min(40,e.deltaY))*.012),...pos(e))},{passive:false});
  el.addEventListener('dblclick',e=>{if(!e.target.closest('[data-info],[data-day]'))mzoom(id,.5,...pos(e))});
}
function usMap(el,marks,tag){
  if(el._g&&(el._m=[marks,tag],gBig(el,marks,tag)))return;
  const W=el.clientWidth||600,v=MV[el.id]??=[0,0,975,VH],u=v[2]/W,g=marks.map(m=>({...m,a:mproj(m)}));el._m=[marks,tag];el.setAttribute('viewBox',v.join(' '));el.style.touchAction=v[2]<970?'none':'pan-y';el.classList.toggle('zoomed',v[2]<970);
  spread(g.filter(m=>!m.sm).map(m=>m.a),(el._gap||(W<600?9:15))*u);g.sort((a,b)=>!!b.sm-!!a.sm);const box=[],lab=[];const near=m=>m.a[0]>v[0]&&m.a[0]<v[0]+v[2]&&m.a[1]>v[1]&&m.a[1]<v[1]+v[3];for(const m of g){const r=m.r*u;box.push([m.a[0]-r,m.a[1]-r,m.a[0]+r,m.a[1]+r]);if(m.lab!==undefined&&near(m)&&(!m.late||v[2]<330))lab.push([m.a,m.n,m.lab,tag==='data-info'&&!m.tag?m.k:''])}
  el.innerHTML=terrain(el.id,u,true)+compass(905,652,1.25)+(el._line?.(u)||'')+g.map(m=>`<g class="dot" ${m.tag||tag}="${m.k}" tabindex="0" role="button" aria-label="${E(m.al||m.n)}">${tag==='data-info'&&!m.tag?'':`<title>${E(m.al||m.n)}</title>`}<circle cx="${m.a[0]}" cy="${m.a[1]}" r="${Math.max(m.r,8)*u}" fill="transparent"/><circle cx="${m.a[0]}" cy="${m.a[1]}" r="${m.r*u}" fill="${m.f}" stroke="${m.s||'var(--card)'}" stroke-width="${1.8*u}"/>${m.v?`<path d="M${m.a[0]-3.6*u} ${m.a[1]+.2*u}l${2.6*u} ${2.7*u}l${4.6*u} ${-5.4*u}" fill="none" stroke="#fffdf6" stroke-width="${2*u}" stroke-linecap="round" stroke-linejoin="round"/>`:m.p?`<circle cx="${m.a[0]}" cy="${m.a[1]}" r="${1.7*u}" fill="${m.p}"/>`:''}${m.t?`<text class="no" x="${m.a[0]}" y="${m.a[1]+4.3*u}" style="font-size:${12*u}px;fill:var(--ink)">${m.t}</text>`:''}</g>`).join('')+names(lab,box,u,v,el);
}
// The card that opens when you point at a park on the home map. It stays open while the pointer moves onto it.
let hopT,hopK=null,touch=false;addEventListener('pointerdown',e=>touch=e.pointerType!=='mouse',true);
const hidePop=()=>{clearTimeout(hopT);hopK=null;$('hpop').hidden=true;document.querySelectorAll('#pmap .hot1').forEach(x=>x.classList.remove('hot1'))};
function hoverOpen(el,focus){
  clearTimeout(hopT);const k=el.dataset.info;if(hopK!==k){hidePop();hopK=k;const p=PARKS[k],v=visits(k)[0],nx=nextUp(),r=nx&&nx.p.trips.flatMap(t=>calc(t).rows).find(r=>r.s.id===k),bad=parkAlerts(k).filter(a=>rank(a.c)<2).length,q=$('hpop');
    q.innerHTML=`${ART(k)}<div><b>${E(p.n)}</b><p>${isSeen(k)?'Visited'+(v?', '+E(v.txt):''):r?`On your next trip, ${span(r.a,r.b)}`:'Still to see'}</p><p>${E(p.st)}</p><p>Best season: ${goodMonths(p.s)}</p>${bad?`<p class="hot">${bad===1?'1 closure or danger notice':bad+' closure or danger notices'}</p>`:''}<button class="b sm go" id="hpgo" data-info="${k}">See park details</button></div>`;q.hidden=false;
    document.querySelectorAll(`#pmap [data-info="${k}"]`).forEach(x=>x.classList.add('hot1'));
    const a=el.getBoundingClientRect(),m=$('progress').getBoundingClientRect(),w=q.offsetWidth,h=q.offsetHeight,x=a.left+a.width/2-m.left,y=a.top-m.top;q.style.left=Math.max(8,Math.min(m.width-w-8,x-w/2))+'px';q.style.top=(y>h+6?y-h-4:y+a.height+4)+'px'}
  if(focus)$('hpgo').focus();
}
// A tap opens the card first, because touch screens have no hover. A click goes straight to the park.
const hoverTap=el=>{if(!touch)return false;hoverOpen(el);return true};

/* photo carousel */
const car={sig:'',list:[],off:[],bad:new Set()};const LP='parks27shots',shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
async function parkShots(){   // Park Service photos fill in until your log has enough of its own
  if(HOSTED||!SET.nps||parkShots.on)return;parkShots.on=true;try{const c=JSON.parse(sessionStorage.getItem(LP)||'null');if(c?.length)car.off=c;else{const j=await npsGet('parks?limit=12&parkCode='+shuffle(Object.keys(PARKS)).slice(0,10).map(code).join(','));
    car.off=shuffle((j.data||[]).flatMap(p=>{const k=p.parkCode==='seki'?'sequ':p.parkCode;return PARKS[k]?shuffle(p.images||[]).filter(i=>web(i.url)&&/nps/i.test(i.credit||'')).slice(0,1).map(i=>({k,u:web(i.url),c:str(i.credit,80),t:str(i.altText||i.title,160)})):[]}));sessionStorage.setItem(LP,JSON.stringify(car.off))}car.sig='';carousel()}catch{parkShots.on=false}
}
function carousel(){
  // Only pictures that are in your albums right now, in a new random order each time the site opens. Ones already showing stay put when others change.
  const own=allPics().map(x=>({e:x.e.id,i:x.i,id:x.p.id})).filter(x=>!car.bad.has(x.id)),sig=own.map(x=>x.id).join()+'|'+car.off.length+(SET.nps?'k':'');if(sig===car.sig)return;const now=new Map(own.map(x=>[x.id,x])),was=car.sig?car.list.filter(x=>x.id&&now.has(x.id)).map(x=>now.get(x.id)):[],y=$('cars').scrollLeft;car.sig=sig;
  const on=new Set(was.map(x=>x.id));car.list=[...was,...shuffle(own.filter(x=>!on.has(x.id)))].slice(0,12);if(car.list.length<6){parkShots();car.list.push(...car.off.slice(0,8-car.list.length))}
  $('cars').innerHTML=car.list.map(x=>{if(x.u)return `<button class="cs" data-info="${x.k}"><img src="${E(x.u)}" alt="${E(x.t)}" loading="lazy" referrerpolicy="no-referrer"><span><b>${E(PARKS[x.k].n)}</b><br>Park photo: ${E(x.c)}</span></button>`;const e=picDoc(x.e),p=e.photos[x.i],w=picWhere(e,p);return `<button class="cs wait" data-photo="${e.id}:${x.i}"><img data-img="thumbs/${p.id}" data-full="photos/${p.id}" alt="${E(p.cap)}"><span><b>${E(p.cap||w.spot||w.line||'From your log')}</b><br>${w.line&&w.line!==w.spot&&(p.cap||w.spot)?`<span data-town="${x.e}:${x.i}">${E(w.line)}</span><br>`:''}${E(longDate(toD(e.date)))}</span></button>`}).join('');
  $('cars').scrollLeft=was.length?y:0;$('carbar').hidden=car.list.length<2;$('carno').hidden=!!car.list.length;$('carno').innerHTML='<a href="#photos">Add your first photos</a> and they show up here.'+(HOSTED||SET.nps?'':' With a Park Service key, official park photos fill in until then.');carLoad();
}
// The row is short, so all its pictures load at once. One that can't be read gives its place to another.
const carLoad=()=>document.querySelectorAll('#cars img[data-img]:not([src])').forEach(pull);
const slide=n=>{const c=$('cars');c.scrollBy({left:n*Math.max(240,c.clientWidth*.8),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};
let qlT='';
function home(){
  {const T=taken(),v=qlT&&(qlT==='+'||tripName(qlT))?qlT:tripOn(today())||T.find(id=>tripOf(id)?.a<=tday())||T[0]||'+';$('qlog').innerHTML=`<label>Write about<select id="ql-t">${logTrips(v==='+'?'':v).replace('<option value="">Choose a trip</option>','')}</select></label><button class="b go" data-qlog="1">New entry</button>`;$('ql-t').value=v}
  {const D=plans().filter(p=>(!p.status||p.status==='idea')&&ours(p)).sort((a,b)=>(b.at||0)-(a.at||0))[0],n=allPics().length;$('qdraft').innerHTML=`<span class="qt">Plan your next adventure</span><div>${D?`<b>${E(D.name)}</b><button class="b go" data-open="${D.id}">Resume</button>`:'<b>Where to next?</b><button class="b go" data-newp="1">New Trip</button>'}</div>`;$('qpics').innerHTML=`<span class="qt">Organize your photos</span><div>${n?`<a href="#photos">${pl(n,'photo')}</a>`:'<b>None yet</b>'}<button class="b go" data-addph="1">Add photos</button></div>`;
    $('qpark').innerHTML=`<label class="qt" for="q-park">Research a park</label><div><select id="q-park"><option value="">Choose a park</option>${Object.values(PARKS).sort((a,b)=>a.n.localeCompare(b.n)).map(p=>`<option value="${p.id}">${E(p.n)}${isSeen(p.id)?', visited':''}</option>`).join('')}</select></div>`}
  const nx=nextUp(),d=tday(),all=Object.values(PARKS),seen=all.filter(p=>isSeen(p.id)),n=seen.length,on=new Set(nx?nx.p.trips.flatMap(t=>t.stops.map(s=>s.id)):[]),R=54,len=2*Math.PI*R;
  const TD=todayDay();$('today').hidden=!TD;$('today').innerHTML=TD?todayBox(TD):'';$('qlog').hidden=$('qdraft').hidden=!!TD&&!TD.soon;$('qpics').hidden=HOSTED&&!assets;$('qrow').dataset.n=[...$('qrow').children].filter(x=>!x.hidden).length;$('hero').hidden=!!TD&&!TD.soon;if(TD)weather([TD.D]);
  hidePop();
  $('prog').innerHTML=`<div class="ring" role="img" aria-label="${n} of 64 parks completed, ${Math.round(n/64*100)} percent"><svg viewBox="0 0 128 128"><circle cx="64" cy="64" r="${R}" fill="none" stroke="var(--sand)" stroke-width="11"/><circle cx="64" cy="64" r="${R}" fill="none" stroke="var(--green)" stroke-width="11" stroke-linecap="round" stroke-dasharray="${n?Math.max(1,len*n/64):0} ${len}" transform="rotate(-90 64 64)"/></svg><b>${n}</b></div><div><h2>of 64 parks completed</h2><p>${n===64?'You\'ve seen them all.':`${64-n} to go${on.size?`, with ${[...on].filter(k=>PARKS[k]&&!isSeen(k)).length} on your next trip`:''}.`}</p></div><label>Find a park<select id="hfind"><option value="">Choose a park</option>${[...all].sort((a,b)=>a.n.localeCompare(b.n)).map(p=>`<option value="${p.id}">${E(p.n)}${isSeen(p.id)?', visited':''}</option>`).join('')}</select></label>${n?`<div class="won" aria-label="Your completed parks">${seen.slice(0,n>12?11:12).map(p=>`<button data-info="${p.id}" title="${E(p.n)}" aria-label="${E(p.n)}">${ART(p.id)}</button>`).join('')}${n>12?`<a href="#parks" class="wm">+${n-11}</a>`:''}</div>`:''}`;
  homeMap();homeStats();
  let hero;if(nx){const go=nx.c.start-d,r=nx.c.rows.find(r=>d<=r.b)||nx.c.rows[0];hero=`<div class="hx">${ART(r.s.id,'hero')}<div><p class="big">${go>0?`<b>${go}</b> ${go===1?'day':'days'} to go`:`Day <b>${1-go}</b> of ${nx.c.days}`}</p><h3>${E(nx.p.name)}</h3><p>${dates(nx.c.start,nx.c.end)}</p><p>${go>0?'First stop':d<r.a?'Driving to':'Now at'}: ${E(r.s.n)}. ${pl(nx.c.rows.length,'stop')}, ${N(nx.c.mi)} miles.</p><p class="row"><button class="b go" data-guide="${nx.p.id}">Open the trip guide</button><button class="b" data-details="${nx.p.id}">Bookings and details</button>${go<=14&&!HOSTED&&!PKS[nx.p.id]?`<button class="b" data-guide="${nx.p.id}">Save for offline</button>`:''}</p></div></div>`}
  else{const D1=plans().filter(p=>(!p.status||p.status==='idea')&&ours(p)&&p.trips.some(t=>t.stops.length));hero=`<div class="hx">${ART('yell','hero')}<div><h3>No committed trip yet</h3><p>${(n=>n?`Commit ${n===1?'your draft':`one of your ${n} drafts`} to see its countdown, booking dates and park alerts here.`:'Answer a few questions and get a full outline. Once you commit to a trip, its countdown shows here.')(D1.length)}</p><p class="row"><button class="b go" type="button" data-wizgo="1">Start the trip wizard</button>${D1.length?'<a class="b" href="#plans">See your drafts</a>':''}</p></div></div>`;}
  const E0=ended();$('wh').innerHTML=draftBox()+(n=>n?`<div class="cbox on wh"><div><h3>${pl(n,'document')} to sort</h3><p>Turn ${n===1?'it into a reservation':'them into reservations'} or put ${n===1?'it':'them'} with a trip.</p></div><button class="b go" data-inbox="">Open the inbox</button></div>`:'')(HOSTED?0:paperBox().length)+E0.map(p=>`<div class="cbox on wh"><div><h3>Welcome home from ${E(p.name)}</h3><p>${planParks(p).length?`Did you go? Yes counts ${planParks(p).length===1?E(PARKS[planParks(p)[0]].n):'its '+pl(planParks(p).length,'park')} as visited and opens the trip in your Trip Log.`:'Did you go? Yes adds it to your Trip Log.'} It ended ${md(planSpan(p)[1])}.</p></div><p class="row"><button class="b go" data-took="${p.id}">Yes, we went</button><button class="b" data-nogo="${p.id}">We didn't go</button></p></div>`).join('');$('hero').innerHTML='<h2>Where to next</h2>'+hero;carousel();
  $('hcal').hidden=!nx;if(nx){$('calt').textContent=nx.p.name+' on the calendar';$('cal').innerHTML=calendar(nx.p)}
  const C=comingUp();$('soon').innerHTML=C.length?`<ul class="cu">${C.slice(0,low.matches?4:6).map(x=>`<li><span class="tg${x.hot?' x':''}">${E(x.w)}</span><span><b>${E(x.n)}</b><br><span class="m">${E(x.s)}</span></span>${x.u?`<a class="buy" href="${E(x.u)}" target="_blank" rel="noopener">${E(x.go)}</a>`:`<button class="b sm" data-stay="${x.stay}">Open</button>`}</li>`).join('')}</ul>${C.length>(low.matches?4:6)?`<p class="m"><a href="#bookings">See all ${C.length}</a></p>`:''}<p><button class="b" data-ics="1">Add these to your calendar</button></p>`:'<p>Nothing to book yet. Dates appear here once a trip is marked committed or you save a reservation.</p>';
  const off=npsOff(),A=[...on].filter(k=>PARKS[k]).flatMap(k=>parkAlerts(k).filter(a=>rank(a.c)<2).map(a=>[a,k])),lim=SET.nps&&!HOSTED;
  $('hal').innerHTML=!lim?`<p>${off}</p>`:!nx?'<p>Mark a trip as committed to watch its parks here. Each park page has its own alerts.</p>':A.length?`<ul class="al">${A.slice(0,6).map(([a,k])=>alertRow(a,k)).join('')}</ul>${A.length>6?`<p class="m">${A.length-6} more on the park pages.</p>`:''}`:`<p>${AL.at?'No closures or danger notices for your next trip.':'Checking.'}</p>`;
  if(lim)$('hal').innerHTML+=`<p class="m">${E(alErr)||(AL.at?'From the National Park Service, checked '+ago(AL.at)+'.':'')} <button class="lk" id="alre">Check now</button></p>`;
  rndCard();
  alerts();
}

/* ---------- trips ---------- */
const loose=new Set(),strip=a=>`<div class="strip">${a.slice(0,5).map(k=>ART(k)).join('')||ART('road')}</div>`,sec=(t,a,none)=>`${t?`<h3 class="sh">${t}</h3>`:''}${a.length?`<div class="tcs">${a.join('')}</div>`:`<p class="m">${none}</p>`}`;
const planParks=p=>[...new Set(p.trips.flatMap(t=>t.stops.map(s=>s.id)))].filter(k=>PARKS[k]),statusPick=p=>`<label class="stl">Status<select data-status="${p.id}" id="st-${p.id}">${[['idea','Draft'],['next','Committed'],['done','Done']].map(([v,t])=>`<option value="${v}"${(p.status||'idea')===v?' selected':''}>${t}</option>`).join('')}</select></label>`;
// The Trip Log: trips you saved, committed and finished plans, and any plan you've written about
const taken=()=>{const L=entries();return [...new Map([...Object.values(HUB.past).map(t=>[t.id,toD(t.start)]),...plans().filter(p=>p.status==='done'||p.status==='next'&&p.trips[0].stops.length||L.some(e=>e.trip===p.id)).map(p=>[p.id,planSpan(p)[0]])])].sort((a,b)=>b[1]-a[1]).map(x=>x[0])};
const homeless=()=>{const T=taken();return entries().filter(e=>!T.some(id=>ofTrip(e,id)))};
function trips(){
  const L=story(),T=taken(),lost=homeless(),nE=n=>n===1?'1 day logged':n+' days logged';
  const PL=plans().filter(p=>p.status==='done'),have=new Set([...Object.values(HUB.past).flatMap(t=>t.parks),...PL.flatMap(planParks)]),un=Object.values(PARKS).filter(p=>isSeen(p.id)&&!have.has(p.id));for(const k of loose)if(!un.some(p=>p.id===k))loose.delete(k);
  $('tripl').innerHTML=(T.length?`<div id="lland">${T.map(id=>{const t=tripOf(id),d=new Set(L.filter(e=>ofTrip(e,id)).map(e=>e.date)).size;return `<button class="lbd" data-trip="${id}">${tripBook(id)}<b>${E(t.name)}</b><span>${dates(t.a,t.b)}</span><span>${d?nE(d):t.plan&&t.b>=tday()?t.a>tday()?'Coming up':'Under way':'Nothing filled in yet'}</span></button>`}).join('')}</div>`:'<div class="empty"><h3>No trips yet</h3><p>Add a past trip, then write about each day of it. Older trips count too.</p></div>')
  +(lost.length?`<div class="un"><h3>${pl(lost.length,'entry').replace('entrys','entries')} not on a trip</h3><p class="m">Every entry belongs to a trip. Choose one for each.</p>${lost.map(e=>`<div class="pr"><div><b>${E(e.title||e.place||'Entry')}</b><p class="m">${E(longDate(toD(e.date)))}</p></div><p class="row"><select data-orph="${e.id}" aria-label="Trip for ${E(e.title||'this entry')}">${logTrips('')}</select><button class="b sm" data-entry="${e.id}">Open</button></p></div>`).join('')}</div>`:'')
  +(un.length?`<div class="un"><h3>${pl(un.length,'visited park')} without a past trip</h3><p class="m">Pick the parks you saw together, then save them as one trip.</p><p class="row">${un.map(p=>`<button class="chip${loose.has(p.id)?' on':''}" data-loose="${p.id}" aria-pressed="${loose.has(p.id)}">${E(p.n)}</button>`).join('')}</p><p style="margin-top:12px"><button class="b go" id="mkpast"${loose.size?'':' disabled'}>Save as a past trip</button></p></div>`:'');
}
// A plan either of you has touched, or a part of one, is a draft. The rest are starter ideas that came with the site.
// The examples the site came with aren't yours until you change one. A trip split from an older plan counts only if its stops were changed.
const PRE0=new Map(PRE.flatMap(p=>p.trips.map(t=>[p.id+'_'+t.k,t]))),ours=p=>!!(p.at||P[p.par]?.at&&!(o=>o&&same(...[o,p.trips[0]].map(t=>t.stops.map(s=>[s.id,s.d,s.t,s.note||''])))&&o.start===p.trips[0].start)(PRE0.get(p.id)));
function plansView(){
  const PL=plans(),card=p=>{const [a,b]=planSpan(p),s=stats(p),k=planParks(p),A=planDays(p).filter(D=>D.kind==='stop'),h=A.filter(D=>dayItems(D).some(x=>!bed(x))).length,n=entries().filter(e=>ofTrip(e,p.id)).length,on=p.status==='next';return `<article class="tc tap">${strip(k)}<div><h3><button class="hit" data-open="${p.id}">${E(p.name)}</button></h3><p>${s.days?dates(a,b):'No parks yet'}</p>${s.days?`<p class="m">${pl(k.length,'park')}, ${pl(s.days,'day')}, ${N(s.mi)} miles${s.flights?', '+pl(s.flights,'flight'):''}</p>`:''}${A.length&&!on?`<div class="prog" role="img" aria-label="${h} of ${A.length} days planned"><i style="width:${h/A.length*100}%"></i></div><p class="m">${h} of ${A.length} days planned</p>`:''}${p.par?`<p class="m">From ${E(P[p.par]?.name||'an earlier plan')}</p>`:''}<div class="row"><button class="b sm" data-details="${p.id}">Bookings and details</button>${n?`<button class="b sm" data-trip="${p.id}">Trip Log</button>`:''}${PL.length>1?`<button class="rm" data-x="${p.id}" aria-label="Delete ${E(p.name)}">Delete</button>`:''}</div></div></article>`},D0=PL.filter(p=>!p.status||p.status==='idea'),mine=D0.filter(ours),on=PL.filter(p=>p.status==='next');
  if(!$('wzia').firstChild)$('wzia').innerHTML=['arch','glac','olym','acad'].map(k=>ART(k)).join('');
  {const n=HOSTED?0:paperBox().length;$('pl-in').hidden=HOSTED;$('pl-in').textContent=n?`Inbox (${n})`:'Inbox'}
  $('planl').innerHTML=sec('Committed',on.map(card),'None yet. Commit a trip from its trip guide when you\'re happy with it.')+sec('Drafts',mine.map(card),'No drafts yet. Start a new plan to make one.');
}

/* ---------- one log entry on its own ---------- */
const tags=e=>`<p class="tagl">${e.parks.map(k=>`<button class="chip np" data-info="${k}">${E(PARKS[k].n)}</button>`).join('')}${e.places.map(p=>spotChip(p)).join('')}${e.lat!==null?`<a class="chip t" href="https://www.google.com/maps/search/?api=1&query=${e.lat},${e.lon}" target="_blank" rel="noopener">${E(e.place||'Map')}</a>`:e.place?`<span class="chip t">${E(e.place)}</span>`:''}</p>`;
const logCard=e=>`<article class="lc" id="le-${e.id}"><header><div><p class="ld">${E(longDate(toD(e.date)))}${e.by?', by '+E(e.by):''}</p><h3>${E(e.title||e.place||autoTitle(e)||'Entry')}</h3></div><button class="b sm" data-entry="${e.id}">Edit</button></header>${tags(e)}${outList(e)}${longText(e)}${trekBlock(dayTreks(e.date))}${e.photos.length?`<div class="phs">${e.photos.map((_,i)=>thumb(e,i)).join('')}</div>`:''}</article>`;

/* ---------- forms: log entry, past trip, reservation ---------- */
let form=null;const DR='parks27entry',tripOpts=v=>{const a=[...plans().filter(p=>p.status==='next'),...plans().filter(p=>p.status==='done')].map(p=>[p.id,p.name]),b=Object.values(HUB.past).sort((x,y)=>y.start.localeCompare(x.start)).map(t=>[t.id,t.name]),c=plans().filter(p=>(!p.status||p.status==='idea')&&(ours(p)||p.id===v)).map(p=>[p.id,p.name+' (draft)']);return '<option value="">No trip</option>'+[...a,...b,...c].map(([k,n])=>`<option value="${k}"${k===v?' selected':''}>${E(n)}</option>`).join('')};
// The trip whose dates cover the day
const tripOn=d=>{const p=Object.values(HUB.past).find(t=>t.start<=d&&d<=t.end);if(p)return p.id;const q=plans().find(p=>(p.status==='next'||p.status==='done')&&p.trips.some(t=>{const c=calc(t);return t.stops.length&&c.start<=toD(d)&&toD(d)<=c.end}));return q?.id||''};
// Every entry needs a trip: one you've taken, one that's committed, or a new one named here
const logTrips=v=>{const T=[...new Set([...plans().filter(p=>p.status==='next').map(p=>p.id),...taken(),v].filter(Boolean))].filter(tripName);return `<option value="">Choose a trip</option>${T.map(k=>`<option value="${k}"${k===v?' selected':''}>${E(tripName(k))}</option>`).join('')}<option value="+">New trip</option>`};
const tripSay=()=>{const v=$('l-trip').value,d=$('l-date').value,t=v&&v!=='+'&&tripOf(v),x=t&&okDate(d)?toD(d):null;$('l-tnw').hidden=v!=='+';$('l-tday').textContent=!t||x===null?'':x<t.a||x>t.b?`This trip runs ${dates(t.a,t.b)}.`:`Day ${x-t.a+1} of ${t.b-t.a+1}`};
const nextDay=id=>{const t=tripOf(id);if(!t)return today();const h=new Set(entries().filter(e=>ofTrip(e,id)).map(e=>e.date));for(let d=t.a;d<=Math.min(t.b,tday());d++)if(!h.has(iso(d)))return iso(d);return iso(Math.min(t.b,tday()))};
function chips(){const t=form.type==='log'?'l':'t',l=Object.values(PARKS).filter(p=>!form.parks.includes(p.id)).sort((a,b)=>a.n.localeCompare(b.n));$(t+'-parks').innerHTML=form.parks.map(k=>`<button class="chip on" type="button" data-unpark="${k}" aria-label="Remove ${E(PARKS[k].n)}">${E(PARKS[k].n)} ×</button>`).join('');$(t+'-add').innerHTML='<option value="">Add a park</option>'+l.map(p=>`<option value="${p.id}">${E(p.n)}</option>`).join('')}
function openEntry(e,x={}){
  const isNew=!e;let d=null;if(isNew){try{d=JSON.parse(localStorage.getItem(DR)||'null')}catch{}}const nx=nextUp(),now=nx&&nx.c.start<=tday()?nx.c.rows.find(r=>r.a<=tday()&&tday()<=r.b):null;
  const D0=x.date||(x.trip?nextDay(x.trip):today());e=e?cl(e):{id:'e'+uid()+uid(),date:D0,title:x.title||'',text:x.text||'',parks:x.parks||(x.park?[x.park]:now&&!x.trip&&PARKS[now.s.id]?[now.s.id]:[]),place:'',places:x.places||[],lat:null,lon:null,trip:x.trip||'',by:who(),photos:[]};
  if(isNew&&d&&(d.text||d.title)&&!x.places){e={...e,...tidyHub('log',e.id,{...d,photos:[]})};toast('Picked up the entry you hadn\'t saved.')}
  const ed0=!isNew&&editGet(),txt0=e.text,back=ed0?.id===e.id;if(back){e={...e,...tidyHub('log',e.id,ed0.v)};toast('Picked up the changes you hadn\'t saved.')}
  if(isNew&&!e.trip)e.trip=tripOn(e.date);e.text0=isNew?'':txt0;form={type:'log',isNew,base:isNew?null:back&&ed0.b||HUB.log[e.id],doc:e,parks:[...e.parks],places:cl(e.places),photos:cl(e.photos),added:[],drop:[],lat:e.lat,lon:e.lon,autoTrip:isNew&&!x.trip,autoDate:isNew};
  $('lt2').textContent=isNew?'New entry':'Edit entry';$('l-date').value=e.date;$('l-title').value=e.title;$('l-text').value=e.text;$('l-place').value=e.place;$('l-by').value=e.by;$('l-trip').innerHTML=logTrips(e.trip);$('l-tn').value='';tripSay();$('l-del').hidden=isNew;$('l-ph').hidden=HOSTED&&!assets;$('l-err').textContent='';chips();gps();shots();spotRows();formTreks();$('ldlg').showModal();$('ldlg').scrollTop=0;$('l-more').open=false;moreSay();delete $('ldlg').dataset.typed;if(back)$('ldlg').dataset.typed='1';if(!isNew)$('l-more').open=true;if(!low.matches)$('l-text').focus();
}
const who=()=>user?.displayName?.split(' ')[0]||gget('parks27me')||'',gps=()=>{$('l-gps').textContent=form.lat!==null?'Clear the map pin':'Use where I am now';$('l-pin').textContent=form.lat!==null?`Pinned at ${form.lat.toFixed(3)}, ${form.lon.toFixed(3)}`:''};
function shots(){$('l-shots').innerHTML=form.photos.map((p,i)=>`<div class="sh1"><span class="ph"><img data-img="thumbs/${p.id}" alt=""></span><input data-cap="${i}" maxlength="200" value="${E(p.cap)}" placeholder="Caption" aria-label="Caption for photo ${i+1}"><button class="bx" type="button" data-unshot="${i}" aria-label="Remove photo ${i+1}">×</button></div>`).join('');hydrate()}
async function addShots(files){
  const F0=form,room=40-form.photos.length;let sh=0,bad=0,i=0,full=false;files=[...files];if(files.length>room)$('l-err').textContent='An entry holds up to 40 photos.';
  files=files.slice(0,room);const say=()=>{if(form===F0)$('l-busy').textContent=`Preparing photo ${Math.min(files.length,i+1)} of ${files.length}`};say();const got=[];
  await pool(files,2,async(f,n)=>{if(form!==F0)return;
    try{const x=await exif(f);if(await fromShared(f,x)){sh++;i++;say();return}const id=await stash(f);
      if(form!==F0){dropImg(id);return}
      got.push({n,id,cap:'',...(x.lat!==undefined?{la:x.lat,lo:x.lon}:{})});form.photos=[...form.photos.filter(p=>!got.some(q=>q.id===p.id)),...got.sort((a,b)=>a.n-b.n).map(({id,la,lo})=>({id,...(la!==undefined?{la,lo}:{}),cap:F0.photos.find(p=>p.id===id)?.cap||''}))];form.added.push(id);
      if(x.date)PD.set(id,x.date);if(x.date&&form.autoDate&&x.date<=today()){form.autoDate=false;$('l-date').value=x.date;if(form.autoTrip)$('l-trip').innerHTML=logTrips(tripOn(x.date))}
      if(x.lat!==undefined){if(form.lat===null){form.lat=x.lat;form.lon=x.lon;gps()}whereIs(x.lat,x.lon).then(w=>{if(form!==F0)return;if(w.park&&!form.parks.includes(w.park)){form.parks.push(w.park);chips()}for(const p of [w.also,w.place])if(p&&p.c!=='town')addSpot(p);if(!w.park&&!w.also&&w.place?.c==='town'&&!form.places.length)addSpot(w.place)})}
      shots()}catch(e){bad++;full||=e?.message==='store'}i++;say()});
  if(form===F0)$('l-busy').textContent=full?'This device is out of space for photos. Free some up and try again.':[sh?sharedSay(sh):'',bad?`${bad===1?'One photo':bad+' photos'} could not be read. Try a JPEG copy.`:''].filter(Boolean).join(' ');
}
const readEntry=()=>({...form.doc,date:$('l-date').value,title:$('l-title').value.trim(),text:$('l-text').value.trim().normalize('NFC'),place:$('l-place').value.trim(),by:$('l-by').value.trim(),trip:$('l-trip').value,parks:form.parks,places:form.places,lat:form.lat,lon:form.lon,photos:form.photos});
const moreSay=()=>{const n=form.places.length+form.parks.length;$('l-sum').textContent='Places, hikes and details'+(n?` (${n} added)`:'')};
async function saveEntry(){
  const v=readEntry(),tn=$('l-tn').value.trim(),bad=(m,k)=>{$('l-err').textContent=m;$(k).focus()};if(!v.trip){bad('Choose the trip this belongs to.','l-trip');return}if(v.trip==='+'&&!tn){bad('Give the new trip a name.','l-tn');return}
  if(!okDate(v.date)){$('l-err').textContent='Choose a date.';$('l-date').focus();return}if(!v.title&&!v.text&&!v.photos.length&&!v.parks.length&&!v.place&&!v.places.length){$('l-err').textContent='Write a few words or add a photo first.';return}
  if($('l-busy').textContent.startsWith('Preparing')){$('l-err').textContent='Wait for the photos to finish.';return}
  const x=toD(v.date),T0=HUB.past[v.trip];if(v.trip!=='+'){const t=tripOf(v.trip),off=t?Math.max(t.a-x,x-t.b):0;const ph=hist(P[v.trip])?P[v.trip]:null;if(off>3||off>0&&!T0&&!ph){bad(`That date is ${pl(off,'day')} outside this trip, which runs ${dates(t.a,t.b)}. Change the date, or the trip's dates.`,'l-date');return}
    if(off>0&&ph){const c0=cur;cur=ph.id;commit(p=>{const q=p.trips[0];if(x>t.b)q.fin=v.date;else{q.start=v.date;if(q.stops[0])q.stops[0].t=clamp(q.stops[0].t+t.a-x,0,14)}});cur=c0}else if(off>0){hubSet('past',T0.id,{...T0,start:v.date<T0.start?v.date:T0.start,end:v.date>T0.end?v.date:T0.end})}}
  else{const id='t'+uid()+uid();hubSet('past',id,{id,name:tn,start:v.date,end:v.date,parks:v.parks,url:'',note:''});v.trip=id}
  gset('parks27me',v.by);const f=form;form=null;$('ldlg').close();try{localStorage.removeItem(f.isNew?DR:DRE)}catch{}
  const keep=new Set(v.photos.map(p=>p.id));for(const id of [...f.added,...f.drop])if(!keep.has(id))dropImg(id);
  await keepImgs(f.added.filter(id=>keep.has(id)));
  const fresh=v.text&&v.text!==f.doc.text0;if(fresh)v.todo=1;delete v.text0;await hubSet('log',v.id,rebase('log',f.base,v));toast(f.isNew?`Added to ${tripName(v.trip)}.`:'Entry updated.');if(f.isNew)openTrip(v.trip,v.id);
  if(fresh){if(navigator.onLine||HOSTED)readEntryNow(v.id,'save');else toast('Saved. When you have a signal, open the trip to check the places in it.')}
}
function dropForm(){if(!form)return;const f=form;form=null;f.dead=true;for(const id of f.added||[])dropImg(id);if(f.type==='log')try{localStorage.removeItem(f.isNew?DR:DRE)}catch{}}
function openPast(t,parks=[]){const isNew=!t;t=t||{id:'t'+uid()+uid(),name:'',start:'',end:'',parks,url:'',note:''};form={type:'past',isNew,doc:t,parks:[...t.parks]};$('tt2').textContent=isNew?'Save a past trip':'Edit past trip';for(const k of ['name','start','end','url','note','mi'])$('t-'+k).value=t[k]||'';$('t-del').hidden=isNew;$('t-fill').hidden=view==='build';$('t-save').textContent=isNew?'Just save':'Save trip';$('t-save').classList.toggle('go',!isNew);$('t-err').textContent='';chips();$('tdlg').showModal()}
function savePast(fill){const v={...form.doc,parks:form.parks};for(const k of ['name','start','end','url','note'])v[k]=$('t-'+k).value.trim();v.mi=+$('t-mi').value||0;if(!v.name||!okDate(v.start)){$('t-err').textContent='Give the trip a name and a start date. A rough date is fine.';return}if(v.end&&v.end<v.start){$('t-err').textContent='The end date is before the start date.';return}if(v.url&&!web(v.url)){$('t-err').textContent='The album link should start with https://';return}const b0=form.isNew?null:form.doc;form=null;loose.clear();$('tdlg').close();
  hubSet('past',v.id,rebase('past',b0,v));if(fill===true)openBuild(v.id);else toast(v.name+' saved.')}
const SF=['kind','name','park','trip','start','end','conf','cost','cancel','url','note','t1','t2','pa','pb'];
const SLAB={Flight:['Airline and flight number','Leaves','Lands','Departure time','Arrival time','From','To'],'Rental car':['Rental company','Pick up','Return','Pickup time','Return time','Pickup place','Return place'],'Permit or tour':['Name','Date','End date','Start time','End time','Meeting place',''],'Ferry or boat':['Name','Leaves','Returns','Departure time','Return time','From','To']},stayForm=()=>{const k=$('s-kind').value,L=SLAB[k]||['Name','Check in','Check out','Check-in time','Check-out time','Address',''];['name','start','end','t1','t2','pa','pb'].forEach((f,i)=>{const l=$('s-'+f).closest('label');l.firstChild.textContent=L[i]||'';l.hidden=!L[i]})};
function openStay(s,pre={}){const isNew=!s,nx=nextUp();s=s||{id:'s'+uid()+uid(),kind:'Lodging',name:'',park:'',trip:nx?.p.id||'',start:'',end:'',conf:'',cost:'',cancel:'',url:'',note:'',...pre};form={type:'stay',isNew,doc:s};$('s-kind').innerHTML=KINDS.map(k=>`<option>${k}</option>`).join('');$('s-park').innerHTML='<option value="">None</option>'+Object.values(PARKS).sort((a,b)=>a.n.localeCompare(b.n)).map(p=>`<option value="${p.id}">${E(p.n)}</option>`).join('');$('s-trip').innerHTML=tripOpts(s.trip);for(const k of SF)$('s-'+k).value=s[k]||'';stayForm();$('st2').textContent=isNew?'Add a reservation':'Edit reservation';$('s-del').hidden=isNew;$('s-err').textContent='';staySheet();$('sdlg').showModal()}
function saveStay(){const v={...form.doc};for(const k of SF)v[k]=$('s-'+k).value.trim();if(!v.name||!okDate(v.start)){$('s-err').textContent='Add a name and a start date.';return}if(v.end&&v.end<v.start){$('s-err').textContent='The end date is before the start date.';return}if(v.url&&!web(v.url)){$('s-err').textContent='The link should start with https://';return}const b0=form.isNew?null:form.doc,pp=form.paper;form=null;$('sdlg').close();hubSet('stays',v.id,rebase('stays',b0,v));if(pp)paperFiled(v,pp);if($('ibx').open)ibDraw();toast(v.name+' saved.')}
/* ---------- photo viewer ---------- */
// Your photos open in the same full-screen view as the park photos
const ownShot=k=>{const [id,i]=k.split(':'),e=picDoc(id),p=e?.photos[+i];if(!p)return null;const w=picWhere(e,p);return {id:p.id,k,t:p.cap||w.spot||w.line||e.title||'Our photo',d:[p.cap&&w.spot,w.line!==w.spot&&(p.cap||w.spot)&&w.line].filter(Boolean).join(' · '),c:`${longDate(toD(e.date))}${e.by?', added by '+e.by:''}`}};
function openPhoto(v,list){const L=(list?.includes(v)?list:[v]).map(ownShot).filter(Boolean),i=L.findIndex(x=>x.k===v);if(i>=0)galOpen(L,i)}

/* ---------- clicks and fields ---------- */
const openDlg=()=>document.querySelector('dialog[open]');
function hubClick(b,D){
  if(D.newp){askName();return true}if(D.addph){PACT.padd();return true}
  if(D.qlog){const v=$('ql-t').value;openEntry(null,v==='+'?{}:{trip:v});if(v==='+'){$('l-trip').value='+';tripSay();$('l-tn').focus()}return true}
  if(D.newlog!==undefined){openEntry(null,{trip:D.newlog});return true}if(D.newpark){openEntry(null,{park:D.newpark});return true}if(D.entry){openEntry(HUB.log[D.entry]);return true}
  if(D.photo){const e=picDoc(D.photo.split(':')[0]);openPhoto(D.photo,view==='photos'?galSeq().map(x=>x.k):b.closest('#cars')?car.list.filter(x=>x.e).map(x=>x.e+':'+x.i):view==='parks'&&info?allPics().filter(x=>x.e.parks.includes(info)).map(x=>x.k):e?.photos.map((_,i)=>e.id+':'+i));return true}
  if(D.mz){const [id,f]=D.mz.split(':');mzoom(id,+f);return true}if(picClick(D)||paperClick(D)||placeClick(b,D)||spotClick(b,D)||trekClick(D))return true;if(D.stay!==undefined){openStay(HUB.stays[D.stay]);return true}if(D.past!==undefined){settle(D.past);openPast(HUB.past[D.past]);return true}
  if(D.took||D.nogo){const id=D.took||D.nogo,n=P[id].name;cur=id;commit(q=>{D.took?q.status='done':delete q.status});if(D.took)openTrip(id);toast(D.took?n+' is in your Trip Log, and its parks count as visited.':n+' is back in your drafts.',true);return true}
  if(D.pall){pall=pall===D.pall?null:D.pall;render();return true}
  if(D.cday){const i=D.cday.indexOf(':');cur=D.cday.slice(0,i);openDay(D.cday.slice(i+1));return true}if(D.pin!==undefined)return pinClick(b);
  if(D.open){cur=D.open;sel=null;go(plan().status==='next'?'guide':plan().trips[0].stops.length?'days':'plan');return true}if(D.details){cur=D.details;bookings.set=true;go('bookings');return true}
  if(D.loose){loose.has(D.loose)?loose.delete(D.loose):loose.add(D.loose);render();return true}
  if(D.unpark){form.parks=form.parks.filter(k=>k!==D.unpark);chips();formDirty();return true}if(D.unshot){form.drop.push(form.photos.splice(+D.unshot,1)[0].id);shots();return true}if(D.ics){file('the-long-way-trips.ics',ics());return true}
  return false;
}
const go=v=>{setView(v);render(true);scrollTo(0,0)};
const HACT={carp:()=>slide(-1),carn:()=>slide(1),cars2:()=>{car.sig='';car.list=[];car.bad.clear();car.off=shuffle(car.off);carousel()},lnew:()=>openEntry(null),'l-save':()=>saveEntry(),'l-cancel':()=>{dropForm();$('ldlg').close()},'l-del':()=>sure('Delete this entry?',`This removes the entry and its photos for both of you. ${BINT}`,()=>{const f=form;form=null;f.dead=true;editDrop();$('ldlg').close();f.added.forEach(i=>dropImg(i));binIt('log',f.doc.id,'Entry deleted.')}),
  'l-pick':()=>$('l-file').click(),'l-gps':()=>{if(form.lat!==null){form.lat=form.lon=null;gps();return}if(!navigator.geolocation){$('l-pin').textContent='This browser can\'t share your location.';return}$('l-pin').textContent='Finding you';const f=form;navigator.geolocation.getCurrentPosition(p=>{if(form!==f)return;form.lat=+p.coords.latitude.toFixed(5);form.lon=+p.coords.longitude.toFixed(5);whereIs(form.lat,form.lon).then(w=>{if(form!==f)return;if(w.park&&!form.parks.includes(w.park)){form.parks.push(w.park);chips()}for(const p of [w.also,w.place])addSpot(p)});gps()},()=>{if(form===f)$('l-pin').textContent='Your location isn\'t available. Allow it in the browser, or type a place.'},{enableHighAccuracy:true,timeout:20000})},
  pastnew:()=>openPast(null),mkpast:()=>openPast(null,[...loose]),'t-save':()=>savePast(),'t-fill':()=>savePast(true),'t-cancel':()=>{form=null;$('tdlg').close()},'t-del':()=>form?.doc.plan?(id=>{form=null;$('tdlg').close();askDel(id)})(form.doc.id):sure('Delete '+(form?.doc.name||'this trip')+'?','Its entries stay in your Trip Log. '+BINT,()=>{const t=form.doc;form=null;$('tdlg').close();binIt('past',t.id,'Past trip deleted.')}),
  's-save':()=>saveStay(),'s-cancelb':()=>{form=null;$('sdlg').close()},'s-del':()=>sure('Delete this reservation?','This only removes it from this site. It doesn\'t cancel the booking. '+BINT,()=>{const s=form.doc;form=null;$('sdlg').close();binIt('stays',s.id,'Reservation deleted.')}),
  alre:()=>{alerts(true);$('alre').textContent='Checking'},qyes:()=>{$('qdlg').close();sure.f?.()},qno:()=>$('qdlg').close()};
function sure(t,p,f,yes='Delete'){sure.f=f;$('qyes').textContent=yes;$('qyes').classList.toggle('del',yes==='Delete');$('qno').textContent=yes==='Delete'?'Keep it':'Not now';$('qt').textContent=t;$('qp').textContent=p;$('qdlg').showModal()}
function hubChange(x){
  if(picChange(x)||placeChange(x))return true;
  const i=x.id,v=x.value,D=x.dataset;
  if(i==='hfind'||i==='q-park'){if(v){$(i).value='';openPark(v)}return true}
  if(D.pnote){const w={id:D.pnote,note:v.trim()};hubSet('parks',D.pnote,x.was===undefined?w:rebase('parks',{...w,note:x.was},w));return true}
  if(D.status){const p=P[D.status];if(v==='done'&&planSpan(p)[1]>=tday()){toast('This trip hasn\'t ended yet. Mark it done afterward.');render();return true}const c=cur;cur=D.status;commit(q=>{q.status=v});if(v!=='next')cur=c;render();toast(v==='next'?p.name+' is now committed.':v==='done'?p.name+' is done. Its parks now count as visited.':p.name+' is back to being a draft.',true);return true}
  if(i==='l-add'||i==='t-add'){if(v){form.parks.push(v);chips()}return true}
  if(i==='l-date'){form.autoDate=false;if(form.autoTrip&&okDate(v))$('l-trip').innerHTML=logTrips(tripOn(v));tripSay();return true}
  if(i==='l-trip'){form.autoTrip=false;if(form.isNew&&form.autoDate&&tripOf(v))$('l-date').value=nextDay(v);tripSay();formTreks();return true}if(D.orph){if(v&&v!=='+'){const e=HUB.log[D.orph],t=tripOf(v),x=toD(e.date);hubSet('log',e.id,{...e,trip:v});toast(`Moved to ${t.name}.`)}else if(v)openEntry(HUB.log[D.orph]);return true}if(i==='s-kind'){stayForm();return true}
  if(i==='ql-t'){qlT=v;return true}if(i==='set-rk'){const k=v.trim();if(k&&!/^[\w-]{20,80}$/.test(k)){toast('That doesn\'t look like a reCAPTCHA site key.');return true}SET.rk=k;if(k)SET.gem=true;save('settings');render();return true}if(i==='set-gem'){SET.gem=x.checked;save('settings');return true}
  if(i==='npskey'){const k=v.trim();if(k&&!/^[\w-]{10,80}$/.test(k)){toast('That doesn\'t look like a Park Service key.');return true}SET.nps=k;save('settings');render();if(k){toast('Key saved. Checking for alerts.');alerts(true)}return true}
  return /^[ltsh]-/.test(i)||D.cap!==undefined;
}
function hubInit(){
  srchInit();paperInit();pbInit();bkInit();funInit();lostInit();bmInit();offInit();parkInit();sgInit();picInit();galInit();phInit();fixInit();placeInit();spotInit();trekInit();journalInit();mapInit('pmap');
  const pm=$('progress');pm.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;if(e.target.closest('#hpop')){clearTimeout(hopT);return}const t=e.target.closest('#pmap [data-info]');clearTimeout(hopT);if(t)hopT=setTimeout(()=>hoverOpen(t),hopK?90:140);else if(hopK)hopT=setTimeout(hidePop,320)});
  pm.addEventListener('pointerleave',()=>{clearTimeout(hopT);if(hopK)hopT=setTimeout(hidePop,320)});document.addEventListener('click',e=>{if(hopK&&!e.target.closest('#hpop,#pmap [data-info]'))hidePop()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&hopK){const k=hopK;hidePop();document.querySelector(`#pmap .dot[data-info="${k}"]`)?.focus()}});
  $('pq').addEventListener('input',()=>{parks()});
  $('l-file').addEventListener('change',e=>{const f=[...e.target.files];e.target.value='';if(f.length)addShots(f)});
  $('ldlg').addEventListener('input',e=>{if(e.target.dataset.cap!==undefined)form.photos[+e.target.dataset.cap].cap=e.target.value;keepDraft()});
  for(const d of ['ldlg','tdlg','sdlg'])$(d).addEventListener('cancel',e=>{if(e.target!==$(d))return;e.preventDefault();$(d[0]+'-err').textContent='Save or cancel this first.'});
  if(HOSTED)claude.use('assets').then(a=>{assets=a;if(view==='photos')photosView()}).catch(()=>{});new ResizeObserver(()=>{if(view==='home')home();}).observe($('pmap').parentElement);
  phoneInit();hubLoad();
}
