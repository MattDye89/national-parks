// Photos for each park: yours first, then the Park Service's, then Wikipedia's, each labeled with the spot it shows.
// Swipe through them on the park's page, or press one to see it large and keep swiping.
const GLC='parks27gal';let GLK={};try{GLK=JSON.parse(localStorage.getItem(GLC)||'{}')||{}}catch{}
for(const k in GLK)if(!GLK[k]?.L||Date.now()-GLK[k].t>45*864e5)delete GLK[k];
// Park Service titles can start with a file number, like "04_Jordan Pond". Only the words are shown.
const picName=t=>String(t||'').replace(/^\s*(?:\d+\s*_+|_+)[\s_]*(?:\d+_+)*/,'').replace(/_+/g,' ').replace(/\s+/g,' ').trim();
const gwant=new Set(),gpos={};let GV=null;
const NOPIC=/\b(map|logo|seal|flag|diagram|plan of|school|high school|census|cemetery|bombing|district|representatives|senate|airport|college)\b/i;
async function parkPics(k){
  if(HOSTED||!navigator.onLine)return GLK[k]?.L||[];const id=k+(SET.nps?'+':'');if(GLK[id])return GLK[id].L;const p=PARKS[k],out=[],have=new Set();let ok=true;
  const put=x=>{const f=flat(x.t);if(!x.t||have.has(f)||out.length>=16)return;have.add(f);out.push(x)};
  if(SET.nps)try{for(const x of (await npsGet('parks?limit=3&parkCode='+code(k))).data?.flatMap(d=>d.images||[])||[]){const u=web(String(x.url||'').replace(/^http:/,'https:'));if(u)put({u:/^https:\/\/www\.nps\.gov\/common\/uploads\/[^?]+$/.test(u)?u+'?maxwidth=1300&autorotate=false':u,t:str(picName(x.title)||x.altText,90),d:str(x.caption,220),c:str(x.credit,80)||'National Park Service'})}}catch{ok=false}
  try{const j=await grab(WP+`&generator=search&gsrlimit=50&gsrsort=incoming_links_desc&gsrsearch=${encodeURIComponent(`nearcoord:35km,${p.lat.toFixed(3)},${p.lon.toFixed(3)} ${BOX}`)}&prop=pageimages|coordinates|description&piprop=thumbnail|name&pithumbsize=1280&pilimit=max&colimit=max`);
    for(const g of j.query?.pages||[]){const c=g.coordinates?.[0],u=g.thumbnail?.source;if(!c||!u||!/^https:\/\/[a-z]+\.wikimedia\.org\//.test(u)||/\.svg/i.test(u)||NOPIC.test(g.title+' '+(g.description||''))||unitAt(c.lat,c.lon)?.park!==k||/National Park$/.test(g.title))continue;put({u,t:str(g.title.replace(/ \([^)]*\)$/,'').replace(/, [A-Z][a-z]+$/,''),90),d:'',c:'Wikipedia',f:str(g.pageimage,200)})}}catch{ok=false}
  if(ok&&out.length){GLK[id]={t:Date.now(),L:out};try{localStorage.setItem(GLC,JSON.stringify(GLK))}catch{}}return out;
}
const ownLabel=(e,p)=>p.cap||e.places[0]?.n||e.place||e.title||'Our photo';
const ownShots=k=>allPics().filter(x=>x.e.parks.includes(k)).map(x=>{const e=picDoc(x.e.id),p=e.photos[+x.k.split(':')[1]];return {id:p.id,k:x.k,t:ownLabel(e,p),d:'',c:[picWhere(e,p).town,longDate(toD(e.date))+(e.by?', by '+e.by:'')].filter(Boolean).join(' · ')}});
const shotImg=(x,big)=>x.id?`<img data-img="${big?'photos':'thumbs'}/${x.id}"${big?'':` data-full="photos/${x.id}"`} alt="${E(x.t)}">`:`<img src="${E(x.u)}" alt="${E(x.t)}" loading="lazy" referrerpolicy="no-referrer">`;
const parkGal=k=>`<div class="pcar" id="pcar" data-gk="${k}"><div class="pct" id="pct" tabindex="0" role="group" aria-label="Photos of ${E(PARKS[k].n)}"></div><p class="row pcb" id="pcb" hidden><button class="b sm" data-gs="-1" aria-label="Previous photo">‹</button><span class="m" id="pcn"></span><button class="b sm" data-gs="1" aria-label="Next photo">›</button></p></div>`;
function galFill(k){
  const el=$('pct');if(!el||$('pcar').dataset.gk!==k)return;const L=galFill.L=[...ownShots(k),...(GLK[k+(SET.nps&&!HOSTED?'+':'')]?.L||[]).map(x=>({...x,t:picName(x.t)||'Park photo'}))];$('pcar').hidden=!L.length&&!gwant.has(k);
  el.innerHTML=L.length?L.map((x,i)=>`<button class="pcs" data-gv="${i}" aria-label="Open photo: ${E(x.t)}">${shotImg(x)}<span><b>${E(x.t)}</b><small>${E(x.c)}</small></span></button>`).join(''):'<p class="m">Finding photos</p>';
  $('pcb').hidden=L.length<2;el.scrollLeft=gpos[k]||0;el.onscroll=()=>{gpos[k]=el.scrollLeft;galCount()};galCount();hydrate();
}
const galStep=()=>{const a=$('pct')?.children;return a?.length>1?a[1].offsetLeft-a[0].offsetLeft:1},galAt=()=>Math.round(($('pct')?.scrollLeft||0)/galStep());
const galCount=()=>{const n=galFill.L?.length||0,el=$('pct');if($('pcn')&&el)$('pcn').textContent=`${el.scrollLeft+el.clientWidth>=el.scrollWidth-4&&n?n:galAt()+1} of ${n}`};
function galMount(k){galFill(k);if(HOSTED||GLK[k+(SET.nps?'+':'')]||gwant.has(k))return;gwant.add(k);galFill(k);parkPics(k).catch(()=>[]).then(()=>{gwant.delete(k);galFill(k)})}

/* ---------- the large view ---------- */
// The photo fills the screen, over a soft blur of itself. Only the pictures around the one you're on are kept loaded.
function galOpen(L,i){
  GV={L,i,on:new Set()};$('vtrack').innerHTML=L.map((x,n)=>`<figure data-vi="${n}"></figure>`).join('');$('vdlg').classList.remove('bare');if(!$('vdlg').open)$('vdlg').showModal();
  const t=$('vtrack');t.style.scrollBehavior='auto';t.scrollLeft=i*t.clientWidth;t.style.scrollBehavior='';galSay(i);t.focus({preventScroll:true});
}
function galLoad(i){
  const F=$('vtrack').children;for(const n of [...GV.on])if(Math.abs(n-i)>2){GV.on.delete(n);F[n].innerHTML=''}
  for(let n=Math.max(0,i-2);n<=Math.min(GV.L.length-1,i+2);n++){if(GV.on.has(n))continue;GV.on.add(n);const x=GV.L[n],f=F[n],G=GV;f.innerHTML=`<img class="vbg" alt="" aria-hidden="true"><img class="vim" alt="${E(x.t)}" referrerpolicy="no-referrer">`;const [bg,im]=f.children,now=()=>GV===G&&im.isConnected;
    if(!x.id){im.src=bg.src=x.u;continue}
    imgGet('thumbs/'+x.id).then(s=>{if(!s||!now())return;bg.src=s;if(!im.src){im.src=s;f.classList.add('soft')}});
    imgGet('photos/'+x.id).then(async s=>{if(!now())return;if(!s){f.classList.add('low');if(GV&&galNow()===n)galSay(n);return}const pre=new Image();pre.src=s;try{await pre.decode()}catch{}if(!now())return;im.src=s;f.classList.remove('soft')})}
}
const galNow=()=>{const t=$('vtrack');return Math.max(0,Math.min((GV?.L.length||1)-1,Math.round(t.scrollLeft/Math.max(1,t.clientWidth))))};
function galSay(at){
  if(!GV)return;const i=typeof at==='number'?at:galNow(),x=GV.L[i];if(!x)return;GV.i=i;galLoad(i);const low=$('vtrack').children[i].classList.contains('low');
  $('vcap').innerHTML=`<b>${E(x.t)}</b>${x.d&&x.d!==x.t?`<span>${E(x.d)}</span>`:''}<small>${x.f?`<a href="https://en.wikipedia.org/wiki/File:${encodeURIComponent(x.f)}" target="_blank" rel="noopener">Photo: Wikipedia</a>`:E(x.c)}${low?' The full-size copy hasn\'t reached this device yet.':''}</small>`;
  $('vn').textContent=`${i+1} of ${GV.L.length}`;$('vn').hidden=GV.L.length<2;$('vp').hidden=i<1;$('vx1').hidden=i>=GV.L.length-1;$('vedit').hidden=!x.k;$('vedit').textContent=x.k&&HUB.log[x.k.split(':')[0]]?'Open entry':'Edit';
}
const galGo=d=>{const t=$('vtrack');t.scrollTo({left:Math.max(0,Math.min(GV.L.length-1,galNow()+d))*t.clientWidth,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};
function galInit(){
  const t=$('vtrack'),d=$('vdlg');t.addEventListener('scroll',()=>{if(GV&&galNow()!==GV.i)galSay()},{passive:true});
  d.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();galGo(1)}else if(e.key==='ArrowLeft'){e.preventDefault();galGo(-1)}});
  d.addEventListener('close',()=>{GV=null;t.innerHTML=''});
  t.addEventListener('click',()=>d.classList.toggle('bare'));   // press the photo to hide the words, press again to bring them back
  addEventListener('resize',()=>{if(GV)t.scrollLeft=GV.i*t.clientWidth});
}
function galClick(b,D){
  if(D.gv!==undefined){galOpen(galFill.L,+D.gv);return true}if(D.gs){$('pct').scrollBy({left:+D.gs*galStep(),behavior:'smooth'});return true}
  if(D.sgv!==undefined){const s=sgL[+D.sgv],L=sgShots(s);if(L.length)galOpen(L,0);return true}return false;
}
const GVACT={vp:()=>galGo(-1),vx1:()=>galGo(1),vclose:()=>$('vdlg').close(),vedit:()=>{const id=GV?.L[GV.i]?.k?.split(':')[0];if(!id)return;$('vdlg').close();if($('fnd').open)$('fnd').close();HUB.pics[id]?openPics(HUB.pics[id]):openEntry(HUB.log[id])}};
