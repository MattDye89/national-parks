// The new look's own pieces: the four sections and the + button, a page for each trip, the new Home, panels that slide up on a phone, and pages that flow into each other.
const NI=(d,x='')=>`<svg class="ni" viewBox="0 0 24 24" aria-hidden="true"${x}><path d="${d}"/></svg>`;
const NIC={pen:'M4 20l1-4L16.500 4.500l3 3L8 19zM14 7l3 3',cam:'M3.500 7.500h4L9 5h6l1.500 2.500h4V19h-17zM12 16.500a3.500 3.500 0 1 0-.01 0',pin:'M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0c0 5-6.500 11-6.500 11zM12 12.300a2.300 2.300 0 1 0-.01 0',hike:'M2.500 19 9 7.500l4 7 2.500-4 6 8.500z',doc:'M6 3.500h8l4 4v13H6zM14 3.500v4h4M9 12h6M9 15.500h6',route:'M6 20.500c-2-2.700-3-4.500-3-6a3 3 0 0 1 6 0c0 1.500-1 3.300-3 6zM18 10.500c-2-2.700-3-4.500-3-6a3 3 0 0 1 6 0c0 1.500-1 3.300-3 6zM9.500 20H16a3 3 0 0 0 0-6h-3',cal:'M4 6h16v14H4zM4 10h16M8 3.500V7M16 3.500V7',bell:'M12 3.500 22 20H2zM12 10v4.500M12 17.200v.1',go:'M9 5l7 7-7 7',bed:'M3 19V6M3 15h18v4M21 15v-2a3 3 0 0 0-3-3h-7v5M7 12.500a1.700 1.700 0 1 0-.01 0',down:'M12 4v11M7 11l5 5 5-5M5 20h14',mic:'M12 14.500a3 3 0 0 0 3-3v-5a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3zM6 11.500a6 6 0 0 0 12 0M12 17.500V21'};

/* ---------- sections ---------- */
let PT='';   // which trips are showing: the ones coming up, or ideas
const ptNow=()=>PT||(plans().some(p=>p.status==='next')?'up':'idea'),segB=(a,on)=>a.map(([at,t,k])=>`<${at[0]==='#'?`a href="${at}"`:`button type="button" ${at}`}${k===on?' aria-current="true"':''}>${t}</${at[0]==='#'?'a':'button'}>`).join('');
const memSeg=()=>segB([['#photos','Photos','photos'],['#sights','Places','sights']],view);
// With only a few trips, upcoming ones, ideas and completed ones share one page. Past TRMAX in all, each gets its own page and the toggle comes back.
const TRMAX=9,tPast=()=>taken().filter(id=>{const t=tripOf(id);return !(t.plan&&!isH(t.plan)&&t.b>=tday())}),tIdea=()=>plans().filter(p=>(!p.status||p.status==='idea')&&ours(p)),tAll=()=>tPast().length+tIdea().length+plans().filter(p=>p.status==='next').length<=TRMAX;
let tLast='';
function tripsPage(){
  const on=view==='plans'||view==='trips',all=on&&tAll(),was=tLast;tLast=view;document.documentElement.toggleAttribute('data-tall',all);$('trh').textContent=all?'Completed':'Trips';if(!all)return;
  $('v-plans').hidden=$('v-trips').hidden=false;view==='plans'?trips():plansView();
  if(view==='trips'&&was!=='trips')tJump('v-trips');
}
// Brings a group into sight if it's below the fold
const tJump=id=>setTimeout(()=>{const e=$(id);if(e&&e.getBoundingClientRect().top>innerHeight*.8)e.scrollIntoView({block:'start'})});
function nxHeader(){
  tripsPage();
  const inTrip=view==='tour'||STEPV.includes(view)||view==='trip',T=inTrip?tripOf(view==='trip'?tv:cur):null,pl1=!!T?.plan&&!isH(T.plan),on=!!T,step=pl1&&['plan','way','days','guide'].includes(view),p=plan();
  document.documentElement.dataset.v=view;$('tbar').hidden=!on;
  for(const s of document.querySelectorAll('[data-segw]'))s.innerHTML=s.dataset.segw==='mem'?memSeg():segB([['data-pt="up"','Upcoming','up'],['data-pt="idea"','Ideas','idea'],['#trips','Completed','past']],view==='trips'?'past':ptNow());
  if(!on)return;$('allt').hash=pl1?'#plans':'#trips';
  $('tseg').innerHTML=segB([...(pl1?[['data-tgo="plan"','Plan','plan']]:[]),['data-tgo="book"','Bookings','book'],['data-tgo="log"','Journal','log']],view==='trip'?'log':view==='bookings'?'book':'plan');
  $('tacts').hidden=!pl1||view==='trip';$('tsteps').hidden=!step;
  if(step)$('tsteps').innerHTML=[['tour','Overview'],['plan','Parks'],['way','Along the way'],['days','Days'],['guide','Guide']].map(([v,t])=>`<a href="#${v}"${view===v?' aria-current="step"':''}>${t}</a>`).join('')+`<button type="button" id="cstep" class="${p.status?'on':''}" aria-pressed="${!!p.status}">${p.status?'✓ Committed':'Commit'}</button>`;
}
function tGo(k){
  const id=view==='trip'?tv:cur;if(k==='log'){openTrip(id);return}
  if(k==='book'){if(HUB.past[id]&&!P[id])asPlan(id);cur=id;bookings.set=true;go('bookings');return}cur=id;go('tour');
}
function nxRename(){if(view!=='plan')go('plan');$('pn').focus();$('pn').select()}

