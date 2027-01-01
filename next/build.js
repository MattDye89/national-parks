// Filling in a trip you've already taken, all inside the Trip Log. Every day is its own: where you stopped, where you slept, what you remember.
// The day after starts where you slept. Press a stop to change it, drag it to move it, or add one between two others.
let bt='',bd='',bwhole=false,bIns=null,bmore=false;
try{[bt,bd]=JSON.parse(localStorage.getItem('parks27build')||'["",""]')}catch{}
const bSave=()=>{try{localStorage.setItem('parks27build',JSON.stringify([bt,bd]))}catch{}};
const dayDoc=(d,id=bt)=>entries().find(e=>e.date===d&&ofTrip(e,id)),filled=e=>!!e&&!!(e.title||e.text||e.out||e.places.length||e.parks.length||e.bed||e.photos.length);
const isoAdd=(d,n)=>iso(toD(d)+n);
// A day with no title is named after where it went
const autoTitle=e=>{const n=[...new Set([...e.places.filter(p=>p.c!=='food'&&p.c!=='shop'),...e.places].map(p=>p.n))].slice(0,2);if(!n.length)n.push(...e.parks.slice(0,2).map(k=>PARKS[k].n));if(!n.length&&e.bed)n.push(e.bed.n);return n.join(' and ')};

/* ---------- bringing older past trips over ---------- */
// Earlier versions kept a past trip as a plan. Its days become ordinary days in the Trip Log. Stops that were only a guess, or only planned, are offered on their day instead of added.
function settle(id){
  const p=P[id];if(!p||p.gone||!isH(p))return;const [a,b]=planSpan(p),real=hist(p),out=[],was={},have=new Map(entries().filter(e=>ofTrip(e,id)).map(e=>[e.date,e]));let end=b;
  if(p.trips[0].stops.length)for(const D of planDays(p)){const date=iso(D.d),I=dayItems(D).filter(x=>!bed(x)),n=dnote(D),B=bedOf(D,p),at=D.kind==='stop'?D.r.s:null,park=at&&PARKS[at.id]?at.id:'',e=have.get(date),bd0=B&&!B.home?{n:B.n,c:KIND[B.c]?B.c:'hotel',lat:B.lat??null,lon:B.lon??null}:null,pl0=I.map(x=>({n:x.n,c:x.c,lat:x.lat??null,lon:x.lon??null})),town=at&&!park?[{n:at.n,c:at.c||'town',lat:at.lat,lon:at.lon}]:[];
    if(real&&D.d<=tday()&&!e&&(I.length||n.t||n.n)){const nid='e'+uid()+uid();end=Math.max(end,D.d);out.push(['log',nid,{id:nid,date,title:n.t||'',text:[n.n,...I.filter(x=>x.note).map(x=>x.n+': '+x.note)].filter(Boolean).join('\n'),parks:park?[park]:[],place:'',places:[...town,...pl0],bed:bd0,lat:null,lon:null,trip:id,by:who(),photos:[]}]);
      for(const x of I)if(x.c==='hike'&&!Object.values(HUB.hikes).some(h=>h.date===date&&flat(h.n)===flat(x.n))){const h='h'+uid()+uid();out.push(['hikes',h,{id:h,n:x.n,park,date,trip:id,mi:x.mi||0,rate:0,url:/alltrails\.com/.test(x.url||'')?x.url:'',note:x.note||'',by:who()}])}continue}
    if(real&&e&&!e.bed&&bd0)out.push(['log',e.id,{...e,bed:bd0}]);
    const h=[...(park?[{k:park}]:town),...pl0,...(bd0&&!(real&&e)?[{...bd0,bed:1}]:[])];if(h.length)was[date]=h.slice(0,14)}
  const kept={};if(p.kit)kept.kit=p.kit;if(Object.keys(p.books||{}).length)kept.books=p.books;
  out.push(['past',id,{id,name:p.name,start:iso(a),end:iso(end),parks:planParks(p),url:p.url||'',note:p.note||'',mi:p.mi||0,...kept,...(Object.keys(was).length?{was}:{})}]);
  hubMany(out);if(PRE.some(q=>q.id===id)||p.par)P[id]={...cl(p),gone:true,at:Date.now()};else delete P[id];if(cur===id){cur=first();sel=null}save(id);
}
// Opens a trip here, on a day you name, or the first one with nothing in it
function openBuild(id,d){
  settle(id);const t=tripOf(id);if(!t)return;bt=id;bIns=null;const A=bDays(t);bd=d&&A.includes(d)?d:A.find(x=>!filled(dayDoc(x)))||A[0];bwhole=false;bSave();if(view==='build'){render();scrollTo(0,0)}else go('build');
}
const bDays=t=>{const o=[];for(let d=t.a;d<=Math.max(t.a,t.b)&&o.length<200;d++)o.push(iso(d));return o};

