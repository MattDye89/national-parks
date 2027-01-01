// A trip as a book. Every page is laid out here, once for the slideshow and once for the printed size, and written to a PDF on this device.
// Sizes are in points, 72 to an inch. A page is {k, l, d, im, ph, draw}: im lists the pictures it needs, ph where each photo sits.
const PBS={l:['11 × 8.5 in, wide',792,612],p:['8.5 × 11 in, tall',612,792],t:['10 × 8 in, wide',720,576],q:['8.5 × 8.5 in, square',612,612]},PBB=9;   // PBB: an eighth of an inch past the edge
const pbTidy=v=>{const o={},i=x=>typeof x==='string'&&/^[\w-]{3,80}$/.test(x);if(!plain(v))return null;if(PBS[v.s]&&v.s!=='l')o.s=v.s;if(v.w)o.w=1;if(v.b)o.b=1;if(v.nm)o.nm=1;if(typeof v.de==='string'&&v.de.trim())o.de=v.de.trim().slice(0,1200);if(v.m===1||v.m===0)o.m=v.m;if(/^[a-z0-9]{8,24}:\d{1,4}:\d{10,16}$/.test(v.sh||''))o.sh=v.sh;if(i(v.c))o.c=v.c;const h=(Array.isArray(v.h)?v.h:[]).filter(i).slice(0,2000);if(h.length)o.h=[...new Set(h)];const f=Object.entries(plain(v.f)?v.f:{}).filter(([d,p])=>okDate(d)&&i(p)).slice(0,400);if(f.length)o.f=Object.fromEntries(f);return Object.keys(o).length?o:null};
const pbOf=id=>(P[id]&&!P[id].gone?P[id].pb:HUB.past[id]?.pb)||{};
function pbSave(x){const o=pbTidy({...pbOf(tv),...x});if(P[tv]&&!P[tv].gone){if(o)P[tv].pb=o;else delete P[tv].pb;P[tv].at=Date.now();save(tv)}else if(HUB.past[tv]){const d={...HUB.past[tv]};if(o)d.pb=o;else delete d.pb;hubSet('past',tv,d)}pbRefresh()}

/* ---------- pictures ---------- */
const pbR=new Map(),pbLoad=src=>new Promise(ok=>{const m=new Image();m.onload=()=>ok(m);m.onerror=()=>ok(null);m.src=src});
const pbArt=k=>pbLoad('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="1200" viewBox=".6 .6 118.8 118.8">${SCENE(k)}</svg>`));
// a: a park's drawing. Anything else is a photo, taken at the size it needs.
async function pbPic(k,big){if(k.startsWith('a:'))return pbArt(k.slice(2));if(k.startsWith('i:'))return pbLoad('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(pkIcon(k.slice(2)).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" ')));const s=big&&await imgGet('photos/'+k)||await imgGet('thumbs/'+k);return s?pbLoad(s):null}
async function pbSizes(L,say){const Q=L.filter(k=>!pbR.has(k));let n=0;await Promise.all([0,1,2,3].map(async()=>{while(Q.length){const k=Q.shift(),m=await pbPic(k);if(m)pbR.set(k,m.naturalWidth/m.naturalHeight);if(++n%8===0)say(n,L.length)}}))}

/* ---------- what happened, day by day ---------- */
const spotOf=(e,p)=>{try{return picWhere(e,p).spot||''}catch{return ''}};
function pbDays(id){
  const L=tripLog(id),X=tripDays(L),D=new Map(),day=d=>D.get(d)||D.set(d,{date:d,es:[],ph:[],hk:[],S:[],runs:[],air:[],pk:[],sp:[],n:[]}).get(d),seen=new Set(),pic=(d,e)=>e.photos.forEach(p=>{if(!seen.has(p.id)){seen.add(p.id);d.ph.push({id:p.id,cap:p.cap||'',at:spotOf(e,p)})}});
  for(const e of L){const d=day(e.date),x=X[e.id];d.es.push(e);pic(d,e);d.S.push(...x.S.filter(p=>!d.S.some(q=>q.n===p.n)));d.runs.push(...x.runs);d.air.push(...x.air);d.pk.push(...x.pk);d.st??=x.start;for(const p of e.places)if(!d.n.some(q=>q.n===p.n))d.n.push(p);if(e.bed)d.bed=e.bed}
  for(const e of Object.values(HUB.pics).filter(e=>ofTrip(e,id)).sort((a,b)=>a.at-b.at)){const d=day(e.date);pic(d,e);d.sp.push(...(e.places.length?e.places.map(p=>p.n):e.parks.map(k=>PARKS[k]?.n).filter(Boolean)));if(!d.es.length)for(const p of e.places)if(!d.n.some(q=>q.n===p.n)){d.n.push(p);if(p.lat!==null)d.S.push({...p,no:0})}}
  for(const h of treks().filter(h=>ofTrip(h,id)&&h.date))day(h.date).hk.push(h);
  let c=0;const O=[...D.values()].sort((a,b)=>a.date.localeCompare(b.date));for(const d of O){c=0;d.S=d.S.map(p=>({...p,no:typeof p.no==='number'?++c:p.no}));d.ti=d.es.map(e=>e.title||autoTitle(e)).filter(Boolean).join(', ')||[...new Set(d.sp)].slice(0,2).join(' and ')||d.hk[0]?.n||'';d.tx=d.es.map(e=>e.text||(e.out||'').split('\n').map(x=>x.replace(/^[-•*\s]+/,'')).filter(Boolean).map(x=>'• '+x).join('\n')).filter(Boolean).join('\n\n')}
  return O;
}

/* ---------- drawing tools ---------- */
const PBF={t:s=>`400 ${s}px "Young Serif",Georgia,serif`,b:(s,w=400)=>`${w} ${s}px Jost,Futura,"Trebuchet MS",sans-serif`},pbC=document.createElement('canvas').getContext('2d');
const pbW=(t,f)=>{pbC.font=f;return pbC.measureText(t).width};
function pbWrap(t,f,w){pbC.font=f;const o=[],m=s=>pbC.measureText(s).width;for(const g of String(t).replace(/\r/g,'').split('\n')){if(!g.trim()){if(o.length&&o.at(-1)!=='')o.push('');continue}let l='';for(let x of g.trim().split(/\s+/)){while(m(x)>w){let n=x.length-1;while(n>1&&m(x.slice(0,n))>w)n--;if(l){o.push(l);l=''}o.push(x.slice(0,n));x=x.slice(n)}const q=l?l+' '+x:x;if(m(q)>w){o.push(l);l=x}else l=q}o.push(l)}while(o.at(-1)==='')o.pop();return o}
// Evens out the lines of a title, so one word isn't left alone
const pbBal=(t,f,w)=>{const L=pbWrap(t,f,w);if(L.length<2)return L;let a=w*.4,b=w;while(b-a>4){const m=(a+b)/2;pbWrap(t,f,m).length>L.length?a=m:b=m}return pbWrap(t,f,b)};
const pbCut=(t,f,w)=>{if(pbW(t,f)<=w)return t;while(t.length>1&&pbW(t+'…',f)>w)t=t.slice(0,-1);return t.trimEnd()+'…'};
const pbT=(c,t,x,y,f,col,al='left')=>{c.font=f;c.fillStyle=col;c.textAlign=al;c.textBaseline='alphabetic';c.fillText(t,x,y)};
const pbRR=(c,x,y,w,h,r)=>{r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()};
// Fills a box with a picture. What doesn't fit is trimmed evenly at the sides, and a little more from the bottom than the top.
function pbFill(c,m,x,y,w,h,r=0){c.save();pbRR(c,x,y,w,h,r);c.clip();if(m){const a=m.naturalWidth,b=m.naturalHeight,k=Math.max(w/a,h/b),sw=w/k,sh=h/k;c.imageSmoothingQuality='high';c.drawImage(m,(a-sw)/2,(b-sh)*.42,sw,sh,x,y,w,h)}else{c.fillStyle='#e4dcc6';c.fillRect(x,y,w,h)}c.restore()}
function pbCap(c,t,x,y,w,h,r=0){if(!t||w<90)return;const f=PBF.b(8.5,500);c.save();pbRR(c,x,y,w,h,r);c.clip();const g=c.createLinearGradient(0,y+h-34,0,y+h);g.addColorStop(0,'#0000');g.addColorStop(1,'#000a');c.fillStyle=g;c.fillRect(x,y+h-34,w,34);pbT(c,pbCut(t,f,w-16),x+8,y+h-8,f,'#fff');c.restore()}

/* ---------- fitting photos into a box ---------- */
// Tries every way of splitting the photos into rows, then into columns, and keeps the one that trims the least.
const PBQ={};for(let n=1;n<=9;n++){PBQ[n]=[];for(let b=0;b<1<<(n-1);b++){const o=[];let k=1;for(let i=0;i<n-1;i++)if(b>>i&1){o.push(k);k=1}else k++;o.push(k);if(Math.max(...o)<5)PBQ[n].push(o)}}
function pbMos(R,W,H,g=6){
  let best=null;for(const T of PBQ[R.length])for(const col of T.length===R.length&&R.length>1?[0]:[0,1]){
    const A=col?H:W,B=col?W:H,h=[];let i=0;for(const n of T){let s=0;for(let j=0;j<n;j++){const r=R[i+j];s+=col?1/r:r}h.push((A-g*(n-1))/s);i+=n}const room=B-g*(T.length-1);if(room<=0)continue;const z=room/h.reduce((a,b)=>a+b,0),q=[];let y=0;i=0;
    for(let t=0;t<T.length;t++){const hh=h[t]*z;let x=0;for(let j=0;j<T[t];j++){const r=R[i++],w=h[t]*(col?1/r:r);q.push(col?[y,x,hh,w]:[x,y,w,hh]);x+=w+g}y+=hh+g}
    const a=q.map(b=>b[2]*b[3]),lo=Math.min(...q.map(b=>Math.min(b[2],b[3]))),c=Math.abs(Math.log(z))*2+.1*Math.log(Math.max(...a)/Math.min(...a))+(lo<90?(90-lo)/60:0);if(!best||c<best.c)best={c,q}}
  return best;
}
// Shares the photos out over as many pages as they need
function pbSplit(L,W,H,more,full){
  const n=L.length,lo=1,hi=more?9:4,aim=more?6:2.6,R=L.map(p=>pbR.get(p.id)),B=[{c:0}];
  for(let i=1;i<=n;i++){B[i]=null;for(let k=lo;k<=Math.min(hi,i);k++){const m=pbMos(R.slice(i-k,i),W,H),one=k===1&&Math.abs(Math.log(R[i-1]/full))<.3,c=B[i-k].c+.55+(one?.12:k===1?.7:m.c)+((k-aim)/aim)**2*.5;if(!B[i]||c<B[i].c)B[i]={c,k,m,one}}}
  const o=[];for(let i=n;i>0;i-=B[i].k){const r=R[i-1],w=Math.min(W,H*r),h=w/r;o.unshift({L:L.slice(i-B[i].k,i),q:B[i].k===1?[[(W-w)/2,(H-h)/2,w,h]]:B[i].m.q,one:B[i].one})};return o;
}