/* ---------- trips ---------- */
const until=d=>d>1?d+' days to go':d===1?'Tomorrow':'';
const cover=p=>{const [a,b]=planSpan(p),k=planParks(p),d=a-tday();if(tripNow(p))return coverNow(p);return `<article class="cov">${ART(k[0]||'road')}<div><h3><button class="hit" data-open="${p.id}">${E(p.name)}</button></h3><p>${dates(a,b)}</p><p>${[pl(k.length,'park'),d>0?until(d):b>=tday()?'Under way':'Finished'].join(', ')}</p></div></article>`};
// A short card for an idea, used when all three groups share the page
const ideaRow=p=>{const k=planParks(p),s=stats(p),A=planDays(p).filter(D=>D.kind==='stop'),h=A.filter(D=>dayItems(D).some(x=>!bed(x))).length;return `<article class="idr">${ART(k[0]||'road')}<div><h3><button class="hit" data-open="${p.id}">${E(p.name)}</button></h3><p>${s.days?dates(...planSpan(p)):'No parks yet'}</p>${A.length?`<p>${pl(k.length,'park')}, ${h} of ${pl(A.length,'day')} planned</p>`:''}</div>${plans().length>1?`<button class="idx" type="button" data-x="${p.id}" aria-label="Delete ${E(p.name)}" title="Delete">×</button>`:''}</article>`};
function nxPlans(on,mine,card){
  const v=ptNow();$('v-plans').dataset.pt=v;const N0=on.filter(tripNow),U=on.filter(p=>!tripNow(p)).sort((a,b)=>lead(a)-lead(b)),act=N0.length?`<section class="tgn0" id="tg-now"><h3 class="tgh">Active trip</h3><div class="covs">${N0.map(cover).join('')}</div></section>`:'';
  if(tAll())return `${act}<section class="tgu" id="tg-up"><h3 class="tgh">Upcoming</h3>${U.length?`<div class="covs">${U.map(cover).join('')}</div>`:`<p class="tgn">Nothing on the calendar yet. ${mine.length?'Commit one of your ideas and it moves here, with a countdown.':'Plan a trip, then commit it, and it shows here with a countdown.'}</p>`}</section><section class="tgi" id="tg-idea"><h3 class="tgh">Ideas</h3>${mine.length?`<div class="ids">${mine.map(ideaRow).join('')}</div>`:'<p class="tgn">No ideas saved yet.</p>'}</section>`;
  if(v==='up')return act+(U.length||act?(U.length?(act?'<h3 class="tgh">Upcoming</h3>':'')+`<div class="covs">${U.map(cover).join('')}</div>`:''):`<div class="empty"><h3>Nothing on the calendar yet</h3><p>${mine.length?'Commit one of your ideas and it moves here, with a countdown.':'Plan a trip, then commit it, and it shows here with a countdown.'}</p><p style="margin-top:12px"><button class="b go" type="button" data-pt="idea">${mine.length?'See your ideas':'Plan a trip'}</button></p></div>`);
  return mine.length?`<h3 class="sh">Your ideas</h3><div class="tcs">${mine.map(card).join('')}</div>`:'<p class="m" style="margin-top:18px">No ideas saved yet. Answer the questions above, or start with a blank plan.</p>';
}

