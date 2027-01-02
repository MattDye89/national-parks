// Everything you save: trips, journal, photos, hikes, bookings, documents and sightings.
// It's the same shared record the earlier versions use, so a trip changed here changes there. Each thing is saved on this device first, then shared.
import {toD,iso,DAY,today,okDate,cl,str,num,uid,flat,plainTxt,jhash,gget,gset,now} from './lib/util.js';
import {same,plain,merge,mergeText,mergeList,mergePlan,firebaseConnect} from './lib/sync.js';
import {PARKS} from '../data/parks.js';
export const HOSTED=!!window.claude?.use,CLOUD=!HOSTED&&!!window.FIREBASE_CONFIG?.apiKey&&!!window.FIREBASE_CONFIG.projectId;
export const P={},HUB={log:{},stays:{},past:{},parks:{},pics:{},hikes:{},sights:{},papers:{},picks:{},bin:{},duo:{},way:{}},COLL=Object.keys(HUB);
export const DEF={max:10,run:5,brk:15,go:8,arr:20,veh:1,stay:2,place:0,fly:1,flyover:14,airh:5,fare:250,rent:85,ppl:2,toll:0,hwy:0,pto:0,mpg:25,gas:3.3,bed:190,food:110,local:25};
export const SET={...DEF,seen:{},nps:''};
const LIM={max:[1,18],run:[1,30],brk:[0,90],go:[0,23],arr:[1,24],veh:[1,2],stay:[1,14],place:[0,1],fly:[0,2],flyover:[2,60],airh:[1,14],fare:[0,3000],rent:[0,600],ppl:[1,12],toll:[0,1],hwy:[0,1],pto:[0,366],mpg:[1,150],gas:[0,20],bed:[0,3000],food:[0,2000],local:[0,300]};
const SEEN0='arch brca cany care deva grca jotr olym redw zion'.split(' ');
export const S={ver:0,user:null,live:false,ready:false,sync:'',note:null,up:0,prep:null};
const subs=new Set();let queued=false;
export const on=f=>{subs.add(f);return ()=>subs.delete(f)};
export const emit=()=>{S.ver++;if(queued)return;queued=true;queueMicrotask(()=>{queued=false;for(const f of [...subs])f()})};
let noteT;export const toast=(m,undo,label)=>{S.note={m,undo,label:label||'Undo',k:uid()};clearTimeout(noteT);noteT=setTimeout(()=>{S.note=null;emit()},undo?8000:4200);emit()};
export const unToast=()=>{clearTimeout(noteT);S.note=null;emit()};
const sync=m=>{if(S.sync!==m){S.sync=m;emit()}};

/* ---------- checks on anything loaded ---------- */
export const key=k=>/^[\w-]{1,40}$/.test(k)?k:uid(),web=v=>/^https:\/\/\S+$/.test(v||'')?str(v,500):'',coord=(v,m)=>v!==null&&v!==''&&Number.isFinite(+v)&&Math.abs(+v)<=m?+(+v).toFixed(5):null;
const pk=a=>[...new Set((Array.isArray(a)?a:[]).filter(k=>PARKS[k]))].slice(0,64),gidOk=g=>typeof g==='string'&&/^[\w-]{2,400}$/.test(g);
export const KIND={hist:['Historic sites','Historic site','#8a4433'],state:['State parks','State park','#4f7d4a'],beach:['Beaches','Beach','#2f7f92'],hike:['Trails','Trail','#66752b'],poi:['Sights','Sight','#b0532f'],tour:['Tours','Tour','#a13f3a'],town:['Towns','Town','#66457a'],food:['Food','Food','#a8700f'],camp:['Campgrounds','Campground','#2f6a3d'],hotel:['Hotels','Hotel or lodge','#1d6f80'],shop:['Shops','Shop','#56635a']};
export const KINDS=['Lodging','Campsite','Permit or tour','Ferry or boat','Rental car','Flight','Other'],KITC=['Flights','Rental car','Lodging','Gas','Food','Tickets and tours','Other'];
export const spots=a=>{const s=new Set();return (Array.isArray(a)?a:[]).filter(p=>p?.n&&KIND[p.c]&&!s.has(p.n)&&s.add(p.n)).slice(0,80).map(p=>({n:str(p.n,80),c:p.c,lat:coord(p.lat,90),lon:coord(p.lon,180),...(p.q?{q:str(p.q,80)}:{}),...(gidOk(p.g)&&coord(p.lat,90)!==null?{g:p.g,gt:num(p.gt,0,1e6,0)}:{}),...(p.ap&&coord(p.lat,90)!==null?{ap:1}:{})}))};
const sameBed=(p,b)=>!!b&&flat(p.n)===flat(b.n),withBed=(L,b)=>!b||L.some(p=>sameBed(p,b))?L:[...L,{...b}];
const atok=v=>{const m=/^https:\/\/(www\.)?alltrails\.com\/\S+$/.exec(String(v||'').trim());return m?str(m[0].split('?')[0],300):''};
const DUOK=['say','ask','mark','love','cover'],BINC=['log','pics','hikes','stays','sights','papers','past','plans'];
const bookOk=v=>/^[a-d][0-4]?$/.test(v||'')?v:'';
const pbTidy=v=>plain(v)?cl(v):null;   // settings for the other versions' printed book, passed through untouched
export const kitClean=k=>{const o={},G=(x,n,f)=>{const r={};for(const [i,v] of Object.entries(plain(k?.[x])?k[x]:{}).slice(0,n))if(/^\w{1,24}$/.test(i)&&plain(v)){const y=f(v);if(y)r[i]=y}if(Object.keys(r).length)o[x]=r};
  G('pack',300,v=>v.t?{t:str(v.t,120),...(v.d?{d:true}:{}),...(v.w?{w:str(v.w,40)}:{})}:null);G('exp',800,v=>v.a>0?{n:str(v.n,120),a:num(v.a,0,1e6,0),c:KITC.includes(v.c)?v.c:'Other',d:okDate(v.d)?v.d:today()}:null);G('info',100,v=>v.t||v.v?{t:str(v.t,80),v:str(v.v,2000)}:null);return Object.keys(o).length?o:null};
