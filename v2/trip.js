// Places that aren't national parks, and the page that tells the story of one trip.
// National parks are always the goal: they lead every page, and nothing else counts toward the 64.
const KIND={hist:['Historic sites','National monument or historic site','#8a4433'],state:['State parks','State park','#4f7d4a'],beach:['Beaches','Beach','#3d8a9a'],hike:['Trails','Trail','#6f7f2f'],poi:['Points of interest','Point of interest','#b5613f'],tour:['Tours and tickets','Tour or ticket','#a8433c'],town:['Towns','Town','#66457a'],food:['Food','Food and drink','#c98a1c'],camp:['Campgrounds','Campground','#2f6a3d'],hotel:['Hotels','Hotel or lodge','#1d6f80'],shop:['Shops','Shop','#56635a']};
const spots=a=>{const s=new Set();return (Array.isArray(a)?a:[]).filter(p=>p?.n&&KIND[p.c]&&!s.has(p.n)&&s.add(p.n)).slice(0,80).map(p=>({n:str(p.n,80),c:p.c,lat:coord(p.lat,90),lon:coord(p.lon,180),...(p.q?{q:str(p.q,80)}:{}),...(gidOk(p.g)&&coord(p.lat,90)!==null?{g:p.g,gt:num(p.gt,0,1e6,0)}:{}),...(p.ap&&coord(p.lat,90)!==null?{ap:1}:{})}))};
// Where you slept is a stop like any other, with a mark on it
const sameBed=(p,b)=>!!b&&flat(p.n)===flat(b.n),withBed=(L,b)=>!b||L.some(p=>sameBed(p,b))?L:[...L,{...b}];
const isBed=(e,p)=>sameBed(p,e.bed);
// Something added later goes before the night, when the night is last
const endAt=e=>{const L=e?.places||[];return L.length&&isBed(e,L.at(-1))?L.length-1:L.length};
const gidOk=g=>typeof g==='string'&&/^[\w-]{2,400}$/.test(g);
const spotChip=(p,x='',no,si=-1,bd)=>`<button class="chip pl" type="button" data-spot="${E(p.n)}"${si>=0?` data-si="${si}" data-sn="${E(p.n)}"`:''} title="${si>=0?'Press to change it. Drag to move it.':KIND[p.c][1]}"><i${no?' class="no"':''} style="background:${KIND[p.c][2]}">${no||''}</i>${E(p.n)}${bd?' <span class="mn" role="img" aria-label="Slept here">☾</span>':''}${x}</button>`;
const kindOpts=v=>Object.entries(KIND).map(([k,x])=>`<option value="${k}"${k===v?' selected':''}>${x[1]}</option>`).join('');
const tally=L=>{const c={};for(const p of L)c[p.c]=(c[p.c]||0)+1;const W={hist:['monument or historic site','monuments and historic sites'],state:['state park','state parks'],beach:['beach','beaches'],hike:['trail','trails'],poi:['point of interest','points of interest'],tour:['tour','tours'],town:['town','towns'],food:['place to eat','places to eat'],camp:['campground','campgrounds'],hotel:['hotel or lodge','hotels and lodges'],shop:['shop','shops']};return Object.keys(KIND).filter(k=>c[k]).map(k=>`${c[k]} ${W[k][c[k]>1?1:0]}`)};
const uniq=L=>{const s=new Set();return L.filter(p=>!s.has(p.n)&&s.add(p.n))};

const outList=e=>e.out?`<ul class="outl">${e.out.split('\n').map(x=>x.replace(/^[-•*\s]+/,'')).filter(Boolean).map(x=>`<li>${E(x)}</li>`).join('')}</ul>`:'';
const longText=e=>!e.text?'':e.text.length>420?`<details class="rd"><summary><span class="tx clip4">${E(e.text)}</span></summary><div class="tx">${linkText(e)}</div></details>`:`<div class="tx">${linkText(e)}</div>`;

/* ---------- places in the log form ---------- */
// The day's route, drawn as you add places
function formMap(){const el=$('l-map');clearTimeout(formMap.t);const P=form.places.filter(p=>p.lat!==null);el.hidden=!P.length;if(!P.length){el.innerHTML='';return}
  formMap.t=setTimeout(()=>{if(!form||form.type!=='log')return;const e={id:'form',places:form.places,parks:[]},d=tripDays([e]).form;dayMap.D.form=d;el.innerHTML='<div class="dm" data-dm="form" role="group" aria-label="Map of this day"></div>';wantRoads(d.runs);drawDay(el.firstChild)},form.mapped?400:60);form.mapped=true}