/* ---------- one planned trip ---------- */
const sky=()=>{const h=new Date().getHours();return h<5||h>=21?'night':h<8?'dawn':h<17?'day':'dusk'};
function tourView(){
  const p=plan(),t=p.trips[0],el=$('v-tour');if(!t.stops.length){el.innerHTML=`<div class="empty"><h3>${E(p.name)}</h3><p>Start by choosing the parks you want to see.</p><p style="margin-top:12px"><a class="b go" href="#plan">Choose parks</a></p></div>`;return}
  const A=planDays(p),c=calc(t),k=planParks(p),d=c.start-tday(),G=gaps(p,A),L=leftOver(G,c.rows.flatMap(r=>checks(r).filter(x=>x.l===2).map(x=>[r,x.m]))),next=p.status==='next';
  el.innerHTML=`<div class="tour"><div class="trl"><div class="nhero sm sk-${sky()}">${ART(k[0]||'road','hero')}<div>${next&&tripNow(p)?`<span class="nowb">Active, day ${tday()-c.start+1} of ${c.days}</span>`:''}<p>${dates(c.start,c.end)}${d>0?', '+(d>1?pl(d,'day')+' to go':'tomorrow'):''}</p><h2>${E(p.name)}</h2><p>${[pl(c.days,'day'),pl(k.length,'park'),N(c.mi)+' miles'].join(', ')}</p></div></div>
  <div class="tln"><a href="#plan">${NI(NIC.route)}Route</a><a href="#way">${NI(NIC.pin)}Along the way</a><a href="#days">${NI(NIC.cal)}Days</a><a href="#guide">${NI(NIC.doc)}Full guide</a></div>
  ${next?'':`<div class="tnx"><div><b>${L.length?pl(L.length,'thing')+' to settle':'Ready to go'}</b><p>${L.length?E(L[0][0])+(L.length>1?', and more':''):'Every day has a plan and every night has a bed.'}</p></div><button class="b go" type="button" data-snext="1">Commit</button></div>`}
  <ol class="tdl">${A.map(D=>{const n=dayItems(D).filter(x=>!bed(x)),B=bedOf(D,p),e=tripDay(p.id,iso(D.d));return `<li class="${D.d===tday()?'now':D.d<tday()?'was':''}"><button type="button" data-dk="${D.id}"><span class="tdn0"><b>${D.n}</b><small>${md(D.d)}</small></span><span><b>${E(dayName(D))}</b><small>${E([n.length?n.slice(0,2).map(x=>x.n).join(', ')+(n.length>2?` and ${n.length-2} more`:''):D.kind==='stop'?'Nothing planned yet':'',B?B.home?'':B.n:'Nowhere to stay yet'].filter(Boolean).join('. '))}</small></span>${e?'<i title="Written up" aria-label="Written up">✓</i>':''}</button></li>`}).join('')}</ol></div>
  <div class="trr"><div class="umw" id="tomapw"><svg id="tomap" class="umap" viewBox="0 0 975 730" role="group" aria-label="Map of the whole trip"></svg><div class="mz" id="tomapz" role="group" aria-label="Zoom the map"><button class="b" data-mz="tomap:.5" aria-label="Zoom in">+</button><button class="b" data-mz="tomap:2" aria-label="Zoom out">−</button><button class="b" data-mz="tomap:0">Whole map</button></div></div><details class="tcal"><summary>Calendar</summary><div class="calg">${calendar(p)}</div></details></div></div>`;
  const M=$('tomap');mapInit('tomap');const sg=segs(t);M._line=u=>tripLine(sg,u);M._g={id:p.id,runs:()=>sg.filter(x=>!x.air).map(x=>legLine(x.a,x.b)||[x.a,x.b]),air:sg.filter(x=>x.air).map(x=>[x.a,x.b])};lvMap(M,p.id);wantLegs(t);if(tourView.fit!==p.id+c.rows.length||!MV.tomap){tourView.fit=p.id+c.rows.length;MV.tomap=fitTrip(t)}
  usMap(M,c.rows.map((r,i)=>({lat:r.s.lat,lon:r.s.lon,n:r.s.n,k:r.s.k+'_0',tag:'data-dk',r:c.rows.length>24?8:11,f:PARKS[r.s.id]?'var(--jasmine)':'var(--card)',s:'var(--ink)',t:c.rows.length>24?'':i+1,lab:i?1:0,al:`${r.s.n}, ${span(r.a,r.b)}`})),'data-dk');
}
const tripDay=(id,d)=>entries().find(e=>e.date===d&&ofTrip(e,id));
// The journal of a trip you're on, or about to take: one line for each day so far
function nxJournal(t){
  const A=planDays(t.plan).filter(D=>D.d<=tday());if(!A.length)return `<div class="empty"><h3>The journal opens on day one</h3><p>${E(t.name)} starts ${longDate(t.a)}. Each day waits here for a few words, photos and places.</p></div>`;
  const M=A.filter(D=>!tripDay(t.id,iso(D.d)));return M.length?`<div class="jdl"><h3>${M.length===A.length?'Your days so far':'Not written up yet'}</h3>${M.map(D=>nrow('pen',`Day ${D.n}, ${md(D.d)}`,dayName(D),`data-jday="${t.id}|${iso(D.d)}"`)).join('')}</div>`:'';
}
function jday(s){const [id,d]=s.split('|'),e=tripDay(id,d);if(e)openEntry(e);else openEntry(null,{trip:id,date:d})}

