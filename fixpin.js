// Changing a place on a day: search Google, press the right match and it's saved. You can also press a landmark or any spot on the map.
// The same window adds a place, moves one to another day, or marks it as where you slept.
let FX=null;
function fixOpen(src,i,ask){
  const PD0=src==='plan'?dayNow():null,PI=PD0&&dayItems(PD0).filter(x=>!bed(x)),e=src==='form'||PD0?null:HUB.log[src],P=PI||(e?e.places:form?.places),p=P?.[i];if(!p)return;const day=P.map((x,k)=>({...x,k})).filter(x=>x.k!==i&&x.lat!==null),K=PD0?PARKS[PD0.r.s.id]?PD0.r.s.id:'':e?.parks[0]||form?.parks?.[0];
  const near=p.lat!==null?p:day.sort((a,b)=>Math.abs(a.k-i)-Math.abs(b.k-i))[0]||(PD0?{lat:PD0.r.s.lat,lon:PD0.r.s.lon,n:PD0.r.s.n}:e||form?dayKnown(e?.trip||$('l-trip').value,e?.date||$('l-date').value||today()).near:null)||PARKS[K]||PTS.home;
  const twin=e?entries().filter(o=>o.id!==e.id&&o.places.some(q=>flat(q.n)===flat(p.n)&&(q.lat===p.lat&&q.lon===p.lon||q.lat===null))):[];
  // A wrong pin can be far away, so searches start between the stops before and after this one
  const a=[...day].reverse().find(x=>x.k<i),b=day.find(x=>x.k>i),mid=a&&b?crow(a,b)<250?between(a,b,.5):a:a||b||near;
  fixShow({src,i,ask:ask||p.lat===null,p:{...p},day,mid:{lat:mid.lat,lon:mid.lon},near:{lat:near.lat,lon:near.lon},twin:twin.map(o=>o.id)},twin);
}
// A place that isn't a stop yet, or one kept somewhere else, like where you slept. put gets what you choose.
const pickNew=(n,{near,day,kind,put,p,title})=>fixShow({src:p?'put':'new',put,title,ask:!p,p:p?{...p}:{n,c:kind||'poi',lat:null,lon:null},day:day.map((x,k)=>({...x,k})),mid:{lat:near.lat,lon:near.lon},near:{lat:near.lat,lon:near.lon},twin:[]},[]);
function fixShow(F,twin){
  const p=F.p,has=p.lat!==null&&p.lat!==undefined;FX={moved:false,res:null,sel:-1,busy:false,say:'',q:p.n,pt:has?{lat:p.lat,lon:p.lon}:null,...gid(p),...F};const add=F.src==='new',e=HUB.log[F.src],T=e&&tripOf(homeOf(e));$('xt2').textContent=F.title||(add?'Add a place':'Change '+p.n);
  $('fx-n').value=p.n;delete $('fx-n').dataset.own;delete $('fx-twc').dataset.own;$('fx-k').innerHTML=kindOpts(p.c);$('fx-q').value='';$('fx-q').placeholder=add?'Search for a place or address':'Search for a different place or address';$('fx-err').textContent='';$('fx-tw').hidden=!twin.length;$('fx-twt').textContent=twin.length?`Also fix it on ${twin.length===1?longDate(toD(twin[0].date)):twin.length+' other days'}`:'';$('fx-twc').checked=true;
  $('fx-more').hidden=!e;const A=T&&T.b>T.a?bDays(T):[];$('fx-mv').hidden=A.length<2;$('fx-day').innerHTML=e?A.map((d,n)=>`<option value="${d}"${d===e.date?' selected':''}>Day ${n+1}, ${dow(toD(d))} ${md(toD(d))}</option>`).join(''):'';
  fixDraw();$('xdlg').showModal();$('xdlg').scrollTop=0;PE.mount();
  if(HOSTED)$('fx-say').textContent='Search works on your own site. Here you can still press the map.';else if(F.ask&&p.n)fixSearch();if(!TOUCH.matches)$('fx-q').focus();
}
const FWHY={'no key':'Google isn\'t set up, so this searches OpenStreetMap.',refused:'Google turned this key away, so these come from OpenStreetMap. Check that Places API (New) is on for it.',cap:'This device reached its monthly limit for Google searches, so these come from OpenStreetMap.',no:'Google didn\'t answer that one, so these come from OpenStreetMap.'};
function fixDraw(){
  const F=FX,why=gfWhy();$('fx-say').textContent=F.busy?'Searching':F.say||(F.pt||!F.p.n?'':'This place has no pin yet.');$('fx-go').disabled=F.busy;$('fx-save').textContent=F.src==='new'?F.pt?'Add this place':'Add without a location':'Save';$('fx-save').disabled=!!F.wait;const q=$('fx-q').value.trim()||F.q;$('fx-gm').href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q||'places');
  $('fx-why').hidden=!FWHY[why];$('fx-whyt').textContent=FWHY[why]||'';$('fx-att').hidden=!(F.goog&&F.res?.length);$('fx-osm').hidden=PE.mode==='g'&&(F.goog||!F.res);
  $('fx-out').innerHTML=F.res?.length?F.res.map((r,k)=>`<li><button type="button" class="xr${F.sel===k?' on':''}" data-xres="${k}"><i${r.lat==null?' class="np"':''}>${r.lat==null?'':k+1}</i><span><b>${E(r.n)}</b><span>${E(r.a||'No street address')}</span><small>${E(milesFrom(r))}</small></span></button></li>`).join(''):'';
}
const fixAddr=p=>[[p.housenumber,p.street].filter(Boolean).join(' '),p.city||p.town||p.county||'',p.state||''].filter(Boolean).join(', ');
async function fixSearch(area,quick=false){
  const F=FX,q=$('fx-q').value.trim()||F?.q;if(!F||!q)return;const pt=ptOf(q);
  if(pt){F.res=null;F.sel=-1;F.no=(F.no||0)+1;F.busy=false;if(pt.n&&F.src==='new'&&!$('fx-n').dataset.own)$('fx-n').value=pt.n;fixSet(pt,true);F.say='Pin set from that link or those coordinates. Save when it\'s right.';fixDraw();return}
  if(/^https?:/i.test(q)){F.say=shortMap(q)?'That short link hides the location. Open it, then copy the coordinates or the full address from the browser and paste that here.':'There\'s no location in that link. Paste coordinates, or a full Google Maps or Apple Maps link.';fixDraw();return}
  if(noLook()){F.say=HOSTED?'Search works on your own site. Press the map to set the spot.':'You\'re offline. Press the map to set the spot.';fixDraw();return}
  const no=F.no=(F.no||0)+1;F.q=q;if(!quick){F.busy=true;F.say=''}fixDraw();const c=(area||F.moved)&&PE.center()||F.mid,{L,bad,g}=await seek(q,c,{day:F.day,area:area?PE.bounds():null,quick:quick&&gFind()});if(FX!==F||F.no!==no)return;
  F.busy=false;F.res=L;F.goog=!!g;F.sel=-1;F.say=L.length?F.src==='new'?'Press the right one to add it.':'Press the right one to use it.':bad>1?'The map search isn\'t answering. Try again in a minute, or press the spot on the map.':area?`No “${q}” on this part of the map. Move the map and try again, or press the spot.`:'Nothing found. Try the town or street, or press the spot on the map.';fixDraw();if(!area&&L.some(r=>r.lat!=null))PE.fit();PE.draw();
}
// g is the Google place the pin came from. A spot you press yourself has none.
function fixSet(pt,move,g){const F=FX;F.pt={lat:+pt.lat.toFixed(5),lon:+pt.lon.toFixed(5)};F.g=g||'';F.gt=g?GF.now():0;if(move)PE.go(F.pt);PE.draw()}
// Puts a match in the name, kind and pin. A plain street address keeps the name you gave the place.
function fixFill(r){if(!$('fx-n').dataset.own&&(r.k||!$('fx-n').value.trim()))$('fx-n').value=r.n;if(r.k&&!(r.k==='poi'&&flat(r.n)===flat(FX.p.n)))$('fx-k').value=r.k;fixSet(r,true,r.g)}
// A match pressed in the list is saved at once. One pressed on the map only moves the pin, so you can look first.
async function fixTake(k){
  const F=FX;let r=F?.res?.[k];if(!r||F.wait)return;if(r.lat==null){F.wait=true;F.say='Getting its location';fixDraw();try{r=await gSpot(r)}catch(e){gfFail(e);if(FX===F){F.wait=false;$('fx-q').value=[r.n,r.a].filter(Boolean).join(', ');fixSearch()}return}if(FX!==F)return;F.wait=false}
  F.sel=k;fixFill(r);fixSave();
}
function fixPick(k){const r=FX.res[k];FX.sel=k;fixFill(r);FX.say=`Pin moved to ${r.n}. Save when it's right.`;fixDraw()}
async function fixPoi(id,p){
  const F=FX;if(!F||F.wait)return;F.moved=true;F.wait=true;F.say='Looking that up';fixSet(p);fixDraw();let r=null;try{r=await gById(id)}catch(e){gfFail(e)}if(FX!==F)return;F.wait=false;F.sel=-1;
  if(r){fixFill(r);F.say=`${r.n}. Save when it's right.`}else F.say='Google didn\'t name that place, so the pin is where you pressed.';fixDraw();
}
const undoDays=L=>{const W=L.map(id=>{const e=HUB.log[id];return [id,cl(e)]});return async()=>{await hubMany(W.map(([id,e])=>['log',id,{...cl(HUB.log[id]||e),places:cl(e.places),parks:[...e.parks],bed:e.bed?cl(e.bed):null}]));render()}};
const withPark=(parks,o)=>{const k=parkAt(o);return k&&!parks.includes(k)?[...parks,k]:parks};
async function fixSave(){
  const F=FX;if(!F||F.wait)return;const n=$('fx-n').value.trim();if(!n){$('fx-err').textContent='Give the place a name.';return}
  const old=F.p,o={n:str(n,80),c:$('fx-k').value,lat:F.pt?F.pt.lat:null,lon:F.pt?F.pt.lon:null,...(F.pt&&F.g?{g:F.g,gt:F.gt}:{})},mk1=(q,text)=>{const nq=q.q||(flat(n)!==flat(q.n)&&text&&findName(plainTxt(text),q.n)>=0?q.n:'');return {...o,...(nq&&flat(nq)!==flat(n)?{q:nq}:{})}};
  if(F.put){const put=F.put;fixClose();put(o);return}
  if(F.src==='plan'){const D=dayNow();fixClose();if(D&&D.r.s.x?.[F.p.i]){putX(D.r.s.k,F.p.i,{n:o.n,c:o.c,lat:o.lat,lon:o.lon,g:o.g||'',gt:o.gt||0});toast(o.n+' saved.',true)}return}
  const mine=F.src==='form'?form.places:HUB.log[F.src]?.places||[];if(mine.some(q=>q.n===o.n&&q.n!==old.n)){$('fx-err').textContent=o.n+' is already on this day.';F.say='';fixDraw();return}
  if(F.src==='form'){form.places[F.i]=mk1(form.places[F.i],$('l-text').value);formDirty();spotRows();fixClose();return}
  const e=HUB.log[F.src],j=e?e.places.findIndex(q=>q.n===old.n):-1;if(j<0){fixClose();toast('That place is no longer on this day.');return}
  const near=(a,b)=>a===b||a.length>4&&b.length>4&&(a.includes(b)||b.includes(a)),same1=near(flat(n),flat(old.n)),all=F.twin.length&&$('fx-twc').checked&&(same1||$('fx-twc').dataset.own)?F.twin.filter(id=>HUB.log[id]):[],back=undoDays([e.id,...all]),P=[...e.places];P[j]=mk1(P[j],e.text);fixClose();
  await hubMany([['log',e.id,{...e,places:P,...(isBed(e,old)?{bed:{...o,c:bedKind(o)}}:{}),parks:withPark(e.parks,o)}],...all.map(id=>{const x=HUB.log[id];return ['log',id,{...x,places:x.places.map(q=>flat(q.n)===flat(old.n)?mk1(q,x.text):q)}]})]);
  render();toast(`${same1?n+' is updated':old.n+' changed to '+n}${all.length?`, on ${all.length+1} days`:''}.`,back);
}
// Moves a stop to another day of the trip, marks it as where you slept, or takes it off
const dayNew=(date,trip)=>({id:'e'+uid()+uid(),date,title:'',text:'',parks:[],place:'',places:[],lat:null,lon:null,trip,by:who(),photos:[]});
async function fixDay(to){
  const F=FX,e=HUB.log[F?.src],j=e?e.places.findIndex(q=>q.n===F.p.n):-1;if(j<0)return;const id=homeOf(e),p=e.places[j],was=cl(e),had=to&&dayDoc(to,id),t=to?cl(had||dayNew(to,id)):null;
  if(t?.places.some(q=>q.n===p.n)){$('fx-err').textContent=p.n+' is already on that day.';$('fx-day').value=e.date;return}fixClose();const v={...e,places:e.places.filter((_,k)=>k!==j),...(isBed(e,p)?{bed:null}:{})};if(t){t.places=[...t.places,p];t.parks=withPark(t.parks,p)}
  await hubMany([['log',e.id,filled(v)?v:null],...(t?[['log',t.id,t]]:[])]);render();toast(to?`${p.n} moved to ${md(toD(to))}.`:p.n+' removed.',async()=>{await hubMany([['log',was.id,was],...(t?[['log',t.id,had?{...cl(HUB.log[t.id]||t),places:cl(HUB.log[t.id]||t).places.filter(q=>q.n!==p.n)}:null]]:[])]);render()});
}
async function fixBed(){
  const F=FX,e=HUB.log[F?.src],p=e?.places.find(q=>q.n===F.p.n);if(!p)return;const back=undoDays([e.id]);fixClose();const {q,...b}=p;await hubSet('log',e.id,{...e,bed:{...b,c:bedKind(b)}});render();toast(`You slept at ${p.n}.`,back);
}
const fixClose=()=>{FX=null;clearTimeout(fxT);$('xdlg').close()};
function fixClick(b,D){
  if(D.fixat){const i=D.fixat.indexOf('|'),e=HUB.log[D.fixat.slice(0,i)],k=e?.places.findIndex(p=>p.n===D.fixat.slice(i+1));if(k>=0)fixOpen(e.id,k,true);return true}
  if(D.fixit!==undefined){const L=dayItems(dayNow()).filter(x=>!bed(x)),k=L.findIndex(x=>x.i===D.fixit);if(k>=0)fixOpen('plan',k);return true}
  if(D.fixspot!==undefined){fixOpen('form',+D.fixspot);return true}if(D.xres!==undefined){fixTake(+D.xres);return true}if(D.emz==='s'){fixSearch(true);return true}if(D.emz){if(+D.emz)PE.zoom(+D.emz);else{PE.fit();PE.draw()}return true}return false;
}
const FXACT={'fx-go':()=>fixSearch(),'fx-save':()=>fixSave(),'fx-cancel':()=>fixClose(),'fx-rm':()=>fixDay(''),'fx-bed':()=>fixBed(),'fx-key':()=>{fixClose();gopen()}};
let fxT;function fixInit(){$('fx-n').addEventListener('input',e=>{e.target.dataset.own='1'});$('fx-twc').addEventListener('change',e=>{e.target.dataset.own='1'});$('fx-day').addEventListener('change',e=>fixDay(e.target.value));
  $('fx-q').addEventListener('input',e=>{clearTimeout(fxT);const v=e.target.value.trim(),G=gFind();if(ptOf(v)||v.length>(G?1:3)&&!/^https?:/i.test(v))fxT=setTimeout(()=>{if(FX&&$('fx-q').value.trim()===v)fixSearch(false,true)},G?230:650)});$('fx-q').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(fxT);fixSearch()}});$('xdlg').addEventListener('cancel',()=>FX=null)}
