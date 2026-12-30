// Photos: a gallery of everything you both add, whether it came from a log entry or straight from a phone.
const picDoc=id=>HUB.log[id]||HUB.pics[id],allPics=()=>[...Object.values(HUB.log),...Object.values(HUB.pics)].flatMap(e=>e.photos.map((p,i)=>({e,p,i,k:e.id+':'+i}))).sort((a,b)=>b.e.date.localeCompare(a.e.date)||b.e.at-a.e.at||a.i-b.i);
const gf={park:'',trip:'',by:'',n:60};
const galPics=()=>allPics().filter(({e})=>(!gf.park||(gf.park==='-'?!e.parks.length:e.parks.includes(gf.park)))&&(!gf.trip||e.trip===gf.trip)&&(!gf.by||e.by===gf.by));
function photosView(){
  const all=allPics();if(gf.park&&!all.some(x=>gf.park==='-'?!x.e.parks.length:x.e.parks.includes(gf.park)))gf.park='';if(!all.some(x=>x.e.trip===gf.trip))gf.trip='';if(!all.some(x=>x.e.by===gf.by))gf.by='';
  const L=galPics(),sel=(id,v,l,first)=>$(id).innerHTML=`<option value="">${first}</option>`+l.map(([a,b])=>`<option value="${E(a)}"${a===v?' selected':''}>${E(b)}</option>`).join('');
  sel('gf-park',gf.park,[...new Set(all.flatMap(x=>x.e.parks))].sort((a,b)=>PARKS[a].n.localeCompare(PARKS[b].n)).map(k=>[k,PARKS[k].n]).concat(all.some(x=>!x.e.parks.length)?[['-','No park tagged']]:[]),'All parks');
  sel('gf-trip',gf.trip,[...new Set(all.map(x=>x.e.trip))].filter(tripName).map(k=>[k,tripName(k)]),'All trips');sel('gf-by',gf.by,[...new Set(all.map(x=>x.e.by))].filter(Boolean).sort().map(k=>[k,k]),'Everyone');
  $('gfs').hidden=!all.length;$('gcount').textContent=all.length?L.length===all.length?pl(all.length,'photo'):`${L.length} of ${pl(all.length,'photo')}`:'';$('padd').hidden=HOSTED&&!assets;
  if(!all.length){$('gal').innerHTML='<div class="empty"><h3>Start your album</h3><p>Add photos from your phone or computer and tag the park. The date fills in by itself when the photo has one, and the park does too when the photo kept its location.</p></div>';return}
  let h='',m='';for(const x of L.slice(0,gf.n)){const t=F(toD(x.e.date),{month:'long',year:'numeric'});if(t!==m){h+=`${m?'</div>':''}<h3 class="sh">${t}</h3><div class="gal">`;m=t}
    h+=`<button class="ph gp" data-photo="${x.k}" aria-label="Open photo${E(x.p.cap?': '+x.p.cap:'')}"><img data-img="thumbs/${x.p.id}" alt="${E(x.p.cap)}"><span>${E(x.e.parks.map(k=>PARKS[k].n).join(', ')||x.e.place||'No park tagged')}</span></button>`}
  $('gal').innerHTML=(h?h+'</div>':'<p>No photos match. Choose a different park, trip or person.</p>')+(L.length>gf.n?'<p style="margin-top:14px"><button class="b" id="gmore">Show more</button></p>':'');hydrate();
}
/* adding and tagging */
const parkOpts=(v,first)=>`<option value="">${first}</option>`+Object.values(PARKS).sort((a,b)=>a.n.localeCompare(b.n)).map(p=>`<option value="${p.id}"${p.id===v?' selected':''}>${E(p.n)}</option>`).join('');
function openPics(doc){
  if(HOSTED&&!assets)return;form={type:'pics',isNew:!doc,items:doc?[{id:doc.photos[0].id,park:doc.parks[0]||'',rest:doc.parks.slice(1),date:doc.date,cap:doc.photos[0].cap,lat:doc.lat,lon:doc.lon}]:[],doc,added:[]};
  $('gt2').textContent=doc?'Edit photo':'Add photos';$('g-all').hidden=$('g-more').hidden=!!doc;$('g-del').hidden=!doc;$('g-park').innerHTML=parkOpts('','Choose a park');$('g-trip').innerHTML=tripOpts(doc?.trip||'');$('g-by').value=doc?doc.by:who();$('g-err').textContent=$('g-busy').textContent='';picRows();$('gdlg2').showModal();
}
function picRows(){
  $('g-rows').innerHTML=form.items.map((p,i)=>`<div class="gr"><span class="ph"><img data-img="thumbs/${p.id}" alt=""></span><div><label>Park<select data-gp="${i}">${parkOpts(p.park,'No park')}</select></label><label>Date<input type="date" min="1950-01-01" data-gd="${i}" value="${p.date}"></label><label class="w">Caption<input data-gc="${i}" maxlength="200" value="${E(p.cap)}"></label></div>${form.doc?'':`<button class="bx" type="button" data-gx="${i}" aria-label="Remove photo ${i+1}">×</button>`}</div>`).join('');
  $('g-save').textContent=form.doc?'Save changes':form.items.length?`Save ${pl(form.items.length,'photo')}`:'Save photos';$('g-save').disabled=!form.items.length;$('g-all').hidden=!!form.doc||form.items.length<2;hydrate();
}
async function addPics(files){
  const F0=form;let i=0,bad=0,full=false;files=[...files].slice(0,60);
  for(const f of files){$('g-busy').textContent=`Preparing photo ${++i} of ${files.length}`;
    try{const x=await exif(f),id=await stash(f);if(form!==F0){dropImg(id);return}
      const near=x.lat!==undefined?nearPark(x.lat,x.lon):null;form.added.push(id);form.items.push({id,park:near||$('g-park').value||'',date:x.date&&x.date<=today()?x.date:f.lastModified?iso(Math.min(tday(),Math.floor(f.lastModified/DAY))):today(),cap:'',lat:x.lat??null,lon:x.lon??null});picRows()}catch(e){bad++;full||=e?.message==='store'}}
  if(form===F0)$('g-busy').textContent=full?'This device is out of space for photos. Free some up and try again.':bad?`${bad===1?'One photo':bad+' photos'} could not be read. Try a JPEG copy.`:'';
}
async function savePics(){
  if($('g-busy').textContent.startsWith('Preparing')){$('g-err').textContent='Wait for the photos to finish.';return}
  const f=form,by=$('g-by').value.trim(),trip=$('g-trip').value;if(f.items.some(p=>!okDate(p.date))){$('g-err').textContent='Give each photo a date.';return}
  form=null;$('gdlg2').close();gset('parks27me',by);
  for(const p of f.items){if(!f.doc)await keepImg(p.id);const id=f.doc?.id||'g'+uid()+uid();hubSet('pics',id,{...(f.doc||{place:''}),id,date:p.date,parks:[p.park,...(p.rest||[])].filter(Boolean),lat:p.lat,lon:p.lon,trip:trip||(f.doc?'':tripOn(p.date)),by,photos:[{id:p.id,cap:p.cap.trim()}]})}
  toast(f.doc?'Photo updated.':`${pl(f.items.length,'photo')} added.`);
}
const PACT={padd:()=>{openPics();$('g-file').click()},'g-more':()=>$('g-file').click(),'g-save':()=>savePics(),'g-cancel':()=>{dropForm();$('gdlg2').close()},gmore:()=>{gf.n+=60;photosView()},
  'g-del':()=>sure('Delete this photo?','This removes it for both of you. It can\'t be undone.',()=>{const d=form.doc;form=null;$('gdlg2').close();d.photos.forEach(p=>dropImg(p.id));hubSet('pics',d.id,null);toast('Photo deleted.')}),
  pedit:()=>{const id=lb.split(':')[0];$('pdlg').close();HUB.pics[id]?openPics(HUB.pics[id]):openEntry(HUB.log[id])}};
function picClick(D){if(D.gx!==undefined){const [p]=form.items.splice(+D.gx,1);dropImg(p.id);picRows();return true}return false}
function picChange(x){
  const D=x.dataset,v=x.value;if(/^gf-/.test(x.id)){gf[x.id.slice(3)]=v;gf.n=60;photosView();return true}
  if(x.id==='g-park'){if(v&&form){form.items.forEach(p=>p.park=v);picRows()}return true}
  if(D.gp!==undefined){form.items[+D.gp].park=v;return true}if(D.gd!==undefined){form.items[+D.gd].date=v;return true}if(D.gc!==undefined){form.items[+D.gc].cap=v;return true}return /^g-/.test(x.id);
}
function picInit(){$('g-file').addEventListener('change',e=>{const f=[...e.target.files];e.target.value='';if(f.length&&form?.type==='pics')addPics(f)});$('gdlg2').addEventListener('input',e=>{if(e.target.dataset.gc!==undefined)form.items[+e.target.dataset.gc].cap=e.target.value});$('gdlg2').addEventListener('cancel',e=>{if(e.target!==$('gdlg2'))return;if(form?.items.length&&!form.doc){e.preventDefault();$('g-err').textContent='Save or cancel this first.'}else dropForm()})}
