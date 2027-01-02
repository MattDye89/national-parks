// A trip worked out: miles, hours, dates, days, permits, packing and money.
import {toD,iso,crow,mon,wd,md,dow,today,tday,uid,flat,DAY,num,str,cl,N,okDate} from './lib/util.js';
import {P,HUB,SET,plans,KITC,edit,who} from './store.js';
import {PARKS} from '../data/parks.js';
import {drive,ready} from './lib/roads.js';
export const HOME0={id:'home',n:'Indianapolis',lat:39.77,lon:-86.16};
// Where you set out from. Change it in Settings.
export const home=()=>{const h=Object.values(HUB.way).find(x=>x.k==='home');return h?.lat!=null?{id:'home',n:h.n||'Home',lat:h.lat,lon:h.lon}:HOME0};
const PTS={sea:{id:'sea',n:'Seattle airport',lat:47.45,lon:-122.31},slc:{id:'slc',n:'Salt Lake City airport',lat:40.79,lon:-111.98}};
export const q4=h=>Math.round(h*4)/4,cap=()=>Math.max(1,Math.min(SET.max,(SET.arr-SET.go)/(1+SET.brk/120)));
const driveDays=hr=>Math.max(1,Math.ceil((hr-.5)/cap())),need=hr=>{const d=driveDays(hr);return d-1+Math.floor((d-1)/SET.run)};
// Which drives take the long way, by stop. Kept in its own record so the other versions aren't confused by it.
const longWays=()=>{const o={};for(const x of Object.values(HUB.way))if(x.k==='legs')Object.assign(o,x.m);return o};let LW={};
export const isLong=k=>LW[k]==='long';
export const farAt=p=>p.lat>51&&p.lon<-129?'ak':p.lat>18&&p.lat<23&&p.lon<-154&&p.lon>-161?'hi':p.lat>17&&p.lat<19&&p.lon>-65.5&&p.lon<-64?'vi':p.lat<-13&&p.lat>-15&&p.lon<-168&&p.lon>-172?'as':'';
export function leg(a,b,style='fast'){const r=ready()?drive(a,b,{style}):null;if(r)return {mi:Math.round(r.mi),hr:q4(r.hr*SET.veh),est:false,r};const mi=Math.round(crow(a,b)*1.22/5)*5;return {mi,hr:q4((mi/58+(mi>5?.2:0))*SET.veh),est:true}}
const AIR=`BOS Boston 42.36 -71.01,PWM Portland ME 43.65 -70.31,BGR Bangor 44.81 -68.83,JFK New York 40.64 -73.78,IAD Washington 38.95 -77.46,CRW Charleston WV 38.37 -81.59,CLT Charlotte 35.21 -80.94,CAE Columbia SC 33.94 -81.12,TYS Knoxville 35.81 -83.99,ATL Atlanta 33.64 -84.43,MIA Miami 25.79 -80.29,EYW Key West 24.56 -81.76,BNA Nashville 36.12 -86.68,LIT Little Rock 34.73 -92.22,STL St. Louis 38.75 -90.37,ORD Chicago 41.98 -87.9,CLE Cleveland 41.41 -81.85,MSP Minneapolis 44.88 -93.22,DLH Duluth 46.84 -92.19,CMX Houghton 47.17 -88.49,FAR Fargo 46.92 -96.82,BIS Bismarck 46.77 -100.75,RAP Rapid City 44.05 -103.06,DEN Denver 39.86 -104.67,MTJ Montrose 38.51 -107.89,JAC Jackson Hole 43.61 -110.74,BZN Bozeman 45.78 -111.15,GPI Kalispell 48.31 -114.26,SLC Salt Lake City 40.79 -111.98,LAS Las Vegas 36.08 -115.15,PHX Phoenix 33.43 -112.01,TUS Tucson 32.12 -110.94,ABQ Albuquerque 35.04 -106.61,ELP El Paso 31.81 -106.38,MAF Midland 31.94 -102.2,DFW Dallas 32.9 -97.04,SAT San Antonio 29.53 -98.47,LAX Los Angeles 33.94 -118.41,SBA Santa Barbara 34.43 -119.84,FAT Fresno 36.78 -119.72,SFO San Francisco 37.62 -122.38,SMF Sacramento 38.7 -121.59,RNO Reno 39.5 -119.77,MFR Medford 42.37 -122.87,PDX Portland OR 45.59 -122.6,SEA Seattle 47.45 -122.31,IND Indianapolis 39.72 -86.29,ANC Anchorage 61.17 -149.99,FAI Fairbanks 64.82 -147.86,GST Gustavus 58.43 -135.71,AKN King Salmon 58.68 -156.65,OTZ Kotzebue 66.88 -162.6,PTA Port Alsworth 60.2 -154.32,BTT Bettles 66.91 -151.53,OGG Kahului 20.9 -156.43,ITO Hilo 19.72 -155.05,PPG Pago Pago -14.33 -170.71,STT St. Thomas 18.34 -64.97`.split(',').map(s=>{const m=s.match(/^(\w+) (.*) (-?[\d.]+) (-?[\d.]+)$/);return {id:'air',code:m[1],n:m[2]+' airport',lat:+m[3],lon:+m[4]}});
// Small airports have fewer flights, so a bigger one wins when it's nearly as close
const SMALLAP=new Set('BGR CRW CAE CMX DLH MTJ JAC GPI SBA FAT MFR MAF BIS FAR LIT RAP PWM'.split(' ')),FLYIN={gaar:'BTT',kova:'OTZ',katm:'AKN',lacl:'PTA',glba:'GST'},apBy=c=>AIR.find(a=>a.code===c);
const airport=p=>FLYIN[p.id]?apBy(FLYIN[p.id]):p.code?p:AIR.reduce((b,a)=>{const x=crow(a,p)+(SMALLAP.has(a.code)?60:0);return Object.values(FLYIN).includes(a.code)||b&&x>=b.x?b:{a,x}},null).a;
const pt=x=>typeof x==='string'?(x==='home'||SET.fly===0?home():PTS[x]||home()):x;
export const startPt=t=>pt(t.from),endPt=t=>pt(t.to);
// Places you pass through on the way to a stop, or on the way home from the last one, in order
export const vias=(s,hm)=>!s?.x?[]:Object.entries(s.x).filter(([,x])=>x.c!=='camp'&&x.c!=='hotel'&&(hm?x.rt===2:x.rt!==2&&(x.rt===1||x.w<0))).map(([i,x])=>({i,...x})).sort((a,b)=>(a.w??0)-(b.w??0)||(a.o??0)-(b.o??0));
const via1=(s,hm)=>vias(s,hm).filter(v=>v.lat!=null&&v.lon!=null),chain=(P,st)=>P.slice(1).map((p,i)=>leg(P[i],p,st));
const flight=(a,b)=>q4(crow(a,b)/480+.5+SET.airh);   // door to door, before the drive at each end
// Islands, Alaska and parks with no road have to be flown to
const mustFly=(a,b)=>farAt(a)!==farAt(b)&&!(farAt(a)+farAt(b)==='ak'&&false)||(FLYIN[a.id]||FLYIN[b.id])&&a.id!==b.id||farAt(a)==='hi'&&airport(a)!==airport(b);
const addUp=P=>({mi:P.reduce((n,p)=>n+p.mi,0),hr:q4(P.reduce((n,p)=>n+p.hr,0)),est:P.some(p=>p.est)}),runLen=P=>P.reduce((n,p,i)=>i?n+crow(P[i-1],p):0,0);
function hop(a,b,fly,V=[],hm=false,st='fast'){
  const must=!!mustFly(a,b),A=must||fly?airport(a):null,B=must||fly?airport(b):null;
  if(!must&&(!fly||A===B)){const P=chain([a,...V,b],st);return {...addUp(P),air:0,parts:P}}
  const g=(p,q)=>FLYIN[p.id]||FLYIN[q.id]?{mi:0,hr:0}:leg(p,q),xp=hm&&V.length?chain([a,...V,A],st):null,yp=!hm&&V.length?chain([B,...V,b],st):null,x=xp?addUp(xp):g(a,A),y=yp?addUp(yp):g(B,b);return {mi:x.mi+y.mi,hr:x.hr+y.hr,h0:x.hr,h1:y.hr,est:true,air:flight(A,B),A,B,must,...(xp||yp?{parts:xp||yp}:{})};
}
// Every date, drive and flight in a trip
export function calc(t){LW=longWays();

  const start=toD(t.start),rows=[],legs=[],full=1+SET.brk/120,day=SET.arr-SET.go,S0=startPt(t);
  let cur=start,streak=0;
  t.stops.forEach((s,i)=>{
    const p=i?t.stops[i-1]:S0,V=t.h?[]:via1(s,false),lg=isLong(s.k),e=hop(p,s,s.fly,V,false,lg?'long':'fast'),own=!e.air,hr=own&&!lg&&!ready()?s.hr??e.hr:e.hr,mi=own&&!lg&&!ready()?s.mi??e.mi:e.mi;
    const least=t.h?0:own?need(hr):e.air+hr*full>day+2?1:0,n=t.h?s.t:own?Math.max(s.t,least):least,l={a:p.n,b:s.n,mi,hr,est:e.est,long:lg,from:p,to:s,V,days:n+1,row:i,air:e.air,A:e.A,B:e.B,h0:e.h0||0,must:e.must,ap:e.B?.n||'',p0:e.air?(FLYIN[s.id]?s:e.B):p,...(e.parts?{parts:e.parts,len:runLen([e.air?e.B:p,...V,s])}:{})};
    legs.push(l);
    const dd=driveDays(hr),a=cur+n,b=a+s.d-1;
    if(t.h||hr<3||e.air)streak=0;else streak=n+1>dd?dd:streak+dd;
    rows.push({s,i,l,t:n,least,drive:cur,a,b,fly:!own,streak,eta:e.air&&!n?SET.go+e.air+hr*full:SET.go+hr/(n+1)*full});
    if(s.d>1)streak=0;cur=b+1;
  });
  const has=t.stops.length>0,z=t.stops.at(-1),HV=has&&!t.h?via1(z,true):[],lgh=isLong(t.k+'-home'),e=has?hop(z,endPt(t),t.fb,HV,true,lgh?'long':'fast'):{mi:0,hr:0,air:0},fly=!!e.air;
  const retLeast=!has?0:fly?(e.air+e.hr*full>day+2?2:1):Math.max(0,Math.ceil((e.hr-4.25)/cap())),ret=t.h?has?t.ret:0:fly?retLeast:Math.max(has?t.ret:0,retLeast);
  const back={long:lgh,from:z,to:endPt(t),V:HV,a:has?z.n:'',b:endPt(t).n,mi:e.mi,hr:e.hr,est:e.est,days:Math.max(1,ret),row:-1,air:e.air,A:e.A,B:e.B,must:e.must,ap:e.A?.n||'',end:fly?(FLYIN[z.id]?z:e.A):endPt(t),...(e.parts?{parts:e.parts,len:runLen([z,...HV,e.air?e.A:endPt(t)])}:{})};
  if(has)legs.push(back);
  const end=Math.max(start,cur-1+ret);let wk=0;for(let d=start;d<=end;d++)if(wd(d)%6)wk++;
  const road=legs.reduce((n,l)=>n+l.mi,0),hr=legs.reduce((n,l)=>n+l.hr,0),stay=t.stops.reduce((n,s)=>n+s.d,0),days=end-start+1;
  // Your own car comes along only if you drive away from home. After a flight you need a rental.
  const own=S0.id==='home'&&!rows[0]?.l.air,f1=rows.find(r=>r.l.air),flights=legs.filter(l=>l.air).length+(S0.id!=='home'?1:0)+(endPt(t).id!=='home'?1:0),rent=!has?0:own?f1?end-f1.a+1:0:days;
  return {start,end,days,wk,rows,legs,back,ret,retLeast,road,hr,fly,own,flights,rent,strand:own&&(f1||fly)?(f1?f1.l.a:z.n):'',air:legs.reduce((n,l)=>n+(l.air||0),0),mi:road+stay*SET.local};
}
export function stats(p){
  const r={days:0,wk:0,mi:0,hr:0,air:0,flights:0,cost:0,good:0,stay:0,parks:new Set()};
  for(const t of p.trips){const c=calc(t);if(!t.stops.length)continue;r.days+=c.days;r.wk+=c.wk;r.mi+=c.mi;r.hr+=c.hr;r.air+=c.air;r.flights+=c.flights;
    r.cost+=c.mi/SET.mpg*SET.gas+(c.days-1)*SET.bed+c.days*SET.food+c.flights*SET.fare*SET.ppl+c.rent*SET.rent;
    for(const x of c.rows){if(PARKS[x.s.id])r.parks.add(x.s.id);if(PARKS[x.s.id]){r.stay++;if(season(x)>=2)r.good++}}}
  return r;
}
export function season(r){const p=PARKS[r.s.id];if(!p)return null;let n=0;for(let d=r.a;d<=r.b;d++)n+=+p.s[mon(d)];return n/(r.b-r.a+1)}
// Isle Royale Queen IV sailing days for 2027
function sails(d){
  const [y,m,n]=iso(d).split('-').map(Number),w=wd(d);if(y!==2027)return null;
  if(m===5)return n>=14&&(w===1||w===5);if(m===6)return w!==0&&w!==3;if(m===7)return w!==3;
  if(m===8)return n!==18&&n!==25;if(m===9)return n<=12?w!==0&&w!==3:w===1||w===5;return false;
}
const inR=(r,a,b)=>iso(r.a).slice(5)<=b&&iso(r.b).slice(5)>=a;
// 2 fix it, 1 plan around it, 0 good to know
export function checks(r){
  const o=[],id=r.s.id,q=season(r),say=(l,m)=>o.push({l,m});
  if(r.streak>SET.run)say(1,`This makes ${r.streak} days in a row with long drives. Your limit is ${SET.run}. Add a day at an earlier stop.`);
  if(r.t>r.s.t&&r.t>0&&r.s.t>0)say(0,`Your driving limits add ${r.t-r.s.t} more day${r.t-r.s.t>1?'s':''} on the road here.`);
  if(id==='pinn'&&q<1.2)say(1,'Expect serious heat, often in the 90s or higher. Hike at dawn.');
  else if(q!==null&&q<.75)say(2,'Mostly closed or severe weather at this time of year.');
  else if(q!==null&&q<1.6)say(1,'Outside the good season here.');
  if(id==='isro'){const a=sails(r.a),b=sails(r.b);
    if(a===null)say(1,'Only the 2027 ferry calendar is loaded. Check sailing days.');
    else if(!a||!b)say(2,`No Queen IV ferry ${[!a&&'out on '+dow(r.a)+' '+md(r.a),!b&&'back on '+dow(r.b)+' '+md(r.b)].filter(Boolean).join(' or ')}.`);
    else say(0,`Queen IV sails out ${dow(r.a)} ${md(r.a)} and back ${dow(r.b)} ${md(r.b)}. Book now.`);}
  if(id==='drto')say(1,'The Key West ferry often sells out months ahead. Book it before anything else on this trip.');
  if(id==='glac'&&iso(r.a).slice(5)<'06-25')say(1,'Going-to-the-Sun Road may not be fully open yet. It opened June 22 in 2026.');
  if(id==='noca'&&!inR(r,'05-10','11-20'))say(1,'Highway 20 is usually closed for winter.');
  return o;
}