const GOTF=['kind','name','start','end','t1','t2','pa','pb','conf','cost','cancel','park'],T24=/^([01]\d|2[0-3]):[0-5]\d$/;
const gotClean=g=>{const o={};for(const k of GOTF){const v=g?.[k];if(k==='kind'){if(KINDS.includes(v))o.kind=v}else if(k==='start'||k==='end'||k==='cancel'){if(okDate(v))o[k]=v}else if(k==='t1'||k==='t2'){if(T24.test(v||''))o[k]=v}else if(k==='cost'){if(+v>0&&+v<1e6)o.cost=Math.round(+v*100)/100}else if(k==='park'){if(PARKS[v])o.park=v}else if(str(v,1).trim())o[k]=str(v,k==='conf'?80:120).trim()}if(o.end&&o.start&&o.end<o.start)delete o.end;return o.start||o.conf?o:null};
const picks=(v,c)=>(Array.isArray(v.photos)?v.photos:[]).slice(0,c==='pics'?1:80).filter(p=>/^[\w-]{1,80}$/.test(p?.id)).map(p=>({id:p.id,cap:str(p.cap,200),...(coord(p.la,90)!==null&&coord(p.lo,180)!==null?{la:coord(p.la,90),lo:coord(p.lo,180)}:{}),...(p.pn?{pn:str(p.pn,120)}:{})}));
// Records only this version uses. The others never read them.
//   spot: an animal or plant you saw   do: a field challenge you finished   stamp: a cancellation in the passport   legs: which drives take the long way
//   went: a place beside the road you've been   lost: a Get Lost outing   card: passes and the vehicle   home: where you set out from
const WAYK=['spot','do','stamp','legs','went','lost','card','home'];
const wayTidy=(o,v)=>{if(!WAYK.includes(v.k))return null;const r={...o,k:v.k,by:str(v.by,40)};
  for(const [f,n] of [['n',120],['ref',90],['trip',40],['note',2000],['t',200]])if(v[f])r[f]=str(v[f],n);if(PARKS[v.park])r.park=v.park;if(okDate(v.date))r.date=v.date;if(okDate(v.until))r.until=v.until;if(coord(v.lat,90)!==null&&coord(v.lon,180)!==null){r.lat=coord(v.lat,90);r.lon=coord(v.lon,180)}if(v.i!==undefined)r.i=Math.round(num(v.i,0,9,0));if(v.c)r.c=Math.round(num(v.c,1,9999,1));if(/^[\w-]{1,80}$/.test(v.pic||''))r.pic=v.pic;
  for(const f of ['len','hgt','mi','hr'])if(num(v[f],0,1e5,0)>0)r[f]=num(v[f],0,1e5,0);if(plain(v.m))r.m=Object.fromEntries(Object.entries(v.m).filter(([a,b])=>/^[\w-]{1,60}$/.test(a)&&typeof b==='string').slice(0,300).map(([a,b])=>[a,str(b,40)]));return r};
export function tidyHub(c,id,v){
  if(!v||typeof v!=='object')return null;const o={id:key(id),at:num(v.at,0,1e15,0)};
  if(c==='way')return wayTidy(o,v);
  if(c==='bin'){const w=BINC.includes(v.c)&&(v.c==='plans'?clean(v.v):tidyHub(v.c,v.v?.id,v.v));return w?{...o,c:v.c,when:num(v.when,0,1e15,0),by:str(v.by,40),v:w}:null}
  if(c==='log'||c==='pics'){if(!okDate(v.date)||c==='pics'&&!v.photos?.[0]?.id)return null;const bed=spots(v.bed?[v.bed]:[])[0];return {...o,date:v.date,title:str(v.title,120),text:str(v.text,200000),parks:pk(v.parks),place:str(v.place,120),places:withBed(spots(v.places),c==='log'&&bed||null),lat:coord(v.lat,90),lon:coord(v.lon,180),trip:v.trip?key(v.trip):'',...(v.geo?{geo:1}:{}),...(v.nl?{nl:1}:{}),...(v.todo?{todo:1}:{}),...(v.out?{out:str(v.out,3000)}:{}),...(bed?{bed}:{}),...(Array.isArray(v.no)&&v.no.length?{no:v.no.slice(-60).map(x=>str(x,80))}:{}),by:str(v.by,40),photos:picks(v,c)}}
  if(c==='duo')return DUOK.includes(v.k)?{...o,k:v.k,ref:str(v.ref,90),trip:v.trip?key(v.trip):'',date:okDate(v.date)?v.date:'',v:Math.round(num(v.v,-1,1,0)),text:str(v.text,4000),q:str(v.q,200),by:str(v.by,40)||'You'}:null;
  if(c==='papers')return {...o,name:str(v.name,140).trim()||'Document',type:/^[\w.+-]+\/[\w.+-]+$/.test(v.type||'')?str(v.type,100):'application/octet-stream',size:num(v.size,0,1e9,0),n:Math.round(num(v.n,0,40,0)),trip:v.trip?key(v.trip):'',to:[...new Set((Array.isArray(v.to)?v.to:[]).filter(x=>/^[st]:[\w-]{1,80}$/.test(x)))].slice(0,12),add:okDate(v.add)?v.add:today(),by:str(v.by,40),note:str(v.note,2000),txt:str(v.txt,60000),...(v.box?{box:1}:{}),...(v.pic?{pic:1}:{}),...((L=>L.length?{got:L}:{})((Array.isArray(v.got)?v.got:[]).slice(0,8).map(gotClean).filter(Boolean)))};
  if(c==='picks'){const r={};for(const [k,x] of Object.entries(plain(v.r)?v.r:{}).slice(0,1500))if(k.length<140&&Array.isArray(x)&&Number.isFinite(+x[0]))r[k]=[Math.round(num(x[0],0,4000,1000)),Math.round(num(x[1],0,1e5,0))];return {...o,by:str(v.by,40),n:Math.round(num(v.n,0,1e6,0)),r}}
  if(c==='hikes')return !str(v.n,1).trim()?null:{...o,n:str(v.n,100).trim(),park:PARKS[v.park]?v.park:'',date:okDate(v.date)?v.date:'',trip:v.trip?key(v.trip):'',mi:Math.round(num(v.mi,0,500,0)*100)/100,rate:Math.round(num(v.rate,0,5,0)),url:atok(v.url),note:str(v.note,2000),by:str(v.by,40)};
  if(c==='sights'){const p=spots([v])[0];return p?{...o,...p,date:okDate(v.date)?v.date:'',park:PARKS[v.park]?v.park:'',note:str(v.note,4000),...(/^[\w-]{1,80}$/.test(v.pic||'')?{pic:v.pic}:{}),...(v.own?{own:1}:{}),...(v.hide?{hide:1}:{}),by:str(v.by,40)}:null}
  if(c==='stays')return {...o,kind:KINDS.includes(v.kind)?v.kind:'Other',name:str(v.name,120)||'Reservation',park:PARKS[v.park]?v.park:'',trip:v.trip?key(v.trip):'',start:okDate(v.start)?v.start:today(),end:okDate(v.end)?v.end:'',conf:str(v.conf,80),cost:num(v.cost,0,1e6,0),cancel:okDate(v.cancel)?v.cancel:'',url:web(v.url),note:str(v.note,2000),...(/^\d\d:\d\d$/.test(v.t1||'')?{t1:v.t1}:{}),...(/^\d\d:\d\d$/.test(v.t2||'')?{t2:v.t2}:{}),...(v.pa?{pa:str(v.pa,120)}:{}),...(v.pb?{pb:str(v.pb,120)}:{})};
  if(c==='past'){if(!okDate(v.start))return null;const pb=pbTidy(v.pb),kit=kitClean(v.kit);return {...o,name:str(v.name,60)||'Past trip',start:v.start,end:okDate(v.end)&&v.end>=v.start?v.end:v.start,parks:pk(v.parks),url:web(v.url),note:str(v.note,5000),...(num(v.mi,0,1e5,0)>0?{mi:Math.round(num(v.mi,0,1e5,0))}:{}),...(bookOk(v.book)?{book:v.book}:{}),...(pb?{pb}:{}),...(kit?{kit}:{}),...(plain(v.books)&&Object.keys(v.books).length?{books:Object.fromEntries(Object.entries(v.books).slice(0,400).filter(([k])=>/^[\w-]{1,60}$/.test(k)).map(([k,b])=>[k,{done:!!b?.done,ref:str(b?.ref,60)}]))}:{}),...(plain(v.was)?{was:cl(v.was)}:{})}}
  return {...o,note:str(v.note,5000)};
}
export function clean(p){
  if(!p||!Array.isArray(p.trips)||!p.trips.length)return null;const PT=['home','sea','slc'];
  const o={id:key(p.id),name:String(p.name||'Imported').slice(0,60),order:num(p.order,0,999,50),at:num(p.at,0,1e15,0),books:{},trips:p.trips.slice(0,30).map(t=>({k:key(t.k),name:String(t.name||'Leg').slice(0,50),start:okDate(t.start)?t.start:'2027-05-01',ret:Math.round(num(t.ret,0,20,0)),from:PT.includes(t.from)?t.from:'home',to:PT.includes(t.to)?t.to:'home',...(t.fb||t.fly===true?{fb:true}:{}),...(t.h?{h:1}:{}),...(t.auto?{auto:1}:{}),...(okDate(t.fin)?{fin:t.fin}:{}),
    stops:(Array.isArray(t.stops)?t.stops:[]).slice(0,120).map(s=>{const r={k:key(s.k),id:key(s.id),n:String(s.n||'Stop').slice(0,60),lat:num(s.lat,-16,72,39),lon:num(s.lon,-172,-60,-98),d:Math.round(num(s.d,1,60,1)),t:Math.round(num(s.t,0,14,0)),note:String(s.note||'').slice(0,500)};if(s.fly||t.fly===true&&s===t.stops[0])r.fly=true;if(gidOk(s.g)){r.g=s.g;r.gt=num(s.gt,0,1e6,0)}if(s.mi!=null)r.mi=num(s.mi,0,9999,0);if(s.hr!=null)r.hr=num(s.hr,0,200,0);if(KIND[s.c])r.c=s.c;
      const x={};for(const [i,q] of Object.entries(plain(s.x)?s.x:{}).slice(0,200))if(/^[a-z]\d{1,24}$/.test(i)&&KIND[q?.c]&&q.n)x[i]={n:str(q.n,80),c:q.c,lat:coord(q.lat,90),lon:coord(q.lon,180),...(gidOk(q.g)&&coord(q.lat,90)!==null?{g:q.g,gt:num(q.gt,0,1e6,0)}:{}),...(web(q.url)?{url:web(q.url)}:{}),...(Number.isInteger(q.w)&&Math.abs(q.w)<=60?{w:q.w}:{}),...(q.rt===1||q.rt===2?{rt:q.rt}:{}),...(Number.isFinite(q.o)?{o:num(q.o,0,9999,0)}:{}),...(T24.test(q.at||'')?{at:q.at}:{}),...(q.hr!=null&&q.hr!==''?{hr:num(q.hr,0,24,1)}:{}),...(q.mi>0?{mi:num(q.mi,0,500,0)}:{}),...(q.cost>0?{cost:num(q.cost,0,1e5,0)}:{}),...(q.note?{note:str(q.note,1000)}:{})};if(Object.keys(x).length)r.x=x;
      const dn={};for(const [i,q] of Object.entries(plain(s.dn)?s.dn:{}).slice(0,90))if(/^(-?\d{1,2}|h\d{1,2})$/.test(i)&&plain(q)){const z={...(q.t?{t:str(q.t,80)}:{}),...(q.n?{n:str(q.n,4000)}:{}),...(q.s!=null?{s:num(q.s,0,23,8)}:{})};if(Object.keys(z).length)dn[i]=z}if(Object.keys(dn).length)r.dn=dn;return r})}))};
  for(const [k,v] of Object.entries(p.books||{}).slice(0,400))if(/^[\w-]{1,60}$/.test(k))o.books[k]={done:!!v?.done,ref:String(v?.ref||'').slice(0,60)};
  if(p.par)o.par=key(p.par);const kit=kitClean(p.kit);if(kit)o.kit=kit;if(p.gone)o.gone=true;if(['next','done'].includes(p.status))o.status=p.status;if(web(p.url))o.url=web(p.url);if(p.note)o.note=str(p.note,5000);if(bookOk(p.book))o.book=p.book;const b=pbTidy(p.pb);if(b)o.pb=b;if(num(p.mi,0,1e5,0)>0)o.mi=Math.round(num(p.mi,0,1e5,0));
  return o;
}

