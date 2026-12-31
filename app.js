const $=i=>document.getElementById(i),E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),cl=o=>JSON.parse(JSON.stringify(o)),N=n=>Math.round(n).toLocaleString('en-US'),uid=()=>Math.random().toString(36).slice(2,9),col=i=>`var(--t${i%8})`,pl=(n,w)=>n+' '+w+(n===1?'':'s'),M='JFMAMJJASOND';
const HOSTED=!!window.claude?.use;   // true only inside Claude, where edits are shared through its database
const CLOUD=!HOSTED&&!!window.FIREBASE_CONFIG?.apiKey&&!!window.FIREBASE_CONFIG.projectId;   // live sharing on your own site
let curWant=null,wantTr=0;
let P=Object.fromEntries(PRE.map(p=>[p.id,cl(p)])),cur='one',tr=0,sel=null,view='home',past=[],next=[],db=null,live=false,vb=null,picked=null,ord=null,picking=false,hits=[],filt='all',info=null,pop=null;
let view0='';const setView=v=>{if(v===view)return;view0=view;view=v;pickd=null;ord=null;picking=false;pop=null;vb=null;if(location.hash.slice(1)!==v)location.hash=v};
// The date a new plan starts with: May 1, 2027 until that's near, then the first of a month at least six weeks out
const soonDay=()=>{const f=toD('2027-05-01'),n=tday()+42;if(f>=n)return '2027-05-01';const [y,m]=iso(n).split('-').map(Number);return iso(Date.UTC(y,m,1)/DAY)};
const blank=()=>({id:'new',name:'My trip',order:0,trips:[{k:uid(),name:'Trip',start:soonDay(),ret:0,from:'home',to:'home',auto:1,stops:[]}]});
// A trip is one journey, from home and back, held in p.trips[0]. Older plans could hold several legs, so each leg becomes a trip of its own.
// The new trips get the same id on every device, and the original stays as it was.
const split=p=>p.trips.filter(t=>t.stops.length).length>1;
function unleg(){for(const p of Object.values(P)){if(p.trips.length<2)continue;const L=p.trips.filter(t=>t.stops.length);if(L.length<2){p.trips=[L[0]||p.trips[0]];continue}if(p.gone)continue;
  L.forEach((t,i)=>{const id=(p.id+'_'+t.k).slice(0,40);if(P[id])return;const K=new Set(t.stops.map(s=>s.k));P[id]={id,name:t.name.slice(0,40),order:p.order+(i+1)/100,at:0,par:p.id,trips:[cl(t)],books:Object.fromEntries(Object.entries(p.books||{}).filter(([k])=>k==='pass'||K.has(k.slice(0,k.lastIndexOf('-'))))),...(p.status?{status:p.status}:{})}})}}
const plan=()=>P[cur],plans=()=>Object.values(P).filter(p=>!p.gone&&!split(p)).sort((a,b)=>a.order-b.order),first=()=>(plans().find(p=>ours(p)&&!isH(p))||plans().find(p=>!isH(p))||plans()[0]).id,low=matchMedia('(max-width:1000px)');
const ids=Object.keys(PARKS),openParks=()=>ids.filter(k=>!isSeen(k)),nc=i=>`var(--n${i%8})`;

/* ---------- checks anything loaded from a file, link or shared storage ---------- */
const num=(v,a,b,d)=>{v=+v;return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d},key=k=>/^[\w-]{1,40}$/.test(k)?k:uid();
function clean(p){
  if(!p||!Array.isArray(p.trips)||!p.trips.length)return null;
  const o={id:key(p.id),name:String(p.name||'Imported').slice(0,60),order:num(p.order,0,999,50),at:num(p.at,0,1e15,0),books:{},trips:p.trips.slice(0,30).map(t=>({k:key(t.k),name:String(t.name||'Leg').slice(0,50),start:/^\d{4}-\d\d-\d\d$/.test(t.start)&&!isNaN(toD(t.start))?t.start:'2027-05-01',ret:Math.round(num(t.ret,0,20,0)),from:PTS[t.from]?t.from:'home',to:PTS[t.to]?t.to:'home',...(t.fb||t.fly===true?{fb:true}:{}),...(t.h?{h:1}:{}),...(t.auto?{auto:1}:{}),...(/^\d{4}-\d\d-\d\d$/.test(t.fin||'')?{fin:t.fin}:{}),
    stops:(Array.isArray(t.stops)?t.stops:[]).slice(0,120).map(s=>{const r={k:key(s.k),id:key(s.id),n:String(s.n||'Stop').slice(0,60),lat:num(s.lat,-16,72,39),lon:num(s.lon,-172,-60,-98),d:Math.round(num(s.d,1,60,1)),t:Math.round(num(s.t,0,14,0)),note:String(s.note||'').slice(0,500)};if(gidOk(s.g)){r.g=s.g;r.gt=num(s.gt,0,1e6,0)}if(s.mi!=null)r.mi=num(s.mi,0,9999,0);if(s.hr!=null)r.hr=num(s.hr,0,200,0);if(KP[s.c])r.c=s.c;const x={};for(const [i,q] of Object.entries(plain(s.x)?s.x:{}).slice(0,200))if(/^[a-z]\d{1,24}$/.test(i)&&KP[q?.c]&&q.n)x[i]={n:str(q.n,80),c:q.c,lat:coord(q.lat,90),lon:coord(q.lon,180),...(gidOk(q.g)&&coord(q.lat,90)!==null?{g:q.g,gt:num(q.gt,0,1e6,0)}:{}),...(web(q.url)?{url:web(q.url)}:{}),...(Number.isInteger(q.w)&&Math.abs(q.w)<=60?{w:q.w}:{}),...(q.rt===1||q.rt===2?{rt:q.rt}:{}),...(Number.isFinite(q.o)?{o:num(q.o,0,9999,0)}:{}),...(/^([01]\d|2[0-3]):[0-5]\d$/.test(q.at||'')?{at:q.at}:{}),...(q.hr!=null&&q.hr!==''?{hr:num(q.hr,0,24,1)}:{}),...(q.mi>0?{mi:num(q.mi,0,500,0)}:{}),...(q.cost>0?{cost:num(q.cost,0,1e5,0)}:{}),...(q.note?{note:str(q.note,1000)}:{})};const dn={};for(const [i,q] of Object.entries(plain(s.dn)?s.dn:{}).slice(0,90))if(/^(-?\d{1,2}|h\d{1,2})$/.test(i)&&plain(q)){const z={...(q.t?{t:str(q.t,80)}:{}),...(q.n?{n:str(q.n,4000)}:{}),...(q.s!=null?{s:num(q.s,0,23,8)}:{})};if(Object.keys(z).length)dn[i]=z}if(Object.keys(dn).length)r.dn=dn;if(Object.keys(x).length)r.x=x;if(s.fly||t.fly===true&&s===t.stops[0])r.fly=true;return r})}))};
  for(const [k,v] of Object.entries(p.books||{}).slice(0,400))if(/^[\w-]{1,60}$/.test(k))o.books[k]={done:!!v?.done,ref:String(v?.ref||'').slice(0,60)};
  if(p.par)o.par=key(p.par);const kit=kitClean(p.kit);if(kit)o.kit=kit;if(p.gone)o.gone=true;if(['next','done'].includes(p.status))o.status=p.status;if(web(p.url))o.url=web(p.url);if(p.note)o.note=str(p.note,5000);if(num(p.mi,0,1e5,0)>0)o.mi=Math.round(num(p.mi,0,1e5,0));
  return o;
}

/* ---------- map ---------- */
const A={s1:Math.sin(rad(29.5)),s2:Math.sin(rad(45.5))};A.n=(A.s1+A.s2)/2;A.c=1+A.s1*(2*A.n-A.s1);A.r0=Math.sqrt(A.c)/A.n;
const raw=(l,f)=>{const r=Math.sqrt(A.c-2*A.n*Math.sin(f))/A.n;return [r*Math.sin(l*A.n),A.r0-r*Math.cos(l*A.n)]},C0=raw(rad(-.6),rad(38.7));
const proj=p=>{const [x,y]=raw(rad(p.lon+96),rad(p.lat));return [487.5+1300*(x-C0[0]),305-1300*(y-C0[1])]};
// The paper map: rippled water, a soft shoreline and the land. Used by every built-in map.
const terrain=(id,u,far)=>`<defs><pattern id="wv${id}" width="26" height="11" patternUnits="userSpaceOnUse" patternTransform="scale(${Math.min(1,u)})"><path d="M0 5.5Q6.5 1.5 13 5.5T26 5.5" fill="none" stroke="var(--wave)" stroke-width="1.3"/></pattern><linearGradient id="ld${id}" gradientUnits="userSpaceOnUse" x1="100" y1="0" x2="560" y2="640"><stop offset="0" stop-color="var(--land)"/><stop offset="1" stop-color="var(--land2)"/></linearGradient></defs><rect x="-1500" y="-1500" width="4000" height="4000" fill="url(#wv${id})"/>${far?`<g fill="var(--shoal)" stroke="var(--wave)" stroke-width="${u}"><rect x="548" y="632" width="132" height="90" rx="10"/><rect x="690" y="632" width="132" height="90" rx="10"/></g>`:''}<g stroke-linejoin="round">${[LAND,...(far?[FARLAND]:[])].map(d=>`<path d="${d}" fill="var(--shoal)" stroke="var(--shoal)" stroke-width="${Math.min(1,u*1.05)*(far&&d!==LAND?9:15)}"/>`).join('')}<path d="${LAND}${far?FARLAND:''}" fill="url(#ld${id})" stroke="var(--coast)" stroke-width="${1.1*u}"/></g><path d="${LINES}" fill="none" stroke="var(--edge)" stroke-width="${u}" stroke-dasharray="${1.5*u} ${2.5*u}"/>`;
const compass=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})" aria-hidden="true"><circle r="21" fill="none" stroke="var(--coast)" stroke-width=".8" stroke-dasharray="1 3"/><path d="M0-27L5-5L27 0L5 5L0 27L-5 5L-27 0L-5-5Z" fill="var(--sand)"/><path d="M0-27L5-5L0 0ZM27 0L5 5L0 0ZM0 27L-5 5L0 0ZM-27 0L-5-5L0 0Z" fill="var(--coast)" opacity=".55"/><path d="M0-27L5-5L0 0L-5-5Z" fill="var(--clay)"/><text y="-31" text-anchor="middle" style="font-size:11px;font-weight:800;stroke:none;fill:var(--clay)">N</text></g>`;
const unproj=(X,Y)=>{const x=(X-487.5)/1300+C0[0],y=A.r0-((305-Y)/1300+C0[1]);return {lon:Math.atan2(x,y)/A.n*180/Math.PI-96,lat:Math.asin((A.c-(x*x+y*y)*A.n*A.n)/(2*A.n))*180/Math.PI}};
let fitW=0;
function fit(leg){
  const W=$('map').clientWidth||900,H=($('map').clientHeight||W/1.75),up=+getComputedStyle($('mapbox')).getPropertyValue('--two')*54,q=leg&&tr>=0&&plan().trips[tr].stops.length?ends(plan().trips[tr]).map(mproj):[[0,10],[975,725]];
  const xs=q.map(a=>a[0]),ys=q.map(a=>a[1]),a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys);
  const k=Math.max((b-a)/(W-Math.min(170,W*.3)),(d-c)/(H-125-up),260/W);   // leaves room for labels and the buttons along the bottom
  if(!leg||!fitW)fitW=W*k;vb=[(a+b)/2-W*k/2,(c+d)/2-(H-45-up)*k/2,W*k,H*k];
}
// Places as many names as fit without covering dots, buttons or each other.
function names(labs,boxes,u,vb,el){
  const box=id=>{const r=$(id).getBoundingClientRect(),m=el.getBoundingClientRect();if(r.width)boxes.push([vb[0]+(r.left-m.left)*u,vb[1]+(r.top-m.top)*u,vb[0]+(r.right-m.left)*u,vb[1]+(r.bottom-m.top)*u])};box('zoom');box('mtools');box('bar');if($(el.id+'z'))box(el.id+'z');
  let tx='';for(const [a,s,,nk] of labs.sort((x,y)=>x[2]-y[2])){const w=s.length*6.9*u,H=14*u,z=15*u;
    for(const [x,y] of [[a[0]+z,a[1]+4*u],[a[0]-z-w,a[1]+4*u],[a[0]-w/2,a[1]-16*u],[a[0]-w/2,a[1]+26*u],[a[0]+z*.8,a[1]-9*u],[a[0]+z*.8,a[1]+17*u],[a[0]-z*.8-w,a[1]-9*u],[a[0]-z*.8-w,a[1]+17*u]]){const b=[x,y-H+3*u,x+w,y+3*u];
      if(b[0]<vb[0]||b[2]>vb[0]+vb[2]||b[1]<vb[1]||b[3]>vb[1]+vb[3]||boxes.some(o=>o[0]<b[2]&&o[2]>b[0]&&o[1]<b[3]&&o[3]>b[1]))continue;
      boxes.push(b);tx+=`<text${nk?` class="nk" data-info="${nk}"`:''} x="${x}" y="${y}" style="font-size:${13*u}px;stroke-width:${3*u}px">${E(s)}</text>`;break}}
  return tx;
}
let gm=null;   // the Google map, once loaded
function drawMap(){
  if(view!=='plan')return;if(gLive()&&!gm)gPlan();$('gmap').hidden=!gm;$('map').toggleAttribute('hidden',!!gm);$('mapbox').classList.toggle('goog',!!gm);
  if(gm){gdraw();return}const W=$('map').clientWidth;if(!W)return;if(!vb)fit();const u=vb[2]/W;$('map').setAttribute('viewBox',vb.join(' '));$('map').style.touchAction=vb[2]<fitW*.97?'none':'pan-y';
  $('map').innerHTML=terrain(1,u,true)+layer(mproj,u,vb,$('map'),true);placePop();
}
// Draws the route, every park and the names. The same drawing sits on the built-in map and on the Google map.
// Dots that would overlap are nudged apart so each can be clicked.
function layer(proj,u,box,el,lines){
  const T=plan().trips,at={},sm=box[2]/u<600,gap=(sm?13:19)*u;for(const k of ids)at[k]=proj(PARKS[k]);
  for(let n=0;n<40;n++)for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const a=at[ids[i]],b=at[ids[j]],dx=b[0]-a[0]||.01,dy=b[1]-a[1],d=Math.hypot(dx,dy);if(d<gap){const m=(gap-d)/2/d;a[0]-=dx*m;a[1]-=dy*m;b[0]+=dx*m;b[1]+=dy*m}}
  const xy=p=>p.id&&at[p.id]||proj(p),B=[],lab=[],hm=proj(PTS.home),g=7*u;let h='',lo='',hi='';const on={};
  const L=a=>'M'+a.map(p=>p.map(v=>v.toFixed(1)).join()).join('L');
  T.forEach((t,i)=>{if(!t.stops.length)return;const me=true,sg=ord?[startPt(t),...ord.map(k=>t.stops.find(s=>s.k===k))].slice(1).map((b,j,q)=>({a:j?q[j-1]:startPt(t),b})):segs(t);
    for(const x of sg){const a=xy(x.a),b=xy(x.b);if(!x.air){if(lines){const q=ord?null:legLine(x.a,x.b);h+=`<path d="${L(q?[a,...q.slice(1,-1).map(proj),b]:[a,b])}" fill="none" stroke="${col(i)}" stroke-width="${3*u}" stroke-linecap="round"/>`}continue}const d=Math.hypot(a[0]-b[0],a[1]-b[1]);h+=`<path d="M${a.join()}Q${(a[0]+b[0])/2} ${(a[1]+b[1])/2-d*.18} ${b.join()}" fill="none" stroke="var(--green)" stroke-width="${2.2*u}" stroke-dasharray="${2*u} ${6*u}" stroke-linecap="round"/>`;for(const [p,q] of [[x.a,a],[x.b,b]])if(p.code!=='IND'){h+=`<rect x="${q[0]-4*u}" y="${q[1]-4*u}" width="${8*u}" height="${8*u}" transform="rotate(45 ${q.join(' ')})" fill="var(--green)" stroke="var(--card)" stroke-width="${1.5*u}"/>`;lab.push([q,p.n.replace(' airport',''),2])}}
    t.stops.forEach((s,j)=>{const a=xy(s),pk=PARKS[s.id],o=ord&&me?ord.indexOf(s.k):j,off=o<0,r=(sel===s.k?13:!me?sm?5.5:7:sm&&t.stops.length>14?7.5:sm?9.5:11)*u,num=me&&!off&&r>7.6*u;if(pk){if(on[s.id]&&!me)return;on[s.id]=true}
      B.push([a[0]-r,a[1]-r,a[0]+r,a[1]+r]);lab.push([a,s.n,sel===s.k?0:me?1:3]);
      const d=`<g class="dot" data-go="${s.k}"${pk?` data-p="${s.id}"`:''} tabindex="0" role="button" aria-label="${E(s.n)}, stop ${j+1}"><circle cx="${a[0]}" cy="${a[1]}" r="${Math.max(r,(sm?7:11)*u)}" fill="transparent"/><circle cx="${a[0]}" cy="${a[1]}" r="${r}" fill="${off?'var(--card)':col(i)}" stroke="${off?col(i):'var(--card)'}" stroke-width="${(sel===s.k?3:1.5)*u}"/>${num?`<text class="no" x="${a[0]}" y="${a[1]+4.3*u}" style="font-size:${12*u}px;fill:${nc(i)}">${o+1}</text>`:''}</g>`;me?hi+=d:lo+=d})});
  if(!ord)T.forEach(t=>{for(const {v} of t.stops.length?seqOf(t):[])if(v&&hasPin(v)){const q=proj(v),r=5*u;B.push([q[0]-r,q[1]-r,q[0]+r,q[1]+r]);lab.push([q,v.n,2]);hi=`<circle cx="${q[0]}" cy="${q[1]}" r="${r}" fill="${KIND[v.c][2]}" stroke="var(--card)" stroke-width="${1.8*u}" pointer-events="none"/>`+hi}});
  if(!ord)for(const k of ids)if(!on[k]){const a=at[k],r=(sm?5.5:7.5)*u,sn=isSeen(k);B.push([a[0]-r,a[1]-r,a[0]+r,a[1]+r]);lab.push([a,PARKS[k].n,sn?4:2]);
    lo=`<g class="dot" data-miss="${k}" data-p="${k}" tabindex="0" role="button" aria-label="Add ${E(PARKS[k].n)}${sn?', visited before':''}"><circle cx="${a[0]}" cy="${a[1]}" r="${Math.max(r,(sm?7:11)*u)}" fill="transparent"/><circle cx="${a[0]}" cy="${a[1]}" r="${r}" fill="var(--card)" stroke="${sn?'var(--gold)':'var(--ink)'}" stroke-width="${2.5*u}"/></g>`+lo}
  B.push([hm[0]-g,hm[1]-g,hm[0]+g,hm[1]+g]);lab.push([hm,'Indianapolis',0]);
  return h+lo+hi+`<rect x="${hm[0]-g}" y="${hm[1]-g}" width="${2*g}" height="${2*g}" fill="var(--ink)" stroke="var(--card)" stroke-width="${1.5*u}" pointer-events="none"/>`+names(lab,B,u,box,el);
}
// The small card for a stop you click on the map
function placePop(){
  const q=$('pop'),f=pop&&find(pop);if(!f||ord||picking){pop=null;q.hidden=true;return}
  const d=document.querySelector(`#mapbox .dot[data-go="${pop}"]`);if(!d){q.hidden=true;return}
  const s=f.s,r=calc(f.t).rows[f.j];
  q.innerHTML=`${ART(PARKS[s.id]?s.id:s.c||s.id)}<div><b>${E(s.n)}</b><p>${span(r.a,r.b)}, ${pl(s.d,'day')}</p><p class="row"><button class="b" id="popd">Details</button><button class="b" data-rm="${s.k}">Remove</button></p></div><button class="bx" id="popx" aria-label="Close">×</button>`;q.hidden=false;near(q,d);
}
const near=(q,d)=>{const b=d.getBoundingClientRect(),m=$('mapbox').getBoundingClientRect(),x=b.left+b.width/2-m.left,w=q.offsetWidth,h=q.offsetHeight,y=b.top-m.top;q.style.left=Math.max(6,Math.min(m.width-w-6,x-w/2))+'px';q.style.top=(y>h+12?y-h-8:Math.min(y+b.height+8,Math.max(6,m.height-h-6)))+'px'};
const zoom=f=>{if(gm){gzoom(f);return}if(f==='leg')fit(true);else if(!+f)fit();else{const w=Math.min(1500,Math.max(90,vb[2]*f)),k=w/vb[2];vb=[vb[0]+vb[2]*(1-k)/2,vb[1]+vb[3]*(1-k)/2,w,vb[3]*k]}drawMap()};

