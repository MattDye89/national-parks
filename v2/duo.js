// Two people, one trip: your own words beside each other's, a question you both answer, what you each want to do, and the photos you love.
// Each of these is its own small record, in a shelf the other two versions of the site don't read. They never see or change it.
// Reads a saved choice while the page is still loading
const lsG=k=>{try{return localStorage.getItem(k)||''}catch{return ''}};
const DUOK=['say','ask','mark','love','cover'];
const duoTidy=(o,v)=>DUOK.includes(v.k)?{...o,k:v.k,ref:str(v.ref,90),trip:v.trip?key(v.trip):'',date:okDate(v.date)?v.date:'',v:Math.round(num(v.v,-1,1,0)),text:str(v.text,4000),q:str(v.q,200),by:str(v.by,40)||'You'}:null;
const meIs=()=>who()||'You',mineD=x=>x.by===meIs()||x.by==='You'||x.by===gget('parks27me');
const duoL=(k,ref)=>Object.values(HUB.duo).filter(x=>x.k===k&&(ref===undefined||x.ref===ref)).sort((a,b)=>a.at-b.at),duoMine=(k,ref)=>duoL(k,ref).find(mineD);
function duoPut(k,ref,x){const old=duoMine(k,ref),id=old?.id||k+'-'+jhash(meIs()+'|'+ref)+uid();return hubSet('duo',id,x?{...old,id,k,ref,by:meIs(),...x}:null)}
const others=L=>listAnd([...new Set(L.filter(x=>!mineD(x)).map(x=>x.by))]);

/* ---------- a question for both of you ---------- */
// One for each day, the same on both phones. The other answer stays closed until you've given yours.
const ASKS=['What made you laugh today?','What surprised you?','What do you want to remember about the light?','What did we almost miss?','What was the best bite of the day?','Which ten minutes would you live again?','What did it smell like?','What did the other one do that you loved?','What was harder than you expected?','What would you tell a friend not to skip?','What was quiet about today?','What song goes with today?','Who did we meet?','What would you come back for?','What did you think about on the drive?','What animal stole the show?','What are you proud of from today?','If today were a postcard, what\'s the one line?','What did the map get wrong?','What made you feel small, in a good way?','What should we do more of tomorrow?','What was the best decision today?','What looked different from the pictures?','What did you notice that I might have missed?'];
const askFor=date=>ASKS[((toD(date)*7)%ASKS.length+ASKS.length)%ASKS.length];
const nameBox=()=>who()?'':`<label class="awho">Your name<input data-myname maxlength="40" autocomplete="given-name" value="${E(gget('parks27me'))}"></label>`;
const voice=(x,mine)=>`<blockquote class="vo${mine?' me':''}"><p>${E(x.text)}</p><cite>${E(x.by)}${mine?` <button class="lk" type="button" data-voed="${E(x.id)}">Edit</button>`:''}</cite></blockquote>`;
let voEd='';
// What you've typed but not saved yet. It survives the page being redrawn when the other person changes something.
const VDR=new Map();document.addEventListener('input',e=>{const D=e.target.dataset;if(D?.askt!==undefined)VDR.set('a'+D.askt,e.target.value);else if(D?.sayt)VDR.set('s'+D.sayt,e.target.value)});
function askHtml(ref,q,x={}){
  const A=duoL('ask',ref),me=A.find(mineD),th=A.filter(a=>!mineD(a)),Q=me?.q||th[0]?.q||q,ed=me&&voEd===me.id;
  return `<section class="ask"><p class="askq">${E(Q)}</p>${me&&!ed?`<div class="vos">${voice(me,true)}${th.map(a=>voice(a)).join('')}</div>${th.length?'':'<p class="m">Waiting for the other answer. It shows up here.</p>'}`:`<div class="askw">${nameBox()}<textarea rows="2" maxlength="2000" id="at-${jhash(ref)}" data-askt="${E(ref)}" aria-label="${E(Q)}" placeholder="Your answer">${E(VDR.get('a'+ref)??me?.text??'')}</textarea><p class="row"><button class="b" type="button" data-askgo="${E(ref)}" data-q="${E(Q)}" data-x="" data-dt="${x.date||''}" data-tp="${x.trip||''}">Save my answer</button>${th.length&&!me?`<span class="m seal">${E(others(th))} answered. Yours opens it.</span>`:''}</p></div>`}</section>`;
}

