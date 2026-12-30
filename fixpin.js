// Correcting where a logged place is. Search for it by name or address, choose the right match, or press the exact spot on the map.
// Routes and miles for the day are worked out again from the new point.
let FX=null;
function fixOpen(src,i){
  const PD0=src==='plan'?dayNow():null,PI=PD0&&dayItems(PD0).filter(x=>!bed(x)),e=src==='form'||PD0?null:HUB.log[src],P=PI||(e?e.places:form?.places),p=P?.[i];if(!p)return;const day=P.map((x,k)=>({...x,k})).filter(x=>x.k!==i&&x.lat!==null),K=PD0?PARKS[PD0.r.s.id]?PD0.r.s.id:'':e?.parks[0]||form?.parks?.[0];
  const near=p.lat!==null?p:day.sort((a,b)=>Math.abs(a.k-i)-Math.abs(b.k-i))[0]||(PD0?{lat:PD0.r.s.lat,lon:PD0.r.s.lon,n:PD0.r.s.n}:e||form?dayKnown(e?.trip||$('l-trip').value,e?.date||$('l-date').value||today()).near:null)||PARKS[K]||PTS.home;
  const twin=e?entries().filter(o=>o.id!==e.id&&o.places.some(q=>flat(q.n)===flat(p.n)&&(q.lat===p.lat&&q.lon===p.lon||q.lat===null))):[];
  // A wrong pin can be far away, so searches start between the stops before and after this one
  const a=[...day].reverse().find(x=>x.k<i),b=day.find(x=>x.k>i),mid=a&&b?crow(a,b)<250?between(a,b,.5):a:a||b||near;
  fixShow({src,i,p:{...p},day,mid:{lat:mid.lat,lon:mid.lon},near:{lat:near.lat,lon:near.lon},pt:p.lat!==null&&p.lat!==undefined?{lat:p.lat,lon:p.lon}:null,twin:twin.map(o=>o.id)},twin);
}
// A place that isn't on the trip yet: the same window, with the matches for what you typed already listed
const pickNew=(n,{near,day,kind,put})=>fixShow({src:'new',put,p:{n,c:kind||'poi',lat:null,lon:null},day:day.map((x,k)=>({...x,k})),mid:{lat:near.lat,lon:near.lon},near:{lat:near.lat,lon:near.lon},pt:null,twin:[]},[]);
function fixShow(F,twin){
  FX={moved:false,res:null,sel:-1,busy:false,say:'',q:F.p.n,...F};const p=F.p,add=F.src==='new';$('xt2').textContent=add?'Add a place':'Fix this place';
  $('fx-n').value=p.n;delete $('fx-n').dataset.own;$('fx-k').innerHTML=kindOpts(p.c);$('fx-q').value='';$('fx-err').textContent='';$('fx-tw').hidden=!twin.length;$('fx-twt').textContent=twin.length?`Also fix it on ${twin.length===1?longDate(toD(twin[0].date)):twin.length+' other days'}`:'';$('fx-twc').checked=true;fixDraw();$('xdlg').showModal();$('xdlg').scrollTop=0;
  const h=$('xmap');const d=document.createElement('div');d.id='xmap';h.replaceWith(d);PE.start(d);if(HOSTED)$('fx-say').textContent='Search works on your own site. Here you can still press the map.';else if(p.n)fixSearch();else if(!TOUCH.matches)$('fx-q').focus();
}
function fixDraw(){
  const F=FX;$('fx-say').textContent=F.busy?'Searching':F.say||(F.pt||!F.p.n?'':'This place has no pin yet.');$('fx-go').disabled=F.busy;$('fx-save').textContent=F.src==='new'?F.pt?'Add this place':'Add without a location':F.pt?'Save this spot':'Save without a location';$('fx-save').classList.toggle('go',!!F.pt);const q=$('fx-q').value.trim()||F.q;$('fx-gm').href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q||'places');
  $('fx-out').innerHTML=F.res?.length?F.res.map((r,k)=>`<li><button type="button" class="xr${F.sel===k?' on':''}" data-xres="${k}" aria-pressed="${F.sel===k}"><i>${k+1}</i><span><b>${E(r.n)}</b><span>${E(r.a||'No street address')}</span><small>${E(milesFrom(r))}</small></span></button></li>`).join(''):'';
}
const fixAddr=p=>[[p.housenumber,p.street].filter(Boolean).join(' '),p.city||p.town||p.county||'',p.state||''].filter(Boolean).join(', ');
async function fixSearch(area){
  const F=FX,q=$('fx-q').value.trim()||F?.q;if(!F||!q)return;const pt=ptOf(q);
  if(pt){F.res=null;F.sel=-1;F.no=(F.no||0)+1;F.busy=false;if(pt.n&&F.src==='new'&&!$('fx-n').dataset.own)$('fx-n').value=pt.n;fixSet(pt,true);F.say='Pin set from that link or those coordinates.';fixDraw();return}
  if(/^https?:/i.test(q)){F.say=shortMap(q)?'That short link hides the location. Open it, then copy the coordinates or the full address from the browser and paste that here.':'There\'s no location in that link. Paste coordinates, or a full Google Maps or Apple Maps link.';fixDraw();return}
  if(noLook()){F.say=HOSTED?'Search works on your own site. Press the map to set the spot.':'You\'re offline. Press the map to set the spot.';fixDraw();return}
  const no=F.no=(F.no||0)+1;F.q=q;F.busy=true;F.say='';fixDraw();const c=(area||F.moved)&&PE.center()||F.mid,{L,bad}=await seek(q,c,{day:F.day,area:area?PE.bounds():null});if(FX!==F||F.no!==no)return;
  F.busy=false;F.res=L;F.sel=-1;F.say=L.length?'Choose the right one, or press the exact spot on the map.':bad>1?'The map search isn\'t answering. Try again in a minute, or press the spot on the map.':area?`No “${q}” on this part of the map. Move the map and try again, or press the spot.`:'Nothing found. Try the town or street, move the map and search there, or press the spot.';fixDraw();if(!area)PE.fit();PE.draw();
}
function fixSet(pt,move){FX.pt={lat:+pt.lat.toFixed(5),lon:+pt.lon.toFixed(5)};if(move)PE.go(FX.pt);PE.draw()}
function fixPick(k){const r=FX.res[k];FX.sel=k;if(FX.src==='new'&&!$('fx-n').dataset.own)$('fx-n').value=r.n;if(r.k&&FX.p.c==='poi')$('fx-k').value=r.k;FX.say=`Pin moved to ${r.n}. Press the map to fine-tune it, then save.`;fixSet(r,true);fixDraw()}
async function fixSave(){
  const F=FX;if(!F)return;const n=$('fx-n').value.trim();if(!n){$('fx-err').textContent='Give the place a name.';return}
  const old=F.p,mk1=(q,text)=>{const nq=q.q||(flat(n)!==flat(q.n)&&text&&findName(plainTxt(text),q.n)>=0?q.n:'');return {n:str(n,80),c:$('fx-k').value,lat:F.pt?F.pt.lat:null,lon:F.pt?F.pt.lon:null,...(nq&&flat(nq)!==flat(n)?{q:nq}:{})}};
  if(F.src==='new'){const o={n:str(n,80),c:$('fx-k').value,lat:F.pt?F.pt.lat:null,lon:F.pt?F.pt.lon:null},put=F.put;fixClose();put(o);return}
  if(F.src==='plan'){const w=mk1({n:F.p.n},''),D=dayNow();fixClose();if(D&&D.r.s.x?.[F.p.i]){putX(D.r.s.k,F.p.i,{n:w.n,c:w.c,lat:w.lat,lon:w.lon});toast(w.n+' is in the right spot now.',true)}return}
  if(F.src==='form'){form.places[F.i]=mk1(form.places[F.i],$('l-text').value);formDirty();spotRows();fixClose();return}
  const e=HUB.log[F.src],j=e?e.places.findIndex(q=>q.n===old.n):-1;if(j<0){fixClose();toast('That place is no longer on this day.');return}
  const P=[...e.places];P[j]=mk1(P[j],e.text);const all=F.twin.length&&$('fx-twc').checked?F.twin:[];fixClose();await hubSet('log',e.id,{...e,places:P});
  for(const id of all){const o=HUB.log[id];if(!o)continue;await hubSet('log',id,{...o,places:o.places.map(q=>flat(q.n)===flat(old.n)?mk1(q,o.text):q)})}
  render();toast(`${n} is in the right spot now${all.length?`, on ${all.length+1} days`:''}. The route and miles update to match.`);
}
const fixClose=()=>{FX=null;$('xdlg').close()};
function fixClick(b,D){
  if(D.fixat){const i=D.fixat.indexOf('|'),e=HUB.log[D.fixat.slice(0,i)],k=e?.places.findIndex(p=>p.n===D.fixat.slice(i+1));if(k>=0)fixOpen(e.id,k);return true}
  if(D.fixit!==undefined){const L=dayItems(dayNow()).filter(x=>!bed(x)),k=L.findIndex(x=>x.i===D.fixit);if(k>=0)fixOpen('plan',k);return true}
  if(D.fixspot!==undefined){fixOpen('form',+D.fixspot);return true}if(D.xres!==undefined){fixPick(+D.xres);return true}if(D.emz==='s'){fixSearch(true);return true}if(D.emz){if(+D.emz)PE.zoom(+D.emz);else{PE.fit();PE.draw()}return true}return false;
}
const FXACT={'fx-go':()=>fixSearch(),'fx-save':()=>fixSave(),'fx-cancel':()=>fixClose()};
let fxT;function fixInit(){$('fx-n').addEventListener('input',e=>{e.target.dataset.own='1'});$('fx-q').addEventListener('input',e=>{clearTimeout(fxT);const v=e.target.value.trim();if(ptOf(v)||v.length>3&&!/^https?:/i.test(v))fxT=setTimeout(()=>{if(FX&&$('fx-q').value.trim()===v)fixSearch()},650)});$('fx-q').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();fixSearch()}});$('xdlg').addEventListener('cancel',()=>FX=null)}
// The map in the window: the same sliding map as Where to stay, with one pin you can place
const PE=Object.assign(Object.create(SM),{el:null,mode:'o',v:null,mt:0,raf:0,
  frame:'<button class="b sm sph" type="button" data-emz="s">Search this area</button><div class="mz"><button class="b" type="button" data-emz="1.8" aria-label="Zoom in">+</button><button class="b" type="button" data-emz=".55" aria-label="Zoom out">−</button><button class="b" type="button" data-emz="0">Fit all</button></div>',
  start(h){this.el=h;h.className='smp o';this.osm();h.querySelector('svg').setAttribute('aria-label','Map. Press to place the pin.');requestAnimationFrame(()=>{this.fit();this.draw()})},
  center(){const b=this.bounds();return b&&{lat:(b.s+b.n)/2,lon:(b.w+b.e)/2}},
  go(p){const c=wx(p);this.v.x=c[0];this.v.y=c[1];this.v.k=Math.max(this.v.k,256*2**15)},
  fit(){const F=FX,R=F.res||[],R1=R.filter(r=>r.d<60),L=[...(R1.length?R1:R).slice(0,6),...(F.pt?[F.pt]:[]),...(!F.res&&F.day.length?F.day.filter(d=>crow(d,F.pt||F.near)<25).slice(0,4):[])];if(!L.length)L.push(F.near);const W=this.el.clientWidth||500,H=this.el.clientHeight||300,A=L.map(wx),x=A.map(a=>a[0]),y=A.map(a=>a[1]),x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y),y1=Math.max(...y);this.v={x:(x0+x1)/2,y:(y0+y1)/2,k:Math.min((W-90)/Math.max(x1-x0,1e-9),(H-100)/Math.max(y1-y0,1e-9),256*2**15)}},
  moved(){},card(){},pick(e){const g=e.target.closest('[data-xpin]');if(g)fixPick(+g.dataset.xpin)},
  tap(p){FX.moved=true;FX.sel=-1;FX.say='Pin moved. Save when it\'s right.';fixSet(p);fixDraw()},
  svg(xy){const F=FX;if(!F)return '';let h=F.day.map(d=>{const [a,b]=xy(d);return `<g pointer-events="none"><circle cx="${a}" cy="${b}" r="6" fill="#8a8f86" stroke="#fffdf6" stroke-width="2"/><text x="${a+10}" y="${b+4}" class="pet">${E(d.n)}</text></g>`}).join('');
    h+=(F.res||[]).map((r,k)=>{if(F.sel===k)return '';const [a,b]=xy(r);return `<g class="spn" data-xpin="${k}" role="button" aria-label="${E(r.n)}"><circle cx="${a}" cy="${b}" r="16" fill="transparent"/><circle cx="${a}" cy="${b}" r="11" fill="#fffdf6" stroke="#b9472f" stroke-width="2.5"/><text x="${a}" y="${b+4.5}" text-anchor="middle" font-size="13" font-weight="700" fill="#1f2a24">${k+1}</text></g>`}).reverse().join('');
    if(F.pt){const [a,b]=xy(F.pt);h+=`<g pointer-events="none"><path d="M${a} ${b}c-4-9-12-13-12-22a12 12 0 0 1 24 0c0 9-8 13-12 22z" fill="#b9472f" stroke="#fffdf6" stroke-width="2.5"/><circle cx="${a}" cy="${b-22}" r="4.5" fill="#fffdf6"/></g>`}return h}
});
