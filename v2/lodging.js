// Choosing where to stay: every hotel, campground and RV park near the day's end, on a map and in a list.
// With a Google Maps key the places and star ratings come from Google and sit on Google's map, as its terms require.
// Without one they come from OpenStreetMap. Park Service campgrounds join both, with their RV limits.
const SP={kind:'camp',mi:25,rate:0,rv:false,sel:'',n:30,key:'',list:null,busy:false,err:'',full:false,bad:'',run:0,...(()=>{try{const v=JSON.parse(localStorage.getItem('parks27stay')||'{}');return {...(['any','hotel','camp'].includes(v.kind)?{kind:v.kind}:{}),...([10,25,50,100].includes(v.mi)?{mi:v.mi}:{}),...([0,3.5,4,4.5].includes(v.rate)?{rate:v.rate}:{}),rv:!!v.rv}}catch{return {}}})()};
const SCACHE=new Map(),SG={cap:450},GO=()=>!HOSTED&&!!gkey()&&!SP.bad&&GS.bad!==gkey(),spKeep=()=>gset('parks27stay',JSON.stringify({kind:SP.kind,mi:SP.mi,rate:SP.rate,rv:SP.rv}));
const spAt=D=>{const e=D.kind==='stop'?D.r.s:dayEnd(D,true);return {n:e.mid||!e.n?'where this day\'s drive ends':e.n,mid:!!(e.mid||!e.n),lat:e.lat,lon:e.lon}};
// What a map entry says about RVs: true, false, or null when it doesn't say
const rvOf=g=>{const y=v=>/^(yes|designated|permissive|customers)$/.test(v||'');if(g.tourism==='caravan_site'||y(g.caravans)||y(g.caravan)||y(g.motorhome))return true;if(g.caravans==='no'||g.motorhome==='no'||g.backcountry==='yes'||g.tents==='only')return false;return y(g.sanitary_dump_station)||rvName(g.name)?true:null},rvName=n=>/\bR\.?V\.?s?\b|\bKOA\b|motor ?home|travel trailer/i.test(n||'');
const nearRect=(p,mi)=>{const a=mi/69.05,o=mi/(69.17*Math.max(.2,Math.cos(rad(p.lat))));return {s:p.lat-a,n:p.lat+a,w:p.lon-o,e:p.lon+o}};

