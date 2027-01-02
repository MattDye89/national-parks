// The day-by-day planner and the trip guide it makes.
// Everything planned for a day lives with its stop, in s.x, so moving a stop or changing its dates carries the plans along.
//   w   which day: 0 is the day you arrive, -1 the drive day before it. Not set means saved but not on a day yet.
//   rt  1 on the way there, 2 on the drive home after the last stop
//   o   order in the day   at  fixed start time   hr  hours there   mi  hike miles   note, cost, url
const DUR={hike:2,hist:1.5,state:1.5,beach:1.5,town:1.5,food:1,tour:2,shop:.5,poi:1,camp:0,hotel:0},bed=x=>x.c==='camp'||x.c==='hotel',lasts=x=>x.hr??(x.c==='hike'&&x.mi?Math.max(.5,q4(x.mi/2+.25)):DUR[x.c]??1);
let dk='',dopen='';
const drow=(p,ti)=>calc(p.trips[ti]).rows;
// Every day of a plan, in order
function planDays(p){
  const out=[];p.trips.forEach((t,ti)=>{if(!t.stops.length)return;const c=calc(t);
    c.rows.forEach((r,j)=>{for(let q=r.t;q>0;q--)out.push({d:r.a-q,t,ti,c,r,w:-q,kind:'drive',id:r.s.k+'_m'+q});for(let k=0;k<r.s.d;k++)out.push({d:r.a+k,t,ti,c,r,w:k,kind:'stop',id:r.s.k+'_'+k,last:j===c.rows.length-1&&k===r.s.d-1&&!c.ret})});
    const R=c.rows.at(-1);for(let q=1;q<=c.ret;q++)out.push({d:R.b+q,t,ti,c,r:R,w:q,kind:'home',id:R.s.k+'_h'+q})});
  out.sort((a,b)=>a.d-b.d);out.forEach((x,i)=>{x.n=i+1;x.prev=out[i-1];x.next=out[i+1]});return out;
}
// Which day a saved place falls on, after any change to the stop's length or its drive
const slot=(x,D)=>{const r=D.r;if(x.w===undefined)return null;if(x.rt===2)return D.c.ret?'h'+Math.min(Math.max(1,x.w),D.c.ret):String(r.s.d-1);if(x.rt===1||x.w<0)return r.t?(w=>w<0?'m'+-w:String(w))(Math.max(x.w,-r.t)):'0';return String(Math.min(x.w,r.s.d-1))};
const slotOf=D=>D.id.slice(D.r.s.k.length+1),lane=x=>x.rt===1||x.w<0?0:x.rt===2?2:1;
const dayItems=D=>Object.entries(D.r.s.x||{}).filter(([,x])=>slot(x,D)===slotOf(D)).map(([i,x])=>({i,...x})).sort((a,b)=>lane(a)-lane(b)||(bed(a)?1:0)-(bed(b)?1:0)||(a.o??0)-(b.o??0));
const loosePl=s=>Object.entries(s.x||{}).filter(([,x])=>x.w===undefined&&!bed(x)).map(([i,x])=>({i,...x}));
const mine4=(s,p)=>s.trip===p.id||p.par&&s.trip===p.par||!s.trip&&(x=>x&&toD(s.start)>=x[0]&&toD(s.start)<=x[1])(p.trips[0].stops.length&&planSpan(p)),tripStays=p=>Object.values(HUB.stays).filter(s=>mine4(s,p)).sort((a,b)=>a.start.localeCompare(b.start)||(a.t1||'').localeCompare(b.t1||''));
// Where you sleep after a day: a place put on that day, then one saved for the whole stop, then a reservation
function bedOf(D,p=plan()){
  if(D.last||D.kind==='home'&&!D.next)return {home:true};if(D.kind==='home'&&D.w===D.c.ret)return {home:true};
  const own=dayItems(D).filter(bed).at(-1);if(own)return own;
  if(D.kind==='stop'){const L=Object.entries(D.r.s.x||{}).map(([i,x])=>({i,...x})).filter(bed),e=L.filter(x=>x.w!==undefined&&!x.rt&&x.w>=0&&x.w<D.w).sort((a,b)=>b.w-a.w)[0]||L.find(x=>x.w===undefined);if(e)return e}
  const s=Object.values(HUB.stays).find(s=>(s.kind==='Lodging'||s.kind==='Campsite')&&mine4(s,p)&&toD(s.start)<=D.d&&(s.end&&s.end!==s.start?D.d<toD(s.end):D.d===toD(s.start)));return s?{stay:s.id,n:s.name,c:s.kind==='Campsite'?'camp':'hotel',conf:s.conf,url:s.url,lat:null}:null;
}
const between=(a,b,f)=>({lat:a.lat+(b.lat-a.lat)*f,lon:a.lon+(b.lon-a.lon)*f}),lastPt=D=>D.r.l.p0,homeTo=D=>D.c.back.end,flyDay=D=>D.r.l.air&&(D.kind==='drive'||D.kind==='stop'&&D.w===0&&!D.r.t);
// The place a day ends: your bed, the last pinned stop on a drive day, or the park
function dayEnd(D,bare){const b=bare?null:bedOf(D);if(b?.lat!=null)return {...b,n:b.n};if(D.kind==='drive'&&D.r.l.air)return {n:D.r.l.p0.n,lat:D.r.l.p0.lat,lon:D.r.l.p0.lon};if(D.kind==='stop')return {n:D.r.s.n,lat:D.r.s.lat,lon:D.r.s.lon};const L=dayItems(D).filter(x=>x.lat!=null&&!bed(x)),h=D.kind==='home',
  A=h?D.r.s:lastPt(D),B=h?homeTo(D):D.r.s,n=h?D.c.ret:D.r.t+1,k=h?D.w:D.r.t+D.w+1,V=via1(D.r.s,h),P=[A,...V,B];let left=runLen(P)*k/n,i=1;
  // Part of the way along the drive, or the last place you stop that day if that's further on
  while(i<P.length-1&&left>crow(P[i-1],P[i])){left-=crow(P[i-1],P[i]);i++}const z=L.at(-1),zi=z?V.findIndex(v=>v.i===z.i)+1:0;if(z&&(!zi||zi>=i))return z;
  return {n:'On the road',...between(P[i-1],P[i],Math.min(1,left/Math.max(.01,crow(P[i-1],P[i])))),mid:true}}
