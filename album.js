// Photos by place: a chapter for each park or town, a section for each spot in it, and one map that follows along as you scroll.
const byPlace=()=>gget('parks27gby')!=='m',mapOn=()=>gget('parks27gmap')!=='0',abOpen=new Set(),abCover=new Map(),ABCAP=12;
let AB={C:[],S:new Map()};
// Which chapter and section a photo belongs in, and its point on the map
function abWhere({e,p}){
  const w=picWhere(e,p),own=!!HUB.pics[e.id],q=e.places.find(x=>x.lat!=null),day=()=>e.title||e.place||longDate(toD(e.date)),pt=w.pt||(q?{lat:q.lat,lon:q.lon}:PARKS[e.parks[0]]||null);
  if(w.parks.length)return {c:w.parks[0],s:w.spot||w.town||(own?'Around the park':day()),town:w.town,pt};
  const near=/^Near /.test(w.town),tn=w.town.replace(/^Near /,'');if(near&&w.spot)return {c:w.spot,s:'',town:w.town,pt};
  if(w.town)return {c:tn,s:flat(w.spot)===flat(tn.split(',')[0])?'':w.spot,town:'',near,pt};
  if(own&&e.place)return {c:e.place,s:'',town:'',pt};
  if(!own&&(q||e.parks.length))return {c:'On the road'+(tripName(e.trip)?', '+tripName(e.trip):''),s:day(),town:'',pt};
  return {c:'!',s:'',town:'',pt:null};
}
// Days close together count as one visit
function abDates(P){
  const D=[...new Set(P.map(x=>x.e.date))].sort().map(toD),V=[];for(const d of D){const v=V.at(-1);v&&d-v[1]<=10?v[1]=d:V.push([d,d])}
  V.reverse();const t=([a,b])=>a===b?F(a,{month:'short',day:'numeric',year:'numeric'}):dates(a,b);return V.length<3?V.map(t).join(' and '):`${t(V[0])} and ${V.length-1} other visits`;
}
function abBuild(L){
  const C=new Map(),S=new Map();
  for(const x of L){const w=abWhere(x);let c=C.get(w.c);if(!c)C.set(w.c,c={k:w.c,n:w.c==='!'?'No place yet':w.c,near:true,ps:[],S:[]});c.near&&=!!w.near;const k=w.c+'|'+w.s;let s=S.get(k);if(!s){S.set(k,s={k,n:w.s,c,town:w.town,ps:[],pts:[]});c.S.push(s)}c.ps.push(x);s.ps.push(x);if(w.pt)s.pts.push(w.pt)}
  for(const s of S.values())if(s.pts.length)s.pt={lat:s.pts.reduce((n,p)=>n+p.lat,0)/s.pts.length,lon:s.pts.reduce((n,p)=>n+p.lon,0)/s.pts.length};
  const A=[...C.values()];for(const c of A)if(c.near)c.n='Near '+c.n;AB={C:[...A.filter(c=>c.k!=='!'),...A.filter(c=>c.k==='!')],S};return AB;
}
// The photo that opens a chapter and carries its name, a wide one where there is one. Once picked it stays, so the page doesn't shuffle as photos load.
function abHero(c){
  const M=c.S.filter(s=>s.ps.length>1).flatMap(s=>s.ps),Q=M.length?M:c.ps,was=Q.find(x=>x.p.id===abCover.get(c.k));if(was)return was;
  const v=x=>{const r=+PSH[x.p.id]||0;return (r>=1.25?4:r?0:1)+(x.p.cap?1:0)},b=Q.slice(0,80).reduce((a,x)=>v(x)>v(a)?x:a);if(PSH[b.p.id])abCover.set(c.k,b.p.id);return b;
}
const ABBIG=6;   // a chapter this long starts a fresh block with a large opening photo. Shorter ones share the space.
function albumHtml(L,one){
  abBuild(L);let h='',n=0,left=false,first=true;const dot=a=>a.filter(Boolean).join(' · ');
  for(const c of AB.C){
    if(n>=gf.n){left=true;break}const count=pl(c.ps.length,'photo'),lone=!c.S[0].n&&c.S.length===1&&c.S[0].town,sdot=s=>dot([s.town!==s.n&&s.town,c.S.length>1&&abDates(s.ps)!==abDates(c.ps)&&abDates(s.ps),pl(s.ps.length,'photo')]),nm=s=>s.n||(c.S.length>1?'Around town':'');
    if(one){
      h+=`<div class="gch" data-mk="c ${E(c.k)}" data-abs="${E(c.S[0].k)}"><h3>${E(c.n)}</h3><p>${E(dot([lone,abDates(c.ps),count]))}</p></div>`;
      for(const s of c.S){h+=(nm(s)?`<div class="gsh" data-mk="s ${E(s.k)}" data-abs="${E(s.k)}"><h4>${E(nm(s))}</h4><p>${E(sdot(s))}</p></div>`:'')+`<div class="gal" data-mk="g ${E(s.k)}">${s.ps.map(x=>picItem(x,1)).join('')}</div>`;n+=s.ps.length}continue;
    }
    const big=c.ps.length>=ABBIG,hero=abHero(c),hs=c.S.find(s=>s.ps.includes(hero)),bare=c.k==='!',under=hs.ps.length===1||c.S.length===1;
    h+=picItem(hero,0,{l:big?1:2,band:big||first,abs:c.S[0].k,h:`<h3>${E(c.n)}</h3>${under&&nm(hs)&&nm(hs)!==c.n?`<p><b>${E(nm(hs))}</b></p>`:''}<p>${E(bare?count:dot([lone,abDates(c.ps),count]))}</p>${bare&&!pickd&&!HOSTED?'<button class="b sm" data-abadd="1">Set the place</button>':''}`});first=false;n++;
    for(const s of c.S){
      const P=s.ps.filter(x=>x!==hero),cut=!pickd&&!abOpen.has(s.k)&&P.length>ABCAP+4,show=cut?P.slice(0,ABCAP):P,tag=nm(s)&&!(s===hs&&under);
      show.forEach((x,i)=>{h+=picItem(x,0,{...(i||!tag?{}:{l:3,abs:s.k,h:`<h4>${E(nm(s))}</h4><p>${E(sdot(s))}</p>`}),...(cut&&i===show.length-1?{more:[s.k,P.length-show.length]}:{})})});n+=show.length;
    }
  }
  if(!one&&h)h=`<div class="gal mos" data-mk="g all">${h}</div>`;
  return h+(left?'<p class="gmo" data-mk="more"><button class="b" id="gmore">Show more places</button></p>':'');
}

