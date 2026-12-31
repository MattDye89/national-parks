// Photos: a gallery of everything you both add, whether it came from a log entry or straight from a phone.
const picDoc=id=>HUB.log[id]||HUB.pics[id],allPics=()=>[...Object.values(HUB.log),...Object.values(HUB.pics)].flatMap(e=>e.photos.map((p,i)=>({e,p,i,k:e.id+':'+i}))).sort((a,b)=>b.e.date.localeCompare(a.e.date)||b.e.at-a.e.at||a.i-b.i);
const gf={park:'',trip:'',by:'',n:60};
const galPics=()=>allPics().filter(({e})=>(!gf.park||(gf.park==='!'?HUB.pics[e.id]&&e.lat===null:gf.park==='-'?!e.parks.length:gf.park[0]==='@'?e.places.some(p=>p.n===gf.park.slice(1)):e.parks.includes(gf.park)))&&(!gf.trip||e.trip===gf.trip)&&(!gf.by||e.by===gf.by));
// The width to height of each photo, learned the first time it loads and kept on this device, so rows can follow the photos' own shapes.
// Very wide or tall ones are held to a limit and trimmed a little.
const PSK='parks27shape';let PSH={},pshT;try{PSH=JSON.parse(localStorage.getItem(PSK)||'{}')||{}}catch{}
// Choosing several photos at once. Holds each chosen photo's key, or nothing when you're just looking.
let pickd=null;
const picShape=id=>+PSH[id]||1.2;
document.addEventListener('load',e=>{const i=e.target,b=i.closest?.('#gal .gp');if(!b||!i.naturalWidth)return;const id=i.dataset.img.split('/')[1],v=+Math.max(.65,Math.min(2.1,i.naturalWidth/i.naturalHeight)).toFixed(2);if(PSH[id]===v)return;PSH[id]=v;b.style.setProperty('--r',v);clearTimeout(fitT);fitT=setTimeout(galFit,90);clearTimeout(pshT);pshT=setTimeout(()=>{try{localStorage.setItem(PSK,JSON.stringify(PSH))}catch{}},400)},true);
// Lays photos out in rows that always reach both edges. It tries every way to split a section into rows and keeps the one closest to the size we want.
let fitT=0;
function galFit(){
  const G=[...document.querySelectorAll('#gal:not(.feed) .gal')],W=Math.floor(G[0]?.getBoundingClientRect().width||0),gap=6;if(!W)return;const H=W<700?190:Math.max(250,Math.min(340,W*.33));
  const all=G.map(g=>{const B=[...g.querySelectorAll('.gp')];return [B,B.map(b=>+b.style.getPropertyValue('--r')||1.2)]});
  for(const [B,R] of all){
    const n=B.length,best=[0],cut=[0];for(let i=1;i<=n;i++){best[i]=1/0;let s=0;for(let j=i-1;j>=0&&i-j<=8;j--){s+=R[j];const h=(W-gap*(i-j-1))/s,c=best[j]+(h>H?h/H-1:(H/h-1)*1.15)**2;if(c<best[i]){best[i]=c;cut[i]=j}}}
    for(let i=n;i>0;i=cut[i]){const j=cut[i],s=R.slice(j,i).reduce((a,b)=>a+b,0),room=W-gap*(i-j-1),h=Math.round(Math.min(room/s,H*1.45));let left=room;for(let k=j;k<i;k++){const w=k===i-1?left:Math.floor(room*R[k]/s);left-=w;B[k].style.width=w+'px';B[k].style.height=h+'px'}}
  }
}
let galW=0;
// Redraws a list by changing only what's different. Photos already showing stay exactly as they are.
function still(el,html){const t=document.createElement('template');t.innerHTML=html;stillKids(el,t.content)}
function stillKids(a,b){
  const N=[...b.children],want=new Set(N.map(n=>n.dataset.mk)),have=new Map();for(const o of [...a.childNodes]){const k=o.dataset?.mk;if(k&&want.has(k)&&!have.has(k))have.set(k,o);else o.remove()}
  let at=a.firstChild;for(const n of N){const o=have.get(n.dataset.mk);if(!o){a.insertBefore(n,at);continue}if(o===at)at=at.nextSibling;else a.insertBefore(o,at);stillOne(o,n)}
}
const stillAt=(o,n)=>{for(const x of [...o.attributes])if(!n.hasAttribute(x.name))o.removeAttribute(x.name);const none=o.classList.contains('none');for(const x of n.attributes)if(o.getAttribute(x.name)!==x.value)o.setAttribute(x.name,x.value);if(none)o.classList.add('none')};
function stillOne(o,n){
  stillAt(o,n);if(o.matches('.gal')){stillKids(o,n);return}const p=o.matches('.ph')?o:o.querySelector('.ph'),q=n.matches('.ph')?n:n.querySelector('.ph');
  if(!p||!q){if(o.innerHTML!==n.innerHTML)o.innerHTML=n.innerHTML;return}if(p!==o)stillAt(p,q);p.querySelector('img').alt=q.querySelector('img').alt;if(p===o)return;
  const A=[...o.children].filter(x=>x!==p),B=[...n.children].filter(x=>x!==q);if(A.map(x=>x.outerHTML).join()!==B.map(x=>x.outerHTML).join()){A.forEach(x=>x.remove());for(const x of B)x.matches('figcaption')?o.prepend(x):o.append(x)}
}
const pencil=k=>`<button class="gpe" data-pedit="${k}" aria-label="Edit this photo" title="Edit this photo">${PCL}</button>`;
const picItem=(x,one)=>{
  const w=picWhere(x.e,x.p),at=[w.spot,w.line!==w.spot&&w.line].filter(Boolean).join(', ');
  return one?`<figure class="fp" data-mk="f ${x.p.id}"><figcaption><b>${E(w.spot||w.line||tripName(x.e.trip)||'No place yet')}</b>${w.spot&&w.line&&w.line!==w.spot?`<span>${E(w.line)}</span>`:''}<span>${E(longDate(toD(x.e.date)))}</span></figcaption><button class="ph" data-photo="${x.k}" aria-label="Open photo${E(x.p.cap?': '+x.p.cap:'')}"><img data-img="thumbs/${x.p.id}" data-full="photos/${x.p.id}" alt="${E(x.p.cap)}"></button>${x.p.cap?`<p>${x.e.by?`<b>${E(x.e.by)}</b> `:''}${E(x.p.cap)}</p>`:''}${pencil(x.k)}</figure>`:`<div data-mk="p ${x.p.id}" class="gp${pickd?.has(x.p.id)?' on':''}" style="--r:${picShape(x.p.id)}"><button class="ph" ${pickd?`data-gpk="${x.p.id}" aria-pressed="${pickd.has(x.p.id)}"`:`data-photo="${x.k}"`} aria-label="${pickd?'Choose':'Open'} photo${E(x.p.cap?': '+x.p.cap:at?' from '+at:'')}"><img data-img="thumbs/${x.p.id}" alt="${E(x.p.cap)}"></button>${pickd?'':pencil(x.k)}</div>`
};
function photosView(){
  const all=allPics();if(gf.park&&!all.some(x=>gf.park==='!'?HUB.pics[x.e.id]&&x.e.lat===null:gf.park==='-'?!x.e.parks.length:gf.park[0]==='@'?x.e.places.some(p=>p.n===gf.park.slice(1)):x.e.parks.includes(gf.park)))gf.park='';if(!all.some(x=>x.e.trip===gf.trip))gf.trip='';if(!all.some(x=>x.e.by===gf.by))gf.by='';
  const L=galPics(),sel=(id,v,l,first)=>{const h=`<option value="">${first}</option>`+l.map(([a,b])=>`<option value="${E(a)}"${a===v?' selected':''}>${E(b)}</option>`).join('');if($(id)._h!==h){$(id)._h=h;$(id).innerHTML=h}else $(id).value=v};
  sel('gf-park',gf.park,[...new Set(all.flatMap(x=>x.e.parks))].sort((a,b)=>PARKS[a].n.localeCompare(PARKS[b].n)).map(k=>[k,PARKS[k].n]).concat([...new Set(all.filter(x=>HUB.pics[x.e.id]).flatMap(x=>x.e.places.map(p=>p.n)))].sort().map(n=>['@'+n,n]),all.some(x=>!x.e.parks.length)?[['-','Not in a national park']]:[],all.some(x=>HUB.pics[x.e.id]&&x.e.lat===null)?[['!','No location']]:[]),'Places');
  sel('gf-trip',gf.trip,[...new Set(all.map(x=>x.e.trip))].filter(tripName).map(k=>[k,tripName(k)]),'Trips');sel('gf-by',gf.by,[...new Set(all.map(x=>x.e.by))].filter(Boolean).sort().map(k=>[k,k]),'Who');
  $('gfs').hidden=!all.length;$('shrp').hidden=!all.length;const one=!pickd&&gget('parks27feed')==='1';if(pickd){const S=new Set(all.map(x=>x.p.id));for(const k of pickd)if(!S.has(k))pickd.delete(k)}$('gmode').hidden=!all.length||!!pickd;$('gsel').hidden=!all.length;$('gsel').setAttribute('aria-pressed',!!pickd);$('gsel').title=pickd?'Stop choosing':'Choose photos';$('gsel').setAttribute('aria-label',$('gsel').title);$('gal').classList.toggle('sel',!!pickd);pickBar(L);$('gmode').setAttribute('aria-pressed',one);$('gal').classList.toggle('feed',one);$('padd').hidden=HOSTED&&!assets;
  if(!all.length){$('geo').hidden=$('gview').hidden=$('gmapw').hidden=true;$('gwrap').classList.remove('two');$('gal').innerHTML='<div class="empty"><h3>Start your album</h3><p>Add photos from your phone or computer and put them on a trip. The date, trip and national park fill in by themselves when the photo kept its date and location.</p></div>';return}
  let h='';if(byPlace())h=albumHtml(L,one);else{let m='';for(const x of L.slice(0,gf.n)){const t=F(toD(x.e.date),{month:'long',year:'numeric'});if(t!==m){h+=`${m?'</div>':''}<h3 class="sh" data-mk="h ${t}">${t}</h3><div class="gal" data-mk="g ${t}">`;m=t}h+=picItem(x,one)}if(h)h+='</div>'+(L.length>gf.n?'<p class="gmo" data-mk="more"><button class="b" id="gmore">Show more</button></p>':'')}
  geoUI();still($('gal'),(h||'<p data-mk="none">No photos match. Choose a different park, trip or person.</p>')+binLink());abMap(L);galFit();hydrate();
}
/* choosing several */
function pickBar(L){const n=pickd?.size||0;$('gbar').hidden=!pickd;if(!pickd)return;$('gsn').textContent=n?pl(n,'photo')+' chosen':'Press the photos you want';$('gsd').disabled=$('gsl').disabled=!n;const all=L.length&&L.every(x=>pickd.has(x.p.id));$('gsa').textContent=all?'Choose none':`Choose all ${L.length}`;$('gsa').hidden=!L.length}
// A photo that belongs to a log entry leaves the entry. Either kind waits in Recently deleted, and Undo puts each one back exactly where it was.
function picsDrop(ids){
  const X=allPics().filter(x=>ids.has(x.p.id)),was=new Map(X.map(x=>[x.e.id,cl(x.e)])),lone=new Set([...was.keys()].filter(id=>HUB.pics[id])),out=[],bins=[];
  for(const [id,e] of was){if(HUB.pics[id]){out.push(['bin','pics-'+id,{id:'pics-'+id,c:'pics',when:Date.now(),by:who(),v:e}],['pics',id,null]);bins.push('pics-'+id);continue}
    for(const p of e.photos.filter(p=>ids.has(p.id))){const n='g'+uid()+uid();out.push(['bin','pics-'+n,{id:'pics-'+n,c:'pics',when:Date.now(),by:who(),v:{id:n,date:e.date,parks:e.parks,place:e.place||e.places[0]?.n||'',places:[],lat:p.la??e.lat,lon:p.lo??e.lon,nl:1,trip:e.trip,by:e.by,photos:[p]}}]);bins.push('pics-'+n)}
    out.push(['log',id,{...e,photos:e.photos.filter(p=>!ids.has(p.id))}])}
  hubMany(out);return ()=>{const o=bins.map(k=>['bin',k,null]);for(const [id,e] of was){const now=HUB.log[id];if(now)o.push(['log',id,{...now,photos:e.photos.concat(now.photos.filter(p=>!e.photos.some(q=>q.id===p.id)))}]);else o.push([lone.has(id)?'pics':'log',id,e])}hubMany(o);toast('Put back.')};
}
/* adding and tagging */
const parkOpts=(v,first)=>`<option value="">${first}</option>`+Object.values(PARKS).sort((a,b)=>a.n.localeCompare(b.n)).map(p=>`<option value="${p.id}"${p.id===v?' selected':''}>${E(p.n)}</option>`).join('');
// Each photo gets a trip, picked from its date. Its park comes from the location stored in the photo.
const parkSay=p=>p.lat===null||p.lat===undefined?'No location in this photo':p.park?PARKS[p.park].n+' National Park, from its location':'Not in a national park, from its location';
function openPics(doc){
  if(HOSTED&&!assets)return;form={type:'pics',isNew:!doc,items:doc?[{k:'e',id:doc.photos[0].id,place:doc.place,places:doc.places,park:doc.parks[0]||'',rest:doc.parks.slice(1),date:doc.date,cap:doc.photos[0].cap,lat:doc.lat,lon:doc.lon,trip:doc.trip}]:[],doc,added:[]};
  $('gt2').textContent=doc?'Edit photo':'Add photos';$('g-more').hidden=!!doc;$('g-del').hidden=!doc;$('g-trip').innerHTML='<option value="">Choose a trip</option>'+tripOpts('').replace(/^<option value="">No trip<\/option>/,'');$('g-by').value=doc?doc.by:who();$('g-err').textContent=$('g-busy').textContent='';$('g-rows').innerHTML=doc?picRow(form.items[0]):'';$('g-held').hidden=true;picBar();hydrate();$('gdlg2').showModal();
}
const picRow=p=>`<div class="gr" id="gr-${p.k}"><span class="ph${p.id?'':' wait'}"><img${p.id?` data-img="thumbs/${p.id}"`:''} alt=""></span><div><label class="w">Trip<select data-gt="${p.k}">${tripOpts(p.trip||'')}</select></label><label>Date<input type="date" min="1950-01-01" data-gd="${p.k}" value="${p.date}"></label>${form.doc?(p.lat===null?`<label class="w">National park<select data-gp="${p.k}">${parkOpts(p.park,'Not in a national park')}</select></label>`:'')+`<label class="w">Place<input data-gl="${p.k}" maxlength="120" value="${E(p.place||'')}"></label>`:''}<label${form.doc?' class="w"':''}>Caption<input data-gc="${p.k}" maxlength="200" value="${E(p.cap)}"></label><p class="m w" data-gw="${p.k}">${p.read===false?'Reading the photo':parkSay(p)}</p></div>${form.doc?'':`<button class="bx" type="button" data-gx="${p.k}" aria-label="Remove this photo">×</button>`}</div>`;
const picBar=()=>{const n=form.items.length;$('g-save').textContent=form.doc?'Save changes':n?`Save ${pl(n,'photo')}`:'Save photos';$('g-save').disabled=!n;$('g-all').hidden=!!form.doc};
const picOf=k=>form?.items.find(p=>p.k===k);
// Reads every date and location first, so trips and parks fill in at once, then shrinks the pictures. Saving doesn't wait for that.
// Apple shrinks every photo in a shared album so its long side is exactly 2,048 pixels, which gives those copies away.
const fromShared=async(f,x)=>{let w=x.w,h=x.h;if(!w)try{const b=await createImageBitmap(f);w=b.width;h=b.height;b.close()}catch{return false}return Math.max(w,h)===2048};
const sharedSay=n=>`${n===1?'One photo is a small copy':n+' photos are small copies'} from a shared album, so ${n===1?'it was':'they were'} left out. Pick ${n===1?'it':'them'} from your own Library instead.`;
function heldUI(){const F=form;if(F?.type!=='pics')return;const s=F.shared||0,h=F.held?.length||0;$('g-held').hidden=!s&&!h;$('g-any').hidden=!h;$('g-any').textContent=h===1?'Add it anyway':'Add them anyway';
  $('g-heldt').textContent=[s?sharedSay(s):'',h?`${pl(h,'photo')} ${h===1?'has':'have'} no location, so ${h===1?'it was':'they were'} left out. In the photo picker, tap Options and turn Location on, then choose ${h===1?'it':'them'} again.`:''].filter(Boolean).join(' ')}
