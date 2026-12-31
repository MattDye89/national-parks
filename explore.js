// Along the way: what else is worth seeing on the drive between your parks.
// The country is split into small squares. Only the squares your route passes through are looked up, and each is kept on this device for 45 days, so pulling the route somewhere new only looks up what's new.
const WY={kind:'',mi:30,sel:'',area:null,more:new Set(),cells:new Map(),extra:null,run:0,left:0,v:0,...(()=>{try{const v=JSON.parse(gget('parks27way')||'{}');return [10,30,60].includes(v.mi)?{mi:v.mi}:{}}catch{return {}}})()};
const WKIND=[['','Everything'],['park','National parks'],['town','Cities'],['hist','History'],['state','State parks'],['poi','Landmarks'],['beach','Beaches'],['hike','Trails'],['tour','Tours']];
// The built-in city list runs from largest to smallest. A suburb near a bigger city is left out.
let towns0=null;const bigTowns=()=>towns0??=CITIES.slice(0,1500).reduce((o,c,i)=>{if(!o.some(q=>Math.abs(q.lat-c.lat)<.4&&crow(q,c)<22))o.push({id:'c'+i,n:c.n,c:'town',lat:c.lat,lon:c.lon,d:'',s:Math.round(80-Math.sqrt(i)*1.1)});return o},[]);
const cellOf=p=>Math.round(p.lat*2)/2+','+(Math.round(p.lon/.6)*.6).toFixed(1),cellAt=k=>{const [lat,lon]=k.split(',').map(Number);return {lat,lon}};

/* ---------- the route ---------- */
// Every drive on the trip as points with miles so far, grouped by the stops you stay at
function wayPath(t=t2()){
  const S=segs(t),k=cur+S.map(x=>[x.a.lat,x.a.lon,x.b.lat,x.b.lon,x.air?1:0,legLine(x.a,x.b)?.length||0].join()).join('|');if(wayPath.k===k)return wayPath.v;let g=0;const L=[];
  for(const x of S){let P=x.air?[x.a,x.b]:legLine(x.a,x.b)||Array.from({length:13},(_,i)=>between(x.a,x.b,i/12));if(P.length>140){const n=P.length;P=Array.from({length:140},(_,i)=>P[Math.round(i*(n-1)/139)])}if(!x.air)P=P.flatMap((p,i)=>{const m=i?Math.floor(crow(P[i-1],p)/20):0;return [...Array.from({length:m},(_,j)=>between(P[i-1],p,(j+1)/(m+1))),p]});let n=0;const C=P.map((p,i)=>n+=i?crow(P[i-1],p):0);L.push({g,air:!!x.air,L:P,C,n,a:x.a,b:x.b,box:[Math.min(...P.map(p=>p.lat)),Math.max(...P.map(p=>p.lat)),Math.min(...P.map(p=>p.lon)),Math.max(...P.map(p=>p.lon))]});if(t.stops.includes(x.b))g++}
  wayPath.k=k;return wayPath.v={k,L,road:S.every(x=>x.air||legLine(x.a,x.b))};
}
// How far a place is from the route, and which drive passes closest
function offRoute(W,p,max=1e9){let b=null;for(const l of W.L){if(l.air)continue;const dy=max/69,dx=max/(69*Math.max(.3,Math.cos(rad(p.lat))));if(max<1e8&&(p.lat<l.box[0]-dy||p.lat>l.box[1]+dy||p.lon<l.box[2]-dx||p.lon>l.box[3]+dx))continue;const r=along(l,p);if(!b||r.mi<b.mi)b={mi:r.mi,at:r.at,l}}return b&&b.mi<=max?b:null}
const wayGroups=t=>{const S=[startPt(t),...t.stops,endPt(t)];return S.slice(1).map((b,i)=>({a:S[i],b}))};

