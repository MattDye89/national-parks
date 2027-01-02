// Google's maps and roads, wherever the site draws a route.
// The key lives in the shared settings behind your sign-in, so every device either of you signs in on has it. It's never in the public code, a backup or a share link.
// Google's terms don't let its roads be stored, so they're asked for again on each visit. With no key, no signal, or inside Claude, everything falls back to OpenStreetMap.
const GS={on:false,busy:false,bad:'',cap:{maps:3000,routes:2000}},gkey=()=>SET.gkey||gget(GK),GR={},gNo=new Set();
// Counts what this device asks Google for each month and stops well before the free allowance runs out
function gUse(k){const m=today().slice(0,7);let v={};try{v=JSON.parse(gget('parks27gm')||'{}')}catch{}if(v.m!==m)v={m,maps:0,routes:0};if((v[k]||0)>=GS.cap[k])return false;v[k]=(v[k]||0)+1;gset('parks27gm',JSON.stringify(v));return true}
const gLive=()=>GS.on&&navigator.onLine;
async function gAuto(){
  const k=gkey();if(GS.on||GS.busy||HOSTED||!k||!navigator.onLine||GS.bad===k)return;GS.busy=true;
  try{await gload(k);const [a,c]=await Promise.all(['maps','routes'].map(x=>google.maps.importLibrary(x)));lib={...a,...c};if(GS.bad===k)throw 0;GS.on=ROADS.on=true;ROADS.down='';GS.busy=false;roadsFoot();render(true);PE.up();clearTimeout(gFresh.t);gFresh.t=setTimeout(gFresh,9000)}
  catch{GS.busy=false;GS.bad=k;roadsFoot();nextRoad();PE.up()}
}
addEventListener('online',()=>{if(!GS.on)GS.bad='';gAuto()});
function gSave(){
  const k=$('gkey').value.trim();if(!/^[\w-]+$/.test(k)){toast('Paste your Google Maps key first.');return}const had=GS.on&&(gkey()!==k||(SET.gmid||'')!==$('gmid').value.trim()),m=$('gmid').value.trim();if(m&&!/^[\w-]{6,60}$/.test(m)){toast('That doesn\'t look like a map ID.');return}SET.gmid=m;GS.bad=SP.bad=GF.bad=GF.why='';SP.key='';
  if(live){SET.gkey=k;gset(GK,'')}else gset(GK,k);save('settings');$('gdlg').close();
  toast(had?'Saved. Reload the page to start using it.':live?'Key saved for both of you, on every device.':'Key saved on this device. Sign in and it can be shared with every device.');render();gAuto();
}
function gShare(){const k=gget(GK);if(!live||!k)return;SET.gkey=k;gset(GK,'');save('settings');toast('Google maps now work wherever either of you signs in.');render()}
// Offered once, where a key was pasted into this browser before keys were shared
const gShareBox=()=>live&&!SET.gkey&&gget(GK)?`<div class="cbox on wh"><div><h3>Use Google on every device</h3><p>Your Google key is only in this browser. Move it to your shared settings and it works wherever either of you signs in.</p></div><button class="b go" id="gshr">Share it</button></div>`:'';
function gstop(del){
  gm=null;ov=null;GS.on=ROADS.on=false;over=[];GD.splice(0);for(const k in GB)delete GB[k];WM.el=null;$('gmap').innerHTML='';document.querySelectorAll('.umw .gbig').forEach(x=>x.remove());document.querySelectorAll('.umw>svg[hidden]').forEach(x=>x.removeAttribute('hidden'));
  if(del){gset(GK,'');if(SET.gkey){SET.gkey='';save('settings')}}if($('gdlg').open)$('gdlg').close();roadsFoot();render(true);if(del)toast('Key removed. Reload the page before using a different one.')}
window.gm_authFailure=()=>{GS.bad=gkey();gstop(false);if(!SP.bad){SP.bad='google';SP.key='';SP.busy=false;stayDraw()}toast('Google rejected the key. Check its restrictions, billing and enabled APIs.')};