/* ---------- permits ---------- */
const mmdd=d=>iso(d).slice(5),bkey=(s,i)=>s.k+'-'+i;
const applies=(r,p)=>!p.from||mmdd(r.a)<=p.to&&mmdd(r.b)>=p.from;
function opens(r,p){const w=p.when,t=toD(iso(Date.now()/DAY-new Date().getTimezoneOffset()/1440));let d=null;
  if(w.d)d=r.a-w.d;if(w.on)d=toD(w.on);if(w.m){const [y,m]=iso(r.a).split('-').map(Number);d=m===1?toD(y-1+'-12-01'):toD(y+'-'+String(m-1).padStart(2,'0')+'-01')}
  return d===null?{d:w.now?t:null,now:!!w.now,txt:w.now?'Book now':'Buy any time'}:d<=t?{d:t,now:true,txt:'Book now'}:{d,now:false,txt:'Opens about '+md(d)+(iso(d).slice(0,4)==='2027'?'':', '+iso(d).slice(0,4))};}
const permits=(r,p0=plan())=>(INFO[r.s.id]?.p||[]).map((p,i)=>({p,i,k:bkey(r.s,i),ok:applies(r,p),o:opens(r,p),b:p0.books?.[bkey(r.s,i)]||{}}));

/* ---------- shared pieces ---------- */
function find(k){for(const [i,t] of plan().trips.entries()){const j=t.stops.findIndex(s=>s.k===k);if(j>=0)return {t,i,j,s:t.stops[j]}}}
const pick1=(id,v,o)=>`<select id="${id}">${o.map(([a,b])=>`<option value="${E(a)}"${String(a)===String(v)?' selected':''}>${E(b)}</option>`).join('')}</select>`;
const seasonTag=q=>q===null?'':q>=2.5?'<span class="tg">Best season</span>':q>=1.6?'<span class="tg">Good season</span>':`<span class="tg ${q<.75?'x':'w'}">Off season</span>`;
const todo=r=>permits(r).filter(x=>x.ok&&x.p.need&&!x.b.done).length;
const PASS='https://www.recreation.gov/pass';
const maps=(a,b)=>`https://www.google.com/maps/dir/?api=1&origin=${a.lat},${a.lon}&destination=${b.lat},${b.lon}`;

