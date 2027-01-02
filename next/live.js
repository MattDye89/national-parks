// Where you are on a trip, as it happens: a dot on the trip's maps, the miles and time to the next stop, and stops that tick themselves off.
// A phone only tells a website where it is while the site is on the screen, so this picks up again each time Trip Hub is opened.
// Your place stays on this device. Only if you switch sharing on does the latest spot, never the path, go to the account the two of you share.
const LVK='next27live',LV0={trip:'',on:false,share:false,me:null,done:{}};
let LV={...LV0};
const lvSave=()=>gset(LVK,JSON.stringify(LV)),LVO={};   // LVO: the other person's latest spot, by account
const LVS={at:0,pub:0,pubAt:null,keep:null,wl:null,C:new Map()};
// Asked many times while drawing, so the answer is kept until this turn is over
let lvT;const lvTrip=()=>{if(lvT===undefined){const T=todayDay();lvT=T&&!T.soon?T:null;setTimeout(()=>lvT=undefined)}return lvT};
const lvOn=()=>!HOSTED&&LV.on&&!!LV.trip&&lvTrip()?.p.id===LV.trip;
const LVOLD=12*36e5;
const lvOther=pid=>Object.values(LVO).filter(x=>x.trip===pid&&Date.now()-x.t<LVOLD).sort((a,b)=>b.t-a.t)[0]||null;
// Whose spot the numbers follow: yours while you're tracking, otherwise the person who is sharing theirs
function lvWho(pid){if(lvOn()&&LV.trip===pid)return LV.me?{...LV.me,mine:true,done:LV.done}:null;const o=lvOther(pid);return o?{...o,mine:false}:null}

/* ---------- finding a spot along a road ---------- */
// Lines joined end to end, with the miles counted along them. mi gives the real length of each line when it's known.
function lvCum(lines,mi){const S=[];let n=0;lines.forEach((l,i)=>{const w=[];let g=0;for(let j=1;j<l.length;j++){const d=crow(l[j-1],l[j]);w.push(d);g+=d}const f=mi?.[i]&&g?mi[i]/g:1;for(let j=1;j<l.length;j++){S.push({i,j,a:l[j-1],b:l[j],n,w:w[j-1]*f});n+=w[j-1]*f}});return {S,len:n,lines}}
// The nearest point to p. Roads are often driven twice, so among points about as near, choose picks the one that fits the day.
function lvAt(C,p,choose){
  const kx=Math.cos(rad(p.lat))*69.1,R=[];let m=1/0;for(const s of C.S){const ax=(s.a.lon-p.lon)*kx,ay=(s.a.lat-p.lat)*69.1,bx=(s.b.lon-s.a.lon)*kx,by=(s.b.lat-s.a.lat)*69.1,q=bx*bx+by*by,t=q?Math.max(0,Math.min(1,-(ax*bx+ay*by)/q)):0,d=Math.hypot(ax+bx*t,ay+by*t);if(d<m)m=d;R.push([d,s.n+s.w*t,s,t])}
  const G=R.filter(r=>r[0]<=m+.25);if(!G.length)return null;const r=choose(G.map(r=>({d:r[0],n:r[1],s:r[2],t:r[3]})),m);return r&&{d:r.d,n:r.n,s:r.s,t:r.t,i:r.s.i,j:r.s.j};
}
const lvFrom=lo=>G=>G.find(r=>r.n>=lo-.3)||G.reduce((b,r)=>r.d<b.d?r:b);
// The line up to a point, as lines
function lvCut(lines,h){const o=lines.slice(0,h.i).filter(l=>l.length>1),l=lines[h.i].slice(0,h.j);const {a,b}=h.s;l.push({lat:a.lat+(b.lat-a.lat)*h.t,lon:a.lon+(b.lon-a.lon)*h.t});if(l.length>1)o.push(l);return o}

