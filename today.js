// Home during a trip: the day you're on, with what you need in your hand. It also shows the first day on the evening before you leave.
const stayAddr=s=>s?.pa?`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.pa)}`:'';
function todayDay(){
  const nx=nextUp(),d=tday();if(!nx||nx.c.start-d>1)return null;const c0=cur;cur=nx.p.id;const A=planDays(nx.p),D=A.find(x=>x.d===Math.max(d,A[0]?.d));cur=c0;return D?{p:nx.p,A,D,soon:D.d>d}:null;
}
const confBit=c=>c?`<button class="cpy" data-copy="${E(c)}" title="Copy">${E(c)}</button>`:'';
function todayBox(T){
  const {p,A,D,soon}=T,c0=cur;cur=p.id;const s=D.r.s,k=PARKS[s.id]&&D.kind==='stop'?s.id:'',L=k&&daylight(k,D.d),B=bedOf(D,p),date=iso(D.d),st=B?.home?null:HUB.stays[B?.stay]||tripStays(p).find(x=>(x.kind==='Lodging'||x.kind==='Campsite')&&x.start<=date&&(x.end||x.start)>=date&&(x.end!==date||x.end===x.start)&&(!B||flat(x.name)===flat(B.n)))||null,e=entries().find(e=>e.date===date&&ofTrip(e,p.id)),nt=dnote(D),I=dayItems(D).filter(x=>!bed(x)),W=k?parkAlerts(k).filter(a=>rank(a.c)<2).slice(0,3):[];
  const on=tripStays(p).filter(x=>x.id!==st?.id&&(x.start===date||x.end===date&&x.end!==x.start)).sort((a,b)=>(a.t1||'99').localeCompare(b.t1||'99')),tix=permits(D.r,p).filter(x=>x.ok&&(x.b.ref||x.b.done)),nxt=D.next,dir=dirs(planMap(D)),NB=nxt&&bedOf(nxt,p);
  const h=`<section class="tdy" aria-labelledby="tdh"><div class="phead"><div><p class="ld">${soon?'Tomorrow, d':'D'}ay ${D.n} of ${A.length}, ${E(longDate(D.d))}</p><h2 id="tdh">${E(dayName(D))}</h2><p>${E(p.name)}</p>${L?`<p class="m">Sunrise ${L.up.s}, sunset ${L.down.s}</p>`:''}<p class="m" data-wx="${D.id}"></p></div></div>
  <p class="row tda">${soon?'':e?`<button class="b go" data-entry="${e.id}">Add to today's entry</button>`:`<button class="b go" data-tdlog="${p.id}|${D.id}">Write about today</button>`}${dir?`<a class="b" href="${E(dir)}" target="_blank" rel="noopener">Directions</a>`:''}${HOSTED?'':`<button class="b" data-topo="${p.id}" data-tstop="${s.k}">Map</button>`}<button class="b" data-today="${D.id}">${soon?'Open the day':'Change today'}</button></p>
  ${W.length?`<ul class="al">${W.map(a=>alertRow(a)).join('')}</ul>`:''}
  ${on.length||tix.length?`<h3>${soon?'Booked for this day':'Booked for today'}</h3><ul class="tdb">${on.map(x=>{const back=x.end===date&&x.start!==date,t=back?x.t2:x.t1,l=SLAB[x.kind];return `<li><b>${t?tm(t)+' ':''}${E(x.name)}</b><span>${E([l?.[back?2:1]&&x.kind!=='Permit or tour'?l[back?2:1]:x.kind,back?x.pb:x.pa].filter(Boolean).join(', '))}</span>${x.conf?`<span>Confirmation ${confBit(x.conf)}</span>`:''}<button class="b sm" data-stay="${x.id}">Open</button></li>`}).join('')}${tix.map(x=>`<li><b>${E(x.p.n)}</b><span>${E(s.n)}</span>${x.b.ref?`<span>Confirmation ${confBit(x.b.ref)}</span>`:''}</li>`).join('')}</ul>`:''}
  <h3>${soon?'The plan':'Today\'s plan'}</h3>${I.length||D.kind!=='stop'||D.w===0?`<ol class="sch">${schedHtml(D,false)}</ol>`:`<p class="m">Nothing planned. <button class="lk" data-today="${D.id}">Pick something</button></p>`}${nt.n?`<p class="tx">${E(nt.n)}</p>`:''}
  <h3>Tonight</h3>${B?B.home?'<p>Home</p>':`<div class="tdn"><p><b>${E(B.n)}</b>${st?.t1?`, check in from ${tm(st.t1)}`:''}</p>${st?.conf||B.conf?`<p>Confirmation ${confBit(st?.conf||B.conf)}</p>`:''}${st?.pa?`<p><a href="${E(stayAddr(st))}" target="_blank" rel="noopener">${E(st.pa)}</a></p>`:B.lat!=null?`<p><a href="${E(mapLink(B))}" target="_blank" rel="noopener">Directions</a></p>`:''}${st?.note?`<p class="tx">${E(st.note)}</p>`:''}</div>`:`<p class="hot">Nowhere to stay yet. <button class="lk" data-today="${D.id}">Find a place</button></p>`}
  ${nxt?`<p class="m tdx"><b>Next:</b> <button class="lk" data-today="${nxt.id}">${E(dayName(nxt))}</button>${NB&&!NB.home&&NB.n!==B?.n?`, staying at ${E(NB.n)}`:''}</p>`:''}
  ${PKS[p.id]&&PKS[p.id].sig===packSig(p)?'':packBox(p)}</section>`;
  cur=c0;return h;
}
function todayClick(D){
  if(D.copy!==undefined){navigator.clipboard?.writeText(D.copy).then(()=>toast('Copied '+D.copy),()=>toast(D.copy));return true}
  if(D.tdlog){const [id,d]=D.tdlog.split('|');cur=id;dk=d;GACT.dlog();return true}
  if(D.tedit){editTrip(D.tedit);return true}
  if(D.te){const [a,id]=D.te.split('|');$('ted').close();if(a==='name')openPast(HUB.past[id]||planPast(id));else if(a==='stops')rebuild(id);else if(a==='days')rebuild(id,'days');else{if(HUB.past[id])asPlan(id);cur=id;bookings.set=true;go('bookings')}return true}
  if(D.gopen){const o=D.gopen==='1';document.querySelectorAll('#v-guide .gday').forEach(x=>x.open=o);return true}return false;
}
// Everything you can change about a trip you've taken, in one place
function editTrip(id){
  const t=tripOf(id);if(!t)return;const n=t.plan&&isH(t.plan)?histGaps(t.plan).length:0,S=tripStays(t.plan||{id,trips:[{stops:[]}]}).length;$('ted2').textContent='Edit '+t.name;
  $('ted-l').innerHTML=[['name','Name, dates and notes',`${dates(t.a,t.b)}`],['stops','Where you went',t.parks.length?pl(t.parks.length,'national park')+', and the days at each':'Parks, towns and the days at each'],['days','What you did each day',n?`${pl(n,'day')} still empty`:'Places and a note for each day'],['book','Bookings and spending',S?pl(S,'reservation'):'Reservations, budget and notes']].map(([a,b,c])=>`<button class="tedb" data-te="${a}|${E(id)}"><b>${b}</b><span>${E(c)}</span></button>`).join('');$('ted').showModal();
}
