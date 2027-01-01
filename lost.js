// Places with no spot on the map. One window lists them all. Each one you find is saved at once and leaves the list.
const lostL=()=>sightList().filter(s=>s.lat===null);
const lostLink=()=>{const n=lostL().length;return n?`<button class="lk" type="button" data-lost="1">${pl(n,'place')} ${n===1?'has':'have'} no spot on the map</button>`:''};
function lostDraw(){
  const d=$('lod'),L=lostL();if(!d.open)return;if(!L.length){d.close();toast('Every place is on the map now.');return}
  $('lod-t').textContent=`${pl(L.length,'place')} with no spot on the map`;$('lod-b').innerHTML=L.map(s=>`<li><span class="plk st" style="--kc:${KIND[s.c][2]}">${pkIcon(s.c)}</span><div><b>${E(s.n)}</b><small>${E([s.park?PARKS[s.park].n+' National Park':'',s.seen[0]?longDate(toD(s.seen[0].d)):'No date'].filter(Boolean).join('. '))}</small></div><p class="row"><button class="b sm go" type="button" data-lostfind="${E(s.key)}">Find it</button><button class="lk" type="button" data-sgopen="${E(s.key)}">Edit</button></p></li>`).join('');
}
function lostFind(s){
  // Start from another stop that day, then the park, then home
  const e=s.seen.map(v=>v.id&&logBy(v.id)||dayDocOn(v.d)).find(Boolean),day=(e?.places||[]).filter(p=>p.lat!==null&&flat(p.n)!==flat(s.n)),near=day[0]||PARKS[s.park]||(e?dayKnown(homeOf(e)||'',e.date).near:null)||PTS.home;
  fixShow({src:'put',title:'Find '+s.n,ask:true,p:{n:s.n,c:s.c,lat:null,lon:null},day:day.map((p,k)=>({...p,k})),mid:{lat:near.lat,lon:near.lon},near:{lat:near.lat,lon:near.lon},twin:[],put:o=>{if(o.lat==null){toast('Choose a match or press the map to give it a spot.');return}lostSave(s,o)}},[]);
  $('fx-n').dataset.own='1';   // your own name for it stays unless you change it
}
// The same save as the Edit window, with only the name, kind and spot changed
async function lostSave(s,o){
  const now=lostL().find(x=>x.key===s.key);if(!now){lostDraw();return}sgEdit(now,true);$('e-n').value=o.n;if(SGK.includes(o.c))$('e-k').value=o.c;SE.at={lat:o.lat,lon:o.lon,...gid(o)};const k=parkAt(o);$('e-park').value=k||'';await sgSave();lostDraw();
}
function lostClick(D){
  if(D.lost){$('lod').showModal();lostDraw();$('lod').scrollTop=0;return true}
  if(D.lostfind){const s=lostL().find(s=>s.key===D.lostfind);if(s)lostFind(s);else lostDraw();return true}return false;
}
function lostInit(){$('lod-x').onclick=()=>$('lod').close()}
