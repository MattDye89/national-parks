// Places: a small drawing for each one on the illustrated map, beside the list of cards. Press a marker and its card comes up. Nearby places share a marker until you get close.
const PMX=new InkMap('pl',{
  pt:s=>s,key:s=>s.key,gap:()=>46,order(L){return [...L].sort((a,b)=>(b.key===this.on)-(a.key===this.on))},
  // After you move the map, the list keeps only the places inside it
  seen(){const I=this.inView;const t=this.tight;this.tight=false;sgf.g=!t&&I.length===this.L.length&&this.reg===(this.R0[0]||'')?null:{k:new Set(I.map(s=>s.key)),n:''};const k=[...sgf.g?.k||[]].sort().join()+!sgf.g;if(k===this.sk)return;this.sk=k;sgDraw();sgUp()},
  keep(){return this.G.map(g=>({x:g.p[0],y:g.p[1],r:g.L.length>1?38:g.L[0].key===this.on?29:23,n:g.L.length===1&&(this.v.w<330||this.G.length<26)||g.L[0].key===this.on?g.L[0].n:''}))},
  // Markers keep their elements, so the one under the cursor is never swapped out mid-press
  els:new Map(),
  marks(){const used=new Set();this.G.forEach((g,i)=>{const s=g.L[0],n=g.L.length,id=(n>1?'*'+n+'*':'')+s.key;let b=this.els.get(id);if(!b){b=document.createElement('button');b.type='button';const T=[];for(const x of [s,...g.L]){if(T.length<3&&!T.some(y=>y===x||epKind(y)[0]===epKind(x)[0]))T.push(x)}b.innerHTML=T.reverse().map(pkBadge).join('')+(n>1?`<b>${n}</b>`:'');b.dataset.n=T.length;if(n===1)b.title=s.n;this.els.set(id,b);this.tk.append(b)}
      b.className='plk'+(n>1?' many':'')+(s.key===this.on?' on':'');b.dataset.pmk=n>1?'g'+i:s.key;b.setAttribute('aria-label',n>1?`${n} places near ${s.n}`:s.n);b.hidden=false;used.add(id);g.b=b});
    for(const [k,b] of this.els)if(!used.has(k)){if(this.els.size>300){b.remove();this.els.delete(k)}else b.hidden=true}},
  // Fly in close on one place
  near(k,own){const s=this.all.find(s=>s.key===k);if(!s)return;this.on=k;const far=this.setReg(s.f);if(!this.size())return;if(far)this.v=this.home();this.fly({x:s.u[0],y:s.u[1],w:Math.min(this.v.w,this.w<640?44:78)},own)},
  // Follow along with the list: light up the place, and move only if it's out of sight
  follow(k){if(k===this.on||!this.v)return;this.on=k;const s=k&&this.all.find(s=>s.key===k);if(!s){if(k==='')this.full();return}if(this.setReg(s.f)){this.v=this.home();this.full();return}const p=this.at(s.u),m=Math.min(60,this.h*.2);if(p[0]<m||p[1]<m||p[0]>this.w-m||p[1]>this.h-m)this.fly({...this.v,x:s.u[0],y:s.u[1]});else{this.halt();this.full()}},
  shut(){gset('parks27sgv','l');sgPin='';sgf.g=null;scrollTo(0,0);sights()},
  whole(){this.sk='';this.usr=false;this.on='';sgPin='';if(sgf.g){sgf.g=null;sgDraw()}sgMark('');if(this.R0.includes('')&&this.setReg(''))this.v=this.home();this.fly(this.home())}
});
const sgMapOn=()=>gget('parks27sgv')!=='l';
/* ---------- the list and the map, side by side ---------- */
let sgPin='',sgRaf=0,sgT=0;
const sgMark=k=>{for(const c of document.querySelectorAll('#sgl .sgc'))c.classList.toggle('on',!!k&&c.dataset.key===k)};
// Where the cards start below the parts that stay put
const sgTop=()=>{const m=$('sgm'),l=$('sgl').getBoundingClientRect(),r=m.getBoundingClientRect();return !m.hidden&&r.left<l.right-4?r.bottom:$('sgtop').getBoundingClientRect().bottom};
function sgFit(){const w=$('sgw');if(!w||view!=='sights')return;const t=$('sgtop');w.style.setProperty('--gt',Math.round((parseFloat(getComputedStyle(t).top)||0)+t.offsetHeight)+'px');w.style.setProperty('--g0',Math.max(0,Math.round(w.getBoundingClientRect().top+scrollY))+'px')}
function sgSync(){if(view!=='sights'||!$('sgm')||$('sgm').hidden||!$('sgl').children.length)return;let k=sgPin;if(!k&&scrollY>24){const y=sgTop()+70;for(const c of $('sgl').children)if(c.getBoundingClientRect().bottom>y){k=c.dataset.key;break}}sgMark(k);if(k&&!PMX.all?.some(s=>s.key===k))return;clearTimeout(sgT);sgT=setTimeout(()=>{if(!sgPin)PMX.follow(k||'')},140)}
addEventListener('scroll',()=>{if(onView('sights')&&!sgRaf)sgRaf=requestAnimationFrame(()=>{sgRaf=0;sgSync()})},{passive:true});addEventListener('resize',()=>sgFit());
for(const t of ['wheel','touchmove','keydown'])addEventListener(t,e=>{if(!e.target.closest?.('.pmx'))sgPin=''},{passive:true,capture:true});
const sgUp=()=>{const w=$('sgw'),n=f=>parseFloat(w.style.getPropertyValue(f))||0,y=Math.max(0,n('--g0')-n('--gt'));if(scrollY>y)scrollTo({top:y})};
// A bubble moves the map in on its places, and the list follows
function pmShow(L){const s0=L[0],one=L.length===1;sgPin=one?s0.key:'';sgf.g={k:new Set(L.map(s=>s.key)),n:''};PMX.sk='';sgDraw();sgUp();
  if(one){sgMark(s0.key);PMX.tight=true;PMX.near(s0.key,true);return}PMX.on='';const v=PMX.fitOf(L,5);if(v.w<PMX.v.w*.97){PMX.tight=true;PMX.fly(v,true)}}
// Brings one card up beside the map
function pmPick(k){sgPin=k;sgMark(k);PMX.near(k);const c=[...document.querySelectorAll('#sgl .sgc')].find(c=>c.dataset.key===k);if(c)scrollTo({top:Math.max(26,scrollY+c.getBoundingClientRect().top-sgTop()-10),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
function pmClick(b,D){
  if(inkClick(D))return true;
  if(D.pmk){const g=/^g\d+$/.test(D.pmk)&&PMX.G[+D.pmk.slice(1)];const L=g?g.L:PMX.all.filter(s=>s.key===D.pmk);if(L.length)pmShow([...L]);return true}
  if(D.sgview){gset('parks27sgv','');sgPin='';scrollTo(0,0);sights();return true}
  if(D.sgall){PMX.whole();scrollTo(0,0);return true}
  return lostClick(D);
}