/* ---------- home ---------- */
const nrow=(ic,a,b,at,hot,tag='button')=>`<${tag} class="nrow${hot?' urg':''}"${tag==='button'?' type="button"':''} ${at}>${NI(NIC[ic])}<span><b>${E(a)}</b><small>${E(b)}</small></span>${NI(NIC.go)}</${tag}>`;
function home(){
  const nx=nextUp(),d=tday(),TD=todayDay(),on2=!!TD&&!TD.soon,PID=TD?.p.id||nx?.p.id;
  $('today').hidden=!TD;$('today').innerHTML=TD?todayBox(TD):'';if(TD){weather([TD.D]);lvMount(TD)}
  const E0=ended();$('wh').innerHTML=draftBox()+(n=>n?`<div class="cbox on wh"><div><h3>${pl(n,'document')} to sort</h3><p>Turn ${n===1?'it into a reservation':'them into reservations'} or put ${n===1?'it':'them'} with a trip.</p></div><button class="b go" data-inbox="">Sort them</button></div>`:'')(HOSTED?0:paperBox().length)+E0.map(p=>`<div class="cbox on wh"><div><h3>Welcome home from ${E(p.name)}</h3><p>${planParks(p).length?`Did you go? Yes counts ${planParks(p).length===1?E(PARKS[planParks(p)[0]].n):'its '+pl(planParks(p).length,'park')} as visited and moves the trip to Completed.`:'Did you go? Yes moves it to Completed.'} It ended ${md(planSpan(p)[1])}.</p></div><p class="row"><button class="b go" data-took="${p.id}">Yes, we went</button><button class="b" data-nogo="${p.id}">We didn't go</button></p></div>`).join('');
  const D1=plans().filter(p=>(!p.status||p.status==='idea')&&ours(p)).sort((a,b)=>(b.at||0)-(a.at||0));let H;
  if(on2){const {p,A,D}=TD,c0=cur;cur=p.id;const now=new Date().getHours()+new Date().getMinutes()/60,z=daySched(D).L.find(z=>z.x&&z.a>now),B=bedOf(D,p),dir=dirs(planMap(D)),k=PARKS[D.r.s.id]?D.r.s.id:planParks(p)[0]||'road';cur=c0;
    H=[k,`Day ${D.n} of ${A.length}`,dayName(D),z?`Next: ${z.x.n}, about ${clock(z.a%24)}`:B?B.home?'Home tonight':`Tonight: ${B.n}`:longDate(D.d),`<button class="b go" type="button" data-pls="1">Quick Log Note</button>${dir?`<a class="b" href="${E(dir)}" target="_blank" rel="noopener">Directions</a>`:''}`]}
  else if(nx){const go1=nx.c.start-d,k=nx.c.rows.find(r=>PARKS[r.s.id])?.s.id||'road';H=[k,`<b class="cdn">${go1}</b> ${go1===1?'day':'days'} to go`,nx.p.name,dates(nx.c.start,nx.c.end),`<button class="b go" type="button" data-open="${nx.p.id}">Open trip</button>`]}
  else H=['yell','No trip on the calendar','Where to next?',D1.length?`Commit one of your ${D1.length===1?'ideas':D1.length+' ideas'} and its countdown shows here.`:'Answer eight quick questions and get a full outline.',`<button class="b go" type="button" data-wizgo="1">Plan a trip</button>${D1.length?'<button class="b" type="button" data-pt="idea">See your ideas</button>':''}`];
  const stp=(on2?TD.p:nx?.p)?planParks(on2?TD.p:nx.p).slice(0,7):[];
  $('nhero').innerHTML=`<div class="nhero sk-${sky()}">${ART(H[0],'hero')}<div><p>${H[1]}</p><h3>${PID?`<button type="button" class="hit" data-open="${PID}">${E(H[2])}</button>`:E(H[2])}</h3><p>${E(H[3])}</p><div class="nhf"><p class="row">${H[4]}</p>${stp.length>1?`<p class="nst">${stp.map(k=>`<button type="button" data-info="${k}" aria-label="${E(PARKS[k].n)}" title="${E(PARKS[k].n)}">${ART(k)}</button>`).join('')}</p>`:''}</div></div></div>`;
  tripWx();
  const rows=[],P1=nx?.p||null;
  if(on2){const t=tripOf(TD.p.id),M=TD.A.filter(D=>D.d<d&&!tripDay(t.id,iso(D.d)));if(M[0])rows.push(trHas(iso(M[0].d))?nrow('route',`Fill in day ${M[0].n} from where you went`,dayName(M[0]),`data-trt="${t.id}|${iso(M[0].d)}"`):nrow('pen',`Day ${M[0].n} isn't written up`,dayName(M[0]),`data-jday="${t.id}|${iso(M[0].d)}"`));if(trHas(today()))rows.push(nrow('route','Fill in today from where you went','Stops and times are ready to check',`data-trt="${t.id}|${today()}"`))}
  const C=comingUp();for(const x of C.slice(0,3))rows.push(x.u?nrow('cal',x.n,`${x.w}. ${x.s}`,`href="${E(x.u)}" target="_blank" rel="noopener"`,x.hot,'a'):nrow('bed',x.n,`${x.w}. ${x.s}`,`data-stay="${x.stay}"`,x.hot));
  if(C.length>3&&P1)rows.push(nrow('cal',`${C.length-3} more to book or check`,P1.name,`data-details="${P1.id}"`));
  if(P1&&!on2&&nx.c.start-d<=14&&!HOSTED&&!PKS[P1.id])rows.push(nrow('down','Save the trip for offline',P1.name,`data-guide="${P1.id}"`));
  const al=P1?planParks(P1).flatMap(k=>parkAlerts(k).filter(a=>rank(a.c)<2).map(a=>[a,k])):[];
  if(!on2)for(const p of D1.slice(0,P1?1:2))rows.push(nrow('route','Keep planning '+p.name,p.trips[0].stops.length?`${pl(planParks(p).length,'park')}, ${dates(...planSpan(p))}`:'No parks yet',`data-open="${p.id}"`));
  // Nothing pressing? Then the loose ends from trips you've taken
  if(!on2){for(const id of taken()){if(rows.length>=4)break;const t=tripOf(id);if(!t||t.plan||t.b>=d)continue;const B=bDays(t),L=B.filter(x=>!filled(tripDay(id,x)));if(L.length&&L.length<=B.length)rows.push(nrow('pen',L.length===B.length?`Fill in ${t.name}`:`${pl(L.length,'day')} left in ${t.name}`,L.length===B.length?'Go day by day, or just write what you remember':'Add where you went and what you remember',`data-tedit="${id}"`))}
    const np=Object.values(HUB.pics).filter(x=>x.lat===null&&!x.places.length).length;if(np&&rows.length<5)rows.push(nrow('cam',`${pl(np,'photo')} with no place`,'Put them on the map','href="#photos"',false,'a'))}
  $('nnext').innerHTML=(rows.join('')||'<p class="m">Nothing needs you right now.</p>')+(al.length?`<details class="nal"><summary>${NI(NIC.bell)}<span><b>${pl(al.length,'park alert')}</b><small>Closures and dangers on your next trip</small></span></summary><ul class="al">${al.slice(0,8).map(([a,k])=>alertRow(a,k)).join('')}</ul></details>`:'');
  nxMem();podDraw();soFar();bestNow();carousel();alerts();
}
// A park you haven't seen, one each day, leaning toward ones in season. "Another park" moves along.
let podN=0;const inSeason=()=>{const m=mon(tday()),U=Object.values(PARKS).filter(p=>!isSeen(p.id));return {m,U,best:U.filter(p=>p.s[m]==='3')}};
function podDraw(){
  const {m,U,best}=inSeason(),L=best.length>2?best:U,el=$('npod');el.hidden=!L.length;if(!L.length)return;
  const p=L[((tday()*7+podN)%L.length+L.length)%L.length],I=INFO[p.id],hi=I.hi.split(', ').slice(0,3),h=HIKES[p.id].find(x=>!hi.some(y=>flat(y).includes(flat(x.n))||flat(x.n).includes(flat(y))));
  el.innerHTML=`<article class="pod">${ART(p.id,'hero')}<div><p>${podN?'A park to dream about':'Park of the day'}</p><h3>${E(p.n)}</h3><p class="pds">${E(p.st)}${p.s[m]==='3'?`. At its best in ${F(tday(),{month:'long'})}`:`. Best ${E(goodMonths(p.s))}`}</p><ul>${hi.map(x=>`<li>${E(cap1(x))}</li>`).join('')}${h?`<li>Hike ${E(h.n)}${h.m?`, ${h.m} miles`:''}</li>`:''}</ul><p class="row"><button class="b go" type="button" data-info="${p.id}">Explore the park</button><button class="b" type="button" data-pod="1">Another park</button></p></div></article>`;
}
// Everything so far, in numbers and park stamps
function soFar(){
  const S=ids.filter(isSeen),n=S.length,T=taken().filter(id=>tripOf(id)?.a<=tday()),dy=new Set(T.flatMap(id=>{const t=tripOf(id),o=[];for(let x=t.a;x<=Math.min(t.b,tday())&&o.length<200;x++)o.push(x);return o})).size,mi=miles(treks()),pc=allPics().length,sl=sightList().length,R=26,len=2*Math.PI*R;
  const num=[['#trips',T.length,T.length===1?'trip':'trips'],['#trips',dy,dy===1?'day on the road':'days on the road'],['#sights',sl,sl===1?'place':'places'],...(mi?[['#sights',mi,mi===1?'trail mile':'trail miles']]:[]),['#photos',pc,pc===1?'photo':'photos']].filter(x=>x[1]);
  $('nsofar').innerHTML=`<div class="sof"><a href="#parks" class="sfr"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${R}" fill="none" stroke="#ffffff2e" stroke-width="6"/><circle cx="32" cy="32" r="${R}" fill="none" stroke="var(--jasmine)" stroke-width="6" stroke-linecap="round" stroke-dasharray="${n?Math.max(1,len*n/64):0} ${len}" transform="rotate(-90 32 32)"/></svg><span><b>${n}</b> of 64 parks<small>${n===64?'Every single one':`${64-n} still to see`}</small></span></a>${n?`<div class="sfs">${S.slice(0,n>12?11:12).map(k=>`<button type="button" data-info="${k}" aria-label="${E(PARKS[k].n)}" title="${E(PARKS[k].n)}">${ART(k)}</button>`).join('')}${n>12?`<a href="#parks" aria-label="See all ${n}">+${n-11}</a>`:''}</div>`:''}${num.length?`<div class="sfn">${num.map(x=>`<a href="${x[0]}"><b>${x[1]}</b><span>${x[2]}</span></a>`).join('')}</div>`:'<p>Add a trip you\'ve taken and your numbers start here.</p>'}</div>`;
}
function bestNow(){
  const {best}=inSeason(),el=$('nbest');el.hidden=best.length<3;if(best.length<3)return;
  el.innerHTML=`<div class="phead"><h3 class="nhd">At their best in ${F(tday(),{month:'long'})}</h3><a class="b sm" href="#parks">All parks</a></div><div class="nbs" tabindex="0" role="group" aria-label="Parks in season">${best.slice(0,14).map(p=>`<button type="button" data-info="${p.id}">${ART(p.id)}<b>${E(p.n)}</b><small>${E(p.st)}</small></button>`).join('')}</div>`;
}
/* ---------- parks ---------- */
const pmOn=()=>gget('next27pm')!=='0';
function prgMap(){
  const on=pmOn(),n=ids.filter(isSeen).length,R=15,len=2*Math.PI*R;$('nmap').hidden=!on;$('pkw').classList.toggle('two',on);$('pmtog').textContent=on?'Close map':'Open map';$('pmtog').setAttribute('aria-expanded',on);
  $('nmh').innerHTML=`<span class="nrg" role="img" aria-label="${n} of 64 parks completed"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="${R}" fill="none" stroke="var(--sand)" stroke-width="4"/><circle cx="18" cy="18" r="${R}" fill="none" stroke="var(--green)" stroke-width="4" stroke-linecap="round" stroke-dasharray="${n?Math.max(1,len*n/64):0} ${len}" transform="rotate(-90 18 18)"/></svg><span><b>${n}</b> of 64</span></span>`;
  if(on){hidePop();homeMap()}
}
function parksView(){parks();prgMap()}

