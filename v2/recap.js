// Save a day in about thirty seconds. The stops come from your plan, your photos and where your phone was. You untick what's wrong, add a line, and go to bed.
let RCP=null;
function rcOpen(id,date){
  const t=tripOf(id);if(!t)return;if(HUB.past[id]===undefined&&t.plan&&isH(t.plan))settle(id);
  const A=[];for(let d=t.a;d<=Math.min(t.b,tday())&&A.length<200;d++)A.push(iso(d));if(!A.includes(date))date=A.find(d=>!filled(tripDay(id,d)))||A.at(-1);if(!date)return;RCP={id,A,date,R:[],bed:null,txt:'',ans:'',n:(RCP?.n||0)+1};if(!$('rcd').open)$('rcd').showModal();rcLoad();
}
const rcPics=()=>allPics().filter(x=>x.e.date===RCP.date&&(!x.e.trip||x.e.trip===RCP.id||ofTrip(x.e,RCP.id)));
async function rcLoad(){
  const me=RCP,{id,date}=RCP,t=tripOf(id),e=tripDay(id,date),D=live1(t)?planDays(t.plan).find(D=>iso(D.d)===date):null,R=[],far=(p,q)=>q.lat==null||p.lat==null?flat(p.n)!==flat(q.n):crow(p,q)>.2&&flat(p.n)!==flat(q.n),tr=trDay(date),y=tripDay(id,isoAdd(date,-1));
  for(const p of e?.places||[])if(!isBed(e,p))R.push({...p,had:1,on:1});for(const k of e?.parks||[])R.unshift({n:PARKS[k].n,park:k,had:1,on:1,c:'poi',lat:PARKS[k].lat,lon:PARKS[k].lon});
  const pk1=D?.kind==='stop'&&PARKS[D.r.s.id]?D.r.s.id:'';if(pk1&&!R.some(r=>r.park===pk1))R.unshift({n:PARKS[pk1].n,park:pk1,on:1,c:'poi',lat:PARKS[pk1].lat,lon:PARKS[pk1].lon,why:'Your plan'});
  for(const k of new Set(rcPics().flatMap(x=>x.e.parks)))if(!R.some(r=>r.park===k))R.unshift({n:PARKS[k].n,park:k,on:1,c:'poi',lat:PARKS[k].lat,lon:PARKS[k].lon,why:'Your photos'});
  if(D)for(const x of dayItems(D))if(!bed(x)&&R.every(r=>far(r,x)))R.push({n:x.n,c:x.c,lat:x.lat??null,lon:x.lon??null,mi:x.mi,on:1,why:'Your plan'});
  // A plan that's been lived keeps what was planned for each day here
  const W0=!e&&HUB.past[id]?.was?.[date]||[];for(const x of W0)if(x.k){if(!R.some(r=>r.park===x.k))R.unshift({n:PARKS[x.k].n,park:x.k,on:1,c:'poi',lat:PARKS[x.k].lat,lon:PARKS[x.k].lon,why:'Your plan'})}else if(!x.bed&&R.every(r=>far(r,x)))R.push({n:x.n,c:x.c,lat:x.lat??null,lon:x.lon??null,on:1,why:'Your plan'});
  const wb=W0.find(x=>x.bed),B=D?inCur(id,()=>bedOf(D,t.plan)):wb||null;RCP.bed=e?.bed||(B&&!B.home?{n:B.n,c:bedKind(B),lat:B.lat??null,lon:B.lon??null}:null);RCP.bedOn=!!RCP.bed;RCP.R=R;RCP.txt=duoMine('say',date)?.text||'';RCP.q=askFor(date);RCP.again=!RCP.bed&&y?.bed||null;
  const more=[...tr.S.filter(s=>R.every(r=>r.lat==null||crow(r,s)>.2)),...(tr.bed&&!RCP.bed?[tr.bed]:[])].slice(0,14);RCP.wait=more.length;rcDraw();
  for(const s of more){let w;try{w=await trName(s,id,date)}catch{w={n:'',c:'poi'}}if(RCP!==me)return;RCP.wait--;if(w.park&&!RCP.R.some(r=>r.park===w.park)){RCP.R.unshift({n:PARKS[w.park].n,park:w.park,on:1,c:'poi',lat:PARKS[w.park].lat,lon:PARKS[w.park].lon,why:s.ph?'Your photos':'Your phone'})}
    if(s.bed&&w.n){RCP.bed={n:w.n,c:/camp/.test(w.c)?'camp':'hotel',lat:s.lat,lon:s.lon};RCP.bedOn=true}else if(w.n&&RCP.R.every(r=>flat(r.n)!==flat(w.n)))RCP.R.push({n:w.n,c:KIND[w.c]?w.c:'poi',lat:s.lat,lon:s.lon,on:w.sure?1:0,why:s.ph?'Your photos':s.a!==null?trTime(s.a):'Your phone'});rcDraw()}
  rcDraw();
}
function rcDraw(){
  if(!RCP)return;const {A,date,R}=RCP,t=tripOf(RCP.id),i=A.indexOf(date),ps=rcPics(),el=$('rc-b'),keep=x=>{const y=$(x);if(y)RCP[x==='rc-t'?'txt':'ans']=y.value};if(el.dataset.d===RCP.id+date){keep('rc-t');keep('rc-a')}el.dataset.d=RCP.id+date;const ref='day-'+date,A1=duoL('ask',ref),me=A1.find(mineD),th=A1.filter(x=>!mineD(x)),nx=A.slice(i+1).find(d=>!filled(tripDay(RCP.id,d)));
  $('rc-h').textContent=date===today()?'Here\'s your day':`Day ${toD(date)-t.a+1}`;$('rc-s').textContent=`${longDate(toD(date))}, ${t.name}`;
  still(el,`${ps.length?`<div class="rcp">${ps.slice(0,12).map(x=>`<img data-img="thumbs/${x.p.id}" alt="">`).join('')}</div>`:''}<p class="row"><button class="b" type="button" data-rcx="pics">${ps.length?'Add more photos':'Add photos'}</button>${A.length>1?`<button class="lk" type="button" data-rcx="prev"${i?'':' disabled'}>Day before</button><button class="lk" type="button" data-rcx="next"${i<A.length-1?'':' disabled'}>Day after</button>`:''}</p>
  <h3>Where you went</h3>${R.length||RCP.wait?`<ul class="rcl">${R.map((r,j)=>`<li><label><input type="checkbox" data-rci="${j}"${r.on?' checked':''}${r.had?' disabled':''}>${r.park?ART(r.park):pkBadge({n:r.n,c:r.c,park:''})}<span><b>${E(r.n)}</b><small>${r.had?'Already saved':E([r.park?'National park':KIND[r.c][1],r.why].filter(Boolean).join(' · '))}</small></span></label></li>`).join('')}${RCP.wait>0?'<li class="m">Checking your photos and location</li>':''}</ul>`:'<p class="m">Nothing to go on for this day, so add what you remember.</p>'}
  <p class="row"><button class="b" type="button" data-rcx="add">Add a stop</button></p>${RCP.bed?`<label class="rcn"><input type="checkbox" id="rc-n"${RCP.bedOn?' checked':''}>${moon}<span>Slept at <b>${E(RCP.bed.n)}</b></span></label>`:`<p class="row"><button class="lk" type="button" data-rcx="bed">Where did you sleep?</button>${RCP.again?`<button class="lk" type="button" data-rcx="same">${E(RCP.again.n)} again</button>`:''}</p>`}
  <div class="rcb">${nameBox()}<h3>In your words</h3><textarea id="rc-t" rows="3" maxlength="4000" placeholder="One line is plenty" aria-label="Your words for this day">${E(RCP.txt)}</textarea><label class="rcq">${E(me?.q||th[0]?.q||RCP.q)}<textarea id="rc-a" rows="2" maxlength="2000" placeholder="Skip it if nothing comes to mind">${E(RCP.ans||me?.text||'')}</textarea></label>${th.length&&!me?`<p class="m seal">${E(others(th))} answered. Yours opens it.</p>`:''}</div>`);
  $('rc-go').textContent=nx&&date!==today()?'Save, next day':'Save the day';$('rc-go').dataset.nx=nx||'';$('rc-skip').hidden=!nx||date===today();hydrate();
}
async function rcSave(){
  const {id,date,R}=RCP,nx=$('rc-go').dataset.nx,same1=date===today(),txt=$('rc-t').value.trim(),ans=$('rc-a').value.trim();takeName($('rc-t'));const e=tripDay(id,date),on=R.filter(r=>r.on&&!r.had),parks=[...new Set([...(e?.parks||[]),...on.map(r=>r.park||parkAt(r)).filter(Boolean)])],add=on.filter(r=>!r.park).map(r=>({n:r.n,c:KIND[r.c]?r.c:'poi',lat:r.lat??null,lon:r.lon??null})),b=RCP.bed&&$('rc-n')?.checked?RCP.bed:e?.bed||null;
  const v={...(e||{id:'e'+uid()+uid(),date,title:'',text:'',place:'',lat:null,lon:null,trip:id,by:meIs(),photos:[]}),parks,places:withBed([...(e?.places||[]).filter(p=>!add.some(q=>q.n===p.n)),...add],b),...(b?{bed:{...b,c:bedKind(b)}}:{})};
  if(filled(v))await hubSet('log',v.id,v);
  for(const r of on)if(r.c==='hike'&&r.mi&&!dayTreks(date).some(h=>flat(h.n)===flat(r.n))){const h='h'+uid()+uid();await hubSet('hikes',h,{id:h,n:r.n,park:parks[0]||'',date,trip:id,mi:r.mi,rate:0,url:'',note:'',by:meIs()})}
  if(txt!==(duoMine('say',date)?.text||''))sayKeep(date,id,txt,{quiet:1});if(ans)await duoPut('ask','day-'+date,{text:ans,q:duoL('ask','day-'+date)[0]?.q||RCP.q,trip:id,date});
  if(nx&&!same1){RCP.n++;rcOpen(id,nx);$('rcd').scrollTop=0;toast(`${md(toD(date))} is saved.`);return}RCP=null;$('rcd').close();toast(same1?'Today is saved. Sleep well.':'Saved.');render();
}
function rcAct(x){
  const {id,date,A}=RCP,i=A.indexOf(date),near=()=>RCP.R.filter(r=>r.lat!=null).at(-1)||PARKS[tripOf(id).parks[0]]||PTS.home,day=RCP.R.filter(r=>r.lat!=null);if(x==='prev'||x==='next'){const d=A[i+(x==='next'?1:-1)];if(d){rcOpen(id,d);$('rcd').scrollTop=0}return}
  if(x==='pics'){openPics();$('g-trip').value=id;$('g-file').click();return}if(x==='same'){RCP.bed=RCP.again;RCP.bedOn=true;rcDraw();return}
  const me=RCP;pickNew('',{near:near(),day,...(x==='bed'?{title:'Where you slept',kind:'hotel'}:{}),put:o=>{if(RCP!==me)return;if(x==='bed'){RCP.bed={n:o.n,c:bedKind(o),lat:o.lat??null,lon:o.lon??null};RCP.bedOn=true}else RCP.R.push({n:o.n,c:KIND[o.c]?o.c:'poi',lat:o.lat??null,lon:o.lon??null,on:1,why:'Added by you'});rcDraw()}});
}
const RCACT={'rc-x':()=>{RCP=null;$('rcd').close();render()},'rc-go':()=>rcSave(),'rc-skip':()=>{const n=$('rc-go').dataset.nx;if(n){rcOpen(RCP.id,n);$('rcd').scrollTop=0}}};
function rcClick(D){if(D.rc){const i=D.rc.lastIndexOf('|');rcOpen(D.rc.slice(0,i),D.rc.slice(i+1));return true}if(D.rcx&&RCP){rcAct(D.rcx);return true}return false}
document.addEventListener('change',e=>{const i=e.target.dataset?.rci;if(i!==undefined&&RCP)RCP.R[+i].on=e.target.checked?1:0;if(e.target.id==='rc-n'&&RCP)RCP.bedOn=e.target.checked});

