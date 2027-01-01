// Recently deleted: what either of you deletes waits here for 30 days, photos and all, and can be put back.
const BINC={log:'Trip Log entry',pics:'Photo',hikes:'Hike',stays:'Reservation',sights:'Place',papers:'Document',past:'Past trip',plans:'Trip'},BIND=30,BINT='You can get it back for 30 days under Settings, Recently deleted.';
const binned=()=>Object.values(HUB.bin).sort((a,b)=>b.when-a.when);
// Is this picture still part of anything, deleted or not?
const picUsed=id=>[...Object.values(HUB.log),...Object.values(HUB.pics),...Object.values(HUB.bin).map(x=>x.v)].some(e=>e.photos?.some(p=>p.id===id));
const binMany=L=>hubMany(L.flatMap(([c,id])=>{const v=HUB[c][id];return v?[['bin',c+'-'+id,{id:c+'-'+id,c,when:Date.now(),by:who(),v:cl(v)}],[c,id,null]]:[]}));
function binIt(c,id,say){if(!HUB[c][id])return;binMany([[c,id]]);toast(say,()=>binBack(c+'-'+id))}
function binBack(k){
  const x=HUB.bin[k];if(!x)return;
  if(x.c==='plans'){const p=clean({...cl(x.v),gone:false});p.at=Date.now();P[p.id]=p;save(p.id);hubSet('bin',k,null);toast(p.name+' is back.');return}
  const now=HUB[x.c][x.v.id],v=now?joinHub(x.c,null,now,x.v):x.v;
  hubMany([[x.c,x.v.id,cl(v)],['bin',k,null]]);toast(binName(x)+' is back.');
}
function binDrop(L){
  const gone=L.flatMap(x=>x.v.photos||[]).map(p=>p.id);hubMany(L.map(x=>['bin',x.id,null]));for(const id of new Set(gone))if(!picUsed(id))dropImg(id);for(const x of L)if(x.c==='papers'&&!paperUsed(x.v.id))paperDrop(x.v);
}
const binSweep=()=>{const L=binned().filter(x=>x.when&&Date.now()-x.when>BIND*864e5);if(L.length)binDrop(L)};
const binName=x=>{const v=x.v;return x.c==='log'?v.title||v.place||'Entry':x.c==='pics'?v.photos[0].cap||'Photo':x.c==='hikes'?v.n:v.name};
const binDay=v=>v.date||v.start||v.trips?.[0]?.start||'';
const binPlan=id=>{const p=P[id];if(p&&!p.gone)hubSet('bin','plans-'+id,{id:'plans-'+id,c:'plans',when:Date.now(),by:who(),v:cl(p)})};
const binLink=()=>{const n=binned().length;return n?`<p class="m blk" data-mk="bin"><a href="#settings" data-stab="bin">Recently deleted (${n})</a></p>`:''};
function binDraw(){
  const L=binned();$('binl').innerHTML=L.length?L.map(x=>{const p=x.v.photos||(x.c==='papers'&&x.v.pic?[{id:x.v.id}]:[]),left=Math.max(0,Math.ceil(BIND-(Date.now()-x.when)/864e5)),d=binDay(x.v);return `<div class="pr br1">${p.length?`<span class="ph"><img data-img="thumbs/${p[0].id}" alt=""></span>`:''}<div><b>${E(binName(x))}</b><p class="m">${BINC[x.c]}${d?', '+E(longDate(toD(d))):''}${x.c==='log'&&p.length?', '+pl(p.length,'photo'):''}</p><p class="m">Deleted ${ago(x.when)}${x.by?' by '+E(x.by):''}. ${left?pl(left,'day')+' left':'Going today'}.</p></div><p class="row"><button class="b sm" data-back="${x.id}">Put it back</button><button class="rm" data-purge="${x.id}" aria-label="Delete ${E(binName(x))} for good">Delete for good</button></p></div>`}).join(''):'<p>Nothing here.</p>';
  hydrate();
}
function binClick(D){
  if(D.back){binBack(D.back);return true}
  if(D.purge){const x=HUB.bin[D.purge];if(x)sure('Delete '+binName(x)+' for good?','This removes it for both of you, along with any photos or files in it. It can\'t be undone.',()=>{binDrop([x]);toast('Deleted for good.')});return true}return false;
}
