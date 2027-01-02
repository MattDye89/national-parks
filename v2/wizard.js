// The trip wizard: eight questions, then three full outlines worked out from your answers, the seasons, drive times and how long each park takes.
// Everything is figured on this device, so it works with no signal and with no keys.
const WZK='parks27wiz',WZ={step:0,out:null,pick:0,busy:0,ban:[],run:0,a:{where:[],seen:1,must:[],when:'',date:'',days:10,go:'any',leg:6,pace:1,like:[],sleep:''}};
try{const v=JSON.parse(gget(WZK)||'null');if(v?.a)Object.assign(WZ,{step:Math.min(8,Math.max(0,v.step|0)),a:{...WZ.a,...v.a}})}catch{}if(WZ.step>7)WZ.step=7;
const wzKeep=()=>gset(WZK,JSON.stringify({step:WZ.step,a:WZ.a}));
// [name, parks, the one whose drawing stands for it]
const WZR={nw:['Pacific Northwest','olym mora noca crla','mora'],ca:['California and Nevada','redw lavo yose sequ kica pinn chis jotr deva grba','yose'],ut:['Utah canyon country','zion brca care arch cany','arch'],sw:['Desert Southwest','grca pefo sagu chir whsa cave gumo bibe','sagu'],rk:['The Rockies','glac yell grte romo blca meve grsa','grte'],pl:['Dakota plains','badl wica thro','badl'],gl:['Great Lakes and Midwest','voya isro indu cuva jeff','voya'],ap:['Appalachians and the South','grsm shen neri maca cong hosp','grsm'],ne:['New England','acad','acad'],fl:['Florida','ever bisc drto','ever'],ak:['Alaska','dena kefj glba katm lacl wrst gaar kova','dena'],is:['Hawaii and the islands','hale havo viis npsa','havo']};
// h hiking, d scenic drives, w wildlife, s night skies, c strange landscapes, t big trees, l lakes and coast, i history, q quiet
const WZT=Object.fromEntries('acad hdlt,arch hcs,badl dcws,bibe hswq,bisc lwq,blca dcsq,brca hdcs,cany hdcs,care dcsiq,cave cw,chis lwhq,chir hcwq,cong twql,crla dlsh,cuva htil,deva dcs,drto liwq,ever wl,glac hdwl,grba chsq,grca hdcis,grsm hdtwi,grsa csq,grte hdwl,gumo hq,hosp i,indu l,isro hlwq,jeff i,jotr hcs,kica tdhq,lavo cdhq,maca ci,meve id,mora hdt,neri hlid,noca hdqt,olym tlhw,pefo cdiq,pinn hcwq,redw tld,romo hdws,sagu hst,sequ tch,shen dhw,thro wdqc,voya lsqw,whsa cs,wica cw,yell cwdl,yose htd,zion hc,dena wdhq,gaar qhw,glba lw,katm wlq,kefj lwh,kova qw,lacl ql,wrst qhi,hale shd,havo cdhi,npsa lq,viis lhi'.split(',').map(x=>x.split(' ')));
const WZL=[['h','Hiking','hike'],['d','Scenic drives','road'],['w','Wildlife','tree'],['s','Dark night skies','peak'],['c','Strange landscapes','arch'],['t','Giant trees','tree'],['l','Lakes and coast','wave'],['i','History','fort'],['q','Getting away from crowds','dune'],['r','Stops along the way','bridge']];
const WZM=['January','February','March','April','May','June','July','August','September','October','November','December'];
const wzAll=()=>{const R=WZ.a.where,L=R.length?R.flatMap(r=>WZR[r][1].split(' ')):Object.entries(WZR).filter(([k])=>k!=='ak'&&k!=='is').flatMap(([,r])=>r[1].split(' '));return [...new Set(L)].filter(k=>PARKS[k])};
// Parks still in the running after the answers so far
const wzPool=()=>{const a=WZ.a,L=wzAll().filter(k=>!a.seen||!isSeen(k));return [...new Set([...a.must,...(L.length?L:wzAll())])].filter(k=>PARKS[k]&&!WZ.ban.includes(k))};
const wzMonth=()=>WZ.a.date?+WZ.a.date.slice(5,7)-1:WZ.a.when===''||WZ.a.when==='any'?null:+WZ.a.when;
const wzGood=m=>{const L=wzPool();return L.length?L.reduce((n,k)=>n+ +PARKS[k].s[m],0)/L.length/3:0};