/* ---------- start from the photos you already have ---------- */
// Reads only the date and place stored in each picture, here on this device, and sorts them into the trips they came from.
let BG=null;
const bgCard=()=>`<section class="bgc"><div><h3>Your trips are already in your photos</h3><p>Choose a batch of old ones. Their dates and places become trips, parks and a map in about a minute.</p><p class="row">${HOSTED?'':'<button class="b go" type="button" data-bg="1">Start from photos</button>'}<button class="b" type="button" data-wizgo="1">Plan a new trip</button><button class="lk" type="button" data-pastnew="1">Add a past trip by hand</button></p></div></section>`;
function bgOpen(){BG={L:[],T:null,n:0,tot:0,run:(BG?.run||0)+1};bgDraw();$('bgd').showModal()}
const AWAY=70;   // miles from home before a photo counts as a trip
async function bgFiles(F){
  const me=BG,files=[...F].filter(f=>/^image\//.test(f.type)||/\.(heic|heif|jpe?g)$/i.test(f.name)).slice(0,3000);if(!files.length)return;me.tot=files.length;me.n=0;me.T=null;me.L=[];bgDraw();
  await pool(files,6,async f=>{const x=await exif(f).catch(()=>({}));if(BG!==me)return;me.n++;if(x.date&&x.lat!==undefined&&x.date<=today())me.L.push({f,date:x.date,lat:x.lat,lon:x.lon,park:unitAt(x.lat,x.lon)?.park||''});else me.no=(me.no||0)+1;if(me.n%7===0||me.n===me.tot)bgBar()});if(BG!==me)return;me.T=bgSort(me.L);bgDraw();
  for(const t of me.T)if(!t.parks.length&&!t.join){const q=t.L[Math.floor(t.L.length/2)];try{const w=await whereIs(q.lat,q.lon);if(BG===me&&(w.near||w.place)&&!t.typed){t.name=str((w.near||w.place.n).replace(/^Near /,'').replace(/, [A-Z]{2}$/,''),50);bgDraw()}}catch{}}
}
function bgSort(L){
  const A=L.filter(x=>x.park||crow(x,PTS.home)>AWAY).sort((a,b)=>a.date.localeCompare(b.date)),T=[];for(const x of A){const t=T.at(-1);if(t&&toD(x.date)-toD(t.b)<=3){t.L.push(x);t.b=x.date}else T.push({a:x.date,b:x.date,L:[x]})}
  return T.filter(t=>t.L.length>1||t.L[0].park).map(t=>{const c={};t.L.forEach(x=>x.park&&(c[x.park]=(c[x.park]||0)+1));const parks=Object.entries(c).sort((a,b)=>b[1]-a[1]).map(x=>x[0]),j=Object.values(HUB.past).find(p=>p.start<=t.b&&t.a<=p.end)||null;return {...t,parks,days:new Set(t.L.map(x=>x.date)).size,join:j?.id||'',name:j?.name||(parks.length?listAnd(parks.slice(0,2).map(k=>PARKS[k].n))+(parks.length>2?' and more':''):`A trip in ${F(toD(t.a),{month:'long'})}`),on:true}}).sort((a,b)=>b.a.localeCompare(a.a));
}
const bgBar=()=>{const b=$('bg-bar');if(b){b.firstChild.style.width=BG.n/Math.max(1,BG.tot)*100+'%';$('bg-n').textContent=`${N(BG.n)} of ${N(BG.tot)} photos read`}};
const bgUrl=x=>x.u??=URL.createObjectURL(x.f);
function bgDraw(){
  const el=$('bg-b'),T=BG.T;if(!BG.tot){el.innerHTML=`<h2>Start from your photos</h2><p>Choose as many as you like, even a few hundred. Nothing is uploaded until you say so, and only the trips you keep are saved.</p><ol class="bgs"><li>Pick photos from trips you remember.</li><li>Their dates and places sort them into trips.</li><li>Keep the ones you want.</li></ol><p class="m">On an iPhone, press <b>Options</b> at the top of the photo picker and leave <b>Location</b> on.</p><p class="row"><button class="b go" type="button" id="bg-pick">Choose photos</button></p>`;return}
  if(!T){el.innerHTML=`<h2>Finding your trips</h2><div class="bgb" id="bg-bar"><i></i></div><p class="m" id="bg-n" role="status"></p>`;bgBar();return}
  const on=T.filter(t=>t.on),P1=[...new Set(on.flatMap(t=>t.parks))],nw=P1.filter(k=>!isSeen(k)).length;
  el.innerHTML=T.length?`<h2>${pl(T.length,'trip')}, ${pl(new Set(T.flatMap(t=>t.parks)).size,'national park')}</h2><p>${nw?`${pl(nw,'park')} ${nw===1?'isn\'t':'aren\'t'} on your map yet. `:''}Untick anything that isn't a trip, and fix the names.</p><ul class="bgl">${T.map((t,i)=>`<li class="${t.on?'':'off'}"><label><input type="checkbox" data-bgi="${i}"${t.on?' checked':''} aria-label="Keep ${E(t.name)}"></label><div class="bgp">${t.L.filter((_,j,a)=>j%Math.max(1,Math.floor(a.length/4))===0).slice(0,4).map(x=>`<img src="${bgUrl(x)}" alt="">`).join('')}</div><div><input class="ie" data-bgn="${i}" maxlength="60" value="${E(t.name)}" aria-label="Name of this trip"${t.join?' disabled':''}><small>${dates(toD(t.a),toD(t.b))}. ${pl(t.L.length,'photo')}${t.join?'. Joins a trip you already have':''}</small><span class="fcp">${t.parks.slice(0,8).map(k=>ART(k)).join('')}</span></div></li>`).join('')}</ul>
  <label class="bgk">Keep<select id="bg-m"><option value="8">the best spread, up to 8 photos a day</option><option value="20">up to 20 a day</option><option value="9999">every photo</option></select></label>${BG.no?`<p class="m">${pl(BG.no,'photo')} had no date or place, so ${BG.no===1?'it was':'they were'} left out.</p>`:''}<p class="row"><button class="b go" type="button" id="bg-go"${on.length?'':' disabled'}>Add ${pl(on.length,'trip')}</button><button class="b" type="button" id="bg-pick">Choose different photos</button></p>`:`<h2>No trips in those</h2><p>${BG.no?`${pl(BG.no,'photo')} had no place stored. Pick from your own library with Location left on.`:'They were all taken close to home.'}</p><p class="row"><button class="b go" type="button" id="bg-pick">Choose different photos</button></p>`;
}
async function bgGo(){
  const me=BG,T=me.T.filter(t=>t.on),max=+$('bg-m').value||8,out=[],ups=[];
  for(const t of T){const id=t.join||'t'+uid()+uid(),by=new Map(),j=HUB.past[t.join];for(const x of t.L)by.has(x.date)?by.get(x.date).push(x):by.set(x.date,[x]);
    out.push(['past',id,j?{...j,start:t.a<j.start?t.a:j.start,end:t.b>j.end?t.b:j.end,parks:[...new Set([...j.parks,...t.parks])]}:{id,name:str(t.name,60)||'Past trip',start:t.a,end:t.b,parks:t.parks,url:'',note:''}]);
    for(const [d,L] of by){const e=tripDay(id,d),pk1=[...new Set(L.map(x=>x.park).filter(Boolean))],pl1=uniq(L.filter(x=>!x.park).map(x=>{const u=unitAt(x.lat,x.lon);return u&&!PARKS[u.c]&&AREA[u.c]?{n:AREA[u.c].n.replace(/\s+/g,' ').trim(),c:'hist',lat:+x.lat.toFixed(5),lon:+x.lon.toFixed(5)}:null}).filter(Boolean));if(!e&&(pk1.length||pl1.length)){const q='e'+uid()+uid();out.push(['log',q,{id:q,date:d,title:'',text:'',parks:pk1,place:'',places:pl1,lat:null,lon:null,trip:id,by:meIs(),photos:[]}])}
      const s=Math.max(1,L.length/max);for(let i=0;i<L.length&&i<max;i++)ups.push({...L[Math.min(L.length-1,Math.floor(i*s))],trip:id})}}
  await hubMany(out);$('bgd').close();const first1=out.find(o=>o[0]==='past')?.[1];if(T.length===1&&first1)openTrip(first1);else go('plans');toast(`${pl(T.length,'trip')} added. ${pl(ups.length,'photo')} on the way.`);
  const f={by:meIs()};let n=0,bad=0;prepNow={n:ups.length,i:0};pendUI();const kept=[];
  await pool(ups,2,async x=>{try{const id=await stash(x.f);kept.push({k:'g'+uid()+uid(),id,date:x.date,park:x.park,lat:+x.lat.toFixed(5),lon:+x.lon.toFixed(5),trip:x.trip,cap:''})}catch{bad++}n++;prepNow={n:ups.length,i:n};pendUI();if(kept.length>=8)await putPics(kept.splice(0),f)});await putPics(kept,f);prepNow=null;pendUI();fillPlaces();for(const t of me.T)for(const x of t.L)if(x.u)URL.revokeObjectURL(x.u);toast(`${pl(n-bad,'photo')} added.${bad?` ${bad} couldn't be read.`:''}`);
}
const BGACT={'bg-x':()=>{BG=null;$('bgd').close()},'bg-pick':()=>$('bg-f').click(),'bg-go':()=>bgGo()};
function bgInit(){$('bg-f').addEventListener('change',e=>{const f=[...e.target.files];e.target.value='';if(BG)bgFiles(f)});$('bgd').addEventListener('change',e=>{const D=e.target.dataset;if(!BG?.T)return;if(D.bgi!==undefined){BG.T[+D.bgi].on=e.target.checked;bgDraw()}else if(D.bgn!==undefined){BG.T[+D.bgn].name=e.target.value.trim()||BG.T[+D.bgn].name;BG.T[+D.bgn].typed=1}})}
