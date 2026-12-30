// Other Sights: every state park, historic site, beach, trail and point of interest in your log that isn't a national park.
// The list is built from your log entries and tagged photos each time, so it's always current. Photos and descriptions come from Wikipedia when you don't have your own.
const SGK=['state','hist','beach','poi','hike','tour'],SGC='parks27sights',sgf={k:'',q:''};let SGI={};try{SGI=JSON.parse(localStorage.getItem(SGC)||'{}')||{}}catch{}
for(const k in SGI)if(!SGI[k]?.t||Date.now()-SGI[k].t>(SGI[k].u?120:14)*864e5)delete SGI[k];
function sightList(){
  const by=new Map(),all=[...entries().map(e=>[e,1]),...Object.values(HUB.pics).map(e=>[e,0])];
  for(const [e,log] of all)for(const p of e.places){if(!SGK.includes(p.c)||PARKS_BY.has(flat(p.n.replace(/ National Park$/i,''))))continue;const k=flat(p.n);let L=by.get(k);if(!L)by.set(k,L=[]);
    let s=L.find(s=>s.lat===null||p.lat===null||crow(s,p)<6);if(!s){s={n:p.n,c:p.c,lat:p.lat,lon:p.lon,seen:[],own:[],day:[]};L.push(s)}if(s.lat===null&&p.lat!==null){s.lat=p.lat;s.lon=p.lon}
    if(!s.seen.some(x=>x.d===e.date))s.seen.push({d:e.date,id:log?e.id:''});else if(log){const x=s.seen.find(x=>x.d===e.date);x.id=x.id||e.id}
    if(log){if(!s.say&&e.text){const T=plainTxt(e.text),i=T.length===e.text.length?findName(T,p.q||p.n):-1;if(i>=0)s.say=clauseAt(e.text,i)}if(e.photos.length)s.day.push([e,0])}else s.own.push([e,0])}
  const o=[...by.values()].flat();for(const s of o){s.seen.sort((a,b)=>b.d.localeCompare(a.d));s.key=flat(s.n)+(s.lat===null?'':'@'+s.lat.toFixed(1)+','+s.lon.toFixed(1))}
  return o.sort((a,b)=>b.seen[0].d.localeCompare(a.seen[0].d)||a.n.localeCompare(b.n));
}
// "In Olympic National Park, near Port Angeles, WA"
function sightAt(s){if(s.lat===null)return '';const u=unitAt(s.lat,s.lon)?.park;let b=null;for(const c of CITIES){if(Math.abs(c.lat-s.lat)>1.2||Math.abs(c.lon-s.lon)>1.6)continue;const d=crow(c,s);if(!b||d<b.d)b={d,n:c.n}}return [u?`In ${PARKS[u].n} National Park`:'',b?`${u?'near':'Near'} ${b.n}`:''].filter(Boolean).join(', ')}
const npsOf=s=>{const f=flat(s.n);for(const k in AREA)if(!PARKS[k]&&flat(AREA[k].n)===f)return NPS(k);return ''};
const sgWords=s=>plainTxt(s).replace(/\([^)]*\)/g,'').replace(/[^a-z0-9 ]/g,'').split(' ').filter(x=>x.length>2&&!/^(the|and|state|park)$/.test(x));
async function sightInfo(s){
  if(SGI[s.key]||HOSTED||!navigator.onLine)return SGI[s.key]||null;
  const ask=async q=>(await grab(WP+`&generator=search&gsrlimit=5&gsrsearch=${encodeURIComponent(q)}&prop=extracts|pageimages|description|coordinates&exintro=1&explaintext=1&exsentences=3&exlimit=max&piprop=thumbnail|name&pithumbsize=1280&pilimit=max&colimit=max`)).query?.pages||[],q=sgWords(s.n);
  let P=await ask(s.lat===null?s.n:`${s.n} nearcoord:15km,${s.lat.toFixed(3)},${s.lon.toFixed(3)}`);const fit=P=>P.map(p=>{const m=sgWords(p.title),h=q.filter(x=>m.includes(x)).length;return {p,m:q.length&&m.length?2*h/(q.length+m.length):plainTxt(p.title)===plainTxt(s.n)?1:0}}).filter(x=>x.m>=.66&&!/^List of/.test(x.p.title)).sort((a,b)=>b.m-a.m||(a.p.index||9)-(b.p.index||9))[0]?.p;
  let g=fit(P);if(!g&&s.lat!==null){P=await ask(`intitle:"${s.n.replace(/"/g,'')}"`);g=fit(P.filter(p=>{const c=p.coordinates?.[0];return c&&crow(s,c)<25}))}
  SGI[s.key]=g?{t:Date.now(),u:'https://en.wikipedia.org/wiki/'+encodeURIComponent(g.title.replace(/ /g,'_')),x:short(str(g.extract||g.description,900),200),i:/^https:\/\/[a-z]+\.wikimedia\.org\//.test(g.thumbnail?.source||'')?g.thumbnail.source:'',f:str(g.pageimage,200)}:{t:Date.now()};
  const K=Object.keys(SGI);if(K.length>600)delete SGI[K[0]];try{localStorage.setItem(SGC,JSON.stringify(SGI))}catch{}return SGI[s.key];
}
const sgScene=s=>`<div class="sgs">${ART(s.c)}</div>`;
const sgShots=s=>{const o=[...s.own,...s.day].map(([e,i])=>({id:e.photos[i].id,t:s.own.some(x=>x[0]===e)?s.n:ownLabel(e,e.photos[i]),d:e.photos[i].cap,c:longDate(toD(e.date))+(s.own.some(x=>x[0]===e)?'':', from that day')})),w=SGI[s.key];return [...(s.own.length?o:[]),...(w?.i?[{u:w.i,t:s.n,d:'',c:'Wikipedia',f:w.f}]:[]),...(s.own.length?[]:o)].filter((x,i,a)=>!x.id||a.findIndex(y=>y.id===x.id)===i)};
function sgPhoto(s){const x=sgShots(s)[0],i=sgL.indexOf(s);return x?`<button class="sgo" data-sgv="${i}" aria-label="Open photo of ${E(s.n)}">${x.id?shotImg(x):`<img src="${E(x.u)}" alt="${E(s.n)}" loading="lazy" data-sgimg="1">`}</button>${x.id&&!s.own.length?'<span class="sgcap">From that day</span>':x.f?`<a class="sgcap" href="https://en.wikipedia.org/wiki/File:${encodeURIComponent(x.f)}" target="_blank" rel="noopener">Wikipedia</a>`:''}`:sgScene(s)}
function sgText(s){const w=SGI[s.key];return `${w?.x?`<p>${E(w.x)}</p>`:''}${s.say?`<p class="jq">${E(s.say.length>220?s.say.slice(0,218)+'…':s.say)}</p>`:''}`}
function sgLinks(s){const w=SGI[s.key],n=npsOf(s),at=sightAt(s).replace(/^.*near /i,'');return `${n?`<a href="${E(n)}" target="_blank" rel="noopener">Park Service page</a>`:''}${w?.u?`<a href="${E(w.u)}" target="_blank" rel="noopener">Read about it</a>`:n?'':`<a href="https://www.google.com/search?q=${encodeURIComponent(s.n+' '+at)}" target="_blank" rel="noopener">Look it up</a>`}${s.lat!==null?`<a href="${mapLink(s)}" target="_blank" rel="noopener">Map</a>`:''}${s.seen[0].id?`<button class="lk" data-day="${s.seen[0].id}">See that day</button>`:''}`}
const sgWhen=s=>s.seen.length===1?'Visited '+longDate(toD(s.seen[0].d)):`Visited ${s.seen.length} days: ${s.seen.slice(0,4).map(x=>`${md(toD(x.d))}, ${x.d.slice(0,4)}`).join('; ')}`;
let sgL=[],sgO=null;
function sights(){
  sgL=sightList();const c={};for(const s of sgL)c[s.c]=(c[s.c]||0)+1;if(sgf.k&&!c[sgf.k])sgf.k='';const had=document.activeElement?.id==='sg-q';
  $('v-sights').innerHTML=`<div class="phead"><div><h2>Other Sights</h2><p>Everything in your Trip Log that isn't a national park.</p></div>${sgL.length?`<label>Find a place<input id="sg-q" type="search" autocomplete="off" value="${E(sgf.q)}"></label>`:''}</div>${sgL.length?`<div class="row" role="group" aria-label="Kind of place"><button class="chip${sgf.k?'':' on'}" data-sgk="" aria-pressed="${!sgf.k}">All (${sgL.length})</button>${SGK.filter(k=>c[k]).map(k=>`<button class="chip${sgf.k===k?' on':''}" data-sgk="${k}" aria-pressed="${sgf.k===k}">${KIND[k][0]} (${c[k]})</button>`).join('')}</div><div id="sgl"></div>`:'<div class="empty"><h3>Nothing here yet</h3><p>State parks, beaches, historic sites and other stops show up once you name them in a log entry.</p><p style="margin-top:12px"><button class="b go" data-newlog="">Write a log entry</button></p></div>'}`;
  sgDraw();if(had){const q=$('sg-q');q?.focus();q?.setSelectionRange(q.value.length,q.value.length)}
}
function sgDraw(){
  const el=$('sgl');if(!el)return;const q=plainTxt(sgf.q.trim()),L=sgL.map((s,i)=>[s,i]).filter(([s])=>(!sgf.k||s.c===sgf.k)&&(!q||plainTxt(s.n+' '+sightAt(s)).includes(q)));
  el.innerHTML=L.length?L.map(([s,i])=>`<article class="sgc" data-sg="${i}"><div class="sgp">${sgPhoto(s)}</div><div class="sgb"><p class="sgk"><i style="background:${KIND[s.c][2]}"></i>${KIND[s.c][1]}</p><h3>${E(s.n)}</h3><p class="m">${E(sightAt(s))}</p><p class="m">${E(sgWhen(s))}</p><div class="sgt">${sgText(s)}</div><p class="row sgr">${sgLinks(s)}</p></div></article>`).join(''):'<p class="m">No places match.</p>';hydrate();
  sgO?.disconnect();sgO=new IntersectionObserver(a=>{for(const x of a)if(x.isIntersecting){sgO.unobserve(x.target);const s=sgL[+x.target.dataset.sg];if(s&&!SGI[s.key])sightInfo(s).then(w=>{if(!w||!x.target.isConnected)return;x.target.querySelector('.sgp').innerHTML=sgPhoto(s);x.target.querySelector('.sgt').innerHTML=sgText(s);x.target.querySelector('.sgr').innerHTML=sgLinks(s);hydrate()}).catch(()=>{})}},{rootMargin:'300px'});el.querySelectorAll('.sgc').forEach(x=>sgO.observe(x));
}
function sightClick(D){if(D.sgk!==undefined){sgf.k=D.sgk;sights();return true}return false}
document.addEventListener('input',e=>{if(e.target.id==='sg-q'){sgf.q=e.target.value;clearTimeout(sgDraw.t);sgDraw.t=setTimeout(sgDraw,150)}});
// A picture that won't load gives way to the drawn scene
document.addEventListener('error',e=>{if(e.target.dataset?.sgimg){const c=e.target.closest('.sgc'),s=c&&sgL[+c.dataset.sg];if(s)e.target.closest('.sgp').innerHTML=sgScene(s)}},true);