// A trip leaves when its earliest leg does.
const lead=p=>Math.min(...p.trips.map(t=>toD(t.start)));
// Text that turns into a date field when clicked
const dateIn=(id,v,lab)=>`<span class="dt"><span>${dow(toD(v))}, ${md(toD(v))}${v.startsWith('2027')?'':', '+v.slice(0,4)}</span><input id="${id}" type="date" min="${isH(plan())?'1950-01-01':'2026-01-01'}" max="${isH(plan())?today():'2035-12-31'}" value="${v}" aria-label="${E(lab)}"></span>`;
const TRIPV=['trips','trip','build'],PLNV=['plans','plan','way','days','guide','bookings'],STEPV=['plan','way','days','guide','bookings'],OLDV={ideas:'plans',compare:'plans',calendar:'home',log:'trips'};
function header(){
  const p=plan(),H=isH(p),L=H?plans().filter(isH).sort((a,b)=>lead(b)-lead(a)):plans().filter(x=>!isH(x)&&(ours(x)||x.status||x.id===cur)),on=STEPV.includes(view);$('bar2').hidden=!on;document.querySelector('header').classList.toggle('stepping',on);$('allt').hash=H?'#trips':'#plans';$('allt').lastChild.textContent=H?'Trip Log':'All trips';$('steps').hidden=$('tacts').hidden=!on;
  if(on)$('steps').innerHTML=`<label>Trip<select id="pcur">${L.map(x=>`<option value="${x.id}"${x.id===cur?' selected':''}>${E(x.name)}${x.status==='next'?' (committed)':isH(x)?' (past)':''}</option>`).join('')}</select></label><ol>${(H?[['bookings','Budget, packing and notes','Budget and notes']]:[['plan','Choose parks','Parks'],['way','Along the way','Explore'],['days','Plan each day','Days'],['guide','Trip guide','Guide'],['bookings','Bookings','Bookings']]).map(([v,t,s],i)=>`<li><a href="#${v}"${view===v?' aria-current="step"':''}><i>${i+1}</i><span class="lw">${t}</span><span class="sw">${s}</span></a></li>`).join('')}<li>${H?`<button type="button" id="cstep" class="fin"><i>2</i><span class="lw">See the trip</span><span class="sw">See it</span></button>`:`<button type="button" id="cstep" class="${p.status?'on':''}" aria-pressed="${!!p.status}"><i>${p.status?'✓':6}</i>${p.status?'Committed':'Commit'}</button>`}</li></ol>`;
  for(const a of $('nav').children)(a.hash==='#'+view||a.hash==='#trips'&&(TRIPV.includes(view)||on&&H)||a.hash==='#plans'&&PLNV.includes(view)&&!(on&&H))?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');
  stepBar(on&&!H);tabUI();$('share').hidden=HOSTED;$('ics').hidden=HOSTED&&!dl;
}
// The strip under the steps: the trip in numbers while you build the route, and the way to the next step in the same corner on each one
const NEXTS={plan:['way','along the way'],way:['days','plan each day'],days:['guide','trip guide'],guide:['bookings','bookings'],bookings:['','commit']};
function stepBar(on){
  const p=plan(),t=p.trips[0],n=t.stops.length;$('stepb').hidden=!on;if(!on)return;$('figs').hidden=!['plan','way'].includes(view);const [to,say]=NEXTS[view];
  $('snext').innerHTML=!n||!to&&p.status?'':to?`<a class="b go" href="#${to}">Next: ${say}</a>`:`<button class="b go" data-snext="1">Next: ${say}</button>`;if($('figs').hidden)return;
  const c=calc(t),st=stats(p),np=new Set(t.stops.map(s=>s.id).filter(k=>PARKS[k])).size;
  $('figs').innerHTML=[np||!n?[np,np===1?'park':'parks']:[n,n===1?'stop':'stops'],...(np&&seqOf(t).length>np?[[seqOf(t).length-np,seqOf(t).length-np===1?'other stop':'other stops']]:[]),[n?c.days:0,'days'],[N(n?c.mi:0),'miles'],[N(n?c.hr:0),'hours driving'],...(c.flights&&n?[[c.flights,c.flights===1?'flight':'flights']]:[]),...(isH(p)?[]:[[n?'$'+N(Math.round(st.cost/50)*50):'$0','rough cost']])].map(a=>`<div><b>${a[0]}</b><span>${a[1]}</span></div>`).join('');
}
/* ---------- step 1: choose parks ---------- */
// Every trip is about the parks, so one without any gets a suggestion
const money=v=>v===0?'costs about the same':`costs about $${N(Math.abs(v))} ${v>0?'more':'less'}`,saves=v=>[v.days>0?`saves ${pl(v.days,'day')}`:'',v.hr>0?`means ${N(v.hr)} fewer hours driving`:'',money(v.cost)].filter(Boolean).join(', '),apN=a=>E(a.n.replace(' airport',''));
function airCards(t){
  const A=advice(t),c=calc(t),L=A.map(x=>{const n=i=>E(t.stops[i].n),to=l=>`${apN(l.A)} to ${apN(l.B)}`;
    if(x.k==='ends')return `<div class="adv"><div><b>Fly there and back</b><p>${to(x.a)}, then ${to(x.b)}. It ${saves(x)}, with a rental car included.</p></div><button class="b sm go" data-air="ends">Fly both ways</button></div>`;
    if(x.k[0]==='d')return `<div class="adv"><div><b>Driving to ${n(+x.k.slice(1))} may be easier</b><p>The drive is about ${x.drive} hrs, close to the time the flight takes door to door.</p></div><button class="b sm" data-air="${x.k}">Drive instead</button></div>`;
    return `<div class="adv"><div><b>${x.k==='back'?'Fly home':`Fly to ${n(+x.k)}`}</b><p>${to(x.l)}. It ${saves(x)}.${x.own?' Your own car would stay behind, so this works best if you also fly from home and rent.':''}</p></div><button class="b sm go" data-air="${x.k}">Fly this part</button></div>`});
  return `${c.strand?`<p class="goal">Your own car would be left at ${E(c.strand)}. Fly from home at the start, or drive this part.</p>`:''}${L.length?`<details class="advs" open><summary><h3>Worth flying (${L.length})</h3></summary>${L.slice(0,6).join('')}<p class="m">Times and costs are rough estimates from your settings, not live fares.</p></details>`:''}`;
}
function setAir(k){commit(p=>{const t=p.trips[0],a0=calc(t).rows[0].a;if(k==='ends'){t.stops[0].fly=true;t.fb=true}else if(k==='back')t.fb=true;else if(k==='dback')delete t.fb;else if(k[0]==='d')delete t.stops[+k.slice(1)].fly;else t.stops[+k].fly=true;t.start=iso(toD(t.start)+a0-calc(t).rows[0].a)});toast('Updated. Your first park keeps its date.',true)}
function planView(){
  const p=plan(),t=p.trips[0],c=calc(t),st=stats(p),n=t.stops.length,np=new Set(t.stops.map(s=>s.id).filter(k=>PARKS[k])).size;
  $('mtools').hidden=!!ord||picking||!n;$('ordb').hidden=$('short').hidden=n<3;$('zleg').hidden=!n;$('bar').hidden=!ord&&!picking;$('bargo').hidden=!ord;$('map').classList.toggle('pick',picking);
  if(ord){$('bart').textContent=ord.length<n?`Click stops in the order you want. ${ord.length} of ${n} picked. Any you skip go last.`:'All stops picked.';$('bargo').disabled=!ord.length}else if(picking)$('bart').textContent='Click the map where the stop should go.';
  const slack=t.stops.some((s,i)=>c.rows[i].t>c.rows[i].least)||c.ret>c.retLeast,hopRow=(l,k,a,b,d,x='')=>l.air?`<b>Fly ${l.A.code} to ${l.B.code}</b>, about ${dtxt(l.air)} door to door${l.mi>4?`, plus ${N(l.mi)} miles by car`:''}. <a href="${fares(l,d)}" target="_blank" rel="noopener">Check fares</a>${l.must?'':` <button class="lk" data-air="${k==='back'?'dback':'d'+k}">Drive instead</button>`}`:`${N(l.mi)} miles, ${l.hr} hrs${noRoad(a,b)}${x} <a href="${maps(a,b)}" target="_blank" rel="noopener">Directions</a>${l.hr>=5?` <button class="lk" data-air="${k}">Fly instead</button>`:''}`;
  $('list').innerHTML=`<div id="thead"><input id="pn" class="ie big" maxlength="40" value="${E(p.name)}" aria-label="Trip name" title="Click to rename"><p class="lv">Leaves ${dateIn('pd',t.start,'Departure date')}${n?`, back ${dow(c.end)}, ${md(c.end)}`:''}</p>${slack?'<p><button class="b sm" id="tight" title="Removes extra days on the road that your settings do not require">Use fewest driving days</button></p>':''}</div>${gShareBox()}${n?airCards(t):''}
  ${n?`${stopList(t,c,hopRow)}<p class="hm"><b>${E(endPt(t).n)}</b>, ${c.ret?'back '+dow(c.end)+' '+md(c.end):'the same day as the last stop'}</p>
  <p class="row" style="padding-top:12px"><a class="b go" href="#way">Next: along the way</a><button class="b" id="addb">Browse parks and towns</button></p><details class="srcs"><summary>Where the suggested days come from</summary><p class="m">The middle of what six guides recommend, most by people who've been to nearly every park: ${STAYSRC.map(([n,u])=>`<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join(', ')}. Miles and hours are estimates.</p></details>`:`${addBox(t,true)}<p style="padding:10px 4px">Press the parks you want on the map, or add them here. They're put in the shortest driving order for you, and the next step shows what else is worth seeing on the way.</p><p><button class="b" id="addb">Browse parks and towns</button></p>`}`;
}
// What there is to know about a park. r is the visit, when it is on the open trip.
function about(id,r){
  const I=INFO[id],you=new Set();if(r)for(let d=r.a;d<=r.b;d++)you.add(mon(d));
  const strip=(lab,str,c,names)=>`<span>${lab}</span>${[...str].map((v,i)=>`<i class="${c}${v}${you.has(i)?' you':''}" title="${names[v]}">${M[i]}</i>`).join('')}`;
  const pm=r?permits(r):I.p.map(p=>({p,ok:true,b:{}}));
  return `<div class="pg">${alertsFor(id)}<div class="w"><h3>When to go</h3><div class="mos">${strip('Season',PARKS[id].s,'s',['Closed or severe','Poor','Good','Best'])}${strip('Crowds',I.c,'c',['Closed','Quiet','Steady','Busy'])}</div><p class="key"><span><i class="s3"></i>Best</span><span><i class="s2"></i>Good</span><span><i class="s1"></i>Poor</span><span><i class="s0"></i>Closed or severe</span><span><i class="c1"></i>Quiet</span><span><i class="c2"></i>Steady</span><span><i class="c3"></i>Busy</span>${r?'<span>Outlined months are yours</span>':''}</p></div>
  <div class="w"><h3>Don't miss</h3><ul>${I.hi.split(', ').map(x=>`<li>${E(x[0].toUpperCase()+x.slice(1))}</li>`).join('')}</ul></div>
  ${parkHikes(id)}
  <div class="w"><h3>Closures and limits</h3>${I.cl.length?`<ul>${I.cl.map(x=>`<li>${E(x)}</li>`).join('')}</ul>`:'<p>None noted.</p>'}</div>
  <div class="w"><h3>Passes and permits</h3><div class="pm"><b>Entrance</b><p>${I.fee==='pass'?`The annual pass covers the entrance fee. <a href="${PASS}" target="_blank" rel="noopener">Buy the pass</a>`:I.fee==='free'?'No entrance fee.':E(I.fee)}</p></div>${pm.map(x=>`<div class="pm"><b>${E(x.p.n)}</b><span class="tg ${r&&!x.ok?'':x.p.need?'w':''}">${r&&!x.ok?'Not needed on your dates':x.p.need?'Needed':'For this activity'}</span><p>${E(x.p.cost)}. ${E(x.p.how)}</p><p><a class="buy" href="${x.p.url}" target="_blank" rel="noopener">${E(x.p.go)}</a></p>${r&&x.ok?`<label style="display:flex;align-items:center;gap:8px;margin-top:6px;color:var(--ink)"><input type="checkbox" id="bp-${x.k}" data-b="${x.k}"${x.b.done?' checked':''}>${x.b.done?'Booked':'Mark as booked'}<span class="m">${x.b.done?'':x.o.txt}</span></label>`:''}</div>`).join('')||'<div class="pm"><p>No permits or timed tickets needed for a normal visit.</p></div>'}</div></div>
  <p class="m" style="margin-top:12px">${factsSay()}Season, crowd, permit and hike notes were written by hand and last reviewed ${CHECKED}. <a href="${NPS(id)}" target="_blank" rel="noopener">Confirm on the official park page</a></p>`;
}
function parkView(){
  const f=sel&&find(sel);if(!f){sel=null;$('park').classList.remove('open');$('park').innerHTML=`<p>${isH(plan())?'Choose a stop in the list to change its dates or notes.':'Choose a stop in the list to see its season, closures, passes and permits.'}</p>`;return}
  const r=calc(f.t).rows[f.j],s=f.s,I=INFO[s.id];
  const ck=checks(r).filter(x=>x.l||/Queen IV/.test(x.m));
  $('park').innerHTML=`<header>${ART(PARKS[s.id]?s.id:s.c||s.id,'hero')}<div style="flex:1"><h2>${E(s.n)}</h2><p>${dow(r.a)} ${md(r.a)}${r.b>r.a?' to '+dow(r.b)+' '+md(r.b):''}, stop ${f.j+1} on ${E(plan().name)}</p></div><button class="b" id="pclose">Close</button></header>
  <div class="ed"><label>Arrive<input id="e-a" type="date" value="${iso(r.a)}"></label><label>Days here<input id="e-d" type="number" min="1" max="60" value="${s.d}"></label><label>Driving days before<input id="e-t" type="number" min="${r.least}" max="14" value="${r.t}"></label><p class="m" style="align-self:end">${REC[s.id]?`Guides suggest ${recSay(s.id)}`:''}</p><label class="w">Your notes<textarea id="e-note" rows="2" maxlength="500" placeholder="Lodging, hikes, reminders">${E(s.note)}</textarea></label><details class="w"><summary>More settings</summary><div class="ed" style="padding:8px 0 0;margin:0"><label>Name<input id="e-n" maxlength="60" value="${E(s.n)}"></label><label>Miles to here<input id="e-mi" type="number" min="0" value="${r.l.mi}"></label><label>Hours to here<input id="e-hr" type="number" min="0" step=".25" value="${r.l.hr}"></label></div></details><button class="b w" id="e-rm" style="color:var(--bad);justify-self:start">Remove this stop</button></div>
  <p><button class="b go" data-dk="${s.k}_0">${isH(plan())?'Fill in these days':'Plan these days'}</button></p>
  ${isH(plan())?'':ck.length?`<ul style="padding:0;list-style:none;margin-top:12px;display:grid;gap:6px">${ck.map(x=>`<li><span class="tg ${x.l===2?'x':x.l?'w':''}">${x.l===2?'Fix':x.l?'Watch':'Good'}</span> ${E(x.m)}</li>`).join('')}</ul>`:''}
  ${I&&!isH(plan())?about(s.id,r):''}`;
}

/* ---------- bookings, calendar ---------- */
// The committed trip on a calendar, for the home page
function calendar(p){
  const map={};p.trips.map(calc).forEach((c,i)=>{if(!c.rows.length)return;for(const D of planDays(p))map[D.d]={i,k:D.kind==='stop',id:D.id,n:dayName(D),f:flyDay(D)||(D.last||D.kind==='home'&&D.w===c.ret)&&c.back.air}});
  const ds=Object.keys(map).map(Number);let h='';
  if(ds.length){let [y,mo]=iso(Math.min(...ds)).split('-').map(Number);const last=iso(Math.max(...ds)).slice(0,7);
    for(let g=0;g<36;g++){const k=y+'-'+String(mo).padStart(2,'0');if(k>last)break;const f=toD(k+'-01'),n=new Date(Date.UTC(y,mo,0)).getUTCDate();if(f+n<=tday()){if(++mo>12){mo=1;y++}continue}
      h+=`<div class="mo"><h3>${F(f,{month:'long'})}${y===2027?'':' '+y}</h3><div>${'<i></i>'.repeat(wd(f))}${Array.from({length:n},(_,j)=>{const e=map[f+j];return e?`<i class="${e.k?'p':'v'}" style="--c:${col(e.i)};--n:${nc(e.i)}" title="${E(e.n)}" data-cday="${p.id}:${e.id}" role="button" tabindex="0" aria-label="${md(f+j)}, ${E(e.n)}${e.f?', flight':''}">${j+1}${e.f?'<u aria-hidden="true">✈</u>':''}</i>`:`<i>${j+1}</i>`}).join('')}</div></div>`;if(++mo>12){mo=1;y++}}}
  return h;
}
// A park's dates count only once a trip is marked Committed
const committed=k=>{let b=null;for(const p of plans())if(p.status==='next')for(const t of p.trips)for(const r of calc(t).rows)if(r.s.id===k&&r.b>=tday()&&(!b||r.a<b.r.a))b={r,p,t};return b};
// Every park belongs to one region, by state
const REGIONS=['Northwest','Southwest','Northeast','Southeast','Central','Alaska','Islands'];
const REG=Object.fromEntries(`Northwest olym mora noca crla glac yell grte
Southwest redw lavo yose pinn kica sequ deva jotr chis grba zion brca care arch cany grca pefo sagu chir romo blca grsa meve whsa cave gumo bibe
Northeast acad shen neri
Southeast grsm cong ever bisc drto maca
Central badl wica thro voya isro indu cuva jeff hosp
Alaska dena gaar glba katm kefj kova lacl wrst
Islands hale havo npsa viis`.split('\n').flatMap(l=>{const [r,...k]=l.split(' ');return k.map(x=>[x,r])}));
function parks(){
  const p=plan(),on={};p.trips.forEach(t=>calc(t).rows.forEach(r=>(on[r.s.id]??=[]).push(r)));const plain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036fʻ]/g,'');
  const all=Object.values(PARKS).sort((a,b)=>a.n.localeCompare(b.n)),q=plain($('pq').value.trim());
  const has={all:()=>true,seen:isSeen,no:k=>!isSeen(k)};
  $('pf').innerHTML=[['all','All'],['seen','Visited'],['no','Not Visited'],...REGIONS.map(x=>[x,x])].map(([k,t])=>`<button class="b" data-f="${k}" aria-pressed="${filt===k}">${E(t)}</button>`).join('');
  $('grid').innerHTML=all.filter(k=>(has[filt]?has[filt](k.id):REG[k.id]===filt)&&(!q||plain(k.n+' '+k.st+' '+(k.far||'')).includes(q))||info===k.id).map(k=>{const o=on[k.id]?.[0],sn=isSeen(k.id),nd=INFO[k.id].p.some(x=>x.need),op=info===k.id,cm=committed(k.id),when=cm?`Committed, ${span(cm.r.a,cm.r.b)}`:'';
    return `<button class="tile${sn?' seen':''}${op?' cur':''}" id="tile-${k.id}" data-info="${k.id}" aria-expanded="${op}">${ART(k.id)}<span class="cap"><b>${E(k.n)}</b><span>${E(k.st)}</span>${sn?'<span class="pt">Visited</span>':''}${when?`<span class="pt">${when}</span>`:''}${nd&&!sn?'<span class="pt">Ticket needed</span>':''}</span></button>${op?`<article class="more" id="more"><header>${ART(k.id,'hero')}<div style="flex:1"><h2>${E(k.n)}</h2><p>${E(k.st)}</p><p>${cm?`On ${E(cm.p.name)}, ${span(cm.r.a,cm.r.b)}`:o?`On ${E(p.name)}`:'Not on '+E(p.name)}</p><div class="row" style="margin-top:10px"><button class="b go" data-newpark="${k.id}">Write a log entry</button>${o?`<button class="b" data-sel="${o.s.k}">Show on route</button>`:`<button class="b" data-ptog="${k.id}">Add to ${E(p.name)}</button>`}<label class="vis"><input type="checkbox" id="seen-${k.id}" data-seen="${k.id}"${sn?' checked':''}${EV.has(k.id)?' disabled':''}>Visited${EV.has(k.id)?', from your trips and log':''}</label></div></div><button class="b" data-info="${k.id}">Close</button></header>${parkGal(k.id)}${parkMore(k.id)}${about(k.id,cm?.r)}</article>`:''}`}).join('')||'<p>No parks match.</p>';if(info&&$('pcar'))galMount(info);
}

