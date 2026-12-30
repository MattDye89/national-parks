// Places that aren't national parks, and the page that tells the story of one trip.
// National parks are always the goal: they lead every page, and nothing else counts toward the 64.
const KIND={hist:['Historic sites and monuments','National monument or historic site','#8a4433'],state:['State parks','State park','#4f7d4a'],beach:['Beaches','Beach','#3d8a9a'],hike:['Trails','Trail','#6f7f2f'],poi:['Points of interest','Point of interest','#b5613f'],tour:['Tours and tickets','Tour or ticket','#a8433c'],town:['Towns','Town','#66457a'],food:['Food','Food and drink','#c98a1c'],camp:['Campgrounds','Campground','#2f6a3d'],hotel:['Hotels','Hotel or lodge','#1d6f80'],shop:['Shops','Shop','#56635a']};
const spots=a=>{const s=new Set();return (Array.isArray(a)?a:[]).filter(p=>p?.n&&KIND[p.c]&&!s.has(p.n)&&s.add(p.n)).slice(0,40).map(p=>({n:str(p.n,80),c:p.c,lat:coord(p.lat,90),lon:coord(p.lon,180),...(p.q?{q:str(p.q,80)}:{})}))};
const spotChip=(p,x='',no)=>`<button class="chip pl" type="button" data-spot="${E(p.n)}" title="${KIND[p.c][1]}"><i${no?' class="no"':''} style="background:${KIND[p.c][2]}">${no||''}</i>${E(p.n)}${x}</button>`;
const kindOpts=v=>Object.entries(KIND).map(([k,x])=>`<option value="${k}"${k===v?' selected':''}>${x[1]}</option>`).join('');
const tally=L=>{const c={};for(const p of L)c[p.c]=(c[p.c]||0)+1;const W={hist:['monument or historic site','monuments and historic sites'],state:['state park','state parks'],beach:['beach','beaches'],hike:['trail','trails'],poi:['point of interest','points of interest'],tour:['tour','tours'],town:['town','towns'],food:['place to eat','places to eat'],camp:['campground','campgrounds'],hotel:['hotel or lodge','hotels and lodges'],shop:['shop','shops']};return Object.keys(KIND).filter(k=>c[k]).map(k=>`${c[k]} ${W[k][c[k]>1?1:0]}`)};
const uniq=L=>{const s=new Set();return L.filter(p=>!s.has(p.n)&&s.add(p.n))};

const longText=e=>!e.text?'':e.text.length>420?`<details class="rd"><summary><span class="tx clip4">${E(e.text)}</span></summary><div class="tx">${linkText(e)}</div></details>`:`<div class="tx">${linkText(e)}</div>`;

/* ---------- places in the log form ---------- */
// The day's route, drawn as you add places
function formMap(){const el=$('l-map');clearTimeout(formMap.t);const P=form.places.filter(p=>p.lat!==null);el.hidden=!P.length;if(!P.length){el.innerHTML='';return}
  formMap.t=setTimeout(()=>{if(!form||form.type!=='log')return;const e={id:'form',places:form.places,parks:[]},d=tripDays([e]).form;dayMap.D.form=d;el.innerHTML='<div class="dm" data-dm="form" role="group" aria-label="Map of this day"></div>';wantRoads(d.runs);drawDay(el.firstChild)},form.mapped?400:60);form.mapped=true}