/* ---------- the questions ---------- */
const wzOn=(v,x)=>` class="wzo${v?' on':''}" type="button" aria-pressed="${!!v}" data-wz="${x}"`;
const WZQ=[
  {k:'where',t:'Where do you want to go?',s:'Choose as many as you like. Leave it blank for anywhere in the lower 48.',h:a=>`<div class="wzr">${Object.entries(WZR).map(([k,[n,p,art]])=>{const P=p.split(' ').filter(x=>PARKS[x]),u=P.filter(x=>!isSeen(x)).length;return `<button${wzOn(a.where.includes(k),'where '+k)}>${ART(art)}<b>${n}</b><small>${u?pl(u,'new park'):'All visited'}</small></button>`}).join('')}</div><label class="chk"><input type="checkbox" data-wzc="seen"${a.seen?' checked':''}> Only parks we haven't visited</label>`},
  {k:'must',t:'Is there a park you have to see?',s:'Every outline will include the ones you choose. It\'s fine to skip this.',h:a=>{const L=wzAll().filter(k=>!a.seen||!isSeen(k)),x=a.must.filter(k=>!L.includes(k));return `<div class="wzp">${[...x,...L].map(k=>`<button${wzOn(a.must.includes(k),'must '+k)}>${ART(k)}<b>${E(PARKS[k].n)}</b></button>`).join('')}</div><label class="wzs">Another park<select data-wzs="must"><option value="">Choose</option>${Object.values(PARKS).filter(p=>!L.includes(p.id)&&!x.includes(p.id)).sort((p,q)=>p.n.localeCompare(q.n)).map(p=>`<option value="${p.id}">${E(p.n)}</option>`).join('')}</select></label>`}},
  {k:'when',t:'When do you want to go?',s:'Taller bars mean better weather and more open roads in the parks still in the running.',h:a=>`<div class="wzm">${WZM.map((n,m)=>{const g=wzGood(m);return `<button${wzOn(!a.date&&a.when===String(m),'when '+m)} title="${g>.85?'Best':g>.6?'Good':g>.35?'Mixed':'Poor'} season"><i style="height:${Math.round(8+g*58)}px;background:${g>.85?'#2f7a46':g>.6?'#8fae4a':g>.35?'#e5a53a':'#c9785c'}"></i><b>${n.slice(0,3)}</b></button>`}).join('')}</div><div class="row"><button${wzOn(!a.date&&a.when==='any','when any')}><b>Pick the best month for us</b></button><label class="wzs">Or leave on<input type="date" data-wzs="date" min="${iso(tday())}" max="2035-12-31" value="${E(a.date)}"></label></div>`},
  {k:'days',t:'How long can you be away?',s:'Count every day, from leaving home to getting back.',h:a=>`<div class="wzd"><button class="b" type="button" data-wz="day -1" aria-label="One day less">−</button><output><b>${a.days}</b>${a.days===1?'day':'days'}</output><button class="b" type="button" data-wz="day 1" aria-label="One day more">+</button></div><div class="row wzq">${[[4,'Long weekend'],[7,'One week'],[10,'Ten days'],[14,'Two weeks'],[21,'Three weeks'],[30,'A month']].map(([d,n])=>`<button${wzOn(a.days===d,'days '+d)}><b>${n}</b></button>`).join('')}</div>`},
  {k:'go',t:'How do you want to get there?',s:'Times are figured from home, with the driving limits in your Settings.',h:a=>`<div class="wz3">${[['drive','Drive from home','Your own car or RV the whole way','road'],['fly','Fly, then rent a car','More time in the parks, and it costs more','grca'],['any','Whichever works better','Each outline uses the one that gets you more','yell']].map(([k,n,d,art])=>`<button${wzOn(a.go===k,'go '+k)}>${ART(art)}<b>${n}</b><small>${d}</small></button>`).join('')}</div><h3>The longest drive you'd want between two parks</h3><div class="row wzq">${[3,4,6,8,12].map(h=>`<button${wzOn(a.leg===h,'leg '+h)}><b>${h===12?'No limit':h+' hours'}</b></button>`).join('')}</div>`},
  {k:'pace',t:'What pace feels right?',s:'This sets how many parks fit and how full each day is.',h:a=>`<div class="wz3">${[[0,'Take it slow','Fewer parks, extra days, room to linger','olym'],[1,'A good mix','The time most guides suggest at each park','romo'],[2,'See the most','Short stays and full days','arch']].map(([k,n,d,art])=>`<button${wzOn(a.pace===k,'pace '+k)}>${ART(art)}<b>${n}</b><small>${d}</small></button>`).join('')}</div>`},
  {k:'like',t:'What do you love most?',s:'Choose as many as you like. Parks known for these come first, and so do the things planned in them.',h:a=>`<div class="wzl">${WZL.map(([k,n,p])=>`<button${wzOn(a.like.includes(k),'like '+k)}><svg viewBox="0 0 30 30" aria-hidden="true">${EPI[p]||EPI.boot}</svg><b>${n}</b></button>`).join('')}</div>`},
  {k:'sleep',t:'Where do you like to sleep?',s:'Your outline names places to look at in each park.',h:a=>`<div class="wz3 four">${[['rv','RV or camper','Campgrounds with room for it','deva'],['tent','A tent','Campgrounds inside the parks','yose'],['lodge','Park lodges','Historic lodges and cabins where there are any','crla'],['hotel','Hotels in town','The closest base towns','jeff']].map(([k,n,d,art])=>`<button${wzOn(a.sleep===k,'sleep '+k)}>${ART(art)}<b>${n}</b><small>${d}</small></button>`).join('')}</div>`}];
