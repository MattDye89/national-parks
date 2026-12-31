// Works out where a photo or stop is. First with the outlines saved on this device, then, with a signal, by asking an open map service for the exact spot.
const AREA=(()=>{const o={};for(const l of NPSITES.split('\n')){const [c,n,d,s]=l.split('\t');o[c]={n,d:+d,s}}return o})();
const rings=a=>a.r??=a.s.split(' ').map(s=>{const m=10**a.d,r=[];let i=0,x=0,y=0;const v=()=>{let b,k=0,t=0;do{b=s.charCodeAt(i++)-63;t|=(b&31)<<k;k+=5}while(b>=32);return t&1?~(t>>1):t>>1};while(i<s.length){y+=v();x+=v();r.push([x/m,y/m])}return r});
const box=a=>a.b??=rings(a).flat().reduce((b,p)=>[Math.min(b[0],p[0]),Math.min(b[1],p[1]),Math.max(b[2],p[0]),Math.max(b[3],p[1])],[999,999,-999,-999]);
const inRing=(x,y,r)=>{let k=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>y)!==(r[j][1]>y)&&x<(r[j][0]-r[i][0])*(y-r[i][1])/(r[j][1]-r[i][1])+r[i][0])k=!k;return k};
// Miles from a point to the edge of an outline
const edge=(x,y,a)=>{const k=Math.cos(y*Math.PI/180);let m=1e9;for(const r of rings(a))for(let i=1;i<r.length;i++){const ax=(r[i-1][0]-x)*k,ay=r[i-1][1]-y,dx=(r[i][0]-r[i-1][0])*k,dy=r[i][1]-r[i-1][1],t=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/(dx*dx+dy*dy||1)));m=Math.min(m,Math.hypot(ax+t*dx,ay+t*dy))}return m*69.05};
// The Park Service site at a point, allowing a little for outlines that are simplified
function unitAt(lat,lon){let best=null;for(const c in AREA){const a=AREA[c],b=box(a),g=.02;if(lon<b[0]-g||lon>b[2]+g||lat<b[1]-g||lat>b[3]+g)continue;const d=rings(a).some(r=>inRing(lon,lat,r))?0:edge(lon,lat,a);if(d>.15)continue;const v=d+(PARKS[c]?0:.001);if(!best||v<best.v)best={c,v}}
  return best&&(PARKS[best.c]?{park:best.c}:{n:AREA[best.c].n.replace(/\s+/g,' '),c:'hist',lat,lon})}
const nearTown=(lat,lon)=>{const p={lat,lon};let b=null;for(const c of CITIES){if(Math.abs(c.lat-lat)>.5||Math.abs(c.lon-lon)>.7)continue;const d=crow(c,p);if(!b||d<b.d)b={d,c}}return b&&b.d<12?b.c.n.split(',')[0]:''};
const GEO='https://photon.komoot.io/',gwait=[];let gchain=Promise.resolve();
const geo=q=>{const p=gchain.then(async()=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),9000);try{const r=await fetch(GEO+q,{signal:c.signal});if(!r.ok)throw Error(r.status);return (await r.json()).features||[]}finally{clearTimeout(t)}});gchain=p.catch(()=>{}).then(()=>new Promise(r=>setTimeout(r,350)));return p};   // one request at a time
// Looks up a place by name. If the usual service is down, OpenStreetMap's own search answers instead, one question a second, and each answer is reused.
const NOMI='https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=8&accept-language=en&countrycodes=us,ca,mx',ncache=new Map();let phDown=0,nchain=Promise.resolve();
const nomi=(n,near,any)=>{const u=NOMI+(near?`&viewbox=${[near.lon-3,near.lat+2,near.lon+3,near.lat-2].map(v=>v.toFixed(1)).join()}`:'')+'&q='+encodeURIComponent(n);if(!any&&ncache.has(u))return Promise.resolve(ncache.get(u));
  const p=nchain.then(async()=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw Error(r.status);const L=(await r.json()).filter(x=>x.name||any).map(x=>{const a=x.address||{},town=/^(city|town|village|hamlet)$/.test(x.addresstype||'');return {geometry:{coordinates:[+x.lon,+x.lat]},properties:{name:x.name,street:a.road||'',housenumber:a.house_number||'',osm_key:town?'place':x.category,osm_value:town?x.addresstype:x.type,countrycode:(a.country_code||'us').toUpperCase(),city:a.city||a.town||a.village||'',county:a.county||'',state:a.state||''}}});if(!any)ncache.set(u,L);return L}finally{clearTimeout(t)}});
  nchain=p.catch(()=>{}).then(()=>new Promise(r=>setTimeout(r,1100)));return p};
