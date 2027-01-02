// Where you went: fills in a day from your phone's location. An iPhone never lets a website follow you while it's closed, so the recording comes from
// Google Maps Timeline, which you bring in as a file. While Trip Hub is open on a trip it can also note where you are, and photos fill in the rest.
// Everything here stays on this device, and only for days inside your trips. Nothing is shared until you add stops to a day.
// Times are kept as local time at the place, counted in milliseconds as if that clock were UTC.
const TRL={days:{},last:null,watch:null,t:0},MS=DAY;let TR=null;
const trKey=d=>'trl/'+d,trSave=d=>{const r=TRL.days[d];return idb.put('docs',trKey(d),r).catch(()=>{})};
const TZX=[['America/New_York',39.77,-86.16],['America/New_York',38.25,-85.76],['America/New_York',42.33,-83.05],['America/New_York',33.75,-84.39],['America/New_York',40.71,-74],['America/New_York',28.54,-81.38],['America/New_York',39.96,-83],['America/Chicago',41.88,-87.63],['America/Chicago',38.63,-90.2],['America/Chicago',36.16,-86.78],['America/Chicago',37.97,-87.57],['America/Chicago',44.98,-93.27],['America/Chicago',32.78,-96.8],['America/Chicago',39.1,-94.58],['America/Chicago',41.26,-95.93],['America/Chicago',35.47,-97.52],['America/Chicago',46.88,-96.79],['America/Chicago',29.95,-90.07],['America/Denver',39.74,-104.99],['America/Denver',40.76,-111.89],['America/Denver',43.62,-116.2],['America/Denver',35.08,-106.65],['America/Denver',31.76,-106.49],['America/Denver',45.78,-108.5],['America/Denver',46.87,-113.99],['America/Phoenix',33.45,-112.07],['America/Phoenix',35.2,-111.65],['America/Los_Angeles',47.66,-117.43],['America/Los_Angeles',45.52,-122.68],['America/Los_Angeles',39.53,-119.81],['America/Los_Angeles',36.17,-115.14],['America/Los_Angeles',37.77,-122.42],['America/Los_Angeles',34.05,-118.24],['America/Los_Angeles',47.61,-122.33]];
const TZA=[...TZX.map(([z,lat,lon])=>({z,lat,lon})),...Object.entries(TZP).map(([k,z])=>({z,lat:PARKS[k].lat,lon:PARKS[k].lon}))],tzAt=(lat,lon)=>lat>54?'America/Anchorage':lat<23&&lon<-150?'Pacific/Honolulu':TZA.reduce((b,a)=>{const d=(a.lat-lat)**2+((a.lon-lon)*.77)**2;return !b||d<b.d?{d,z:a.z}:b},null).z;
const tzF=new Map(),localMs=(ms,lat,lon)=>{const z=lon>-50?Intl.DateTimeFormat().resolvedOptions().timeZone:tzAt(lat,lon);let f=tzF.get(z);if(!f)tzF.set(z,f=new Intl.DateTimeFormat('en-US',{timeZone:z,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'}));const p=Object.fromEntries(f.formatToParts(ms).map(x=>[x.type,+x.value]));return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)};
const msDay=t=>iso(Math.floor(t/MS));
const trTime=t=>{const m=Math.floor(t%MS/6e4),h=Math.floor(m/60);return (h%12||12)+':'+String(m%60).padStart(2,'0')+(h<12?' a.m.':' p.m.')};

/* ---------- reading a file ---------- */
// "geo:47.9,-124.6", "47.9°, -124.6°", {latLng:…} or whole numbers ten million times too big
function trPt(v){
  if(!v)return null;if(typeof v==='object'){if(v.latLng||v.point)return trPt(v.latLng||v.point);const E7=v.latitudeE7!==undefined?[v.latitudeE7/1e7,(v.longitudeE7>18e8?v.longitudeE7-4294967296:v.longitudeE7)/1e7]:v.latitude!==undefined?[+v.latitude,+v.longitude]:v.lat!==undefined?[+v.lat,+(v.lng??v.lon)]:null;return E7&&trOk(...E7)}
  const m=String(v).match(/-?\d+(?:\.\d+)?/g);return m&&m.length>1?trOk(+m[0],+m[1]):null;
}
const trOk=(lat,lon)=>Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180&&(lat||lon)?{lat:+lat.toFixed(5),lon:+lon.toFixed(5)}:null;
// Every export Google has used, and the GPX files most hiking and tracking apps save
function trRead(txt){
  const V=[],P=[],at=(s,p)=>{const ms=typeof s==='number'?s:/^\d{12,}$/.test(s)?+s:Date.parse(s);return Number.isFinite(ms)&&p?localMs(ms,p.lat,p.lon):NaN},vis=(a,b,p,n)=>{const x=at(a,p),y=at(b,p);if(p&&y>=x)V.push([x,y,p.lat,p.lon,str(n,80)])},pt=(s,p)=>{const x=at(s,p);if(p&&x===x)P.push([x,p.lat,p.lon])};
  if(/^\s*</.test(txt)){const D=new DOMParser().parseFromString(txt,'text/xml');if(D.querySelector('parsererror'))throw Error('read');for(const e of D.querySelectorAll('trkpt,rtept,wpt')){const t=e.querySelector('time')?.textContent,p=trOk(+e.getAttribute('lat'),+e.getAttribute('lon'));if(t)pt(t.trim(),p)}return {V,P}}
  const J=JSON.parse(txt),seg=Array.isArray(J)?J:J.semanticSegments||[];
  for(const s of seg){const v=s.visit?.topCandidate;if(v)vis(s.startTime,s.endTime,trPt(v.placeLocation),'');else if(s.timelinePath)for(const q of s.timelinePath){const p=trPt(q.point);pt(q.time||Date.parse(s.startTime)+(+q.durationMinutesOffsetFromStartTime||0)*6e4,p)}}
  for(const o of J.timelineObjects||[]){const v=o.placeVisit;if(v)vis(v.duration?.startTimestamp||+v.duration?.startTimestampMs,v.duration?.endTimestamp||+v.duration?.endTimestampMs,trPt(v.location)||trPt({latitudeE7:v.centerLatE7,longitudeE7:v.centerLngE7}),v.location?.name||'')}
  for(const o of J.locations||[])if(!(o.accuracy>300))pt(o.timestamp||+o.timestampMs,trPt(o));
  return {V,P};
}
// The days your trips cover. With one trip open, only that trip's.
function trSpans(id){return (id?[id]:[...new Set([...taken(),...plans().filter(p=>p.status==='next').map(p=>p.id)])]).map(tripOf).filter(Boolean).map(t=>[t.a,t.b])}
async function trImport(files,id){
  let V=[],P=[];for(const f of files){const r=trRead(await f.text());V=V.concat(r.V);P=P.concat(r.P)}
  if(!V.length&&!P.length)throw Error('none');const S=trSpans(id),ok=d=>S.some(([a,b])=>a<=d&&d<=b),days=new Map(),put=(d,k,v)=>{if(!days.has(d))days.set(d,{v:[],p:[]});days.get(d)[k].push(v)};
  let lo=Infinity,hi=-Infinity;for(const [t] of [...V,...P]){if(t<lo)lo=t;if(t>hi)hi=t}
  for(const v of V){const a=Math.floor(v[0]/MS),b=Math.floor(v[1]/MS);for(let d=a;d<=Math.min(b,a+40);d++)if(ok(d)){put(iso(a),'v',v);break}}
  for(const p of P){const d=Math.floor(p[0]/MS);if(ok(d))put(iso(d),'p',p)}
  for(const [d,r] of days){const o=TRL.days[d]||{d,v:[],p:[]};if(r.v.length)o.v=r.v.sort((a,b)=>a[0]-b[0]).slice(0,200);if(r.p.length){const M=new Map([...o.p,...r.p].map(x=>[x[0],x]));o.p=[...M.values()].sort((a,b)=>a[0]-b[0]).slice(0,4000)}TRL.days[d]=o}
  await idb.many([...days.keys()].map(d=>['docs',trKey(d),TRL.days[d]]));return {n:[...days.keys()].filter(d=>ok(toD(d))).length,lo:msDay(lo),hi:msDay(hi)};
}

/* ---------- from a trail to stops ---------- */
// Somewhere you stayed within a couple of blocks for ten minutes or more
function trStays(P){const o=[];let c=null;const end=()=>{if(c&&c.b-c.a>=6e5)o.push([c.a,c.b,+c.lat.toFixed(5),+c.lon.toFixed(5),'']);c=null};for(const [t,lat,lon] of P){if(c&&crow(c,{lat,lon})<.12){c.b=t;c.n++;c.lat+=(lat-c.lat)/c.n;c.lon+=(lon-c.lon)/c.n}else{end();c={a:t,b:t,lat,lon,n:1}}}end();return o}
const trVis=d=>{const r=TRL.days[d];if(!r)return [];const V=r.v||[];return [...V,...trStays(r.p||[]).filter(s=>!V.some(v=>v[0]<s[1]&&v[1]>s[0]))].sort((a,b)=>a[0]-b[0])};
// What a day holds: its stops in order, and where the night was
function trDay(d){
  const s=toD(d)*MS,e=s+MS,A=[];for(let i=14;i>=0;i--)for(const v of trVis(iso(toD(d)-i)))if(v[0]<e&&v[1]>s)A.push(v);
  const M=[];for(const v of A){const l=M.at(-1);if(l&&crow({lat:l[2],lon:l[3]},{lat:v[2],lon:v[3]})<.12&&v[0]-l[1]<54e5)l[1]=Math.max(l[1],v[1]);else M.push([...v])}
  let bed=null;const S=[];for(const v of M){const o={a:Math.max(v[0],s),b:Math.min(v[1],e),lat:v[2],lon:v[3],n:v[4]||''};if(v[1]>e+36e5*2||v[1]>=e-36e5&&v[1]-v[0]>36e5*3){bed={...o,bed:1,a:v[0]<s?null:v[0]}}else if(v[0]<s-36e5*2)continue;else if(v[1]-v[0]>=48e4)S.push(o)}
  // Photos from that day taken somewhere else
  for(const x of allPics()){const own=HUB.pics[x.e.id]&&x.e.lat!==null;if(x.e.date!==d||x.p.la===undefined&&!own)continue;const q=x.p.la===undefined?{lat:x.e.lat,lon:x.e.lon}:{lat:x.p.la,lon:x.p.lo};if([...S,bed].some(y=>y&&crow(y,q)<.35))continue;S.push({a:null,b:null,...q,n:x.p.pn||(own&&x.e.places[0]?.n)||'',ph:x.k})}
  return {S,bed};
}
const trHas=d=>{const r=TRL.days[d];return !!r&&(r.v?.length>0||r.p?.length>6)&&!!trDay(d).S.length};
// What to call a stop: something already on your trip, a photo's place, or the map
async function trName(s,id,d){
  const t=tripOf(id),near=(L,m)=>L.filter(p=>p.lat!=null&&crow(p,s)<m).sort((a,b)=>crow(a,s)-crow(b,s))[0],plan1=t?.plan&&!isH(t.plan)?planDays(t.plan).flatMap(D=>dayItems(D)):[];
  const own=near([...entries().filter(e=>ofTrip(e,id)).flatMap(e=>[...e.places,e.bed].filter(Boolean)),...plan1,...allSpots()],.18);if(own)return {n:own.n,c:KIND[own.c]?own.c:'poi',sure:true};
  if(s.bed){const r=Object.values(HUB.stays).find(x=>(x.trip===id||!x.trip)&&/Lodging|Campsite/.test(x.kind)&&x.start<=d&&d<(x.end||x.start+'~'));if(r)return {n:r.name,c:r.kind==='Campsite'?'camp':'hotel',sure:true}}
  if(s.n)return {n:s.n,c:s.bed?'hotel':'poi',sure:true};
  const w=await whereIs(s.lat,s.lon);if(w.place)return {n:w.place.n,c:w.place.c,sure:w.place.c!=='town'};
  return {n:w.park?'':w.near||'',c:'poi',park:w.park,sure:false};
}

/* ---------- the window ---------- */
async function trOpen(s){
  const i=s.indexOf('|'),id=s.slice(0,i),d=s.slice(i+1),t=tripOf(id);if(!t)return;const A=[];for(let x=t.a;x<=Math.min(t.b,tday());x++)A.push(iso(x));
  TR={id,A,d:'',S:null};if(!$('trd').open)$('trd').showModal();trPick(d&&(trHas(d)||trDay(d).S.length)?d:A.find(x=>trHas(x)&&!filled(tripDay(id,x)))||A.find(trHas)||A.find(x=>trDay(x).S.length)||'');
}
async function trPick(d){
  const me=TR;if(!me)return;me.d=d;me.S=null;trDraw();if(!d)return;const {S,bed}=trDay(d),L=[...S,...(bed?[bed]:[])],e=tripDay(me.id,d);
  const R=L.map(s=>({...s,c:s.bed?'hotel':'poi',name:s.n,on:false,wait:true}));me.S=R;trDraw();
  for(const r of R){let w;try{w=await trName(r,me.id,d)}catch{w={n:r.n,c:'poi',sure:false}}if(TR!==me||me.d!==d)return;const had=e&&[...e.places,e.bed].find(p=>p&&(p.lat!=null&&crow(p,r)<.18||w.n&&flat(p.n)===flat(w.n)));
    Object.assign(r,{wait:false,name:r.typed?r.name:w.n,c:r.bed&&!/^(hotel|camp|town)$/.test(w.c)?'hotel':w.c,park:w.park||'',had:had?had.n:'',on:!had&&!!w.n&&(w.sure||!!r.bed)});trRow(R.indexOf(r))}
  trSay();
}
const trWhen=r=>r.bed?(r.a?'From '+trTime(r.a)+', overnight':'Overnight'):r.a===null?'From a photo':`${trTime(r.a)} to ${r.b%MS?trTime(r.b):'midnight'}`;
const trRowH=(r,i)=>r.had?`<span class="trk1">✓</span><div><b>${E(r.had)}</b><small>${trWhen(r)}, already on this day</small></div>`:`<input type="checkbox" id="trc-${i}" data-trc="${i}" aria-label="Add this stop"${r.on?' checked':''}><div><input id="trn-${i}" data-trn="${i}" maxlength="80" autocomplete="off" aria-label="Name of this stop" placeholder="${r.wait?'Looking it up':r.park?'A stop in '+E(PARKS[r.park].n)+'. What was it?':'What was this?'}" value="${E(r.name)}"><small>${r.bed?'☾ ':''}${trWhen(r)}</small></div><select id="trk-${i}" data-trk="${i}" aria-label="Kind of place">${kindOpts(r.c)}</select>`;
const trRow=i=>{const li=document.querySelector(`#tr-b [data-tri="${i}"]`);if(li&&!li.contains(document.activeElement))li.innerHTML=trRowH(TR.S[i],i);trSay()};
const trSay=()=>{const b=$('tr-add');if(!b||!TR?.S)return;const n=TR.S.filter(r=>r.on&&r.name.trim()).length;b.disabled=!n;b.textContent=n?`Add ${pl(n,'stop')}`:'Choose stops to add'};
const TRHOW=`<ol class="m trhow"><li>In the iPhone <b>Settings</b> app, open <b>Google Maps</b>, then <b>Location</b>. Choose <b>Always</b> and turn on <b>Precise Location</b>.</li><li>In <b>Google Maps</b>, press your picture, then <b>Your Timeline</b>, and turn Timeline on. It now records each trip by itself.</li><li>At the end of a day or a trip, press your picture, <b>Settings</b>, then <b>Personal content</b> (<b>Location and privacy</b> on some versions), and <b>Export Timeline data</b>. Save it to Files.</li><li>Choose that file here.</li></ol>`;
function trDraw(){
  const t=tripOf(TR.id),el=$('tr-b'),H=TR.A.filter(x=>trHas(x)||x===TR.d||trDay(x).S.length);$('tr-t').textContent=TR.d?`Where you went, ${md(toD(TR.d))}`:'Fill in from your location';
  const more=`<button class="b" type="button" id="tr-file">Choose a Timeline file</button><p class="m" id="tr-say" role="status"></p>`;
  if(!TR.d){el.innerHTML=`<p>Your phone can record where you go, and this turns it into stops for each day of ${E(t.name)}.</p>${TRHOW}${more}<p class="m">GPX files from hiking and tracking apps work too. Only days on your trips are kept, and only on this device.</p>`;return}
  el.innerHTML=`${H.length>1?`<div class="row ftabs trds" role="group" aria-label="Days">${H.map(x=>`<button class="b sm" type="button" data-trd="${x}" aria-pressed="${x===TR.d}">Day ${toD(x)-t.a+1}</button>`).join('')}</div>`:''}${!TR.S?'<p class="m">Looking</p>':TR.S.length?`<ul class="trl1">${TR.S.map((r,i)=>`<li data-tri="${i}">${trRowH(r,i)}</li>`).join('')}</ul><label class="ck"><input type="checkbox" id="tr-tm" checked><span>Write the times in the day's notes</span></label><p class="row trsv"><button class="b go" type="button" id="tr-add" disabled>Looking up names</button></p>`:'<p>No stops found for this day.</p>'}<details class="trm"><summary>Bring in another file</summary>${more}</details>`;trSay();tabsIn();
}
async function trAdd(){
  const me=TR,{id,d}=me,R=me.S.filter(r=>r.on&&r.name.trim());if(!R.length)return;const had=tripDay(id,d),was=had&&cl(had),e=cl(dayOr(id,d)),tm0=$('tr-tm').checked;
  const key=new Map();for(const r of me.S)if(r.had&&r.a)key.set(r.had,r.a);let L=e.places.map(p=>({p,t:key.get(p.n)??null}));
  for(const r of R){const o=spots([{n:r.name.trim(),c:r.c,lat:r.lat,lon:r.lon}])[0];if(!o)continue;if(r.bed){e.bed={...o,c:bedKind(o)};L=L.filter(x=>x.p.n!==o.n);e.parks=withPark(e.parks,o);continue}if(L.some(x=>x.p.n===o.n))continue;
    let at=L.length;if(r.a!==null){const k=L.findIndex(x=>x.t!==null&&x.t>r.a);if(k>=0)at=k;else if(had&&L.length&&isBed(had,L.at(-1).p))at=L.length-1}L.splice(at,0,{p:o,t:r.a});e.parks=withPark(e.parks,o)}
  e.places=L.map(x=>x.p);if(tm0){const old=new Set((e.out||'').split('\n').map(x=>x.trim()).filter(Boolean)),N0=R.filter(r=>r.a!==null&&!r.bed).map(r=>`${trTime(r.a)} to ${r.b%MS?trTime(r.b):'midnight'}: ${r.name.trim()}`).filter(x=>!old.has(x));e.out=[...old,...N0].join('\n').slice(0,3000)}
  await hubSet('log',e.id,e);toast(`${pl(R.length,'stop')} added to ${md(toD(d))}.`,()=>hubSet('log',e.id,was||null));
  const nx=me.A.slice(me.A.indexOf(d)+1).find(x=>trHas(x)&&!tripDay(id,x)?.places.length);if(nx)trPick(nx);else{TR=null;$('trd').close()}
}
async function trFiles(files,say){
  if(!files.length)return;say('Reading the file');try{const r=await trImport(files,TR?.id);if(!r.n){say(`That file has nothing from ${TR?E(tripOf(TR.id).name):'your trips'}. It covers ${dates(toD(r.lo),toD(r.hi))}.`);return}
    toast(`Found ${pl(r.n,'day')} of your trips.`);if(TR)trOpen(TR.id+'|'+(TR.d&&trHas(TR.d)?TR.d:''));else trSet()}
  catch(e){say(e.message==='none'?'There are no places in that file.':'That file could not be read. Choose the Timeline file Google Maps saved, or a GPX file.')}
}

/* ---------- while the app is open ---------- */
const trOn=()=>gget('next27trk')==='1';
function trLive(){
  const lv=lvOn(),go1=(lv||trOn()&&!!tripOn(today()))&&!!navigator.geolocation&&document.visibilityState==='visible';
  if(TRL.watch!==null&&TRL.lv!==lv){navigator.geolocation.clearWatch(TRL.watch);TRL.watch=null}TRL.lv=lv;if(!go1){if(TRL.watch!==null){navigator.geolocation.clearWatch(TRL.watch);TRL.watch=null}return}if(TRL.watch!==null)return;
  TRL.watch=navigator.geolocation.watchPosition(g=>{const c=g.coords;lvFix(c,g.timestamp);if(c.accuracy>250)return;const p={lat:+c.latitude.toFixed(5),lon:+c.longitude.toFixed(5)},t=Date.now()-new Date().getTimezoneOffset()*6e4,d=msDay(t),l=TRL.last;
    if(l&&crow(l,p)<.03&&t-l.t<3e5)return;TRL.last={...p,t};const r=TRL.days[d]??={d,v:[],p:[]};r.p.push([t,p.lat,p.lon]);if(r.p.length>4000)r.p.shift();clearTimeout(TRL.sv);TRL.sv=setTimeout(()=>trSave(d),2000)},e=>{if(e.code===1){gset('next27trk','');lvBad(1);TRL.watch=null;toast('Location is turned off for Trip Hub. Allow it in your phone\'s settings, then try again.');if(view==='settings')trSet()}else lvBad(e.code)},lv?{enableHighAccuracy:true,maximumAge:5e3,timeout:3e4}:{enableHighAccuracy:false,maximumAge:6e4,timeout:6e4});
}
document.addEventListener('visibilitychange',()=>trLive());setInterval(trLive,6e4);
function trSet(){
  const n=Object.keys(TRL.days).filter(d=>trVis(d).length).length;
  $('trset').innerHTML=`<h3>Fill in days from your location</h3><p class="m">Let your phone record where you go on a trip. Then open any day in the trip's journal and press <b>Fill in from your location</b> to turn it into stops.</p><h4>Record in the background</h4><p class="m">An iPhone only lets apps from the App Store record while they're closed, so Google Maps does this part.</p>${TRHOW}<p class="row"><button class="b go" type="button" id="tr-file">Choose a Timeline file</button></p><p class="m" id="tr-say" role="status"></p><h4>Record while Trip Hub is open</h4><label class="ck"><input type="checkbox" id="tr-on"${trOn()?' checked':''}><span>During a trip, note where we are whenever Trip Hub is on the screen</span></label><h4>Show where you are on the map</h4><p class="m">On a trip, press <b>Track this trip</b> on Home. Your trip maps get a live dot, your stops check themselves off, and your path is noted here too.</p>${lvShareBox('lv-sh2')}<h4>What's kept</h4><p class="m">${n?`This device has locations for ${pl(n,'day')} of your trips.`:'No locations are saved on this device.'} The path stays here, outside your shared account and your backups. Only the stops you add to a day are shared.</p>${n?'<p class="row"><button class="b del" type="button" id="tr-clr">Erase the locations on this device</button></p>':''}`;
}
const TRACT={'tr-x':()=>{TR=null;$('trd').close();if(['trip','build','home'].includes(view))render()},'tr-file':()=>$('tr-f').click(),'tr-add':()=>trAdd(),
  'tr-clr':()=>sure('Erase these locations?','The stops you already added to your days stay. This only removes the recorded trail from this device.',async()=>{const K=Object.keys(TRL.days);TRL.days={};TRL.last=null;await idb.many(K.map(d=>['docs',trKey(d)])).catch(()=>{});trSet();toast('Locations erased.')},'Erase')};
function trClick(D){if(D.trt){trOpen(D.trt);return true}if(D.trd){trPick(D.trd);return true}if(D.trc!==undefined||D.trn!==undefined||D.trk!==undefined)return false;return false}
document.addEventListener('change',e=>{const D=e.target.dataset;if(e.target.id==='tr-on'){gset('next27trk',e.target.checked?'1':'');trLive()}else if(e.target.id==='tr-f'){const f=[...e.target.files];e.target.value='';trFiles(f,m=>{const s=$('trd').open?document.querySelector('#trd #tr-say'):$('tr-say');if(s)s.textContent=m})}else if(D.trc!==undefined&&TR?.S){TR.S[D.trc].on=e.target.checked;if(e.target.checked&&!TR.S[D.trc].name.trim())$('trn-'+D.trc).focus();trSay()}else if(D.trk!==undefined&&TR?.S)TR.S[D.trk].c=e.target.value});
document.addEventListener('input',e=>{const i=e.target.dataset?.trn;if(i===undefined||!TR?.S)return;const r=TR.S[i],was=r.name.trim();r.name=e.target.value;r.typed=true;if(!was&&r.name.trim()){r.on=true;$('trc-'+i).checked=true}trSay()});
async function trLoad(){try{for(const k of await idb.keys('docs'))if(k.startsWith('trl/')){const r=await idb.get('docs',k);if(r?.d)TRL.days[r.d]=r}}catch{}if(Object.keys(TRL.days).length&&view==='home'&&!openDlg())render();trLive()}
