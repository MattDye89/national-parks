// The day-by-day planner and the trip guide it makes.
// Everything planned for a day lives with its stop, in s.x, so moving a stop or changing its dates carries the plans along.
//   w   which day: 0 is the day you arrive, -1 the drive day before it. Not set means saved but not on a day yet.
//   rt  1 on the way there, 2 on the drive home after the last stop
//   o   order in the day   at  fixed start time   hr  hours there   mi  hike miles   note, cost, url
const DUR={hike:2,hist:1.5,state:1.5,beach:1.5,town:1.5,food:1,shop:.5,poi:1,camp:0,hotel:0},bed=x=>x.c==='camp'||x.c==='hotel',lasts=x=>x.hr??(x.c==='hike'&&x.mi?Math.max(.5,q4(x.mi/2+.25)):DUR[x.c]??1);
let dk='',dopen='',gleg='';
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
// Where you sleep after a day: a place put on that day, then one saved for the whole stop, then a reservation
function bedOf(D,p=plan()){
  if(D.last||D.kind==='home'&&!D.next)return {home:true};if(D.kind==='home'&&D.w===D.c.ret)return {home:true};
  const own=dayItems(D).filter(bed).at(-1);if(own)return own;
  if(D.kind==='stop'){const L=Object.entries(D.r.s.x||{}).map(([i,x])=>({i,...x})).filter(bed),e=L.filter(x=>x.w!==undefined&&!x.rt&&x.w>=0&&x.w<D.w).sort((a,b)=>b.w-a.w)[0]||L.find(x=>x.w===undefined);if(e)return e}
  const s=Object.values(HUB.stays).find(s=>(s.kind==='Lodging'||s.kind==='Campsite')&&(!s.trip||s.trip===p.id)&&toD(s.start)<=D.d&&(s.end&&s.end!==s.start?D.d<toD(s.end):D.d===toD(s.start)));return s?{stay:s.id,n:s.name,c:s.kind==='Campsite'?'camp':'hotel',conf:s.conf,url:s.url,lat:null}:null;
}
const between=(a,b,f)=>({lat:a.lat+(b.lat-a.lat)*f,lon:a.lon+(b.lon-a.lon)*f}),lastPt=D=>(D.c.rows[D.r.i-1]?.s)||startPt(D.t);
// The place a day ends: your bed, the last pinned stop on a drive day, or the park
function dayEnd(D){const b=bedOf(D);if(b?.lat!=null)return {...b,n:b.n};if(D.kind==='stop')return {n:D.r.s.n,lat:D.r.s.lat,lon:D.r.s.lon};const L=dayItems(D).filter(x=>x.lat!=null);if(L.length)return L.at(-1);
  const A=D.kind==='home'?D.r.s:lastPt(D),B=D.kind==='home'?endPt(D.t):D.r.s,n=D.kind==='home'?D.c.ret:D.r.t+1,k=D.kind==='home'?D.w:D.r.t+D.w+1;return {n:'On the road',...between(A,B,k/n),mid:true}}
const dayFrom=D=>{if(D.prev&&D.prev.ti===D.ti)return dayEnd(D.prev);const s=startPt(D.t);return {n:s.n,lat:s.lat,lon:s.lon}};
const ltime=(a,b,D,road)=>{if(!a||!b||a.lat==null||b.lat==null)return .15;const m=crow(a,b);if(road){const A=D.kind==='home'?D.r.s:lastPt(D),B=D.kind==='home'?endPt(D.t):D.r.s,L=D.kind==='home'?D.c.back:D.r.l;return m/Math.max(1,crow(A,B))*L.hr*(1+SET.brk/120)}return m<.1?0:m*1.25/(m<25?32:50)+.05};
// Works out when each thing happens. Drives between places are estimated, and a fixed time is kept even if it means waiting.
function daySched(D){
  const I=dayItems(D).filter(x=>!bed(x)),B=bedOf(D),out=[];let t=D.start??dnote(D).s??SET.go,at=dayFrom(D),mi=0;const road=D.kind!=='stop',go=(to,rd)=>{const h=ltime(at,to,D,rd);if(at?.lat!=null&&to?.lat!=null){mi+=crow(at,to)*1.22;at=to}return h};
  const drive0=D.kind==='stop'&&D.w===0&&D.r.i+(D.prev?1:0)>=0,air=drive0&&D.r.l.air&&!D.r.t?D.r.l.air:0;if(air){t+=air}
  const put=(x,rd)=>{const h=go(x,rd);let a=t+h,late=0,wait=0;if(x.at){const f=+x.at.slice(0,2)+x.at.slice(3)/60;if(f>=a)wait=f-a;else late=a-f;a=Math.max(a,f)}const e=a+lasts(x);out.push({x,a,e,h,wait,late});t=e};
  const pre=I.filter(x=>lane(x)===0),mid=I.filter(x=>lane(x)===1),post=I.filter(x=>lane(x)===2);
  for(const x of pre)put(x,true);
  if(drive0){const h=go({lat:D.r.s.lat,lon:D.r.s.lon},true);t+=h;out.push({arrive:true,a:t,h,air})}
  for(const x of mid)put(x,false);for(const x of post)put(x,true);
  if(D.last&&D.r.s){const h=ltime(at,endPt(D.t),{...D,kind:'home'},true),z=endPt(D.t);mi+=crow(at,z)*1.22;t+=h+(D.c.fly?D.c.back.air:0);out.push({home:true,a:t,h,n:z.n,air:D.c.fly?D.c.back.air:0})}
  else if(D.kind!=='stop'){const z=dayEnd(D),h=go(z,true);t+=h;out.push({halt:true,a:t,h,n:B?.home?endPt(D.t).n:B?.n||(z.mid?'':z.n)})}
  else if(B?.lat!=null){const h=go(B,false);t+=h;out.push({halt:true,a:t,h,n:B.n})}
  return {L:out,end:t,mi,n:I.length};
}
const dkey=D=>D.kind==='home'?'h'+D.w:String(D.w),dnote=D=>D.r.s.dn?.[dkey(D)]||{};
const dayName=D=>dnote(D).t||(D.kind==='drive'?`Driving to ${D.r.s.n}`:D.kind==='home'?`Heading home`:D.r.s.d>1?`${D.r.s.n}, day ${D.w+1} of ${D.r.s.d}`:D.r.s.n);