/* ---------- the pages ---------- */
const PBI='#1d2a22',PBM='#5b665e';
// Places with their little drawings, trail signs for the hikes and a key tag for the night
function pbNotes(d,w,z=1,col=PBM){
  const f=PBF.b(9.5*z,600),ops=[],im=new Set();let y=0,x=0;const seen=new Map(d.S.map(p=>[p.n,p.no])),ic=17*z;
  const N0=d.n.filter(p=>!(d.bed&&sameBed(p,d.bed))&&!d.hk.some(h=>flat(h.n)===flat(p.n)));if(N0.length){y=ic;for(const p of N0){const no=seen.get(p.n),k=PKIC[p.c]?p.c:'poi',tw=Math.min(pbW(p.n,f),w-ic-6);if(x&&x+tw+ic+6>w){x=0;y+=ic+5*z}const X=x,Y=y,nm=pbCut(p.n,f,w-ic-6);im.add('i:'+k);ops.push((c,a,b,I)=>{const m=I.get('i:'+k);if(m)c.drawImage(m,a+X,b+Y-ic+2,ic,ic);if(typeof no==='number'){c.beginPath();c.arc(a+X+2,b+Y-ic+4,4.600*z,0,7);c.fillStyle=KIND[p.c][2];c.fill();c.strokeStyle='#fffaf0';c.lineWidth=.8;c.stroke();pbT(c,String(no),a+X+2,b+Y-ic+6.300,PBF.b(6.500*z,800),'#fff','center')}pbT(c,nm,a+X+ic+4,b+Y-2.500*z,f,PBI)});x+=tw+ic+13}y+=8}
  for(const h of d.hk){const t=`${h.n}${h.mi?`, ${h.mi} ${h.mi===1?'mile':'miles'}`:''}`,hf=PBF.b(10*z,600),hh=21*z,tw=Math.min(w-4,pbW(t,hf)+hh+14),Y=y;ops.push((c,a,b)=>{c.save();c.translate(a,b+Y);pbSign(c,tw,hh,t,hf,{arrow:true});pbSignT(c,pbCut(t,hf,tw-hh-6),9,hh*.68,hf,'left');c.restore();if(h.rate&&a&&tw+8+h.rate*11*z<w)pbT(c,'★'.repeat(h.rate),a+tw+7,b+Y+hh*.7,PBF.b(11*z),'#c98f1f')});y+=hh+3;if(h.note)for(const l of pbWrap(h.note.length>420?h.note.slice(0,418)+'…':h.note,PBF.h(13.500*z),w)){y+=14*z;const Q=y;ops.push((c,a,b)=>pbT(c,l,a+2,b+Q,PBF.h(13.500*z),'#3d3428'))}y+=7}
  if(d.bed){const t=d.bed.n,bf=PBF.h(15*z,700),hh=22*z,tw=Math.min(w-4,pbW(t,bf)+hh+12),Y=y;ops.push((c,a,b)=>{c.save();c.translate(a,b+Y);c.fillStyle=col;c.beginPath();c.moveTo(hh*.5,0);c.lineTo(tw-4,0);c.quadraticCurveTo(tw,0,tw,4);c.lineTo(tw,hh-4);c.quadraticCurveTo(tw,hh,tw-4,hh);c.lineTo(hh*.5,hh);c.lineTo(0,hh*.5);c.fill();c.fillStyle='#fffaf0';c.beginPath();c.arc(hh*.52,hh/2,2.600*z,0,7);c.fill();pbT(c,pbCut(t,bf,tw-hh-5),hh*.9,hh*.7,bf,'#fffaf0');c.restore();if(tw+62*z<w)pbT(c,'for the night',a+tw+7,b+Y+hh*.66,PBF.b(9*z,500),PBM)});y+=hh+4}
  return {h:y,im:[...im],draw:(c,a,b,I)=>ops.forEach(o=>o(c,a,b,I))};
}
// The slideshow has its own page shape: two of them side by side fill a TV, and one fills a phone's width
const PBSC=[440,495];
function pbPages(id,scr){
  const t=tripOf(id),o=pbOf(id),[,W,H]=scr?[0,...PBSC]:PBS[o.s]||PBS.l,Z=scr?1.14:1,st=bookOf(id)[0],LC=LEA[bookCol(id)],hide=new Set(o.h||[]),D=pbDays(id),bg=o.w?'#ffffff':'#fbf6e8',pages=[],Mg=W*.058,cw=W-2*Mg,ch=H-2*Mg-12,wide=W>=H,gap=22,B4=-PBB,FW=W+2*PBB,FH=H+2*PBB;
  let miss=0;for(const d of D){d.ph=d.ph.filter(p=>!hide.has(p.id)&&(pbR.has(p.id)||(miss++,false)));const f=o.f?.[d.date],i=d.ph.findIndex(p=>p.id===f);if(i>=0){d.lead=f;if(i)d.ph.unshift(...d.ph.splice(i,1))}}
  const all=D.flatMap(d=>d.ph),more=o.m??(all.length>60?1:0),parks=[...new Set([...t.parks,...D.flatMap(d=>[...d.es.flatMap(e=>e.parks),...d.hk.map(h=>h.park)])])].filter(k=>PARKS[k]),cov=all.find(p=>p.id===o.c)||(t.parks.length&&all.find(p=>pbR.get(p.id)>1.2))||all.find(p=>pbR.get(p.id)>1.2)||all[0],ck=cov?cov.id:'a:'+(parks[0]||'road'),runs=D.flatMap(d=>d.runs),air=D.flatMap(d=>d.air),when=dates(t.a,t.b);
  const map1=(c,b,x)=>{const g=pbMap(c,...b,{...x,route:!PBN.live,big:scr?1.12:1});if(PBN.live)PBN.geo=g},paper=c=>{c.fillStyle=bg;c.fillRect(B4,B4,FW,FH)};
  let th='town';for(const d of D)th=d.th=thOf(d,th);
  const at={},mark=(c,n,x,y,col,al)=>pbT(c,String(n),x,y,PBF.b(8.5,800),col,al);
  // The land runs along the foot of the page, with the page number standing on it
  const deco=(c,n,lab,h)=>{const R=n%2===0,col=THM[h||'town'][1];pbLandLine(c,W,H,h||'town',n);mark(c,n,R?W-Mg:Mg,H-Mg*.42,col,R?'right':'left');if(!scr)pbT(c,pbCut(lab,PBF.b(8.5,500),cw*.6),R?W-Mg-18:Mg+18,H-Mg*.42,PBF.b(8.5,500),col,R?'right':'left')};
  const add=(k,l,draw,x={})=>{const n=pages.length;pages.push({k,l,im:[],ph:[],...x,draw:(c,I)=>{paper(c);if(k!=='cover'&&k!=='back'&&!x.full)deco(c,n,t.name,x.th);draw(c,I,n);if(x.bleed&&k!=='cover'&&k!=='back'){const R=n%2===0;c.save();c.shadowColor='#0009';c.shadowBlur=4;mark(c,n,R?W-Mg:Mg,H-Mg*.42,'#fff',R?'right':'left');c.restore()}}});return n};
  const H1=(c,s,x=Mg,y=Mg+24,col=PBI)=>pbT(c,s,x,y,PBF.t(scr?28:30),col);
  const bkPeople=[...new Set(D.flatMap(d=>d.es.map(e=>e.by)).filter(b=>b&&b.length>1))],mi=milesTxt(id),seen=new Set(),dots=D.flatMap(d=>d.S).filter(p=>!p.pk&&p.no!=='Z'&&!p.bed&&!seen.has(p.n)&&seen.add(p.n));
  // the front cover, with a few more prints on the scrapbook one
  const ck2=[ck,...[...all].filter(p=>p.id!==ck).filter((_,i,A)=>i%Math.max(1,Math.floor(A.length/3))===1||A.length<3).slice(0,2).map(p=>p.id)],pa=parks.slice(0,5).map(k=>'a:'+k),pst='a:'+(parks[0]||'road');
  add('cover','Front cover',(c,I)=>{const q=scr?W/640:1;c.save();c.scale(q,q);pbCover(c,{W:W/q,H:H/q,st,LC,t,when,m:I.get(ck),ms:ck2.map(k=>I.get(k)),rs:ck2.map(k=>pbR.get(k)||1),r:cov?pbR.get(ck):1,pa:pa.map(k=>I.get(k)),pst:I.get(pst),runs,air,seed:id});c.restore()},{im:st==='d'?[pst]:[...(st==='c'?ck2:[ck]),...pa],ph:cov&&st!=='d'?[{...cov,b:[0,0,W,H],cv:1}]:[]});
  // the whole route, facing the title
  const pins=[...parks.map(k=>({...PARKS[k],no:'★',pk:1,lab:1})),...dots.map(p=>({...p,dot:1,lab:p.c==='food'||p.c==='shop'?4:3}))];
  if(pins.length&&!o.nm)add('map','The route',c=>{H1(c,'The route');if(mi)pbT(c,mi,W-Mg,Mg+22,PBF.h(16),'#4c4335','right');map1(c,[Mg,Mg+38,cw,ch-38],{runs,air,pins,min:60,rad:8})});
  if(pages.length<2)add('blank','Blank page',()=>{},{full:1});
  // title page: the trip in a few plain sentences
  const art=parks.slice(0,wide?6:4),nd=t.b-t.a+1,big=dots.filter(p=>['hist','state','beach','poi','tour','hike'].includes(p.c)),some=[...new Set(big.map(p=>p.n))].filter((_,i,A)=>i%Math.max(1,Math.ceil(A.length/4))===0).slice(0,4);
  const say=[`${F(t.a,{month:'long',day:'numeric'})}${nd>1?' to '+F(t.b,{month:'long',day:'numeric'}):''}, ${new Date(t.b*DAY).getUTCFullYear()}.`,`${nd===1?'One day':nd+' days'}${mi?`, ${mi.replace(/^About/,'about')}`:''}.`,parks.length?`${parks.length===1?'One national park':parks.length+' national parks'}: ${listAnd(parks.slice(0,9).map(k=>PARKS[k].n))}${parks.length>9?' and more':''}.`:'',some.length?`Along the way, ${listAnd(some)}.`:''].filter(Boolean).join(' '),lf=PBF.b(scr?12.5:12.5),LT=pbBal(say,lf,Math.min(cw,390)),note=t.note?pbWrap(t.note,PBF.b(11),Math.min(cw,430)).slice(0,6):[];
  add('title','Title page',(c,I)=>{const f=PBF.t(W*(wide?.056:.078)),L=pbBal(t.name,f,cw*.94).slice(0,4),lh=W*(wide?.062:.084),n=art.length,aw=n?Math.min(wide?112:n>2?84:112,(cw-14*(n-1))/n):0;let y=(H-(L.length*lh+46+LT.length*18+(note.length?note.length*15+12:0)+(aw?aw+48:0)))/2+lh*.66;for(const l of L){pbT(c,l,W/2,y,f,PBI,'center');y+=lh}if(bkPeople.length){pbT(c,'written by '+listAnd(bkPeople),W/2,y-2,PBF.h(18),LC[0],'center');y+=8}y+=12;for(const l of LT){pbT(c,l,W/2,y,lf,'#3f4b43','center');y+=18}if(note.length){y+=8;for(const l of note){pbT(c,l,W/2,y,PBF.b(11),PBM,'center');y+=15}}y+=12;let x=(W-aw*n-14*(n-1))/2;art.forEach((k,i)=>{pbPrint(c,I.get('a:'+k),{id:'',cap:PARKS[k].n},[x,y,aw,aw+12],{r:(i%2?1:-1)*.025,b:4});x+=aw+14})},{im:art.map(k=>'a:'+k)});
  // a note of your own at the front
  if(o.de){const nf=PBF.h(scr?18:19),nl=scr?21:22,L=pbWrap(o.de,nf,cw-66),per=Math.floor((ch-70)/nl);for(let i=0;i<L.length;i+=per){const A=L.slice(i,i+per);add('note','A note from us',c=>{const h=Math.min(ch,A.length*nl+64),y=Mg+(ch-h)/2;pbPop(c,{x:Mg+8,y,w:cw-16,h,r:-.012},g=>{g.fillStyle='#fffdf3';g.fillRect(0,0,cw-16,h);g.strokeStyle='#bcd0d6';g.lineWidth=.7;for(let q=0;q<=A.length;q++){g.beginPath();g.moveTo(0,40+q*nl);g.lineTo(cw-16,40+q*nl);g.stroke()}g.strokeStyle='#d98a7c';g.beginPath();g.moveTo(20,0);g.lineTo(20,h);g.stroke();A.forEach((l,j)=>pbT(g,l,28,35+j*nl,nf,'#2c3b56'))});pbTape(c,W/2-26,y-7,52,.03)},{w:A.join(' ').split(' ').length})}}
  // the numbers
  const hk=treks().filter(h=>ofTrip(h,id)),hm=hk.reduce((a,h)=>a+(h.mi||0),0),bedn=[...new Set(D.map(d=>d.bed?.n).filter(Boolean))].length,dm=(mi.match(/([\d,]+) miles driven/)||[])[1],foods=new Set(D.flatMap(d=>d.n).filter(p=>p.c==='food').map(p=>p.n)).size,spots=new Set(D.flatMap(d=>d.n).filter(p=>SGK.includes(p.c)&&p.c!=='food').map(p=>p.n)).size;
  const C=[[nd,nd===1?'day':'days','#ffd97d'],dm?[dm,'miles driven','#f79d65']:0,parks.length?[parks.length,parks.length===1?'national park':'national parks','#a9c78f']:0,spots?[spots,spots===1?'place seen':'places seen','#e8b4a0']:0,hm?[plain0(hm),'miles on foot','#c6cf8a']:0,bedn>1?[bedn,'beds slept in','#c9b3cf']:0,foods>1?[foods,'places to eat','#f2c48a']:0,all.length?[N(all.length),all.length===1?'photo':'photos','#a8c5dd']:0].filter(Boolean).slice(0,9);
  if(C.length>2)add('glance','By the numbers',c=>{H1(c,'By the numbers');const nc=wide||C.length>6?3:2,nr=Math.ceil(C.length/nc),kw=(cw-14*(nc-1))/nc,kh=Math.min((ch-56-14*(nr-1))/nr,kw*.95),y0=Mg+48+(ch-56-nr*kh-14*(nr-1))/2;C.forEach(([v,l,col],i)=>{const r=Math.floor(i/nc),last=r===nr-1?C.length-r*nc:nc,x=Mg+(cw-last*kw-14*(last-1))/2+(i%nc)*(kw+14);pbPop(c,{x,y:y0+r*(kh+14),w:kw,h:kh,r:((i*37%7)-3)*.011},g=>{g.fillStyle=col;g.fillRect(0,0,kw,kh);g.fillStyle='#ffffff2e';g.fillRect(0,0,kw,kh*.5);const s=String(v);let z=kh*.46;while(pbW(s,PBF.t(z))>kw-18)z-=2;pbT(g,s,kw/2,kh*.56,PBF.t(z),'#26352c','center');let q=Math.min(21,kh*.19);while(pbW(l,PBF.h(q,700))>kw-10)q--;pbT(g,l,kw/2,kh*.82,PBF.h(q,700),'#3d3428','center')})})});
  // the days as a contents page
  const nm=d=>d.ti||F(toD(d.date),{month:'long',day:'numeric'}),dn=d=>{const n=toD(d.date)-t.a+1;return n>0&&n<=nd?'Day '+n:md(toD(d.date))};
  if(D.length>2){const rh=scr?23:21,per=Math.floor((ch-46)/rh),cols=wide&&D.length>per*.7?2:1,kw=(cw-gap*(cols-1))/cols,f=PBF.b(scr?12.5:11.5,600);for(let i=0;i<D.length;i+=per*cols){const A=D.slice(i,i+per*cols);add('toc','Day by day',c=>{if(!i)H1(c,'Day by day');const sp=Math.min(rh*1.8,(ch-46)/Math.ceil(A.length/cols));A.forEach((d,j)=>{const q=Math.ceil(A.length/cols),x=Mg+Math.floor(j/q)*(kw+gap),y=Mg+62+(j%q)*sp,pg=String(at[d.date]||''),l=dn(d);pbT(c,l,x,y,PBF.h(17,700),THM[d.th][0]);const tx=pbCut(nm(d),f,kw-90);pbT(c,tx,x+54,y,f,PBI);pbT(c,pg,x+kw,y,PBF.b(11,700),PBM,'right');c.strokeStyle='#b9a67c';c.lineWidth=.8;c.setLineDash([.5,4]);c.lineCap='round';c.beginPath();c.moveTo(x+60+pbW(tx,f),y-2);c.lineTo(x+kw-8-pbW(pg,PBF.b(11,700)),y-2);c.stroke();c.setLineDash([])})})}}
  /* ---- the days ---- */
  const tf=PBF.b(scr?12.5:11),TL=scr?18:16,met=new Set(),went=s=>D.some(d=>d.n.some(p=>flat(p.n).includes(flat(s))||flat(s).includes(flat(p.n))&&flat(p.n).length>5)||d.hk.some(h=>flat(h.n).includes(flat(s))));
  const take=(Q,w,h,mx=3)=>{let b=null;for(let n=1;n<=Math.min(mx,Q.length);n++){const m=pbMos(Q.slice(0,n).map(p=>pbR.get(p.id)),w,h),c=m.c+(n===1?.12:n*.05);if(!b||c<b.c)b={c,n,q:m.q}}return b};
  // A single picture keeps its shape instead of being trimmed to the box
  const fitB=(p,[x,y,w,h],b=5)=>{const r=pbR.get(p.id),c=p.cap?14:0;let iw=w-2*b,ih=iw/r;if(ih>h-2*b-c){ih=h-2*b-c;iw=ih*r}const W1=iw+2*b,H1=ih+2*b+c;return [x+(w-W1)/2,y+(h-H1)/2,W1,H1]};
  let di=0;
  for(const d of D){
    const v=di++,T=THM[d.th],lab=dn(d),isDay=/^Day/.test(lab),miles=d.runs.reduce((a,r)=>a+runMi(r),0),Q=[...d.ph];
    // a page for each park, the first time you reach it
    const inP=[...new Set([...d.es.flatMap(e=>e.parks),...d.hk.map(h=>h.park)])].filter(k=>PARKS[k]&&!met.has(k));
    for(const k of inP){met.add(k);const q=PINFO[k];if(!q)continue;const pn=PARKS[k].n,tt=THP[k]||'mountain';add('park',pn+' National Park',(c,I)=>{
      const aw=wide?W*.5:FW,ah=wide?FH:H*.52;if(wide){pbFill(c,I.get('a:'+k),B4,B4,aw+PBB+8,ah);pbTornV(c,B4,H+PBB,W*.5,W+PBB,bg,k)}else{pbFill(c,I.get('a:'+k),B4,B4,aw,ah+PBB+8);pbTorn(c,B4,W+PBB,H*.52,H+PBB,bg,k)}{const n=pages.findIndex(p=>p.pk===k);wide?deco2(c,n,tt):deco(c,n,t.name,tt)}
      const sf=PBF.t(scr?23:25),LN=pbBal(pn,sf,wide?W*.34:cw*.74).slice(0,2),sw=Math.max(...LN.map(l=>pbW(l,sf)),118)+40,sh=LN.length*28+34,sx=wide?W*.25-sw/2:Mg+4,sy=wide?H*.72:H*.52-sh*.62;
      pbPop(c,{x:sx,y:sy,w:sw,h:sh,r:-.012},g=>{pbSign(g,sw,sh,pn,sf);LN.forEach((l,i)=>pbSignT(g,l,sw/2,29+i*28,sf));pbSignT(g,'NATIONAL PARK',sw/2,sh-11,PBF.b(8.5,700))});
      pbStamp(c,W-Mg-90,wide?H-Mg-116:H*.52+12,scr?84:90,.16,{top:pn,mid:F(toD(d.date),{month:'short',day:'numeric'}).toUpperCase()+'\n'+d.date.slice(0,4),bot:'we were here',col:tt==='desert'?'#2f5c6b':'#8f2f2a'});
      const x=wide?W*.5+gap:Mg,w=wide?W*.5-gap-Mg:cw;let y=wide?Mg+14:H*.52+58;const f=PBF.t(scr?14:15);for(const l of pbWrap(q.a,f,wide?w:w-100)){pbT(c,l,x,y,f,PBI);y+=scr?19:21}y=wide?y+14:Math.max(y+14,H*.52+122);
      const S=q.see.map(s=>s.split('~')[0]),hit=S.filter(went),A=[...hit,...S.filter(s=>!hit.includes(s))].slice(0,wide?10:8);pbT(c,hit.length?'What it\'s known for, and what we got to':'What it\'s known for',x,y,PBF.h(18,700),THM[tt][0]);y+=20;let cx=0;const sf2=PBF.b(scr?12:11.5,500);
      for(const s of A){const on=hit.includes(s),z=pbW(s,sf2)+(on?20:0);if(cx&&cx+z>w){cx=0;y+=20}if(y>H-Mg-16)break;if(on){pbT(c,'✓',x+cx,y,PBF.b(14,800),'#4f7d4a');pbT(c,s,x+cx+16,y,PBF.b(scr?12:11.5,700),PBI)}else pbT(c,s,x+cx,y,sf2,PBM);cx+=z+14}
    },{im:['a:'+k],full:1,th:tt,pk:k})}
    // words, and the photos that belong beside them
    let tx=d.tx.replace(/\r/g,'').replace(/[ \t\u00a0]+/g,' ');const TT=plainTxt(tx),same=TT.length===tx.length,marks=[],where=new Map();if(same)for(const n of [...new Set([...d.n.map(p=>p.n),...d.hk.map(h=>h.n),...Q.map(p=>p.at).filter(Boolean)])]){let q=n,i=findName(TT,n);if(i<0){const e=d.n.find(p=>p.n===n&&p.q);if(e){q=e.q;i=findName(TT,e.q)}}if(i>=0){where.set(n,i);if(!marks.some(([a,b])=>i<b&&i+q.length>a))marks.push([i,i+q.length])}}
    const ratio=wide?W*.5/H:W/(H*.5),fits=p=>Math.abs(Math.log(pbR.get(p.id)/ratio))<.42;
    if(Q.length>1&&!d.lead){const i=Q.findIndex((p,i)=>i<8&&fits(p));if(i>0)Q.unshift(...Q.splice(i,1))}
    const lead=Q.shift(),anch=[];{const per={};for(const p of [...Q]){const i=where.get(p.at);if(i===undefined||(per[p.at]??=0)>1)continue;per[p.at]++;anch.push({i:per[p.at]===1?i:Math.min(tx.length-1,i+260),p});Q.splice(Q.indexOf(p),1)}anch.sort((a,b)=>a.i-b.i)}
    // With nothing to tie photos to, a long story still gets a few along the way
    if(!anch.length&&tx.length>500)for(let i=0,n=Math.min(Q.length>6?3:1,Q.length,Math.floor(tx.length/450));i<n;i++)anch.push({i:Math.round(tx.length*(i+.55)/(n+.4)),p:Q.shift()});
    const fl=new PbFlow(tx,anch,marks,tf,TL,wide?130:150),hasMap=(d.S.length||d.pk.length)&&!o.nm,mp={runs:d.runs,air:d.air,pins:[...(d.st?[{...d.st,no:'S',st:1}]:[]),...d.S,...d.pk.map(p=>({...p,no:'★',pk:1}))],rad:6};let mapTo=!!hasMap;
    let pg=null,box=null,y=0,bi=0,first=true,bx=[];const fns=[],put=f=>pg.fn.push(f);
    const page=(k,l,B,x={})=>{const fn=[],q={fn,im:[],ph:[],w:0};const n=add(k,l,(c,I)=>fn.forEach(f=>f(c,I)),{im:q.im,ph:q.ph,d,th:d.th,...x});Object.defineProperty(pages[n],'w',{get:()=>q.w});pg=q;bx=B;bi=0;box=B[0];y=0;at[d.date]??=n};
    const shot=(p,b,z={})=>{pg.im.push(p.id);pg.ph.push({...p,b});put((c,I)=>pbPrint(c,I.get(p.id),p,b,z))};
    const room=()=>box[3]-y,next=()=>{if(++bi<bx.length){box=bx[bi];y=0}else page('day',lab+', continued',wide?[[Mg,Mg,(cw-gap)/2,ch],[Mg+(cw+gap)/2,Mg,(cw-gap)/2,ch]]:[[Mg,Mg,cw,ch]])};
    const placeMap=b=>{mapTo=false;put(c=>map1(c,b,mp))};
    // the opening of the day: three ways in
    const r0=lead&&pbR.get(lead.id),kind=!lead?(hasMap?'map':'art'):hasMap&&miles>=120&&v%3===1?'map':fits(lead)&&v%3!==2?'hero':'print',R1=wide?[B4,B4,W*.5+PBB,FH]:[B4,B4,FW,H*.5+PBB],hx=wide?W*.5+gap:Mg,hw=wide?W*.5-gap-Mg:cw;
    page('day',lab,[[0,0,0,0]],{full:1});const pn=pages.length-1,opener=pg;
    if(kind==='hero'){pg.im.push(lead.id);pg.ph.push({...lead,b:R1});put((c,I)=>{if(wide){pbFill(c,I.get(lead.id),R1[0],R1[1],R1[2]+8,R1[3]);pbTornV(c,B4,H+PBB,W*.5,W+PBB,bg,d.date)}else{pbFill(c,I.get(lead.id),R1[0],R1[1],R1[2],R1[3]+8);pbTorn(c,B4,W+PBB,H*.5,H+PBB,bg,d.date)}if(lead.cap)pbT(c,pbCut(lead.cap,PBF.h(16),(wide?W*.5:W)-Mg-20),Mg,wide?H-Mg:H*.5-14,PBF.h(16),'#fff')})}
    else{put(c=>{pbWash(c,R1[0],R1[1],R1[2],R1[3],d.th,d.date);if(wide)pbTornV(c,B4,H+PBB,W*.5,W+PBB,bg,d.date);else pbTorn(c,B4,W+PBB,H*.5,H+PBB,bg,d.date)});
      const aw=(wide?W*.5:W)-2*Mg,ah=(wide?H:H*.5)-2*Mg+(wide?0:6);
      if(kind==='art'){const k='a:'+({coast:'beach',town:'hist',plains:'road',desert:'road',forest:'state',mountain:'poi'}[d.th]);pg.im.push(k);put((c,I)=>{const s=Math.min(aw,ah);pbPrint(c,I.get(k),{id:'',cap:''},[Mg+(aw-s)/2,Mg+(ah-s)/2,s,s],{r:-.02,hold:'tape'})})}
      else if(kind==='map'){const mh=lead&&wide?ah*.56:ah;placeMap([Mg,Mg,aw,mh]);if(lead){const b=wide?fitB(lead,[Mg+aw*.06,Mg+mh+14,aw*.88,ah-mh-14]):fitB(lead,[W-Mg-cw*.4+8,Mg+ah*.42,cw*.4,ah*.62]);shot(lead,b,{r:.035,hold:'tape'})}}
      else{const both=wide&&hasMap&&r0>1,side=!wide&&r0<1&&hasMap,b=fitB(lead,both?[Mg,Mg+4,aw,ah*.56]:side?[Mg,Mg,aw*.52,ah]:[Mg+aw*.05,Mg,aw*.9,ah]);shot(lead,b,{r:v%2?.022:-.025,hold:v%2?'tape':'clips'});if(both)placeMap([Mg,Mg+ah*.56+20,aw,ah*.44-20]);else if(side)placeMap([Mg+aw*.52+14,Mg+6,aw*.48-14,ah-12])}}
    const s0=scr?26:28,hf=PBF.t(s0),title=d.ti||F(toD(d.date),{month:'long',day:'numeric'}),HL=pbWrap(title,hf,hw-(d.n.length?84:0)).slice(0,4),y0=wide?Mg:H*.5+6,sub=[F(toD(d.date),{weekday:'long',month:'long',day:'numeric'}),miles>=.5?`${N(miles)} miles`:''].filter(Boolean).join(', ');
    put(c=>wide?deco2(c,pn,d.th):deco(c,pn,t.name,d.th));
    const sp=d.n.find(p=>SGK.includes(p.c)&&p.n.length<27&&!inP.length)||null,sz=scr?72:80;
    put(c=>{let q=y0;if(isDay){pbT(c,lab,hx,q+19,PBF.h(27,700),T[0]);q+=23}for(const l of HL){pbT(c,l,hx,q+s0*.9,hf,PBI);q+=s0*1.12}pbT(c,sub,hx,q+12,PBF.b(10.5,600),PBM)});
    const hh=(isDay?23:0)+HL.length*s0*1.12+26;
    // an ink stamp from the day's own stops
    if(sp)put(c=>pbStamp(c,W-Mg-sz+6,wide?Mg-6:H*.5+5,sz,(v%2?1:-1)*.14,{top:sp.n,mid:F(toD(d.date),{month:'short',day:'numeric'}).toUpperCase(),col:T[1]}));
    bx=[[hx,y0+hh,hw,(wide?Mg+ch:H-Mg-12)-y0-hh]];box=bx[0];y=0;
    // On a tall page with a story to tell, the opening shows the stops and the map, and the story starts on the next page
    const all1=wide?1:pbWrap(tx,tf,hw).length*TL,over=!wide&&(anch.length||all1>box[3]-4||tx.length<110);let noted=false;
    if(over){const n0=pbNotes(d,mapTo?cw*.46:cw,mapTo?1:Z,T[0]),th0=tx.length<110?pbWrap(tx,tf,mapTo?cw*.46:cw).length*TL:0;if(n0.h+th0<=box[3]+6){const X=box[0],Y=box[1];if(mapTo)placeMap([Mg+cw*.5,Y-4,cw*.5,box[3]+4]);if(th0){const r=fl.col([X,Y,mapTo?cw*.46:cw,box[3]],false);pg.w+=r.words;put(c=>fl.draw(c,r.L,PBI));y=r.y+6}const Y2=Y+y;pg.im.push(...n0.im);put((c,I)=>n0.draw(c,X,Y2,I));noted=true;y+=n0.h+12;if(!mapTo&&hasMap||fl.more||Q.length)if(fl.more)next();else if(n0.h)y=box[3]}}
    // the story
    while(fl.more){if(room()<TL*3&&first&&!wide){first=false;next();continue}first=false;const r=fl.col([box[0],box[1]+y,box[2],room()],!wide&&box[3]>200);pg.w+=r.words;put(c=>fl.draw(c,r.L,PBI));for(const s of r.P)shot(s.p,s.b,{r:s.r,hold:s.b[2]>130?'tape':''});y+=r.y+8;if(fl.more)next()}
    Q.unshift(...fl.A.map(a=>a.p));
    // what you saw, where you walked and slept
    const big2=box[2]<cw*.7?1:Z,nt=noted?{h:0}:pbNotes(d,box[2],big2,T[0]);if(nt.h){if(nt.h>room()-4&&nt.h<=ch)next();const Y=box[1]+y+4,X=box[0];pg.im.push(...nt.im);put((c,I)=>nt.draw(c,X,Y,I));y+=nt.h+14}
    const few=Q.length;
    if(mapTo){if(room()<115)next();const h=room()>ch*.8&&!few?Math.min(room(),box[2]*.95):Math.min(room(),Math.max(115,Math.min(box[2]*.72,room()-(few&&room()>330?170:0))));placeMap([box[0],box[1]+y,box[2],h]);y+=h+14}
    let quote=pbQuote(d.tx);const noroom=()=>y>=box[3]||pg===opener;
    // any room left takes photos
    for(;;){if(Q.length&&room()>=(pg===opener&&!wide?100:125)){const m=take(Q,box[2],room(),3),L=Q.splice(0,m.n),X=box[0],Y=box[1]+y;if(m.n===1)shot(L[0],fitB(L[0],[X,Y,box[2],room()]),{r:.012});else L.forEach((p,i)=>{const q=m.q[i];shot(p,[X+q[0],Y+q[1],q[2],q[3]],{r:(i%2?1:-1)*.008,b:4})});y=box[3]}if(bi+1<bx.length&&(Q.length||0)){box=bx[++bi];y=0;continue}break}
    // the rest get pages of their own, never laid out the same way twice running
    if(quote&&!Q.length&&pg!==opener&&bi+1<bx.length){box=bx[++bi];y=0}if(quote&&!Q.length&&!noroom()&&room()>110){const f=PBF.h(scr?25:26,700),L=pbBal(quote,f,box[2]*.84),l=scr?27:29;if(L.length*l+30<room()){const X=box[0]+box[2]/2,Y=box[1]+y+(room()-L.length*l)/2;quote='';put(c=>{L.forEach((s,i)=>pbT(c,s,X,Y+(i+.8)*l,f,T[0],'center'))});y=box[3]}}
    // a short last page gets a drawing of the kind of country you were in
    if(!Q.length&&pg!==opener&&y<box[3]&&room()>190){const k='a:'+({coast:'beach',town:'hist',plains:'road',desert:'road',forest:'state',mountain:'poi'}[d.th]),s=Math.min(room()-24,box[2]*.62),X=box[0]+(box[2]-s)/2,Y=box[1]+y+(room()-s)/2;pg.im.push(k);put((c,I)=>pbPrint(c,I.get(k),{id:'',cap:''},[X,Y,s,s],{r:-.02,hold:'tape'}))}
    if(Q.length)pbSplit(Q,cw,ch,more,W/H).forEach((g,gi)=>{const n=g.L.length,look=(gi+v)%3;
      if(g.one){const p=g.L[0],b=[B4,B4,FW,FH],qt=quote;quote='';page('photos',lab+' photos',[[0,0,0,0]],{full:1,bleed:1});pg.im.push(p.id);pg.ph.push({...p,b});pg.w=qt?qt.split(' ').length:0;put((c,I)=>{pbFill(c,I.get(p.id),...b);if(p.cap&&!qt)pbT(c,pbCut(p.cap,PBF.h(17),cw*.8),Mg,H-Mg*.9,PBF.h(17),'#fff');if(qt){const g=c.createLinearGradient(0,H*.45,0,H);g.addColorStop(0,'#0000');g.addColorStop(1,'#000c');c.fillStyle=g;c.fillRect(B4,H*.45,FW,H*.55+PBB);const f=PBF.h(scr?27:30,700),L=pbBal(qt,f,cw*.9),l=scr?29:32,h=L.length*l+8;pbPop(c,{x:Mg,y:H-Mg-16-h,w:cw,h,ink:1},q=>L.forEach((s,i)=>pbT(q,s,4,(i+.8)*l,f,'#fff8e6')))}});return}
      page('photos',lab+' photos',[[0,0,0,0]]);const q=g.q;
      if(n===1){shot(g.L[0],fitB(g.L[0],[Mg+6,Mg+4,cw-12,ch-12],9),{r:v%2?.012:-.014,b:9,hold:'clips'});return}
      const film=look===2&&!wide&&n>=2&&n<=3&&g.L.every(p=>pbR.get(p.id)>1.25);
      if(film){const fh=(ch-10*(n-1)-22)/n,iw=Math.min(cw-62,fh*1.5),h2=iw/1.5,ww=iw+48,hh=n*h2+10*(n-1)+22,X=(W-ww)/2,Y=Mg+(ch-hh)/2;g.L.forEach((p,i)=>{pg.im.push(p.id);pg.ph.push({...p,b:[X+24,Y+11+i*(h2+10),iw,h2]})});put((c,I)=>{pbPop(c,{x:X,y:Y,w:ww,h:hh,r:0},k=>{k.fillStyle='#1d1a17';k.fillRect(0,0,ww,hh);k.fillStyle='#efe6cf';for(let z=6;z<hh-6;z+=14)for(const xx of [7,ww-17]){pbRR(k,xx,z,10,7,1.6);k.fill()}});g.L.forEach((p,i)=>pbPop(c,{x:X+24,y:Y+11+i*(h2+10),w:iw,h:h2,ph:p.id,cap:p.cap,m:I.get(p.id)},k=>{pbFill(k,I.get(p.id),0,0,iw,h2);pbCap(k,p.cap,0,0,iw,h2)}))});return}
      g.L.forEach((p,i)=>{const b=[Mg+q[i][0],Mg+q[i][1],q[i][2],q[i][3]];if(look===0)shot(p,b,{b:0.01,r:0,cap:''});else shot(p,[b[0]+2,b[1]+3,b[2]-4,b[3]-6],{r:((i*53+v*17)%7-3)*.0055,hold:look===1&&n<5?'tape':''})})});
  }
  function deco2(c,n,h){c.save();c.beginPath();c.rect(W*.5+4,B4,W,FH);c.clip();deco(c,n,t.name,h);c.restore()}
  /* ---- after the last day ---- */
  // favorites, from the game on the Places page
  const mine=new Set(D.flatMap(d=>d.n.map(p=>flat(p.n)))),FV=pgRanks().map(r=>({by:r.by,L:r.L.filter(x=>mine.has(flat(x.s.n))).slice(0,5)})).filter(r=>r.L.length>2).slice(0,2);
  if(FV.length){const pk=x=>{const s=sgShots(x.s).find(p=>p.id&&pbR.has(p.id));return s?s.id:'i:'+(PKIC[x.s.c]?x.s.c:'poi')};add('fav','Where we\'d go back',(c,I)=>{H1(c,'Where we\'d go back');const n=FV.length,kw=(cw-gap*(n-1))/n;FV.forEach((r,j)=>{const x=Mg+j*(kw+gap);pbT(c,n>1?r.by:'Our favorites, in order',x,Mg+52,PBF.h(21,700),LC[0]);const rh=Math.min(82,(ch-70)/5);r.L.forEach((q,i)=>{const y=Mg+62+i*rh,w=rh*(n>1&&!wide?.78:1.16),k=pk(q);if(k[1]===':'){const m=I.get(k);if(m)c.drawImage(m,x+w*.2,y+4,w*.62,w*.62)}else pbPrint(c,I.get(k),{id:'',cap:''},[x,y+2,w,n>1&&!wide?w*.84:rh-9],{b:3,r:(i%2?1:-1)*.03});pbT(c,String(i+1),x+w+10,y+rh*.52,PBF.t(20),LC[0]);pbWrap(q.s.n,PBF.b(10.5,600),kw-w-30).slice(0,4).forEach((l,z)=>pbT(c,l,x+w+30,y+rh*.36+z*13,PBF.b(10.5,600),PBI))})})},{im:FV.flatMap(r=>r.L.map(pk))})}
  // everything you saw, in columns
  const G=[],got=new Set();{const by={};for(const d of D)for(const p of d.n){if(!got.has(p.n)&&!D.some(x=>x.bed&&sameBed(p,x.bed))&&!D.some(x=>x.hk.some(h=>flat(h.n)===flat(p.n)))){got.add(p.n);(by[p.c]??=new Map()).set(p.n,d.date)}}for(const [k,m] of Object.entries(by))G.push([KIND[k][0],[...m.keys()],PKIC[k]?k:'']);const hk=treks().filter(h=>ofTrip(h,id)).reverse();if(hk.length)G.push(['Hikes',hk.map(h=>h.n+(h.mi?`, ${h.mi} ${h.mi===1?'mile':'miles'}`:'')),'hike']);const bd=[...new Set(D.map(d=>d.bed?.n).filter(Boolean))];if(bd.length)G.push(['Where we slept',bd,''])}
  if(G.length){const nc=wide?3:2,kw=(cw-gap*(nc-1))/nc,X=[];for(const [k,L,ic] of G){X.push([k,1,ic]);for(const n of L)for(const [j,l] of pbWrap(n,PBF.b(10.5),kw-8).entries())X.push([l,0,j])}let q=0,first=true;const even=X.reduce((a,x)=>a+(x[1]?36:14),0)/nc+38;while(q<X.length){const C=[],top=first?46:0,lim=Math.min(ch,top+Math.max(even,150));for(let k=0;k<nc&&q<X.length;k++){let y=top;while(q<X.length){const [l,hd,ic]=X[q],h=hd?(y>top?36:20):14;if(y+h>lim||hd&&y+h+14>lim)break;y+=h;C.push([l,hd,Mg+k*(kw+gap),Mg+y,ic]);q++}if(!C.length)break}const f0=first;first=false;if(!C.length)break;add('list','Everything we saw',(c,I)=>{if(f0)H1(c,'Everything we saw');for(const [l,hd,x,y,ic] of C){const m=hd&&ic&&I.get('i:'+ic);if(m)c.drawImage(m,x-1,y-16,20,20);pbT(c,l,x+(m?24:0),y,hd?PBF.h(19,700):PBF.b(10.5),hd?LC[0]:PBI)}},{im:C.filter(x=>x[1]&&x[4]).map(x=>'i:'+x[4])})}}
  // the last page, then a blank one only if the count needs it
  const endI=D.at(-1),ek='a:'+(parks.at(-1)||'road');
  if(pages.length%2===0)add('end','The end',(c,I)=>{const s=Math.min(cw*.62,ch*.5),x=(W-s)/2,y=Mg+ch*.1;pbPrint(c,I.get(ek),{id:'',cap:''},[x,y,s,s],{r:-.025,b:8,hold:'tape'});pbT(c,'The end',W/2,y+s+54,PBF.t(34),PBI,'center');pbT(c,'of this one',W/2,y+s+82,PBF.h(24),LC[0],'center')},{im:[ek],th:endI?.th});
  add('back','Back cover',(c,I)=>{const q=scr?W/640:1;c.save();c.scale(q,q);pbBack(c,{W:W/q,H:H/q,st,LC,t,m:I.get(pst),pa:pa.map(k=>I.get(k))});c.restore()},{im:[pst,...pa]});
  return {W,H,name:t.name,when,pages,miss,photos:all.length,left:hide.size,more};
}
// What's left of a text after the lines already printed
function pbRest(t,L){let i=0;for(const l of L)for(const ch of l.replace(/\s/g,'')){while(/\s/.test(t[i]))i++;i++}return t.slice(i).replace(/^\s+/,'')}