/* ---------- permits and booking windows ---------- */
const mmdd=d=>iso(d).slice(5),inSeason=(r,p)=>!p.from||mmdd(r.a)<=p.to&&mmdd(r.b)>=p.from;
// When a permit opens for a visit that starts on day a
export function opens(a,p){const w=p.when,t=tday();let d=null;if(w.d)d=a-w.d;if(w.on)d=toD(w.on);if(w.m){const [y,m]=iso(a).split('-').map(Number);d=m===1?toD(y-1+'-12-01'):toD(y+'-'+String(m-1).padStart(2,'0')+'-01')}return d===null?{d:w.now?t:null,now:!!w.now,txt:w.now?'Book now':'Any time'}:d<=t?{d:t,now:true,txt:'Open now'}:{d,now:false,txt:'Opens about '+md(d)}}
export const permits=(r,p)=>(PARKS[r.s.id]?.p||[]).map((x,i)=>({p:x,i,k:r.s.k+'-'+i,ok:inSeason(r,x),o:opens(r.a,x),b:p.books?.[r.s.k+'-'+i]||{},r}));
export const tripPermits=p=>calc(p.trips[0]).rows.flatMap(r=>permits(r,p).filter(x=>x.ok)).sort((a,b)=>b.p.need-a.p.need||(a.o.d??1e9)-(b.o.d??1e9));