function spotRows(){
  $('l-places').innerHTML=form.places.map((p,i)=>`<span class="chip pl on mv" data-si="${i}" data-sn="${E(p.n)}"><i style="background:${KIND[p.c][2]}"></i><button type="button" class="cfx" data-fixspot="${i}" title="Press to fix the name or spot. Drag to change the order.">${E(p.n)}</button>${p.lat===null?'<small>no pin</small>':''}<button type="button" class="unx" data-unspot="${i}" aria-label="Remove ${E(p.n)}">×</button></span>`).join('')||'<span class="m">None yet.</span>';$('l-ord').hidden=form.places.length<2;
  formMap();
  const d=okDate($('l-date').value)?toD($('l-date').value):null,have=new Set(form.places.map(p=>p.n)),q=[];
  if(d!==null)for(const p of plans()){if(p.id!==$('l-trip').value&&p.status!=='next')continue;for(const t of p.trips)for(const r of calc(t).rows)if(r.a<=d&&d<=r.b){if(!PARKS[r.s.id])q.push({n:r.s.n,c:r.s.c||'town',lat:r.s.lat,lon:r.s.lon});for(const x of Object.values(r.s.x||{}))q.push({n:x.n,c:x.c,lat:x.lat,lon:x.lon})}}
  spotRows.sug=uniq(q).filter(p=>!have.has(p.n)).slice(0,8);$('l-sug').innerHTML=spotRows.sug.length?'<span class="m">From your plan:</span> '+spotRows.sug.map((p,i)=>`<button class="chip" type="button" data-sug="${i}">+ ${E(p.n)}</button>`).join(''):'';
}
const addSpot=(p,mine)=>{if(p&&!form.places.some(x=>x.n===p.n)){form.places.push(...spots([p]));if(mine)formDirty();spotRows()}else if(p&&mine)toast(p.n+' is already on this day.')};
// Where to look for a place on this day: the stop before it, the park, or the closest logged day
const formNear=()=>form&&([...form.places].reverse().find(p=>p.lat!==null)||(form.lat!==null?{lat:form.lat,lon:form.lon,n:'here'}:PARKS[form.parks[0]])||(x=>entries().filter(e=>ofTrip(e,$('l-trip').value)).sort((a,b)=>Math.abs(toD(a.date)-x)-Math.abs(toD(b.date)-x)).flatMap(e=>e.places).find(p=>p.lat!==null))(okDate($('l-date').value)?toD($('l-date').value):0));

/* ---------- adding to a day on the trip's page ---------- */
let tAdd='';   // the day whose add box is open. It stays open so you can add several
const tNear=e=>{const L=[...e.places,e.bed].filter(p=>p&&p.lat!=null);return L.at(-1)||PARKS[e.parks[0]]||dayKnown(e.trip,e.date).near||PTS.home},tPins=e=>[...e.places,e.bed].filter(p=>p&&p.lat!=null);
async function tripPut(o,id=tAdd){const e=HUB.log[id];if(!e)return;if(e.places.some(p=>p.n===o.n)){toast(o.n+' is already on this day.');return}const back=undoDays([id]);await hubSet('log',id,{...e,places:[...e.places.slice(0,endAt(e)),o,...e.places.slice(endAt(e))],parks:withPark(e.parks,o)});render();toast(o.n+' added.',back);if(!TOUCH.matches)$('ta-n')?.focus({preventScroll:true})}
function tripAdd(id){tAdd=id;sgShut();render();if(id)focus1('ta-n')}
function tripPick(){const id=tAdd,e=HUB.log[id];if(e)pickNew('',{near:tNear(e),day:tPins(e),put:o=>tripPut(o,id)})}
function tripBed(id){const e=HUB.log[id],b=e?.bed;if(!e)return;pickNew('',{p:b,title:b?'Change where you slept':'Where you slept',near:b?.lat!=null?b:tNear(e),day:tPins(e).filter(p=>p!==b),kind:'hotel',put:async o=>{const x=HUB.log[id];if(!x)return;const back=undoDays([id]);await hubSet('log',id,{...x,...bedPatch(x,o),parks:withPark(x.parks,o)});render();toast(`You slept at ${o.n}.`,back)}})}