/* ---------- the day ---------- */
// A day's drive as one road with its stops placed along it
function lvDay(p,D){
  const c0=cur;cur=p.id;try{const d=planMap(D),sig=D.id+d.runs.map(r=>rkey(r)+(GR[rkey(r)]?'g':RT[rkey(r)]?'r':'')).join()+d.way.map(w=>w.k+w.n).join();const had=LVS.C.get(p.id+D.id);if(had?.sig===sig)return had;
    const C=lvCum(d.runs.map(runLine),d.runs.map(runMi));let at=0,a=d.runs[0]?.[0],mi=0,hr=0;const W=[];
    for(const w of d.way){if(!w.k)continue;const h=C.S.length?lvAt(C,w,lvFrom(at)):null;at=h?Math.max(at,h.n):at;W.push({k:w.k,n:w.n,c:w.c,lat:w.lat,lon:w.lon,at})}
    for(const r of d.runs)for(let i=1;i<r.length;i++){const g=leg(r[i-1],r[i]);mi+=g.mi;hr+=g.hr}
    const o={sig,D,C,W,real:d.runs.every(roadOf),len:C.len,v:mi&&hr?Math.max(18,Math.min(68,mi/hr)):50,runs:d.runs};LVS.C.set(p.id+D.id,o);if(LVS.C.size>40)LVS.C.delete(LVS.C.keys().next().value);return o}finally{cur=c0}
}
// Miles from the planned road before it counts as somewhere else. Until the real road has loaded the line is straight, so there's more room.
const lvTol=m=>m.real?{off:6,pass:1.5,past:1}:{off:30,pass:10,past:8};
function lvState(T,who){
  const {p,A}=T,i0=A.indexOf(T.D),done=who.done||{},isD=w=>done[w.k]>0,pos=m=>{const last=m.W.filter(isD).at(-1);return m.C.S.length?lvAt(m.C,who,lvFrom(last?last.at:0)):null};
  let i=i0,m=lvDay(p,A[i0]),h=pos(m);
  // Running a day behind or ahead of the plan: follow the day whose road you're really on
  if(!h||h.d>Math.max(15,lvTol(m).off))for(const j of [i0-1,i0+1]){if(!A[j])continue;const m2=lvDay(p,A[j]),h2=pos(m2);if(h2&&h2.d<3&&h2.d<(h?.d??99)){i=j;m=m2;h=h2}}
  const last=m.W.filter(isD).at(-1),on=!!h&&h.d<=lvTol(m).off,at=on?h.n:last?.at||0;let nx=m.W.find(w=>!isD(w)),mi=0,v=m.v;
  if(nx)mi=on?Math.max(0,nx.at-at):0;else{let add=on?m.len-at:0;for(let j=i+1;j<A.length&&j<i+4&&!nx;j++){const q=lvDay(p,A[j]);nx=q.W.find(w=>!isD(w));if(nx){mi=add+nx.at;v=q.v}else add+=q.len}}
  if(nx&&(!on||mi<crow(who,nx)))mi=crow(who,nx)*(on?1:1.22);
  return {T,p,i,D:A[i],m,h,on,at,nx,mi,hr:mi/v,left:m.W.filter(w=>!isD(w)).length};
}
const lvClock=(ms,x)=>{const t=Math.ceil(ms/3e5)*3e5,f=z=>new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:z}).replace(' AM',' a.m.').replace(' PM',' p.m.');let a=f(undefined);try{if(x.lon<-50){const b=f(tzAt(x.lat,x.lon));if(b!==a)return b+' local time'}}catch{}return a};
const lvMi=n=>n<.2?'less than a quarter mile':`${N(plain0(n))} ${plain0(n)===1?'mile':'miles'}`;
const lvAgo=t=>{const m=Math.floor((Date.now()-t)/6e4);return m<2?'just now':ago(t)};