/* ---------- day by day ---------- */
// What's planned for a day is kept with its stop, in s.x. w is the day, 0 being the day you arrive. rt 1 is on the way there, 2 is on the way home.
export const DUR={hike:2,hist:1.5,state:1.5,beach:1.5,town:1.5,food:1,tour:2,shop:.5,poi:1,camp:0,hotel:0},isBed=x=>x.c==='camp'||x.c==='hotel';
export const hikeTime=mi=>Math.max(.5,q4(mi/2+.25)),lasts=x=>x.hr??(x.c==='hike'&&x.mi?hikeTime(x.mi):DUR[x.c]??1);
export function days(p){const t=p.trips[0];if(!t.stops.length)return [];const c=calc(t),o=[];
  for(const r of c.rows){for(let q=r.t;q>0;q--)o.push({d:r.a-q,t,c,r,w:-q,kind:'drive',id:r.s.k+'_m'+q,l:r.l});for(let k=0;k<r.s.d;k++)o.push({d:r.a+k,t,c,r,w:k,kind:'stop',id:r.s.k+'_'+k,l:k===0?r.l:null})}
  const R=c.rows.at(-1);if(c.ret)for(let q=1;q<=c.ret;q++)o.push({d:R.b+q,t,c,r:R,w:q,kind:'home',id:R.s.k+'_h'+q,l:c.back});else o.at(-1).lh=c.back;
  o.sort((a,b)=>a.d-b.d);o.forEach((x,i)=>{x.n=i+1;x.prev=o[i-1];x.next=o[i+1]});return o}
