// Google's place search, behind every box where you name a place and the window for changing one.
// Suggestions come as you type. The Search button lists matches with numbered pins, and landmarks on Google's own map can be pressed.
// Google lets a place's ID be kept for good, but its map position for only 30 days. Each saved place keeps its ID, and positions are asked for again before then.
const GF={lib:null,tok:null,bad:'',now:()=>Math.floor(Date.now()/864e5)};
Object.assign(GS.cap,{type:2500,text:800,place:1500});
const gFind=()=>!HOSTED&&!!gkey()&&GS.bad!==gkey()&&GF.bad!==gkey()&&navigator.onLine;
async function gfLib(){if(!GF.lib){await gload(gkey());GF.lib=await google.maps.importLibrary('places')}return GF.lib}
// A refused key stays off until it's saved again. Anything else is only this once.
function gfFail(e){if(/denied|not.{0,20}(enabled|activated|authorized)|blocked|api.?key|billing/i.test((e?.code||'')+' '+(e?.message||e)))GF.bad=gkey();GF.why=e?.message==='cap'?'cap':'no'}
const gfWhy=()=>HOSTED||!navigator.onLine?'':!gkey()?'no key':GF.bad===gkey()||GS.bad===gkey()?'refused':GF.why||'';
const kindG=(T,n='')=>{const h=r=>T.some(v=>r.test(v));return h(/campground|rv_park|camping_cabin/)?'camp':h(/state_park/)||/State (Park|Beach|Natural|Recreation|Historic|Reserve|Scenic)/.test(n)?'state':h(/^(locality|postal_town|administrative_area_level_3|sublocality|neighborhood)$/)?'town':h(/lodging|hotel|motel|hostel|^inn$|bed_and_breakfast|resort/)?'hotel':h(/^beach$/)?'beach':h(/hiking/)||/ (Trail|Trailhead)$/.test(n)?'hike':h(/museum|histor|monument|memorial/)?'hist':h(/restaurant|cafe|coffee|bakery|^bar$|brewery|winery|ice_cream|meal_/)?'food':h(/store|market|shopping|gas_station|mall/)?'shop':h(/^(street_address|premise|subpremise|route|intersection|postal_code|plus_code)$/)&&!h(/point_of_interest|establishment/)?'':'poi'};
const gfSpot=(n,a,lat,lon,T,g,c,day)=>({n:str(n,80),a:str(a,160).replace(/, USA$/,''),lat:+lat.toFixed(5),lon:+lon.toFixed(5),k:kindG(T||[],n),g,gt:GF.now(),d:crow(c,{lat,lon}),near:day.map(x=>[crow(x,{lat,lon}),x.n]).sort((x,y)=>x[0]-y[0])[0]});
// As you type. These have no position yet: that's asked for once you choose one.
async function gType(q,c){
  if(!gUse('type'))throw Error('cap');const L=await gfLib(),at={lat:c.lat,lng:c.lon};GF.tok??=new L.AutocompleteSessionToken();
  const {suggestions}=await L.AutocompleteSuggestion.fetchAutocompleteSuggestions({input:q,sessionToken:GF.tok,locationBias:{center:at,radius:50000},origin:at,includedRegionCodes:['us','ca','mx']});GF.why='';
  return {g:true,bad:0,L:(suggestions||[]).map(s=>s.placePrediction).filter(Boolean).map(p=>{const n=String(p.mainText?.text??p.text?.text??p.text??'');return {n:str(n,80),a:String(p.secondaryText?.text??'').replace(/, USA$/,''),lat:null,lon:null,k:kindG(p.types||[],n),g:p.placeId,d:Number.isFinite(p.distanceMeters)?p.distanceMeters/1609.344:1e9,p}}).filter(x=>x.n)};
}
// Matches with positions, for the map
async function gText(q,c,{day=[],area=null}={}){
  if(!gUse('text'))throw Error('cap');const L=await gfLib(),{places}=await L.Place.searchByText({textQuery:q,maxResultCount:10,fields:['id','displayName','formattedAddress','location','types'],...(area?{locationRestriction:{south:area.s,north:area.n,west:area.w,east:area.e}}:{locationBias:{center:{lat:c.lat,lng:c.lon},radius:50000}})});GF.why='';
  return {g:true,bad:0,L:(places||[]).filter(x=>x.location&&x.displayName).map(x=>gfSpot(x.displayName,x.formattedAddress||'',x.location.lat(),x.location.lng(),x.types,x.id,c,day))};
}
// The position of a suggestion you chose
async function gSpot(r){
  if(r.lat!=null||!r.p)return r;if(!gUse('place'))throw Error('cap');const pl=r.p.toPlace();GF.tok=null;await pl.fetchFields({fields:['location','types']});if(!pl.location)throw Error('none');
  return {...r,p:null,lat:+pl.location.lat().toFixed(5),lon:+pl.location.lng().toFixed(5),k:kindG(pl.types||[],r.n)||r.k,gt:GF.now()};
}
// A landmark pressed on Google's own map
async function gById(id){if(!gUse('place'))throw Error('cap');const L=await gfLib(),q=new L.Place({id});await q.fetchFields({fields:['displayName','location','types','formattedAddress']});return gfSpot(q.displayName,q.formattedAddress||'',q.location.lat(),q.location.lng(),q.types,id,PTS.home,[])}
// The same search, shaped like the open map's answers, for places read from your own words
async function gNamed(n,near){const c=near||PTS.home,{L}=await gText(n,c);return L.map(x=>{const A=x.a.split(', ');return {geometry:{coordinates:[x.lon,x.lat]},properties:{name:x.n,kg:x.k||'poi',g:x.g,countrycode:'US',city:A.length>1?A.at(-2):'',state:(A.at(-1)||'').replace(/ \d{5}.*$/,'')}}})}
const gid=p=>p?.g&&p.lat!=null?{g:p.g,gt:p.gt||GF.now()}:{};

/* ---------- keeping positions fresh ---------- */
async function gFresh(){
  if(!gFind()||gFresh.on||CLOUD&&user&&!live)return;const old=GF.now()-25,M=new Map(),see=x=>{if(x?.g&&x.lat!=null&&(x.gt||0)<old&&M.size<40)M.set(x.g,null)};
  for(const e of entries()){e.places.forEach(see);see(e.bed)}for(const p of plans())for(const t of p.trips)for(const s of t.stops){see(s);Object.values(s.x||{}).forEach(see)}if(!M.size)return;gFresh.on=true;
  try{const L=await gfLib();await pool([...M.keys()],3,async id=>{if(!gUse('place'))return;try{const q=new L.Place({id});await q.fetchFields({fields:['location']});if(q.location)M.set(id,{lat:+q.location.lat().toFixed(5),lon:+q.location.lng().toFixed(5),gt:GF.now()})}catch{}});
    const up=x=>x?.g&&M.get(x.g)?{...x,...M.get(x.g)}:x,has=x=>!!(x?.g&&M.get(x.g)),out=entries().filter(e=>HUB.log[e.id]&&(e.places.some(has)||has(e.bed))).map(e=>['log',e.id,{...e,places:e.places.map(up),...(e.bed?{bed:up(e.bed)}:{})}]);if(out.length)await hubMany(out);
    for(const p of plans()){let n=0;for(const t of p.trips)for(const s of t.stops){if(has(s)){Object.assign(s,M.get(s.g));n++}for(const i in s.x||{})if(has(s.x[i])){s.x={...s.x,[i]:up(s.x[i])};n++}}if(n){p.at=Date.now();save(p.id)}}}catch{}
}