/* ---------- saving as you go ---------- */
// Changes one thing about a day and saves it. A day that ends up empty goes away again.
function putDay(patch,{date=bd,quiet=false}={}){
  const e=dayDoc(date),v={...(e||{id:'e'+uid()+uid(),date,title:'',text:'',parks:[],place:'',places:[],lat:null,lon:null,trip:bt,by:who(),photos:[]}),...patch};
  if(!filled(v)){if(e)quiet?0:hubSet('log',e.id,null);return}
  if(!quiet){hubSet('log',v.id,v);return v.id}
  // While you type, save without redrawing the page under your fingers
  v.at=Date.now();HUB.log[v.id]=tidyHub('log',v.id,v);hdirty.add('log/'+v.id);keepDoc('log/'+v.id);clearTimeout(hubSet.t);if(live)hubSet.t=setTimeout(hubPush,900);return v.id;
}
const bedKind=o=>/^(camp|hotel|town)$/.test(o.c)?o.c:/camp|\brv\b|koa/i.test(o.n)?'camp':'hotel';
const parkAt=p=>p.lat!=null?unitAt(p.lat,p.lon)?.park||'':'';
function bAdd(o){
  const e=dayDoc(bd),L=e?.places||[],k=parkAt(o);if(L.some(p=>p.n===o.n)){toast(o.n+' is already on this day.');return}
  const at=bIns===null?endAt(e):Math.min(bIns,L.length),back=bBack();putDay({places:[...L.slice(0,at),o,...L.slice(at)],...(k&&!e?.parks.includes(k)?{parks:[...(e?.parks||[]),k]}:{})});if(bIns!==null){bIns=at+1;render()}
  toast(o.n+' added.',back);if(!TOUCH.matches)$('b-n')?.focus({preventScroll:true});
}
// Puts a day's stops and night back the way they were, without touching what you've written since
function bBack(date=bd){const t=bt,e=dayDoc(date),w={places:cl(e?.places||[]),parks:[...(e?.parks||[])],bed:e?.bed?cl(e.bed):null};return ()=>{if(bt===t)putDay(w,{date})}}
// Marks a stop as where you slept, adding it to the day if it isn't there yet
const bedPatch=(e,o)=>{const b={...o,c:bedKind(o)};return {bed:b,places:withBed(e?.places||[],b)}};
function bBed(o,date=bd){const k=parkAt(o),e=dayDoc(date);putDay({...bedPatch(e,o),...(k&&!e?.parks.includes(k)?{parks:[...(e?.parks||[]),k]}:{})},{date})}
// Where to look first: the last stop that day, where you woke up, or anything else known about the trip
function bNear(){
  const e=dayDoc(bd),y=dayDoc(isoAdd(bd,-1)),pin=p=>p&&p.lat!=null&&p,t=tripOf(bt),near=entries().filter(x=>ofTrip(x,bt)).sort((a,b)=>Math.abs(toD(a.date)-toD(bd))-Math.abs(toD(b.date)-toD(bd))).flatMap(x=>[...x.places,x.bed]).find(pin);
  return pin(e?.places.filter(pin).at(-1))||PARKS[e?.parks[0]]||pin(y?.bed)||near||PARKS[t?.parks[0]]||PTS.home;
}
const bPins=()=>{const e=dayDoc(bd),y=dayDoc(isoAdd(bd,-1));return [y?.bed,...(e?.places||[]),e?.bed].filter(p=>p&&p.lat!=null)};
FINDIN['b-n']={near:bNear,day:bPins,kind:()=>'',put:o=>bAdd(o),park:k=>{const e=dayDoc(bd);if(e?.parks.includes(k))toast(PARKS[k].n+' is already on this day.');else putDay({parks:[...(e?.parks||[]),k]})}};
// Opens the keyboard only for a box you asked for by pressing its button
const focus1=id=>{focus0.ok=true;$(id)?.focus({preventScroll:true});focus0.ok=false;$(id)?.scrollIntoView({block:'nearest'})};
SORT.build=o=>{const e=dayDoc(bd),back=bBack();if(!e)return;bIns=null;putDay({places:o.map(i=>e.places[i]).filter(Boolean)});toast('Order saved.',back)};

