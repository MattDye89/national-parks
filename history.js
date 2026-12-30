// Past trips in the planner. A trip you've taken has the same stops, days, places, bookings and notes as one you're planning.
// Anything you wrote in the Trip Log tells the story of its day. For the other days, what you filled in here does.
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
const openVirt=id=>{const [,p,d]=/^v-(.+?)--(.+?)(?:--.*)?$/.exec(id)||[];if(!P[p])return;cur=p;openDay(d)};

/* ---------- putting a past trip through the planner ---------- */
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
// Turns a saved past trip into a full trip under the same id, so its entries, photos and hikes stay with it
function asPlan(id){
  const t=HUB.past[id];if(!t)return;const n=blank(),stops=pastStops(t);Object.assign(n,{id,name:t.name,status:'done',at:Date.now(),order:Math.max(0,...plans().map(p=>p.order))+1,...(t.url?{url:t.url}:{}),...(t.note?{note:t.note}:{}),...(t.mi?{mi:t.mi}:{})});
  Object.assign(n.trips[0],{start:t.start,ret:0,h:1,fin:t.end||t.start,stops});
  if(stops.length){const S=startPt(n.trips[0]),far=s=>leg(S,s).hr>Math.max(12,SET.flyover);if(far(stops[0]))stops[0].fly=true;if(far(stops.at(-1)))n.trips[0].fb=true}
  P[id]=clean(n);save(id);hubSet('past',id,null);
}
// A planned trip you then took keeps its exact dates, whatever your driving settings say
function asHist(p){const t=p.trips[0],c=calc(t);c.rows.forEach(r=>t.stops[r.i].t=r.t);t.ret=c.ret;t.fin=iso(c.end);t.h=1}
const histFull=D=>{const e=entries().find(e=>e.date===iso(D.d));if(e)return 2;const n=dnote(D);return n.t||n.n||dayItems(D).some(x=>!bed(x))?1:0},histGaps=p=>{const have=new Set(entries().map(e=>e.date));return planDays(p).filter(D=>D.d<=tday()&&!have.has(iso(D.d))&&(!p.trips[0].h||!histFull(D)))};
// Opens a trip you took in the planner: its stops first, or the first day with nothing in it
function rebuild(id,at){
  const go1=()=>{cur=id;sel=null;dopen='';tr=0;const g=at==='days'&&plan().trips[0].stops.length?histGaps(plan())[0]:null;if(g||at==='days'&&plan().trips[0].stops.length){dk=g?.id||planDays(plan())[0].id;go('days')}else go('plan')};
  if(HUB.past[id]){asPlan(id);go1();return}const p=P[id];if(!p)return;
  if(p.trips[0].h||!p.trips[0].stops.length){if(!p.trips[0].h){cur=id;commit(q=>{q.trips[0].h=1})}go1();return}
  const n=planDays(p).some(D=>dayItems(D).some(x=>!bed(x)));
  if(!n){cur=id;commit(asHist);go1();return}
  sure('Use the plan for days you didn\'t write about?','Everything you planned on those days joins the trip\'s history. Remove anything you skipped as you go through them. Days with a log entry keep telling their own story.',()=>{cur=id;commit(asHist);go1()},'Use the plan');
}
function histClick(D){
  if(D.rebuild){rebuild(D.rebuild,D.at);return true}
  if(D.entry?.startsWith('v-')||D.trek?.startsWith('v-')){openVirt(D.entry||D.trek);return true}
  if(D.tv){const [k,n]=D.tv.split(':');commit(p=>{const t=p.trips[0];if(k==='back')t.ret=clamp(t.ret+ +n,0,20);else{const s=t.stops.find(s=>s.k===k);if(s)s.t=clamp(s.t+ +n,0,14)}});return true}
  if(D.finok){commit(p=>{const t=p.trips[0];t.fin=iso(calc(t).end)});return true}
  return false;
}