const slot=(x,D)=>{const r=D.r;if(x.w===undefined)return null;if(x.rt===2)return D.c.ret?'h'+Math.min(Math.max(1,x.w),D.c.ret):String(r.s.d-1);if(x.rt===1||x.w<0)return r.t?(w=>w<0?'m'+-w:String(w))(Math.max(x.w,-r.t)):'0';return String(Math.min(x.w,r.s.d-1))},slotOf=D=>D.id.slice(D.r.s.k.length+1),lane=x=>x.rt===1||x.w<0?0:x.rt===2?2:1;
export const items=D=>Object.entries(D.r.s.x||{}).filter(([,x])=>slot(x,D)===slotOf(D)).map(([i,x])=>({i,...x})).sort((a,b)=>lane(a)-lane(b)||(isBed(a)?1:0)-(isBed(b)?1:0)||(a.o??0)-(b.o??0));
export const loose=s=>Object.entries(s.x||{}).filter(([,x])=>x.w===undefined&&!isBed(x)).map(([i,x])=>({i,...x}));
export const span0=p=>{const t=p.trips[0];if(!t.stops.length)return [toD(t.start),toD(t.fin||t.start)];const c=calc(t);return [c.start,Math.max(c.end,t.h&&t.fin?toD(t.fin):0)]};
export const staysOf=p=>{const [a,b]=p.trips?span0(p):[toD(p.start),toD(p.end)];return Object.values(HUB.stays).filter(s=>s.trip===p.id||p.par&&s.trip===p.par||!s.trip&&toD(s.start)>=a&&toD(s.start)<=b).sort((x,y)=>x.start.localeCompare(y.start)||(x.t1||'').localeCompare(y.t1||''))};
export function bedOf(D,p){
  if(D.kind==='home'&&D.w===D.c.ret||!D.next&&!D.c.ret)return {home:true};const own=items(D).filter(isBed).at(-1);if(own)return own;
  if(D.kind==='stop'){const L=Object.entries(D.r.s.x||{}).map(([i,x])=>({i,...x})).filter(isBed),e=L.filter(x=>x.w!==undefined&&!x.rt&&x.w>=0&&x.w<D.w).sort((a,b)=>b.w-a.w)[0]||L.find(x=>x.w===undefined);if(e)return e}
  const s=staysOf(p).find(s=>(s.kind==='Lodging'||s.kind==='Campsite')&&toD(s.start)<=D.d&&(s.end&&s.end!==s.start?D.d<toD(s.end):D.d===toD(s.start)));return s?{stay:s.id,n:s.name,c:s.kind==='Campsite'?'camp':'hotel',conf:s.conf,url:s.url,lat:null}:null;
}
export const dkey=D=>D.kind==='home'?'h'+D.w:String(D.w),dnote=D=>D.r.s.dn?.[dkey(D)]||{};
export const dayName=D=>dnote(D).t||(D.kind==='drive'?`${D.r.l.air?'Flying':'On the road'} to ${D.r.s.n}`:D.kind==='home'?'Heading home':D.r.s.d>1?`${D.r.s.n}, day ${D.w+1} of ${D.r.s.d}`:D.r.s.n);
// The stretch of road driven on a day. A long drive is shared out evenly over its days.
export function dayRoad(D){
  const l=D.l;if(!l||l.air||!l.parts)return null;const n=D.kind==='home'?D.c.ret:D.r.t+1,k=D.kind==='home'?D.w-1:D.w+D.r.t,P=l.parts.map(x=>x.r).filter(Boolean);if(!P.length)return null;
  const line=[],steps=[];for(const r of P){line.push(...r.line.slice(line.length?1:0));for(const s of r.steps){const z=steps.at(-1);if(z&&z.r===s.r)z.mi+=s.mi;else steps.push({...s})}}return {line,steps,mi:l.mi,hr:l.hr,n,k,from:l.from,to:l.to,V:l.V||[]};
}
const roadDays=D=>!!D.l;
export const newX=()=>'u'+Date.now()+String(Math.floor(Math.random()*90)+10);
const findS=(p,k)=>p.trips[0].stops.find(s=>s.k===k);
export function addItem(pid,D,x,say){const i=newX();edit(pid,p=>{const s=findS(p,D.r.s.k);if(!s)return;const o=Math.max(0,...items(D).map(x=>x.o??0))+1;s.x={...s.x,[i]:{c:'poi',lat:null,lon:null,...x,w:D.kind==='home'?D.w:D.w,...(D.kind==='home'?{rt:2}:D.kind==='drive'||x.rt===1?{rt:1}:{}),o}}},say);return i}
export const setItem=(pid,k,i,v,say)=>edit(pid,p=>{const s=findS(p,k);if(!s)return;if(v)s.x={...s.x,[i]:{...s.x?.[i],...v}};else{const x={...s.x};delete x[i];Object.keys(x).length?s.x=x:delete s.x}},say);
export const setNote=(pid,D,v)=>edit(pid,p=>{const s=findS(p,D.r.s.k);if(!s)return;const k=dkey(D),o={...s.dn?.[k],...v};for(const f in o)if(o[f]===''||o[f]==null)delete o[f];s.dn={...s.dn,[k]:o};if(!Object.keys(o).length)delete s.dn[k];if(!Object.keys(s.dn).length)delete s.dn});
// When each thing happens, from when you set out. A fixed time is kept even if it means waiting.
export function sched(D,p){let t=dnote(D).s??SET.go;const o=[],I=items(D).filter(x=>!isBed(x)),rd=D.l&&!D.l.air?dayRoad(D):null,n=rd?rd.n:1,hrs=rd?rd.hr/n*(1+SET.brk/120):D.l?.air?D.l.air+D.l.hr:0,pre=I.filter(x=>lane(x)!==1),on=I.filter(x=>lane(x)===1);let used=0;
  const put=(x,g)=>{t+=g;let a=t;if(x.at)a=Math.max(t,+x.at.slice(0,2)+x.at.slice(3)/60);o.push({x,a,e:a+lasts(x),late:x.at&&t>+x.at.slice(0,2)+x.at.slice(3)/60+.05});t=a+lasts(x)};
  const share=hrs/(pre.length+1);for(const x of pre){put(x,share);used+=share}if(hrs){t+=hrs-used;o.push({arrive:1,a:t,n:D.kind==='home'?(D.w===D.c.ret?D.l.to.n:'Stop for the night'):D.kind==='drive'?'Stop for the night':D.r.s.n})}
  let prev=null;for(const x of on){put(x,prev&&x.lat!=null&&prev.lat!=null?Math.min(2,crow(prev,x)*1.25/32+.08):.25);prev=x}if(D.lh&&!D.lh.air){t+=D.lh.hr*(1+SET.brk/120);o.push({home:1,a:t,n:D.lh.to.n})}return {L:o,end:t}}