/* ---------- storage on this device ---------- */
export const idb=(()=>{let p;const open=()=>p??=new Promise((ok,no)=>{const r=indexedDB.open('parks27hub',1);r.onupgradeneeded=()=>{r.result.createObjectStore('docs');r.result.createObjectStore('img')};r.onsuccess=()=>{const d=r.result;d.onclose=()=>p=null;d.onversionchange=()=>{d.close();p=null};ok(d)};r.onerror=()=>{p=null;no(r.error)}});
  const go=(s,m,f)=>open().then(d=>new Promise((ok,no)=>{const t=d.transaction(s,m),q=f(t.objectStore(s));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error||q?.error||Error('storage'))}));
  // iPhones can drop this connection while the app is in the background, so a failure opens a new one and tries once more.
  const run=(s,m,f)=>go(s,m,f).catch(e=>{if(e?.name==='QuotaExceededError')throw e;p=null;return go(s,m,f)});
  return {get:(s,k)=>run(s,'readonly',o=>o.get(k)),put:(s,k,v)=>run(s,'readwrite',o=>o.put(v,k)),del:(s,k)=>run(s,'readwrite',o=>o.delete(k)),keys:s=>run(s,'readonly',o=>o.getAllKeys()),all:s=>run(s,'readonly',o=>o.getAll()),
    many:L=>{const f=()=>open().then(d=>new Promise((ok,no)=>{const t=d.transaction(['docs','img'],'readwrite');for(const [s,k,v] of L)v===undefined?t.objectStore(s).delete(k):t.objectStore(s).put(v,k);t.oncomplete=()=>ok();t.onerror=t.onabort=()=>no(t.error||Error('storage'))}));return L.length?f().catch(e=>{if(e?.name==='QuotaExceededError')throw e;p=null;return f()}):Promise.resolve()}}})();
