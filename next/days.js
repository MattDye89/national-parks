// The map for each day of a trip, and how far you drove.
// Roads and miles come from the OpenStreetMap routing service, one request at a time, and are kept on this device so each day is only asked for once.
const RC='parks27roads',ROUTER='https://router.project-osrm.org/route/v1/driving/',TILE='https://tile.openstreetmap.org/';
let RT={};try{RT=JSON.parse(localStorage.getItem(RC)||'{}')||{}}catch{}
try{for(const k of ['parks27claude','parks27ideas'])localStorage.removeItem(k)}catch{}   // left over from the trip ideas page, which is gone
const rkey=P=>P.map(p=>p.lon.toFixed(4)+','+p.lat.toFixed(4)).join(';'),estMi=P=>P.reduce((n,p,i)=>i?n+crow(P[i-1],p)*1.25:0,0);
const tripLog=id=>story().filter(e=>ofTrip(e,id)).sort((a,b)=>a.date.localeCompare(b.date)||a.at-b.at);
// Each day starts where the last one ended. A jump of more than 400 miles is taken as a flight, not a drive.
const PNEAR=60;   // miles. A park tagged on a day with nothing located near it is a stop of its own, or the drive there would be missing
function tripDays(L){let last=null;const o={};for(const e of L){let n=0;const S=e.places.filter(p=>p.lat!==null).map(p=>({...p,no:++n})),b=e.bed;const bi0=b?S.findIndex(p=>sameBed(p,b)):-1;if(bi0>=0)S[bi0].bed=1;else if(b&&b.lat!=null&&!(S.length&&crow(S.at(-1),b)<.05))S.push({...b,no:'Z'});for(const k of e.parks){const p=PARKS[k];if([...S,...(last?[last]:[])].some(q=>crow(q,p)<PNEAR))continue;const T=last&&crow(last,p)<=400?[last,...S]:S,off=T.length-S.length,z=S.at(-1)?.no==='Z'?S.length-1:S.length;let bi=z,bc=1/0;for(let i=0;i<=z;i++){const a=T[i+off-1],b=S[i],c=(a?crow(a,p):0)+(b?crow(p,b):0)-(a&&b?crow(a,b):0);if(c<=bc){bc=c;bi=i}}S.splice(bi,0,{n:p.n,c:'poi',lat:p.lat,lon:p.lon,pk:true,no:'★'})}
    const far=(a,b)=>crow(a,b)>400,air=[],start=S.length&&last&&!far(last,S[0])?last:null,runs=[];
    if(S.length&&last&&!start)air.push([last,S[0]]);let r=start?[start]:[];for(const p of S){if(r.length&&far(r.at(-1),p)){air.push([r.at(-1),p]);runs.push(r);r=[]}if(!r.length||crow(r.at(-1),p)>.05)r.push(p)}
    // If you checked in and then went out again, the day still ends where you slept
    const hm=bi0>=0&&b.lat!=null&&S.length&&crow(S.at(-1),b)>.3&&!far(S.at(-1),b)?b:null;if(hm)r.push(hm);runs.push(r);
    o[e.id]={S,air,start:start&&S.length&&crow(start,S[0])>.3?start:null,runs:runs.filter(r=>r.length>1).flatMap(cut),pk:S.length?[]:e.parks.map(k=>PARKS[k])};if(S.length)last=hm||S.at(-1)}return o}
const cut=r=>{const o=[];for(let i=0;i<r.length-1;i+=20)o.push(r.slice(i,i+21));return o};
const roadOf=r=>GR[rkey(r)]||RT[rkey(r)],runMi=r=>roadOf(r)?.m??estMi(r),dayMi=d=>d.runs.reduce((n,r)=>n+runMi(r),0);
function tripMiles(id){const t=HUB.past[id]||P[id];if(t?.mi)return t.mi;const p=P[id];if(p&&!p.gone&&!tripLog(id).some(e=>e.places.length))return stats(p).mi;return Math.round(Object.values(tripDays(tripLog(id))).reduce((n,d)=>n+dayMi(d),0))}
const milesTxt=id=>{const m=tripMiles(id),h=miles(treks().filter(h=>ofTrip(h,id)));return [m?`${(HUB.past[id]||P[id])?.mi?'':'About '}${N(m)} miles driven`:'',h?`${h} on foot`:''].filter(Boolean).join(', ')};
const plain0=n=>n<10?Math.round(n*10)/10:Math.round(n),dayMiTxt=d=>{const m=dayMi(d);return m>=.5?`, about ${N(plain0(m))} miles`:''};