/* ---------- fitting photos together ---------- */
// Each block is a few columns side by side, and a column holds one to three photos. The sizes are worked out so every photo keeps its own shape
// and the block still fills the full width. Trying every way to split the page into blocks finds a mix of large and small with nothing left empty.
const MOS=[[1],[1,1],[1,1,1],[1,1,1,1],[1,2],[2,1],[1,3],[3,1],[1,2,1],[1,1,2],[2,1,1],[2,2],[2,1,2],[1,2,2],[2,2,1],[1,1,1,1,1]],MOSP=[[1],[1,1],[1,1,1],[1,2],[2,1],[2,2]];
function mosBlock(T,R,W,g,cap){
  const cols=[];let i=0;for(const m of T){cols.push(R.slice(i,i+m));i+=m}
  if(R.length===1){const h=Math.min(W/R[0],cap);return {h,t:[[0,0,W,h]],crop:W/R[0]/h-1}}
  const A=cols.map(c=>c.reduce((n,r)=>n+1/r,0)),h=(W-g*(cols.length-1)+cols.reduce((n,c,k)=>n+g*(c.length-1)/A[k],0))/A.reduce((n,a)=>n+1/a,0),t=[];let x=0;
  cols.forEach((c,k)=>{const w=(h-g*(c.length-1))/A[k];let y=0;for(const r of c){t.push([x,y,w,w/r]);y+=w/r+g}x+=w+g});return {h,t,crop:0};
}
function mosFit(R,L,W){
  const ph=W<600,g=ph?5:6,Ts=ph?MOSP:MOS,S=ph?135:Math.max(150,Math.min(215,W*.235)),Hmax=ph?430:Math.min(370,Math.max(320,W*.5)),cap=ph?W*1.1:Math.min(400,W*.46),n=R.length,B=Array.from({length:n+1},()=>[]);B[0]=[{c:0,t:-1}];
  for(let j=0;j<n;j++){
    if(!B[j].length)continue;
    Ts.forEach((T,ti)=>{
      const m=T.reduce((a,b)=>a+b,0);if(j+m>n)return;const b=mosBlock(T,R.slice(j,j+m),W,g,cap);let c=b.crop**2*1.5+(b.h>Hmax?(b.h/Hmax-1)**2*30:0)+(m>1&&T.every(x=>x===T[0])?.16:0)+(m===1?(ph?.2:.55):0);
      b.t.forEach(([,,w,h],k)=>{
        const a=Math.sqrt(w*h)/S,l=L[j+k];if(w<=0||h<=0){c+=99;return}c+=.35*Math.log(a/1.1)**2+(a>2.2&&l!==1?(a-2.2)**2*5:0)+(a<.7?(.7-a)**2*14:0);
        const mw=l===1?W*(ph?.62:.5):l?(ph?158:190):0,mh=l===1?(ph?190:230):l?(ph?112:125):0;if(w<mw)c+=(mw/w-1)*(l===1?5:4)+.2;if(h<mh)c+=(mh/h-1)*3+.15;
      });
      let best=null;for(const p of B[j]){const v=p.c+c+(p.t===ti?.28:0);if(!best||v<best.c)best={c:v,t:ti,p,b,m}}B[j+m].push(best);
    });
    B[j+1]&&B[j+1].sort((a,b)=>a.c-b.c);
  }
  const o=[];let e=B[n].reduce((a,b)=>!a||b.c<a.c?b:a,null);while(e?.p){o.unshift(e.b);e=e.p}return {o,g};
}
function galFit(){
  const el=document.querySelector('#gal .mos');if(!el)return;const W=el.getBoundingClientRect().width;if(!W)return;const T=[...el.querySelectorAll('.gp')],r=T.map(b=>Math.max(.6,+b.style.getPropertyValue('--r')||1.2)),l=T.map(b=>+b.dataset.l||0),A=[];
  T.forEach((b,i)=>{if(b.dataset.band||!A.length)A.push([]);A.at(-1).push(i)});let y=0;
  A.forEach((I,k)=>{if(k)y+=W<600?12:16;const {o,g}=mosFit(I.map(i=>r[i]),I.map(i=>l[i]),W);let q=0;o.forEach((b,z)=>{if(z)y+=g;for(const [x,u,w,h] of b.t){const e=T[I[q++]],s=e.style;s.left=x.toFixed(1)+'px';s.top=(y+u).toFixed(1)+'px';s.width=w.toFixed(1)+'px';s.height=h.toFixed(1)+'px';e.classList.toggle('tiny',w<205);
    const m=e.querySelector('img');if(w>330&&!m.getAttribute('src')&&!m.dataset.full)m.dataset.full=m.dataset.img.replace('thumbs/','photos/')}y+=b.h})});
  el.style.height=y.toFixed(1)+'px';
}
// The order photos appear on the page, for swiping through them
const galSeq=()=>byPlace()&&!pickd?abBuild(galPics()).C.flatMap(c=>c.S.flatMap(s=>s.ps)):galPics();