/* ---------- settings ---------- */
const hrs=[4,5,6,7,8,9,10,11,12],late=[14,15,16,17,18,19,20,21,22,23,24],yn=[[0,'Use them'],[1,'Avoid them']];
// [key, label, help, min, max, step] or [key, label, help, choices]
const SETS=[
 ['Driving','These decide how many days each drive takes, on every page.',[
  ['max','Most driving hours in a day','Time at the wheel, not counting breaks.',1,18,.5],['run','Most long driving days in a row','A drive that needs more gets a rest day. You get a warning when separate drives add up to more.',1,30,1],
  ['brk','Break minutes for every 2 hours','Gas, food and stretching.',0,90,5],['go','Earliest start','',hrs.map(h=>[h,clock(h)])],['arr','Latest arrival','Shorter days mean fewer driving hours fit.',late.map(h=>[h,h===24?'Midnight':clock(h)])],
  ['veh','What you are driving','Slower vehicles add time to every drive.',[[1,'Car or SUV'],[1.1,'Campervan or small RV'],[1.2,'Large RV or towing']]]]],
 ['Flying','You can fly any part of a trip. After a flight, the costs include a rental car.',[
  ['fly','Flight ideas','Shows where a flight would save real time.',[[0,'Never suggest flying'],[1,'Suggest flights that save time']]],['flyover','Always worth flying if it saves, hours','Fewer hours count too, when a flight saves a whole day.',2,60,1],['airh','Airport time each way, hours','Getting there early, a connection and picking up the car.',1,14,.5],
  ['fare','Airfare, $ per person each way','',0,3000,25],['rent','Rental car, $ per day','',0,600,5],['ppl','Travelers','',1,12,1]]],
 ['Planning','Used when you add a park.',[
  ['stay','Days at a new stop','',1,14,1],['place','Where a new stop goes','',[[0,'Where it adds the fewest miles'],[1,'At the end of the trip']]],['pto','Weekdays you can take off','Use 0 for no limit. You get a warning when a trip uses more.',0,366,1]]],
 ['Google roads','These apply when Google roads is on.',[['toll','Toll roads','',yn],['hwy','Highways','',yn]]],
 ['Costs','Placeholders, so enter your own figures.',[
  ['mpg','Miles per gallon','',1,150,1],['gas','Gas, $ per gallon','',0,20,.05],['bed','Lodging, $ per night','',0,3000,5],['food','Food for everyone, $ per day','',0,2000,5],['local','Miles around each stop per day','',0,300,5]]]];
const SK=Object.fromEntries(SETS.flatMap(g=>g[2]).map(x=>[x[0],x]));
const okSet=(k,v)=>{const x=SK[k];v=+v;return x&&v===v&&(Array.isArray(x[3])?x[3].some(c=>c[0]===v):v>=x[3]&&v<=x[4])};
const STABS=[['backup','Backup and calendar'],['phone','Phone app'],['bin','Recently deleted'],['parks','Park alerts'],['trip','Driving and costs'],['journal','Journal reading'],['maps','Google Maps']];let stab='backup';
function settings(){
  const TB=STABS.filter(([k])=>!(HOSTED&&(k==='journal'||k==='maps')));if(!TB.some(x=>x[0]===stab))stab='backup';$('setnav').innerHTML=TB.map(([k,t])=>`<button class="b" data-stab="${k}" aria-pressed="${stab===k}">${t}</button>`).join('');
  document.querySelectorAll('#v-settings [data-sp]').forEach(x=>x.hidden=x.dataset.sp!==stab);$('gsay').innerHTML=(gkey()?(GS.on?'Google maps and roads are on. ':GS.bad?'Google didn\'t accept the key or couldn\'t be reached. Check that its APIs are on, then reload. ':'')+(SET.gkey?'The key is in your shared settings, so it works on every device either of you signs in on.':'The key is only in this browser.'):'No key yet. With one, every route map uses Google\'s map and roads, adding a place searches Google, and Where to stay shows star ratings. Until then the roads come from OpenStreetMap.')+gShareBox();
  const grp=L=>L.map(([t,d,l])=>`<section><h3>${t}</h3><p class="m">${d}</p><div class="sg">${l.map(([k,n,h,a,b,st])=>`<label>${n}${Array.isArray(a)?pick1('set-'+k,SET[k],a):`<input id="set-${k}" type="number" inputmode="decimal" min="${a}" max="${b}" step="${st}" value="${SET[k]}">`}${h?`<span>${h}</span>`:''}</label>`).join('')}</div></section>`).join('');$('setg').innerHTML=grp(SETS.filter(x=>x[0]!=='Google roads'));$('setgg').innerHTML=grp(SETS.filter(x=>x[0]==='Google roads'));
  if(stab==='bin')binDraw();
  if(document.activeElement!==$('npskey'))$('npskey').value=SET.nps||'';if(document.activeElement!==$('set-rk'))$('set-rk').value=SET.rk||'';$('set-gem').checked=!!SET.gem;$('aihost').textContent=HOSTED?'mattdye89.github.io':location.hostname;phoneSet();$('npsm').textContent=HOSTED?'Alerts work on your own site, not inside Claude. A key saved here is not used.':[CLOUD?user?SET.nps?'Saved to your shared account. It works in every browser where either of you signs in.':'':'Sign in first, so the key saves to your shared account and works in every browser.':'',alErr||(AL.at?'Last checked '+ago(AL.at)+'.':'')].filter(Boolean).join(' ');$('hostb').hidden=!HOSTED;
  $('setsum').innerHTML=`<p><b>About ${Math.round(cap()*4)/4} hours of driving fit in a day</b>, between ${clock(SET.go)} and ${SET.arr===24?'midnight':clock(SET.arr)} with breaks.</p>${plans().filter(p=>ours(p)||p.status==='next').map(p=>{const s=stats(p);return `<p>${E(p.name)}: ${pl(s.days,'day')}, ${pl(s.wk,'weekday')}, ${N(s.hr)} hours driving, about $${N(Math.round(s.cost/100)*100)}</p>`}).join('')}`;
}
const VIEWS={home,parks,sights,trips,trip:tripView,build:buildView,plans:plansView,days:daysView,guide:guideView,way:wayView,photos:photosView,settings,plan:()=>{planView();parkView()},bookings};
// Fields whose half-typed text must survive an update from the other person
const TYPES='main input:not([type=checkbox]):not([type=date]):not([type=search]),main textarea,.ie';let drawing=false;
// On narrow screens the rows of buttons scroll, so bring the chosen one into view
const tabsIn=()=>document.querySelectorAll('.ftabs,#steps ol,#pf').forEach(b=>{if(b.scrollWidth<=b.clientWidth+4||!b.clientWidth)return;const a=b.querySelector('[aria-pressed=true],[aria-current]');if(!a)return;const r=a.getBoundingClientRect(),q=b.getBoundingClientRect();if(r.left<q.left+12||r.right>q.right-12)b.scrollLeft+=r.left-q.left-(q.width-r.width)/2});
function render(refit){
  if(['plan','way','days','guide'].includes(view)&&isH(P[cur])){const id=cur;cur=first();sel=null;if(!isH(P[cur])||id!==cur){openBuild(id);return}}   // a trip you've taken is edited in the Trip Log
  if(view==='bookings'&&!bookings.set){bookings.set=true;if(!['plan','way','days','guide'].includes(view0)){const n=nextUp();if(n)cur=n.p.id}}
  const a=document.activeElement?.id,y=$('list').scrollTop;if(curWant&&P[curWant]&&!P[curWant].gone){cur=curWant;curWant=null;tr=0}unleg();if(P[cur]&&!P[cur].gone&&split(P[cur]))cur=plans().find(p=>p.par===cur)?.id||cur;if(!P[cur]||P[cur].gone||split(P[cur]))cur=first();tr=0;if(tr>=plan().trips.length)tr=0;evidence();
  const ae=document.activeElement,typed=ae?.matches?.(TYPES)&&ae.dataset.was!==undefined&&ae.value!==ae.dataset.was?[ae.value,ae.selectionStart,ae.dataset.was]:null;drawing=true;
  for(const v in VIEWS)$('v-'+v).hidden=v!==view;for(const v of ['days','guide','trip','build'])if(v!==view&&$('v-'+v).firstChild)$('v-'+v).replaceChildren();
  header();VIEWS[view]();if(ROADS.on)roads();$('list').scrollTop=y;if(refit)vb=null;drawMap();
  if(a&&$(a)&&document.activeElement!==$(a)){focus0.ok=true;$(a).focus({preventScroll:true});focus0.ok=false}
  if(typed&&$(a)){$(a).value=typed[0];$(a).dataset.was=typed[2];try{$(a).setSelectionRange(typed[1],typed[1])}catch{}}
  drawing=false;hydrate();tabsIn();gAuto();
  try{localStorage.setItem('parks27ui',JSON.stringify({cur:curWant||cur,tr:curWant?wantTr:tr,sel,dk}))}catch{}
}

/* ---------- changes, undo, saving ---------- */
const snap=id=>({id,v:P[id]?cl(P[id]):null});
// Undo steps remember what your change was, so undoing it leaves the other person's edits alone.
// A committed trip keeps its plan until you reopen it. Bookings, packing and spending stay open.
function commit(f,refit){const id=cur,was=snap(id);f(plan());if(same(was.v,plan()))return render(refit);
  if(was.v.status==='next'&&plan().status==='next'&&!same(was.v.trips,plan().trips)){P[id]=was.v;render();sure('Reopen this trip?',`${was.v.name} is committed, so its plan is locked. Reopen it to make changes, then commit it again from the trip guide.`,()=>{if(cur!==id)return;commit(p=>{delete p.status});try{commit(f,refit)}catch{render()}toast('Reopened, and your change is in.',true)},'Reopen and change it');return}
plan().at=Date.now();was.w=cl(plan());past.push(was);if(past.length>80)past.shift();next=[];save(id);render(refit)}
function swap(from,to){const s=from.pop();if(!s)return;const now=snap(s.id);if(s.v){P[s.id]=s.w&&now.v?{...clean(mergePlan(s.w,now.v,s.v)),id:s.id}:s.v;P[s.id].at=Date.now();if(!s.v.gone)cur=s.id;now.w=cl(P[s.id])}else delete P[s.id];to.push(now);ord=null;save(s.id);render(true)}
let dl=null,toastT;const toast=(m,un)=>{toast.f=typeof un==='function'?un:null;$('toast').textContent=m;if(un){const b=document.createElement('button');b.id='undo';b.textContent='Undo';$('toast').append(b)}$('toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').hidden=true,un?8000:4000)};
const LS='parks27',sync=m=>{const e=$('sync'),ok=/^(All changes saved|Saving|Connecting|Saved in this browser|Sign in to share)$/.test(m)||/^(Offline|Weak)/.test(m)&&!dirty.size&&!hdirty.size;e.textContent=m;e.hidden=ok},dirty=new Set();let saveT,busy=false;
const LD='parks27draft',local=()=>{try{localStorage.setItem(LS,JSON.stringify({P,SET}));return true}catch{return false}};
function save(id){dirty.add(id);clearTimeout(saveT);if(!live){sync(local()?CLOUD?user?'Saved here. Will share when connected':'Saved here. Sign in to share':'Saved in this browser':'Not saved: this browser blocks storage');return}sync('Saving');saveT=setTimeout(flush,600)}
// base holds the last shared version of each trip, so edits made by both people can be combined.
const LB='parks27base',base={},pushing=new Set();let user=null,fb=null,offs=[];
const path=id=>id==='settings'?'settings/main':'plans/'+id,val=id=>id==='settings'?cl(SET):P[id]?cl(P[id]):null,tidy=(id,v)=>{if(id==='settings')return v&&cl(v);const c=clean(v);return c&&{...c,id}};
const both=(id,b,m,t)=>id==='settings'?merge(b,m,t):tidy(id,mergePlan(b,m,t))||m;
// A starting trip nobody has shared yet still has a common original to compare with.
const origin=id=>base[id]||(id==='settings'?null:tidy(id,PRE.find(p=>p.id===id)));
const put=(id,v)=>{if(same(val(id),v))return false;if(id==='settings')loadSet(v);else P[id]=cl(v);return true};
const mirror=()=>{if(!CLOUD)return;local();try{localStorage.setItem(LB,JSON.stringify(base))}catch{}};
// Takes in a version from the shared database. Anything of mine that isn't saved yet is laid on top.
function got(id,raw){const v=tidy(id,raw);if(!v)return false;const b=origin(id)||v,mine=val(id);base[id]=v;return put(id,mine&&(dirty.has(id)||pushing.has(id))?both(id,b,mine,v):v)}
async function flush(){
  if(!live)return;if(busy){saveT=setTimeout(flush,400);return}busy=true;let bad=false;
  for(const id of [...dirty]){dirty.delete(id);pushing.add(id);const mine=val(id),b=origin(id);   // both read now, so later arrivals can't look like changes of mine
    try{let out=mine;
      if(db.update){out=await Promise.race([db.update(path(id),raw=>{const t=raw&&tidy(id,raw);if(!mine)return null;if(!t||!b||same(t,b))return mine;const o=both(id,b,mine,t);if(id!=='settings')o.at=Date.now();return o}),new Promise((_,no)=>setTimeout(()=>no(Error('offline')),12000))])}
      else if(mine)await db.doc(path(id)).set(mine);else await db.doc(path(id)).delete();
      if(out){const now=val(id);base[id]=cl(out);if(now&&put(id,same(now,mine)?out:both(id,mine,now,out))&&!dg)render()}else delete base[id]}
    catch(e){bad=true;dirty.add(id);if(e?.code==='permission-denied'||!db.update){dirty.delete(id);toast('That change could not be shared. You may not have edit access.')}local()}
    pushing.delete(id)}
  busy=false;mirror();sync(bad?'Saved here. Will share when connected':'All changes saved');if(bad&&dirty.size)saveT=setTimeout(flush,8000);
}
const loadSet=v=>{const was=SET.toll+','+SET.hwy;for(const k in DEF)if(okSet(k,v?.[k]))SET[k]=+v[k];if(v?.fly===2)SET.fly=1;if(typeof v?.nps==='string')SET.nps=v.nps.replace(/[^\w-]/g,'').slice(0,80);if(typeof v?.rk==='string')SET.rk=v.rk.replace(/[^\w-]/g,'').slice(0,80);if(v&&'gem' in v)SET.gem=!!v.gem;if(typeof v?.gmid==='string')SET.gmid=v.gmid.replace(/[^\w-]/g,'').slice(0,60);if(typeof v?.gkey==='string'&&v.gkey)SET.gkey=v.gkey.replace(/[^\w-]/g,'').slice(0,80);else if(v?.gkey==='')SET.gkey='';if(v?.seen&&typeof v.seen==='object'){SET.seen={};for(const k in v.seen)if(PARKS[k])SET.seen[k]=!!v.seen[k]}if(SET.toll+','+SET.hwy!==was)ROADS.leg={}};
// Free Draft is now part of Plan. An old draft becomes a trip once, so nothing is lost.
function oldDraft(){try{const d=clean(JSON.parse(localStorage.getItem(LD)||'null'));localStorage.removeItem(LD);if(!d?.trips[0].stops.length)return;const c=cur,t=tr;addPlan({...d,name:'My draft'});past.pop();cur=c;tr=t;render(true);toast('Your free draft is now a trip called My draft.')}catch{}}
function useLocal(){try{const d=JSON.parse(localStorage.getItem(LS)||'null');if(d){for(const [k,v] of Object.entries(d.P||{})){const c=clean(v);if(c&&key(k)===k&&c.at>(P[k]?.at||0))P[k]={...c,id:k}}loadSet(d.SET)}}catch{}if(!P[cur]||P[cur].gone)cur=first();sync(CLOUD?'Sign in to share':'Saved in this browser');render(true);if(!CLOUD||!gget('parks27cloud'))oldDraft()}
async function boot(){
  if(!HOSTED){useLocal();if(CLOUD)cloud();return}
  const late=setTimeout(()=>{if(!live)useLocal()},10000);
  try{db=await claude.use('db')}catch{db=null}
  if(!db){clearTimeout(late);useLocal();return}
  listen(()=>clearTimeout(late),()=>{clearTimeout(late);if(!live)useLocal()});
}
function listen(ready,fail){
  offs.push(db.collection('plans').onSnapshot(s=>{
    if(s.metadata?.fromCache&&!live)return;const start=!live,ids=new Set(s.docs.map(d=>d.id));let ch=false;
    if(start){ready?.(s);if(CLOUD)join(s)}
    for(const d of s.docs){if(start&&HOSTED&&(P[d.id]?.at||0)>num(d.data()?.at,0,1e15,0))dirty.add(d.id);if(got(d.id,d.data()))ch=true}
    for(const id of Object.keys(base))if(id!=='settings'&&!ids.has(id)&&!pushing.has(id)){delete base[id];if(dirty.has(id))continue;const o=PRE.find(p=>p.id===id);if(o)P[id]=cl(o);else delete P[id];ch=true}
    live=true;if(start)hubListen();mirror();if(!dirty.size)sync('All changes saved');else if(start)save([...dirty][0]);if((ch||start)&&!dg)render(start);if(start)oldDraft();
  },e=>fail?.(e)));
  offs.push(db.doc('settings/main').onSnapshot(s=>{if(s.metadata?.fromCache&&CLOUD)return;if(s.exists){if(got('settings',s.data())&&!dg)render();mirror()}else if(CLOUD&&!same(SET,{...DEF,seen:{},nps:''}))save('settings')},()=>{}));
}

