// One box. Type it, say it, or drop it in. The site works out what it is, shows you, and you say yes.
const BX={txt:'',type:'',force:'',date:'',trip:'',r:null,files:0};
const BXT={day:['Journal','pen'],hike:['Hike','hike'],place:['A place we went','pin'],wish:['Somewhere to go','go'],book:['Booking','doc'],plan:['Plan a trip','route']};
const MON12=['january','february','march','april','may','june','july','august','september','october','november','december'];
// The day you mean: "yesterday", "on Tuesday", "Oct 24", "day 3"
function bxDate(t){
  const s=plainTxt(t),n=tday(),clip=d=>d>n?null:iso(d);if(/\byesterday\b|\blast night\b/.test(s))return iso(n-1);if(/\b(today|this (morning|afternoon|evening)|tonight|just now)\b/.test(s))return iso(n);
  let m=s.match(/\bday (\d{1,2})\b/);const id=nowTrip();if(m&&id){const d=tripOf(id).a+ +m[1]-1;if(d<=n)return iso(d)}
  m=s.match(new RegExp(`\\b(${MON12.map(x=>x+'|'+x.slice(0,3)).join('|')})\\.? (\\d{1,2})(?:st|nd|rd|th)?(?:,? ((?:19|20)\\d\\d))?\\b`));if(m){const mo=MON12.findIndex(x=>x.startsWith(m[1].slice(0,3))),y=+(m[3]||iso(n).slice(0,4)),f=v=>Date.UTC(v,mo,+m[2])/DAY;let d=f(y);if(!m[3]&&d>n)d=f(y-1);return clip(d)}
  m=s.match(/\b(?:last |on )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/);if(m){const w=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'].indexOf(m[1]);let d=n;while(wd(d)!==w)d--;if(d===n&&/last/.test(m[0]))d-=7;return iso(d)}return null;
}
const PLANW=/\b(plan(ning)?|(want|like|hope) to (go|visit|see|do)|trip (to|in|for)|road trip|itinerary|where should|(\d+|an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve) (days?|weeks?|weekend))\b/i,PASTW=/\b(saw|went|hiked|walked|drove|ate|had|was|were|stopped|visited|watched|found|met|swam|climbed|camped|stayed|got|took|made|came|felt|heard|tried|spotted|climbed|paddled|biked|woke|left|arrived)\b/i,BOOKW=/\b(confirmation|reservation (number|#|is|confirmed)|record locator|check-?in|booking|itinerary|e-?ticket|your stay|permit number|order number)\b/i;
// A name, like Tunnel View, rather than a sentence: most of its words start with a capital
const nameLike=t=>{const w=t.split(/\s+/).filter(x=>!/^(of|the|in|at|on|to|and|de|la|near|a|&)$/i.test(x));return w.length>0&&w.filter(x=>/^[^a-z]/.test(x)).length>=w.length*.6};
function bxRead(t){
  t=t.trim();if(!t)return {type:''};const s=plainTxt(t),date=bxDate(t),pks=ids.filter(k=>findName(s,PARKS[k].n)>=0),words=t.split(/\s+/).length,url=ATOK(t.match(/https:\/\/(?:www\.)?alltrails\.com\/\S+/)?.[0]);
  const mi=s.match(/(\d+(?:\.\d+)?)[- ]?(?:miles?|mi)\b/),past=PASTW.test(t),pl1=PLANW.test(t)&&!/\b(yesterday|today|last night|ago)\b/.test(s);let type='day';
  if(t.length>60&&BOOKW.test(t)&&(readBooking(t)?.conf||readBooking(t)?.start))type='book';
  else if(url||/\b(hiked|hike|trail)\b/.test(s)&&mi&&words<26&&!pl1)type='hike';
  else if(!past&&/\b(someday|one day|bucket list|heard about|recommended)\b/.test(s)&&!/\b(days?|weeks?|weekend)\b.*\b(in|for)\b/.test(s.replace(/\b(some|one) ?day\b/g,'')))type='wish';
  else if(pl1&&!past&&(pks.length||/\b(days?|weeks?|weekend|trip)\b/.test(s)))type='plan';
  else if(/\b(want to|wish|someday|one day|should (go|visit|try)|we need to see|bucket list|heard about|recommended)\b/.test(s)&&!past)type='wish';
  else if(words<7&&!past&&nameLike(t)&&!/[.!?]$/.test(t)&&!/^(a|an|our|my|we|i|so|such|no|it|this|that|just|still|too|best|great|what)\b/i.test(t))type=date||nowTrip()?'place':'wish';
  return {type,date,pks,mi:mi?+mi[1]:0,url};
}
function bxOpen(t=''){
  const id=nowTrip(),T=id&&tripOf(id);Object.assign(BX,{txt:t,force:'',date:'',trip:'',r:null});$('bx-t').value=t;$('bx-h').textContent=T?`Day ${tday()-T.a+1} in ${E(T.name).replace(/&#\d+;/g,'\'')}`:'What\'s on your mind?';$('bx-t').placeholder=T?'Saw a black bear by the creek':'Nine days in September, Yellowstone and Grand Teton';$('bx-mic').hidden=!SPK;$('bx-cam').hidden=HOSTED&&!assets;bxDraw();$('boxd').showModal();if(!TOUCH.matches)$('bx-t').focus();
}
function bxDraw(){
  BX.txt=$('bx-t').value;const r=BX.r=bxRead(BX.txt),t=BX.type=BX.force||r.type,d=BX.date||r.date||today(),has=!!BX.txt.trim();$('bx-go').disabled=!has;$('bx-k').hidden=!has;$('bx-s').hidden=has;
  if(!has){const id=nowTrip(),l=[['pen','Write up a day','data-bxo="day"'],['route','Plan a trip','data-bxo="plan"'],['cal','Add a past trip','data-bxo="past"'],HOSTED?0:['cam','Start from old photos','data-bxo="begin"'],HOSTED?0:['doc','Sort your documents','data-bxo="docs"']].filter(Boolean);$('bx-s').innerHTML=(id&&duoL('mark').length>=0?'':'')+l.map(x=>`<button type="button" class="chip" ${x[2]}>${NI(NIC[x[0]])}${x[1]}</button>`).join('');$('bx-go').textContent='Save';return}
  const A=Object.entries(BXT),T=tripOn(d),when=['day','hike','place'].includes(t),nx=plans().filter(p=>p.status!=='done'&&ours(p)&&p.trips[0].stops.length),w=t==='plan'?bxPlan(BX.txt):null;
  $('bx-k').innerHTML=`<p class="bxl">This looks like</p><div class="bxc" role="group" aria-label="What this is">${A.map(([k,v])=>`<button type="button" class="chip${k===t?' on':''}" data-bxk="${k}" aria-pressed="${k===t}">${v[0]}</button>`).join('')}</div>
  ${when?`<p class="bxw"><label>Day<input type="date" id="bx-d" value="${d}" max="${today()}"></label><span>${T?`In ${E(tripName(T))}`:t==='day'?'Not on a trip yet':''}</span></p>`:t==='wish'&&nx.length?`<p class="bxw"><label>Save it for<select id="bx-p">${nx.map(p=>`<option value="${p.id}"${p.id===BX.trip?' selected':''}>${E(p.name)}</option>`).join('')}</select></label></p>`:t==='plan'?`<p class="m">${E(w.say)}</p>`:t==='book'?`<p class="m">${E((g=>g?[g.name,gotSay(g)].filter(Boolean).join(', '):'Saved as a document to sort')(readBooking(BX.txt)))}</p>`:''}`;
  $('bx-go').textContent={plan:'Show me three trips',book:'Save the booking',wish:nx.length?'Find it on the map':'Start a trip with this',place:'Find it on the map',hike:'Save the hike'}[t]||'Save';
}
/* ---------- a trip in a sentence ---------- */
function bxPlan(t){
  const s=plainTxt(t),a={where:[],seen:1,must:[],when:'',date:'',days:10,go:'any',leg:12,pace:1,like:[],sleep:''},num1={a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,twelve:12};
  a.must=ids.filter(k=>findName(s,PARKS[k].n)>=0||k==='grsm'&&/\bsmok(y|ies)\b/.test(s)||k==='grte'&&/\btetons?\b/.test(s)||k==='romo'&&/\brockies\b|rocky mountain/.test(s));if(a.must.some(isSeen))a.seen=0;
  let m=s.match(/\b(\d{1,2}|a|an|one|two|three|four|five|six|seven|eight|nine|ten|twelve)[- ](day|week|month)s?\b/);if(m)a.days=clamp((+m[1]||num1[m[1]]||1)*({day:1,week:7,month:30}[m[2]]),2,90);else if(/long weekend/.test(s))a.days=4;else if(/\bweekend\b/.test(s))a.days=3;
  const mo=MON12.findIndex(x=>new RegExp(`\\b(${x}|${x.slice(0,3)})\\b`).test(s.replace(/\bmay (be|also|want)\b/g,'')));if(mo>=0)a.when=String(mo);else{const q={spring:4,summer:6,fall:8,autumn:8,winter:1};for(const k in q)if(new RegExp('\\b'+k+'\\b').test(s))a.when=String(q[k])}
  if(/\bfly(ing)?\b|\brental car\b/.test(s))a.go='fly';else if(/\bdriv(e|ing) (from|the whole)|road trip|\brv\b|camper/.test(s))a.go='drive';if(/\b(relax|slow|easy pace|linger|not rush)/.test(s))a.pace=0;else if(/\b(as many|pack(ed)? in|see the most|fast)/.test(s))a.pace=2;
  for(const [k,r] of [['h',/hik|trail/],['d',/scenic|drives?\b/],['w',/wildlife|animal|bear|bison|bird/],['s',/stars|night sk/],['c',/strange|rock formation|desert|canyon/],['t',/big trees|giant trees|redwood|sequoia/],['l',/lake|coast|beach|ocean/],['i',/histor/],['q',/quiet|crowds|alone|solitude/]])if(r.test(s))a.like.push(k);
  a.sleep=/\brv\b|camper/.test(s)?'rv':/\btents?\b|camping(?! rather)/.test(s)&&!/rather than camp|not camp|no camp/.test(s)?'tent':/park lodge|lodges?\b/.test(s)?'lodge':/hotel/.test(s)?'hotel':'';
  const R=[['nw',/pacific northwest|washington|oregon/],['ca',/california|nevada/],['ut',/utah/],['sw',/southwest|arizona|new mexico|texas/],['rk',/rockies|montana|wyoming|colorado/],['pl',/dakota/],['gl',/great lakes|midwest|minnesota|michigan/],['ap',/appalach|south\b|tennessee|virginia|carolina/],['ne',/new england|maine/],['fl',/florida/],['ak',/alaska/],['is',/hawaii/]];if(!a.must.length)for(const [k,r] of R)if(r.test(s))a.where.push(k);
  const say=[a.must.length?listAnd(a.must.map(k=>PARKS[k].n)):a.where.length?listAnd(a.where.map(k=>WZR[k][0])):'Anywhere with parks you haven\'t seen',pl(a.days,'day'),a.when?WZM[+a.when]:'in the best month',{fly:'flying',drive:'driving',any:''}[a.go],{rv:'with an RV',tent:'in a tent',lodge:'in park lodges',hotel:'in hotels','':''}[a.sleep],a.like.length?'for '+listAnd(a.like.map(k=>WZL.find(x=>x[0]===k)[1].toLowerCase())):''].filter(Boolean).join(', ')+'.';return {a,say};
}
async function bxGo(){
  const v=BX.txt.trim(),t=BX.type,r=BX.r,date=BX.date||r.date||today(),trip=tripOn(date);if(!v)return;
  if(t==='plan'){$('boxd').close();const w=bxPlan(v);WZ.a=w.a;WZ.step=8;WZ.ban=[];WZ.out=null;wzKeep();go('wiz');wzMake();return}
  if(t==='book'){$('boxd').close();toast('Reading it');const id=await paperText(v,{trip});if(id){const g=HUB.papers[id]?.got;if(g?.length)paperStay(id,0);else inboxOpen(trip)}return}
  if(t==='hike'){$('boxd').close();const H=Object.values(HIKES).flat(),q=plainTxt(v),part=n=>n.replace(/,.*$/,'').split(/ (?:and|to|via|loop|trail)\b/i)[0],h=H.find(h=>findName(q,h.n.replace(/,.*$/,''))>=0)||H.find(h=>part(h.n).includes(' ')&&findName(q,part(h.n))>=0),n=h?.n||str(v.replace(/https?:\S+/,'').replace(/^(we )?(hiked|walked|did) /i,'').replace(/\b\d+(\.\d+)?[- ]?(miles?|mi)\b.*/i,'').replace(/\b(yesterday|today|on \w+day)\b/ig,'').replace(/[,.\s]+$/,'').trim(),80)||'A hike',pk1=h&&Object.keys(HIKES).find(k=>HIKES[k].includes(h))||r.pks[0]||'';openTrek(null,{date,park:pk1,n});if($('h-n')){$('h-n').value=n;if(r.mi||h?.m)$('h-mi').value=r.mi||h.m;if(r.url)$('h-url')&&($('h-url').value=r.url);if(pk1)$('h-park').value=pk1;$('h-date').value=date;trekHints()}return}
  const clean1=v.replace(/^(we (want|need) to (see|go to|visit)|want to (see|go to|visit)|someday|one day|visit|see|go to)\s+/i,'').replace(/[.!]+$/,'');
  if(t==='place'){$('boxd').close();const e=trip&&tripDay(trip,date),L=e?[...e.places,e.bed].filter(p=>p&&p.lat!=null):[],near=L.at(-1)||(date===today()&&TRL.last)||PARKS[tripOf(trip)?.parks[0]]||PTS.home;pickNew(str(clean1,80),{near,day:L,put:o=>bxPlace(o,trip,date)});return}
  if(t==='wish'){const pid=$('bx-p')?.value,p=P[pid],pk1=r.pks[0];$('boxd').close();if(!p){if(pk1){const n=blank();n.name=PARKS[pk1].n;n.trips[0].stops=[mk(PARKS[pk1])];n.at=Date.now();addPlan(n);openTrip(cur);toast('A new idea, ready to fill in.')}else{WZ.step=0;WZ.out=null;go('wiz')}return}
    cur=pid;if(pk1&&!p.trips[0].stops.some(s=>s.id===pk1)){miss(pk1);openTrip(pid);return}const c=p.trips[0].stops[0];pickNew(str(clean1,80),{near:c||PTS.home,day:p.trips[0].stops,put:o=>{const s=[...plan().trips[0].stops].sort((a,b)=>crow(a,o)-crow(b,o))[0];putX(s.k,newId(),{n:str(o.n,80),c:KIND[o.c]?o.c:'poi',lat:o.lat??null,lon:o.lon??null});toast(`${o.n} is saved with ${s.n}. Put it on a day when you're ready.`,true)}});return}
  // A journal line. On a trip day it joins that day with the time. Otherwise it starts an entry you can finish later.
  $('boxd').close();const e=trip&&tripDay(trip,date)||entries().find(e=>e.date===date&&!e.trip),was=e&&cl(e),x=e||{id:'e'+uid()+uid(),date,title:'',text:'',parks:r.pks.slice(0,3),place:'',places:[],lat:null,lon:null,trip,by:meIs(),photos:[]},now=date===today()&&trip;
  await hubSet('log',x.id,{...x,text:(x.text?x.text+'\n\n':'')+(now?nowTime()+'. ':'')+v,todo:1});toast(trip?`Saved to ${date===today()?'today':md(toD(date))}.`:`Saved to ${md(toD(date))}. It's not on a trip yet.`,()=>hubSet('log',x.id,was||null));
}
function bxPlace(o,trip,date){
  if(!trip){const id='s'+uid()+uid();hubSet('sights',id,{id,n:o.n,c:SGK.includes(o.c)?o.c:'poi',lat:o.lat??null,lon:o.lon??null,park:parkAt(o),date,note:'',own:1,by:meIs()});toast(`${o.n} is on your map.`);return}
  const e=tripDay(trip,date)||{id:'e'+uid()+uid(),date,title:'',text:'',parks:[],place:'',places:[],lat:null,lon:null,trip,by:meIs(),photos:[]};if(e.places.some(p=>p.n===o.n)){toast(o.n+' is already on that day.');return}hubSet('log',e.id,{...e,places:[...e.places.slice(0,endAt(e)),o,...e.places.slice(endAt(e))],parks:withPark(e.parks,o)});toast(`${o.n} added to ${date===today()?'today':md(toD(date))}.`);
}
/* ---------- anything you drop in ---------- */
async function bxFiles(F){
  F=[...F];if(!F.length)return;const isP=f=>/^image\//.test(f.type)||/\.(heic|heif|jpe?g|png|webp)$/i.test(f.name),trk=F.filter(f=>/\.(json|gpx)$/i.test(f.name)),pics=F.filter(isP),docs=F.filter(f=>!isP(f)&&!trk.includes(f));$('boxd').close();
  if(trk.length){trImport(trk,nowTrip()||undefined).then(n=>toast(n.n?`Found where you went on ${pl(n.n,'day')}.`:'No trip days in that file.')).catch(()=>toast('That file couldn\'t be read.'));if(!pics.length&&!docs.length)return}
  // A picture taken by a camera is a photo. A screenshot or a scan with no camera date is more likely a booking.
  const cam=[],scan=[];await pool(pics,4,async f=>{const x=await exif(f).catch(()=>({}));(x.date||x.lat!==undefined||pics.length>3?cam:scan).push(f)});
  if(docs.length||scan.length&&!cam.length){if(!docs.length&&!HOSTED)return bxAsk(scan);toast('Reading '+pl(docs.length+scan.length,'document'));const d=await paperAdd([...docs,...scan],{trip:''});if(d.length)inboxOpen('');if(!cam.length)return}
  if(cam.length||scan.length){openPics();addPics([...cam,...(docs.length?[]:scan)],scan.length>0)}
}
function bxAsk(L){sure('Is this a booking or a photo?',L.length===1?'It has no camera date, so it could be a screenshot of a reservation.':'These have no camera date, so they could be screenshots of reservations.',async()=>{toast('Reading it');const d=await paperAdd(L,{trip:''});if(d.length)inboxOpen('')},'A booking');$('qno').textContent='A photo';const c=new AbortController();$('qno').addEventListener('click',()=>{openPics();addPics(L,true)},{signal:c.signal});$('qdlg').addEventListener('close',()=>setTimeout(()=>c.abort()),{once:true})}
function bxMic(){
  if(spk){spk.stop();return}const box=$('bx-t'),b=$('bx-mic'),base=box.value?box.value.trim()+' ':'';try{spk=new SPK()}catch{toast('Use the microphone on your keyboard instead.');return}
  spk.lang='en-US';spk.interimResults=true;spk.continuous=true;spk.onresult=e=>{box.value=base+[...e.results].map(r=>r[0].transcript).join('');bxDraw()};spk.onerror=e=>{if(e.error!=='no-speech'&&e.error!=='aborted')toast('Use the microphone on your keyboard instead.')};spk.onend=()=>{spk=null;b.setAttribute('aria-pressed','false')};try{spk.start();b.setAttribute('aria-pressed','true')}catch{spk=null}
}
function bxClick(D){
  if(D.bxk){BX.force=D.bxk;bxDraw();return true}
  if(D.bxo){$('boxd').close();({day:()=>{const id=nowTrip();id?rcOpen(id,today()):openEntry(null,{})},plan:()=>{WZ.step=0;WZ.ban=[];WZ.out=null;go('wiz')},past:()=>openPast(null),begin:()=>bgOpen(),docs:()=>inboxOpen(nowTrip())})[D.bxo]();return true}return false;
}
const BXACT={plusb:()=>bxOpen(),plusd:()=>bxOpen(),'bx-x':()=>$('boxd').close(),'bx-go':()=>bxGo(),'bx-mic':()=>bxMic(),'bx-cam':()=>$('bx-f').click()};
function bxInit(){
  $('bx-t').addEventListener('input',()=>{BX.force='';bxDraw()});$('bx-t').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();bxGo()}});$('bx-f').addEventListener('change',e=>{const f=[...e.target.files];e.target.value='';bxFiles(f)});
  $('bx-k').addEventListener('change',e=>{if(e.target.id==='bx-d'){BX.date=okDate(e.target.value)?e.target.value:'';bxDraw()}else if(e.target.id==='bx-p')BX.trip=e.target.value});$('boxd').addEventListener('close',()=>{if(spk)spk.stop()});
  const d=$('boxd');d.addEventListener('dragover',e=>{e.preventDefault();d.classList.add('dz')});d.addEventListener('dragleave',()=>d.classList.remove('dz'));d.addEventListener('drop',e=>{e.preventDefault();d.classList.remove('dz');if(e.dataTransfer.files.length)bxFiles(e.dataTransfer.files)});$('bx-t').addEventListener('paste',e=>{if(e.clipboardData?.files.length){e.preventDefault();bxFiles(e.clipboardData.files)}});
}
