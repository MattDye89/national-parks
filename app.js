{
const $=i=>document.getElementById(i),E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),cl=o=>JSON.parse(JSON.stringify(o)),N=n=>Math.round(n).toLocaleString('en-US'),uid=()=>Math.random().toString(36).slice(2,9),col=i=>`var(--t${i%8})`,pl=(n,w)=>n+' '+w+(n===1?'':'s'),M='JFMAMJJASOND';
const HOSTED=!!window.claude?.use;   // true only inside Claude, where edits are shared through its database
let P=Object.fromEntries(PRE.map(p=>[p.id,cl(p)])),cur='one',tr=0,sel=null,view='plan',past=[],next=[],db=null,live=false,vb=null,picked=null,ord=null,picking=false,hits=[];
const plan=()=>P[cur],plans=()=>Object.values(P).sort((a,b)=>a.order-b.order),low=matchMedia('(max-width:1000px)');

/* ---------- checks anything loaded from a file, link or shared storage ---------- */
const num=(v,a,b,d)=>{v=+v;return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d},key=k=>/^[\w-]{1,40}$/.test(k)?k:uid();
function clean(p){
  if(!p||!Array.isArray(p.trips)||!p.trips.length)return null;
  const o={id:key(p.id),name:String(p.name||'Imported').slice(0,40),order:num(p.order,0,999,50),at:num(p.at,0,1e15,0),books:{},trips:p.trips.slice(0,30).map(t=>({k:key(t.k),name:String(t.name||'Trip').slice(0,50),start:/^\d{4}-\d\d-\d\d$/.test(t.start)&&!isNaN(toD(t.start))?t.start:'2027-05-01',ret:Math.round(num(t.ret,0,20,0)),from:PTS[t.from]?t.from:'home',to:PTS[t.to]?t.to:'home',
    stops:(Array.isArray(t.stops)?t.stops:[]).slice(0,120).map(s=>{const r={k:key(s.k),id:key(s.id),n:String(s.n||'Stop').slice(0,60),lat:num(s.lat,15,72,39),lon:num(s.lon,-170,-60,-98),d:Math.round(num(s.d,1,60,1)),t:Math.round(num(s.t,0,14,0)),note:String(s.note||'').slice(0,500)};if(s.mi!=null)r.mi=num(s.mi,0,9999,0);if(s.hr!=null)r.hr=num(s.hr,0,200,0);return r})}))};
  for(const [k,v] of Object.entries(p.books||{}).slice(0,400))if(/^[\w-]{1,60}$/.test(k))o.books[k]={done:!!v?.done,ref:String(v?.ref||'').slice(0,60)};
  return o;
}

/* ---------- map ---------- */
const A={s1:Math.sin(rad(29.5)),s2:Math.sin(rad(45.5))};A.n=(A.s1+A.s2)/2;A.c=1+A.s1*(2*A.n-A.s1);A.r0=Math.sqrt(A.c)/A.n;
const raw=(l,f)=>{const r=Math.sqrt(A.c-2*A.n*Math.sin(f))/A.n;return [r*Math.sin(l*A.n),A.r0-r*Math.cos(l*A.n)]},C0=raw(rad(-.6),rad(38.7));
const proj=p=>{const [x,y]=raw(rad(p.lon+96),rad(p.lat));return [487.5+1300*(x-C0[0]),305-1300*(y-C0[1])]};
const unproj=(X,Y)=>{const x=(X-487.5)/1300+C0[0],y=A.r0-((305-Y)/1300+C0[1]);return {lon:Math.atan2(x,y)/A.n*180/Math.PI-96,lat:Math.asin((A.c-(x*x+y*y)*A.n*A.n)/(2*A.n))*180/Math.PI}};
const ends=t=>[pt(t.from),...t.stops,pt(t.to)];
function fit(){
  const W=$('map').clientWidth||900,H=$('map').clientHeight||W/1.75,ts=tr<0?plan().trips:[plan().trips[tr]],q=ts.flatMap(ends).map(proj);
  if(tr<0||!plan().trips[tr].stops.length)q.push([0,10],[975,600]);
  const xs=q.map(a=>a[0]),ys=q.map(a=>a[1]),a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys);
  const k=Math.max((b-a)/(W-Math.min(170,W*.3)),(d-c)/(H-125),260/W);   // leaves room for labels and the buttons along the bottom
  vb=[(a+b)/2-W*k/2,(c+d)/2-(H-45)*k/2,W*k,H*k];
}
function drawMap(){
  if(view!=='plan')return;const W=$('map').clientWidth;if(!W)return;if(!vb)fit();const u=vb[2]/W;$('map').setAttribute('viewBox',vb.join(' '));
  let h=`<path d="${LAND}" fill="var(--land)"/><path d="${LINES}" fill="none" stroke="var(--edge)" stroke-width="${u}"/>`,dots='';
  const boxes=[],labs=[],on=plan().trips;
  on.forEach((t,i)=>{if(!t.stops.length)return;const me=tr<0||tr===i;
    const path=ord&&me?[pt(t.from),...ord.map(k=>t.stops.find(s=>s.k===k))]:ends(t),q=ends(t).map(proj);
    h+=`<path d="M${path.map(proj).map(a=>a.map(v=>v.toFixed(1)).join()).join('L')}" fill="none" stroke="${col(i)}" stroke-width="${(me?3:1.5)*u}" stroke-linejoin="round" opacity="${me?1:.25}"/>`;
    if(!me)return;const small=!ord&&(tr<0||t.stops.length>30&&W<600);
    t.stops.forEach((s,j)=>{const a=q[j+1],o=ord?ord.indexOf(s.k):j,off=ord&&o<0,r=(sel===s.k||ord?14:small?6:10)*u;boxes.push([a[0]-r,a[1]-r,a[0]+r,a[1]+r]);
      dots+=`<g data-go="${s.k}" data-t="${i}"><title>${E(s.n)}</title><circle cx="${a[0]}" cy="${a[1]}" r="${r}" fill="${off?'var(--bg)':col(i)}" stroke="${off?col(i):'var(--bg)'}" stroke-width="${(sel===s.k?3:1.5)*u}"/>${small&&sel!==s.k||off?'':`<text class="no" x="${a[0]}" y="${a[1]+4.5*u}" style="font-size:${12*u}px">${o+1}</text>`}</g>`;labs.push([a,s.n,sel===s.k?0:1])})});
  const used=new Set(on.flatMap(t=>t.stops.map(s=>s.id)));
  if(!ord)for(const k of TODO)if(!used.has(k)){const a=proj(PARKS[k]);dots+=`<g data-miss="${k}" style="cursor:pointer"><title>Add ${E(PARKS[k].n)}</title><circle cx="${a[0]}" cy="${a[1]}" r="${8*u}" fill="var(--bg)" stroke="var(--ink)" stroke-width="${1.5*u}"/><text class="no d" x="${a[0]}" y="${a[1]+5*u}" style="font-size:${15*u}px">+</text></g>`}
  const hm=proj(PTS.home),g=7*u;boxes.push([hm[0]-g,hm[1]-g,hm[0]+g,hm[1]+g]);dots+=`<rect x="${hm[0]-g}" y="${hm[1]-g}" width="${2*g}" height="${2*g}" fill="var(--ink)" stroke="var(--bg)" stroke-width="${1.5*u}"/>`;labs.push([hm,'Indianapolis',0]);
  // keep labels clear of the buttons
  const box=(id)=>{const r=$(id).getBoundingClientRect(),m=$('map').getBoundingClientRect();if(r.width)boxes.push([vb[0]+(r.left-m.left)*u,vb[1]+(r.top-m.top)*u,vb[0]+(r.right-m.left)*u,vb[1]+(r.bottom-m.top)*u])};box('zoom');box('mtools');box('bar');
  let tx='';for(const [a,s] of labs.sort((x,y)=>x[2]-y[2])){const w=s.length*6.9*u,H=14*u,z=15*u;
    for(const [x,y] of [[a[0]+z,a[1]+4*u],[a[0]-z-w,a[1]+4*u],[a[0]-w/2,a[1]-16*u],[a[0]-w/2,a[1]+26*u]]){const b=[x,y-H+3*u,x+w,y+3*u];
      if(b[0]<vb[0]||b[2]>vb[0]+vb[2]||b[1]<vb[1]||b[3]>vb[1]+vb[3]||boxes.some(o=>o[0]<b[2]&&o[2]>b[0]&&o[1]<b[3]&&o[3]>b[1]))continue;
      boxes.push(b);tx+=`<text x="${x}" y="${y}" style="font-size:${13*u}px;stroke-width:${3*u}px">${E(s)}</text>`;break}}
  $('map').innerHTML=h+dots+tx;
}
const zoom=f=>{if(!f)fit();else{const w=Math.min(1500,Math.max(90,vb[2]*f)),k=w/vb[2];vb=[vb[0]+vb[2]*(1-k)/2,vb[1]+vb[3]*(1-k)/2,w,vb[3]*k]}drawMap()};

