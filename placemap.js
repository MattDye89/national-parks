// Places: a small drawing for each one on the illustrated map, beside the list of cards. Press a marker and its card comes up. Nearby places share a marker until you get close.
const PKIC={poi:'<path d="M3 20L10 7l4 7 2.500-4L21 20z" fill="#d9a066"/><path d="M8.200 10.300L10 7l2 3.500-1.500 1-1-1z" fill="#fffaf0"/><circle cx="18" cy="6" r="2.300" fill="#f0c04a"/>',
  hike:'<path d="M11 21V8" stroke="#7d5f43" stroke-width="2.200"/><path d="M4.500 5h11l3 2.700-3 2.800h-11z" fill="#c98f4a"/><path d="M19.500 12h-9l-2.500 2.200 2.500 2.300h9z" fill="#8fae4a"/>',
  hist:'<path d="M3 9l9-5.500L21 9z" fill="#c9785c"/><path d="M5 10.500h2.600v7H5zM10.700 10.500h2.600v7h-2.600zM16.400 10.500H19v7h-2.600z" fill="#f3e3c0"/><path d="M3.500 18h17v2.500h-17z" fill="#c9785c"/>',
  state:'<path d="M8 3l5 8H10.500l3.500 6H2l3.500-6H3z" fill="#4f7d4a"/><path d="M16.500 7l4 6.500h-2L21.500 18h-10l3-4.500h-2z" fill="#7a9c55"/><path d="M8 17v4M16.500 18v3" stroke="#7d5f43" stroke-width="1.800"/>',
  beach:'<circle cx="16.500" cy="7" r="3.200" fill="#f0c04a"/><path d="M2 14q2.500-3 5 0t5 0 5 0 5 0v7H2z" fill="#6fb3bd"/><path d="M2 18q2.500-2.500 5 0t5 0 5 0 5 0" stroke="#fffaf0"/><path d="M4 12L9 4" stroke="#7d5f43" stroke-width="1.600"/><path d="M3.500 7.500Q6 1.500 12.500 4.500z" fill="#d95f4b"/>',
  tour:'<path d="M3 8l16-3 1 4a2 2 0 0 0 .8 3.900l.9 4L5.700 20l-.9-4a2 2 0 0 0-.8-3.900z" fill="#e0a45f"/><path d="M14 6l2.500 11.700" stroke="#8a4433" stroke-dasharray="1.500 1.800"/>',
  food:'<path d="M3 11h18l-2 8.500H5z" fill="#d9a066"/><path d="M2.500 11Q5 5 12 5t9.500 6z" fill="#c9785c"/><path d="M8 8.500l1.500 2M12 7.500v3M16 8.500l-1.500 2" stroke="#fffaf0"/>'};
const pkIcon=c=>`<svg viewBox="0 0 24 24" fill="none" stroke="#4a3526" stroke-width="1.100" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PKIC[c]||PKIC.poi}</svg>`;
const PMX=new InkMap('pl',{
  pt:s=>s,key:s=>s.key,gap:()=>40,order(L){return [...L].sort((a,b)=>(b.key===this.on)-(a.key===this.on))},
  keep(){return this.G.map(g=>({x:g.p[0],y:g.p[1],r:g.L.length>1?32:g.L[0].key===this.on?27:19,n:g.L.length===1&&(this.v.w<330||this.G.length<26)||g.L[0].key===this.on?g.L[0].n:''}))},
  marks(){const had=document.activeElement?.dataset?.pmk;this.tk.innerHTML=this.G.map((g,i)=>{const s=g.L[0],n=g.L.length;return n>1?`<button type="button" class="plk many${s.key===this.on?' on':''}" data-pmk="g${i}" aria-label="${n} places near ${E(s.n)}">${pkIcon(s.c)}${pkIcon((g.L.find(x=>x.c!==s.c)||s).c)}<b>${n}</b></button>`:`<button type="button" class="plk${s.key===this.on?' on':''}" data-pmk="${E(s.key)}" style="--kc:${KIND[s.c][2]}" aria-label="${E(s.n)}" title="${E(s.n)}">${pkIcon(s.c)}</button>`}).join('');this.G.forEach((g,i)=>g.b=this.tk.children[i]);if(had)[...this.tk.children].find(b=>b.dataset.pmk===had)?.focus({preventScroll:true})},
  // Fly in close on one place
  near(k){const s=this.all.find(s=>s.key===k);if(!s)return;this.on=k;const far=this.setReg(s.f);if(!this.size())return;if(far)this.v=this.home();this.fly({x:s.u[0],y:s.u[1],w:Math.min(this.v.w,this.w<640?44:78)})},
  // Follow along with the list: light up the place, and move only if it's out of sight
  follow(k){if(k===this.on||!this.v)return;this.on=k;const s=k&&this.all.find(s=>s.key===k);if(!s){if(k==='')this.full();return}if(this.setReg(s.f)){this.v=this.home();this.full();return}const p=this.at(s.u),m=Math.min(60,this.h*.2);if(p[0]<m||p[1]<m||p[0]>this.w-m||p[1]>this.h-m)this.fly({...this.v,x:s.u[0],y:s.u[1]});else{this.halt();this.full()}},
  shut(){gset('parks27sgv','l');sgPin='';sgf.g=null;scrollTo(0,0);sights()},
  whole(){if(sgf.g){sgf.g=null;sgDraw()}this.on='';sgPin='';sgMark('');if(this.R0.includes('')&&this.setReg(''))this.v=this.home();this.fly(this.home())}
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
// A marker shows its places in the list, and the map moves in on them. Pressing one place in the list leaves the map alone.
function pmShow(L){const s0=L[0];sgf.g={k:new Set(L.map(s=>s.key)),n:L.length>1?`${L.length} places ${(t=>/^(Near|In) /i.test(t)?t[0].toLowerCase()+t.slice(1):"near "+(t||s0.n))(townOf(s0)||"")}`:''};sgPin=L.length>1?'':s0.key;sgDraw();scrollTo({top:Math.min(scrollY,26)});if(L.length>1){const v=PMX.fitOf(L,5);if(v.w<PMX.v.w*.85)PMX.fly(v)}else{sgMark(s0.key);PMX.near(s0.key)}}
// Brings one card up beside the map
function pmPick(k){sgPin=k;sgMark(k);PMX.near(k);const c=[...document.querySelectorAll('#sgl .sgc')].find(c=>c.dataset.key===k);if(c)scrollTo({top:Math.max(26,scrollY+c.getBoundingClientRect().top-sgTop()-10),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
function pmClick(b,D){
  if(inkClick(D))return true;
  if(D.pmk){const g=/^g\d+$/.test(D.pmk)&&PMX.G[+D.pmk.slice(1)];const L=g?g.L:PMX.all.filter(s=>s.key===D.pmk);if(L.length)pmShow([...L]);return true}
  if(D.sgview){gset('parks27sgv','');sgPin='';scrollTo(0,0);sights();return true}
  if(D.sgall){PMX.whole();scrollTo(0,0);return true}
  return lostClick(D);
}