/* ---------- covers ---------- */
function pbLeather(c,W,H,LC,seed){const [a,d,l]=LC,R=bkR(seed+'p'),x0=-PBB,y0=-PBB,w=W+2*PBB,h=H+2*PBB;c.fillStyle=a;c.fillRect(x0,y0,w,h);const g=c.createRadialGradient(W*.55,H*.45,H*.2,W*.5,H*.5,W*.75);g.addColorStop(0,'#ffffff14');g.addColorStop(1,'#00000040');c.fillStyle=g;c.fillRect(x0,y0,w,h);c.lineCap='round';
  for(let i=0;i<900;i++){const x=x0+R()*w,y=y0+R()*h;c.globalAlpha=.05+R()*.07;c.strokeStyle=R()<.5?'#000':l;c.lineWidth=.5+R()*.7;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+(R()-.5)*9,y+(R()-.5)*9,x+(R()-.5)*14,y+(R()-.5)*14);c.stroke()}
  for(let i=0;i<70;i++){const e=R()<.65,x=e?(R()<.5?R()*22:W-R()*22):R()*W,y=R()*H,n=6+R()*30,q=(R()-.5)*1.2+(e?1.5:0);c.globalAlpha=.12+R()*.25;c.strokeStyle=l;c.lineWidth=.6+R()*1.5;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(q)*n,y+Math.sin(q)*n);c.stroke()}c.globalAlpha=1}