/* ---------- finding things ---------- */
const wayCells=W=>{const o=new Set();for(const l of W.L)if(!l.air)for(let d=0;d<=l.n;d+=26){const j=l.C.findIndex(c=>c>=d-1e-9);o.add(cellOf(l.L[Math.max(0,j)]))}return [...o]};
const nearCells=p=>{const o=new Set();for(const a of [-.45,0,.45])for(const b of [-.55,0,.55])o.add(cellOf({lat:p.lat+a,lon:p.lon+b}));return [...o]};
async function wayCell(k){
  const had=await idb.get('img','way/'+k).catch(()=>null);if(had?.L&&Date.now()-had.t<45*864e5)return had.L;if(!navigator.onLine||HOSTED)return had?.L||null;
  const p=cellAt(k),raw=[];let bad=0;await Promise.all([wikiNear(p,46,36).then(L=>raw.push(...L),()=>bad++),guidesNear(p,46).then(T=>guidePages(T.slice(0,8))).then(L=>raw.push(...L.filter(x=>!x.sleep&&x.lat!==null&&crow(x,p)<45)),()=>bad++)]);
  const L=blend(raw).sort((a,b)=>b.s-a.s).slice(0,45).map(({n,c,lat,lon,d,v,u,w,src,s})=>({n,c,lat,lon,d,v,u,w,src,s:Math.round(s)}));if(!bad)idb.put('img','way/'+k,{t:Date.now(),L}).catch(()=>{});return bad===2?null:L;
}
async function wayLoad(){
  const run=++WY.run,t=t2(),W=wayPath(t),want=[...(WY.area?nearCells(WY.area):[]),...(t.stops.length?wayCells(W):[])].filter((k,i,a)=>a.indexOf(k)===i&&!Array.isArray(WY.cells.get(k)));WY.left=want.length;if(!want.length){waySync();return}waySync();
  await pool(want,2,async k=>{if(run!==WY.run||view!=='way')return;let L=null;try{L=await wayCell(k)}catch{}if(L){WY.cells.set(k,L);WY.v++}if(run!==WY.run)return;WY.left--;clearTimeout(wayLoad.t);wayLoad.t=setTimeout(waySync,250)});
  if(run===WY.run){WY.left=0;waySync()}
}
// Two names for one place, like Mount Rushmore and Mount Rushmore National Memorial
const twin1=(a,b)=>Math.abs(a.lat-b.lat)<.07&&crow(a,b)<4&&((p,q)=>p===q||p.length>5&&q.length>5&&(p.includes(q)||q.includes(p)))(flat(a.n.split(',')[0]),flat(b.n.split(',')[0]));
const onTrip=(t,x)=>x.c==='park'?t.stops.some(s=>s.id===x.id):seqOf(t).some(a=>{const y=a.s||a.v;return flat(y.n.split(',')[0])===flat(x.n.split(',')[0])||hasPin(y)&&!PARKS[y.id]&&(crow(y,x)<.25||twin1(y,x))})||x.c==='town'&&[startPt(t),endPt(t)].some(y=>crow(y,x)<15);
// Everything within reach of the route, best first
function wayItems(){
  const t=t2(),W=wayPath(t),A=WY.area,k=[W.k,WY.mi,WY.v,A?A.lat+','+A.lon:'',JSON.stringify(t.stops).length].join();if(wayItems.k===k)return wayItems.v;
  const raw=new Map(),put=x=>{const f=flat(x.n)+Math.round(x.lat);const o=raw.get(f);if(!o||x.s>o.s)raw.set(f,{...o,...x,d:x.d||o?.d||''})},mine=t.stops.filter(s=>PARKS[s.id]);
  for(const c of ids)if(!mine.some(s=>s.id===c))put({id:'p'+c,pk:c,n:PARKS[c].n,c:'park',lat:PARKS[c].lat,lon:PARKS[c].lon,d:isSeen(c)?'A national park you\'ve visited before':'A national park you haven\'t seen yet',s:isSeen(c)?60:110});
  bigTowns().forEach(put);
  const sites=[];for(const c in AREA)if(!PARKS[c])sites.push({id:'a'+c,n:AREA[c].n.replace(/\s+/g,' '),c:'hist',...SITE1(c),d:'A National Park Service site',s:46,u:NPS(c),src:'National Park Service'});
  for(const L of WY.cells.values())if(Array.isArray(L))for(const x of L)put({...x,id:'w'+flat(x.n).slice(0,40)+Math.round(x.lat*10)});
  for(const a of sites){const o=[...raw.values()].find(x=>x.c!=='park'&&x.c!=='town'&&twin1(a,x));if(o){o.c='hist';o.s+=20}else put(a)}
  if(WY.extra)put(WY.extra);const out=[];
  for(const x of raw.values()){const o=offRoute(W,x,x.c==='park'?Math.max(75,WY.mi):A?200:WY.mi),far=A?crow(A,x):1e9,ex=WY.extra?.id===x.id;if(!o&&far>45&&!ex)continue;if(x.c!=='park'&&!ex){const q=mine.find(s=>crow(s,x)<70);if(q&&unitAt(x.lat,x.lon)?.park===q.id)continue}if(onTrip(t,x.pk?{...x,id:x.pk}:x))continue;out.push({...x,mi:o?.mi??null,at:o?o.at:0,g:o?.l.g??0,l:o?W.L.indexOf(o.l):-1,far,r:x.s/(1+(o?.mi??far)/28)})}
  out.sort((a,b)=>b.r-a.r);wayItems.k=k;return wayItems.v=out;
}
const wayShown=()=>wayItems().filter(x=>!WY.kind||x.c===WY.kind);
// The spot in the list where a place adds the least driving
function bestAt(t,p){
  const A=seqOf(t),Q=[{p:startPt(t),i:0},...A.map((a,i)=>({p:a.s||a.v,i:i+1})).filter(x=>hasPin(x.p)),{p:endPt(t),i:A.length}],S=t.stops;let b=null;
  for(let i=1;i<Q.length;i++){const a=Q[i-1].p,z=Q[i].p,add=Math.max(0,crow(a,p)+crow(p,z)-crow(a,z)),air=z.k?z.fly:i===Q.length-1?t.fb:false,v=add+(air?300:0);if(!b||v<b.v-.01)b={v,add,j:Q[i-1].i}}return b||{add:0,j:0};
}
const addsMi=x=>{const m=Math.round(bestAt(t2(),x).add*1.22);return m<3?'Hardly any extra driving':`About ${N(m)} extra miles`};
function wayAdd(id,stay){
  const x=wayItems().find(x=>x.id===id);if(!x)return;const o=x.pk?PARKS[x.pk]:x,was=stats(plan()).mi;
  commit(p=>{const t=p.trips[0],A=seqOf(t),j=t.stops.length?bestAt(t,o).j:0,v={n:str(x.n,80),c:KIND[x.c]?x.c:'poi',lat:+x.lat.toFixed(5),lon:+x.lon.toFixed(5),...(web(x.w||x.u)?{url:web(x.w||x.u)}:{}),...(x.d&&x.c!=='town'?{note:str(x.d,300)}:{})};let a;
    if(x.pk)a={s:stopFrom(PARKS[x.pk])};else if(stay||!t.stops.length)a={s:stopFrom(v)};else a={v:{i:newId(),...v}};A.splice(j,0,a);putSeq(t,A)},true);
  if(plan().status==='next'&&!onTrip(t2(),x.pk?{...x,id:x.pk}:x))return;WY.sel='';WY.extra=null;const mi=stats(plan()).mi-was;toast(`${x.n} added${x.pk||stay?'':' as a quick stop'}${mi>0?`, about ${N(mi)} more miles`:''}.`,true);
}
// Looks at one part of the country: where you pressed, or where you pulled the route to
function lookAt(p,g){const n=nearTown(p.lat,p.lon)||(c=>c?c.n.split(',')[0]:'')(CITIES.map(c=>({c,d:crow(c,p)})).sort((a,b)=>a.d-b.d)[0]?.c);WY.area={lat:+p.lat.toFixed(4),lon:+p.lon.toFixed(4),n,g};WY.sel='';wayLoad();$('w-area')?.scrollIntoView({block:'nearest'})}

