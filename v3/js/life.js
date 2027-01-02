// What you've done and what's ahead, gathered from everything saved.
import {P,HUB,SET,S,plans,who,mine,saveDoc,saveMany,newId,toast} from './store.js';
import {PARKS} from '../data/parks.js';
import {WAYSIDES,DRIVES} from '../data/waysides.js';
import {toD,iso,today,tday,crow,flat,mon,jhash,DAY,yr} from './lib/util.js';
import {calc,span0,home,leg,days,startPt,endPt,farAt} from './plan.js';
import {drive,ready} from './lib/roads.js';
const SEEN0='arch brca cany care deva grca jotr olym redw zion'.split(' ');
export const IDS=Object.keys(PARKS),LOWER=IDS.filter(k=>!PARKS[k].far);
// Results are kept until something changes
const memo=new Map();let ver=-1;const keep=(k,f)=>{if(ver!==S.ver){memo.clear();ver=S.ver}if(!memo.has(k))memo.set(k,f());return memo.get(k)};
export const entries=()=>keep('ent',()=>Object.values(HUB.log).sort((a,b)=>b.date.localeCompare(a.date)||b.at-a.at));
// Every trip, planned, under way or finished, in one list
export const trips=()=>keep('trips',()=>{const t=tday(),L=entries(),o=[];
  for(const p of plans()){const [a,b]=span0(p),n=p.trips[0].stops.length,st=p.status==='done'||p.status==='next'&&b<t?'done':p.status==='next'&&a<=t&&t<=b?'now':p.status==='next'?'next':'plan';o.push({id:p.id,name:p.name,a,b,parks:[...new Set(p.trips[0].stops.map(s=>s.id))].filter(k=>PARKS[k]),st,plan:p,n,note:p.note||''})}
  for(const q of Object.values(HUB.past))o.push({id:q.id,name:q.name,a:toD(q.start),b:toD(q.end||q.start),parks:q.parks,st:'done',past:q,note:q.note||''});
  for(const x of o)if(x.st==='done'||x.st==='now')x.parks=[...new Set([...x.parks,...L.filter(e=>inTrip(e,x)).flatMap(e=>e.parks)])];
  return o.sort((a,b)=>b.a-a.a)});