/* ---------- miles, order and ideas ---------- */
const bDraw=()=>{const e=dayDoc(bd),y=dayDoc(isoAdd(bd,-1));return tripDays(tripLog(bt))[e?.id]||tripDays([{id:'b',places:[],parks:[],bed:y?.bed}]).b};
const legHr=h=>{const m=Math.max(5,Math.round(h*12)*5);return m<60?m+' min':`${Math.floor(m/60)} hr${m%60?` ${m%60} min`:''}`};
// The drive to each stop, from the day's roads. Nothing is shown until the road is known.
function bLegs(){
  const el=$('b-tot');if(!el)return;const d=bDraw(),k=(a,b)=>rkey([a,b]),M=new Map();for(const r of d.runs){const R=roadOf(r),G=GR[rkey(r)]?.l||RT[rkey(r)]?.l;if(!R)continue;r.slice(1).forEach((p,i)=>{const g=G?.[i]||(r.length===2?[R.m,null]:null);if(g)M.set(k(r[i],p),g)})}
  const m=dayMi(d);el.textContent=m>=.5?`About ${N(plain0(m))} miles`:'';let prev=d.runs[0]?.[0]&&d.S[0]&&d.runs[0][0]!==d.S[0]?d.runs[0][0]:null;for(const s of d.S){const g=prev&&M.get(k(prev,s)),t=g&&g[0]>=.1?`${N(plain0(g[0]))} miles${g[1]!=null?', '+legHr(g[1]):''}${prev.pk?' from '+prev.n:''}`:'',x=document.querySelector(`[data-leg="${s.no}"]`);if(x)x.textContent=t;prev=s}
}
// The order of a day's stops that drives least, from where you woke up to where you slept
function bShort(P,a,b){
  if(P.length<3||P.some(p=>p.lat==null))return null;const len=L=>[a,...L,b].filter(p=>p&&p.lat!=null).reduce((n,p,i,A)=>i?n+crow(A[i-1],p):0,0);let o=[...P],L=len(o),go=true;const L0=L;
  while(go){go=false;for(let i=0;i<o.length;i++)for(let j=i+1;j<o.length;j++)for(const c of [[...o.slice(0,i),...o.slice(i,j+1).reverse(),...o.slice(j+1)],[...o.slice(0,i),...o.slice(i+1,j+1),o[i],...o.slice(j+1)],[...o.slice(0,i),o[j],...o.slice(i,j),...o.slice(j+1)]]){const l=len(c);if(l<L-.2){o=c;L=l;go=true}}}
  const save=(L0-L)*1.25;return save>4&&save>L0*.12?{o,save}:null;
}
/* ---------- the page ---------- */
const cityLine=p=>{const k=KIND[p.c][1];return p.lat==null?k+', not on the map yet':p.ap?k+', about here. Press to set the exact spot':[k,townOf(p)].filter(Boolean).join(', ')};
function buildView(){
  const el=$('v-build'),t=tripOf(bt);if(!t||t.plan&&!isH(t.plan)){el.innerHTML='<p>Choose a trip in your <a href="#trips">Trip Log</a>.</p>';return}if(t.plan){const id=bt;setTimeout(()=>openBuild(id,bd));return}
  const A=bDays(t);if(!A.includes(bd))bd=A.find(d=>!filled(dayDoc(d)))||A[0];const i=A.indexOf(bd),e=dayDoc(bd),y=i?dayDoc(A[i-1]):null,done=A.filter(d=>filled(dayDoc(d))).length,last=i===A.length-1,wx=$('b-days')?.scrollLeft||0,P0=e?.places||[],R=HUB.past[bt];
  const pics=allPics().filter(x=>x.e.date===bd&&(!x.e.trip||x.e.trip===bt||ofTrip(x.e,bt)));
  const ibox=(j,end)=>`<div class="badd"><div class="spa two"><input id="b-n" maxlength="80" autocomplete="off" placeholder="${end?P0.length?'Add a stop':'Add your first stop':'Add a stop here'}" aria-label="Add a stop"><button class="b" id="b-go">Search</button></div>${end?'':'<button class="lk" data-bins="x">Done</button>'}</div>`;if(bIns!==null&&bIns>=P0.length)bIns=null;const short=bShort(P0,y?.bed,e?.bed),lost=P0.filter(p=>p.lat===null).length,tk=dayTreks(bd),B=Object.values(HUB.stays).filter(s=>s.trip===bt).sort((a,b)=>a.start.localeCompare(b.start));
  const gold=goldDayRows(e,A),goldAt=j=>gold.filter(g=>g.j===j).map(g=>`<li class="gli">${g.h}</li>`).join('');
  const row=(p,j)=>{const on=isBed(e,p);return `<li class="bst${on?' zz':''}" data-si="${j}" data-sn="${E(p.n)}"><div class="bleg"><span data-leg="${P0.slice(0,j+1).filter(q=>q.lat!==null).length}${p.lat===null?'x':''}"></span>${bIns===j?'':`<button class="bpl" type="button" data-bins="${j}" aria-label="Add a stop before ${E(p.n)}" title="Add a stop here">+</button>`}</div>${bIns===j?ibox(j,false):''}<div class="bsr">${P0.length>1?`<button class="grip" type="button" aria-label="Move ${E(p.n)}. Drag it, or use the arrow keys."></button>`:'<span></span>'}<span class="itn" style="background:${KIND[p.c][2]}">${j+1}</span><button class="bnm" type="button" data-bfix="${j}" title="Press to change it"><b>${E(p.n)}</b><small>${E(cityLine(p))}</small></button><button class="bmn" type="button" data-bzz="${j}" aria-pressed="${on}" aria-label="Slept at ${E(p.n)}" title="Slept here">☾</button><button class="bx unx" data-brm="${j}" aria-label="Remove ${E(p.n)}">×</button></div></li>`};
  el.innerHTML=`<p class="m"><a href="#trips">Trip Log</a> / <button class="lk" data-trip="${E(bt)}">${E(t.name)}</button></p><div class="phead"><div><h2>${E(t.name)}</h2><p>${dates(t.a,t.b)}. <span class="m">${done} of ${pl(A.length,'day')} filled in</span></p></div><p class="row"><button class="b" type="button" data-trt="${E(bt)}|${bd}">Fill in from your location</button><button class="b" data-past="${E(bt)}">Name and dates</button><button class="b" data-trip="${E(bt)}">See the trip</button></p></div>
  <div id="b-days" role="group" aria-label="Days">${A.map((d,n)=>{const x=dayDoc(d),f=filled(x);return `<button class="dd${d===bd?' on':''}" data-bday="${d}"${d===bd?' aria-current="true"':''}><b>Day ${n+1}${(K=>K.length?` <span class="gst" role="img" aria-label="Reached ${E(listAnd(K.map(k=>PARKS[k].n)))}" title="${E(listAnd(K.map(k=>PARKS[k].n)))}">★</span>`:'')((x?.parks||[]).filter(k=>PARKS[k]&&goldDay(k,A)===d))}</b><span>${dow(toD(d))} ${md(toD(d))}</span><span class="bdt">${E(f?x.title||autoTitle(x)||'Written':'Nothing yet')}</span>${f?'<i class="ok" title="Filled in" aria-label="Filled in"></i>':''}</button>`}).join('')}</div>
  <div class="bwh">${bwhole?`<h3>Notes for the whole trip</h3><p class="m">Start each day with its date or "Day 1", then write whatever you remember. Each part goes to its own day.</p><textarea id="b-all" rows="10" maxlength="200000" placeholder="Day 1: Flew into Los Angeles, picked up the car and drove to Lone Pine for the night.&#10;&#10;Day 2: Sunrise at the Alabama Hills, then into Death Valley."></textarea><p class="err" id="b-allm" role="status"></p><p class="row"><button class="b go" id="b-allgo">Put these on their days</button><button class="b" id="b-allx">Cancel</button></p>`:`<button class="lk" id="b-allo">Have notes for the whole trip? Paste them all at once</button>`}</div>
  <div class="bday"><div class="dh"><div><p class="ld">Day ${i+1} of ${A.length}, ${E(longDate(toD(bd)))}</p><input id="b-t" class="ie big" data-bf="title" maxlength="120" value="${E(e?.title||'')}" placeholder="${E(e&&autoTitle(e)||'Name this day')}" aria-label="Name for this day"></div><p class="row">${i?`<button class="b sm" data-bday="${A[i-1]}">Previous</button>`:''}${last?'':`<button class="b sm" data-bday="${A[i+1]}">Next</button>`}</p></div>
  <div class="bgo"><div><textarea id="b-x" data-bf="text" rows="5" maxlength="200000" aria-label="What you remember" placeholder="What do you remember? Where you went, what you ate, where you slept.">${E(e?.text||'')}</textarea>
  <p class="row bfi"><button class="b go" id="b-read">${P0.length?'Find stops in this':'Turn this into stops'}</button><span class="m" id="b-rm" role="status"></span></p>
  <div class="brt">${y?.bed?`<p class="bend"><i aria-hidden="true">☾</i><span>Woke up in <button class="lk" data-bnight="${A[i-1]}"><b>${E(y.bed.n)}</b></button></span><span class="m" id="b-tot"></span></p>`:'<p class="m bt0" id="b-tot"></p>'}
  ${P0.length||gold.length?`<ol class="bstl" data-sort="build">${goldAt(-1)}${P0.map((p,j)=>goldAt(j)+row(p,j)).join('')}</ol>`:''}
  ${bIns===null?ibox(P0.length,true):''}
  ${!e?.bed&&!last&&(P0.length||y?.bed)?`<p class="m bhz">${P0.length?'Press ☾ on the stop where you slept.':''}${y?.bed&&!P0.some(p=>flat(p.n)===flat(y.bed.n))?` <button class="lk" data-bsame="1">${P0.length?'Or slept':'Slept'} at ${E(y.bed.n)} again</button>`:''}</p>`:''}${lost&&!HOSTED?`<p class="bhz"><button class="lk" data-blost="1">Find ${lost===1?'the missing spot':`the ${lost} missing spots`} on the map</button></p>`:''}</div></div>
  ${bPins().length?'<div id="b-map"></div>':''}</div>
  <details class="bmr" id="b-mr"${bmore?' open':''}><summary>More for this day${(x=>x?`<span class="m">${x}</span>`:'')([tk.length&&pl(tk.length,'hike'),pics.length&&pl(pics.length,'photo'),e?.out&&'an outline'].filter(Boolean).join(', '))}</summary>
  ${e?.out?`<label class="dnl">Outline<textarea id="b-o" data-bf="out" rows="4" maxlength="3000">${E(e.out)}</textarea></label>`:''}
  ${tk.length?`<div class="trks">${tk.map(h=>trekRow(h)).join('')}</div>`:''}${pics.length?`<div class="phs">${pics.slice(0,24).map(x=>thumb(x.e,x.i)).join('')}</div>`:''}
  <p class="row"><button class="b sm" data-bhk="1">Add a hike</button><button class="b sm" data-bres="1">Add a reservation</button>${short?`<button class="b sm" data-bshort="1">Shortest order, about ${N(Math.round(short.save))} fewer miles</button>`:''}${R?.kit||R?.books?`<button class="b sm" data-bk="${E(bt)}">Budget, packing and notes</button>`:''}</p>${B.map(stayRow).join('')}</details>
  <p class="row hfoot">${last?`<button class="b go" data-trip="${E(bt)}">Finish and see the trip</button>`:`<button class="b go" data-bday="${A[i+1]}">Next: day ${i+2}</button>`}</p></div>`;
  $('b-mr').ontoggle=e=>{bmore=e.target.open};
  $('b-days').scrollLeft=wx;if(buildView.at!==bd){buildView.at=bd;const l=$('b-days'),b=l.querySelector('.on');l.scrollLeft=b.offsetLeft-l.clientWidth/2+b.offsetWidth/2}
  if($('b-map')){const d=bDraw();if(d.S.length){dayMap.D={b0:d};$('b-map').innerHTML='<div class="dm" data-dm="b0" role="group" aria-label="Map of this day"></div>';dayMaps(dayMap.D)}}bLegs();hydrate();
}