/* ---------- the map ---------- */
const WM=Object.assign(Object.create(SM),{el:null,mode:'',v:null,g:null,ov:null,pull:null,mt:0,raf:0,sig:'',
  frame:'<button class="b sm sph" type="button" data-wlook="1">Look around here</button><div class="mz"><button class="b" type="button" data-wmz="1.8" aria-label="Zoom in">+</button><button class="b" type="button" data-wmz=".55" aria-label="Zoom out">−</button><button class="b" type="button" data-wmz="0">Whole trip</button></div><div class="spc" hidden></div>',
  mount(h){const m=gLive()?'g':'o';if(!this.el||this.mode!==m){this.el=document.createElement('div');this.el.className='smp wmp '+m;this.mode=m;this.g=this.ov=null;this.sig='';if(m==='g'&&!this.google()){this.mode='o';this.el.className='smp wmp o'}if(this.mode==='o'){this.osm();this.el.querySelector('svg').setAttribute('aria-label','Map of your route and what is near it')}this.bind()}h.replaceWith(this.el);this.el.id='wmap';requestAnimationFrame(()=>{this.fitIf();this.draw()})},
  google(){const el=this.el;el.innerHTML='<div class="gmb"></div>'+this.frame;const g=gNew(el.firstChild,{clickableIcons:true,gestureHandling:'greedy'});if(!g)return false;this.g=g;this.ov=gLayer(g,el.firstChild,(xy,W,H)=>this.svg(xy,W,H),e=>{const i=this.hit(e);if(i){this.pick(e);return true}return false});g.addListener('click',e=>{if(Date.now()-(this.held||0)<350)return;if(e.placeId){e.stop?.();gPoi(e.placeId,{lat:e.latLng.lat(),lon:e.latLng.lng()})}else this.tap({lat:e.latLng.lat(),lon:e.latLng.lng()})});return true},
  pick(e){wayPick(this.hit(e))},tap(p){if(Date.now()-(this.held||0)<350)return;if(WY.sel){wayPick('');return}lookAt(p)},moved(){},
  all(){return wayPath().L.flatMap(l=>l.L)},
  fitTo(A){if(!A.length)A=[{lat:48,lon:-122},{lat:27,lon:-75}];if(this.mode==='g'){gFit(this.g,A,50);return}const Q=A.map(wx),x=Q.map(a=>a[0]),y=Q.map(a=>a[1]),x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y),y1=Math.max(...y),W=this.el.clientWidth||600,H=this.el.clientHeight||500;this.v={x:(x0+x1)/2,y:(y0+y1)/2,k:Math.min((W-90)/Math.max(x1-x0,1e-9),(H-110)/Math.max(y1-y0,1e-9),256*2**12)}},
  fit(){this.fitTo(WY.area?this.round(WY.area):this.all())},round:p=>[[-.6,-.8],[.6,.8]].map(([a,b])=>({lat:p.lat+a,lon:p.lon+b})),
  // Keeps your view while you explore. Only a different trip, or a new area, moves the map.
  fitIf(){const s=cur+(WY.area?WY.area.lat+','+WY.area.lon:'')+(t2().stops.length?'y':'n');if(this.sig!==s||this.mode==='o'&&!this.v){this.sig=s;this.fit()}},
  unxy(x,y){const r=this.el.getBoundingClientRect();x-=r.left;y-=r.top;if(this.mode==='g'){const q=this.ov.getProjection()?.fromContainerPixelToLatLng(new google.maps.Point(x,y));return q&&{lat:q.lat(),lon:q.lng()}}const v=this.v,a=v.x+(x-r.width/2)/v.k,b=v.y+(y-r.height/2)/v.k;return {lat:Math.atan(Math.sinh(Math.PI*(1-2*b)))*180/Math.PI,lon:a*360-180}},
  bind(){const el=this.el,wrt=e=>e.target.closest?.('.wrt');
    el.addEventListener('pointerdown',e=>{const w=wrt(e);if(!w||e.button)return;e.stopPropagation();e.preventDefault();this.pull={l:+w.dataset.l,x:e.clientX,y:e.clientY,on:false,id:e.pointerId}},true);
    for(const k of ['mousedown','touchstart'])el.addEventListener(k,e=>{if(wrt(e)){e.stopPropagation();if(e.cancelable)e.preventDefault()}},{capture:true,passive:false});
    el.addEventListener('wheel',e=>{},{passive:true})},
  svg(xy,W,H){
    const t=t2(),P=wayPath(t),A=WY.area,D=wayShown().slice(0,170),box=[],lab=[],out=(a,b)=>a<-30||b<-30||a>W+30||b>H+30,one=WY.sel&&wayItems().find(x=>x.id===WY.sel);this.at=[];let h=P.L.map((l,i)=>l.air?`<path d="${gPath(l.L,xy)}" fill="none" stroke="#355a40" stroke-width="2.6" stroke-dasharray="1 7" stroke-linecap="round" pointer-events="none"/>`:gLine([l.L],xy)+`<path class="wrt" data-l="${i}" d="${gPath(l.L,xy)}" fill="none" stroke="transparent" stroke-width="22" stroke-linecap="round"/>`).join('');
    const p=this.pull;if(p?.on&&p.p){const l=P.L[p.l],a=xy(l.a),b=xy(l.b),c=xy(p.p);h+=`<g pointer-events="none"><path d="M${a.join()}L${c.join()}L${b.join()}" fill="none" stroke="#b9472f" stroke-width="3.5" stroke-dasharray="9 7" stroke-linejoin="round"/><circle cx="${c[0]}" cy="${c[1]}" r="9" fill="#fffdf6" stroke="#b9472f" stroke-width="3.5"/></g>`}
    if(A){const c=xy(A),e=xy({lat:A.lat+.5,lon:A.lon}),r=Math.max(12,Math.abs(c[1]-e[1]));h+=`<circle cx="${c[0]}" cy="${c[1]}" r="${r}" fill="#ffd97d22" stroke="#b9472f" stroke-width="2" stroke-dasharray="5 6" pointer-events="none"/>`}
    const S=seqOf(t);let n=0;const mine=[startPt(t),...S.map(a=>a.s||a.v).filter(hasPin)].map((s,i)=>({s,a:xy(s),no:i&&s.k?++n:0,home:!i}));for(const m of mine){const r=m.no?12:m.home?7:6;box.push([m.a[0]-r,m.a[1]-r,m.a[0]+r,m.a[1]+r]);lab.push([m.a,m.s.n,0])}
    const dots=D.filter(x=>x!==one).map((x,i)=>{const [a,b]=xy(x);if(out(a,b))return '';const r=x.c==='park'?9:i<40?7:5;this.at.push([x.id,a,b]);if(i<60){box.push([a-r,b-r,a+r,b+r]);lab.push([[a,b],x.n.replace(/, [A-Z]{2}$/,''),x.c==='park'?1:2+i/20])}return this.dot(x,a,b,r)}).reverse().join('');
    h+=dots+mine.map(m=>`<g pointer-events="none">${m.home?`<rect x="${m.a[0]-7}" y="${m.a[1]-7}" width="14" height="14" fill="#1f2a24" stroke="#fffdf6" stroke-width="2"/>`:`<circle cx="${m.a[0]}" cy="${m.a[1]}" r="${m.no?12:6}" fill="${m.no?'#b9472f':KIND[m.s.c||'poi'][2]}" stroke="#fffdf6" stroke-width="2.4"/>${m.no?`<text class="no" x="${m.a[0]}" y="${m.a[1]+4.5}">${m.no}</text>`:''}`}</g>`).join('');
    if(one){const [a,b]=xy(one);this.at.push([one.id,a,b]);h+=this.dot(one,a,b,12,true);lab.push([[a,b],one.n,-1])}return h+names(lab,box,1,[0,0,W,H],this.el)},
  dot:(x,a,b,r,on)=>`<g class="spn" data-spin="${E(x.id)}" tabindex="0" role="button" aria-label="${E(x.n)}"><title>${E(x.n)}</title><circle cx="${a}" cy="${b}" r="15" fill="transparent"/><circle cx="${a}" cy="${b}" r="${r}" fill="${x.c==='park'?'#355a40':KIND[x.c]?.[2]||'#b5613f'}" stroke="${on||x.c==='park'?'#ffd97d':'#fffdf6'}" stroke-width="${on?4:2.2}"/></g>`,
  card(){const c=this.el?.querySelector('.spc'),x=WY.sel&&wayItems().find(x=>x.id===WY.sel);if(!c)return;c.hidden=!x;const k=x?x.id+x.mi+t2().stops.length:'';if(x&&c._k!==k){c._k=k;c.innerHTML=`<div>${wayInfo(x)}<p class="row">${wayBtns(x)}</p></div><button class="bx" type="button" data-wsel="" aria-label="Close">×</button>`}},
  draw(){if(!this.el?.isConnected)return;if(this.mode==='g'){this.ov?.draw?.();this.card();return}SM.draw.call(this)},
  // Inside Claude no map pictures can load, so the pins sit on plain ground
  src(k,m){m.onerror=()=>m.hidden=true;if(!HOSTED)m.src=TILE+k+'.png'}
});
addEventListener('pointermove',e=>{const p=WM.pull;if(!p||e.pointerId!==p.id)return;if(!p.on&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<7)return;p.on=true;p.p=WM.unxy(e.clientX,e.clientY);if(!WM.raf2)WM.raf2=requestAnimationFrame(()=>{WM.raf2=0;WM.draw()})});
const pullEnd=ok=>e=>{const p=WM.pull;if(!p||e.pointerId!==p.id)return;WM.pull=null;WM.held=Date.now();const q=ok&&WM.unxy(e.clientX,e.clientY);WM.draw();if(q)lookAt(q,wayPath().L[p.l]?.g)};
addEventListener('pointerup',pullEnd(true));addEventListener('pointercancel',pullEnd(false));
// A landmark named on Google's own map can be added too. Its pin is the spot you pressed.
async function gPoi(id,p){
  const x={id:'g'+flat(id).slice(0,30),n:'Selected place',c:'poi',lat:p.lat,lon:p.lon,d:'',s:90,g:id};if(gUsed()>=SG.cap){toast('This device reached its monthly limit for Google places.');return}gUsed(1);
  try{const {Place}=await google.maps.importLibrary('places'),q=new Place({id});await q.fetchFields({fields:['displayName','types','rating','userRatingCount','websiteURI']});x.n=str(q.displayName,80)||x.n;x.rate=q.rating||0;x.rn=q.userRatingCount||0;x.w=web(str(q.websiteURI,500).replace(/^http:/,'https:'));const T=q.types||[];x.c=T.includes('locality')?'town':T.some(v=>/state_park/.test(v))?'state':T.some(v=>/museum|histor|monument/.test(v))?'hist':T.some(v=>/hiking/.test(v))?'hike':T.some(v=>/campground|rv_park/.test(v))?'camp':T.some(v=>/lodging|hotel/.test(v))?'hotel':T.some(v=>/restaurant|cafe|food/.test(v))?'food':'poi';WY.extra=x;WY.v++;wayPick(x.id)}
  catch{toast('Google didn\'t return that place. Check that Places API (New) is on for your key.')}
}

