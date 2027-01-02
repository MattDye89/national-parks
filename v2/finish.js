// Finish the map: every park you have left, sorted into the fewest sensible trips, each in the month that suits it.
// It starts from the loneliest park, grows a trip around it with the wizard's own rules, and repeats until nothing is left. All on this device.
const FNK='tv2fin',FN={days:10,scope:'low',go:'any',when:'best',L:null,sig:'',busy:0,run:0,...(()=>{try{const v=JSON.parse(lsG('tv2fin')||'{}');return {days:[5,10,16,30].includes(v.days)?v.days:10,scope:v.scope==='all'?'all':'low',go:['any','drive','fly'].includes(v.go)?v.go:'any',when:v.when==='year'?'year':'best',L:Array.isArray(v.L)?v.L:null,sig:String(v.sig||'')}}catch{return {}}})()};
const finKeep=()=>gset(FNK,JSON.stringify({days:FN.days,scope:FN.scope,go:FN.go,when:FN.when,L:FN.L,sig:FN.sig}));
const finSoon=()=>new Set(plans().filter(p=>p.status==='next').flatMap(planParks));
const finLeft=()=>{const s=finSoon(),far=new Set((WZR.ak[1]+' '+WZR.is[1]).split(' '));return ids.filter(k=>!isSeen(k)&&!s.has(k)&&(FN.scope==='all'||!far.has(k)))};
const finSig=()=>[finLeft().join(),FN.days,FN.go,FN.when,today().slice(0,7),plans().filter(p=>p.status==='next').map(p=>planSpan(p).join('-')).join()].join('|');
const regOf=k=>Object.values(WZR).find(r=>r[1].split(' ').includes(k))?.[0]||'';
// Adds whichever park costs the fewest extra days, then the fewest hours, until the days run out
function finGrow(seed,pool,fly,m){
  const D={},st=wzStart5(m),fit=ks=>{const t=wzTrip(ks,D,fly,st),c=calc(t);return {t,c,ks}};for(const k of pool)D[k]=wzLen(k,1);D[seed]=wzLen(seed,1);let f=fit([seed]);while(f.c.days>FN.days&&D[seed]>1){D[seed]--;f=fit([seed])}
  for(let go=f.c.days<=FN.days;go;){go=false;let b=null;const C=pool.filter(k=>!f.ks.includes(k)&&farAt(PARKS[k])===farAt(PARKS[seed])&&+PARKS[k].s[m]>=(FN.when==='year'?1:2)).sort((x,y)=>Math.min(...f.ks.map(j=>crow(PARKS[j],PARKS[x])))-Math.min(...f.ks.map(j=>crow(PARKS[j],PARKS[y])))).slice(0,9);
    for(const k of C){const keep=D[k];for(const d of [...new Set([D[k],REC[k]?.lo||1])]){D[k]=d;const g=fit([...f.ks,k]);if(g.c.days>FN.days||g.t.stops.slice(1).some(s=>s.fly)||g.c.rows.slice(1).some(r=>!r.l.air&&r.l.hr>11))continue;const v=(g.c.days-f.c.days)*9+(g.c.hr-f.c.hr);if(!b||v<b.v)b={g,v,k,d};break}D[k]=keep}
    if(b){D[b.k]=b.d;f=fit([...f.ks,b.k]);go=true}}
  return {ks:f.ks,t:f.t,c:f.c,fly,over:f.c.days>FN.days};
}
const wzStart5=m=>{const n=tday()+21;let y=+iso(n).slice(0,4);for(;;y++){let d=Date.UTC(y,m,5)/DAY;while(wd(d)!==6)d++;if(d>=n)return iso(d)}};
async function finMake(){
  const run=++FN.run,sig=finSig();FN.busy=1;finDraw();await new Promise(r=>setTimeout(r,40));let left=finLeft();const out=[];
  const lone=k=>left.reduce((n,j)=>j===k?n:n+Math.exp(-crow(PARKS[k],PARKS[j])/260),0);
  while(left.length){
    const seed=left.reduce((b,k)=>{const v=lone(k);return !b||v<b.v?{k,v}:b},null).k,m=wzBest([seed]),near=left.filter(k=>crow(PARKS[k],PARKS[seed])<1000);let b=null;
    for(const fly of FN.go==='any'?[false,true]:[FN.go==='fly']){const x=finGrow(seed,near,fly,m);if(x&&(!b||x.over<b.over||x.over===b.over&&(x.ks.length>b.ks.length||x.ks.length===b.ks.length&&x.c.hr<b.c.hr)))b=x}
    if(!b){left=left.filter(k=>k!==seed);continue}const t=cl(b.t);out.push({ks:b.ks.filter(k=>left.includes(k)),t,days:b.c.days,mi:Math.round(b.c.mi),fly:b.fly?1:0});left=left.filter(k=>!b.ks.includes(k));
    await new Promise(r=>setTimeout(r));if(run!==FN.run)return;
  }
  finDates(out);finNames(out);if(run!==FN.run)return;FN.L=out.sort((a,b)=>a.at-b.at);FN.sig=sig;FN.busy=0;finKeep();finDraw();if(view==='home')render();
}
// Trips with the shortest season choose their month first. No two share a month, and none land on a trip you've already committed to.
function finDates(L){
  const B=plans().filter(p=>p.status==='next').map(planSpan),n0=tday()+21,[y,m0]=iso(n0).split('-').map(Number),M=Array.from({length:60},(_,i)=>({y:y+Math.floor((m0-1+i)/12),m:(m0-1+i)%12})),used=new Set();
  const sc=(x,m)=>x.ks.reduce((n,k)=>n+ +PARKS[k].s[m],0)/x.ks.length,G=x=>Array.from({length:12},(_,m)=>sc(x,m));
  const sat=(q,x)=>{let d=Math.max(n0,Date.UTC(q.y,q.m,3)/DAY);while(wd(d)!==6)d++;for(;new Date(d*DAY).getUTCMonth()===q.m;d+=7)if(!B.some(([a,b])=>d<=b&&d+x.days>=a))return d;return 0};
  if(FN.when==='year'&&L.length){finYear(L,M.slice(0,12),sat,sc);return}
  for(const x of [...L].sort((a,b)=>G(a).filter(v=>v>=Math.max(...G(a))-.2).length-G(b).filter(v=>v>=Math.max(...G(b))-.2).length)){
    const g=G(x),top=Math.max(...g);for(const [ease,lim] of [[.2,12],[.55,15],[.2,24],[1,24],[3,60]]){const i=M.findIndex((q,i)=>i<lim&&!used.has(i)&&g[q.m]>=top-ease&&sat(q,x));if(i>=0){used.add(i);x.at=sat(M[i],x);break}}
    x.at??=n0+700;x.t.start=iso(x.at);x.good=x.ks.filter(k=>PARKS[k].s[new Date(x.at*DAY).getUTCMonth()]==='3').length}
}
// Everything inside the next twelve months: each trip gets the best month still open, then pairs trade places while that helps
function finYear(L,M,sat,sc){
  const per=Math.ceil(L.length/M.length),load=M.map(()=>0),A=new Map(),val=(x,i)=>sat(M[i],x)?sc(x,M[i].m)+(Math.min(...x.ks.map(k=>+PARKS[k].s[M[i].m]))<1?-3:0):-9,span1=x=>Math.max(...M.map((_,i)=>val(x,i)))-M.reduce((n,_,i)=>n+val(x,i),0)/M.length;
  for(const x of [...L].sort((a,b)=>span1(b)-span1(a))){let b=-1;M.forEach((_,i)=>{if(load[i]<per&&(b<0||val(x,i)>val(x,b)))b=i});A.set(x,b);load[b]++}
  for(let go=true,n=0;go&&n<60;n++){go=false;for(const x of L){M.forEach((_,i)=>{if(load[i]<per&&val(x,i)>val(x,A.get(x))+.01){load[A.get(x)]--;A.set(x,i);load[i]++;go=true}});for(const y of L){const i=A.get(x),j=A.get(y);if(i!==j&&val(x,j)+val(y,i)>val(x,i)+val(y,j)+.01){A.set(x,j);A.set(y,i);go=true}}}}
  const ends=[];for(const x of [...L].sort((a,b)=>A.get(a)-A.get(b))){let d=sat(M[A.get(x)],x)||tday()+30;while(ends.length&&d<=ends.at(-1)+3)d+=7;ends.push(d+x.days);x.at=d;x.t.start=iso(d);x.good=x.ks.filter(k=>PARKS[k].s[new Date(d*DAY).getUTCMonth()]==='3').length}
}
function finNames(L){const used=new Set();for(const x of L){const r={};x.ks.forEach(k=>{const g=regOf(k);r[g]=(r[g]||0)+1});const g=Object.entries(r).sort((a,b)=>b[1]-a[1])[0]?.[0];let n=x.ks.length<3?listAnd(x.ks.map(k=>PARKS[k].n)):g;if(used.has(n))n=listAnd(x.ks.slice(0,2).map(k=>PARKS[k].n));used.add(n);x.n=n}}
const finBad=x=>{const m=new Date(x.at*DAY).getUTCMonth();return listAnd(x.ks.filter(k=>+PARKS[k].s[m]<2).map(k=>PARKS[k].n))};
const finTix=x=>x.ks.flatMap(k=>(INFO[k]?.p||[]).filter(p=>p.need).map(p=>p.n)).slice(0,3);
const finCard=(x,i)=>`<article class="fc1${M2.trip===i?' on':''}"><button type="button" class="fch" data-fin="${i}" aria-pressed="${M2.trip===i}"><span class="fcm"><b>${F(x.at,{month:'short'})}</b><small>${iso(x.at).slice(0,4)}</small></span><span><b>${E(x.n)}</b><small>${pl(x.ks.length,'new park')}, ${pl(x.days,'day')}${x.fly?', fly and rent a car':`, ${N(x.mi)} miles`}</small></span></button><div class="fcp">${x.ks.map(k=>`<button type="button" data-atk="park:${k}" title="${E(PARKS[k].n)}" aria-label="${E(PARKS[k].n)}">${ART(k)}</button>`).join('')}</div>${M2.trip===i?`<div class="fcd">${listAnd(x.ks.map(k=>PARKS[k].n))===x.n?'':`<p>${E(listAnd(x.ks.map(k=>PARKS[k].n)))}.</p>`}<p class="m">${x.good===x.ks.length?'Prime season at every stop.':x.good&&!finBad(x)?`Prime season at ${x.good} of ${x.ks.length}.`:finBad(x)?`Not the season for ${E(finBad(x))}. Check what's open before you book.`:'Shoulder season, so fewer people and cooler weather.'}${finTix(x).length?` Book ahead: ${E(listAnd(finTix(x)))}.`:''}</p><button class="b go" type="button" data-finp="${i}">Plan this trip</button></div>`:''}</article>`;
function finHtml(){
  const left=finLeft(),seen=ids.filter(isSeen).length,soon=[...finSoon()].filter(k=>!isSeen(k)).length,L=FN.L,stale=FN.sig!==finSig();if(stale&&!FN.busy)setTimeout(()=>{if(!FN.busy&&finSig()!==FN.sig)finMake()},30);
  const seg=(k,A)=>`<div class="seg" role="group">${A.map(([v,t])=>`<button type="button" data-fn="${k}:${v}"${String(FN[k])===String(v)?' aria-current="true"':''}>${t}</button>`).join('')}</div>`,last=L?.at(-1);
  return `<div class="fin"><div class="fnh">${ring(seen)}<div><h2>${left.length?`${pl(left.length,'park')} to go`:'You did it'}</h2><p>${!left.length?soon?`The last ${soon} ${soon===1?'is':'are'} already on your calendar.`:'Every one of them.':FN.busy||stale||!L?'Working out the best trips':`<b>${pl(L.length,'trip')}</b> would finish ${FN.scope==='all'?'all 64':'the lower 48'}, by <b>${F(last.at+last.days,{month:'long',year:'numeric'})}</b>.${soon?` ${pl(soon,'more')} ${soon===1?'is':'are'} already on your calendar.`.replace('1 more','One more').replace(/mores/,'more'):''}`}</p></div></div>
  <details class="fno"><summary>${FN.days} days a trip, ${FN.scope==='all'?'all 64 parks':'lower 48'}, ${FN.go==='any'?'drive or fly':FN.go==='fly'?'flying':'driving'}, ${FN.when==='year'?'within a year':'best seasons'}</summary><p>Days per trip</p>${seg('days',[[5,'5'],[10,'10'],[16,'16'],[30,'30']])}<p>Finish</p>${seg('when',[['best','In the best seasons'],['year','Within a year']])}<p>Parks</p>${seg('scope',[['low','Lower 48'],['all','All 64']])}<p>Getting there</p>${seg('go',[['any','Either'],['drive','Drive'],['fly','Fly']])}</details>
  ${L&&!stale&&!FN.busy?`<div class="fnl">${L.map((x,i)=>finCard(x,i)).join('')}</div><p class="m">${FN.when==='year'?'Everything inside twelve months, each trip in the best month that was open.':'One trip a month, each where its season is best.'} Say yes to a trip, or finish one, and the rest rearrange themselves.</p>`:left.length?'<div class="fnw" role="status"><i></i><i></i><i></i></div>':''}</div>`;
}
const ring=n=>{const R=26,len=2*Math.PI*R;return `<svg class="ring2" viewBox="0 0 64 64" role="img" aria-label="${n} of 64 parks"><circle cx="32" cy="32" r="${R}" fill="none" stroke="var(--soft)" stroke-width="7"/><circle cx="32" cy="32" r="${R}" fill="none" stroke="var(--green)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${n?Math.max(1,len*n/64):0} ${len}" transform="rotate(-90 32 32)"/><text x="32" y="38" text-anchor="middle">${n}</text></svg>`};
function finDraw(){if(view==='atlas'&&M2.tab==='fin'&&!M2.sel)atPanel();else if(view==='home'){const e=$('finh');if(e)e.outerHTML=finHome()}}
// The next step on Home
function finHome(){
  const left=finLeft(),seen=ids.filter(isSeen).length,ok=FN.L&&FN.sig===finSig(),x=ok&&FN.L[0];if(!ok&&!FN.busy&&left.length)setTimeout(()=>{if(!FN.busy&&finSig()!==FN.sig)finMake()},900);if(!left.length&&!seen)return '';
  return `<section class="hp finh" id="finh"><a href="#atlas" class="fnh">${ring(seen)}<div><h3>${seen} of 64 parks</h3><p>${ok?`${pl(FN.L.length,'more trip').replace('more trips','more trips')} would finish ${FN.scope==='all'?'them all':'the lower 48'}`:left.length?pl(left.length,'park')+' to go':'All of them'}</p></div></a>${x?`<button type="button" class="fnx" data-fing="0"><span class="fcp">${x.ks.slice(0,5).map(k=>ART(k)).join('')}</span><span><small>Next best trip, ${F(x.at,{month:'long'})}</small><b>${E(x.n)}</b><small>${pl(x.ks.length,'new park')} in ${pl(x.days,'day')}</small></span>${NI(NIC.go)}</button>`:''}</section>`;
}
function finPlan(i){
  const x=FN.L?.[i];if(!x)return;const n=blank(),t=cl(x.t),used=new Set(plans().map(p=>p.name));let nm=str(x.n,50),k=2;while(used.has(nm))nm=str(x.n,46)+' '+k++;t.start=iso(x.at);n.name=nm;n.trips=[t];n.at=Date.now();addPlan(n);const id=cur;draft(plan().trips[0].stops.map(s=>s.k));openTrip(id);toast(`${nm} is ready. Change anything you like.`);
}
function finClick(D){
  if(D.fn){const [k,v]=D.fn.split(':');FN[k]=k==='days'?+v:v;M2.trip=-1;finKeep();finMake();return true}
  if(D.fin!==undefined){const i=+D.fin;atTrip(M2.trip===i?-1:i);return true}if(D.finp!==undefined){finPlan(+D.finp);return true}if(D.fing!==undefined){M2.tab='fin';M2.sel='';go('atlas');setTimeout(()=>atTrip(+D.fing),60);return true}return false;
}
