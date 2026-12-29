{
const $=i=>document.getElementById(i),E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),cl=o=>JSON.parse(JSON.stringify(o)),N=n=>Math.round(n).toLocaleString('en-US'),uid=()=>Math.random().toString(36).slice(2,9),col=i=>`var(--t${i%8})`,pl=(n,w)=>n+' '+w+(n===1?'':'s'),M='JFMAMJJASOND';
const HOSTED=!!window.claude?.use;   // true only inside Claude, where edits are shared through its database
let P=Object.fromEntries(PRE.map(p=>[p.id,cl(p)])),cur='one',tr=0,sel=null,view='plan',past=[],next=[],db=null,live=false,vb=null,picked=null,ord=null,picking=false,hits=[],filt='all',keep=0;
const setView=v=>{if(v===view)return;if(v==='draft'){keep=tr;tr=0}else if(view==='draft')tr=keep;view=v;ord=null;picking=false;vb=null;if(location.hash.slice(1)!==v)location.hash=v};
const blank=()=>({id:'draft',name:'Free draft',order:-1,trips:[{k:'draft0',name:'Leg 1',start:'2027-05-01',ret:0,from:'home',to:'home',stops:[]}]});
P.draft=blank();
// Words: a trip is a whole year's plan (P[id]). Its parts, held in p.trips, are shown as legs. P.draft is the free draft.
const pid=()=>view==='draft'?'draft':cur,plan=()=>P[pid()],plans=()=>Object.values(P).filter(p=>p.id!=='draft'&&!p.gone).sort((a,b)=>a.order-b.order),first=()=>plans()[0].id,low=matchMedia('(max-width:1000px)');

/* ---------- checks anything loaded from a file, link or shared storage ---------- */
const num=(v,a,b,d)=>{v=+v;return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d},key=k=>/^[\w-]{1,40}$/.test(k)?k:uid();
function clean(p){
  if(!p||!Array.isArray(p.trips)||!p.trips.length)return null;
  const o={id:key(p.id),name:String(p.name||'Imported').slice(0,40),order:num(p.order,0,999,50),at:num(p.at,0,1e15,0),books:{},trips:p.trips.slice(0,30).map(t=>({k:key(t.k),name:String(t.name||'Leg').slice(0,50),start:/^\d{4}-\d\d-\d\d$/.test(t.start)&&!isNaN(toD(t.start))?t.start:'2027-05-01',ret:Math.round(num(t.ret,0,20,0)),from:PTS[t.from]?t.from:'home',to:PTS[t.to]?t.to:'home',
    stops:(Array.isArray(t.stops)?t.stops:[]).slice(0,120).map(s=>{const r={k:key(s.k),id:key(s.id),n:String(s.n||'Stop').slice(0,60),lat:num(s.lat,15,72,39),lon:num(s.lon,-170,-60,-98),d:Math.round(num(s.d,1,60,1)),t:Math.round(num(s.t,0,14,0)),note:String(s.note||'').slice(0,500)};if(s.mi!=null)r.mi=num(s.mi,0,9999,0);if(s.hr!=null)r.hr=num(s.hr,0,200,0);return r})}))};
  for(const [k,v] of Object.entries(p.books||{}).slice(0,400))if(/^[\w-]{1,60}$/.test(k))o.books[k]={done:!!v?.done,ref:String(v?.ref||'').slice(0,60)};
  if(p.gone)o.gone=true;
  return o;
}