const pool=async(L,n,f)=>{let i=0;await Promise.all(Array.from({length:Math.min(n,L.length)},async()=>{while(i<L.length){const k=i++;await f(L[k],k)}}))};
const HB={},hdirty=new Set(),hpush=new Set(),dirty=new Set(),pushing=new Set(),base={},UP=new Set();let db=null,fb=null,offs=[],nostore=false;
const keepDoc=k=>{const [c,id]=k.split('/'),v=HUB[c][id];return (v||hdirty.has(k)?idb.put('docs',k,{v:v||null,b:HB[k]||null,d:hdirty.has(k)}):idb.del('docs',k)).catch(()=>{if(!nostore&&!S.live){nostore=true;toast('This browser blocks storage, so changes last only until you close the page.')}})};
const LS='parks27',LB='parks27base',path=id=>id==='settings'?'settings/main':'plans/'+id;
const val=id=>id==='settings'?cl(SET):P[id]?cl(P[id]):null,tidy=(id,v)=>{if(id==='settings')return v&&cl(v);const c=clean(v);return c&&{...c,id}},both=(id,b,m,t)=>id==='settings'?merge(b,m,t):tidy(id,mergePlan(b,m,t))||m;
export function loadSet(v){if(!v||typeof v!=='object')return;for(const k in v){if(k==='seen')continue;if(k in DEF){const x=+v[k];if(x===x&&LIM[k]&&x>=LIM[k][0]&&x<=LIM[k][1])SET[k]=x}else if(typeof v[k]==='string')SET[k]=str(v[k].replace(/[^\w-]/g,''),80);else if(typeof v[k]==='boolean')SET[k]=v[k]}if(plain(v.seen)){SET.seen={};for(const k in v.seen)if(PARKS[k])SET.seen[k]=!!v.seen[k]}}
const put=(id,v)=>{if(same(val(id),v))return false;if(id==='settings')loadSet(v);else P[id]=cl(v);return true};
// The other versions keep trips and settings in this same place, so anything of theirs that isn't read here is left in it
const local=()=>{try{const o=JSON.parse(localStorage.getItem(LS)||'{}')||{};localStorage.setItem(LS,JSON.stringify({...o,P:{...o.P,...P},SET}));return true}catch{return false}},mirror=()=>{if(!CLOUD)return;local();try{const o=JSON.parse(localStorage.getItem(LB)||'{}')||{};localStorage.setItem(LB,JSON.stringify({...o,...base}))}catch{}};
// Ready-made trips from the first version only count once someone has changed them
export const PRE0={"one_one0":"2027-04-03|maca10,hosp20,pefo12,sagu30,chir20,whsa20,cave20,gumo10,bibe40,bisc14,ever30,drto40,cong12,grsm40,neri30,shen40,acad42,cuva22,indu30,isro32,voya30,thro21,wica20,badl30,grte41,yell50,glac70,noca40,mora40,crla30,lavo30,pinn10,chis20,sequ20,kica10,yose40,grba40,meve30,blca20,grsa20,romo40,jeff12","two_two0":"2027-03-06|maca10,hosp20,pefo12,sagu30,chir20,whsa20,cave20,gumo10,bibe40,bisc14,ever30,drto40,cong12,grsm40,neri30,shen40,acad42,cuva22","two_two1":"2027-06-19|indu10,isro32,voya30,thro21,wica20,badl20,grte41,yell40,glac50,noca40,mora30,crla30,lavo30,pinn20,chis20,sequ20,kica10,yose40,grba40,meve30,blca20,grsa20,romo40,jeff12","three_three0":"2027-03-06|jeff10,hosp20,pefo12,sagu30,chir20,whsa20,cave20,gumo10,bibe40,bisc14,ever30,drto40,cong12","three_three1":"2027-06-19|indu10,isro32,voya30,thro21,wica20,badl20,grte41,yell40,glac50,noca40,mora30,crla30,lavo30,pinn20,chis20,sequ20,kica10,yose40,grba40,meve30,blca20,grsa20,romo40","three_three2":"2027-10-09|cuva20,acad42,shen32,neri30,grsm40,maca30","eight_eight0":"2027-02-27|hosp20,bibe31,gumo10,cave10,whsa10,chir20,sagu10,pefo20,jeff11","eight_eight1":"2027-04-17|neri20,shen20,grsm30,maca20","eight_eight2":"2027-06-05|romo31,grsa20,meve10,blca20","eight_eight3":"2027-07-10|badl21,wica10,grte30,yell30,glac40,thro10","eight_eight4":"2027-08-14|indu10,isro21,voya30","eight_eight5":"2027-09-11|noca20,mora20,crla20,lavo20,pinn20,chis10,sequ10,kica10,yose20,grba20","eight_eight6":"2027-10-09|cuva10,acad32","eight_eight7":"2027-12-04|cong20,bisc11,ever20,drto20"};
const split=p=>p.trips.filter(t=>t.stops.length).length>1;
function unleg(){for(const p of Object.values(P)){if(p.trips.length<2)continue;const L=p.trips.filter(t=>t.stops.length);if(L.length<2){p.trips=[L[0]||p.trips[0]];continue}if(p.gone)continue;
  L.forEach((t,i)=>{const id=(p.id+'_'+t.k).slice(0,40);if(P[id])return;const K=new Set(t.stops.map(s=>s.k));P[id]={id,name:t.name.slice(0,40),order:p.order+(i+1)/100,at:0,par:p.id,trips:[cl(t)],books:Object.fromEntries(Object.entries(p.books||{}).filter(([k])=>k==='pass'||K.has(k.slice(0,k.lastIndexOf('-'))))),...(p.status?{status:p.status}:{})}})}}
const sig=t=>t.start+'|'+t.stops.map(s=>s.id+s.d+s.t).join();
const ours=p=>!!(p.at||P[p.par]?.at&&PRE0[p.id]!==sig(p.trips[0]));
export const plans=()=>{unleg();return Object.values(P).filter(p=>!p.gone&&!split(p)&&(ours(p)||p.status)).sort((a,b)=>a.order-b.order)};

/* ---------- changing things, with undo ---------- */
export const who=()=>S.user?.displayName?.split(' ')[0]||gget('parks27me')||'',mine=x=>!x.by||x.by===who()||x.by==='You'||x.by===gget('parks27me');
const undos=[];
const snapHub=ks=>ks.map(k=>{const [c,id]=k.split('/');return [c,id,HUB[c][id]?cl(HUB[c][id]):null]});
function write(L){const ks=[];for(const [c,id,v] of L){const k=c+'/'+id;if(v){HUB[c][id]=tidyHub(c,id,{...cl(v),id,at:now()});if(!HUB[c][id])delete HUB[c][id]}else delete HUB[c][id];hdirty.add(k);ks.push(k)}
  const p=idb.many(ks.map(k=>{const [c,id]=k.split('/');return ['docs',k,HUB[c][id]||HB[k]?{v:HUB[c][id]||null,b:HB[k]||null,d:true}:undefined]})).catch(()=>Promise.all(ks.map(keepDoc)));
  emit();clearTimeout(write.t);if(S.live){sync('Saving');write.t=setTimeout(hubPush,300)}else sync(CLOUD&&!S.user?'Saved on this device. Sign in to share.':'Saved on this device');return p}