/* ---------- permits ---------- */
const mmdd=d=>iso(d).slice(5),bkey=(s,i)=>s.k+'-'+i;
const applies=(r,p)=>!p.from||mmdd(r.a)<=p.to&&mmdd(r.b)>=p.from;
function opens(r,p){const w=p.when,t=toD(iso(Date.now()/DAY-new Date().getTimezoneOffset()/1440));let d=null;
  if(w.d)d=r.a-w.d;if(w.on)d=toD(w.on);if(w.m){const [y,m]=iso(r.a).split('-').map(Number);d=m===1?toD(y-1+'-12-01'):toD(y+'-'+String(m-1).padStart(2,'0')+'-01')}
  return d===null?{d:w.now?t:null,now:!!w.now,txt:w.now?'Book now':'Buy any time'}:d<=t?{d:t,now:true,txt:'Book now'}:{d,now:false,txt:'Opens about '+md(d)+(iso(d).slice(0,4)==='2027'?'':', '+iso(d).slice(0,4))};}
const permits=r=>(INFO[r.s.id]?.p||[]).map((p,i)=>({p,i,k:bkey(r.s,i),ok:applies(r,p),o:opens(r,p),b:plan().books?.[bkey(r.s,i)]||{}}));

/* ---------- shared pieces ---------- */
function find(k){for(const [i,t] of plan().trips.entries()){const j=t.stops.findIndex(s=>s.k===k);if(j>=0)return {t,i,j,s:t.stops[j]}}}
const pick1=(id,v,o)=>`<select id="${id}">${o.map(([a,b])=>`<option value="${E(a)}"${String(a)===String(v)?' selected':''}>${E(b)}</option>`).join('')}</select>`;
const seasonTag=q=>q===null?'':q>=2.5?'<span class="tg">Best season</span>':q>=1.6?'<span class="tg">Good season</span>':`<span class="tg ${q<.75?'x':'w'}">Off season</span>`;
const todo=r=>permits(r).filter(x=>x.ok&&x.p.need&&!x.b.done).length;
const maps=(a,b)=>`https://www.google.com/maps/dir/?api=1&origin=${a.lat},${a.lon}&destination=${b.lat},${b.lon}`;

function header(){
  const y0=toD('2027-01-01');
  $('opts').innerHTML=plans().map(p=>{const s=stats(p);return `<button class="opt" data-o="${E(p.id)}" aria-pressed="${p.id===cur}"><b>${E(p.name)}</b><span>${s.days} days, ${N(s.mi)} mi</span><span class="yr">${p.trips.map(t=>{const c=calc(t),a=Math.max(0,(c.start-y0)/365*100),b=Math.min(100,(c.end+1-y0)/365*100);return b>a?`<i style="left:${a}%;width:${b-a}%"></i>`:''}).join('')}</span></button>`}).join('');
  for(const a of $('nav').children)a.hash==='#'+view?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');
  $('undo').disabled=!past.length;$('redo').disabled=!next.length;$('reset').textContent=PRE.some(p=>p.id===cur)?'Reset option to original':'Delete this option';
}
const figs=s=>$('figs').innerHTML=[[s.days,'days'],[s.wk,'weekdays'],[N(s.mi),'miles'],[N(s.hr),'hours driving'],[s.parks.size,'new parks']].map(a=>`<div><b>${a[0]}</b><span>${a[1]}</span></div>`).join('');