/* ---------- changing the route ---------- */
export const mk=(p,q=PARKS[p.id]||{})=>({k:uid(),id:PARKS[p.id]?p.id:'x'+uid(),n:str(p.n||q.n,60),lat:p.lat??q.lat,lon:p.lon??q.lon,d:PARKS[p.id]?.rec?.d||1,t:0,note:'',...(!PARKS[p.id]&&p.c?{c:p.c}:{})});
function setStops(t,arr){const was=new Map(t.stops.map((s,i)=>[s.k,i?t.stops[i-1].k:'start'])),last=t.stops.at(-1)?.k;carry(t,arr);t.stops=arr;arr.forEach((s,i)=>{if(was.get(s.k)!==(i?arr[i-1].k:'start')){delete s.mi;delete s.hr;s.t=0}});if(arr.length&&arr.at(-1).k!==last)t.ret=0}
// When a stop leaves, the places you'd pass through stay on the route
function carry(t,arr){const Z=arr.at(-1);if(!Z)return;const old=t.stops,give=(s,q,hm)=>{for(const [i,x] of Object.entries(s.x||{}))if(vias(s,hm).some(v=>v.i===i)){const y={...s.x};delete y[i];s.x=y;q.x={...q.x,[q.x?.[i]?newX():i]:hm?x:{...x,rt:1}}}};
  old.forEach((s,i)=>{if(s!==Z)give(s,Z,true);if(!arr.includes(s)){const q=old.slice(i+1).find(x=>arr.includes(x));if(q)give(s,q,false);else for(const [i2,x] of Object.entries(s.x||{}))if(vias(s,false).some(v=>v.i===i2))Z.x={...Z.x,[Z.x?.[i2]?newX():i2]:{...x,rt:2,w:1}}}})}
