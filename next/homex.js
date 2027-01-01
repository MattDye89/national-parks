// The home screen's own pieces: your trips drawn on the map, totals of everything you've seen, and a random day from the Trip Log.
const TCOL=['#b9472f','#2f6f86','#7b4a9c','#c07d12','#3f7d3c','#a03a6b','#54606b','#8a4433'];
const routesOn=()=>gget('parks27tr')!=='0';
// Every trip you've taken that has places filled in, newest first
const homeRoutes=()=>taken().map(id=>({id,DD:tripDays(tripLog(id).filter(e=>e.date<=today()))})).filter(t=>Object.values(t.DD).some(d=>d.runs.length)).map((t,i)=>({...t,n:tripName(t.id),col:TCOL[i%TCOL.length]}));
const hpath=new Map(),hPath=r=>{const k=rkey(r)+(RT[rkey(r)]?.g?'r':'');let d=hpath.get(k);if(!d){const x=RT[rkey(r)];d='M'+(x?.g?unline(x.g):r).map(p=>mproj(p).map(v=>v.toFixed(2)).join()).join('L');if(hpath.size>900)hpath.clear();hpath.set(k,d)}return d};
function homeMap(){
  const el=$('pmap'),nx=nextUp(),on=new Set(nx?nx.p.trips.flatMap(t=>t.stops.map(s=>s.id)):[]),pls=gget('next27pl')!=='0'&&allSpots().length,T=homeRoutes(),show=routesOn()&&T.length;
  $('hpl').hidden=!allSpots().length;$('hpl').setAttribute('aria-pressed',!!pls);$('hpt').hidden=!T.length;$('hpt').setAttribute('aria-pressed',!!show);
  $('hroutes').innerHTML=show?T.map(t=>`<button data-trip="${E(t.id)}"><i style="background:${t.col}"></i>${E(t.n)}</button>`).join(''):'';
  el._line=show?u=>T.map(t=>{const R=Object.values(t.DD).flatMap(d=>d.runs),ok=R.filter(r=>RT[rkey(r)]).map(hPath).join(''),no=R.filter(r=>!RT[rkey(r)]).map(hPath).join(''),air=Object.values(t.DD).flatMap(d=>d.air||[]).map(l=>'M'+l.map(p=>mproj(p).map(v=>v.toFixed(2)).join()).join('L')).join(''),p=(d,x)=>d?`<path d="${d}" fill="none" stroke-linejoin="round" stroke-linecap="round" pointer-events="none" ${x}/>`:'';
    return p(ok+no,`stroke="var(--card)" stroke-width="${5.4*u}"`)+p(ok,`stroke="${t.col}" stroke-width="${3*u}"`)+p(no,`stroke="${t.col}" stroke-width="${2.6*u}" stroke-dasharray="${6*u} ${5*u}"`)+p(air,`stroke="${t.col}" stroke-width="${2*u}" stroke-dasharray="${1*u} ${5*u}"`)}).join(''):null;
  usMap(el,[...(pls?spotMarks():[]),...Object.keys(PARKS).map(k=>({...PARKS[k],k,r:isSeen(k)?8.5:6.2,v:isSeen(k),p:on.has(k)?'var(--ink)':'var(--clay)',f:isSeen(k)?'var(--green)':on.has(k)?'var(--jasmine)':'var(--card)',s:isSeen(k)?'var(--gold)':on.has(k)?'var(--ink)':'var(--clay)',lab:isSeen(k)?0:on.has(k)?1:2,al:PARKS[k].n+(isSeen(k)?', visited':on.has(k)?', on your next trip':'')}))],'data-info');
  if(show)wantOpen(T.flatMap(t=>Object.values(t.DD).flatMap(d=>d.runs)));
}
// These roads come from OpenStreetMap, which may be kept, so each is only ever looked up once
const openOnly=new Set();function wantOpen(R){if(HOSTED)return;for(const r of R){const k=rkey(r);if(!RT[k]&&!rbad.has(k)&&!rq.includes(k)){openOnly.add(k);rq.push(k)}}nextRoad()}
/* ---------- a random day ---------- */
let rnd='';
const dayPics=e=>[...e.photos.map((_,i)=>thumb(e,i)),...Object.values(HUB.pics).filter(x=>x.date===e.date&&(!x.trip||!e.trip||x.trip===e.trip)).map(x=>thumb(x,0))];
function rndPick(){const A=entries().filter(e=>e.date<=today()&&filled(e)),B=A.filter(e=>e.text||e.out||e.places.length>1||dayPics(e).length),L=B.length?B:A,M=L.length>1?L.filter(e=>e.id!==rnd&&e.id!==rndPick.last):L;rnd=(M.length?M:L)[Math.floor(Math.random()*(M.length||L.length))]?.id||'';if(rnd)rndPick.last=rnd}
function homexClick(D){if(D.rnd){nxMem(true);hydrate();return true}return false}
