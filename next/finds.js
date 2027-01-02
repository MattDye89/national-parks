// Good places to stop, see, hike and stay, gathered from four free sources and ranked together:
//   the Park Service (its sites, activities, campgrounds), Wikivoyage's travel guides, Wikipedia (how often each place is looked up) and OpenStreetMap.
// Answers are kept on this device for a month, so each drive or park is only looked up once.
const FK='parks27finds',WP='https://en.wikipedia.org/w/api.php?origin=*&format=json&formatversion=2&action=query',WV='https://en.wikivoyage.org/w/api.php?origin=*&format=json&formatversion=2&action=query';
let FI={};try{FI=JSON.parse(localStorage.getItem(FK)||'{}')||{}}catch{}
const fbusy=new Set(),ffail=new Map(),fkeep=()=>{const K=Object.keys(FI).sort((a,b)=>FI[a].t-FI[b].t);while(K.length>70)delete FI[K.shift()];try{localStorage.setItem(FK,JSON.stringify(FI))}catch{for(const k of K.slice(0,20))delete FI[k];try{localStorage.setItem(FK,JSON.stringify(FI))}catch{}}};
// Wikipedia and Wikivoyage turn away bursts, so their questions go two at a time and wait a little before trying again
const wlane={n:0,q:[]},wturn=()=>new Promise(r=>{if(wlane.n<2){wlane.n++;r()}else wlane.q.push(r)}),wdone=()=>{const f=wlane.q.shift();if(f)f();else wlane.n--};
const grab=async u=>{if(!/\.wiki(pedia|voyage)\.org/.test(u))return grab1(u);await wturn();try{for(let i=0;;i++)try{return await grab1(u)}catch(e){if(i>1||!navigator.onLine)throw e;await new Promise(r=>setTimeout(r,[1500,5000][i]))}}finally{wdone()}};
const grab1=async u=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),15000);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw Error(r.status);return await r.json()}finally{clearTimeout(t)}};
// Keeps what we ask for: things to visit, not houses, towns or schools
const BOX='hastemplate:"Infobox protected area|Infobox museum|Infobox NRHP|Infobox waterfall|Infobox attraction|Infobox landform|Infobox mountain|Infobox park|Infobox lighthouse|Infobox cave|Infobox zoo|Infobox archaeological site|Infobox amusement park|Infobox bridge|Infobox spring|Infobox monument|Infobox dam|Infobox historic site"';
const DULL=/\b(house|church|school|cemetery|courthouse|district|building|hotel|apartments?|farm(stead)?|ranch house|residence|city|town|village|county|community|census|airport|river|creek|former|ghost|high school|university|college|railway station|train station|theat(re|er)|bank|jail|post office|library|mine|company|battle|war|crash|killing|murder|massacre|prison|power plant|dam)\b/i;
const PLUS=/national (monument|historic|memorial|recreation|seashore|lakeshore|forest)|state park|state beach|state natural|state historic|waterfall|\barch\b|cave|caverns?|canyon|museum|lighthouse|scenic|hot spring|geyser|overlook|gardens?|observatory|petroglyph|pueblo|dunes?|crater|volcan|gorge|falls\b/i;
const kindFrom=(n,d='')=>{const x=n+' '+d;return /national (monument|historic|memorial|battlefield|military)|\bfort\b|petroglyph|pueblo|mission\b/i.test(x)?'hist':/state (park|beach|natural|recreation|historic|forest|preserve)/i.test(x)?'state':/\bbeach\b/i.test(n)?'beach':/\b(trail|hike|loop trail)\b/i.test(n)?'hike':/\b(tour|cruise|rafting|boat trip|horseback|train ride|scenic railroad)\b/i.test(n)?'tour':'poi'};
async function wikiNear(p,km,limit=40){
  const U=WP+`&generator=search&gsrlimit=${limit}&gsrsort=incoming_links_desc&gsrsearch=${encodeURIComponent(`nearcoord:${km}km,${p.lat.toFixed(3)},${p.lon.toFixed(3)} ${BOX}`)}&prop=coordinates|description|pageviews&pvipdays=30&colimit=max`,out=[],j=await grab(U);
  // The lookup counts come a few pages at a time. Any still missing are judged by how many other articles mention the place
  for(let c=j.continue,i=0;c&&i<5;i++){let k;try{k=await grab(U+Object.entries(c).map(([a,b])=>`&${a}=${encodeURIComponent(b)}`).join(''))}catch{break}for(const g of k.query?.pages||[]){const o=j.query?.pages?.find(x=>x.pageid===g.pageid);if(o&&g.pageviews)o.pageviews??=g.pageviews}c=k.continue}
  for(const g of j.query?.pages||[]){const c=g.coordinates?.[0];if(!c||/^List of|\bNational Park\b(?! and Preserve)$/.test(g.title))continue;const v=Object.values(g.pageviews||{}).reduce((a,b)=>a+(b||0),0),d=str(g.description,160),star=PLUS.test(g.title+' '+d);if(DULL.test(g.title+' '+d)&&!star&&v<6000||/historic place/i.test(d)&&v<250&&!star)continue;
    out.push({n:str(g.title.replace(/ \([^)]*\)$/,''),80),c:kindFrom(g.title,d),lat:+c.lat.toFixed(5),lon:+c.lon.toFixed(5),d:/historic place/i.test(d)?'':d,v,s:Math.sqrt(g.pageviews?v:9000/((g.index||20)+1))*(star?1.35:/mountain|summit|peak|mesa|butte|hill/i.test(d)?.45:.8),u:'https://en.wikipedia.org/wiki/'+encodeURIComponent(g.title.replace(/ /g,'_')),src:'Wikipedia'})}
  return out;
}
const unwiki=s=>{let p;do{p=s;s=s.replace(/\{\{[^{}]*\}\}/g,'')}while(s!==p);return s.replace(/<ref[\s\S]*?(<\/ref>|\/>)/g,'').replace(/<[^>]+>/g,'').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g,'$1').replace(/\[https?:\S+ ?([^\]]*)\]/g,'$1').replace(/'{2,}/g,'').replace(/\s+/g,' ').trim()},short=(s,n=170)=>{s=s.trim();if(s.length<=n)return s;const c=s.slice(0,n),i=Math.max(c.lastIndexOf('. '),c.lastIndexOf('! '));return i>60?c.slice(0,i+1):c.slice(0,c.lastIndexOf(' '))+'…'};
// Reads the See, Do and Sleep listings out of a travel guide page
function listings(title,txt){
  const out=[];for(const m of txt.matchAll(/\{\{\s*(see|do|sleep|listing)\s*[|\n]/gi)){let i=m.index+2,dep=1;while(i<txt.length&&dep){if(txt.startsWith('{{',i)){dep++;i+=2}else if(txt.startsWith('}}',i)){dep--;i+=2}else i++}
    const b=txt.slice(m.index+2,i-2),f=k=>{const q=b.match(new RegExp('\\|\\s*'+k+'\\s*=([\\s\\S]*?)(?=\\n?\\s*\\|\\s*[a-z]+\\s*=|$)','i'));return q?q[1].trim():''},n=unwiki(f('name')),lat=parseFloat(f('lat')),lon=parseFloat(f('long')),k=m[1].toLowerCase();if(!n||k==='listing'&&!/^(see|do|sleep)$/i.test(f('type')))continue;const kd=k==='listing'?f('type').toLowerCase():k;
    out.push({n:str(n,80),c:kd==='sleep'?(/camp|rv park/i.test(n)?'camp':'hotel'):kindFrom(n),lat:Number.isFinite(lat)&&Math.abs(lat)<=90?+lat.toFixed(5):null,lon:Number.isFinite(lon)&&Math.abs(lon)<=180?+lon.toFixed(5):null,d:short(unwiki(f('content'))),u:'https://en.wikivoyage.org/wiki/'+encodeURIComponent(title.replace(/ /g,'_')),w:web(f('url').replace(/^http:/,'https:')),src:'Wikivoyage',v:0,s:kd==='see'?30:26,...(kd==='do'?{a:'do'}:{}),sleep:kd==='sleep'})}
  return out;
}
async function guidePages(T){const o=[];for(let i=0;i<T.length;i+=10){const j=await grab(WV+'&redirects=1&prop=revisions&rvprop=content&rvslots=main&titles='+T.slice(i,i+10).map(encodeURIComponent).join('|'));for(const p of j.query?.pages||[]){const c=p.revisions?.[0]?.slots?.main?.content;if(c)o.push(...listings(p.title,c))}}return o}
// Good things within a short drive of where you're staying: sights, museums, outdoors and things to take part in
const DOMI=20,DOK=[['','Everything'],['hist','Museums and history'],['out','Outdoors'],['act','Activities'],['see','Sights']];let doK='';
const doKind=x=>x.a==='do'||x.c==='tour'?'act':['state','beach','hike'].includes(x.c)||/garden|park\b|waterfall|falls\b|lake|\btrail|zoo|forest|arboretum|canyon|cave/i.test(x.n)?'out':x.c==='hist'||/museum|gallery|memorial|monument|histor/i.test(x.n+' '+(x.d||''))?'hist':'see';
async function doFinds(s){
  const id='d'+s.lat.toFixed(2)+','+s.lon.toFixed(2);if(FI[id])return FI[id].L;const raw=[];let bad=0;
  for(const c in AREA)if(!PARKS[c]){const p=SITE1(c);if(crow(p,s)<DOMI)raw.push({n:AREA[c].n.replace(/\s+/g,' '),c:'hist',...p,d:'A National Park Service site',v:0,s:44,u:NPS(c),src:'National Park Service'})}
  if(navigator.onLine&&!HOSTED)await Promise.all([wikiNear(s,26,50).then(L=>raw.push(...L),()=>bad++),guidesNear(s,20).then(T=>guidePages([...new Set([s.n.split(',')[0],...T])].slice(0,14))).then(L=>raw.push(...L.filter(x=>!x.sleep&&x.lat!==null)),()=>bad++)]);
  const pk=PARKS[s.id]?s.id:'',L=blend(raw.map(x=>({...x,mi:crow(s,x)})).filter(x=>x.mi<=DOMI&&flat(x.n)!==flat(s.n)&&(!pk||unitAt(x.lat,x.lon)?.park!==pk))).map(x=>({...x,s:x.s/(1+x.mi/16)})).sort((a,b)=>b.s-a.s),out=[];
  // Each kind gets a share, so a city full of museums still has something outdoors
  for(const k of ['hist','out','act','see'])out.push(...L.filter(x=>doKind(x)===k).slice(0,14));
  const o=out.sort((a,b)=>b.s-a.s).map(({n,c,lat,lon,d,v,u,w,src,a,mi,s})=>({n,c,lat,lon,d,v,u,w,src,...(a?{a}:{}),dm:+mi.toFixed(1),s:Math.round(s)}));if(!bad&&!HOSTED&&navigator.onLine){FI[id]={t:Date.now(),L:o};fkeep()}return o;
}
const guidesNear=async(p,km)=>{const j=await grab(WV+`&generator=search&gsrlimit=12&gsrsearch=${encodeURIComponent(`nearcoord:${km}km,${p.lat.toFixed(3)},${p.lon.toFixed(3)}`)}&prop=info`);return (j.query?.pages||[]).map(p=>p.title)};
// The same place from two sources becomes one, with both scores
function blend(L){const o=[];for(const x of L){const k=flat(x.n),y=o.find(y=>flat(y.n)===k||x.lat!==null&&y.lat!==null&&crow(x,y)<.35&&(flat(y.n).includes(k)||k.includes(flat(y.n))));if(!y){o.push({...x});continue}y.s=Math.max(y.s,x.s)+12;y.v=Math.max(y.v,x.v);if(!y.d||x.src==='Wikivoyage'&&x.d)y.d=x.d||y.d;y.src=[...new Set([...y.src.split(', '),...x.src.split(', ')])].join(', ');y.w=y.w||x.w;y.lat??=x.lat;y.lon??=x.lon;if(x.c!=='poi'&&y.c==='poi')y.c=x.c}return o}

/* ---------- along a drive ---------- */
const SITE1=c=>{const b=box(AREA[c]);return {lat:(b[1]+b[3])/2,lon:(b[0]+b[2])/2}};
const wayKey=(D,L)=>'w'+rkey([L.L[0],L.L.at(-1)])+'|'+Math.round(L.C.at(-1));
async function wayFinds(D){
  const W=await wayLine(D);if(!W||W.L.length<2)return [];const k=wayKey(D,W);D.r.l.fk=k;if(FI[k])return FI[k].L;
  const n=W.C.at(-1),m=Math.min(14,Math.max(2,Math.round(n/38)+1)),P=Array.from({length:m},(_,i)=>{const w=n*(i+(m>2?.15:0))/(m-1+(m>2?.3:0)),j=W.C.findIndex(c=>c>=w-1e-9);return W.L[j<0?W.L.length-1:j]}),raw=[],T=new Set();let bad=0;
  // Park Service sites come from the outlines saved in this app, so they show even with no signal
  for(const c in AREA)if(!PARKS[c]){const p=SITE1(c);if(!P.some(q=>Math.abs(q.lat-p.lat)<1.2&&Math.abs(q.lon-p.lon)<1.5))continue;raw.push({n:AREA[c].n.replace(/\s+/g,' '),c:'hist',...p,d:'A National Park Service site',v:0,s:46,u:NPS(c),src:'National Park Service'})}
  if(navigator.onLine&&!HOSTED){await pool(P,3,async p=>{try{raw.push(...await wikiNear(p,34))}catch{bad++}try{(await guidesNear(p,34)).forEach(t=>T.add(t))}catch{bad++}});try{raw.push(...(await guidePages([...T].slice(0,50))).filter(x=>!x.sleep&&x.lat!==null))}catch{bad++}}
  const parks=new Set([D.r.s.id,D.t.stops[D.r.i-1]?.id].filter(k=>PARKS[k])),L=blend(raw.map(x=>({...x,...along(W,x)})).filter(x=>x.mi<=22&&x.at>4&&x.at<n*1.15-3&&!parks.has(unitAt(x.lat,x.lon)?.park))).map(x=>({...x,s:x.s/(1+x.mi/11)})).sort((a,b)=>b.s-a.s);
  // Spread them out, so one busy town doesn't take every place
  const pick=[],cap2=Math.max(3,Math.ceil(24/m*1.4));for(const x of L){if(pick.length>=24)break;if(pick.filter(y=>Math.abs(y.at-x.at)<n/m).length<cap2)pick.push(x)}
  const out=pick.map(({n,c,lat,lon,d,v,u,w,src,mi,at,s})=>({n,c,lat,lon,d,v,u,w,src,mi:+mi.toFixed(1),at:Math.round(at),s:Math.round(s)}));if(!bad&&!HOSTED&&navigator.onLine){FI[k]={t:Date.now(),L:out};fkeep()}return out;
}
/* ---------- in a park ---------- */
const NPT=a=>a.some(x=>/hik|walk/i.test(x))?'hike':a.some(x=>/tour|boat|horse|raft|train|guided|snorkel|scuba/i.test(x))?'tour':'poi',hrsOf=s=>{const m=String(s||'').match(/([\d.]+)(?:\s*-\s*([\d.]+))?\s*(minute|hour|day)/i);if(!m)return 0;const v=((+m[1])+(+(m[2]||m[1])))/2;return q4(/min/i.test(m[3])?v/60:/day/i.test(m[3])?v*8:v)};
async function parkFinds(k){
  const id='p'+k+(SET.nps&&!HOSTED?'+':'');if(FI[id])return FI[id].L;const p=PARKS[k],raw=[];let ok=0,miss1=0;if(HOSTED||!navigator.onLine)return [];
  const jobs=[guidePages([p.n+(k==='redw'?' National and State Parks':k==='npsa'?'':' National Park')]).then(L=>{raw.push(...L);ok++}),wikiNear(p,45,50).then(L=>{raw.push(...L.filter(x=>unitAt(x.lat,x.lon)?.park===k||crow(x,p)<30&&PLUS.test(x.n+' '+x.d)));ok++})];
  if(SET.nps){jobs.push(npsGet(`thingstodo?parkCode=${code(k)}&limit=60`).then(j=>{for(const x of j.data||[]){const a=(x.activities||[]).map(y=>y.name),lat=coord(x.latitude,90),lon=coord(x.longitude,180);raw.push({n:str(x.title,80),c:NPT(a),lat,lon,d:short(str(x.shortDescription,500)),v:0,s:42,u:web(x.url)||NPS(k),src:'National Park Service',hr:hrsOf(x.duration),rs:x.isReservationRequired==='true'})}ok++}),
    npsGet(`tours?parkCode=${code(k)}&limit=30`).then(j=>{for(const x of j.data||[])raw.push({n:str(x.title,80),c:'tour',lat:null,lon:null,d:short(str(x.description,500).replace(/<[^>]+>/g,' ')),v:0,s:34,u:NPS(k),src:'National Park Service',hr:hrsOf(`${x.durationMin||''}-${x.durationMax||x.durationMin||''} ${x.durationUnit==='m'?'minutes':'hours'}`)})}),
    npsGet(`campgrounds?parkCode=${code(k)}&limit=40`).then(j=>{for(const x of j.data||[])raw.push({n:str(x.name,80),c:'camp',lat:coord(x.latitude,90),lon:coord(x.longitude,180),d:[x.fees?.[0]?.cost>0?`$${N(+x.fees[0].cost)} a night`:'',+x.campsites?.totalSites?x.campsites.totalSites+' sites':'',+x.numberOfSitesReservable?'can be reserved':'first come, first served'].filter(Boolean).join(', '),v:0,s:40,u:web(x.reservationUrl)||web(x.url)||NPS(k),src:'National Park Service',sleep:true})}))}
  await Promise.all(jobs.map(j=>j.catch(()=>{miss1++})));const L=blend(raw.filter(x=>flat(x.n)!==flat(p.n))).sort((a,b)=>b.s-a.s),g=f=>L.filter(f),out=[...g(x=>!x.sleep&&x.c==='hike').slice(0,16),...g(x=>!x.sleep&&x.c==='tour').slice(0,14),...g(x=>!x.sleep&&x.c!=='hike'&&x.c!=='tour').slice(0,22),...g(x=>x.sleep).slice(0,16)].map(({n,c,lat,lon,d,v,u,w,src,hr,rs,sleep,s})=>({n,c,lat,lon,d,v,u,w,src,...(hr?{hr}:{}),...(rs?{rs}:{}),...(sleep?{sleep}:{}),s:Math.round(s)}));
  if(ok&&!miss1){FI[id]={t:Date.now(),L:out};fkeep()}return out;
}
for(const k in FI)if(!FI[k]?.L||Date.now()-FI[k].t>30*864e5)delete FI[k];

/* ---------- showing them on a day ---------- */
// A day spent around one place: you're already there, or the drive in or out is short
const stayDay=D=>D.kind==='stop'&&(D.w>0&&!D.last||!flyDay(D)&&!(D.last&&D.c.back.air)&&daySched(D).L.reduce((n,z)=>n+(z.h||0),0)<=3);
const findsFor=D=>{const way=D.kind!=='stop'||D.w===0||D.last,pk=D.kind==='stop'&&PARKS[D.r.s.id]?D.r.s.id:'';return {way:way&&!(D.kind==='stop'&&D.w===0&&D.r.l.air||D.last&&D.c.back.air)||D.kind==='drive',pk}};
let shown={way:[],park:[],near:[],day:''},fopen='';
async function loadFinds(D){
  const id=cur+D.id,f=findsFor(D);if(shown.day!==id)shown={day:id,way:null,park:null,near:null};if(fbusy.has(id))return;fbusy.add(id);
  try{const [w,p,q]=await Promise.all([f.way&&shown.way===null?wayFinds(D).catch(()=>[]):shown.way,f.pk&&shown.park===null?parkFinds(f.pk).catch(()=>[]):shown.park,stayDay(D)&&shown.near===null?doFinds(D.r.s).catch(()=>[]):shown.near]);if(shown.day!==id)return;const ch=shown.way!==w||shown.park!==p||shown.near!==q;shown.way=w||[];shown.park=p||[];shown.near=q||[];if(ch&&view==='days'&&cur+dk===id&&!document.activeElement?.closest?.('.itf,.dnl'))drawFinds(D);}
  finally{fbusy.delete(id)}
}
const onPlan=(D,x)=>Object.values(D.r.s.x||{}).some(y=>flat(y.n)===flat(x.n));
const findCard=(D,x,ref)=>{const has=onPlan(D,x);return `<li class="fc"><span class="fci" style="background:${KIND[x.c][2]}"></span><div><b>${E(x.n)}</b>${x.at!==undefined?`<p class="m">${x.mi<1?'Right on your way':`${Math.round(x.mi)} ${Math.round(x.mi)===1?'mile':'miles'} off your route`}, about ${x.at} miles in</p>`:x.dm!==undefined?`<p class="m">${x.dm<.5?'Right there':`${plain0(x.dm)} ${plain0(x.dm)===1?'mile':'miles'} from ${E(D.r.s.n)}`}</p>`:''}${x.d?`<p>${E(x.d)}</p>`:''}<p class="m">${[x.mm?`${x.mm} mi`:'',x.df||'',x.hr?`About ${dtxt(x.hr)}`:'',x.rs?'Needs a reservation':'',x.v>=100?`Looked up ${N(x.v)} times on Wikipedia last month`:''].filter(Boolean).map(E).join(', ')}</p><p class="m">${x.src?`${x.u?`<a href="${E(x.u)}" target="_blank" rel="noopener noreferrer">${E(x.src)}</a>`:E(x.src)} `:''}<a href="${mapLink(x)}" target="_blank" rel="noopener">Reviews and photos</a></p></div>${has?'<span class="tg">Added</span>':`<button class="b sm${x.sleep?' go':''}" data-find="${ref}">${x.sleep?'Stay here':'Add'}</button>`}</li>`};
// Everything the day editor can suggest, sorted into the questions you'd ask
function findGroups(D){
  const {pk,way}=findsFor(D),P=shown.park||[],W=shown.way||[],s=D.r.s,G=[];
  if(stayDay(D))G.push(['do','What to do',(shown.near||[]).map((x,i)=>[x,'d'+i]).filter(([x])=>!doK||doKind(x)===doK).slice(0,doK?14:24),doK?'Nothing of this kind nearby. Try another.':`Nothing well known within ${DOMI} miles.`]);
  if(way)G.push(['stop','Where to stop',W.map((x,i)=>[x,'w'+i]).slice(0,16).sort((a,b)=>a[0].at-b[0].at),shown.way===null?'Looking along your drive':'Nothing well known close to this drive.']);
  if(pk){const mine=parkIdeas(s),h0=mine.filter(x=>x.c==='hike').map((x,i)=>[{n:x.n,c:'hike',lat:null,lon:null,mm:x.mi,df:x.d,src:'',mi0:x.mi},'h'+i]),v0=mine.filter(x=>x.c!=='hike').map((x,i)=>[{n:x.n,c:'poi',lat:null,lon:null,src:'',d:'Known for'},'v'+i]),ref=P.map((x,i)=>[x,'p'+i]),dup=(L,x)=>L.some(y=>flat(y[0].n)===flat(x.n)||flat(y[0].n).includes(flat(x.n))||flat(x.n).includes(flat(y[0].n)));
    const tk=permits(D.r).filter(x=>x.ok).map(x=>[{n:x.p.n,c:'tour',lat:null,lon:null,d:`${x.p.cost}. ${x.p.how}`,u:x.p.url,src:x.p.go,rs:x.p.need},'t'+x.i]);const w1=P===null;
    G.push(['see','What to see',[...v0,...ref.filter(([x])=>!x.sleep&&x.c!=='hike'&&x.c!=='tour'&&!dup(v0,x))].slice(0,18),'Nothing more to suggest.'],['hike','Which hikes',[...h0,...ref.filter(([x])=>!x.sleep&&x.c==='hike'&&!dup(h0,x))].slice(0,16),'Nothing more to suggest.'],['tour','Tours and tickets',[...tk,...ref.filter(([x])=>!x.sleep&&x.c==='tour'&&!dup(tk,x))].slice(0,14),'No tours or tickets listed for your dates.'])}
  const beds=(pk?P:[]).map((x,i)=>[x,'p'+i]).filter(([x])=>x.sleep).slice(0,12);if(!(D.last||D.kind==='home'&&D.w===D.c.ret))G.push(['stay','Where to stay',beds,pk?'No places listed inside the park.':'']);
  return G;
}
function findsHtml(D){
  const G=findGroups(D);if(!G.some(g=>g[0]===fopen))fopen=G[0]?.[0]||'';const g=G.find(g=>g[0]===fopen);if(!g)return '';const wait=(shown.day!==cur+D.id||shown.way===null&&g[0]==='stop'||shown.near===null&&g[0]==='do'||shown.park===null&&g[0]!=='stop'&&g[0]!=='do'&&PARKS[D.r.s.id]&&D.kind==='stop')&&navigator.onLine&&!HOSTED,s=D.r.s,e=D.kind==='stop'?s:dayEnd(D),town=e.mid?'':e.n;
  return `<div class="row ftabs" role="group" aria-label="Ideas for this day">${G.map(x=>`<button class="b" data-ftab="${x[0]}" aria-pressed="${x[0]===fopen}">${x[1]}</button>`).join('')}</div>${g[0]==='stay'?staysPick(D):`${g[0]==='do'&&shown.near?.length?`<div class="row dok" role="group" aria-label="Kind">${DOK.filter(([k])=>!k||shown.near.some(x=>doKind(x)===k)).map(([k,t])=>`<button class="b sm" data-dok="${k}" aria-pressed="${k===doK}">${t}</button>`).join('')}</div>`:''}${g[0]==='stop'?'<p class="row"><button class="b sm" data-near="way">Search along the drive</button></p>':''}${g[2].length?`<ul class="fl2">${g[2].map(([x,r])=>findCard(D,x,r)).join('')}</ul>`:''}${wait?'<p class="m">Gathering ideas from travel guides</p>':!g[2].length&&g[3]?`<p class="m">${g[3]}</p>`:''}`}`;
}
const drawFinds=D=>{const el=$('dfinds');if(el){const y=el.querySelector('.fl2')?.scrollTop||0;el.innerHTML=findsHtml(D);const n=el.querySelector('.fl2');if(n)n.scrollTop=y;stayMount(D)}};
function findClick(D0){
  if(D0.dok!==undefined){doK=D0.dok;drawFinds(dayNow());return true}
  if(D0.ftab){fopen=D0.ftab;drawFinds(dayNow());return true}if(!D0.find)return false;
  const D=dayNow(),t=D0.find[0],hit=findGroups(D).flatMap(g=>g[2]).find(x=>x[1]===D0.find)?.[0];if(!hit)return true;const s=D.r.s;
  if(hit.sleep){const one=D.kind==='stop'&&D.w===0?{}:place4(D);commit(()=>{const q=find(s.k).s,X={...q.x};for(const i in X)if(bed(X[i])&&(one.w===undefined?X[i].w===undefined||X[i].w===0:X[i].w===one.w))delete X[i];q.x={...X,[newId()]:{n:hit.n,c:hit.c,lat:hit.lat,lon:hit.lon,...(hit.u?{url:hit.u}:{}),...one}}});toast(`Staying at ${hit.n}${one.w===undefined&&s.d>1?`, all ${s.d} nights`:''}.`,true);return true}
  addDay(D,hit.n,{c:hit.c,lat:hit.lat??null,lon:hit.lon??null,...(hit.w||hit.u?{url:hit.w||hit.u}:{}),...(hit.hr?{hr:Math.min(12,hit.hr)}:{}),...(hit.mi0?{mi:hit.mi0}:{}),...(hit.d&&hit.d!=='Known for'?{note:str(hit.d,300)}:{}),...(t==='w'&&D.kind==='stop'?{rt:D.w===0?1:2,o:Math.max(1,hit.at)}:t==='w'?{o:Math.max(1,hit.at)}:{})});return true;
}