/* ---------- step 1: where you went ---------- */
const daysOn=(k,n,say)=>`<span class="tvs"><span>${say}</span><button class="b sm" data-tv="${k}:-1" aria-label="One day less"${n<1?' disabled':''}>−</button><output>${n}</output><button class="b sm" data-tv="${k}:1" aria-label="One day more">+</button></span>`;
function histList(p){
  const t=p.trips[0],c=calc(t),fin=t.fin?toD(t.fin):c.end,hop1=(l,k,a,b)=>l.air?`<b>Flew ${l.A.code} to ${l.B.code}</b>${l.mi>4?`, plus ${N(l.mi)} miles by car`:''}${l.must?'':` <button class="lk" data-air="${k==='back'?'dback':'d'+k}">We drove</button>`}`:`${N(l.mi)} miles <a href="${maps(a,b)}" target="_blank" rel="noopener">Directions</a>${l.hr>=5?` <button class="lk" data-air="${k}">We flew</button>`:''}`;
  return `<div id="thead"><input id="pn" class="ie big" maxlength="60" value="${E(p.name)}" aria-label="Trip name" title="Click to rename"><p class="lv">Left ${dateIn('pd',t.start,'First day of the trip')}${t.stops.length?`, back ${dow(c.end)}, ${md(c.end)}`:''}</p></div>
  ${t.stops.length&&c.end!==fin?`<p class="goal">${c.end<fin?`These stops cover ${pl(c.days,'day')}, through ${md(c.end)}. You said the trip ended ${md(fin)}, so add ${pl(fin-c.end,'day')} below, or`:`These stops run ${pl(c.end-fin,'day')} past ${md(fin)}, when you said the trip ended. Take some off below, or`} <button class="lk" data-finok="1">change the end to ${md(c.end)}</button>.</p>`:''}
  ${t.stops.length?`<ol class="dl" data-list="0">${c.rows.map(r=>{const s=r.s,a=t.stops[r.i-1]||startPt(t);
    return `<li class="dr${r.l.air?' air':''}">${hop1(r.l,String(r.i),a,s)}${daysOn(s.k,r.t,r.l.air?'Days traveling first':'Days on the road first')}</li><li class="st${sel===s.k?' on':''}" data-k="${s.k}"><button class="grip" id="g-${s.k}" aria-label="Move ${E(s.n)}. Use the arrow keys."></button><span class="th">${ART(PARKS[s.id]?s.id:s.c||s.id)}<b style="background:${col(0)};color:${nc(0)}">${r.i+1}</b></span><button class="nm" data-sel="${s.k}"><b>${E(s.n)}</b><span>${dow(r.a)}, ${span(r.a,r.b)}</span></button><span class="step"><button class="b" id="m-${s.k}" data-d="-1" data-k2="${s.k}" aria-label="One day less at ${E(s.n)}"${s.d<2?' disabled':''}>−</button><output aria-label="days">${s.d}d</output><button class="b" id="p-${s.k}" data-d="1" data-k2="${s.k}" aria-label="One day more at ${E(s.n)}">+</button></span><span class="tags"><button class="rm" id="x-${s.k}" data-rm="${s.k}" aria-label="Remove ${E(s.n)}">Remove</button></span></li>`}).join('')}</ol>
  <p class="dr${c.back.air?' air':''}">${hop1(c.back,'back',t.stops.at(-1),endPt(t))}${daysOn('back',t.ret,'Days heading home')}</p><p class="hm"><b>${E(endPt(t).n)}</b>, ${md(c.end)}</p>
  <p class="row" style="padding-top:12px"><button class="b go" data-rebuild="${p.id}" data-at="days">Next: fill in each day</button><button class="b" id="addb">Find a park or town by name</button></p>`:'<p style="padding:16px 4px">Press each park you went to on the map. Add towns and other stops by name.</p><p><button class="b" id="addb">Find a park or town by name</button></p>'}`;
}