// The trip so far, as one sentence
function wzSay(){
  const a=WZ.a,R=a.where.map(k=>(/^(nw|sw|pl|gl|ap)$/.test(k)?'the ':'')+WZR[k][0].replace(/^The /,'the ')),m=wzMonth(),L=WZL.filter(x=>a.like.includes(x[0])).map(x=>x[1].toLowerCase()),b=v=>`<b>${E(v)}</b>`;
  const on=n=>WZ.step>=n;return `${on(3)?`<b>${pl(a.days,'day')}</b> in`:'A trip to'} ${b(R.length?listAnd(R):'any part of the country')}${on(2)?`${a.date?' leaving ':' in '}${b(a.date?longDate(toD(a.date)):m===null?'the best month':WZM[m])}`:''}${a.must.length&&WZ.step>=1?`, with <b>${E(listAnd(a.must.map(k=>PARKS[k].n)))}</b> for sure`:''}.${on(4)?` ${b({drive:'Driving from home',fly:'Flying, then a rental car',any:'Driving or flying'}[a.go])}`:''}${on(5)?`, ${b(['taking it slow','at an easy pace','seeing the most'][a.pace])}`:''}${L.length&&WZ.step>=6?`, for <b>${E(listAnd(L))}</b>`:''}${on(4)?'.':''}`;
}