async function named(n,near,zoom,limit,any){if(Date.now()>phDown)try{return await geo('api/?q='+encodeURIComponent(n)+(near?`&lat=${near.lat.toFixed(3)}&lon=${near.lon.toFixed(3)}&zoom=${zoom}`:'')+`&limit=${limit}&lang=en`)}catch{phDown=Date.now()+3e5}return nomi(n,near,any)}
const at2=f=>({lat:f.geometry.coordinates[1],lon:f.geometry.coordinates[0]});
const kindOf=p=>{if(p.kg)return p.kg;const k=p.osm_key,v=p.osm_value,n=p.name||'';if(/State (Park|Beach|Natural|Recreation|Historic|Wayside|Reserve|Scenic)|State Marine/i.test(n)&&!/campground/i.test(n))return 'state';if(/^National |National (Monument|Memorial|Historic|Battlefield|Military|Seashore|Lakeshore|Recreation Area)/i.test(n)||k==='historic')return 'hist';if(v==='beach'||/ Beach$/.test(n)&&k!=='place')return 'beach';if(/camp_site|caravan_site/.test(v))return 'camp';if(/^(hotel|motel|guest_house|hostel|chalet)$/.test(v))return 'hotel';if(/restaurant|cafe|fast_food|pub|bar|bakery|ice_cream|butcher/.test(v))return 'food';if(k==='shop')return 'shop';if(k==='highway'||/trailhead/.test(v)||/ Trail$/.test(n))return 'hike';if(k==='place'&&/city|town|village|hamlet/.test(v))return 'town';return 'poi'};
const wcache=new Map();
// {park, place:{n,c,lat,lon}, also:{…}} — place is the exact spot, also is the state park or historic site around it
async function whereIs(lat,lon){
  const k=lat.toFixed(3)+','+lon.toFixed(3);if(wcache.has(k))return wcache.get(k);
  for(const [q,v] of wcache){const [a,b]=q.split(',');if(Math.abs(a-lat)<.0014&&Math.abs(b-lon)<.0018)return v}
  const u=unitAt(lat,lon),out={park:u?.park||'',place:u&&!u.park?u:null,also:null,sure:false};if(HOSTED)return out;
  try{
    const L=await geo(`reverse?lat=${lat.toFixed(5)}&lon=${lon.toFixed(5)}&radius=0.6&limit=15&lang=en`),me={lat,lon};
    const good=L.map(f=>{const p=f.properties,v=p.osm_value,key=p.osm_key;if(!p.name)return null;let w=0;
      if(/^(viewpoint|attraction|waterfall|beach|arch|geyser|hot_spring|cave_entrance|lighthouse|peak|museum|theme_park|zoo|aquarium|monument|memorial|ruins|fort|castle|archaeological_site|bay|rock|glacier|volcano|cliff)$/.test(v))w=1;else if(key==='tourism'&&/camp_site|caravan_site|hotel|motel/.test(v))w=1.6;else if(/^(nature_reserve|park|marina|garden)$/.test(v))w=1.3;else if(key==='place'&&v==='locality')w=1.4;else if(/^(restaurant|cafe|pub|bar|brewery)$/.test(v))w=6;else if((key==='highway'&&/path|footway|trailhead/.test(v)||v==='trailhead')&&/Trail|Loop|Boardwalk/.test(p.name))w=2.4;else return null;
      return {n:str(p.name,80),c:kindOf(p),...at2(f),v:w*(crow(me,at2(f))+.05)}}).filter(Boolean).sort((a,b)=>a.v-b.v)[0];
    const T=L[0]?.properties,town=T&&(T.city||T.town||T.village||(T.osm_key==='place'?T.name:''));
    let around=null;if(!u){const S=await geo(`reverse?lat=${lat.toFixed(5)}&lon=${lon.toFixed(5)}&radius=8&limit=20&lang=en&osm_tag=leisure:nature_reserve&osm_tag=leisure:park&osm_tag=boundary:protected_area`);
      around=S.filter(f=>{const e=f.properties.extent;return e&&/State |National |Provincial /.test(f.properties.name||'')&&lon>=Math.min(e[0],e[2])&&lon<=Math.max(e[0],e[2])&&lat>=Math.min(e[1],e[3])&&lat<=Math.max(e[1],e[3])}).map(f=>({n:str(f.properties.name,80),c:kindOf(f.properties),lat,lon,z:Math.abs((f.properties.extent[0]-f.properties.extent[2])*(f.properties.extent[1]-f.properties.extent[3]))})).sort((a,b)=>a.z-b.z)[0]||null}
    if(around)delete around.z;if(good)delete good.v;
    if(good){out.also=out.place||around;out.place=good}else if(!out.place)out.place=around||(town&&!u?{n:str(town,80),c:'town',lat,lon}:null);
    if(out.also&&out.also.n===out.place?.n)out.also=null;out.sure=true;wcache.set(k,out);
  }catch{if(!out.place&&!out.park){const t=nearTown(lat,lon);if(t)out.near=t}}
  return out;
}
const spotName=w=>[w.place?.n,w.also?.n].filter(Boolean).join(', ')||(w.near?'Near '+w.near:'');
// Finds a named place, closest to where you already are that day
async function lookUp(name,near){
  if(HOSTED||!navigator.onLine)return null;
  try{const L=await named(name,near,10,8),w=s=>s.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g,'').split(' ').filter(x=>x.length>2),q=w(name);
    const hit=L.filter(f=>f.properties.name&&(/US|CA|MX/.test(f.properties.countrycode||'US'))).map(f=>{const n=w(f.properties.name);return {f,m:q.filter(x=>n.includes(x)).length/Math.max(1,q.length),d:near?crow(near,at2(f)):0}}).filter(x=>x.m>=.5&&x.d<150).sort((a,b)=>b.m-a.m||a.d-b.d)[0];
    return hit?{...at2(hit.f),c:kindOf(hit.f.properties)}:null}catch{return null}
}
// Gives photos their park and place from the location saved with them: ones added with no signal, and ones added before the site could do this.
// Each photo is done once, so tags you change afterward stay as you set them.
let wbusy=false,wnow=null;const wtried=new Set(),oldGuess=(la,lo)=>{const k=Object.keys(PARKS).map(k=>[crow(PARKS[k],{lat:la,lon:lo}),k]).sort((a,b)=>a[0]-b[0])[0];return k[0]<70?k[1]:null};
const unplaced=()=>Object.values(HUB.pics).filter(e=>e.lat!==null&&!e.geo&&!wtried.has(e.id));
async function fillPlaces(){
  if(wbusy||HOSTED||!navigator.onLine||CLOUD&&user&&!live)return;const L=unplaced(),J=Object.values(HUB.log).filter(e=>e.lat!==null&&!e.geo&&!e.places.length&&!wtried.has(e.id));if(!L.length&&!J.length)return;wbusy=true;let n=0,i=0,out=[];const flushP=()=>{const o=out.filter(x=>HUB[x[0]][x[1]]);out=[];return o.length?hubMany(o):0};
  try{for(const e of L){wnow={i:++i,n:L.length};geoUI();wtried.add(e.id);const w=await whereIs(e.lat,e.lon);if(!w.sure){wtried.delete(e.id);break}const v=HUB.pics[e.id];if(!v||v.geo)continue;
      const auto=!v.place||v.place.startsWith('Near '),guess=v.parks.length===1&&v.parks[0]===oldGuess(v.lat,v.lon);   // the first version tagged any park within 70 miles
      out.push(['pics',e.id,{...v,geo:1,...(auto?{place:spotName(w),places:[w.also,w.place].filter(Boolean)}:{}),parks:w.park?[...new Set([w.park,...(guess?[]:v.parks)])]:guess?[]:v.parks}]);n++;if(out.length>11)await flushP()}await flushP();
    for(const e of J){wtried.add(e.id);const w=await whereIs(e.lat,e.lon);if(!w.sure)break;const v=HUB.log[e.id];if(!v||form?.doc?.id===e.id)continue;await hubSet('log',e.id,{...v,geo:1,places:v.places.length?v.places:[w.also,w.place].filter(p=>p&&p.c!=='town'),parks:v.parks.length||!w.park?v.parks:[w.park]})}}catch{}
  await flushP();wbusy=false;wnow=null;geoUI();if(n>1)toast(`Updated the park and place on ${pl(n,'photo')}.`);
}
/* ---------- photos whose location wasn't kept ---------- */
// Photos added before locations were required. They can all be deleted at once, or kept.
const lost=()=>Object.values(HUB.pics).filter(e=>e.lat===null&&!e.nl);
function geoUI(){const q=$('geo');if(!q)return;const n=lost().length;q.hidden=!wnow&&!n;$('geoa').hidden=!!wnow||!n;$('geot').textContent=wnow?`Finding where photo ${wnow.i} of ${wnow.n} was taken.`:`${pl(n,'photo')} ${n===1?'was':'were'} saved without a location.`}
const look=im=>{const c=document.createElement('canvas');c.width=9;c.height=8;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(im,0,0,9,8);const d=x.getImageData(0,0,9,8).data,g=i=>d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11,h=[];for(let y=0;y<8;y++)for(let k=0;k<8;k++)h.push(g(y*9+k)-g(y*9+k+1));return {h,r:im.naturalWidth/im.naturalHeight,c:[0,1,2].map(k=>{let s=0;for(let i=0;i<72;i++)s+=d[i*4+k];return s/72})}};
const likeness=(a,b)=>Math.abs(a.r-b.r)>.06?99:a.h.reduce((n,x,i)=>n+(x*b.h[i]<0&&Math.min(Math.abs(x),Math.abs(b.h[i]))>3||Math.abs(x-b.h[i])>24?1:0),0)+Math.max(...a.c.map((x,i)=>Math.abs(x-b.c[i])))/6;
const loadIm=async u=>{const im=new Image();im.src=u;await im.decode();return im};
// Swaps the small copies saved by older versions for sharper ones. Each chosen photo is matched to one on the site by how it looks.
async function sharpen(files){
  if(sharpen.on)return;sharpen.on=true;$('shrb').disabled=true;const say=t=>$('shrt').textContent=t;let i=0,hit=0,miss=0,same0=0,sh=0;const C=[];say('Looking at the photos on the site.');
  for(const x of allPics())try{const s=await imgGet('thumbs/'+x.p.id);if(s)C.push({id:x.e.id,pid:x.p.id,l:look(await loadIm(s))})}catch{}
  for(const f of files){say(`Photo ${++i} of ${files.length}.`);
    try{const g=await exif(f);if(await fromShared(f,g)){sh++;continue}const u=URL.createObjectURL(f);let l;try{l=look(await loadIm(u))}finally{URL.revokeObjectURL(u)}
      const b=C.filter(c=>!c.used).map(c=>[likeness(l,c.l),c]).sort((a,b)=>a[0]-b[0])[0];if(!b||b[0]>11){miss++;continue}const c=b[1],c0=HUB.pics[c.id]?'pics':'log';c.used=true;
      const old=await imgGet('photos/'+c.pid),wide=async s=>{const m=await loadIm(s);return Math.max(m.naturalWidth,m.naturalHeight)},w0=old?await wide(old):0,id=await stash(f),w1=await wide(await imgGet('photos/'+id));if(w1<w0*1.1){dropImg(id);same0++;continue}
      const v=HUB[c0][c.id];if(!v){dropImg(id);continue}await keepImgs([id]);await hubSet(c0,c.id,{...v,...(c0==='pics'&&v.lat===null&&g.lat!==undefined?{lat:+g.lat.toFixed(5),lon:+g.lon.toFixed(5),geo:0}:{}),photos:v.photos.map(p=>p.id===c.pid?{...p,id}:p)});dropImg(c.pid);hit++}catch{miss++}}
  sharpen.on=false;$('shrb').disabled=false;say([hit?`${pl(hit,'photo')} ${hit===1?'is':'are'} sharper now.`:'',same0?`${pl(same0,'photo')} ${same0===1?'was':'were'} already as sharp as the one you chose.`:'',sh?sharedSay(sh):'',miss?`${pl(miss,'photo')} didn't match anything on the site.`:''].filter(Boolean).join(' '));fillPlaces();
}

