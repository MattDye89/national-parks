// Hotels, campgrounds, sights and food near a stop. The data is OpenStreetMap, asked through the public Overpass service.
// A search runs only when someone presses Search, and answers are kept until the page closes, to stay well inside its fair-use limits.
const OVER='https://overpass-api.de/api/interpreter';
const KP={state:['State parks','State park',['name~"State (Park|Beach|Natural|Recreation|Historic|Reserve|Scenic)"][leisure','name~"State (Park|Beach|Natural|Recreation|Historic|Reserve|Scenic)"][boundary']],hist:['Historic sites and monuments','National monument or historic site',['name~"National (Monument|Memorial|Historic|Historical|Battlefield|Military|Seashore|Lakeshore|Recreation Area)"][boundary','name~"National (Monument|Memorial|Historic|Historical|Battlefield|Military|Seashore|Lakeshore|Recreation Area)"][leisure']],beach:['Beaches','Beach',['natural=beach']],hotel:['Hotels','Hotel or lodge',['tourism~"^(hotel|motel|guest_house|hostel|chalet)$"']],camp:['Campgrounds','Campground',['tourism~"^(camp_site|caravan_site)$"']],poi:['Points of interest','Point of interest',['tourism~"^(attraction|viewpoint|museum|zoo|aquarium|theme_park)$"','historic~"^(monument|memorial|ruins|fort|archaeological_site|battlefield)$"','natural~"^(hot_spring|geyser|arch|cave_entrance)$"','waterway=waterfall']],food:['Food','Food',['amenity~"^(restaurant|cafe|fast_food)$"']],hike:['Trails','Trail',null],town:['Towns','Town',null],shop:['Shops','Shop',null]};
const KORD=['hotel','camp','state','hist','poi','beach','food'];
const pf={at:'',kind:'hotel',mi:'25',q:'',res:null,n:30,busy:null,err:'',full:false},pcache=new Map(),PMAX=700;
const mapLink=x=>`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(x.n+' '+x.lat+','+x.lon)}`;
const KIND1={hotel:'Hotel',motel:'Motel',guest_house:'Guest house',hostel:'Hostel',chalet:'Cabin',camp_site:'Campground',caravan_site:'RV park',attraction:'Attraction',viewpoint:'Viewpoint',museum:'Museum',zoo:'Zoo',aquarium:'Aquarium',theme_park:'Theme park',restaurant:'Restaurant',cafe:'Cafe',fast_food:'Quick food',waterfall:'Waterfall',hot_spring:'Hot spring',geyser:'Geyser',arch:'Arch',cave_entrance:'Cave',archaeological_site:'Archaeological site'};
function placesOpen(k){
  const L=(tr<0?plan().trips:[plan().trips[tr]]).flatMap(t=>t.stops);if(!L.length){toast('Add a stop first, then search near it.');return}
  $('pf-at').innerHTML=L.map(s=>`<option value="${s.k}">${E(s.n)}</option>`).join('');const want=k||sel;pf.at=L.some(s=>s.k===want)?want:L[0].k;$('pf-at').value=pf.at;pf.res=null;pf.err='';placesShow();$('fdlg').showModal();
}
async function placesSearch(){
  const f=find(pf.at);if(!f)return;const s=f.s,ck=[pf.kind,pf.mi,s.lat.toFixed(3),s.lon.toFixed(3)].join();pf.n=30;pf.err='';
  if(pcache.has(ck)){Object.assign(pf,pcache.get(ck));placesShow();return}
  if(!navigator.onLine){pf.err='You\'re offline. Search again when you\'re connected.';placesShow();return}
  pf.busy?.abort();const c=pf.busy=new AbortController(),T=setTimeout(()=>c.abort(),30000);pf.res=null;placesShow();
  try{const near=`(around:${Math.round(pf.mi*1609)},${s.lat},${s.lon})`,ql=`[out:json][timeout:25];(${KP[pf.kind][2].map(x=>`nwr[${x}][name]${near};`).join('')});out center tags ${PMAX};`;
    const r=await fetch(OVER,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:'data='+encodeURIComponent(ql),signal:c.signal});if(!r.ok)throw Error(r.status);
    const j=await r.json();if(/error|timed out/i.test(j.remark||'')&&!j.elements?.length)throw Error(504);const out=[];
    for(const e of j.elements||[]){const g=e.tags||{},lat=e.lat??e.center?.lat,lon=e.lon??e.center?.lon;if(!Number.isFinite(lat)||!Number.isFinite(lon)||!g.name)continue;const u=str(g.website||g['contact:website']||g.url,500).replace(/^http:/,'https:');
      out.push({id:e.type[0]+e.id,n:str(g.name,80),c:pf.kind,lat:+lat.toFixed(5),lon:+lon.toFixed(5),url:web(u),t:KIND1[g.tourism]||KIND1[g.amenity]||KIND1[g.waterway]||KIND1[g.natural]||KIND1[g.historic]||(g.historic?'Historic site':KP[pf.kind][1]),op:str(g.operator,60),rs:/required/.test(g.reservation||''),mi:crow(s,{lat,lon})})}
    out.sort((a,b)=>a.mi-b.mi);const res=out.filter((x,i)=>!out.slice(Math.max(0,i-12),i).some(y=>y.n===x.n&&crow(x,y)<.4)),v={res,full:(j.elements||[]).length>=PMAX};pcache.set(ck,v);if(pf.busy===c)Object.assign(pf,v)}
  catch(e){if(pf.busy===c)pf.err=e.name==='AbortError'?'That took too long. Try a smaller distance.':/429|504/.test(e.message)?'The map service is busy. Wait a minute, then search again.':'Could not reach the map service. Try again shortly.'}
  finally{clearTimeout(T);if(pf.busy===c)pf.busy=null}
  placesShow();
}
function placesShow(){
  $('pf-kinds').innerHTML=KORD.map(k=>[k,KP[k]]).map(([k,v])=>`<button class="chip${pf.kind===k?' on':''}" type="button" data-pk="${k}" aria-pressed="${pf.kind===k}">${v[0]}</button>`).join('');
  $('pfgo').disabled=!!pf.busy||HOSTED;$('pf-msg').textContent=HOSTED?'This search works on your own site. Claude blocks outside data here.':pf.err||(pf.busy?'Searching':'');
  const f=find(pf.at),have=f?.s.x||{},w=pf.q.trim().toLowerCase(),L=(pf.res||[]).filter(x=>!w||x.n.toLowerCase().includes(w)||x.op.toLowerCase().includes(w));$('pf-ql').hidden=!pf.res?.length;
  $('pf-out').innerHTML=!pf.res?'':!L.length?`<p>${pf.res.length?'No names match that.':'Nothing found. Try a longer distance.'}</p>`:`<p class="m">${pl(L.length,'place')}, closest first.${pf.full?' There are more than this search can hold, so some are missing. Try a shorter distance.':''}</p>`+L.slice(0,pf.n).map((x,i)=>`<div class="pr"><div><b>${E(x.n)}</b><p class="m">${[x.t,(x.mi<10?x.mi.toFixed(1):Math.round(x.mi))+' miles away',x.op&&x.c==='camp'?x.op:'',x.rs?'Reservation required':''].filter(Boolean).map(E).join(', ')}</p><p class="m">${x.url?`<a href="${E(x.url)}" target="_blank" rel="noopener noreferrer">Website</a> `:''}<a href="${mapLink(x)}" target="_blank" rel="noopener">Google Maps</a></p></div><p class="row">${have[x.id]?'<span class="tg">Saved</span>':`<button class="b sm" data-psave="${x.id}">Save to this stop</button>`}<button class="b sm" data-pstop="${x.id}">Add as a stop</button></p></div>`).join('')+(L.length>pf.n?'<p><button class="b" id="pfmore">Show more</button></p>':'');
}
const pick2=id=>pf.res?.find(x=>x.id===id);
// What you've saved at a stop
const placeList=(s,r)=>{const L=Object.entries(s.x||{}).sort((a,b)=>KORD.indexOf(a[1].c)-KORD.indexOf(b[1].c)||a[1].n.localeCompare(b[1].n));
  return `<div class="pls"><div class="phead"><h3>Lodging and places here</h3><button class="b sm go" data-pfind="${s.k}">Find hotels, campgrounds and sights</button></div>${L.length?L.map(([i,x])=>`<div class="pr"><div><b>${E(x.n)}</b><p class="m">${KP[x.c][1]} ${x.url?`<a href="${E(x.url)}" target="_blank" rel="noopener noreferrer">Website</a> `:''}<a href="${mapLink(x)}" target="_blank" rel="noopener">Google Maps</a></p></div><p class="row">${x.c==='hotel'||x.c==='camp'?`<button class="b sm" data-pbook="${s.k}:${i}">Add reservation</button>`:''}<button class="rm" data-pdrop="${s.k}:${i}" aria-label="Remove ${E(x.n)}">Remove</button></p></div>`).join(''):'<p class="m">Nothing saved yet.</p>'}</div>`};