/* ---------- roads ---------- */
// Miles, hours and the line for each drive between the points given, or null when there's no road
async function gRoute(P){
  if(!gUse('routes'))throw Error('OVER_CAP');const ll=p=>({lat:p.lat,lng:p.lon}),{routes}=await lib.Route.computeRoutes({origin:ll(P[0]),destination:ll(P.at(-1)),intermediates:P.slice(1,-1).map(p=>({location:ll(p)})),travelMode:'DRIVING',...mods(),fields:['legs']}),L=routes?.[0]?.legs;
  return L&&L.length===P.length-1?L.map(g=>({mi:g.distanceMeters/1609.344,hr:g.durationMillis/36e5,path:g.path})):null;
}
const gPts=A=>(A||[]).map(p=>({lat:typeof p.lat==='function'?p.lat():p.lat,lon:typeof p.lng==='function'?p.lng():p.lng}));
const gWant=k=>gLive()&&!ROADS.down&&!GR[k]&&!gNo.has(k);
// Asks Google for one day's drive. True means it answered and the other road service isn't needed.
async function gDayRoad(k){
  if(!gWant(k))return false;const P=k.split(';').map(x=>{const [lon,lat]=x.split(',').map(Number);return {lat,lon}});
  try{const L=await gRoute(P);if(!L){gNo.add(k);return false}GR[k]={m:+L.reduce((n,g)=>n+g.mi,0).toFixed(1),l:L.map(g=>[g.mi,g.hr]),L:L.flatMap(g=>gPts(g.path))};if(GR[k].L.length<2)GR[k].L=P;return true}catch(e){const d=roadsDown(e);d?ROADS.down=d:gNo.add(k);return false}
}
// The road between two places on a plan, as a list of points
function legLine(a,b){
  const g=ROADS.on&&ROADS.leg[rk(a,b)],q=g?.path&&(g.pts??=gPts(g.path));if(q?.length>1)return q;const x=RT[rkey([a,b])];return x?.g?unline(x.g):null;
}
const wantLegs=t=>{if(!gkey()||GS.bad||ROADS.down)wantRoads(segs(t).filter(x=>!x.air).map(x=>[x.a,x.b]))};

/* ---------- maps ---------- */
// Google draws these maps itself, sharp at every zoom level, the way its own site does. Colors set in code don't work on that kind of map,
// so a look of your own is made in Google Cloud and switched on here with its map ID.
const GSKIN=()=>[...['poi.business','poi.medical','poi.school','poi.government','poi.place_of_worship','transit','administrative.land_parcel','administrative.neighborhood'].map(f=>({featureType:f,stylers:[{visibility:'off'}]})),{featureType:'landscape.natural.landcover',elementType:'geometry',stylers:[{color:GC.land}]},{featureType:'water',elementType:'geometry',stylers:[{color:GC.sea}]},{featureType:'road.local',elementType:'labels',stylers:[{visibility:'off'}]},{featureType:'administrative.province',elementType:'geometry.stroke',stylers:[{visibility:'on'},{color:GC.edge},{weight:1.2}]}];
const gOpts=o=>({center:{lat:38.6,lng:-96},zoom:4,renderingType:'VECTOR',...(SET.gmid?{mapId:SET.gmid}:{}),disableDefaultUI:true,keyboardShortcuts:false,clickableIcons:false,tiltInteractionEnabled:false,headingInteractionEnabled:false,gestureHandling:matchMedia('(pointer:fine)').matches?'greedy':'cooperative',...o});
const gNew=(el,o={})=>gUse('maps')?new lib.Map(el,gOpts(o)):null;
// The site's colors, ready to import as a map style in Google Cloud
const gSkin=async()=>{try{await navigator.clipboard.writeText(JSON.stringify(GSKIN(),null,1));toast('Colors copied. Paste them into the JSON tab in Google Cloud.')}catch{toast('This browser didn\'t allow copying. Try again from a computer.')}};
// Our own drawing on top of a Google map. paint gets a function that turns a place into a spot on the screen.
function gLayer(g,el,paint,press){
  const o=new google.maps.OverlayView(),s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('class','glayer');
  s.addEventListener('click',e=>{if(press(e)){e.stopPropagation();e.preventDefault()}});o.onAdd=()=>{o.getPanes().overlayMouseTarget.append(s);google.maps.OverlayView.preventMapHitsFrom?.(s)};o.onRemove=()=>s.remove();
  o.draw=()=>{const pr=o.getProjection(),W=el.clientWidth,H=el.clientHeight;if(!pr||!W)return;const c=g.getCenter(),a=pr.fromLatLngToContainerPixel(c),d=pr.fromLatLngToDivPixel(c);s.style.cssText=`position:absolute;left:${d.x-a.x}px;top:${d.y-a.y}px;width:${W}px;height:${H}px;overflow:visible`;s.innerHTML=paint(p=>{const q=pr.fromLatLngToContainerPixel(new google.maps.LatLng(p.lat,p.lon));return [q.x,q.y]},W,H)};
  o.setMap(g);g.addListener('idle',()=>o.draw());return o;
}
const gFit=(g,A,pad=44)=>{const x=A.map(p=>p.lon),y=A.map(p=>p.lat),m=.004;if(A.length)g.fitBounds({north:Math.max(...y)+m,south:Math.min(...y)-m,east:Math.max(...x)+m,west:Math.min(...x)-m},pad)};
const gPath=(L,xy)=>'M'+L.map(p=>xy(p).map(v=>v.toFixed(1)).join()).join('L');
const gLine=(L,xy)=>{const d=L.map(l=>gPath(l,xy)).join('');return d?`<g fill="none" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"><path d="${d}" stroke="#fffdf6" stroke-width="7"/><path d="${d}" stroke="#b9472f" stroke-width="3.8"/></g>`:''};