export const inTrip=(e,t)=>e.trip===t.id||(!e.trip||!HUB.past[e.trip]&&!P[e.trip])&&(t.st!=='plan')&&!!e.date&&iso(t.a)<=e.date&&e.date<=iso(t.b);
export const trip=id=>trips().find(t=>t.id===id);
export const nowTrip=()=>trips().find(t=>t.st==='now'),nextTrip=()=>trips().filter(t=>t.st==='next').sort((a,b)=>a.a-b.a)[0],drafts=()=>trips().filter(t=>t.st==='plan').sort((a,b)=>(b.plan.at||0)-(a.plan.at||0)),done=()=>trips().filter(t=>t.st==='done');
export const entriesOf=t=>keep('eo'+t.id,()=>entries().filter(e=>inTrip(e,t)).sort((a,b)=>a.date.localeCompare(b.date)||a.at-b.at));
export const hikes=()=>keep('hk',()=>Object.values(HUB.hikes).sort((a,b)=>(b.date||'0').localeCompare(a.date||'0')||b.at-a.at));
export const way=k=>keep('w'+k,()=>Object.values(HUB.way).filter(x=>x.k===k).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||b.at-a.at));
/* ---------- parks you've been to ---------- */
const visits0=()=>keep('vis',()=>{const d=today(),o={};const add=(k,x)=>{(o[k]??=[]).push(x)};for(const e of entries())if(e.date<=d)for(const k of e.parks)add(k,e.date);for(const h of hikes())if(h.park&&h.date&&h.date<=d)add(h.park,h.date);for(const s of way('stamp'))if(s.park&&s.date)add(s.park,s.date);for(const t of trips())if(t.st==='done'||t.st==='now')for(const k of t.parks){const r=t.plan&&calc(t.plan.trips[0]).rows.find(r=>r.s.id===k),q=r?r.a:t.a;if(q<=tday()&&(r||!o[k]?.some(d=>iso(t.a)<=d&&d<=iso(t.b))))add(k,iso(q))}for(const k in o)o[k]=[...new Set(o[k])].sort();return o});
export const visits=k=>visits0()[k]||[];
export const seen=k=>!!visits0()[k]?.length||(SET.seen[k]===undefined?SEEN0.includes(k):!!SET.seen[k]);
export const seenN=()=>keep('sn',()=>IDS.filter(seen).length);
// Separate visits, each one starting more than four days after the last
export const visitRuns=k=>{const o=[];for(const d of visits(k)){const z=o.at(-1);if(z&&toD(d)-toD(z.b)<=4)z.b=d;else o.push({a:d,b:d})}return o};
const wantRef=k=>'park-'+k;
export const wants=k=>Object.values(HUB.duo).filter(x=>x.k==='mark'&&x.ref===wantRef(k)&&x.v>0),wanted=k=>wants(k).length>0,iWant=k=>wants(k).some(mine);
export function setWant(k,on){const o=Object.values(HUB.duo).find(x=>x.k==='mark'&&x.ref===wantRef(k)&&mine(x)),id=o?.id||'mark-'+jhash((who()||'You')+'|'+wantRef(k))+newId('').slice(0,7);saveDoc('duo',id,{id,k:'mark',ref:wantRef(k),v:on?1:0,text:PARKS[k].n,by:who()||'You'},on?`${PARKS[k].n} is on your list.`:`${PARKS[k].n} is off your list.`)}
/* ---------- photos ---------- */
export const pics=()=>keep('pics',()=>{const o=[];for(const e of [...Object.values(HUB.log),...Object.values(HUB.pics)])for(const p of e.photos||[])o.push({id:p.id,cap:p.cap,e,c:HUB.log[e.id]===e?'log':'pics',date:e.date,lat:p.la??e.lat??null,lon:p.lo??e.lon??null});return o.sort((a,b)=>b.date.localeCompare(a.date)||b.e.at-a.e.at)});
export const loved=id=>Object.values(HUB.duo).some(x=>x.k==='love'&&x.ref===id&&x.v>0);
export const setLove=(id,on)=>{const o=Object.values(HUB.duo).find(x=>x.k==='love'&&x.ref===id&&mine(x)),k=o?.id||'love-'+jhash((who()||'You')+'|'+id)+newId('').slice(0,7);saveDoc('duo',k,{id:k,k:'love',ref:id,v:on?1:0,by:who()||'You'})};
export const picsOf=t=>keep('po'+t.id,()=>pics().filter(p=>inTrip(p.e,t)).sort((a,b)=>a.date.localeCompare(b.date)));
export const parkPics=k=>keep('pp'+k,()=>pics().filter(p=>p.e.parks.includes(k)).sort((a,b)=>loved(b.id)-loved(a.id)));
export const coverOf=t=>{const c=Object.values(HUB.duo).find(x=>x.k==='cover'&&x.ref===t.id&&x.text),L=picsOf(t);return c&&L.find(p=>p.id===c.text)?.id||L.find(p=>loved(p.id))?.id||L[0]?.id||''};
export const setCover=(t,id)=>{const k='cover-'+jhash(t.id);saveDoc('duo',k,{id:k,k:'cover',ref:t.id,trip:t.id,text:id,by:who()||'You'},'This is the cover now.')};
// The park whose photo stands for a trip: one you haven't been to, if there is one
export const faceOf=t=>t.parks.find(k=>t.st!=='done'&&!seen(k))||t.parks[Math.floor(t.parks.length/2)]||'_road';
/* ---------- words ---------- */
export const says=(date)=>Object.values(HUB.duo).filter(x=>x.k==='say'&&x.ref===date).sort((a,b)=>a.at-b.at);
/* ---------- where a trip went ---------- */
const MIN=.4;
export function wayPts(t){if(t.plan&&t.st!=='done'&&t.st!=='now'||t.plan&&!entriesOf(t).length)return null;const o=[];for(const e of entriesOf(t)){let L=[...e.places,e.bed].filter(p=>p&&p.lat!=null).map(p=>({...p,e:e.id,date:e.date}));if(!L.length)L=e.parks.map(k=>({n:PARKS[k].n,lat:PARKS[k].lat,lon:PARKS[k].lon,c:'poi',pk:k,e:e.id,date:e.date}));else for(const k of e.parks){const p=PARKS[k];if(!L.some(q=>crow(q,p)<60))L.push({n:p.n,lat:p.lat,lon:p.lon,c:'poi',pk:k,e:e.id,date:e.date})}for(const p of L)if(!o.length||crow(o.at(-1),p)>MIN)o.push(p)}return o.length?o:t.parks.map(k=>({...PARKS[k],pk:k,date:iso(t.a)}))}
const segOf=(a,b)=>{const d=crow(a,b);if(d<MIN)return null;const n=a.date&&b.date?Math.max(1,toD(b.date)-toD(a.date)):1;if(d>(a.date===b.date?420:650*n)||farAt(a)!==farAt(b))return {c:arc(a,b),k:'air',mi:d};const r=ready()?drive(a,b):null;return r&&r.mi<d*3+15?{c:r.line,mi:r.mi}:{c:[[a.lon,a.lat],[b.lon,b.lat]],mi:d*1.25}};
export const arc=(a,b)=>{const n=24,dx=b.lon-a.lon,dy=b.lat-a.lat,l=Math.hypot(dx,dy);return Array.from({length:n+1},(_,i)=>{const t=i/n,h=Math.sin(Math.PI*t)*l*.14;return [a.lon+dx*t,a.lat+dy*t+h]})};
export function lines(t){return keep('ln'+t.id+ready(),()=>{const W=wayPts(t);if(W){const o=[];for(let i=1;i<W.length;i++){const s=segOf(W[i-1],W[i]);if(s)o.push({...s,date:W[i].date})}return o}
  if(!t.plan)return [];const c=calc(t.plan.trips[0]),o=[];for(const l of c.legs){if(l.air){o.push({c:arc(l.A,l.B),k:'air',mi:crow(l.A,l.B)});continue}for(const p of l.parts||[])o.push(p.r?{c:p.r.line,mi:p.mi,long:l.long}:null)}return o.filter(Boolean)})}