/* ---------- plan view ---------- */
function planView(){
  const p=plan();
  $('tabs').innerHTML=`<button class="b" data-t="-1" aria-pressed="${tr<0}">All trips</button>`+p.trips.map((t,i)=>`<button class="b" data-t="${i}" aria-pressed="${i===tr}"><i style="background:${col(i)}"></i>${E(t.name)}</button>`).join('')+'<button class="b" id="newtrip">New trip</button>';
  $('mtools').hidden=!!ord||picking||tr<0||p.trips[tr].stops.length<3;
  $('bar').hidden=!ord&&!picking;$('bargo').hidden=!ord;$('map').classList.toggle('pick',picking);
  if(ord){const n=p.trips[tr].stops.length;$('bart').textContent=ord.length<n?`Click stops in the order you want. ${ord.length} of ${n} picked. Any you skip go last.`:'All stops picked.';$('bargo').disabled=!ord.length}
  else if(picking)$('bart').textContent='Click the map where the stop should go.';
  if(tr<0){
    $('list').innerHTML=`<label style="margin-bottom:8px">Option name<input id="pn" maxlength="40" value="${E(p.name)}"></label>${p.trips.map((t,i)=>{const c=calc(t);return `<div class="st" style="grid-template-columns:34px minmax(0,1fr) auto;padding-left:8px"><span class="num" style="background:${col(i)}">${i+1}</span><button class="nm" data-t="${i}"><b>${E(t.name)}</b><span>${span(c.start,c.end)}: ${pl(c.days,'day')}, ${pl(t.stops.length,'stop')}, ${N(c.mi)} miles</span></button><button class="b" data-t="${i}">Open</button></div>`}).join('')}`;
    figs(stats(p));return;
  }
  const t=p.trips[tr],c=calc(t),pts=Object.values(PTS).map(x=>[x.id,x.n]),wasOpen=$('thead')?.open;
  $('list').innerHTML=`<details id="thead"${wasOpen?' open':''}><summary><b>${span(c.start,c.end)}</b><br><span class="m">${pl(c.days,'day')}, ${pl(c.wk,'weekday')}. Change dates and trip details</span></summary><div class="g"><label>Trip name<input id="tn" maxlength="50" value="${E(t.name)}"></label><label>Leave on<input id="ts" type="date" value="${t.start}"></label><label>Start from${pick1('tf',t.from,pts)}</label><label>Finish at${pick1('tt',t.to,pts)}</label>${p.trips.length>1?'<button class="b" id="deltrip" style="color:var(--bad)">Delete this trip</button>':''}</div></details>
  <ol class="dl" data-list="${tr}">${c.rows.map(r=>{const s=r.s,ck=checks(r).filter(x=>x.l&&x.m.length&&!/season|closed or severe/.test(x.m)),hot=r.l.hr/r.l.days>SET.max+.01,q=season(r),b=todo(r),a=t.stops[r.i-1]||pt(t.from);
    return `<li class="dr${hot?' hot':''}">${N(r.l.mi)} mi, ${r.l.hr} hrs${s.t?`, ${pl(s.t,'driving day')}`:''}${hot?'. Too far for one day':''} <a href="${maps(a,s)}" target="_blank" rel="noopener">Directions</a></li><li class="st${sel===s.k?' on':''}" data-k="${s.k}"><button class="grip" id="g-${s.k}" aria-label="Move ${E(s.n)}. Use the arrow keys."></button><span class="num" style="background:${col(tr)}">${r.i+1}</span><button class="nm" data-sel="${s.k}"><b>${E(s.n)}</b><span>${dow(r.a)}, ${span(r.a,r.b)}</span></button><span class="step"><button class="b" id="m-${s.k}" data-d="-1" data-k2="${s.k}" aria-label="One day less at ${E(s.n)}"${s.d<2?' disabled':''}>−</button><output aria-label="days">${s.d}d</output><button class="b" id="p-${s.k}" data-d="1" data-k2="${s.k}" aria-label="One day more at ${E(s.n)}">+</button></span><span class="tags">${seasonTag(q)}${b?`<span class="tg w">${b} to book</span>`:''}${ck.some(x=>x.l===2&&!/hours a day/.test(x.m))?'<span class="tg x">Date problem</span>':''}</span></li>`}).join('')}</ol>
  ${t.stops.length?`<p class="dr${c.back.hr/c.back.days>SET.max?' hot':''}">${N(c.back.mi)} mi, ${c.back.hr} hrs</p><div class="st" style="grid-template-columns:minmax(0,1fr) auto;padding-left:12px"><span><b>${E(pt(t.to).n)}</b><br><span class="m">${t.ret?'Back '+dow(c.end)+' '+md(c.end):'Same day as the last stop'}</span></span><span class="step"><button class="b" id="rm" data-r="-1" aria-label="One day less to get back"${t.ret?'':' disabled'}>−</button><output>${t.ret}d</output><button class="b" id="rp" data-r="1" aria-label="One day more to get back">+</button></span></div>`:'<p style="padding:16px 4px">No stops yet. Add the first one.</p>'}
  <p style="padding-top:12px"><button class="b go" id="addb">Add a stop</button></p>`;
  figs({...c,parks:new Set(t.stops.map(s=>s.id).filter(k=>TODO.includes(k)))});
}
function parkView(){
  const f=sel&&find(sel);if(!f){sel=null;$('park').classList.remove('open');$('park').innerHTML='<p>Choose a stop to see its season, closures, passes and permits.</p>';return}
  const r=calc(f.t).rows[f.j],s=f.s,I=INFO[s.id],K=PARKS[s.id],you=new Set();for(let d=r.a;d<=r.b;d++)you.add(mon(d));
  const strip=(lab,str,c,names)=>`<span>${lab}</span>${[...str].map((v,i)=>`<i class="${c}${v}${you.has(i)?' you':''}" title="${names[v]}">${M[i]}</i>`).join('')}`;
  const ck=checks(r).filter(x=>x.l||/Queen IV/.test(x.m)),pm=permits(r);
  $('park').innerHTML=`<header><div><h2>${E(s.n)}</h2><p>${dow(r.a)} ${md(r.a)}${r.b>r.a?' to '+dow(r.b)+' '+md(r.b):''}, stop ${f.j+1} on ${E(f.t.name)}</p></div><button class="b" id="pclose">Close</button></header>
  <div class="ed"><label>Arrive<input id="e-a" type="date" value="${iso(r.a)}"></label><label>Days here<input id="e-d" type="number" min="1" max="60" value="${s.d}"></label><label>Driving days before<input id="e-t" type="number" min="0" max="14" value="${s.t}"></label><label>Trip${pick1('e-tr',f.i,plan().trips.map((x,i)=>[i,x.name]))}</label><label class="w">Your notes<textarea id="e-note" rows="2" maxlength="500" placeholder="Lodging, hikes, reminders">${E(s.note)}</textarea></label><details class="w"><summary>More settings</summary><div class="ed" style="padding:8px 0 0;margin:0"><label>Name<input id="e-n" maxlength="60" value="${E(s.n)}"></label><label>Miles to here<input id="e-mi" type="number" min="0" value="${r.l.mi}"></label><label>Hours to here<input id="e-hr" type="number" min="0" step=".25" value="${r.l.hr}"></label><button class="b" id="e-rm" style="color:var(--bad)">Remove stop</button></div></details></div>
  ${ck.length?`<ul style="padding:0;list-style:none;margin-top:12px;display:grid;gap:6px">${ck.map(x=>`<li><span class="tg ${x.l===2?'x':x.l?'w':''}">${x.l===2?'Fix':x.l?'Watch':'Good'}</span> ${E(x.m)}</li>`).join('')}</ul>`:''}
  ${I?`<div class="pg"><div class="w"><h3>When to go</h3><div class="mos">${strip('Season',K.s,'s',['Closed or severe','Poor','Good','Best'])}${strip('Crowds',I.c,'c',['Closed','Quiet','Steady','Busy'])}</div><p class="key"><span><i class="s3"></i>Best</span><span><i class="s2"></i>Good</span><span><i class="s1"></i>Poor</span><span><i class="s0"></i>Closed or severe</span><span><i class="c1"></i>Quiet</span><span><i class="c2"></i>Steady</span><span><i class="c3"></i>Busy</span><span>Outlined months are yours</span></p></div>
  <div><h3>Don't miss</h3><ul>${I.hi.split(', ').map(x=>`<li>${E(x[0].toUpperCase()+x.slice(1))}</li>`).join('')}</ul></div>
  <div><h3>Closures and limits</h3>${I.cl.length?`<ul>${I.cl.map(x=>`<li>${E(x)}</li>`).join('')}</ul>`:'<p>None noted.</p>'}</div>
  <div class="w"><h3>Passes and permits</h3><div class="pm"><b>Entrance</b><p>${I.fee==='pass'?'The annual pass covers the entrance fee.':I.fee==='free'?'No entrance fee.':E(I.fee)}</p></div>${pm.map(x=>`<div class="pm"><b>${E(x.p.n)}</b><span class="tg ${!x.ok?'':x.p.need?'w':''}">${!x.ok?'Not needed on your dates':x.p.need?'Needed':'For this activity'}</span><p>${E(x.p.cost)}. ${E(x.p.how)}</p>${x.ok?`<label style="display:flex;align-items:center;gap:8px;margin-top:6px;color:var(--ink)"><input type="checkbox" id="bp-${x.k}" data-b="${x.k}"${x.b.done?' checked':''}>${x.b.done?'Booked':'Mark as booked'}<span class="m">${x.b.done?'':x.o.txt}</span></label>`:''}</div>`).join('')||'<div class="pm"><p>No permits or timed tickets needed for a normal visit.</p></div>'}</div></div>
  <p class="m" style="margin-top:12px">Checked ${CHECKED}. Season and crowd ratings are planning judgments. <a href="${NPS(s.id)}" target="_blank" rel="noopener">Confirm on the official park page</a></p>`:''}`;
}

