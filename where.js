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
const at2=f=>({lat:f.geometry.coordinates[1],lon:f.geometry.coordinates[0]});
const kindOf=p=>{const k=p.osm_key,v=p.osm_value,n=p.name||'';if(/State (Park|Beach|Natural|Recreation|Historic|Wayside|Reserve|Scenic)|State Marine/i.test(n)&&!/campground/i.test(n))return 'state';if(/^National |National (Monument|Memorial|Historic|Battlefield|Military|Seashore|Lakeshore|Recreation Area)/i.test(n)||k==='historic')return 'hist';if(v==='beach'||/ Beach$/.test(n)&&k!=='place')return 'beach';if(/camp_site|caravan_site/.test(v))return 'camp';if(/^(hotel|motel|guest_house|hostel|chalet)$/.test(v))return 'hotel';if(/restaurant|cafe|fast_food|pub|bar|bakery|ice_cream|butcher/.test(v))return 'food';if(k==='shop')return 'shop';if(k==='highway'||/trailhead/.test(v)||/ Trail$/.test(n))return 'hike';if(k==='place'&&/city|town|village|hamlet/.test(v))return 'town';return 'poi'};
const wcache=new Map();
// {park, place:{n,c,lat,lon}, also:{…}} — place is the exact spot, also is the state park or historic site around it
async function whereIs(lat,lon){
  const k=lat.toFixed(3)+','+lon.toFixed(3);if(wcache.has(k))return wcache.get(k);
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
  try{const L=await geo('api/?q='+encodeURIComponent(name)+(near?`&lat=${near.lat.toFixed(3)}&lon=${near.lon.toFixed(3)}&zoom=10`:'')+'&limit=8&lang=en'),w=s=>s.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g,'').split(' ').filter(x=>x.length>2),q=w(name);
    const hit=L.filter(f=>f.properties.name&&(/US|CA|MX/.test(f.properties.countrycode||'US'))).map(f=>{const n=w(f.properties.name);return {f,m:q.filter(x=>n.includes(x)).length/Math.max(1,q.length),d:near?crow(near,at2(f)):0}}).filter(x=>x.m>=.5&&x.d<150).sort((a,b)=>b.m-a.m||a.d-b.d)[0];
    return hit?{...at2(hit.f),c:kindOf(hit.f.properties)}:null}catch{return null}
}
// Photos added with no signal get their place filled in later
let wbusy=false;const wtried=new Set();
async function fillPlaces(){
  if(wbusy||HOSTED||!navigator.onLine||CLOUD&&user&&!live)return;wbusy=true;
  try{for(const e of Object.values(HUB.pics)){if(e.lat===null||e.place&&!e.place.startsWith('Near ')||wtried.has(e.id))continue;wtried.add(e.id);const w=await whereIs(e.lat,e.lon);if(!w.sure)break;const v=HUB.pics[e.id];if(!v||v.place!==e.place)continue;const n=spotName(w);if(n||w.park&&!v.parks.length)await hubSet('pics',e.id,{...v,place:n,places:[w.also,w.place].filter(Boolean),parks:v.parks.length||!w.park?v.parks:[w.park]})}}catch{}
  wbusy=false;
}