/* ---------- working out a trip ---------- */
const wzVal=(k,m)=>{const a=WZ.a,q=m===null?2.6:+PARKS[k].s[m],hit=a.like.filter(x=>WZT[k]?.includes(x)).length;return a.must.includes(k)?9:q<1?0:(.6+q*.45+hit*.55)*(isSeen(k)?.55:1)*(q<2?.6:1)};
const wzLen=(k,pace)=>{const r=REC[k]||{lo:1,d:2,hi:2};return pace===2?r.lo:pace===0?r.hi:r.d||r.lo};
// The order that drives least, out and back from home, or around from an airport
function wzOrder(S,fly){
  const H=PTS.home,len=L=>{let n=fly?leg(L.at(-1),L[0]).mi*.35:leg(H,L[0]).mi+leg(L.at(-1),H).mi;for(let i=1;i<L.length;i++)n+=leg(L[i-1],L[i]).mi;return n};let o=[];
  for(const s of S){let b=null;for(let j=0;j<=o.length;j++){const c=[...o.slice(0,j),s,...o.slice(j)],l=len(c);if(!b||l<b.l)b={c,l}}o=b.c}
  let L=len(o),go=o.length>2;while(go){go=false;for(let i=0;i<o.length;i++)for(let j=i+1;j<o.length;j++){const c=[...o.slice(0,i),...o.slice(i,j+1).reverse(),...o.slice(j+1)],l=len(c);if(l<L-1){o=c;L=l;go=true}}}return o;
}
const wzStop=(k,d)=>({k:'z'+k,id:k,n:PARKS[k].n,lat:PARKS[k].lat,lon:PARKS[k].lon,d,t:0,note:''});
function wzTrip(ks,days,fly,start){const S=wzOrder(ks.map(k=>wzStop(k,days[k])),fly);if(fly){S[0].fly=true;S.forEach((s,i)=>{if(i&&leg(S[i-1],s).hr>11)s.fly=true})}return {k:'z',name:'Trip',start,ret:0,from:'home',to:'home',stops:S,...(fly?{fb:true}:{})}}
// A starting Saturday in the month asked for, far enough ahead to book
function wzStart(m){const a=WZ.a;if(a.date)return a.date;const n=tday()+21;let [y]=iso(n).split('-').map(Number);for(;;y++){let d=Date.UTC(y,m,5)/DAY;while(wd(d)!==6)d++;if(d>=n)return iso(d)}}
const wzBest=ks=>{let b=0,v=-1;for(let m=0;m<12;m++){const q=ks.map(k=>+PARKS[k].s[m]),s=Math.min(...q)*1.2+q.reduce((a,x)=>a+x,0)/q.length-ks.reduce((n,k)=>n+ +(INFO[k]?.c?.[m]||2),0)/ks.length*.25;if(s>v+.001){v=s;b=m}}return b};
// Grows one trip from a first park, adding whichever gives the most for the days it takes
function wzGrow(seed,pool,fly,pace){
  const a=WZ.a,m=wzMonth(),max=a.days,pen=[.16,.1,.055][pace],st=wzStart(m??5),val=Object.fromEntries(pool.map(k=>[k,wzVal(k,m)])),D={};let S=[...new Set([...a.must,...(seed?[seed]:[])])];for(const k of pool)D[k]=wzLen(k,pace);
  const fit=ks=>{const t=wzTrip(ks,D,fly,st),c=calc(t);return {t,c,hr:c.hr,ok:c.days<=max&&(a.leg>=12||c.rows.every((r,i)=>!i||r.l.air||r.l.hr<=a.leg+.25))}};
  let f=fit(S);
  // Shorter stays before giving up on a park you have to see
  while(f.c.days>max&&S.some(k=>D[k]>1)){const k=[...S].sort((x,y)=>D[y]-D[x])[0];D[k]--;f=fit(S)}
  if(f.c.days>max&&!a.must.length)return null;
  for(let go=f.c.days<=max;go;){go=false;let b=null;for(const k of pool){if(S.includes(k)||val[k]<=0||farAt(PARKS[k])!==farAt(PARKS[S[0]]))continue;if(a.leg<12&&!S.some(s=>leg(PARKS[s],PARKS[k]).hr<=a.leg+.25))continue;const g=fit([...S,k]);if(!g.ok)continue;const v=(val[k]-pen*Math.max(0,g.hr-f.hr))/(g.c.days-f.c.days+.5);if(v>0&&(!b||v>b.v))b={k,g,v}}if(b){S.push(b.k);f=b.g;go=true}}
  // Days left over go to the parks that reward them
  for(let n=max-f.c.days;n>0;n--){const k=S.filter(k=>D[k]<(REC[k]?.hi||2)+(pace===0?1:0)).sort((x,y)=>val[y]/D[y]-val[x]/D[x])[0];if(!k)break;D[k]++;const g=fit(S);if(g.c.days>max){D[k]--;break}f=g}
  const inHr=f.c.rows.reduce((n,r)=>n+r.t,0)+f.c.ret,score=S.reduce((n,k)=>n+val[k]*Math.sqrt(D[k]/wzLen(k,1)),0)-pen*f.hr-(f.c.flights?.5:0)-.12*inHr;return {ks:f.t.stops.map(s=>s.id),t:f.t,c:f.c,fly,pace,score,over:f.c.days>max};
}
async function wzMake(){
  const a=WZ.a,run=++WZ.run;WZ.busy=1;WZ.out=null;WZ.pick=0;wzDraw();await new Promise(r=>setTimeout(r,60));
  const pool=wzPool(),m=wzMonth(),seeds=[...pool].filter(k=>wzVal(k,m)>0).sort((x,y)=>wzVal(y,m)-wzVal(x,m)).slice(0,16),all=[],modes=a.go==='any'?[false,true]:[a.go==='fly'];let t0=performance.now();
  for(const s of seeds.length?seeds:pool.slice(0,6))for(const fly of modes){const near=pool.filter(k=>k===s||a.must.includes(k)||crow(PARKS[k],PARKS[s])<1100),x=wzGrow(s,near,fly,a.pace);if(x)all.push(x);if(performance.now()-t0>40){await new Promise(r=>setTimeout(r));t0=performance.now();if(run!==WZ.run)return}}
  // Three that differ from each other, best first
  all.sort((x,y)=>x.over-y.over||y.score-x.score);const out=[],same=(x,y)=>x.ks.filter(k=>y.ks.includes(k)).length/new Set([...x.ks,...y.ks]).size;
  for(const [lim,least] of [[.45,.55],[.7,.55],[.99,.55],[.7,0]])for(const x of all)if(out.length<3&&(!out.length||x.score>=out[0].score*least)&&!out.includes(x)&&out.every(y=>same(x,y)<=lim))out.push(x);
  for(const x of out){if(m===null&&!a.date){x.t.start=wzStart(wzBest(x.ks));x.c=calc(x.t)}if(a.like.includes('r'))wzWay(x);wzFill(x);x.st=stats({trips:[x.t]})}
  if(run!==WZ.run)return;wzTag(out);WZ.out=out;WZ.busy=0;if(view==='wiz')wzDraw();
}
// A historic site or monument partway along the longer drives, when it's hardly out of the way
function wzWay(x){
  for(let n=0;n<4;n++){const r=x.c.rows.slice(1).filter(r=>!r.l.air&&r.l.hr>=2.5&&!vias(r.s,false).length&&!r.s.wz)[0];if(!r)return;r.s.wz=1;const p=x.t.stops[r.i-1],q=r.s,d=crow(p,q);let b=null;for(const c in AREA){if(PARKS[c])continue;const s=SITE1(c),e=crow(p,s),f=crow(s,q);if(e+f-d>22||e<d*.2||f<d*.2)continue;const v=e+f-d+Math.abs(e-f)*.05;if(!b||v<b.v)b={v,s,n:AREA[c].n.replace(/\s+/g,' ')}}
    if(!b)continue;const was=x.c.days;q.x={...q.x,['v'+r.i]:{n:str(b.n,80),c:'hist',lat:+b.s.lat.toFixed(4),lon:+b.s.lon.toFixed(4),rt:1,w:0,o:1}};const c=calc(x.t);if(c.days>Math.max(was,WZ.a.days)){const y={...q.x};delete y['v'+r.i];q.x=y}else x.c=c}
}
// Something to do each day, starting with what you love
function wzFill(x){
  const a=WZ.a,per=[2,3,4][a.pace],ez=a.like.includes('h')?{Moderate:0,Easy:1,Hard:a.pace?2:3}:{Easy:0,Moderate:1,Hard:3};
  for(const s of x.t.stops){const k=s.id,I=PINFO[k];if(!I)continue;const hs=[...(HIKES[k]||[])].sort((p,q)=>(ez[p.d]??2)-(ez[q.d]??2)).filter(h=>h.d!=='Hard'||a.like.includes('h')),H=hs.map(h=>({n:h.n,c:'hike',mi:h.m})),V=I.see.filter(n=>!NOTPLACE.test(n)&&!hs.some(h=>flat(h.n).includes(flat(n))||flat(n).includes(flat(h.n)))).map(n=>({n:str(n,80),c:'poi'})),o={};let i=0;
    for(let w=0;w<s.d;w++){const n=w||s.d===1?per:per-1,L=[];for(let j=0;j<n;j++){const h=a.like.includes('h')?j%2===0:j===1,y=(h?H.shift():V.shift())||V.shift()||H.shift();if(y)L.push(y)}L.forEach((y,j)=>o['a'+ ++i]={...y,lat:null,lon:null,w,o:j+1})}
    s.x={...Object.fromEntries(Object.entries(s.x||{}).filter(([q])=>q[0]==='v')),...o};const B=wzBeds(k);s.note=str([B&&'Places to stay: '+B,I.todo.slice(0,3).join('. ')].filter(Boolean).join('\n'),500)}
}
const wzBeds=k=>{const a=WZ.a.sleep,I=PINFO[k];if(!I)return '';const camp=I.stay.filter(s=>/camp/i.test(s.n)&&!/backcountry|on foot/i.test(s.n+s.d)&&!(a==='rv'&&/small rigs|tents only|walk in|boat only|length/i.test(s.d))),lod=I.stay.filter(s=>!/camp(ground|site)/i.test(s.n)),L=(a==='lodge'?lod:a==='hotel'?[]:camp).slice(0,2).map(s=>s.n);return L.length?L.join(', '):String(Array.isArray(I.base)?I.base.join(', '):I.base||'').split(', ').slice(0,3).join(', ')};
function wzTag(L){
  const top=(f,n)=>{const S=[...L].sort((x,y)=>f(y)-f(x));if(S.length>1&&f(S[0])>f(S[1])+1e-6&&!S[0].tag)S[0].tag=n};L[0]&&(L[0].tag='Best match');top(x=>x.ks.length,'Most parks');top(x=>-x.c.hr,'Least driving');top(x=>x.c.rows.reduce((n,r)=>n+(season(r)||0),0)/x.ks.length,'Best weather');top(x=>-x.st.cost,'Lowest cost');for(const x of L)x.tag??='Another good fit';
  for(const x of L){const N=x.ks.map(k=>PARKS[k].n),R=Object.entries(WZR).map(([,r])=>[r[0],x.ks.filter(k=>r[1].split(' ').includes(k)).length]).sort((p,q)=>q[1]-p[1]);x.name=N.length<3?N.join(' and '):R[0][1]===N.length&&N.length>3&&!L.some(y=>y!==x&&y.name===R[0][0])?R[0][0]:`${N[0]} to ${N.at(-1)}`}
}