/* ---------- from your words ---------- */
async function bRead(){
  const x=$('b-x').value.trim();if(!x){$('b-rm').textContent='Write a few words first.';$('b-x').focus();return}
  const id=putDay({text:x.normalize('NFC')});delete $('b-x')?.dataset.was;await readEntryNow(id,'build');
}
// Notes for a whole trip, cut at each date or "Day 2" and put on their days. With no such marks, Gemini looks for where each day starts.
async function bWhole(){
  const text=$('b-all').value.trim().normalize('NFC'),m=$('b-allm'),t=tripOf(bt);if(!text){m.textContent='Paste your notes first.';return}
  const A=bDays(t);let S=dayCuts(text,A[0],bt);
  if(S.length<2&&aiOn()&&navigator.onLine){m.textContent='Working out where each day starts';$('b-allgo').disabled=true;try{S=(await readAI(text,A[0],dayKnown(bt,A[0]),'build')).starts}catch{}if(!$('b-all'))return;$('b-allgo').disabled=false}
  S=S.filter((s,i,a)=>A.includes(s.date)&&a.findIndex(o=>o.date===s.date)===i).sort((a,b)=>a.pos-b.pos);if(!S.length||S.length<2&&A.length>1){m.textContent='The days couldn\'t be told apart. Start each one with its date, or with "Day 1", "Day 2" and so on.';return}
  hubMany(S.map((s,i)=>{const part=text.slice(i?s.pos:0,S[i+1]?.pos).trim(),e=dayDoc(s.date),id=e?.id||'e'+uid()+uid();return ['log',id,{...(e||{id,date:s.date,title:'',parks:[],place:'',places:[],lat:null,lon:null,trip:bt,by:who(),photos:[]}),text:[e?.text,part].filter(Boolean).join('\n\n'),todo:1}]}));
  bwhole=false;bd=S[0].date;render();toast(`Your notes are on ${pl(S.length,'day')}. Open each one and press Turn this into stops.`);
}
function bClick(D){
  if(D.tedit){openBuild(D.tedit);return true}if(D.rebuild){openBuild(D.rebuild);return true}
  if(D.entry?.startsWith('v-')||D.trek?.startsWith('v-')){openVirt(D.entry||D.trek);return true}if(view!=='build')return false;
  if(D.bins){bIns=D.bins==='x'?null:+D.bins;sgShut();render();focus1('b-n');return true}
  if(D.bday){bIns=null;const el=document.activeElement;if(el?.dataset?.bf)bField(el);bd=D.bday;bSave();render();document.querySelector('.bday')?.scrollIntoView({block:'nearest'});return true}
  const e=dayDoc(bd);
  if(D.brm!==undefined){const x=e.places[+D.brm],back=bBack();bIns=null;putDay({places:e.places.filter((_,i)=>i!==+D.brm),...(isBed(e,x)?{bed:null}:{})});toast(x.n+' removed.',back);return true}
  if(D.bfix!==undefined){fixOpen(e.id,+D.bfix);return true}
  if(D.bzz!==undefined){const p=e.places[+D.bzz],on=isBed(e,p),back=bBack(),{q,ap,...o}=p;putDay({bed:on?null:{...o,c:bedKind(o)}});toast(on?`${p.n} is no longer where you slept.`:`You slept at ${p.n}.`,back);return true}
  if(D.blost){const d=bd,x=document.querySelector('[data-blost]');x.disabled=true;x.textContent='Looking';pinMissing(e).then(P=>{const n=P.filter((p,i)=>p.lat!==null&&e.places[i].lat===null).length;if(n)putDay({places:P},{date:d});else if(view==='build')render();toast(n?`Found ${pl(n,'spot')}.`:'Not found. Press a stop to search for it yourself.')}).catch(()=>{if(view==='build')render();toast('The map search isn\'t answering. Try again in a minute.')});return true}
  if(D.bshort){const s=bShort(e.places,dayDoc(isoAdd(bd,-1))?.bed,e.bed),back=bBack();if(s){bIns=null;putDay({places:s.o});toast('Put in the shortest order.',back)}return true}
  if(D.bnight){const dt=D.bnight,b=dayDoc(dt)?.bed,back=bBack(dt);pickNew(b?.n||'',{p:b,title:b?'Change where you woke up':'Where you woke up',near:b?.lat!=null?b:bNear(),day:bPins(),kind:'hotel',put:o=>{bBed(o,dt);toast(`${o.n} is where you woke up.`,back)}});return true}
  if(D.bpk){putDay({parks:e.parks.filter(k=>k!==D.bpk)});return true}
  if(D.bsame){bBed(dayDoc(isoAdd(bd,-1)).bed);return true}
  if(D.bhk){openTrek(null,{trip:bt,date:bd,park:e?.parks[0]||''});return true}if(D.bres){openStay(null,{trip:bt,start:bd,end:''});return true}return false;
}
const bField=el=>{const k=el.dataset.bf,v=k==='title'?el.value.trim():el.value;const e=dayDoc(bd);if((e?.[k]||'')!==v)putDay({[k]:v},{quiet:true})};
let bT;document.addEventListener('input',e=>{const x=e.target;if(!x.dataset?.bf||view!=='build')return;const d=bd;clearTimeout(bT);bT=setTimeout(()=>{if(bd===d&&x.isConnected)bField(x)},700)});
function bChange(x){if(!x.dataset?.bf)return false;clearTimeout(bT);if(view==='build'){const e=dayDoc(bd),k=x.dataset.bf,el=$(x.id);if((e?.[k]||'')!==x.value)putDay({[k]:x.value},{quiet:true});if(k==='title'||!e)setTimeout(()=>{if(view==='build'&&!typed0(document.activeElement))render()},60)}return true}
const BACT={'b-go':()=>sgGo('b-n'),'b-read':()=>bRead(),'b-allo':()=>{bwhole=true;render()},'b-allx':()=>{bwhole=false;render()},'b-allgo':()=>bWhole()};