/* ---------- daylight, for the parks ---------- */
const TZP=Object.fromEntries(Object.entries({'America/New_York':'acad shen neri grsm cong ever bisc drto cuva isro','America/Chicago':'maca indu jeff hosp voya bibe','America/Denver':'badl wica thro gumo cave whsa grsa romo blca meve arch cany care brca zion glac yell grte','America/Phoenix':'grca pefo sagu chir','America/Los_Angeles':'grba yose sequ kica deva jotr chis pinn redw lavo crla noca olym mora'}).flatMap(([z,s])=>s.split(' ').map(k=>[k,z])));
function daylight(k,d){const z=TZP[k],p=PARKS[k];if(!z)return null;const n=d-toD(iso(d).slice(0,4)+'-01-01')+1,g=2*Math.PI/365*(n-1+.5),eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g)),dc=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g),ha=Math.acos(Math.cos(rad(90.833))/(Math.cos(rad(p.lat))*Math.cos(dc))-Math.tan(rad(p.lat))*Math.tan(dc))*180/Math.PI;
  const at=m=>{const q=new Date(d*DAY+m*6e4),s=q.toLocaleTimeString('en-US',{timeZone:z,hour:'numeric',minute:'2-digit'}),[h,mm]=q.toLocaleTimeString('en-GB',{timeZone:z,hour:'2-digit',minute:'2-digit'}).split(':');return {s:s.replace(' AM',' a.m.').replace(' PM',' p.m.'),h:+h+mm/60}};return {up:at(720-4*(p.lon+ha)-eq),down:at(720-4*(p.lon-ha)-eq)}}

/* ---------- maps ---------- */
function planMap(D){
  const I=dayItems(D).filter(x=>!bed(x)&&x.lat!=null),B=bedOf(D),f=dayFrom(D),s=D.r.s,far=(a,b)=>crow(a,b)>.3;let n=0;const S=I.map(x=>({n:x.n,c:x.c,lat:x.lat,lon:x.lon,no:++n,la:lane(x)})),P0=[];
  const here={n:s.n,c:s.c||'poi',lat:s.lat,lon:s.lon,pk:true,no:'★'},pk=[];let line=[f,...S.filter(x=>!x.la)];
  if(D.kind==='stop'){if(D.w===0||!S.length){pk.push(here);if(D.w===0||!S.length)line.push(here)}line.push(...S.filter(x=>x.la===1))}else line.push(...S.filter(x=>x.la===1));line.push(...S.filter(x=>x.la===2));
  const z=D.last?endPt(D.t):D.kind!=='stop'?dayEnd(D):B?.lat!=null?{...B}:null;if(z&&far(line.at(-1),z)){line.push(z);if(!z.mid)S.push({n:z.n,c:KIND[z.c]?z.c:'town',lat:z.lat,lon:z.lon,no:D.last||B?.home?'H':'Z'})}
  const L=line.filter((p,i)=>!i||crow(line[i-1],p)>.05),fly=L.length>1&&D.r.l.air&&D.w===0&&D.r.i===0;
  const runs=L.length>1?cut(L.map(p=>({lat:p.lat,lon:p.lon}))):[];return {S,pk,start:!far(f,L[1]||f)||f.mid?null:f,runs,way:L.slice(1).filter(p=>!p.mid)};
}

