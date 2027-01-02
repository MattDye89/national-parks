// The new look's own pieces: the four sections and the + button, a page for each trip, the new Home, panels that slide up on a phone, and pages that flow into each other.
const NI=(d,x='')=>`<svg class="ni" viewBox="0 0 24 24" aria-hidden="true"${x}><path d="${d}"/></svg>`;
const NIC={moon:'M20 14.200A8.300 8.300 0 0 1 9.800 4a8.300 8.300 0 1 0 10.200 10.200z',sun:'M12 16.200a4.200 4.200 0 1 0-.01 0M12 2.600v2.200M12 19.200v2.200M2.600 12h2.200M19.200 12h2.200M5.400 5.400l1.500 1.500M17.100 17.100l1.500 1.500M18.600 5.400l-1.500 1.500M6.900 17.100l-1.500 1.500',pen:'M4 20l1-4L16.500 4.500l3 3L8 19zM14 7l3 3',cam:'M3.500 7.500h4L9 5h6l1.500 2.500h4V19h-17zM12 16.500a3.500 3.500 0 1 0-.01 0',pin:'M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0c0 5-6.500 11-6.500 11zM12 12.300a2.300 2.300 0 1 0-.01 0',hike:'M2.500 19 9 7.500l4 7 2.500-4 6 8.500z',doc:'M6 3.500h8l4 4v13H6zM14 3.500v4h4M9 12h6M9 15.500h6',route:'M6 20.500c-2-2.700-3-4.500-3-6a3 3 0 0 1 6 0c0 1.500-1 3.300-3 6zM18 10.500c-2-2.700-3-4.500-3-6a3 3 0 0 1 6 0c0 1.500-1 3.300-3 6zM9.500 20H16a3 3 0 0 0 0-6h-3',cal:'M4 6h16v14H4zM4 10h16M8 3.500V7M16 3.500V7',bell:'M12 3.500 22 20H2zM12 10v4.500M12 17.200v.1',go:'M9 5l7 7-7 7',bed:'M3 19V6M3 15h18v4M21 15v-2a3 3 0 0 0-3-3h-7v5M7 12.500a1.700 1.700 0 1 0-.01 0',down:'M12 4v11M7 11l5 5 5-5M5 20h14',mic:'M12 14.500a3 3 0 0 0 3-3v-5a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3zM6 11.500a6 6 0 0 0 12 0M12 17.500V21'};

/* ---------- sections ---------- */
const segB=(a,on)=>a.map(([at,t,k])=>`<${at[0]==='#'?`a href="${at}"`:`button type="button" ${at}`}${k===on?' aria-current="true"':''}>${t}</${at[0]==='#'?'a':'button'}>`).join('');
const memSeg=()=>segB([['#story','Story','story'],['#photos','Photos','photos']],view);
// The thin bar over a trip's working pages: the way back, and where you are
const SUBT={plan:'Route',way:'On the way',days:'',guide:'Full guide',bookings:'Bookings',build:''};
function nxHeader(){
  const on=STEPV.includes(view)||view==='build',t=on?tripOf(view==='build'?bt:cur):null,L=document.documentElement;L.dataset.v=view;$('tbar').hidden=!t;
  for(const s of document.querySelectorAll('[data-segw]'))s.innerHTML=memSeg();if(!t)return;tv=t.id;
  $('allt').hash='#one';$('allt').lastElementChild.textContent=t.name;$('tsub').textContent=SUBT[view]||'';
}
function nxRename(){tv=cur;oneEd=true;go('one');setTimeout(()=>$('o-name')?.select(),60)}

/* ---------- small helpers ---------- */
const sky=()=>{const h=new Date().getHours();return h<5||h>=21?'night':h<8?'dawn':h<17?'day':'dusk'};
const tripDay=(id,d)=>entries().find(e=>e.date===d&&ofTrip(e,id));
const nrow=(ic,a,b,at,hot,tag='button')=>`<${tag} class="nrow${hot?' urg':''}"${tag==='button'?' type="button"':''} ${at}>${NI(NIC[ic])}<span><b>${E(a)}</b><small>${E(b)}</small></span>${NI(NIC.go)}</${tag}>`;
const nowTrip=()=>{const id=tripOn(today());return id&&tripOf(id)?id:''};
const nowTime=()=>new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}).replace(' AM',' a.m.').replace(' PM',' p.m.');
const SPK=window.SpeechRecognition||window.webkitSpeechRecognition;let spk=null;
const pmOn=()=>true;
function parksView(){go('atlas')}
const NXACT={'omn-x':()=>$('omnd').close(),'sg-add':()=>SGACT['sg-add']()};
// Every press on the new pages comes through here first
function nxClick(b,D){
  if($('omnd').open&&b.closest('#omnd')&&b.id!=='omn-x')$('omnd').close();
  if(D.one){openTrip(D.one);return true}if(D.dayd){const i=D.dayd.lastIndexOf('|'),d=D.dayd.slice(i+1),id=D.dayd.slice(0,i)||tripOn(d);if(tripOf(id))openDay2(id,d);else{const e=entries().find(e=>e.date===d);if(e)openEntry(e)}return true}
  if(D.omenu){omenu();return true}if(D.oedit!==undefined){if(view!=='one'){tv=cur;oneEd=true;go('one');return true}oneEd=D.oedit==='1';render();if(oneEd)document.querySelector('.red')?.scrollIntoView({block:'center'});return true}
  if(D.obed){fopen='stay';openDay(D.obed);setTimeout(()=>$('dfinds')?.scrollIntoView({block:'start'}),80);return true}
  if(D.obk){ktab.v={stays:'stay',docs:'docs',money:'money',pack:'pack'}[D.obk];bookings.set=true;cur=tv;go('bookings');return true}
  if(D.omv){const i=D.omv.lastIndexOf('|'),k=D.omv.slice(0,i),n=+D.omv.slice(i+1);commit(p=>{const t=p.trips[0],S=seqOf(t),j=S.findIndex(a=>rowKey(a)===k),x=S[j+n];if(j<0||!x)return;S[j+n]=S[j];S[j]=x;putSeq(t,S);delete t.auto});return true}
  if(D.oadd){addOpen();return true}if(D.oshort){tr=0;shortest();return true}if(D.oshare){ACT.share();return true}if(D.oics){ACT.ics();return true}if(D.ocopy){ACT.copy();openTrip(cur);return true}
  if(D.spot&&['story','one'].includes(view)){const q=flat(D.spot),x=sightList().find(x=>flat(x.n)===q);if(x){$('pst').open&&$('pst').close();if(x.lat===null){storyOpen(x.key);return true}M2.sel='place:'+x.key;M2.tab='places';M2.kd='';go('atlas');setTimeout(()=>atPick('place:'+x.key),80)}return true}
  if(D.pastnew){openPast(null);return true}if(D.bg){bgOpen();return true}
  return duoClick(b,D)||finClick(D)||atClick(b,D)||bxClick(D)||rcClick(D)||storyClick(D);
}
document.addEventListener('change',e=>{if(view!=='one')return;if(e.target.id==='o-start'&&okDate(e.target.value))commit(p=>{p.trips[0].start=e.target.value});else if(e.target.id==='o-name'&&e.target.value.trim()&&P[cur]){const p=P[cur];p.name=str(e.target.value.trim(),60);p.at=Date.now();save(cur);const h=document.querySelector('#v-one .ohd h2');if(h)h.textContent=p.name}});   // no redraw, so the box you press next is still there