async function osmStays(p,mi,kinds,box){
  const q=box?`(${[box.s,box.w,box.n,box.e].map(v=>v.toFixed(4)).join()})`:`(around:${Math.round(mi*1609)},${p.lat.toFixed(4)},${p.lon.toFixed(4)})`,ql=`[out:json][timeout:50];(${kinds.map(k=>KP[k][2].map(x=>`nwr[${x}][name]${q};`).join('')).join('')});out center tags 2500;`,c=new AbortController(),T=setTimeout(()=>c.abort(),60000);
  let j;try{const r=await fetch(OVER,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:'data='+encodeURIComponent(ql),signal:c.signal});if(!r.ok)throw Error(r.status);j=await r.json();if(/error|timed out/i.test(j.remark||'')&&!j.elements?.length)throw Error(504)}
  catch(e){const E1=[];for(const k of kinds){const b=await backupFind([p],k,mi);if(b)E1.push(...b.elements)}if(!E1.length)throw e;j={elements:E1,part:true}}finally{clearTimeout(T)}
  const L=[];for(const e of j.elements||[]){const g=e.tags||{},lat=e.lat??e.center?.lat,lon=e.lon??e.center?.lon;if(!Number.isFinite(lat)||!Number.isFinite(lon)||!g.name||/^(private|no)$/.test(g.access||''))continue;const camp=/camp_site|caravan_site/.test(g.tourism||'');
    L.push({id:'o'+e.type[0]+e.id,n:str(g.name,80),c:camp?'camp':'hotel',lat:+lat.toFixed(5),lon:+lon.toFixed(5),t:KIND1[g.tourism]||(camp?'Campground':'Hotel'),u:web(str(g.website||g['contact:website']||g.url,500).replace(/^http:/,'https:')),op:camp?str(g.operator,60):'',rv:camp?rvOf(g):null,x:camp?[g.power_supply==='yes'?'Hookups':'',g.sanitary_dump_station==='yes'?'Dump station':'',/required/.test(g.reservation||'')?'Reservation required':''].filter(Boolean):[],src:'OpenStreetMap'})}
  return {L,full:(j.elements||[]).length>=2500,part:!!j.part};
}
// Park Service campgrounds at every site in range, with the longest RV each one takes
async function npsCamps(p,mi){
  if(!SET.nps)return [];const U=Object.keys(AREA).filter(k=>crow(SITE1(k),p)<mi+25).sort((a,b)=>crow(SITE1(a),p)-crow(SITE1(b),p)).slice(0,12);if(!U.length)return [];
  const j=await npsGet('campgrounds?limit=100&parkCode='+[...new Set(U.map(code))].join(',')),yes=v=>v===true||v==='1'||/^yes|^true/i.test(v||'');
  return (j.data||[]).map(x=>{const lat=coord(x.latitude,90),lon=coord(x.longitude,180),a=x.accessibility||{},len=+a.rvMaxLength||0,s=x.campsites||{};return lat===null||!lat?null:{id:'n'+x.id,n:str(x.name,80),c:'camp',lat,lon,t:'Park Service campground',u:web(x.reservationUrl)||web(x.url),op:'National Park Service',rv:yes(a.rvAllowed)||yes(a.rvOnly)||len>0?true:a.rvAllowed!=null&&a.rvAllowed!==''?false:null,x:[len?`RVs up to ${len} feet`:'',+s.electricalHookups?'Hookups':'',+s.totalSites?s.totalSites+' sites':'',x.fees?.[0]?.cost>0?`$${N(+x.fees[0].cost)} a night`:'',+x.numberOfSitesReservable?'Can be reserved':'First come, first served'].filter(Boolean),src:'National Park Service'}}).filter(Boolean);
}
// Google lists at most 20 places a question, so a wide search asks about each quarter of the area. A monthly count on this device stops well short of the free allowance.
const gUsed=n=>{const m=today().slice(0,7);let v={};try{v=JSON.parse(gget('parks27gq')||'{}')}catch{}if(v.m!==m)v={m,n:0};if(n){v.n+=n;gset('parks27gq',JSON.stringify(v))}return v.n};
async function googleStays(p,mi,kinds,box){
  await gload(gkey());const {Place}=await google.maps.importLibrary('places'),R=box||nearRect(p,mi),T=mi<=10?[R]:[[R.s,p.lat,R.w,p.lon],[R.s,p.lat,p.lon,R.e],[p.lat,R.n,R.w,p.lon],[p.lat,R.n,p.lon,R.e]].map(([s,n,w,e])=>({s,n,w,e})),Q=[...(kinds.includes('hotel')?[['hotels and lodges','lodging','hotel']]:[]),...(kinds.includes('camp')?[['campground','campground','camp'],['RV park','rv_park','camp']]:[])],J=T.flatMap(t=>Q.map(q=>[t,q]));
  if(gUsed()+J.length>SG.cap)throw Error('cap');gUsed(J.length);const M=new Map();let bad=0,err;
  await pool(J,4,async([t,[text,type,c]])=>{try{const {places}=await Place.searchByText({textQuery:text,includedType:type,useStrictTypeFiltering:true,maxResultCount:20,locationRestriction:{south:t.s,north:t.n,west:t.w,east:t.e},fields:['id','displayName','location','rating','userRatingCount','websiteURI','types']});
    for(const x of places||[]){const lat=x.location?.lat(),lon=x.location?.lng();if(!Number.isFinite(lat)||!x.displayName)continue;const camp=c==='camp'||(x.types||[]).some(v=>/^(campground|rv_park)$/.test(v)),o=M.get(x.id);if(o){if(type==='rv_park')o.rv=true;continue}if(camp&&!kinds.includes('camp'))continue;
      M.set(x.id,{id:'g'+x.id,g:x.id,n:str(x.displayName,80),c:camp?'camp':'hotel',lat,lon,t:camp?(type==='rv_park'?'RV park':'Campground'):'Hotel or lodge',u:web(str(x.websiteURI,500).replace(/^http:/,'https:')),rate:x.rating||0,rn:x.userRatingCount||0,rv:camp&&(type==='rv_park'||(x.types||[]).includes('rv_park')||rvName(x.displayName))?true:null,x:[],src:'Google Maps'})}}catch(e){bad++;err=e}});
  if(bad===J.length)throw err||Error('google');return {L:[...M.values()],full:[...M.values()].length>=J.length*18};
}
// The same campground from two sources becomes one, keeping Google's rating and the other source's RV details
function joinStays(A,B){const o=A.map(x=>({...x,x:[...x.x]}));for(const y of B){const k=flat(y.n).replace(/campgrounds?|rvpark|resort/g,''),z=o.find(x=>x.c===y.c&&crow(x,y)<.8&&(crow(x,y)<.06||(q=>q&&k&&(q.includes(k)||k.includes(q)))(flat(x.n).replace(/campgrounds?|rvpark|resort/g,''))));if(!z){o.push(y);continue}z.rv=z.rv===true||y.rv===true?true:z.rv??y.rv;z.x=[...new Set([...z.x,...y.x])];z.u=z.u||y.u;z.op=z.op||y.op;z.o=z.o||{lat:y.lat,lon:y.lon};if(!z.src.includes(y.src))z.src+=', '+y.src}return o}

