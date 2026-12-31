// The Park Service's own maps, the ones handed out at the entrance. They're in the public domain: nps.gov/carto
// Each line is a park, then its maps: id ~ width ~ height ~ size in KB ~ year ~ name. The first is the main one.
const PMAPS=Object.fromEntries(`acad|c1d90731-8b77-4740-9ed2-98f94298b986~1927~1638~537~2021~Mount Desert Island|132ea4e6-d44e-4b39-8b10-b0736881a693~1111~1017~88~2021~Schoodic Peninsula|d525b116-93e8-4dd9-b489-2f273b3bc39d~473~421~42~2018~Isle au Haut|1cd3d4aa-098b-47d3-94fd-85ff6f09dd95~695~444~70~2021~The area
arch|6aefc09f-6995-41df-abf6-54896840430d~1188~1596~546~2021~
badl|0dcec1e8-2033-4c6c-902e-0598aa07e7e7~2506~1699~993~2021~|9ab71c98-f48c-454e-8387-3e36325d9d45~1563~714~178~2017~Visitor center area
bibe|a1647b7e-fdee-4350-891a-afbd28331d1c~4934~4406~2134~2021~
bisc|17a58f6c-3201-460b-8dd7-e69be6860896~2550~2884~981~2024~
blca|4c4ee03f-0ebb-4650-8001-6cd07a6bf6f4~3512~2546~1360~2023~
brca|7f36e7a7-d1ef-4cea-95e4-3cff345c0574~770~2000~455~2024~|feff58c9-3be9-4588-86ff-4ebd1ba2367c~1752~3140~1003~2024~Visitor center area
cany|49148eb2-baad-4ae1-b862-49f696e41fb2~2505~3529~1882~2024~
care|21ef0a46-5097-4859-9acb-ec9d2c308358~2379~3374~2010~2021~
cave|12b41d3e-f951-4400-b970-9d562ef37b26~2544~2404~1223~2018~The caverns|e6e19d73-fae6-4968-8c44-331dd9378ab2~421~358~38~2018~Roads and entrances
chir|1bcf4da4-562e-49e6-aa29-8239949dc844~2000~1427~663~2023~
chis|08a73c40-c1ef-4ce9-9a36-03688678bd92~1720~2000~611~2018~
cong|30f2efb0-2dbd-4a61-bdfd-e18cb41cda1d~2439~1672~299~2022~
crla|207bace8-c27a-4a9c-b1c2-9239778b6d2d~5625~7646~8997~2012~
cuva|b33bd45b-7e9a-4e4c-91f4-59594f0be686~2090~4613~740~2021~
dena|0ad819c9-157f-4dc8-af40-a9de3755a0f6~2000~1948~1318~2025~|5b0a4f09-075e-460f-8473-126e92083158~1102~790~115~2022~Entrance area
deva|a5bcc3bf-7a8b-409d-88cc-3490c7866551~2472~3351~2121~2020~|405d365f-e6a4-4683-b3ba-26b666d0de9a~1654~1250~440~2017~Furnace Creek
drto|727a46d8-8e71-4e48-9807-4e4acd93c7c6~2523~2386~760~2018~
ever|5238bf1e-d52a-470d-89ef-56b18a95bdd6~3309~3043~2234~2025~
gaar|3617ecaa-71e3-4e27-a90e-b3cd74d4172f~2563~2156~1333~2018~
glac|9fe2fe28-43af-4574-8dde-2555a2657aca~2447~2725~2040~2022~|db889721-d4d6-438f-ad65-6d6a4da83c59~1148~1042~133~2022~Apgar|adbd50fe-87f5-4edc-a870-9a9cadad8bed~1152~1042~128~2022~Saint Mary|4b69e698-fad2-4969-b710-6c3e528be061~1147~1042~136~2022~Waterton Lakes
glba|78ae37a8-e3b9-4494-bc6e-36672b2659fa~2000~1633~841~2018~|b57a136b-1ea8-4067-914f-da5fd57eb0ab~3583~5431~4587~2012~Glacier Bay up close
grba|007eacbe-782f-4e20-b8d0-0f68c8f8e307~2447~2766~1047~2024~
grca|4f2c94ce-953a-4099-afae-49b7565484f4~6631~5018~5972~2015~|a2dfafee-a160-4433-bdb1-e044955bd1b1~5008~4448~4277~2016~South Rim|20b8cdf1-775e-41ad-87db-213a110328e0~4961~4691~6188~2016~North Rim|f055c405-23f6-41fe-9444-93dcd01a8de6~6318~8223~7144~2017~Hiking trails
grsa|1dd33a11-0d4a-41ef-afbe-5f8a9d7bec4a~2511~3251~1705~2022~
grsm|8410e7f4-0499-4e4e-802f-7bbdfb85b5fa~2000~1350~1011~2020~
grte|9f35789f-3f7d-447b-9fe7-cb4914e0b6e1~2569~2982~1792~2024~|205b955c-d28c-4425-b42c-db5cb9a27180~3081~3606~473~2018~Jenny Lake
gumo|885d9357-5685-442c-8290-03ba4cd09529~2000~1373~562~2022~
hale|b70421dc-88c0-4da8-b5a6-409578a6ba73~4672~3180~2214~2015~
havo|910dd491-61ff-4b9a-90c5-76e96c7f0872~4432~1938~1279~2023~|056c1e01-5854-4c77-9b04-08afc1e0db09~1683~821~223~2022~Kilauea|7c3b2378-0d18-4950-ab3b-9de0ff0c312f~594~802~118~2022~Kahuku
hosp|739704d3-a980-417e-8bf6-acb3af735f97~3680~2611~1288~2021~|7c0e0954-5914-49fd-bdb5-9f7666a26fe8~538~660~76~2021~Bathhouse Row
indu|eb29d4bb-8e29-4a88-9963-04d1b4d92d36~3363~1853~762~2020~
isro|04c7d59d-3a6d-44e7-aa70-850cbbe00b85~5347~3200~2831~2016~
jeff|4f0374c2-bb11-4748-aa12-8a55aa1eb43a~2940~2475~963~2018~
jotr|ea25e28b-aa66-41a1-93eb-f9801fdab78a~3480~2543~1716~2023~
katm|e2856dec-a502-4d6b-8ce7-a59010009df3~2000~1858~1042~2020~
kefj|baeb9d79-7a90-4669-9bfb-f491afef6e99~1972~1814~536~2019~|8a04665c-b580-43cb-9c0b-188a8012744d~2550~3300~1593~2012~Exit Glacier
kova|1d89e532-8c68-4e5b-bd4e-c786081f27fb~5700~5120~4103~2018~
lacl|8a7173c5-c0f0-4655-b842-a50cbabd8727~2000~1691~941~2019~
lavo|f678c479-177a-46dc-8f50-8f18b9701538~3308~1990~1228~2019~|505e912e-c58e-4029-9ed7-c8ac235e4507~1104~1233~225~2015~Manzanita Lake
maca|b04c5c0e-fe2e-4830-b99b-ef953e9796f0~2000~1388~621~2018~|b7b020c3-a5df-45b7-8943-bf16ddf3858f~1026~908~252~2018~Visitor center area
meve|e80aa16e-e64f-479d-a000-a4c19d19bb87~2550~1959~1190~2024~|994403a4-81cd-464d-affd-a3574b95d3cb~858~1189~142~2024~Chapin Mesa|c2ff66a8-42bf-4cde-ab44-6b90fbfd1b59~858~1189~153~2024~Wetherill Mesa|eb2b13da-1aa4-40b0-8b06-a8c1c85fbaa8~1149~1192~216~2024~Morefield
mora|fc0ae667-02bc-4613-9fd3-403aad3c33cc~2000~1470~874~2023~|e8d146a5-6e4f-4fae-aaeb-9c572435317a~3075~3300~1265~2018~Paradise trails|11b7c48c-197f-4ecd-a0ea-8939d7fdbf22~4500~2812~2497~2018~Carbon River trails
neri|c50bdefa-05fe-4e26-a554-66ad6b118ddd~2031~4365~2256~2022~
noca|0bce42a6-7aca-4193-8c8a-617f898da42a~2499~2584~1941~2018~|24d2d96a-a52e-4d89-a52d-a9e1f3d0d576~2000~1057~557~2020~Highway 20|ce27e761-25df-401b-9d6f-5aebf127f0d4~928~534~168~2018~Stehekin
npsa|14357be2-4ffc-4d0f-a38f-27bfda28b35f~2504~1713~673~2012~Tutuila|0e3794e8-0012-4706-9453-c570db38f886~2488~1713~307~2012~Manu'a Islands|58b16aee-da36-4476-8a1e-5dedb87267fb~1542~861~175~2012~All the islands
olym|d8dcb91a-4eba-467d-861f-16cf66c69272~3519~2501~2135~2021~
pefo|fbbdcfeb-ea75-4b7d-b352-434e3f91439c~2000~1627~608~2021~
pinn|245fbfaa-5bec-4d6e-a251-edac22cddb47~3451~2459~1511~2023~
redw|d8e193ab-a456-4534-bde4-04c5f71429d6~1819~2402~514~2018~
romo|4bc081d5-6c1f-4666-a865-128f68703615~2580~3013~2100~2025~
sagu|706ef799-bd6f-4fff-bda4-7c9d05581be8~2000~1522~338~2023~East side|896a5b98-90e0-4902-adf4-3ec8c3bab200~1835~2000~430~2023~West side
seki|dd2e2a37-1ec5-4f86-939c-4d37d9136657~1815~2000~883~2020~
shen|eefb165e-1c50-4cee-82ce-7fa63aa675cb~1264~3388~1065~2021~|182542cf-b34e-46a3-8df1-cfa6315f10eb~747~743~287~2013~Matthews Arm and Elkwallow|b8fb5d38-43e5-482b-9280-a69cf1ef473c~746~743~131~2013~Lewis Mountain|3a12a2d9-efdb-4057-abe1-d19bbaa1f408~746~743~189~2013~Loft Mountain
thro|0b9717f0-8f0b-490c-8af8-2f240995d5d5~4933~3225~2755~2020~South Unit|5f169c66-049e-4f55-8070-2b9c551c9e91~3685~2519~6613~2020~North Unit
viis|b30ea551-542f-40d0-a0dd-dacdd716f61c~3682~2040~991~2022~|c2124577-3079-4dec-96ff-963a2fd60164~760~1071~146~2022~Cruz Bay and Lind Point|6a19c8a8-34bf-4ba0-96f3-1977cc5d3520~546~826~83~2022~Hassel Island
voya|04a21afb-ad47-4ae9-a196-925699d75640~7103~5055~4149~2013~
whsa|1da1a6be-0621-4ac2-a69a-73305158dca2~4885~2906~2130~2020~
wica|b36e6786-5888-4dbc-905a-5bc895d46346~1867~1712~508~2021~|d3ccd12a-ba24-42a9-966e-9a6cb45cb66b~1652~1059~300~2021~Cave tours
wrst|43237bf4-4d5b-4e69-84f4-8e9e10e7bca2~2000~1935~1035~2019~
yell|dc30085e-3713-4a8f-856b-19ac1c566066~2537~2931~2030~2023~|e5ebe52c-c400-4e38-ab93-31f3215419a6~2543~408~312~2023~Popular areas
yose|c51f64fd-51dc-400e-b562-d02789c95933~3006~2945~1819~2023~|27d2a40e-1e0a-4148-b7fb-a82191fc67b3~2736~1161~653~2024~Yosemite Valley
zion|7b9188c0-d895-4d8c-acd2-e7df9a911c15~5075~4055~4324~2012~`.split('\n').map(l=>{const [k,...m]=l.split('|');return [k,m.map(x=>{const [id,w,h,kb,y,n]=x.split('~');return {id,w:+w,h:+h,kb:+kb,y,n}})]}));
const bmOf=k=>PMAPS[code(k)]||[],bmUrl=m=>`https://www.nps.gov/npgallery/GetAsset/${m.id}/proxyhires.jpg`,bmN=(k,m)=>m.n||PARKS[k].n,BMALL=Object.values(PMAPS).flat();
const bmHave=new Set(),bmBlob=new Map(),bmWait=new Map();let bmAll=null;
let bmRd=null;const bmReady=()=>bmRd??=(async()=>{if(HOSTED||!window.caches)return;try{for(const r of await (await caches.open('parks27-maps')).keys()){const m=r.url.match(/GetAsset\/([\w-]+)\/proxyhires/);if(m)bmHave.add(m[1])}}catch{}})();
// Phones can't hold the very largest pictures, so those few are made smaller before they're kept
const BMPX=22e6;
async function bmFit(b,m){if(m.w*m.h<=BMPX)return b;try{const k=Math.sqrt(BMPX/(m.w*m.h)),i=await createImageBitmap(b,{resizeWidth:Math.round(m.w*k),resizeQuality:'high'}),w=i.width,h=i.height,c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(i,0,0,w,h);i.close();const o=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.86));c.width=c.height=0;return o&&o.size>1e4?o:b}catch{return b}}
// Opening a map keeps it. After that it never needs a signal.
function bmGet(m){
  const u=bmUrl(m);if(bmWait.has(m.id))return bmWait.get(m.id);const p=(async()=>{
    let c=null;try{c=await caches.open('parks27-maps');const h=await c.match(u);if(h){bmHave.add(m.id);return await h.blob()}}catch{}
    if(!navigator.onLine)return null;let b=null;for(let i=0;i<2&&!b;i++)try{const a=new AbortController(),t=setTimeout(()=>a.abort(),90000);try{const r=await fetch(u,{signal:a.signal});if(r.ok){const x=await r.blob();if(/^image\//.test(x.type)&&x.size>1000)b=x}}finally{clearTimeout(t)}}catch{}
    if(!b)return null;b=await bmFit(b,m);try{await c.put(u,new Response(b,{headers:{'content-type':'image/jpeg'}}));bmHave.add(m.id)}catch(e){if(e?.name==='QuotaExceededError')bmGet.full=true}return b})();
  bmWait.set(m.id,p);p.finally(()=>bmWait.delete(m.id));return p;
}
async function bmSrc(m){if(bmBlob.has(m.id))return bmBlob.get(m.id);const b=await bmGet(m);if(!b)return '';if(bmBlob.has(m.id))return bmBlob.get(m.id);const u=URL.createObjectURL(b);bmBlob.set(m.id,u);if(bmBlob.size>8){const [a,x]=bmBlob.entries().next().value;if(a!==BMV.m?.id){URL.revokeObjectURL(x);bmBlob.delete(a)}}return u}

/* ---------- on the park's page ---------- */
function bmBox(k){
  const L=bmOf(k),m=L[0];if(!m)return '';const link=`<a href="https://www.nps.gov/${code(k)}/planyourvisit/maps.htm" target="_blank" rel="noopener">More maps on nps.gov</a>`;
  if(HOSTED)return `<section class="bmx"><h3>Official park map</h3><p class="m">The Park Service's map opens here on your own site. ${link}</p></section>`;
  const u=bmBlob.get(m.id),all=L.every(x=>bmHave.has(x.id));
  return `<section class="bmx"><div class="bmt"><h3>Official park map</h3><p class="m" id="bm-s">${bmSay(k)}</p></div>
  <button class="bmp${u?'':' wait'}" data-bm="${k}:0" aria-label="Open the official map of ${E(PARKS[k].n)}" style="aspect-ratio:${Math.max(.8,Math.min(2.4,m.w/m.h)).toFixed(3)}"><img data-bmi="${k}" alt="Official National Park Service map of ${E(PARKS[k].n)}"${u?` src="${u}"`:''}><span class="bmo">${m.n?E(m.n)+'. ':''}Press to open</span></button>
  <div class="row">${L.slice(1).map((x,i)=>`<button class="b sm" data-bm="${k}:${i+1}">${E(x.n)}</button>`).join('')}${L.length>1&&!all?`<button class="lk" data-bmk="${k}">Keep all ${L.length} offline</button>`:''}</div><p class="m">National Park Service, ${m.y}. ${link}</p></section>`;
}
const bmSay=k=>{const L=bmOf(k),n=L.filter(m=>bmHave.has(m.id)).length;return n===L.length?'Saved on this device':n?`${n} of ${L.length} saved on this device`:navigator.onLine?'Getting the map':'Not saved on this device yet. Open this page once with a signal.'};
async function bmMount(k){
  const i=document.querySelector(`#more img[data-bmi="${k}"]`);if(!i)return;await bmReady();if(!i.getAttribute('src')){const u=await bmSrc(bmOf(k)[0]);if(!i.isConnected){if(info===k&&u)bmMount(k);return}const b=i.closest('.bmp');b.classList.remove('wait');if(u)i.src=u;else{b.classList.add('none');b.querySelector('.bmo').textContent='The map didn\'t load. Press to try again'}}
  const s=$('bm-s');if(s&&info===k)s.textContent=bmSay(k);
}
async function bmKeep(L,on){let n=0;await bmReady();await pool(L,3,async m=>{if(bmAll?.stop&&on===bmTick||bmGet.full)return;if(!bmHave.has(m.id))await bmGet(m);n++;on?.(n)});return L.filter(m=>!bmHave.has(m.id)).length}

/* ---------- opened full screen ---------- */
// One finger slides, two fingers zoom, and a double press goes closer. The mouse wheel zooms too.
const BMV={m:null,k:'',i:0,x:0,y:0,s:1,P:new Map(),g:null,
  size(){const h=$('bm-b');return [h.clientWidth,h.clientHeight]},min(){const [W,H]=this.size();return Math.min(W/this.w,H/this.h)},
  draw(){const [W,H]=this.size(),lo=this.min(),hi=Math.max(lo*2,2.5);this.s=Math.max(lo,Math.min(hi,this.s));const w=this.w*this.s,h=this.h*this.s;this.x=w<=W?(W-w)/2:Math.min(0,Math.max(W-w,this.x));this.y=h<=H?(H-h)/2:Math.min(0,Math.max(H-h,this.y));const t=$('bm-i').style;t.width=w+'px';t.height=h+'px';t.transform=`translate(${this.x}px,${this.y}px)`;$('bm-out').disabled=this.s<=lo*1.001;$('bm-in').disabled=this.s>=hi*.999},
  zoom(f,x,y){const [W,H]=this.size(),s0=this.s,lo=this.min(),s=Math.max(lo,Math.min(Math.max(lo*2,2.5),s0*f));x??=W/2;y??=H/2;this.x=x-(x-this.x)*s/s0;this.y=y-(y-this.y)*s/s0;this.s=s;this.draw()},
  async show(k,i){const L=bmOf(k),m=L[i];if(!m)return;Object.assign(this,{m,k,i,w:m.w,h:m.h});this.P.clear();this.g=null;$('bm-t').textContent=PARKS[k].n;const S=$('bm-l');S.hidden=L.length<2;S.innerHTML=L.map((x,j)=>`<option value="${j}"${j===i?' selected':''}>${E(x.n||'Park map')}</option>`).join('');const g=$('bm-i');g.hidden=true;g.removeAttribute('src');g.alt=`Official map: ${bmN(k,m)}`;$('bm-n').textContent='Opening the map';if(!$('bmd').open)$('bmd').showModal();
    const u=await bmSrc(m);if(this.m!==m)return;if(!u){$('bm-n').textContent=navigator.onLine?'The Park Service\'s site didn\'t answer. Try again in a minute.':'This map isn\'t saved on this device. Open it once with a signal and it stays here.';return}
    g.onload=()=>{if(this.m!==m)return;$('bm-n').textContent='';g.hidden=false;this.w=g.naturalWidth||m.w;this.h=g.naturalHeight||m.h;this.s=0;this.x=this.y=0;this.draw()};g.src=u;if(info===k){const s=$('bm-s');if(s)s.textContent=bmSay(k)}},
  init(){const h=$('bm-b'),at=e=>{const r=h.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]},two=()=>{const [a,b]=[...this.P.values()];return {d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,c:[(a[0]+b[0])/2,(a[1]+b[1])/2]}};let tap=0,tp=[0,0],moved=false;
    h.addEventListener('pointerdown',e=>{if(e.button)return;h.setPointerCapture(e.pointerId);this.P.set(e.pointerId,at(e));if(this.P.size===1)moved=false;if(this.P.size===2)this.g=two()});
    h.addEventListener('pointermove',e=>{const o=this.P.get(e.pointerId);if(!o)return;const n=at(e);if(Math.hypot(n[0]-o[0],n[1]-o[1])>3)moved=true;this.P.set(e.pointerId,n);if(this.P.size===2&&this.g){const t=two();this.x+=t.c[0]-this.g.c[0];this.y+=t.c[1]-this.g.c[1];this.zoom(t.d/this.g.d,...t.c);this.g=t;moved=true}else if(this.P.size===1){this.x+=n[0]-o[0];this.y+=n[1]-o[1];this.draw()}});
    const up=e=>{if(!this.P.delete(e.pointerId))return;this.g=null;if(e.type==='pointerup'&&!moved&&!this.P.size){const p=at(e),t=Date.now();if(t-tap<350&&Math.hypot(p[0]-tp[0],p[1]-tp[1])<30){tap=0;this.zoom(this.s>this.min()*3?1e-6:2.4,...p)}else{tap=t;tp=p}}};h.addEventListener('pointerup',up);h.addEventListener('pointercancel',up);
    h.addEventListener('wheel',e=>{e.preventDefault();this.zoom(Math.exp(-Math.max(-60,Math.min(60,e.deltaY))*.006),...at(e))},{passive:false});
    h.addEventListener('keydown',e=>{const d={ArrowLeft:[80,0],ArrowRight:[-80,0],ArrowUp:[0,80],ArrowDown:[0,-80]}[e.key];if(d){e.preventDefault();this.x+=d[0];this.y+=d[1];this.draw()}else if(e.key==='+'||e.key==='=')this.zoom(1.5);else if(e.key==='-')this.zoom(1/1.5)});
    $('bm-l').addEventListener('change',e=>this.show(this.k,+e.target.value));$('bmd').addEventListener('close',()=>{if($('bmd').open)return;this.m=null;$('bm-i').removeAttribute('src')});addEventListener('resize',()=>{if($('bmd').open&&!$('bm-i').hidden)this.draw()})}
};
async function bmOut(){const m=BMV.m;if(!m)return;const b=await bmGet(m);if(!b)return;const n=`${PARKS[BMV.k].n} ${m.n||'park map'}.jpg`.replace(/[^\w .-]+/g,' '),f=new File([b],n,{type:'image/jpeg'});if(TOUCH.matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch{}return}const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(u),30000)}

/* ---------- keeping them all ---------- */
const bmMb=L=>mb(L.reduce((n,m)=>n+m.kb,0)*1024);
function bmSet(){
  const h=$('bmset');if(!h)return;if(HOSTED||!window.caches){h.hidden=true;return}const L=BMALL.filter(m=>bmHave.has(m.id)),J=bmAll,done=L.length===BMALL.length;
  h.innerHTML=`<h3>Official park maps</h3>${J?`<div class="prog"><i style="width:${J.n/J.all*100}%"></i></div><p class="m">Saving map ${J.n} of ${J.all}. Keep this page open.</p><p class="row"><button class="b" data-bma="stop">Stop</button></p>`:`<p class="m">${done?`All ${BMALL.length} maps for all 64 parks are on this device, ${bmMb(L)}. They open with no signal.`:`${L.length} of ${BMALL.length} maps are saved on this device${L.length?', '+bmMb(L):''}. A map is saved when you open it, and trips you save for offline bring theirs along.`}</p><p class="row">${done?'':`<button class="b" data-bma="go">Save every park's maps, about ${bmMb(BMALL.filter(m=>!bmHave.has(m.id)))}</button>`}${L.length?'<button class="b" data-bma="drop">Remove them</button>':''}</p>`}`;
}
const bmTick=n=>{if(bmAll){bmAll.n=n;if(view==='settings')bmSet()}};
async function bmEvery(){if(!navigator.onLine){toast('You need a signal to save the maps.');return}bmGet.full=false;const L=BMALL.filter(m=>!bmHave.has(m.id));bmAll={n:0,all:L.length,stop:false};bmSet();keepData(true);const bad=await bmKeep(L,bmTick),s=bmAll.stop;bmAll=null;bmSet();toast(bmGet.full?'This device ran out of space. What was saved is kept.':s?'Stopped. What was saved so far is kept.':bad?`${pl(bad,'map')} didn't arrive. Press Save again to get the rest.`:'Every park\'s official maps are on this device.')}
async function bmDrop(L){try{const c=await caches.open('parks27-maps');for(const m of L){await c.delete(bmUrl(m));bmHave.delete(m.id);const u=bmBlob.get(m.id);if(u){URL.revokeObjectURL(u);bmBlob.delete(m.id)}}}catch{}bmSet()}
const bmTrip=p=>[...new Set(p.trips.flatMap(t=>t.stops.map(s=>s.id)))].filter(k=>PARKS[k]);
const bmParks=id=>id.startsWith('park:')?[id.slice(5)]:P[id]&&!P[id].gone?bmTrip(P[id]):[];
// Trips you saved for offline, and committed ones about to start or underway, get their parks' maps without being asked
async function bmSoon(){if(HOSTED||!window.caches||!navigator.onLine||navigator.connection?.saveData||bmSoon.on)return;bmSoon.on=true;try{const K=new Set(Object.keys(PKS).flatMap(bmParks));for(const p of plans())if(p.status==='next'){const [a,b]=planSpan(p);if(a<=tday()+14&&b>=tday())bmTrip(p).forEach(k=>K.add(k))}if(K.size)await bmKeep([...new Set([...K].flatMap(bmOf))])}catch{}bmSoon.on=false}
function bmClick(D){
  if(D.bm){const [k,i]=D.bm.split(':');BMV.show(k,+i);return true}
  if(D.bmk){const k=D.bmk;toast('Saving the maps.');bmKeep(bmOf(k)).then(n=>{if(info===k)parkDraw();toast(n?'Some maps didn\'t arrive. Try again with a better signal.':'Every map of this park is on this device.')});return true}
  if(D.bma==='go'){bmEvery();return true}if(D.bma==='stop'){if(bmAll)bmAll.stop=true;return true}if(D.bma==='drop'){sure('Remove the official park maps?','They come off this device only. Open a map again to get it back.',()=>bmDrop(BMALL),'Remove');return true}return false;
}
const BMACT={'bm-x':()=>$('bmd').close(),'bm-in':()=>BMV.zoom(1.6),'bm-out':()=>BMV.zoom(1/1.6),'bm-sv':()=>bmOut()};
function bmInit(){BMV.init();setTimeout(bmSoon,6000);addEventListener('online',()=>setTimeout(bmSoon,4000));bmReady().then(()=>{if(view==='settings')bmSet()})}