// Saves one or more records. say is the note shown, with a way to take it back.
export function saveMany(L,say){const was=snapHub(L.map(([c,id])=>c+'/'+id)),p=write(L);if(say){undos.push(()=>write(was));toast(say,()=>{write(was);unToast()})}return p}
export const saveDoc=(c,id,v,say)=>saveMany([[c,id,v]],say);
export const newId=p=>p+uid()+uid();
// Deleting puts a record in Recently deleted for 30 days
export function trash(c,id,say){const v=HUB[c][id];if(!v)return;if(!BINC.includes(c))return saveDoc(c,id,null,say||'Deleted.');const b=c+'-'+id;return saveMany([['bin',b,{id:b,c,when:now(),by:who(),v:cl(v)}],[c,id,null]],say||'Deleted. It stays in Recently deleted for 30 days.')}
export function restore(b){const x=HUB.bin[b];if(!x)return;if(x.c==='plans'){P[x.v.id]={...clean({...cl(x.v),gone:false}),id:x.v.id,at:now()};savePlan(x.v.id);write([['bin',b,null]])}else write([[x.c,x.v.id,cl(x.v)],['bin',b,null]]);toast('It\'s back.')}
export function purge(b){const x=HUB.bin[b];if(!x)return;const gone=(x.v.photos||[]).map(p=>p.id);write([['bin',b,null]]);for(const id of gone)if(!picUsed(id))dropImg(id);if(x.c==='papers')paperDrop(x.v)}
const binSweep=()=>{for(const x of Object.values(HUB.bin))if(x.when&&now()-x.when>30*DAY)purge(x.id)};
export function savePlan(id){dirty.add(id);clearTimeout(savePlan.t);emit();if(!S.live){sync(local()?CLOUD&&!S.user?'Saved on this device. Sign in to share.':'Saved on this device':'Not saved. This browser blocks storage.');return}sync('Saving');savePlan.t=setTimeout(flush,600)}
// Changes a trip. Undo keeps whatever the other person changed in the meantime.
export function edit(id,f,say){const p=P[id];if(!p)return;const was=cl(p);f(p);if(same(was,p))return emit();p.at=now();const did=cl(p);P[id]=p;savePlan(id);if(say)toast(say,()=>{const n=P[id];P[id]=n?{...clean(mergePlan(did,n,was)),id,at:now()}:was;savePlan(id);unToast()})}
export function addPlan(name,start,from){const id='c'+uid(),order=Math.min(990,Math.max(0,...Object.values(P).map(p=>p.order||0))+1);P[id]={...clean({id,name,order,at:now(),books:{},trips:[{k:uid(),name:'Trip',start,ret:0,from:from||'home',to:'home',auto:1,stops:[]}]}),id};savePlan(id);return id}
export function dropPlan(id){const p=P[id];if(!p)return;const was=cl(p);write([['bin','plans-'+id,{id:'plans-'+id,c:'plans',when:now(),by:who(),v:was}]]);P[id]={...cl(p),gone:true,at:now()};savePlan(id);toast(p.name+' deleted. It stays in Recently deleted for 30 days.',()=>{P[id]={...was,at:now()};savePlan(id);write([['bin','plans-'+id,null]]);unToast()})}
export const setSet=(k,v)=>{SET[k]=v;dirty.add('settings');savePlan('settings')};

/* ---------- sharing ---------- */
const soon=(p,ms)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(Error('offline')),ms))]),pushed=new Map(),lastSnap={};let hbusy=false,dbusy=false,busy=false;
// The shared copy can still send a list from just before our own change. That older version is passed over until the list catches up.
function oldNews(c,k,v){const q=pushed.get(k);if(!q)return false;const nw=v?!!q.v&&same(v,q.v):!q.v,left=15000-(Date.now()-q.t);if(nw||left<=0||!q.was.some(x=>v?!!x&&same(x,v):!x)){pushed.delete(k);return false}clearTimeout(oldNews[c]);oldNews[c]=setTimeout(()=>{if(S.live&&lastSnap[c])hubTake(c,lastSnap[c])},left+200);return true}
// When both of you changed the same thing, words, photos, places and parks from both sides are kept.
const joinHub=(c,b,m,t)=>{const o=merge(b,m,t),f=(k,g)=>{if(m[k]!==undefined||t[k]!==undefined)o[k]=g(b?.[k],m[k],t[k])};if(c==='bin'||!plain(m)||!plain(t))return o;
  for(const k of ['text','note'])f(k,mergeText);f('photos',(b,m,t)=>mergeList(b,m,t,x=>x.id));f('places',(b,m,t)=>mergeList(b,m,t,x=>x.n));f('parks',(b,m,t)=>mergeList(b,m,t,x=>x));if(c==='papers')f('to',(b,m,t)=>mergeList(b,m,t,x=>x));if(m.no||t.no)o.no=[...new Set([...(t.no||[]),...(m.no||[])])];return o};
async function pushDocs(){
  if(dbusy)return false;dbusy=true;let bad=false,ch=false,stop=false;
  await pool([...hdirty],6,async k=>{if(stop)return;const [c,id]=k.split('/'),mine=HUB[c][id]?cl(HUB[c][id]):null,b=HB[k];let was=[b||null];hdirty.delete(k);hpush.add(k);
    try{let out=mine;
      if(db.update)out=await soon(db.update(k,raw=>{const t=raw&&tidyHub(c,id,raw);was=[b||null,t||null];if(!mine)return null;if(!t||b&&same(t,b))return mine;return tidyHub(c,id,joinHub(c,b,mine,t))||mine}),15000);
      else if(mine)await db.doc(k).set(mine);else await db.doc(k).delete();
      const nw=HUB[c][id];if(out){HB[k]=cl(out);if(nw&&!same(nw,out)){HUB[c][id]=same(nw,mine)?cl(out):tidyHub(c,id,joinHub(c,mine,nw,out));ch=true}}else delete HB[k];pushed.set(k,{v:out||null,was,t:Date.now()})}
    catch(e){bad=true;hdirty.add(k);if(e?.code==='permission-denied'&&!stop){stop=true;toast('That could not be shared. Check that your Firestore rules cover the whole database.')}}
    hpush.delete(k);keepDoc(k)});
  dbusy=false;if(ch)emit();return bad;
}
async function pushImgs(L,n){let bad=false,stop=false;await pool(L,n,async k=>{if(stop||!S.live)return;let r;try{r=await idb.get('img',k)}catch{bad=stop=true;return}if(!r){await unmark(k);return}
    try{await soon(db.put?db.put(k,{d:r.d}):db.doc(k).set({d:r.d}),60000);UP.delete(k);S.up=upN();await idb.many([['img',k,{d:r.d,up:true}],['docs','up/'+k,undefined]])}catch(e){bad=true;if(!/invalid-argument|resource-exhausted/.test(e?.code||''))stop=true}
    emit();if(hdirty.size&&!dbusy)await pushDocs()});return bad}