const dayFrom=D=>{if(D.kind==='stop'&&D.w===0&&D.r.l.air)return {n:D.r.l.p0.n,lat:D.r.l.p0.lat,lon:D.r.l.p0.lon};if(D.prev&&D.prev.ti===D.ti)return dayEnd(D.prev);const s=startPt(D.t);return {n:s.n,lat:s.lat,lon:s.lon}};
const ltime=(a,b,D,road)=>{if(!a||!b||a.lat==null||b.lat==null)return .15;const m=crow(a,b);if(road){const A=D.kind==='home'?D.r.s:lastPt(D),B=D.kind==='home'?homeTo(D):D.r.s,L=D.kind==='home'?D.c.back:D.r.l;return Math.min(1.3,m/Math.max(1,L.len??crow(A,B)))*(L.hr-(L.h0||0))*(1+SET.brk/120)}return m<.1?0:m*1.25/(m<25?32:50)+.05};
// Works out when each thing happens. Drives between places are estimated, and a fixed time is kept even if it means waiting.
function daySched(D){
  const I=dayItems(D).filter(x=>!bed(x)),B=bedOf(D),out=[];let t=D.start??dnote(D).s??SET.go,at=dayFrom(D),mi=0;const road=D.kind!=='stop',go=(to,rd)=>{const h=ltime(at,to,D,rd);if(at?.lat!=null&&to?.lat!=null){mi+=crow(at,to)*1.22;at=to}return h};
  const drive0=D.kind==='stop'&&D.w===0,fl=flyDay(D);if(fl){const l=D.r.l;t+=l.h0+l.air;out.push({fly:l,h0:l.h0,a:t});at=dayEnd({...D,kind:'stop'});at={lat:l.p0.lat,lon:l.p0.lon}}
  const put=(x,rd)=>{const h=go(x,rd);let a=t+h,late=0,wait=0;if(x.at){const f=+x.at.slice(0,2)+x.at.slice(3)/60;if(f>=a)wait=f-a;else late=a-f;a=Math.max(a,f)}const e=a+lasts(x);out.push({x,a,e,h,wait,late});t=e};
  const pre=I.filter(x=>lane(x)===0),mid=I.filter(x=>lane(x)===1),post=I.filter(x=>lane(x)===2);
  for(const x of pre)put(x,true);
  if(drive0){const h=go({lat:D.r.s.lat,lon:D.r.s.lon},true);t+=h;if(h>.1||!fl||FLYIN[D.r.s.id])out.push({arrive:true,a:t,h})}
  for(const x of mid)put(x,false);for(const x of post)put(x,true);
  const bk=D.c.back,homeN=endPt(D.t).n;if(D.last||D.kind==='home'&&D.w===D.c.ret){const z=homeTo(D),h=go(z,true);t+=h+(bk.air||0);out.push({home:true,a:t,h,n:homeN,fly:bk.air?bk:null})}
  else if(D.kind==='drive'&&D.r.l.air){}
  else if(D.kind!=='stop'){const z=dayEnd(D),h=go(z,true);t+=h;out.push({halt:true,a:t,h,n:B?.home?homeN:B?.n||(z.mid?'':z.n)})}
  else if(B?.lat!=null){const h=go(B,false);t+=h;out.push({halt:true,a:t,h,n:B.n})}
  return {L:out,end:t,mi,n:I.length};
}
const dkey=D=>D.kind==='home'?'h'+D.w:String(D.w),dnote=D=>D.r.s.dn?.[dkey(D)]||{};
const dayName=D=>dnote(D).t||(D.kind==='drive'?`${D.r.l.air?'Flying':'Driving'} to ${D.r.s.n}`:D.kind==='home'?`Heading home`:D.r.s.d>1?`${D.r.s.n}, day ${D.w+1} of ${D.r.s.d}`:D.r.s.n);

/* ---------- daylight, for the parks ---------- */
const TZP=Object.fromEntries(Object.entries({'America/New_York':'acad shen neri grsm cong ever bisc drto cuva isro','America/Chicago':'maca indu jeff hosp voya bibe','America/Denver':'badl wica thro gumo cave whsa grsa romo blca meve arch cany care brca zion glac yell grte','America/Phoenix':'grca pefo sagu chir','America/Los_Angeles':'grba yose sequ kica deva jotr chis pinn redw lavo crla noca olym mora'}).flatMap(([z,s])=>s.split(' ').map(k=>[k,z])));
function daylight(k,d){const z=TZP[k],p=PARKS[k];if(!z)return null;const n=d-toD(iso(d).slice(0,4)+'-01-01')+1,g=2*Math.PI/365*(n-1+.5),eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g)),dc=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g),ha=Math.acos(Math.cos(rad(90.833))/(Math.cos(rad(p.lat))*Math.cos(dc))-Math.tan(rad(p.lat))*Math.tan(dc))*180/Math.PI;
  const at=m=>{const q=new Date(d*DAY+m*6e4),s=q.toLocaleTimeString('en-US',{timeZone:z,hour:'numeric',minute:'2-digit'}),[h,mm]=q.toLocaleTimeString('en-GB',{timeZone:z,hour:'2-digit',minute:'2-digit'}).split(':');return {s:s.replace(' AM',' a.m.').replace(' PM',' p.m.'),h:+h+mm/60}};return {up:at(720-4*(p.lon+ha)-eq),down:at(720-4*(p.lon-ha)-eq)}}

/* ---------- maps ---------- */
function planMap(D){
  if(D.kind==='drive'&&D.r.l.air){const {A,B}=D.r.l,p=a=>({n:a.n,c:'town',lat:a.lat,lon:a.lon});return {S:[{...p(A),no:'A'},{...p(B),no:'B'}],pk:[],start:null,runs:[],way:[]}}
  const I=dayItems(D).filter(x=>!bed(x)&&x.lat!=null),B=bedOf(D),f=dayFrom(D),s=D.r.s,far=(a,b)=>crow(a,b)>.3;let n=0;const S=I.map(x=>({n:x.n,c:x.c,lat:x.lat,lon:x.lon,no:++n,la:lane(x),k:'i:'+x.i})),P0=[];
  const here={n:s.n,c:s.c||'poi',lat:s.lat,lon:s.lon,pk:true,no:'★',k:'s:'+s.k},pk=[];let line=[f,...S.filter(x=>!x.la)];
  if(D.kind==='stop'){if(D.w===0||!S.length){pk.push(here);if(D.w===0||!S.length)line.push(here)}line.push(...S.filter(x=>x.la===1))}else line.push(...S.filter(x=>x.la===1));line.push(...S.filter(x=>x.la===2));
  const z=D.last||D.kind==='home'&&D.w===D.c.ret?homeTo(D):D.kind!=='stop'?dayEnd(D):B?.lat!=null?{...B}:null;if(z&&far(line.at(-1),z)){line.push({...z,k:D.last||D.kind==='home'&&D.w===D.c.ret?'home':'b:'+D.id});if(!z.mid)S.push({n:z.n,c:KIND[z.c]?z.c:'town',lat:z.lat,lon:z.lon,no:(D.last||B?.home)&&!D.c.back.air?'H':'Z'})}
  const L=line.filter((p,i)=>!i||crow(line[i-1],p)>.05);
  const runs=L.length>1?cut(L.map(p=>({lat:p.lat,lon:p.lon}))):[];return {S,pk,start:!far(f,L[1]||f)||f.mid?null:f,runs,way:L.slice(1).filter(p=>!p.mid),lv:[cur,D.id]};
}

/* ---------- changing a day ---------- */
const putX=(k,i,v)=>commit(()=>{const s=find(k).s;if(v)s.x={...s.x,[i]:{...s.x?.[i],...v}};else{const x={...s.x};delete x[i];Object.keys(x).length?s.x=x:delete s.x}});
const newId=()=>'u'+Date.now()+String(Math.floor(Math.random()*90)+10);
const place4=D=>D.kind==='home'?{w:D.w,rt:2}:D.kind==='drive'?{w:D.w,rt:1}:{w:D.w},nextO=D=>Math.max(0,...dayItems(D).map(x=>x.o??0))+1;
const dayNow=()=>planDays(plan()).find(D=>D.id===dk);
// Finds pins for things added by name, a few at a time, then saves them together
async function pinAll(pid,k,L){const s0=P[pid]&&find(k)?.s;if(!s0)return;const got={};for(const [i,n] of L){const h=await lookUp(n,{lat:s0.lat,lon:s0.lon});if(h&&crow(h,s0)<90)got[i]=h}
  if(cur!==pid||!Object.keys(got).length)return;commit(()=>{const s=find(k)?.s;if(s)for(const i in got)if(s.x?.[i]&&s.x[i].lat==null)s.x[i]={...s.x[i],lat:+got[i].lat.toFixed(5),lon:+got[i].lon.toFixed(5)}})}