export const milesOf=t=>t.plan&&!entriesOf(t).length?calc(t.plan.trips[0]).mi:t.past?.mi||t.plan?.mi||Math.round(lines(t).filter(l=>l.k!=='air').reduce((n,l)=>n+l.mi,0));
/* ---------- beside the road ---------- */
export const wasAt=id=>way('went').some(x=>x.ref===id),setWent=(w,on,unit)=>{const o=way('went').find(x=>x.ref===w.id);if(on)saveDoc('way',o?.id||newId('v'),{k:'went',ref:w.id,n:w.n,lat:w.lat,lon:w.lon,date:today(),by:who(),t:unit?'unit':''},w.n+' checked off.');else if(o)saveDoc('way',o.id,null,'Taken off.')};
/* ---------- things you've seen ---------- */
export const spotted=(k,n)=>way('spot').filter(x=>(!k||x.park===k)&&(!n||flat(x.n)===flat(n)));
export const lifeList=()=>keep('life',()=>{const m=new Map();for(const x of way('spot')){const k=flat(x.n),o=m.get(k);if(o){o.L.push(x)}else m.set(k,{n:x.n,L:[x]})}return [...m.values()].map(o=>({...o,first:o.L.reduce((a,b)=>(a.date||'9')<(b.date||'9')?a:b)}))});
export const didAsk=(k,i)=>way('do').find(x=>x.park===k&&x.i===i),patch=k=>[0,1,2].every(i=>didAsk(k,i));
export const patches=()=>IDS.filter(patch);
/* ---------- best places to go ---------- */
export const season=(k,m)=>+PARKS[k].s[m];
export const fromHome=k=>keep('fh'+k+ready(),()=>{const p=PARKS[k];if(p.far)return null;const l=leg(home(),p);return {mi:l.mi,hr:l.hr}});
export const inMonth=(m,o={})=>IDS.filter(k=>!PARKS[k].far||o.far).map(k=>({k,q:season(k,m)*10-(+PARKS[k].c[m])*2+(seen(k)?-6:4)+(wanted(k)?7:0)-(fromHome(k)?.hr||24)/12})).filter(x=>season(x.k,m)>=3).sort((a,b)=>b.q-a.q).map(x=>x.k);
// A day from another year that falls about now
export const memory=()=>keep('mem',()=>{const d=tday(),y=yr(d),L=entries().filter(e=>yr(toD(e.date))<y&&(e.photos.length||e.text.length>40)).map(e=>{const q=toD(e.date),s=toD(y+e.date.slice(4).replace('02-29','02-28'));return {e,g:Math.abs(s-d),q}}).sort((a,b)=>(a.g>3)-(b.g>3)||!!b.e.photos.length-!!a.e.photos.length||a.g-b.g);return L[0]?{e:L[0].e,near:L[0].g<=3,yrs:y-yr(L[0].q)}:null});