/* ---------- each new spot ---------- */
// How close counts as being there. A park's pin is in the middle of it, and a town is wider than a diner.
const lvNear=w=>w.k.startsWith('s:')?PARKS[w.pid||'']?8:2:w.c==='town'?1.5:.3;
function lvFix(c,t){
  if(!lvOn()||c.accuracy>1500)return;const now=Date.now();if(LV.me&&now-LVS.at<2500)return;LVS.at=now;
  LV.me={lat:+c.latitude.toFixed(5),lon:+c.longitude.toFixed(5),acc:Math.round(c.accuracy||30),h:c.speed>1.5&&c.heading>=0?Math.round(c.heading):null,t:Math.min(now,t||now)};
  const T=lvTrip(),S=lvState(T,{...LV.me,done:LV.done});
  if(c.accuracy<=300){const W=S.m.W,ids=Object.fromEntries(S.p.trips[0].stops.map(s=>['s:'+s.k,s.id])),hit=[];Z=lvTol(S.m);let far=-1;
    W.forEach((w,i)=>{if(crow(LV.me,w)<lvNear({...w,pid:ids[w.k]})&&(!S.on||w.at<=S.at+12))far=Math.max(far,i);else if(S.h?.d<Z.pass&&S.at>w.at+Z.past)far=Math.max(far,i)});
    for(let i=0;i<=far;i++)if(!LV.done[W[i].k]){LV.done[W[i].k]=now;hit.push(W[i])}
    if(hit.length)toast(hit.length===1?`${hit[0].n} is checked off.`:`${pl(hit.length,'stop')} checked off, up to ${hit.at(-1).n}.`,()=>{for(const w of hit)LV.done[w.k]=-1;lvSave();lvDraw();lvPub(true)});
  }
  lvSave();lvDraw();lvPub();
}
function lvBad(code){if(code===1&&LV.on){LV.on=false;lvSave();lvPub(true);if(view==='home')render()}else if(LV.on){LVS.lost=true;lvHead()}}
function lvSet(on){
  const T=lvTrip();if(on){if(!T)return;if(!navigator.geolocation){toast('This device can\'t share its location.');return}if(LV.trip!==T.p.id)LV={...LV0,share:LV.share,trip:T.p.id};LV.on=true;LVS.lost=false}else{LV.on=false;if(DV.on)$('lvd').close()}
  lvSave();trLive();if(!on)lvPub(true);render();
}

/* ---------- letting the other person see it ---------- */
const lvId=()=>user&&String(user.uid||user.email||'').replace(/[^\w@.-]/g,'_');
// At most once a minute, and only when you've moved or ten minutes have gone by
// One at a time, so a spot on its way out can't land after the one that removes it
let lvQ=Promise.resolve();const lvPub=now=>lvQ=lvQ.then(()=>lvPub1(now)).catch(()=>{});
async function lvPub1(now){
  const id=lvId();if(!live||!id||!fb)return;const on=lvOn()&&LV.share&&!!LV.me,p='live/'+id;
  if(!on){if(LVS.pubAt||LVO.__mine){LVS.pubAt=null;delete LVO.__mine;try{await fb.db.update(p,()=>null)}catch{LVS.pubAt={}}}return}
  const t=Date.now(),l=LVS.pubAt;if(!now&&l&&(t-LVS.pub<6e4||crow(l,LV.me)<.1&&t-LVS.pub<6e5))return;LVS.pub=t;LVS.pubAt={lat:LV.me.lat,lon:LV.me.lon};
  try{await fb.db.put(p,{trip:LV.trip,lat:LV.me.lat,lon:LV.me.lon,acc:LV.me.acc,t:LV.me.t,by:str(who()||'',30),done:LV.done})}catch{LVS.pub=0}
}
function lvListen(){offs.push(db.collection('live').onSnapshot(s=>{
  const was=canon(LVO);for(const k in LVO)delete LVO[k];for(const d of s.docs){const v=d.data();if(d.id===lvId()){LVO.__mine={trip:'',t:0};continue}const lat=coord(v?.lat,90),lon=coord(v?.lon,180);if(lat===null||lon===null||!(v.t>0))continue;
    LVO[d.id]={trip:str(v.trip,40),lat,lon,acc:+v.acc||30,t:Math.min(+v.t,Date.now()),by:str(v.by,30),h:null,done:plain(v.done)?Object.fromEntries(Object.entries(v.done).slice(0,500).map(([k,n])=>[str(k,80),+n||0])):{}}}
  if(LVO.__mine&&!(lvOn()&&LV.share))lvPub();   // sharing was turned off while there was no signal
  if(canon(LVO)!==was){const T=lvTrip();if(view==='home'&&T&&!openDlg()&&!!$('lv-h')!==!!(lvOn()||lvWho(T.p.id)))render();else lvDraw()}},()=>{}))}

