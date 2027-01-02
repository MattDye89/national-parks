// Adding and correcting places, putting them in order by dragging, and how pop-ups open and close.

/* ---------- finding a place ---------- */
// Coordinates, or a full link copied from Google Maps or Apple Maps, give the exact spot
function ptOf(q){
  let m=q.match(/^\s*(-?\d{1,2}\.\d+)\s*°?\s*[, ]\s*(-?\d{1,3}\.\d+)\s*°?\s*$/),n='';
  if(!m&&/^https?:\/\//i.test(q)){m=q.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)||q.match(/[?&](?:q|ll|sll|query|coordinate|center|destination|daddr)=(?:loc:)?(-?\d+\.\d+)(?:,|%2C)(-?\d+\.\d+)/i)||q.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    try{n=decodeURIComponent((q.match(/\/place\/([^/@?]+)\//)||q.match(/[?&]name=([^&]+)/)||[])[1]||'').replace(/\+/g,' ')}catch{}if(/^[-\d., °'"NSEW]+$/.test(n))n=''}
  const lat=m&&+m[1],lon=m&&+m[2];return m&&Math.abs(lat)<=90&&Math.abs(lon)<=180?{lat:+lat.toFixed(5),lon:+lon.toFixed(5),n:str(n,80)}:null;
}
const shortMap=q=>/^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|g\.co\/|maps\.apple\/)/i.test(q);
// How well a result fits: the words asked for come first, then how close it is to the rest of the day
const fitOf=(q,o)=>{const W=plainTxt(q).split(/\s+/).filter(Boolean),t=plainTxt(o.n+' '+o.a);return W.filter(x=>t.includes(x)).length/Math.max(1,W.length)-.04*Math.max(0,plainTxt(o.n).split(/\s+/).filter(x=>!W.includes(x)).length)-.3*Math.min(1,o.d/600)};
// Every match for some words around a point. area keeps it to the part of the map you're looking at.
async function seek(q,c,{day=[],area=null,quick=false}={}){
  if(gFind())try{return quick?await gType(q,c):await gText(q,c,{day,area})}catch(e){gfFail(e)}
  const out=[];let bad=0;
  const put=(n,a,lat,lon,k)=>{if(!n||!Number.isFinite(lat)||area&&!inBox({lat,lon},area)||out.some(o=>crow(o,{lat,lon})<.05&&(flat(o.n)===flat(n)||!o.a)))return;out.push({n:str(n,80),a,lat:+lat.toFixed(5),lon:+lon.toFixed(5),k,d:crow(c,{lat,lon}),near:day.map(x=>[crow(x,{lat,lon}),x.n]).sort((x,y)=>x[0]-y[0])[0]})};
  const ask=async t=>{try{const L=quick?await geo('api/?q='+encodeURIComponent(t)+`&lat=${c.lat.toFixed(3)}&lon=${c.lon.toFixed(3)}&zoom=10&limit=8&lang=en`):await named(t,c,12,15,true);for(const f of L){const p=f.properties;if(!/^(US|CA|MX)?$/.test(p.countrycode||''))continue;put(p.name||[p.housenumber,p.street].filter(Boolean).join(' '),fixAddr(p),at2(f).lat,at2(f).lon,p.name?kindOf(p):'')}}catch{bad++}};
  await ask(q);
  if(!quick){
    // Stores and restaurants are often clearer in the map data itself, so look for the name around here too
    const w=q.replace(/[^\p{L}\p{N} ]/gu,' ').trim().split(/\s+/).filter(x=>x.length>2).sort((a,b)=>b.length-a.length)[0];
    if(w&&(area||out.filter(o=>crow(o,c)<30).length<4))try{const at=area?`(${[area.s,area.w,area.n,area.e].map(v=>v.toFixed(4)).join()})`:`(around:40000,${c.lat.toFixed(4)},${c.lon.toFixed(4)})`,j=await grab(OVER+'?data='+encodeURIComponent(`[out:json][timeout:20];nwr[name~"${w}",i][~"^(shop|amenity|tourism|leisure|historic|natural|place|highway)$"~"."]${at};out center tags 40;`));for(const e of j.elements||[]){const g=e.tags||{};if(/^(primary|secondary|tertiary|residential|service|motorway|trunk|unclassified)/.test(g.highway||''))continue;put(g.name,[[g['addr:housenumber'],g['addr:street']].filter(Boolean).join(' '),g['addr:city']||nearTown(e.lat??e.center?.lat,e.lon??e.center?.lon)].filter(Boolean).join(', '),e.lat??e.center?.lat,e.lon??e.center?.lon,'')}}catch{bad++}
    // Still nothing: try again with fewer of the words, since one wrong word can hide the right place
    if(!out.length&&!area){const s=q.split(/\s+/),T=[...new Set([q.split(',')[0].trim(),s.slice(0,-1).join(' '),s.slice(1).join(' ')])].filter(t=>t.length>3&&t!==q);for(const t of T.slice(0,2)){if(out.length)break;await ask(t)}}
  }
  // A pharmacy or tire center inside the store you asked for is the same stop
  const sc=o=>o.sc??=fitOf(q,o);
  return {L:out.filter(o=>!out.some(z=>z!==o&&crow(z,o)<.35&&plainTxt(o.n).startsWith(plainTxt(z.n)+' ')&&sc(z)>=sc(o))).sort((a,b)=>sc(b)-sc(a)||a.d-b.d).slice(0,10),bad};
}
const milesFrom=r=>r.near?`${r.near[0]<10?r.near[0].toFixed(1):N(Math.round(r.near[0]))} miles from ${r.near[1]}`:r.d<900?`${r.d<10?r.d.toFixed(1):N(Math.round(r.d))} miles away`:'';

