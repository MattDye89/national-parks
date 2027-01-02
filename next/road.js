// For when a trip is under way: the forecast on Home, moving or skipping a stop, things nearby, and the active trip's card.

/* ---------- the active trip ---------- */
const tripNow=p=>{if(p?.status!=='next'||!p.trips[0].stops.length)return false;const [a,b]=planSpan(p);return a<=tday()&&b>=tday()};
function coverNow(p){
  const [a,b]=planSpan(p),k=planParks(p),c0=cur;cur=p.id;let D;try{D=planDays(p).find(x=>x.d===tday())}finally{cur=c0}
  return `<article class="cov cnow">${ART(k[0]||'road')}<div><span class="nowb">Active, day ${tday()-a+1} of ${b-a+1}</span><h3><button class="hit" data-open="${p.id}">${E(p.name)}</button></h3><p>${D?`Today: ${E(dayNameOf(p,D))}`:dates(a,b)}</p><p>${dates(a,b)}</p></div></article>`;
}
const dayNameOf=(p,D)=>{const c0=cur;cur=p.id;try{return dayName(D)}finally{cur=c0}};

/* ---------- the forecast ---------- */
// At least three days, each where you'll be that day. Before the forecast reaches your dates, it shows the first place as it is now.
function wxPlan(){
  const T=todayDay(),nx=T?{p:T.p}:nextUp();if(!nx||HOSTED)return null;const p=nx.p,c0=cur;cur=p.id;
  try{const A=planDays(p),d=tday(),t=p.trips[0],spot=x=>({n:x.n,lat:x.lat,lon:x.lon}),L=A.filter(D=>D.d>=d&&D.d<d+7).map(D=>{const e=D.kind==='stop'?D.r.s:D.kind==='home'&&D.w===D.c.ret?homeTo(D):dayEnd(D);return {d:D.d,...spot(e),n:e.mid?'On the road':e.n,id:D.id}});
    if(!L.length){const s=t.stops[0];if(!s)return null;return {p,early:true,L:[0,1,2].map(i=>({d:d+i,...spot(s)}))}}
    for(const e=endPt(t);L.length<3;)L.push({d:L.at(-1).d+1,...spot(e),after:true});
    return {p,L:L.slice(0,7)}}finally{cur=c0}
}
const WXI={sun:'M12 16.500a4.500 4.500 0 1 0-.01 0M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.700 1.700M17.300 17.300L19 19M19 5l-1.700 1.700M6.700 17.300L5 19',part:'M8 9a4 4 0 0 1 7-2.600M9 2v1.500M3.500 4.500l1 1M2 10h1.500M7.500 20h9a4 4 0 0 0 .5-7.970A5.500 5.500 0 0 0 6.600 13.100 3.500 3.500 0 0 0 7.500 20z',cloud:'M7 18h10a4.200 4.200 0 0 0 .6-8.360A6 6 0 0 0 6 10.300 3.900 3.900 0 0 0 7 18z',rain:'M7 14h10a4 4 0 0 0 .6-7.960A6 6 0 0 0 6 6.700 3.700 3.700 0 0 0 7 14zM8 17l-1 3M12.500 17l-1 3M17 17l-1 3',snow:'M7 14h10a4 4 0 0 0 .6-7.960A6 6 0 0 0 6 6.700 3.700 3.700 0 0 0 7 14zM8 18v.1M12 17v.1M16 18v.1M10 21v.1M14 21v.1',storm:'M7 14h10a4 4 0 0 0 .6-7.960A6 6 0 0 0 6 6.700 3.700 3.700 0 0 0 7 14zM12.500 14l-3 4.500h4L11 22',fog:'M4 8h16M6 12h12M4 16h16M8 20h8',wind:'M3 9h11a2.700 2.700 0 1 0-2.600-3.400M3 13h15a2.700 2.700 0 1 1-2.600 3.400M3 17h7'};
const wxPic=f=>NI(WXI[/thunder/i.test(f)?'storm':/snow|flurr|sleet|ice/i.test(f)?'snow':/rain|shower|drizzle/i.test(f)?'rain':/fog|haze|smoke/i.test(f)?'fog':/partly|mostly (sunny|clear)/i.test(f)?'part':/cloud|overcast/i.test(f)?'cloud':/wind/i.test(f)?'wind':'sun']);
async function tripWx(){
  const h=$('nwx'),W=wxPlan(),run=tripWx.n=(tripWx.n||0)+1;if(!W){h.hidden=true;return}const K=W.L.map(x=>x.lat.toFixed(2)+','+x.lon.toFixed(2)),G={};
  const draw=()=>{const C=W.L.map((x,i)=>{const w=G[K[i]]||WXS[K[i]],P=w?.P.filter(q=>q.s===iso(x.d))||[],a=P.find(q=>q.day),n=P.find(q=>!q.day),one=a||n,wd=x.d===tday()?'Today':dow(x.d);
      return [!!one,`<${x.id?`button type="button" data-today="${x.id}"`:'div'} class="wxd"><b>${wd}</b><small>${E(x.after?x.n+', after the trip':x.n)}</small>${one?`<i role="img" aria-label="${E(one.f)}">${wxPic(one.f)}</i><span><b>${a?a.t+'°':'Tonight'}</b>${n?` <small>${n.t}°</small>`:''}</span><small>${E(one.f)}</small>`:`<i aria-hidden="true">·</i><small>${K[i] in G?'No forecast yet':'Getting it'}</small>`}</${x.id?'button':'div'}>`]}),any=C.some(c=>c[0]),done=K.every(k=>k in G);
    if(done&&!any){h.hidden=true;return}const old=Math.min(...K.map(k=>(G[k]||WXS[k])?.t||1/0));h.hidden=false;h.innerHTML=`<h3 class="nhd">${W.early?`Weather in ${E(W.L[0].n)} now`:'Weather for your trip'}</h3><div class="wxs">${C.map(c=>c[1]).join('')}</div><p class="m">${W.early?`The forecast for your dates shows here a week before you leave. `:''}${Number.isFinite(old)&&Date.now()-old>216e5?`Forecast from ${ago(old)}. `:''}From the National Weather Service.</p>`};
  draw();for(const k of new Set(K)){const w=await wxGet(k).catch(()=>null);if(run!==tripWx.n)return;G[k]=w;if(view==='home')draw()}
}