function addDay(D,n,x={},own){n=str(n,80).trim();if(!n)return;const i=newId(),o=nextO(D);putX(D.r.s.k,i,{n,c:'poi',lat:null,lon:null,...x,...place4(D),o:x.o??o,...(x.rt!==undefined?{rt:x.rt}:{})});if(x.lat==null&&!own)pinAll(cur,D.r.s.k,[[i,n]])}
const known=(s,n)=>Object.values(s.x||{}).some(x=>flat(x.n)===flat(n)||flat(x.n).includes(flat(n))&&flat(n).length>5);
const NOTPLACE=/skies|moose|bison|\belk\b|condor|foxes|seabirds|wild horses|champion trees|bristlecone|northern lights|shoreline|sledding|whitewater|boxwork|bat flight|full moon|snorkel|paddling/i,cap1=s=>s[0].toUpperCase()+s.slice(1);
// What a park is known for that isn't on your plan yet
const parkIdeas=s=>!INFO[s.id]?[]:[...HIKES[s.id].filter(h=>!known(s,h.n)).map(h=>({n:h.n,c:'hike',mi:h.m,d:h.d})),...INFO[s.id].hi.split(', ').filter(n=>!known(s,n)&&!HIKES[s.id].some(h=>flat(h.n).includes(flat(n))||flat(n).includes(flat(h.n)))).map(n=>({n:cap1(n).replace(/ (at|from|in) .*$/,''),c:'poi',nat:NOTPLACE.test(n)}))];
// A first draft: one hike and up to two sights a day, easier hikes first
function draftStop(k){const s=find(k)?.s;if(!s||!INFO[s.id])return [];const A=parkIdeas(s),ez={Easy:0,Moderate:1,Hard:2},H=A.filter(x=>x.c==='hike').sort((a,b)=>(ez[a.d]??1)-(ez[b.d]??1)),V=A.filter(x=>x.c!=='hike'&&!x.nat),L=[];
  for(let w=0;w<s.d;w++){if(Object.values(s.x||{}).some(x=>!bed(x)&&!x.rt&&x.w===w))continue;let o=1;const v=V.shift(),h=H.shift(),v2=w||s.d===1?V.shift():null,h2=!v&&h&&w&&H[0]&&(h.mi||3)+(H[0].mi||3)<7&&H.length>s.d-w-1?H.shift():null;for(const x of [w?h:v,w?v:h,v2,h2])if(x)L.push([newId()+String(L.length%10),{n:x.n,c:x.c,lat:null,lon:null,...(x.mi?{mi:x.mi}:{}),w,o:o++}])}
  if(L.length)s.x={...s.x,...Object.fromEntries(L)};return L}
function draft(ks){const pid=cur,all=[];commit(()=>{for(const k of ks){const L=draftStop(k);if(L.length)all.push([k,L.map(([i,x])=>[i,x.n])])}});const n=all.reduce((n,a)=>n+a[1].length,0);toast(n?`${pl(n,'idea')} added. Change anything you like.`:'Nothing left to suggest here.',!!n);(async()=>{for(const [k,L] of all.slice(0,14))await pinAll(pid,k,L)})()}
// Puts pinned places in the order that drives least. Fixed times and places with no pin stay put.
function tidyDay(D){const I=dayItems(D).filter(x=>!bed(x));commit(()=>{const s=find(D.r.s.k).s;for(const la of [0,1,2]){const G=I.filter(x=>lane(x)===la),M=G.filter(x=>x.lat!=null&&!x.at);let at=la===1&&D.w===0?D.r.s:dayFrom(D);const o=[];while(M.length){const j=M.reduce((b,x,i)=>crow(at,x)<crow(at,M[b])?i:b,0);at=M[j];o.push(M.splice(j,1)[0])}G.forEach((x,i)=>{const y=x.lat!=null&&!x.at?o.shift():x;s.x[y.i]={...s.x[y.i],o:la*100+i+1}})}});toast('Put in the shortest order.',true)}

