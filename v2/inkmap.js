// The illustrated map you can move, shared by Photos and Places. Each page brings its own markers.
// While the map moves, the last full drawing slides and scales over a plain one. The words come back when it settles.
// Which page is showing. Empty while the site is still loading, since the page can be scrolled before then.
const onView=v=>typeof view!=='undefined'&&view===v;
const INK={},INKR={'':'Lower 48',ak:'Alaska',hi:'Hawaii',vi:'Virgin Islands',as:'American Samoa'};
class InkMap{
  constructor(id,o){INK[id]=this;Object.assign(this,{id,el:null,v:null,reg:'',R0:[],on:'',G:[],snap:null,w:0,h:0,F:new Map()},o)}
  // v: the middle of the view and how many units of the map it is across
  k(){return this.w/this.v.w}
  at(a){const k=this.k();return [(a[0]-this.v.x)*k+this.w/2,(a[1]-this.v.y)*k+this.h/2]}
  un(x,y){const k=this.k();return [(x-this.w/2)/k+this.v.x,(y-this.h/2)/k+this.v.y]}
  make(){
    const e=this.el=document.createElement('div'),b=(d,l,t)=>`<button class="b" type="button" data-ink="${this.id} z ${d}"${l?` aria-label="${l}"`:''}>${t}</button>`;e.className='pmx';
    e.innerHTML=`<canvas aria-hidden="true"></canvas><div class="plt"></div><div class="mz">${b(1.8,'Zoom in','+')}${b(.55,'Zoom out','−')}${b(0,'','All places')}<button class="b" type="button" data-ink="${this.id} x">Close map</button></div><div class="plr" role="group" aria-label="Region"></div>`;
    this.cv=e.firstChild;this.tk=e.querySelector('.plt');this.bind();let s='';new ResizeObserver(()=>{const q=e.clientWidth+'x'+e.clientHeight;if(!e.clientWidth||q===s)return;const had=s;s=q;if(had&&this.v){clearTimeout(this.rz);this.rz=setTimeout(()=>this.full(),60)}}).observe(e);
  }
  // Items carry lat and lon. regs: which parts of the country have any
  mount(host,L){
    if(!this.el)this.make();if(this.el.parentElement!==host)host.prepend(this.el);this.all=L;for(const s of L){const p=this.pt(s);s.u=mproj(p);s.f=farAt(p)}
    const R=this.R0=[...new Set(L.map(s=>s.f))].sort();if(!R.includes(this.reg))this.reg=R[0]||'';if(this.on&&!L.some(s=>this.key(s)===this.on))this.on='';this.regs();
    const sig=L.map(s=>this.key(s)).join();requestAnimationFrame(()=>{if(!this.size())return;if(sig!==this.sig||!this.v){this.sig=sig;this.v=this.home()}this.full()});
  }
  regs(){const r=this.el.querySelector('.plr'),R=this.R0;r.hidden=R.length<2;r.innerHTML=R.length<2?'':R.map(k=>`<button class="chip${k===this.reg?' on':''}" type="button" data-ink="${this.id} r ${k||'us'}" aria-pressed="${k===this.reg}">${INKR[k]}</button>`).join('');this.onReg?.()}
  // Everything inside the frame right now
  get inView(){return this.L.filter(s=>{const p=this.at(s.u);return p[0]>=0&&p[1]>=0&&p[0]<=this.w&&p[1]<=this.h})}
  get L(){return (this.all||[]).filter(s=>s.f===this.reg)}
  home(){return this.fitOf(this.L)}
  setReg(k){if(k===this.reg)return false;this.halt();this.reg=k;this.snap=null;this.regs();return true}
  size(){const w=this.el.clientWidth,h=this.el.clientHeight;if(!w||!h||!this.el.isConnected)return false;if(w!==this.w||h!==this.h){const o=this.w;this.w=w;this.h=h;const d=Math.min(2,devicePixelRatio||1);this.cv.width=w*d;this.cv.height=h*d;if(this.v&&o)this.v.w*=w/o;this.snap=null}return true}
  fitOf(L,min=40){if(!L.length)return {x:487,y:300,w:975};const X=L.map(s=>s.u[0]),Y=L.map(s=>s.u[1]),a=Math.min(...X),b=Math.max(...X),c=Math.min(...Y),d=Math.max(...Y),px=Math.min(150,this.w*.34),py=Math.min(150,this.h*.42);return this.cap({x:(a+b)/2,y:(c+d)/2,w:Math.max(min,(b-a)*this.w/(this.w-px),(d-c)*this.w/(this.h-py))})}
  cap(v){return {x:v.x,y:v.y,w:Math.max(4,Math.min(1080,v.w))}}
  ctx(){const d=Math.min(2,devicePixelRatio||1),c=this.cv.getContext('2d');c.setTransform(d,0,0,d,0,0);return c}
  art(c,bare,keep=[]){pbMap(c,0,0,this.w,this.h,{view:{cx:this.v.x,cy:this.v.y,k:this.k()},region:this.reg,frame:false,rad:0,bare,keep,under:this.under&&(q=>this.under(q))})}
  // Trips as lines, under the words and the markers
  under(c){const k=this.k();c.save();c.lineJoin=c.lineCap='round';for(const t of this.R||[]){c.beginPath();for(const r of t.runs){let q=null;const n=r.length-1;for(let i=0;i<=n;i++){const a=r[i];if(a[2]!==this.reg){q=null;continue}const p=this.at(a);if(q&&i<n&&Math.hypot(p[0]-q[0],p[1]-q[1])<2.5)continue;q?c.lineTo(...p):c.moveTo(...p);q=p}}c.strokeStyle='#fffdf6';c.lineWidth=5.500;c.stroke();c.strokeStyle=t.col;c.lineWidth=2.800;if(t.dash)c.setLineDash([1,7]);if(t.dash)c.lineWidth=3.600;c.stroke();c.setLineDash([])}c.restore()}
  // Roads that arrive after the map is drawn. They wait until it stops moving.
  lines(R){this.R=R;clearTimeout(this.lt);this.lt=setTimeout(()=>{if(this.el?.isConnected&&this.v&&!this.F.size&&this.size())this.full()},250)}
  quick(){const c=this.ctx();c.clearRect(0,0,this.w,this.h);if(this.snap){const s=this.snap,k=this.k(),z=k*s.v.w/this.w,x=(s.v.x-this.v.x)*k+this.w/2-this.w*z/2,y=(s.v.y-this.v.y)*k+this.h/2-this.h*z/2;if(z<.97||z>1.9||x>1||y>1||x+this.w*z<this.w-1||y+this.h*z<this.h-1)this.art(c,true);if(z>.3&&z<3.2){c.globalAlpha=z<.97||z>1.9?.65:1;c.drawImage(s.c,x,y,this.w*z,this.h*z);c.globalAlpha=1}}else this.art(c,true);this.place();clearTimeout(this.t);this.t=setTimeout(()=>this.full(),130)}
  full(){if(!this.el||!this.size()||!this.v)return;this.group();const c=this.ctx();c.clearRect(0,0,this.w,this.h);this.art(c,false,this.keep());const s=document.createElement('canvas');s.width=this.cv.width;s.height=this.cv.height;s.getContext('2d').drawImage(this.cv,0,0);this.snap={c:s,v:{...this.v}};this.marks();this.place();if(this.usr&&!this.F.size){this.usr=false;this.seen?.()}}
  // Markers that would overlap share one
  group(){const G=[],m=this.gap();for(const s of this.order(this.L)){const p=this.at(s.u);if(p[0]<-m||p[1]<-m||p[0]>this.w+m||p[1]>this.h+m)continue;const g=G.find(g=>Math.hypot(g.p[0]-p[0],g.p[1]-p[1])<m);if(g)g.L.push(s);else G.push({L:[s],p,u:s.u})}this.G=G}
  place(){for(const g of this.G)if(g.b){const p=this.at(g.u);g.b.style.transform=`translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-50%)`}}
  halt(){cancelAnimationFrame(this.raf);clearTimeout(this.t)}
  // own: you asked for this move, so the list follows once it lands
  fly(v,own){v=this.cap(v);this.halt();const land=()=>{this.v={...v};if(own)this.usr=true;this.full()};if(!this.v||!this.w){land();return}const a={...this.v},t0=performance.now(),far=Math.hypot(v.x-a.x,v.y-a.y)/Math.max(a.w,v.w),up=far>.9?Math.min(3,far*.7):0;if(matchMedia('(prefers-reduced-motion:reduce)').matches){land();return}const ms=Math.min(1500,560+far*700);
    const f=now=>{const t=Math.min(1,Math.max(0,(now-t0)/ms)),e=t<.5?4*t*t*t:1-(-2*t+2)**3/2;this.v={x:a.x+(v.x-a.x)*e,y:a.y+(v.y-a.y)*e,w:Math.exp(Math.log(a.w)+(Math.log(v.w)-Math.log(a.w))*e)*(1+up*Math.sin(Math.PI*e))};if(t<1){this.quick();this.raf=requestAnimationFrame(f)}else{clearTimeout(this.t);land()}};this.raf=requestAnimationFrame(f)}
  zoom(f,x=this.w/2,y=this.h/2){if(!this.v)return;const u=this.un(x,y),w=this.cap({w:this.v.w/f}).w,z=w/this.v.w;this.v={x:u[0]+(this.v.x-u[0])*z,y:u[1]+(this.v.y-u[1])*z,w};this.quick()}
  bind(){
    const e=this.el,P=this.F,at=x=>{const r=e.getBoundingClientRect();return [x.clientX-r.left,x.clientY-r.top]};let g=null,moved=false;
    e.addEventListener('pointerdown',x=>{if(x.button||x.target.closest('.mz,.plr'))return;this.halt();P.set(x.pointerId,at(x));if(P.size===1)moved=false;g=null});
    addEventListener('pointermove',x=>{const o=P.get(x.pointerId);if(!o||!this.v)return;const n=at(x);if(!moved&&Math.hypot(n[0]-o[0],n[1]-o[1])<5&&P.size<2)return;moved=this.usr=true;P.set(x.pointerId,n);if(P.size===2){const [a,b]=[...P.values()],q={d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,c:[(a[0]+b[0])/2,(a[1]+b[1])/2]};if(g){const k=this.k();this.v.x-=(q.c[0]-g.c[0])/k;this.v.y-=(q.c[1]-g.c[1])/k;this.zoom(q.d/g.d,...q.c)}g=q}else if(P.size===1){const k=this.k();this.v.x-=(n[0]-o[0])/k;this.v.y-=(n[1]-o[1])/k;this.quick()}});
    const up=x=>{if(P.delete(x.pointerId)){if(moved){supp=true;setTimeout(()=>supp=false,90)}else if(!P.size&&this.v){clearTimeout(this.t);this.t=setTimeout(()=>this.full(),90)}}g=null};addEventListener('pointerup',up);addEventListener('pointercancel',up);
    e.addEventListener('wheel',x=>{if(!this.v)return;x.preventDefault();this.halt();this.usr=true;this.zoom(Math.exp(-Math.max(-60,Math.min(60,x.deltaY))*.007),...at(x))},{passive:false});
    e.addEventListener('dblclick',x=>{if(!x.target.closest('button'))this.usr=true,this.zoom(2.2,...at(x))});
  }
}
function inkClick(D){if(!D.ink)return false;const [id,a,v]=D.ink.split(' '),m=INK[id];if(a==='x')m.shut();else if(a==='z'){if(+v){m.usr=true;m.zoom(+v)}else m.whole()}else if(m.setReg(v==='us'?'':v)){m.usr=true;m.v=m.home();m.full()}return true}