/* ---------- changing a day ---------- */
const putX=(k,i,v)=>commit(()=>{const s=find(k).s;if(v)s.x={...s.x,[i]:{...s.x?.[i],...v}};else{const x={...s.x};delete x[i];Object.keys(x).length?s.x=x:delete s.x}});
const newId=()=>'u'+Date.now()+String(Math.floor(Math.random()*90)+10);
const place4=D=>D.kind==='home'?{w:D.w,rt:2}:D.kind==='drive'?{w:D.w,rt:1}:{w:D.w},nextO=D=>Math.max(0,...dayItems(D).map(x=>x.o??0))+1;
const dayNow=()=>planDays(plan()).find(D=>D.id===dk);
// Finds pins for things added by name, a few at a time, then saves them together
async function pinAll(pid,k,L){const s0=P[pid]&&find(k)?.s;if(!s0)return;const got={};for(const [i,n] of L){const h=await lookUp(n,{lat:s0.lat,lon:s0.lon});if(h&&crow(h,s0)<90)got[i]=h}
  if(cur!==pid||!Object.keys(got).length)return;commit(()=>{const s=find(k)?.s;if(s)for(const i in got)if(s.x?.[i]&&s.x[i].lat==null)s.x[i]={...s.x[i],lat:+got[i].lat.toFixed(5),lon:+got[i].lon.toFixed(5)}})}