/* ---------- words for a day ---------- */
function sayHtml(date,trip,e){
  const S=duoL('say',date),me=S.find(mineD),th=S.filter(a=>!mineD(a)),inE=x=>e?.text&&plainTxt(e.text).includes(plainTxt(x.text).trim()),ed=!me||voEd===me.id;
  return `<section class="says"><h3>In your words</h3>${e?.text?`<div class="tx shr">${e.text.length>700?`<details class="rd"><summary><span class="clip4">${E(e.text)}</span></summary>${linkText(e)}</details>`:linkText(e)}</div>`:''}<div class="vos">${me&&!ed&&!inE(me)?voice(me,true):''}${th.filter(x=>!inE(x)).map(a=>voice(a)).join('')}</div>${ed?`<div class="askw">${nameBox()}<textarea rows="3" maxlength="4000" id="st-${date}" data-sayt="${date}" aria-label="Your words for this day" placeholder="${e?.text||th.length?'Add yours':'What do you want to remember?'}">${E(VDR.get('s'+date)??me?.text??'')}</textarea><p class="row"><button class="b" type="button" data-saygo="${date}" data-tp="${E(trip||'')}">Save my words</button></p></div>`:inE(me)?`<button class="lk" type="button" data-voed="${E(me.id)}">Change my words</button>`:''}</section>`;
}
// On a past day the shared journal is already on the page, so only what each of you added beside it shows
function voicesOnly(date,e){const S=duoL('say',date).filter(x=>!e?.text||!plainTxt(e.text).includes(plainTxt(x.text).trim()));return S.length?`<div class="vos">${S.map(x=>voice(x,mineD(x)&&voEd!==x.id)).join('')}</div>${S.some(x=>mineD(x)&&voEd===x.id)?sayHtml(date,bt,null):''}`:''}
const takeName=b=>{const n=b.closest('.askw,.rcb')?.querySelector('[data-myname]')?.value.trim();if(n)gset('parks27me',str(n,40))};

/* ---------- must do, or skip ---------- */
const markL=i=>duoL('mark',i).filter(x=>x.v),markOf=i=>duoMine('mark',i)?.v||0;
function markHtml(i){
  const me=markOf(i),th=markL(i).filter(x=>!mineD(x)),both=me>0&&th.some(x=>x.v>0),split1=th.some(x=>x.v&&me&&x.v!==me);
  return `<span class="mk2"><button type="button" class="mk${me>0?' on':''}" data-mk="${E(i)}|1" aria-pressed="${me>0}">Must do</button><button type="button" class="mk no${me<0?' on':''}" data-mk="${E(i)}|-1" aria-pressed="${me<0}">Skip</button>${both?'<span class="mkb">You both want this</span>':th.length?`<span class="mkb${split1?' sp':''}">${E(th[0].by)}: ${th[0].v>0?'must do':'skip'}</span>`:''}</span>`;
}
const markTag=i=>{const L=markL(i),y=L.filter(x=>x.v>0),n=L.filter(x=>x.v<0);return y.length>1?'<i class="mkt" title="You both want this">♥♥</i>':y.length?`<i class="mkt" title="${E(y[0].by)} wants this">♥</i>`:n.length>1?'<i class="mkt x" title="You both said skip">skip</i>':''};

/* ---------- photos you love ---------- */
const loves=id=>duoL('love',id).filter(x=>x.v>0),loveN=id=>new Set(loves(id).map(x=>x.by)).size;
function loveDraw(){
  const x=GV?.L[GV.i],b=$('vlove'),c=$('vcov'),p=$('vcard');if(!b)return;const on=!!x?.id;b.hidden=p.hidden=!on;if(!on){c.hidden=true;return}
  const n=loveN(x.id),me=!!duoMine('love',x.id)?.v;b.classList.toggle('on',me);b.setAttribute('aria-pressed',me);b.innerHTML=`${HEART}${n>1?'<span>You both love this</span>':n&&!me?`<span>${E(loves(x.id)[0].by)} loves this</span>`:''}`;const e=x.k&&picDoc(x.k.split(':')[0]),t=e&&homeOf(e);c.hidden=!t;if(t){const is=coverPic(t)?.p.id===x.id;c.textContent=is?'Trip cover':'Use as cover';c.setAttribute('aria-pressed',is)}
}
const HEART='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500C5 15.500 2.500 12 2.500 8.500a4.800 4.800 0 0 1 9.500-1.300 4.800 4.800 0 0 1 9.500 1.300c0 3.500-2.500 7-9.500 12z"/></svg>';