/* ---------- panels that slide up ---------- */
// On a phone each window rises from the bottom. Pull its top edge down to close it. The Close button always works too.
const FULL=new Set(['rwd','omd','pvd','pbd','pbx','bmd','bookd','bkd2','shd','xdlg']);
for(const id in OUT)if(!FULL.has(id))document.getElementById(id)?.classList.add('sht');
{let g=null;const ok=()=>document.documentElement.classList.contains('tb');
  document.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||!ok())return;const d=e.target.closest?.('dialog.sht[open]');if(!d||e.target.closest('input,textarea,select,.pmx,.umap,.smp,.dm'))return;const y=e.clientY-d.getBoundingClientRect().top;if(y>64||y<0||d.scrollTop>2)return;g={d,y:e.clientY,id:e.pointerId,t:Date.now(),m:0}},true);
  document.addEventListener('touchmove',e=>{if(!g)return;const m=e.touches[0].clientY-g.y;if(m>6||g.m>6){g.m=Math.max(0,m);e.preventDefault();g.d.style.transition='none';g.d.style.transform=`translateY(${g.m}px)`}},{passive:false});
  const end=()=>{if(!g)return;const {d,m,t}=g;g=null;d.style.transition='';d.style.transform='';if(m>110||m>40&&m/(Date.now()-t)>.6)leaveDlg(d)};document.addEventListener('touchend',end);document.addEventListener('touchcancel',end)}

/* ---------- swipe between days ---------- */
{let s=null;const ext='input,textarea,select,.dm,.umap,.pmx,.smp,.gbig,#dlist,#b-days,.grip,.phs,.row,dialog,#map,#gmap,.ftabs';
  document.addEventListener('touchstart',e=>{s=null;if(e.touches.length!==1||!['days','build'].includes(view)||openDlg()||e.target.closest(ext))return;const t=e.touches[0];s={x:t.clientX,y:t.clientY,t:Date.now()}},{passive:true});
  document.addEventListener('touchend',e=>{if(!s)return;const t=e.changedTouches[0],dx=t.clientX-s.x,dy=t.clientY-s.y,q=Date.now()-s.t;s=null;if(Math.abs(dx)<70||Math.abs(dy)>45||q>700||typed0(document.activeElement))return;
    const L=[...document.querySelectorAll(view==='days'?'#dday .dh [data-dk]':'#v-build .dh [data-bday]')],b=L.find(x=>(dx<0?/^Next/:/^Previous/).test(x.textContent.trim()));if(b){const y=scrollY;b.click();scrollTo(0,y)}},{passive:true})}

/* ---------- pages that flow into each other ---------- */
// A press on a tab or a trip's cover is held for a moment while the browser takes a picture of the page, then blends to the next one.
let vtOn=false;
if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion:reduce)').matches)document.addEventListener('click',e=>{
  if(vtOn||!e.isTrusted||e.metaKey||e.ctrlKey||e.shiftKey||e.button)return;const b=e.target.closest?.('#tabbar a,#nav a,.seg a,#allt,.cov .hit,.pt1 .hit,.idr .hit');
  if(!b||b.hasAttribute('aria-current')||openDlg())return;e.preventDefault();e.stopImmediatePropagation();
  const src=b.closest('.cov,.pt1')?.querySelector('.cvp>*');if(src)src.style.viewTransitionName='cover';
  const run1=()=>{if(src)src.style.viewTransitionName='';vtOn=true;try{b.click()}finally{vtOn=false}const h=b.matches('a[href^="#"]')&&b.hash.slice(1);if(h&&VIEWS[h]&&h!==view)go(h);const to=src&&document.querySelector('#v-one .ohd>:first-child');if(to)to.style.viewTransitionName='cover'};
  try{const t=document.startViewTransition(run1);t.finished.finally(()=>document.querySelectorAll('#v-one .ohd>:first-child').forEach(x=>x.style.viewTransitionName=''));t.ready.catch(()=>{})}catch{run1()}
},true);
