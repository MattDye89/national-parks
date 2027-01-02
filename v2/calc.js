// Dates are handled as whole UTC days so daylight saving never shifts a stop.
const DAY=864e5,toD=s=>Date.parse(s+'T00:00:00Z')/DAY,iso=d=>new Date(d*DAY).toISOString().slice(0,10);
const F=(d,o)=>new Date(d*DAY).toLocaleDateString('en-US',{timeZone:'UTC',...o});
const md=d=>F(d,{month:'short',day:'numeric'}),dow=d=>F(d,{weekday:'short'}),mon=d=>new Date(d*DAY).getUTCMonth(),wd=d=>new Date(d*DAY).getUTCDay();
const span=(a,b)=>a===b?md(a):mon(a)===mon(b)?md(a)+'–'+new Date(b*DAY).getUTCDate():md(a)+'–'+md(b);

/* ---------- settings: every page reads these ---------- */
// max: driving hours a day | run: driving days in a row | brk: break minutes per 2 hours | go, arr: earliest start and latest arrival (24h)
// veh: drive-time multiplier | stay: days at a new stop | place: 0 best spot, 1 end of leg | fly: 0 never, 1 offer, 2 automatic
// flyover: hours of driving that make a flight worth it | airh: airport, connection and car pickup hours | toll, hwy: 1 avoids them (Google roads)
// pto: weekdays you can take off, 0 for no limit | seen: parks marked visited or not
const DEF={max:10,run:5,brk:15,go:8,arr:20,veh:1,stay:2,place:0,fly:1,flyover:14,airh:5,fare:250,rent:85,ppl:2,toll:0,hwy:0,pto:0,mpg:25,gas:3.3,bed:190,food:110,local:25};
let SET={...DEF,seen:{},nps:''};   // nps: the free Park Service key for live alerts
const EV=new Set();   // parks proved visited by a log entry, a past trip or a finished plan
const isSeen=id=>EV.has(id)||(SET.seen[id]===undefined?SEEN.includes(id):!!SET.seen[id]);
// Hours of actual driving that fit in a day, after breaks and your start and arrival times.
const cap=()=>Math.max(1,Math.min(SET.max,(SET.arr-SET.go)/(1+SET.brk/120)));
const driveDays=hr=>Math.max(1,Math.ceil((hr-.5)/cap()));                         // half an hour of leeway
const need=hr=>{const d=driveDays(hr);return d-1+Math.floor((d-1)/SET.run)};      // full days on the road before arriving, rest days included
const clock=h=>{const m=Math.round(h*4)*15,H=Math.floor(m/60)%24;return (H%12||12)+(m%60?':'+String(m%60).padStart(2,'0'):'')+(H<12?' a.m.':' p.m.')};