// A day to look back on: one from this week in another year, or any day from your trips
function nxMem(shuffle){
  const el=$('nmem'),A=entries().filter(e=>e.date<=today()&&filled(e));if(!A.length){el.innerHTML=`<div class="nmc none"><div><p>Memories</p><h3>Your trips will show up here</h3><p>Add a trip you've already taken, and a day from it appears each time you open Trip Hub.</p><p class="row"><button class="b go" type="button" data-pastnew="1">Add a past trip</button></p></div></div>`;return}
  const near=A.filter(e=>{const y=+today().slice(0,4);if(+e.date.slice(0,4)>=y)return false;return [0,-1,1].some(k=>Math.abs(toD((y+k)+e.date.slice(4).replace('-02-29','-02-28'))-tday())<=3)}).sort((a,b)=>b.date.localeCompare(a.date))[0];
  if(shuffle||!near&&!HUB.log[rnd])rndPick();const e=!shuffle&&!HUB.log[rnd]&&near||HUB.log[rnd]||near||A[0],own=e===near&&!HUB.log[rnd],ph=e.photos[0]?[e,0]:(x=>x&&[x,0])(Object.values(HUB.pics).find(x=>x.date===e.date&&(!x.trip||!e.trip||x.trip===e.trip))),h=homeOf(e),txt=e.text||e.out||'';
  el.innerHTML=`<div class="nmc${ph?'':' art0'}">${ph?`<button class="nmp" type="button" data-photo="${ph[0].id}:${ph[1]}" aria-label="Open the photo"><img data-img="thumbs/${ph[0].photos[ph[1]].id}" data-full="photos/${ph[0].photos[ph[1]].id}" alt=""></button>`:ART(e.parks[0]||'road')}<div><p>${own?'This week in '+e.date.slice(0,4):E(h&&tripOf(h)?.name||'From your journal')}</p><h3>${E(e.title||autoTitle(e)||e.place||'A day on the road')}</h3><p class="m">${E(longDate(toD(e.date)))}</p>${txt?`<p class="nmt">${E(txt.slice(0,260))}</p>`:''}<p class="row">${h?`<button class="b sm" type="button" data-day="${e.id}">Open the day</button>`:''}${h&&rwOk(h)?`<button class="b sm" type="button" data-rewind="${h}">Trip Rewind</button>`:''}${A.length>1?'<button class="b sm" type="button" data-rnd="1">Another day</button>':''}</p></div></div>`;hydrate();
}