const miBetween=(a,b)=>leg(a,b).mi;
export function bestSpot(t,s){let b=0,c=1/0;const A=startPt(t),Z=endPt(t);for(let j=0;j<=t.stops.length;j++){const a=t.stops[j-1]||A,z=t.stops[j]||Z,x=miBetween(a,s)+miBetween(s,z)-miBetween(a,z);if(x<=c){c=x;b=j}}return [b,c]}
// Adds a park or place where it costs the fewest miles, or at a spot you choose
export function addStop(pid,pl0,j,say=true){const s=mk(pl0);edit(pid,p=>{const t=p.trips[0],a=[...t.stops];a.splice(j??bestSpot(t,s)[0],0,s);setStops(t,a)},say&&`${s.n} added.`);return s.k}
export const dropStop=(pid,k)=>edit(pid,p=>{const t=p.trips[0];setStops(t,t.stops.filter(s=>s.k!==k))},(findS(P[pid],k)?.n||'Stop')+' removed.');
export const moveStop=(pid,k,j)=>edit(pid,p=>{const t=p.trips[0],i=t.stops.findIndex(s=>s.k===k);if(i<0)return;const a=[...t.stops],[s]=a.splice(i,1);a.splice(j,0,s);setStops(t,a);delete t.auto});
export const setStop=(pid,k,v)=>edit(pid,p=>Object.assign(findS(p,k)||{},v));
// Puts something on the way: a quick stop, kept with the stop it comes before
export function addVia(pid,x,say){edit(pid,p=>{const t=p.trips[0];if(!t.stops.length)return;let b=null,c=1/0;const S=[startPt(t),...t.stops,endPt(t)];for(let i=1;i<S.length;i++){const d=crow(S[i-1],x)+crow(x,S[i])-crow(S[i-1],S[i]);if(d<c){c=d;b=i}}const hm=b===S.length-1,s=hm?t.stops.at(-1):t.stops[b-1],V=via1(s,hm),A=hm?s:b>1?t.stops[b-2]:S[0],o=V.filter(v=>crow(A,v)<crow(A,x)).length;const cc=calc(t),r=cc.rows.find(r=>r.s===s),n=hm?cc.ret:r.t+1,f=Math.min(.99,crow(A,x)/(crow(A,x)+crow(x,hm?S.at(-1):s)||1)),w=hm?Math.max(1,Math.min(cc.ret||1,1+Math.floor(f*Math.max(1,cc.ret)))):Math.floor(f*n)-r.t;
  const nx={...s.x};V.slice(o).forEach((v,q)=>nx[v.i]={...nx[v.i],o:o+2+q});V.slice(0,o).forEach((v,q)=>nx[v.i]={...nx[v.i],o:q+1});nx[newX()]={n:str(x.n,80),c:x.c||'poi',lat:x.lat,lon:x.lon,rt:hm?2:1,w,o:o+1,...(x.note?{note:x.note}:{})};s.x=nx;if(!hm){delete s.mi;delete s.hr}},say)}