function spotRows(){
  $('l-places').innerHTML=form.places.map((p,i)=>`<span class="chip pl on mv">${i?`<button type="button" data-upspot="${i}" aria-label="Move ${E(p.n)} earlier">‹</button>`:''}<i style="background:${KIND[p.c][2]}"></i>${E(p.n)}${p.lat===null?' (no pin)':''}<button type="button" data-unspot="${i}" aria-label="Remove ${E(p.n)}">×</button></span>`).join('');
  formMap();
  const d=okDate($('l-date').value)?toD($('l-date').value):null,have=new Set(form.places.map(p=>p.n)),q=[];
  if(d!==null)for(const p of plans()){if(p.id!==$('l-trip').value&&p.status!=='next')continue;for(const t of p.trips)for(const r of calc(t).rows)if(r.a<=d&&d<=r.b){if(!PARKS[r.s.id])q.push({n:r.s.n,c:r.s.c||'town',lat:r.s.lat,lon:r.s.lon});for(const x of Object.values(r.s.x||{}))q.push({n:x.n,c:x.c,lat:x.lat,lon:x.lon})}}
  spotRows.sug=uniq(q).filter(p=>!have.has(p.n)).slice(0,8);$('l-sug').innerHTML=spotRows.sug.length?'<span class="m">From your plan:</span> '+spotRows.sug.map((p,i)=>`<button class="chip" type="button" data-sug="${i}">+ ${E(p.n)}</button>`).join(''):'';
}
const addSpot=p=>{if(p&&!form.places.some(x=>x.n===p.n)){form.places.push(...spots([p]));spotRows()}};
async function typeSpot(){
  const n=$('l-pn').value.trim(),F0=form;if(!n)return;const pk=Object.values(PARKS).find(p=>[p.n,p.n+' National Park'].some(x=>x.toLowerCase()===n.toLowerCase()));$('l-pn').value='';
  if(pk){if(!form.parks.includes(pk.id)){form.parks.push(pk.id);chips()}toast(pk.n+' is a national park, so it went under parks.');return}
  const last=[...form.places].reverse().find(p=>p.lat!==null)||(form.lat!==null?form:PARKS[form.parks[0]])||(x=>entries().filter(e=>ofTrip(e,$('l-trip').value)).sort((a,b)=>Math.abs(toD(a.date)-x)-Math.abs(toD(b.date)-x)).flatMap(e=>e.places).find(p=>p.lat!==null))(okDate($('l-date').value)?toD($('l-date').value):0),p={n,c:$('l-pk').value,lat:null,lon:null};
  form.places.push(p);spotRows();const hit=await lookUp(n,last);if(form!==F0||!hit)return;p.lat=+hit.lat.toFixed(5);p.lon=+hit.lon.toFixed(5);if(p.c==='poi')p.c=hit.c;spotRows();
}