/* ---------- board, bookings, compare, calendar ---------- */
function board(){
  const p=plan(),used=new Set(p.trips.flatMap(t=>t.stops.map(s=>s.id))),x0=$('board').scrollLeft,ys=[...document.querySelectorAll('#board .dl')].map(e=>e.scrollTop);
  const card=(k,n,sub)=>`<li class="st" data-k="${k}"><button class="grip" id="b-${k}" aria-label="Move ${E(n)}. Use the arrow keys."></button><button class="nm" ${k.startsWith('new:')?`data-miss="${k.slice(4)}"`:`data-sel="${k}"`}><b>${E(n)}</b><span>${sub}</span></button></li>`;
  $('board').innerHTML=p.trips.map((t,i)=>{const c=calc(t);return `<div class="col" style="--c:${col(i)}"><h3>${E(t.name)}</h3><p class="m">${span(c.start,c.end)}: ${pl(c.days,'day')}, ${N(c.mi)} mi</p><ol class="dl" data-list="${i}">${c.rows.map(r=>card(r.s.k,r.s.n,span(r.a,r.b)+', '+pl(r.s.d,'day'))).join('')}</ol></div>`}).join('')
  +`<div class="col" style="--c:var(--mute)"><h3>Not on this plan</h3><p class="m">Drag a park here to take it off, or out to add it.</p><ol class="dl" data-list="-1">${TODO.filter(k=>!used.has(k)).map(k=>card('new:'+k,PARKS[k].n,'Not scheduled')).join('')}</ol></div><button class="b" id="newtrip" style="flex:none">New trip</button>`;
  $('board').scrollLeft=x0;document.querySelectorAll('#board .dl').forEach((e,i)=>e.scrollTop=ys[i]||0);
}
function bookings(){
  const p=plan(),rows=p.trips.flatMap(t=>calc(t).rows),it=rows.flatMap(r=>permits(r).filter(x=>x.ok).map(x=>({...x,r}))).sort((a,b)=>(a.o.d??1e9)-(b.o.d??1e9)||a.r.a-b.r.a);
  const need=it.filter(x=>x.p.need),opt=it.filter(x=>!x.p.need),ps=p.books?.pass||{},dn=it.filter(x=>x.b.done).length+(ps.done?1:0),cov=new Set(rows.filter(r=>INFO[r.s.id]?.fee==='pass').map(r=>r.s.id)).size;
  const row=x=>`<div class="bk${x.b.done?' done':''}"><input type="checkbox" id="bk-${x.k}" data-b="${x.k}" aria-label="${E(x.p.n)} booked"${x.b.done?' checked':''}><div><b>${E(x.p.n)}</b><p><button class="lk" data-sel="${x.r.s.k}">${E(x.r.s.n)}</button>, ${span(x.r.a,x.r.b)}</p><p class="m">${E(x.p.how)}${x.p.url?` <a href="${x.p.url}" target="_blank" rel="noopener">Book here</a>`:''}</p></div><div><span class="tg${x.o.now&&!x.b.done?' x':''}">${x.b.done?'Booked':x.o.txt}</span><p style="margin-top:4px">${E(x.p.cost)}</p></div><label>Confirmation<input id="ref-${x.k}" data-ref="${x.k}" maxlength="60" value="${E(x.b.ref||'')}"></label></div>`;
  $('book').innerHTML=`<h2>Passes, permits and tickets for ${E(p.name)}</h2><div class="prog" role="img" aria-label="${dn} of ${it.length+1} done"><i style="width:${dn/(it.length+1)*100}%"></i></div><p class="m" style="margin-top:4px">${dn} of ${it.length+1} done. Dates follow your route, so they change when you move a stop.</p>
  <div class="pass"><input type="checkbox" id="bk-pass" data-b="pass" aria-label="Annual pass bought"${ps.done?' checked':''}><div><b>America the Beautiful annual pass, $80</b><p>One pass admits the two of you in one vehicle, for 12 months. It covers entrance fees at ${pl(cov,'park')} on this plan, but not tours, ferries, timed tickets or Smokies parking. Age 62 or older pays $20 a year or $80 for life.</p></div></div>
  <h3>Needed for the visit</h3>${need.map(row).join('')||'<p>Nothing needed.</p>'}<h3>Only if you want the activity</h3>${opt.map(row).join('')||'<p>Nothing listed.</p>'}
  <p class="m" style="margin-top:16px">Checked ${CHECKED}. Where 2027 rules weren't posted, this shows 2026 rules. Confirm each one before you book.</p>`;
}
function compare(){
  const L=plans(),st=L.map(stats),m=[['Weekdays away',s=>s.wk,N],['Miles driven',s=>s.mi,N],['Hours between stops',s=>s.hr,N],['Rough cost',s=>s.cost,v=>'$'+N(Math.round(v/100)*100)],['Park visits in good season',s=>s.good,(v,s)=>v+' of '+s.stay],['New parks',s=>s.parks.size,v=>v+' of 42']];
  $('cmp').innerHTML=m.map(([n,f,g])=>{const mx=Math.max(1,...st.map(f));return `<div><h3>${n}</h3>${L.map((p,i)=>`<div class="br${p.id===cur?' on':''}"><span>${E(p.name)}</span><div><i style="width:${f(st[i])/mx*62}%"></i>${g(f(st[i]),st[i])}</div></div>`).join('')}</div>`}).join('');
  const p=plan(),cs=p.trips.map(calc),lg=cs.flatMap(c=>c.legs).sort((a,b)=>b.hr-a.hr).slice(0,7),mx=lg[0]?.hr||1;
  $('longs').innerHTML=lg.map(l=>`<div style="margin-top:10px"><b>${E(l.a)} to ${E(l.b)}</b>, ${l.hr} hrs<div class="prog" style="margin:3px 0"><i style="width:${l.hr/mx*100}%;background:var(--act)"></i></div><span class="m">${N(l.mi)} miles over ${pl(l.days,'day')}</span></div>`).join('');
  const w=[];cs.forEach((c,i)=>{cs.forEach((d,j)=>{if(j<i&&c.start<=d.end&&c.end>=d.start)w.push([2,`${p.trips[i].name} overlaps ${p.trips[j].name}.`])});for(const r of c.rows)for(const x of checks(r))if(x.l)w.push([x.l,x.m,r.s.k,r.s.n])});
  $('watch').innerHTML=w.sort((a,b)=>b[0]-a[0]).map(x=>`<li><span class="tg ${x[0]===2?'x':'w'}">${x[0]===2?'Fix':'Watch'}</span> ${x[2]?`<button class="lk" data-sel="${x[2]}">${E(x[3])}</button> `:''}${E(x[1])}</li>`).join('')||'<li>No date or driving problems found.</li>';
}
function calendar(){
  const p=plan(),map={};p.trips.map(calc).forEach((c,i)=>{if(!c.rows.length)return;for(let d=c.start;d<=c.end;d++)map[d]={i,n:'Driving'};for(const r of c.rows)for(let d=r.a;d<=r.b;d++)map[d]={i,k:r.s.k,n:r.s.n}});
  const ds=Object.keys(map).map(Number);let h='';
  if(ds.length){let [y,mo]=iso(Math.min(...ds)).split('-').map(Number);const last=iso(Math.max(...ds)).slice(0,7);
    for(let g=0;g<36;g++){const k=y+'-'+String(mo).padStart(2,'0');if(k>last)break;const f=toD(k+'-01'),n=new Date(Date.UTC(y,mo,0)).getUTCDate();
      h+=`<div class="mo"><h3>${F(f,{month:'long'})}${y===2027?'':' '+y}</h3><div>${'<i></i>'.repeat(wd(f))}${Array.from({length:n},(_,j)=>{const e=map[f+j];return e?`<i class="${e.k?'p':'v'}" style="--c:${col(e.i)}" title="${E(e.n)}"${e.k?` data-sel="${e.k}"`:''}>${j+1}</i>`:`<i>${j+1}</i>`}).join('')}</div></div>`;if(++mo>12){mo=1;y++}}}
  $('cal').innerHTML=h||'<p>No dates yet.</p>';$('calt').textContent=p.name+' on the calendar';
}
const VIEWS={plan:()=>{planView();parkView()},board,bookings,compare,calendar};
function render(refit){
  const a=document.activeElement?.id,y=$('list').scrollTop;if(tr>=plan().trips.length)tr=0;
  for(const v in VIEWS)$('v-'+v).hidden=v!==view;
  header();VIEWS[view]();$('list').scrollTop=y;if(refit)vb=null;drawMap();
  if(a&&$(a)&&document.activeElement!==$(a))$(a).focus({preventScroll:true});
  try{localStorage.setItem('parks27ui',JSON.stringify({cur,tr,sel}))}catch{}
}