/* ---------- one trip, start to finish ---------- */
let tv='';try{tv=localStorage.getItem('parks27trip')||''}catch{}
const tripOf=id=>{if(P[id]&&!P[id].gone){const p=P[id],[a,b]=planSpan(p);return {id,name:p.name,a,b,parks:[...new Set(p.trips.flatMap(t=>t.stops.map(s=>s.id)))].filter(k=>PARKS[k]),note:p.note||'',url:p.url||'',mi:p.mi||0,plan:p}}const t=HUB.past[id];return t&&{id,name:t.name,a:toD(t.start),b:toD(t.end),parks:t.parks,note:t.note,url:t.url}};
// The whole drive: real roads where they're known, dashes until then, and dots for flights
const roadLine=(DD,u)=>{const P=l=>'M'+l.map(p=>mproj(p).map(v=>v.toFixed(2)).join()).join('L'),L=Object.values(DD),r=L.flatMap(d=>d.runs),put=(d,x)=>d&&`<path d="${d}" fill="none" stroke-linejoin="round" stroke-linecap="round" ${x}/>`,ok=r.filter(roadOf).map(x=>P(runLine(x))).join(''),no=r.filter(x=>!roadOf(x)).map(P).join('');
  return put(ok,`stroke="var(--card)" stroke-width="${5*u}"`)+put(ok,`stroke="var(--clay)" stroke-width="${2.6*u}"`)+put(no,`stroke="var(--clay)" stroke-width="${2.2*u}" stroke-dasharray="${6*u} ${5*u}"`)+put(L.flatMap(d=>d.air||[]).map(P).join(''),`stroke="var(--green)" stroke-width="${2*u}" stroke-dasharray="${1*u} ${5*u}"`)};
const wayAll=DD=>{const L=Object.values(DD);return L.some(d=>d.air?.length)?'':dirs({S:[],way:L.flatMap(d=>d.runs.flat())})};
// Every place you've logged, for the maps
const allSpots=()=>{const s=new Set(),o=[];for(const e of story())for(const p of e.places)if(p.lat!==null&&!s.has(p.n)){s.add(p.n);o.push({...p,e})}for(const d of Object.values(HUB.sights))if(d.own&&!d.hide&&d.lat!==null&&!s.has(d.n)){s.add(d.n);o.push({...d,e:{id:''}})}return o};
const spotMarks=()=>allSpots().map(p=>({lat:p.lat,lon:p.lon,n:p.n,k:p.e.id,tag:'data-day',r:3.6,sm:true,f:KIND[p.c][2],s:'var(--card)',lab:5,late:true,al:p.n+', '+KIND[p.c][1].toLowerCase()}));
const homeOf=e=>tripOf(e.trip)?e.trip:taken().find(id=>ofTrip(e,id));
function spotClick(b,D){
  if(D.unspot!==undefined){form.places.splice(+D.unspot,1);formDirty();spotRows();return true}if(D.sug!==undefined){addSpot(spotRows.sug[+D.sug]);return true}
  if(D.spot&&view==='trip'&&D.si!==undefined){const e=HUB.log[(b.closest('.lc')?.id||'').replace(/^day-/,'')],k=e?.places.findIndex(p=>p.n===D.spot);if(k>=0){fixOpen(e.id,k);return true}}
  if(D.spot){const c=b.closest('.lc'),m0=c?.querySelector('.dm');if(m0&&!m0._w)drawDay(m0);const pin=[...(c?.querySelectorAll('[data-pin]')||[])].find(x=>x.dataset.pin===D.spot);if(pin){const m=pin.closest('.dm'),k=m.querySelector('.dcap');k.hidden=true;pinClick(pin);m.scrollIntoView({block:'center',behavior:'smooth'})}else if(view!=='trip'){const e=logBy((c?.id||'').slice(3)),h=e&&homeOf(e);if(h)openTrip(h,e.id)}else{const e=logBy((c?.id||'').replace(/^(day|le)-/,'')),k=e?.places.findIndex(p=>p.n===D.spot);if(e?.virt){openVirt(e.id);return true}if(k>=0)fixOpen(e.id,k)}return true}
  if(D.trip){openTrip(D.trip);return true}if(D.bk){if(HUB.past[D.bk])asPlan(D.bk);cur=D.bk;bookings.set=true;go('bookings');return true}
  if(D.day){const e=logBy(D.day);if(!e)return true;if(view==='trip'&&$('day-'+e.id)){$('day-'+e.id).scrollIntoView({block:'start',behavior:'smooth'});return true}const h=homeOf(e);h?openTrip(h,e.id):openEntry(e);return true}
  return false;
}
const TACT={'l-pa':()=>sgGo('l-pn'),'ta-go':()=>sgGo('ta-n'),hpl:()=>{gset('next27pl',gget('next27pl')==='0'?'':'0');homeMap()},hpt:()=>{gset('parks27tr',routesOn()?'0':'1');homeMap()}};
function spotInit(){$('l-date').addEventListener('change',()=>form?.type==='log'&&spotRows());$('l-trip').addEventListener('change',()=>form?.type==='log'&&spotRows());$('l-pk').innerHTML=kindOpts('poi');$('l-more').addEventListener('toggle',()=>{if($('l-more').open&&form?.type==='log')formMap()})}
