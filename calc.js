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
const AIR=`Boston 42.36 -71.01,Portland ME 43.65 -70.31,Bangor 44.81 -68.83,New York 40.64 -73.78,Washington 38.95 -77.46,Charleston WV 38.37 -81.59,Charlotte 35.21 -80.94,Columbia SC 33.94 -81.12,Knoxville 35.81 -83.99,Atlanta 33.64 -84.43,Miami 25.79 -80.29,Key West 24.56 -81.76,Nashville 36.12 -86.68,Little Rock 34.73 -92.22,St. Louis 38.75 -90.37,Chicago 41.98 -87.9,Cleveland 41.41 -81.85,Minneapolis 44.88 -93.22,Duluth 46.84 -92.19,Houghton 47.17 -88.49,Fargo 46.92 -96.82,Bismarck 46.77 -100.75,Rapid City 44.05 -103.06,Denver 39.86 -104.67,Montrose 38.51 -107.89,Jackson Hole 43.61 -110.74,Bozeman 45.78 -111.15,Kalispell 48.31 -114.26,Salt Lake City 40.79 -111.98,Las Vegas 36.08 -115.15,Phoenix 33.43 -112.01,Tucson 32.12 -110.94,Albuquerque 35.04 -106.61,El Paso 31.81 -106.38,Midland 31.94 -102.2,Dallas 32.9 -97.04,San Antonio 29.53 -98.47,Los Angeles 33.94 -118.41,Santa Barbara 34.43 -119.84,Fresno 36.78 -119.72,San Francisco 37.62 -122.38,Sacramento 38.7 -121.59,Reno 39.5 -119.77,Medford 42.37 -122.87,Portland OR 45.59 -122.6,Seattle 47.45 -122.31`.split(',').map(s=>{const m=s.match(/^(.*) (-?[\d.]+) (-?[\d.]+)$/);return {id:'air',n:m[1]+' airport',lat:+m[2],lon:+m[3]}});
const airport=p=>AIR.reduce((b,a)=>crow(a,p)<crow(b,p)?a:b);
const pt=x=>typeof x==='string'?(SET.fly===0?PTS.home:PTS[x]||PTS.home):x;   // with flights off, legs that began at an airport start from home

/* ---------- one leg, day by day ---------- */
// Flying makes sense when one end of the leg is a long haul and the other isn't close to home, since you give the rental car back out there.
const hops=t=>t.stops.length?[leg(PTS.home,t.stops[0]).hr,leg(t.stops.at(-1),PTS.home).hr]:[0,0];
const canFly=t=>{const h=hops(t);return SET.fly>0&&t.from==='home'&&t.to==='home'&&Math.max(...h)>SET.flyover&&Math.min(...h)>SET.flyover/2};
const flying=t=>SET.fly>0&&t.from==='home'&&t.to==='home'&&t.stops.length>0&&(t.fly===undefined?SET.fly===2&&canFly(t):t.fly);
const startPt=t=>flying(t)?airport(t.stops[0]):pt(t.from),endPt=t=>flying(t)?airport(t.stops.at(-1)):pt(t.to);
const ends=t=>[startPt(t),...t.stops,endPt(t)];
const flight=a=>q4(crow(PTS.home,a)/480+.5+SET.airh);   // door to door, before the drive at the far end
function calc(t){
  const fly=flying(t),pts=ends(t),start=toD(t.start),rows=[],legs=[],full=1+SET.brk/120,day=SET.arr-SET.go;
  let cur=start,streak=0;
  t.stops.forEach((s,i)=>{
    const e=leg(pts[i],s),own=!(fly&&!i),hr=own?s.hr??e.hr:e.hr,mi=own?s.mi??e.mi:e.mi,air=fly&&!i?flight(pts[0]):0;
    let least=need(hr);if(air&&air+hr*full>day+2)least=Math.max(least,1);
    const n=own?Math.max(s.t,least):least,l={a:pts[i].n,b:s.n,mi,hr,est:e.est&&s.mi==null,days:n+1,row:i,air,ap:air?pts[0].n:''};
    legs.push(l);
    const dd=driveDays(hr),a=cur+n,b=a+s.d-1;
    if(hr<3)streak=0;else streak=n+1>dd?dd:streak+dd;
    rows.push({s,i,l,t:n,least,drive:cur,a,b,fly,streak,eta:air&&!n?SET.go+air+hr*full:SET.go+hr/(n+1)*full});
    if(s.d>1)streak=0;cur=b+1;
  });
  const has=t.stops.length>0,e=has?leg(pts.at(-2),pts.at(-1)):{mi:0,hr:0},air=fly?flight(pts.at(-1)):0;
  const retLeast=!has?0:fly?(air+e.hr*full>day+2?2:1):Math.max(0,Math.ceil((e.hr-4.25)/cap())),ret=fly?retLeast:Math.max(has?t.ret:0,retLeast);
  const back={a:has?pts.at(-2).n:'',b:pts.at(-1).n,mi:e.mi,hr:e.hr,est:e.est,days:Math.max(1,ret),row:-1,air,ap:fly?pts.at(-1).n:''};
  if(has)legs.push(back);
  const end=Math.max(start,cur-1+ret);let wk=0;for(let d=start;d<=end;d++)if(wd(d)%6)wk++;
  const road=legs.reduce((n,l)=>n+l.mi,0),hr=legs.reduce((n,l)=>n+l.hr,0),stay=t.stops.reduce((n,s)=>n+s.d,0);
  const flown=fly||pt(t.from).id!=='home'||pt(t.to).id!=='home';
  return {start,end,days:end-start+1,wk,rows,legs,back,ret,retLeast,road,hr,fly,flown,mi:road+stay*SET.local};
}
function stats(p){
  const r={days:0,wk:0,mi:0,hr:0,cost:0,good:0,stay:0,parks:new Set()};
  for(const t of p.trips){const c=calc(t);if(!t.stops.length)continue;r.days+=c.days;r.wk+=c.wk;r.mi+=c.mi;r.hr+=c.hr;
    r.cost+=c.mi/SET.mpg*SET.gas+(c.days-1)*SET.bed+c.days*SET.food+(c.flown?SET.fare*SET.ppl*2+SET.rent*c.days:0);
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
  if(id==='drto')say(1,'The Key West ferry often sells out months ahead. Book it before anything else on this leg.');
  if(id==='glac'&&iso(r.a).slice(5)<'06-25')say(1,'Going-to-the-Sun Road may not be fully open yet. It opened June 22 in 2026.');
  if(id==='noca'&&!inR(r,'05-10','11-20'))say(1,'Highway 20 is usually closed for winter.');
  return o;
}
