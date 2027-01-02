// The Map: everywhere you've been and everywhere left, in one place. Parks, places, photos and roads are layers on the same map.
// The panel beside it (or the sheet under your thumb on a phone) shows what you pressed, or helps you finish the map.
const M2={tab:'fin',sel:'',trip:-1,q:'',pf:'left',lay:new Set(),sh:'mid',items:[],g:null,kd:'',near:null};
{const v=lsG('tv2lay');M2.lay=new Set(v?v.split(' ').filter(Boolean):['parks','places','photos','roads'])}
const atItems=()=>{
  const o=[],P=new Map();if(M2.lay.has('parks'))for(const k of ids){const p=PARKS[k];o.push({key:'park:'+k,t:'park',k,n:p.n,lat:p.lat,lon:p.lon,seen:isSeen(k)})}
  if(M2.lay.has('places'))for(const s of sightList())if(s.lat!==null&&(!M2.kd||M2.kd==='!'||s.c===M2.kd))o.push({key:'place:'+s.key,t:'place',n:s.n,lat:s.lat,lon:s.lon,s});
  if(M2.lay.has('photos')){for(const x of allPics()){const q=picWhere(x.e,x.p).pt;if(!q)continue;const k=q.lat.toFixed(2)+','+q.lon.toFixed(2);const g=P.get(k);g?g.ps.push(x):P.set(k,{key:'photo:'+k,t:'photo',n:'',lat:q.lat,lon:q.lon,ps:[x]})}o.push(...P.values())}
  return o;
};
const ATM=new InkMap('at',{
  els:new Map(),pt:s=>s,key:s=>s.key,gap(){return this.w<700?38:44},order(L){const r=s=>s.key===this.on?-1:this.ks?.has(s.k)?0:s.t==='photo'?(s.ps.some(x=>loveN(x.p.id))?1:2):s.t==='park'?(s.seen?1:3):4;return [...L].sort((a,b)=>r(a)-r(b))},
  keep(){return this.G.map(g=>{const s=g.L[0],one=g.L.length===1||s.t==='park';return {x:g.p[0],y:g.p[1],r:25,n:s.key===this.on||this.ks?.has(s.k)||one&&s.n&&(this.v.w<360||s.t==='park'&&s.seen&&this.v.w<700)?s.n:''}})},
  marks(){const used=new Set();let fresh=false;this.G.forEach((g,i)=>{const s=g.L[0],n=g.L.reduce((a,x)=>a+(x.t==='photo'?x.ps.length:1),0),many=g.L.length>1,id=s.key;let b=this.els.get(id);
      if(!b){b=document.createElement('button');b.type='button';b.innerHTML=(s.t==='park'?`<span class="amp">${ART(s.k)}</span>`:s.t==='place'?pkBadge(s.s):`<img alt="" draggable="false" data-img="thumbs/${[...s.ps].sort((a,b)=>loveN(b.p.id)-loveN(a.p.id))[0].p.id}">`)+'<b></b>';if(s.t==='photo')fresh=true;this.els.set(id,b);this.tk.append(b)}
      b.className='am am-'+s.t+(s.seen?' seen':'')+(many?' many':'')+(s.key===this.on?' on':'')+(this.ks&&s.t==='park'?this.ks.has(s.k)?' pick':' dim':this.ks?' dim':'');b.dataset.am=many&&s.key!==this.on&&!this.ks?.has(s.k)?'g'+i:s.key;b.lastChild.textContent=many||s.t==='photo'&&n>1?n:'';b.title=many?'':s.n;b.setAttribute('aria-label',many?`${s.n||'Photos'} and ${pl(g.L.length-1,'more thing')} here`.replace('more things','more things'):s.t==='photo'?pl(n,'photo'):`${s.n}${s.t==='park'?s.seen?', visited':', not visited yet':''}`);b.hidden=false;used.add(id);g.b=b});
    for(const [k,b] of this.els)if(!used.has(k)){if(this.els.size>400){b.remove();this.els.delete(k)}else b.hidden=true}if(fresh)hydrate()},
  home(){const L=this.ks?this.L.filter(s=>this.ks.has(s.k)):this.L;return this.fitOf(L.length?L:this.L,60)},
  // On a phone the sheet covers part of the map, so things are centered in what's left above it
  fitOf(L,min){const p=this.cover(),h=this.h;this.h=h*(1-p);let v;try{v=InkMap.prototype.fitOf.call(this,L,min)}finally{this.h=h}return p?{...v,y:v.y+h*p/2*v.w/this.w}:v},
  onReg(){const s=$('at-r');if(s)s.value=this.reg||'us'},
  cover(){return document.documentElement.classList.contains('tb')?M2.sh==='low'?.12:.46:0},
  seen(){if(M2.tab!=='places'||M2.sel)return;const y1=this.h*(1-this.cover()),A=this.L.filter(s=>s.t==='place'),I=A.filter(s=>{const p=this.at(s.u);return p[0]>=0&&p[1]>=0&&p[0]<=this.w&&p[1]<=y1});M2.near=I.length<A.length?new Set(I.map(s=>s.s.key)):null;atPanel()},
  whole(){atTrip(-1,true);M2.near=null;M2.sel='';this.on='';if(this.R0.includes(''))this.setReg('');this.v&&this.fly(this.home());atPanel()},shut(){},
  to(s,w){this.on=s.key;const far=this.setReg(farAt(s));if(!this.size())return;if(far)this.v=this.home();const u=mproj(s),W=w||Math.min(this.v.w,this.w<640?120:240);this.fly({x:u[0],y:u[1]+this.h*this.cover()/2*W/this.w,w:W})}
});
function atView(){
  const el=$('v-atlas');if(!el.firstChild){el.innerHTML=`<div id="atm"><div id="atl" role="group" aria-label="What to show"></div></div><div id="atp"><button type="button" id="atg" aria-label="Make the panel taller or shorter"><i></i></button><div id="atb"></div></div>`;atDrag()}
  M2.items=atItems();atLay();atReg();document.documentElement.dataset.sh=M2.sh;ATM.R=atRoads();atPanel();atSize();ATM.mount($('atm'),M2.items);
}
function atSize(){if(view!=='atlas')return;const el=$('v-atlas'),y=el.getBoundingClientRect().top+scrollY;el.style.setProperty('--ay',Math.round(y)+'px')}addEventListener('resize',()=>{if(onView('atlas'))atSize()});
const atLay=()=>{$('atl').innerHTML=[['parks','Parks'],['places','Places'],['photos','Photos'],['roads','Roads']].map(([k,n])=>`<button type="button" class="chip${M2.lay.has(k)?' on':''}" data-lay="${k}" aria-pressed="${M2.lay.has(k)}">${n}</button>`).join('')+'<select id="at-r" aria-label="Part of the country"></select>'};
// A phone has no room for the row of regions, so it gets a small menu
function atReg(){const R=[...new Set(M2.items.map(farAt))].sort(),s=$('at-r');s.hidden=R.length<2;s.innerHTML=R.map(k=>`<option value="${k||'us'}"${k===ATM.reg?' selected':''}>${INKR[k]}</option>`).join('')}
// Trips you've taken, trips you've planned, and the one you're considering
const atPts=r=>r.map(p=>[...mproj(p),farAt(p)]);
function atRoads(){
  const R=M2.lay.has('roads')?[...tripLines().map(t=>({...t,col:'#2f6a45'}))]:[],seg=(t,col)=>({col,dash:1,runs:segs(t).map(x=>atPts(x.air?[x.a,x.b]:legLine(x.a,x.b)||[x.a,x.b]))});
  if(M2.lay.has('roads'))for(const p of plans())if(p.status==='next'&&p.trips[0].stops.length)R.push(seg(p.trips[0],'#c98a1c'));const f=FN.L?.[M2.trip];if(f)R.push(seg(f.t,'#b5482f'));return R;
}
function atTrip(i,quiet){M2.trip=i;const x=FN.L?.[i];ATM.ks=x?new Set(x.ks):null;ATM.on='';if(view!=='atlas')return;if(quiet)return;ATM.R=atRoads();atPanel();if(x){const far=ATM.setReg(farAt(PARKS[x.ks[0]]));if(far&&ATM.size())ATM.v=ATM.home();ATM.v&&ATM.fly(ATM.home());document.querySelector('.fc1.on')?.scrollIntoView({block:'nearest'})}else ATM.whole()}
function atPick(key){
  if(key[0]==='g'&&/^g\d+$/.test(key)){const g=ATM.G[+key.slice(1)];if(!g)return;const U=g.L.map(s=>s.u),d=Math.max(Math.max(...U.map(u=>u[0]))-Math.min(...U.map(u=>u[0])),Math.max(...U.map(u=>u[1]))-Math.min(...U.map(u=>u[1])));if(d<.6||ATM.v.w<14){M2.sel='many';M2.g=g.L;atPanel();atSheet('mid');return}ATM.fly(ATM.fitOf(g.L,Math.max(6,ATM.v.w*.12)),true);return}
  const s=M2.items.find(x=>x.key===key)||(key.startsWith('park:')?{key,t:'park',k:key.slice(5),n:PARKS[key.slice(5)].n,lat:PARKS[key.slice(5)].lat,lon:PARKS[key.slice(5)].lon}:null);if(!s)return;M2.sel=key;M2.g=null;atSheet('mid');atPanel();$('atb').scrollTop=0;ATM.to(s);
}
/* ---------- the panel ---------- */
function atPanel(){
  const el=$('atb');if(!el)return;if(M2.sel){still(el,`<button type="button" class="lk bk2" data-atback="1">${NI('M15 5l-7 7 7 7')}Back</button>${atCard()}`);hydrate();return}
  const tabs=`<div class="seg atabs" role="group" aria-label="Map panel">${[['fin','Finish the map'],['parks','Parks'],['places','Places']].map(([k,t])=>`<button type="button" data-atab="${k}"${M2.tab===k?' aria-current="true"':''}>${t}</button>`).join('')}</div>`,f=document.activeElement?.id==='at-q',q=f&&$('at-q').selectionStart;
  still(el,tabs+(M2.tab==='fin'?finHtml():M2.tab==='parks'?atParks():atPlaces()));if(f&&$('at-q')){$('at-q').focus();$('at-q').setSelectionRange(q,q)}hydrate();
}
const atRow=(key,pic,a,b,tag='')=>`<button type="button" class="atr" data-atk="${E(key)}">${pic}<span><b>${E(a)}</b><small>${b}</small></span>${tag}</button>`;
function atParks(){
  const q=plainTxt(M2.q.trim()),m=mon(tday()),L=Object.values(PARKS).filter(p=>(!q||plainTxt(p.n+' '+p.st).includes(q))&&(q||M2.pf==='all'||(M2.pf==='seen')===isSeen(p.id))).sort((a,b)=>M2.pf==='left'&&!q?(+b.s[m])-(+a.s[m])||a.n.localeCompare(b.n):a.n.localeCompare(b.n));
  return `<div class="ats"><input id="at-q" type="search" autocomplete="off" placeholder="Find a park or state" aria-label="Find a park or state" value="${E(M2.q)}"><div class="row">${[['left','To go'],['seen','Been there'],['all','All 64']].map(([k,t])=>`<button type="button" class="chip${M2.pf===k?' on':''}" data-atf="${k}" aria-pressed="${M2.pf===k}">${t}</button>`).join('')}</div></div><div class="atls">${L.map(p=>atRow('park:'+p.id,PKV(p.id),p.n,`${E(p.st)}. ${isSeen(p.id)?'Been there':p.s[m]==='3'?'At its best right now':'Best '+E(goodMonths(p.s))}`,isSeen(p.id)?'<i class="ok" aria-hidden="true">✓</i>':'')).join('')||'<p class="m">No park by that name.</p>'}</div>`;
}
function atPlaces(){
  const q=plainTxt(M2.q.trim()),A=sightList(),hid=sightList(true),c={};for(const s of A)c[s.c]=(c[s.c]||0)+1;if(M2.kd==='!'?!hid.length:M2.kd&&!c[M2.kd])M2.kd='';const ks=SGK.filter(k=>c[k]),un=M2.kd==='!',L0=(un?hid:A).filter(s=>(!M2.kd||un||s.c===M2.kd)&&(!q||plainTxt([s.n,sightAt(s),s.doc?.note,KIND[s.c][1]].join(' ')).includes(q))),nr=!q&&!un&&M2.near,L=nr?L0.filter(s=>nr.has(s.key)):L0;
  return `<div class="ats"><input id="at-q" type="search" autocomplete="off" placeholder="Find a place" aria-label="Find a place" value="${E(M2.q)}"><button class="b" type="button" id="sg-add">Add a place</button></div>${ks.length>1?`<div class="row kds" role="group" aria-label="Kind of place">${[['','All'],...ks.map(k=>[k,k==='hist'?'Historic':KIND[k][1]])].map(([k,t])=>`<button type="button" class="chip${M2.kd===k?' on':''}" data-atkd="${k}" aria-pressed="${M2.kd===k}">${E(t)}</button>`).join('')}</div>`:''}<p class="m">${nr?`${L.length} of ${pl(L0.length,'place')} in this part of the map. <button class="lk" type="button" data-atall="1">Show all</button>`:un?`${pl(L.length,'place')} you've hidden. Open one to bring it back. <button class="lk" type="button" data-atkd="">Done</button>`:pl(L.length,'place')+' beyond the national parks'}</p><div class="atls">${un?L.map((s,i)=>`<button type="button" class="atr" data-unh="${i}"><span class="atb0">${pkBadge(s)}</span><span><b>${E(s.n)}</b><small>${E(KIND[s.c][1])}</small></span></button>`).join(''):L.slice(0,150).map(s=>atRow('place:'+s.key,sgShots(s)[0]?.id?shotImg(sgShots(s)[0]):`<span class="atb0">${pkBadge(s)}</span>`,s.n,`${E(KIND[s.c][1])}. ${E(sgWhen(s))}`)).join('')}</div>${un?'':`<div class="atx">${A.length>2?'<button class="b" type="button" data-pgame="1">Pick your favorites, two at a time</button>':''}${lostLink()}${hid.length?`<button class="lk" type="button" data-atkd="!">${pl(hid.length,'hidden place')}</button>`:''}</div>`}`;
}
function atCard(){
  if(M2.sel==='many')return `<h2>${pl(M2.g.length,'thing')} here</h2><div class="atls">${M2.g.map(s=>s.t==='park'?atRow(s.key,PKV(s.k),s.n,'National park'):s.t==='place'?atRow(s.key,`<span class="atb0">${pkBadge(s.s)}</span>`,s.n,E(KIND[s.s.c][1])):atRow(s.key,pImg(s.ps[0]),pl(s.ps.length,'photo'),E(md(toD(s.ps[0].e.date))))).join('')}</div>`;
  const i=M2.sel.indexOf(':'),t=M2.sel.slice(0,i),k=M2.sel.slice(i+1);
  if(t==='park'){const p=PARKS[k],V=visits(k),seen=isSeen(k),ps=allPics().filter(x=>x.e.parks.includes(k)),I=INFO[k],on=plans().filter(x=>x.status!=='done'&&ours(x)&&planParks(x).includes(k)),W=parkAlerts(k).filter(a=>rank(a.c)<2).length,f=FN.L?.findIndex(x=>x.ks.includes(k));
    return `<article class="atc"><div class="atp">${PKV(k,'hero')}</div><h2>${E(p.n)}</h2><p class="m">${E(p.st)}</p><p class="ats1">${seen?`<b class="g">You've been</b>${V[0]?', '+E(V[0].txt):''}`:`<b>Not yet.</b> At its best ${E(goodMonths(p.s))}`}</p>${on.length?`<p>In your plan for <button class="lk" type="button" data-one="${on[0].id}">${E(on[0].name)}</button></p>`:''}${W?`<p class="hot">${pl(W,'closure or danger notice').replace('closure or danger notices','closures or danger notices')}</p>`:''}
    ${ps.length?`<div class="pm n${Math.min(5,ps.length)}">${ps.slice(0,5).map((x,j)=>`<button type="button" data-ppk="${k}|${x.p.id}" aria-label="Open photo"><img data-img="thumbs/${x.p.id}" alt="">${j===4&&ps.length>5?`<span>+${ps.length-4}</span>`:''}</button>`).join('')}</div>`:''}<ul class="ath">${I.hi.split(', ').slice(0,4).map(x=>`<li>${E(cap1(x))}</li>`).join('')}</ul>
    <p class="row"><button class="b go" type="button" data-info="${k}">Everything about the park</button>${!seen&&f>=0&&!on.length?`<button class="b" type="button" data-fing="${f}">See the trip it fits</button>`:''}</p></article>`}
  if(t==='place'){const s=sightList().find(s=>s.key===k);if(!s)return '<p class="m">That place has moved.</p>';const x=sgShots(s),q=s.doc?.note||s.say||'';return `<article class="atc"><div class="atp">${x[0]?.id?shotImg(x[0]):`<span class="atb1">${pkBadge(s)}</span>`}</div><h2>${E(s.n)}</h2><p class="m">${E(KIND[s.c][1])}${sightAt(s)?'. '+E(sightAt(s)):''}</p><p class="ats1">${E(sgWhen(s))}</p>${q?`<blockquote class="vo"><p>${E(q)}</p></blockquote>`:''}<p class="row"><button class="b go" type="button" data-story="${E(k)}">Its whole story</button>${s.seen[0]?.id?`<button class="b" type="button" data-day="${s.seen[0].id}">That day</button>`:''}<button class="b" type="button" data-sgopen="${E(k)}">Edit</button></p></article>`}
  const g=M2.items.find(x=>x.key===M2.sel);if(!g)return '<p class="m">Those photos have moved.</p>';const w=picWhere(g.ps[0].e,g.ps[0].p);return `<article class="atc"><h2>${E(w.n||w.town||'Photos')}</h2><p class="m">${pl(g.ps.length,'photo')}, ${E(longDate(toD(g.ps[0].e.date)))}</p><div class="atg1">${g.ps.slice(0,60).map(x=>`<button type="button" data-pat="${x.p.id}" aria-label="Open photo"><img data-img="thumbs/${x.p.id}" alt=""></button>`).join('')}</div><p class="row"><button class="b" type="button" data-day="${g.ps[0].e.id}">That day</button></p></article>`;
}
/* ---------- the sheet on a phone ---------- */
const atSheet=v=>{if(!document.documentElement.classList.contains('tb')||v==='mid'&&M2.sh==='full')return;M2.sh=v;document.documentElement.dataset.sh=v};
function atDrag(){
  const g=$('atg'),p=$('atp');let s=null;const H=()=>$('v-atlas').clientHeight;g.addEventListener('pointerdown',e=>{s={y:e.clientY,h:p.offsetHeight,t:Date.now(),m:0};g.setPointerCapture(e.pointerId);p.style.transition='none'});
  g.addEventListener('pointermove',e=>{if(!s)return;s.m=Math.max(s.m,Math.abs(e.clientY-s.y));p.style.height=Math.max(70,Math.min(H()-20,s.h+s.y-e.clientY))+'px'});
  const end=()=>{if(!s)return;const h=p.offsetHeight/H(),up=p.offsetHeight>s.h;p.style.transition='';p.style.height='';M2.sh=s.m<6?{low:'mid',mid:'full',full:'low'}[M2.sh]:Date.now()-s.t<260?up?{low:'mid',mid:'full',full:'full'}[M2.sh]:{full:'mid',mid:'low',low:'low'}[M2.sh]:h>.68?'full':h>.25?'mid':'low';document.documentElement.dataset.sh=M2.sh;s=null};g.addEventListener('pointerup',end);g.addEventListener('pointercancel',end);
  g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();M2.sh={low:'mid',mid:'full',full:'low'}[M2.sh];document.documentElement.dataset.sh=M2.sh}});
  $('atm').addEventListener('change',e=>{if(e.target.id==='at-r'&&ATM.setReg(e.target.value==='us'?'':e.target.value)){ATM.v=ATM.home();ATM.full()}});
  $('atb').addEventListener('input',e=>{if(e.target.id==='at-q'){M2.q=e.target.value;clearTimeout(atDrag.t);atDrag.t=setTimeout(atPanel,90)}});
}
function atClick(b,D){
  if(D.am){atPick(D.am);return true}if(D.atk){if(view!=='atlas'){M2.sel=D.atk;go('atlas');setTimeout(()=>atPick(D.atk),80)}else atPick(D.atk);return true}
  if(D.atback){M2.sel='';ATM.on='';ATM.full();atPanel();return true}if(D.atab){M2.tab=D.atab;M2.q='';M2.near=null;if(M2.kd){M2.kd='';M2.items=atItems();ATM.mount($('atm'),M2.items)}if(M2.trip>=0)atTrip(-1);atPanel();atSheet('mid');$('atb').scrollTop=0;return true}if(D.atkd!==undefined){const w=M2.kd;M2.kd=D.atkd;M2.near=null;if(w!==M2.kd){M2.items=atItems();ATM.mount($('atm'),M2.items)}atPanel();return true}if(D.atall){M2.near=null;atPanel();ATM.fly(ATM.home());return true}if(D.unh!==undefined){const s=sightList(true)[+D.unh];if(s)sgEdit(s);return true}if(D.atf){M2.pf=D.atf;atPanel();return true}
  if(D.lay){M2.lay.has(D.lay)?M2.lay.delete(D.lay):M2.lay.add(D.lay);gset('tv2lay',[...M2.lay].join(' ')||' ');atView();return true}
  if(D.ppk){const [k,id]=D.ppk.split('|'),L=allPics().filter(x=>x.e.parks.includes(k));picShow(L,Math.max(0,L.findIndex(x=>x.p.id===id)));return true}
  if(D.pat){const g=M2.items.find(x=>x.key===M2.sel),L=g?.ps||[];picShow(L,Math.max(0,L.findIndex(x=>x.p.id===D.pat)));return true}return false;
}