/* ---------- the + button ---------- */
const nowTrip=()=>{const id=tripOn(today());return id&&tripOf(id)?id:''};
function plsOpen(){
  const id=nowTrip(),t=id&&tripOf(id),it=(ic,a,b,at)=>nrow(ic,a,b,at);$('pls-t').textContent=t?`Day ${tday()-t.a+1}, ${t.name}`:'Add';
  $('pls-b').innerHTML=(t?`<label class="plm">What just happened?<textarea id="pls-m" rows="3" maxlength="4000" placeholder="Saw a black bear by the creek"></textarea></label><p class="row plsr"><button class="b go" type="button" id="pls-save">Save to today</button>${SPK?`<button class="b" type="button" id="pls-mic" aria-pressed="false">${NI(NIC.mic)}Talk</button>`:''}</p>`:'')
  +it('pen',t?'Write the whole day':'Write',t?'With a title, places and hikes':'A day from any trip',t?`data-jday="${id}|${today()}"`:'data-plw="1"')+(HOSTED&&!assets?'':it('cam','Photos','They sort themselves by date and place','data-addph="1"'))+it('pin','Place',t?'A stop on today\'s route':'Somewhere you\'ve been',t?`data-plp="${id}"`:'data-plp=""')+it('hike','Hike','With its AllTrails link','data-did="|"')+(HOSTED?'':it('doc','Reservation or document','Read from a file, photo or email','data-inbox=""'))+it('route','Plan a trip','Eight questions, three outlines','data-wizgo="1"');
  $('plsd').showModal();
}
const nowTime=()=>new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}).replace(' AM',' a.m.').replace(' PM',' p.m.');
// Today's entry, or a new one
const dayOr=(id,d=today())=>tripDay(id,d)||{id:'e'+uid()+uid(),date:d,title:'',text:'',parks:[],place:'',places:[],lat:null,lon:null,trip:id,by:who(),photos:[]};
async function plsSave(){
  const id=nowTrip(),v=$('pls-m').value.trim();if(!id||!v){$('pls-m').focus();return}const had=tripDay(id,today()),was=had&&cl(had),e=dayOr(id);$('plsd').close();
  await hubSet('log',e.id,{...e,text:(e.text?e.text+'\n\n':'')+nowTime()+'. '+v,todo:1});toast('Saved to today.',()=>hubSet('log',e.id,was||null));
}
function plsPlace(id){
  if(!id){SGACT['sg-add']();return}const e=tripDay(id,today()),L=e?[...e.places,e.bed].filter(p=>p&&p.lat!=null):[],near=L.at(-1)||TRL.last||PARKS[todayDay()?.D.r.s.id]||PARKS[tripOf(id).parks[0]]||PTS.home;
  pickNew('',{near,day:L,put:o=>{const x=dayOr(id);if(x.places.some(p=>p.n===o.n)){toast(o.n+' is already on today.');return}hubSet('log',x.id,{...x,places:[...x.places.slice(0,endAt(x)),o,...x.places.slice(endAt(x))],parks:withPark(x.parks,o)});toast(o.n+' added to today.')}});
}
const SPK=window.SpeechRecognition||window.webkitSpeechRecognition;let spk=null;
function micGo(){
  if(spk){spk.stop();return}const box=$('pls-m'),b=$('pls-mic'),base=box.value?box.value.trim()+' ':'';try{spk=new SPK()}catch{toast('Use the microphone on your keyboard instead.');return}
  spk.lang='en-US';spk.interimResults=true;spk.continuous=true;spk.onresult=e=>{box.value=base+[...e.results].map(r=>r[0].transcript).join('')};spk.onerror=e=>{if(e.error!=='no-speech'&&e.error!=='aborted')toast('Use the microphone on your keyboard instead.')};spk.onend=()=>{spk=null;b.setAttribute('aria-pressed','false');b.lastChild.textContent='Talk'};
  try{spk.start();b.setAttribute('aria-pressed','true');b.lastChild.textContent='Stop'}catch{spk=null}
}
const NXACT={pmtog:()=>{gset('next27pm',pmOn()?'0':'');prgMap()},plusb:()=>plsOpen(),plusd:()=>plsOpen(),'pls-x':()=>$('plsd').close(),'pls-save':()=>plsSave(),'pls-mic':()=>micGo()};
function nxClick(b,D){
  if($('plsd').open&&b.closest('#plsd')&&!b.id)$('plsd').close();
  if(roadClick(D))return true;if(D.pod){podN++;podDraw();return true}if(D.pls){plsOpen();return true}if(D.plw){openEntry(null,{});return true}if(D.plp!==undefined){plsPlace(D.plp);return true}
  if(D.pt){PT=D.pt;view==='plans'?(render(),scrollTo(0,0)):go('plans');if(tAll())tJump('tg-'+PT);return true}if(D.tgo){tGo(D.tgo);return true}if(D.jday){jday(D.jday);return true}if(D.pastnew){openPast(null);return true}return false;
}