export const hasPlace=(p,n)=>p.trips[0].stops.some(s=>flat(s.n)===flat(n)||Object.values(s.x||{}).some(x=>flat(x.n)===flat(n)));
// The order of stops that drives least
export function shortOrder(t){const q=[startPt(t),...t.stops,endPt(t)],n=q.length,D=q.map(a=>q.map(b=>a===b||a.id===b.id?0:miBetween(a,b))),len=o=>o.reduce((s,x,i)=>i?s+D[o[i-1]][x]:0,0);let o=q.map((_,i)=>i),L=len(o),go=true;const L0=L;
  while(go){go=false;for(let i=1;i<n-1;i++)for(let j=i+1;j<n-1;j++)for(const c of [[...o.slice(0,i),...o.slice(i,j+1).reverse(),...o.slice(j+1)],[...o.slice(0,i),...o.slice(i+1,j+1),o[i],...o.slice(j+1)],[...o.slice(0,i),o[j],...o.slice(i,j),...o.slice(j+1)]]){const l=len(c);if(l<L-.5){o=c;L=l;go=true}}}return {stops:o.slice(1,-1).map(i=>t.stops[i-1]),saves:Math.round(L0-L)}}
export const useOrder=(pid,stops)=>edit(pid,p=>{const t=p.trips[0];setStops(t,stops.map(s=>t.stops.find(x=>x.k===s.k)))},'Put in the order that drives least.');