/* ---------- the page ---------- */
const wayInfo=x=>`<b>${E(x.n)}</b> ${x.rate?spStars(x):''}${x.d?`<p>${E(x.d)}</p>`:''}<p class="m">${[x.mi===null?'':x.mi<1?'Right on your route':`${Math.round(x.mi)} ${Math.round(x.mi)===1?'mile':'miles'} off your route`,addsMi(x),x.v>=1000?`${N(Math.round(x.v/100)*100)} Wikipedia views last month`:''].filter(Boolean).join(' · ')}</p><p class="m">${x.u?`<a href="${E(x.u)}" target="_blank" rel="noopener noreferrer">${E((x.src||'More').split(', ')[0])}</a> `:x.w?`<a href="${E(x.w)}" target="_blank" rel="noopener noreferrer">Website</a> `:''}<a href="${E(gLink(x))}" target="_blank" rel="noopener">Photos and reviews</a></p>`;
const wayBtns=x=>x.pk?`<button class="b sm go" data-wadd="${E(x.id)}|1">Add this park</button>`:nights(x)?`<button class="b sm go" data-wadd="${E(x.id)}|1">Stay the night</button><button class="b sm" data-wadd="${E(x.id)}|">Quick stop</button>`:`<button class="b sm go" data-wadd="${E(x.id)}|">Quick stop</button><button class="b sm" data-wadd="${E(x.id)}|1">Stay the night</button>`;
const wayCard=x=>`<li class="fc wc${WY.sel===x.id?' on':''}" data-wid="${E(x.id)}"><span class="fci" style="background:${x.c==='park'?'var(--green)':KIND[x.c]?.[2]||KIND.poi[2]}"></span><div><button class="lk scn" data-wsel="${E(x.id)}"><b>${E(x.n)}</b></button><span class="m"> ${x.c==='park'?'National park':E(KIND[x.c]?.[1]||'')}</span>${x.d?`<p>${E(x.d)}</p>`:''}<p class="m">${[x.mi===null?`${Math.round(x.far)} miles from there`:x.mi<1?'Right on your route':`${Math.round(x.mi)} ${Math.round(x.mi)===1?'mile':'miles'} off your route`,addsMi(x)].join(' · ')}</p><p class="row">${wayBtns(x)}</p></div></li>`;
const wayPick=id=>{WY.sel=id||'';if(id){const x=wayItems().find(x=>x.id===id);if(x)WM.to(x)}WM.draw();WM.card();document.querySelectorAll('#wl .wc').forEach(c=>c.classList.toggle('on',c.dataset.wid===WY.sel));const c=id&&document.querySelector(`#wl .wc[data-wid="${CSS.escape(id)}"]`);if(c&&!low.matches)c.scrollIntoView({block:'nearest'})};
function wayList(){
  const t=t2(),A=WY.area,I=wayShown(),G=wayGroups(t),K=new Set(wayItems().map(x=>x.c)),busy=WY.left&&navigator.onLine&&!HOSTED;let h='';
  const chips=`<div class="wkf" role="group" aria-label="Kind of place">${WKIND.filter(([k])=>!k||K.has(k)).map(([k,n])=>`<button class="chip${WY.kind===k?' on':''}" type="button" data-wkind="${k}" aria-pressed="${WY.kind===k}">${n}</button>`).join('')}</div>`;
  const say=busy?`Gathering ideas from travel guides and Wikipedia. ${pl(WY.left,'area')} to go.`:HOSTED?'Inside Claude only cities, parks and Park Service sites show. Your own site finds much more.':!navigator.onLine?'You\'re offline, so this shows what was found before.':'';
  if(A){const L=I.filter(x=>x.far<=45).sort((a,b)=>b.s/(1+b.far/25)-a.s/(1+a.far/25)),m=WY.more.has('a')?60:14;h+=`<section id="w-area" class="wsec war"><div class="phead"><h3>Around ${E(A.n||'this spot')}</h3><button class="b sm" data-warx="1">Back to the whole route</button></div>${L.length?`<ul class="fl2 wls">${L.slice(0,m).map(wayCard).join('')}</ul>${L.length>m?'<p><button class="b sm" data-wmore="a">Show more here</button></p>':''}`:`<p class="m">${busy?'Looking around here.':'Nothing well known within 45 miles.'}</p>`}<p><button class="lk" data-wvia="1">Just send the route through here</button></p></section>`}
  else G.forEach((g,i)=>{const L=I.filter(x=>x.g===i&&x.mi!==null),m=WY.more.has(String(i))?60:7,T=L.slice(0,m).sort((a,b)=>(a.l-b.l)||a.at-b.at);h+=`<section class="wsec"><h3>${E(g.a.n)} to ${E(g.b.n)}</h3>${T.length?`<ul class="fl2 wls">${T.map(wayCard).join('')}</ul>${L.length>m?`<p><button class="b sm" data-wmore="${i}">Show ${Math.min(53,L.length-m)} more</button></p>`:''}`:`<p class="m">${wayPath(t).L.some(l=>l.g===i&&!l.air)?busy?'Looking.':'Nothing matches here.':'You fly this part.'}</p>`}</section>`});
  return chips+(say?`<p class="m" role="status">${say}</p>`:'')+h;
}
function wayStrip(t,c){
  return `<ol class="wst">${[`<li class="wh"><b>${E(startPt(t).n)}</b></li>`,...seqOf(t).map(a=>{const x=a.s||a.v,pk=a.s&&PARKS[a.s.id];return `<li class="${a.s?pk?'pk':'ni':'vi'}"><b>${E(x.n)}</b>${a.s?`<span class="m">${pl(a.s.d,'day')}</span>`:'<span class="m">quick stop</span>'}${pk?'':`<button class="lk" data-swap="${rowKey(a)}">${a.s?'Make it a quick stop':'Stay the night'}</button><button class="bx unx" data-${a.s?'rm':'rmv'}="${rowKey(a)}" aria-label="Remove ${E(x.n)}">×</button>`}</li>`}),`<li class="wh"><b>${E(endPt(t).n)}</b></li>`].join('')}</ol>`;
}
function wayView(){
  const p=plan(),t=p.trips[0],el=$('v-way');if(!t.stops.length){el.innerHTML='<div class="empty"><h3>Choose your parks first</h3><p>Your parks set the route. Then this page shows what else is worth seeing along it.</p><p style="margin-top:12px"><a class="b go" href="#plan">Choose parks</a></p></div>';return}
  const c=calc(t),n=seqOf(t).filter(a=>a.v||!PARKS[a.s.id]).length;wantLegs(t);if(WY.cur!==cur){WY.cur=cur;WY.area=null;WY.sel='';WY.extra=null;WY.more.clear()}
  const y=$('wl')?.scrollTop||0;el.innerHTML=`${gShareBox()}<div class="phead"><div><h2>What else is out there?</h2><p>${N(c.mi)} miles and ${pl(c.days,'day')} so far. Add anything that looks good, and the route bends to meet it.</p></div><a class="b go" href="#days">Next: plan each day</a></div>
  <div class="wayg"><div class="wleft"><details class="wrt0"${WY.open?' open':''}><summary><b>Your route</b> <span class="m">${n?pl(n,'stop')+' besides the parks':'only parks so far'}</span></summary>${wayStrip(t,c)}<p class="m"><a href="#plan">Change parks, order or days</a></p></details><label class="wmi">How far off the route<select id="w-mi">${[[10,'10 miles'],[30,'30 miles'],[60,'60 miles']].map(([v,l])=>`<option value="${v}"${v===WY.mi?' selected':''}>${l}</option>`).join('')}</select></label><div id="wl">${wayList()}</div></div>
  <div class="wright"><div id="wmap"></div><p class="m">Pull the red line toward somewhere you'd like to go, or press anywhere on the map, to see what's there.</p></div></div>`;$('wl').scrollTop=y;
  el.querySelector('.wrt0').addEventListener('toggle',e=>WY.open=e.target.open);WM.mount($('wmap'));const k=wayPath(t).k;if(wayView.k!==k){wayView.k=k;setTimeout(()=>{if(view==='way')wayLoad()})}
}
// New finds change the list and the pins. The page and the map stay where they are.
function waySync(){if(view!=='way'||!$('wl'))return;if(wayPath().k!==wayView.k){wayView.k=wayPath().k;wayLoad();return}const el=$('wl'),y=el.scrollTop,a=document.activeElement?.closest?.('#wl')?document.activeElement.dataset:null,h=wayList();if(el._h!==h){el._h=h;el.innerHTML=h;el.scrollTop=y;if(a?.wkind!==undefined)el.querySelector(`[data-wkind="${a.wkind}"]`)?.focus({preventScroll:true})}WM.fitIf();WM.draw()}
function wayClick(b,D){
  if(D.wadd){const [i,s]=D.wadd.split('|');wayAdd(i,!!s);return true}
  if(D.wsel!==undefined){wayPick(D.wsel);if(D.wsel&&low.matches)WM.el.scrollIntoView({block:'nearest'});return true}
  if(D.wkind!==undefined){WY.kind=D.wkind;waySync();return true}if(D.wmore){WY.more.add(D.wmore);waySync();return true}
  if(D.warx){WY.area=null;WY.more.delete('a');waySync();return true}
  if(D.wmz){+D.wmz?WM.zoom(+D.wmz):(WM.fitTo(WM.all()),WM.draw());return true}
  if(D.wlook){const c=WM.bounds();if(c)lookAt({lat:(c.s+c.n)/2,lon:(c.w+c.e)/2});return true}
  if(D.wvia){const A=WY.area;WY.extra={id:'via',n:A.n?'Near '+A.n:'On the way',c:'poi',lat:A.lat,lon:A.lon,d:'',s:1};WY.v++;WY.area=null;wayAdd('via',false);return true}
  return false;
}
const wayChange=x=>{if(x.id!=='w-mi')return false;WY.mi=+x.value;gset('parks27way',JSON.stringify({mi:WY.mi}));waySync();return true};
document.addEventListener('keydown',e=>{const g=e.target.closest?.('#wmap .spn');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();wayPick(g.dataset.spin)}},true);