/* ---------- live sharing through Firebase ---------- */
// The first time this browser connects, trips changed here are kept: added if the shared set lacks them, or saved beside the shared one.
// After that, only edits made while disconnected are combined with what's shared.
function join(s){
  dirty.clear();const shared=new Map(s.docs.map(d=>[d.id,tidy(d.id,d.data())]));let old={};try{old=JSON.parse(localStorage.getItem(LB)||'{}')}catch{}
  if(gget('parks27cloud')===FIREBASE_CONFIG.projectId){for(const id in old){base[id]=old[id];if(id!=='settings'&&!same(P[id],old[id]))dirty.add(id)}if(old.settings&&!same(SET,old.settings))dirty.add('settings');
    for(const id in P)if(P[id].at&&!old[id])dirty.add(id)}
  else for(const p of Object.values(P)){if(!p.at)continue;const t=shared.get(p.id);if(!t)dirty.add(p.id);else if(!same({...t,at:0},{...p,at:0})&&!p.gone){const n=cl(p);n.id='c'+uid();n.name=p.name.slice(0,25)+' (my copy)';n.order=p.order+.5;n.at=Date.now();P[n.id]=n;dirty.add(n.id)}}
  gset('parks27cloud',FIREBASE_CONFIG.projectId);
}
const signUI=()=>{tabUI();pendUI();$('sign').hidden=!CLOUD;$('sign').textContent=user?'Sign out':'Sign in';$('sign').title=user?'Signed in as '+(user.email||''):'Sign in with Google to share trips'};
async function cloud(){
  signUI();if(fb||cloud.on)return;cloud.on=true;clearTimeout(cloud.t);sync('Connecting');
  try{fb=await firebaseConnect(FIREBASE_CONFIG)}catch{sync('Offline. Saved in this browser');cloud.t=setTimeout(cloud,30000);return}finally{cloud.on=false}
  setTimeout(()=>{if($('sync').textContent==='Connecting')sync('Weak signal. Saved on this device')},12000);
  fb.onUser(u=>{const was=user;user=u;signUI();if(!u){if(was){if(wiping)wipeKeys();location.reload()}else sync('Sign in to share');return}if(was)return;db=fb.db;sync('Connecting');
    listen(null,e=>{offs.forEach(f=>f?.());offs=[];live=false;if(e?.code==='permission-denied'){sync('No access');toast((u.email||'This account')+' is not on the list in your Firestore rules. Add it there, then sign in again.')}else sync('Not connected. Saved in this browser')})});
}
async function signIn(){
  if(!fb){toast('Still connecting to Firebase. Try again in a moment.');cloud();return}
  if(user){outAsk();return}
  try{await fb.signIn()}catch(e){const c=e?.code||'';if(/closed|cancelled/.test(c)){if(STAND)toast('Sign-in didn\'t finish. Try again.');return}toast(/unauthorized-domain/.test(c)?'Add '+location.hostname+' to the authorized domains in Firebase Authentication.':/popup-blocked/.test(c)?'Your browser blocked the sign-in window. Allow pop-ups for this site.':/operation-not-allowed|configuration-not-found/.test(c)?'Turn on Google sign-in in Firebase Authentication.':'Sign-in did not work. Check firebase-config.js. '+c)}
}

/* ---------- route editing ---------- */
const clamp=(v,a,b)=>Math.min(b,Math.max(a,Math.round(+v)||0));
// Sets a trip's stops. Any stop whose previous stop changed gets fresh miles, and only the driving days the settings require.
function setStops(t,arr){
  const was=new Map(t.stops.map((s,i)=>[s.k,i?t.stops[i-1].k:'start'])),last=t.stops.at(-1)?.k;carry(t,arr);t.stops=arr;
  arr.forEach((s,i)=>{if(was.get(s.k)!==(i?arr[i-1].k:'start')){delete s.mi;delete s.hr;s.t=0}});
  if(arr.length&&arr.at(-1).k!==last)t.ret=0;
}
// When a stop leaves, the places you'd pass through stay on the route. The ones on the way home stay with whichever stop is last.
function carry(t,arr){
  const Z=arr.at(-1);if(!Z)return;const old=t.stops,give=(s,q,home)=>{for(const [i,x] of Object.entries(s.x||{}))if(vias(s,home).some(v=>v.i===i)){const y={...s.x};delete y[i];s.x=y;q.x={...q.x,[q.x?.[i]?newId():i]:home?x:{...x,rt:1}}}};
  old.forEach((s,i)=>{if(s!==Z)give(s,Z,true);if(!arr.includes(s)){const q=old.slice(i+1).find(x=>arr.includes(x));if(q)give(s,q,false);else for(const [i,x] of Object.entries(s.x||{}))if(vias(s,false).some(v=>v.i===i))Z.x={...Z.x,[Z.x?.[i]?newId():i]:{...x,rt:2,w:1}}}});
}
const insert=(t,j,s)=>{const a=[...t.stops];a.splice(j,0,s);setStops(t,a)},drop=(t,k)=>setStops(t,t.stops.filter(s=>s.k!==k));
const best=(t,s)=>{let b=0,c=1/0;const S=startPt(t),Z=endPt(t);for(let j=0;j<=t.stops.length;j++){const a=t.stops[j-1]||S,z=t.stops[j]||Z,x=leg(a,s).mi+leg(s,z).mi-leg(a,z).mi;if(x<=c){c=x;b=j}}return [b,c]},spot=(t,s)=>SET.place?t.stops.length:best(t,s)[0];
// On a past trip a new stop takes the days that aren't spoken for yet
const histLeft=()=>{const t=plan()?.trips[0];return t?.h?Math.max(1,(t.fin?toD(t.fin):0)-(t.stops.length?calc(t).end:toD(t.start)-1)):99};
const mk=p=>({k:uid(),id:p.id||'x'+uid(),n:p.n,lat:p.lat,lon:p.lon,d:Math.min(histLeft(),recDays(p.id)||SET.stay),t:0,note:''});
// Moves stop k (or a new park, 'new:id') to position j of trip i. i = -1 takes it off the plan; j = null finds the best spot.
function moveTo(k,i,j,refit){
  const isNew=k.startsWith('new:'),f=isNew?null:find(k);if(isNew&&i<0||!isNew&&!f)return;
  if(f&&f.i===i&&j!==null&&(j===f.j||j===f.j+1))return;
  const before=stats(plan()).mi;
  commit(p=>{let s;if(isNew)s=mk(PARKS[k.slice(4)]);else{s=f.s;if(f.i===i){const a=f.t.stops.filter(x=>x.k!==k);if(j===null)j=f.j;a.splice(j>f.j?j-1:j,0,s);setStops(f.t,a);return}drop(f.t,k)}
    if(i<0)return;const t=p.trips[i];insert(t,j??spot(t,s),s)},refit!==false);
  const x=stats(plan()).mi-before;toast(i<0?'Taken off the trip.':x?`${x>0?'Adds':'Saves'} ${N(Math.abs(x))} miles. Dates updated.`:'Moved. Dates updated.',true);
}
// The order of a trip's stops that drives least, and how many miles it saves
function bestOrder(t){
  const q=ends(t),n=q.length,D=q.map(a=>q.map(b=>a===b||a.id===b.id?0:leg(a,b).mi)),len=o=>o.reduce((s,x,i)=>i?s+D[o[i-1]][x]:0,0);
  let o=q.map((_,i)=>i),L=len(o),go=true;
  while(go){go=false;for(let i=1;i<n-1;i++)for(let j=i+1;j<n-1;j++){for(const c of [[...o.slice(0,i),...o.slice(i,j+1).reverse(),...o.slice(j+1)],[...o.slice(0,i),...o.slice(i+1,j+1),o[i],...o.slice(j+1)],[...o.slice(0,i),o[j],...o.slice(i,j),...o.slice(j+1)]]){const l=len(c);if(l<L-.5){o=c;L=l;go=true}}}}
  return {S:o.slice(1,-1).map(i=>q[i]),save:len(q.map((_,i)=>i))-L};
}
// While a new trip is only parks, it keeps itself in the shortest order. Moving one yourself, or adding other stops, turns that off.
function autoSort(t){if(!t.auto||t.stops.length<2)return;if(seqOf(t).some(a=>!a.s||!PARKS[a.s.id])){return}const b=bestOrder(t);if(b.save>1)setStops(t,b.S)}
function shortest(){
  const t=plan().trips[tr],b=bestOrder(t);if(b.save<1){toast('This is already the shortest order found.');return}
  commit(()=>setStops(t,b.S),true);toast(`Saves about ${N(b.save)} miles. Dates moved, so check the season and ferry warnings.`,true);
}
function select(k,jump){const f=find(k);if(!f)return;sel=k;const go=view!=='plan';if(go){setView('plan');tr=f.i}render(jump||go);if(low.matches)$('park').classList.add('open');else if(tr>=0)show(k)}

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
  if(s)dragMove(x,y);dg.raf=requestAnimationFrame(autoScroll);
}
addEventListener('pointermove',e=>{
  if(!dg||e.pointerId!==dg.id)return;
  if(!dg.on){if(Math.hypot(e.clientX-dg.x,e.clientY-dg.y)<6)return;
    const r=dg.li.getBoundingClientRect();dg.on=true;dg.dx=dg.x-r.left;dg.dy=dg.y-r.top;dg.g=dg.li.cloneNode(true);dg.g.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));dg.g.removeAttribute('data-k');dg.g.classList.add('ghost');dg.g.style.width=r.width+'px';
    dg.mark=document.createElement('li');dg.mark.className='drop';dg.li.classList.add('lift');document.body.append(dg.g);document.body.classList.add('drag');dg.px=e.clientX;dg.py=e.clientY;dg.raf=requestAnimationFrame(autoScroll)}
  e.preventDefault();dragMove(e.clientX,e.clientY);
},{passive:false});
function dragEnd(ok){if(!dg)return;const d=dg;dg=null;if(!d.on)return;cancelAnimationFrame(d.raf);d.g.remove();d.mark.remove();d.li.classList.remove('lift');document.body.classList.remove('drag');document.querySelector('#tabs .over')?.classList.remove('over');supp=true;setTimeout(()=>supp=false,60);if(ok&&d.to)moveRow(d.k,d.to[1]);else render()}
addEventListener('pointerup',e=>{if(dg&&e.pointerId===dg.id)dragEnd(true)});addEventListener('pointercancel',()=>dragEnd(false));
document.addEventListener('click',e=>{if(supp){e.stopPropagation();e.preventDefault();supp=false}},true);
document.addEventListener('keydown',e=>{
  const kk=e.target.closest?.('.dpin,[data-cday]');if(kk&&(e.key==='Enter'||e.key===' ')){e.preventDefault();kk.dispatchEvent(new MouseEvent('click',{bubbles:true}));return}
  const dk=e.target.closest?.('.dot');if(dk&&(e.key==='Enter'||e.key===' ')){e.preventDefault();if(dk.dataset.info&&view==='home'){hoverOpen(dk,true);return}if(dk.dataset.info||dk.dataset.day||dk.dataset.pin){dk.dispatchEvent(new MouseEvent('click',{bubbles:true}));return}const id=dk.dataset.p;dk.dataset.miss?miss(id):dot(dk.dataset.go);(pop?$('popd'):document.querySelector(`.dot[data-p="${id}"]`))?.focus();return}
  if(e.target.matches?.('.ie')){if(e.key==='Enter')e.target.blur();else if(e.key==='Escape'){e.target.value=e.target.dataset.was??e.target.value;e.target.blur()}return}
  if(e.key==='Escape'&&pop){pop=null;placePop();return}
  if(e.target.id==='nname'&&e.key==='Enter'){e.preventDefault();saveName();return}
  if(e.key==='Escape'&&!openDlg()){if(dg)dragEnd(false);else if(!$('menu').hidden)menu(false);else if(ord||picking){ord=null;picking=false;render()}else if(info&&view==='parks'){const i=info;info=null;render();$('tile-'+i)?.focus()}else $('park').classList.remove('open')}
  const g=e.target.closest?.('.st .grip');if(g&&/^Arrow/.test(e.key)){e.preventDefault();const k=g.closest('.st').dataset.k,L=seqOf(t2()),j=L.findIndex(a=>rowKey(a)===k);if(e.key==='ArrowUp'&&j>0)moveRow(k,j-1);if(e.key==='ArrowDown'&&j<L.length-1)moveRow(k,j+2)}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!/INPUT|TEXTAREA/.test(e.target.tagName)&&!openDlg()){e.preventDefault();e.shiftKey?swap(next,past):swap(past,next)}
});

