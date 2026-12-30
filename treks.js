// Hikes you've finished. Each one shows up in the travel log, on its park's page and on its trip.
const ATOK=v=>{const m=/^https:\/\/(www\.)?alltrails\.com\/\S+$/.exec(String(v||'').trim());return m?str(m[0].split('?')[0],300):''};
const treks=()=>Object.values(HUB.hikes).sort((a,b)=>(b.date||'0').localeCompare(a.date||'0')||b.at-a.at),dayTreks=d=>treks().filter(h=>h.date===d).reverse();
const miles=L=>Math.round(L.reduce((n,h)=>n+h.mi,0)*10)/10,trekSum=L=>`${pl(L.length,'hike')}${miles(L)?`, ${miles(L)} mile${miles(L)===1?'':'s'}`:''}`;
const stars=n=>n?`<span class="strs" role="img" aria-label="${n} out of 5">${'★'.repeat(n)}<i>${'★'.repeat(5-n)}</i></span>`:'';
const flat=s=>s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'').replace(/(trail|loop|path|hike)$/,'');
const findAT=(n,k)=>'https://www.google.com/search?q='+encodeURIComponent('site:alltrails.com '+n+(PARKS[k]?' '+PARKS[k].n+' National Park':''));
const trekRow=(h,full)=>`<div class="trk"><div><b>${E(h.n)}</b> ${stars(h.rate)}<p class="m">${[h.mi?h.mi+(h.mi===1?' mile':' miles'):'',full&&h.date?longDate(toD(h.date)):'',full&&h.park?PARKS[h.park].n:''].filter(Boolean).map(E).join(', ')}</p>${h.note&&full?`<p class="clip">${E(h.note)}</p>`:''}</div><p class="row">${h.url?`<a class="b sm" href="${E(h.url)}" target="_blank" rel="noopener noreferrer">AllTrails</a>`:''}<button class="b sm" type="button" data-trek="${h.id}">Edit</button></p></div>`;
const trekBlock=L=>L.length?`<div class="trks"><p class="trh">${trekSum(L)}</p>${L.map(h=>trekRow(h)).join('')}</div>`:'';

/* ---------- on a park's page ---------- */
const parkTreks=id=>treks().filter(h=>h.park===id);
function parkHikes(id){
  const mine=parkTreks(id),done=new Map(mine.map(h=>[flat(h.n),h])),known=HIKES[id].map(h=>{const d=done.get(flat(h.n));return `<li${d?' class="did"':''}><span>${d?'✓ ':''}${E(h.n)}${h.m?` <span class="m">about ${h.m} mi, ${h.d.toLowerCase()}</span>`:''}</span> ${d?`<button class="lk" data-trek="${d.id}">Done${d.date?' '+md(toD(d.date)):''}</button>`:`<button class="lk" data-did="${id}|${E(h.n)}">We did this</button>`}</li>`}).join('');
  return `<div class="w hk"><div class="phead"><h3>Hikes</h3><button class="b sm go" data-did="${id}|">Add a hike we did</button></div>${mine.length?`<div class="trks"><p class="trh">You've done ${trekSum(mine)}</p>${mine.map(h=>trekRow(h,true)).join('')}</div>`:''}<h4>Well-known hikes</h4><ul>${known}</ul><p style="margin-top:8px"><a class="buy" href="${ATURL(id)}" target="_blank" rel="noopener">Top trails on AllTrails</a></p></div>`;
}

