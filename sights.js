// Places: everything you've seen and done, inside the parks and out. Sights, trails, historic sites, beaches, tours and places to eat.
// The list is built from your Trip Log, hikes and tagged photos each time, so it's always current. A name you change here changes everywhere it's written.
// Notes, a chosen photo and places you add by hand are kept in their own records.
const SGNAME='Places',SGK=['poi','hike','hist','state','beach','tour','food'],SGC='parks27sights',sgf={k:'',q:'',p:'',u:false};let SGI={};try{SGI=JSON.parse(localStorage.getItem(SGC)||'{}')||{}}catch{}
for(const k in SGI)if(!SGI[k]?.t||Date.now()-SGI[k].t>(SGI[k].u?120:14)*864e5)delete SGI[k];
const sgNear=(s,p)=>s.lat===null||p.lat===null||crow(s,p)<6,npName=n=>PARKS_BY.has(flat(n.replace(/ National Park$/i,'')));
function sightList(hidden){
  const by=new Map(),get=(p,park)=>{const k=flat(p.n);let L=by.get(k);if(!L)by.set(k,L=[]);let s=L.find(s=>sgNear(s,p)&&!(s.lat===null&&p.lat===null&&s.park&&park&&s.park!==park));
    if(!s){s={n:p.n,c:p.c,lat:p.lat,lon:p.lon,park:park||'',seen:[],own:[],day:[],src:[],hikes:[]};L.push(s)}if(s.lat===null&&p.lat!==null){s.lat=p.lat;s.lon=p.lon}if(!s.park&&park)s.park=park;return s},
    saw=(s,d,id)=>{if(!d)return;const x=s.seen.find(x=>x.d===d);if(!x)s.seen.push({d,id});else x.id=x.id||id};
  for(const [e,log] of [...story().map(e=>[e,1]),...Object.values(HUB.pics).map(e=>[e,0])])for(const p of e.places){
    if(!SGK.includes(p.c)||npName(p.n))continue;const s=get(p,p.lat===null&&e.parks.length===1?e.parks[0]:'');if(!e.virt)s.src.push([log?'log':'pics',e.id]);saw(s,e.date,log?e.id:'');
    if(log){if(!s.say&&e.text){const T=plainTxt(e.text),i=T.length===e.text.length?findName(T,p.q||p.n):-1;if(i>=0)s.say=clauseAt(e.text,i)}if(e.photos.length)s.day.push([e,0])}else s.own.push([e,0])}
  for(const h of treks()){const s=get({n:h.n,c:'hike',lat:null,lon:null},h.park);s.c='hike';s.hikes.push(h);saw(s,h.date,dayDocOn(h.date)?.id||'');if(HUB.hikes[h.id])s.src.push(['hikes',h.id])}
  for(const d of Object.values(HUB.sights)){let s=by.get(flat(d.n))?.find(s=>sgNear(s,d));if(!s){if(!d.own)continue;s=get(d,d.park)}s.doc=d;s.c=d.c;if(d.lat!==null){s.lat=d.lat;s.lon=d.lon}s.park=d.park||s.park;saw(s,d.date,'')}
  const o=[...by.values()].flat().filter(s=>hidden?s.doc?.hide:!s.doc?.hide),P0=Object.values(HUB.pics).filter(e=>e.lat!==null);
  for(const s of o){s.seen.sort((a,b)=>b.d.localeCompare(a.d));if(s.lat!==null){s.park=unitAt(s.lat,s.lon)?.park||(s.park&&crow(PARKS[s.park],s)<90?s.park:'');
      for(const e of P0)if(Math.abs(e.lat-s.lat)<.008&&Math.abs(e.lon-s.lon)<.011&&!s.own.some(x=>x[0]===e))s.own.push([e,0])}   // photos taken right there count too
    s.key=flat(s.n)+(s.lat===null?s.park&&'#'+s.park:'@'+s.lat.toFixed(1)+','+s.lon.toFixed(1))}
  return o.sort((a,b)=>(b.seen[0]?.d||'').localeCompare(a.seen[0]?.d||'')||a.n.localeCompare(b.n));
}
const dayDocOn=d=>d&&entries().find(e=>e.date===d);
// "In Olympic National Park, near Port Angeles, WA"
function sightAt(s){if(s.lat===null)return s.park?`In ${PARKS[s.park].n} National Park`:'';let b=null;for(const c of CITIES){if(Math.abs(c.lat-s.lat)>1.2||Math.abs(c.lon-s.lon)>1.6)continue;const d=crow(c,s);if(!b||d<b.d)b={d,n:c.n}}return [s.park?`In ${PARKS[s.park].n} National Park`:'',b?`${s.park?'near':'Near'} ${b.n}`:''].filter(Boolean).join(', ')}
const npsOf=s=>{const f=flat(s.n);for(const k in AREA)if(!PARKS[k]&&flat(AREA[k].n)===f)return NPS(k);return ''};
const sgWords=s=>plainTxt(s).replace(/\([^)]*\)/g,'').replace(/[^a-z0-9 ]/g,'').split(' ').filter(x=>x.length>2&&!/^(the|and|state|park)$/.test(x));
async function sightInfo(s){
  if(SGI[s.key]||HOSTED||!navigator.onLine)return SGI[s.key]||null;
  const ask=async q=>(await grab(WP+`&generator=search&gsrlimit=5&gsrsearch=${encodeURIComponent(q)}&prop=extracts|pageimages|description|coordinates&exintro=1&explaintext=1&exsentences=3&exlimit=max&piprop=thumbnail|name&pithumbsize=1280&pilimit=max&colimit=max`)).query?.pages||[],q=sgWords(s.n);
  let P=await ask(s.lat!==null?`${s.n} nearcoord:15km,${s.lat.toFixed(3)},${s.lon.toFixed(3)}`:s.park?`${s.n} nearcoord:70km,${PARKS[s.park].lat.toFixed(2)},${PARKS[s.park].lon.toFixed(2)}`:s.n);const fit=P=>P.map(p=>{const m=sgWords(p.title),h=q.filter(x=>m.includes(x)).length;return {p,m:q.length&&m.length?2*h/(q.length+m.length):plainTxt(p.title)===plainTxt(s.n)?1:0}}).filter(x=>x.m>=.66&&!/^List of/.test(x.p.title)).sort((a,b)=>b.m-a.m||(a.p.index||9)-(b.p.index||9))[0]?.p;
  let g=fit(P);if(!g&&s.lat!==null){P=await ask(`intitle:"${s.n.replace(/"/g,'')}"`);g=fit(P.filter(p=>{const c=p.coordinates?.[0];return c&&crow(s,c)<25}))}
  SGI[s.key]=g?{t:Date.now(),u:'https://en.wikipedia.org/wiki/'+encodeURIComponent(g.title.replace(/ /g,'_')),x:short(str(g.extract||g.description,900),200),i:/^https:\/\/[a-z]+\.wikimedia\.org\//.test(g.thumbnail?.source||'')?g.thumbnail.source:'',f:str(g.pageimage,200)}:{t:Date.now()};
  const K=Object.keys(SGI);if(K.length>600)delete SGI[K[0]];try{localStorage.setItem(SGC,JSON.stringify(SGI))}catch{}return SGI[s.key];
}
const sgScene=s=>`<div class="sgs">${ART(s.c)}</div>`;
const picEntry=id=>{for(const e of [...Object.values(HUB.pics),...Object.values(HUB.log)]){const i=e.photos.findIndex(p=>p.id===id);if(i>=0)return [e,i]}return null};
const sgShots=s=>{const at=s.doc?.pic&&picEntry(s.doc.pic),mine=[...(at?[at]:[]),...s.own],o=[...mine,...s.day].map(([e,i])=>{const near=mine.some(x=>x[0]===e);return {id:e.photos[i].id,t:near?s.n:ownLabel(e,e.photos[i]),d:e.photos[i].cap,c:longDate(toD(e.date))+(near?'':', from that day')}}),w=SGI[s.key];return [...(mine.length?o:[]),...(w?.i?[{u:w.i,t:s.n,d:'',c:'Wikipedia',f:w.f}]:[]),...(mine.length?[]:o)].filter((x,i,a)=>!x.id||a.findIndex(y=>y.id===x.id)===i)};
function sgPhoto(s){const x=sgShots(s)[0];return x?`<span class="sgo">${x.id?shotImg(x):`<img src="${E(x.u)}" alt="${E(s.n)}" loading="lazy" data-sgimg="1">`}</span>${x.id&&/from that day$/.test(x.c)?'<span class="sgcap">From that day</span>':x.f?`<a class="sgcap" href="https://en.wikipedia.org/wiki/File:${encodeURIComponent(x.f)}" target="_blank" rel="noopener">Wikipedia</a>`:''}`:sgScene(s)}
function sgText(s){const w=SGI[s.key],n=s.doc?.note||s.hikes.map(h=>h.note).filter(Boolean)[0]||'';return `${n?`<p class="sgn">${E(n)}</p>`:s.say?`<p class="jq">${E(s.say.length>220?s.say.slice(0,218)+'…':s.say)}</p>`:''}${w?.x?`<p>${E(w.x)}</p>`:''}`}
const sgAbout=s=>{const n=npsOf(s),w=SGI[s.key],h=s.hikes[0];return `${n?`<a class="b sm" href="${E(n)}" target="_blank" rel="noopener">Park Service page</a>`:w?.u?'':`<a class="b sm" href="https://www.google.com/search?q=${encodeURIComponent(s.n+' '+sightAt(s).replace(/^.*near /i,''))}" target="_blank" rel="noopener">Look it up</a>`}${h&&HUB.hikes[h.id]?`<button class="b sm" type="button" data-trek="${h.id}">Hike details</button>`:''}`};
// One card, the same with the map or without it. The whole card opens the place's story.
const sgCard=(s,i)=>{const hid=sgf.k==='!',go=hid?`data-sge="${i}"`:`data-story="${E(s.key)}"`;return `<article class="sgc" data-sg="${i}" data-key="${E(s.key)}"><div class="sgp">${sgPhoto(s)}</div><div class="sgb"><p class="sgk"><i style="background:${KIND[s.c][2]}"></i>${E(s.c==='hist'?'Historic site':KIND[s.c][1])}${sgHike(s)?`<span>${sgHike(s)}</span>`:''}</p><h3><button class="sgx" ${go}>${E(s.n)}</button></h3><p class="m">${E([s.park?PARKS[s.park].n+' National Park':sightAt(s),sgWhen(s)].filter(Boolean).join('. '))}</p><div class="sgt">${sgText(s)}</div><p class="row sgr">${sgf.u&&!hid?`<button class="b go sm" type="button" data-sgspot="${E(s.key)}">Put it on the map</button>`:`<span class="b sm" aria-hidden="true">${hid?'Edit':'See its story'}</span>`}</p></div></article>`};
const sgWhen=s=>!s.seen.length?'No date yet':s.seen.length===1?longDate(toD(s.seen[0].d)):`${s.seen.length} visits: ${s.seen.slice(0,4).map(x=>`${md(toD(x.d))}, ${x.d.slice(0,4)}`).join('; ')}${s.seen.length>4?' and more':''}`;
const sgHike=s=>{const h=s.hikes[0];return h?[h.mi?`${h.mi} ${h.mi===1?'mile':'miles'}`:'',h.rate?stars(h.rate):''].filter(Boolean).join(' '):''};
let sgL=[],sgO=null;
function sights(){
  sgL=sightList();const hid=sightList(true),c={},pk0=new Set();for(const s of sgL){c[s.c]=(c[s.c]||0)+1;if(s.park)pk0.add(s.park)}if(sgf.k==='!'){if(hid.length)sgL=hid;else sgf.k=''}else if(sgf.k&&!c[sgf.k])sgf.k='';if(sgf.p&&sgf.p!=='-'&&!pk0.has(sgf.p))sgf.p='';const none=sgL.filter(s=>s.lat===null).length;if(!none||sgf.k==='!')sgf.u=false;const had=document.activeElement?.id==='sg-q',x0=$('sgch')?.scrollLeft||0,n=Object.values(c).reduce((a,b)=>a+b,0);
  $('v-sights').innerHTML=`<h2 class="vh">${SGNAME}</h2><div id="sgtop"><div class="sgvw" role="group" aria-label="Show as"><button class="chip${sgMapOn()?' on':''}" data-sgview="m" aria-pressed="${sgMapOn()}">Map</button><button class="chip${sgMapOn()?'':' on'}" data-sgview="l" aria-pressed="${!sgMapOn()}">List</button></div><div id="sgch" role="group" aria-label="Kind of place"><button class="chip${sgf.k?'':' on'}" data-sgk="" aria-pressed="${!sgf.k}">All (${n})</button>${SGK.filter(k=>c[k]).map(k=>`<button class="chip${sgf.k===k?' on':''}" data-sgk="${k}" aria-pressed="${sgf.k===k}">${KIND[k][0]} (${c[k]})</button>`).join('')}${none&&sgf.k!=='!'?`<button class="chip${sgf.u?' on':''}" data-sgu="${sgf.u?0:1}" aria-pressed="${sgf.u}">Not on the map (${none})</button>`:''}${hid.length?`<button class="chip${sgf.k==='!'?' on':''}" data-sgk="!" aria-pressed="${sgf.k==='!'}">Hidden (${hid.length})</button>`:''}</div><div class="sgtl">${pk0.size?`<select id="sg-p" aria-label="Where"><option value="">Everywhere</option><option value="-"${sgf.p==='-'?' selected':''}>Outside national parks</option>${[...pk0].map(k=>PARKS[k]).sort((a,b)=>a.n.localeCompare(b.n)).map(p=>`<option value="${p.id}"${sgf.p===p.id?' selected':''}>${E(p.n)}</option>`).join('')}</select>`:''}<input id="sg-q" type="search" autocomplete="off" placeholder="Find a place" aria-label="Find a place" value="${E(sgf.q)}"><button class="b go" id="sg-add">Add a place</button></div></div>${sgL.length?`<div id="sgw"><div id="sgm" hidden></div><div id="sgside">${sgL.length>2?'<div class="pgb"><p><b>Which would you go back to?</b> <span>Pick between two places and see your favorites rise to the top.</span></p><button class="b" data-pgame="1">Play</button></div>':''}<p id="sgsay" class="m" hidden></p><div id="sgl"></div></div></div>`:'<div class="empty"><h3>Nothing here yet</h3><p>Every sight, trail and stop in your Trip Log shows up here. You can also add one yourself.</p><p style="margin-top:12px"><button class="b" data-newlog="">Write an entry</button></p></div>'}`;
  $('sgch').scrollLeft=x0;sgDraw();if(had){const q=$('sg-q');q?.focus();q?.setSelectionRange(q.value.length,q.value.length)}
}
function sgDraw(){
  const el=$('sgl');if(!el)return;const q=plainTxt(sgf.q.trim()),L=sgL.map((s,i)=>[s,i]).filter(([s])=>(!sgf.k||sgf.k==='!'||s.c===sgf.k)&&(!sgf.p||(sgf.p==='-'?!s.park:s.park===sgf.p))&&(!sgf.u||s.lat===null)&&(!q||plainTxt([s.n,sightAt(s),s.doc?.note,KIND[s.c][1]].join(' ')).includes(q)));
  const mp=$('sgm'),M=L.map(x=>x[0]).filter(s=>s.lat!==null),on=sgMapOn()&&M.length>0&&sgf.k!=='!',u=L.length-M.length;mp.hidden=!on;$('sgw').classList.toggle('two',on);$('sgsay').hidden=!sgf.u;$('sgsay').textContent=sgf.u?'These came from your log or hikes without a spot. Put one on the map and it joins the others.':'';
  el.innerHTML=L.length?L.map(([s,i])=>sgCard(s,i)).join(''):'<p class="m">No places match.</p>';sgFit();
  if(on){let f=mp.querySelector('.plu');if(!f){f=document.createElement('p');f.className='plu';mp.append(f)}f.hidden=!u;f.innerHTML=u?`${pl(u,'place')} ${u===1?'has':'have'} no spot on the map. <button class="lk" data-sgu="1">See ${u===1?'it':'them'}</button>`:'';PMX.mount(mp,M);sgSync()}hydrate();
  sgO?.disconnect();sgO=new IntersectionObserver(a=>{for(const x of a)if(x.isIntersecting){sgO.unobserve(x.target);const s=sgL[+x.target.dataset.sg];if(s&&!SGI[s.key])sightInfo(s).then(w=>{if(!w||!x.target.isConnected)return;x.target.querySelector('.sgp').innerHTML=sgPhoto(s);x.target.querySelector('.sgt').innerHTML=sgText(s);hydrate()}).catch(()=>{})}},{rootMargin:'300px'});el.querySelectorAll('.sgc').forEach(x=>sgO.observe(x));
}

/* ---------- editing one, or adding one ---------- */
let SE=null;   // what the window is working on: s is the sight as listed, at its spot, pics the photos to choose from
function sgEdit(s){
  const d=s?.doc,at=s&&s.lat!==null?{lat:s.lat,lon:s.lon,...gid(d||{})}:null;SE={s,at,pic:d?.pic||'',up:[],busy:0};$('e-t').textContent=s?'Edit '+s.n:'Add a place';$('e-find').hidden=!!s||HOSTED;$('e-q').value='';$('e-n').value=s?.n||'';$('e-k').innerHTML=SGK.map(k=>`<option value="${k}"${k===(s?.c||'poi')?' selected':''}>${KIND[k][1]}</option>`).join('');$('e-park').innerHTML=parkOpts(s?.park||'','Not in a national park');
  const fixed=s?.src.length;$('e-dw').hidden=!!fixed;$('e-date').value=d?.date||(s?'':'');$('e-note').value=d?.note||'';$('e-err').textContent='';$('e-del').hidden=!s;$('e-del').textContent=d?.hide?'Put it back on the list':d?.own&&!fixed?'Delete':'Hide from this list';$('e-say').textContent=fixed?'Changing the name or kind also changes it in your Trip Log, hikes and photos.':'';sgAt();sgPics();$('sgd').showModal();$('sgd').scrollTop=0;if(!s&&!TOUCH.matches)$(HOSTED?'e-n':'e-q').focus();
}
const sgAt=()=>{const a=SE.at;$('e-at').textContent=a?sightAt({lat:a.lat,lon:a.lon,park:unitAt(a.lat,a.lon)?.park||''})||'On the map':'No spot on the map yet';$('e-map').textContent=a?'Change the spot':'Find the spot'};
// Your photos from that spot and those days, newest first, with any you've just added in front
function sgPics(){
  const s=SE.s,D=new Set(s?.seen.map(x=>x.d)||[]),L=[...SE.up.map(u=>({id:u.id})),...[...(s?.own||[]),...(s?.day||[]),...allPics().filter(x=>D.has(x.e.date)).map(x=>[x.e,x.i])].flatMap(([e,i])=>HUB.log[e.id]?e.photos:[e.photos[i]]),...(SE.pic?[{id:SE.pic}]:[])].filter((p,i,a)=>p&&a.findIndex(q=>q.id===p.id)===i).slice(0,40);
  $('e-pics').innerHTML=L.map(p=>`<button type="button" class="ph${SE.pic===p.id?' on':''}" data-sgpic="${p.id}" aria-pressed="${SE.pic===p.id}" aria-label="Use this photo"><img data-img="thumbs/${p.id}" alt=""></button>`).join('');$('e-up').textContent=SE.busy?'Getting it ready':'Upload a photo';$('e-up').disabled=!!SE.busy;$('e-save').disabled=!!SE.busy;hydrate();
}
async function sgUpload(f){
  const S=SE;if(!f||!S)return;S.busy++;sgPics();try{const x=await exif(f),id=await stash(f);if(SE!==S){dropImg(id);return}S.up.unshift({id,x});S.pic=id;$('sgd').dataset.typed='1'}catch(e){if(SE===S)$('e-err').textContent=e?.message==='store'?'This device is out of space for photos.':'That photo couldn\'t be read. Try a JPEG copy.'}
  S.busy--;if(SE===S)sgPics();
}
const seShut=()=>{for(const u of SE?.up||[])if(!SE.done)dropImg(u.id);SE=null;$('sgd').close()};
async function sgSave(){
  const S=SE,s=S.s,n=str($('e-n').value.trim(),80),c=$('e-k').value;if(!n){$('e-err').textContent='Give it a name.';$('e-n').focus();return}if(npName(n)){$('e-err').textContent='That\'s a national park. It has its own page under Parks.';return}
  const date=$('e-dw').hidden?'':okDate($('e-date').value)?$('e-date').value:'',note=$('e-note').value.trim(),at=S.at||{lat:null,lon:null},park=$('e-park').value,moved=!!s&&(at.lat!==s.lat||at.lon!==s.lon),ren=!!s&&(n!==s.n||c!==s.c||moved),out=[],was=[],set=(col,id,v)=>{was.push([col,id,HUB[col][id]?cl(HUB[col][id]):null]);out.push([col,id,v])},spot={n,c,lat:at.lat,lon:at.lon,...gid(at)};
  if(ren)for(const [col,id] of s.src){const e=HUB[col][id];if(!e)continue;if(col==='hikes'){if(e.n!==n)set(col,id,{...e,n});continue}
    set(col,id,{...e,places:e.places.map(p=>flat(p.n)===flat(s.n)&&sgNear(s,p)?{...p,...(moved?{lat:spot.lat,lon:spot.lon,g:spot.g,gt:spot.gt}:{}),n,c,...(e.text&&(p.q||p.n!==n&&findName(plainTxt(e.text),p.n)>=0)?{q:p.q||p.n}:{})}:p)})}
  const d=s?.doc,id=d?.id||'s'+uid()+uid(),keep=!s||d?.own;if(keep||note||S.pic||d||s.hikes.length&&c!=='hike'||park!==(s?.park||''))set('sights',id,{...(d||{id,by:who()}),id,...spot,park,date,note,pic:S.pic,...(keep?{own:1}:{})});
  // Photos added here also go on the Photos page, tagged with this place
  const put=S.up;if(put.length){await keepImgs(put.map(u=>u.id));for(const u of put){const pd=okDate(u.x.date)?u.x.date:s?.seen[0]?.d||date||today(),k='g'+uid()+uid(),here=u.x.lat!==undefined?{lat:+u.x.lat.toFixed(5),lon:+u.x.lon.toFixed(5)}:{lat:at.lat,lon:at.lon};set('pics',k,{id:k,date:pd,title:'',text:'',parks:park?[park]:[],place:n,places:[spot],...here,geo:1,trip:tripOn(pd),by:who(),photos:[{id:u.id,cap:''}]})}}
  S.done=true;SE=null;$('sgd').close();if(out.length)await hubMany(out);toast(s?`${n} updated.`:`${n} added.`,put.length?undefined:async()=>{await hubMany(was);render()});
}
function sgRemove(){
  const {s}=SE,d=s.doc;if(d?.own&&!s.src.length){seShut();binIt('sights',d.id,s.n+' deleted.');return}const id=d?.id||'s'+uid()+uid(),on=!d?.hide,was=d?cl(d):null;seShut();
  hubSet('sights',id,on?{...(d||{id,n:s.n,c:s.c,lat:s.lat,lon:s.lon,park:s.park,date:'',note:'',by:who()}),hide:1}:{...d,hide:0});toast(on?`${s.n} is hidden here. It's still in your Trip Log.`:`${s.n} is back on the list.`,()=>hubSet('sights',id,was));
}
function sightClick(D,b){if(pmClick(b,D)||funClick(D))return true;
  if(D.sgk!==undefined){sgf.k=D.sgk;sgf.u=false;sgPin='';if(view!=='sights'){sgf.p=sgf.q='';go('sights')}else sights();return true}if(D.sge!==undefined){sgEdit(sgL[+D.sge]);return true}if(D.sgpic){SE.pic=SE.pic===D.sgpic?'':D.sgpic;$('sgd').dataset.typed='1';sgPics();return true}
  if(D.sgopen){const s=sightList().find(s=>s.key===D.sgopen);if(s){if($('pst').open)$('pst').close();sgEdit(s)}return true}if(D.sgpark){sgf.k=sgf.q='';sgf.u=false;sgf.p=D.sgpark;go('sights');return true}return false;
}
const SGACT={'sg-add':()=>sgEdit(null),'e-save':()=>sgSave(),'e-cancel':()=>seShut(),'e-del':()=>sgRemove(),'e-up':()=>$('e-file').click(),'e-go':()=>sgGo('e-q'),'e-map':()=>{const S=SE,a=S.at,put=o=>{if(SE!==S)return;S.at=o.lat!=null?{lat:o.lat,lon:o.lon,...gid(o)}:null;if(!$('e-n').value.trim())$('e-n').value=o.n;$('sgd').dataset.typed='1';sgAt()},n=$('e-n').value.trim()||'Place',near=a||PARKS[$('e-park').value]||PTS.home;pickNew(n,a?{p:{n,c:$('e-k').value,...a},title:'Where '+n+' is',near,day:[],put}:{title:'Where '+n+' is',near,day:[],kind:$('e-k').value,put})}};
function sePut(o){if(!SE)return;SE.at=o.lat!=null?{lat:o.lat,lon:o.lon,...gid(o)}:null;$('e-n').value=o.n;if(SGK.includes(o.c))$('e-k').value=o.c;const k=parkAt(o);if(k)$('e-park').value=k;$('sgd').dataset.typed='1';sgAt()}
function sgInit(){$('e-file').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';sgUpload(f)});$('sgd').addEventListener('cancel',e=>{e.preventDefault();leaveDlg($('sgd'))})}
document.addEventListener('input',e=>{if(e.target.id==='sg-q'){sgf.q=e.target.value;clearTimeout(sgDraw.t);sgDraw.t=setTimeout(sgDraw,150)}});
document.addEventListener('change',e=>{if(e.target.id==='sg-p'){sgf.p=e.target.value;sgDraw()}});
// A picture that won't load gives way to the drawn scene
document.addEventListener('error',e=>{if(e.target.dataset?.sgimg){const c=e.target.closest('.sgc'),s=c&&sgL[+c.dataset.sg];if(s)e.target.closest('.sgp').innerHTML=sgScene(s)}},true);
