// Dates are handled as whole UTC days so daylight saving never shifts a stop.
const DAY=864e5,toD=s=>Date.parse(s+'T00:00:00Z')/DAY,iso=d=>new Date(d*DAY).toISOString().slice(0,10);
const F=(d,o)=>new Date(d*DAY).toLocaleDateString('en-US',{timeZone:'UTC',...o});
const md=d=>F(d,{month:'short',day:'numeric'}),dow=d=>F(d,{weekday:'short'}),mon=d=>new Date(d*DAY).getUTCMonth(),wd=d=>new Date(d*DAY).getUTCDay();
const span=(a,b)=>a===b?md(a):mon(a)===mon(b)?md(a)+'–'+new Date(b*DAY).getUTCDate():md(a)+'–'+md(b);
let SET={mpg:25,gas:3.3,bed:190,food:110,max:10,local:25};
const rad=x=>x*Math.PI/180;
// Google road results for this visit only. They are never written to storage.
const ROADS={on:false,leg:{}},rk=(a,b)=>`${a.lat},${a.lon}>${b.lat},${b.lon}`;
function leg(a,b){
  const g=ROADS.on&&ROADS.leg[rk(a,b)];if(g?.mi>=0)return {mi:g.mi,hr:g.hr,est:false};
  const k=LEGS[a.id+'-'+b.id]||LEGS[b.id+'-'+a.id];
  if(k)return {mi:k[0],hr:k[1],est:false};
  const h=Math.sin(rad(b.lat-a.lat)/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(rad(b.lon-a.lon)/2)**2;
  const mi=Math.round(3959*2*Math.asin(Math.sqrt(h))*1.22/5)*5;
  return {mi,hr:Math.round((mi/58+(mi>5?.2:0))*4)/4,est:true};
}
const pt=x=>typeof x==='string'?PTS[x]||PTS.home:x;
// Walks a trip day by day: driving days, then days at the stop, then the way home.
function calc(t){
  let cur=toD(t.start),prev=pt(t.from);const start=cur,rows=[],legs=[];
  t.stops.forEach((s,i)=>{
    const e=leg(prev,s),l={a:prev.n,b:s.n,mi:s.mi??e.mi,hr:s.hr??e.hr,est:e.est&&s.mi==null,days:s.t+1,row:i};
    legs.push(l);const a=cur+s.t,b=a+s.d-1;rows.push({s,i,l,drive:cur,a,b});cur=b+1;prev=s;
  });
  const e=leg(prev,pt(t.to)),back={a:prev.n,b:pt(t.to).n,mi:t.stops.length?e.mi:0,hr:t.stops.length?e.hr:0,est:e.est,days:Math.max(1,t.ret),row:-1};
  if(t.stops.length)legs.push(back);
  const end=Math.max(start,cur-1+t.ret);let wk=0;for(let d=start;d<=end;d++)if(wd(d)%6)wk++;
  const road=legs.reduce((n,l)=>n+l.mi,0),hr=legs.reduce((n,l)=>n+l.hr,0),stay=t.stops.reduce((n,s)=>n+s.d,0);
  return {start,end,days:end-start+1,wk,rows,legs,back,road,hr,mi:road+stay*SET.local};
}
function stats(p){
  const r={days:0,wk:0,mi:0,hr:0,cost:0,good:0,stay:0,parks:new Set()};
  for(const t of p.trips){const c=calc(t);if(!t.stops.length)continue;r.days+=c.days;r.wk+=c.wk;r.mi+=c.mi;r.hr+=c.hr;
    r.cost+=c.mi/SET.mpg*SET.gas+(c.days-1)*SET.bed+c.days*SET.food;
    for(const x of c.rows){if(TODO.includes(x.s.id))r.parks.add(x.s.id);if(PARKS[x.s.id]){r.stay++;if(season(x)>=2)r.good++}}}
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
  const perDay=r.l.hr/r.l.days;
  if(!r.fly&&perDay>SET.max+.01)say(2,`The drive in averages ${perDay.toFixed(1)} hours a day. Add a driving day.`);
  if(id==='pinn'&&q<1.2)say(1,'Expect serious heat, often in the 90s or higher. Hike at dawn.');
  else if(q!==null&&q<.75)say(2,'Mostly closed or severe weather at this time of year.');
  else if(q!==null&&q<1.6)say(1,'Outside the good season here.');
  if(id==='isro'){const a=sails(r.a),b=sails(r.b);
    if(a===null)say(1,'Only the 2027 ferry calendar is loaded. Check sailing days.');
    else if(!a||!b)say(2,`No Queen IV ferry ${[!a&&'out on '+dow(r.a)+' '+md(r.a),!b&&'back on '+dow(r.b)+' '+md(r.b)].filter(Boolean).join(' or ')}.`);
    else say(0,`Queen IV sails out ${dow(r.a)} ${md(r.a)} and back ${dow(r.b)} ${md(r.b)}. Book now.`);}
  if(id==='drto')say(1,'The Key West ferry often sells out months ahead. Book it before anything else on this trip.');
  if(id==='glac'){if(iso(r.a).slice(5)<'06-25')say(1,'Going-to-the-Sun Road may not be fully open yet. It opened June 22 in 2026.');if(inR(r,'07-07','09-12'))say(0,'Logan Pass parking is limited to three hours. Longer hikes need a shuttle ticket.');}
  if(id==='crla')say(0,'Rim views only. No boat tours or lake access through 2028.');
  if(id==='romo'&&inR(r,'05-22','10-18'))say(0,'Expect timed entry. In 2026, May and June permits went on sale May 1.');
  if(id==='acad'&&inR(r,'05-20','10-25'))say(0,'Cadillac Summit Road needed a vehicle reservation on these dates in 2026.');
  if(id==='meve')say(0,'Cliff dwelling tours need a reservation.');
  if(id==='blca')say(0,'South Rim campground was closed after the 2025 fire. Plan on Montrose.');
  if(id==='chis')say(0,'Reserve the Island Packers boat from Ventura.');
  if(['yell','yose','glac'].includes(id)&&inR(r,'06-10','09-10'))say(0,'Peak season. Book lodging early.');
  if(id==='noca'&&!inR(r,'05-10','11-20'))say(1,'Highway 20 is usually closed for winter.');
  return o;
}