/* ---------- the hikes list in the travel log ---------- */
function trekFound(){const n=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036fʻʼ'’]/g,''),w=n(lf.q).split(/[\s,]+/).filter(Boolean);return treks().filter(h=>(!lf.park||h.park===lf.park)&&(!lf.trip||ofTrip(h,lf.trip))&&(!lf.by||h.by===lf.by)&&(!lf.from||h.date>=lf.from)&&(!lf.to||h.date&&h.date<=lf.to)&&w.every(x=>n([h.n,h.note,PARKS[h.park]?.n||'',h.date&&longDate(toD(h.date))].join(' ')).includes(x)))}
function trekList(){const L=trekFound(),on=lf.q||lf.park||lf.trip||lf.by||lf.from||lf.to;if(lf.trip)L.reverse();return `<div class="phead"><h3 class="ty">${L.length?trekSum(L):'Hikes'}</h3><button class="b go" data-did="${lf.park}|">Add a hike</button></div>${L.length?`<div class="hc trks">${L.map(h=>trekRow(h,true)).join('')}</div>`:`<p>${on?'No hikes match. Clear a filter or try another word.':'No hikes saved yet. Add one here, on a park\'s page or in a log entry.'}</p>`}`}

/* ---------- the form ---------- */
let hf=null;
function openTrek(h,x={}){
  const isNew=!h;h=h||{id:'h'+uid()+uid(),n:'',park:'',date:today(),trip:'',mi:0,rate:0,url:'',note:'',by:who(),...x};hf={doc:h,isNew,autoMi:isNew&&!h.mi};
  $('ht2').textContent=isNew?'Add a hike':'Edit hike';$('h-park').innerHTML=parkOpts(h.park,'Not in a national park');$('h-trip').innerHTML=tripOpts(h.trip||(h.date?tripOn(h.date):''));for(const [k,v] of [['n',h.n],['date',h.date],['mi',h.mi||''],['url',h.url],['note',h.note],['by',h.by],['rate',h.rate||'']])$('h-'+k).value=v;$('h-del').hidden=isNew;$('h-err').textContent='';trekHints();$('hdlg').showModal();
}
function trekHints(){const k=$('h-park').value,n=$('h-n').value.trim(),K=HIKES[k]||[];$('h-opts').innerHTML=K.map(h=>`<option value="${E(h.n)}">`).join('');const m=K.find(h=>flat(h.n)===flat(n));if(m?.m&&hf.autoMi)$('h-mi').value=m.m;$('h-find').href=findAT(n||'hike',k);$('h-find').textContent=n?`Look up ${n} on AllTrails`:'Look it up on AllTrails'}
function saveTrek(){
  const g=k=>$('h-'+k).value.trim(),u=g('url');if(!g('n')){$('h-err').textContent='Give the hike a name.';$('h-n').focus();return}if(u&&!ATOK(u)){$('h-err').textContent='That link should start with https://www.alltrails.com';return}
  const v={...hf.doc,n:g('n'),park:g('park'),date:g('date'),trip:g('trip'),mi:+g('mi')||0,rate:+g('rate')||0,url:u,note:g('note'),by:g('by')},isNew=hf.isNew;gset('parks27me',v.by);hf=null;$('hdlg').close();hubSet('hikes',v.id,v);if(form?.type==='log')formTreks();toast(isNew?v.n+' added.':'Hike updated.');
}
// Hikes for the day you're writing about
function formTreks(){const d=$('l-date').value,L=okDate(d)?dayTreks(d):[];$('l-treks').innerHTML=L.map(h=>trekRow(h)).join('')}
function trekClick(D){
  if(D.trek){openTrek(HUB.hikes[D.trek]);return true}
  if(D.did!==undefined){const i=D.did.indexOf('|'),k=D.did.slice(0,i),n=D.did.slice(i+1),nx=visits(k)[0];openTrek(null,{park:PARKS[k]?k:'',n,...(k&&nx?{date:iso(nx.d)}:{})});return true}
  if(D.lkhike!==undefined){openTrek(null,{date:okDate($('l-date').value)?$('l-date').value:today(),park:form.parks[0]||'',trip:$('l-trip').value});return true}
  if(D.join){sure('Combine these trips?',`Everything from ${HUB.past[D.join]?.name||'the other trip'} moves into this one, and the extra copy goes away. Nothing in your log is deleted.`,()=>joinTrips(tv,D.join),'Combine');return true}
  return false;
}
const HKACT={'h-save':()=>saveTrek(),'h-cancel':()=>{hf=null;$('hdlg').close()},'h-del':()=>sure('Delete this hike?','This removes it for both of you.',()=>{const h=hf.doc;hf=null;$('hdlg').close();hubSet('hikes',h.id,null);if(form?.type==='log')formTreks();toast('Hike deleted.')})};
function trekInit(){$('h-n').addEventListener('input',trekHints);$('h-park').addEventListener('change',trekHints);$('h-mi').addEventListener('input',()=>hf&&(hf.autoMi=false));$('h-date').addEventListener('change',()=>{if(hf?.isNew&&okDate($('h-date').value))$('h-trip').innerHTML=tripOpts(tripOn($('h-date').value))});$('hdlg').addEventListener('cancel',()=>hf=null);$('l-date').addEventListener('change',()=>form?.type==='log'&&formTreks())}

/* ---------- what belongs to a trip ---------- */
// You can only be on one trip at a time, so anything dated during a trip you took belongs to it, even if it was tagged with another copy.
const ofTrip=(x,id)=>{if(x.trip===id)return true;if(!x.date)return false;const t=HUB.past[id];if(t)return t.start<=x.date&&x.date<=(t.end||t.start);const p=P[id];if(!p||p.gone||!['done','next'].includes(p.status))return false;const [a,b]=planSpan(p);return iso(a)<=x.date&&x.date<=iso(b)};
const twins=id=>{const t=HUB.past[id];return t?Object.values(HUB.past).filter(o=>o.id!==id&&o.start<=t.end&&t.start<=o.end):[]};
function joinTrips(id,other){const a=HUB.past[id],b=HUB.past[other];if(!a||!b)return;const end=x=>x.end||x.start;
  hubSet('past',id,{...a,start:a.start<b.start?a.start:b.start,end:end(a)>end(b)?end(a):end(b),parks:[...new Set([...a.parks,...b.parks])],url:a.url||b.url,mi:a.mi||b.mi,note:[a.note,b.note!==a.note&&b.note].filter(Boolean).join('\n\n')});
  for(const c of ['log','pics','hikes','stays'])for(const x of Object.values(HUB[c]))if(x.trip===other)hubSet(c,x.id,{...x,trip:id});hubSet('past',other,null);toast('Trips combined.')}