/* ---------- step 2: day by day ---------- */
const dtxt=h=>h<.09?'':h<1?`${Math.max(5,Math.round(h*12)*5)} min`:`${Math.round(h*4)/4} hr${Math.round(h*4)/4===1?'':'s'}`;
function gaps(p,A){const e=A.filter(D=>D.kind==='stop'&&!dayItems(D).some(x=>!bed(x))),b=A.filter(D=>!bedOf(D,p)),it=p.trips.flatMap(t=>calc(t).rows).flatMap(r=>permits(r,p)).filter(x=>x.ok&&x.p.need&&!x.b.done);return {e,b,it}}
function daysView(){
  const p=plan(),A=planDays(p);if(!A.length){$('v-days').innerHTML=`<div class="empty"><h3>${isH(p)?'Add your stops first':'Add your stops first'}</h3><p>${isH(p)?'Say where you went, then fill in each day here.':'Add the parks, towns and other places you want to go, then plan each day here.'}</p><p style="margin-top:12px"><a class="b go" href="#plan">${isH(p)?'Add stops':'Choose parks'}</a></p></div>`;return}
  let D=A.find(x=>x.id===dk);if(!D){D=A.find(x=>x.d===tday())||A.find(x=>x.kind==='stop')||A[0];dk=D.id}
  const G=gaps(p,A),wasY=$('dlist')?.scrollTop||0,wasX=$('dlist')?.scrollLeft||0;let g='',grp='';
  for(const x of A){const h=x.kind==='home'?'Home':x.r.s.n,k=x.r.s.k+(x.kind==='home');if(k!==grp){g+=`${grp?'</div>':''}<div class="dg"><p class="dgh${PARKS[x.r.s.id]&&x.kind!=='home'?' gh':''}">${E(h)}</p>`;grp=k}
    const n=dayItems(x).filter(y=>!bed(y)).length,b=bedOf(x,p);g+=`<button class="dd${x.id===dk?' on':''}" data-dk="${x.id}"${x.id===dk?' aria-current="true"':''}><b>${dow(x.d)} ${md(x.d)}</b><span>${x.kind==='stop'?'':x.kind==='home'?(x.c.back.air?'Fly home':'Drive home'):x.r.l.air?'Fly':'Drive'}${x.kind==='stop'?(n?pl(n,'plan'):'Open'):n?', '+pl(n,'stop'):''}</span>${b?'':'<i title="Nowhere to stay yet" aria-label="Nowhere to stay yet"></i>'}</button>`}
  $('v-days').innerHTML=`<div class="dgap">${G.e.length?`<button class="b sm" data-dk="${(G.e.find(x=>x.d>D.d)||G.e[0]).id}">${pl(G.e.length,'open day')}, go to the next</button><button class="b sm" id="draftall">Draft every open day</button>`:'<span class="tg">Every park day has a plan</span>'}${G.b.length?`<button class="b sm ndot" data-dk="${(G.b.find(x=>x.d>D.d)||G.b[0]).id}"><i aria-hidden="true"></i>${pl(G.b.length,'night')} with nowhere to stay</button>`:'<span class="tg">Every night has a bed</span>'}${G.it.length?`<a class="b sm" href="#bookings">${pl(G.it.length,'ticket or permit').replace('permits','permits').replace('ticket or permits','tickets or permits')} to book</a>`:''}</div><div class="dbd"><div id="dlist" aria-label="Days">${g}</div></div><div id="dday">${dayEditor(D,p,A)}</div></div>`;
  $('dlist').scrollTop=wasY;$('dlist').scrollLeft=wasX;if(daysView.at!==dk){const b=document.querySelector('.dd.on'),l=$('dlist');l.scrollTop=b.offsetTop-l.clientHeight/2;l.scrollLeft=b.offsetLeft-l.clientWidth/2+b.offsetWidth/2;daysView.at=dk}
  dayMaps({[D.id]:planMap(D)});loadFinds(D);stayMount(D);
}
const flightOn=(d,p=plan())=>tripStays(p).find(s=>s.kind==='Flight'&&toD(s.start)===d);
// Where a day sets out from. The first day of a trip can start anywhere, and the rest start where you slept.
const firstDay=D=>!D.prev||D.prev.ti!==D.ti,onWay=D=>D.kind==='stop'?D.w===0&&!flyDay(D)?1:0:D.kind==='drive'&&!D.r.l.air?1:0,homeWay=D=>(D.last||D.kind==='home')&&!D.c.back.air;
function leaveRow(D){const f=dayFrom(D),one=firstDay(D),h=one&&!D.t.fp&&startPt(D.t).id==='home';return `<li class="whr"><span class="itn st0">${h?NI(NIC.home||'M4 11l8-7 8 7M6 10v9h12v-9'):'S'}</span><div><p class="itt">Leave about ${clock(D.start??dnote(D).s??SET.go)}</p><b class="itx">${h?'Home':f.mid?'Where yesterday\'s drive ended':E(f.n)}</b>${h?`<p class="m">${E(f.n)}</p>`:''}</div>${one?`<p class="itc"><button class="b sm" data-startat="1">Change</button>${D.t.fp?'<button class="b sm" data-startat="0">Use home</button>':''}</p>`:''}</li>`}
const wayBox=(D,back)=>`<li class="wadd1"><label for="dw-n">Add a stop on the way${back?' home':''}</label><div class="spa two"><input id="dw-n" maxlength="120" autocomplete="off" enterkeyhint="search" data-back="${back?1:''}" placeholder="Town, diner or address"><button class="b go" id="dw-go">Add</button></div></li>`;
function schedHtml(D,edit){
  const S=daySched(D),kn=['','1','2'];let n=0;const I=S.L.filter(x=>x.x),road=onWay(D),hw=!road&&homeWay(D);
  return (edit&&(road||hw||firstDay(D))&&!(firstDay(D)&&!road&&D.kind==='drive')?leaveRow(D):'')+S.L.map((z,j)=>{const add=edit&&(road?z.arrive||z.halt&&D.kind==='drive':hw&&(z.home||z.halt&&D.kind==='home'))?wayBox(D,hw):'';return add+(()=>{
    if(edit&&z.arrive&&!PARKS[D.r.s.id]&&!D.r.l.air)return `${z.h>.1?`<li class="tr">${dtxt(z.h)} of driving</li>`:''}<li class="whr"><span class="itn st1">★</span><div><p class="itt">Arrive about ${clock(z.a)}</p><b class="itx">${E(D.r.s.n)}</b></div></li>`;
    if(z.fly&&!z.home)return `<li class="tr air"><b>Fly ${E(z.fly.A.code)} to ${E(z.fly.B.code)}</b>. About ${dtxt(z.fly.air)} door to door${z.h0>.4?`, after ${dtxt(z.h0)} of driving to the airport`:''}, landing about ${clock(z.a%24)}${(f=>f?`. ${E(f.name)}${f.t1?', leaves '+clock(+f.t1.slice(0,2)+f.t1.slice(3)/60):''}${f.conf?', confirmation '+E(f.conf):''}`:'')(flightOn(D.d))}</li>`;
    if(z.arrive){const k=D.r.s.id,g=edit&&PARKS[k];return `<li class="tr">${z.h>.1?`${dtxt(z.h)} of driving${g?'':' to '+E(D.r.s.n)}. Arrive about ${clock(z.a)}`:`Arrive${g?'':' at '+E(D.r.s.n)} about ${clock(z.a)}`}</li>${g?`<li class="gli">${goldRow(k,isSeen(k)?pl(D.r.s.d,'day')+' here':'Your first visit, '+pl(D.r.s.d,'day'))}</li>`:''}`}
    if(z.home)return `<li class="tr${z.fly?' air':''}">${z.fly?`${z.h>.2?dtxt(z.h)+' of driving to the airport, then <b>fly':'<b>Fly'} ${E(z.fly.A.code)} to ${E(z.fly.B.code)}</b>`:z.h>.2?dtxt(z.h)+' of driving':'Drive'}${z.fly?'':` to ${E(z.n)}`}, home about ${clock(z.a%24)}${z.a>=24?' the next day':''}</li>`;
    if(edit&&z.halt&&D.kind!=='stop'&&!D.r.l.air&&(road||hw)){
      // The drive runs into another day: show the night on the road, then where it's all heading and when
      const A=planDays(plan()),to=D.kind==='home'?A.at(-1):A.find(x=>x.kind==='stop'&&x.r.s.k===D.r.s.k),nm=D.kind==='home'?homeTo(D).n:D.r.s.n,same=!to||to.id===D.id||z.n===nm;
      return `${z.h>.1?`<li class="tr">${dtxt(z.h)} of driving</li>`:''}<li class="whr"><span class="itn st2">${same?'★':NI('M20 14.200A8.300 8.300 0 0 1 9.800 4a8.300 8.300 0 1 0 10.200 10.200z')}</span><div><p class="itt">${same?'Arrive':'Stop for the night'} about ${clock(z.a%24)}</p><b class="itx">${E(same?nm:z.n||'Somewhere on the way')}</b></div></li>${same?'':`<li class="whr nx"><span class="itn st1">★</span><div><p class="itt">${md(to.d)}, day ${A.indexOf(to)+1}</p><b class="itx">${E(nm)}</b></div><p class="itc"><button class="b sm" data-dk="${to.id}">See that day</button></p></li>`}`;
    }
    if(z.halt)return z.n||z.h>.1?`<li class="tr">${z.h>.09?dtxt(z.h)+' of driving':'Short drive'}${z.n?' to '+E(z.n):''}, there about ${clock(z.a%24)}</li>`:'';
    const x=z.x,o=dopen===x.i,p=x.lat!=null?++n:0;
    return `${z.h>.17?`<li class="tr">${dtxt(z.h)} of driving</li>`:''}<li class="it${o?' open':''}"${edit?` data-si="${x.i}" data-sn="${E(x.n)}"`:''}>${edit&&I.length>1?`<button class="grip" type="button" aria-label="Move ${E(x.n)}. Drag it, or use the arrow keys."></button>`:''}<span class="itn" style="background:${KIND[x.c][2]}">${p||'·'}</span><div class="itb"><p class="itt">${x.at?`<b>${clock(z.a)}</b>`:'About '+clock(z.a%24)}${lasts(x)?`, ${dtxt(lasts(x))}`:''}</p>${edit?`<b class="itx">${E(x.n)}</b>`:`<button class="lk itx" data-gitem="${D.id}|${x.i}">${E(x.n)}</button>`}<p class="m">${[KIND[x.c][1],x.mi?`${x.mi} ${x.mi===1?'mile':'miles'}`:'',x.cost?'$'+N(x.cost):'',x.lat==null&&edit?'no pin yet':''].filter(Boolean).join(', ')}</p>${z.late>.2?`<p class="hot">You'd get here ${dtxt(z.late)} later than your ${clock(+x.at.slice(0,2)+x.at.slice(3)/60)} time.</p>`:z.wait>.75?`<p class="m">About ${dtxt(z.wait)} to spare first.</p>`:''}${x.note&&!o?`<p class="tx">${E(x.note)}</p>`:''}${!edit||!o?(x.url?`<p><a href="${E(x.url)}" target="_blank" rel="noopener noreferrer">${/alltrails/.test(x.url)?'AllTrails':'Website'}</a></p>`:''):''}</div>${edit?`<p class="itc"><button class="b sm" data-ix="${x.i}:o" aria-expanded="${o}">${o?'Done':'Edit'}</button></p>`:''}${edit&&o?itemForm(D,x):''}</li>`})()}).join('');
}
// Puts a stop where it adds the least driving, between where the day starts and where it's going
function wayPut(o){
  const D=dayNow();if(!D)return;const back=!onWay(D),s=D.r.s,rt=back?2:1,w=D.w,t0=D.r.t+D.c.ret,L=dayItems(D).filter(x=>!bed(x)&&lane(x)===(back?2:0)),id=newId(),to=back?homeTo(D):D.kind==='stop'?s:dayEnd(D,true),from=back&&D.last?(x=>x||s)(dayItems(D).filter(x=>!bed(x)&&lane(x)===1&&x.lat!=null).at(-1)):dayFrom(D);let at=L.length,b=1/0;
  if(o.lat!=null)for(let j=0;j<=L.length;j++){const p=L.slice(0,j).filter(x=>x.lat!=null).at(-1)||from,q=L.slice(j).find(x=>x.lat!=null)||to,d=crow(p,o)+crow(o,q)-crow(p,q);if(d<b-.01){b=d;at=j}}
  const O=L.map(x=>x.i);O.splice(at,0,id);commit(()=>{const q=find(s.k).s,X={...q.x,[id]:{n:o.n,c:bed(o)?'poi':o.c||'poi',lat:o.lat??null,lon:o.lon??null,...gid(o),w,rt}};O.forEach((i,n)=>{X[i]={...X[i],o:n+1}});q.x=X;
    // If the drive now needs another day, the stops stay on the calendar day they were on
    const dt=back?0:calc(find(s.k).t).rows.find(r=>r.s.k===s.k).t-D.r.t;if(dt>0)q.x=Object.fromEntries(Object.entries(q.x).map(([i,x])=>[i,!bed(x)&&(x.rt===1||x.w<0)?{...x,w:x.w-dt}:x]))});
  const A=planDays(plan()),N=A.find(x=>x.r.s.k===s.k&&dayItems(x).some(y=>y.i===id)),r=calc(t2()).rows.find(r=>r.s.k===s.k),grew=N&&N.r.t+N.c.ret>t0;if(N&&N.id!==dk){dk=N.id;render()}
  toast(o.n+' added.'+(grew?' The drive now takes another day.':''),true);setTimeout(()=>{if(!TOUCH.matches)$('dw-n')?.focus({preventScroll:true})},30);
}
function startAt(on){
  const t=dayNow()?.t;if(!t)return;const k=t.k,set=fp=>{commit(p=>{const q=p.trips.find(x=>x.k===k);if(fp)q.fp=fp;else delete q.fp});toast(fp?`This trip starts from ${fp.n}.`:'This trip starts from home.',true)};if(!on){set(null);return}
  const s=startPt(t);pickNew('',{title:'Where this trip starts',near:{lat:s.lat,lon:s.lon},day:[],kind:'town',put:o=>{if(o.lat==null){toast('Press a match or a spot on the map, so the drive can be worked out.');return}set({n:o.n,lat:o.lat,lon:o.lon})}});
}
function itemForm(D,x){const f=(k,l,h)=>`<label>${l}${h.replace('<input',`<input id="if-${k}" data-if="${k}"`).replace('<select',`<select id="if-${k}" data-if="${k}"`).replace('<textarea',`<textarea id="if-${k}" data-if="${k}"`)}</label>`,A=planDays(plan()).filter(y=>y.r.s.k===D.r.s.k);
  return `<div class="itf">${f('n','Name',`<input maxlength="80" value="${E(x.n)}">`)}${f('c','Kind',`<select>${kindOpts(x.c)}</select>`)}${f('at','Set time',`<input type="time" value="${x.at||''}">`)}${f('hr','Hours there',`<input type="number" min="0" max="24" step="0.25" inputmode="decimal" placeholder="${lasts({...x,hr:undefined})}" value="${x.hr??''}">`)}${x.c==='hike'?f('mi','Miles',`<input type="number" min="0" max="500" step="0.1" inputmode="decimal" value="${x.mi||''}">`):''}${f('cost','Cost, $',`<input type="number" min="0" step="1" inputmode="decimal" value="${x.cost||''}">`)}${f('day','Day',`<select>${A.map(y=>`<option value="${y.id}"${y.id===D.id?' selected':''}>${dow(y.d)} ${md(y.d)}${y.kind==='drive'?', drive':y.kind==='home'?', drive home':''}</option>`).join('')}<option value="">Save for later</option></select>`)}${D.kind==='stop'&&D.w===0&&!D.r.t?f('rt','When',`<select><option value="">After you arrive</option><option value="1"${x.rt===1?' selected':''}>On the way there</option></select>`):D.last?f('rt','When',`<select><option value="">Before you leave</option><option value="2"${x.rt===2?' selected':''}>On the way home</option></select>`):''}<label class="w">Link<input id="if-url" data-if="url" type="url" maxlength="500" placeholder="https://" value="${E(x.url||'')}"></label>${x.c==='hike'?`<p class="m w"><a href="${findAT(x.n,PARKS[D.r.s.id]?D.r.s.id:'')}" target="_blank" rel="noopener">Look up ${E(x.n)} on AllTrails</a>, then paste its link above.</p>`:''}<label class="w">Notes<textarea id="if-note" data-if="note" rows="3" maxlength="1000" placeholder="Parking, tickets, what to bring">${E(x.note||'')}</textarea></label><p class="row w"><button class="b sm" data-fixit="${x.i}">${x.lat==null?'Set its pin':'Fix its pin'}</button>${x.lat!=null?`<a class="b sm" href="${mapLink(x)}" target="_blank" rel="noopener">Google Maps</a>`:''}<button class="b sm del" data-ix="${x.i}:x">Remove</button></p></div>`}
function dayEditor(D,p,A){
  const s=D.r.s,k=PARKS[s.id]&&D.kind==='stop'?s.id:'',S=daySched(D),B=bedOf(D,p),L=k&&daylight(k,D.d),nt=dnote(D),ideas=k?parkIdeas(s):[],lo=loosePl(s),AL2=k?parkAlerts(k).filter(a=>rank(a.c)<2).slice(0,2):[],over=S.end>Math.max(SET.arr,20)+.4,dark=L&&S.L.some(z=>z.x?.c==='hike'&&z.e>L.down.h);
  return `<div class="dh"><div><p class="ld">Day ${D.n} of ${A.length}, ${E(longDate(D.d))}</p><h2>${E(dayName(D))}</h2>${L?`<p class="m">Sunrise ${L.up.s}, sunset ${L.down.s}</p>`:''}<p class="m" data-wx="${D.id}"></p></div><p class="row">${D.prev?`<button class="b sm" data-dk="${D.prev.id}">Previous day</button>`:''}${D.next?`<button class="b sm" data-dk="${D.next.id}">Next day</button>`:''}</p></div>
  ${AL2.length?`<ul class="al">${AL2.map(a=>alertRow(a)).join('')}</ul>`:''}
  <div class="ddg"><div class="ddm">${dayMap({id:D.id},planMap(D))}</div><div class="ddp"><div class="phead"><h3>The plan<span id="dmi-${D.id}" class="m"></span></h3><p class="row"><label class="stl">Start<select data-dn="s">${[4,5,6,7,8,9,10,11,12].map(h=>`<option value="${h}"${(nt.s??SET.go)===h?' selected':''}>${clock(h)}</option>`).join('')}</select></label>${S.n>2?`<button class="b sm" id="dtidy">Shortest order</button>`:''}</p></div>
  <ol class="sch" data-sort="day">${schedHtml(D,true)}</ol>
  ${S.n?`<p class="${over||dark?'hot':'m'}">${over?`This day runs until about ${clock(S.end%24)}${S.end>=24?' the next day':''}, so move something to another day.`:dark?'A hike runs past sunset. Start earlier, or bring lights.':`The day wraps up about ${clock(S.end)}`}</p>`:`<p class="m">Nothing planned yet.${k?' Pick from the ideas below, or let the planner draft it.':''}</p>`}
  <div class="adds"><h3>Add your own activity</h3><div class="spa"><input id="da-n" maxlength="80" autocomplete="off" placeholder="${D.kind==='stop'?'Trail, overlook or an address':'A museum, a scenic stop or an address'}" aria-label="What to add"><select id="da-c" aria-label="Kind">${kindOpts('poi')}</select><button class="b go" id="da-go">Add</button></div></div>
  <div class="adds"><h3>Ideas for this day</h3><div id="dfinds">${findsHtml(D)}</div>
  ${lo.length?`<p class="m">Saved for ${E(s.n)}</p><p class="row">${lo.map(x=>`<button class="chip pl" data-ix="${x.i}:a"><i style="background:${KIND[x.c][2]}"></i>+ ${E(x.n)}</button>`).join('')}</p>`:''}
  ${k&&ideas.length?`<p class="row"><button class="b sm" id="draft1">Draft ${s.d>1?'these days':'this day'} for me</button></p>`:''}</div>
  </div><div class="ddn"><div class="night"><h3>Tonight</h3>${B?B.home?`<p>Home</p>`:`<p><b>${E(B.n)}</b>${B.conf?`, confirmation ${E(B.conf)}`:''}</p>${adrHtml(B)}<p class="row">${B.stay?`<button class="b sm" data-stay="${B.stay}">Reservation</button>`:`<button class="b sm" data-own="${B.i}">Edit</button><button class="b sm" data-pbook="${s.k}:${B.i}">Add reservation</button><button class="b sm" data-ix="${B.i}:x">Remove</button>`}</p>`:`<p class="m">Nowhere to stay yet.</p><p class="row"><button class="b sm go" data-ftab="stay" data-jump="1">See places to stay</button><button class="b sm" data-own="">Add your own</button></p>`}</div>
  <label class="dnl">Name for this day<input id="dn-t" data-dn="t" maxlength="80" value="${E(nt.t||'')}" placeholder="${E(dayName({...D,r:{...D.r,s:{...s,dn:null}}}))}"></label><label class="dnl">Notes<textarea id="dn-n" data-dn="n" rows="4" maxlength="4000" placeholder="Anything to remember">${E(nt.n||'')}</textarea></label>
  ${D.d<=tday()&&p.status?`<p style="margin-top:12px"><button class="b" id="dlog">Turn this day into a log entry</button></p>`:''}</div></div>`;
}

// Committing makes the trip live: it shows on Home and in the Trip Log. Reopening takes it back to drafts.
function setLive(on){if(on&&!plan().trips[0].stops.length){toast('Choose at least one park first.');go('plan');return}commit(q=>{if(on)q.status='next';else delete q.status});toast(on?`${plan().name} is committed. It's on Home and in your Trip Log.`:'Reopened. Commit it again when you\'re done.',true)}
function commitAsk(){
  const p=plan(),t=p.trips[0];if(!t.stops.length){setLive(true);return}const c=calc(t),L=leftOver(gaps(p,planDays(p)),c.rows.flatMap(r=>checks(r).filter(x=>x.l===2).map(x=>[r,x.m])));
  $('ct2').textContent=`Is ${p.name} ready?`;$('c-out').innerHTML=`<p>${dates(c.start,c.end)}, ${pl(c.days,'day')}. Committing puts it on Home and in your Trip Log, and locks the plan until you reopen it.</p>${L.length?`<div class="cbox"><div><h3>Still to settle</h3><ul class="cl">${L.map(([m,id])=>`<li><button class="lk" data-cgo="${id}">${E(m)}</button></li>`).join('')}</ul><p class="m">Press one to go and fix it, or commit now and settle these later. Bookings stay open either way.</p></div></div>`:'<div class="cbox on"><div><h3>Nothing left to settle</h3><p>Every day has a plan and every night has a bed.</p></div></div>'}`;$('c-yes').textContent=L.length?'Commit anyway':'Commit this trip';$('cdlg').showModal();
}
const CMACT={'c-yes':()=>{$('cdlg').close();setLive(true)},'c-no':()=>$('cdlg').close()};
const commitStep=()=>{const p=plan();if(p.status==='done'){openTrip(p.id);return}if(p.status!=='next'){commitAsk();return}const n=entries().some(e=>e.trip===p.id);sure('Reopen this trip?',`${p.name} goes back to your drafts so you can change it. ${n?'It stays in the Trip Log, because you\'ve already written about it.':'It leaves Home and the Trip Log until you commit it again.'}`,()=>setLive(false),'Reopen')};
// The numbers and the green summary for a plan, used by the trip guide and by a committed trip in the Trip Log
function planSum(p,log){
  const A=planDays(p),t=p.trips[0],c=calc(t),st=stats(p),ks=[...new Set(c.rows.filter(r=>PARKS[r.s.id]).map(r=>r.s.id))],all=A.flatMap(D=>dayItems(D).filter(x=>!bed(x)).map(x=>({...x,e:D.id}))),hk=all.filter(x=>x.c==='hike'),ft=Math.round(hk.reduce((n,x)=>n+(x.mi||0),0)*10)/10,sites=SITES.map(c=>[c,uniq(all.filter(x=>x.c===c))]).filter(g=>g[1].length),nights=A.filter(D=>!bedOf(D,p)?.home),bn=nights.filter(D=>bedOf(D,p)).length,B=budget(p),at=id=>log?`data-cday="${p.id}:${id}"`:`data-gday="${id}"`;
  const facts=[[pl(A.length,'day'),dates(A[0].d,A.at(-1).d)],[pl(ks.length,'national park'),`${st.parks.size} new to you`],[`${N(c.mi)} miles`,`About ${N(c.hr)} hrs driving`],...(c.flights?[[pl(c.flights,'flight'),`${pl(c.rent,'day')} with a rental car`]]:[]),[pl(hk.length,'hike'),ft?`${ft} miles on foot`:'No miles set yet'],[pl(all.filter(x=>x.c!=='hike').length,'other stop'),'Sights, tours and towns'],[`${bn} of ${nights.length}`,'nights with a place to stay'],[`$${N(Math.round(B.est/50)*50)}`,'rough cost']];
  return `<div class="facts">${facts.map(f=>`<div><b>${f[0]}</b><span>${f[1]}</span></div>`).join('')}</div>
  <div class="tgoal"><div class="tg2${sites.length?'':' one'}"><div><h3>${pl(ks.length,'national park')}${log?' to visit':''}</h3><div class="tpk">${ks.map(k=>`<button ${log?`data-info="${k}"`:at(c.rows.find(r=>r.s.id===k).s.k+'_0')}>${ART(k)}<b>${E(PARKS[k].n)}</b><span>${E(PARKS[k].st)}</span></button>`).join('')}</div></div>${sites.length?`<div class="sites"><h4>Everything we'll see</h4>${sites.map(([c,a])=>`<p><b><i style="background:${KIND[c][2]}"></i>${KIND[c][0]}</b><span>${a.map(x=>`<button ${at(x.e)}>${E(x.n)}</button>`).join(' ')}</span></p>`).join('')}</div>`:''}</div></div>`;
}

/* ---------- step 3: the guide ---------- */
const gFold=new Map();document.addEventListener('toggle',e=>{const d=e.target;if(d.matches?.('.gday')&&d.isConnected&&view==='guide')gFold.set(d.id.slice(3),d.open)},true);
const dayShow=id=>{const d=$('gd-'+id);if(!d)return;d.open=true;d.scrollIntoView({block:'start',behavior:'smooth'})};
function guideView(){
  const p=plan(),A=planDays(p),el=$('v-guide');if(!A.length){el.innerHTML='<div class="empty"><h3>Nothing to show yet</h3><p>Add your stops first.</p><p style="margin-top:12px"><a class="b go" href="#plan">Choose parks</a></p></div>';return}
  const t=p.trips[0],c=calc(t),G=gaps(p,A),bad=c.rows.flatMap(r=>checks(r).filter(x=>x.l===2).map(x=>[r,x.m]));
  el.innerHTML=`<div class="phead"><div><h2>${E(p.name)}</h2><p>${dates(A[0].d,A.at(-1).d)}</p></div><p class="row np">${c.rows.length>2?`<label class="stl">Go to<select id="gjump"><option value="">A stop</option>${c.rows.map(r=>`<option value="${r.s.k}_0">${E(r.s.n)}, ${md(r.a)}</option>`).join('')}</select></label>`:''}<button class="b" data-gopen="1">Open every day</button><button class="b" id="gprint">Print or save as PDF</button><button class="b" data-ics="1">Add to your calendar</button></p></div>
  ${commitBox(p,G,bad)}${packBox(p)}
  ${planSum(p)}
  <div class="umw" id="gomapw"><svg id="gomap" class="umap" viewBox="0 0 975 730" role="group" aria-label="Map of the whole trip"></svg><div class="mz" id="gomapz" role="group" aria-label="Zoom the map"><button class="b" data-mz="gomap:.5" aria-label="Zoom in">+</button><button class="b" data-mz="gomap:2" aria-label="Zoom out">−</button><button class="b" data-mz="gomap:0">Whole map</button></div></div>
  <div class="days gd">${A.map(D=>{const B=bedOf(D,p),k=PARKS[D.r.s.id]&&D.kind==='stop'?D.r.s.id:'',L=k&&daylight(k,D.d),nt=dnote(D),pm=k&&D.w===0?permits(D.r,p).filter(x=>x.ok&&(x.p.need||x.b.done)):[],any=dayItems(D).some(x=>!bed(x));
    const nI=dayItems(D).filter(x=>!bed(x)).length,op=gFold.has(D.id)?gFold.get(D.id):!low.matches||D.d===tday();return `<details class="lc gday" id="gd-${D.id}"${op?' open':''}><summary><span><b>${dow(D.d)} ${md(D.d)}</b> ${E(dayName(D))}</span><small>${E([nI?pl(nI,'stop'):D.kind==='stop'?'Open day':'',B?B.home?'Home':B.n:'Nowhere to stay yet'].filter(Boolean).join(', '))}</small></summary><div class="gh"><div><p class="ld">Day ${D.n}, ${E(longDate(D.d))}<span id="dmi-${D.id}"></span></p><h3><button class="lk" data-dk="${D.id}">${E(dayName(D))}</button></h3>${L?`<p class="m">Sunrise ${L.up.s}, sunset ${L.down.s}</p>`:''}<p class="m" data-wx="${D.id}"></p></div><button class="b sm np" data-dk="${D.id}">Edit this day</button></div>${dayMap({id:D.id},planMap(D))}<ol class="sch">${schedHtml(D,false)}</ol>${any||D.kind!=='stop'?'':`<p class="m">Open day. <button class="lk np" data-dk="${D.id}">Plan it</button></p>`}${nt.n?`<p class="tx">${E(nt.n)}</p>`:''}${D.r.s.note&&D.w===0&&D.kind==='stop'?`<p class="tx">${E(D.r.s.note)}</p>`:''}${pm.length?`<p>${pm.map(x=>`<span class="tg ${x.b.done?'':'w'}">${x.b.done?'Booked':'Book'}</span> ${E(x.p.n)}${x.b.ref?', confirmation '+E(x.b.ref):''}`).join('<br>')}</p>`:''}<p class="tn"><b>Tonight:</b> ${B?B.home?'Home':E(B.n)+(adrOf(B)?', '+E(adrOf(B)):'')+(B.conf?`, confirmation ${E(B.conf)}`:''):`Not chosen yet. <button class="lk np" data-dk="${D.id}">Choose a place</button>`}</p></details>`}).join('')}</div>${commitBox(p,G,bad)}`;
  const M=$('gomap');mapInit('gomap');const sg=segs(t);M._line=u=>tripLine(sg,u);M._g={id:p.id,runs:()=>sg.filter(x=>!x.air).map(x=>legLine(x.a,x.b)||[x.a,x.b]),air:sg.filter(x=>x.air).map(x=>[x.a,x.b])};lvMap(M,p.id);wantLegs(t);if(guideView.fit!==p.id+c.rows.length||!MV.gomap){guideView.fit=p.id+c.rows.length;MV.gomap=fitTrip(t)}
  usMap(M,[...seqOf(t).filter(a=>a.v&&hasPin(a.v)).map(({v})=>({lat:v.lat,lon:v.lon,n:v.n,k:'',tag:'data-via',r:4.5,sm:true,f:KIND[v.c][2],s:'var(--card)',lab:3,al:v.n+', quick stop'})),...c.rows.map((r,i)=>({lat:r.s.lat,lon:r.s.lon,n:r.s.n,k:r.s.k+'_0',tag:'data-gday',r:c.rows.length>24?8:11,f:PARKS[r.s.id]?'var(--jasmine)':'var(--card)',s:'var(--ink)',t:c.rows.length>24?'':i+1,lab:i?1:0,al:`${r.s.n}, ${span(r.a,r.b)}`}))],'data-gday');
  dayMaps(Object.fromEntries(A.map(D=>[D.id,planMap(D)])),true);weather(A);
}
const fitTrip=t=>{const P=ends(t).map(mproj),x=P.map(p=>p[0]),y=P.map(p=>p[1]),w=Math.max(120,(Math.max(...x)-Math.min(...x))*1.3,(Math.max(...y)-Math.min(...y))*1.3*975/VH);return mclamp([(Math.max(...x)+Math.min(...x)-w)/2,(Math.max(...y)+Math.min(...y))/2-w*VH/975/2,w,0])};
const tripLine=(sg,u)=>sg.map(x=>{const a=mproj(x.a),b=mproj(x.b),d=Math.hypot(a[0]-b[0],a[1]-b[1]);return x.air?`<path d="M${a.join()}Q${(a[0]+b[0])/2} ${(a[1]+b[1])/2-d*.2} ${b.join()}" fill="none" stroke="var(--green)" stroke-width="${2.2*u}" stroke-dasharray="${1*u} ${6*u}" stroke-linecap="round"/>`:`<path d="M${(q=>q?q.map(p=>mproj(p).map(v=>v.toFixed(1)).join()).join('L'):a.join()+'L'+b.join())(legLine(x.a,x.b))}" fill="none" stroke="var(--clay)" stroke-width="${2.6*u}" stroke-linecap="round"/>`}).join('');
// Committing locks the plan. Reopening puts it back in drafts, with everything kept.
// What's still open: days, nights, tickets and date problems, each with a day to jump to
const leftOver=(G,bad)=>[G.e.length&&[pl(G.e.length,'open day')+' in a park',G.e[0].id],G.b.length&&[pl(G.b.length,'night')+' without a place to stay',G.b[0].id],G.it.length&&[(G.it.length===1?'1 ticket or permit':G.it.length+' tickets or permits')+' to book','#'],...bad.slice(0,3).map(([r,m])=>[r.s.n+': '+m,r.s.k+'_0'])].filter(Boolean);
function commitBox(p,G,bad){
  if(p.status==='done')return '';if(p.status==='next'&&planSpan(p)[1]<tday())return `<div class="cbox on np"><div><h3>Welcome home</h3><p>Move this trip to the Trip Log to mark its parks visited and add your days and photos.</p></div><button class="b go" data-lock="2">Move to the Trip Log</button></div>`;if(tripNow(p))return `<div class="cbox on np"><div><h3>You're on this trip</h3><p>The plan stays open, so you can move, add or skip things as you go.</p></div></div>`;if(p.status==='next')return `<div class="cbox on np"><div><h3>This trip is committed</h3><p>It shows on Home with a countdown. The plan is locked, and bookings, packing and spending stay open.</p></div><button class="b" data-lock="0">Reopen for edits</button></div>`;
  const L=leftOver(G,bad);
  return `<div class="cbox np"><div><h3>${L.length?'Almost ready':'Ready to go'}</h3>${L.length?`<ul>${L.map(([m,id])=>`<li>${id==='#'?`<a href="#bookings">${E(m)}</a>`:`<button class="lk" data-dk="${id}">${E(m)}</button>`}</li>`).join('')}</ul><p class="m">You can commit now and settle these later.</p>`:'<p>Every day has a plan and every night has a bed.</p>'}</div><button class="b go" data-lock="1">Commit this trip</button></div>`;
}
// Maps that haven't been scrolled to yet get a simple drawing, however you print
function printMaps(){document.querySelectorAll('#v-guide .gday').forEach(x=>x.open=true);document.querySelectorAll('main .dm').forEach(el=>{if(!el._w&&el.clientWidth&&dayMap.D[el.dataset.dm]){el._plain=true;el._w=el.clientWidth;plainDay(el,dayMap.D[el.dataset.dm])}})}
addEventListener('beforeprint',printMaps);
function guidePrint(){printMaps();setTimeout(()=>print(),60)}

/* ---------- presses and fields ---------- */
const openDay=id=>{dk=id;dopen='';if(view!=='days')go('days');else{render();if(low.matches)$('dday').scrollIntoView({block:'start',behavior:'smooth'})}};
function nearOpen(D,m){pf.day=D.id;pf.way=m==='way';const e=D.kind==='stop'?D.r.s:dayEnd(D);pf.pt=m==='way'?null:{n:e.n||'the halfway point',lat:e.lat,lon:e.lon};pf.kind=m==='bed'?'hotel':m==='camp'?'camp':'poi';pf.bed=m==='bed'||m==='camp';placesOpen(D.r.s.k,true)}
function guideClick(D){
  if(D.lock==='2'){const id=cur;commit(q=>{q.status='done'});openTrip(id);toast('Moved to your Trip Log.',true);return true}
  if(D.lock!==undefined){D.lock==='1'?commitAsk():setLive(false);return true}
  if(D.cgo){$('cdlg').close();D.cgo==='#'?go('bookings'):openDay(D.cgo);return true}
  if(D.startat){startAt(D.startat==='1');return true}
  if(D.dk){openDay(D.dk);return true}if(D.today){cur=nextUp().p.id;openDay(D.today);return true}if(D.gday){dayShow(D.gday);return true}if(D.guide){cur=D.guide;go('guide');return true}
  if(D.jump){fopen='stay';drawFinds(dayNow());$('dfinds').scrollIntoView({block:'start',behavior:'smooth'});return true}if(stayClick(null,D)||findClick(D))return true;
  if(D.near){nearOpen(dayNow(),D.near);return true}
  if(D.gitem){const i=D.gitem.lastIndexOf('|');dk=D.gitem.slice(0,i);dopen=D.gitem.slice(i+1);go('days');document.querySelector('.it.open')?.scrollIntoView({block:'center'});return true}
  if(D.idea!==undefined){const d=dayNow(),x=parkIdeas(d.r.s)[+D.idea];if(x)addDay(d,x.n,{c:x.c,...(x.mi?{mi:x.mi}:{})});return true}
  if(D.ix){const [i,a]=D.ix.split(':'),d=dayNow(),k=d.r.s.k,x=d.r.s.x?.[i];if(!x)return true;
    if(a==='o'){dopen=dopen===i?'':i;render()}else if(a==='x'){putX(k,i,null);dopen='';toast(x.n+' removed.',true)}else if(a==='a')putX(k,i,{...place4(d),o:nextO(d)});
    else if(a==='p')fixClick(null,{fixit:i});
    return true}
  return false;
}
function guideChange(x){
  const D=x.dataset,v=x.value;if(x.id==='gjump'){if(v)dayShow(v);return true}
  if(D.dn){const d=dayNow(),k=dkey(d),V=D.dn==='s'?+v:v.trim();commit(()=>{const s=find(d.r.s.k).s,n={...s.dn?.[k]};if(D.dn==='s'&&V===SET.go||V==='')delete n[D.dn];else n[D.dn]=V;s.dn={...s.dn};Object.keys(n).length?s.dn[k]=n:delete s.dn[k];if(!Object.keys(s.dn).length)delete s.dn});return true}
  if(D.if){const d=dayNow(),k=d.r.s.k,f=D.if,X=d.r.s.x?.[dopen];if(!X)return true;const set=o=>commit(()=>{const s=find(k).s,n={...s.x[dopen],...o};for(const q in n)if(n[q]===undefined)delete n[q];s.x={...s.x,[dopen]:n}});
    if(f==='n'){if(v.trim())set({n:v.trim()})}else if(f==='url'){const u=v.trim();if(u&&!web(u)){toast('The link should start with https://');return true}set({url:u.split('?utm_')[0]||undefined})}else if(f==='rt')set({rt:v?+v:undefined});
    else if(f==='day'){if(!v){set({w:undefined,rt:undefined,o:undefined});dopen='';render();return true}const t=planDays(plan()).find(y=>y.id===v);set({rt:undefined,...place4(t),o:nextO(t)});dk=v;render()}
    else if(f==='c')set({c:v});else if(f==='at'||f==='note')set({[f]:v.trim()||undefined});else set({[f]:v===''?undefined:Math.max(0,+v||0)});return true}
  return x.id==='da-n'||x.id==='da-c'||x.id==='dw-n';
}
const GACT={'dw-go':()=>sgGo('dw-n'),'my-save':()=>ownSave(),'my-find':()=>{const q=$('my-a').value.trim();q?ownLook(q):$('my-a').focus()},'my-x':()=>{MY=null;sgShut();$('myd').close()},'da-go':()=>sgGo('da-n'),dtidy:()=>tidyDay(dayNow()),draft1:()=>draft([dayNow().r.s.k]),draftall:()=>draft([...new Set(gaps(plan(),planDays(plan())).e.map(D=>D.r.s.k))]),gprint:()=>guidePrint(),
  dstay:()=>{const d=dayNow(),s=d.r.s;openStay(null,{start:iso(d.d),end:iso(d.kind==='stop'?d.r.b+(d.next?1:0):d.d+1),park:PARKS[s.id]?s.id:'',trip:cur})},
  dlog:()=>{const d=dayNow(),I=dayItems(d).filter(x=>!bed(x)),b=bedOf(d),pl=[...I,...(b&&!b.home&&!b.stay?[b]:[])].map(x=>({n:x.n,c:x.c,lat:x.lat??null,lon:x.lon??null}));for(const x of I)if(x.c==='hike'&&!treks().some(h=>h.date===iso(d.d)&&flat(h.n)===flat(x.n))){const id='h'+uid()+uid();hubSet('hikes',id,{id,n:x.n,park:PARKS[d.r.s.id]?d.r.s.id:'',date:iso(d.d),trip:cur,mi:x.mi||0,url:x.url||'',note:x.note||'',by:who()})}
    const has=entries().find(e=>e.date===iso(d.d)&&ofTrip(e,cur));if(has){openEntry(has);return}openEntry(null,{trip:cur,date:iso(d.d),title:dayName(d),text:dnote(d).n||'',parks:PARKS[d.r.s.id]&&d.kind==='stop'?[d.r.s.id]:[],places:pl})}};