/* ---------- the town and park to show with a photo ---------- */
// "Forks, WA", or "Near Lone Pine, CA" out in the country. Each spot is looked up once and kept on this device. Until then the nearest larger town stands in.
const STAB={Alabama:'AL',Alaska:'AK',Arizona:'AZ',Arkansas:'AR',California:'CA',Colorado:'CO',Connecticut:'CT',Delaware:'DE',Florida:'FL',Georgia:'GA',Hawaii:'HI',Idaho:'ID',Illinois:'IL',Indiana:'IN',Iowa:'IA',Kansas:'KS',Kentucky:'KY',Louisiana:'LA',Maine:'ME',Maryland:'MD',Massachusetts:'MA',Michigan:'MI',Minnesota:'MN',Mississippi:'MS',Missouri:'MO',Montana:'MT',Nebraska:'NE',Nevada:'NV','New Hampshire':'NH','New Jersey':'NJ','New Mexico':'NM','New York':'NY','North Carolina':'NC','North Dakota':'ND',Ohio:'OH',Oklahoma:'OK',Oregon:'OR',Pennsylvania:'PA','Rhode Island':'RI','South Carolina':'SC','South Dakota':'SD',Tennessee:'TN',Texas:'TX',Utah:'UT',Vermont:'VT',Virginia:'VA',Washington:'WA','West Virginia':'WV',Wisconsin:'WI',Wyoming:'WY','District of Columbia':'DC'};
const TWK='parks27town';let TWN={},twQ=new Map(),twOn=false,twT,twNew=0;try{TWN=JSON.parse(localStorage.getItem(TWK)||'{}')||{}}catch{}
const twKey=p=>(+p.lat).toFixed(2)+','+(+p.lon).toFixed(2);
function townOf(p){
  if(!p||p.lat==null)return '';const k=twKey(p);if(TWN[k]!==undefined)return TWN[k];if(!HOSTED&&!twQ.has(k)){twQ.set(k,{lat:+p.lat,lon:+p.lon});clearTimeout(twT);twT=setTimeout(townRun,600)}
  let b=null;for(const c of CITIES){if(Math.abs(c.lat-p.lat)>1.2||Math.abs(c.lon-p.lon)>1.6)continue;const d=crow(c,p);if(!b||d<b.d)b={d,n:c.n}}return b&&b.d<60?(b.d<4?'':'Near ')+b.n:'';
}
async function townRun(){
  if(twOn||!navigator.onLine||Date.now()<phDown)return;twOn=true;
  try{for(const [k,p] of twQ){if(TWN[k]!==undefined){twQ.delete(k);continue}
    const q=`lat=${p.lat.toFixed(4)}&lon=${p.lon.toFixed(4)}&lang=en`,L=await geo(`reverse?${q}&radius=1&limit=5`),st=s=>STAB[s]||s||'',a=L.map(f=>f.properties).find(x=>x.city||x.town||x.village||x.osm_key==='place'&&/city|town|village|hamlet/.test(x.osm_value));let v='';
    if(a)v=[a.city||a.town||a.village||a.name,st(a.state)].filter(Boolean).join(', ');
    else{const N=(await geo(`reverse?${q}&radius=60&limit=12&osm_tag=place:city&osm_tag=place:town&osm_tag=place:village`)).map(f=>({d:crow(p,at2(f)),x:f.properties})).sort((a,b)=>a.d-b.d)[0];if(N)v=(N.d<3?'':'Near ')+[N.x.name,st(N.x.state)].filter(Boolean).join(', ');else if(L[0]?.properties.state)v=L[0].properties.state}
    TWN[k]=str(v,80);twQ.delete(k);if(++twNew%8===0)townKeep()}}catch{}
  twOn=false;townKeep();
}
function townKeep(){if(!twNew)return;twNew=0;try{localStorage.setItem(TWK,JSON.stringify(TWN))}catch{}if(['photos','build','home'].includes(view)&&!openDlg()&&!typed0(document.activeElement)&&!dg&&!cd){car.sig='';render()}else if(GV)galSay(GV.i)}
// Where a photo was taken: the spot, then the town, then any national or state park around it
const PARKN=k=>k==='npsa'?'National Park of American Samoa':PARKS[k].n+' National Park';
function picWhere(e,p){
  const one=e.places.filter(x=>x.lat!=null),pt=p.la!=null?{lat:p.la,lon:p.lo}:e.lat!=null?{lat:e.lat,lon:e.lon}:HUB.pics[e.id]||one.length&&one.every(x=>crow(x,one[0])<12)?one[0]:null;
  const u=p.la!=null?unitAt(p.la,p.lo):null,ks=u?.park?[u.park]:e.parks.length===1||HUB.pics[e.id]?e.parks:[],own=e.places.find(x=>x.c==='state'||/\b(National|State) (Park|Monument|Historic|Seashore|Recreation|Beach|Memorial|Preserve)/i.test(x.n)),parks=ks.length?ks.map(PARKN):u?.n?[u.n]:own&&(HUB.pics[e.id]||one.length===1)?[own.n]:[];
  const town=townOf(pt),spot=p.pn?p.pn:HUB.pics[e.id]?(e.place&&!/^Near /.test(e.place)?e.place.split(', ')[0]:e.places[0]?.n||''):one.length===1?one[0].n:'';
  return {spot:parks.includes(spot)?'':spot,town,line:[town,...parks].filter(Boolean).join(' · '),pt,parks};
}