async function staysLoad(D,again){
  if(SP.area&&SP.area.day!==cur+D.id)SP.area=null;const p=spAt(D),Z=SP.area,c0=Z||p,m0=Z?Z.mi:SP.mi,G=GO(),kinds=SP.kind==='any'?['hotel','camp']:[SP.kind],k=[p.lat.toFixed(3),p.lon.toFixed(3),Z?Object.values(Z.box).map(v=>v.toFixed(3)).join('/'):SP.mi,SP.kind,G?'g':'o',SET.nps?'n':''].join();if(SP.key===k&&(SP.busy||SP.list)&&!again)return;
  if(SP.key!==k){SP.sel='';SP.n=30;if(!Z)SP.fit=true}SP.key=k;SP.err='';if(SCACHE.has(k)&&!again){Object.assign(SP,SCACHE.get(k),{busy:false});stayDraw();return}
  if(HOSTED){SP.list=[];SP.err='This search works on your own site. Claude blocks outside data here.';stayDraw();return}if(!navigator.onLine){SP.list=[];SP.err='You\'re offline. Places show up when you\'re connected.';stayDraw();return}
  const run=++SP.run;SP.busy=true;SP.list=null;stayDraw();let L=[],full=false,err='';
  const camp=kinds.includes('camp'),jobs=[camp?npsCamps(c0,m0).then(x=>x,()=>[]):[]];
  if(G)jobs.push(googleStays(c0,m0,kinds,Z?.box).then(r=>({...r,g:1}),e=>{SP.bad=e.message==='cap'?'cap':'google';return osmStays(c0,m0,kinds,Z?.box)}),camp?osmStays(c0,m0,['camp'],Z?.box).catch(()=>null):null);else jobs.push(osmStays(c0,m0,kinds,Z?.box));
  try{const [n,a,b]=await Promise.all(jobs);if(run!==SP.run)return;L=joinStays(a.L,b&&a.g?b.L:[]);L=joinStays(L,n);full=a.full;if(a.part)err='The map service is busy, so this shows only the closest places.'}
  catch(e){if(run!==SP.run)return;err=/429|504/.test(e.message)?'The map service is busy. Wait a minute, then try again.':'Could not reach the map service. Try again shortly.'}
  L=L.map(x=>({...x,mi:crow(p,x)})).filter(x=>Z?inBox(x,Z.box):x.mi<=SP.mi+.3).sort((a,b)=>a.mi-b.mi);const v={list:L,full,err};if(!err)SCACHE.set(G&&SP.bad?k.replace(',g,',',o,'):k,v);if(G&&SP.bad)SP.key=k.replace(',g,',',o,');Object.assign(SP,v,{busy:false},Z?{}:{fit:true});stayDraw();
}
const inBox=(x,b)=>x.lat>=b.s&&x.lat<=b.n&&x.lon>=b.w&&x.lon<=b.e;
// The list follows the map: only places you can see on it right now
const spIn=()=>{const b=SM.bounds(),L=spShown();return b?L.filter(x=>inBox(x,b)):L};
const spShown=()=>(SP.list||[]).filter(x=>(!SP.rate||!GO()||x.rate>=SP.rate)&&(!SP.rv||x.c==='camp'&&x.rv===true));
const spStars=x=>x.rate?`<span class="grt"><b>${x.rate.toFixed(1)}</b> <span aria-hidden="true">★</span><span class="sr1">stars</span> (${N(x.rn)})</span>`:'';
const gLink=x=>x.g?`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(x.n)}&query_place_id=${encodeURIComponent(x.g)}`:mapLink(x);
const spHas=(D,x)=>{const b=bedOf(D,plan());return !!b&&!b.home&&flat(b.n)===flat(x.n)};
function stayCard(D,x){return `<li class="fc sc${SP.sel===x.id?' on':''}" data-sid="${E(x.id)}"><span class="fci" style="background:${KIND[x.c][2]}"></span><div><button class="lk scn" data-spin="${E(x.id)}"><b>${E(x.n)}</b></button> ${spStars(x)}<p class="m">${[x.t,(x.mi<10?x.mi.toFixed(1):Math.round(x.mi))+' miles away',x.op&&x.op!==x.t?x.op:''].filter(Boolean).map(E).join(', ')}</p>${x.c==='camp'?`<p>${x.rv?'<span class="tg w">RVs welcome</span>':x.rv===false?'<span class="tg">Tents only</span>':'<span class="m">Doesn\'t say if it takes RVs</span>'} <span class="m">${x.x.map(E).join(', ')}</span></p>`:''}<p class="m">${x.u?`<a href="${E(x.u)}" target="_blank" rel="noopener noreferrer">Website</a> `:''}<a href="${E(gLink(x))}" target="_blank" rel="noopener">${x.g?'Reviews on Google Maps':'Look up on Google Maps'}</a></p></div>${spHas(D,x)?'<span class="tg w">Staying here</span>':`<button class="b sm go" data-stayat="${E(x.id)}">Stay here</button>`}</li>`}
function spRes(D){
  const p=spAt(D),A=spShown(),L=spIn(),more=A.length-L.length,Z=SP.area,where=Z?'the area you searched':`${SP.mi} miles of ${E(p.n)}`,un=SP.rv?(SP.list||[]).filter(x=>x.c==='camp'&&x.rv===null).length:0;
  return `<p class="m" role="status" id="sp-say">${SP.busy?`Looking ${Z?'in this part of the map':'within '+where}`:SP.err?`${E(SP.err)} <button class="lk" data-sagain="1">Try again</button>`:SP.list?`${pl(L.length,'place')} on the map now, closest first.${more?` ${N(more)} more ${more===1?'is':'are'} off the edge, ${Z?'in':'within'} ${where}.`:''}${SP.full?' There are more than one search can list. Zoom in and search again to see the rest.':''}${un?` ${pl(un,'campground')} ${un===1?'doesn\'t':'don\'t'} say either way about RVs, so ${un===1?'it isn\'t':'they aren\'t'} shown.`:''}${GO()&&SP.rate&&SP.list.some(x=>!x.g)?' Places Google hasn\'t rated are hidden while you filter by stars.':''}`:''}</p>
  ${L.length?`<ul class="fl2" id="splist">${L.slice(0,SP.n).map(x=>stayCard(D,x)).join('')}</ul>${L.length>SP.n?`<p><button class="b sm" data-smore="1">Show more</button></p>`:''}`:''}`;
}
// Redraws only the list, so the map stays put while you move it
function spSync(){const el=$('spres');if(!el||view!=='days'||fopen!=='stay')return;const k=spIn().slice(0,SP.n).map(x=>x.id).join()+SP.busy+SP.sel+spShown().length;if(spSync.k===k&&el.dataset.k==='1')return;spSync.k=k;const y=$('splist')?.scrollTop||0,a=document.activeElement?.closest?.('#spres')?document.activeElement.dataset.stayat:'';el.innerHTML=spRes(dayNow());el.dataset.k='1';if($('splist'))$('splist').scrollTop=y;if(a)[...el.querySelectorAll('[data-stayat]')].find(x=>x.dataset.stayat===a)?.focus()}
// Once a place is chosen, it's the only one shown until you ask to change it
const spBed=D=>{const b=bedOf(D,plan());return b&&!b.home&&SP.open!==cur+D.id?b:null};
function stayChosen(D,b){
  const s=D.r.s,x=(SP.list||[]).find(x=>flat(x.n)===flat(b.n)),r=b.stay&&HUB.stays[b.stay],n=D.kind==='stop'&&s.d>1?planDays(plan()).filter(q=>q.r.s.k===s.k&&q.kind==='stop'&&flat(bedOf(q,plan())?.n||'')===flat(b.n)).length:1,p=spAt(D);
  return `<div class="spone"><span class="fci" style="background:${KIND[b.c]?.[2]||KIND.hotel[2]}"></span><div><p class="m">Staying at</p><h4>${E(b.n)}</h4>${x?spStars(x):''}<p class="m">${[adrOf(b)?'':b.c==='camp'?'Campground':'Hotel or lodge',n>1?`${n} nights`:'',b.lat!=null?`${crow(p,b).toFixed(1)} miles from ${E(p.n)}`:''].filter(Boolean).join(', ')}</p>${adrHtml(b)}${adrOf(b)&&restOf(b)?`<p class="tx">${E(restOf(b))}</p>`:''}${b.conf?`<p>Confirmation <b>${E(b.conf)}</b></p>`:''}${!b.stay&&b.lat==null?`<p class="m">No pin on the map. <button class="lk" data-opin="${b.i}">Set one</button></p>`:''}<p class="row">${b.url||r?.url?`<a class="b sm" href="${E(b.url||r.url)}" target="_blank" rel="noopener noreferrer">Website</a>`:''}<a class="b sm" href="${mapLink(b)}" target="_blank" rel="noopener">Map</a>${b.stay?`<button class="b sm" data-stay="${b.stay}">Reservation</button>`:`<button class="b sm" data-own="${b.i}">Edit</button><button class="b sm" data-pbook="${s.k}:${b.i}">Add reservation</button>`}</p></div><button class="b go" data-sopen="1">Choose a different place</button></div>`;
}
function staysPick(D){
  const b0=spBed(D);if(b0)return stayChosen(D,b0);
  const p=spAt(D),town=p.mid?'':p.n,gx=GO();
  return `${bedOf(D,plan())&&!bedOf(D,plan()).home?`<p class="goal">Staying at ${E(bedOf(D,plan()).n)} for now. <button class="b sm" data-sopen="0">Keep it</button></p>`:''}<p class="row ownr"><button class="b sm" data-own="">Add your own place</button><span class="m">A rental house, a friend's, or anywhere not listed here.</span></p><div class="spf"><div class="row" role="group" aria-label="Kind of place">${[['any','All'],['hotel','Hotels'],['camp','Campgrounds']].map(([k,t])=>`<button class="chip${SP.kind===k?' on':''}" type="button" data-skind="${k}" aria-pressed="${SP.kind===k}">${t}</button>`).join('')}<button class="chip${SP.rv?' on':''}" type="button" data-srv="1" aria-pressed="${SP.rv}">RV friendly</button></div><label>Within<select id="sp-mi">${[10,25,50,100].map(m=>`<option value="${m}"${m===SP.mi?' selected':''}>${m} miles</option>`).join('')}</select></label><label>Google rating<select id="sp-rate"${gx?'':' disabled'}>${[[0,'Any'],[3.5,'3.5 and up'],[4,'4 and up'],[4.5,'4.5 and up']].map(([v,t])=>`<option value="${v}"${v===SP.rate&&gx?' selected':''}>${t}</option>`).join('')}</select></label></div>
  ${gx||HOSTED?'':`<p class="m">${SP.bad==='cap'?'This device reached its monthly limit for Google searches, so these come from OpenStreetMap, without ratings.':SP.bad?'Google didn\'t return places, so these come from OpenStreetMap. Check that Places API (New) is on for your key, then <button class="lk" data-sgo="1">try Google again</button>.':'Star ratings need your Google Maps key. <button class="lk" data-sgo="0">Set it up</button>'}</p>`}
  <div id="smap"></div><div id="spres">${spRes(D)}</div>
  <p class="row">${town?`<a class="b sm" href="https://www.google.com/travel/search?q=${encodeURIComponent('hotels near '+town+(PARKS[D.r.s.id]&&D.kind==='stop'?' National Park':''))}" target="_blank" rel="noopener">Compare prices</a>`:''}<button class="b sm" id="dstay">Add a reservation</button></p><p class="m">${SP.list?.some(x=>x.g)?'<span class="gatt" translate="no">Google Maps</span> ':''}${SP.list?.some(x=>!x.g)?'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>. ':''}Call ahead with a big rig, since size limits change.</p>`;
}
const stayDraw=()=>{if(view==='days'&&fopen==='stay'&&$('dfinds')&&!document.activeElement?.closest?.('.itf,.dnl'))drawFinds(dayNow())};
// Runs after the tab is on the page: puts the map back and loads places if needed
function stayMount(D){if(spBed(D))return;const h=$('smap');if(!h)return;if(HOSTED){h.hidden=true;return}const p=spAt(D);const G=GO()&&!!window.google?.maps?.Map&&(SM.mode==='g'||SP.list?.some(x=>x.g));SM.want(h,G?'g':'o',p);staysLoad(D)}