/* ---------- drawing it ---------- */
const lvDots=pid=>{const o=[];if(lvOn()&&LV.trip===pid&&LV.me)o.push({...LV.me,mine:true});for(const k in LVO)if(k!=='__mine'&&LVO[k].trip===pid&&Date.now()-LVO[k].t<LVOLD)o.push(LVO[k]);return o};
function lvDot(pid,xy,u=1){return lvDots(pid).reverse().map(m=>{const [x,y]=xy(m),c=m.mine?'#2f6fd0':'#8a3fa0',t=`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${u})`,n=m.mine?'You are here':`${m.by||'Your partner'}, ${lvAgo(m.t)}`;
  return `<g class="lvdot" transform="${t}" pointer-events="none" role="img" aria-label="${E(n)}"><circle class="lvpls" r="17" fill="${c}" opacity=".22"/>${m.h!==null&&m.h!==undefined?`<path d="M0 -19L6.500 -9H-6.500z" fill="${c}" stroke="#fff" stroke-width="1.500" transform="rotate(${m.h})"/>`:''}<circle r="8.500" fill="${c}" stroke="#fff" stroke-width="3"/>${m.mine?'':`<text y="-14" class="pet" text-anchor="middle">${E(m.by||'Partner')}</text>`}</g>`}).join('')}
const lvPath=(L,xy,w)=>{const d=L.filter(l=>l.length>1).map(l=>'M'+l.map(p=>xy(p).map(v=>v.toFixed(1)).join()).join('L')).join('');return d?`<g fill="none" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"><path d="${d}" stroke="#fffdf6" stroke-width="${7.5*w}"/><path d="${d}" stroke="#355a40" stroke-width="${4.6*w}"/></g>`:''};
// One day's road: what's behind you is solid, what's ahead is faint. lv is [trip, day id].
function lvRoad(lv,html,xy,w=1){
  const T=lv&&lvTrip(),who=T&&T.p.id===lv[0]&&lvWho(lv[0]);if(!who)return html;const S=lvState(T,who),i=T.A.findIndex(D=>D.id===lv[1]);if(i<0||i>S.i)return html;
  const L=S.i===i?S.m.C.lines:lvDay(S.p,T.A[i]).C.lines,cut=i<S.i?L:S.h&&S.on?lvCut(L,S.h):S.at&&S.m.C.S.length?lvCut(L,(s=>({i:s.i,j:s.j,s,t:1}))(S.m.C.S.find(s=>s.n+s.w>=S.at)||S.m.C.S.at(-1))):[];
  return `<g opacity=".42">${html}</g>${lvPath(cut,xy,w)}`;
}
// The whole trip. The same road can be used going and coming back, so how far into the trip you are decides which one is meant.
function lvWhole(pid,lines,html,xy,w=1){
  const T=lvTrip(),who=T&&T.p.id===pid&&lvWho(pid);if(!who||!lines.length)return html;const S=lvState(T,who);let hint=S.at,all=0;T.A.forEach((D,i)=>{const n=lvDay(S.p,D).len;all+=n;if(i<S.i)hint+=n});
  const C=lvCum(lines),k=all?C.len/all:1,h=C.S.length&&lvAt(C,who,G=>G.reduce((b,r)=>{const q=r.d+Math.abs(r.n-hint*k)*.01;return !b||q<b.q?{...r,q}:b},null));return `<g opacity=".42">${html}</g>${h&&h.d<50?lvPath(lvCut(lines,h),xy,w):''}`;
}
// Hooks a whole-trip map up to all of this
function lvMap(M,pid){const line=M._line,runs=()=>M._g.runs();M._line=u=>`<g class="lvr">${lvWhole(pid,lvDots(pid).length?runs():[],line(u),mproj,.62*u)}</g>`;M._top=u=>`<g class="lvl">${lvDot(pid,mproj,u)}</g>`;M._lv=pid;M._raw=line;M._g.lv=pid}
// Moves the dot and the road behind it without drawing the map again
function lvMaps(){
  for(const el of document.querySelectorAll('.dm')){if(!el._w||!el.isConnected)continue;const d=dayMap.D[el.dataset.dm];if(!d?.lv)continue;if(el._k==='g')GD.find(b=>b.host===el)?.o.draw();else{const s=el.querySelector('svg');if(s&&el._lv){const [a,b]=el._lv();const r=s.querySelector('.lvr'),l=s.querySelector('.lvl');if(r)r.innerHTML=a;if(l)l.innerHTML=b}}}
  for(const M of document.querySelectorAll('.umap')){if(!M._lv||!M.isConnected)continue;if(M.hasAttribute('hidden')){GB[M.id]?.o.draw();continue}const u=(MV[M.id]?.[2]||975)/(M.clientWidth||600),r=M.querySelector('.lvr'),l=M.querySelector('.lvl');if(r)r.innerHTML=lvWhole(M._lv,M._g.runs(),M._raw(u),mproj,.62*u);if(l)l.innerHTML=lvDot(M._lv,mproj,u)}
  if($('omd').open&&lvOn()&&LV.me&&OM.p?.id===LV.trip){OM.me=LV.me;OM.draw()}
}
function lvDraw(){lvHead();if(document.visibilityState!=='visible')return;lvMaps();if(DV.on)DV.sync()}