/* ---------- matches while you type ---------- */
// Each box says where to look around, what else is on that day, and what to do with the place you choose
const FINDIN={
  'l-pn':{near:()=>formNear()||PTS.home,day:()=>form?.places.filter(p=>p.lat!==null)||[],kind:()=>$('l-pk').value,put:o=>addSpot(o,true),park:k=>{if(!form.parks.includes(k)){form.parks.push(k);chips()}toast(PARKS[k].n+' is a national park, so it went under parks.')}},
  'da-n':{near:()=>{const s=dayNow().r.s;return {lat:s.lat,lon:s.lon,n:s.n}},day:()=>dayItems(dayNow()).filter(x=>!bed(x)&&x.lat!=null),kind:()=>$('da-c').value,put:o=>addDay(dayNow(),o.n,{c:o.c,lat:o.lat,lon:o.lon,...gid(o)},true)}
};
FINDIN['dw-n']={near:()=>{const D=dayNow(),a=dayFrom(D),b=onWay(D)?D.r.s:homeTo(D);return between(a,b,.5)},day:()=>dayItems(dayNow()).filter(x=>!bed(x)&&x.lat!=null),kind:()=>'',put:o=>wayPut(o)};
// The address of your own place to stay. A match fills the window in, and nothing is saved until you press Save.
FINDIN['my-a']={near:()=>{const s=dayNow().r.s;return {lat:s.lat,lon:s.lon,n:s.n}},day:()=>[],kind:()=>'',take:o=>ownTake(o)};
FINDIN['ta-n']={near:()=>tNear(HUB.log[tAdd]),day:()=>tPins(HUB.log[tAdd]),kind:()=>'',put:o=>tripPut(o)};
FINDIN['e-q']={near:()=>PARKS[$('e-park').value]||PTS.home,day:()=>[],kind:()=>'',put:o=>sePut(o)};
let SGN=null;const noLook=()=>HOSTED||!navigator.onLine;
const parkNamed=t=>Object.values(PARKS).find(p=>[p.n,p.n+' National Park'].some(x=>x.toLowerCase()===t.toLowerCase()));
function sgShut(){SGN&&clearTimeout(SGN.t);SGN=null;$('sgl0')?.remove()}
function sgType(inp){
  const id=inp.id,C=FINDIN[id],q=inp.value.trim();if(!C||q.length<2){sgShut();return}
  if(!SGN||SGN.id!==id)SGN={id,L:[],q:''};clearTimeout(SGN.t);SGN.q=q;SGN.pk=C.park&&q.length>2?Object.values(PARKS).filter(p=>flat(p.n).startsWith(flat(q))).slice(0,2):[];sgDraw0();
  if(q.length<(gFind()?2:3)||noLook())return;const S=SGN;SGN.t=setTimeout(async()=>{if(SGN!==S||S.q!==q)return;S.busy=true;sgDraw0();const c=C.near(),r=await seek(q,c,{day:C.day(),quick:true});if(SGN!==S||S.q!==q)return;S.busy=false;S.L=r.L.slice(0,6);S.g=r.g;sgDraw0()},gFind()?220:320);
}
function sgDraw0(){
  const inp=$(SGN.id);if(!inp)return sgShut();let b=$('sgl0');if(!b){b=document.createElement('div');b.id='sgl0'}if(b.previousElementSibling!==inp.closest('.spa'))inp.closest('.spa').after(b);const q=E(SGN.q);
  b.innerHTML=SGN.pk.map(p=>`<button type="button" data-fnk="${p.id}"><i style="background:var(--green)"></i><span><b>${E(p.n)}</b><small>National park</small></span></button>`).join('')+SGN.L.map((r,i)=>`<button type="button" data-fni="${i}"><i style="background:${KIND[r.k||'poi'][2]}"></i><span><b>${E(r.n)}</b><small>${E([r.a,milesFrom(r)].filter(Boolean).join(' · '))}</small></span></button>`).join('')+(SGN.busy&&!SGN.L.length?'<p class="m">Looking</p>':'')+(SGN.g&&SGN.L.length?'<p class="gatt" translate="no">Google Maps</p>':'')+(FINDIN[SGN.id].take?SGN.L.length||SGN.busy||SGN.q.length<4?'':'<p class="m">No match yet. You can still save it as you typed it.</p>':`<button type="button" class="alt" data-fnf="1"><span>See matches for “${q}” on a map</span></button><button type="button" class="alt" data-fnn="1"><span>Add “${q}” without a location</span></button>`);
}
async function sgTake(id,o){if(FINDIN[id].take){FINDIN[id].take(o);return}const C=FINDIN[id],k=C.kind();$(id).value='';sgShut();if(o.p)try{o=await gSpot(o)}catch(e){gfFail(e);pickNew(o.n,{near:C.near(),day:C.day(),kind:k,put:C.put});return}C.put({n:str(o.n,80),c:k&&k!=='poi'?k:o.k||'poi',lat:o.lat??null,lon:o.lon??null,...gid(o)})}
// The Add button, or Enter: open the map with the matches, so the right one is always your choice
function sgGo(id){
  const inp=$(id),q=inp.value.trim(),C=FINDIN[id];if(C.take){if(q)ownLook(q);return}if(!q){inp.focus();return}const pk=C.park&&parkNamed(q);if(pk){inp.value='';sgShut();C.park(pk.id);return}
  if(noLook()){sgTake(id,{n:q});return}const kind=C.kind();inp.value='';sgShut();pickNew(q,{near:C.near(),day:C.day(),kind,put:C.put});
}
function pickClick(b,D){
  if(D.fni!==undefined){const r=SGN?.L[+D.fni];if(r)sgTake(SGN.id,r);return true}if(D.fnk){const C=SGN&&FINDIN[SGN.id];if(C){$(SGN.id).value='';sgShut();C.park(D.fnk)}return true}
  if(D.fnf){if(SGN)sgGo(SGN.id);return true}if(D.fnn){if(SGN)sgTake(SGN.id,{n:SGN.q});return true}
  if(D.addto!==undefined){tripAdd(D.addto);return true}if(D.tapick){tripPick();return true}if(D.tbed){tripBed(D.tbed);return true}
  return false;
}
document.addEventListener('input',e=>{if(FINDIN[e.target.id])sgType(e.target)});
document.addEventListener('keydown',e=>{if(!FINDIN[e.target.id])return;if(e.key==='Enter'){e.preventDefault();e.stopPropagation();sgGo(e.target.id)}else if(e.key==='Escape'&&SGN){e.preventDefault();e.stopPropagation();sgShut()}},true);
// Pressing elsewhere closes the list, once the press is over, so the button being pressed doesn't slide out from under the finger
for(const ev of ['pointerup','pointercancel'])document.addEventListener(ev,e=>{const S=SGN;if(S&&!e.target.closest?.('#sgl0,.spa'))setTimeout(()=>{if(SGN===S)sgShut()},60)});

