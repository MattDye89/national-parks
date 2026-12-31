// The home screen's own pieces: your trips drawn on the map, totals of everything you've seen, and a random day from the Roadbook.
const TCOL=['#b9472f','#2f6f86','#7b4a9c','#c07d12','#3f7d3c','#a03a6b','#54606b','#8a4433'];
const routesOn=()=>gget('parks27tr')!=='0';
// Every trip you've taken that has places filled in, newest first
const homeRoutes=()=>taken().map(id=>({id,DD:tripDays(tripLog(id).filter(e=>e.date<=today()))})).filter(t=>Object.values(t.DD).some(d=>d.runs.length)).map((t,i)=>({...t,n:tripName(t.id),col:TCOL[i%TCOL.length]}));
const hpath=new Map(),hPath=r=>{const k=rkey(r)+(RT[rkey(r)]?.g?'r':'');let d=hpath.get(k);if(!d){const x=RT[rkey(r)];d='M'+(x?.g?unline(x.g):r).map(p=>mproj(p).map(v=>v.toFixed(2)).join()).join('L');if(hpath.size>900)hpath.clear();hpath.set(k,d)}return d};
function homeMap(){
  const el=$('pmap'),nx=nextUp(),on=new Set(nx?nx.p.trips.flatMap(t=>t.stops.map(s=>s.id)):[]),pls=gget('parks27pl')&&allSpots().length,T=homeRoutes(),show=routesOn()&&T.length;
  $('hpl').hidden=!allSpots().length;$('hpl').textContent=pls?'Hide other places':'Show other places we\'ve been';$('hpl').setAttribute('aria-pressed',!!pls);$('hpt').hidden=!T.length;$('hpt').textContent=show?'Hide our trips':'Show our trips';$('hpt').setAttribute('aria-pressed',!!show);
  $('hroutes').innerHTML=show?T.map(t=>`<button data-trip="${E(t.id)}"><i style="background:${t.col}"></i>${E(t.n)}</button>`).join(''):'';
  el._line=show?u=>T.map(t=>{const R=Object.values(t.DD).flatMap(d=>d.runs),ok=R.filter(r=>RT[rkey(r)]).map(hPath).join(''),no=R.filter(r=>!RT[rkey(r)]).map(hPath).join(''),air=Object.values(t.DD).flatMap(d=>d.air||[]).map(l=>'M'+l.map(p=>mproj(p).map(v=>v.toFixed(2)).join()).join('L')).join(''),p=(d,x)=>d?`<path d="${d}" fill="none" stroke-linejoin="round" stroke-linecap="round" pointer-events="none" ${x}/>`:'';
    return p(ok+no,`stroke="var(--card)" stroke-width="${5.4*u}"`)+p(ok,`stroke="${t.col}" stroke-width="${3*u}"`)+p(no,`stroke="${t.col}" stroke-width="${2.6*u}" stroke-dasharray="${6*u} ${5*u}"`)+p(air,`stroke="${t.col}" stroke-width="${2*u}" stroke-dasharray="${1*u} ${5*u}"`)}).join(''):null;
  usMap(el,[...(pls?spotMarks():[]),...Object.keys(PARKS).map(k=>({...PARKS[k],k,r:isSeen(k)?8.5:6.2,v:isSeen(k),p:on.has(k)?'var(--ink)':'var(--clay)',f:isSeen(k)?'var(--green)':on.has(k)?'var(--jasmine)':'var(--card)',s:isSeen(k)?'var(--gold)':on.has(k)?'var(--ink)':'var(--clay)',lab:isSeen(k)?0:on.has(k)?1:2,al:PARKS[k].n+(isSeen(k)?', visited':on.has(k)?', on your next trip':'')}))],'data-info');
  if(show)wantOpen(T.flatMap(t=>Object.values(t.DD).flatMap(d=>d.runs)));
}
// These roads come from OpenStreetMap, which may be kept, so each is only ever looked up once
const openOnly=new Set();function wantOpen(R){if(HOSTED)return;for(const r of R){const k=rkey(r);if(!RT[k]&&!rbad.has(k)&&!rq.includes(k)){openOnly.add(k);rq.push(k)}}nextRoad()}
const SLABEL={poi:['point of interest','points of interest'],hike:['trail','trails'],hist:['historic site','historic sites'],state:['state park','state parks'],beach:['beach','beaches'],tour:['tour','tours'],food:['place to eat','places to eat']};
function homeStats(){
  const L=sightList(),c={};for(const s of L)c[s.c]=(c[s.c]||0)+1;const mi=miles(treks()),K=['state','hist','beach','poi','hike','tour','food'].filter(k=>c[k]);$('hstat').hidden=!K.length;
  $('hstat').innerHTML=K.map(k=>`<button data-sgk="${k}"><i style="background:${KIND[k][2]}"></i><b>${N(c[k])}</b><span>${SLABEL[k][c[k]===1?0:1]}${k==='hike'&&mi?`, ${N(mi)} ${N(mi)==='1'?'mile':'miles'}`:''}</span></button>`).join('');
}

/* ---------- a random day ---------- */
let rnd='';
const dayPics=e=>[...e.photos.map((_,i)=>thumb(e,i)),...Object.values(HUB.pics).filter(x=>x.date===e.date&&(!x.trip||!e.trip||x.trip===e.trip)).map(x=>thumb(x,0))];
function rndPick(){const A=entries().filter(e=>e.date<=today()&&filled(e)),B=A.filter(e=>e.text||e.out||e.places.length>1||dayPics(e).length),L=B.length?B:A,M=L.length>1?L.filter(e=>e.id!==rnd&&e.id!==rndPick.last):L;rnd=(M.length?M:L)[Math.floor(Math.random()*(M.length||L.length))]?.id||'';if(rnd)rndPick.last=rnd}
function rndCard(){
  if(!HUB.log[rnd])rndPick();const e=HUB.log[rnd];$('rndb').hidden=entries().length<2;if(!e){$('last').innerHTML='<p>Your Roadbook is empty. Write about a day, even from a trip you already took.</p><p style="margin-top:10px"><button class="b go" data-newlog="">New entry</button></p>';return}
  const h=homeOf(e),t=h&&tripOf(h),P=dayPics(e),n=t?toD(e.date)-t.a+1:0;
  $('last').innerHTML=`<article class="lc rnd" id="le-${e.id}"><header><div><p class="ld">${E([t?t.name+(n>0&&n<=t.b-t.a+1?`, day ${n}`:''):'',longDate(toD(e.date))].filter(Boolean).join(' · '))}</p><h3>${E(e.title||autoTitle(e)||e.place||'A day on the road')}</h3></div><p class="row">${h?`<button class="b sm" data-day="${e.id}">See the trip</button>`:''}<button class="b sm" data-entry="${e.id}">Edit</button></p></header>${P.length?`<div class="phs">${P.slice(0,8).join('')}</div>`:''}${outList(e)}${longText(e)}${tags(e)}${trekBlock(dayTreks(e.date))}</article>`;hydrate();
}
function homexClick(D){if(D.rnd){rndPick();rndCard();hydrate();return true}return false}