const upN=()=>new Set([...UP].map(k=>k.split('/')[1].replace(/_\d+$/,''))).size;
export async function hubPush(){
  if(!S.live||!db)return;if(hbusy){hubPush.again=true;return}hbusy=true;let bad=false;
  if(UP.size&&!navigator.onLine)bad=true;else{const n=upN();if(n)bad=await pushImgs([...UP].filter(k=>k[0]==='t'),6);bad=await pushDocs()||bad;if(n&&!bad){sync('Sharing photos');bad=await pushImgs([...UP].filter(k=>k[0]==='p'),3);if(!bad)bad=await pushImgs([...UP].filter(k=>k[0]==='f'),2)}}
  if(!navigator.onLine&&hdirty.size)bad=true;hbusy=false;S.up=upN();if(!dirty.size)sync(bad?'Saved on this device. It will share when you have a signal.':'All changes saved');emit();
  clearTimeout(hubPush.t);if(bad)hubPush.t=setTimeout(hubPush,10000);else if(hubPush.again||UP.size||hdirty.size){hubPush.again=false;hubPush.t=setTimeout(hubPush,50)}
}
function hubTake(c,s){
  if(s.metadata?.fromCache&&CLOUD)return;lastSnap[c]=s;const seen=new Set();let ch=false;
  for(const d of s.docs){const k=c+'/'+d.id,v=tidyHub(c,d.id,d.data());seen.add(k);if(!v||oldNews(c,k,v))continue;const b=HB[k],mine=HUB[c][d.id];
    if(hdirty.has(k)||hpush.has(k)){if(mine){const n=tidyHub(c,d.id,joinHub(c,b,mine,v));if(!same(n,mine)){HUB[c][d.id]=n;ch=true}}}else if(!same(mine,v)){HUB[c][d.id]=v;ch=true}
    HB[k]=v;keepDoc(k)}
  for(const k of Object.keys(HB))if(k.startsWith(c+'/')&&!seen.has(k)&&!hdirty.has(k)&&!hpush.has(k)&&!oldNews(c,k,null)){const id=k.split('/')[1],old=HUB[c][id];delete HB[k];delete HUB[c][id];if(c==='bin')for(const p of old?.v.photos||[])if(!picUsed(p.id)&&!UP.has('photos/'+p.id)&&!UP.has('thumbs/'+p.id))dropImg(p.id,true);keepDoc(k);ch=true}
  if(ch)emit();if(c==='bin')binSweep();if(hdirty.size||UP.size)hubPush();
}
function got(id,raw){const v=tidy(id,raw);if(!v)return false;const b=base[id]||v,mine=val(id);base[id]=v;return put(id,mine&&(dirty.has(id)||pushing.has(id))?both(id,b,mine,v):v)}
async function flush(){
  if(!S.live)return;if(busy){savePlan.t=setTimeout(flush,400);return}busy=true;let bad=false;
  for(const id of [...dirty]){dirty.delete(id);pushing.add(id);const mine=val(id),b=base[id];
    try{let out=mine;
      if(db.update)out=await soon(db.update(path(id),raw=>{const t=raw&&tidy(id,raw);if(!mine)return null;if(!t||!b||same(t,b))return mine;const o=both(id,b,mine,t);if(id!=='settings')o.at=now();return o}),12000);
      else if(mine)await db.doc(path(id)).set(mine);else await db.doc(path(id)).delete();
      if(out){const nw=val(id);base[id]=cl(out);if(nw&&put(id,same(nw,mine)?out:both(id,mine,nw,out)))emit()}else delete base[id]}
    catch(e){bad=true;dirty.add(id);if(e?.code==='permission-denied'||!db.update){dirty.delete(id);toast('That change could not be shared. You may not have edit access.')}local()}
    pushing.delete(id)}
  busy=false;mirror();sync(bad?'Saved on this device. It will share when you have a signal.':'All changes saved');if(bad&&dirty.size)savePlan.t=setTimeout(flush,8000);
}
function listen(ready,fail){
  offs.push(db.collection('plans').onSnapshot(s=>{
    if(s.metadata?.fromCache&&!S.live)return;const start=!S.live,ids=new Set(s.docs.map(d=>d.id));let ch=false;
    if(start){ready?.(s);if(CLOUD)join(s)}
    for(const d of s.docs){if(start&&HOSTED&&(P[d.id]?.at||0)>num(d.data()?.at,0,1e15,0))dirty.add(d.id);if(got(d.id,d.data()))ch=true}
    for(const id of Object.keys(base))if(id!=='settings'&&!ids.has(id)&&!pushing.has(id)){delete base[id];if(dirty.has(id))continue;delete P[id];ch=true}
    S.live=true;if(start){pushed.clear();for(const c of COLL){delete lastSnap[c];offs.push(db.collection(c).onSnapshot(s=>hubTake(c,s),()=>{}))}imgWake()}mirror();if(!dirty.size&&!pushing.size)sync('All changes saved');else if(start)savePlan([...dirty][0]);if(ch||start)emit();
  },e=>fail?.(e)));
  offs.push(db.doc('settings/main').onSnapshot(s=>{if(s.metadata?.fromCache&&CLOUD)return;if(s.exists){if(got('settings',s.data()))emit();mirror()}},()=>{}));
}
// The first time this browser connects, trips changed here are kept: added if the shared set lacks them, or saved beside the shared one.
function join(s){
  dirty.clear();const shared=new Map(s.docs.map(d=>[d.id,tidy(d.id,d.data())]));let old={};try{old=JSON.parse(localStorage.getItem(LB)||'{}')}catch{}
  if(gget('parks27cloud')===window.FIREBASE_CONFIG.projectId){for(const id in old){base[id]=old[id];if(id!=='settings'&&P[id]&&!same(P[id],old[id]))dirty.add(id)}if(old.settings&&!same(SET,old.settings))dirty.add('settings');for(const id in P)if(P[id].at&&!old[id])dirty.add(id)}
  else for(const p of Object.values(P)){if(!p.at)continue;const t=shared.get(p.id);if(!t)dirty.add(p.id);else if(!same({...t,at:0},{...p,at:0})&&!p.gone){const n=cl(p);n.id='c'+uid();n.name=p.name.slice(0,25)+' (my copy)';n.order=p.order+.5;n.at=now();P[n.id]=n;dirty.add(n.id)}}
  gset('parks27cloud',window.FIREBASE_CONFIG.projectId);
}
async function cloud(){
  if(fb||cloud.on)return;cloud.on=true;clearTimeout(cloud.t);sync('Connecting');
  try{fb=await firebaseConnect(window.FIREBASE_CONFIG)}catch{sync('Offline. Saved on this device.');cloud.t=setTimeout(cloud,30000);return}finally{cloud.on=false}
  fb.onUser(u=>{const was=S.user;S.user=u;emit();if(!u){if(was)location.reload();else sync('Sign in to share');return}if(was)return;db=fb.db;sync('Connecting');
    listen(null,e=>{offs.forEach(f=>f?.());offs=[];S.live=false;if(e?.code==='permission-denied'){sync('No access');toast((u.email||'This account')+' is not on the list in your Firestore rules. Add it there, then sign in again.')}else sync('Not connected. Saved on this device.')})});
}
export async function signIn(){
  if(HOSTED||!CLOUD){toast('Sharing isn\'t set up on this copy.');return}if(!fb){toast('Still connecting. Try again in a moment.');cloud();return}
  try{await fb.signIn()}catch(e){const c=e?.code||'';if(/closed|cancelled/.test(c))return;toast(/unauthorized-domain/.test(c)?'Add '+location.hostname+' to the authorized domains in Firebase Authentication.':/popup-blocked/.test(c)?'Your browser blocked the sign-in window. Allow pop-ups for this site.':'Sign-in did not work. '+c)}
}
export const signOut=()=>fb?.signOut();
export async function start(){
  try{const d=JSON.parse(localStorage.getItem(LS)||'null');if(d){for(const [k,v] of Object.entries(d.P||{})){const c=clean(v);if(c&&key(k)===k&&c.at>(P[k]?.at||0))P[k]={...c,id:k}}loadSet(d.SET)}}catch{}
  try{const keys=await idb.keys('docs');for(const k of keys){if(k.startsWith('up/')){UP.add(k.slice(3));continue}if(k.startsWith('hold/')){idb.del('img',k.slice(5)).catch(()=>{});idb.del('docs',k).catch(()=>{});continue}const r=await idb.get('docs',k),[c,id]=k.split('/');if(!HUB[c]||!r)continue;const v=r.v&&tidyHub(c,id,r.v);if(v&&!HUB[c][id])HUB[c][id]=v;if(r.b)HB[k]=r.b;if(r.d)hdirty.add(k)}S.up=upN()}catch{}
  S.ready=true;emit();
  if(!HOSTED){if(CLOUD)cloud();else{sync('Saved on this device');binSweep()}return}
  const late=setTimeout(()=>{if(!S.live)sync('Saved on this device')},10000);
  try{db=await window.claude.use('db')}catch{db=null}try{assets=await window.claude.use('assets')}catch{}
  if(!db){clearTimeout(late);sync('Saved on this device');return}listen(()=>clearTimeout(late),()=>{clearTimeout(late);sync('Saved on this device')});
}
let away=0;const wake=()=>{const gone=away?Date.now()-away:0;away=0;if(CLOUD&&!fb)cloud();else if(S.live&&gone>6e4&&!hbusy&&!busy)fb?.wake?.();if(S.live){clearTimeout(hubPush.t);if(UP.size||hdirty.size)hubPush();if(dirty.size)flush()}emit()};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){away=Date.now();if(dirty.size)local()}else wake()});addEventListener('online',wake);addEventListener('offline',emit);