/* ---------- panels that slide up ---------- */
// On a phone each window rises from the bottom. Pull its top edge down to close it. The Close button always works too.
const FULL=new Set(['lvd','rwd','omd','pvd','pbd','pbx','bmd','bookd','bkd2','shd','xdlg']);
for(const id in OUT)if(!FULL.has(id))document.getElementById(id)?.classList.add('sht');
{let g=null;const ok=()=>document.documentElement.classList.contains('tb');
  document.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||!ok())return;const d=e.target.closest?.('dialog.sht[open]');if(!d||e.target.closest('input,textarea,select,.pmx,.umap,.smp,.dm'))return;const y=e.clientY-d.getBoundingClientRect().top;if(y>64||y<0||d.scrollTop>2)return;g={d,y:e.clientY,id:e.pointerId,t:Date.now(),m:0}},true);
  document.addEventListener('touchmove',e=>{if(!g)return;const m=e.touches[0].clientY-g.y;if(m>6||g.m>6){g.m=Math.max(0,m);e.preventDefault();g.d.style.transition='none';g.d.style.transform=`translateY(${g.m}px)`}},{passive:false});
  const end=()=>{if(!g)return;const {d,m,t}=g;g=null;d.style.transition='';d.style.transform='';if(m>110||m>40&&m/(Date.now()-t)>.6)leaveDlg(d)};document.addEventListener('touchend',end);document.addEventListener('touchcancel',end)}