/* ---------- asking for roads ---------- */
const rq=[],rbad=new Set(),rtry={};let rbusy=false;
function wantRoads(runs){if(HOSTED)return;for(const r of runs){const k=rkey(r);openOnly.delete(k);if((!RT[k]&&!rbad.has(k)||gWant(k)||GS.busy&&!GR[k])&&!rq.includes(k))rq.push(k)}nextRoad()}
async function nextRoad(){
  if(rbusy||GS.busy||!rq.length||!navigator.onLine)return;rbusy=true;const k=rq.shift();
  if(!openOnly.has(k)&&await gDayRoad(k)){roadsIn();rbusy=false;setTimeout(nextRoad,60);return}if(RT[k]||rbad.has(k)){rbusy=false;nextRoad();return}
  openOnly.delete(k);try{const c=new AbortController(),t=setTimeout(()=>c.abort(),15000),r=await fetch(ROUTER+k+'?overview=simplified&geometries=polyline',{signal:c.signal});clearTimeout(t);const j=await r.json(),x=j.routes?.[0];
    if(j.code==='Ok'&&x?.distance>=0){RT[k]={m:+(x.distance/1609.344).toFixed(1),g:str(x.geometry,20000),...(x.legs?.length?{l:x.legs.map(g=>[+(g.distance/1609.344).toFixed(1),+(g.duration/3600).toFixed(2)])}:{})};const K=Object.keys(RT);if(K.length>400)for(const o of K.slice(0,100))delete RT[o];try{localStorage.setItem(RC,JSON.stringify(RT))}catch{}roadsIn()}else rbad.add(k)}
  catch{rbad.add(k);const n=rtry[k]=(rtry[k]||0)+1;if(n<4)setTimeout(()=>{if(rbad.delete(k)&&!rq.includes(k)){rq.push(k);nextRoad()}},n*20000)}   // a slow or busy answer is tried again
  setTimeout(()=>{rbusy=false;nextRoad()},1100);
}
addEventListener('online',()=>{rbad.clear();document.querySelectorAll('.dm').forEach(x=>x._off=x._plain=false);if(['trip','days'].includes(view))render()});
function roadsIn(){RW.roads();if(pbxOn())pbAgain();for(const x of document.querySelectorAll('[data-tmi]'))x.textContent=milesTxt(x.dataset.tmi);if(view==='way')waySync();else if(view==='build')bLegs();else if(view==='parks'&&pmOn()&&routesOn()){clearTimeout(homeMap.t);homeMap.t=setTimeout(()=>view==='parks'&&homeMap(),300)}else if(view==='plan'&&!GS.on)drawMap();else if(view==='sights'&&sgMapOn()&&sgL.length)PMX.lines(tripLines());else if(view==='photos'&&PM.S.length)PM.lines(abRoads(galPics()));const tm=view==='trip'?$('tmap'):view==='tour'?$('tomap'):null;if(tm?._m)usMap(tm,...tm._m);if(!['trip','days','guide','build','home'].includes(view)&&!form)return;for(const el of document.querySelectorAll('.dm')){const d=dayMap.D[el.dataset.dm];if(!d)continue;const h=$('dmi-'+el.dataset.dm);if(h)h.textContent=dayMiTxt(d);if(el._w)drawDay(el)}}
function unline(s){const o=[];let i=0,a=0,b=0;const n=()=>{let r=0,h=0,c;do{c=s.charCodeAt(i++)-63;r|=(c&31)<<h;h+=5}while(c>=32&&i<s.length);return r&1?~(r>>1):r>>1};while(i<s.length){a+=n();b+=n();o.push({lat:a/1e5,lon:b/1e5})}return o}
const runLine=r=>{const g=GR[rkey(r)];if(g)return g.L;const x=RT[rkey(r)];return x?.g?unline(x.g):r};

