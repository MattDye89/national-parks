// Home answers one question: what matters right now? It's a different page before, during and between trips.
function home(){
  const TD=todayDay(),on=TD&&!TD.soon,nx=nextUp(),t=on?tripOf(TD.p.id):nx?tripOf(nx.p.id):null,E0=ended();
  const idea=plans().filter(p=>(!p.status||p.status==='idea')&&ours(p)&&p.trips[0].stops.length).sort((a,b)=>(b.at||0)-(a.at||0))[0],any=t||taken().length||entries().length;
  const gone=!on&&!E0.length?taken().map(tripOf).find(x=>x&&!live1(x)&&tday()-x.b<45&&tday()>=x.b&&bDays(x).some(d=>!filled(tripDay(x.id,d)))):null;
  const np=HOSTED?0:paperBox().length;
  $('h2w').innerHTML=draftBox()+(np?`<section class="nx1"><div><p class="nxl">Waiting for you</p><h3>${pl(np,'document')} to sort</h3></div><button class="b" type="button" data-inbox="">Sort them</button></section>`:'')+(!any&&!idea?`<div class="hp hello">${bgCard()}</div>`:`${E0.map(p=>`<section class="nx1"><div><p class="nxl">Welcome home from ${E(p.name)}</p><h3>Did you go?</h3><p>Yes counts its parks as visited.</p></div><p class="row"><button class="b go" type="button" data-took="${p.id}">Yes, we went</button><button class="b" type="button" data-nogo="${p.id}">We didn't go</button></p></section>`).join('')}
  <div class="h2g"><div class="h2a">${t?covBig(t):idea?`<article class="cov"><div class="cvp">${ART(planParks(idea)[0]||'road','hero')}</div><div><p class="oph">An idea</p><h3><button class="hit" type="button" data-one="${idea.id}">${E(idea.name)}</button></h3><p>Say yes and its countdown starts</p></div></article>`:`<article class="cov"><div class="cvp">${ART('yell','hero')}</div><div><p class="oph">Nothing on the calendar</p><h3><button class="hit" type="button" data-wizgo="1">Where to next?</button></h3><p>Say it in a sentence, or answer a few questions</p></div></article>`}
  ${on?nowHtml(TD):t?needHtml(t,true):''}${gone?`<section class="nx1"><div><p class="nxl">While it's fresh</p><h3>${pl(bDays(gone).filter(d=>!filled(tripDay(gone.id,d))).length,'day')} of ${E(gone.name)} ${bDays(gone).filter(d=>!filled(tripDay(gone.id,d))).length===1?'is':'are'} still blank</h3><p>Thirty seconds each.</p></div><button class="b go" type="button" data-rc="${E(gone.id)}|${bDays(gone).find(d=>!filled(tripDay(gone.id,d)))}">Start</button></section>`:''}${finHome()}</div>
  <div class="h2b">${newsHtml()}${backHtml()}${podHtml()}</div></div>`);
  if(on)weather([TD.D]);hydrate();alerts();
}
// One park you haven't seen, a new one every day
let podN=0;
function podHtml(){
  const m=mon(tday()),U=Object.values(PARKS).filter(p=>!isSeen(p.id)),L=U.filter(p=>p.s[m]==='3').length>2?U.filter(p=>p.s[m]==='3'):U;if(!L.length)return '';const p=L[(tday()+podN)%L.length];
  return `<section class="hp back pod2"><button type="button" class="bkp" data-info="${p.id}" aria-label="Open ${E(p.n)}">${ART(p.id,'hero')}</button><div><p class="nxl">${podN?'A park to dream about':'Park of the day'}</p><h3>${E(p.n)}</h3><p>${E(PINFO[p.id].a)} ${p.s[m]==='3'?'At its best right now.':`Best ${E(goodMonths(p.s))}.`}</p><p class="row"><button class="lk" type="button" data-pod="1">Another park</button></p></div></section>`;
}
// A day to look back on: this week in another year, or any good one
let backN=0;
function backHtml(){
  const A=entries().filter(e=>e.date<=today()&&(e.text||e.photos.length||duoL('say',e.date).length)&&!(tday()-toD(e.date)<4));if(!A.length)return '';const near=A.filter(e=>{const y=+today().slice(0,4);return +e.date.slice(0,4)<y&&[0,-1,1].some(k=>Math.abs(toD((y+k)+e.date.slice(4).replace('-02-29','-02-28'))-tday())<=3)}).sort((a,b)=>b.photos.length-a.photos.length)[0];
  const W=[...A].sort((a,b)=>jhash(a.id).localeCompare(jhash(b.id))),e=!backN&&near||W[(tday()+backN)%W.length],ph=e.photos[0]?{e,p:e.photos[0]}:allPics().find(x=>x.e.date===e.date&&x.e.id!==e.id),h=homeOf(e),y=+today().slice(0,4)-+e.date.slice(0,4),S=duoL('say',e.date)[0];
  return `<section class="hp back"><button type="button" class="bkp" data-day="${e.id}" aria-label="Open ${E(e.title||'this day')}">${ph?pImg(ph):ART(e.parks[0]||'road')}</button><div><p class="nxl">${e===near?`${y} ${y===1?'year':'years'} ago this week`:E(tripName(h)||'Look back')}</p><h3>${E(e.title||autoTitle(e)||longDate(toD(e.date)))}</h3>${e.text||S?`<p class="clip4">${E((e.text||S.text).slice(0,260))}</p>`:''}<p class="row">${ph?`<button class="b" type="button" data-pc="${ph.p.id}">Send as a postcard</button>`:''}${A.length>1?'<button class="lk" type="button" data-bkn="1">Another day</button>':''}</p></div></section>`;
}

/* ---------- light and dark ---------- */
const lookOf=()=>gget('tv2look')||'auto';function lookSet(v){gset('tv2look',v==='auto'?'':v);TV2LOOK();if(onView('atlas'))ATM.full()}
function tv2Init(){
  $('gdlg2').addEventListener('close',()=>{if(RCP)setTimeout(()=>RCP&&rcDraw(),50)});$('vdlg').addEventListener('close',()=>{if(['one','story','home'].includes(view))render()});
  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-look]');if(b){lookSet(b.dataset.look);settings()}});document.addEventListener('change',e=>{if(e.target.id==='tv2-me'){gset('parks27me',str(e.target.value.trim(),40));toast('Saved.')}});
}
const lookBox=()=>`<div class="hc"><h3>This version</h3><p>${HOSTED?'You\'re in Trip Hub v2, inside Claude. This copy keeps its own trips. The ones on your website all share the same trips, photos and bookings.':'You\'re in Trip Hub v2. All three versions share the same trips, photos and bookings, so an edit in one is real in all of them. Your words, answers, hearts and must-dos show only here.'}</p><p class="row">${(u=>`<a class="b" href="${u}"${HOSTED?' target="_blank" rel="noopener"':''}>Open the original</a><a class="b" href="${u}next/"${HOSTED?' target="_blank" rel="noopener"':''}>Open the new look</a>`)(HOSTED?'https://mattdye89.github.io/national-parks/':'../')}</p><h3>Light or dark</h3><div class="seg" role="group" aria-label="Light or dark">${[['auto','Match my device'],['light','Light'],['dark','Dark']].map(([k,t])=>`<button type="button" data-look="${k}"${lookOf()===k?' aria-current="true"':''}>${t}</button>`).join('')}</div>${user?.displayName?'':`<label style="margin-top:16px">Your name<input id="tv2-me" maxlength="40" value="${E(gget('parks27me'))}" placeholder="Shown beside what you write"></label>`}</div>`;
