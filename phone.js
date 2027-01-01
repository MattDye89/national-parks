// Everything that makes the site behave like an app on a phone: the tab bar, updates, uploads that resume, and protected storage.
const APPV='parks27-61';   // must match V in sw.js and the version line in index.html
const STAND=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true,IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
document.documentElement.classList.toggle('app',STAND);
// iOS reads the status bar setting only when the icon is added. A tall top inset means this icon has the old setting.
const topInset=()=>{const d=document.createElement('div');d.style.cssText='position:fixed;visibility:hidden;height:env(safe-area-inset-top,0px)';document.body.append(d);const h=d.offsetHeight;d.remove();return h};let OLDBAR=false;

/* ---------- tab bar ---------- */
const TABS={home:'home',parks:'parks',sights:'sights',trips:'trips',trip:'trips',build:'trips',plans:'plans',wiz:'plans',plan:'plans',days:'plans',guide:'plans',photos:'photos',bookings:'plans',settings:'more'};
function tabUI(){for(const b of $('tabbar').querySelectorAll('[data-tab]'))b.dataset.tab===(STEPV.includes(view)&&isH(plan())?'trips':TABS[view])?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');$('msign').hidden=!CLOUD;$('msign').textContent=user?'Sign out':'Sign in with Google'}
const moreMenu=o=>{$('moremenu').hidden=!o;$('moreb').setAttribute('aria-expanded',o)};

/* ---------- photos waiting to upload ---------- */
// The list of waiting photos is kept apart from the photos, so checking it never means reading the pictures themselves.
const UP=new Set(),upN=()=>new Set([...UP].map(k=>k.split('/')[1].replace(/_\d+$/,''))).size,upW=()=>{const F=new Set([...UP].filter(k=>k[0]==='f').map(k=>k.split('/')[1].replace(/_\d+$/,''))).size;return F?F===upN()?'document':'item':'photo'};let upNow=null,wl=null,prepNow=null;
const markUp=async k=>{UP.add(k);await idb.put('docs','up/'+k,{t:Date.now()});pendUI()},unmark=async k=>{UP.delete(k);await idb.del('docs','up/'+k).catch(()=>{});pendUI()};
async function upLoad(){
  const keys=await idb.keys('docs');for(const k of keys)if(k.startsWith('up/'))UP.add(k.slice(3));
  for(const k of keys)if(k.startsWith('hold/')){await idb.del('img',k.slice(5));await idb.del('docs',k)}
  if(!gget('parks27up')){for(const k of await idb.keys('img')){const r=await idb.get('img',k);if(r?.up==='hold')await idb.del('img',k);else if(r?.up===false)await markUp(k)}gset('parks27up','1')}   // once, for photos added before this list existed
  pendUI();
}
function pendUI(){
  const n=upN(),q=$('pend');if(prepNow){q.hidden=false;$('pendt').textContent=`Getting photo ${Math.min(prepNow.n,prepNow.i+1)} of ${prepNow.n} ready. Keep the app open.`;$('pendb').hidden=$('pends').hidden=true;return}if(HOSTED||!CLOUD||!n){q.hidden=true;if(view==='settings')phoneSet();return}
  q.hidden=false;$('pendt').textContent=upNow?`Sharing ${upW()} ${Math.min(upNow.n,upNow.n-n+1)} of ${upNow.n}. You can keep using the app.`:!user&&fb?`${pl(n,upW())} saved on this device. Sign in to share ${n===1?'it':'them'}.`:`${pl(n,upW())} waiting to upload.${navigator.onLine?'':' They\'ll go when you have a signal.'}`;
  $('pendb').hidden=!!upNow||!live;$('pends').hidden=!!upNow||!!user||!fb;if(view==='settings')phoneSet();
}
const lock=async on=>{try{if(on&&!wl&&document.visibilityState==='visible')wl=await navigator.wakeLock?.request('screen');else if(!on&&wl){const w=wl;wl=null;await w.release()}}catch{wl=null}};

/* ---------- coming back to the app ---------- */
let away=0;
function wake(){
  const gone=away?Date.now()-away:0;away=0;
  if(CLOUD&&!fb)cloud();else if(live&&gone>6e4&&!hbusy&&!busy)fb?.wake?.();
  if(live){clearTimeout(hubPush.t);if(UP.size||hdirty.size)hubPush();if(dirty.size)flush()}
  if(gone>9e5)reg?.update().catch(()=>{});alerts();facts();pendUI();fillPlaces();paperSoon();
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){away=Date.now();lock(false);if(dirty.size)local()}else wake()});
addEventListener('pageshow',e=>{if(e.persisted)wake()});addEventListener('online',()=>wake());addEventListener('offline',()=>pendUI());