const pbSpine=(c,W,H,col,l,w)=>{c.fillStyle=col;c.fillRect(-PBB,-PBB,w+PBB,H+2*PBB);const g=c.createLinearGradient(w-6,0,w+7,0);g.addColorStop(0,'#0000');g.addColorStop(.5,'#0005');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(w-6,-PBB,13,H+2*PBB)};
// A round patch, stitched on
function pbPatch(c,m,x,y,s,r){c.save();c.translate(x,y);c.rotate(r);c.shadowColor='#0009';const k=Math.hypot(c.getTransform().a,c.getTransform().b);c.shadowBlur=5*k;c.shadowOffsetY=2*k;c.fillStyle='#f3e4bf';c.beginPath();c.arc(0,0,s/2,0,7);c.fill();c.shadowColor='transparent';pbFill(c,m,-s/2+4,-s/2+4,s-8,s-8,s);c.strokeStyle='#7d5f43';c.lineWidth=1;c.setLineDash([2.6,2]);c.beginPath();c.arc(0,0,s/2-2,0,7);c.stroke();c.setLineDash([]);c.restore()}
function pbFoil(c,t,x,y,f,al='center'){const g=c.createLinearGradient(x-160,y-30,x+160,y+8);['#c99b52','#fbeabf','#d9ab62','#fff3cf','#c2924a'].forEach((q,i)=>g.addColorStop(i/4,q));c.save();c.shadowColor='#000a';const k=Math.hypot(c.getTransform().a,c.getTransform().b);c.shadowOffsetY=1.2*k;c.shadowBlur=1.5*k;pbT(c,t,x,y,f,g,al);c.restore()}
function pbCover(c,{W,H,st,LC,t,when,m,ms,rs,r,pa,pst,runs,air,seed}){
  const [a,d,l]=LC,wide=W>=H,K=Math.hypot(c.getTransform().a,c.getTransform().b),sh=(b,o)=>{c.shadowColor='#0008';c.shadowBlur=b*K;c.shadowOffsetY=o*K};
  const route=(bx,by,bw,bh,col,lw)=>{const A=[...runs.flatMap(q=>runLine(q)),...air.flat()].map(mproj);if(A.length<2||bh<30)return;const X=A.map(p=>p[0]),Y=A.map(p=>p[1]),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y),k=Math.min(bw/Math.max(1,x1-x0),bh/Math.max(1,y1-y0)),ox=bx+(bw-(x1-x0)*k)/2,oy=by+(bh-(y1-y0)*k)/2;c.save();c.lineJoin=c.lineCap='round';c.strokeStyle=col;c.lineWidth=lw;const go=(q,da)=>{c.setLineDash(da);c.beginPath();q.map(mproj).forEach((p,i)=>{const u=ox+(p[0]-x0)*k,v=oy+(p[1]-y0)*k;i?c.lineTo(u,v):c.moveTo(u,v)});c.stroke()};runs.forEach(q=>go(runLine(q),[]));air.forEach(q=>go(q,[2,6]));c.restore()};
  const framed=(im,q,cx,cy,mw,mh,rot,b,tp)=>{q=Math.max(.66,Math.min(1.7,q));const w=Math.min(mw,mh*q),h=w/q;c.save();c.translate(cx,cy);c.rotate(rot);c.save();sh(14,4);c.fillStyle='#fffaf0';c.fillRect(-w/2-b,-h/2-b,w+2*b,h+2*b);c.restore();pbFill(c,im,-w/2,-h/2,w,h);if(tp)for(const s of tp===2?[0]:[-1,1]){c.save();c.translate(s*w*.36,-h/2-b);c.rotate(s*.12+.03);c.fillStyle='#ffd97dd0';c.fillRect(-28,-9,56,18);c.restore()}c.restore()};
  if(st==='d'){
    // A travel poster: the park's drawing, rays behind it and the name set big underneath
    const b=W*.045,fh=H*(wide?.27:.25),ih=H-2*b-fh;c.fillStyle='#f6e9c8';c.fillRect(-PBB,-PBB,W+2*PBB,H+2*PBB);c.save();c.beginPath();c.rect(b,b,W-2*b,ih);c.clip();pbFill(c,pst,b,b,W-2*b,ih);const cx=W*.5,cy=b+ih*.3;c.globalCompositeOperation='soft-light';for(let i=0;i<28;i+=2){c.fillStyle='#fff3c9';c.globalAlpha=.55;c.beginPath();c.moveTo(cx,cy);c.arc(cx,cy,W*1.3,i*Math.PI/14,(i+1)*Math.PI/14);c.fill()}c.restore();c.strokeStyle=a;c.lineWidth=3;c.strokeRect(b,b,W-2*b,ih);
    const nm=t.name.toUpperCase();let s=W*(wide?.075:.088),L;for(;;){L=pbBal(nm,PBF.t(s),W-2*b-20);if(L.length*s*1.02<fh*.72&&L.every(x=>pbW(x,PBF.t(s))<=W-2*b)||s<16)break;s-=1.5}let y=b+ih+(fh*.78-L.length*s*1.02)/2+s*.95;for(const z of L){pbT(c,z,W/2,y,PBF.t(s),a,'center');y+=s*1.02}c.fillStyle='#b9472f';c.fillRect(b,H-b-W*.032,W-2*b,W*.032+1);pbT(c,when.toUpperCase(),W/2,H-b-W*.0095,PBF.b(W*.019,700),'#fff3d6','center');return}
  if(st==='b'){
    const s=W*.085;pbFill(c,m,s,-PBB,W-s+PBB,H+2*PBB);const vg=c.createRadialGradient(W*.55,H*.45,H*.3,W*.55,H*.5,W*.75);vg.addColorStop(0,'#0000');vg.addColorStop(1,'#2a160a66');c.fillStyle=vg;c.fillRect(s,-PBB,W,H+2*PBB);c.strokeStyle='#f7ecd2';c.globalAlpha=.9;c.lineWidth=2;c.strokeRect(s+18,18,W-s-36,H-36);c.globalAlpha=1;pbSpine(c,W,H,a,l,s);c.fillStyle=l;for(const y of [.1,.14,.86,.9])c.fillRect(-PBB,H*y,s+PBB,2);
    // a postage stamp for the first park, canceled
    if(pa[0]){const z=W*.135,x=W-z-44,y=42,n=9;c.save();c.translate(x+z/2,y+z*.6);c.rotate(.05);sh(6,2);c.fillStyle='#fffaf0';c.beginPath();c.rect(-z/2,-z*.6,z,z*1.2);c.fill();c.shadowColor='transparent';c.globalCompositeOperation='source-over';pbFill(c,pa[0],-z/2+6,-z*.6+6,z-12,z*1.2-12);c.fillStyle='#0003';for(let i=0;i<=n;i++)for(const e of [-1,1]){c.beginPath();c.arc(-z/2+z*i/n,e*z*.6,2.1,0,7);c.fill()}for(let i=0;i<=n+2;i++)for(const e of [-1,1]){c.beginPath();c.arc(e*z/2,-z*.6+z*1.2*i/(n+2),2.1,0,7);c.fill()}c.restore();c.save();c.strokeStyle='#1d1a17';c.globalAlpha=.62;c.lineWidth=2;for(let i=0;i<5;i++){c.beginPath();for(let q=0;q<=70;q+=4)c.lineTo(x-58+q,y+z*.5+i*9+Math.sin(q/9)*3);c.stroke()}c.beginPath();c.arc(x-76,y+z*.5+18,30,0,7);c.stroke();pbT(c,when.replace(/.*, /,''),x-76,y+z*.5+24,PBF.b(16,800),'#1d1a17','center');c.restore()}
    const f=PBF.t(W*.05),lw=W*.56,L=pbWrap(t.name,f,lw-48).slice(0,4),lh=W*.056,h=L.length*lh+66,x=s+42,y=H-42-h;c.save();sh(12,3);c.fillStyle='#f7ecd2';c.fillRect(x,y,lw,h);c.restore();c.strokeStyle='#8a4433';c.lineWidth=1;c.strokeRect(x+7,y+7,lw-14,h-14);pbT(c,'FIELD BOOK',x+24,y+30,PBF.b(10,700),'#8a4433');let q=y+30+lh*.95;for(const z of L){pbT(c,z,x+24,q,f,'#3d2a1e');q+=lh}pbT(c,when,x+24,q-lh*.95+22,PBF.h(20),'#6b4a35');
    const ex=W*.955;c.save();sh(5,1);c.fillStyle='#2b2119';c.fillRect(ex,-PBB,W*.02,H+2*PBB);c.restore();return}
  if(st==='a'){
    pbLeather(c,W,H,LC,seed);const s=W*.075;pbSpine(c,W,H,d,l,s);c.strokeStyle=l;c.lineWidth=1.6;c.setLineDash([7,5]);c.strokeRect(s+14,14,W-s-28,H-28);c.setLineDash([]);
    const f=PBF.t(W*.064),L=pbBal(t.name,f,W*.76).slice(0,3),lh=W*.07,cx=(W+s)/2,n=pa.length,pz=n?Math.min(W*.115,(W-s-110)/n-10):0,th=L.length*lh+30;let y=46+lh*.7;for(const z of L){pbFoil(c,z,cx,y,f);y+=lh}pbFoil(c,when,cx,y-lh*.86+26,PBF.b(14,600));
    const top=46+th+20,bot=H-(n?pz+52:44);framed(m,r,cx,(top+bot)/2,W*.72,bot-top-22,-.014,9);pa.forEach((p,i)=>pbPatch(c,p,cx+(i-(n-1)/2)*(pz+12),H-36-pz/2,pz,((i*29%7)-3)*.035));
    for(const [X,Y,sx,sy] of [[W,0,-1,1],[W,H,-1,-1]]){c.save();c.translate(X,Y);c.scale(sx,sy);const g=c.createLinearGradient(0,0,34,34);g.addColorStop(0,'#8a6531');g.addColorStop(.5,'#f0d28f');g.addColorStop(1,'#9a7238');c.fillStyle=g;c.beginPath();c.moveTo(-PBB,-PBB);c.lineTo(40,-PBB);c.lineTo(40,0);c.quadraticCurveTo(30,30,0,40);c.lineTo(-PBB,40);c.fill();c.fillStyle='#5b4019';c.beginPath();c.arc(12,12,2.4,0,7);c.fill();c.restore()}return}
  // the open log: a page of scraps, with the real route inked across it
  c.fillStyle='#e9d5a6';c.fillRect(-PBB,-PBB,W+2*PBB,H+2*PBB);const kr=bkR(seed+'kraft');for(let i=0;i<1500;i++){c.globalAlpha=.06+kr()*.1;c.strokeStyle=kr()<.5?'#7d5f43':'#fff6da';c.lineWidth=.7;const x=kr()*W,y=kr()*H,q=kr()*6;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(q)*6,y+Math.sin(q)*6);c.stroke()}c.globalAlpha=1;c.fillStyle=a;c.fillRect(-PBB,-PBB,W*.03+PBB,H+2*PBB);
  c.save();c.globalAlpha=.85;route(W*.1,H*.08,W*.82,H*.84,'#b9472f',3.4);c.restore();
  const P=wide?[[.69,.36,.46,.56,.03],[.24,.27,.3,.36,-.06],[.53,.79,.28,.34,-.035]]:[[.56,.32,.66,.42,.025],[.25,.66,.36,.25,-.06],[.75,.68,.36,.25,.05]];[...P.keys()].reverse().forEach(i=>{if(ms[i])framed(ms[i],rs[i],W*P[i][0],H*P[i][1],W*P[i][2],H*P[i][3],P[i][4],i?7:10,i?2:1)});
  const f=PBF.t(W*(wide?.052:.066)),tw=W*(wide?.4:.78),L=pbBal(t.name,f,tw-40).slice(0,4),lh=W*(wide?.056:.072),h=L.length*lh+52,w=Math.max(...L.map(z=>pbW(z,f)),pbW(when,PBF.h(22)))+48,x=W*.075,y=H-h-H*.07;c.save();c.translate(x+w/2,y+h/2);c.rotate(-.022);c.translate(-w/2,-h/2);c.save();sh(10,3);c.fillStyle='#fffaf0';c.beginPath();c.moveTo(0,0);for(let i=0;i<=w;i+=6)c.lineTo(Math.min(i,w),(i*7%5)-2);c.lineTo(w,h);for(let i=w;i>=0;i-=6)c.lineTo(Math.max(0,i),h+(i*11%5)-2);c.fill();c.restore();let q=lh*.95+4;for(const z of L){pbT(c,z,24,q,f,'#8a4433');q+=lh}pbT(c,when,24,q-lh*.5+14,PBF.h(22,700),'#4c4335');c.restore();
  pa.slice(0,3).forEach((p,i)=>pbPatch(c,p,W*.925-i*W*.095,H*.915,W*.085,(i-1)*.14));
}
function pbBack(c,{W,H,st,LC,t,m,pa=[]}){if(st==='d'){c.fillStyle='#f6e9c8';c.fillRect(-PBB,-PBB,W+2*PBB,H+2*PBB);c.strokeStyle=LC[0];c.lineWidth=3;c.strokeRect(W*.045,W*.045,W*.91,H-W*.09)}else pbLeather(c,W,H,LC,t.id+'b');const P=pa.length?pa:[m],n=P.length,z=Math.min(W*.15,W*.8/n);P.forEach((p,i)=>pbPatch(c,p,W/2+(i-(n-1)/2)*(z+10),H*.45,z,((i*29%7)-3)*.03));const y=H*.45+z/2+46,s=String(new Date(t.a*DAY).getUTCFullYear());st==='d'?pbT(c,s,W/2,y,PBF.t(26),LC[0],'center'):pbFoil(c,s,W/2,y,PBF.t(26))}

