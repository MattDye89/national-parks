// Reads past trips saved by earlier versions, which kept them as plans. Opening one to edit it moves its days into the Trip Log (see build.js).
const isH=p=>p?.status==='done',hist=p=>isH(p)&&!!p.trips[0]?.h;

/* ---------- days filled in without a log entry ---------- */
const HC=new WeakMap();
function planLog(p){
  if(!hist(p)||p.gone||!p.trips[0].stops.length)return {L:[],H:[]};const k=[p.at,JSON.stringify(p.trips[0]).length,p.name,Object.keys(HUB.stays).length,today()].join('|'),c=HC.get(p);if(c?.k===k)return c;const L=[],H=[];
  for(const D of planDays(p)){if(D.d>tday())continue;const I=dayItems(D).filter(x=>!bed(x)),n=dnote(D),B=bedOf(D,p);if(!I.length&&!n.t&&!n.n)continue;const id='v-'+p.id+'--'+D.id,date=iso(D.d),park=PARKS[D.r.s.id]&&D.kind==='stop'?D.r.s.id:'',own=!park&&D.kind==='stop'&&!PARKS[D.r.s.id]?[{n:D.r.s.n,c:D.r.s.c||'town',lat:D.r.s.lat,lon:D.r.s.lon}]:[];
    L.push({id,virt:1,at:0,date,title:n.t||dayName(D),text:n.n||'',parks:park?[park]:[],place:'',places:spots([...own,...I.map(x=>({n:x.n,c:x.c,lat:x.lat,lon:x.lon})),...(B&&!B.home&&B.lat!=null?[{n:B.n,c:B.c,lat:B.lat,lon:B.lon}]:[])]),lat:null,lon:null,trip:p.id,by:'',photos:[]});
    for(const x of I)if(x.c==='hike')H.push({id:id+'--'+x.i,virt:id,at:0,n:x.n,park,date,trip:p.id,mi:x.mi||0,rate:0,url:/alltrails\.com/.test(x.url||'')?x.url:'',note:x.note||'',by:''})}
  const v={k,L,H};HC.set(p,v);return v;
}
// Log entries, plus the days filled in for past trips. You can only be in one place, so a real entry takes over its date.
function story(){const R=entries(),V=plans().filter(hist).flatMap(p=>planLog(p).L);if(!V.length)return R;const have=new Set(R.map(e=>e.date));return [...R,...V.filter(e=>!have.has(e.date))].sort((a,b)=>b.date.localeCompare(a.date)||b.at-a.at)}
const logBy=id=>HUB.log[id]||(String(id).startsWith('v-')?plans().filter(hist).flatMap(p=>planLog(p).L).find(e=>e.id===id):null);
const openVirt=id=>{const [,p,d]=/^v-(.+?)--(.+?)(?:--.*)?$/.exec(id)||[];if(!P[p])return;const D=planDays(P[p]).find(x=>x.id===d);openBuild(p,D&&iso(D.d))};

/* ---------- budget, packing and notes ---------- */
// These live on a plan, so a past trip becomes one while you look at them. The days themselves stay in the Trip Log.
// Which park each day was in, from the log where there is one, then spread evenly over the parks you listed
function pastStops(t){
  const a=toD(t.start),n=Math.min(200,toD(t.end||t.start)-a+1),day=Array(n).fill('');
  for(const e of entries())if(ofTrip(e,t.id)&&e.parks[0]){const i=toD(e.date)-a;if(i>=0&&i<n&&!day[i])day[i]=e.parks[0]}
  for(const h of Object.values(HUB.hikes))if(h.park&&h.date&&ofTrip(h,t.id)){const i=toD(h.date)-a;if(i>=0&&i<n)day[i]=day[i]||h.park}
  const all=[...new Set([...t.parks,...day.filter(Boolean)])];if(!all.length)return [];let runs=[];
  // If the log doesn't mention every park, an even split in the order you listed them is the fairer guess
  if(all.some(k=>!day.includes(k))){const m=all.length,q=Math.floor(n/m),x=n-q*m;runs=all.map((k,i)=>({k,d:Math.max(1,q+(i<x?1:0))}))}
  else{for(let i=0,l=day.find(Boolean);i<n;i++)l=day[i]=day[i]||l;for(const k of day)runs.at(-1)?.k===k?runs.at(-1).d++:runs.push({k,d:1})}
  return runs.map(r=>({...mk(PARKS[r.k]),d:Math.min(60,r.d)}));
}
function asPlan(id){
  const t=HUB.past[id];if(!t)return;const n=blank(),stops=pastStops(t);Object.assign(n,{id,name:t.name,status:'done',at:Date.now(),order:Math.max(0,...plans().map(p=>p.order))+1,...(t.url?{url:t.url}:{}),...(t.note?{note:t.note}:{}),...(t.mi?{mi:t.mi}:{}),...(t.kit?{kit:t.kit}:{}),...(t.books?{books:t.books}:{})});
  Object.assign(n.trips[0],{start:t.start,ret:0,h:1,fin:t.end||t.start,stops});
  if(stops.length){const S=startPt(n.trips[0]),far=s=>leg(S,s).hr>Math.max(12,SET.flyover);if(far(stops[0]))stops[0].fly=true;if(far(stops.at(-1)))n.trips[0].fb=true}
  P[id]=clean(n);save(id);hubSet('past',id,null);
}
// Shown on a trip's page while nothing is filled in
const histBar=t=>t.plan&&!isH(t.plan)?'':`<div class="cbox np"><div><h3>Fill in this trip</h3><p>Go day by day: add your stops, where you slept, or just write what you remember.</p></div><button class="b go" data-tedit="${t.id}">Start</button></div>`;
