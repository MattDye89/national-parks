// Search across everything you've written and saved: entries, places, hikes, photo captions, parks and trips.
const FKS=[['all','All'],['log','Entries'],['place','Places'],['hike','Hikes'],['photo','Photos'],['book','Bookings and notes']];let fkd='all',fL=[],fmore=false;
const terms=q=>[...new Set(plainTxt(q).split(/[^a-z0-9']+/).filter(Boolean))];
// Every word has to match the start of a word, so "elk" doesn't turn up "welkin"
const fHit=(t,W)=>{const T=' '+plainTxt(t).replace(/[^a-z0-9']+/g,' ');return W.every(w=>T.includes(' '+w))};
const fAt=(T,w,from=0)=>{for(let i=T.indexOf(w,from);i>=0;i=T.indexOf(w,i+1))if(!i||!/[a-z0-9']/.test(T[i-1]))return i;return -1};
function fMark(s,W){
  const T=plainTxt(s);if(T.length!==s.length)return E(s);const M=[];for(const w of W)for(let i=fAt(T,w);i>=0;i=fAt(T,w,i+w.length))M.push([i,i+w.length]);
  M.sort((a,b)=>a[0]-b[0]||b[1]-a[1]);let o='',k=0;for(const [a,b] of M){if(a<k)continue;o+=E(s.slice(k,a))+'<mark>'+E(s.slice(a,b))+'</mark>';k=b}return o+E(s.slice(k));
}
// The sentence around the first match
function fClip(s,W){const T=plainTxt(s);let i=-1;if(T.length===s.length)for(const w of W){const j=fAt(T,w);if(j>=0&&(i<0||j<i))i=j}if(i<0)i=0;const a=i<50?0:s.indexOf(' ',i-45)+1,b=s.length<=a+170?s.length:Math.max(a+60,s.lastIndexOf(' ',a+170));return (a?'… ':'')+fMark(s.slice(a,b).replace(/\s/g,' '),W)+(b<s.length?' …':'')}
function searchAll(q){
  const W=terms(q);if(!W.length)return null;const pn=a=>a.map(k=>PARKS[k].n).join(' '),tn=e=>tripName(homeOf(e)||'');
  const log=story().map(e=>{const t=fHit(e.title,W)?3:fHit(e.text,W)?2:fHit([e.title,e.text,e.out,e.bed?.n,e.place,pn(e.parks),tn(e),...e.places.map(p=>p.n)].join(' '),W)?1:0;return t&&{e,t}}).filter(Boolean).sort((a,b)=>b.t-a.t||b.e.date.localeCompare(a.e.date));
  const pm=new Map();for(const e of story())for(const p of e.places)if(fHit(p.n+' '+KIND[p.c][1],W)){const k=flat(p.n);pm.has(k)?pm.get(k).L.push(e):pm.set(k,{p,L:[e]})}
  const score=n=>fHit(n,W)?plainTxt(n).startsWith(W[0])?0:1:2,place=[...pm.values()].sort((a,b)=>score(a.p.n)-score(b.p.n)||a.p.n.localeCompare(b.p.n));
  const hike=treks().filter(h=>fHit([h.n,h.note,h.park?PARKS[h.park].n:''].join(' '),W)).sort((a,b)=>score(a.n)-score(b.n)||(b.date||'').localeCompare(a.date||''));
  const photo=allPics().filter(({e,p})=>fHit([p.cap,HUB.pics[e.id]?[e.place,...e.places.map(x=>x.n),pn(e.parks)].join(' '):''].join(' '),W));
  const jump=[...Object.values(PARKS).filter(p=>fHit(p.n+' National Park',W)&&W.some(w=>!'national park'.includes(w))).map(p=>({k:'park:'+p.id,n:p.n,s:'National park'})),...[...new Set([...taken(),...plans().filter(ours).map(p=>p.id)])].filter(id=>fHit(tripName(id),W)).map(id=>({k:'trip:'+id,n:tripName(id),s:taken().includes(id)?'Trip':'Draft trip'}))];
  return {W,log,place,hike,photo,jump,book:bookHits(W)};
}
// Reservations, confirmation numbers, plans that aren't in the log yet, packing lists and trip notes
function bookHits(W){
  const o=[],put=(k,n,s,x='')=>o.push({k,n,s,x});
  for(const d of Object.values(HUB.papers))if(fHit([d.name,d.note,d.txt].join(' '),W))put('paper:'+d.id,d.name,['Document',tripName(d.trip)].filter(Boolean).join(', '),fHit(d.name,W)?'':clauseAt(d.txt,Math.max(0,plainTxt(d.txt).indexOf(W[0]?.w||W[0]||''))).slice(0,160));
  for(const s of Object.values(HUB.stays))if(fHit([s.name,s.kind,s.conf,s.note,s.pa,s.pb,s.park&&PARKS[s.park]?.n].join(' '),W))put('stay:'+s.id,s.name,[s.kind,s.start&&longDate(toD(s.start)),s.conf&&'confirmation '+s.conf].filter(Boolean).join(', '),s.note&&fHit(s.note,W)?s.note:'');
  const c0=cur;for(const p of plans().filter(p=>(ours(p)||p.status)&&!isH(p))){cur=p.id;
    if(p.trips[0].stops.length)for(const r of calc(p.trips[0]).rows)for(const x of permits(r,p))if(x.b.ref&&fHit(x.b.ref+' '+x.p.n,W))put('kit:'+p.id+':tix',x.p.n,p.name+', confirmation '+x.b.ref);
    for(const D of planDays(p)){const nt=dnote(D),sn=D.w===0&&D.kind==='stop'?D.r.s.note:'';if((nt.t||nt.n||sn)&&fHit([nt.t,nt.n,sn].join(' '),W))put('day:'+p.id+':'+D.id,dayName(D),p.name+', '+longDate(D.d),[sn,nt.n].filter(t=>t&&fHit(t,W))[0]||'');for(const x of dayItems(D))if(!x.stay&&fHit(x.n+' '+(x.note||''),W))put('day:'+p.id+':'+D.id,x.n,'Planned, '+p.name+', '+longDate(D.d),x.note&&fHit(x.note,W)?x.note:'')}
    for(const x of Object.values(p.kit?.info||{}))if(fHit(x.t+' '+x.v,W))put('kit:'+p.id+':info',x.t,p.name+', good to know',x.v);
    for(const x of Object.values(p.kit?.pack||{}))if(fHit(x.t,W))put('kit:'+p.id+':pack',x.t,p.name+', packing list')}
  cur=c0;return o;
}
function srchDraw(){
  const q=$('fq').value,R=searchAll(q),n=R?{log:R.log.length,place:R.place.length,hike:R.hike.length,photo:R.photo.length,book:R.book.length}:{};if(R)n.all=n.log+n.place+n.hike+n.photo+n.book+R.jump.length;
  $('fk').hidden=!R;$('fk').innerHTML=R?FKS.map(([k,t])=>`<button class="chip${fkd===k?' on':''}" type="button" data-fk="${k}" aria-pressed="${fkd===k}">${t} (${n[k]})</button>`).join(''):'';
  if(!R){$('fsay').textContent='Finds words in your log, places, hikes, photo captions, bookings, documents, confirmation numbers and trip notes.';$('fout').innerHTML='';fL=[];return}
  $('fsay').textContent=n[fkd]?'':fkd==='all'?`Nothing matches "${q.trim()}". Try fewer words.`:'None of these match.';fL=R.photo.map(x=>x.k);const W=R.W,one=fkd!=='all';
  const sec1=(k,t,L,f,wrap=h=>`<ul class="fr">${h}</ul>`)=>{if(!L.length||one&&fkd!==k)return '';const c=one?fmore?1e4:60:k==='photo'?8:5;return `<section><h3>${t}</h3>${wrap(L.slice(0,c).map(f).join(''))}${L.length>c?`<p><button class="b sm" data-${one?'fmore="1"':`fkd="${k}"`}>See all ${L.length}</button></p>`:''}</section>`};
  const row=(k,h,s,x='')=>`<li><button data-fgo="${E(k)}"><b>${h}</b><span class="m">${s}</span>${x?`<span class="fx1">${x}</span>`:''}</button></li>`;
  $('fout').innerHTML=(one||!R.jump.length?'':`<section><h3>Parks and trips</h3><ul class="fr">${R.jump.slice(0,6).map(x=>row(x.k,fMark(x.n,W),x.s)).join('')}</ul></section>`)
   +sec1('book','Bookings and notes',R.book,x=>row(x.k,fMark(x.n,W),fMark(x.s,W),x.x?fClip(x.x,W):''))
   +sec1('log','Entries',R.log,({e,t})=>row('log:'+e.id,fMark(e.title||e.place||'Entry',W),[longDate(toD(e.date)),tripName(homeOf(e)||'')].filter(Boolean).map(E).join(', '),e.text&&(t>1||fHit(e.text,W))?fClip(e.text,W):e.places.length?'Places: '+fMark(e.places.map(p=>p.n).join(', ').slice(0,300),W):''))
   +sec1('place','Places',R.place,({p,L})=>row('log:'+L[0].id+':'+p.n,`<i style="background:${KIND[p.c][2]}"></i>${fMark(p.n,W)}`,E(KIND[p.c][1])+', '+(L.length>1?`${L.length} days, last ${E(longDate(toD(L[0].date)))}`:E(longDate(toD(L[0].date))))))
   +sec1('hike','Hikes',R.hike,h=>row('hike:'+h.id,fMark(h.n,W),[h.mi&&h.mi+' miles',h.park&&PARKS[h.park].n,h.date?longDate(toD(h.date)):'Not done yet'].filter(Boolean).map(E).join(', '),h.note&&fHit(h.note,W)?fClip(h.note,W):''))
   +sec1('photo','Photos',R.photo,x=>`<button class="ph" data-photo="${x.k}" data-fph="1" aria-label="Open photo${E(x.p.cap?': '+x.p.cap:'')}"><img data-img="thumbs/${x.p.id}" alt="${E(x.p.cap)}"></button>`,h=>`<div class="phs">${h}</div>`);
  hydrate();
}
const srchOpen=()=>{if(openDlg())return;fkd='all';fmore=false;$('fnd').showModal();srchDraw();$('fq').focus();$('fq').select()};
// Opens the whole entry, marks the words and scrolls to the first one
function srchShow(id,W){
  const d=$('day-'+id);if(!d)return;d.querySelectorAll('details.rd').forEach(x=>x.open=true);if(!W?.length||!window.Highlight||!CSS.highlights)return;const R=[];
  const w=document.createTreeWalker(d,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement.closest('.tx')&&!n.parentElement.closest('summary')?1:2});let n;while(n=w.nextNode()){const T=plainTxt(n.data);if(T.length!==n.data.length)continue;for(const x of W)for(let i=fAt(T,x);i>=0&&R.length<400;i=fAt(T,x,i+x.length)){const r=new Range();r.setStart(n,i);r.setEnd(n,i+x.length);R.push(r)}}
  if(!R.length)return;CSS.highlights.set('found',new Highlight(...R));R.sort((a,b)=>a.compareBoundaryPoints(0,b));setTimeout(()=>{const y=R[0].getBoundingClientRect();if(y.height&&(y.top<60||y.bottom>innerHeight-120))scrollBy({top:y.top-innerHeight/3})},60);
}
function srchClick(D){
  if(D.fk){fkd=D.fk;fmore=false;srchDraw();$('fnd').scrollTop=0;return true}if(D.fmore){fmore=true;srchDraw();return true}if(D.fph){openPhoto(D.photo,fL);return true}
  if(!D.fgo){return false}
  const [t,id,...r]=D.fgo.split(':'),W=terms($('fq').value);$('fnd').close();
  if(t==='park')openPark(id);
  else if(t==='trip'){if(taken().includes(id))openTrip(id);else{cur=id;go(plan().trips[0].stops.length?'days':'plan')}}
  else if(t==='paper')paperOpen(id);
  else if(t==='stay')openStay(HUB.stays[id]);
  else if(t==='kit'){cur=id;ktab.v=r[0];bookings.set=true;go('bookings')}
  else if(t==='day'){cur=id;openDay(r.join(':'))}
  else if(t==='log'){const e=logBy(id),h=homeOf(e);if(!h){e.virt?openVirt(e.id):openEntry(e);return true}openTrip(h,id);srchShow(id,W);if(r.length){const n=r.join(':');setTimeout(()=>[...document.querySelectorAll(`#day-${id} [data-spot]`)].find(x=>x.dataset.spot===n)?.click(),400)}}
  else if(t==='hike'){const h=treks().find(h=>h.id===id),e=h.date&&story().find(e=>e.date===h.date);if(e&&homeOf(e))openTrip(homeOf(e),e.id);else if(tripOf(h.trip)&&taken().includes(h.trip))openTrip(h.trip);else openTrek(h)}
  return true;
}
const FDACT={find:()=>srchOpen(),fndx:()=>$('fnd').close()};
function srchInit(){
  let t;$('fq').addEventListener('input',()=>{clearTimeout(t);t=setTimeout(()=>{fmore=false;srchDraw()},120)});
  $('fq').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(t);srchDraw();if(e.target.value.trim())document.querySelector('#fout [data-fgo],#fout [data-photo]')?.focus()}});
  document.addEventListener('keydown',e=>{if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest('input,textarea,select,[contenteditable]')&&!openDlg()){e.preventDefault();srchOpen()}});
}
