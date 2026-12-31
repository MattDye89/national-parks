// A park's details, in a window that opens over whatever page you're on. Closing it leaves you where you were.
// The hand-written facts always show. With a signal, the Park Service adds hours, campgrounds and things to do, and those are kept on this device.
const PKL={},pkBusy=new Set(),pkFlat=s=>flat(s).replace(/visitorcenter|visitorcentre|campgrounds?|camp$/g,'');
const like=(a,b)=>{a=pkFlat(a);b=pkFlat(b);return !!a&&!!b&&(a===b||a.length>4&&b.length>4&&(a.includes(b)||b.includes(a)))};
const pkGet=async k=>PKL[k]??=await idb.get('img','pk/'+k).catch(()=>null)||undefined;
const plainHtml=s=>String(s||'').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
async function parkLive(k,force){
  await pkGet(k);const had=PKL[k];if(HOSTED||!navigator.onLine||pkBusy.has(k)||!force&&had&&Date.now()-had.t<3*864e5&&!!had.nps===!!SET.nps)return false;pkBusy.add(k);
  // Sequoia and Kings Canyon share one listing, so each place goes to the park it sits in
  const mine=x=>{if(code(k)!=='seki'||x.lat===null)return true;const u=unitAt(x.lat,x.lon)?.park;return u?u===k:crow(x,PARKS[k])<=crow(x,PARKS[k==='sequ'?'kica':'sequ'])},pt=x=>({lat:coord(x.latitude,90)||null,lon:coord(x.longitude,180)||null}),v={t:Date.now(),nps:!!SET.nps,vc:had?.vc||[],camp:had?.camp||[],info:had?.info||null,finds:had?.finds||[]};let ok=0;
  const jobs=[parkFinds(k).then(L=>{if(L.length){v.finds=L.map(({n,c,lat,lon,d,u,w,src,hr,rs,sleep})=>({n,c,lat,lon,d,u:u||w||'',src,hr,rs,sleep}));ok++}})];
  if(SET.nps){const q='parkCode='+code(k);
    jobs.push(npsGet(`visitorcenters?${q}&limit=30`).then(j=>{v.vc=(j.data||[]).map(x=>({n:str(x.name,90),d:short(plainHtml(x.description),180),...pt(x),u:web(x.url),hrs:opHours(x.operatingHours)})).filter(mine);ok++}),
      npsGet(`campgrounds?${q}&limit=50`).then(j=>{v.camp=(j.data||[]).map(x=>({n:str(x.name,90),...pt(x),sites:+x.campsites?.totalSites||0,hook:+x.campsites?.electricalHookups||0,cost:+x.fees?.[0]?.cost||0,rv:+x.accessibility?.rvMaxLength||0,res:+x.numberOfSitesReservable||0,book:web(x.reservationUrl),u:web(x.url)})).filter(mine);ok++}),
      npsGet(`parks?${q}&limit=3`).then(j=>{const x=j.data?.[0];if(x){v.info={wx:short(plainHtml(x.weatherInfo),320),dir:short(plainHtml(x.directionsInfo),320),tel:str(x.contacts?.phoneNumbers?.find(p=>/voice/i.test(p.type))?.phoneNumber,30)};ok++}}))}
  await Promise.all(jobs.map(j=>j.catch(()=>{})));pkBusy.delete(k);if(!ok)return false;PKL[k]=v;idb.put('img','pk/'+k,v).catch(()=>{});return true;
}