/* ---------- clicks and fields ---------- */
// Adds a park straight to the open leg, or to the leg where it fits best when all legs are showing.
const t2=()=>plan().trips[0],miss=id=>{const i=0,a=stats(plan()).mi;commit(p=>{const s=mk(PARKS[id]),t=p.trips[i];insert(t,spot(t,s),s);autoSort(t);sel=s.k});pop=null;placePop();$('tip').hidden=true;show(sel);toast(`${PARKS[id].n} added, ${pl(recDays(id)||SET.stay,'day')} and ${N(Math.max(0,stats(plan()).mi-a))} more miles.`,true)};
// Brings a stop into view inside the list without moving the page.
const show=k=>{const L=$('list'),e=L.querySelector(`[data-k="${k}"]`);if(!e||low.matches)return;const a=e.getBoundingClientRect(),b=L.getBoundingClientRect();if(a.top<b.top)L.scrollTop+=a.top-b.top-40;else if(a.bottom>b.bottom)L.scrollTop+=a.bottom-b.bottom+12};
const dot=k=>{if(picking)return;if(ord){const i=ord.indexOf(k);i<0?ord.push(k):ord.splice(i);render();return}sel=k;pop=pop===k?null:k;$('tip').hidden=true;render();if(tr>=0&&find(k).i===tr)show(k)};
const menu=o=>{$('menu').hidden=!o;$('menub').setAttribute('aria-expanded',o)};
document.addEventListener('click',e=>{
  if(!e.target.closest('.acts')||e.target.closest('#menu button'))setTimeout(()=>menu(false));
  const b=e.target.closest('button,[data-stab],[data-spin],[data-go],[data-sel],[data-miss],[data-info],[data-day],[data-pin],[data-cday]');if(pop&&!b&&!e.target.closest('#pop')){pop=null;placePop()}if(!b)return;const D=b.dataset;
  if(D.stab){stab=D.stab;if(view==='settings'){if(!b.matches('a'))settings()}}
  if(D.snext){commitStep();return}if(wayClick(b,D)||stopClick(b,D)||srchClick(D)||binClick(D)||bClick(D)||galClick(b,D)||fixClick(b,D)||sightClick(D)||journalClick(D)||guideClick(D)||kitClick(b,D)||safeClick(D)||offClick(D)||todayClick(D)||hubClick(b,D)||pickClick(b,D))return;
  if(D.ptog){const k=D.ptog;if(t2().stops.some(s=>s.id===k)){commit(()=>{setStops(t2(),t2().stops.filter(x=>x.id!==k));autoSort(t2())},true);toast(PARKS[k].n+' removed.',true)}else if(view!=='plan'){commit(p=>{const x=mk(PARKS[k]),q=p.trips[0];insert(q,spot(q,x),x)});toast(`${PARKS[k].n} added to ${plan().name}.`,true)}else miss(k);return}
  if(D.air){setAir(D.air);return}if(D.rec){commit(()=>{const s=find(D.rec).s;s.d=recDays(s.id)});return}
  if(D.x){askDel(D.x);return}
  if(D.rm){const n=find(D.rm).s.n;dropRow(D.rm);toast(n+' removed.',true);return}
  if(D.info){if(view==='home'&&b.closest('#pmap')&&hoverTap(b)){return}hidePop();if(view!=='parks'){info=D.info;filt='all';$('pq').value='';go('parks');$('more')?.scrollIntoView({block:'start'});return}const o=info===D.info;info=o?null:D.info;render();o?$('tile-'+D.info)?.focus({preventScroll:true}):$('more').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});return}
  if(D.add){addOpen(PARKS[D.add]);return}
  if(D.o){cur=D.o;pop=null;tr=0;ord=null;sel=null;render(true)}
  else if(D.go)dot(D.go);
  else if(D.sel)select(D.sel,view!=='plan');
  else if(D.f){filt=D.f;render()}
  else if(D.t!==undefined){tr=+D.t;ord=null;pop=null;render(true)}
  else if(D.z)zoom(D.z==='leg'?'leg':+D.z);
  else if(D.d)commit(()=>{const f=find(D.k2);f.s.d=clamp(f.s.d+ +D.d,1,60)});
  else if(D.r)commit(p=>{const t=p.trips[tr];t.ret=clamp(calc(t).ret+ +D.r,0,20)});
  else if(D.miss){if(!picking)miss(D.miss)}
  else if(D.h!==undefined){picked=hits[D.h];showHits();pos()}
  else (ACT[b.id]||HACT[b.id]||PACT[b.id]||PLACT[b.id]||FACT[b.id]||TACT[b.id]||HKACT[b.id]||GACT[b.id]||KACT[b.id]||JACT[b.id]||GVACT[b.id]||FXACT[b.id]||CMACT[b.id]||FDACT[b.id]||SFACT[b.id]||OFACT[b.id]||BACT[b.id])?.();
});
const ACT={cstep:()=>commitStep(),sign:()=>signIn(),undo:()=>{$('toast').hidden=true;const f=toast.f;toast.f=null;f?f():swap(past,next)},popx:()=>{pop=null;placePop()},popd:()=>{const k=pop;pop=null;placePop();select(k);if(!low.matches)$('park').scrollIntoView({block:'nearest'})},
  tight:()=>{commit(p=>{const t=p.trips[tr];t.ret=0;for(const s of t.stops)s.t=0});toast('Extra driving days removed. Check the season and ferry warnings.',true)},
  setreset:()=>{const was=cl(SET);SET={...DEF,seen:SET.seen,nps:SET.nps,...(SET.rk?{rk:SET.rk}:{}),...(SET.gem?{gem:true}:{}),...(SET.gkey?{gkey:SET.gkey}:{}),...(SET.gmid?{gmid:SET.gmid}:{})};ROADS.leg={};save('settings');render()},menub:()=>menu($('menu').hidden),addb:()=>addOpen(),pclose:()=>$('park').classList.remove('open'),short:()=>gm?gshort():shortest(),groads:()=>gopen(),gx:()=>$('gdlg').close(),gon:()=>gSave(),gskin:()=>gSkin(),gshr:()=>gShare(),gdel:()=>gstop(true),addmv:()=>addGo(false),
  ordb:()=>{ord=[];render()},barx:()=>{const a=picking;ord=null;picking=false;render();if(a)$('add').showModal()},
  bargo:()=>{const t=plan().trips[tr],o=ord;ord=null;const before=calc(t).mi;commit(()=>{setStops(t,[...o.map(k=>t.stops.find(s=>s.k===k)),...t.stops.filter(s=>!o.includes(s.k))]);delete t.auto},true);const x=calc(plan().trips[tr]).mi-before;toast(x?`New order ${x>0?'adds':'saves'} ${N(Math.abs(x))} miles.`:'Order kept.')},
  'e-rm':()=>{const n=find(sel).s.n;commit(()=>drop(find(sel).t,sel),true);toast(n+' removed.',true)},
  copy:()=>{const n=cl(P[cur]);n.name=(n.name+' copy').slice(0,60);delete n.par;delete n.status;for(const t of n.trips){delete t.h;delete t.fin}delete n.url;delete n.note;delete n.mi;n.at=Date.now();addPlan(n);toast('Saved as a new trip.')},ren:()=>{menu(false);$('pn').focus();$('pn').select()},
  newplan:()=>askName(),newplan2:()=>askName(),
  nsave:saveName,nx:()=>$('named').close(),dyes:()=>{$('deld').close();if(plans().length<2){toast('Keep at least one plan.');return}const L=$('delr').checked?ownStays(delId):[],id=delId,n=P[id].name,go2=isH(P[id])&&(view==='trip'||STEPV.includes(view));binPlan(id);delPlan(id);if(L.length)binMany(L.map(s=>['stays',s.id]));if(go2)go('trips');toast(n+' deleted.',()=>binBack('plans-'+id))},dno:()=>$('deld').close(),
  pick:()=>{$('add').close();if(view!=='plan')setView('plan');picking=true;render();$('mapbox').scrollIntoView({block:'center'})},addx:()=>$('add').close(),addgo:()=>addGo(true),
  exp:()=>backup(),impb:()=>$('imp').click(),
  ics:()=>file('the-long-way-trips.ics',ics()),share,linkc:async()=>{try{await navigator.clipboard.writeText($('linkt').value);toast('Link copied.')}catch{$('linkt').select();toast('Press Ctrl+C or Cmd+C to copy.')}},linkx:()=>$('linkd').close()};
let delId='';const ownStays=id=>Object.values(HUB.stays).filter(s=>s.trip===id);
function askName(){const used=new Set(plans().map(p=>p.name));let d='My trip',i=2;while(used.has(d))d='My trip '+i++;$('nname').value='';$('nname').placeholder=d;$('nfrom').innerHTML='<option value="">A blank trip</option>'+PRE.flatMap(p=>p.trips.map((t,i)=>[p.id+'|'+i,(p.trips.length>1?t.name:p.name)+', '+pl(t.stops.length,'park')])).map(([k,n])=>`<option value="${k}">${E(n)}</option>`).join('');$('ndate').value=soonDay();$('nsum').textContent='Next, choose the parks you want to see.';$('named').showModal();$('nname').focus()}
function saveName(){
  const [f0,f1]=$('nfrom').value.split('|'),ex=PRE.find(p=>p.id===f0)?.trips[+f1],name=$('nname').value.trim().slice(0,40)||$('nname').placeholder||'My trip',start=$('ndate').value||soonDay();$('named').close();
  const n=blank();if(ex)n.trips=[cl(ex)];n.name=name;n.trips[0].start=start;n.at=Date.now();addPlan(n);if(view!=='plan'){setView('plan');render(true)}toast(`${name} is ready. ${ex?'Change anything you like.':'Choose your parks.'}`);
}
function askDel(id){delId=id;const p=P[id],n=ownStays(id).length;$('delt').textContent='Delete '+p.name+'?';$('delp').textContent=`This removes the ${isH(p)?'trip':'plan'} and its ${pl(p.trips.reduce((n,t)=>n+t.stops.length,0),'stop')}, with any notes, packing list and spending. ${isH(p)?'Its log entries and photos stay. ':''}${BINT} `;$('delrw').hidden=!n;$('delr').checked=false;$('delrt').textContent=`Also delete its ${pl(n,'reservation')}. Otherwise ${n===1?'it waits':'they wait'} in Bookings and Details for a new trip.`;$('deld').showModal()}
function delPlan(id){if(plans().length<2)return;past.push(snap(id));next=[];const n=P[id].name;if(PRE.some(p=>p.id===id)||P[id].par)P[id]={...cl(P[id]),gone:true,at:Date.now()};else delete P[id];if(cur===id){cur=first();tr=0;sel=null;ord=null}save(id);render(true);toast(n+' deleted.',true)}
function addPlan(n){n.id='c'+uid();n.order=Math.max(...plans().map(p=>p.order))+1;const m={};for(const t of n.trips){t.k=uid();for(const s of t.stops){const k=uid();m[s.k]=k;s.k=k}}const b={};for(const [k,v] of Object.entries(n.books||{})){const i=k.lastIndexOf('-');b[k==='pass'?k:(m[k.slice(0,i)]||k.slice(0,i))+k.slice(i)]=v}n.books=b;past.push({id:n.id,v:null});next=[];P[n.id]=n;cur=n.id;tr=0;sel=null;ord=null;save(cur);render(true)}
// An edit that ends because you clicked something else is applied just before that click, so neither is lost.
let press=false;const wait=[],run=()=>{while(wait.length)wait.shift()()};
document.addEventListener('pointerdown',()=>press=true,true);addEventListener('pointerup',()=>setTimeout(()=>{press=false;run()},40),true);addEventListener('pointercancel',()=>{press=false;run()},true);document.addEventListener('click',()=>{if(wait.length)run()},true);
document.addEventListener('focusin',e=>{if(e.target.matches(TYPES)&&!drawing)e.target.dataset.was=e.target.value;});
let dateT;const DATES=/^(pd|ts|e-a|ld-\d+)$/;
document.addEventListener('click',e=>{const d=e.target.closest('.dt input');if(d)try{d.showPicker()}catch{}});
document.addEventListener('change',e=>{
  if(drawing)return;const x=e.target,o={id:x.id,value:x.value,dataset:{...x.dataset},checked:x.checked,files:x.files,was:x.dataset.was};delete x.dataset.was;delete o.dataset.was;
  if(x.id==='l-file')return;if(x.id==='imp'){changed(x);return}
  clearTimeout(dateT);if(DATES.test(x.id)&&document.activeElement===x){dateT=setTimeout(()=>changed(o),650);return}   // lets you finish typing a date
  press&&x.type!=='checkbox'?wait.push(()=>changed(o)):changed(o);
});
document.addEventListener('focusout',e=>{const x=e.target;if(drawing)return;if(x.dataset.was!==undefined){const w=x.dataset.was;delete x.dataset.was;if(x.value!==w){const o={id:x.id,value:x.value,dataset:{...x.dataset},was:w};press?wait.push(()=>changed(o)):changed(o)}return}
  if(DATES.test(x.id)&&x.value!==x.defaultValue){clearTimeout(dateT);const o={id:x.id,value:x.value,dataset:{}};press?wait.push(()=>changed(o)):changed(o)}});
const goodDate=v=>/^(19[5-9]|20\d)\d-\d\d-\d\d$/.test(v);
function changed(x){
  if(x.id==='pcur'){curWant=null;cur=x.value;tr=0;sel=null;dk='';render(true);return}if(wayChange(x)||bChange(x)||jChange(x)||stayChange(x)||kitChange(x)||guideChange(x)||hubChange(x))return;
  const i=x.id,v=x.value,D=x.dataset;
  if(i==='imp'){const f=x.files[0];if(f)f.text().then(load);x.value='';return}
  if(D.b)return commit(p=>{(p.books??={})[D.b]={ref:'',...p.books[D.b],done:x.checked}});
  if(D.ref)return commit(p=>{(p.books??={})[D.ref]={done:!!v.trim(),...p.books[D.ref],ref:v.trim()}});
  if(D.seen){if(!!x.checked===SEEN.includes(D.seen))delete SET.seen[D.seen];else SET.seen[D.seen]=x.checked;save('settings');render();return}
  if(i.startsWith('set-')){const k=i.slice(4);if(v!==''&&okSet(k,v)){SET[k]=+v;if(k==='toll'||k==='hwy')ROADS.leg={};save('settings')}else toast('Enter a number from '+SK[k][3]+' to '+SK[k][4]+'.');document.activeElement?.id===i&&(document.activeElement.value=SET[k]);render();return}
  const trip=p=>i==='tn'||i==='ts'?p.trips[tr]:p.trips[+i.slice(3)];
  if(i==='pn')commit(p=>{p.name=v.trim().slice(0,60)||p.name});
  else if(i==='pd'){if(!goodDate(v))return render();const n=toD(v)-lead(plan());commit(p=>{for(const t of p.trips)t.start=iso(toD(t.start)+n)});if(n&&hist(plan()))commit(p=>{const t=p.trips[0];if(t.fin)t.fin=iso(toD(t.fin)+n)});if(n)toast(isH(plan())?`Moved to start ${md(toD(v))}.`:`${plan().name} now leaves ${md(toD(v))}. Check the season and ferry warnings.`,true)}
  else if(i==='tn'||/^ln-\d+$/.test(i))commit(p=>{const t=trip(p);t.name=v.trim().slice(0,50)||t.name});
  else if(i==='ts'||/^ld-\d+$/.test(i)){if(goodDate(v))commit(p=>{trip(p).start=v});else render()}
  else if(i==='tf'||i==='tt')commit(p=>{const t=p.trips[tr],s=t.stops[0];t[i==='tf'?'from':'to']=v;if(i==='tf'&&s){delete s.mi;delete s.hr;s.t=0}},true);
  else if(i==='at'){posList();pos()}else if(i==='ap')pos();
  else if(i==='e-a'){if(!goodDate(v))return render();const f=find(sel),n=toD(v)-calc(f.t).rows[f.j].a;commit(()=>{if(!f.j)f.t.start=iso(toD(f.t.start)+n);else{const q=f.t.stops[f.j-1],w=Math.min(60,Math.max(1,q.d+n));if(w-q.d!==n)toast(q.n+' is already down to one day, so that is the earliest arrival.');q.d=w}})}
  else if(i.startsWith('e-'))commit(()=>{const f=find(sel),s=f.s;if(i==='e-n')s.n=v.trim()||s.n;if(i==='e-note')s.note=v.trim();if(i==='e-d')s.d=clamp(v,1,60);if(i==='e-t')s.t=clamp(v,0,14);
    if(i==='e-mi'||i==='e-hr'){const l=leg(f.t.stops[f.j-1]||startPt(f.t),s);s.mi??=l.mi;s.hr??=l.hr;if(i==='e-mi')s.mi=clamp(v,0,9999);else s.hr=num(v,0,200,0)}});
}