function addDay(D,n,x={}){n=str(n,80).trim();if(!n)return;const i=newId(),o=nextO(D);putX(D.r.s.k,i,{n,c:'poi',lat:null,lon:null,...x,...place4(D),o,...(x.rt!==undefined?{rt:x.rt}:{})});if(x.lat==null)pinAll(cur,D.r.s.k,[[i,n]])}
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
  const p=plan(),A=planDays(p);if(!A.length){$('v-days').innerHTML='<div class="empty"><h3>Start with the route</h3><p>Add the parks you want to see, then plan each day here.</p><p style="margin-top:12px"><a class="b go" href="#plan">Go to the route</a></p></div>';return}
  let D=A.find(x=>x.id===dk);if(!D){D=A.find(x=>x.d===tday())||A.find(x=>x.kind==='stop')||A[0];dk=D.id}
  const G=gaps(p,A),many=p.trips.filter(t=>t.stops.length).length>1,wasY=$('dlist')?.scrollTop||0,wasX=$('dlist')?.scrollLeft||0;let g='',grp='';
  for(const x of A){const h=x.kind==='home'?'Home':x.r.s.n,k=x.r.s.k+(x.kind==='home');if(k!==grp){g+=`${grp?'</div>':''}<div class="dg">${many&&(x===A[0]||x.prev.ti!==x.ti)?`<p class="dgl">${E(x.t.name)}</p>`:''}<p class="dgh">${E(h)}</p>`;grp=k}
    const n=dayItems(x).filter(y=>!bed(y)).length,b=bedOf(x,p);g+=`<button class="dd${x.id===dk?' on':''}" data-dk="${x.id}"${x.id===dk?' aria-current="true"':''}><b>${dow(x.d)} ${md(x.d)}</b><span>${x.kind==='stop'?'':x.kind==='home'?'Drive home':'Drive'}${x.kind==='stop'?(n?pl(n,'plan'):'Open'):n?', '+pl(n,'stop'):''}</span>${b?'':'<i title="Nowhere to stay yet" aria-label="Nowhere to stay yet"></i>'}</button>`}
  $('v-days').innerHTML=`<div class="dgap">${G.e.length?`<button class="b sm" data-dk="${(G.e.find(x=>x.d>D.d)||G.e[0]).id}">${pl(G.e.length,'open day')}, go to the next</button><button class="b sm" id="draftall">Draft every open day</button>`:'<span class="tg">Every park day has a plan</span>'}${G.b.length?`<button class="b sm" data-dk="${(G.b.find(x=>x.d>D.d)||G.b[0]).id}">${pl(G.b.length,'night')} with nowhere to stay</button>`:'<span class="tg">Every night has a bed</span>'}${G.it.length?`<a class="b sm" href="#bookings">${pl(G.it.length,'ticket or permit').replace('permits','permits').replace('ticket or permits','tickets or permits')} to book</a>`:''}</div><div class="dbd"><div id="dlist" aria-label="Days">${g}</div></div><div id="dday">${dayEditor(D,p,A)}</div></div>`;
  $('dlist').scrollTop=wasY;$('dlist').scrollLeft=wasX;if(daysView.at!==dk){const b=document.querySelector('.dd.on'),l=$('dlist');l.scrollTop=b.offsetTop-l.clientHeight/2;l.scrollLeft=b.offsetLeft-l.clientWidth/2+b.offsetWidth/2;daysView.at=dk}
  dayMaps({[D.id]:planMap(D)});
}
function schedHtml(D,edit){
  const S=daySched(D),kn=['','1','2'];let n=0;const I=S.L.filter(x=>x.x);
  return S.L.map((z,j)=>{
    if(z.arrive)return `<li class="tr">${z.air?`Fly in, about ${z.air} hrs, then `:''}${z.h>.1?`${dtxt(z.h)} of driving to ${E(D.r.s.n)}. Arrive about ${clock(z.a)}`:`Arrive at ${E(D.r.s.n)} about ${clock(z.a)}`}</li>`;
    if(z.home)return `<li class="tr">${z.air?'Fly home':'Drive home'} to ${E(z.n)}, back about ${clock(z.a%24)}${z.a>=24?' the next day':''}</li>`;
    if(z.halt)return z.n||z.h>.1?`<li class="tr">${z.h>.09?dtxt(z.h)+' of driving':'Short drive'}${z.n?' to '+E(z.n):''}, there about ${clock(z.a%24)}</li>`:'';
    const x=z.x,o=dopen===x.i,p=x.lat!=null?++n:0,i=I.indexOf(z);
    return `${z.h>.17?`<li class="tr">${dtxt(z.h)} of driving</li>`:''}<li class="it${o?' open':''}"><span class="itn" style="background:${KIND[x.c][2]}">${p||'·'}</span><div class="itb"><p class="itt">${x.at?`<b>${clock(z.a)}</b>`:'About '+clock(z.a%24)}${lasts(x)?`, ${dtxt(lasts(x))}`:''}</p><b class="itx">${E(x.n)}</b><p class="m">${[KIND[x.c][1],x.mi?`${x.mi} ${x.mi===1?'mile':'miles'}`:'',x.cost?'$'+N(x.cost):'',x.lat==null&&edit?'no pin yet':''].filter(Boolean).join(', ')}</p>${z.late>.2?`<p class="hot">You'd get here ${dtxt(z.late)} later than your ${clock(+x.at.slice(0,2)+x.at.slice(3)/60)} time.</p>`:z.wait>.75?`<p class="m">About ${dtxt(z.wait)} to spare first.</p>`:''}${x.note&&!o?`<p class="tx">${E(x.note)}</p>`:''}${!edit||!o?(x.url?`<p><a href="${E(x.url)}" target="_blank" rel="noopener noreferrer">${/alltrails/.test(x.url)?'AllTrails':'Website'}</a></p>`:''):''}</div>${edit?`<p class="itc"><button class="b sm" data-ix="${x.i}:u" aria-label="Move ${E(x.n)} earlier"${i?'':' disabled'}>↑</button><button class="b sm" data-ix="${x.i}:d" aria-label="Move ${E(x.n)} later"${i<I.length-1?'':' disabled'}>↓</button><button class="b sm" data-ix="${x.i}:o" aria-expanded="${o}">${o?'Done':'Edit'}</button></p>`:''}${edit&&o?itemForm(D,x):''}</li>`}).join('');
}
function itemForm(D,x){const f=(k,l,h)=>`<label>${l}${h.replace('<input',`<input id="if-${k}" data-if="${k}"`).replace('<select',`<select id="if-${k}" data-if="${k}"`).replace('<textarea',`<textarea id="if-${k}" data-if="${k}"`)}</label>`,A=planDays(plan()).filter(y=>y.r.s.k===D.r.s.k);
  return `<div class="itf">${f('n','Name',`<input maxlength="80" value="${E(x.n)}">`)}${f('c','Kind',`<select>${kindOpts(x.c)}</select>`)}${f('at','Set time',`<input type="time" value="${x.at||''}">`)}${f('hr','Hours there',`<input type="number" min="0" max="24" step="0.25" inputmode="decimal" placeholder="${lasts({...x,hr:undefined})}" value="${x.hr??''}">`)}${x.c==='hike'?f('mi','Miles',`<input type="number" min="0" max="500" step="0.1" inputmode="decimal" value="${x.mi||''}">`):''}${f('cost','Cost, $',`<input type="number" min="0" step="1" inputmode="decimal" value="${x.cost||''}">`)}${f('day','Day',`<select>${A.map(y=>`<option value="${y.id}"${y.id===D.id?' selected':''}>${dow(y.d)} ${md(y.d)}${y.kind==='drive'?', drive':y.kind==='home'?', drive home':''}</option>`).join('')}<option value="">Save for later</option></select>`)}${D.kind==='stop'&&D.w===0&&!D.r.t?f('rt','When',`<select><option value="">After you arrive</option><option value="1"${x.rt===1?' selected':''}>On the way there</option></select>`):D.last?f('rt','When',`<select><option value="">Before you leave</option><option value="2"${x.rt===2?' selected':''}>On the way home</option></select>`):''}<label class="w">Link<input id="if-url" data-if="url" type="url" maxlength="500" placeholder="https://" value="${E(x.url||'')}"></label>${x.c==='hike'?`<p class="m w"><a href="${findAT(x.n,PARKS[D.r.s.id]?D.r.s.id:'')}" target="_blank" rel="noopener">Look up ${E(x.n)} on AllTrails</a>, then paste its link above.</p>`:''}<label class="w">Notes<textarea id="if-note" data-if="note" rows="3" maxlength="1000" placeholder="Parking, tickets, what to bring">${E(x.note||'')}</textarea></label><p class="row w"><button class="b sm" data-ix="${x.i}:p">${x.lat==null?'Find its pin':'Find its pin again'}</button>${x.lat!=null?`<a class="b sm" href="${mapLink(x)}" target="_blank" rel="noopener">Google Maps</a>`:''}<button class="b sm del" data-ix="${x.i}:x">Remove</button></p></div>`}
function dayEditor(D,p,A){
  const s=D.r.s,k=PARKS[s.id]&&D.kind==='stop'?s.id:'',S=daySched(D),B=bedOf(D,p),L=k&&daylight(k,D.d),nt=dnote(D),ideas=k?parkIdeas(s):[],lo=loosePl(s),perm=k?permits(D.r,p).filter(x=>x.ok):[],AL2=k?parkAlerts(k).filter(a=>rank(a.c)<2).slice(0,2):[],over=S.end>Math.max(SET.arr,20)+.4,dark=L&&S.L.some(z=>z.x?.c==='hike'&&z.e>L.down.h);
  return `<div class="dh"><div><p class="ld">Day ${D.n} of ${A.length}, ${E(longDate(D.d))}</p><h2>${E(dayName(D))}</h2>${L?`<p class="m">Sunrise ${L.up.s}, sunset ${L.down.s}</p>`:''}</div><p class="row">${D.prev?`<button class="b sm" data-dk="${D.prev.id}">Previous day</button>`:''}${D.next?`<button class="b sm" data-dk="${D.next.id}">Next day</button>`:''}</p></div>
  ${AL2.length?`<ul class="al">${AL2.map(a=>alertRow(a)).join('')}</ul>`:''}
  ${dayMap({id:D.id},planMap(D))}
  <div class="phead" style="margin-top:14px"><h3>The plan<span id="dmi-${D.id}" class="m"></span></h3><p class="row"><label class="stl">Start<select data-dn="s">${[4,5,6,7,8,9,10,11,12].map(h=>`<option value="${h}"${(nt.s??SET.go)===h?' selected':''}>${clock(h)}</option>`).join('')}</select></label>${S.n>2?`<button class="b sm" id="dtidy">Shortest order</button>`:''}</p></div>
  <ol class="sch">${schedHtml(D,true)}</ol>
  ${S.n?`<p class="${over||dark?'hot':'m'}">${over?`This day runs until about ${clock(S.end%24)}${S.end>=24?' the next day':''}, so move something to another day.`:dark?'A hike runs past sunset. Start earlier, or bring lights.':`The day wraps up about ${clock(S.end)}`}</p>`:`<p class="m">Nothing planned yet.${k?' Pick from the ideas below, or let the planner draft it.':''}</p>`}
  <div class="adds"><h3>Add to this day</h3><div class="spa"><input id="da-n" maxlength="80" autocomplete="off" placeholder="${D.kind==='stop'?'Trail, overlook, ranger talk, dinner':'Lunch in Moab, a museum, a scenic stop'}" aria-label="What to add"><select id="da-c" aria-label="Kind">${kindOpts(D.kind==='stop'?'poi':'food')}</select><button class="b go" id="da-go">Add</button></div>
  <p class="row"><button class="b sm" data-near="here">Search near ${E(D.kind==='stop'?s.n:dayEnd(D).mid?'the halfway point':dayEnd(D).n)}</button>${D.kind!=='stop'||D.w===0||D.last?`<button class="b sm" data-near="way">Search along the drive</button>`:''}${k&&ideas.length?`<button class="b sm" id="draft1">Draft ${s.d>1?'these days':'this day'}</button>`:''}</p>
  ${lo.length?`<p class="m">Saved for ${E(s.n)}</p><p class="row">${lo.map(x=>`<button class="chip pl" data-ix="${x.i}:a"><i style="background:${KIND[x.c][2]}"></i>+ ${E(x.n)}</button>`).join('')}</p>`:''}
  ${ideas.length?`<p class="m">Known for</p><p class="row">${ideas.map((x,i)=>`<button class="chip pl" data-idea="${i}"><i style="background:${KIND[x.c][2]}"></i>+ ${E(x.n)}${x.mi?` <span class="m">${x.mi} mi, ${x.d.toLowerCase()}</span>`:''}</button>`).join('')}</p>`:''}</div>
  <div class="night"><h3>Tonight</h3>${B?B.home?`<p>Home</p>`:`<p><b>${E(B.n)}</b>${B.conf?`, confirmation ${E(B.conf)}`:''}</p><p class="row">${B.stay?`<button class="b sm" data-stay="${B.stay}">Reservation</button>`:`<button class="b sm" data-pbook="${s.k}:${B.i}">Add reservation</button><button class="b sm" data-ix="${B.i}:x">Remove</button>`}<button class="b sm" data-near="bed">Choose another</button></p>`:`<p class="m">Nowhere to stay yet.</p><p class="row"><button class="b sm go" data-near="bed">Find a place to stay</button><button class="b sm" data-near="camp">Find a campground</button><button class="b sm" id="dstay">Add a reservation</button></p>`}</div>
  ${perm.length?`<div class="night"><h3>Tickets and permits</h3>${perm.map(x=>`<p><span class="tg ${x.b.done?'':x.p.need?'w':''}">${x.b.done?'Booked':x.p.need?'Needed':'Optional'}</span> ${E(x.p.n)}, ${E(x.p.cost)} ${x.b.done?'':`<a href="${E(x.p.url)}" target="_blank" rel="noopener">${E(x.p.go)}</a>`}</p>`).join('')}</div>`:''}
  <label class="dnl">Name for this day<input id="dn-t" data-dn="t" maxlength="80" value="${E(nt.t||'')}" placeholder="${E(dayName({...D,r:{...D.r,s:{...s,dn:null}}}))}"></label><label class="dnl">Notes<textarea id="dn-n" data-dn="n" rows="4" maxlength="4000" placeholder="Anything to remember">${E(nt.n||'')}</textarea></label>
  ${D.d<=tday()&&p.status?`<p style="margin-top:12px"><button class="b" id="dlog">Turn this day into a log entry</button></p>`:''}`;
}

/* ---------- step 4: the guide ---------- */
function guideView(){
  const p=plan(),A0=planDays(p),el=$('v-guide');if(!A0.length){el.innerHTML='<div class="empty"><h3>Nothing to show yet</h3><p>Add stops on the route first.</p></div>';return}
  const T=p.trips.map((t,i)=>[t,i]).filter(x=>x[0].stops.length);if(gleg===''||!T.some(x=>x[1]===+gleg))gleg=T.length>1||A0.length>45?String((T.find(x=>calc(x[0]).end>=tday())||T[0])[1]):'all';if(T.length===1)gleg='all';
  const A=gleg==='all'?A0:A0.filter(D=>D.ti===+gleg),ks=[...new Set(A.filter(D=>PARKS[D.r.s.id]).map(D=>D.r.s.id))],all=A.flatMap(D=>dayItems(D).filter(x=>!bed(x)).map(x=>({...x,e:D.id}))),mi=T.filter(x=>gleg==='all'||x[1]===+gleg).reduce((n,x)=>n+calc(x[0]).mi,0),hk=all.filter(x=>x.c==='hike'),ft=Math.round(hk.reduce((n,x)=>n+(x.mi||0),0)*10)/10,cost=all.reduce((n,x)=>n+(x.cost||0),0),sites=SITES.map(c=>[c,uniq(all.filter(x=>x.c===c))]).filter(g=>g[1].length),G=gaps(p,A);
  el.innerHTML=`<div class="phead"><div><h2>${E(gleg==='all'?p.name:p.trips[+gleg].name)}</h2><p>${dates(A[0].d,A.at(-1).d)}, ${pl(A.length,'day')}</p></div><p class="row np">${T.length>1?`<label class="stl">Show<select id="gleg">${T.map(x=>`<option value="${x[1]}"${gleg===String(x[1])?' selected':''}>${E(x[0].name)}</option>`).join('')}</select></label>`:''}<button class="b" id="gprint">Print or save as PDF</button><button class="b" data-ics="1">Add to your calendar</button></p></div>
  <div class="tgoal"><div class="tg2${sites.length?'':' one'}"><div><h3>${pl(ks.length,'national park')}</h3><div class="tpk">${ks.map(k=>`<button data-info="${k}">${ART(k)}<b>${E(PARKS[k].n)}</b><span>${E(PARKS[k].st)}</span></button>`).join('')}</div></div>${sites.length?`<div class="sites"><h4>Everything we'll see</h4>${sites.map(([c,a])=>`<p><b><i style="background:${KIND[c][2]}"></i>${KIND[c][0]}</b><span>${a.map(x=>`<button data-gday="${x.e}">${E(x.n)}</button>`).join(' ')}</span></p>`).join('')}</div>`:''}</div><p class="along tot"><b>About ${N(mi)} miles of driving${ft?`, ${ft} on foot`:''}</b></p>${all.length?`<p class="along">Along the way: ${tally(all).join(', ')}.</p>`:''}${cost?`<p class="along">Planned tickets and extras: $${N(cost)}</p>`:''}</div>
  ${G.e.length||G.b.length||G.it.length?`<p class="goal np">Still to settle: ${[G.e.length&&pl(G.e.length,'open day'),G.b.length&&pl(G.b.length,'night')+' without a bed',G.it.length&&(G.it.length===1?'1 ticket or permit':G.it.length+' tickets or permits')].filter(Boolean).join(', ')}. <a href="#days">Keep planning</a></p>`:''}
  <div class="days">${A.map(D=>{const B=bedOf(D,p),k=PARKS[D.r.s.id]&&D.kind==='stop'?D.r.s.id:'',L=k&&daylight(k,D.d),nt=dnote(D),pm=k&&D.w===0?permits(D.r,p).filter(x=>x.ok&&(x.p.need||x.b.done)):[],any=dayItems(D).some(x=>!bed(x));
    return `<article class="lc" id="gd-${D.id}"><header><div><p class="ld">Day ${D.n}, ${E(longDate(D.d))}<span id="dmi-${D.id}"></span></p><h3>${E(dayName(D))}</h3>${L?`<p class="m">Sunrise ${L.up.s}, sunset ${L.down.s}</p>`:''}</div><button class="b sm np" data-dk="${D.id}">Edit</button></header>${dayMap({id:D.id},planMap(D))}<ol class="sch">${schedHtml(D,false)}</ol>${any||D.kind!=='stop'?'':'<p class="m">Open day</p>'}${nt.n?`<p class="tx">${E(nt.n)}</p>`:''}${D.r.s.note&&D.w===0&&D.kind==='stop'?`<p class="tx">${E(D.r.s.note)}</p>`:''}${pm.length?`<p>${pm.map(x=>`<span class="tg ${x.b.done?'':'w'}">${x.b.done?'Booked':'Book'}</span> ${E(x.p.n)}${x.b.ref?', confirmation '+E(x.b.ref):''}`).join('<br>')}</p>`:''}<p class="tn"><b>Tonight:</b> ${B?B.home?'Home':E(B.n)+(B.conf?`, confirmation ${E(B.conf)}`:''):'Not booked yet'}</p></article>`}).join('')}</div>`;
  dayMaps(Object.fromEntries(A.map(D=>[D.id,planMap(D)])),true);
}
function guidePrint(){document.querySelectorAll('#v-guide .dm').forEach(el=>{if(!el._w){el._plain=true;el._w=el.clientWidth;plainDay(el,dayMap.D[el.dataset.dm])}});setTimeout(()=>print(),60)}

/* ---------- presses and fields ---------- */
const openDay=id=>{dk=id;dopen='';if(view!=='days')go('days');else{render();if(low.matches)$('dday').scrollIntoView({block:'start',behavior:'smooth'})}};
function nearOpen(D,m){pf.day=D.id;pf.way=m==='way';const e=D.kind==='stop'?D.r.s:dayEnd(D);pf.pt=m==='way'?null:{n:e.n||'the halfway point',lat:e.lat,lon:e.lon};pf.kind=m==='bed'?'hotel':m==='camp'?'camp':m==='way'?'poi':'food';pf.bed=m==='bed'||m==='camp';placesOpen(D.r.s.k,true)}
function guideClick(D){
  if(D.dk){openDay(D.dk);return true}if(D.today){cur=nextUp().p.id;openDay(D.today);return true}if(D.gday){$('gd-'+D.gday)?.scrollIntoView({block:'start',behavior:'smooth'});return true}if(D.guide){cur=D.guide;gleg='';go('guide');return true}
  if(D.near){nearOpen(dayNow(),D.near);return true}
  if(D.idea!==undefined){const d=dayNow(),x=parkIdeas(d.r.s)[+D.idea];if(x)addDay(d,x.n,{c:x.c,...(x.mi?{mi:x.mi}:{})});return true}
  if(D.ix){const [i,a]=D.ix.split(':'),d=dayNow(),k=d.r.s.k,x=d.r.s.x?.[i];if(!x)return true;
    if(a==='o'){dopen=dopen===i?'':i;render()}else if(a==='x'){putX(k,i,null);dopen='';toast(x.n+' removed.',true)}else if(a==='a')putX(k,i,{...place4(d),o:nextO(d)});
    else if(a==='p'){toast('Looking for '+x.n);lookUp(x.n,{lat:d.r.s.lat,lon:d.r.s.lon}).then(h=>{if(!h){toast('No match. Try its full name.');return}putX(k,i,{lat:+h.lat.toFixed(5),lon:+h.lon.toFixed(5)});toast('Pinned.')})}
    else{const L=dayItems(d).filter(y=>!bed(y)),j=L.findIndex(y=>y.i===i),z=L[j+(a==='u'?-1:1)];if(z)commit(()=>{const s=find(k).s;L.forEach((y,n)=>s.x[y.i]={...s.x[y.i],o:n+1});const m=s.x[i],q=s.x[z.i],o=m.o;m.o=q.o;q.o=o;const l=lane(z);if(lane(x)!==l){if(l===1&&m.w>=0)delete m.rt;else if(l!==1)m.rt=l===0?1:2}});document.querySelector(`[data-ix="${i}:${a}"]`)?.focus({preventScroll:true})}
    return true}
  return false;
}
function guideChange(x){
  const D=x.dataset,v=x.value;if(x.id==='gleg'){gleg=v;render();return true}
  if(D.dn){const d=dayNow(),k=dkey(d),V=D.dn==='s'?+v:v.trim();commit(()=>{const s=find(d.r.s.k).s,n={...s.dn?.[k]};if(D.dn==='s'&&V===SET.go||V==='')delete n[D.dn];else n[D.dn]=V;s.dn={...s.dn};Object.keys(n).length?s.dn[k]=n:delete s.dn[k];if(!Object.keys(s.dn).length)delete s.dn});return true}
  if(D.if){const d=dayNow(),k=d.r.s.k,f=D.if,X=d.r.s.x?.[dopen];if(!X)return true;const set=o=>commit(()=>{const s=find(k).s,n={...s.x[dopen],...o};for(const q in n)if(n[q]===undefined)delete n[q];s.x={...s.x,[dopen]:n}});
    if(f==='n'){if(v.trim())set({n:v.trim()})}else if(f==='url'){const u=v.trim();if(u&&!web(u)){toast('The link should start with https://');return true}set({url:u.split('?utm_')[0]||undefined})}else if(f==='rt')set({rt:v?+v:undefined});
    else if(f==='day'){if(!v){set({w:undefined,rt:undefined,o:undefined});dopen='';render();return true}const t=planDays(plan()).find(y=>y.id===v);set({rt:undefined,...place4(t),o:nextO(t)});dk=v;render()}
    else if(f==='c')set({c:v});else if(f==='at'||f==='note')set({[f]:v.trim()||undefined});else set({[f]:v===''?undefined:Math.max(0,+v||0)});return true}
  return x.id==='da-n'||x.id==='da-c';
}
const dayAdd=()=>{const d=dayNow(),n=$('da-n').value.trim();if(!n){$('da-n').focus();return}const c=$('da-c').value;$('da-n').value='';addDay(d,n,{c,...(d.kind==='stop'&&d.w>0||d.kind!=='stop'?{}:{})});$('da-n').focus()};
const GACT={'da-go':()=>dayAdd(),dtidy:()=>tidyDay(dayNow()),draft1:()=>draft([dayNow().r.s.k]),draftall:()=>draft([...new Set(gaps(plan(),planDays(plan())).e.map(D=>D.r.s.k))]),gprint:()=>guidePrint(),
  dstay:()=>{const d=dayNow(),s=d.r.s;openStay(null,{start:iso(d.d),end:iso(d.kind==='stop'?d.r.b+(d.next?1:0):d.d+1),park:PARKS[s.id]?s.id:'',trip:cur})},
  dlog:()=>{const d=dayNow(),I=dayItems(d).filter(x=>!bed(x)),b=bedOf(d),pl=[...I,...(b&&!b.home&&!b.stay?[b]:[])].map(x=>({n:x.n,c:x.c,lat:x.lat??null,lon:x.lon??null}));for(const x of I)if(x.c==='hike'&&!treks().some(h=>h.date===iso(d.d)&&flat(h.n)===flat(x.n))){const id='h'+uid()+uid();hubSet('hikes',id,{id,n:x.n,park:PARKS[d.r.s.id]?d.r.s.id:'',date:iso(d.d),trip:cur,mi:x.mi||0,url:x.url||'',note:x.note||'',by:who()})}
    const has=entries().find(e=>e.date===iso(d.d)&&ofTrip(e,cur));if(has){openEntry(has);return}openEntry(null,{trip:cur,date:iso(d.d),title:dayName(d),text:dnote(d).n||'',parks:PARKS[d.r.s.id]&&d.kind==='stop'?[d.r.s.id]:[],places:pl})}};
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='da-n'){e.preventDefault();dayAdd()}});