/* ---------- dragging into order ---------- */
// Anything marked data-si inside a data-sort box can be dragged. A finger holds for a moment first, so scrolling still works.
const SORT={
  form:o=>{form.places=o.map(i=>form.places[i]);formDirty();spotRows()},
  day:o=>dayOrder(o),
  log:async(o,id)=>{const e=HUB.log[id];if(!e)return;const was=e.places,P=o.map(i=>was[i]).filter(Boolean);if(P.length!==was.length)return render();await hubSet('log',id,{...e,places:P});render();toast('Order saved.',async()=>{const n=HUB.log[id];if(n){await hubSet('log',id,{...n,places:was});render()}})}
};
let cd=null;
const sortKin=b=>[...b.querySelectorAll('[data-si]')].filter(x=>x.closest('[data-sort]')===b);
function sortDone(box,was){const o=sortKin(box).map(x=>x.dataset.si);if(o.join('|')===was.join('|'))return;const [k,id]=box.dataset.sort.split(':');SORT[k](k==='day'?o:o.map(Number),id)}
function sortLift(){
  const c=cd,r=c.it.getBoundingClientRect();clearTimeout(c.t);c.on=true;c.was=sortKin(c.box).map(x=>x.dataset.si);c.dx=c.x-r.left;c.dy=c.y-r.top;const g=c.g=c.it.cloneNode(true);g.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));g.classList.add('ghost');g.removeAttribute('data-si');g.style.width=r.width+'px';g.style.left=r.left+'px';g.style.top=r.top+'px';
  (c.it.closest('dialog')||document.body).append(g);c.it.classList.add('lift');document.body.classList.add('drag');navigator.vibrate?.(12);c.raf=requestAnimationFrame(sortRoll);
}
function sortMove(){
  const c=cd;c.g.style.left=c.x-c.dx+'px';c.g.style.top=c.y-c.dy+'px';const K=sortKin(c.box),me=K.indexOf(c.it);
  let o=document.elementFromPoint(c.x,c.y)?.closest('[data-si]');if(!o||!K.includes(o))o=K.find(k=>{const r=k.getBoundingClientRect();return c.y>=r.top&&c.y<=r.bottom&&c.x>=r.left-8&&c.x<=r.right+8});
  if(!o||o===c.it){if(!o||o===c.it)c.last=null;return}if(o===c.last)return;c.last=o;K.indexOf(o)>me?o.after(c.it):o.before(c.it);
}
// Rolls the page when you drag toward its edge, not when the thing you picked up was already there
function sortRoll(){if(!cd?.on)return;const d=cd.it.closest('dialog'),r=d?d.getBoundingClientRect():{top:parseFloat(document.documentElement.style.getPropertyValue('--hd'))||0,bottom:innerHeight},m=cd.y-cd.y0,s=cd.y<r.top+50&&m<-14?-9:cd.y>r.bottom-60&&m>14?9:0;if(s){d?d.scrollTop+=s:scrollBy(0,s);sortMove()}cd.raf=requestAnimationFrame(sortRoll)}
function sortEnd(ok){
  const c=cd;if(!c)return;cd=null;clearTimeout(c.t);if(!c.on)return;cancelAnimationFrame(c.raf);c.g.remove();c.it.classList.remove('lift');document.body.classList.remove('drag');supp=true;setTimeout(()=>supp=false,60);
  if(ok)sortDone(c.box,c.was);else{const by=new Map(sortKin(c.box).map(x=>[x.dataset.si,x])),end=document.createComment('');[...by.values()].at(-1).after(end);for(const i of c.was)end.before(by.get(i));end.remove()}
}
document.addEventListener('pointerdown',e=>{
  const it=e.target.closest('[data-si]'),box=it?.closest('[data-sort]');if(!box||e.button||cd||sortKin(box).length<2||e.target.closest('.itf,input,select,textarea,a,.unx,.itc'))return;const grip=e.target.closest('.grip');
  cd={it,box,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,id:e.pointerId,on:false,hold:e.pointerType!=='mouse'&&!grip};if(grip)e.preventDefault(),grip.focus({preventScroll:true});if(cd.hold)cd.t=setTimeout(()=>{if(cd&&!cd.on)sortLift()},260);
});
addEventListener('pointermove',e=>{if(!cd||e.pointerId!==cd.id)return;cd.x=e.clientX;cd.y=e.clientY;if(!cd.on){if(Math.hypot(cd.x-cd.x0,cd.y-cd.y0)<6)return;if(cd.hold){sortEnd(false);return}sortLift()}e.preventDefault();sortMove()},{passive:false});
addEventListener('pointerup',e=>{if(cd&&e.pointerId===cd.id)sortEnd(true)});addEventListener('pointercancel',e=>{if(cd&&e.pointerId===cd.id)sortEnd(false)});
document.addEventListener('touchmove',e=>{if(cd?.on)e.preventDefault()},{passive:false});document.addEventListener('contextmenu',e=>{if(cd||e.target.closest?.('[data-sort] [data-si]')&&TOUCH.matches)e.preventDefault()});
// With a keyboard: arrow keys on a place move it
document.addEventListener('keydown',e=>{
  if(cd?.on&&e.key==='Escape'){e.preventDefault();sortEnd(false);return}
  if(!/^Arrow/.test(e.key)||!e.target.closest)return;const it=e.target.closest('[data-si]'),box=it?.closest('[data-sort]');if(!box||e.target.closest('.itf,input,select,textarea'))return;const K=sortKin(box),i=K.indexOf(it),j=i+(/Left|Up/.test(e.key)?-1:1);e.preventDefault();if(!K[j])return;
  const was=K.map(x=>x.dataset.si),sort=box.dataset.sort,name=it.dataset.sn;j>i?K[j].after(it):K[j].before(it);sortDone(box,was);
  const back=()=>{const b=[...document.querySelectorAll('[data-sort]')].find(b=>b.dataset.sort===sort),n=b&&sortKin(b).find(x=>x.dataset.sn===name);(n?.matches('button')?n:n?.querySelector('button'))?.focus({preventScroll:true})};back();setTimeout(back,30);
});
// The day's plan in a new order. A stop dropped beside ones for the way there or the way home joins them.
function dayOrder(o){
  const d=dayNow(),L=dayItems(d).filter(x=>!bed(x)),was=L.map(x=>x.i),by=new Map(L.map(x=>[x.i,x])),k=d.r.s.k;if(o.length!==was.length)return render();
  let mv=o.find((i,n)=>i!==was[n]);for(const i of o){const a=was.filter(x=>x!==i),b=o.filter(x=>x!==i);if(a.join()===b.join()){mv=i;break}}
  const at=o.indexOf(mv),dn=at>was.indexOf(mv),z=by.get(o[at+(dn?-1:1)]),x=by.get(mv);
  commit(()=>{const s=find(k).s;s.x={...s.x};o.forEach((i,n)=>s.x[i]={...s.x[i],o:n+1});if(z&&lane(z)!==lane(x)){const l=lane(z),m=s.x[mv];if(l===1&&m.w>=0)delete m.rt;else if(l!==1)m.rt=l===0?1:2}});
}