/* ---------- map ---------- */
const A={s1:Math.sin(rad(29.5)),s2:Math.sin(rad(45.5))};A.n=(A.s1+A.s2)/2;A.c=1+A.s1*(2*A.n-A.s1);A.r0=Math.sqrt(A.c)/A.n;
const raw=(l,f)=>{const r=Math.sqrt(A.c-2*A.n*Math.sin(f))/A.n;return [r*Math.sin(l*A.n),A.r0-r*Math.cos(l*A.n)]},C0=raw(rad(-.6),rad(38.7));
const proj=p=>{const [x,y]=raw(rad(p.lon+96),rad(p.lat));return [487.5+1300*(x-C0[0]),305-1300*(y-C0[1])]};
const unproj=(X,Y)=>{const x=(X-487.5)/1300+C0[0],y=A.r0-((305-Y)/1300+C0[1]);return {lon:Math.atan2(x,y)/A.n*180/Math.PI-96,lat:Math.asin((A.c-(x*x+y*y)*A.n*A.n)/(2*A.n))*180/Math.PI}};
let fitW=0;
const ends=t=>[pt(t.from),...t.stops,pt(t.to)];
function fit(){
  const W=$('map').clientWidth||900,H=$('map').clientHeight||W/1.75,ts=tr<0?plan().trips:[plan().trips[tr]],q=ts.flatMap(ends).map(proj);
  if(tr<0||view==='draft'||!plan().trips[tr].stops.length)q.push([0,10],[975,600]);
  const xs=q.map(a=>a[0]),ys=q.map(a=>a[1]),a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys);
  const k=Math.max((b-a)/(W-Math.min(170,W*.3)),(d-c)/(H-125),260/W);   // leaves room for labels and the buttons along the bottom
  fitW=W*k;vb=[(a+b)/2-W*k/2,(c+d)/2-(H-45)*k/2,W*k,H*k];
}
// Places as many names as fit without covering dots, buttons or each other.
function names(labs,boxes,u){
  const box=id=>{const r=$(id).getBoundingClientRect(),m=$('map').getBoundingClientRect();if(r.width)boxes.push([vb[0]+(r.left-m.left)*u,vb[1]+(r.top-m.top)*u,vb[0]+(r.right-m.left)*u,vb[1]+(r.bottom-m.top)*u])};box('zoom');box('mtools');box('bar');
  let tx='';for(const [a,s] of labs.sort((x,y)=>x[2]-y[2])){const w=s.length*6.9*u,H=14*u,z=15*u;
    for(const [x,y] of [[a[0]+z,a[1]+4*u],[a[0]-z-w,a[1]+4*u],[a[0]-w/2,a[1]-16*u],[a[0]-w/2,a[1]+26*u]]){const b=[x,y-H+3*u,x+w,y+3*u];
      if(b[0]<vb[0]||b[2]>vb[0]+vb[2]||b[1]<vb[1]||b[3]>vb[1]+vb[3]||boxes.some(o=>o[0]<b[2]&&o[2]>b[0]&&o[1]<b[3]&&o[3]>b[1]))continue;
      boxes.push(b);tx+=`<text x="${x}" y="${y}" style="font-size:${13*u}px;stroke-width:${3*u}px">${E(s)}</text>`;break}}
  return tx;
}
function drawMap(){
  if(view!=='plan'&&view!=='draft')return;$('gmap').hidden=!gm;$('map').toggleAttribute('hidden',!!gm);$('zoom').hidden=!!gm;if(gm){gdraw();return}const W=$('map').clientWidth;if(!W)return;if(!vb)fit();const u=vb[2]/W;$('map').setAttribute('viewBox',vb.join(' '));$('map').style.touchAction=vb[2]<fitW*.97?'none':'pan-y';if(view==='draft'){draftMap(u);return}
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
  $('map').innerHTML=h+dots+names(labs,boxes,u);
}
let gm=null;   // the Google map, once loaded
// Free draft: every park is a dot. Dots that would overlap are nudged apart so each can be clicked.
function draftMap(u){
  const t=plan().trips[0],at={};for(const k in PARKS)at[k]=proj(PARKS[k]);const ks=Object.keys(at),sm=vb[2]/u<600,gap=(sm?13:19)*u;
  for(let n=0;n<40;n++)for(let i=0;i<ks.length;i++)for(let j=i+1;j<ks.length;j++){const a=at[ks[i]],b=at[ks[j]],dx=b[0]-a[0]||.01,dy=b[1]-a[1],d=Math.hypot(dx,dy);if(d<gap){const m=(gap-d)/2/d;a[0]-=dx*m;a[1]-=dy*m;b[0]+=dx*m;b[1]+=dy*m}}
  const xy=p=>at[p.id]||proj(p),l=ends(t).map(xy),box=[],lab=[];let h=`<path d="${LAND}" fill="var(--land)"/><path d="${LINES}" fill="none" stroke="var(--edge)" stroke-width="${u}"/>`;
  if(t.stops.length)h+=`<path d="M${l.slice(0,-1).map(a=>a.join()).join('L')}" fill="none" stroke="var(--t0)" stroke-width="${3*u}" stroke-linejoin="round"/><path d="M${l.at(-2).join()}L${l.at(-1).join()}" stroke="var(--t0)" stroke-width="${2*u}" stroke-dasharray="${6*u} ${6*u}"/>`;
  for(const k of ks){const j=t.stops.findIndex(s=>s.id===k),a=at[k],on=j>=0,r=(on?sm?10:13:sm?5.5:8)*u,seen=SEEN.includes(k);box.push([a[0]-r,a[1]-r,a[0]+r,a[1]+r]);lab.push([a,PARKS[k].n,on?0:seen?2:1]);
    h+=`<g class="dot" ${on?`data-go="${t.stops[j].k}"`:`data-miss="${k}"`} data-p="${k}" tabindex="0" role="button" aria-label="${on?'Remove':'Add'} ${E(PARKS[k].n)}"><circle cx="${a[0]}" cy="${a[1]}" r="${Math.max(r,(sm?7:11)*u)}" fill="transparent"/><circle cx="${a[0]}" cy="${a[1]}" r="${r}" fill="${on?'var(--t0)':seen?'var(--mute)':'var(--dot)'}" stroke="var(--card)" stroke-width="${2*u}"/>${on?`<text class="no" x="${a[0]}" y="${a[1]+4.5*u}" style="font-size:${12.5*u}px">${j+1}</text>`:''}</g>`}
  t.stops.forEach((s,j)=>{if(PARKS[s.id])return;const a=proj(s);h+=`<g class="dot" data-go="${s.k}"><title>${E(s.n)}</title><circle cx="${a[0]}" cy="${a[1]}" r="${12*u}" fill="var(--t0)" stroke="var(--card)" stroke-width="${2*u}"/><text class="no" x="${a[0]}" y="${a[1]+4.5*u}" style="font-size:${12*u}px">${j+1}</text></g>`;lab.push([a,s.n,0])});
  const hm=proj(PTS.home),g=7*u;box.push([hm[0]-g,hm[1]-g,hm[0]+g,hm[1]+g]);h+=`<rect x="${hm[0]-g}" y="${hm[1]-g}" width="${2*g}" height="${2*g}" fill="var(--ink)" stroke="var(--card)" stroke-width="${1.5*u}" pointer-events="none"/>`;lab.push([hm,'Indianapolis',0]);
  $('map').innerHTML=h+names(lab,box,u);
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
const PASS='https://www.recreation.gov/pass';
const maps=(a,b)=>`https://www.google.com/maps/dir/?api=1&origin=${a.lat},${a.lon}&destination=${b.lat},${b.lon}`;

function header(){
  const y0=toD('2027-01-01');
  const L=plans(),dr=view==='draft';$('opts').innerHTML=L.map(p=>{const s=stats(p);return `<div class="ow"><button class="opt" data-o="${E(p.id)}" aria-pressed="${!dr&&p.id===cur}"><b>${E(p.name)}</b><span>${pl(p.trips.length,'leg')}, ${pl(s.days,'day')}</span><br><span>${N(s.mi)} miles</span><span class="yr">${p.trips.map(t=>{const c=calc(t),a=Math.max(0,(c.start-y0)/365*100),b=Math.min(100,(c.end+1-y0)/365*100);return b>a?`<i style="left:${a}%;width:${b-a}%"></i>`:''}).join('')}</span></button>${L.length>1?`<button class="ox" data-x="${E(p.id)}" aria-label="Delete ${E(p.name)}" title="Delete this trip">×</button>`:''}</div>`}).join('')+'<button class="opt add" id="newplan"><b>+ New trip</b><span>Start from scratch</span></button>';
  for(const a of $('nav').children)a.hash==='#'+view?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');
  $('undo').disabled=!past.length;$('redo').disabled=!next.length;const own=!PRE.some(p=>p.id===cur);$('copy').hidden=$('ren').hidden=dr;$('reset').hidden=dr||own;$('share').hidden=dr||HOSTED;$('ics').hidden=dr||HOSTED&&!dl;$('back').hidden=!PRE.some(p=>P[p.id]?.gone);
}
const figs=s=>$('figs').innerHTML=[[s.days,'days'],[s.wk,'weekdays'],[N(s.mi),'miles'],[N(s.hr),'hours driving'],[s.parks.size,'new parks']].map(a=>`<div><b>${a[0]}</b><span>${a[1]}</span></div>`).join('');

/* ---------- plan view ---------- */
function planView(){
  const p=plan(),dr=view==='draft';
  $('tabs').innerHTML=dr?'<div><h2>Free draft</h2><p>Click any park on the map to add it as your next stop. Click it again to take it off. Zoom in where parks sit close together.</p></div>':`<button class="b" data-t="-1" aria-pressed="${tr<0}">All legs</button>`+p.trips.map((t,i)=>`<button class="b" data-t="${i}" aria-pressed="${i===tr}"><i style="background:${col(i)}"></i>${E(t.name)}</button>`).join('')+'<button class="b" id="newtrip">+ Add leg</button>';
  $('mtools').hidden=!!ord||picking||tr<0||p.trips[tr].stops.length<(dr?1:3);$('ordb').hidden=dr;$('short').hidden=p.trips[Math.max(0,tr)].stops.length<3;
  $('bar').hidden=!ord&&!picking;$('bargo').hidden=!ord;$('map').classList.toggle('pick',picking);
  if(ord){const n=p.trips[tr].stops.length;$('bart').textContent=ord.length<n?`Click stops in the order you want. ${ord.length} of ${n} picked. Any you skip go last.`:'All stops picked.';$('bargo').disabled=!ord.length}
  else if(picking)$('bart').textContent='Click the map where the stop should go.';
  if(tr<0){
    $('list').innerHTML=`<label style="margin-bottom:8px">Trip name<input id="pn" maxlength="40" value="${E(p.name)}"></label>${p.trips.map((t,i)=>{const c=calc(t);return `<div class="st" style="grid-template-columns:34px minmax(0,1fr) auto;padding-left:8px"><span class="num" style="background:${col(i)}">${i+1}</span><button class="nm" data-t="${i}"><b>${E(t.name)}</b><span>${span(c.start,c.end)}: ${pl(c.days,'day')}, ${pl(t.stops.length,'stop')}, ${N(c.mi)} miles</span></button><button class="b" data-t="${i}">Open</button></div>`}).join('')}`;
    figs(stats(p));return;
  }
  const t=p.trips[tr],c=calc(t),pts=Object.values(PTS).map(x=>[x.id,x.n]),wasOpen=$('thead')?.open;
  $('list').innerHTML=`<details id="thead"${wasOpen?' open':''}><summary><b>${span(c.start,c.end)}</b><br><span class="m">${pl(c.days,'day')}, ${pl(c.wk,'weekday')}. ${dr?'Change dates and start point':'Change dates and leg details'}</span></summary><div class="g">${dr?'':`<label>Leg name<input id="tn" maxlength="50" value="${E(t.name)}"></label>`}<label>Leave on<input id="ts" type="date" value="${t.start}"></label><label>Start from${pick1('tf',t.from,pts)}</label><label>Finish at${pick1('tt',t.to,pts)}</label></div></details>${dr?`<div class="row dsave"><button class="b go" id="dsave"${t.stops.length?'':' disabled'}>Save as a trip</button><button class="b" id="dclear"${t.stops.length?'':' disabled'}>Clear draft</button></div>`:''}
  <ol class="dl" data-list="${tr}">${c.rows.map(r=>{const s=r.s,ck=checks(r).filter(x=>x.l&&x.m.length&&!/season|closed or severe/.test(x.m)),hot=r.l.hr/r.l.days>SET.max+.01,q=season(r),b=todo(r),a=t.stops[r.i-1]||pt(t.from);
    return `<li class="dr${hot?' hot':''}">${N(r.l.mi)} mi, ${r.l.hr} hrs${s.t?`, ${pl(s.t,'driving day')}`:''}${hot?'. Too far for one day':''} <a href="${maps(a,s)}" target="_blank" rel="noopener">Directions</a></li><li class="st${sel===s.k?' on':''}" data-k="${s.k}"><button class="grip" id="g-${s.k}" aria-label="Move ${E(s.n)}. Use the arrow keys."></button><span class="th">${ART(s.id)}<b style="background:${col(tr)}">${r.i+1}</b></span><button class="nm" data-sel="${s.k}"><b>${E(s.n)}</b><span>${dow(r.a)}, ${span(r.a,r.b)}</span></button><span class="step"><button class="b" id="m-${s.k}" data-d="-1" data-k2="${s.k}" aria-label="One day less at ${E(s.n)}"${s.d<2?' disabled':''}>−</button><output aria-label="days">${s.d}d</output><button class="b" id="p-${s.k}" data-d="1" data-k2="${s.k}" aria-label="One day more at ${E(s.n)}">+</button></span><span class="tags">${seasonTag(q)}${b?`<span class="tg w">${b} to book</span>`:''}${ck.some(x=>x.l===2&&!/hours a day/.test(x.m))?'<span class="tg x">Date problem</span>':''}<button class="rm" id="x-${s.k}" data-rm="${s.k}" aria-label="Remove ${E(s.n)}">Remove</button></span></li>`}).join('')}</ol>
  ${t.stops.length?`<p class="dr${c.back.hr/c.back.days>SET.max?' hot':''}">${N(c.back.mi)} mi, ${c.back.hr} hrs</p><div class="st" style="grid-template-columns:minmax(0,1fr) auto;padding-left:12px"><span><b>${E(pt(t.to).n)}</b><br><span class="m">${t.ret?'Back '+dow(c.end)+' '+md(c.end):'Same day as the last stop'}</span></span><span class="step"><button class="b" id="rm" data-r="-1" aria-label="One day less to get back"${t.ret?'':' disabled'}>−</button><output>${t.ret}d</output><button class="b" id="rp" data-r="1" aria-label="One day more to get back">+</button></span></div>`:`<p style="padding:16px 4px">${dr?'No stops yet. Click a park on the map to begin.':'No stops yet. Add the first one.'}</p>`}
  <p style="padding-top:12px"><button class="b${dr?'':' go'}" id="addb">${dr?'Add a town or park by name':'Add a stop'}</button>${!dr&&p.trips.length>1?' <button class="b" id="deltrip" style="color:var(--bad)">Delete this leg</button>':''}</p>`;
  figs({...c,parks:new Set(t.stops.map(s=>s.id).filter(k=>TODO.includes(k)))});
}
function parkView(){
  const f=sel&&find(sel);if(!f){sel=null;$('park').classList.remove('open');$('park').innerHTML='<p>Choose a stop in the list to see its season, closures, passes and permits.</p>';return}
  const r=calc(f.t).rows[f.j],s=f.s,I=INFO[s.id],K=PARKS[s.id],you=new Set();for(let d=r.a;d<=r.b;d++)you.add(mon(d));
  const strip=(lab,str,c,names)=>`<span>${lab}</span>${[...str].map((v,i)=>`<i class="${c}${v}${you.has(i)?' you':''}" title="${names[v]}">${M[i]}</i>`).join('')}`;
  const ck=checks(r).filter(x=>x.l||/Queen IV/.test(x.m)),pm=permits(r);
  $('park').innerHTML=`<header>${ART(s.id,'hero')}<div style="flex:1"><h2>${E(s.n)}</h2><p>${dow(r.a)} ${md(r.a)}${r.b>r.a?' to '+dow(r.b)+' '+md(r.b):''}, stop ${f.j+1}${view==='draft'?' of your draft':' on '+E(f.t.name)}</p></div><button class="b" id="pclose">Close</button></header>
  <div class="ed"><label>Arrive<input id="e-a" type="date" value="${iso(r.a)}"></label><label>Days here<input id="e-d" type="number" min="1" max="60" value="${s.d}"></label><label>Driving days before<input id="e-t" type="number" min="0" max="14" value="${s.t}"></label><label>Leg${pick1('e-tr',f.i,plan().trips.map((x,i)=>[i,x.name]))}</label><label class="w">Your notes<textarea id="e-note" rows="2" maxlength="500" placeholder="Lodging, hikes, reminders">${E(s.note)}</textarea></label><details class="w"><summary>More settings</summary><div class="ed" style="padding:8px 0 0;margin:0"><label>Name<input id="e-n" maxlength="60" value="${E(s.n)}"></label><label>Miles to here<input id="e-mi" type="number" min="0" value="${r.l.mi}"></label><label>Hours to here<input id="e-hr" type="number" min="0" step=".25" value="${r.l.hr}"></label></div></details><button class="b w" id="e-rm" style="color:var(--bad);justify-self:start">Remove this stop</button></div>
  ${ck.length?`<ul style="padding:0;list-style:none;margin-top:12px;display:grid;gap:6px">${ck.map(x=>`<li><span class="tg ${x.l===2?'x':x.l?'w':''}">${x.l===2?'Fix':x.l?'Watch':'Good'}</span> ${E(x.m)}</li>`).join('')}</ul>`:''}
  ${I?`<div class="pg"><div class="w"><h3>When to go</h3><div class="mos">${strip('Season',K.s,'s',['Closed or severe','Poor','Good','Best'])}${strip('Crowds',I.c,'c',['Closed','Quiet','Steady','Busy'])}</div><p class="key"><span><i class="s3"></i>Best</span><span><i class="s2"></i>Good</span><span><i class="s1"></i>Poor</span><span><i class="s0"></i>Closed or severe</span><span><i class="c1"></i>Quiet</span><span><i class="c2"></i>Steady</span><span><i class="c3"></i>Busy</span><span>Outlined months are yours</span></p></div>
  <div><h3>Don't miss</h3><ul>${I.hi.split(', ').map(x=>`<li>${E(x[0].toUpperCase()+x.slice(1))}</li>`).join('')}</ul></div>
  <div><h3>Closures and limits</h3>${I.cl.length?`<ul>${I.cl.map(x=>`<li>${E(x)}</li>`).join('')}</ul>`:'<p>None noted.</p>'}</div>
  <div class="w"><h3>Passes and permits</h3><div class="pm"><b>Entrance</b><p>${I.fee==='pass'?`The annual pass covers the entrance fee. <a href="${PASS}" target="_blank" rel="noopener">Buy the pass</a>`:I.fee==='free'?'No entrance fee.':E(I.fee)}</p></div>${pm.map(x=>`<div class="pm"><b>${E(x.p.n)}</b><span class="tg ${!x.ok?'':x.p.need?'w':''}">${!x.ok?'Not needed on your dates':x.p.need?'Needed':'For this activity'}</span><p>${E(x.p.cost)}. ${E(x.p.how)}</p><p><a class="buy" href="${x.p.url}" target="_blank" rel="noopener">${E(x.p.go)}</a></p>${x.ok?`<label style="display:flex;align-items:center;gap:8px;margin-top:6px;color:var(--ink)"><input type="checkbox" id="bp-${x.k}" data-b="${x.k}"${x.b.done?' checked':''}>${x.b.done?'Booked':'Mark as booked'}<span class="m">${x.b.done?'':x.o.txt}</span></label>`:''}</div>`).join('')||'<div class="pm"><p>No permits or timed tickets needed for a normal visit.</p></div>'}</div></div>
  <p class="m" style="margin-top:12px">Checked ${CHECKED}. Season and crowd ratings are planning judgments. <a href="${NPS(s.id)}" target="_blank" rel="noopener">Confirm on the official park page</a></p>`:''}`;
}

/* ---------- board, bookings, compare, calendar ---------- */
function board(){
  const p=plan(),used=new Set(p.trips.flatMap(t=>t.stops.map(s=>s.id))),x0=$('board').scrollLeft,ys=[...document.querySelectorAll('#board .dl')].map(e=>e.scrollTop);
  const card=(k,n,sub,id)=>`<li class="st" data-k="${k}"><button class="grip" id="b-${k}" aria-label="Move ${E(n)}. Use the arrow keys."></button><span class="th">${ART(id)}</span><button class="nm" ${k.startsWith('new:')?`data-miss="${k.slice(4)}"`:`data-sel="${k}"`}><b>${E(n)}</b><span>${sub}</span></button>${k.startsWith('new:')?'':`<button class="bx" id="y-${k}" data-rm="${k}" aria-label="Remove ${E(n)}" title="Remove">×</button>`}</li>`;
  $('board').innerHTML=p.trips.map((t,i)=>{const c=calc(t);return `<div class="col" style="--c:${col(i)}"><h3>${E(t.name)}</h3><p class="m">${span(c.start,c.end)}: ${pl(c.days,'day')}, ${N(c.mi)} mi</p><ol class="dl" data-list="${i}">${c.rows.map(r=>card(r.s.k,r.s.n,span(r.a,r.b)+', '+pl(r.s.d,'day'),r.s.id)).join('')}</ol></div>`}).join('')
  +`<div class="col" style="--c:var(--mute)"><h3>Not on this trip</h3><p class="m">Drag a park here to take it off, or out to add it.</p><ol class="dl" data-list="-1">${TODO.filter(k=>!used.has(k)).map(k=>card('new:'+k,PARKS[k].n,'Not scheduled',k)).join('')}</ol></div><button class="b" id="newtrip" style="flex:none">+ Add leg</button>`;
  $('board').scrollLeft=x0;document.querySelectorAll('#board .dl').forEach((e,i)=>e.scrollTop=ys[i]||0);
}
function bookings(){
  const p=plan(),rows=p.trips.flatMap(t=>calc(t).rows),it=rows.flatMap(r=>permits(r).filter(x=>x.ok).map(x=>({...x,r}))).sort((a,b)=>(a.o.d??1e9)-(b.o.d??1e9)||a.r.a-b.r.a);
  const need=it.filter(x=>x.p.need),opt=it.filter(x=>!x.p.need),ps=p.books?.pass||{},dn=it.filter(x=>x.b.done).length+(ps.done?1:0),cov=new Set(rows.filter(r=>INFO[r.s.id]?.fee==='pass').map(r=>r.s.id)).size;
  const row=x=>`<div class="bk${x.b.done?' done':''}"><input type="checkbox" id="bk-${x.k}" data-b="${x.k}" aria-label="${E(x.p.n)} booked"${x.b.done?' checked':''}><div><b>${E(x.p.n)}</b><p><button class="lk" data-sel="${x.r.s.k}">${E(x.r.s.n)}</button>, ${span(x.r.a,x.r.b)}</p><p class="m">${E(x.p.how)}</p></div><div><span class="tg${x.o.now&&!x.b.done?' x':''}">${x.b.done?'Booked':x.o.txt}</span><p style="margin:4px 0 6px">${E(x.p.cost)}</p><a class="buy" href="${x.p.url}" target="_blank" rel="noopener" aria-label="${E(x.p.go+': '+x.p.n)}">${E(x.p.go)}</a></div><label>Confirmation<input id="ref-${x.k}" data-ref="${x.k}" maxlength="60" value="${E(x.b.ref||'')}"></label></div>`;
  $('book').innerHTML=`<h2>Passes, permits and tickets for ${E(p.name)}</h2><div class="prog" role="img" aria-label="${dn} of ${it.length+1} done"><i style="width:${dn/(it.length+1)*100}%"></i></div><p class="m" style="margin-top:4px">${dn} of ${it.length+1} done. Dates follow your route, so they change when you move a stop.</p>
  <div class="pass"><input type="checkbox" id="bk-pass" data-b="pass" aria-label="Annual pass bought"${ps.done?' checked':''}><div><b>America the Beautiful annual pass, $80</b><p>One pass admits the two of you in one vehicle, for 12 months. It covers entrance fees at ${pl(cov,'park')} on this trip, but not tours, ferries, timed tickets or Smokies parking. Age 62 or older pays $20 a year or $80 for life.</p><p style="margin-top:8px"><a class="buy" href="${PASS}" target="_blank" rel="noopener">Buy at Recreation.gov</a> <a class="buy" href="https://store.usgs.gov" target="_blank" rel="noopener">Order from the USGS store</a></p></div></div>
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
function parks(){
  const p=plan(),on={};p.trips.forEach((t,i)=>calc(t).rows.forEach(r=>{(on[r.s.id]??=[]).push({r,i,t})}));
  const n=TODO.filter(k=>on[k]).length,all=Object.values(PARKS).sort((a,b)=>a.n.localeCompare(b.n)),st=k=>on[k]?'plan':SEEN.includes(k)?'seen':'open';
  $('pcount').textContent=`${SEEN.length} visited, ${n} on ${p.name}, ${42-n} still to schedule. Choose a park to open it or add it.`;
  $('pf').innerHTML=[['all','All'],['plan','On this trip'],['open','Not scheduled'],['seen','Visited']].map(([k,t])=>`<button class="b" data-f="${k}" aria-pressed="${filt===k}">${t}</button>`).join('');
  $('grid').innerHTML=all.filter(k=>filt==='all'||st(k.id)===filt).map(k=>{const o=on[k.id],need=INFO[k.id].p.some(x=>x.need);return `<button class="tile t-${st(k.id)}" ${o?`data-sel="${o[0].r.s.k}"`:`data-miss="${k.id}"`}>${ART(k.id)}<span class="cap"><b>${E(k.n)}</b><span>${o?span(o[0].r.a,o[0].r.b)+(p.trips.length>1?', '+E(o[0].t.name):''):SEEN.includes(k.id)?'Visited':'Add to a leg'}</span>${need&&!SEEN.includes(k.id)?'<span class="pt">Ticket needed</span>':''}</span></button>`}).join('')||'<p>No parks here.</p>';
}
const VIEWS={parks,draft:()=>{planView();parkView()},plan:()=>{planView();parkView()},board,bookings,compare,calendar};
function render(refit){
  const a=document.activeElement?.id,y=$('list').scrollTop;if(!P[cur]||P[cur].gone)cur=first();if(tr>=plan().trips.length)tr=0;
  for(const v in VIEWS)if(v!=='draft')$('v-'+v).hidden=v!==(view==='draft'?'plan':view);
  header();VIEWS[view]();if(ROADS.on)roads();$('list').scrollTop=y;if(refit)vb=null;drawMap();
  if(a&&$(a)&&document.activeElement!==$(a))$(a).focus({preventScroll:true});
  try{localStorage.setItem('parks27ui',JSON.stringify({cur,tr:view==='draft'?keep:tr,sel}))}catch{}
}

/* ---------- changes, undo, saving ---------- */
const snap=id=>({id,v:P[id]?cl(P[id]):null});
function commit(f,refit){const id=pid(),was=snap(id);f(plan());if(JSON.stringify(was.v)===JSON.stringify(plan()))return render(refit);past.push(was);if(past.length>80)past.shift();next=[];plan().at=Date.now();save(id);render(refit)}
function swap(from,to){const s=from.pop();if(!s)return;to.push(snap(s.id));if(s.v){P[s.id]=s.v;P[s.id].at=Date.now();if(s.id==='draft')setView('draft');else if(!s.v.gone){if(view==='draft')setView('plan');cur=s.id}}else delete P[s.id];ord=null;save(s.id);render(s.id!=='draft')}
let dl=null,toastT;const toast=m=>{$('toast').textContent=m;$('toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').hidden=true,4000)};
const LS='parks27',sync=m=>$('sync').textContent=m,dirty=new Set();let saveT,busy=false;
const LD='parks27draft',local=()=>{try{localStorage.setItem(LS,JSON.stringify({P:{...P,draft:undefined},SET}));return true}catch{return false}};
function save(id){if(id==='draft'){try{localStorage.setItem(LD,JSON.stringify(P.draft))}catch{}return}dirty.add(id);clearTimeout(saveT);if(!live){sync(local()?'Saved in this browser':'Not saved: this browser blocks storage');return}sync('Saving');saveT=setTimeout(flush,600)}
async function flush(){
  if(!live)return;if(busy){saveT=setTimeout(flush,400);return}busy=true;
  for(const id of [...dirty]){dirty.delete(id);
    try{if(id==='settings')await db.doc('settings/main').set({...SET});else if(P[id])await db.doc('plans/'+id).set(cl(P[id]));else await db.doc('plans/'+id).delete();sync('All changes saved')}
    catch{sync('Changes not saved');toast('That change could not be saved. You may have view-only access.');local()}}
  busy=false;
}
const setVals=()=>{for(const k in SET)if($('set-'+k)&&document.activeElement!==$('set-'+k))$('set-'+k).value=SET[k]};
const loadSet=v=>{for(const k in SET)if(+v?.[k]>=0&&(+v[k]>0||!/mpg|max/.test(k)))SET[k]=+v[k];setVals()};
function useLocal(){try{const d=JSON.parse(localStorage.getItem(LS)||'null');if(d){for(const [k,v] of Object.entries(d.P||{})){const c=clean(v);if(c&&key(k)===k&&c.at>(P[k]?.at||0))P[k]={...c,id:k}}loadSet(d.SET)}}catch{}if(!P[cur]||P[cur].gone)cur=first();sync('Saved in this browser');render(true)}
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
    for(const id of known)if(!ids.has(id)&&!dirty.has(id)&&P[id]?.at&&!busy){const o=PRE.find(p=>p.id===id);if(o)P[id]=cl(o);else delete P[id];known.delete(id);ch=true}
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
  const x=stats(plan()).mi-before;toast(i<0?'Taken off the trip. Undo brings it back.':x?`${x>0?'Adds':'Saves'} ${N(Math.abs(x))} miles. Dates updated.`:'Moved. Dates updated.');
}
function shortest(){
  const t=plan().trips[tr],q=[pt(t.from),...t.stops,pt(t.to)],n=q.length,D=q.map(a=>q.map(b=>a===b||a.id===b.id?0:leg(a,b).mi)),len=o=>o.reduce((s,x,i)=>i?s+D[o[i-1]][x]:0,0);
  let o=q.map((_,i)=>i),L=len(o),go=true;
  while(go){go=false;for(let i=1;i<n-1;i++)for(let j=i+1;j<n-1;j++){for(const c of [[...o.slice(0,i),...o.slice(i,j+1).reverse(),...o.slice(j+1)],[...o.slice(0,i),...o.slice(i+1,j+1),o[i],...o.slice(j+1)],[...o.slice(0,i),o[j],...o.slice(i,j),...o.slice(j+1)]]){const l=len(c);if(l<L-.5){o=c;L=l;go=true}}}}
  const was=len(q.map((_,i)=>i));if(was-L<1){toast('This is already the shortest order found.');return}
  commit(()=>setStops(t,o.slice(1,-1).map(i=>q[i])),true);toast(`Saves about ${N(was-L)} miles. Dates moved, so check the season and ferry warnings.`);
}
function select(k,jump){const f=find(k);if(!f)return;sel=k;const go=view!=='plan'&&view!=='draft';if(go){setView('plan');tr=f.i}render(jump||go);if(low.matches)$('park').classList.add('open');else if(tr>=0)show(k)}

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
  const dk=e.target.closest?.('.dot');if(dk&&(e.key==='Enter'||e.key===' ')){e.preventDefault();const id=dk.dataset.p;dk.dataset.miss?miss(id):dot(dk.dataset.go);document.querySelector(`.dot[data-p="${id}"]`)?.focus();return}
  if(e.target.id==='nname'&&e.key==='Enter'){e.preventDefault();saveName();return}
  if(e.key==='Escape'){if(dg)dragEnd(false);else if(!$('menu').hidden)menu(false);else if(ord||picking){ord=null;picking=false;render()}else $('park').classList.remove('open')}
  const g=e.target.closest?.('.grip');if(g&&/^Arrow/.test(e.key)){const k=g.closest('.st').dataset.k,f=find(k);if(!f){if(e.key==='ArrowLeft')moveTo(k,plan().trips.length-1,null);e.preventDefault();return}e.preventDefault();
    if(e.key==='ArrowUp'&&f.j)moveTo(k,f.i,f.j-1);if(e.key==='ArrowDown'&&f.j<f.t.stops.length-1)moveTo(k,f.i,f.j+2);if(e.key==='ArrowLeft'&&f.i)moveTo(k,f.i-1,null);if(e.key==='ArrowRight'&&f.i<plan().trips.length-1)moveTo(k,f.i+1,null)}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!/INPUT|TEXTAREA/.test(e.target.tagName)){e.preventDefault();e.shiftKey?swap(next,past):swap(past,next)}
});

/* ---------- clicks and fields ---------- */
const miss=id=>{if(view!=='draft')return addOpen(PARKS[id]);commit(p=>{const s={...mk(PARKS[id]),d:2};insert(p.trips[0],p.trips[0].stops.length,s);sel=s.k});show(sel)};
// Brings a stop into view inside the list without moving the page.
const show=k=>{const L=$('list'),e=L.querySelector(`[data-k="${k}"]`);if(!e||low.matches)return;const a=e.getBoundingClientRect(),b=L.getBoundingClientRect();if(a.top<b.top)L.scrollTop+=a.top-b.top-40;else if(a.bottom>b.bottom)L.scrollTop+=a.bottom-b.bottom+12};
const dot=k=>{if(picking)return;if(view==='draft'){commit(()=>{drop(find(k).t,k);if(sel===k)sel=null});return}if(ord){const i=ord.indexOf(k);i<0?ord.push(k):ord.splice(i);render();return}select(k,false)};
const menu=o=>{$('menu').hidden=!o;$('menub').setAttribute('aria-expanded',o)};
document.addEventListener('click',e=>{
  if(!e.target.closest('.acts')||e.target.closest('#menu button'))setTimeout(()=>menu(false));
  const b=e.target.closest('button,[data-go],[data-sel],[data-miss]');if(!b)return;const D=b.dataset;
  if(D.x){askDel(D.x);return}
  if(D.rm){const n=find(D.rm).s.n;commit(()=>{const f=find(D.rm);drop(f.t,D.rm);if(sel===D.rm)sel=null},view!=='draft');toast(n+' removed. Undo brings it back.');return}
  if(D.o){if(view==='draft')setView('plan');cur=D.o;tr=plan().trips.length>3?-1:0;ord=null;sel=null;render(true)}
  else if(D.go)dot(D.go)
  
  else if(D.sel)select(D.sel,view!=='plan'&&view!=='draft');
  else if(D.f){filt=D.f;render()}
  else if(D.t!==undefined){tr=+D.t;ord=null;render(true)}
  else if(D.z)zoom(+D.z);
  else if(D.d)commit(()=>{const f=find(D.k2);f.s.d=clamp(f.s.d+ +D.d,1,60)});
  else if(D.r)commit(p=>{p.trips[tr].ret=clamp(p.trips[tr].ret+ +D.r,0,20)});
  else if(D.miss){if(!picking)miss(D.miss)}
  else if(D.h!==undefined){picked=hits[D.h];showHits();pos()}
  else ACT[b.id]?.();
});
const ACT={undo:()=>swap(past,next),redo:()=>swap(next,past),menub:()=>menu($('menu').hidden),addb:()=>addOpen(),pclose:()=>$('park').classList.remove('open'),short:()=>gm?gshort():shortest(),groads:()=>gopen(),gx:()=>$('gdlg').close(),gon:()=>gstart(true),goff:()=>gstop(false),gdel:()=>gstop(true),addmv:()=>addGo(false),
  ordb:()=>{ord=[];render()},barx:()=>{const a=picking;ord=null;picking=false;render();if(a)$('add').showModal()},
  bargo:()=>{const t=plan().trips[tr],o=ord;ord=null;const before=calc(t).mi;commit(()=>setStops(t,[...o.map(k=>t.stops.find(s=>s.k===k)),...t.stops.filter(s=>!o.includes(s.k))]),true);const x=calc(plan().trips[tr]).mi-before;toast(x?`New order ${x>0?'adds':'saves'} ${N(Math.abs(x))} miles.`:'Order kept.')},
  'e-rm':()=>{const n=find(sel).s.n;commit(()=>drop(find(sel).t,sel),true);toast(n+' removed. Undo brings it back.')},
  newtrip:()=>{commit(p=>{const c=Math.max(...p.trips.map(t=>calc(t).end));p.trips.push({k:uid(),name:'Leg '+(p.trips.length+1),start:iso(c+7),from:'home',to:'home',ret:0,stops:[]});tr=p.trips.length-1},true)},
  deltrip:()=>{commit(p=>{p.trips.splice(tr,1);tr=0},true);toast('Leg deleted. Undo brings it back.')},
  copy:()=>{const n=cl(P[cur]);n.name=(n.name+' copy').slice(0,40);n.at=Date.now();addPlan(n);toast('Saved as a new trip.')},ren:()=>askName('ren'),
  reset:()=>{const id=cur;past.push(snap(id));next=[];P[id]=cl(PRE.find(p=>p.id===id));P[id].at=Date.now();ord=null;save(id);render(true);toast('Back to the original trip. Undo restores your version.')},
  back:()=>{for(const p of PRE)if(P[p.id]?.gone){past.push(snap(p.id));P[p.id]=cl(p);P[p.id].at=Date.now();save(p.id)}next=[];render();toast('The original trips are back.')},
  newplan:()=>askName('new'),dsave:()=>askName('draft'),dclear:()=>{commit(p=>{p.trips[0].stops=[];p.trips[0].ret=0;sel=null},true);toast('Draft cleared. Undo brings it back.')},
  nsave:saveName,nx:()=>$('named').close(),dyes:()=>{$('deld').close();delPlan(delId)},dno:()=>$('deld').close(),
  pick:()=>{$('add').close();if(view!=='plan'&&view!=='draft')setView('plan');picking=true;render();$('mapbox').scrollIntoView({block:'center'})},addx:()=>$('add').close(),addgo:()=>addGo(true),
  exp:()=>file('national-parks-backup.json',JSON.stringify({app:'parks27',saved:iso(Date.now()/DAY),settings:SET,plans:plans()},null,1)),impb:()=>$('imp').click(),
  ics:()=>file('national-parks-2027.ics',ics()),share,linkc:async()=>{try{await navigator.clipboard.writeText($('linkt').value);toast('Link copied.')}catch{$('linkt').select();toast('Press Ctrl+C or Cmd+C to copy.')}},linkx:()=>$('linkd').close()};
let nameFor='',delId='';
function askName(w){
  nameFor=w;const used=new Set(plans().map(p=>p.name));let d='My trip',i=2;while(used.has(d))d='My trip '+i++;
  $('nt').textContent=w==='draft'?'Save this draft as a trip':w==='ren'?'Rename this trip':'New trip';$('nname').value=w==='ren'?P[cur].name:d;$('ndate').value=w==='draft'?P.draft.trips[0].start:'2027-05-01';$('ndl').hidden=w==='ren';$('nsave').textContent=w==='new'?'Create trip':'Save';
  const c=w==='draft'&&calc(P.draft.trips[0]);$('nsum').textContent=c?`${pl(c.rows.length,'stop')}, ${pl(c.days,'day')} and about ${N(c.mi)} miles.`:w==='new'?'You start with one empty leg. Add stops to it, or add more legs.':'';$('named').showModal();$('nname').select();
}
function saveName(){
  const name=$('nname').value.trim().slice(0,40)||'My trip',start=$('ndate').value||'2027-05-01';$('named').close();
  if(nameFor==='ren'){commit(p=>{p.name=name});return}
  const n=nameFor==='draft'?cl(P.draft):blank();n.name=name;n.trips[0].start=start;n.trips[0].name='Leg 1';n.at=Date.now();delete n.gone;addPlan(n);
  toast(nameFor==='draft'?`${name} is saved with your other trips. The draft stays until you clear it.`:`${name} is ready for its first stop.`);
}
function askDel(id){delId=id;const p=P[id];$('delt').textContent='Delete '+p.name+'?';$('delp').textContent=`This removes ${pl(p.trips.length,'leg')} and ${pl(p.trips.reduce((n,t)=>n+t.stops.length,0),'stop')}, with any notes and confirmation numbers.${PRE.some(x=>x.id===id)?' You can bring back the original version later from Save and share.':' Undo works until you close or reload the page.'}`;$('deld').showModal()}
function delPlan(id){if(plans().length<2)return;past.push(snap(id));next=[];const n=P[id].name;if(PRE.some(p=>p.id===id))P[id]={...cl(P[id]),gone:true,at:Date.now()};else delete P[id];if(cur===id){cur=first();tr=0;keep=0;sel=null;ord=null}save(id);render(true);toast(n+' deleted. Undo brings it back.')}
function addPlan(n){if(view==='draft')setView('plan');n.id='c'+uid();n.order=Math.max(...plans().map(p=>p.order))+1;const m={};for(const t of n.trips){t.k=uid();for(const s of t.stops){const k=uid();m[s.k]=k;s.k=k}}const b={};for(const [k,v] of Object.entries(n.books||{})){const i=k.lastIndexOf('-');b[k==='pass'?k:(m[k.slice(0,i)]||k.slice(0,i))+k.slice(i)]=v}n.books=b;past.push({id:n.id,v:null});next=[];P[n.id]=n;cur=n.id;tr=n.trips.length>3?-1:0;sel=null;ord=null;save(cur);render(true)}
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

/* ---------- add stops ---------- */
const POOL=[...Object.values(PARKS).sort((a,b)=>a.n.localeCompare(b.n)),...CITIES.map(c=>({...c,town:true}))];
const where=id=>{for(const t of plan().trips){const r=calc(t).rows.find(r=>r.s.id===id);if(r)return {t,r}}};
function showHits(){
  const q=$('q').value.trim().toLowerCase(),row=p=>{const i=hits.push(p)-1,w=PARKS[p.id]&&where(p.id);return `<button data-h="${i}" aria-pressed="${p===picked}"><span class="th">${ART(p.id)}</span><span><b>${E(p.n)}</b><br><span class="m">${w?`On ${E(w.t.name)}, ${span(w.r.a,w.r.b)}`:SEEN.includes(p.id)?'Visited before':p.town?'Town':PARKS[p.id]?'Not scheduled yet':'Point on the map'}</span></span></button>`};
  hits=[];let h='';
  if(q){const l=POOL.filter(p=>p.n.toLowerCase().includes(q)).sort((a,b)=>!!a.town-!!b.town||b.n.toLowerCase().startsWith(q)-a.n.toLowerCase().startsWith(q)).slice(0,40);h=(picked&&!l.includes(picked)?[picked,...l]:l).map(row).join('')}
  else{const g=[['Not scheduled yet',TODO.filter(k=>!where(k))],['Already on this trip',TODO.filter(k=>where(k))],['Visited before',SEEN]];
    if(picked&&!PARKS[picked.id])h=row(picked);h+=g.filter(x=>x[1].length).map(([t,l])=>`<h3>${t} (${l.length})</h3>`+POOL.filter(p=>l.includes(p.id)).map(row).join('')).join('')}
  $('hits').innerHTML=h||'<p class="m">Nothing matches. Choose a point on the map instead, then name it.</p>';
}
function posList(){const t=plan().trips[$('at').value];$('ap').innerHTML='<option value="b">Fewest added miles</option>'+[pt(t.from),...t.stops].map((s,i)=>`<option value="${i}">After ${E(s.n)}</option>`).join('')}
function pos(){
  const w=picked&&PARKS[picked.id]&&where(picked.id);$('addgo').disabled=!picked;$('addmv').hidden=!w;$('addgo').textContent=w?'Move it to this leg':'Add stop';if(!picked){$('addn').textContent='Pick a park or town above.';return}
  const t=plan().trips[$('at').value];let j=$('ap').value,x;if(j==='b')[j,x]=best(t,picked);else{j=+j;const a=t.stops[j-1]||pt(t.from),z=t.stops[j]||pt(t.to);x=leg(a,picked).mi+leg(picked,z).mi-leg(a,z).mi}
  $('addn').textContent=`${picked.n} goes after ${(t.stops[j-1]||pt(t.from)).n} on ${t.name}, about ${N(Math.max(0,x))} more miles.${w?` It is on ${w.t.name} now.`:''}`;return j;
}
function addOpen(p){picked=p?POOL.find(x=>x.id===p.id):null;$('q').value='';$('ad').value=1;$('at').innerHTML=plan().trips.map((t,i)=>`<option value="${i}">${E(t.name)}</option>`).join('');
  let b=Math.max(0,tr);if(picked&&(tr<0||view!=='plan'&&view!=='draft')){let c=1/0;plan().trips.forEach((t,i)=>{const x=best(t,picked)[1];if(x<c){c=x;b=i}})}$('at').value=b;posList();showHits();pos();$('hits').scrollTop=0;$('add').showModal();$('hits').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})}
function addGo(move){
  const i=+$('at').value,best0=$('ap').value==='b',j=pos(),w=move&&PARKS[picked.id]&&where(picked.id),d=clamp($('ad').value,1,60)||1,name=picked.n,y=$('hits').scrollTop;let k;
  commit(p=>{const t=p.trips[i];if(w){const s=w.r.s,same=w.t===t,at=t.stops.indexOf(s);k=s.k;if(best0){drop(w.t,k);insert(t,best(t,s)[0],s)}else{let q=j;if(same&&at<j)q--;drop(w.t,k);insert(t,q,s)}}else{const s={...mk(picked),d};k=s.k;insert(t,j,s)}tr=i;sel=k},true);
  toast(`${name} is on ${plan().trips[i].name}. Pick another, or choose Done.`);picked=null;posList();showHits();pos();$('hits').scrollTop=y;
}
$('q').addEventListener('input',()=>{picked=null;showHits();pos()});
const at=e=>{const r=$('map').getBoundingClientRect(),k=Math.max(vb[2]/r.width,vb[3]/r.height);return [vb[0]+vb[2]/2+(e.clientX-r.left-r.width/2)*k,vb[1]+vb[3]/2+(e.clientY-r.top-r.height/2)*k]};
const drop1=g=>{const near=CITIES.map(c=>[(c.lat-g.lat)**2+((c.lon-g.lon)*.78)**2,c.n]).sort((a,b)=>a[0]-b[0])[0][1];picked={n:'Near '+near,lat:+g.lat.toFixed(3),lon:+g.lon.toFixed(3),point:true};picking=false;render();$('q').value='';showHits();pos();$('add').showModal()};
$('map').addEventListener('click',e=>{if(picking)drop1(unproj(...at(e)))});
let pan=null;$('map').addEventListener('pointerdown',e=>{if(!picking&&!e.button&&(e.pointerType!=='touch'||vb[2]<fitW*.97))pan={q:at(e),x:e.clientX,y:e.clientY}});
addEventListener('pointermove',e=>{if(!pan)return;if(!pan.on&&Math.hypot(e.clientX-pan.x,e.clientY-pan.y)<6)return;pan.on=true;$('tip').hidden=true;const q=at(e);vb[0]-=q[0]-pan.q[0];vb[1]-=q[1]-pan.q[1];$('map').setAttribute('viewBox',vb.join(' '))});
const panEnd=()=>{if(!pan)return;const on=pan.on;pan=null;if(on){supp=true;setTimeout(()=>supp=false,60);drawMap()}};addEventListener('pointerup',panEnd);addEventListener('pointercancel',panEnd);
// Name card for a draft dot
const tip=e=>{const d=e.target.closest?.('.dot[data-p]');if(!d||pan?.on){$('tip').hidden=true;return}const k=d.dataset.p,b=d.getBoundingClientRect(),m=$('mapbox').getBoundingClientRect(),x=b.left+b.width/2-m.left;
  $('tip').innerHTML=`${ART(k)}<span><b>${E(PARKS[k].n)}</b><br>${d.dataset.go?'Click to take it off':SEEN.includes(k)?'Visited before. Click to add':'Click to add'}</span>`;$('tip').hidden=false;const w=$('tip').offsetWidth,h=$('tip').offsetHeight,y=b.top-m.top;$('tip').style.left=Math.max(6,Math.min(m.width-w-6,x-w/2))+'px';$('tip').style.top=(y>h+12?y-h-8:y+b.height+8)+'px'};
$('map').addEventListener('pointerover',e=>{if(e.pointerType==='mouse')tip(e)});$('map').addEventListener('focusin',tip);$('map').addEventListener('pointerleave',()=>$('tip').hidden=true);$('map').addEventListener('focusout',()=>$('tip').hidden=true);$('map').addEventListener('click',()=>$('tip').hidden=true);

/* ---------- Google roads ---------- */
const GK='parks27key',GF='parks27google';let lib=null,over=[],rb=false,rt;
const gget=k=>{try{return localStorage.getItem(k)||''}catch{return ''}},gset=(k,v)=>{try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch{}};
function gopen(){
  const q=x=>x.lat+','+x.lon,out=[];
  (tr<0?plan().trips:[plan().trips[tr]]).forEach(t=>{const l=ends(t);if(!t.stops.length)return;for(let i=0;i<l.length-1;i+=10){const s=l.slice(i,i+11);out.push(`<a class="buy" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=${q(s[0])}&destination=${q(s.at(-1))}${s.length>2?'&waypoints='+s.slice(1,-1).map(q).join('%7C'):''}">${E(s[0].n)} to ${E(s.at(-1).n)}</a>`)}});
  $('glinks').innerHTML=out.join('')||'<p class="m">Add stops first.</p>';$('gset').hidden=HOSTED;$('gno').hidden=!HOSTED;$('gref').textContent=location.origin+'/*';$('gkey').value=gget(GK);$('goff').hidden=!gm;$('gdel').hidden=!gget(GK);$('gdlg').showModal();
}
window.gm_authFailure=()=>{gstop(false);toast('Google rejected the key. Check its restrictions, billing and enabled APIs.')};
async function gstart(ask){
  const k=ask?$('gkey').value.trim():gget(GK);if(!k){toast('Paste your Google Maps key first.');return}gset(GK,k);if(ask)$('gdlg').close();
  try{
    if(!window.google?.maps?.importLibrary)await new Promise((ok,no)=>{window.__gmready=ok;const s=document.createElement('script');s.src='https://maps.googleapis.com/maps/api/js?key='+encodeURIComponent(k)+'&v=weekly&loading=async&callback=__gmready';s.onerror=()=>no(Error('load'));document.head.append(s);setTimeout(()=>no(Error('slow')),15000)});
    const [a,b,c]=await Promise.all(['maps','marker','routes'].map(x=>google.maps.importLibrary(x)));lib={...a,...b,...c};
    $('gmap').hidden=false;gm=new lib.Map($('gmap'),{center:{lat:39.5,lng:-98},zoom:4,mapId:'DEMO_MAP_ID',streetViewControl:false,mapTypeControl:true,gestureHandling:'cooperative'});
    gm.addListener('click',e=>{if(picking)drop1({lat:e.latLng.lat(),lon:e.latLng.lng()})});ROADS.on=true;gset(GF,'1');$('foot').textContent='Roads, miles and drive times come from Google for the trip you have open. Other trips on the Compare page may still use estimates. Hours leave out traffic.';render(true);
  }catch(e){gstop(false);toast('Google Maps did not load. Check the key and your connection.')}
}
function gstop(del){gm=null;ROADS.on=false;over=[];$('gmap').innerHTML='';gset(GF,'');if(del)gset(GK,'');if($('gdlg').open)$('gdlg').close();render(true);if(del)toast('Key removed. Reload the page before using a different one.')}
// Fetches any road legs this option still needs, up to 11 legs per request.
function roads(){clearTimeout(rt);rt=setTimeout(async()=>{
  if(rb||!ROADS.on||dg)return;const runs=[],seen=new Set();
  for(const t of plan().trips){if(!t.stops.length)continue;const l=ends(t);let run=null;for(let i=1;i<l.length;i++){const k=rk(l[i-1],l[i]);if(ROADS.leg[k]||seen.has(k)){run=null;continue}seen.add(k);if(!run||run.length>11)runs.push(run=[l[i-1]]);run.push(l[i])}}
  if(!runs.length)return;rb=true;sync('Getting roads from Google');let bad=0;
  const ll=p=>({lat:p.lat,lng:p.lon});
  for(const r of runs){try{const {routes}=await lib.Route.computeRoutes({origin:ll(r[0]),destination:ll(r.at(-1)),intermediates:r.slice(1,-1).map(p=>({location:ll(p)})),travelMode:'DRIVING',fields:['legs']});const L=routes?.[0]?.legs;if(!L||L.length!==r.length-1)throw 0;
      L.forEach((g,i)=>ROADS.leg[rk(r[i],r[i+1])]={mi:Math.round(g.distanceMeters/1609.344),hr:Math.round(g.durationMillis/9e5)/4,path:g.path})}catch{bad++;r.slice(1).forEach((p,i)=>ROADS.leg[rk(r[i],p)]={mi:-1})}}
  rb=false;sync(live?'All changes saved':'Saved in this browser');if(bad)toast('Google could not route some drives, so those keep the estimate.');if(!dg)render();
},350)}
function gdraw(){
  over.forEach(o=>o.setMap?o.setMap(null):o.map=null);over=[];const css=getComputedStyle(document.body),paint=i=>{const d=document.createElement('i');d.style.color=col(i);document.body.append(d);const c=getComputedStyle(d).color;d.remove();return c},B=new google.maps.LatLngBounds(),p=plan();
  const mark=(x,html,cls,title,f)=>{const d=document.createElement('div');d.className='pin '+cls;d.textContent=html;const m=new lib.AdvancedMarkerElement({map:gm,position:{lat:x.lat,lng:x.lon},content:d,title,gmpClickable:!!f,zIndex:cls.includes('on')?9:1});if(f)m.addEventListener('gmp-click',f);over.push(m);return d};
  p.trips.forEach((t,i)=>{if(!t.stops.length)return;const me=tr<0||tr===i,c=paint(i),l=ord&&me?[pt(t.from),...ord.map(k=>t.stops.find(s=>s.k===k))]:ends(t);
    for(let j=1;j<l.length;j++){const g=ROADS.leg[rk(l[j-1],l[j])];over.push(new google.maps.Polyline({map:gm,path:g?.path||[{lat:l[j-1].lat,lng:l[j-1].lon},{lat:l[j].lat,lng:l[j].lon}],strokeColor:c,strokeWeight:me?4:2,strokeOpacity:me?(g?.path?.9:.4):.3,clickable:false}))}
    if(!me)return;l.forEach(x=>B.extend({lat:x.lat,lng:x.lon}));
    t.stops.forEach((s,j)=>{const o=ord?ord.indexOf(s.k):j,off=o<0,d=mark(s,off?'':o+1,(sel===s.k?'on ':'')+(off?'off':''),s.n,()=>dot(s.k));d.style.background=off?'#fff':c;d.style.borderColor=off?c:'#fff'})});
  if(!ord){const used=new Set(p.trips.flatMap(t=>t.stops.map(s=>s.id)));for(const k of view==='draft'?Object.keys(PARKS):TODO)if(!used.has(k))mark(PARKS[k],'+','off','Add '+PARKS[k].n,()=>{if(!picking)miss(k)})}
  if(!vb){vb=[0,0,995,570];if(B.isEmpty()||tr<0||view==='draft')gm.fitBounds({north:49.5,south:24.4,west:-125,east:-66.9});else gm.fitBounds(B,50)}
}
async function gshort(){
  const t=plan().trips[tr],l=ends(t),n=t.stops.length;if(n>25){toast('Google can reorder up to 25 stops at once, so this uses the planner\'s own search.');setTimeout(shortest,1200);return}
  try{const ll=p=>({lat:p.lat,lng:p.lon}),{routes}=await lib.Route.computeRoutes({origin:ll(l[0]),destination:ll(l.at(-1)),intermediates:t.stops.map(p=>({location:ll(p)})),travelMode:'DRIVING',optimizeWaypointOrder:true,fields:['optimizedIntermediateWaypointIndices']}),o=routes?.[0]?.optimizedIntermediateWaypointIndices;
    if(!o||o.length!==n)throw 0;if(o.every((x,i)=>x===i)){toast('Google says this is already the best order.');return}
    commit(()=>setStops(t,o.map(i=>t.stops[i])),true);toast('Google\'s best order is in place. Dates moved, so check the season and ferry warnings.')}catch{toast('Google could not reorder this route.')}
}

/* ---------- files, links ---------- */
if(HOSTED){$('exp').hidden=true;claude.use('downloads').then(d=>{dl=d;$('exp').hidden=!d;header()}).catch(()=>{})}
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
  for(const p of ps){past.push(snap(p.id));p.at=Date.now();P[p.id]=p;save(p.id)}next=[];if(d.settings){loadSet(d.settings);save('settings')}if(!P[cur]||P[cur].gone)cur=first();sel=null;ord=null;render(true);toast(`Loaded ${pl(ps.length,'trip')}. Undo steps back one at a time.`);
}
const pipe=async(b,s)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());
async function share(){
  try{const z=await pipe(new TextEncoder().encode(JSON.stringify(P[cur])),new CompressionStream('deflate-raw'));let s='';for(const c of z)s+=String.fromCharCode(c);
    $('linkt').value=location.href.split('#')[0]+'#s='+btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');$('linkd').showModal()}catch{toast('This browser can\'t make share links. Use the backup file instead.')}
}
async function fromLink(){
  const h=location.hash;if(!h.startsWith('#s='))return;history.replaceState(null,'','#plan');
  try{const s=atob(h.slice(3).replace(/-/g,'+').replace(/_/g,'/')),p=clean(JSON.parse(new TextDecoder().decode(await pipe(Uint8Array.from(s,c=>c.charCodeAt(0)),new DecompressionStream('deflate-raw')))));if(!p)throw 0;
    p.name=('Shared: '+p.name).slice(0,40);p.at=Date.now();addPlan(p);toast('Shared trip added.')}catch{toast('That share link is incomplete. Ask for it again.')}
}