// Day maps share a few Google maps between them. One that has scrolled out of sight lends its map to the next.
const GD=[];
function gDay(el,d){
  if(!gLive())return false;const id=el.dataset.dm;let b=GD.find(x=>x.host===el)||GD.find(x=>x.id===id&&!x.host.isConnected)||GD.find(x=>!x.host.isConnected);
  if(!b&&GD.length>4){const far=x=>{const r=x.host.getBoundingClientRect();return Math.max(-r.bottom,r.top-innerHeight)};b=[...GD].sort((p,q)=>far(q)-far(p))[0];const h=b.host;h.replaceChildren();h._w=0;setTimeout(()=>dio?.observe(h))}
  if(!b){const box=document.createElement('div');box.className='gmb';const g=gNew(box);if(!g)return false;b={box,g,paint:()=>''};b.o=gLayer(g,box,(xy,W,H)=>b.paint(xy,W,H),e=>{const p=e.target.closest('.dpin');return p?pinClick(p):false});GD.push(b)}
  if(b.host!==el||!el.contains(b.box)){b.host=el;el.innerHTML='<span class="dcap" role="status" hidden></span>';el.prepend(b.box)}
  const Q=pins(d),L=d.runs.map(runLine),sig=id+Q.map(p=>p.lat+','+p.lon).join()+L.map(l=>l.length).join();
  b.paint=(xy,W,H)=>{const pos=Q.map(xy);spread(pos,23);return lvRoad(d.lv,gLine(L,xy),xy)+Q.map((p,i)=>pinSvg(p,pos[i])).reverse().join('')+(d.lv?lvDot(d.lv[0],xy):'')};if(b.sig!==sig){b.sig=sig;gFit(b.g,[...L.flat(),...Q])}b.id=id;b.o.draw();return true;
}
// The big map of a whole trip, in the Trip Log and the trip guide. el._g says what to draw.
const GB={};
function gBig(el,marks,tag){
  const G=el._g,w=el.parentElement;if(!G||!gLive()||!w)return false;let b=GB[el.id];
  if(!b){const box=document.createElement('div');box.className='gbig';const g=gNew(box,{zoomControl:true});if(!g)return false;b=GB[el.id]={box,g,paint:()=>''};
    b.o=gLayer(g,box,(xy,W,H)=>b.paint(xy,W,H),e=>{const d=e.target.closest('.dot');if(!d)return false;const f=document.createElement('button');f.hidden=true;Object.assign(f.dataset,d.dataset);document.body.append(f);f.click();f.remove();return true})}
  if(b.box.parentElement!==w)w.prepend(b.box);el.setAttribute('hidden','');const z=$(el.id+'z');if(z)z.hidden=true;
  const runs=G.runs(),air=G.air||[],sig=G.id+marks.length+runs.map(r=>r.length).join();
  b.paint=(xy,W,H)=>{const box=[],lab=[],M=marks.map(m=>({...m,a:xy(m)})).sort((p,q)=>!!q.sm-!!p.sm);let h=(G.lv?lvWhole(G.lv,runs,gLine(runs,xy),xy):gLine(runs,xy))+(air.length?`<path d="${air.map(l=>gPath(l,xy)).join('')}" fill="none" stroke="#355a40" stroke-width="2.6" stroke-dasharray="1 7" stroke-linecap="round" pointer-events="none"/>`:'');
    for(const m of M){const [x,y]=m.a;box.push([x-m.r,y-m.r,x+m.r,y+m.r]);if(m.lab!==undefined&&x>0&&y>0&&x<W&&y<H)lab.push([m.a,m.n,m.lab]);h+=`<g class="dot" ${m.tag||tag}="${E(m.k)}" tabindex="0" role="button" aria-label="${E(m.al||m.n)}"><title>${E(m.al||m.n)}</title><circle cx="${x}" cy="${y}" r="${Math.max(m.r,14)}" fill="transparent"/><circle cx="${x}" cy="${y}" r="${m.r}" fill="${m.f}" stroke="${m.s||'var(--card)'}" stroke-width="2"/>${m.t?`<text class="no" x="${x}" y="${y+4.4}" style="font-size:12px">${m.t}</text>`:''}</g>`}
    return h+names(lab,box,1,[0,0,W,H],b.box)+(G.lv?lvDot(G.lv,xy):'')};
  if(b.sig!==sig){b.sig=sig;gFit(b.g,[...runs.flat(),...marks],56)}b.o.draw();return true;
}
