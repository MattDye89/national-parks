// The 430 or so National Park Service sites: names, what they are, and their outlines.
import {UNITS_RAW} from '../../data/units.js';
import {PARKS} from '../../data/parks.js';
import {inRing,crow,unpack} from './util.js';
const CODE={seki:['sequ','kica'],blca:['blca'],dena:['dena'],gaar:['gaar'],glba:['glba'],katm:['katm'],lacl:['lacl'],wrst:['wrst'],npsa:['npsa']};
const TY=/\b(National (Historical Park|Historic Site|Historic Trail|Monument|Memorial|Battlefield Park|Battlefield Site|Battlefield|Military Park|Seashore|Lakeshore|Recreation Area|Preserve|Reserve|Parkway|River and Recreation Area|Scenic River|Scenic Riverway|Scenic Riverways|Wild and Scenic River|River|Scenic Trail|Historical Reserve)|International Historic Site|Parkway|Memorial)\b/;
export const UNITS=UNITS_RAW.split('\n').map(l=>{const [id,n,d,s]=l.split('\t'),pk=PARKS[id]?id:CODE[id]?.[0];return {id,n:n||(pk?PARKS[pk].n:id),d:+d,raw:s,park:pk||'',ty:pk&&!n?'National Park':(n.match(TY)?.[0]||'National Park Service site').replace('Historical Park','Historical Park')}});
export const unitName=u=>u.n.replace(TY,'').replace(/ (&|and) $/,'').replace(/\s+/g,' ').trim()||u.n;
const BY=Object.fromEntries(UNITS.map(u=>[u.id,u]));export const unit=id=>BY[id];
export const ringsOf=u=>u.rings??=(u.raw||'').split(' ').filter(x=>x.length>6).map(s=>unpack(s,u.d)).filter(r=>r.length>2);
export const boxOf=u=>{if(u.box)return u.box;let a=180,b=90,c=-180,d=-90;for(const r of ringsOf(u))for(const [x,y] of r){if(x>100)continue;a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}return u.box=[a,b,c,d]};
export const centerOf=u=>{const p=PARKS[u.park];if(p)return p;const [a,b,c,d]=boxOf(u);return a>c?null:u.ctr??={lat:(b+d)/2,lon:(a+c)/2}};
// Which site a point is in, or within a couple of miles of
export function unitAt(lat,lon,pad=0){let hit=null;for(const u of UNITS){const [a,b,c,d]=boxOf(u);if(lon<a-pad||lon>c+pad||lat<b-pad||lat>d+pad)continue;if(ringsOf(u).some(r=>inRing(lon,lat,r)))return u;if(pad&&!hit&&crow({lat,lon},centerOf(u))<2)hit=u}return hit}
export const unitsNear=(p,mi)=>UNITS.filter(u=>!u.park||!PARKS[u.park]).map(u=>{const c=centerOf(u);return c&&{u,d:crow(p,c)}}).filter(x=>x&&x.d<=mi).sort((a,b)=>a.d-b.d);
export const unitShapes=()=>({type:'FeatureCollection',features:UNITS.filter(u=>!/Trail|Scenic Riverway/.test(u.ty)||u.park).map(u=>({type:'Feature',properties:{id:u.id,pk:u.park?1:0},geometry:{type:'MultiPolygon',coordinates:ringsOf(u).map(r=>[[...r,r[0]]])}})).filter(f=>f.geometry.coordinates.length)});
export const unitDots=()=>({type:'FeatureCollection',features:UNITS.filter(u=>!u.park).map(u=>{const c=centerOf(u);return c&&{type:'Feature',properties:{id:u.id,n:unitName(u),ty:u.ty},geometry:{type:'Point',coordinates:[c.lon,c.lat]}}}).filter(Boolean)});
