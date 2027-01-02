// One page for a trip, from the first idea to the last memory. The days never change place. What each day shows does.
//   ahead: what's planned and what still needs you   now: today first   done: photos and words
const phase=t=>{const n=tday(),p=t.plan;if(t.a<=n&&n<=t.b&&(!p||p.status==='next'||isH(p)))return 'now';if(!p||isH(p)||t.b<n&&(p.status==='next'||tripLog(t.id).length))return 'done';return 'ahead'};
// The entry for a day, or a new empty one
const dayOr=(id,d=today())=>tripDay(id,d)||{id:'e'+uid()+uid(),date:d,title:'',text:'',parks:[],place:'',places:[],lat:null,lon:null,trip:id,by:meIs(),photos:[]};
const live1=t=>!!t.plan&&!isH(t.plan),inCur=(id,f)=>{const c=cur;if(P[id])cur=id;try{return f()}finally{cur=c}};
const phaseSay=t=>{const ph=phase(t),d=t.a-tday();return ph==='now'?`Day ${tday()-t.a+1} of ${t.b-t.a+1}`:ph==='done'?(n=>n<21?'Just home':n<60?'Last month':n<365?`${Math.round(n/30.4)} months ago`:(y=>`${y} ${y===1?'year':'years'} ago`)(Math.floor(n/365)))(tday()-t.b):t.plan?.status==='next'?(d===1?'Tomorrow':d>1?d+' days to go':'Starting'):'An idea'};
function openTrip(id,e){if(!tripOf(id))return;const x=e&&HUB.log[e];if(x){openDay2(id,x.date);return}tv=id;gset('parks27trip',tv);if(P[id]&&!isH(P[id]))cur=id;oneEd=false;go('one')}
// Opens one day, wherever the trip is in its life
function openDay2(id,date){
  const t=tripOf(id);if(!t)return;tv=id;gset('parks27trip',tv);if(live1(t)){cur=id;const D=planDays(t.plan).find(D=>iso(D.d)===date);if(D){openDay(D.id);return}}openBuild(id,date);
}
/* ---------- what needs you next ---------- */
function needs(t){
  if(!live1(t))return [];return inCur(t.id,()=>{const p=t.plan,o=[],s0=p.trips[0].stops;if(!s0.length)return [{t:'Choose where to go',s:'Add the first park or place',b:['Choose','data-oedit="1"']}];
    const A=planDays(p),G=gaps(p,A),n=tday(),d=t.a-n;if(t.a<n&&p.status!=='next')o.push({t:'These dates have passed',s:'Pick a new first day',b:['Change dates','data-oedit="1"'],hot:1});
    for(const x of comingUp().filter(x=>x.u&&x.hot))if(p.status==='next')o.push({t:x.n,s:`${x.w}. ${x.s}`,b:['Book it',`href="${E(x.u)}" target="_blank" rel="noopener"`,'a'],hot:1});
    for(const x of tripStays(p))if(x.cancel&&toD(x.cancel)>=n&&toD(x.cancel)-n<10)o.push({t:`Cancel ${x.name} by ${md(toD(x.cancel))}, or keep it`,s:'The last day to change your mind',b:['Look','data-stay="'+x.id+'"'],hot:1});
    const beds=[];for(const D of G.b){const l=beds.at(-1);if(l&&l.k===D.r.s.k+D.kind)l.n++;else beds.push({k:D.r.s.k+D.kind,n:1,D})}
    for(const b of beds)o.push({t:`Find ${b.n===1?'a bed':pl(b.n,'night')} ${b.D.kind==='stop'?'near':'on the way to'} ${b.D.r.s.n}`,s:`From ${dow(b.D.d)}, ${md(b.D.d)}`,b:['See places','data-obed="'+b.D.id+'"']});
    for(const D of G.e.slice(0,6))o.push({t:`Plan ${dayName(D)}`,s:`${dow(D.d)}, ${md(D.d)}. Nothing chosen yet`,b:['See ideas','data-dk="'+D.id+'"']});
    if(p.status==='next'&&d<=14&&!HOSTED&&!PKS[p.id])o.splice(Math.min(o.length,1),0,{t:'Save this trip for offline',s:'Maps and plans for when there\'s no signal',b:['Save it',`data-guide="${p.id}"`]});
    if(p.status!=='next')o.push({t:'Say yes to this trip',s:'It gets a countdown on Home, and booking dates start to show',b:['We\'re going','data-snext="1"']});return o});
}
const nBtn=(b,go=true)=>`<${b[2]||'button'}${b[2]?'':' type="button"'} class="b${go?' go':''}" ${b[1]}>${b[0]}</${b[2]||'button'}>`;
function needHtml(t,home){
  const L=needs(t);if(!L.length)return live1(t)&&phase(t)==='ahead'?`<section class="nx1 ok"><div><p class="nxl">All set</p><h3>Every night has a bed and every day has a plan</h3></div></section>`:'';const x=L[0],r=L.slice(1);
  return `<section class="nx1${x.hot?' hot':''}"><div><p class="nxl">${home?E(t.name):'Do this next'}</p><h3>${E(x.t)}</h3><p>${E(x.s)}</p></div>${nBtn(x.b)}${r.length&&!home?`<details class="nxm"><summary>${pl(r.length,'more thing')} to settle</summary>${r.slice(0,12).map(y=>`<div class="nxr"><span><b>${E(y.t)}</b><small>${E(y.s)}</small></span>${nBtn(y.b,false)}</div>`).join('')}</details>`:''}</section>`;
}
/* ---------- today ---------- */
function nowHtml(T){
  const {p,A,D}=T;return inCur(p.id,()=>{const h=new Date().getHours()+new Date().getMinutes()/60,S=daySched(D).L.filter(z=>z.x),z=S.find(z=>z.a+lasts(z.x)>h),B=bedOf(D,p),k=PARKS[D.r.s.id]&&D.kind==='stop'?D.r.s.id:'',L=k&&daylight(k,D.d),W=k?parkAlerts(k).filter(a=>rank(a.c)<2).slice(0,2):[],st=B&&!B.home?HUB.stays[B.stay]||tripStays(p).find(x=>flat(x.name)===flat(B.n)):null,to=z?.x.lat!=null?mapLink(z.x):dirs(planMap(D)),late=h>=17||h<4,e=tripDay(p.id,today()),done=!!duoMine('say',today());
    return `<section class="now">${late&&!done?`<div class="rc0"><div><h3>How was today?</h3><p>Your stops and photos are ready to check.</p></div><button class="b go" type="button" data-rc="${p.id}|${today()}">Save today</button></div>`:''}
    <div class="nw1"><p class="nxl">${z?`Next, about ${clock(z.a%24)}`:'Today'}</p><h3>${E(z?z.x.n:dayName(D))}</h3><p>${z?[z.h>.1?dtxt(z.h)+' of driving':'',z.x.mi?z.x.mi+' miles on foot':'',z.x.note].filter(Boolean).map(E).join('. '):S.length?`That's everything for today: ${listAnd(S.slice(0,5).map(z=>E(z.x.n)))}.`:'Nothing planned. Wander.'}</p><p class="row">${to?`<a class="b go" href="${E(to)}" target="_blank" rel="noopener">Directions</a>`:''}<button class="b" type="button" data-dk="${D.id}">Whole day</button></p></div>
    <div class="nw2">${B?B.home?'<div><p class="nxl">Tonight</p><b>Home</b></div>':`<div><p class="nxl">Tonight</p><b>${E(B.n)}</b>${st?.t1?`<p>Check in from ${tm(st.t1)}</p>`:''}${st?.conf||B.conf?`<p>${confBit(st?.conf||B.conf)}</p>`:''}${st?.note?`<p>${E(st.note.length>90?st.note.slice(0,88)+'…':st.note)}</p>`:''}${st?.pa?`<p><a href="${E(stayAddr(st))}" target="_blank" rel="noopener">Directions</a></p>`:B.lat!=null||adrOf(B)?`<p><a href="${E(mapLink(B))}" target="_blank" rel="noopener">Directions</a></p>`:''}</div>`:`<div><p class="nxl">Tonight</p><b>Nowhere to stay yet</b><p><button class="lk" type="button" data-obed="${D.id}">See places</button></p></div>`}
    <div><p class="nxl">Light</p><b>${L?`Sunset ${L.down.s}`:'Safe travels'}</b>${L?`<p>Sunrise ${L.up.s}</p>`:''}<p data-wx="${D.id}"></p></div></div>${W.length?`<ul class="al">${W.map(a=>alertRow(a)).join('')}</ul>`:''}</section>`});
}
/* ---------- the days ---------- */
function oneDays(t){
  const E0=new Map(tripLog(t.id).map(e=>[e.date,e])),by=new Map();for(const x of allPics())if((x.e.trip===t.id||!x.e.trip&&ofTrip(x.e,t.id))){const d=x.e.date;by.has(d)?by.get(d).push(x):by.set(d,[x])}
  const A=live1(t)?planDays(t.plan):[],o=[];if(A.length)for(const D of A){const d=iso(D.d);o.push({d,n:D.n,D,e:E0.get(d),ps:by.get(d)||[]})}else if(!live1(t))for(let x=t.a,n=1;x<=t.b&&n<=200;x++,n++){const d=iso(x);o.push({d,n,e:E0.get(d),ps:by.get(d)||[]})}return o;
}
const moon='<i class="moon" aria-hidden="true">☾</i>';
function dayAhead(x,t,z=x){
  const D=x.D,I=dayItems(D).filter(y=>!bed(y)),B=bedOf(D,t.plan),td=D.d===tday(),L=D.kind!=='stop'||D.w===0?(D.kind==='home'?D.c.back:D.r.l):null;
  return `<li class="dy${td?' td':''}${D.d<tday()?' was':''}"><button type="button" data-dk="${D.id}"><span class="dn${z!==x?' rng':''}">${x.n}${z!==x?'–'+z.n:''}<small>${dow(D.d)}${z!==x?'–'+dow(z.D.d):''}</small></span><span class="dt1"><b>${E(dayName(D))}</b>${I.length?`<span>${I.slice(0,4).map(y=>E(y.n)+markTag(y.i)).join(', ')}${I.length>4?`, and ${I.length-4} more`:''}</span>`:D.kind==='stop'?'<span class="open">Open</span>':''}<small>${[B?B.home?'Home':moon+E(B.n):'',L&&L.hr>.5?(L.air?'Flight, ':'')+dtxt(Math.min(L.hr,SET.max))+(L.air?' door to door':z!==x?' driving each day':' driving'):''].filter(Boolean).join(' · ')}</small></span>${!B?'<i class="nb" title="Nowhere to stay yet" aria-label="Nowhere to stay yet">☾</i>':''}</button></li>`;
}
// A day that was only ever an outline still says what happened
const outHtml=e=>{const L=(e?.out||'').split('\n').map(x=>x.trim()).filter(Boolean);return L.length?`<ul class="ath dqo">${L.slice(0,6).map(x=>`<li>${E(x)}</li>`).join('')}${L.length>6?`<li>and ${L.length-6} more</li>`:''}</ul>`:''};
const picTown=L=>{for(const x of L.slice(0,6)){const w=picWhere(x.e,x.p),n=w.n||x.e.places[0]?.n||x.e.place||w.town;if(n)return n.replace(/^Near /,'')}return ''};
function dayDone(x,t){
  const e=x.e,S=duoL('say',x.d).filter(s=>!e?.text||!plainTxt(e.text).includes(plainTxt(s.text).trim())),ps=x.ps,tk=dayTreks(x.d),hi=e?uniq(e.places).filter(p=>!isBed(e,p)):[],q=e?.text||'',mi=miles(tk),nm=e?.title||e&&autoTitle(e)||(x.D&&dayName(x.D))||picTown(ps)||F(toD(x.d),{weekday:'long'}),top5=[...ps].sort((a,b)=>loveN(b.p.id)-loveN(a.p.id)).slice(0,5);
  return `<li class="dy dd2"><button type="button" class="ddh" data-dayd="${E(t.id)}|${x.d}"><span class="dn">${x.n}<small>${dow(toD(x.d))}</small></span><span class="dt1"><b>${E(nm)}</b><small>${E([md(toD(x.d)),hi.length?pl(hi.length,'stop'):'',mi?mi+' miles on foot':'',e?.bed?'Slept at '+e.bed.n:''].filter(Boolean).join(' · '))}</small></span></button>${top5.length?`<div class="pm n${top5.length}">${top5.map((y,i)=>`<button type="button" data-pday="${x.d}|${y.p.id}" aria-label="Open photo${y.p.cap?': '+E(y.p.cap):''}"><img data-img="thumbs/${y.p.id}"${i?'':` data-full="photos/${y.p.id}"`} alt="">${loveN(y.p.id)?`<i>${loveN(y.p.id)>1?'♥♥':'♥'}</i>`:''}${i===4&&ps.length>5?`<span>+${ps.length-4}</span>`:''}</button>`).join('')}</div>`:''}${q?'':outHtml(e)}${q||S.length?`<div class="dq">${q?`<p class="clip4">${E(q)}</p>`:''}${S.map(s=>`<p class="vq"><b>${E(s.by)}</b> ${E(s.text.length>220?s.text.slice(0,218)+'…':s.text)}</p>`).join('')}</div>`:''}</li>`;
}
// Days in a row with nothing in them fold into one line
function daysHtml(t,ph){
  const L=oneDays(t),o=[];if(ph==='ahead'){for(let i=0;i<L.length;i++){const x=L[i];let j=i;const dull=y=>y&&y.D.kind!=='stop'&&y.D.kind===x.D.kind&&y.D.r.s.k===x.D.r.s.k&&!dayItems(y.D).length&&!dnote(y.D).t&&!!bedOf(y.D,t.plan)===!!bedOf(x.D,t.plan)&&(bedOf(y.D,t.plan)?.n||'')===(bedOf(x.D,t.plan)?.n||'');while(dull(x)&&dull(L[j+1]))j++;o.push(dayAhead(x,t,L[j]));i=j}return o.join('')}let run=[];const flush=()=>{if(run.length)o.push(`<li class="dy gap"><button type="button" data-rc="${E(t.id)}|${run[0].d}"><span class="dn">${run[0].n}${run.length>1?'–'+run.at(-1).n:''}</span><span class="dt1"><b>${run.length===1?'This day is':pl(run.length,'day')+' are'} waiting for you</b><small>${md(toD(run[0].d))}${run.length>1?' to '+md(toD(run.at(-1).d)):''}. Thirty seconds each.</small></span></button></li>`);run=[]};
  for(const x of L){if(x.D&&x.D.d>=tday()&&ph==='now'){flush();o.push(dayAhead(x,t))}else if(filled(x.e)||x.ps.length||duoL('say',x.d).length){flush();o.push(dayDone(x,t))}else run.push(x)}flush();return o.join('');
}
/* ---------- changing the route, right on the page ---------- */
let oneEd=false;
function routeHtml(t){
  const p=t.plan,T0=p.trips[0],c=T0.stops.length?calc(T0):null,S=seqOf(T0);return `<section class="red"><div class="redt"><label>First day<input type="date" id="o-start" value="${T0.start}"></label><label>Name<input id="o-name" maxlength="60" value="${E(p.name)}"></label></div>
  <ol>${S.map((a,i)=>{const s=a.s||a.v,k=rowKey(a),r=a.s&&c?.rows.find(r=>r.s.k===a.s.k);return `<li>${a.s&&PARKS[a.s.id]?PKV(a.s.id,'th'):`<i class="rdot" style="background:${KIND[s.c]?.[2]||'#66457a'}"></i>`}<div><b>${E(s.n)}</b><small>${r?span(r.a,r.b)+(r.l.hr>.3?`, ${dtxt(r.l.hr)} ${r.l.air?'by air':'to get here'}`:''):'A stop on the way'}</small></div>${a.s?`<span class="stp" role="group" aria-label="Days at ${E(s.n)}"><button type="button" data-d="-1" data-k2="${a.s.k}" aria-label="One day less at ${E(s.n)}"${a.s.d<2?' disabled':''}>−</button><b>${a.s.d}</b><button type="button" data-d="1" data-k2="${a.s.k}" aria-label="One day more at ${E(s.n)}">+</button></span>`:''}<span class="mvb"><button type="button" data-omv="${E(k)}|-1" aria-label="Move ${E(s.n)} earlier"${i?'':' disabled'}>↑</button><button type="button" data-omv="${E(k)}|1" aria-label="Move ${E(s.n)} later"${i<S.length-1?'':' disabled'}>↓</button></span><button type="button" class="idx" data-rm="${E(k)}" aria-label="Remove ${E(s.n)}">×</button></li>`}).join('')}</ol>
  <p class="row"><button class="b" type="button" data-oadd="1">Add a park or place</button>${S.length?'<a class="b" href="#way">What else is on the way?</a>':''}${S.length>2?'<button class="b" type="button" data-oshort="1">Shortest order</button>':''}</p><p class="m">${c?`${pl(c.days,'day')}, ${N(c.mi)} miles`:'Start with a park you want to see.'}</p><button class="b go wide" type="button" data-oedit="0">Done</button></section>`;
}
/* ---------- the page ---------- */
function oneView(){
  const t=tripOf(tv),el=$('v-one');if(!t){setTimeout(()=>go('plans'));return}if(live1(t))cur=t.id;const ph=phase(t),p=t.plan,td=ph==='now'&&todayDay(),L=tripLog(t.id),parks=[...new Set([...t.parks,...L.flatMap(e=>e.parks)])],hk=treks().filter(h=>ofTrip(h,t.id)),pics=allPics().filter(x=>ofTrip(x.e,t.id)),rw=rwOk(t.id),mt=ph==='ahead'?'':milesTxt(t.id),endd=live1(t)&&p.status==='next'&&t.b<tday(),st=live1(t)&&p.trips[0].stops.length?stats(p):null;
  if(oneEd&&!live1(t))oneEd=false;
  el.innerHTML=`<div class="one ph-${ph}"><div class="o1"><header class="ohd">${ph==='ahead'&&!coverPic(t.id)?ART(t.parks[0]||'road','hero'):CVR(t.id,'hero')}<div class="otop"><a href="#plans" class="obk" aria-label="All trips">${NI('M15 5l-7 7 7 7')}</a><button type="button" class="obk" data-omenu="1" aria-label="More for this trip">${NI('M5 12h.01M12 12h.01M19 12h.01')}</button></div><div><p class="oph">${phaseSay(t)}</p><h2>${E(t.name)}</h2><p>${dates(t.a,t.b)}${st?`. ${pl(st.days,'day')}, ${N(st.mi)} miles`:mt?`. <span data-tmi="${E(t.id)}">${mt}</span>`:''}</p></div></header>
  ${parks.length?`<div class="opk">${parks.map(k=>`<button type="button" data-info="${k}">${PKV(k)}<span>${E(PARKS[k].n)}</span></button>`).join('')}</div>`:''}
  ${endd?`<section class="nx1"><div><p class="nxl">Welcome home</p><h3>Did you go?</h3><p>Yes counts its parks as visited.</p></div><p class="row"><button class="b go" type="button" data-took="${t.id}">Yes, we went</button><button class="b" type="button" data-nogo="${t.id}">We didn't go</button></p></section>`:''}
  ${oneEd?routeHtml(t):td&&td.p.id===t.id&&!td.soon?nowHtml(td):ph==='done'?(rw?`<div class="oact"><button class="b go" type="button" data-rewind="${E(t.id)}">Play the rewind</button><button class="b mkbk" type="button" data-tbook="${E(t.id)}"><span aria-hidden="true">${tripBook(t.id)}</span>Make the book</button></div>`:''):endd?'':needHtml(t)}
  ${oneEd||ph!=='ahead'?'':(A=>A.length?`<details class="odt"><summary>${pl(A.length,'park alert')} for this trip</summary><ul class="al">${A.slice(0,10).map(([a,k])=>alertRow(a,k)).join('')}</ul></details>`:'')(parks.flatMap(k=>parkAlerts(k).filter(a=>rank(a.c)<2).map(a=>[a,k])))}
  ${oneEd?'':`<ol class="dys">${daysHtml(t,ph)}</ol>`}
  ${ph!=='done'&&!oneEd?askHtml('ahead-'+t.id,'What are you most looking forward to?',{trip:t.id}):ph==='done'?askHtml('after-'+t.id,'If you could keep one moment from this trip, which one?',{trip:t.id}):''}
  ${ph==='done'&&duoL('ask','ahead-'+t.id).length?`<section class="ask old"><p class="askq">Before you left, you were looking forward to</p><div class="vos">${duoL('ask','ahead-'+t.id).map(a=>voice(a)).join('')}</div></section>`:''}
  ${hk.length&&ph==='done'?`<details class="odt"><summary>${trekSum(hk)}</summary><div class="trks">${hk.map(h=>trekRow(h,true)).join('')}</div></details>`:''}
  <nav class="olk" aria-label="Everything else">${[live1(t)?['cal','Bookings',`data-obk="stays"`]:null,['doc','Documents',live1(t)?`data-obk="docs"`:`data-tdocs="${E(t.id)}"`],live1(t)?['route','Budget',`data-obk="money"`]:null,live1(t)?['hike','Packing',`data-obk="pack"`]:null,live1(t)?null:['cam','Add photos','data-addph="1"'],live1(t)?null:['pen','Fill in days',`data-tedit="${E(t.id)}"`]].filter(Boolean).map(x=>`<button type="button" ${x[2]}>${NI(NIC[x[0]])}${x[1]}</button>`).join('')}</nav></div>
  <aside class="o2"><div class="umw" id="onmapw"><svg id="onmap" class="umap" viewBox="0 0 975 730" role="group" aria-label="Map of this trip"></svg><div class="mz" id="onmapz" role="group" aria-label="Zoom the map"><button class="b" data-mz="onmap:.5" aria-label="Zoom in">+</button><button class="b" data-mz="onmap:2" aria-label="Zoom out">−</button><button class="b" data-mz="onmap:0">Whole map</button></div></div></aside></div>`;
  oneMap(t,ph,L,parks);hydrate();const T=td&&td.D;if(T)weather([T]);
}
function oneMap(t,ph,L,parks){
  const M=$('onmap');mapInit('onmap');const box=Q=>{const x=Q.map(p=>p[0]),y=Q.map(p=>p[1]),w=Math.max(60,(Math.max(...x)-Math.min(...x))*1.35,(Math.max(...y)-Math.min(...y))*1.25*975/VH);return mclamp([(Math.max(...x)+Math.min(...x))/2-w/2,(Math.max(...y)+Math.min(...y))/2-w*VH/975/2,w,0])};
  if(ph==='ahead'||!L.some(e=>e.places.some(p=>p.lat!==null))&&live1(t)){
    const T0=t.plan?.trips[0];if(!T0?.stops.length){$('onmapw').hidden=true;return}const c=calc(T0),sg=segs(T0),big=c.rows.length>24;M._line=u=>tripLine(sg,u);M._g={id:t.id,runs:()=>sg.filter(x=>!x.air).map(x=>legLine(x.a,x.b)||[x.a,x.b]),air:sg.filter(x=>x.air).map(x=>[x.a,x.b])};wantLegs(T0);
    if(oneMap.fit!==t.id+c.rows.length||!MV.onmap){oneMap.fit=t.id+c.rows.length;MV.onmap=fitTrip(T0)}
    usMap(M,c.rows.map((r,i)=>({lat:r.s.lat,lon:r.s.lon,n:r.s.n,k:r.s.k+'_0',tag:'data-dk',r:big?8:11,f:PARKS[r.s.id]?'var(--jasmine)':'var(--card)',s:'#1d2a22',t:big?'':i+1,lab:i?1:0,al:`${r.s.n}, ${span(r.a,r.b)}`})),'data-dk');return}
  const DD=tripDays(L),pts=[];L.forEach(e=>{const g=[...DD[e.id].S];if(!g.length)g.push(...e.parks.map(k=>PARKS[k]));g.forEach(p=>pts.push(mproj(p)))});if(!pts.length)parks.forEach(k=>pts.push(mproj(PARKS[k])));if(!pts.length){$('onmapw').hidden=true;return}
  if(oneMap.fit!==t.id||!MV.onmap){oneMap.fit=t.id;MV.onmap=box(pts)}const first={};L.forEach(e=>e.places.forEach(p=>first[p.n]??=e.id));wantOpen(Object.values(DD).flatMap(d=>d.runs));
  M._line=u=>roadLine(DD,u);M._g={id:t.id,runs:()=>Object.values(DD).flatMap(d=>d.runs).map(runLine),air:Object.values(DD).flatMap(d=>d.air||[])};
  usMap(M,[...parks.map(k=>({...PARKS[k],k,r:9,v:true,f:'var(--green)',s:'var(--gold)',lab:0,al:PARKS[k].n+', national park'})),...uniq(L.flatMap(e=>e.places)).filter(p=>p.lat!==null).map(p=>({lat:p.lat,lon:p.lon,n:p.n,k:first[p.n],tag:'data-day',r:5,sm:true,f:KIND[p.c][2],s:'var(--card)',lab:/state|hist/.test(p.c)?1:2,al:p.n}))],'data-info');
}
// Everything you might do with a trip, in one quiet list
function omenu(){
  const t=tripOf(tv);if(!t)return;const l=live1(t),p=t.plan,nm=p?.status==='next',row=(ic,a,b,at,tag)=>nrow(ic,a,b,at,false,tag);
  $('omn-t').textContent=t.name;$('omn-b').innerHTML=(l?[row('route','Change the route','Parks, places, dates and how long you stay','data-oedit="1"'),row('pin','See what\'s on the way','Sights and towns along each drive','href="#way"','a'),gaps(p,planDays(p)).e.length?row('pen','Fill every open day with ideas','A first draft you can change','id="draftall"'):'',row('doc','Print or save for offline','The full guide, day by day',`data-guide="${t.id}"`),HOSTED?'':row('go','Send the plan to someone','A link they can open','data-oshare="1"'),row('down','Add to your calendar','Every stop and booking','data-oics="1"'),row('cal',nm?'Move it back to ideas':'We\'re going',nm?'Keeps everything you planned':'Starts the countdown and booking dates','data-snext="1"'),row('doc','Save a copy as a new trip','To try another version','data-ocopy="1"')]:[row('pen','Name, dates and parks','Fix the basics',`data-past="${E(t.id)}"`),row('cal','Fill in days','Where you went and what you remember',`data-tedit="${E(t.id)}"`),row('route','Fill in from your location','A Google Maps Timeline file, or your photos',`data-trt="${E(t.id)}|"`),row('doc','Make the book','To keep, print or send',`data-tbook="${E(t.id)}"`),row('pen','Choose its book cover','Four styles and five colors',`data-book="${E(t.id)}"`)]).join('')+(document.documentElement.classList.contains('tb')?(d=>row(d?'sun':'moon',d?'Switch to light':'Switch to dark','For the whole app',`data-look="${d?'light':'dark'}"`))(document.documentElement.classList.contains('dk')):'')+(l&&plans().length>1||!l&&HUB.past[t.id]?row('bell','Delete this trip','You can get it back for 30 days',l?`data-x="${t.id}"`:`data-past="${E(t.id)}"`):'');
  $('omnd').showModal();
}

/* ---------- all your trips ---------- */
const covBig=t=>`<article class="cov ph-${phase(t)}"><div class="cvp">${phase(t)==='ahead'&&!coverPic(t.id)?ART(t.parks[0]||'road','hero'):CVR(t.id,'hero')}</div><div><p class="oph">${phaseSay(t)}</p><h3><button class="hit" type="button" data-one="${E(t.id)}">${E(t.name)}</button></h3><p>${dates(t.a,t.b)}</p></div></article>`;
function trips2(){
  const PL=plans().filter(p=>p.status==='next').map(p=>tripOf(p.id)),up=PL.filter(t=>t.b>=tday()).sort((a,b)=>a.a-b.a),idea=plans().filter(p=>(!p.status||p.status==='idea')&&ours(p)).sort((a,b)=>(b.at||0)-(a.at||0)),past1=taken().map(tripOf).filter(t=>t&&!up.some(u=>u.id===t.id)&&!(live1(t)&&t.b>=tday())),Y=new Map();for(const t of past1){const y=iso(t.a).slice(0,4);Y.has(y)?Y.get(y).push(t):Y.set(y,[t])}
  const n=HOSTED?0:paperBox().length,none=!up.length&&!idea.length&&!past1.length;
  $('planl').innerHTML=`${none?bgCard():''}${n?`<section class="nx1"><div><p class="nxl">Waiting for you</p><h3>${pl(n,'document')} to sort</h3></div><button class="b go" type="button" data-inbox="">Sort them</button></section>`:''}
  ${up.length?`<div class="cvs${up.length>1?'':' one1'}">${up.map(covBig).join('')}</div>`:none?'':'<p class="tgn">Nothing on the calendar yet. Open an idea and say yes, and its countdown starts.</p>'}
  ${idea.length?`<h3 class="tgh">Ideas</h3><div class="ids">${idea.map(ideaRow).join('')}</div>`:''}
  ${[...Y].map(([y,L])=>`<h3 class="tgh">${y}</h3><div class="ptg">${L.map(t=>{const d=new Set(tripLog(t.id).map(e=>e.date)).size;return `<article class="pt1"><div class="cvp">${CVR(t.id)}</div><div><h4><button class="hit" type="button" data-one="${E(t.id)}">${E(t.name)}</button></h4><p>${span(t.a,t.b)}${d?`, ${d} of ${pl(t.b-t.a+1,'day')} written`:', not written yet'}</p></div></article>`}).join('')}</div>`).join('')}${trLoose()}`;hydrate();
}
const ideaRow=p=>{const k=planParks(p),s=stats(p),A=planDays(p).filter(D=>D.kind==='stop'),h=A.filter(D=>dayItems(D).some(x=>!bed(x))).length;return `<article class="idr">${ART(k[0]||'road')}<div><h3><button class="hit" type="button" data-one="${p.id}">${E(p.name)}</button></h3><p>${s.days?dates(...planSpan(p)):'No parks yet'}</p>${A.length?`<div class="prog" role="img" aria-label="${h} of ${A.length} days planned"><i style="width:${h/A.length*100}%"></i></div>`:''}</div></article>`};
// Parks you've ticked with no trip behind them, and entries that lost theirs
function trLoose(){
  trips();const h=[...$('tripl').querySelectorAll('.un')].map(x=>x.outerHTML).join('');$('tripl').innerHTML='';return h;
}