/* ---------- changes, undo, saving ---------- */
const snap=id=>({id,v:P[id]?cl(P[id]):null});
function commit(f,refit){const was=snap(cur);f(plan());if(JSON.stringify(was.v)===JSON.stringify(plan()))return render(refit);past.push(was);if(past.length>80)past.shift();next=[];plan().at=Date.now();save(cur);render(refit)}
function swap(from,to){const s=from.pop();if(!s)return;to.push(snap(s.id));if(s.v){P[s.id]=s.v;P[s.id].at=Date.now();cur=s.id}else{delete P[s.id];if(cur===s.id)cur='one'}ord=null;save(s.id);render(true)}
let toastT;const toast=m=>{$('toast').textContent=m;$('toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').hidden=true,4000)};
const LS='parks27',sync=m=>$('sync').textContent=m,dirty=new Set();let saveT,busy=false;
const local=()=>{try{localStorage.setItem(LS,JSON.stringify({P,SET}));return true}catch{return false}};
function save(id){dirty.add(id);clearTimeout(saveT);if(!live){sync(local()?'Saved in this browser':'Not saved: this browser blocks storage');return}sync('Saving');saveT=setTimeout(flush,600)}
async function flush(){
  if(!live)return;if(busy){saveT=setTimeout(flush,400);return}busy=true;
  for(const id of [...dirty]){dirty.delete(id);
    try{if(id==='settings')await db.doc('settings/main').set({...SET});else if(P[id])await db.doc('plans/'+id).set(cl(P[id]));else await db.doc('plans/'+id).delete();sync('All changes saved')}
    catch{sync('Changes not saved');toast('That change could not be saved. You may have view-only access.');local()}}
  busy=false;
}
const setVals=()=>{for(const k in SET)if($('set-'+k)&&document.activeElement!==$('set-'+k))$('set-'+k).value=SET[k]};
const loadSet=v=>{for(const k in SET)if(+v?.[k]>=0&&(+v[k]>0||!/mpg|max/.test(k)))SET[k]=+v[k];setVals()};
function useLocal(){try{const d=JSON.parse(localStorage.getItem(LS)||'null');if(d){for(const [k,v] of Object.entries(d.P||{})){const c=clean(v);if(c&&key(k)===k&&c.at>(P[k]?.at||0))P[k]={...c,id:k}}loadSet(d.SET)}}catch{}if(!P[cur])cur='one';sync('Saved in this browser');render(true)}
async function boot(){
  if(!HOSTED){useLocal();return}
  const late=setTimeout(()=>{if(!live)useLocal()},10000);
  try{db=await claude.use('db')}catch{db=null}
  if(!db){clearTimeout(late);useLocal();return}
  const known=new Set();
  db.collection('plans').onSnapshot(s=>{
    if(s.metadata?.fromCache&&!live)return;clearTimeout(late);const ids=new Set();let ch=false;
    for(const d of s.docs){const id=d.id,v=clean(d.data());ids.add(id);known.add(id);if(!v||dirty.has(id))continue;
      if((P[id]?.at||0)>v.at){dirty.add(id);continue}if((P[id]?.at||0)!==v.at){P[id]={...v,id};ch=true}}
    for(const id of known)if(!ids.has(id)&&!dirty.has(id)&&P[id]?.at&&!busy){const o=PRE.find(p=>p.id===id);if(o)P[id]=cl(o);else{delete P[id];if(cur===id)cur='one'}known.delete(id);ch=true}
    const first=!live;live=true;sync('All changes saved');if(first&&dirty.size)save([...dirty][0]);if((ch||first)&&!dg)render(first);
  },()=>{clearTimeout(late);if(!live)useLocal()});
  db.doc('settings/main').onSnapshot(s=>{if(s.exists&&!dirty.has('settings')){loadSet(s.data());render()}},()=>{});
}

/* ---------- route editing ---------- */
const clamp=(v,a,b)=>Math.min(b,Math.max(a,Math.round(+v)||0));
const autoT=(a,b)=>Math.max(0,Math.ceil(leg(a,b).hr/SET.max-.001)-1);
// Sets a trip's stops. Any stop whose previous stop changed gets fresh miles and driving days.
function setStops(t,arr){
  const was=new Map(t.stops.map((s,i)=>[s.k,i?t.stops[i-1].k:'start'])),last=t.stops.at(-1)?.k;t.stops=arr;
  arr.forEach((s,i)=>{if(was.get(s.k)!==(i?arr[i-1].k:'start')){delete s.mi;delete s.hr;s.t=autoT(arr[i-1]||pt(t.from),s)}});
  if(arr.length&&arr.at(-1).k!==last)t.ret=Math.max(0,Math.ceil((leg(arr.at(-1),pt(t.to)).hr-4)/SET.max));
}
const insert=(t,j,s)=>{const a=[...t.stops];a.splice(j,0,s);setStops(t,a)},drop=(t,k)=>setStops(t,t.stops.filter(s=>s.k!==k));
const best=(t,s)=>{let b=0,c=1/0;for(let j=0;j<=t.stops.length;j++){const a=t.stops[j-1]||pt(t.from),z=t.stops[j]||pt(t.to),x=leg(a,s).mi+leg(s,z).mi-leg(a,z).mi;if(x<c){c=x;b=j}}return [b,c]};
const mk=p=>({k:uid(),id:p.id||'x'+uid(),n:p.n,lat:p.lat,lon:p.lon,d:1,t:0,note:''});
// Moves stop k (or a new park, 'new:id') to position j of trip i. i = -1 takes it off the plan; j = null finds the best spot.
function moveTo(k,i,j){
  const isNew=k.startsWith('new:'),f=isNew?null:find(k);if(isNew&&i<0||!isNew&&!f)return;
  if(f&&f.i===i&&j!==null&&(j===f.j||j===f.j+1))return;
  const before=stats(plan()).mi;
  commit(p=>{let s;if(isNew)s=mk(PARKS[k.slice(4)]);else{s=f.s;if(f.i===i){const a=f.t.stops.filter(x=>x.k!==k);if(j===null)j=f.j;a.splice(j>f.j?j-1:j,0,s);setStops(f.t,a);return}drop(f.t,k)}
    if(i<0)return;const t=p.trips[i];insert(t,j??best(t,s)[0],s)},true);
  const x=stats(plan()).mi-before;toast(i<0?'Taken off the plan. Undo brings it back.':x?`${x>0?'Adds':'Saves'} ${N(Math.abs(x))} miles. Dates updated.`:'Moved. Dates updated.');
}
function shortest(){
  const t=plan().trips[tr],q=[pt(t.from),...t.stops,pt(t.to)],n=q.length,D=q.map(a=>q.map(b=>a===b||a.id===b.id?0:leg(a,b).mi)),len=o=>o.reduce((s,x,i)=>i?s+D[o[i-1]][x]:0,0);
  let o=q.map((_,i)=>i),L=len(o),go=true;
  while(go){go=false;for(let i=1;i<n-1;i++)for(let j=i+1;j<n-1;j++){for(const c of [[...o.slice(0,i),...o.slice(i,j+1).reverse(),...o.slice(j+1)],[...o.slice(0,i),...o.slice(i+1,j+1),o[i],...o.slice(j+1)],[...o.slice(0,i),o[j],...o.slice(i,j),...o.slice(j+1)]]){const l=len(c);if(l<L-.5){o=c;L=l;go=true}}}}
  const was=len(q.map((_,i)=>i));if(was-L<1){toast('This is already the shortest order found.');return}
  commit(()=>setStops(t,o.slice(1,-1).map(i=>q[i])),true);toast(`Saves about ${N(was-L)} miles. Dates moved, so check the season and ferry warnings.`);
}
function select(k,jump){const f=find(k);if(!f)return;sel=k;if(jump&&(tr!==f.i&&tr>=0||view!=='plan'))tr=f.i;
  if(view!=='plan'){view='plan';location.hash='plan'}render(jump);if(low.matches)$('park').classList.add('open');else if(tr>=0)document.querySelector(`#list [data-k="${k}"]`)?.scrollIntoView({block:'nearest'})}