/* ---------- on Home ---------- */
function lvText(T,who){
  const S=lvState(T,who),n=who.mine?'':who.by||'Your partner',x=S.nx;if(!x)return {S,a:n?`${n} is done for today`:'Every stop is checked off',b:''};const here=crow(who,x)<.25;
  return {S,a:n?`${n} ${here?'is at':'is on the way to'} ${x.n}`:here?`You're at ${x.n}`:x.n,b:here?'':`${lvMi(S.mi)}, ${Date.now()-who.t<9e5?`about ${lvClock(Date.now()+S.hr*36e5,x)}`:`about ${dtxt(S.hr)||'a few minutes'} from there`}`};
}
const lvBar=S=>S.m.len>1?`<div class="prog lvb" role="img" aria-label="${Math.round(Math.min(1,S.at/S.m.len)*100)} percent of the day's drive"><i style="width:${Math.min(100,S.at/S.m.len*100).toFixed(1)}%"></i></div><p class="m">${N(Math.round(S.at))} of ${N(Math.round(S.m.len))} miles${S.D.d===tday()?' today':`, day ${S.D.n}`}</p>`:'';
function lvInner(T){
  const who=lvWho(T.p.id),mine=lvOn();
  if(!who)return [mine?`<h3>${LVS.lost?'No location yet':'Finding you'}</h3><p class="m">${LVS.lost?'Your phone hasn\'t found a signal. It keeps trying while Trip Hub is open.':'This can take a few seconds outdoors.'}</p>`:'',''];
  const {S,a,b}=lvText(T,who),W=S.m.W,nd=W.filter(w=>who.done[w.k]>0).length;
  return [`${S.nx&&who.mine&&crow(who,S.nx)>=.25?'<p class="nxl m">Next stop</p>':''}<h3>${E(a)}</h3>${b?`<p class="lvm">${E(b)}</p>`:''}${!S.on&&S.h?`<p class="m">Off the planned route by ${lvMi(S.h.d)}.</p>`:''}${lvBar(S)}<p class="m">Updated ${lvAgo(who.t)}</p>`,
    W.length?`<summary>${nd} of ${pl(W.length,'stop')} checked off</summary><ul class="lvs">${W.map(w=>{const on=who.done[w.k]>0;return `<li><button type="button" ${who.mine?`data-lvk="${E(w.k)}"`:'disabled'} aria-pressed="${on}" id="lvk-${E(w.k)}"><i aria-hidden="true">${on?'✓':''}</i><span>${E(w.n)}</span></button></li>`}).join('')}</ul>`:''];
}
function lvHead(){
  const h=$('lv-h'),T=h&&lvTrip();if(!T)return;const [a,b]=lvInner(T);if(h._h!==a){h._h=a;h.innerHTML=a}const s=$('lv-s');if(s&&s._h!==b){const f=document.activeElement?.id;s._h=b;s.innerHTML=b;s.hidden=!b;if(f?.startsWith('lvk-'))$(f)?.focus()}
}
function lvBox(T){
  if(HOSTED||T.soon)return '';const mine=lvOn(),who=lvWho(T.p.id),[a,b]=mine||who?lvInner(T):['',''];
  const ask=`<div class="lvn"><div><h3>${who?'Track where you are too':'Show where you are'}</h3><p>A live dot on your trip maps, with the miles and time to your next stop. It works while Trip Hub is on the screen.</p></div><button class="b go" type="button" id="lv-on">Track this trip</button></div>`;
  if(!mine&&!who)return `<section class="lvp" id="lv">${ask}</section>`;
  return `<section class="lvp" id="lv"><div id="lv-h" aria-live="off">${a}</div>${mine?`<p class="row"><button class="b go" type="button" id="lv-dv">Driving view</button><button class="b" type="button" id="lv-off">Stop tracking</button></p>`:''}
  ${dayMap({id:T.D.id},planMap(T.D))}<details class="lvd1" id="lv-s"${b?'':' hidden'}>${b}</details>
  ${mine?lvShareBox('lv-sh'):ask}</section>`;
}
const lvShareBox=id=>`<label class="ck"><input type="checkbox" id="${id}" data-lvsh="1"${LV.share?' checked':''}><span>Let the other person on our account see where I am. Only my latest spot is shared, and it's removed when I stop tracking.${LV.share&&!live?' You need to be signed in for this to work.':''}</span></label>`;
// Home draws the box, then this starts its map
const lvMount=T=>{if(lvOn())trLive();if(!$('lv')?.querySelector('.dm'))return;const c0=cur;cur=T.p.id;try{dayMaps({[T.D.id]:planMap(T.D)})}finally{cur=c0}};

