// The planner's list: parks, towns and anything else, in the order you'll reach them.
// Places you stay are stops. Places you only pass through are kept with the next stop, or with the last one when they're on the way home, so each one also shows on its day.
let insAt=null;   // where the add box is open. null keeps it at the end of the list
const hasPin=x=>x.lat!=null&&x.lon!=null;
// The whole list in order: {s} is a stop, {v} is somewhere you pass through
const seqOf=t=>[...t.stops.flatMap(s=>[...vias(s,false).map(v=>({v,own:s.k})),{s}]),...(t.stops.length?vias(t.stops.at(-1),true).map(v=>({v,own:'home'})):[])];
const rowKey=a=>a.s?a.s.k:a.v.i;
const nights=o=>!!PARKS[o.id]||/^(town|hotel|camp)$/.test(o.c||'');
// Writes the list back. Each place you pass through goes to the day the drive reaches it.
function putSeq(t,arr){
  arr=[...arr];if(arr.length&&!arr.some(a=>a.s)){const j=arr.findLastIndex(a=>hasPin(a.v));if(j<0)arr=[];else arr[j]={s:stopFrom(arr[j].v)}}
  const old=Object.fromEntries(t.stops.map(s=>[s.k,vias(s,false).map(v=>v.i).join()])),S=arr.filter(a=>a.s).map(a=>a.s);
  for(const s of new Set([...t.stops,...S])){if(!s.x)continue;const x={...s.x};for(const h of [false,true])for(const v of vias(s,h))delete x[v.i];Object.keys(x).length?s.x=x:delete s.x}
  setStops(t,S);const G=[];let g=[];for(const a of arr){if(a.v)g.push(a);else{G.push([a.s,g,false]);g=[]}}if(S.length&&g.length)G.push([S.at(-1),g,true]);
  const put=(s,L,home)=>{const x={...s.x};L.forEach((a,n)=>{const {i,...v}=a.v;let id=i;if(a.w===undefined)while(x[id])id=newId();a.v={...v,i:id};x[id]={...v,rt:home?2:1,w:a.w??(home?1:0),o:n+1}});s.x=x};
  for(const [s,L,home] of G){if(!home&&s.k in old&&old[s.k]!==L.map(a=>a.v.i).join()){delete s.mi;delete s.hr}if(L.length)put(s,L,home)}
  const c=calc(t);
  for(const [s,L,home] of G){if(!L.length)continue;const r=c.rows.find(r=>r.s===s),l=home?c.back:r.l,n=home?c.ret:r.t+1,P=l.parts||[],all=P.reduce((q,p)=>q+p.hr,0)||1;let h=0,k=0,lo=0;
    for(const a of L){if(hasPin(a.v)&&P[k])h+=P[k++].hr;let d=Math.min(n-1,Math.floor(h/all*n));const kept=a.own===(home?'home':s.k)&&Number.isInteger(a.v.w)?(home?a.v.w-1:a.v.w+r.t):null;if(kept!==null&&kept>=lo&&kept<n)d=kept;d=Math.max(0,lo,d);lo=d;a.w=home?d+1:d-r.t}put(s,L,home)}
}
const stopFrom=o=>{const {k,id,...r}=mk({id:PARKS[o.id]?o.id:'',n:str(o.n,60),lat:o.lat,lon:o.lon}),s={k,id,...r};if(PARKS[o.id])return s;s.d=1;if(KP[o.c])s.c=o.c;Object.assign(s,gid(o));if(o.note)s.note=str(o.note,500);if(o.c==='hotel'||o.c==='camp')s.x={[newId()]:{n:s.n,c:o.c,lat:o.lat,lon:o.lon,...gid(o)}};return s};
const endIdx=t=>insAt===null?seqOf(t).length:Math.min(insAt,seqOf(t).length);
// Puts a place where the add box is open. Parks, towns, hotels and campgrounds start as a night. Anything else starts as a quick stop.
function addHere(o){
  const t=t2();if(!hasPin(o)&&!PARKS[o.id]){const q=flat(o.n),p=POOL.find(p=>flat(p.n)===q)||POOL.find(p=>flat(p.n.split(',')[0])===q);if(p)o=PARKS[p.id]||{...p,c:'town'};else if(!t.stops.length){toast(`${o.n} isn't in the built-in list. Try a town nearby, or choose a point on the map.`);return}}
  const j=endIdx(t),stay=hasPin(o)&&(nights(o)||!t.stops.length),was=stats(plan()).mi;
  commit(p=>{const q=p.trips[0],A=seqOf(q);A.splice(j,0,stay?{s:stopFrom(o)}:{v:{i:newId(),n:str(o.n,80),c:KIND[o.c]&&!/^(hotel|camp)$/.test(o.c)?o.c:'poi',lat:o.lat??null,lon:o.lon??null,...gid(o)}});putSeq(q,A);if(insAt!==null){insAt=j+1;delete q.auto}else autoSort(q)},true);
  const mi=stats(plan()).mi-was;toast(`${o.n} added${stay?'':' as a quick stop'}${mi>0?`, about ${N(mi)} more miles`:''}.`,true);if(!TOUCH.matches)$('pl-n')?.focus({preventScroll:true});
}
const stepPt=()=>{const t=t2(),A=seqOf(t).slice(0,endIdx(t)).map(a=>a.s||a.v).filter(hasPin);return A.at(-1)||startPt(t)};
FINDIN['pl-n']={near:()=>{const p=stepPt();return {lat:p.lat,lon:p.lon,n:p.n}},day:()=>{const t=t2(),A=seqOf(t),j=endIdx(t);return [A[j-1],A[j]].filter(Boolean).map(a=>a.s||a.v).filter(hasPin)},kind:()=>'',put:o=>addHere(o),park:k=>addHere(PARKS[k])};
// Moves a row to a new place in the list
function moveRow(k,j){
  const A=seqOf(t2()),f=A.findIndex(a=>rowKey(a)===k);if(f<0||j===f||j===f+1){render();return}const was=stats(plan()).mi;
  commit(p=>{const t=p.trips[0],L=seqOf(t),[a]=L.splice(f,1);L.splice(j>f?j-1:j,0,a);putSeq(t,L);delete t.auto});const x=stats(plan()).mi-was;toast(x?`${x>0?'Adds':'Saves'} ${N(Math.abs(x))} miles. Dates updated.`:'Moved. Dates updated.',true);
}
const dropRow=k=>commit(p=>{const t=p.trips[0];putSeq(t,seqOf(t).filter(a=>rowKey(a)!==k));if(sel===k)sel=null;insAt=null});
// A quick stop becomes a night, or a night becomes a quick stop and keeps what was planned there
function swapRow(k){
  let n='';commit(p=>{const t=p.trips[0],A=seqOf(t),j=A.findIndex(a=>rowKey(a)===k),a=A[j];if(!a)return;
    if(a.v){n=a.v.n;A[j]={s:stopFrom(a.v)}}else{const s=a.s;n=s.n;const own=Object.entries(s.x||{}).filter(([,x])=>!bed(x)&&x.w!==undefined&&!(x.rt||x.w<0)).sort((p,q)=>p[1].w-q[1].w||(p[1].o??0)-(q[1].o??0)).map(([i,x])=>{const {rt,w,o,...v}=x;return {v:{i,...v}}});
      A.splice(j,1,{v:{i:newId(),n:s.n,c:s.c&&!/^(hotel|camp)$/.test(s.c)?s.c:'town',lat:s.lat,lon:s.lon,...gid(s),...(s.note?{note:s.note}:{})}},...own);if(sel===k)sel=null}
    putSeq(t,A)});toast(`${n} is now ${seqOf(t2()).some(a=>a.s?.n===n)?'an overnight stop':'a quick stop'}. Dates updated.`,true);
}