/* ---------- photos ---------- */
const JPG=/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/,mem=new Map();let assets=null,waiters=new Set();
const asset=id=>id.startsWith('a_'),unmark=async k=>{UP.delete(k);S.up=upN();await idb.del('docs','up/'+k).catch(()=>{})};
export const picUsed=id=>[...Object.values(HUB.log),...Object.values(HUB.pics),...Object.values(HUB.bin).map(x=>x.v)].some(e=>e.photos?.some(p=>p.id===id));
export function dropImg(id,localOnly){for(const s of ['thumbs/','photos/']){mem.delete(s+id);idb.del('img',s+id).catch(()=>{});idb.del('docs','hold/'+s+id).catch(()=>{});if(UP.has(s+id))unmark(s+id);if(!localOnly&&S.live&&!asset(id))(db.update?db.update(s+id,()=>null):db.doc(s+id).delete()).catch(()=>{})}if(!localOnly&&asset(id))assets?.delete(id.slice(2)).catch(()=>{})}
export const memImg=k=>{const id=k.split('/')[1];return asset(id)?'/_blob/'+encodeURIComponent(id.slice(2)):mem.get(k)};
export async function getImg(k){
  const id=k.split('/')[1];if(asset(id))return '/_blob/'+encodeURIComponent(id.slice(2));if(mem.has(k))return mem.get(k);let d;try{d=(await idb.get('img',k))?.d}catch{}
  if(!d&&S.live){try{const s=await db.doc(k).get();if(s.exists){d=s.data().d;if(JPG.test(d))idb.put('img',k,{d,up:true}).catch(()=>{})}}catch{}}
  if(!JPG.test(d||''))return null;if(k.startsWith('thumbs/')){mem.set(k,d);if(mem.size>900)mem.delete(mem.keys().next().value)}return d;
}
// Pictures asked for before sharing has connected are asked for again once it has
export const onImgs=f=>{waiters.add(f);return ()=>waiters.delete(f)};const imgWake=()=>{for(const f of [...waiters])f()};