/* ---------- start ---------- */
$('set').innerHTML=[['mpg','Miles per gallon',1],['gas','Gas, $ per gallon',.05],['bed','Lodging, $ per night',5],['food','Food for two, $ per day',5],['max','Most driving hours in a day',.5],['local','Miles around each stop per day',5]].map(([k,n,s])=>`<label>${n}<input id="set-${k}" type="number" min="${k==='mpg'||k==='max'?1:0}" step="${s}" value="${SET[k]}"></label>`).join('');
const route=()=>{const v=location.hash.slice(1);setView(VIEWS[v]?v:'plan');render(true)};
addEventListener('hashchange',()=>{if(location.hash.startsWith('#s='))fromLink();else if(location.hash.slice(1)!==view)route()});
const ro=new ResizeObserver(()=>{if(!dg&&!gm){vb=null;drawMap()}});ro.observe($('map'));
window.claude?.hot?.snapshot?.(()=>({cur,tr,sel}));
const start=d=>{let u=d;if(!u?.cur)try{u=JSON.parse(localStorage.getItem('parks27ui')||'null')}catch{}
  const link=location.hash.startsWith('#s=');try{const d=clean(JSON.parse(localStorage.getItem(LD)||'null'));if(d)P.draft={...d,id:'draft'}}catch{}
  if(!HOSTED&&u?.cur){cur=u.cur;tr=+u.tr;sel=u.sel}else if(u?.cur&&P[u.cur]){cur=u.cur;tr=+u.tr;sel=u.sel}
  if(!P[cur]&&HOSTED)cur=first();if(P[cur]){if(!(tr<P[cur].trips.length))tr=0;if(!sel)sel=P[cur].trips[Math.max(0,tr)]?.stops[0]?.k||null;render(true)}
  const v0=location.hash.slice(1);if(VIEWS[v0]&&v0!=='plan'){setView(v0);render(true)}
  boot();if(link)fromLink();if(!HOSTED&&gget(GF)&&gget(GK))gstart(false)};
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data);
if(!HOSTED&&location.protocol==='https:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