/* ---------- step 2: what you did ---------- */
function histDays(p,A){
  const D=A.find(x=>x.id===dk),G=histGaps(p),done=A.filter(D=>D.d<=tday()).length-G.length;let g='',grp='';
  for(const x of A){const h=x.kind==='home'?'Home':x.r.s.n,k=x.r.s.k+(x.kind==='home');if(k!==grp){g+=`${grp?'</div>':''}<div class="dg"><p class="dgh">${E(h)}</p>`;grp=k}const f=histFull(x),n=dayItems(x).filter(y=>!bed(y)).length;g+=`<button class="dd${x.id===dk?' on':''}" data-dk="${x.id}"${x.id===dk?' aria-current="true"':''}><b>${dow(x.d)} ${md(x.d)}</b><span>${f===2?'In your log':f?n?pl(n,'place'):'Written':'Nothing yet'}</span>${f?'<i class="ok" title="Filled in" aria-label="Filled in"></i>':''}</button>`}
  return {top:`${p.trips[0].h?'':`<button class="b sm go" data-rebuild="${p.id}" data-at="days">Use the plan for days you didn't write about</button>`}<span class="tg">${done} of ${A.length} days filled in</span>${G.length?`<button class="b sm" data-dk="${(G.find(x=>x.d>D.d)||G[0]).id}">Go to the next empty day</button>`:''}<button class="b sm" data-trip="${p.id}">See the trip</button>`,list:g+'</div>',day:histDay(D,p,A)};
}
function histDay(D,p,A){
  const s=D.r.s,k=PARKS[s.id]&&D.kind==='stop'?s.id:'',nt=dnote(D),B=bedOf(D,p),I=dayItems(D).filter(x=>!bed(x)),lo=loosePl(s),date=iso(D.d),e=entries().find(e=>e.date===date),pics=allPics().filter(x=>x.e.date===date);let n=0;
  const nav=`<p class="row">${D.prev?`<button class="b sm" data-dk="${D.prev.id}">Previous day</button>`:''}${D.next?`<button class="b sm" data-dk="${D.next.id}">Next day</button>`:''}</p>`,head=`<div class="dh"><div><p class="ld">Day ${D.n} of ${A.length}, ${E(longDate(D.d))}</p><h2>${E(e?.title||dayName(D))}</h2></div>${nav}</div>`,foot=`<p class="row hfoot">${D.next?`<button class="b go" data-dk="${D.next.id}">Next day</button>`:''}<button class="b${D.next?'':' go'}" data-trip="${p.id}">${D.next?'See the trip so far':'Finish and see the trip'}</button></p>`,ph=pics.length?`<div class="phs">${pics.map(x=>thumb(x.e,x.i)).join('')}</div>`:'';
  if(e)return `${head}<div class="cbox on"><div><h3>Your log tells this day</h3><p>Add places, photos and hikes for it in the entry.</p></div><p class="row"><button class="b go" data-entry="${e.id}">Edit the entry</button><button class="b" data-day="${e.id}">Read it</button></p></div>${e.text?`<p class="tx clip4">${E(e.text)}</p>`:''}${ph}${foot}`;
  return `${head}
  <label class="dnl">What you did, in a few words<input id="dn-t" data-dn="t" maxlength="80" value="${E(nt.t||'')}" placeholder="${E(dayName({...D,r:{...D.r,s:{...s,dn:null}}}))}"></label><label class="dnl">Anything you remember<textarea id="dn-n" data-dn="n" rows="4" maxlength="4000" placeholder="The weather, what you ate, what stood out">${E(nt.n||'')}</textarea></label>
  <h3 style="margin-top:16px">Where you went</h3>${I.length?`${dayMap({id:D.id},planMap(D))}<ol class="sch hsch">${I.map((x,i)=>{const o=dopen===x.i,q=x.lat!=null?++n:0;return `<li class="it${o?' open':''}"><span class="itn" style="background:${KIND[x.c][2]}">${q||'·'}</span><div class="itb"><b class="itx">${E(x.n)}</b><p class="m">${[KIND[x.c][1],x.mi?`${x.mi} ${x.mi===1?'mile':'miles'}`:'',x.lat==null?'no pin yet':''].filter(Boolean).join(', ')}</p>${x.note&&!o?`<p class="tx">${E(x.note)}</p>`:''}</div><p class="itc"><button class="b sm" data-ix="${x.i}:u" aria-label="Move ${E(x.n)} earlier"${i?'':' disabled'}>↑</button><button class="b sm" data-ix="${x.i}:d" aria-label="Move ${E(x.n)} later"${i<I.length-1?'':' disabled'}>↓</button><button class="b sm" data-ix="${x.i}:o" aria-expanded="${o}">${o?'Done':'Edit'}</button></p>${o?itemForm(D,x):''}</li>`}).join('')}</ol>`:'<p class="m">No places yet. Add them by name, or pick from the ideas below.</p>'}
  <div class="spa"><input id="da-n" maxlength="80" autocomplete="off" placeholder="A trail, a restaurant, an overlook" aria-label="Where you went"><select id="da-c" aria-label="Kind">${kindOpts('poi')}</select><button class="b go" id="da-go">Add</button></div>
  ${lo.length?`<p class="m">Saved for ${E(s.n)}</p><p class="row">${lo.map(x=>`<button class="chip pl" data-ix="${x.i}:a"><i style="background:${KIND[x.c][2]}"></i>+ ${E(x.n)}</button>`).join('')}</p>`:''}
  <div class="adds"><h3>Places you might remember</h3><div id="dfinds">${findsHtml(D)}</div></div>
  <div class="night"><h3>Where you slept</h3>${B?B.home?'<p>Home</p>':`<p><b>${E(B.n)}</b></p><p class="row">${B.stay?`<button class="b sm" data-stay="${B.stay}">Reservation</button>`:`<button class="b sm" data-ix="${B.i}:x">Remove</button>`}</p>`:`<p class="m">Not filled in.</p><p class="row"><button class="b sm" data-ftab="stay" data-jump="1">Find the place</button></p>`}</div>
  ${ph}<p style="margin-top:12px"><button class="lk" id="dlog">Write a full log entry for this day instead</button></p>${foot}`;
}
// Shown on a trip's page while days are still empty
const histBar=t=>{if(!t.plan)return `<div class="cbox np"><div><h3>Fill in this trip</h3><p>Go through it stop by stop and day by day in the planner. No journal needed.</p></div><button class="b go" data-rebuild="${t.id}">Start</button></div>`;if(!isH(t.plan))return '';if(!t.plan.trips[0].stops.length)return `<div class="cbox np"><div><h3>Fill in this trip</h3><p>Start with where you went.</p></div><button class="b go" data-rebuild="${t.id}">Start</button></div>`;const G=histGaps(t.plan);return G.length?`<div class="cbox np"><div><h3>${pl(G.length,'day')} still empty</h3><p>Add places and a note for each one, or leave them.</p></div><button class="b go" data-rebuild="${t.id}" data-at="days">Fill them in</button></div>`:''};