/* ---------- the page ---------- */
function wizView(){if(WZ.step>=8&&!WZ.out&&!WZ.busy)WZ.step=7;wzDraw()}
function wzDraw(){
  const el=$('v-wiz');if(view!=='wiz')return;if(WZ.step>=8){wzShow(el);return}
  const q=WZQ[WZ.step],n=wzPool().length,y=scrollY;el.innerHTML=`<p class="m"><a href="#plans">Planner</a></p><div class="wz"><div class="wzc"><div class="wzb" role="progressbar" aria-valuemin="1" aria-valuemax="8" aria-valuenow="${WZ.step+1}" aria-label="Question ${WZ.step+1} of 8">${WZQ.map((_,i)=>`<button type="button" data-wz="to ${i}"${i<=WZ.step?' class="on"':''} aria-label="Question ${i+1}"></button>`).join('')}</div><h2>${q.t}</h2><p class="wzh">${q.s}</p>${q.h(WZ.a)}<p class="row wzf">${WZ.step?'<button class="b" type="button" data-wz="back">Back</button>':''}<button class="b go" type="button" data-wz="next">${WZ.step===7?'Make our outlines':q.k==='must'&&!WZ.a.must.length?'Skip':'Next'}</button></p></div>
  <aside class="wzt"><canvas id="wz-m" role="img" aria-label="Parks still in the running"></canvas><p class="wzn"><b>${pl(n,'park')}</b> still in the running</p><p class="wzy">${wzSay()}</p></aside></div>`;scrollTo(0,y);wzMap($('wz-m'),null);
}
function wzMap(c,x){
  if(!c)return;requestAnimationFrame(()=>{const W=c.clientWidth,H=Math.round(W*(x?.62:.66)),d=Math.min(2,devicePixelRatio||1);if(!W)return;c.width=W*d;c.height=H*d;c.style.height=H+'px';const g=c.getContext('2d');g.scale(d,d);
    if(x){const S=segs(x.t).filter(s=>!farAt(x.t.stops[0])||farAt(s.a)&&farAt(s.b));pbMap(g,0,0,W,H,{runs:S.filter(s=>!s.air).map(s=>legLine(s.a,s.b)||[s.a,s.b]),air:S.filter(s=>s.air).map(s=>[s.a,s.b]),pins:x.t.stops.map((s,i)=>({n:s.n,c:'poi',pk:1,lat:s.lat,lon:s.lon,no:i+1})),min:30,rad:0,r:9});return}
    const L=wzPool().map(k=>PARKS[k]),F=L.filter(p=>!farAt(p)),A=F.length?F:L;if(A.length)pbMap(g,0,0,W,H,{pins:A.map(p=>({n:p.n,c:WZ.a.must.includes(p.id)?'hist':'state',lat:p.lat,lon:p.lon,dot:1,lab:3})),min:30,rad:0,big:1.5})});
}
function wzDays(x){
  const t=x.t,c=x.c,h=[];let n=0;const day=(d,body,cl='')=>h.push(`<li class="${cl}"><span class="wzdn"><b>Day ${++n}</b>${dow(d)} ${md(d)}</span><div>${body}</div></li>`),I=(s,w)=>Object.values(s.x||{}).filter(v=>!v.rt&&v.w===w).sort((p,q)=>p.o-q.o);
  for(const r of c.rows){const s=r.s,V=vias(s,false),by=r.l.air?`Fly to ${E(r.l.ap)}${r.l.h1>.3?`, then drive ${dtxt(r.l.h1)}`:''}`:`Drive ${N(r.l.mi)} miles, about ${dtxt(r.l.hr)}${r.t?' in all':''}`;
    for(let i=0;i<r.t;i++)day(r.a-r.t+i,`<p>${i?'Keep driving toward '+E(s.n):by+' toward '+E(s.n)}${!i&&V.length?`. Stop at <b>${E(V[0].n)}</b>`:''}</p>`,'rd');
    for(let w=0;w<s.d;w++)day(r.a+w,`${!w&&!r.t?`<p>${by}${V.length?`. Stop at <b>${E(V[0].n)}</b> on the way`:''}</p>`:''}${w?'':goldRow(s.id,`${isSeen(s.id)?pl(s.d,'day'):'Your first visit, '+pl(s.d,'day')}${wzBeds(s.id)?'. Stay: '+wzBeds(s.id):''}`,x.t.stops.length>1&&!WZ.a.must.includes(s.id)?`<button class="lk wzsk" type="button" data-wz="ban ${s.id}">Swap this park</button>`:'')}<ul>${I(s,w).map(v=>`<li><i style="background:${KIND[v.c][2]}"></i>${E(v.n)}${v.mi?` <span class="m">${v.mi} ${v.mi===1?'mile':'miles'}</span>`:''}</li>`).join('')}</ul>${w===s.d-1&&r.i===c.rows.length-1&&!c.ret?`<p>Head home. ${c.back.air?`Fly from ${E(c.back.ap)}`:`About ${dtxt(c.back.hr)} of driving`}</p>`:''}`)}
  for(let i=0;i<c.ret;i++)day(c.end-c.ret+1+i,`<p>${c.back.air?`Fly home from ${E(c.back.ap)}`:i?'Keep driving home':`Drive home, ${N(c.back.mi)} miles, about ${dtxt(c.back.hr)}${c.ret>1?' in all':''}`}</p>`,'rd');return `<ol class="wzo2">${h.join('')}</ol>`;
}
function wzShow(el){
  if(WZ.busy||!WZ.out){el.innerHTML='<div class="wzw" role="status"><svg viewBox="0 0 300 120" aria-hidden="true"><path d="M10 100C60 20 110 110 160 60S250 20 290 50"/></svg><h2>Drawing your route</h2><p>Checking seasons, drive times and how long each park takes.</p></div>';return}
  const L=WZ.out,a=WZ.a;if(!L.length){el.innerHTML='<div class="empty"><h3>Nothing fits those answers</h3><p>Try more days, another month, or a longer drive between parks.</p><p style="margin-top:12px"><button class="b go" type="button" data-wz="to 2">Change answers</button></p></div>';return}
  const x=L[Math.min(WZ.pick,L.length-1)],c=x.c,pr=c.rows.flatMap(r=>permits(r,{books:{}})).filter(p=>p.ok&&p.p.need),wa=c.rows.flatMap(r=>checks(r).filter(q=>q.l).map(q=>[r.s.n,q.m]));
  el.innerHTML=`<p class="m"><a href="#plans">Planner</a></p><div class="phead"><div><h2>${L.length>1?`${['','One','Two','Three'][L.length]} ways to go`:'Your outline'}</h2><p class="wzy">${wzSay()}</p></div><p class="row"><button class="b" type="button" data-wz="to 0">Change answers</button>${WZ.ban.length?'<button class="b" type="button" data-wz="unban">Bring back swapped parks</button>':''}</p></div>
  <div class="wzg">${L.map((y,i)=>`<button type="button" class="wzk${y===x?' on':''}" data-wz="pick ${i}" aria-pressed="${y===x}"><canvas data-wzm="${i}" aria-hidden="true"></canvas><span class="wztg">${y.tag}</span><b>${E(y.name)}</b><span>${E(listAnd(y.ks.map(k=>PARKS[k].n)))}</span><small>${[pl(y.c.days,'day'),pl(y.ks.length,'park'),N(y.c.mi)+' miles',y.c.flights?'flying':'driving','about $'+N(Math.round(y.st.cost/50)*50)].join(' · ')}</small></button>`).join('')}</div>
  <div class="wz res"><div class="wzc">${x.over?`<p class="goal">The parks you have to see need ${pl(c.days,'day')}, more than the ${a.days} you have.</p>`:''}<h2>${E(x.name)}</h2><p class="wzh">${dates(c.start,c.end)}. ${N(Math.round(c.hr))} hours of driving in all</p>${wzDays(x)}</div>
  <aside class="wzt"><p class="wzsv"><button class="b go" type="button" data-wz="save">Make this our plan</button></p><p>It opens in the planner as a draft. You can change every part of it there.</p>${pr.length?`<h3>Book ahead</h3><ul>${pr.slice(0,8).map(p=>`<li><b>${E(p.p.n)}</b></li>`).join('')}</ul>`:''}${wa.length?`<h3>Good to know</h3><ul>${wa.slice(0,6).map(([n,m])=>`<li><b>${E(n)}.</b> ${E(m)}</li>`).join('')}</ul>`:''}<p class="m">Miles, times and costs are estimates. Check hours, tickets and closures before you book.</p></aside></div>`;
  el.querySelectorAll('[data-wzm]').forEach(m=>wzMap(m,L[+m.dataset.wzm]));
}
let wzNo=0;
function wzSave(){
  const x=WZ.out?.[WZ.pick];if(!x)return;const n=blank(),t=cl(x.t),used=new Set(plans().map(p=>p.name)),b=str(x.name,34);let nm=b,i=2;while(used.has(nm))nm=b+' '+i++;
  for(const s of t.stops){delete s.wz;const y={};for(const v of Object.values(s.x||{}))y['u'+Date.now()+String(100+wzNo++%900)]=v;s.x=y}
  n.name=nm;n.trips=[t];n.at=Date.now();addPlan(n);const id=cur;setView('plan');render(true);scrollTo(0,0);toast(`${nm} is ready. Change anything you like.`,true);
  (async()=>{for(const s of (P[id]?.trips[0].stops||[]).slice(0,12)){const L=Object.entries(s.x||{}).filter(([,v])=>v.lat==null).map(([i,v])=>[i,v.n]);if(L.length&&!HOSTED)await pinAll(id,s.k,L)}})().catch(()=>{});
}
function wzClick(D){
  if(D.wizgo){WZ.step=0;WZ.ban=[];WZ.out=null;go('wiz');return true}if(D.wz===undefined)return false;
  const [k,v]=D.wz.split(' '),a=WZ.a,tog=L=>L.includes(v)?L.splice(L.indexOf(v),1):L.push(v),next=()=>{WZ.step++;if(WZ.step>7){WZ.step=8;WZ.ban=[];wzMake()}scrollTo(0,0)};
  if(k==='where'||k==='must'||k==='like')tog(a[k]);else if(k==='when'){a.when=a.when===v&&!a.date?'':v;a.date=''}else if(k==='day')a.days=Math.max(2,Math.min(90,a.days+ +v));else if(k==='days'||k==='leg'||k==='pace')a[k]=+v;else if(k==='go'||k==='sleep')a[k]=v;
  else if(k==='back')WZ.step--;else if(k==='next')next();else if(k==='to'){WZ.run++;WZ.busy=0;WZ.step=+v;scrollTo(0,0)}else if(k==='pick')WZ.pick=+v;else if(k==='ban'){WZ.ban.push(v);wzMake();return true}else if(k==='unban'){WZ.ban=[];wzMake();return true}else if(k==='save'){wzSave();return true}
  wzKeep();wzDraw();if(k==='next'||k==='back'||k==='to')document.querySelector('#v-wiz h2')?.setAttribute('tabindex','-1');else document.querySelector(`#v-wiz [data-wz="${D.wz}"]`)?.focus({preventScroll:true});return true;
}
function wzChange(e){const D=e.target.dataset;if(D.wzc){WZ.a.seen=e.target.checked?1:0}else if(D.wzs==='must'){if(e.target.value)WZ.a.must.push(e.target.value)}else if(D.wzs==='date'){WZ.a.date=okDate(e.target.value)?e.target.value:'';if(WZ.a.date)WZ.a.when=''}else return;wzKeep();wzDraw()}
document.addEventListener('change',wzChange);let wzR=0;addEventListener('resize',()=>{if(onView('wiz')){clearTimeout(wzR);wzR=setTimeout(()=>{wzMap($('wz-m'),null);document.querySelectorAll('[data-wzm]').forEach(m=>wzMap(m,WZ.out?.[+m.dataset.wzm]))},150)}});