// The map in the window. Google's own when it's on, kept between openings. Otherwise the same sliding map as Where to stay.
const PE=Object.assign(Object.create(SM),{el:null,mode:'o',v:null,mt:0,raf:0,gel:null,
  frame:'<button class="b sm sph" type="button" data-emz="s">Search this area</button><div class="mz"><button class="b" type="button" data-emz="1.8" aria-label="Zoom in">+</button><button class="b" type="button" data-emz=".55" aria-label="Zoom out">−</button><button class="b" type="button" data-emz="0">Fit all</button></div>',
  mount(){
    const h=$('xmap');if(!gLive()&&gkey())gAuto();let d;
    if(gLive()&&(this.gel||this.google())){this.mode='g';d=this.el=this.gel}
    else{d=document.createElement('div');if(GS.busy){d.className='smp';d.innerHTML='<p class="m" style="padding:14px">Loading the map</p>';this.el=null}else{this.mode='o';this.el=d;d.className='smp o';this.osm();d.querySelector('svg').setAttribute('aria-label','Map. Press to place the pin.')}}
    if(h!==d)h.replaceWith(d);d.id='xmap';if(FX)fixDraw();requestAnimationFrame(()=>{if(!FX||!this.el)return;this.fit();this.draw()})},
  up(){if(FX&&$('xdlg').open&&(this.mode!=='g'||!this.el))this.mount()},
  google(){const el=document.createElement('div');el.className='smp g';el.innerHTML='<div class="gmb"></div>'+this.frame;const g=gNew(el.firstChild,{clickableIcons:true,gestureHandling:'greedy',draggableCursor:'crosshair'});if(!g)return false;this.gel=el;this.g=g;
    this.ov=gLayer(g,el.firstChild,xy=>this.svg(xy),e=>{const p=e.target.closest('[data-xpin]');if(!p)return false;fixPick(+p.dataset.xpin);return true});
    g.addListener('dragend',()=>{if(FX)FX.moved=true});g.addListener('click',e=>{if(!FX)return;const p={lat:e.latLng.lat(),lon:e.latLng.lng()};if(e.placeId){e.stop?.();fixPoi(e.placeId,p)}else this.tap(p)});return true},
  center(){const b=this.bounds();return b&&{lat:(b.s+b.n)/2,lon:(b.w+b.e)/2}},
  go(p){if(!this.el)return;if(this.mode==='g'){this.g.panTo({lat:p.lat,lng:p.lon});if((this.g.getZoom()||0)<13)this.g.setZoom(15);return}if(!this.v)return;const c=wx(p);this.v.x=c[0];this.v.y=c[1];this.v.k=Math.max(this.v.k,256*2**15)},
  fit(){if(!this.el||!FX)return;const F=FX,R=(F.res||[]).filter(r=>r.lat!=null),R1=R.filter(r=>r.d<60),L=[...(R1.length?R1:R).slice(0,6),...(F.pt?[F.pt]:[]),...(!R.length&&F.day.length?F.day.filter(d=>crow(d,F.pt||F.near)<25).slice(0,4):[])];if(!L.length)L.push(F.near);if(this.mode==='g'){gFit(this.g,L,54);return}const W=this.el.clientWidth||500,H=this.el.clientHeight||300,A=L.map(wx),x=A.map(a=>a[0]),y=A.map(a=>a[1]),x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y),y1=Math.max(...y);this.v={x:(x0+x1)/2,y:(y0+y1)/2,k:Math.min((W-90)/Math.max(x1-x0,1e-9),(H-100)/Math.max(y1-y0,1e-9),256*2**15)}},
  moved(){},card(){},pick(e){const g=e.target.closest('[data-xpin]');if(g)fixPick(+g.dataset.xpin)},
  tap(p){if(FX.wait)return;FX.moved=true;FX.sel=-1;FX.say='Pin moved. Save when it\'s right.';fixSet(p);fixDraw()},
  svg(xy){const F=FX;if(!F)return '';let h=F.day.map(d=>{const [a,b]=xy(d);return `<g pointer-events="none"><circle cx="${a}" cy="${b}" r="6" fill="#8a8f86" stroke="#fffdf6" stroke-width="2"/><text x="${a+10}" y="${b+4}" class="pet">${E(d.n)}</text></g>`}).join('');
    h+=(F.res||[]).map((r,k)=>{if(F.sel===k||r.lat==null)return '';const [a,b]=xy(r);return `<g class="spn" data-xpin="${k}" role="button" aria-label="${E(r.n)}"><circle cx="${a}" cy="${b}" r="16" fill="transparent"/><circle cx="${a}" cy="${b}" r="11" fill="#fffdf6" stroke="#b9472f" stroke-width="2.5"/><text x="${a}" y="${b+4.5}" text-anchor="middle" font-size="13" font-weight="700" fill="#1f2a24">${k+1}</text></g>`}).reverse().join('');
    if(F.pt){const [a,b]=xy(F.pt);h+=`<g pointer-events="none"><path d="M${a} ${b}c-4-9-12-13-12-22a12 12 0 0 1 24 0c0 9-8 13-12 22z" fill="#b9472f" stroke="#fffdf6" stroke-width="2.5"/><circle cx="${a}" cy="${b-22}" r="4.5" fill="#fffdf6"/></g>`}return h}
});