/* ---------- pop-ups ---------- */
const TOUCH=matchMedia('(pointer:coarse)');
// On a phone or tablet nothing you type into is chosen for you, so the keyboard stays down until you press a box
const typed0=el=>el?.matches?.('textarea,input:not([type=checkbox],[type=radio],[type=file],[type=range],[type=button])');
{const show=HTMLDialogElement.prototype.showModal,foc=HTMLElement.prototype.focus,sel=HTMLInputElement.prototype.select;
  HTMLDialogElement.prototype.showModal=function(){const h=this.querySelector('h2');if(TOUCH.matches&&h){h.tabIndex=-1;h.autofocus=true}delete this.dataset.typed;show.call(this);if(TOUCH.matches&&h&&typed0(document.activeElement))foc.call(h,{preventScroll:true})};
  HTMLElement.prototype.focus=function(o){if(TOUCH.matches&&typed0(this)&&document.activeElement!==this&&!focus0.ok)return;foc.call(this,o)};
  HTMLInputElement.prototype.select=function(){if(TOUCH.matches&&document.activeElement!==this)return;sel.call(this)}}
const focus0={ok:false};   // a page redraw puts the cursor back in the box you were already typing in
// Pressing beside a pop-up does what its Cancel or Close button does. If you typed something, it checks first.
const OUT={myd:'my-x',rwd:'rw-x',omnd:'omn-x',boxd:'bx-x',rcd:'rc-x',bgd:'bg-x',pcd:'pc-x',trd:'tr-x',pkd:'pk-x',sgd:'e-cancel',phd:'ph-cancel',ibx:'ib-done',ppd:'pp-cancel',pvd:'pv-x',bookd:'book-x',pbd:'pbd-x',pbx:'pb-x',bkd2:'bs-x',pst:'pst-x',pgm:'pgm-x',lod:'lod-x',shd:'sh-x',bmd:'bm-x',add:'addx',gdlg:'gx',linkd:'linkx',named:'nx',fnd:'fndx',deld:'dno',ldlg:'l-cancel',xdlg:'fx-cancel',jdlg:'j-later',tdlg:'t-cancel',sdlg:'s-cancelb',gdlg2:'g-cancel',fdlg:'pfx',hdlg:'h-cancel',qdlg:'qno',bkd:'bk-x',outd:'ou-x',omd:'om-x'},KEEP=new Set(['sgd','phd','ppd','ldlg','tdlg','sdlg','hdlg','gdlg2']);
const outside=(d,e)=>{const r=d.getBoundingClientRect();return e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)};let downOut=null;
const formDirty=()=>{const d=form&&[...document.querySelectorAll('dialog[open]')].find(d=>KEEP.has(d.id));if(d)d.dataset.typed='1';keepDraft()};
function leaveDlg(d){const go=()=>$(OUT[d.id]).click();if(KEEP.has(d.id)&&(d.dataset.typed||form?.added?.length))sure('Leave without saving?','What you typed or added here hasn\'t been saved.',go,'Leave');else go()}
document.addEventListener('pointerdown',e=>{const d=e.target.closest?.('dialog');downOut=d&&outside(d,e)?d:null},true);
document.addEventListener('click',e=>{
  const d=e.target;if(d instanceof HTMLDialogElement&&d===downOut&&outside(d,e)&&OUT[d.id]){downOut=null;leaveDlg(d);return}
  // The sheet with a stop's details on a phone, and the small card on the planner map, close the same way
  const pk=$('park');if(low.matches&&pk.classList.contains('open')&&!d.closest?.('#park,dialog,#toast,[data-sel],[data-go],#popd')&&d.isConnected)pk.classList.remove('open');
  if(pop&&d.isConnected&&!d.closest?.('#pop,[data-go],[data-sel]')){pop=null;placePop()}
});
document.addEventListener('input',e=>{const d=e.target.closest?.('dialog');if(d&&KEEP.has(d.id))d.dataset.typed='1'});