/* ---------- add stops ---------- */
const POOL=[...ids.map(k=>PARKS[k]).sort((a,b)=>a.n.localeCompare(b.n)),...CITIES.map(c=>({...c,town:true}))];
const where=id=>{for(const t of plan().trips){const r=calc(t).rows.find(r=>r.s.id===id);if(r)return {t,r}}};
// Towns and places too small for the built-in list come from the map service
const townHits={q:'',L:[],t:0};
async function townSeek(q){
  const near=plan().trips[0].stops.at(-1)||PTS.home,r=await seek(q,{lat:near.lat,lon:near.lon},{quick:true}).catch(()=>({L:[]}));if($('q').value.trim().toLowerCase()!==q)return;
  townHits.q=q;townHits.L=r.L.filter(x=>!POOL.some(p=>flat(p.n.split(',')[0])===flat(x.n)&&crow(p,x)<12)).slice(0,8).map((x,i)=>({n:str(x.n+(x.a?', '+x.a.split(', ').slice(-2).join(', '):''),60),lat:x.lat,lon:x.lon,point:true,map:true,id:'m'+i}));if($('add').open){showHits();pos()}
}
function showHits(){
  const q=$('q').value.trim().toLowerCase(),row=p=>{const i=hits.push(p)-1,w=PARKS[p.id]&&where(p.id);return `<button data-h="${i}" aria-pressed="${p===picked}"><span class="th">${ART(p.id)}</span><span><b>${E(p.n)}</b><br><span class="m">${w?`On this trip, ${span(w.r.a,w.r.b)}`:isSeen(p.id)?'Visited before':p.town?'Town':p.map?'From the map':PARKS[p.id]?'Not scheduled yet':'Point on the map'}</span></span></button>`};
  hits=[];let h='';
  if(q){const l=POOL.filter(p=>p.n.toLowerCase().includes(q)).sort((a,b)=>!!a.town-!!b.town||b.n.toLowerCase().startsWith(q)-a.n.toLowerCase().startsWith(q)).slice(0,40);h=(picked&&!l.includes(picked)?[picked,...l]:l).map(row).join('')}
  else{const g=[['Not scheduled yet',openParks().filter(k=>!where(k))],['Already on this trip',openParks().filter(k=>where(k))],['Visited before',ids.filter(isSeen)]];
    if(picked&&!PARKS[picked.id])h=row(picked);h+=g.filter(x=>x[1].length).map(([t,l])=>`<h3>${t} (${l.length})</h3>`+POOL.filter(p=>l.includes(p.id)).map(row).join('')).join('')}
  if(q.length>2&&!noLook()){const more=townHits.q===q?townHits.L:[];h+=more.map(row).join('');if(townHits.q!==q){clearTimeout(townHits.t);townHits.t=setTimeout(()=>townSeek(q),350);if(!h)h='<p class="m">Looking on the map</p>'}}
  $('hits').innerHTML=h||'<p class="m">Nothing matches. Choose a point on the map instead, then name it.</p>';
}
function posList(){const t=plan().trips[$('at').value];$('ap').innerHTML='<option value="b">Fewest added miles</option>'+[startPt(t),...t.stops].map((s,i)=>`<option value="${i}">After ${E(s.n)}</option>`).join('')}
function pos(){
  const w=picked&&PARKS[picked.id]&&where(picked.id);$('addgo').disabled=!picked;$('addmv').hidden=!w;$('addgo').textContent=w?'Move it here':'Add stop';if(!picked){$('addn').textContent='Pick a park or town above.';return}
  const t=plan().trips[$('at').value];let j=$('ap').value,x;if(j==='b')[j,x]=best(t,picked);else{j=+j;const a=t.stops[j-1]||startPt(t),z=t.stops[j]||endPt(t);x=leg(a,picked).mi+leg(picked,z).mi-leg(a,z).mi}
  $('addn').textContent=`${picked.n} goes after ${(t.stops[j-1]||startPt(t)).n}, about ${N(Math.max(0,x))} more miles.`;return j;
}
function addOpen(p){picked=p?POOL.find(x=>x.id===p.id):null;$('q').value='';$('ad').value=SET.stay;$('at').innerHTML=plan().trips.map((t,i)=>`<option value="${i}">${E(t.name)}</option>`).join('');
  let b=Math.max(0,tr);if(picked&&(tr<0||view!=='plan')){let c=1/0;plan().trips.forEach((t,i)=>{const x=best(t,picked)[1];if(x<c){c=x;b=i}})}$('at').value=b;posList();showHits();pos();$('hits').scrollTop=0;$('add').showModal();$('hits').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})}
function addGo(move){
  const i=+$('at').value,best0=$('ap').value==='b',j=pos(),w=move&&PARKS[picked.id]&&where(picked.id),d=clamp($('ad').value,1,60)||1,name=picked.n,y=$('hits').scrollTop;let k;
  commit(p=>{const t=p.trips[i];if(w){const s=w.r.s,same=w.t===t,at=t.stops.indexOf(s);k=s.k;if(best0){drop(w.t,k);insert(t,best(t,s)[0],s)}else{let q=j;if(same&&at<j)q--;drop(w.t,k);insert(t,q,s)}}else{const s={...mk(picked),d};k=s.k;insert(t,j,s);if(best0)autoSort(t);else delete t.auto}tr=i;sel=k},true);
  toast(`${name} added. Pick another, or choose Done.`);picked=null;posList();showHits();pos();$('hits').scrollTop=y;
}
$('q').addEventListener('input',()=>{picked=null;showHits();pos()});
const at=e=>{const r=$('map').getBoundingClientRect(),k=Math.max(vb[2]/r.width,vb[3]/r.height);return [vb[0]+vb[2]/2+(e.clientX-r.left-r.width/2)*k,vb[1]+vb[3]/2+(e.clientY-r.top-r.height/2)*k]};
const drop1=g=>{const near=CITIES.map(c=>[(c.lat-g.lat)**2+((c.lon-g.lon)*.78)**2,c.n]).sort((a,b)=>a[0]-b[0])[0][1];picked={n:'Near '+near,lat:+g.lat.toFixed(3),lon:+g.lon.toFixed(3),point:true};picking=false;render();$('q').value='';showHits();pos();$('add').showModal()};
$('map').addEventListener('click',e=>{if(picking)drop1(unproj(...at(e)))});
// Two fingers zoom the map around the spot between them
const pin2=new Map();let pinch=null;const mid2=()=>{const [a,b]=[...pin2.values()];return {clientX:(a[0]+b[0])/2,clientY:(a[1]+b[1])/2,d:Math.hypot(a[0]-b[0],a[1]-b[1])||1}};
$('map').addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||picking||pin2.size>1)return;pin2.set(e.pointerId,[e.clientX,e.clientY]);if(pin2.size===2){const m=mid2();pan=null;pinch={d:m.d,q:at(m),w:vb[2]};$('pop').hidden=true}});
addEventListener('pointermove',e=>{if(!pin2.has(e.pointerId))return;pin2.set(e.pointerId,[e.clientX,e.clientY]);if(!pinch)return;const m=mid2(),w=Math.min(fitW,Math.max(90,pinch.w*pinch.d/m.d)),k=w/vb[2];vb=[vb[0],vb[1],w,vb[3]*k];const q=at(m);vb[0]+=pinch.q[0]-q[0];vb[1]+=pinch.q[1]-q[1];$('map').setAttribute('viewBox',vb.join(' '))});
const lift=e=>{if(!pin2.delete(e.pointerId)||!pinch)return;pinch=null;supp2=true;setTimeout(()=>supp2=false,120);drawMap()};let supp2=false;addEventListener('pointerup',lift);addEventListener('pointercancel',lift);$('map').addEventListener('click',e=>{if(supp2){e.stopPropagation();e.preventDefault()}},true);
let pan=null;$('map').addEventListener('pointerdown',e=>{if(!picking&&!e.button&&(e.pointerType!=='touch'||vb[2]<fitW*.97))pan={q:at(e),x:e.clientX,y:e.clientY}});
addEventListener('pointermove',e=>{if(!pan)return;if(!pan.on&&Math.hypot(e.clientX-pan.x,e.clientY-pan.y)<6)return;pan.on=true;$('tip').hidden=true;$('pop').hidden=true;const q=at(e);vb[0]-=q[0]-pan.q[0];vb[1]-=q[1]-pan.q[1];$('map').setAttribute('viewBox',vb.join(' '))});
const panEnd=()=>{if(!pan)return;const on=pan.on;pan=null;if(on){supp=true;setTimeout(()=>supp=false,60);drawMap()}};addEventListener('pointerup',panEnd);addEventListener('pointercancel',panEnd);
// Name card for a dot
const tip=e=>{const d=e.target.closest?.('.dot[data-p]');if(!d||pan?.on||pop&&d.dataset.go===pop||ord||picking){$('tip').hidden=true;return}const k=d.dataset.p,f=d.dataset.go&&find(d.dataset.go),r=f&&calc(f.t).rows[f.j];$('tip').innerHTML=`${ART(k)}<span><b>${E(PARKS[k].n)}</b><br>${f?span(r.a,r.b):[isSeen(k)?'Visited before.':'',REC[k]?`Guides suggest ${recSay(k)}.`:'','Click to add'].filter(Boolean).join(' ')}</span>`;$('tip').hidden=false;near($('tip'),d)};
$('mapbox').addEventListener('pointerover',e=>{if(e.pointerType==='mouse'&&!e.target.closest('#pop'))tip(e)});$('mapbox').addEventListener('focusin',e=>{if(e.target.matches('.dot:focus-visible'))tip(e)});$('mapbox').addEventListener('pointerleave',()=>$('tip').hidden=true);$('mapbox').addEventListener('focusout',()=>$('tip').hidden=true);