/* ---------- what's in the window ---------- */
const telNice=t=>{const d=t.replace(/\D/g,'').slice(-10);return d.length===10?`(${d.slice(0,3)}) ${d.slice(3,6)}-${d.slice(6)}`:t};
const pkMap=x=>x.lat!=null?`https://www.google.com/maps/search/?api=1&query=${x.lat},${x.lon}`:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(x.n);
const moreOf=(L,n,key,row,cls='pkl')=>`<ul class="${cls}">${L.slice(0,n).map(row).join('')}</ul>${L.length>n?`<details data-d="${key}"><summary>${L.length-n} more</summary><ul class="${cls}">${L.slice(n).map(row).join('')}</ul></details>`:''}`;
// Everything worth seeing: the short list first, then what the Park Service and travel guides add
function parkSee(k){
  const F=(PKL[k]?.finds||[]).filter(x=>!x.sleep),used=new Set(),hi=INFO[k].hi.split(', ').map(x=>x[0].toUpperCase()+x.slice(1).replace(/^the /,'The ')),names=[...PINFO[k].see];for(const h of hi)if(!names.some(n=>like(n,h))&&!HIKES[k].some(x=>like(x.n,h))&&h.split(' ').length<6&&!NOTPLACE.test(h))names.push(h);
  const see=names.map(n=>{const f=F.find(x=>!used.has(x)&&like(x.n,n));if(f)used.add(f);return {n,d:f?.d||'',lat:f?.lat??null,lon:f?.lon??null,u:f?.u||''}}),rest=F.filter(x=>!used.has(x)&&x.c!=='hike'&&x.c!=='tour');
  return {see:[...see,...rest.filter(x=>!/^(hik|walk|bik|fish|camp|rid|paddl|kayak|snorkel|watch|driv|explor|visit|discover|attend|tak|see|find|enjoy|experience|go |learn|listen|photograph|stargaz|bird|swim|climb|ski)/i.test(x.n))],todo:rest.filter(x=>/^(hik|walk|bik|fish|camp|rid|paddl|kayak|snorkel|watch|driv|explor|visit|discover|attend|tak|see|find|enjoy|experience|go |learn|listen|photograph|stargaz|bird|swim|climb|ski)/i.test(x.n)),tour:F.filter(x=>x.c==='tour'),hike:F.filter(x=>x.c==='hike'&&!HIKES[k].some(h=>like(h.n,x.n)))};
}
const pkStays=k=>{const C=PKL[k]?.camp||[],used=new Set(),L=PINFO[k].stay.map(s=>{const c=/camp|RV/i.test(s.n)&&C.find(x=>!used.has(x)&&like(x.n,s.n));if(c)used.add(c);return {...s,c,lodge:!/camp(ground|site|ing)|RV|\bsites\b/i.test(s.n)||/lodge|inn|cabins|hotel/i.test(s.n)&&!/campground/i.test(s.n)}});return [...L.filter(x=>x.lodge),...L.filter(x=>!x.lodge),...C.filter(x=>!used.has(x)).map(c=>({n:c.n,d:'',c}))]};
const campTxt=c=>[c.sites?c.sites+' sites':'',c.cost?`$${N(c.cost)} a night`:'',c.rv?`RVs to ${c.rv} feet`:'',c.hook?'hookups':'',c.sites?c.res?'can be reserved':'first come, first served':''].filter(Boolean).join(', ');
const pkVcs=k=>{const V=PKL[k]?.vc||[],used=new Set(),L=PINFO[k].vc.map(s=>{const c=V.find(x=>!used.has(x)&&like(x.n,s.n.split(',')[0]));if(c)used.add(c);return {...s,...(c||{}),n:s.n,note:s.d,d:c?.d||''}});return [...L,...V.filter(x=>!used.has(x))]};
const vcHours=v=>{const f=v.hrs?.length&&hoursOn({hrs:v.hrs.slice(0,1)},tday())[0];return f?`Today: ${f[1]}`:''};
function parkFacts(k,cm){
  const I=INFO[k],f=FC.by[code(k)],car=f?.fees.find(x=>/vehicle/i.test(x[0]))||f?.fees[0],need=I.p.filter(p=>p.need),L=[['Best time',goodMonths(PARKS[k].s)],['How long',recSay(k)?recSay(k):''],['Entrance',I.fee==='free'?'Free':car&&+car[1]>0?`$${N(+car[1])}, or the annual pass`:I.fee==='pass'?'Annual pass covers it':I.fee],['Tickets',need.length?need.map(p=>p.n).join(', '):'None needed'],['Base towns',PINFO[k].base],['Phone',PKL[k]?.info?.tel?`<a href="tel:${E(PKL[k].info.tel.replace(/[^\d+]/g,''))}">${E(telNice(PKL[k].info.tel))}</a>`:'',1]];
  return `<dl class="pkq">${L.filter(x=>x[1]).map(([a,b,raw])=>`<div><dt>${a}</dt><dd>${raw?b:E(b)}</dd></div>`).join('')}</dl>`;
}
function parkHtml(k){
  const p=PARKS[k],I=INFO[k],V=PKL[k],pn=plan(),on=pn.trips.flatMap(t=>calc(t).rows).find(r=>r.s.id===k),cm=committed(k),sn=isSeen(k),S=parkSee(k),mine=sightList().filter(s=>s.park===k),did=n=>mine.find(s=>like(s.n,n)),r=cm?.r;
  const src=x=>x.u?` <a href="${E(x.u)}" target="_blank" rel="noopener noreferrer">More</a>`:'',see=x=>{const d=did(x.n);return `<li><div><b>${d?'<i class="pkd1" title="You\'ve been here">✓</i> ':''}${E(x.n)}</b>${x.d?`<span>${E(x.d)}${src(x)}</span>`:''}</div>${d?`<button class="lk" data-sgopen="${E(d.key)}">Your notes</button>`:`<button class="lk" data-been="${E(k+'|'+x.n)}">Been there</button>`}</li>`};
  const todo=[...PINFO[k].todo.map(n=>({n})),...S.tour,...S.todo],stay=x=>`<li><div><b>${E(x.n)}</b>${x.c&&campTxt(x.c)?`<span>${E(campTxt(x.c))}</span>`:''}${x.d?`<span>${E(x.d)}</span>`:''}</div><span class="pka">${x.c?.book?`<a href="${E(x.c.book)}" target="_blank" rel="noopener">Reserve</a>`:/^(Backcountry|Private|Homestays|\d+ camp|Tent and)/.test(x.n)?'':`<a href="${E(x.c?.lat!=null?pkMap(x.c):pkMap({n:x.n+' '+p.n+' National Park'}))}" target="_blank" rel="noopener">Look up</a>`}</span></li>`;
  const vc=x=>`<li><div><b>${E(x.n)}</b>${vcHours(x)?`<span>${E(vcHours(x))}</span>`:''}${x.note?`<span>${E(x.note)}</span>`:x.d?`<span>${E(x.d)}</span>`:''}</div><span class="pka"><a href="${E(pkMap(x.lat!=null?x:{n:x.n+' '+p.n+' National Park'}))}" target="_blank" rel="noopener">Map</a></span></li>`;
  const you=new Set();if(r)for(let d=r.a;d<=r.b;d++)you.add(mon(d));const strip=(lab,s,c,names)=>`<span>${lab}</span>${[...s].map((v,i)=>`<i class="${c}${v}${you.has(i)?' you':''}" title="${names[v]}">${M[i]}</i>`).join('')}`,pm=r?permits(r):I.p.map(p=>({p,ok:true,b:{}}));
  const box=(t,h,x='')=>`<section class="pkx${x}"><h3>${t}</h3>${h}</section>`,tz=code(k)==='seki'?'':'';
  return `<header>${ART(k,'hero')}<div><p class="m">${E(p.st)}${cm?`. On ${E(cm.p.name)}, ${span(cm.r.a,cm.r.b)}`:on?`. On ${E(pn.name)}`:''}</p><p>${E(PINFO[k].a)}</p><div class="row"><button class="b go" data-newpark="${k}">Write an entry</button>${on?`<button class="b" data-sel="${on.s.k}">Show on route</button>`:`<button class="b" data-ptog="${k}">Add to ${E(pn.name)}</button>`}<label class="vis"><input type="checkbox" id="seen-${k}" data-seen="${k}"${sn?' checked':''}${EV.has(k)?' disabled':''}>Visited${EV.has(k)?', from your Trip Log':''}</label></div></div></header>
  ${parkFacts(k,cm)}
  <div class="pktop">${parkGal(k)}<div class="pkmw"><div id="pkmap"></div><div class="row pkmb"><button class="b sm" data-kfull="${k}">Full screen</button>${parkPack(k)}<a class="lk" href="https://www.nps.gov/${code(k)}/planyourvisit/maps.htm" target="_blank" rel="noopener">Official maps</a></div></div></div>
  <div class="pkc">
  ${box('What to see',moreOf(S.see,11,'see',see))}
  ${box('Things to do',moreOf(todo,9,'todo',x=>`<li><div><b>${E(x.n)}</b>${x.d||x.hr||x.rs?`<span>${E([x.d,x.hr?`About ${dtxt(x.hr)}.`:'',x.rs?'Needs a reservation.':''].filter(Boolean).join(' '))}${src(x)}</span>`:''}</div></li>`))}
  ${parkHikes(k,S.hike)}
  ${box('Where to stay in the park',moreOf(pkStays(k),9,'stay',stay)+`${PINFO[k].stay.length?'':'<p>Nothing inside the park.</p>'}<p class="m">Nearby: ${E(PINFO[k].base)}. <a href="https://www.google.com/travel/search?q=${encodeURIComponent('hotels near '+p.n+' National Park')}" target="_blank" rel="noopener">Compare hotels</a></p>`)}
  ${box('Visitor centers',moreOf(pkVcs(k),6,'vc',vc))}
  ${parkAlertBox(k)}
  ${box('When to go',`<div class="mos">${strip('Season',p.s,'s',['Closed or severe','Poor','Good','Best'])}${strip('Crowds',I.c,'c',['Closed','Quiet','Steady','Busy'])}</div><p class="key"><span><i class="s3"></i>Best</span><span><i class="s2"></i>Good</span><span><i class="s1"></i>Poor</span><span><i class="s0"></i>Closed or severe</span><span><i class="c1"></i>Quiet</span><span><i class="c2"></i>Steady</span><span><i class="c3"></i>Busy</span>${r?'<span>Outlined months are yours</span>':''}</p>${V?.info?.wx?`<p class="pks">${E(V.info.wx)}</p>`:''}`)}
  ${I.cl.length?box('Closures and limits',`<ul>${I.cl.map(x=>`<li>${E(x)}</li>`).join('')}</ul>`):''}
  ${box('Passes and permits',`<div class="pm"><b>Entrance</b><p>${I.fee==='pass'?`The annual pass covers the entrance fee. <a href="${PASS}" target="_blank" rel="noopener">Buy the pass</a>`:I.fee==='free'?'No entrance fee.':E(I.fee)}</p></div>${pm.map(x=>`<div class="pm"><b>${E(x.p.n)}</b> <span class="tg ${r&&!x.ok?'':x.p.need?'w':''}">${r&&!x.ok?'Not needed on your dates':x.p.need?'Needed':'For this activity'}</span><p>${E(x.p.cost)}. ${E(x.p.how)}</p><p><a class="buy" href="${x.p.url}" target="_blank" rel="noopener">${E(x.p.go)}</a></p>${r&&x.ok?`<label class="ck"><input type="checkbox" id="bp-${x.k}" data-b="${x.k}"${x.b.done?' checked':''}>${x.b.done?'Booked':'Mark as booked'}<span class="m">${x.b.done?'':x.o.txt}</span></label>`:''}</div>`).join('')||'<p>No permits or timed tickets needed for a normal visit.</p>'}`)}
  ${V?.info?.dir?box('Getting there',`<p class="pks">${E(V.info.dir)}</p><p><a href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(p.n+' National Park')}" target="_blank" rel="noopener">Directions</a></p>`):''}
  ${parkMine(k,mine)}
  </div>
  <p class="m">${factsSay()}${V?.t?`Park listings were checked ${ago(V.t)}. `:''}Season, crowd, lodging and permit notes were written by hand and last reviewed ${CHECKED}. <a href="${NPS(k)}" target="_blank" rel="noopener">Confirm on the official park page</a></p>`;
}
// Alerts, hours and fees
function parkAlertBox(k){const h=alertsFor(k);return h?h.replace('<div class="w">','<section class="pkx">').replace(/<\/div>$/,'</section>'):''}
function parkMine(k,mine){
  const L=story().filter(e=>e.parks.includes(k)),v=visits(k);
  return `<section class="pkx you"><h3>Your visits</h3>${v.length?`<ul>${v.map(x=>`<li>${E(x.txt)}: ${E(x.n)}</li>`).join('')}</ul>`:`<p class="m">${isSeen(k)?'Visited, with no trip saved yet.':'None yet.'}</p>`}${mine.length?`<p><button class="lk" data-sgpark="${k}">${pl(mine.length,'place')} you've been here</button></p>`:''}${L.length?`<h4>From your Trip Log</h4><ul>${L.slice(0,pall===k?999:5).map(e=>`<li><button class="lk" data-day="${e.id}">${E(e.title||e.place||autoTitle(e)||'Entry')}</button> <span class="m">${E(longDate(toD(e.date)))}</span></li>`).join('')}</ul>${L.length>5?`<p><button class="lk" data-pall="${k}">${pall===k?'Show fewer':`See all ${L.length}`}</button></p>`:''}`:''}</section><section class="pkx you"><h3>For next time</h3><textarea aria-label="Notes for next time" id="pn-${k}" data-pnote="${k}" rows="4" maxlength="5000" placeholder="Trails to try, where to stay, what you missed">${E(HUB.parks[k]?.note||'')}</textarea></section>`;
}

/* ---------- opening and closing ---------- */
function openPark(k){
  if(!PARKS[k])return;hidePop();const same0=info===k&&$('pkd').open;info=k;pall=null;if(same0)return;if(!$('pkd').open)$('pkd').showModal();parkDraw(true);$('pkd').scrollTop=0;
  pkGet(k).then(()=>{parkDraw();return parkLive(k)}).then(ch=>{if(ch)parkDraw()});facts();
}
// Redraws in place. Words you're typing, your spot on the page and open lists all stay.
function parkDraw(first){
  const d=$('pkd'),el=$('more');if(!info||!d.open)return;const a=document.activeElement;if(!first&&el.contains(a)&&typed0(a))return;
  const y=d.scrollTop,open=new Set([...el.querySelectorAll('details[open]')].map(x=>x.dataset.d)),id=el.contains(a)&&a.id;$('pkt').textContent=PARKS[info].n;el.innerHTML=parkHtml(info);el.querySelectorAll('details').forEach(x=>{if(x.dataset.d&&open.has(x.dataset.d))x.open=true});d.scrollTop=y;if(id)$(id)?.focus({preventScroll:true});pkCols();galMount(info);KM.mount(info);hydrate();
}
// Each box goes in whichever column is shortest so far, so none of them ends early
function pkCols(){
  const c=document.querySelector('#more .pkc');if(!c)return;const S=[...c.querySelectorAll('.pkx')],n=Math.max(1,Math.min(3,Math.floor((c.clientWidth+16)/346)));if(+c.dataset.n===n)return;c.dataset.n=n;S.sort((a,b)=>(a.dataset.i??=S.indexOf(a))-(b.dataset.i??=S.indexOf(b)));
  const C=Array.from({length:n},()=>{const d=document.createElement('div');return d});c.replaceChildren(...C);c.style.gridTemplateColumns=`repeat(${n},minmax(0,1fr))`;for(const x of S)C.reduce((a,b)=>b.offsetHeight<a.offsetHeight-8?b:a).append(x);
}
addEventListener('resize',()=>{clearTimeout(pkCols.t);pkCols.t=setTimeout(()=>{if(info){pkCols();KM.draw()}},160)});
function parkClick(D){
  if(D.been){const i=D.been.indexOf('|'),k=D.been.slice(0,i),n=D.been.slice(i+1),x=parkSee(k).see.find(x=>x.n===n),id='s'+uid()+uid();hubSet('sights',id,{id,n,c:'poi',lat:x?.lat??null,lon:x?.lon??null,park:k,date:'',note:'',own:1,by:who()});toast(`${n} is on your ${SGNAME} list.`,()=>hubSet('sights',id,null));return true}
  if(D.kfull){OM.openPark(D.kfull);return true}if(D.kmz){if(+D.kmz)KM.zoom(+D.kmz);else{KM.fit();KM.draw()}return true}return false;
}
function parkInit(){$('pkd').addEventListener('close',()=>{info=null;KM.sel=''});$('pkd').addEventListener('click',e=>{if(e.target.closest('a[href^="#"]'))$('pkd').close()})}
const PKACT={'pk-x':()=>$('pkd').close()};

/* ---------- the park's map ---------- */
// The Survey's topographic map with the park's edge, visitor centers, campgrounds and sights. The edge and pins always show, even with nothing saved.
const VCC='#1f2a24';
function parkPins(k){
  const o=[],put=(x,c,r)=>{if(x.lat!=null&&!o.some(y=>y.n===x.n||crow(y,x)<.03&&y.c===c))o.push({id:x.n,s:x.n,n:x.n,c,r,lat:x.lat,lon:x.lon,d:x.d||''})};
  for(const v of pkVcs(k))put(v,'vc',4);for(const s of pkStays(k))if(s.c)put({n:s.n,lat:s.c.lat,lon:s.c.lon,d:campTxt(s.c)},'camp',2);for(const s of sightList())if(s.park===k&&s.lat!==null)put({n:s.n,lat:s.lat,lon:s.lon,d:'You\'ve been here'},'you',3);
  const S=parkSee(k);for(const x of S.see)put(x,'poi',1);for(const x of S.hike)put(x,'hike',0);return o;
}
const parkBox=k=>{const a=AREA[k];if(a)return box(a);const p=PARKS[k];return [p.lon-.15,p.lat-.12,p.lon+.15,p.lat+.12]};
const pinCol=c=>c==='vc'?VCC:c==='you'?'#355a40':KIND[c][2];
function parkSvg(self,k,xy,W,H){
  const a=AREA[k],P=a?rings(a).map(r=>'M'+r.map(q=>xy({lon:q[0],lat:q[1]}).map(v=>v.toFixed(1)).join()).join('L')+'Z').join(''):'',bx=[],lab=[],out=(x,y)=>x<-20||y<-20||x>W+20||y>H+20;self.at=[];
  const pins=[...self.L].sort((a,b)=>a.r-b.r).map(x=>{const [px,py]=xy(x);if(out(px,py))return '';const on=x.id===self.sel,r=on?12:x.c==='vc'?10:7.5;self.at.push([x.id,px,py]);bx.push([px-r,py-r,px+r,py+r]);lab.push([[px,py],x.n,on?-1:4-x.r]);
    return `<g class="spn" data-om="${E(x.id)}" tabindex="0" role="button" aria-label="${E(x.n)}"><circle cx="${px}" cy="${py}" r="16" fill="transparent"/><circle cx="${px}" cy="${py}" r="${r}" fill="${pinCol(x.c)}" stroke="${on||x.c==='you'?'#ffd97d':'#fffdf6'}" stroke-width="${on?4:2.4}"/>${x.c==='vc'?`<text x="${px}" y="${py+4.5}" text-anchor="middle" fill="#fff" font-size="13" font-weight="700">i</text>`:x.c==='you'?`<path d="M${px-3.4} ${py+.2}l2.4 2.5l4.400-5.100" fill="none" stroke="#fffdf6" stroke-width="2"/>`:''}</g>`}).join('');
  const m=self.me,me=m?(([x,y])=>`<g pointer-events="none"><circle cx="${x}" cy="${y}" r="8" fill="#2f6fd0" stroke="#fff" stroke-width="3"/></g>`)(xy(m)):'';
  return (P?`<path d="${P}" fill="#355a4012" stroke="#fffdf6" stroke-width="5" stroke-linejoin="round" pointer-events="none"/><path d="${P}" fill="none" stroke="#355a40" stroke-width="2.4" stroke-linejoin="round" pointer-events="none"/>`:'')+pins+names(lab,bx,1,[0,0,W,H],self.el).replace(/<text /g,'<text class="pet" ')+me;
}
const boxFit=(self,b,pad=26)=>{const p=wx({lat:b[3],lon:b[0]}),q=wx({lat:b[1],lon:b[2]}),W=self.el.clientWidth||400,H=self.el.clientHeight||340;self.v={x:(p[0]+q[0])/2,y:(p[1]+q[1])/2,k:Math.min((W-pad*2)/Math.max(q[0]-p[0],1e-9),(H-pad*2)/Math.max(q[1]-p[1],1e-9),256*2**14)}};
const KM=Object.assign(Object.create(OM),{el:null,v:null,L:[],me:null,watch:null,sel:'',k:'',
  frame:'<div class="mz"><button class="b" type="button" data-kmz="1.8" aria-label="Zoom in">+</button><button class="b" type="button" data-kmz=".55" aria-label="Zoom out">−</button><button class="b" type="button" data-kmz="0">Whole park</button></div><div class="spc" hidden></div>',
  mount(k){const h=$('pkmap');if(!h)return;this.L=parkPins(k);if(!this.el){this.el=document.createElement('div');this.el.className='smp o';this.osm();this.el.querySelector('svg').setAttribute('aria-label','Park map')}h.replaceWith(this.el);this.el.id='pkmap';if(this.k!==k){this.k=k;this.v=null;this.sel=''}packReady.then(()=>requestAnimationFrame(()=>{if(!this.el.isConnected)return;if(!this.v)this.fit();this.draw()}))},
  src(k,m){if(!HOSTED)OM.src.call(this,k,m)},fit(){boxFit(this,parkBox(this.k))},svg(xy,W,H){return parkSvg(this,this.k,xy,W,H)}
});
OM.openPark=function(k){this.sel='';this.park=k;this.p={id:'park:'+k,name:PARKS[k].n};this.L=parkPins(k);$('om-t').textContent=PARKS[k].n;$('om-s').innerHTML='<option value="">Whole park</option>'+[...this.L].sort((a,b)=>b.r-a.r).map(x=>`<option value="${E(x.id)}">${E(x.n)}</option>`).join('');$('omd').showModal();const h=$('omap'),d=document.createElement('div');d.id='omap';h.replaceWith(d);this.el=d;d.className='smp o';this.osm();d.querySelector('svg').setAttribute('aria-label','Map of '+PARKS[k].n);packReady.then(()=>requestAnimationFrame(()=>{this.fit();this.draw()}))};

/* ---------- keeping a park's map on this device ---------- */
// The whole park in outline, down to the closest level that stays a sensible size, with close-ups around each pin
function parkTiles(k){
  const K=new Set(),add=(z,x0,y0,x1,y1,cap)=>{if((x1-x0+1)*(y1-y0+1)>cap)return false;for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)K.add(z+'/'+x+'/'+y);return true},b=parkBox(k);
  for(let z=7;z<=14;z++){const [x0,y0]=txy({lat:b[3],lon:b[0]},z),[x1,y1]=txy({lat:b[1],lon:b[2]},z),m=z<12?1:0,cx=Math.floor((x0+x1)/2),cy=Math.floor((y0+y1)/2);if(!add(z,Math.min(x0-m,cx-3),Math.min(y0-m,cy-2),Math.max(x1+m,cx+3),Math.max(y1+m,cy+2),330))break}
  for(const p of [PARKS[k],...parkPins(k).sort((a,b)=>b.r-a.r).slice(0,28)])for(const z of [12,13,14]){const [x,y]=txy(p,z);add(z,x-1,y-1,x+1,y+1,9)}return K;
}
function parkPack(k){
  if(HOSTED||!window.caches)return '';const id='park:'+k,v=PKS[id],J=packing?.id===id?packing:null;
  if(J)return `<span class="pkp"><span class="prog" id="pk-bar"><i style="width:${J.n/J.all*100}%"></i></span><span class="m" id="pk-n">Saving map ${N(J.n)} of ${N(J.all)}. Keep this page open.</span></span><button class="b sm" data-pk="stop">Stop</button>`;
  return v?`<span class="tg">Works offline</span><button class="lk" data-pkx="${id}">Remove</button>${v.bad?`<button class="b sm" data-pk="${id}">Get missing pieces</button>`:''}`:`<button class="b sm go" data-pk="${id}">Save for offline, about ${mb(parkTiles(k).size*19e3)}</button>`;
}