/* ---------- swipe between days ---------- */
{let s=null;const ext='input,textarea,select,.dm,.umap,.pmx,.smp,.gbig,#dlist,#b-days,.grip,.phs,.row,dialog,#map,#gmap,.ftabs';
  document.addEventListener('touchstart',e=>{s=null;if(e.touches.length!==1||!['days','build'].includes(view)||openDlg()||e.target.closest(ext))return;const t=e.touches[0];s={x:t.clientX,y:t.clientY,t:Date.now()}},{passive:true});
  document.addEventListener('touchend',e=>{if(!s)return;const t=e.changedTouches[0],dx=t.clientX-s.x,dy=t.clientY-s.y,q=Date.now()-s.t;s=null;if(Math.abs(dx)<70||Math.abs(dy)>45||q>700||typed0(document.activeElement))return;
    const L=[...document.querySelectorAll(view==='days'?'#dday .dh [data-dk]':'#v-build .dh [data-bday]')],b=L.find(x=>(dx<0?/^Next/:/^Previous/).test(x.textContent.trim()));if(b){const y=scrollY;b.click();scrollTo(0,y)}},{passive:true})}

/* ---------- pages that flow into each other ---------- */
// A press on a tab or a trip's cover is held for a moment while the browser takes a picture of the page, then blends to the next one.
let vtOn=false;
if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion:reduce)').matches)document.addEventListener('click',e=>{
  if(vtOn||!e.isTrusted||e.metaKey||e.ctrlKey||e.shiftKey||e.button)return;const b=e.target.closest?.('#tabbar a,#nav a,.seg a,.seg button,#tsteps a,#allt,.tln a,.cov .hit,.idr .hit,.lbd,.nhero [data-open]');
  if(!b||b.hasAttribute('aria-current')||openDlg())return;e.preventDefault();e.stopImmediatePropagation();
  const src=b.closest('.cov')?.querySelector('.art')||b.closest('.nhero')?.querySelector('.art');if(src)src.style.viewTransitionName='cover';
  const run1=()=>{if(src)src.style.viewTransitionName='';vtOn=true;try{b.click()}finally{vtOn=false}const h=b.matches('a[href^="#"]')&&b.hash.slice(1);if(h&&VIEWS[h]&&h!==view)go(h);const to=src&&document.querySelector('#v-tour .nhero .art');if(to)to.style.viewTransitionName='cover'};
  try{const t=document.startViewTransition(run1);t.finished.finally(()=>document.querySelectorAll('.nhero .art').forEach(x=>x.style.viewTransitionName=''));t.ready.catch(()=>{})}catch{run1()}
},true);