/* ---------- the map ---------- */
const wx=p=>{const s=Math.sin(rad(p.lat));return [(p.lon+180)/360,.5-Math.log((1+s)/(1-s))/(4*Math.PI)]};
const SM={src(k,m){m.src=TILE+k+'.png'},lev:z=>z,credit:'<a class="osm" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>',el:null,mode:'',v:null,p:null,
  want(h,mode,p){if(!this.el||this.mode!==mode){this.el=document.createElement('div');this.el.className='smp '+mode;this.mode=mode;this.g=this.ov=null;SP.fit=true;if(mode==='g')this.google();else this.osm()}this.p=p;h.replaceWith(this.el);this.el.id='smap';requestAnimationFrame(()=>{if(SP.fit){this.fit();SP.fit=false}this.draw()})},
  pts(){return spShown()},
  bounds(){if(!this.el?.isConnected)return null;if(this.mode==='g'){const b=this.g?.getBounds?.();if(!b)return null;const n=b.getNorthEast(),s=b.getSouthWest();return {s:s.lat(),w:s.lng(),n:n.lat(),e:n.lng()}}const v=this.v,W=this.el.clientWidth,H=this.el.clientHeight;if(!v||!W)return null;const la=y=>Math.atan(Math.sinh(Math.PI*(1-2*y)))*180/Math.PI;return {w:(v.x-W/2/v.k)*360-180,e:(v.x+W/2/v.k)*360-180,n:la(v.y-H/2/v.k),s:la(v.y+H/2/v.k)}},
  pick(e){stayPin(this.hit(e))},tap(){stayOff()},
  moved(){clearTimeout(this.mt);this.mt=setTimeout(spSync,130)},
  fit(){const L=this.pts(),R=SP.area?.box||nearRect(this.p,Math.min(SP.mi,Math.max(3,...L.map(x=>x.mi+.5))));if(this.mode==='g'){this.g?.fitBounds({north:R.n,south:R.s,east:R.e,west:R.w},20);return}const W=this.el.clientWidth||600,H=this.el.clientHeight||380,a=wx({lat:R.n,lon:R.w}),b=wx({lat:R.s,lon:R.e}),k=Math.min((W-50)/(b[0]-a[0]),(H-60)/(b[1]-a[1]),256*2**15);this.v={x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,k}},
  to(x){if(this.mode==='g'){const b=this.bounds();if(b&&inBox(x,b))return;this.g?.panTo({lat:x.lat,lng:x.lon});return}const c=wx(x),W=this.el.clientWidth,H=this.el.clientHeight,q=[(c[0]-this.v.x)*this.v.k,(c[1]-this.v.y)*this.v.k];if(Math.abs(q[0])>W/2-40||Math.abs(q[1])>H/2-50){this.v.x=c[0];this.v.y=c[1]}},
  zoom(f,sx=0,sy=0){if(this.mode==='g'){this.g?.setZoom(this.g.getZoom()+(f>1?1:-1));return}const v=this.v,k=Math.max(256*2**4,Math.min(256*2**17,v.k*f)),r=1/v.k-1/k;v.x+=sx*r;v.y+=sy*r;v.k=k;this.draw()},
  // Where pins crowd together, a press picks the one whose center is closest
  hit(e){const r=this.el.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let b=null;for(const [id,a,c] of this.at||[]){const d=Math.hypot(a-x,c-y);if(d<24&&(!b||d<b.d))b={id,d}}return b?.id||e.target.closest('[data-spin]')?.dataset.spin},
  svg(xy,W,H){this.at=this.pts().map(x=>[x.id,...xy(x)]);const L=this.pts(),one=L.find(x=>x.id===SP.sel),dot=(x,s)=>{const [a,b]=xy(x);if(a<-20||b<-20||a>W+20||b>H+20)return '';const r=s?11:7.5;return `<g class="spn${s?' on':''}" data-spin="${E(x.id)}" tabindex="0" role="button" aria-label="${E(x.n+(x.rate?', '+x.rate+' stars':''))}"><title>${E(x.n)}</title><circle cx="${a}" cy="${b}" r="15" fill="transparent"/><circle cx="${a}" cy="${b}" r="${r}" fill="${KIND[x.c][2]}" stroke="${s?'#ffd97d':'#fffdf6'}" stroke-width="${s?4:2}"/></g>`},h=xy(this.p);return L.filter(x=>x!==one).slice(0,600).reverse().map(x=>dot(x)).join('')+`<g pointer-events="none"><circle cx="${h[0]}" cy="${h[1]}" r="9" fill="#1f2a24" stroke="#fffdf6" stroke-width="2.5"/><text x="${h[0]}" y="${h[1]+4}" text-anchor="middle" fill="#fff" font-size="12">★</text></g>`+(one?dot(one,true):'')},
  card(){const x=this.pts().find(x=>x.id===SP.sel),c=this.el.querySelector('.spc');if(!c)return;c.hidden=!x;if(x){const D=dayNow();c.innerHTML=`<div><b>${E(x.n)}</b> ${spStars(x)}<p class="m">${E([x.t,x.rv?'RVs welcome':'',x.mi.toFixed(1)+' miles away'].filter(Boolean).join(', '))}</p></div>${spHas(D,x)?'<span class="tg w">Staying here</span>':`<button class="b sm go" data-stayat="${E(x.id)}">Stay here</button>`}<button class="bx" type="button" data-spoff="1" aria-label="Close">×</button>`}},
  frame:`<button class="b sm sph" type="button" data-sarea="1">Search this area</button><div class="mz"><button class="b" type="button" data-smz="1.8" aria-label="Zoom in">+</button><button class="b" type="button" data-smz=".55" aria-label="Zoom out">−</button><button class="b" type="button" data-smz="0">Fit all</button></div><div class="spc" hidden></div>`,
  draw(){if(!this.el?.isConnected)return;if(this.mode==='g'){this.ov?.draw?.();this.card();return}
    const el=this.el,W=el.clientWidth,H=el.clientHeight,v=this.v;if(!W||!v)return;const z=this.lev(Math.max(3,Math.min(17,Math.round(Math.log2(v.k/256))))),n=2**z,s=v.k/n,ox=v.x*v.k-W/2,oy=v.y*v.k-H/2,T=el.querySelector('.dt0'),keep=new Map([...T.children].map(i=>[i.dataset.t,i]));
    for(let i=Math.floor(ox/s);i*s<ox+W;i++)for(let j=Math.max(0,Math.floor(oy/s));j*s<oy+H&&j<n;j++){const k=z+'/'+((i%n+n)%n)+'/'+j;let m=keep.get(k);if(!m){m=new Image();m.alt='';m.draggable=false;m.dataset.t=k;this.src(k,m);T.append(m)}keep.delete(k);const a=Math.round(i*s-ox),b=Math.round(j*s-oy);m.style.cssText=`left:${a}px;top:${b}px;width:${Math.round((i+1)*s-ox)-a}px;height:${Math.round((j+1)*s-oy)-b}px`}
    keep.forEach(m=>m.remove());const g=el.querySelector('svg');g.setAttribute('viewBox',`0 0 ${W} ${H}`);g.innerHTML=this.svg(p=>{const c=wx(p);return [c[0]*v.k-ox,c[1]*v.k-oy]},W,H);this.card();this.moved()},
  osm(){const el=this.el,P=new Map();let g=null,moved=false;el.innerHTML='<div class="dt0"></div><svg role="group" aria-label="Map of places to stay"></svg>'+this.frame+this.credit;
    const pos=e=>{const r=el.getBoundingClientRect();return [e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2]},mid=()=>{const a=[...P.values()];return a.length>1?{c:[(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2],d:Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])||1}:{c:a[0],d:1}},begin=()=>{g=P.size?{...mid(),v:{...this.v}}:null};
    el.addEventListener('pointerdown',e=>{if(e.button||P.size>1||e.target.closest('.mz,.spc,.sph,a'))return;P.set(e.pointerId,pos(e));if(P.size===1)moved=false;begin()});
    el.addEventListener('pointermove',e=>{if(!P.has(e.pointerId)||!g)return;P.set(e.pointerId,pos(e));const q=mid();if(!moved&&P.size<2&&Math.hypot(q.c[0]-g.c[0],q.c[1]-g.c[1])<6)return;if(!moved){moved=true;if(FX)FX.moved=true;try{el.setPointerCapture(e.pointerId)}catch{}}const k=Math.max(256*2**4,Math.min(256*2**17,g.v.k*(P.size>1?q.d/g.d:1)));this.v={k,x:g.v.x+g.c[0]/g.v.k-q.c[0]/k,y:g.v.y+g.c[1]/g.v.k-q.c[1]/k};if(!this.raf)this.raf=requestAnimationFrame(()=>{this.raf=0;this.draw()})});
    const end=e=>{if(P.delete(e.pointerId))begin()};el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);el.addEventListener('click',e=>{if(e.target.closest('.spn')){e.stopPropagation();e.preventDefault();if(!moved)this.pick(e)}else if(!moved&&this.tap&&!e.target.closest('.mz,.spc,.sph,a')){const r=el.getBoundingClientRect(),v=this.v,x=v.x+(e.clientX-r.left-r.width/2)/v.k,y=v.y+(e.clientY-r.top-r.height/2)/v.k;this.tap({lat:Math.atan(Math.sinh(Math.PI*(1-2*y)))*180/Math.PI,lon:x*360-180})}moved=false},true);
    el.addEventListener('wheel',e=>{if(e.target.closest('.spc'))return;e.preventDefault();this.zoom(Math.exp(Math.max(-40,Math.min(40,-e.deltaY))*.012),...pos(e))},{passive:false})},
  google(){const el=this.el;gUse('maps');el.innerHTML='<div class="gmb"></div>'+this.frame;const g=this.g=new google.maps.Map(el.firstChild,gOpts({zoom:6})),ov=this.ov=new google.maps.OverlayView(),s=document.createElementNS('http://www.w3.org/2000/svg','svg');
    s.setAttribute('class','glayer');s.addEventListener('click',e=>{if(e.target.closest('[data-spin]')){e.stopPropagation();stayPin(this.hit(e))}});ov.onAdd=()=>{ov.getPanes().overlayMouseTarget.append(s);google.maps.OverlayView.preventMapHitsFrom?.(s)};ov.onRemove=()=>s.remove();
    ov.draw=()=>{const pr=ov.getProjection(),b=el.firstChild,W=b.clientWidth,H=b.clientHeight;if(!pr||!W)return;const c=g.getCenter(),a=pr.fromLatLngToContainerPixel(c),d=pr.fromLatLngToDivPixel(c);s.style.cssText=`position:absolute;left:${d.x-a.x}px;top:${d.y-a.y}px;width:${W}px;height:${H}px;overflow:visible`;s.innerHTML=this.svg(p=>{const q=pr.fromLatLngToContainerPixel(new google.maps.LatLng(p.lat,p.lon));return [q.x,q.y]},W,H)};ov.setMap(g);g.addListener('click',()=>stayOff());g.addListener('idle',()=>{ov.draw();this.moved()})}
};
const stayOff=()=>{if(!SP.sel)return;SP.sel='';SM.draw();document.querySelectorAll('#splist .sc.on').forEach(x=>x.classList.remove('on'))};
function stayPin(id){SP.sel=id;const x0=spShown().find(x=>x.id===id);if(!x0)return;SM.to(x0);SM.draw();const i=spIn().findIndex(x=>x.id===id);if(i>=SP.n)SP.n=i+10;spSync();const U=$('splist');U?.querySelectorAll('.sc').forEach(x=>x.classList.toggle('on',x.dataset.sid===id));const c=U&&[...U.children].find(x=>x.dataset.sid===id);if(c&&U.scrollHeight>U.clientHeight+4)U.scrollTop=c.offsetTop-U.offsetTop-40}
// Google's terms don't let its map positions be kept, so a Google place is saved by name with a pin from OpenStreetMap when there is one
async function stayAt(id){
  const x=(SP.list||[]).find(x=>x.id===id),D=dayNow(),d0=dk,c0=cur;if(!x)return;let lat=x.lat,lon=x.lon;
  if(x.g){lat=lon=null;if(x.o){lat=x.o.lat;lon=x.o.lon}else{toast('Saving '+x.n);const h=await lookUp(x.n,x);if(h&&crow(h,x)<1.5){lat=+h.lat.toFixed(5);lon=+h.lon.toFixed(5)}if(dk!==d0||cur!==c0)return}}
  SP.open='';const s=D.r.s,one=D.kind==='stop'&&D.w===0?{}:place4(D);commit(()=>{const q=find(s.k).s,X={...q.x};for(const i in X)if(bed(X[i])&&(one.w===undefined?X[i].w===undefined||X[i].w===0:X[i].w===one.w))delete X[i];q.x={...X,[newId()]:{n:x.n,c:x.c,lat,lon,url:x.u||(x.g?gLink(x):''),...one}}});
  if(spHas(dayNow(),x))toast(`Staying at ${x.n}${one.w===undefined&&s.d>1?`, all ${s.d} nights`:''}.`,true);
}