const placeTags=s=>(PARKS[s.id]?'':`<span class="tg n">${s.c?KP[s.c][1]:'Stop'}</span>`)+Object.values(s.x||{}).filter(x=>x.c==='hotel'||x.c==='camp').slice(0,2).map(x=>`<span class="tg n">Stay: ${E(x.n)}</span>`).join('')+((n=>n?`<span class="tg n">${pl(n,'place')} saved</span>`:'')(Object.values(s.x||{}).filter(x=>x.c!=='hotel'&&x.c!=='camp').length));
function placeClick(b,D){
  if(D.pfind){placesOpen(D.pfind);return true}
  if(D.pk){if(pf.kind!==D.pk){pf.busy?.abort();pf.busy=null;pf.kind=D.pk;pf.res=null;pf.err='';if(D.pk==='food'&&+pf.mi>10)$('pf-mi').value=pf.mi='10';placesShow()}return true}
  if(D.psave){const x=pick2(D.psave),f=find(pf.at);if(!x||!f)return true;if(Object.keys(f.s.x||{}).length>=30){toast('A stop holds up to 30 places.');return true}commit(()=>{const s=find(pf.at).s;s.x={...s.x,[x.id]:{n:x.n,c:x.c,lat:x.lat,lon:x.lon,url:x.url}}});toast(`${x.n} saved to ${f.s.n}.`);placesShow();return true}
  if(D.pstop){const x=pick2(D.pstop),f=find(pf.at);if(!x||!f)return true;const i=f.i;commit(p=>{const t=p.trips[i],s={...mk({id:'x'+x.id,n:x.n.slice(0,60),lat:x.lat,lon:x.lon}),d:1,c:x.c};if(x.url)s.x={[x.id]:{n:x.n,c:x.c,lat:x.lat,lon:x.lon,url:x.url}};insert(t,best(t,s)[0],s)},true);toast(`${x.n} is now a stop on ${plan().trips[i].name}, with one day.`,true);placesShow();return true}
  if(D.pdrop){const [k,i]=D.pdrop.split(':'),n=find(k)?.s.x?.[i]?.n;if(n){commit(()=>{const s=find(k).s,x={...s.x};delete x[i];if(Object.keys(x).length)s.x=x;else delete s.x});toast(n+' removed.',true)}return true}
  if(D.pbook){const [k,i]=D.pbook.split(':'),f=find(k),x=f?.s.x?.[i];if(x){const r=calc(f.t).rows[f.j];openStay(null,{kind:x.c==='camp'?'Campsite':'Lodging',name:x.n,url:x.url,start:iso(r.a),end:iso(r.b),park:PARKS[f.s.id]?f.s.id:'',trip:cur})}return true}
  return false;
}
const PLACT={pfb:()=>placesOpen(),pfgo:()=>placesSearch(),pfx:()=>{pf.busy?.abort();$('fdlg').close()},pfmore:()=>{pf.n+=30;placesShow()}};
function placeChange(x){if(x.id==='pf-at'||x.id==='pf-mi'){pf[x.id.slice(3)]=x.value;pf.busy?.abort();pf.busy=null;pf.res=null;pf.err='';placesShow();return true}return /^pf-/.test(x.id)}
function placeInit(){$('pf-q').addEventListener('input',e=>{pf.q=e.target.value;pf.n=30;placesShow()})}