/* ---------- packing and money ---------- */
export function budget(p){const t=p.trips[0],c=calc(t),e={};for(const k of KITC)e[k]={est:0,book:0,spent:0};const KC={Flight:'Flights','Rental car':'Rental car',Lodging:'Lodging',Campsite:'Lodging','Permit or tour':'Tickets and tours','Ferry or boat':'Tickets and tours',Other:'Other'};
  if(t.stops.length){const it=days(p).flatMap(items).reduce((n,x)=>n+(x.cost||0),0);e.Flights.est=c.flights*SET.fare*SET.ppl;e['Rental car'].est=c.rent*SET.rent;e.Lodging.est=Math.max(0,c.days-1)*SET.bed;e.Gas.est=c.mi/SET.mpg*SET.gas;e.Food.est=c.days*SET.food;e['Tickets and tours'].est=it}
  for(const s of staysOf(p))if(s.cost)e[KC[s.kind]||'Other'].book+=+s.cost;for(const x of Object.values(p.kit?.exp||{}))e[x.c].spent+=x.a;const sum=f=>KITC.reduce((n,k)=>n+e[k][f],0);return {e,est:sum('est'),book:sum('book'),spent:sum('spent')}}
export function packFor(p){const c=calc(p.trips[0]),k=new Set(c.rows.map(r=>r.s.id)),has=s=>s.split(' ').some(x=>k.has(x)),M=new Set(c.rows.flatMap(r=>[mon(r.a),mon(r.b)])),cold=[10,11,0,1,2].some(m=>M.has(m)),warm=[5,6,7].some(m=>M.has(m)),night=c.rows.some(r=>PARKS[r.s.id]?.dark>=3);
  return ['Annual pass and photo ID','Water, a gallon each per day in the car','Broken-in boots and good socks','Rain jackets','A warm layer for mornings and high places','Sunscreen, hats and sunglasses','First aid kit and daily medicines','Headlamps with fresh batteries','Power bank and car chargers','Daypacks','Trash bags','Car check: tires, oil, spare, jack',...(night?['Red light for looking at stars','Binoculars']:[]),...(has('cave maca wica sequ grba jeff')?['Shoes that haven\'t been in another cave','Light jacket for caves']:[]),...(has('glac grte yell noca dena katm kefj lacl wrst gaar kova glba')?['Bear spray, bought there if you fly']:[]),...(has('drto bisc viis hale havo npsa ever chis')?['Swimsuits and mineral sunscreen','Something for seasickness']:[]),...(has('olym redw acad glba kefj crla mora noca')?['Waterproof shell, not just resistant']:[]),...(cold?['Gloves and warm hats','Ice scraper and a blanket in the car']:[]),...(warm?['Bug spray','Cooler']:[]),...(c.flights?['Boarding passes and rental car confirmation']:[])]}