/* ---------- a place of your own ---------- */
// A rental, a friend's house, or anything the search doesn't know. The address is enough, and a pin is a bonus.
const adrHtml=b=>adrOf(b)?`<p><a href="${E(mapLink(b))}" target="_blank" rel="noopener">${E(adrOf(b))}</a></p>`:'';
let MY=null;
function ownOpen(i){
  const D=dayNow(),s=D.r.s,x=i&&s.x?.[i];MY={i:x?i:'',k:s.k,day:D.id,cur};
  $('my-t').textContent=x?'Change '+x.n:'Your own place to stay';$('my-n').value=x?.n||'';$('my-a').value=adrOf(x);$('my-c').value=x?.c||'hotel';$('my-u').value=x?.url||'';$('my-x0').value=restOf(x);$('my-err').textContent=$('my-ok').textContent='';
  const pickN=!x&&D.kind==='stop'&&s.d>1&&D.w>0;$('my-ww').hidden=!pickN;$('my-w').innerHTML=`<option value="on">From ${md(D.d)} on</option><option value="all">Every night at ${E(s.n)}</option>`;$('myd').showModal();$('my-n').focus();
}
// Runs the full search and lists the matches under the box
async function ownLook(q){
  if(!MY)return;const M=MY;if(noLook()){$('my-ok').textContent=HOSTED?'Search works on your own site. You can still save what you typed.':'You\'re offline. You can still save what you typed.';return}
  sgShut();$('my-ok').textContent='Looking for it';const s=dayNow().r.s;let L=[],g;try{({L,g}=await seek(q,{lat:s.lat,lon:s.lon}))}catch{}if(MY!==M||$('my-a').value.trim()!==q)return;
  $('my-ok').textContent=L.length?'Press the right one.':'Nothing found. You can still save it as you typed it.';if(!L.length)return;SGN={id:'my-a',q,pk:[],L:L.slice(0,6),g};sgDraw0();
}
async function ownTake(o){
  const M=MY;if(!M)return;sgShut();if(o.p){$('my-ok').textContent='Getting its location';try{o=await gSpot(o)}catch(e){gfFail(e);if(MY===M)$('my-ok').textContent='Couldn\'t get its location. You can still save what you typed.';return}if(MY!==M)return}
  const a=o.a||'',n=o.n||'',full=str(!a?n:o.k||plainTxt(a).includes(plainTxt(n))?a:n+', '+a,200);$('my-a').value=full;if(o.k&&!$('my-n').value.trim())$('my-n').value=n;if(o.k==='camp')$('my-c').value='camp';
  MY.pt=o.lat!=null?{lat:+o.lat.toFixed(5),lon:+o.lon.toFixed(5),...gid(o),a:full}:null;$('my-ok').textContent=MY.pt?'Found. It will be on the map.':'';
}
function ownSave(){
  const M=MY;if(!M)return;const v=f=>$('my-'+f).value.trim(),a=str(v('a').replace(/\s+/g,' '),200),n=str(v('n')||a,80),u=v('u'),say=m=>{$('my-err').textContent=m};
  if(!n)return say('Add a name or an address.');if(u&&!web(u))return say('The link should start with https://');
  const D=dayNow();if(cur!==M.cur||D?.id!==M.day){MY=null;$('myd').close();return}
  const s=D.r.s,old=M.i&&s.x?.[M.i],all=!M.i&&!$('my-ww').hidden&&$('my-w').value==='all',moved=!old||adrOf(old)!==a||M.pt?.a===a,id=old?M.i:newId(),one=D.kind==='stop'&&(D.w===0||all)?{}:place4(D),note=[a&&'Address: '+a,v('x0')].filter(Boolean).join('\n'),fd=M.pt?.a===a&&M.pt,pt=fd||ptOf(a);sgShut();
  MY=null;$('myd').close();SP.open='';
  commit(()=>{const q=find(s.k).s,X={...q.x};if(!old)for(const i in X)if(bed(X[i])&&(all?!X[i].rt&&!(X[i].w<0):one.w===undefined?X[i].w===undefined||X[i].w===0:X[i].w===one.w))delete X[i];
    const o={...(old||one),n,c:$('my-c').value,url:u,note,lat:moved?pt?.lat??null:old.lat,lon:moved?pt?.lon??null:old.lon};if(moved){delete o.g;delete o.gt;if(fd?.g){o.g=fd.g;o.gt=fd.gt}}for(const f of ['url','note'])if(!o[f])delete o[f];q.x={...X,[id]:o}});
  toast(old?n+' saved.':`Staying at ${n}${one.w===undefined&&s.d>1?`, all ${s.d} nights`:''}.`,true);if(moved&&a&&!pt)ownPin(M.cur,s,id,a);
}
// Looks the address up after it's saved. Only a match with the same house number counts, so a wrong pin is never added.
async function ownPin(pid,s,id,a){
  if(noLook()||/^https?:/i.test(a))return;let r;try{const no=a.match(/^\s*(\d+[a-z]?)\b/i)?.[1].toLowerCase(),{L}=await seek(a,{lat:s.lat,lon:s.lon});r=L.find(o=>o.lat!=null&&o.d<200&&(no?plainTxt(o.n+' '+o.a).split(/\s+/).includes(no)&&fitOf(a,o)>.35:fitOf(a,o)>.6))}catch{}
  const p=P[pid],q=p?.trips.flatMap(t=>t.stops).find(z=>z.k===s.k),x=q?.x?.[id];if(!r||!x||x.lat!=null||adrOf(x)!==a)return;
  q.x={...q.x,[id]:{...x,lat:r.lat,lon:r.lon,...gid(r)}};p.at=Date.now();save(pid);if(cur===pid&&!document.activeElement?.closest?.('.itf,.dnl,.spa'))render();
}
function ownDrop(i){const D=dayNow(),k=D.r.s.k,x=D.r.s.x?.[i];if(!x)return;pickNew(x.n,{p:{...x,lat:x.lat??null,lon:x.lon??null},title:'Set the pin for '+x.n,near:{lat:D.r.s.lat,lon:D.r.s.lon},day:[],kind:x.c,put:o=>{putX(k,i,{n:o.n,c:bed(o)?o.c:x.c,lat:o.lat,lon:o.lon,g:o.g||'',gt:o.gt||0});toast(o.n+' saved.',true)}});if(adrOf(x))$('fx-q').value=adrOf(x)}
function stayClick(b,D){
  if(D.own!==undefined){ownOpen(D.own);return true}if(D.opin){ownDrop(D.opin);return true}
  if(D.spoff){stayOff();return true}if(D.spin){stayPin(D.spin);return true}if(D.stayat){stayAt(D.stayat);return true}if(D.smz){if(+D.smz)SM.zoom(+D.smz);else{SM.fit();SM.draw()}return true}
  if(D.skind){SP.kind=D.skind;if(D.skind==='hotel')SP.rv=false;spKeep();stayGo();return true}
  if(D.srv){SP.rv=!SP.rv;if(SP.rv&&SP.kind==='hotel')SP.kind='camp';spKeep();SP.fit=true;stayGo();return true}
  if(D.sopen){SP.open=D.sopen==='1'?cur+dayNow().id:'';SP.fit=true;drawFinds(dayNow());return true}if(D.smore){SP.n+=30;spSync();return true}
  if(D.sarea){const b=SM.bounds();if(!b)return true;const c={lat:(b.s+b.n)/2,lon:(b.w+b.e)/2},mi=crow(c,{lat:b.n,lon:b.e});if(mi>150){toast('That\'s a big area. Zoom in a little, then search again.');return true}SP.area={...c,mi,box:b,day:cur+dayNow().id};SP.fit=false;stayGo();return true}if(D.sagain){staysLoad(dayNow(),true);return true}if(D.sgo){if(D.sgo==='1'){SP.bad='';SP.key='';stayGo()}else gopen();return true}return false;
}
const stayGo=()=>{staysLoad(dayNow());stayDraw()};
function stayChange(x){if(x.id==='sp-mi'){SP.mi=+x.value;SP.area=null;SP.key='';spKeep();stayGo();return true}if(x.id==='sp-rate'){SP.rate=+x.value;spKeep();SP.fit=true;stayDraw();return true}return false}
document.addEventListener('keydown',e=>{const d=e.target.closest?.('.spn');if(d&&(e.key==='Enter'||e.key===' ')){e.preventDefault();stayPin(d.dataset.spin)}});
addEventListener('resize',()=>SM.draw());