/* ---------- your photos as covers ---------- */
// The picture that stands for a trip: the one you chose, then one you both love, one either of you loves, or a wide one from a park day
let cvMem=null;const cvAll=()=>{if(cvMem)return cvMem;cvMem={t:new Map(),p:new Map()};setTimeout(()=>cvMem=null);return cvMem};
const cvRank=x=>loveN(x.p.id)*6+(x.e.parks.length?2:0)+((PSH[x.p.id]||1.2)>1.1?1.5:0)+(x.p.cap?.5:0);
function coverPic(id){
  const M=cvAll().t;if(M.has(id))return M.get(id);const t=tripOf(id);let b=null;if(t&&t.a<=tday()){const ch=duoL('cover',id).at(-1),L=allPics().filter(x=>ofTrip(x.e,id));b=ch&&L.find(x=>x.p.id===ch.text)||null;if(!b){let v=-1;for(const x of L){const r=cvRank(x);if(r>v){v=r;b=x}}}}M.set(id,b);return b;
}
function parkPic(k){const M=cvAll().p;if(M.has(k))return M.get(k);let b=null,v=-1;if(isSeen(k))for(const x of allPics()){if(!x.e.parks.includes(k))continue;const r=cvRank(x);if(r>v){v=r;b=x}}M.set(k,b);return b}
const pImg=(x,cls='')=>`<img class="cvr ${cls}" data-img="thumbs/${x.p.id}" data-full="photos/${x.p.id}" alt="">`;
const CVR=(id,cls='')=>{const x=coverPic(id),t=tripOf(id);return x?pImg(x,cls):ART(t?.parks[0]||'road',cls)},PKV=(k,cls='')=>{const x=parkPic(k);return x?pImg(x,cls):ART(k,cls)};