/* ---------- drag and drop, for mouse, touch and keyboard ---------- */
let dg=null,supp=false;
document.addEventListener('pointerdown',e=>{
  const li=e.target.closest('.st[data-k]');if(!li||e.button||dg)return;const grip=e.target.closest('.grip');
  if(!grip&&(e.pointerType==='touch'||e.target.closest('.step')))return;
  dg={k:li.dataset.k,li,x:e.clientX,y:e.clientY,on:false,id:e.pointerId};if(grip)e.preventDefault(),grip.focus({preventScroll:true});
});
function dragMove(x,y){
  dg.g.style.left=x-dg.dx+'px';dg.g.style.top=y-dg.dy+'px';dg.px=x;dg.py=y;
  document.querySelector('#tabs .over')?.classList.remove('over');dg.mark.remove();dg.to=null;
  const el=document.elementFromPoint(x,y),tab=el?.closest('#tabs [data-t]');
  if(tab&&+tab.dataset.t>=0){tab.classList.add('over');dg.to=[+tab.dataset.t,null];return}
  const ls=el?.closest('.col')?.querySelector('.dl')||el?.closest('#list')?.querySelector('.dl');if(!ls)return;
  const it=[...ls.querySelectorAll('.st[data-k]')];let j=it.findIndex(q=>{const r=q.getBoundingClientRect();return y<r.top+r.height/2});if(j<0)j=it.length;
  const at=it[j]?.previousElementSibling?.classList.contains('dr')?it[j].previousElementSibling:it[j];at?at.before(dg.mark):ls.append(dg.mark);dg.to=[+ls.dataset.list,j];
}
function autoScroll(){
  if(!dg?.on)return;const {px:x,py:y}=dg,z=46;let s=0;
  const el=document.elementFromPoint(x,y),box=el?.closest('.col')?.querySelector('.dl')||el?.closest('#list');
  if(box&&box.scrollHeight>box.clientHeight+2){const r=box.getBoundingClientRect(),t=Math.max(0,r.top),b=Math.min(innerHeight,r.bottom);s=y<t+z?-9:y>b-z?9:0;box.scrollTop+=s}
  else if(y<z)scrollBy(0,-10);else if(y>innerHeight-z)scrollBy(0,10);
  if(view==='board'){const r=$('board').getBoundingClientRect();if(x<r.left+z)$('board').scrollLeft-=12;else if(x>r.right-z)$('board').scrollLeft+=12}
  if(s)dragMove(x,y);dg.raf=requestAnimationFrame(autoScroll);
}
addEventListener('pointermove',e=>{
  if(!dg||e.pointerId!==dg.id)return;
  if(!dg.on){if(Math.hypot(e.clientX-dg.x,e.clientY-dg.y)<6)return;
    const r=dg.li.getBoundingClientRect();dg.on=true;dg.dx=dg.x-r.left;dg.dy=dg.y-r.top;dg.g=dg.li.cloneNode(true);dg.g.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));dg.g.removeAttribute('data-k');dg.g.classList.add('ghost');dg.g.style.width=r.width+'px';
    dg.mark=document.createElement('li');dg.mark.className='drop';dg.li.classList.add('lift');document.body.append(dg.g);document.body.classList.add('drag');dg.px=e.clientX;dg.py=e.clientY;dg.raf=requestAnimationFrame(autoScroll)}
  e.preventDefault();dragMove(e.clientX,e.clientY);
},{passive:false});
function dragEnd(ok){if(!dg)return;const d=dg;dg=null;if(!d.on)return;cancelAnimationFrame(d.raf);d.g.remove();d.mark.remove();d.li.classList.remove('lift');document.body.classList.remove('drag');document.querySelector('#tabs .over')?.classList.remove('over');supp=true;setTimeout(()=>supp=false,60);if(ok&&d.to)moveTo(d.k,...d.to);else render()}
addEventListener('pointerup',e=>{if(dg&&e.pointerId===dg.id)dragEnd(true)});addEventListener('pointercancel',()=>dragEnd(false));
document.addEventListener('click',e=>{if(supp){e.stopPropagation();e.preventDefault();supp=false}},true);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(dg)dragEnd(false);else if(!$('menu').hidden)menu(false);else if(ord||picking){ord=null;picking=false;render()}else $('park').classList.remove('open')}
  const g=e.target.closest?.('.grip');if(g&&/^Arrow/.test(e.key)){const k=g.closest('.st').dataset.k,f=find(k);if(!f){if(e.key==='ArrowLeft')moveTo(k,plan().trips.length-1,null);e.preventDefault();return}e.preventDefault();
    if(e.key==='ArrowUp'&&f.j)moveTo(k,f.i,f.j-1);if(e.key==='ArrowDown'&&f.j<f.t.stops.length-1)moveTo(k,f.i,f.j+2);if(e.key==='ArrowLeft'&&f.i)moveTo(k,f.i-1,null);if(e.key==='ArrowRight'&&f.i<plan().trips.length-1)moveTo(k,f.i+1,null)}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!/INPUT|TEXTAREA/.test(e.target.tagName)){e.preventDefault();e.shiftKey?swap(next,past):swap(past,next)}
});