// Reads the date and place a camera stored in a photo, when it kept them.
export async function exif(file){
  try{let v=new DataView(await file.slice(0,262144).arrayBuffer()),t=-1;
    if(v.getUint16(0)===0xFFD8){let p=2;while(p<v.byteLength-10){const m=v.getUint16(p),n=v.getUint16(p+2);if(m===0xFFE1&&v.getUint32(p+4)===0x45786966){t=p+10;break}if((m&0xFF00)!==0xFF00)break;p+=2+n}}
    else{const b=new Uint8Array(await file.slice(0,3e7).arrayBuffer());for(let i=0;i<b.length-12;i++)if(b[i]===0x45&&b[i+1]===0x78&&b[i+2]===0x69&&b[i+3]===0x66&&!b[i+4]&&!b[i+5]&&(b[i+6]===0x4D&&b[i+7]===0x4D||b[i+6]===0x49&&b[i+7]===0x49)){t=i+6;v=new DataView(b.buffer);break}}
    const size=()=>{try{const d=new DataView(v.buffer);if(d.getUint16(0)!==0xFFD8)return {};let p=2;while(p<d.byteLength-10){if(d.getUint8(p)!==0xFF){p++;continue}const m=d.getUint8(p+1);if(m===0xFF){p++;continue}if(m>=0xC0&&m<=0xCF&&m!==0xC4&&m!==0xC8&&m!==0xCC)return {h:d.getUint16(p+5),w:d.getUint16(p+7)};if(m===0xD8||m>=0xD0&&m<=0xD7){p+=2;continue}if(m===0xDA)break;p+=2+d.getUint16(p+2)}}catch{}return {}},px=size();if(t<0)return px;const L=v.getUint16(t)===0x4949,u16=o=>v.getUint16(t+o,L),u32=o=>v.getUint32(t+o,L);
    const dir=o=>{const r={};for(let i=0,c=u16(o);i<c;i++){const q=o+2+i*12;r[u16(q)]={n:u32(q+4),v:q+8}}return r},a=dir(u32(4)),out={...px},text=x=>{let s='';const o=x.n>4?u32(x.v):x.v;for(let i=0;i<x.n-1;i++)s+=String.fromCharCode(v.getUint8(t+o+i));return s};
    try{if(a[0x8769]){const x=dir(u32(a[0x8769].v))[0x9003];const s=x&&text(x).slice(0,10).replace(/:/g,'-');if(okDate(s))out.date=s}}catch{}
    try{if(a[0x8825]){const g=dir(u32(a[0x8825].v)),deg=x=>{const o=u32(x.v),r=i=>u32(o+i*8)/(u32(o+i*8+4)||1);return r(0)+r(1)/60+r(2)/3600};if(g[2]&&g[4]){const la=deg(g[2])*(text(g[1])[0]==='S'?-1:1),lo=deg(g[4])*(text(g[3])[0]==='W'?-1:1);if((la||lo)&&Math.abs(la)<=90&&Math.abs(lo)<=180)Object.assign(out,{lat:la,lon:lo})}}}catch{}
    return out}catch{return {}}
}
// Two helpers shrink photos in the background, so the screen never freezes. Each photo is opened once, and both sizes come from that.
// The largest version that fits in one saved record (1 MB) wins.
const SIZES=[[2560,.84],[2560,.76],[2300,.76],[2048,.76],[2048,.68],[1800,.66],[1500,.62],[1100,.6]],WMAX=745000,SMALL=[560,.72];
const WSRC=`self.onmessage=async e=>{const {n,f,S,M,T}=e.data;try{const b=await createImageBitmap(f),R=new FileReaderSync(),mk=(s,w,h,max)=>{const k=Math.min(1,max/Math.max(w,h)),c=new OffscreenCanvas(Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k))),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(s,0,0,c.width,c.height);return c};
let c=mk(b,b.width,b.height,S[0][0]),o;b.close();for(const [m,q] of S){const d=m===S[0][0]?c:mk(c,c.width,c.height,m);o=await d.convertToBlob({type:'image/jpeg',quality:q});if(o.type!=='image/jpeg')throw Error('type');if(o.size<M)break}
const t=await mk(c,c.width,c.height,T[0]).convertToBlob({type:'image/jpeg',quality:T[1]});postMessage({n,full:R.readAsDataURL(o),small:R.readAsDataURL(t)})}catch(x){postMessage({n,err:String(x)})}}`;
let wks=null,wnum=0;const wwait=new Map(),wbad=new Set();
function wkAsk(f){
  if(wks===null){wks=[];if(typeof Worker!=='undefined'&&typeof OffscreenCanvas!=='undefined'&&typeof createImageBitmap!=='undefined')try{const u=URL.createObjectURL(new Blob([WSRC],{type:'text/javascript'}));for(let i=0;i<2;i++){const w=new Worker(u);w.onmessage=e=>{const p=wwait.get(e.data.n);wwait.delete(e.data.n);if(p){clearTimeout(p.t);e.data.err?p.no(Error(e.data.err)):p.ok(e.data)}};w.onerror=()=>{wks=[];for(const p of wwait.values())p.no(Error('worker'));wwait.clear()};wks.push(w)}}catch{wks=[]}}
  if(!wks.length||wbad.has(f.type))return Promise.reject(Error('none'));const n=++wnum;return new Promise((ok,no)=>{wwait.set(n,{ok,no,t:setTimeout(()=>{wwait.delete(n);no(Error('slow'))},30000)});wks[n%wks.length].postMessage({n,f,S:SIZES,M:WMAX,T:SMALL})});
}
let slowLane=Promise.resolve();   // phones run out of memory if several photos open at once here, so these go one by one
const shrink=file=>wkAsk(file).catch(e=>{if(!/none|slow|worker/.test(e.message))wbad.add(file.type);const p=slowLane.then(()=>shrink1(file));slowLane=p.catch(()=>{});return p});
async function shrink1(file){
  const im=new Image(),u=URL.createObjectURL(file);im.src=u;try{await im.decode()}finally{setTimeout(()=>URL.revokeObjectURL(u),2000)}
  const mk=(s,w,h,max)=>{const k=Math.min(1,max/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(s,0,0,c.width,c.height);return c};
  const c=mk(im,im.naturalWidth,im.naturalHeight,SIZES[0][0]);let full;for(const [m,q] of SIZES){full=(m===SIZES[0][0]?c:mk(c,c.width,c.height,m)).toDataURL('image/jpeg',q);if(full.length<WMAX*1.37)break}return {full,small:mk(c,c.width,c.height,SMALL[0]).toDataURL('image/jpeg',SMALL[1])};
}

// Shrinks a photo and holds it on this device until the thing it belongs to is saved
export async function stash(f){const {full,small}=await shrink(f),id='p'+uid()+uid();
  if(HOSTED&&assets){const b=await (await fetch(full)).blob();return 'a_'+(await assets.upload(b)).id}
  try{await idb.many([['docs','hold/thumbs/'+id,{t:1}],['docs','hold/photos/'+id,{t:1}],['img','thumbs/'+id,{d:small,up:'hold'}],['img','photos/'+id,{d:full,up:'hold'}]])}catch{dropImg(id,true);throw Error('store')}mem.set('thumbs/'+id,small);return id}
export async function keepImgs(L){const K=L.filter(id=>!asset(id)).flatMap(id=>['thumbs/'+id,'photos/'+id]);K.forEach(k=>UP.add(k));S.up=upN();await idb.many(K.flatMap(k=>[['docs','up/'+k,{t:Date.now()}],['docs','hold/'+k,undefined]])).catch(()=>{});try{if(!await navigator.storage.persisted())navigator.storage.persist()}catch{}if(S.live){clearTimeout(hubPush.t);hubPush.t=setTimeout(hubPush,200)}emit()}

/* ---------- documents ---------- */
const PCH=880000,B64=/^[A-Za-z0-9+/=]+$/,fkeys=d=>Array.from({length:d.n},(_,i)=>`files/${d.id}_${i}`);
const b64of=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]||'');r.onerror=()=>no(r.error);r.readAsDataURL(b)});
export async function addPaper(file,trip,to=[]){
  if(file.size>20e6){toast('That file is over 20 MB. Try a smaller copy.');return null}const id='d'+uid()+uid(),s=await b64of(file),Q=[];for(let i=0;i<s.length;i+=PCH)Q.push(s.slice(i,i+PCH));const K=Q.map((_,i)=>`files/${id}_${i}`);
  await idb.many(Q.flatMap((d,i)=>[['img',K[i],{d}],['docs','up/'+K[i],{t:Date.now()}]]));K.forEach(k=>UP.add(k));S.up=upN();await saveDoc('papers',id,{name:file.name.replace(/\.[a-z0-9]{2,5}$/i,''),type:file.type||'application/octet-stream',size:file.size,n:Q.length,trip,to,add:today(),by:who()},'Document saved.');return id;
}
async function chunk(k){let d;try{d=(await idb.get('img',k))?.d}catch{}if(!d&&S.live){try{const s=await db.doc(k).get();if(s.exists){d=s.data().d;if(B64.test(d||''))idb.put('img',k,{d}).catch(()=>{})}}catch{}}return B64.test(d||'')?d:null}
export async function paperBlob(d){if(!d.n)return new Blob([d.txt],{type:'text/plain'});const L=[];for(const k of fkeys(d)){const s=await chunk(k);if(!s)return null;L.push(Uint8Array.from(atob(s),c=>c.charCodeAt(0)))}return new Blob(L,{type:d.type})}
function paperDrop(d){if(HUB.papers[d.id])return;for(const k of fkeys(d)){idb.del('img',k).catch(()=>{});if(UP.has(k))unmark(k);if(S.live)(db.update?db.update(k,()=>null):db.doc(k).delete()).catch(()=>{})}}

/* ---------- everything in one file ---------- */
export async function backup(withPics){const img={};if(withPics){for(const k of await idb.keys('img')){const r=await idb.get('img',k);if(r?.d&&r.up!=='hold')img[k]=r.d}}const hub={};for(const c of COLL)hub[c]=HUB[c];const st={...SET};for(const k of ['nps','gkey','gmid','rk'])delete st[k];return new Blob([JSON.stringify({app:'parks27',saved:today(),plans:Object.values(P).filter(p=>p.at),settings:st,hub,...(withPics?{img}:{})})],{type:'application/json'})}
export async function loadBackup(txt){let d;try{d=JSON.parse(txt)}catch{}if(!d||d.app!=='parks27'&&!d.hub)throw Error('bad');const L=[];let n=0;for(const c of COLL)if(c!=='bin')for(const [k,v] of Object.entries(d.hub?.[c]||{})){const w=tidyHub(c,k,v),m=HUB[c][k];if(w&&(!m||w.at>m.at)){L.push([c,w.id,w]);n++}}
  for(const v of Array.isArray(d.plans)?d.plans:[]){const p=clean(v);if(p&&(!P[p.id]||p.at>P[p.id].at)){P[p.id]={...p,at:now()};savePlan(p.id);n++}}
  const have=new Set(await idb.keys('img').catch(()=>[]));for(const [k,v] of Object.entries(d.img||{}))if(!have.has(k)&&(/^(thumbs|photos)\/[\w-]{1,80}$/.test(k)&&JPG.test(v)||/^files\/[\w-]{1,80}_\d{1,2}$/.test(k)&&B64.test(v))){await idb.many([['img',k,{d:v,up:true}],['docs','up/'+k,{t:1}]]);UP.add(k)}if(L.length)write(L);return n}
export const connected=()=>!!fb;