/* ---------- the Driving view ---------- */
// The map fills the screen and follows you, with the next stop in large print. The screen stays on.
const DV=Object.assign(Object.create(SM),{on:false,el:null,mode:'d',v:null,mt:0,raf:0,follow:true,
  frame:'<div class="mz"><button class="b" type="button" data-lvz="1.8" aria-label="Zoom in">+</button><button class="b" type="button" data-lvz=".55" aria-label="Zoom out">−</button></div>',
  src(k,m){if(navigator.onLine)SM.src(k,m);else OM.src.call(OM,k,m)},lev(z){return navigator.onLine?z:OM.lev.call(this,z)},moved(){},card(){},tap:null,pick(){},
  open(){const T=lvTrip();if(!T||!lvOn())return;this.T=T;this.on=true;this.follow=true;$('lvd').showModal();const h=$('lv-map'),d=document.createElement('div');d.id='lv-map';h.replaceWith(d);this.el=d;d.className='smp o';this.osm();d.querySelector('svg').setAttribute('aria-label','Map that follows you');
    const go=()=>{this.follow=false;$('lv-c').hidden=false};d.addEventListener('pointermove',e=>{if(e.buttons)go()});d.addEventListener('wheel',go,{passive:true});this.v=null;this.awake(true);packReady.then(()=>requestAnimationFrame(()=>this.sync()))},
  sync(){const T=lvTrip();if(!this.on)return;if(!T||!lvOn()){$('lvd').close();return}this.T=T;const who=lvWho(T.p.id),at=who||T.D.r.s,c=wx(at);if(!this.v)this.v={x:c[0],y:c[1],k:256*2**(who?13:8)};else if(this.follow&&who){this.v.x=c[0];this.v.y=c[1];if(!this.had)this.v.k=256*2**13}if(who)this.had=true;$('lv-c').hidden=this.follow;
    let h;if(!who)h='<h2>Finding you</h2><p>This can take a few seconds.</p>';else{const {S,a,b}=lvText(T,who),x=S.nx,W=S.m.W,z=x&&W[W.findIndex(w=>w.k===x.k)+1];this.nx=x;h=`<h2 id="lvd-t">${E(a)}</h2>${b?`<p class="lvm">${E(b)}</p>`:''}${lvBar(S).replace(/<p class="m">.*/,'')}${z&&!(who.done[z.k]>0)?`<p class="m">Then ${E(z.n)}</p>`:''}<p class="row">${x?`<button class="b" type="button" data-lvk="${E(x.k)}">Check it off</button><a class="b go" href="https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${x.lat},${x.lon}" target="_blank" rel="noopener">Directions</a>`:''}</p>`}
    const e=$('lv-d');if(e._h!==h){e._h=h;e.innerHTML=h}this.draw()},
  svg(xy){const T=this.T,S=lvWho(T.p.id),d=lvDay(T.p,S?lvState(T,S).D:T.D),L=d.C.lines.filter(l=>l.length>1),html=L.length?gLine(L,xy):'';
    return lvRoad([T.p.id,d.D.id],html,xy,1.3)+d.W.map(w=>{const [x,y]=xy(w),on=S?.done[w.k]>0;return `<g pointer-events="none"><circle cx="${x}" cy="${y}" r="12" fill="${on?'#355a40':'#f0b95c'}" stroke="#fffdf6" stroke-width="2.500"/>${on?`<path d="M${x-5} ${y}l3.500 3.800l6.500 -7.500" fill="none" stroke="#fff" stroke-width="2.500"/>`:''}<text x="${x+17}" y="${y+5}" class="pet">${E(w.n)}</text></g>`}).join('')+lvDot(T.p.id,xy,1.25)},
  async awake(on){try{if(on&&document.visibilityState==='visible'){if(!LVS.wl||LVS.wl.released)LVS.wl=await navigator.wakeLock?.request('screen')||null}else if(!on){const w=LVS.wl;LVS.wl=null;await w?.release()}}catch{LVS.wl=null}if(!this.on&&LVS.wl){const w=LVS.wl;LVS.wl=null;w.release().catch(()=>{})}}
});