/* ---------- clicks and fields ---------- */
const menu=o=>{$('menu').hidden=!o;$('menub').setAttribute('aria-expanded',o)};
document.addEventListener('click',e=>{
  if(!e.target.closest('.acts')||e.target.closest('#menu button'))setTimeout(()=>menu(false));
  const b=e.target.closest('button,[data-go],[data-sel],[data-miss]');if(!b)return;const D=b.dataset;
  if(D.o){cur=D.o;tr=plan().trips.length>3?-1:0;ord=null;sel=null;render(true)}
  else if(D.go){if(picking)return;if(ord){const i=ord.indexOf(D.go);i<0?ord.push(D.go):ord.splice(i);render();return}select(D.go,tr<0&&false)}
  else if(D.sel)select(D.sel,view!=='plan');
  else if(D.t!==undefined){tr=+D.t;ord=null;render(true)}
  else if(D.z)zoom(+D.z);
  else if(D.d)commit(()=>{const f=find(D.k2);f.s.d=clamp(f.s.d+ +D.d,1,60)});
  else if(D.r)commit(p=>{p.trips[tr].ret=clamp(p.trips[tr].ret+ +D.r,0,20)});
  else if(D.miss){if(!picking)addOpen(PARKS[D.miss])}
  else if(D.h!==undefined){picked=hits[D.h];showHits();pos()}
  else ACT[b.id]?.();
});
const ACT={undo:()=>swap(past,next),redo:()=>swap(next,past),menub:()=>menu($('menu').hidden),addb:()=>addOpen(),pclose:()=>$('park').classList.remove('open'),short:shortest,
  ordb:()=>{ord=[];render()},barx:()=>{const a=picking;ord=null;picking=false;render();if(a)$('add').showModal()},
  bargo:()=>{const t=plan().trips[tr],o=ord;ord=null;const before=calc(t).mi;commit(()=>setStops(t,[...o.map(k=>t.stops.find(s=>s.k===k)),...t.stops.filter(s=>!o.includes(s.k))]),true);const x=calc(plan().trips[tr]).mi-before;toast(x?`New order ${x>0?'adds':'saves'} ${N(Math.abs(x))} miles.`:'Order kept.')},
  'e-rm':()=>{const n=find(sel).s.n;commit(()=>drop(find(sel).t,sel),true);toast(n+' removed. Undo brings it back.')},
  newtrip:()=>{commit(p=>{const c=Math.max(...p.trips.map(t=>calc(t).end));p.trips.push({k:uid(),name:'New trip',start:iso(c+7),from:'home',to:'home',ret:0,stops:[]});tr=p.trips.length-1},true)},
  deltrip:()=>{commit(p=>{p.trips.splice(tr,1);tr=0},true);toast('Trip deleted. Undo brings it back.')},
  copy:()=>{const n=cl(plan());n.name=(n.name+' copy').slice(0,40);n.at=Date.now();addPlan(n);toast('Saved as a new option. Rename it under All trips.')},
  reset:()=>{const id=cur,o=PRE.find(p=>p.id===id);past.push(snap(id));next=[];if(o){P[id]=cl(o);P[id].at=Date.now()}else{delete P[id];cur='one'}ord=null;save(id);render(true);toast(o?'Back to the original plan. Undo restores your version.':'Option deleted. Undo brings it back.')},
  pick:()=>{$('add').close();picking=true;if(view!=='plan'){view='plan';location.hash='plan'}render();$('mapbox').scrollIntoView({block:'center'})},addx:()=>$('add').close(),addgo:addGo,
  exp:()=>file('national-parks-backup.json',JSON.stringify({app:'parks27',saved:iso(Date.now()/DAY),settings:SET,plans:plans()},null,1)),impb:()=>$('imp').click(),
  ics:()=>file('national-parks-2027.ics',ics()),share,linkc:async()=>{try{await navigator.clipboard.writeText($('linkt').value);toast('Link copied.')}catch{$('linkt').select();toast('Press Ctrl+C or Cmd+C to copy.')}},linkx:()=>$('linkd').close()};
function addPlan(n){n.id='c'+uid();n.order=Math.max(...plans().map(p=>p.order))+1;const m={};for(const t of n.trips){t.k=uid();for(const s of t.stops){const k=uid();m[s.k]=k;s.k=k}}const b={};for(const [k,v] of Object.entries(n.books||{})){const i=k.lastIndexOf('-');b[k==='pass'?k:(m[k.slice(0,i)]||k.slice(0,i))+k.slice(i)]=v}n.books=b;past.push({id:n.id,v:null});next=[];P[n.id]=n;cur=n.id;tr=n.trips.length>3?-1:0;sel=null;ord=null;save(cur);render(true)}
document.addEventListener('change',e=>{
  const i=e.target.id,v=e.target.value,D=e.target.dataset;
  if(i==='imp'){const f=e.target.files[0];if(f)f.text().then(load);e.target.value='';return}
  if(D.b)return commit(p=>{(p.books??={})[D.b]={ref:'',...p.books[D.b],done:e.target.checked}});
  if(D.ref)return commit(p=>{(p.books??={})[D.ref]={done:!!v.trim(),...p.books[D.ref],ref:v.trim()}});
  if(i.startsWith('set-')){if(+v>0||v==='0'&&!/mpg|max/.test(i)){SET[i.slice(4)]=+v;save('settings');render()}else setVals();return}
  if(i==='pn')commit(p=>{p.name=v.trim()||p.name});
  else if(i==='tn')commit(p=>{p.trips[tr].name=v.trim()||p.trips[tr].name});
  else if(i==='ts'){if(v)commit(p=>{p.trips[tr].start=v});else render()}
  else if(i==='tf'||i==='tt')commit(p=>{const t=p.trips[tr],s=t.stops[0];t[i==='tf'?'from':'to']=v;if(i==='tf'&&s){delete s.mi;delete s.hr;s.t=autoT(pt(v),s)}},true);
  else if(i==='at'){posList();pos()}else if(i==='ap')pos();
  else if(i==='e-tr'){const k=sel;moveTo(k,+v,null);tr=+v;render(true)}
  else if(i==='e-a'){if(!v)return render();const f=find(sel),n=toD(v)-calc(f.t).rows[f.j].a;commit(()=>{if(!f.j)f.t.start=iso(toD(f.t.start)+n);else{const q=f.t.stops[f.j-1],w=Math.min(60,Math.max(1,q.d+n));if(w-q.d!==n)toast(q.n+' is already down to one day, so that is the earliest arrival.');q.d=w}})}
  else if(i.startsWith('e-'))commit(()=>{const f=find(sel),s=f.s;if(i==='e-n')s.n=v.trim()||s.n;if(i==='e-note')s.note=v.trim();if(i==='e-d')s.d=clamp(v,1,60);if(i==='e-t')s.t=clamp(v,0,14);
    if(i==='e-mi'||i==='e-hr'){const l=leg(f.t.stops[f.j-1]||pt(f.t.from),s);s.mi??=l.mi;s.hr??=l.hr;if(i==='e-mi')s.mi=clamp(v,0,9999);else s.hr=num(v,0,200,0)}});
});

/* ---------- add a stop ---------- */
const POOL=[...Object.values(PARKS).map(p=>({...p,tag:SEEN.includes(p.id)?'National park, already visited':'National park'})),...CITIES.map(c=>({...c,tag:'Town'}))];
function showHits(){
  const q=$('q').value.trim().toLowerCase();
  if(q)hits=POOL.filter(p=>p.n.toLowerCase().includes(q)).sort((a,b)=>b.n.toLowerCase().startsWith(q)-a.n.toLowerCase().startsWith(q)).slice(0,30);
  else{const used=new Set(plan().trips.flatMap(t=>t.stops.map(s=>s.id)));hits=POOL.slice(0,52).filter(p=>!used.has(p.id))}
  if(picked&&!hits.includes(picked))hits=[picked,...hits];
  $('hits').innerHTML=hits.map((p,i)=>`<button data-h="${i}" aria-pressed="${p===picked}">${E(p.n)} <span class="m">${E(p.tag||'')}</span></button>`).join('')||'<p class="m">Nothing matches. Choose a point on the map instead, then name it.</p>';
}
function posList(){const t=plan().trips[$('at').value];$('ap').innerHTML='<option value="b">Fewest added miles</option>'+[pt(t.from),...t.stops].map((s,i)=>`<option value="${i}">After ${E(s.n)}</option>`).join('')}
function pos(){
  $('addgo').disabled=!picked;if(!picked){$('addn').textContent='';return}
  const t=plan().trips[$('at').value];let j=$('ap').value,x;if(j==='b')[j,x]=best(t,picked);else{j=+j;const a=t.stops[j-1]||pt(t.from),z=t.stops[j]||pt(t.to);x=leg(a,picked).mi+leg(picked,z).mi-leg(a,z).mi}
  $('addn').textContent=`Goes after ${(t.stops[j-1]||pt(t.from)).n}, adding about ${N(Math.max(0,x))} miles. Later dates move to fit.`;return j;
}
function addOpen(p){picked=p?POOL.find(x=>x.id===p.id):null;$('q').value='';$('ad').value=1;$('at').innerHTML=plan().trips.map((t,i)=>`<option value="${i}">${E(t.name)}</option>`).join('');
  let b=Math.max(0,tr);if(picked&&(tr<0||view!=='plan')){let c=1/0;plan().trips.forEach((t,i)=>{const x=best(t,picked)[1];if(x<c){c=x;b=i}})}$('at').value=b;posList();showHits();pos();$('add').showModal()}