/* ---------- changing today, on the road ---------- */
const NEARBY=[['Gas','gas stations'],['Food','restaurants'],['Coffee','coffee'],['Groceries','grocery stores'],['Restrooms','public restrooms'],['Rest areas','rest areas'],['Camping','campgrounds'],['Dump station','RV dump station'],['Urgent care','urgent care']];
function roadBox(T){
  const {p,A,D}=T,I=dayItems(D).filter(x=>!bed(x)&&!(LV.trip===p.id&&LV.done['i:'+x.i]>0)),nx=D.next;
  return `${I.length?`<details class="rdc"><summary>Running late? Move or skip a stop</summary><ul>${I.map(x=>`<li><b>${E(x.n)}</b><span class="row">${nx?`<button class="b sm" type="button" data-rdm="${x.i}:next">Move to tomorrow</button>`:''}<button class="b sm" type="button" data-rdm="${x.i}:skip">Skip</button></span></li>`).join('')}</ul></details>`:''}
  <h3>Nearby now</h3><p class="row nrb">${NEARBY.map(([t,q])=>`<a class="b sm" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}" target="_blank" rel="noopener">${t}</a>`).join('')}</p>`;
}
function roadMove(i,how){
  const T=todayDay();if(!T||T.soon)return;cur=T.p.id;const D=T.D,k=D.r.s.k,x=D.r.s.x?.[i],to=D.next;if(!x||how==='next'&&!to)return;
  commit(()=>{const s=find(k).s,X={...s.x},y={...X[i]};delete y.rt;delete y.at;delete X[i];if(how==='skip'){delete y.w;delete y.o;s.x={...X,[i]:y};return}s.x=X;const q=find(to.r.s.k).s;q.x={...q.x,[i]:{...y,...place4(to),o:nextO(to)}}});
  toast(how==='skip'?`${x.n} skipped. It's under Saved on the Days page if you change your mind.`:`${x.n} moved to tomorrow.`,true);
}
function roadClick(D){if(!D.rdm)return false;const j=D.rdm.lastIndexOf(':');roadMove(D.rdm.slice(0,j),D.rdm.slice(j+1));return true}