/* ---------- the map ---------- */
const abU=p=>HOSTED?mproj(p).map(v=>v/975):wx(p);
const abBox=(A,m=.045)=>{const y=A.map(p=>p.lat),x=A.map(p=>p.lon),b={s:Math.min(...y),n:Math.max(...y),w:Math.min(...x),e:Math.max(...x)},f=(a,z,w)=>{const c=(a+z)/2,h=Math.max((z-a)/2,w);return [c-h,c+h]};[b.s,b.n]=f(b.s,b.n,m);[b.w,b.e]=f(b.w,b.e,m*1.5);return b};
const PM=Object.assign(Object.create(SM),{el:null,mode:'',v:null,S:[],R:[],on:'',sig:'',raf:0,hold:null,els:new Map(),
  frame:'<div class="mz"><button class="b" type="button" data-abz="1.8" aria-label="Zoom in">+</button><button class="b" type="button" data-abz=".55" aria-label="Zoom out">−</button><button class="b" type="button" data-abz="0">All places</button></div>',credit:OM.credit,
  mount(h){
    const mode=GS.on&&!this.noG?'g':'o';if(!this.el||this.mode!==mode){this.make(mode);this.sig=''}if(this.el.parentElement!==h)h.replaceChildren(this.el);
    const sig=this.S.map(s=>s.k).join();if(this.sig!==sig){this.sig=sig;if(!this.S.some(s=>s.k===this.on))this.on='';requestAnimationFrame(()=>{this.v=null;this.aim(true)})}else requestAnimationFrame(()=>this.draw());
  },
  make(mode){
    this.els.clear();const el=this.el=document.createElement('div');this.mode=mode;this.g=this.ov=null;this.v=null;el.className='smp '+mode;this.pk=document.createElement('div');this.pk.className='pmk';
    if(mode==='g'&&!this.google()){this.noG=true;this.mode='o';el.className='smp o'}
    if(this.mode==='o'){this.osm();el.querySelector('svg').after(this.pk);el.querySelector('svg').setAttribute('aria-label','Map of where your photos were taken');if(HOSTED)el.querySelector('.osm')?.remove();el.addEventListener('pointerdown',()=>this.halt())}
    this.ro?.disconnect();let w=0;(this.ro=new ResizeObserver(()=>{const W=el.clientWidth+'x'+el.clientHeight;if(W===w||!el.clientWidth)return;const had=w;w=W;had?this.aim(true):this.draw()})).observe(el);
  },
  google(){
    const el=this.el;el.innerHTML='<div class="gmb"></div>'+this.frame;const b=el.firstChild,g=gNew(b,{gestureHandling:'greedy'});if(!g)return false;this.g=g;
    const ov=this.ov=new google.maps.OverlayView(),d=document.createElement('div'),s=document.createElementNS('http://www.w3.org/2000/svg','svg');d.className='pml';d.append(s,this.pk);d.addEventListener('click',e=>{if(e.target.closest('[data-pm]')){e.stopPropagation();e.preventDefault();this.pick(e)}});
    ov.onAdd=()=>ov.getPanes().overlayMouseTarget.append(d);ov.onRemove=()=>d.remove();
    ov.draw=()=>{const pr=ov.getProjection(),W=b.clientWidth,H=b.clientHeight;if(!pr||!W)return;const c=g.getCenter();if(!c)return;const a=pr.fromLatLngToContainerPixel(c),q=pr.fromLatLngToDivPixel(c);d.style.cssText=`position:absolute;left:${q.x-a.x}px;top:${q.y-a.y}px;width:${W}px;height:${H}px`;
      s.innerHTML=this.svg(p=>{const z=pr.fromLatLngToContainerPixel(new google.maps.LatLng(p.lat,p.lon));return [z.x,z.y]},W,H)};
    ov.setMap(g);g.addListener('idle',()=>ov.draw());return true;
  },
  src(k,m){OM.src.call(this,k,m)},lev(z){return OM.lev.call(this,this.hold===null?z:Math.min(this.hold,z))},card(){},moved(){},tap(){},
  pick(e){const b=e.target.closest('[data-pm]');if(b)abJump(b.dataset.pm)},
  draw(){
    if(!this.el?.isConnected)return;if(this.mode==='g'){this.ov?.draw?.();return}if(!HOSTED){SM.draw.call(this);return}
    const el=this.el,W=el.clientWidth,H=el.clientHeight,v=this.v;if(!W||!v)return;const ox=v.x*v.k-W/2,oy=v.y*v.k-H/2,f=v.k/975,g=el.querySelector('svg');g.setAttribute('viewBox',`0 0 ${W} ${H}`);
    g.innerHTML=`<g transform="translate(${-ox} ${-oy}) scale(${f})"><path d="${LAND}${FARLAND}" fill="#f6ecd0" stroke="#7a5b43" stroke-width="${1.2/f}"/><path d="${LINES}" fill="none" stroke="#b9a27c" stroke-width="${1/f}" stroke-dasharray="${3/f} ${3/f}"/></g>`+this.svg(p=>{const c=abU(p);return [c[0]*v.k-ox,c[1]*v.k-oy]},W,H);
  },
  // Trips as lines, with the photos stacked on top. Stacks that would overlap join into one.
  svg(xy,W,H){this.marks(xy,W,H);let h='';for(const t of this.R){let d='';for(const r of t.runs){let q=null;for(const p of r){const [x,y]=xy(p);if(q&&Math.hypot(x-q[0],y-q[1])<2.5&&p!==r.at(-1))continue;d+=(q?'L':'M')+x.toFixed(1)+','+y.toFixed(1);q=[x,y]}}if(d)h+=`<path d="${d}" stroke="#fffdf6" stroke-width="6"/><path d="${d}" stroke="${t.col}" stroke-width="3.2"/>`}return `<g fill="none" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">${h}</g>`},
  marks(xy,W,H){
    const z=this.el.clientWidth<700?42:54,G=[],used=new Set();let fresh=false;
    for(const s of [...this.S].sort((a,b)=>(b.k===this.on)-(a.k===this.on)||b.ps.length-a.ps.length)){const [x,y]=xy(s.pt);if(x<-z||y<-z||x>W+z||y>H+z)continue;const g=G.find(g=>Math.hypot(g.x-x,g.y-y)<z*.96);if(g){g.n+=s.ps.length;g.m++}else G.push({s,x,y,n:s.ps.length,m:1})}
    for(const {s,x,y,n,m} of G){
      const id=s.ps[0].p.id;let b=this.els.get(s.k);if(!b){b=document.createElement('button');b.type='button';b.dataset.pm=s.k;b.innerHTML='<img alt="" draggable="false"><b></b>';this.els.set(s.k,b);this.pk.append(b)}
      const i=b.firstChild;if(i.dataset.img!=='thumbs/'+id){i.removeAttribute('src');i.dataset.img='thumbs/'+id;fresh=true}
      used.add(s.k);b.hidden=false;b.className='pmb spn'+(s.k===this.on?' on':'')+(m>1?' many':'');b.style.transform=`translate(${(x-z/2).toFixed(1)}px,${(y-z/2).toFixed(1)}px)`;b.lastChild.textContent=n;b.setAttribute('aria-label',`${s.n||s.c.n}${m>1?` and ${pl(m-1,'place')} nearby`:''}, ${pl(n,'photo')}`);
    }
    for(const [k,b] of this.els)if(!used.has(k))b.hidden=true;if(fresh)hydrate();
  },
  halt(){cancelAnimationFrame(this.fr);this.hold=null},
  aim(now){
    const s=this.on&&this.S.find(s=>s.k===this.on),A=(s?this.S.filter(x=>x.c.k===s.c.k):this.S).map(x=>x.pt);if(!A.length||!this.el?.clientWidth)return;const b=abBox(A);
    if(this.mode==='g'){this.g.fitBounds({south:b.s,north:b.n,west:b.w,east:b.e},this.el.clientWidth<700?34:60);this.ov?.draw?.();return}
    const Q=[[b.s,b.w],[b.s,b.e],[b.n,b.w],[b.n,b.e]].map(([lat,lon])=>abU({lat,lon})),x=Q.map(q=>q[0]),y=Q.map(q=>q[1]),x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y),y1=Math.max(...y),W=this.el.clientWidth,H=this.el.clientHeight,pad=W<700?74:130;
    const v1={x:(x0+x1)/2,y:(y0+y1)/2,k:Math.min(Math.max(80,W-pad)/(x1-x0),Math.max(60,H-pad)/(y1-y0),256*2**14)},v0=this.v;this.halt();
    if(now||!v0||matchMedia('(prefers-reduced-motion:reduce)').matches||Math.hypot(v1.x-v0.x,v1.y-v0.y)*Math.min(v0.k,v1.k)>W*2.2){this.v=v1;this.draw();return}
    const T=performance.now(),L=v=>Math.round(Math.log2(v.k/256));this.hold=Math.max(3,Math.min(L(v0),L(v1)));
    const step=t=>{let q=Math.min(1,(t-T)/420);q=q<.5?2*q*q:1-(2-2*q)**2/2;this.v={x:v0.x+(v1.x-v0.x)*q,y:v0.y+(v1.y-v0.y)*q,k:v0.k*(v1.k/v0.k)**q};if(q>=1)this.hold=null;this.draw();if(q<1)this.fr=requestAnimationFrame(step)};this.fr=requestAnimationFrame(step);
  },
  go(k){if(k===this.on)return;const c=x=>this.S.find(s=>s.k===x)?.c.k||'',was=c(this.on);if(k&&!this.S.some(s=>s.k===k))return;this.on=k;c(k)!==was?this.aim():this.draw()}
});
// The roads of the trips these photos came from
const abLine=new Map();
function abRoads(L){
  const T=new Set(L.map(x=>x.e.trip)),A=homeRoutes().filter(t=>T.has(t.id));wantOpen(A.flatMap(t=>Object.values(t.DD).flatMap(d=>d.runs)));
  return A.map(t=>({col:t.col,runs:Object.values(t.DD).flatMap(d=>d.runs).map(r=>{const k=rkey(r);if(!RT[k]?.g)return r;let o=abLine.get(k);if(!o){o=[];for(const p of unline(RT[k].g)){const q=o.at(-1);if(!q||Math.abs(p.lat-q.lat)+Math.abs(p.lon-q.lon)>.0012)o.push(p)}if(abLine.size>300)abLine.clear();abLine.set(k,o)}return o})}));
}
function abMap(L){
  const on=byPlace()&&!!L.length;PM.S=on?[...AB.S.values()].filter(s=>s.pt):[];const map=on&&mapOn()&&PM.S.length>0;
  $('gview').hidden=!allPics().length;for(const b of $('gview').querySelectorAll('[data-abby]')){const x=(b.dataset.abby==='p')===byPlace();b.classList.toggle('on',x);b.setAttribute('aria-pressed',x)}
  $('gmshow').hidden=!(on&&!mapOn()&&PM.S.length);$('gmapw').hidden=!map;$('gwrap').classList.toggle('two',map);if(!map)return;PM.R=abRoads(L);
  const t=$('gtop');$('gwrap').style.setProperty('--gt',Math.round((parseFloat(getComputedStyle(t).top)||0)+t.offsetHeight)+'px');abTall();PM.mount($('gpm'));
}
// What's at the top of the page right now, below the parts that stay put
// The map is never taller than what's left of the window below where it starts
const abTall=()=>{const g=$('gwrap');if(view==='photos'&&!g.hidden)g.style.setProperty('--g0',Math.max(0,Math.round(g.getBoundingClientRect().top+scrollY))+'px')};
addEventListener('resize',()=>abTall());
const abTop=()=>{const m=$('gmapw'),r=m.getBoundingClientRect(),g=$('gal').getBoundingClientRect();return m.hidden||r.left>=g.right-4||getComputedStyle(m).position!=='sticky'?$('gtop').getBoundingClientRect().bottom:Math.max(0,parseFloat(getComputedStyle($('gwrap')).getPropertyValue('--gt'))+r.height)};
let abT=0,abR=0;
function abSync(now){
  if(view!=='photos'||$('gmapw').hidden)return;let k='';if(scrollY>24){if(abPin)k=abPin;else{const y=abTop()+110;let t0=-1/0;for(const h of $('gal').querySelectorAll('[data-abs]')){const t=h.getBoundingClientRect().top;if(t<=y&&t>t0+4){t0=t;k=h.dataset.abs}}}}
  const s=AB.S.get(k);$('gwhere').innerHTML=s?`<b>${E(s.n||s.c.n)}</b><span>${E([s.n&&s.c.n,s.town!==s.n&&s.town,abDates(s.ps)].filter(Boolean).join(' · '))}</span>`:`<b>${pl(AB.C.filter(c=>c.k!=='!').length,'place')}</b><span>Press a stack to go to its photos</span>`;
  clearTimeout(abT);if(now){if(k!==PM.on)abT=setTimeout(()=>PM.go(k),30)}else abT=setTimeout(()=>PM.go(k),150);
}
addEventListener('scroll',()=>{if(view==='photos'&&!abR)abR=requestAnimationFrame(()=>{abR=0;abSync()})},{passive:true});
function abJump(k){
  const s=AB.S.get(k);if(!s)return;const A=()=>[...$('gal').querySelectorAll('[data-abs]')],find=()=>A().find(x=>x.dataset.abs===k)||A().find(x=>x.dataset.abs===s.c.S[0].k);
  if(!find()){let n=0;for(const c of AB.C){n+=c.ps.length;if(c===s.c)break}gf.n=Math.max(gf.n,n+1);photosView()}
  // Photos above can change height as they load, so the landing spot is checked again unless you've started scrolling yourself
  const still0=matchMedia('(prefers-reduced-motion:reduce)').matches,run=++abRun,put=n=>{
    if(run!==abRun||view!=='photos')return;const h=find();if(!h)return;
    const y=Math.min(document.documentElement.scrollHeight-innerHeight,Math.max(26,Math.round(scrollY+h.getBoundingClientRect().top-abTop()-8)));if(Math.abs(y-scrollY)>3)scrollTo({top:y,behavior:still0||n?'auto':'smooth'});if(n<6)setTimeout(()=>put(n+1),n?300:900);
  };abPin=k;put(0);PM.go(k);
}
let abRun=0,abPin='';for(const t of ['wheel','touchstart','keydown','pointerdown'])addEventListener(t,()=>{abRun++;abPin=''},{passive:true,capture:true});
/* ---------- saying where photos were taken ---------- */
function abPlace(){
  const ids=new Set(pickd),n=ids.size,X=allPics().filter(x=>ids.has(x.p.id));if(!n)return;const at=X.map(x=>picWhere(x.e,x.p).pt).find(Boolean),e0=X[0].e,near=at?{...at,n:'here'}:dayKnown(e0.trip,e0.date).near||PARKS[tripOf(e0.trip)?.parks?.[0]]||PTS.home;
  pickNew('Place',{title:`Where ${n===1?'this photo was':'these photos were'} taken`,near,day:[],kind:'poi',put:o=>{
    if(o.lat==null){toast('Pick a spot on the map so the photos have a place.');return}const lat=+(+o.lat).toFixed(5),lon=+(+o.lon).toFixed(5),park=unitAt(lat,lon)?.park,was=new Map(),out=[];
    for(const x of X){const id=x.e.id;if(was.has(id))continue;const own=HUB.pics[id],e=own||HUB.log[id];if(!e)continue;was.set(id,cl(e));if(own){const {nl,...v}=e;out.push(['pics',id,{...v,lat,lon,geo:1,place:o.n,places:[{n:o.n,c:KIND[o.c]?o.c:'poi',lat,lon,...gid(o)}],parks:park?[park]:[]}])}else out.push(['log',id,{...e,photos:e.photos.map(p=>ids.has(p.id)?{...p,la:lat,lo:lon,pn:o.n}:p)}])}
    pickd=null;hubMany(out);photosView();toast(`${pl(n,'photo')} set to ${o.n}.`,()=>{hubMany([...was].map(([id,v])=>[HUB.pics[id]?'pics':'log',id,v]));toast('Put back.')});
  }});
}
function abClick(D){
  if(D.abby){gset('parks27gby',D.abby==='m'?'m':'');gf.n=60;scrollTo(0,0);photosView();return true}
  if(D.abmore){abOpen.add(D.abmore);photosView();return true}if(D.abadd){pickd=new Set();photosView();toast('Press the photos taken in one place, then Set the place.');return true}
  if(D.abz!==undefined){if(+D.abz)PM.zoom(+D.abz);else{PM.on='';PM.aim()}return true}return false;
}
const ABACT={gmhide:()=>{gset('parks27gmap','0');photosView()},gmshow:()=>{gset('parks27gmap','');photosView()},gsl:()=>abPlace()};