/* ---------- Google roads ---------- */
const GK='parks27key';let lib=null,over=[],ov=null,rb=false,rt;
const gget=k=>{try{return localStorage.getItem(k)||''}catch{return ''}},gset=(k,v)=>{try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch{}};
function gopen(){
  const q=x=>x.lat+','+x.lon,out=[];
  (tr<0?plan().trips:[plan().trips[tr]]).forEach(t=>{const l=pathOf(t);if(!t.stops.length)return;for(let i=0;i<l.length-1;i+=10){const s=l.slice(i,i+11);out.push(`<a class="buy" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=${q(s[0])}&destination=${q(s.at(-1))}${s.length>2?'&waypoints='+s.slice(1,-1).map(q).join('%7C'):''}">${E(s[0].n)} to ${E(s.at(-1).n)}</a>`)}});
  $('glinks').innerHTML=out.join('')||'<p class="m">Add stops first.</p>';$('gset').hidden=HOSTED;$('gno').hidden=!HOSTED;$('gref').textContent=location.origin+'/*';$('gkey').value=gkey();$('gmid').value=SET.gmid||'';$('gdel').hidden=!gkey();$('gwho').textContent=live?'It saves to your shared settings, so it works on every device either of you signs in on. It stays out of the public code, backups and share links.':CLOUD?'Sign in first, so it saves to your shared settings and works on every device.':'It stays in this browser and is left out of backups and share links.';$('gdlg').showModal();
}
// Loads Google's map code once, for roads or for ratings
async function gload(k){if(!window.google?.maps?.importLibrary)await(gload.p??=new Promise((ok,no)=>{window.__gmready=ok;const s=document.createElement('script');s.src='https://maps.googleapis.com/maps/api/js?key='+encodeURIComponent(k)+'&v=weekly&loading=async&callback=__gmready';s.onerror=()=>no(Error('load'));document.head.append(s);setTimeout(()=>no(Error('slow')),15000)}).catch(e=>{gload.p=null;throw e}));await google.maps.importLibrary('maps')}
function gPlan(){
  $('gmap').hidden=false;gm=gNew($('gmap'));if(!gm)return;gmake();gzoom(0);gm.addListener('click',e=>{if(picking)drop1({lat:e.latLng.lat(),lon:e.latLng.lng()})});
}
// Fetches any road legs this option still needs, up to 11 legs per request.
// Trouble with the key, the limit or the connection stops everything, unlike a single drive with no road
const roadsDown=e=>{const t=`${e?.code||''} ${e?.message||e}`;return /PERMISSION|DENIED|API.?KEY|not authorized|not been used|disabled/i.test(t)?"Google turned the request down. Check that the Routes API is on and allowed for your key.":/EXHAUSTED|QUOTA|OVER_|429/i.test(t)?"Your Google key has reached its limit for now.":/INVALID|NOT_FOUND|ZERO_RESULTS/i.test(t)?'':"Google didn't answer. Reload the page to try again."};
const GFOOT='Roads, miles and drive times come from Google for the trip you have open. Other trips may still use estimates until you open them. Hours leave out traffic.';
const roadsFoot=()=>{if(ROADS.on)$('foot').textContent=ROADS.down?ROADS.down+' Until then, miles and hours here are estimates.':GFOOT};
const noRoad=(a,b)=>ROADS.on&&ROADS.leg[rk(a,b)]?.none?" (estimate, Google has no road here)":'';
function roads(){clearTimeout(rt);rt=setTimeout(async()=>{
  if(rb||!ROADS.on||dg)return;const runs=[],seen=new Set();
  for(const t of plan().trips){if(!t.stops.length)continue;let run=null;for(const x of segs(t)){if(x.air){run=null;continue}const k=rk(x.a,x.b);if(ROADS.leg[k]||seen.has(k)){run=null;continue}seen.add(k);if(!run||run.length>11||run.at(-1)!==x.a)runs.push(run=[x.a]);run.push(x.b)}}
  if(!runs.length)return;rb=true;sync('Getting roads from Google');let down='';
  const ask=async r=>{const L=await gRoute(r);if(!L)return false;L.forEach((g,i)=>ROADS.leg[rk(r[i],r[i+1])]={mi:Math.round(g.mi),hr:Math.round(g.hr*4)/4,path:g.path});return true};
  // One place with no road to it, like an island, fails the whole request. Asking again one drive at a time keeps the rest.
  for(const r of runs){const one=r.slice(1).map((p,i)=>[r[i],p]);let ok=false;if(!down)try{ok=await ask(r)}catch(e){down=roadsDown(e)}if(ok)continue;
    for(const x of one){let got=false;if(!down&&one.length>1)try{got=await ask(x)}catch(e){down=roadsDown(e)}if(!got)ROADS.leg[rk(...x)]={mi:-1,none:!down}}}
  ROADS.down=down;rb=false;sync(live?'All changes saved':CLOUD&&!user?'Sign in to share':'Saved in this browser');roadsFoot();if(!dg)render();
},350)}
const FOOT=$('foot').textContent,mods=()=>SET.toll||SET.hwy?{routeModifiers:{avoidTolls:!!SET.toll,avoidHighways:!!SET.hwy}}:{};
// Google's map, styled to match the built-in one. The dots, names and list are the planner's own.
const css=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim(),GC={land:css('--land'),sea:css('--sea'),edge:css('--edge')};
const USA={north:49.4,south:24.5,west:-124.8,east:-66.9};
function gzoom(f){if(f==='leg'){const B=new google.maps.LatLngBounds();ends(plan().trips[tr]).forEach(p=>B.extend({lat:p.lat,lng:p.lon}));gm.fitBounds(B,50)}else if(!+f)gm.fitBounds(USA,8);else gm.setZoom(gm.getZoom()+(f<1?1:-1))}
function gmake(){
  ov=new google.maps.OverlayView();const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','glayer');
  // Only the dots take clicks, so the map still pans everywhere else.
  svg.addEventListener('click',e=>{const d=e.target.closest('.dot');if(!d)return;e.stopPropagation();if(d.dataset.go)dot(d.dataset.go);else if(!picking)miss(d.dataset.miss)});
  ov.onAdd=()=>{ov.getPanes().overlayMouseTarget.append(svg);google.maps.OverlayView.preventMapHitsFrom?.(svg)};ov.onRemove=()=>svg.remove();
  ov.draw=()=>{const pr=ov.getProjection(),W=$('gmap').clientWidth,H=$('gmap').clientHeight;if(!pr||!W||view!=='plan')return;const c=gm.getCenter(),a=pr.fromLatLngToContainerPixel(c),b=pr.fromLatLngToDivPixel(c);
    svg.style.cssText=`position:absolute;left:${b.x-a.x}px;top:${b.y-a.y}px;width:${W}px;height:${H}px;overflow:visible`;
    svg.innerHTML=layer(p=>{const q=pr.fromLatLngToContainerPixel(new google.maps.LatLng(p.lat,p.lon));return [q.x,q.y]},1,[0,0,W,H],$('gmap'),false);placePop()};
  ov.setMap(gm);gm.addListener('idle',()=>ov?.draw());gm.addListener('dragstart',()=>{pop=null;$('pop').hidden=$('tip').hidden=true});
}
function gdraw(){
  over.forEach(o=>o.setMap(null));over=[];const roadDrawn=(a,b)=>legLine(a,b);
  plan().trips.forEach((t,i)=>{if(!t.stops.length)return;const c=css('--t'+i%8),q=ord?[startPt(t),...ord.map(k=>t.stops.find(s=>s.k===k))]:null,sg=q?q.slice(1).map((b,j)=>({a:q[j],b})):segs(t);
    for(const x of sg){if(x.air)continue;const g=roadDrawn(x.a,x.b);over.push(new google.maps.Polyline({map:gm,path:(g||[x.a,x.b]).map(p=>({lat:p.lat,lng:p.lon})),strokeColor:c,strokeWeight:4,strokeOpacity:g?.95:.4,clickable:false}))}});
  if(!vb){vb=[0,0,995,570];gzoom(0)}ov?.draw();
}
async function gshort(){
  const t=plan().trips[tr],l=ends(t),n=t.stops.length;if(n>25){toast('Google can reorder up to 25 stops at once, so this uses the planner\'s own search.');setTimeout(shortest,1200);return}
  try{const ll=p=>({lat:p.lat,lng:p.lon}),{routes}=await lib.Route.computeRoutes({origin:ll(l[0]),destination:ll(l.at(-1)),intermediates:t.stops.map(p=>({location:ll(p)})),travelMode:'DRIVING',optimizeWaypointOrder:true,...mods(),fields:['optimizedIntermediateWaypointIndices']}),o=routes?.[0]?.optimizedIntermediateWaypointIndices;
    if(!o||o.length!==n)throw 0;if(o.every((x,i)=>x===i)){toast('Google says this is already the best order.');return}
    commit(()=>setStops(t,o.map(i=>t.stops[i])),true);toast('Google\'s best order is in place. Dates moved, so check the season and ferry warnings.',true)}catch{toast('Google could not reorder this route.')}
}

/* ---------- files, links ---------- */
if(HOSTED){$('exp').hidden=true;claude.use('downloads').then(d=>{dl=d;$('exp').hidden=!d;header()}).catch(()=>{})}
async function file(filename,data){
  if(HOSTED){try{await dl.save({filename,data})}catch{toast('The file was not saved.')}return}
  const type=filename.endsWith('ics')?'text/calendar':'application/json';
  if(IOS&&STAND){const f=new File([].concat(data),filename,{type});if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch(e){if(e.name!=='AbortError'){file.held=f;toast('Your file is ready.');const b=document.createElement('button');b.id='savef';b.textContent='Save it';$('toast').append(b);clearTimeout(toastT);toastT=setTimeout(()=>$('toast').hidden=true,60000)}}return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([].concat(data),{type}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
function ics(){
  const x0=s=>x(s),x=s=>String(s).replace(/[\\;,]/g,'\\$&').replace(/\r?\n/g,'\\n'),d=n=>iso(n).replace(/-/g,''),ev=[],p0=PLNV.includes(view)?plan():nextUp()?.p||plan();
  const bell=(t,s)=>`BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:${x(s)}\r\nTRIGGER:${t}\r\nEND:VALARM\r\n`;
  const add=(id,a,b,s,t,al='')=>ev.push(`BEGIN:VEVENT\r\nUID:${id}@parks27\r\nDTSTAMP:${d(Math.floor(Date.now()/DAY))}T000000Z\r\nDTSTART;VALUE=DATE:${d(a)}\r\nDTEND;VALUE=DATE:${d(b)}\r\nSUMMARY:${x(s)}\r\nDESCRIPTION:${x(t)}\r\n${al}END:VEVENT`);
  // Booking days ring the morning before and that morning. Cancellation days ring three days before and that morning.
  for(const t of p0.trips)for(const r of calc(t).rows){add(r.s.k+'-'+p0.id,r.a,r.b+1,r.s.n,[t.name,r.s.note,...planDays(p0).filter(D=>D.r.s.k===r.s.k&&D.kind==='stop'&&dayItems(D).length).map(D=>`${dow(D.d)} ${md(D.d)}: ${dayItems(D).map(x=>(x.at?clock(+x.at.slice(0,2)+x.at.slice(3)/60)+' ':'')+x.n).join(', ')}`)].filter(Boolean).join('\n'));for(const p of permits(r,p0))if(p.ok&&!p.b.done&&p.o.d!==null){const s='Book: '+p.p.n+' ('+r.s.n+')';add(p.k+'-'+p0.id,p.o.d,p.o.d+1,s,p.p.how,p.p.need?bell('-PT15H',s)+bell('PT7H',s):'')}}
  for(const D of planDays(p0))for(const x of dayItems(D))if(x.at&&!bed(x)){const a=+x.at.slice(0,2)*60+ +x.at.slice(3),e=Math.min(1439,a+Math.round(lasts(x)*60)),h=m=>String(Math.floor(m/60)).padStart(2,'0')+String(m%60).padStart(2,'0')+'00';ev.push(`BEGIN:VEVENT\r\nUID:${x.i}-${p0.id}@parks27\r\nDTSTAMP:${d(Math.floor(Date.now()/DAY))}T000000Z\r\nDTSTART:${d(D.d)}T${h(a)}\r\nDTEND:${d(D.d)}T${h(e)}\r\nSUMMARY:${x0(x.n)}\r\nDESCRIPTION:${x0([x.note,x.url].filter(Boolean).join('\n'))}\r\nEND:VEVENT`)}
  for(const s of Object.values(HUB.stays)){const a=toD(s.start),b=s.end?toD(s.end):a;const T=[s.kind,[s.pa,s.pb].filter(Boolean).join(' to '),s.t1&&(SLAB[s.kind]?.[3]||'Check-in time')+' '+tm(s.t1),s.t2&&(SLAB[s.kind]?.[4]||'Check-out time')+' '+tm(s.t2),s.conf&&'Confirmation '+s.conf,s.url,s.note].filter(Boolean).join('. ').replace(/\.m\.\./g,'.m.');
    // Flights, ferries and tours with a time go on at that time, in the local time of the place. Everything else covers whole days.
    if(s.t1&&/Flight|Ferry|tour/.test(s.kind)){const h=t=>+t.slice(0,2)*60+ +t.slice(3),w=(n,m)=>{n+=Math.floor(m/1440);m%=1440;return d(n)+'T'+String(Math.floor(m/60)).padStart(2,'0')+String(m%60).padStart(2,'0')+'00'},go=h(s.t1);let to=s.t2?(b-a)*1440+h(s.t2):go+60;if(to<=go)to=go+60;ev.push(`BEGIN:VEVENT\r\nUID:stay-${s.id}@parks27\r\nDTSTAMP:${d(Math.floor(Date.now()/DAY))}T000000Z\r\nDTSTART:${w(a,go)}\r\nDTEND:${w(a,to)}\r\nSUMMARY:${x(s.name)}\r\nDESCRIPTION:${x(T)}\r\nEND:VEVENT`)}else add('stay-'+s.id,a,b+1,s.name,T);if(s.cancel){const c=toD(s.cancel),n='Last day to cancel: '+s.name;add('cancel-'+s.id,c,c+1,n,s.conf?'Confirmation '+s.conf:'',bell('-P2DT15H',n)+bell('PT8H',n))}}
  return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//parks27//EN\r\n${ev.join('\r\n')}\r\nEND:VCALENDAR\r\n`.replace(/[^\r\n]{61,}/g,l=>l.match(/.{1,60}/gu).join('\r\n '));
}
// Everything in one file: plans, log, past trips, reservations, park notes and photos.
async function backup(){
  const {nps,gkey:gk0,...settings}=SET,L=[...Object.values(HUB.log),...Object.values(HUB.pics)],ph=[...new Set(L.flatMap(e=>e.photos.map(p=>p.id)))].filter(i=>!asset(i)),o=[JSON.stringify({app:'parks27',saved:today(),settings,plans:plans(),hub:{...HUB,bin:undefined}}).slice(0,-1)+',"img":{'];let n=0,miss=0;
  for(const i of ph)for(const s of ['thumbs/','photos/']){if(n%20===0)toast(`Gathering photos, ${Math.floor(n/2)} of ${ph.length}`);const d=await imgGet(s+i);if(d)o.push((n?',':'')+JSON.stringify(s+i)+':"'+d+'"');else{miss++;if(!n)continue}n++}
  o.push('}}');await file('the-long-way-backup.json',HOSTED?o.join(''):o);toast(miss?`Backup saved, but ${Math.ceil(miss/2)} photos could not be reached. Connect and try again to include them.`:'Backup saved.');
}
const pipe=async(b,s)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());
async function share(){
  try{const z=await pipe(new TextEncoder().encode(JSON.stringify({...P[cur],kit:undefined})),new CompressionStream('deflate-raw'));let s='';for(const c of z)s+=String.fromCharCode(c);
    $('linkt').value=location.href.split('#')[0]+'#s='+btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');$('linkd').showModal()}catch{toast('This browser can\'t make share links. Use the backup file instead.')}
}
async function fromLink(){
  const h=location.hash;if(!h.startsWith('#s='))return;history.replaceState(null,'','#plan');
  try{const s=atob(h.slice(3).replace(/-/g,'+').replace(/_/g,'/')),p=clean(JSON.parse(new TextDecoder().decode(await pipe(Uint8Array.from(s,c=>c.charCodeAt(0)),new DecompressionStream('deflate-raw')))));if(!p)throw 0;
    p.name=('Shared: '+p.name).slice(0,40);p.at=Date.now();setView('plan');addPlan(p);toast('Shared trip added.')}catch{toast('That share link is incomplete. Ask for it again.')}
}

/* ---------- start ---------- */
const route=()=>{let v=location.hash.slice(1);if(OLDV[v]){v=OLDV[v];history.replaceState(null,'','#'+v)}setView(VIEWS[v]?v:'home');render(true)};
addEventListener('hashchange',()=>{if(location.hash.startsWith('#s='))fromLink();else if(location.hash.slice(1)!==view){if(backShuts())return;route();scrollTo(0,0)}});
const ro=new ResizeObserver(()=>{if(!dg&&!gm){vb=null;drawMap()}});ro.observe($('map'));
window.claude?.hot?.snapshot?.(()=>({cur,tr,sel}));
// The trip you had open may arrive a moment after the page does
document.addEventListener('click',e=>{if(e.target.closest?.('[data-open],[data-o],[data-guide],[data-today]'))curWant=null},true);
const start=d=>{let u=d;if(!u?.cur)try{u=JSON.parse(localStorage.getItem('parks27ui')||'null')}catch{}
  const link=location.hash.startsWith('#s=');if(u?.cur&&!P[u.cur]&&!link){curWant=u.cur;wantTr=+u.tr||0;setTimeout(()=>curWant=null,12000)}if(u?.dk)dk=u.dk;
  if(!HOSTED&&u?.cur){cur=u.cur;tr=0;sel=u.sel}else if(u?.cur&&P[u.cur]){cur=u.cur;tr=0;sel=u.sel}
  if(!P[cur]&&HOSTED)cur=first();if(P[cur]){if(!(tr<P[cur].trips.length))tr=0;if(!sel)sel=P[cur].trips[Math.max(0,tr)]?.stops[0]?.k||null;render(true)}
  let v0=location.hash.slice(1);v0=OLDV[v0]||v0;if(VIEWS[v0]&&v0!==view){setView(v0);render(true)}
  hubInit();boot();if(link)fromLink();gAuto()};
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data);

