// Filling in a trip you've already taken, all inside the Trip Log. Every day is its own: where you stopped, where you slept, what you remember.
// The day after starts where you slept. Nothing here plans a route, counts miles or needs the Trip Planner.
let bt='',bd='',bwhole=false,bhow='stops';   // bhow: on a phone, which of the two ways to fill in a day is showing
try{[bt,bd]=JSON.parse(localStorage.getItem('parks27build')||'["",""]')}catch{}
const bSave=()=>{try{localStorage.setItem('parks27build',JSON.stringify([bt,bd]))}catch{}};
const dayDoc=(d,id=bt)=>entries().find(e=>e.date===d&&ofTrip(e,id)),filled=e=>!!e&&!!(e.title||e.text||e.out||e.places.length||e.parks.length||e.bed||e.photos.length);
const isoAdd=(d,n)=>iso(toD(d)+n);
// A day with no title is named after where it went
const autoTitle=e=>{const n=[...new Set([...e.places.filter(p=>p.c!=='food'&&p.c!=='shop'),...e.places].map(p=>p.n))].slice(0,2);if(!n.length)n.push(...e.parks.slice(0,2).map(k=>PARKS[k].n));if(!n.length&&e.bed)n.push(e.bed.n);return n.join(' and ')};

/* ---------- bringing older past trips over ---------- */
// Earlier versions kept a past trip as a plan. Its days become ordinary Trip Log days. Stops that were only a guess, or only planned, are offered on their day instead of added.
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
  settle(id);const t=tripOf(id);if(!t)return;bt=id;const A=bDays(t);bd=d&&A.includes(d)?d:A.find(x=>!filled(dayDoc(x)))||A[0];bwhole=false;bSave();if(view==='build'){render();scrollTo(0,0)}else go('build');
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
const parkAt=p=>p.lat!=null?unitAt(p.lat,p.lon)?.park||'':'';
function bAdd(o){
  const e=dayDoc(bd),L=e?.places||[],k=parkAt(o);if(L.some(p=>p.n===o.n)){toast(o.n+' is already on this day.');return}
  putDay({places:[...L,o],...(k&&!e?.parks.includes(k)?{parks:[...(e?.parks||[]),k]}:{})});
}
function bBed(o,date=bd){const k=parkAt(o),e=dayDoc(date);putDay({bed:{...o,c:/^(camp|hotel|town)$/.test(o.c)?o.c:/camp|\brv\b|koa/i.test(o.n)?'camp':'hotel'},...(k&&!e?.parks.includes(k)?{parks:[...(e?.parks||[]),k]}:{})},{date})}
// Where to look first: the last stop that day, where you woke up, or anything else known about the trip
function bNear(){
  const e=dayDoc(bd),y=dayDoc(isoAdd(bd,-1)),pin=p=>p&&p.lat!=null&&p,t=tripOf(bt),near=entries().filter(x=>ofTrip(x,bt)).sort((a,b)=>Math.abs(toD(a.date)-toD(bd))-Math.abs(toD(b.date)-toD(bd))).flatMap(x=>[...x.places,x.bed]).find(pin);
  return pin(e?.places.filter(pin).at(-1))||PARKS[e?.parks[0]]||pin(y?.bed)||near||PARKS[t?.parks[0]]||PTS.home;
}
const bPins=()=>{const e=dayDoc(bd),y=dayDoc(isoAdd(bd,-1));return [y?.bed,...(e?.places||[]),e?.bed].filter(p=>p&&p.lat!=null)};
FINDIN['b-n']={near:bNear,day:bPins,kind:()=>'',put:o=>bAdd(o),park:k=>{const e=dayDoc(bd);if(e?.parks.includes(k))toast(PARKS[k].n+' is already on this day.');else putDay({parks:[...(e?.parks||[]),k]})}};
FINDIN['b-b']={near:bNear,day:bPins,kind:()=>'',put:o=>bBed(o)};
SORT.build=o=>{const e=dayDoc(bd);if(e)putDay({places:o.map(i=>e.places[i]).filter(Boolean)})};

