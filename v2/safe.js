// Keeping your work safe: half-written edits, loading a backup, the Back button, and signing out on a device that isn't yours.

/* ---------- half-written edits ---------- */
// If the phone closes the app while you're changing an entry, the words and places come back the next time you open it
const DRE='parks27edit',editGet=()=>{try{const d=JSON.parse(localStorage.getItem(DRE)||'null');return d?.v&&HUB.log[d.id]?d:null}catch{return null}},editDrop=()=>{try{localStorage.removeItem(DRE)}catch{}};
function keepDraft(){
  if(form?.type!=='log'||!$('ldlg').open)return;const v=readEntry();
  try{if(form.isNew)localStorage.setItem(DR,JSON.stringify({...v,photos:[]}));else{delete v.text0;const own=new Set(form.added);localStorage.setItem(DRE,JSON.stringify({id:v.id,when:Date.now(),b:form.base,v:{...v,photos:v.photos.filter(p=>!own.has(p.id))}}))}}catch{}
}
const draftNew=()=>{try{const d=JSON.parse(localStorage.getItem(DR)||'null');return d&&(d.text||d.title)?d:null}catch{return null}};
// Shown at the top of Home while something you wrote isn't saved yet
const draftBox=()=>{const e=editGet(),n=draftNew();return (e?`<div class="cbox on wh"><div><h3>You were editing ${E(HUB.log[e.id].title||longDate(toD(HUB.log[e.id].date)))}</h3><p>Those changes weren't saved yet.</p></div><p class="row"><button class="b go" data-entry="${e.id}">Keep editing</button><button class="b" data-edrop="1">Throw them away</button></p></div>`:'')+(n?`<div class="cbox on wh"><div><h3>You have an unfinished entry</h3><p>${E((n.title||n.text).slice(0,90))}</p></div><p class="row"><button class="b go" data-newlog="${E(n.trip&&n.trip!=='+'?n.trip:'')}">Finish it</button></p></div>`:'')};

/* ---------- loading a backup ---------- */
// Nothing is replaced without asking. What's missing here is added, and where both copies have something, the newer one stays unless you say otherwise.
let BK=null;
function load(txt){
  let d;try{d=JSON.parse(txt)}catch{}const plansIn=(Array.isArray(d?.plans)?d.plans:[]).map(clean).filter(p=>p&&(p.at||p.status));
  if(!d||!Array.isArray(d.plans)&&!d.hub){toast('That file is not a backup from this site.');return}
  const add=[],same0=[],diff=[],put=(c,v,mine)=>{const x={c,v,mine};if(!mine||mine.gone)add.push(x);else if(same({...mine,at:0},{...v,at:0}))same0.push(x);else diff.push(x)};
  for(const c of COLL)if(c!=='bin')for(const [k,v] of Object.entries(d.hub?.[c]||{})){const w=tidyHub(c,k,v);if(w)put(c,w,HUB[c][w.id])}
  for(const p of plansIn)put('plans',p,P[p.id]&&(P[p.id].at||P[p.id].status)?P[p.id]:null);
  const newer=diff.filter(x=>(x.mine.at||0)>=(x.v.at||0));BK={d,add,diff,newer};
  $('bk-t').innerHTML=`<p>${okDate(d.saved)?`Saved ${E(longDate(toD(d.saved)))}. `:''}${add.length?`<b>${pl(add.length,'item')}</b> ${add.length===1?'isn\'t':'aren\'t'} here yet and will be added.`:'Everything in it is already here.'}</p>${diff.length?`<p><b>${pl(diff.length,'item')}</b> ${diff.length===1?'is':'are'} different here. ${newer.length?`Your copy is newer for ${newer.length===diff.length?(newer.length===1?'it':'all of them'):newer.length+' of them'}, so ${newer.length===1?'it stays':'those stay'} as ${newer.length===1?'it is':'they are'}.`:'The backup is newer, so its copy is used.'}</p>`:''}`;
  $('bk-w').hidden=!newer.length;$('bk-c').checked=false;$('bk-go').disabled=!add.length&&!diff.length;$('bkd').showModal();
}
async function loadGo(){
  const {d,add,diff}=BK,all=$('bk-c').checked;$('bkd').close();BK=null;const L=[...add,...diff.filter(x=>all||(x.mine.at||0)<(x.v.at||0))],ids=new Set(L.flatMap(x=>[...(x.v.photos||[]).map(p=>p.id),...(x.c==='papers'?[x.v.id]:[])]));
  const have=new Set(await idb.keys('img').catch(()=>[]));for(const [k,v] of Object.entries(d.img||{})){const id=k.split('/')[1].replace(/^(d.+)_\d+$/,'$1');if((/^(thumbs|photos)\/[\w-]{1,80}$/.test(k)&&JPG.test(v)||/^files\/[\w-]{1,80}_\d{1,2}$/.test(k)&&B64.test(v))&&ids.has(id)&&!have.has(k)){try{await idb.put('img',k,{d:v,up:true});await markUp(k)}catch{}}}
  hubMany(L.filter(x=>x.c!=='plans').map(x=>[x.c,x.v.id,x.v]));for(const {c,v} of L)if(c==='plans'){past.push(snap(v.id));v.at=Date.now();P[v.id]=v;save(v.id)}next=[];
  if(d.settings&&(all||same({...SET,seen:{},nps:''},{...DEF,seen:{},nps:''}))){loadSet(d.settings);save('settings')}if(!P[cur]||P[cur].gone)cur=first();sel=null;ord=null;render(true);toast(L.length?`${pl(L.length,'item')} loaded.`:'Nothing needed loading.');
}