/* ---------- on screen ---------- */
const PB={k:'',B:null,run:0,q:[],on:false,busy:false};
const pbSig=()=>{const f=e=>ofTrip(e,tv)?[e.id,e.at,e.photos?.length]:0;return JSON.stringify([tv,pbOf(tv),bookOf(tv),bookCol(tv),tripOf(tv)?.name,tripOf(tv)?.a,tripOf(tv)?.b,tripOf(tv)?.note,tripOf(tv)?.parks,...['log','pics','hikes'].map(c=>Object.values(HUB[c]).map(f).filter(Boolean)),live])};
const pbSay=t=>{const s=$('pb-say');if(s)s.textContent=t};
const pbxOn=()=>$('pbx').open;
function pbxOpen(){PB.k='';PB.id='';$('pbx').showModal();$('pbx').scrollTop=0;pbxDraw()}
function pbxDraw(again){
  const t=tripOf(tv);if(!t||!pbxOn())return;const k=pbSig();if(k===PB.k&&!again)return;PB.k=k;const o=pbOf(tv);if(PB.id!==tv){PB.id=tv;$('pb-p').innerHTML='';$('pb-go').disabled=true}
  const sel=(i,l,v,O)=>`<label>${l}<select id="${i}">${O.map(([a,b])=>`<option value="${a}"${String(a)===String(v)?' selected':''}>${b}</option>`).join('')}</select></label>`;
  $('pb-o').innerHTML=`${sel('pb-s','Size',o.s||'l',Object.entries(PBS).map(([k,v])=>[k,v[0]]))}${sel('pb-w','Paper color',o.w?1:0,[[0,'Cream'],[1,'White']])}${sel('pb-m','Photos on a page',o.m??(PB.B?.more||0),[[0,'A few, larger'],[1,'More, smaller']])}<label class="ck"><input type="checkbox" id="pb-nm"${o.nm?'':' checked'}><span>Maps</span></label><label class="ck"><input type="checkbox" id="pb-b"${o.b?' checked':''}><span>Extra edge for a print shop to trim</span></label><button class="b" type="button" data-book="${E(tv)}">Cover style</button><label class="pbde">A note at the front, in your handwriting<textarea id="pb-de" rows="2" maxlength="1200" placeholder="Anything you'd like people to read first">${E(o.de||'')}</textarea></label>`;
  pbBuild(!!again);
}
const pbRefresh=()=>{pbxDraw();if(typeof TBK!=='undefined')TBK.stale()};
async function pbBuild(quiet){
  const run=++PB.run,id=tv,ok=()=>run===PB.run&&pbxOn()&&tv===id;if(!quiet)pbSay('Laying out your pages');
  await Promise.all([PBF.t(20),PBF.h(20,700),PBF.b(12,400),PBF.b(12,500),PBF.b(12,600),PBF.b(12,700),PBF.b(12,800)].map(f=>document.fonts?.load(f).catch(()=>{})));
  const D=pbDays(id),L=D.flatMap(d=>d.ph.map(p=>p.id));await pbSizes(L,(a,b)=>ok()&&pbSay(`Getting your photos, ${a} of ${b}`));if(!ok())return;
  if(!quiet)wantRoads(D.flatMap(d=>d.runs));const B=PB.B=pbPages(id),el=$('pb-p');$('pb-m').value=B.more?1:0;$('pb-go').disabled=PB.busy;
  pbSay(`${pl(B.pages.length,'page')}, ${pl(B.photos,'photo')}. Press a photo below to put it on the cover, lead the day with it, or leave it out. The slideshow changes with it.${B.miss?` ${pl(B.miss,'photo')} ${B.miss===1?"isn't":"aren't"} on this device yet.`:''}`);
  if(B.left){const b=document.createElement('button');b.className='lk';b.dataset.pball='1';b.textContent=`Bring back ${pl(B.left,'photo')} you left out`;$('pb-say').append(' ',b)}
  el.style.setProperty('--pr',B.W/B.H);el.classList.toggle('tall',B.W<B.H);el.innerHTML=B.pages.map((p,i)=>`<figure class="pbf${i===0?' c0':i%2?' lf':' rt'}"><canvas data-pbc="${i}" width="0" height="0" role="img" aria-label="${E(p.l)}"></canvas><figcaption><span>${E(p.l)}</span>${p.ph.length?`<button class="lk" data-pbh="${i}">${p.ph.length===1?'Photo':'Photos'}</button>`:''}${p.k==='day'&&p.d?.es.length&&!/continued/.test(p.l)?`<button class="lk" data-entry="${E(p.d.es[0].id)}">Edit day</button>`:''}</figcaption></figure>`).join('');
  PB.io?.disconnect();PB.q=[];PB.io=new IntersectionObserver(a=>{for(const x of a){const c=x.target;c._in=x.isIntersecting;if(x.isIntersecting){if(!c._ok&&!PB.q.includes(c))PB.q.push(c)}else if(c._ok){c.width=c.height=0;c._ok=false}}pbNext()},{root:$('pbx'),rootMargin:'500px'});el.querySelectorAll('canvas').forEach(c=>PB.io.observe(c));
}
async function pbNext(){if(PB.on)return;PB.on=true;let c;while(c=PB.q.shift()){if(!c.isConnected||!c._in||!pbxOn())continue;const w=c.clientWidth*Math.min(2,devicePixelRatio||1);if(w){try{await pbDraw(c,PB.B,+c.dataset.pbc,w/PB.B.W,0)}catch{}c._ok=true}}PB.on=false}
// PBN.live leaves the drive off the maps and remembers where it goes, so the slideshow can draw it
const PBN={live:false,geo:null,pops:[]};
async function pbDraw(c,B,i,k,bleed,low,live){
  const p=B.pages[i],I=new Map();for(const x of new Set(p.im)){const b=p.ph.find(q=>q.id===x)?.b,wide=b?Math.max(b[2],b[3])*k:900,m=await pbPic(x,wide>620);I.set(x,m);if(m&&low&&b&&!x.startsWith('a:')&&b[2]*k/m.naturalWidth>2.2&&b[3]*k/m.naturalHeight>2.2)low.add(x)}
  c.width=Math.round((B.W+2*bleed)*k);c.height=Math.round((B.H+2*bleed)*k);const g=c.getContext('2d');g.setTransform(k,0,0,k,bleed*k,bleed*k);PBN.live=!!live;PBN.geo=null;PBN.pops=[];try{p.draw(g,I)}finally{PBN.live=false}
  // Each loose piece becomes a little picture of its own
  if(live){p.geo=PBN.geo;p.pops=PBN.pops.map(o=>{const v=document.createElement('canvas');v.width=Math.max(1,Math.round(o.w*k));v.height=Math.max(1,Math.round(o.h*k));const q=v.getContext('2d');q.scale(v.width/o.w,v.height/o.h);o.fn(q);return {b:[o.x,o.y,o.w,o.h],r:o.r||0,ink:o.ink?1:0,near:o.near?1:0,thud:o.thud?1:0,ph:o.ph||'',cap:o.cap||'',el:v}});PBN.pops=[]}
  for(const m of I.values())if(m)m.src='';
}
const pbAgain=()=>{clearTimeout(PB.t);PB.t=setTimeout(()=>{if(pbxOn()&&!PB.busy)PB.on||PB.q.length?pbAgain():document.querySelectorAll('#pb-p canvas').forEach(c=>{if(c._in){c._ok=false;PB.q.push(c)}}),pbNext()},1200)};