/* ---------- drawing a day ---------- */
const dirs=d=>{const A=[...(d.start?[d.start]:[]),...(d.way||d.S)].filter((p,i,a)=>!i||crow(a[i-1],p)>.05),B=A.length>10?A.filter((_,i)=>i===0||i===A.length-1||Math.floor(i*8/(A.length-1))!==Math.floor((i-1)*8/(A.length-1))).slice(0,10):A,f=p=>p.lat+','+p.lon;return B.length>1?`https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=${f(B[0])}&destination=${f(B.at(-1))}${B.length>2?'&waypoints='+encodeURIComponent(B.slice(1,-1).map(f).join('|')):''}`:B[0]?`https://www.google.com/maps/search/?api=1&query=${f(B[0])}`:''};
const dayMap=(e,d)=>d.S.length||d.pk.length||d.runs.length?`<div class="dmw"><div class="dm" data-dm="${e.id}" role="group" aria-label="Map of this day"></div><p class="row dmf">${d.start?`<span class="m"><b class="dst" aria-hidden="true">S</b> Started from ${E(d.start.n)}</span>`:''}${(u=>u?`<a class="b sm" href="${E(u)}" target="_blank" rel="noopener">Open in Google Maps</a>`:'')(dirs(d))}</p></div>`:'';
dayMap.D={};
let dio=null;function dayMaps(D,lazy){dayMap.D=D;dayMaps.lazy=lazy;dio?.disconnect();dio=new IntersectionObserver(a=>{for(const x of a)if(x.isIntersecting){dio.unobserve(x.target);drawDay(x.target)}},{rootMargin:'250px'});document.querySelectorAll('.dm').forEach(x=>dio.observe(x));if(!lazy)wantRoads(Object.values(D).flatMap(d=>d.runs));for(const k in D){const h=$('dmi-'+k);if(h)h.textContent=dayMiTxt(D[k])}}
addEventListener('resize',()=>{clearTimeout(dayMaps.t);dayMaps.t=setTimeout(()=>document.querySelectorAll('.dm').forEach(x=>x._w&&x._w!==x.clientWidth&&drawDay(x)),200)});
const mxy=p=>{const s=Math.sin(rad(p.lat));return [(p.lon+180)/360,.5-Math.log((1+s)/(1-s))/(4*Math.PI)]};
const pins=d=>[...(d.start?[{...d.start,no:'S',st:true}]:[]),...d.S,...d.pk.map(p=>({...p,no:'★',pk:true}))];
function drawDay(el){const c=el.querySelector('.dcap'),t=c&&!c.hidden?c.dataset.n||'':'';drawDay1(el);const n=t&&el.querySelector('.dcap');if(n){pinCap(n,t,el);n.hidden=false}}   // a label that was open stays open
function drawDay1(el){
  const d=dayMap.D[el.dataset.dm],W=el.clientWidth,H=el.clientHeight;if(!d||!W)return;if(dayMaps.lazy&&!el._w)wantRoads(d.runs);el._w=W;roamDay(el);if(gDay(el,d)){el._k='g';return}const off=!navigator.onLine||el._off;if(HOSTED||el._plain||off&&!tileHave.size){plainDay(el,d);return}
  const L=d.runs.map(r=>runLine(r).map(mxy)),Q=pins(d).map(p=>({p,m:mxy(p)})),A=[...L.flat(),...Q.map(q=>q.m)],x=A.map(a=>a[0]),y=A.map(a=>a[1]),x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y),y1=Math.max(...y),pad=36;
  const kf=Math.min((W-2*pad)/Math.max(x1-x0,1e-9),(H-2*pad)/Math.max(y1-y0,1e-9),256*2**(d.pk.length&&!d.S.length&&d.runs.length<1?8:13)),Z=el._z,k=Z?Z.k:kf,ox=(Z?Z.x:(x0+x1)/2)*k-W/2,oy=(Z?Z.y:(y0+y1)/2)*k-H/2;el._k='t';el._v={k,x:(ox+W/2)/k,y:(oy+H/2)/k,f:kf};let z=Math.max(2,Math.min(16,Math.ceil(Math.log2(k/256)-.3))),t='';
  if(off){z=topoLevel(z,q=>{const n=2**q,s=k/n,o=[];for(let i=Math.floor(ox/s);i*s<ox+W;i++)for(let j=Math.max(0,Math.floor(oy/s));j*s<oy+H&&j<n;j++)o.push(q+'/'+(i%n+n)%n+'/'+j);return o});if(!z){plainDay(el,d);return}}const n=2**z,s=k/n;
  for(let i=Math.floor(ox/s);i*s<ox+W;i++)for(let j=Math.max(0,Math.floor(oy/s));j*s<oy+H&&j<n;j++){const a=Math.round(i*s-ox),b=Math.round(j*s-oy);t+=`<img alt="" draggable="false" ${off?`data-tk="${z}/${(i%n+n)%n}/${j}"`:`src="${TILE}${z}/${(i%n+n)%n}/${j}.png"`} style="left:${a}px;top:${b}px;width:${Math.round((i+1)*s-ox)-a}px;height:${Math.round((j+1)*s-oy)-b}px">`}
  const at=m=>[m[0]*k-ox,m[1]*k-oy],pos=Q.map(q=>at(q.m));spread(pos,23);if(!Z)for(const p of pos){p[0]=Math.max(13,Math.min(W-13,p[0]));p[1]=Math.max(13,Math.min(H-22,p[1]))}
  const path=L.map(l=>'M'+l.map(m=>at(m).map(v=>v.toFixed(1)).join()).join('L')).join('');
  const xy=p=>at(mxy(p)),road=`<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${path}" stroke="#fffdf6" stroke-width="7"/><path d="${path}" stroke="#b9472f" stroke-width="3.6"/></g>`;el._lv=d.lv&&(()=>[lvRoad(d.lv,road,xy),lvDot(d.lv[0],xy)]);
  el.innerHTML=`<div class="dt0">${t}</div><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><g class="lvr">${lvRoad(d.lv,road,xy)}</g>${Q.map((q,i)=>pinSvg(q.p,pos[i])).reverse().join('')}<g class="lvl">${d.lv?lvDot(d.lv[0],xy):''}</g></svg><span class="dcap" role="status" hidden></span>${off?OM.credit:SM.credit}`;if(off){topoFill(el);return}
  let bad=0;const I=el.querySelectorAll('.dt0 img');I.forEach(m=>m.addEventListener('error',()=>{if(++bad===I.length){if(tileHave.size&&!el._off){el._off=true;drawDay1(el);return}el._plain=true;plainDay(el,d)}}));
}
// The wheel zooms a day's map, and dragging moves it. Google's own map does this itself.
// Where you left it, so a page that redraws around the map keeps your view
const ROAM={},roamSig=el=>pins(dayMap.D[el.dataset.dm]||{S:[],pk:[]}).map(p=>p.lat+','+p.lon).join();
function roamDay(el){
  if(el._roam)return;el._roam=true;{const o=ROAM[el.dataset.dm];if(o&&o.s===roamSig(el)){el._z=o.z;el._p=o.p}}const P=new Map(),at=e=>{const r=el.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};let raf=0,moved=false,g=null;
  const again=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;if(el._k==='p'){const s=el.querySelector('svg.umap');if(s?._m){MV[s.id]=el._p;usMap(s,...s._m)}}else drawDay(el)})};
  // f over 1 goes closer. x and y stay put, and dx, dy slide it.
  const go=(f,x,y,dx=0,dy=0)=>{const W=el.clientWidth,H=el.clientHeight;
    if(el._k==='t'){const v=el._z||el._v,k=Math.max(256*2**3,Math.min(256*2**17,v.k*f)),px=x-W/2,py=y-H/2;el._z={k,x:v.x+px/v.k-px/k-dx/k,y:v.y+py/v.k-py/k-dy/k}}
    else if(el._k==='p'){const v=el._p||el._p0,w=Math.max(3,Math.min(975,v[2]/f)),h=w*VH/975,u=Math.max(v[2]/W,v[3]/H),cx=v[0]+v[2]/2,cy=v[1]+v[3]/2,n=u*w/v[2],X=cx+(x-W/2)*(u-n)-dx*n,Y=cy+(y-H/2)*(u-n)-dy*n;el._p=[X-w/2,Y-h/2,w,h]}else return;ROAM[el.dataset.dm]={s:roamSig(el),z:el._z,p:el._p};again()};
  el.addEventListener('wheel',e=>{if(el._k==='g')return;e.preventDefault();go(Math.exp(-Math.max(-60,Math.min(60,e.deltaY))*.007),...at(e))},{passive:false});
  el.addEventListener('pointerdown',e=>{if(el._k==='g'||e.button)return;P.set(e.pointerId,at(e));if(P.size===1)moved=false;g=null});
  el.addEventListener('pointermove',e=>{const o=P.get(e.pointerId);if(!o)return;const n=at(e);if(P.size===2){P.set(e.pointerId,n);const [a,b]=[...P.values()],q={d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,c:[(a[0]+b[0])/2,(a[1]+b[1])/2]};if(g)go(q.d/g.d,...q.c,q.c[0]-g.c[0],q.c[1]-g.c[1]);g=q;moved=true;return}
    if(e.pointerType==='touch'||!moved&&Math.hypot(n[0]-o[0],n[1]-o[1])<5)return;if(!moved)try{el.setPointerCapture(e.pointerId)}catch{}moved=true;P.set(e.pointerId,n);go(1,...n,n[0]-o[0],n[1]-o[1])});
  const up=e=>{if(P.delete(e.pointerId)&&moved&&!P.size){supp=true;setTimeout(()=>supp=false,90)}g=null};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
}
const pinSvg=(p,[x,y])=>`<g class="dpin" data-pin="${E(p.n)}" tabindex="0" role="button" aria-label="${E((p.st?'Start: ':'Stop '+p.no+': ')+p.n)}"><circle cx="${x}" cy="${y}" r="17" fill="transparent"/><circle cx="${x}" cy="${y}" r="11.5" fill="${p.st?'#1f2a24':p.pk?'#355a40':KIND[p.c][2]}" stroke="#fffdf6" stroke-width="2.4"/><text x="${x}" y="${y+4.6}">${p.no}</text>${p.bed?`<text class="pmn" x="${x+10}" y="${y-7}">☾</text>`:''}</g>`;
// With no signal, or inside Claude, the day is drawn on the site's own map
function plainDay(el,d){if(!el.isConnected)return;el._k='p';
  const id='pm-'+el.dataset.dm;el.innerHTML=`<svg id="${id}" class="umap" viewBox="0 0 975 730"></svg><span class="dcap" role="status" hidden></span>`;const s=$(id),ln=d.runs.map(r=>runLine(r).map(mproj)),M=pins(d),A=[...ln.flat(),...M.map(mproj)],x=A.map(a=>a[0]),y=A.map(a=>a[1]),w=Math.max(d.pk.length?60:9,(Math.max(...x)-Math.min(...x))*1.3,(Math.max(...y)-Math.min(...y))*1.3*975/VH),h=w*VH/975;
  const V0=[(Math.max(...x)+Math.min(...x)-w)/2,(Math.max(...y)+Math.min(...y)-h)/2,w,h];MV[id]=el._p||V0;el._p0=V0;
  const line=u=>`<path d="${ln.map(l=>'M'+l.map(p=>p.map(v=>v.toFixed(2)).join()).join('L')).join('')}" fill="none" stroke="var(--clay)" stroke-width="${3*u}" stroke-linejoin="round" stroke-linecap="round"/>`;let u0=1;s._gap=21;s._line=u=>{u0=u;return `<g class="lvr">${lvRoad(d.lv,line(u),mproj,.8*u)}</g>`};s._top=u=>`<g class="lvl">${d.lv?lvDot(d.lv[0],mproj,u):''}</g>`;el._lv=d.lv&&(()=>[lvRoad(d.lv,line(u0),mproj,.8*u0),lvDot(d.lv[0],mproj,u0)]);
  usMap(s,M.map(p=>({lat:p.lat,lon:p.lon,n:p.n,k:E(p.n),r:10.5,f:p.st?'var(--card)':'var(--jasmine)',s:p.c?KIND[p.c][2]:'var(--green)',t:p.no,lab:0,al:(p.st?'Start: ':'')+p.n})),'data-pin');
}
function pinClick(b){const c=b.closest('.dm')?.querySelector('.dcap');if(!c)return false;const n=b.dataset.pin,same=!c.hidden&&c.dataset.n===n;pinCap(c,n,b.closest('.dm'));c.hidden=same;return true}
const pinCap=(c,n,el)=>{const e=HUB.log[el.dataset.dm],own=e?.places.some(p=>p.n===n);c.dataset.n=n;c.innerHTML=E(n)+(own?` <button type="button" class="lk" data-fixat="${E(e.id+'|'+n)}">Fix this pin</button>`:'')};

/* ---------- everything you saw ---------- */
const SITES=['hist','state','beach','hike','tour','poi','town'];
function siteList(L,hk){const S=uniq(L.flatMap(e=>e.places.map(p=>({...p,e:e.id})))),have=new Set(S.map(p=>flat(p.n)));for(const h of hk)if(!have.has(flat(h.n))){const e=L.find(e=>e.date===h.date);if(e)S.push({n:h.n,c:'hike',e:e.id})}
  const G=SITES.map(c=>[c,S.filter(p=>p.c===c)]).filter(g=>g[1].length);return G.length?`<div class="sites"><h4>What we saw</h4>${G.map(([c,a])=>`<p><b><i style="background:${KIND[c][2]}"></i>${KIND[c][0]}</b><span>${a.map(p=>`<button data-day="${p.e}">${E(p.n)}</button>`).join(' ')}</span></p>`).join('')}</div>`:''}