/* ---------- the Back button ---------- */
// With a pop-up open, Back closes the pop-up and leaves the page where it was
function backShuts(){
  const d=[...document.querySelectorAll('dialog[open]')].at(-1),sheet=low.matches&&$('park').classList.contains('open')&&view==='plan';if(!d&&!sheet)return false;
  history.pushState(null,'','#'+view);if(!d){$('park').classList.remove('open');return true}
  if(OUT[d.id])leaveDlg(d);else d.close();return true;
}

/* ---------- signing out ---------- */
let wiping=false;const wipeKeys=()=>{for(const s of [localStorage,sessionStorage])try{for(const k of Object.keys(s))if(k.startsWith('parks27'))s.removeItem(k)}catch{}};
const waitingN=()=>dirty.size+hdirty.size+upN();
function outAsk(){const n=waitingN();$('ou-w').hidden=!n;$('ou-w').textContent=n?`${pl(n,'change')} on this device ${n===1?'hasn\'t':'haven\'t'} been shared yet. Clearing it now would lose ${n===1?'it':'them'}.`:'';$('outd').showModal()}
async function outGo(clear){
  $('outd').close();if(clear){wiping=true;for(const f of offs)f?.();offs=[];live=false;clearTimeout(saveT);clearTimeout(hubPush.t);clearTimeout(hubSet.t);dirty.clear();hdirty.clear();UP.clear();
    try{await idb.many([...(await idb.keys('docs')).map(k=>['docs',k]),...(await idb.keys('img')).map(k=>['img',k])])}catch{}wipeKeys();for(const k of await caches?.keys?.()||[])if(k.startsWith('parks27-maps'))await caches.delete(k)}
  await fb.signOut();if(clear){wipeKeys();location.reload()}
}
const SFACT={'bk-go':()=>loadGo(),'bk-x':()=>{BK=null;$('bkd').close()},'ou-go':()=>outGo(false),'ou-clr':()=>outGo(true),'ou-x':()=>$('outd').close()};
function safeClick(D){if(D.edrop){editDrop();render();toast('Those changes are gone. The saved entry is as it was.');return true}return false}