async function addPics(files,any){
  const F0=form;files=[...files].slice(0,150);let bad=0,full=false,done=0;const L=files.map(f=>({k:'g'+uid()+uid(),rd:null,f,id:'',date:today(),trip:'',cap:'',lat:null,lon:null,park:'',place:'',places:[],read:false}));
  L.forEach(p=>p.rd=new Promise(r=>p.ok=r));F0.items.push(...L);$('g-rows').insertAdjacentHTML('beforeend',L.map(picRow).join(''));picBar();F0.left=(F0.left||0)+L.length;F0.tot=(F0.tot||0)+L.length;picSay(F0);
  const read=pool(L,4,async p=>{const x=await exif(p.f),sh=await fromShared(p.f,x);if(sh||x.lat===undefined&&!any){if(sh)F0.shared=(F0.shared||0)+1;else(F0.held??=[]).push(p.f);p.gone=p.read=true;F0.items=F0.items.filter(q=>q!==p);if(form===F0){$('gr-'+p.k)?.remove();picBar();heldUI()}p.ok();return}if(x.lat===undefined)p.nl=1;p.ok();p.date=p.dset?p.date:x.date&&x.date<=today()?x.date:p.f.lastModified?iso(Math.min(tday(),Math.floor(p.f.lastModified/DAY))):today();if(x.lat!==undefined){p.lat=+x.lat.toFixed(5);p.lon=+x.lon.toFixed(5);p.park=unitAt(p.lat,p.lon)?.park||''}p.read=true;if(!p.tset)p.trip=(form===F0&&$('g-trip').value)||tripOn(p.date);
    if(form!==F0)return;const q=s=>document.querySelector(`[data-${s}="${p.k}"]`);if(q('gd')){q('gd').value=p.date;q('gt').value=p.trip;q('gw').textContent=parkSay(p)}});
  F0.reading=read;const kept=[];
  await Promise.all([read,pool(L,wbad.size?1:2,async p=>{
    await p.rd;if(p.gone||F0.dead){F0.left--;picSay(F0);return}
    try{const id=await stash(p.f);if(p.gone||F0.dead){dropImg(id);F0.left--;return}p.id=id;F0.added.push(id);
      if(form===F0){const m=document.querySelector(`#gr-${p.k} img`);if(m){m.src=imgMem.get('thumbs/'+id)||await imgGet('thumbs/'+id);m.closest('.ph').classList.remove('wait')}}}
    catch(e){bad++;full||=e?.message==='store';p.bad=true;F0.items=F0.items.filter(x=>x!==p);if(form===F0){$('gr-'+p.k)?.remove();picBar()}}
    p.f=null;F0.left--;picSay(F0);
    if(F0.saved&&p.id){await read;kept.push(p);if(kept.length>5)await putPics(kept.splice(0),F0)}})]);
  if(F0.saved)await putPics(kept.splice(0),F0);const no=full?'This device is out of space for photos. Free some up and try again.':bad?`${bad===1?'One photo':bad+' photos'} could not be read. Try a JPEG copy.`:'';
  if(F0.left<=0){if(F0.saved){prepNow=null;pendUI();fillPlaces();toast([no,F0.shared?sharedSay(F0.shared):'',F0.held?.length?`${pl(F0.held.length,'photo')} with no location left out.`:'',!no&&F0.put?`${pl(F0.put,'photo')} added.`:''].filter(Boolean).join(' '))}else if(form===F0)$('g-busy').textContent=no}
}
function picSay(F0){const i=F0.tot-F0.left;if(F0.saved){prepNow=F0.left>0?{n:F0.tot,i}:null;pendUI()}else if(form===F0)$('g-busy').textContent=F0.left>0?`Getting ${pl(F0.left,'photo')} ready. You can save now and they'll finish by themselves.`:''}
async function putPics(L,f){
  L=L.filter(p=>p.id&&!p.put);if(!L.length)return;L.forEach(p=>p.put=true);f.put=(f.put||0)+L.length;await keepImgs(L.map(p=>p.id));
  hubMany(L.map(p=>['pics',p.k,{id:p.k,date:p.date,parks:p.park?[p.park]:[],place:'',places:[],lat:p.lat,lon:p.lon,...(HOSTED?{geo:1}:{}),...(p.nl?{nl:1}:{}),trip:p.trip,by:f.by,photos:[{id:p.id,cap:p.cap.trim()}]}]));
}
async function savePics(){
  const f=form,by=$('g-by').value.trim();if(f.items.some(p=>p.read!==false&&!okDate(p.date))){$('g-err').textContent='Give each photo a date.';return}
  form=null;$('gdlg2').close();gset('parks27me',by);f.by=by;
  if(f.doc){const p=f.items[0];hubSet('pics',f.doc.id,rebase('pics',f.doc,{...f.doc,place:p.place,places:p.places,date:p.date,parks:[p.park,...(p.rest||[])].filter(Boolean),trip:p.trip,by,photos:[{id:p.id,cap:p.cap.trim()}]}));toast('Photo updated.');return}
  f.saved=true;await f.reading;await putPics(f.items,f);picSay(f);if(f.left<=0&&f.put){fillPlaces();toast([`${pl(f.put,'photo')} added.`,f.shared?sharedSay(f.shared):''].filter(Boolean).join(' '))}
}
const PACT={gsel:()=>{pickd=pickd?null:new Set();photosView()},gsx:()=>{pickd=null;photosView()},gsa:()=>{const L=galPics();const all=L.every(x=>pickd.has(x.p.id));for(const x of L)all?pickd.delete(x.p.id):pickd.add(x.p.id);photosView()},
  gsd:()=>{const ids=new Set(pickd),n=ids.size,inLog=allPics().filter(x=>ids.has(x.p.id)&&HUB.log[x.e.id]).length;if(n)sure(`Delete ${pl(n,'photo')}?`,`This removes ${n===1?'it':'them'} for both of you.${inLog?` ${inLog===n?(n===1?'It is':'They are'):inLog+' of them are'} in Trip Log entries, which stay.`:''} ${BINT}`,()=>{pickd=null;const back=picsDrop(ids);toast(`${pl(n,'photo')} deleted.`,back)})},gmode:()=>{gset('parks27feed',gget('parks27feed')==='1'?'':'1');photosView()},geosee:()=>{gf.park='!';gf.trip=gf.by='';photosView();$('gal').scrollIntoView({block:'start',behavior:'smooth'})},geokeep:()=>{const L=lost();hubMany(L.map(e=>['pics',e.id,{...e,nl:1}]));toast('Kept. You won\'t be asked about these again.')},
  geodel:()=>{const L=lost();if(L.length)sure(`Delete ${pl(L.length,'photo')}?`,`These are the photos saved without a location. They go for both of you. ${BINT}`,()=>{if(gf.park==='!')gf.park='';binMany(L.map(e=>['pics',e.id]));toast(`${pl(L.length,'photo')} deleted.`,()=>{for(const e of L)binBack('pics-'+e.id);toast('Put back.')})})},
  shrb:()=>$('shrf').click(),'g-any':()=>{const F=form,L=F.held||[];F.held=[];heldUI();addPics(L,true)},padd:()=>{openPics();$('g-file').click()},'g-more':()=>$('g-file').click(),'g-save':()=>savePics(),'g-cancel':()=>{dropForm();$('gdlg2').close()},gmore:()=>{gf.n+=60;photosView()},
  'g-del':()=>sure('Delete this photo?','This removes it for both of you. '+BINT,()=>{const d=form.doc;form=null;$('gdlg2').close();binIt('pics',d.id,'Photo deleted.')}),
};
function picClick(D){if(abClick(D)||bookClick(D))return true;if(D.pedit){phEdit(D.pedit);return true}if(D.gpk){pickd.has(D.gpk)?pickd.delete(D.gpk):pickd.add(D.gpk);const on=pickd.has(D.gpk),b=document.querySelector(`[data-gpk="${D.gpk}"]`);b.closest('.gp').classList.toggle('on',on);b.setAttribute('aria-pressed',on);pickBar(galPics());return true}if(D.gx!==undefined){const p=picOf(D.gx);p.gone=true;form.items=form.items.filter(x=>x!==p);if(p.id)dropImg(p.id);$('gr-'+p.k).remove();picBar();return true}return false}
function picChange(x){
  const D=x.dataset,v=x.value;if(/^gf-/.test(x.id)){gf[x.id.slice(3)]=v;gf.n=60;photosView();return true}
  if(x.id==='g-trip'){if(v&&form)form.items.forEach(p=>{p.trip=v;p.tset=true;const s=document.querySelector(`[data-gt="${p.k}"]`);if(s)s.value=v});return true}
  const it=k=>picOf(D[k])||{};if(D.gt!==undefined){Object.assign(it('gt'),{trip:v,tset:true});return true}if(D.gp!==undefined){it('gp').park=v;return true}if(D.gl!==undefined){const p=it('gl');if(p.place!==v.trim()){p.place=v.trim();p.places=[]}return true}
  if(D.gd!==undefined){const p=it('gd');p.date=v;p.dset=true;if(!p.tset&&okDate(v)&&!form.doc){p.trip=tripOn(v);document.querySelector(`[data-gt="${p.k}"]`).value=p.trip}return true}if(D.gc!==undefined){it('gc').cap=v;return true}return /^g-/.test(x.id);
}
function picInit(){new ResizeObserver(()=>{const w=$('gal').clientWidth;if(w&&w!==galW){galW=w;galFit()}}).observe($('gal'));$('shrf').addEventListener('change',e=>{const f=[...e.target.files];e.target.value='';if(f.length)sharpen(f)});$('g-file').addEventListener('change',e=>{const f=[...e.target.files];e.target.value='';if(f.length&&form?.type==='pics')addPics(f)});$('gdlg2').addEventListener('input',e=>{if(e.target.dataset.gc!==undefined)picOf(e.target.dataset.gc).cap=e.target.value});$('gdlg2').addEventListener('cancel',e=>{if(e.target!==$('gdlg2'))return;if(form?.items.length&&!form.doc){e.preventDefault();$('g-err').textContent='Save or cancel this first.'}else dropForm()})}