/* ---------- the page ---------- */
const cityLine=p=>{const k=KIND[p.c][1];return p.lat==null?k+', no location yet':[k,townOf(p)].filter(Boolean).join(', ')};
function buildView(){
  const el=$('v-build'),t=tripOf(bt);if(!t||t.plan&&!isH(t.plan)){el.innerHTML='<p>Choose a trip in your <a href="#trips">Trip Log</a>.</p>';return}if(t.plan){const id=bt;setTimeout(()=>openBuild(id,bd));return}
  const A=bDays(t);if(!A.includes(bd))bd=A.find(d=>!filled(dayDoc(d)))||A[0];const i=A.indexOf(bd),e=dayDoc(bd),y=i?dayDoc(A[i-1]):null,done=A.filter(d=>filled(dayDoc(d))).length,last=i===A.length-1,wx=$('b-days')?.scrollLeft||0,parks=e?.parks||[],P0=e?.places||[],R=HUB.past[bt];
  const have=new Set([...P0.map(p=>flat(p.n)),e?.bed?flat(e.bed.n):''].filter(Boolean)),seen=new Set(),S=[],add=(x,from)=>{const n=x.k?PARKS[x.k].n:x.n,f=(x.bed?'b':'')+flat(n);if(seen.has(f)||(x.k?parks.includes(x.k):x.bed?e?.bed:have.has(flat(n))))return;seen.add(f);S.push({...x,from})};
  const pics=allPics().filter(x=>x.e.date===bd&&(!x.e.trip||x.e.trip===bt||ofTrip(x.e,bt)));for(const x of [...pics].reverse())if(HUB.pics[x.e.id]){for(const k of x.e.parks)add({k},'photo');for(const p of x.e.places)add(p,'photo')}
  for(const x of R?.was?.[bd]||[])add(x,'was');if(!parks.length)for(const k of t.parks)add({k},'trip');bSug=S.slice(0,10);
  const row=(p,j)=>{const m=P0.length>1;return `<li class="bst" data-si="${j}" data-sn="${E(p.n)}">${m?`<button class="grip" type="button" aria-label="Move ${E(p.n)}. Drag it, or use the arrow keys."></button>`:'<span></span>'}<span class="itn" style="background:${KIND[p.c][2]}">${j+1}</span><div><b>${E(p.n)}</b><p class="m">${E(cityLine(p))}</p></div><span class="bsa"><button class="lk" data-bfix="${j}">${p.lat==null?'Set location':'Fix'}</button><button class="bx unx" data-brm="${j}" aria-label="Remove ${E(p.n)}">×</button></span></li>`};
  el.innerHTML=`<p class="m"><a href="#trips">Trip Log</a> / <button class="lk" data-trip="${E(bt)}">${E(t.name)}</button></p><div class="phead"><div><h2>Fill in ${E(t.name)}</h2><p>${dates(t.a,t.b)}. <span class="m">${done} of ${pl(A.length,'day')} filled in</span></p></div><p class="row"><button class="b" data-past="${E(bt)}">Name and dates</button><button class="b" data-trip="${E(bt)}">See the trip</button></p></div>
  <div id="b-days" role="group" aria-label="Days">${A.map((d,n)=>{const x=dayDoc(d),f=filled(x);return `<button class="dd${d===bd?' on':''}" data-bday="${d}"${d===bd?' aria-current="true"':''}><b>Day ${n+1}</b><span>${dow(toD(d))} ${md(toD(d))}</span><span class="bdt">${E(f?x.title||autoTitle(x)||'Written':'Nothing yet')}</span>${f?'<i class="ok" title="Filled in" aria-label="Filled in"></i>':''}</button>`}).join('')}</div>
  <div class="bwh">${bwhole?`<h3>Notes for the whole trip</h3><p class="m">Start each day with its date or "Day 1", then write whatever you remember. Each part goes to its own day.</p><textarea id="b-all" rows="10" maxlength="200000" placeholder="Day 1: Flew into Los Angeles, picked up the car and drove to Lone Pine for the night.&#10;&#10;Day 2: Sunrise at the Alabama Hills, then into Death Valley."></textarea><p class="err" id="b-allm" role="status"></p><p class="row"><button class="b go" id="b-allgo">Put these on their days</button><button class="b" id="b-allx">Cancel</button></p>`:`<button class="lk" id="b-allo">Have notes for the whole trip? Paste them all at once</button>`}</div>
  <div class="bday"><div class="dh"><div><p class="ld">Day ${i+1} of ${A.length}, ${E(longDate(toD(bd)))}</p><input id="b-t" class="ie big" data-bf="title" maxlength="120" value="${E(e?.title||'')}" placeholder="${E(e&&autoTitle(e)||'Name this day')}" aria-label="Name for this day"></div><p class="row">${i?`<button class="b sm" data-bday="${A[i-1]}">Previous</button>`:''}${last?'':`<button class="b sm" data-bday="${A[i+1]}">Next</button>`}</p></div>
  <div class="bsw" role="group" aria-label="How to fill in this day"><button class="b" data-bhow="stops" aria-pressed="${bhow==='stops'}">Stop by stop</button><button class="b" data-bhow="words" aria-pressed="${bhow==='words'}">In your words</button></div><div class="bcols ${bhow}"><section><h3>Stops</h3>
  <div class="brt">${y?.bed?`<p class="bend"><i aria-hidden="true">☾</i><span>Woke up in <b>${E(y.bed.n)}</b></span></p>`:i?`<p class="bend m"><i aria-hidden="true">☾</i><span>Where you woke up isn't filled in. <button class="lk" data-bday="${A[i-1]}">Add last night</button></span></p>`:''}
  ${P0.length?`<ol class="bstl" data-sort="build">${P0.map(row).join('')}</ol>`:''}
  <div class="badd"><div class="spa two"><input id="b-n" maxlength="80" autocomplete="off" placeholder="${P0.length?'Add the next stop':'Where did you go first?'}" aria-label="Add a stop"><button class="b" id="b-go">Add</button></div></div>
  ${parks.length?`<p class="tagl bpk"><span class="m">In</span>${parks.map(k=>`<button class="chip np" data-bpk="${k}" aria-label="Remove ${E(PARKS[k].n)}">${E(PARKS[k].n)} National Park ×</button>`).join('')}</p>`:''}
  ${bSug.length?`<div class="bsug"><p class="m">${bSug.every(x=>x.from==='photo')?'From your photos that day':'Were you here?'}</p><p class="tagl">${bSug.map((x,n)=>`<button class="chip pl" data-bsug="${n}">${x.k?'':`<i style="background:${KIND[x.c]?.[2]||'var(--clay)'}"></i>`}+ ${x.bed?'Slept at ':''}${E(x.k?PARKS[x.k].n:x.n)}</button>`).join('')}</p></div>`:''}
  <div class="bbed"><h3>${last?'Last night of the trip':'Where you slept'}</h3>${e?.bed?`<p class="bend on"><i aria-hidden="true">☾</i><span><b>${E(e.bed.n)}</b><small>${E(cityLine(e.bed))}</small></span><span class="bsa"><button class="lk" data-bbf="1">${e.bed.lat==null?'Set location':'Fix'}</button><button class="bx" data-bbx="1" aria-label="Remove ${E(e.bed.n)}">×</button></span></p>${last?'':`<p class="m">Day ${i+2} starts here.</p>`}`:`<div class="spa two"><input id="b-b" maxlength="80" autocomplete="off" placeholder="${last?'Only if you were still away':'A town, hotel or campground'}" aria-label="Where you slept"><button class="b" id="b-bgo">Add</button></div>${y?.bed&&!last?`<p><button class="chip" data-bsame="1">Same as the night before: ${E(y.bed.n)}</button></p>`:''}`}</div></div></section>
  <section><h3>What you remember</h3><textarea id="b-x" data-bf="text" rows="7" maxlength="200000" placeholder="Slept in Lone Pine, breakfast at the Alabama Hills Cafe, then drove into Death Valley. Walked Mosaic Canyon and watched sunset at Zabriskie Point.">${E(e?.text||'')}</textarea>
  <p class="row"><button class="b go" id="b-read">Build the day from this</button></p><p class="m" id="b-rm" role="status">${aiOn()?'Gemini picks out your stops in order, where you slept, and a short outline. You check it before it\'s added.':HOSTED?'Finds the stops you name. Gemini works on your own site.':'Finds the stops you name. For a written outline too, turn on Gemini under <a href="#settings" data-stab="journal">Journal reading</a>.'}</p>
  ${e?.out?`<label class="dnl">Outline<textarea id="b-o" data-bf="out" rows="5" maxlength="3000">${E(e.out)}</textarea></label>`:''}
  ${dayTreks(bd).length?`<h3>Hikes</h3><div class="trks">${dayTreks(bd).map(h=>trekRow(h)).join('')}</div>`:''}<p><button class="lk" data-bhk="1">Add a hike</button></p>
  ${pics.length?`<h3>Photos from this day</h3><div class="phs">${pics.slice(0,24).map(x=>thumb(x.e,x.i)).join('')}</div>`:''}</section></div>
  ${bPins().length?`<div id="b-map"></div>`:''}
  <p class="row hfoot">${last?`<button class="b go" data-trip="${E(bt)}">Finish and see the trip</button>`:`<button class="b go" data-bday="${A[i+1]}">Next: day ${i+2}</button>`}</p></div>
  ${(L=>`<details class="hc bres"${L.length?' open':''}><summary>Reservations${L.length?` (${L.length})`:''}</summary>${L.map(stayRow).join('')}<p class="row"><button class="b sm" data-bres="1">Add a reservation</button>${R?.kit||R?.books?`<button class="b sm" data-bk="${E(bt)}">Budget, packing and notes</button>`:''}</p></details>`)(Object.values(HUB.stays).filter(s=>s.trip===bt).sort((a,b)=>a.start.localeCompare(b.start)))}`;
  $('b-days').scrollLeft=wx;if(buildView.at!==bd){buildView.at=bd;const l=$('b-days'),b=l.querySelector('.on');l.scrollLeft=b.offsetLeft-l.clientWidth/2+b.offsetWidth/2}
  if($('b-map')){const L=tripLog(bt),d=tripDays(L)[e?.id]||tripDays([{id:'b',places:[],parks:[],bed:y?.bed}]).b;if(d.S.length){dayMap.D={b0:d};$('b-map').innerHTML='<div class="dm" data-dm="b0" role="group" aria-label="Map of this day"></div>';dayMaps(dayMap.D)}}hydrate();
}
let bSug=[];

/* ---------- from your words ---------- */
async function bRead(){
  const x=$('b-x').value.trim();if(!x){$('b-rm').textContent='Write a few words about the day first.';$('b-x').focus();return}
  const id=putDay({text:x.normalize('NFC')});delete $('b-x')?.dataset.was;await readEntryNow(id,'build');
}
// Notes for a whole trip, cut at each date or "Day 2" and put on their days. With no such marks, Gemini looks for where each day starts.
async function bWhole(){
  const text=$('b-all').value.trim().normalize('NFC'),m=$('b-allm'),t=tripOf(bt);if(!text){m.textContent='Paste your notes first.';return}
  const A=bDays(t);let S=dayCuts(text,A[0],bt);
  if(S.length<2&&aiOn()&&navigator.onLine){m.textContent='Working out where each day starts';$('b-allgo').disabled=true;try{S=(await readAI(text,A[0],dayKnown(bt,A[0]),'build')).starts}catch{}if(!$('b-all'))return;$('b-allgo').disabled=false}
  S=S.filter((s,i,a)=>A.includes(s.date)&&a.findIndex(o=>o.date===s.date)===i).sort((a,b)=>a.pos-b.pos);if(!S.length||S.length<2&&A.length>1){m.textContent='The days couldn\'t be told apart. Start each one with its date, or with "Day 1", "Day 2" and so on.';return}
  hubMany(S.map((s,i)=>{const part=text.slice(i?s.pos:0,S[i+1]?.pos).trim(),e=dayDoc(s.date),id=e?.id||'e'+uid()+uid();return ['log',id,{...(e||{id,date:s.date,title:'',parks:[],place:'',places:[],lat:null,lon:null,trip:bt,by:who(),photos:[]}),text:[e?.text,part].filter(Boolean).join('\n\n'),todo:1}]}));
  bwhole=false;bd=S[0].date;render();toast(`Your notes are on ${pl(S.length,'day')}. Open each one and press Build the day.`);
}
function bClick(D){
  if(D.tedit){openBuild(D.tedit);return true}if(D.rebuild){openBuild(D.rebuild);return true}
  if(D.entry?.startsWith('v-')||D.trek?.startsWith('v-')){openVirt(D.entry||D.trek);return true}if(view!=='build')return false;
  if(D.bhow){bhow=D.bhow;render();return true}
  if(D.bday){const el=document.activeElement;if(el?.dataset?.bf)bField(el);bd=D.bday;bSave();render();document.querySelector('.bday')?.scrollIntoView({block:'nearest'});return true}
  const e=dayDoc(bd);
  if(D.brm!==undefined){const was=e.places,x=was[+D.brm];putDay({places:was.filter((_,i)=>i!==+D.brm)});toast(x.n+' removed.',()=>{const n=dayDoc(bd);putDay({places:(n?.places||[]).some(p=>p.n===x.n)?n.places:[...was.filter(p=>p===x||(n?.places||[]).some(q=>q.n===p.n))]})});return true}
  if(D.bfix!==undefined){fixOpen(e.id,+D.bfix);return true}
  if(D.bpk){putDay({parks:e.parks.filter(k=>k!==D.bpk)});return true}
  if(D.bsug!==undefined){const {from,bed:b,k,...x}=bSug[+D.bsug];if(k)FINDIN['b-n'].park(k);else if(b)bBed(x);else bAdd({n:x.n,c:x.c,lat:x.lat??null,lon:x.lon??null});return true}
  if(D.bsame){bBed(dayDoc(isoAdd(bd,-1)).bed);return true}if(D.bbx){const b=e.bed;putDay({bed:null});toast(b.n+' removed.',()=>putDay({bed:b}));return true}
  if(D.bbf){pickNew(e.bed.n,{near:e.bed.lat!=null?e.bed:bNear(),day:bPins(),kind:e.bed.c,put:o=>bBed(o)});return true}
  if(D.bhk){openTrek(null,{trip:bt,date:bd,park:e?.parks[0]||''});return true}if(D.bres){openStay(null,{trip:bt,start:bd,end:''});return true}return false;
}
const bField=el=>{const k=el.dataset.bf,v=k==='title'?el.value.trim():el.value;const e=dayDoc(bd);if((e?.[k]||'')!==v)putDay({[k]:v},{quiet:true})};
let bT;document.addEventListener('input',e=>{const x=e.target;if(!x.dataset?.bf||view!=='build')return;const d=bd;clearTimeout(bT);bT=setTimeout(()=>{if(bd===d&&x.isConnected)bField(x)},700)});
function bChange(x){if(!x.dataset?.bf)return false;clearTimeout(bT);if(view==='build'){const e=dayDoc(bd),k=x.dataset.bf,el=$(x.id);if((e?.[k]||'')!==x.value)putDay({[k]:x.value},{quiet:true});if(k==='title'||!e)setTimeout(()=>{if(view==='build'&&!typed0(document.activeElement))render()},60)}return true}
const BACT={'b-go':()=>sgGo('b-n'),'b-bgo':()=>sgGo('b-b'),'b-read':()=>bRead(),'b-allo':()=>{bwhole=true;render()},'b-allx':()=>{bwhole=false;render()},'b-allgo':()=>bWhole()};