/* ---------- storage the phone shouldn't clear ---------- */
let kept=null;const keepData=async ask=>{try{kept=await navigator.storage.persisted();if(!kept&&ask)kept=await navigator.storage.persist()}catch{kept=null}if(onView('settings'))phoneSet()};

/* ---------- new versions ---------- */
let reg=null,moving=false;
const swv=w=>new Promise(ok=>{const c=new MessageChannel(),t=setTimeout(()=>ok(''),2500);c.port1.onmessage=e=>{clearTimeout(t);ok(e.data)};w.postMessage('version',[c.port2])});
async function fresh(){const w=reg?.waiting;if(!w)return false;if(await swv(w)===APPV){w.postMessage('go');return false}$('upd').hidden=false;return true}
async function swStart(){
  if(HOSTED||!('serviceWorker' in navigator)||!(location.protocol==='https:'||/[?&]sw\b/.test(location.search)))return;
  try{reg=await navigator.serviceWorker.register('sw.js',{updateViaCache:'none'})}catch{return}
  const had=!!navigator.serviceWorker.controller,watch=w=>w?.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)fresh()});
  if(had)fresh();watch(reg.installing);reg.addEventListener('updatefound',()=>watch(reg.installing));
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(moving)location.reload()});
}
const FACT={moreb:()=>moreMenu($('moremenu').hidden),msign:()=>{moreMenu(false);signIn()},pends:()=>signIn(),pendb:()=>{clearTimeout(hubPush.t);hubPush()},
  updb:async()=>{moving=true;$('updb').disabled=true;local();if(reg?.waiting)reg.waiting.postMessage('go');else location.reload();setTimeout(()=>location.reload(),4000)},
  chk:async()=>{$('phm').textContent='Checking';try{await reg.update();await new Promise(r=>setTimeout(r,1500));$('phm').textContent=reg.installing?'Downloading a new version. A notice appears when it\'s ready.':await fresh()?'A new version is ready.':'You have the latest version.'}catch{$('phm').textContent='Could not check. Try again when you have a signal.'}},
  savef:()=>{const f=file.held;file.held=null;$('toast').hidden=true;if(f)navigator.share({files:[f]}).catch(()=>{})}};
function phoneSet(){
  const n=upN(),li=[STAND?'Running as an app from your Home Screen.':'Running in a browser.',OLDBAR?'The top of the screen looks blurred because this icon was added before a fix. When it says All changes saved, remove the icon and add it again from Safari.':'',kept?'This device has agreed to keep your saved data.':kept===false?'This device may clear saved data if space runs low. Anything shared through Firebase is safe.':'',n?pl(n,'photo')+' waiting to upload.':CLOUD?'No photos waiting to upload.':'','Version '+APPV.split('-')[1]+'.'].filter(Boolean);
  $('phl').innerHTML=li.map(x=>`<li>${E(x)}</li>`).join('');$('phi').hidden=STAND;$('chk').hidden=!reg;bmSet();
}
function phoneInit(){
  OLDBAR=STAND&&IOS&&innerHeight>innerWidth&&topInset()>30;document.documentElement.classList.toggle('oldbar',OLDBAR);
  swStart();keepData(STAND);upLoad().catch(()=>{});
  $('tabbar').addEventListener('click',e=>{if(e.target.closest('a[aria-current]')?.hash==='#'+view)scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})});
  document.addEventListener('click',e=>{if(!e.target.closest('#tabbar,#moremenu')||e.target.closest('#moremenu a'))moreMenu(false)});
}

/* ---------- maps and the wheel ---------- */
// The wheel zooms any map under the cursor. When a page scroll carries a map under the cursor, the page keeps scrolling until you pause.
let wOut=0;addEventListener('wheel',e=>{const t=Date.now(),on=e.target.closest?.('.pmx,.smp,.umap,.dm,.gbig,#map,#gmap,.bmp');if(on&&t-wOut>220)return;if(on)e.stopPropagation();wOut=t},{capture:true,passive:true});

/* ---------- the title bar ---------- */
// It stays at the top while you scroll, and everything else that sticks sits below it. Phones keep their tabs along the bottom instead.
const hdBar=()=>{const h=document.querySelector('header:has(.bar1)'),on=getComputedStyle(document.getElementById('tabbar')).display==='none'&&innerHeight>480&&!h.classList.contains('stepping');document.documentElement.classList.toggle('hdon',on);document.documentElement.style.setProperty('--hd',(on?h.offsetHeight:0)+'px')};
new ResizeObserver(hdBar).observe(document.querySelector('header:has(.bar1)'));addEventListener('resize',hdBar);hdBar();