/* ---------- what the other one added ---------- */
const SEEN0=+lsG('tv2seen')||Date.now()-3*DAY;setTimeout(()=>gset('tv2seen',String(Date.now())),20000);
function newsL(){
  const me=x=>!x.by||mineD(x),o=[],add=(x,say,sub,at,img)=>{if(!me(x)&&x.at>Date.now()-30*DAY)o.push({by:x.by,at:x.at,say,sub,go:at,img,fresh:x.at>SEEN0})};
  for(const e of Object.values(HUB.log))add(e,`wrote about ${e.title||autoTitle(e)||md(toD(e.date))}`,tripName(homeOf(e)||'')||longDate(toD(e.date)),`data-day="${e.id}"`,e.photos[0]?.id);
  const G=new Map();for(const e of Object.values(HUB.pics)){if(me(e))continue;const k=e.by+Math.floor(e.at/36e5);const g=G.get(k);if(g){g.n++;g.at=Math.max(g.at,e.at)}else G.set(k,{n:1,by:e.by,at:e.at,e})}
  for(const g of G.values())add({by:g.by,at:g.at},`added ${pl(g.n,'photo')}`,g.e.places[0]?.n||g.e.place||md(toD(g.e.date)),`data-photo="${g.e.id}:0"`,g.e.photos[0].id);
  for(const h of Object.values(HUB.hikes))add(h,`saved a hike, ${h.n}`,h.mi?h.mi+' miles':'',`data-trek="${h.id}"`);
  for(const d of Object.values(HUB.papers))add(d,`added ${d.name}`,tripName(d.trip)||'Waiting to be sorted',`data-paper="${d.id}"`);
  for(const x of Object.values(HUB.duo)){if(x.k==='say')add(x,'added words to '+md(toD(x.ref)),x.text.slice(0,90),`data-dayd="${E(x.trip)}|${x.ref}"`);else if(x.k==='ask')add(x,'answered a question',duoMine('ask',x.ref)?x.text.slice(0,90):`${x.q} Yours opens it.`,x.date?`data-dayd="${E(x.trip)}|${x.date}"`:`data-one="${E(x.trip)}"`);else if(x.k==='mark'&&x.v)add(x,x.v>0?'marked a must do':'marked a skip',x.text,`data-one="${E(x.trip)}"`);else if(x.k==='love'&&x.v)add(x,'loved a photo','',`data-pid="${E(x.ref)}"`,x.ref)}
  // Several answers or hearts from one person share a line
  const S=new Map(),R=[];for(const x of o.sort((a,b)=>b.at-a.at)){const k=/^(answered a question|loved a photo|marked a must do)$/.test(x.say)&&x.by+x.say;if(k&&S.has(k)){const f=S.get(k);f.n++;f.fresh||=x.fresh;f.say=f.one.replace(/ a (question|photo|must do)$/,(_,w)=>` ${f.n} ${w}s`);continue}if(k){x.n=1;x.one=x.say;S.set(k,x)}R.push(x)}return R;
}
function newsHtml(){
  const L=newsL().slice(0,5);if(!L.length)return '';const by=[...new Set(L.map(x=>x.by))];
  return `<section class="hp news"><h3>Lately from ${E(listAnd(by))}</h3>${L.map(x=>`<button type="button" class="nwr" ${x.go}>${x.img?`<img data-img="thumbs/${x.img}" alt="">`:`<i>${E(x.by[0].toUpperCase())}</i>`}<span><b>${E(by.length>1?x.by+' '+x.say:x.say[0].toUpperCase()+x.say.slice(1))}</b><small>${E([x.sub,ago(x.at)].filter(Boolean).join(' · '))}</small></span>${x.fresh?'<em>New</em>':''}</button>`).join('')}</section>`;
}
function duoClick(b,D){
  if(D.askgo!==undefined){const t=b.closest('.askw').querySelector('textarea'),v=t.value.trim();if(!v){t.focus();return true}takeName(b);voEd='';VDR.delete('a'+D.askgo);duoPut('ask',D.askgo,{text:v,q:D.q,trip:D.tp,date:D.dt});const th=duoL('ask',D.askgo).filter(x=>!mineD(x));if(th.length)toast(`${others(th)}'s answer is open.`);return true}
  if(D.saygo){const t=b.closest('.askw').querySelector('textarea'),v=t.value.trim();takeName(b);voEd='';VDR.delete('s'+D.saygo);sayKeep(D.saygo,D.tp,v);return true}
  if(D.voed){voEd=D.voed;render();document.querySelector(`[data-askt="${HUB.duo[voEd]?.ref}"],[data-sayt="${HUB.duo[voEd]?.ref}"]`)?.focus();return true}
  if(D.mk){const i=D.mk.lastIndexOf('|'),r=D.mk.slice(0,i),v=+D.mk.slice(i+1),x=find1(r);duoPut('mark',r,{v:markOf(r)===v?0:v,trip:cur,text:x?.n||''});return true}
  if(D.pid){const L=allPics(),i=L.findIndex(x=>x.p.id===D.pid);if(i>=0)picShow(L,i);return true}
  return false;
}
const find1=i=>{for(const s of plan().trips[0].stops)if(s.x?.[i])return s.x[i];return null};
// Saves your words for a day. The first words on a day with none also go in the shared journal, so books and the other versions of the site have them.
function sayKeep(date,trip,v,{quiet}={}){
  const e=trip&&tripDay(trip,date),old=duoMine('say',date);if(!v){if(old)duoPut('say',date,null);return}
  const t0=tripOf(trip),L=[];if(t0&&(!e?.text||old&&e.text===old.text)&&date<=today()){const x=e||{id:'e'+uid()+uid(),date,title:'',text:'',parks:[],place:'',places:[],lat:null,lon:null,trip,by:meIs(),photos:[]};L.push(['log',x.id,{...x,text:v,todo:1}])}
  const id=old?.id||'say-'+jhash(meIs()+'|'+date)+uid();L.push(['duo',id,{...old,id,k:'say',ref:date,trip:trip||'',date,text:v,by:meIs()}]);hubMany(L);if(!quiet)toast('Your words are saved.');
}
// Opens pictures large, in the order given
const picShow=(L,i)=>galOpen(L.map(x=>{const e=picDoc(x.e.id)||x.e;return {id:x.p.id,k:x.k,t:ownLabel(e,x.p),d:'',c:[picWhere(e,x.p).town,longDate(toD(e.date))+(e.by?', by '+e.by:'')].filter(Boolean).join(' · ')}}),i);
const DUOACT={vlove:()=>{const x=GV?.L[GV.i];if(!x?.id)return;const on=!duoMine('love',x.id)?.v;duoPut('love',x.id,{v:on?1:0});loveDraw()},vcov:()=>{const x=GV?.L[GV.i],e=x?.k&&picDoc(x.k.split(':')[0]),t=e&&homeOf(e);if(!t)return;const id='cover-'+jhash(t);hubSet('duo',id,{id,k:'cover',ref:t,trip:t,text:x.id,by:meIs()});loveDraw();toast('This is the cover now.')},vcard:()=>{const x=GV?.L[GV.i];if(x?.id)pcOpen(x.id)}};