/* ---------- presses ---------- */
function lvClick(D){
  if(D.lvk){const on=LV.done[D.lvk]>0;LV.done[D.lvk]=on?-1:Date.now();lvSave();lvDraw();lvPub(true);return true}
  if(D.lvz){DV.zoom(+D.lvz);return true}return false;
}
const LVACT={'lv-on':()=>lvSet(true),'lv-off':()=>lvSet(false),'lv-dv':()=>DV.open(),'lv-x':()=>$('lvd').close(),'lv-c':()=>{DV.follow=true;DV.sync()}};
function lvInit(){
  try{LV={...LV0,...JSON.parse(gget(LVK)||'{}')}}catch{}
  $('lvd').addEventListener('close',()=>{if($('lvd').open)return;DV.on=false;DV.had=false;DV.awake(false);if(view==='home')render()});
  document.addEventListener('change',e=>{if(!e.target.dataset?.lvsh)return;LV.share=e.target.checked;lvSave();if(LV.share&&!live)toast('Sign in so your spot can be shared.');lvPub(true);document.querySelectorAll('[data-lvsh]').forEach(x=>x.checked=LV.share)});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){LVS.at=0;if(DV.on)DV.awake(true);lvDraw()}});
  addEventListener('resize',()=>{if(DV.on)DV.draw()});
  // The trip ended, or a minute went by
  setInterval(()=>{if(LV.on&&!lvOn()&&!HOSTED&&!lvTrip()&&plans().length){LV.on=false;lvSave();lvPub(true)}else if(document.visibilityState==='visible')lvHead()},3e4);
}