/* ---------- one trip, start to finish ---------- */
let tv='';try{tv=localStorage.getItem('parks27trip')||''}catch{}
const tripOf=id=>{if(P[id]&&!P[id].gone){const p=P[id],[a,b]=planSpan(p);return {id,name:p.name,a,b,parks:[...new Set(p.trips.flatMap(t=>t.stops.map(s=>s.id)))].filter(k=>PARKS[k]),note:'',plan:p}}const t=HUB.past[id];return t&&{id,name:t.name,a:toD(t.start),b:toD(t.end),parks:t.parks,note:t.note,url:t.url}};
function tripView(){
  const t=tripOf(tv);if(!t){$('v-trip').innerHTML='<p>Choose a trip in your <a href="#trips">Trip Log</a>.</p>';return}
  const L=entries().filter(e=>ofTrip(e,tv)).sort((a,b)=>a.date.localeCompare(b.date)||a.at-b.at),pics=Object.values(HUB.pics).filter(e=>ofTrip(e,tv)),hk=treks().filter(h=>ofTrip(h,tv)).reverse(),tw=twins(tv),parks=[...new Set([...t.parks,...L.flatMap(e=>e.parks),...hk.map(h=>h.park).filter(Boolean)])],days=new Set(L.map(e=>e.date)),pl0=uniq(L.flatMap(e=>e.places)),day=d=>d-t.a+1,DD=tripDays(L),sites=siteList(L,hk),mt=milesTxt(tv);
  if(t.plan&&!L.length&&!pics.length&&!hk.length&&planDays(t.plan).length){$('v-trip').innerHTML=`<div class="phead"><div><p class="m"><a href="#trips">Trip Log</a></p><h2>${E(t.name)}</h2><p>${dates(t.a,t.b)}, ${pl(t.b-t.a+1,'day')}${t.a>tday()?`, ${pl(t.a-tday(),'day')} from now`:''}</p></div><p class="row"><button class="b" data-guide="${tv}">See the plan</button><button class="b go" data-newlog="${tv}">Add log entry</button></p></div>${planSum(t.plan,true)}<div class="empty"><h3>No log entries yet</h3><p>This is the plan. Once you write your first entry, this page tells the story of the trip instead.</p></div>`;return}
  const route=[];L.forEach(e=>{const g=[...e.places.filter(p=>p.lat!==null)];if(!g.length)g.push(...e.parks.map(k=>PARKS[k]));g.forEach(p=>route.push(mproj(p)))});
  $('v-trip').innerHTML=`<div class="phead"><div><p class="m"><a href="#trips">Trip Log</a></p><h2>${E(t.name)}</h2><p>${dates(t.a,t.b)}, ${pl(t.b-t.a+1,'day')}</p></div><p class="row">${t.plan?`<button class="b" data-guide="${tv}">See the plan</button>`:`<button class="b" data-past="${tv}">Edit trip</button>`}<button class="b go" data-newlog="${tv}">Add log entry</button></p></div>
  ${tw.map(o=>`<p class="goal">${E(o.name)} covers some of the same dates, ${dates(toD(o.start),toD(o.end))}. <button class="b sm" data-join="${o.id}">Combine them here</button></p>`).join('')}
  ${readBar(tv)}<div class="tgoal"><div class="tg2${sites?'':' one'}"><div><h3>${parks.length?pl(parks.length,'national park'):'No national parks yet'}</h3><div class="tpk">${parks.map(k=>`<button data-info="${k}">${ART(k)}<b>${E(PARKS[k].n)}</b><span>${E(PARKS[k].st)}</span></button>`).join('')}</div></div>${sites}</div>${mt?`<p class="along tot"><b data-tmi="${tv}">${mt}</b></p>`:''}${pl0.length?`<p class="along"><b>Along the way:</b> ${tally(pl0).join(', ')}.</p>`:''}${hk.length?`<p class="along" style="margin-top:6px"><b>Hikes:</b> ${hk.length}.</p>`:''}</div>
  ${route.length?`<div class="umw" id="tmapw"><svg id="tmap" class="umap" viewBox="0 0 975 730" role="group" aria-label="Map of this trip"></svg><div class="mz" id="tmapz" role="group" aria-label="Zoom the map"><button class="b" data-mz="tmap:.5" aria-label="Zoom in">+</button><button class="b" data-mz="tmap:2" aria-label="Zoom out">−</button><button class="b" data-mz="tmap:0">Whole map</button></div></div><p class="key">${Object.keys(KIND).filter(k=>pl0.some(p=>p.c===k)).map(k=>`<span><i style="background:${KIND[k][2]}"></i>${KIND[k][1]}</span>`).join('')}</p>`:''}
  ${t.note?`<p class="tx" style="margin-top:14px">${E(t.note)}</p>`:''}
  <div class="hc" style="margin-top:18px"><div class="phead"><h2>Hikes</h2><button class="b sm go" data-did="|">Add a hike</button></div>${hk.length?`<div class="trks">${hk.map(h=>trekRow(h,true)).join('')}</div>`:'<p class="m">None saved for this trip yet.</p>'}</div>
  <div class="days">${L.map(e=>`<article class="lc" id="day-${e.id}"><header><div><p class="ld">${(n=>n>0&&n<=t.b-t.a+1?`Day ${n}, `:'')(day(toD(e.date)))}${E(longDate(toD(e.date)))}<span id="dmi-${e.id}">${dayMiTxt(DD[e.id])}</span></p><h3>${E(e.title||'Log entry')}</h3></div><p class="row">${e.text?`<button class="b sm" data-jread="${e.id}">Find places</button>`:''}<button class="b sm" data-entry="${e.id}">Edit</button></p></header>${e.parks.length||e.places.length?`<p class="tagl">${e.parks.map(k=>`<button class="chip np" data-info="${k}">${E(PARKS[k].n)}</button>`).join('')}${e.places.map(p=>spotChip(p,'',DD[e.id].S.find(x=>x.n===p.n)?.no)).join('')}</p>`:''}${dayMap(e,DD[e.id])}${longText(e)}${trekBlock(dayTreks(e.date))}${(ph=>ph.length?`<div class="phs">${ph.join('')}</div>`:'')([...e.photos.map((_,i)=>thumb(e,i)),...pics.filter(x=>x.date===e.date).map(x=>thumb(x,0))])}</article>`).join('')+(x=>x.length?`<article class="lc"><h3>More photos from this trip</h3><div class="phs">${x.map(p=>thumb(p,0)).join('')}</div></article>`:'')(pics.filter(p=>!days.has(p.date)))||'<div class="empty"><h3>No log entries yet</h3><p>Entries tagged with this trip show up here, one day at a time.</p></div>'}</div>`;
  if(route.length){const el=$('tmap');mapInit('tmap');
    if(tripView.fit!==tv||!MV.tmap){tripView.fit=tv;const x=route.map(p=>p[0]),y=route.map(p=>p[1]),w=Math.max(60,(Math.max(...x)-Math.min(...x))*1.35,(Math.max(...y)-Math.min(...y))*1.25*975/VH);MV.tmap=mclamp([(Math.max(...x)+Math.min(...x))/2-w/2,(Math.max(...y)+Math.min(...y))/2-w*VH/975/2,w,0])}
    const first={};L.forEach(e=>e.places.forEach(p=>first[p.n]??=e.id));
    el._line=u=>`<path d="M${route.map(p=>p.map(v=>v.toFixed(1)).join()).join('L')}" fill="none" stroke="var(--clay)" stroke-width="${2*u}" stroke-linejoin="round" stroke-dasharray="${1*u} ${5*u}" stroke-linecap="round"/>`;
    usMap(el,[...parks.map(k=>({...PARKS[k],k,r:9,v:true,f:'var(--green)',s:'var(--gold)',lab:0,al:PARKS[k].n+', national park'})),...pl0.filter(p=>p.lat!==null).map(p=>({lat:p.lat,lon:p.lon,n:p.n,k:first[p.n],tag:'data-day',r:5,sm:true,f:KIND[p.c][2],s:'var(--card)',lab:/state|hist/.test(p.c)?1:p.c==='poi'||p.c==='beach'?2:3,al:p.n+', '+KIND[p.c][1].toLowerCase()}))],'data-info')}
  dayMaps(DD);hydrate();
}
// Every place you've logged, for the maps
const allSpots=()=>{const s=new Set(),o=[];for(const e of entries())for(const p of e.places)if(p.lat!==null&&!s.has(p.n)){s.add(p.n);o.push({...p,e})}return o};
const spotMarks=()=>allSpots().map(p=>({lat:p.lat,lon:p.lon,n:p.n,k:p.e.id,tag:'data-day',r:3.6,sm:true,f:KIND[p.c][2],s:'var(--card)',lab:5,late:true,al:p.n+', '+KIND[p.c][1].toLowerCase()}));
const openTrip=(id,e)=>{if(!tripOf(id))return;tv=id;gset('parks27trip',tv);MV.tmap=null;tripView.fit='';go('trip');if(e)$('day-'+e)?.scrollIntoView({block:'start'})};
const homeOf=e=>tripOf(e.trip)?e.trip:taken().find(id=>ofTrip(e,id));
function spotClick(b,D){
  if(D.unspot!==undefined){form.places.splice(+D.unspot,1);spotRows();return true}if(D.upspot){const i=+D.upspot,a=form.places;[a[i-1],a[i]]=[a[i],a[i-1]];spotRows();return true}if(D.sug!==undefined){addSpot(spotRows.sug[+D.sug]);return true}
  if(D.spot){const c=b.closest('.lc'),m0=c?.querySelector('.dm');if(m0&&!m0._w)drawDay(m0);const pin=[...(c?.querySelectorAll('[data-pin]')||[])].find(x=>x.dataset.pin===D.spot);if(pin){const m=pin.closest('.dm'),k=m.querySelector('.dcap');k.hidden=true;pinClick(pin);m.scrollIntoView({block:'center',behavior:'smooth'})}else if(view!=='trip'){const e=HUB.log[(c?.id||'').slice(3)],h=e&&homeOf(e);if(h)openTrip(h,e.id)}else toast('This place has no pin yet. Edit the day to add it again with its full name.');return true}
  if(D.trip){openTrip(D.trip);return true}
  if(D.day){const e=HUB.log[D.day];if(!e)return true;if(view==='trip'&&$('day-'+e.id)){$('day-'+e.id).scrollIntoView({block:'start',behavior:'smooth'});return true}const h=homeOf(e);h?openTrip(h,e.id):openEntry(e);return true}
  return false;
}
const TACT={'l-pa':()=>typeSpot(),hpl:()=>{gset('parks27pl',gget('parks27pl')?'':'1');home()}};
function spotInit(){$('l-pn').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();typeSpot()}});$('l-date').addEventListener('change',()=>form?.type==='log'&&spotRows());$('l-trip').addEventListener('change',()=>form?.type==='log'&&spotRows());$('l-pk').innerHTML=kindOpts('poi');$('l-more').addEventListener('toggle',()=>{if($('l-more').open&&form?.type==='log')formMap()})}