/* ---------- the PDF ---------- */
// One picture per page at 300 dots an inch, so it looks the same on every printer
async function pbPdf(){
  if(PB.busy||!PB.B)return;PB.busy=true;const B=PB.B,t=tripOf(tv),b=pbOf(tv).b?PBB:0,k=300/72,n=B.pages.length,go=$('pb-go'),old=$('pb-say').textContent,low=new Set(),parts=[],at=[];let len=0;
  const push=x=>{parts.push(x);len+=x.size??x.length},obj=(i,s)=>{at[i]=len;push(`${i} 0 obj\n${s}\nendobj\n`)},w=+(B.W+2*b).toFixed(2),h=+(B.H+2*b).toFixed(2);go.disabled=true;
  try{
    push('%PDF-1.4\n');obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,`<</Type/Pages/Count ${n}/Kids[${B.pages.map((_,i)=>`${4+i*3} 0 R`).join(' ')}]>>`);obj(3,`<</Title<FEFF${[...Array(t.name.length)].map((_,i)=>t.name.charCodeAt(i).toString(16).padStart(4,'0')).join('')}>/Producer(Trip Hub)>>`);const c=document.createElement('canvas');
    for(let i=0;i<n;i++){
      if(!pbxOn())throw Error('left');pbSay(`Making page ${i+1} of ${n}. Keep this open.`);await pbDraw(c,B,i,k,b,low);const j=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.9));if(!j)throw Error('image');const q=4+i*3,s=`q ${w} 0 0 ${h} 0 0 cm /I Do Q`;
      obj(q,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]${b?`/TrimBox[${b} ${b} ${w-b} ${h-b}]/BleedBox[0 0 ${w} ${h}]`:''}/Contents ${q+1} 0 R/Resources<</XObject<</I ${q+2} 0 R>>>>>>`);obj(q+1,`<</Length ${s.length}>>stream\n${s}\nendstream`);
      at[q+2]=len;push(`${q+2} 0 obj\n<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.size}>>stream\n`);push(j);push('\nendstream\nendobj\n')}
    c.width=c.height=0;const x=len,m=4+n*3;push(`xref\n0 ${m}\n0000000000 65535 f \n${at.slice(1).map(a=>String(a).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${m}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${x}\n%%EOF`);
    await file((t.name.replace(/[^\p{L}\p{N} _-]+/gu,'').trim()||'Trip')+' book.pdf',HOSTED?new Blob(parts,{type:'application/pdf'}):parts);pbSay(`Your book is ready: ${pl(n,'page')}, ${N(len/1048576)||1} MB.${low.size?` ${pl(low.size,'photo')} may look a little soft in print because the saved copy is small.`:''}`);
  }catch(e){if(e.message!=='left'){pbSay(old);toast('The book could not be made. Close other tabs and try again.')}}
  PB.busy=false;if($('pb-go'))$('pb-go').disabled=false;
}

/* ---------- presses ---------- */
function pbAsk(i,L){const p=PB.B?.pages[i];if(!p||!L.length)return;const cv=p.k==='cover',o=pbOf(tv);$('pbd-l').innerHTML=L.map(x=>`<li><img src="${E(imgMem.get('thumbs/'+x.id)||'')}" alt="${E(x.cap)}"><p class="row">${cv?'<span class="m">This is on the cover. To change it, press a photo on another page.</span>':`<button class="b sm" data-pbu="c:${x.id}">${o.c===x.id?'On the cover':'Use on the cover'}</button>${p.d?`<button class="b sm" data-pbu="f:${x.id}:${p.d.date}">Lead the day with it</button>`:''}<button class="b sm del" data-pbu="h:${x.id}">Leave it out</button>`}</p></li>`).join('');$('pbd').showModal()}
function pbClick(D,b){
  if(D.tbook){tv=D.tbook;gset('parks27trip',tv);TBK.open();return true}
  if(D.pbh!==undefined){pbAsk(+D.pbh,PB.B.pages[+D.pbh].ph);return true}
  if(D.pball){pbSave({h:[]});return true}
  if(D.pbu){const [a,id,d]=D.pbu.split(':'),o=pbOf(tv);$('pbd').close();if(a==='c')pbSave({c:id});else if(a==='f')pbSave({f:{...o.f,[d]:id}});else pbSave({h:[...(o.h||[]),id],...(o.c===id?{c:''}:{})});toast(a==='c'?'That photo is on the cover.':a==='f'?'That photo leads the day.':'Left out of the book. It stays in your photos.');return true}
  return false;
}
function pbInit(){
  $('pbx').addEventListener('click',e=>{const c=e.target.closest('canvas');if(!c||!PB.B)return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*PB.B.W,y=(e.clientY-r.top)/r.height*PB.B.H,i=+c.dataset.pbc,p=PB.B.pages[i]?.ph.find(p=>x>=p.b[0]&&x<=p.b[0]+p.b[2]&&y>=p.b[1]&&y<=p.b[1]+p.b[3]);if(p)pbAsk(i,[p])});
  $('pbx').addEventListener('change',e=>{const v=e.target;if(v.id==='pb-s')pbSave({s:v.value});else if(v.id==='pb-w')pbSave({w:+v.value});else if(v.id==='pb-m')pbSave({m:+v.value});else if(v.id==='pb-de')pbSave({de:v.value});else if(v.id==='pb-nm')pbSave({nm:v.checked?0:1});else if(v.id==='pb-b')pbSave({b:v.checked?1:0})});
  $('pbd-x').onclick=()=>$('pbd').close();$('pb-go').onclick=()=>pbPdf();$('pb-x').onclick=()=>$('pbx').close();$('pbx').addEventListener('close',()=>{if(pbxOn())return;PB.run++;PB.io?.disconnect();$('pb-p').innerHTML='';PB.B=null});
}