/* ---------- distances ---------- */
// Google road results for this visit only. They are never written to storage.
const ROADS={on:false,leg:{}},rk=(a,b)=>`${a.lat},${a.lon}>${b.lat},${b.lon}`,rad=x=>x*Math.PI/180;
const crow=(a,b)=>{const h=Math.sin(rad(b.lat-a.lat)/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(rad(b.lon-a.lon)/2)**2;return 3959*2*Math.asin(Math.sqrt(h))};
const q4=h=>Math.round(h*4)/4;
function leg(a,b){
  const g=ROADS.on&&ROADS.leg[rk(a,b)];if(g?.mi>=0)return {mi:g.mi,hr:q4(g.hr*SET.veh),est:false};
  const k=LEGS[a.id+'-'+b.id]||LEGS[b.id+'-'+a.id];
  if(k)return {mi:k[0],hr:q4(k[1]*SET.veh),est:false};
  const mi=Math.round(crow(a,b)*1.22/5)*5;
  return {mi,hr:q4((mi/58+(mi>5?.2:0))*SET.veh),est:true};
}
const AIR=`BOS Boston 42.36 -71.01,PWM Portland ME 43.65 -70.31,BGR Bangor 44.81 -68.83,JFK New York 40.64 -73.78,IAD Washington 38.95 -77.46,CRW Charleston WV 38.37 -81.59,CLT Charlotte 35.21 -80.94,CAE Columbia SC 33.94 -81.12,TYS Knoxville 35.81 -83.99,ATL Atlanta 33.64 -84.43,MIA Miami 25.79 -80.29,EYW Key West 24.56 -81.76,BNA Nashville 36.12 -86.68,LIT Little Rock 34.73 -92.22,STL St. Louis 38.75 -90.37,ORD Chicago 41.98 -87.9,CLE Cleveland 41.41 -81.85,MSP Minneapolis 44.88 -93.22,DLH Duluth 46.84 -92.19,CMX Houghton 47.17 -88.49,FAR Fargo 46.92 -96.82,BIS Bismarck 46.77 -100.75,RAP Rapid City 44.05 -103.06,DEN Denver 39.86 -104.67,MTJ Montrose 38.51 -107.89,JAC Jackson Hole 43.61 -110.74,BZN Bozeman 45.78 -111.15,GPI Kalispell 48.31 -114.26,SLC Salt Lake City 40.79 -111.98,LAS Las Vegas 36.08 -115.15,PHX Phoenix 33.43 -112.01,TUS Tucson 32.12 -110.94,ABQ Albuquerque 35.04 -106.61,ELP El Paso 31.81 -106.38,MAF Midland 31.94 -102.2,DFW Dallas 32.9 -97.04,SAT San Antonio 29.53 -98.47,LAX Los Angeles 33.94 -118.41,SBA Santa Barbara 34.43 -119.84,FAT Fresno 36.78 -119.72,SFO San Francisco 37.62 -122.38,SMF Sacramento 38.7 -121.59,RNO Reno 39.5 -119.77,MFR Medford 42.37 -122.87,PDX Portland OR 45.59 -122.6,SEA Seattle 47.45 -122.31,IND Indianapolis 39.72 -86.29,ANC Anchorage 61.17 -149.99,FAI Fairbanks 64.82 -147.86,GST Gustavus 58.43 -135.71,AKN King Salmon 58.68 -156.65,OTZ Kotzebue 66.88 -162.6,PTA Port Alsworth 60.2 -154.32,BTT Bettles 66.91 -151.53,OGG Kahului 20.9 -156.43,ITO Hilo 19.72 -155.05,PPG Pago Pago -14.33 -170.71,STT St. Thomas 18.34 -64.97`.split(',').map(s=>{const m=s.match(/^(\w+) (.*) (-?[\d.]+) (-?[\d.]+)$/);return {id:'air',code:m[1],n:m[2]+' airport',lat:+m[3],lon:+m[4]}});
// Small airports have fewer flights, so a bigger one wins when it's nearly as close
const SMALLAP=new Set('BGR CRW CAE CMX DLH MTJ JAC GPI SBA FAT MFR MAF BIS FAR LIT RAP PWM'.split(' ')),FLYIN={gaar:'BTT',kova:'OTZ',katm:'AKN',lacl:'PTA',glba:'GST'},apBy=c=>AIR.find(a=>a.code===c);
const airport=p=>FLYIN[p.id]?apBy(FLYIN[p.id]):p.id==='home'?apBy('IND'):p.code?p:AIR.reduce((b,a)=>{const x=crow(a,p)+(SMALLAP.has(a.code)?60:0);return Object.values(FLYIN).includes(a.code)||b&&x>=b.x?b:{a,x}},null).a;
const pt=x=>typeof x==='string'?(SET.fly===0?PTS.home:PTS[x]||PTS.home):x;   // with flights off, legs that began at an airport start from home

/* ---------- one leg, day by day ---------- */
// A trip can set out from somewhere other than home: fp holds that place
const startPt=t=>t.fp?{id:'start',...t.fp}:pt(t.from),endPt=t=>pt(t.to),ends=t=>[startPt(t),...t.stops,endPt(t)];
// Places you pass through on the way to a stop, or on the way home from the last one, in order
const vias=(s,home)=>!s?.x?[]:Object.entries(s.x).filter(([,x])=>x.c!=='camp'&&x.c!=='hotel'&&(home?x.rt===2:x.rt!==2&&(x.rt===1||x.w<0))).map(([i,x])=>({i,...x})).sort((a,b)=>(a.w??0)-(b.w??0)||(a.o??0)-(b.o??0));
const via1=(s,home)=>vias(s,home).filter(v=>v.lat!=null&&v.lon!=null),chain=P=>P.slice(1).map((p,i)=>leg(P[i],p));
const flight=(a,b)=>q4(crow(a,b)/480+.5+SET.airh);   // door to door, before the drive at each end
// Islands, Alaska and parks with no road have to be flown to
const mustFly=(a,b)=>farAt(a)!==farAt(b)||(FLYIN[a.id]||FLYIN[b.id])&&a.id!==b.id||farAt(a)==='hi'&&airport(a)!==airport(b);
// One move between two places, by road or by air
function hop(a,b,fly,V=[],home=false){
  const must=!!mustFly(a,b),A=must||fly?airport(a):null,B=must||fly?airport(b):null;
  if(!must&&(!fly||A===B)){if(!V.length)return {...leg(a,b),air:0};const P=chain([a,...V,b]);return {...addUp(P),air:0,parts:P}}
  const g=(p,q)=>FLYIN[p.id]||p.id==='home'||p.id==='air'?{mi:0,hr:0}:leg(p,q),xp=home&&V.length?chain([a,...V,A]):null,yp=!home&&V.length?chain([B,...V,b]):null,x=xp?addUp(xp):g(a,A),y=yp?addUp(yp):g(b,B);return {mi:x.mi+y.mi,hr:x.hr+y.hr,h0:x.hr,h1:y.hr,est:true,air:flight(A,B),A,B,must,...(xp||yp?{parts:xp||yp}:{})};
}
const addUp=P=>({mi:P.reduce((n,p)=>n+p.mi,0),hr:q4(P.reduce((n,p)=>n+p.hr,0)),est:P.some(p=>p.est)}),runLen=P=>P.reduce((n,p,i)=>i?n+crow(P[i-1],p):0,0);
// The road and air parts of a trip, in order, for the maps
const segs=t=>{const o=[],P=ends(t);for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],last=i===P.length-1,h=hop(a,b,last?t.fb:b.fly),V=t.h?[]:via1(last?a:b,last),run=L=>L.slice(1).forEach((q,n)=>o.push({a:L[n],b:q}));if(!h.air)run([a,...V,b]);else{if(!FLYIN[a.id]||last&&V.length)run([a,...(last?V:[]),h.A]);o.push({a:h.A,b:h.B,air:true});if(!FLYIN[b.id]||!last&&V.length)run([h.B,...(last?[]:V),b])}}return o.filter(x=>x.air||crow(x.a,x.b)>.5)};
function calc(t){
  const start=toD(t.start),rows=[],legs=[],full=1+SET.brk/120,day=SET.arr-SET.go,S0=startPt(t);
  let cur=start,streak=0;
  t.stops.forEach((s,i)=>{
    const p=i?t.stops[i-1]:S0,V=t.h?[]:via1(s,false),e=hop(p,s,s.fly,V),own=!e.air,hr=own?s.hr??e.hr:e.hr,mi=own?s.mi??e.mi:e.mi;
    const least=t.h?0:own?need(hr):e.air+hr*full>day+2?1:0,n=t.h?s.t:own?Math.max(s.t,least):least,l={a:p.n,b:s.n,mi,hr,est:e.est&&s.mi==null,days:n+1,row:i,air:e.air,A:e.A,B:e.B,h0:e.h0||0,must:e.must,ap:e.B?.n||'',p0:e.air?(FLYIN[s.id]?s:e.B):p,...(e.parts?{parts:e.parts,len:runLen([e.air?e.B:p,...V,s])}:{})};
    legs.push(l);
    const dd=driveDays(hr),a=cur+n,b=a+s.d-1;
    if(t.h||hr<3||e.air)streak=0;else streak=n+1>dd?dd:streak+dd;
    rows.push({s,i,l,t:n,least,drive:cur,a,b,fly:!own,streak,eta:e.air&&!n?SET.go+e.air+hr*full:SET.go+hr/(n+1)*full});
    if(s.d>1)streak=0;cur=b+1;
  });
  const has=t.stops.length>0,z=t.stops.at(-1),HV=has&&!t.h?via1(z,true):[],e=has?hop(z,endPt(t),t.fb,HV,true):{mi:0,hr:0,air:0},fly=!!e.air;
  const retLeast=!has?0:fly?(e.air+e.hr*full>day+2?2:1):Math.max(0,Math.ceil((e.hr-4.25)/cap())),ret=t.h?has?t.ret:0:fly?retLeast:Math.max(has?t.ret:0,retLeast);
  const back={a:has?z.n:'',b:endPt(t).n,mi:e.mi,hr:e.hr,est:e.est,days:Math.max(1,ret),row:-1,air:e.air,A:e.A,B:e.B,must:e.must,ap:e.A?.n||'',end:fly?(FLYIN[z.id]?z:e.A):endPt(t),...(e.parts?{parts:e.parts,len:runLen([z,...HV,e.air?e.A:endPt(t)])}:{})};
  if(has)legs.push(back);
  const end=Math.max(start,cur-1+ret);let wk=0;for(let d=start;d<=end;d++)if(wd(d)%6)wk++;
  const road=legs.reduce((n,l)=>n+l.mi,0),hr=legs.reduce((n,l)=>n+l.hr,0),stay=t.stops.reduce((n,s)=>n+s.d,0),days=end-start+1;
  // Your own car comes along only if you drive away from home. After a flight you need a rental.
  const own=S0.id==='home'&&!rows[0]?.l.air,f1=rows.find(r=>r.l.air),flights=legs.filter(l=>l.air).length+(S0.id!=='home'?1:0)+(endPt(t).id!=='home'?1:0),rent=!has?0:own?f1?end-f1.a+1:0:days;
  return {start,end,days,wk,rows,legs,back,ret,retLeast,road,hr,fly,own,flights,rent,strand:own&&(f1||fly)?(f1?f1.l.a:z.n):'',air:legs.reduce((n,l)=>n+(l.air||0),0),mi:road+stay*SET.local};
}
function stats(p){
  const r={days:0,wk:0,mi:0,hr:0,air:0,flights:0,cost:0,good:0,stay:0,parks:new Set()};
  for(const t of p.trips){const c=calc(t);if(!t.stops.length)continue;r.days+=c.days;r.wk+=c.wk;r.mi+=c.mi;r.hr+=c.hr;r.air+=c.air;r.flights+=c.flights;
    r.cost+=c.mi/SET.mpg*SET.gas+(c.days-1)*SET.bed+c.days*SET.food+c.flights*SET.fare*SET.ppl+c.rent*SET.rent;
    for(const x of c.rows){if(PARKS[x.s.id]&&!isSeen(x.s.id))r.parks.add(x.s.id);if(PARKS[x.s.id]){r.stay++;if(season(x)>=2)r.good++}}}
  return r;
}
function season(r){const p=PARKS[r.s.id];if(!p)return null;let n=0;for(let d=r.a;d<=r.b;d++)n+=+p.s[mon(d)];return n/(r.b-r.a+1)}
// Isle Royale Queen IV sailing days for 2027
function sails(d){
  const [y,m,n]=iso(d).split('-').map(Number),w=wd(d);if(y!==2027)return null;
  if(m===5)return n>=14&&(w===1||w===5);if(m===6)return w!==0&&w!==3;if(m===7)return w!==3;
  if(m===8)return n!==18&&n!==25;if(m===9)return n<=12?w!==0&&w!==3:w===1||w===5;return false;
}
const inR=(r,a,b)=>iso(r.a).slice(5)<=b&&iso(r.b).slice(5)>=a;
// l: 2 fix it, 1 plan around it, 0 good to know
function checks(r){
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

/* ---------- when flying is worth it ---------- */
// Tries each change on a copy of the trip, then compares days, hours at the wheel and rough cost.
function advice(t){
  const c=calc(t),R=c.rows,out=[];if(!R.length||!SET.fly)return out;const base=stats({trips:[t]}).cost,near=SET.flyover>8?8:SET.flyover;
  const val=f=>{const q=JSON.parse(JSON.stringify(t));f(q);const d=calc(q);return {days:c.days-d.days,hr:Math.round(c.hr-d.hr),cost:Math.round((stats({trips:[q]}).cost-base)/50)*50,d}},worth=v=>v.days>=1||v.hr>=SET.flyover;
  const out1=!R[0].l.air&&/^(home|start)$/.test(startPt(t).id),back1=!c.back.air&&endPt(t).id==='home';
  if(out1&&back1){if(Math.max(R[0].l.hr,c.back.hr)>=near){const v=val(q=>{q.stops[0].fly=true;q.fb=true});if(worth(v)&&v.d.rows[0].l.air&&v.d.back.air)out.push({k:'ends',a:v.d.rows[0].l,b:v.d.back,...v})}}
  else if(out1&&R[0].l.hr>=near){const v=val(q=>{q.stops[0].fly=true});if(worth(v)&&v.d.rows[0].l.air)out.push({k:'0',l:v.d.rows[0].l,...v})}
  else if(back1&&c.back.hr>=near){const v=val(q=>{q.fb=true});if(worth(v)&&v.d.back.air)out.push({k:'back',l:v.d.back,...v})}
  R.slice(1).forEach(r=>{if(r.l.air||r.l.hr<near)return;const v=val(q=>{q.stops[r.i].fly=true}),l=v.d.rows[r.i].l;if(l.air&&worth(v))out.push({k:String(r.i),l,own:c.own,...v})});
  R.forEach(r=>{if(!r.l.air||r.l.must)return;const p=r.i?t.stops[r.i-1]:startPt(t),h=leg(p,r.s).hr;if(h<=r.l.air+r.l.hr+1){const v=val(q=>{delete q.stops[r.i].fly});out.push({k:'d'+r.i,l:r.l,drive:h,...v})}});
  return out;
}
const fares=(l,d)=>`https://www.google.com/travel/flights?q=${encodeURIComponent(`Flights from ${l.A.code} to ${l.B.code} on ${iso(d)}`)}`;