function addGo(){const j=pos(),i=+$('at').value,s={...mk(picked),d:clamp($('ad').value,1,60)||1};$('add').close();commit(p=>{insert(p.trips[i],j,s);tr=i;sel=s.k},true);if(view==='plan')document.querySelector(`#list [data-k="${s.k}"]`)?.scrollIntoView({block:'center'})}
$('q').addEventListener('input',()=>{picked=null;showHits();pos()});
const at=e=>{const r=$('map').getBoundingClientRect(),k=Math.max(vb[2]/r.width,vb[3]/r.height);return [vb[0]+vb[2]/2+(e.clientX-r.left-r.width/2)*k,vb[1]+vb[3]/2+(e.clientY-r.top-r.height/2)*k]};
$('map').addEventListener('click',e=>{if(!picking)return;const g=unproj(...at(e)),near=CITIES.map(c=>[(c.lat-g.lat)**2+((c.lon-g.lon)*.78)**2,c.n]).sort((a,b)=>a[0]-b[0])[0][1];picked={n:'Near '+near,lat:+g.lat.toFixed(3),lon:+g.lon.toFixed(3),tag:'Point on the map'};picking=false;render();$('q').value='';showHits();pos();$('add').showModal()});
let pan=null;$('map').addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'&&!picking&&!e.target.closest('g'))pan=at(e)});
addEventListener('pointermove',e=>{if(!pan)return;const q=at(e);vb[0]-=q[0]-pan[0];vb[1]-=q[1]-pan[1];$('map').setAttribute('viewBox',vb.join(' '))});
addEventListener('pointerup',()=>{if(pan){pan=null;drawMap()}});

/* ---------- files, links ---------- */
let dl=null;if(HOSTED){for(const i of ['exp','ics'])$(i).hidden=true;$('share').hidden=true;claude.use('downloads').then(d=>{dl=d;if(d)for(const i of ['exp','ics'])$(i).hidden=false}).catch(()=>{})}
async function file(filename,data){
  if(HOSTED){try{await dl.save({filename,data})}catch{toast('The file was not saved.')}return}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:filename.endsWith('ics')?'text/calendar':'application/json'}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
function ics(){
  const x=s=>String(s).replace(/[\\;,]/g,'\\$&').replace(/\n/g,'\\n'),d=n=>iso(n).replace(/-/g,''),ev=[];
  const add=(id,a,b,s,t)=>ev.push(`BEGIN:VEVENT\r\nUID:${id}-${cur}@parks27\r\nDTSTAMP:${d(Math.floor(Date.now()/DAY))}T000000Z\r\nDTSTART;VALUE=DATE:${d(a)}\r\nDTEND;VALUE=DATE:${d(b)}\r\nSUMMARY:${x(s)}\r\nDESCRIPTION:${x(t)}\r\nEND:VEVENT`);
  for(const t of plan().trips)for(const r of calc(t).rows){add(r.s.k,r.a,r.b+1,r.s.n,t.name+(r.s.note?'. '+r.s.note:''));for(const p of permits(r))if(p.ok&&!p.b.done&&p.o.d!==null)add(p.k,p.o.d,p.o.d+1,'Book: '+p.p.n+' ('+r.s.n+')',p.p.how)}
  return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//parks27//EN\r\n${ev.join('\r\n')}\r\nEND:VCALENDAR\r\n`;
}
function load(txt){
  let d;try{d=JSON.parse(txt)}catch{}const ps=(Array.isArray(d?.plans)?d.plans:[]).map(clean).filter(Boolean);
  if(!ps.length){toast('That file is not a planner backup.');return}
  for(const p of ps){past.push(snap(p.id));p.at=Date.now();P[p.id]=p;save(p.id)}next=[];if(d.settings){loadSet(d.settings);save('settings')}if(!P[cur])cur='one';sel=null;ord=null;render(true);toast(`Loaded ${pl(ps.length,'option')}. Undo steps back one at a time.`);
}
const pipe=async(b,s)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());
async function share(){
  try{const z=await pipe(new TextEncoder().encode(JSON.stringify(plan())),new CompressionStream('deflate-raw'));let s='';for(const c of z)s+=String.fromCharCode(c);
    $('linkt').value=location.href.split('#')[0]+'#s='+btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');$('linkd').showModal()}catch{toast('This browser can\'t make share links. Use the backup file instead.')}
}
async function fromLink(){
  const h=location.hash;if(!h.startsWith('#s='))return;history.replaceState(null,'','#plan');
  try{const s=atob(h.slice(3).replace(/-/g,'+').replace(/_/g,'/')),p=clean(JSON.parse(new TextDecoder().decode(await pipe(Uint8Array.from(s,c=>c.charCodeAt(0)),new DecompressionStream('deflate-raw')))));if(!p)throw 0;
    p.name=('Shared: '+p.name).slice(0,40);p.at=Date.now();addPlan(p);toast('Shared plan added as a new option.')}catch{toast('That share link is incomplete. Ask for it again.')}
}

/* ---------- start ---------- */
$('set').innerHTML=[['mpg','Miles per gallon',1],['gas','Gas, $ per gallon',.05],['bed','Lodging, $ per night',5],['food','Food for two, $ per day',5],['max','Most driving hours in a day',.5],['local','Miles around each stop per day',5]].map(([k,n,s])=>`<label>${n}<input id="set-${k}" type="number" min="${k==='mpg'||k==='max'?1:0}" step="${s}" value="${SET[k]}"></label>`).join('');
const route=()=>{const v=location.hash.slice(1);view=VIEWS[v]?v:'plan';ord=null;picking=false;render(true)};
addEventListener('hashchange',()=>{if(location.hash.startsWith('#s='))fromLink();else if(location.hash.slice(1)!==view)route()});
const ro=new ResizeObserver(()=>{if(!dg){vb=null;drawMap()}});ro.observe($('map'));
window.claude?.hot?.snapshot?.(()=>({cur,tr,sel}));
const start=d=>{let u=d;if(!u?.cur)try{u=JSON.parse(localStorage.getItem('parks27ui')||'null')}catch{}
  const link=location.hash.startsWith('#s=');view=VIEWS[location.hash.slice(1)]?location.hash.slice(1):'plan';if(!HOSTED&&u?.cur){cur=u.cur;tr=+u.tr;sel=u.sel}else if(u?.cur&&P[u.cur]){cur=u.cur;tr=+u.tr;sel=u.sel}
  if(!P[cur]&&HOSTED)cur='one';if(P[cur]){if(!(tr<P[cur].trips.length))tr=0;if(!sel)sel=P[cur].trips[Math.max(0,tr)]?.stops[0]?.k||null;render(true)}
  boot();if(link)fromLink()};
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data);
if(!HOSTED&&location.protocol==='https:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