/* ---------- the list ---------- */
const addBox=(t,end)=>`<div class="badd plad"><div class="spa two"><input id="pl-n" maxlength="80" autocomplete="off" placeholder="${end?t.stops.length?'Add the next stop':'Where to first?':'Add a stop here'}" aria-label="Add a stop"><button class="b" id="pl-go">Add</button></div><p class="m">${end?'A park, a town, a museum, a campground, or anywhere else.':'<button class="lk" data-insat="x">Done adding here</button>'}</p></div>`;
function stopList(t,c,hopRow){
  const A=seqOf(t);if(insAt!==null&&insAt>A.length)insAt=null;const box=j=>insAt===j?`<li class="ins">${addBox(t,false)}</li>`:'',plus=j=>insAt===j?'':`<button class="lk pls" data-insat="${j}">+ Add a stop</button>`;
  let prev=startPt(t),part=0,h='';const more=A.length>1;
  A.forEach((a,j)=>{
    const r=a.s?c.rows.find(r=>r.s===a.s):a.own==='home'?null:c.rows.find(r=>r.s.k===a.own),l=r?r.l:c.back,first=!j||A[j-1].s,P=l.parts,x=a.s||a.v;let road='';
    if(first){part=0;if(l.air&&r)road=hopRow(l,String(r.i),prev,x,r.a-r.t)}
    const via=!!P&&hasPin(x)?P[part++]:null;
    if(l.air&&r){if(P&&via&&!(first&&a.s)){const from=first?l.B:prev;road+=(road?'. Then ':'')+driveTxt(via,from,x)}}
    else if(a.s&&!P)road=hopRow(l,String(r.i),prev,x,r.a-r.t);
    else if(via)road=driveTxt(via,prev,x);
    if(a.s){const from=r.i?t.stops[r.i-1]:startPt(t);if(P&&!l.air)road+=` (${N(l.mi)} miles, ${l.hr} hrs from ${E(from.n)})`;if(r.t&&!l.air)road+=`, ${pl(r.t,'day')} on the road first`;if(P&&!l.air&&l.hr>=5)road+=` <button class="lk" data-air="${r.i}">Fly instead</button>`;if(r.streak>SET.run)road+=` ${r.streak} long driving days in a row.`}
    h+=box(j)+`<li class="dr${a.s&&r.streak>SET.run?' hot':''}${l.air&&first&&r?' air':''}">${road}${plus(j)}</li>`+(a.s?stopRow(t,r):viaRow(a.v,more));if(hasPin(x))prev=x;
  });
  const j=A.length,B=c.back,home=B.air?hopRow(B,'back',prev,endPt(t),c.end):B.parts?driveTxt(B.parts.at(-1),prev,endPt(t))+` (${N(B.mi)} miles, ${B.hr} hrs from ${E(t.stops.at(-1).n)})`+(B.hr>=5?' <button class="lk" data-air="back">Fly instead</button>':''):hopRow(B,'back',prev,endPt(t),c.end);
  return `<ol class="dl" data-list="0">${h}</ol>${insAt===null||insAt===j?addBox(t,true):''}<p class="dr${B.air?' air':''}">${home}${insAt!==null&&insAt!==j?plus(j):''}</p>`;
}
const driveTxt=(p,a,b)=>`${N(p.mi)} miles, ${p.hr<.25?'a few minutes':p.hr===1?'1 hr':p.hr+' hrs'}${noRoad(a,b)} <a href="${maps(a,b)}" target="_blank" rel="noopener">Directions</a>`;
const grab0=(k,n)=>`<button class="grip" id="g-${k}" aria-label="Move ${E(n)}. Use the arrow keys."></button>`;
function viaRow(v,more){return `<li class="st via" data-k="${v.i}">${more?grab0(v.i,v.n):'<span></span>'}<span class="itn" style="background:${KIND[v.c][2]}" aria-hidden="true"></span><span class="nm"><b>${E(v.n)}</b><span>${E(KIND[v.c][1])}, quick stop${hasPin(v)?'':'. No location yet, so its miles aren\'t counted'}</span>${(k=>k?`<span class="gdk">In ${E(PARKS[k].n)} National Park</span>`:'')(parkAt(v))}</span><span class="tags">${hasPin(v)?`<button class="lk" data-swap="${v.i}">Stay the night</button>`:''}<button class="rm" id="x-${v.i}" data-rmv="${v.i}" aria-label="Remove ${E(v.n)}">Remove</button></span></li>`}
function stopRow(t,r){
  const s=r.s,ck=checks(r).filter(x=>x.l&&x.m.length&&!/season|closed or severe/.test(x.m)),q=season(r),rc=REC[s.id];
  const pk=!!PARKS[s.id];return `<li class="st${pk?' gpk':''}${sel===s.k?' on':''}" data-k="${s.k}">${grab0(s.k,s.n)}<span class="th">${ART(PARKS[s.id]?s.id:s.c||s.id)}<b style="background:${col(0)};color:${nc(0)}">${r.i+1}</b></span><button class="nm" data-sel="${s.k}"><b>${E(s.n)}</b>${pk?`<span class="gdk">National Park${isSeen(s.id)?'':', first visit'}</span>`:''}<span>${dow(r.a)}, ${span(r.a,r.b)}</span></button><span class="step"><button class="b" id="m-${s.k}" data-d="-1" data-k2="${s.k}" aria-label="One day less at ${E(s.n)}"${s.d<2?' disabled':''}>−</button><output aria-label="days">${s.d}d</output><button class="b" id="p-${s.k}" data-d="1" data-k2="${s.k}" aria-label="One day more at ${E(s.n)}">+</button></span><span class="tags">${rc?`<span class="tg n">Guides suggest ${recSay(s.id)}</span>${s.d<rc.lo||s.d>rc.hi?`<button class="lk" data-rec="${s.k}">Use ${rc.d}</button>`:''}`:''}${seasonTag(q)}${ck.some(x=>x.l===2)?'<span class="tg x">Date problem</span>':''}${!PARKS[s.id]&&t.stops.length>1?`<button class="lk" data-swap="${s.k}">Make it a quick stop</button>`:''}<button class="rm" id="x-${s.k}" data-rm="${s.k}" aria-label="Remove ${E(s.n)}">Remove</button></span></li>`;
}
function stopClick(b,D){
  if(b.id==='pl-go'){sgGo('pl-n');return true}
  if(D.insat){insAt=D.insat==='x'?null:+D.insat;sgShut();render();if(insAt!==null){if(!TOUCH.matches)$('pl-n')?.focus({preventScroll:true});$('pl-n')?.scrollIntoView({block:'nearest'})}return true}
  if(D.swap){swapRow(D.swap);return true}
  if(D.rmv){const n=seqOf(t2()).find(a=>a.v?.i===D.rmv)?.v.n;dropRow(D.rmv);if(n)toast(n+' removed.',true);return true}
  return false;
}
// Every point a trip drives through, for map links
const pathOf=t=>[startPt(t),...seqOf(t).map(a=>a.s||a.v).filter(hasPin),endPt(t)];
