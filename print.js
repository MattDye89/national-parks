// A trip as a book you can print. Every page is laid out here, shown on screen, and written to a PDF on this device.
// Sizes are in points, 72 to an inch. A page is {k, l, d, im, ph, draw}: im lists the pictures it needs, ph where each photo sits.
const PBS={l:['11 × 8.5 in, wide',792,612],p:['8.5 × 11 in, tall',612,792],t:['10 × 8 in, wide',720,576],q:['8.5 × 8.5 in, square',612,612]},PBB=9;   // PBB: an eighth of an inch past the edge
const pbTidy=v=>{const o={},i=x=>typeof x==='string'&&/^[\w-]{3,80}$/.test(x);if(!plain(v))return null;if(PBS[v.s]&&v.s!=='l')o.s=v.s;if(v.w)o.w=1;if(v.b)o.b=1;if(v.nm)o.nm=1;if(v.m===1||v.m===0)o.m=v.m;if(i(v.c))o.c=v.c;const h=(Array.isArray(v.h)?v.h:[]).filter(i).slice(0,2000);if(h.length)o.h=[...new Set(h)];const f=Object.entries(plain(v.f)?v.f:{}).filter(([d,p])=>okDate(d)&&i(p)).slice(0,400);if(f.length)o.f=Object.fromEntries(f);return Object.keys(o).length?o:null};
const pbOf=id=>(P[id]&&!P[id].gone?P[id].pb:HUB.past[id]?.pb)||{};
function pbSave(x){const o=pbTidy({...pbOf(tv),...x});if(P[tv]&&!P[tv].gone){if(o)P[tv].pb=o;else delete P[tv].pb;P[tv].at=Date.now();save(tv)}else if(HUB.past[tv]){const d={...HUB.past[tv]};if(o)d.pb=o;else delete d.pb;hubSet('past',tv,d)}tbookView()}

/* ---------- pictures ---------- */
const pbR=new Map(),pbLoad=src=>new Promise(ok=>{const m=new Image();m.onload=()=>ok(m);m.onerror=()=>ok(null);m.src=src});
const pbArt=k=>pbLoad('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="1200" viewBox=".6 .6 118.8 118.8">${SCENE(k)}</svg>`));
// a: a park's drawing. Anything else is a photo, taken at the size it needs.
async function pbPic(k,big){if(k.startsWith('a:'))return pbArt(k.slice(2));const s=big&&await imgGet('photos/'+k)||await imgGet('thumbs/'+k);return s?pbLoad(s):null}
async function pbSizes(L,say){const Q=L.filter(k=>!pbR.has(k));let n=0;await Promise.all([0,1,2,3].map(async()=>{while(Q.length){const k=Q.shift(),m=await pbPic(k);if(m)pbR.set(k,m.naturalWidth/m.naturalHeight);if(++n%8===0)say(n,L.length)}}))}

/* ---------- what happened, day by day ---------- */
function pbDays(id){
  const L=tripLog(id),X=tripDays(L),D=new Map(),day=d=>D.get(d)||D.set(d,{date:d,es:[],ph:[],hk:[],S:[],runs:[],air:[],pk:[],sp:[],n:[]}).get(d),seen=new Set(),pic=(d,e)=>e.photos.forEach(p=>{if(!seen.has(p.id)){seen.add(p.id);d.ph.push({id:p.id,cap:p.cap||''})}});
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

/* ---------- maps ---------- */
const pbLand=()=>pbLand.p??={l:new Path2D(LAND),n:new Path2D(LINES),f:new Path2D(FARLAND)},pbPk={};
const pbPark=k=>pbPk[k]??=(()=>{const p=new Path2D();try{for(const r of rings(AREA[k]))r.forEach((q,i)=>{const a=mproj({lon:q[0],lat:q[1]});i?p.lineTo(...a):p.moveTo(...a)})}catch{}return p})();
function pbMap(c,x,y,w,h,{runs=[],air=[],pins=[],min=14,r=7.5,rad=6}){
  const A=[...runs.flatMap(l=>runLine(l)),...air.flat(),...pins].map(mproj);if(!A.length)return;const X=A.map(a=>a[0]),Y=A.map(a=>a[1]),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y),iw=w-r*5,ih=h-r*5,k=Math.min(iw/Math.max(x1-x0,.01),ih/Math.max(y1-y0,.01),w/min),ox=x+w/2-(x0+x1)/2*k,oy=y+h/2-(y0+y1)/2*k,at=p=>[p[0]*k+ox,p[1]*k+oy],u=1/k,L=pbLand();
  c.save();pbRR(c,x,y,w,h,rad);c.clip();c.fillStyle='#dbe4cf';c.fillRect(x,y,w,h);c.save();c.translate(ox,oy);c.scale(k,k);c.lineJoin=c.lineCap='round';
  for(const p of [L.l,L.f]){c.strokeStyle='#e9e6c8';c.lineWidth=9*u;c.stroke(p);c.fillStyle='#f6eaca';c.fill(p);c.strokeStyle='#8a6b4c';c.lineWidth=.7*u;c.stroke(p)}
  const vx=[(x-ox)/k,(x+w-ox)/k],vy=[(y-oy)/k,(y+h-oy)/k];for(const id in PARKS)if(AREA[id]){const a=mproj(PARKS[id]);if(a[0]>vx[0]-20&&a[0]<vx[1]+20&&a[1]>vy[0]-20&&a[1]<vy[1]+20){c.fillStyle='#cbdab0';c.fill(pbPark(id),'evenodd')}}
  c.setLineDash([1.5*u,2.5*u]);c.strokeStyle='#b79c6c';c.lineWidth=.7*u;c.stroke(L.n);
  const ln=(l,col,lw,da)=>{c.beginPath();l.forEach((p,i)=>{const a=mproj(p);i?c.lineTo(...a):c.moveTo(...a)});c.setLineDash((da||[]).map(v=>v*u));c.strokeStyle=col;c.lineWidth=lw*u;c.stroke()};
  for(const l of runs)if(roadOf(l))ln(runLine(l),'#fffdf6',4.6);for(const l of runs)roadOf(l)?ln(runLine(l),'#b9472f',2.2):ln(l,'#b9472f',1.9,[5,4]);for(const l of air)ln(l,'#355a40',1.6,[.5,4]);c.restore();c.setLineDash([]);
  const G=pins.map(p=>({...p,a:at(mproj(p)),r:p.dot?2.6:r})),big=G.filter(g=>!g.dot);spread(big.map(g=>g.a),r*2+1);for(const g of big){g.a[0]=Math.max(x+r+3,Math.min(x+w-r-3,g.a[0]));g.a[1]=Math.max(y+r+3,Math.min(y+h-r-3,g.a[1]))}
  for(const g of [...G.filter(g=>g.dot),...big.reverse()]){c.beginPath();c.arc(...g.a,g.r,0,7);c.fillStyle=g.st?'#1f2a24':g.pk?'#355a40':KIND[g.c]?.[2]||'#355a40';c.fill();c.strokeStyle='#fffdf6';c.lineWidth=g.dot?.8:1.5;c.stroke();if(!g.dot)pbT(c,String(g.no),g.a[0],g.a[1]+r*.38,PBF.b(r*1.1,800),'#fff','center')}
  const box=G.map(g=>[g.a[0]-g.r,g.a[1]-g.r,g.a[0]+g.r,g.a[1]+g.r]),hit=b=>b[0]<x+3||b[2]>x+w-3||b[1]<y+3||b[3]>y+h-3||box.some(q=>b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1]);
  for(const g of G.filter(g=>g.lab).sort((a,b)=>a.lab-b.lab)){const s=g.lab===1?10:7.5,f=PBF.b(s,g.lab===1?700:500),tw=pbW(g.n,f),[a,b]=g.a,q=g.r+3;for(const [lx,ly] of [[a+q,b+s*.35],[a-q-tw,b+s*.35],[a-tw/2,b-q],[a-tw/2,b+q+s*.75]]){const z=[lx-1,ly-s*.8,lx+tw+1,ly+s*.25];if(hit(z))continue;box.push(z);c.font=f;c.textAlign='left';c.strokeStyle='#fffaf0';c.lineWidth=2.6;c.lineJoin='round';c.strokeText(g.n,lx,ly);c.fillStyle='#1d2a22';c.fillText(g.n,lx,ly);break}}
  c.strokeStyle='#cdbf9c';c.lineWidth=1;pbRR(c,x,y,w,h,rad);c.stroke();c.restore();
}

/* ---------- the pages ---------- */
const PBI='#1d2a22',PBM='#5b665e';
// Places, hikes and where you slept, as a small block of text
function pbNotes(d,w){
  const f=PBF.b(9,500),ops=[];let y=0,x=0;const seen=new Map(d.S.map(p=>[p.n,p.no]));
  if(d.n.length){y=11;for(const p of d.n){const no=seen.get(p.n),tw=Math.min(pbW(p.n,f),w-16);if(x&&x+tw+14>w){x=0;y+=15}const X=x,Y=y,nm=pbCut(p.n,f,w-16),col=KIND[p.c][2];ops.push((c,a,b)=>{c.beginPath();c.arc(a+X+5,b+Y-3,5,0,7);c.fillStyle=col;c.fill();if(typeof no==='number')pbT(c,String(no),a+X+5,b+Y-.4,PBF.b(7,800),'#fff','center');pbT(c,nm,a+X+13,b+Y,f,PBI)});x+=tw+23}y+=7}
  const line=(t,ff,col,lh)=>{for(const l of pbWrap(t,ff,w)){y+=lh;const Y=y;ops.push((c,a,b)=>pbT(c,l,a,b+Y,ff,col))}};
  if(d.bed){line('Slept at '+d.bed.n,PBF.b(9,500),PBM,13);y+=3}
  for(const h of d.hk){line(`${h.n}${h.mi?`, ${h.mi} ${h.mi===1?'mile':'miles'} on foot`:', on foot'}${h.rate?'  '+'★'.repeat(h.rate):''}`,PBF.b(9.5,700),PBI,14);if(h.note)line(h.note.length>420?h.note.slice(0,418)+'…':h.note,PBF.b(9),PBM,12.5);y+=4}
  return {h:y,draw:(c,a,b)=>ops.forEach(o=>o(c,a,b))};
}
function pbPages(id){
  const t=tripOf(id),o=pbOf(id),[,W,H]=PBS[o.s]||PBS.l,st=bookOf(id)[0],LC=LEA[bookCol(id)],ac=LC[1],hide=new Set(o.h||[]),D=pbDays(id),bg=o.w?'#ffffff':'#fbf6e8',pages=[],Mg=W*.058,cw=W-2*Mg,ch=H-2*Mg-12,wide=W>=H,gap=22;
  let miss=0;for(const d of D){d.ph=d.ph.filter(p=>!hide.has(p.id)&&(pbR.has(p.id)||(miss++,false)));const f=o.f?.[d.date],i=d.ph.findIndex(p=>p.id===f);if(i>0)d.ph.unshift(...d.ph.splice(i,1))}
  const all=D.flatMap(d=>d.ph),more=o.m??(all.length>60?1:0),parks=[...new Set([...t.parks,...D.flatMap(d=>[...d.es.flatMap(e=>e.parks),...d.hk.map(h=>h.park)])])].filter(k=>PARKS[k]),cov=all.find(p=>p.id===o.c)||(t.parks.length&&all.find(p=>pbR.get(p.id)>1.2))||all.find(p=>pbR.get(p.id)>1.2)||all[0],ck=cov?cov.id:'a:'+(parks[0]||'road'),runs=D.flatMap(d=>d.runs),air=D.flatMap(d=>d.air),when=dates(t.a,t.b);
  const paper=c=>{c.fillStyle=bg;c.fillRect(-PBB,-PBB,W+2*PBB,H+2*PBB)};
  // Each style leaves its mark on the inside pages too
  const deco=(c,n,lab)=>{const R=n%2===0;if(st==='a'){c.strokeStyle=ac;c.globalAlpha=.55;c.lineWidth=.9;c.setLineDash([4,3]);c.beginPath();c.moveTo(Mg,H-Mg*.86);c.lineTo(W-Mg,H-Mg*.86);c.stroke();c.setLineDash([]);c.globalAlpha=1}else if(st==='b'){c.fillStyle=LC[0];c.fillRect(R?W-7:-PBB,H*.12,7+PBB,56)}
    pbT(c,String(n),R?W-Mg:Mg,H-Mg*.5,PBF.b(8.5,700),ac,R?'right':'left');pbT(c,pbCut(lab,PBF.b(8.5,500),cw*.6),R?W-Mg-18:Mg+18,H-Mg*.5,PBF.b(8.500,500),PBM,R?'right':'left')};
  const add=(k,l,draw,x={})=>{const n=pages.length;pages.push({k,l,im:[],ph:[],...x,draw:(c,I)=>{paper(c);draw(c,I,n);if(k!=='cover'&&k!=='back'&&!x.full)deco(c,n,t.name)}})};
  const put=(c,I,p,[x,y,w,h],r=3)=>{pbFill(c,I.get(p.id),x,y,w,h,r);pbCap(c,p.cap,x,y,w,h,r)};
  const set=(L,q,x,y)=>L.map((p,i)=>({...p,b:[x+q[i][0],y+q[i][1],q[i][2],q[i][3]]}));
  // cover
  add('cover','Front cover',(c,I)=>pbCover(c,{W,H,st,LC,t,when,m:I.get(ck),r:cov?pbR.get(ck):1,runs,air,seed:id}),{im:[ck],ph:cov?[{...cov,b:[0,0,W,H],cv:1}]:[]});
  const mi=milesTxt(id);
  // the whole route, facing the title
  const seen=new Set(),dots=D.flatMap(d=>d.S).filter(p=>!p.pk&&p.no!=='Z'&&!seen.has(p.n)&&seen.add(p.n)),pins=[...parks.map(k=>({...PARKS[k],no:'★',pk:1,lab:1})),...dots.map(p=>({...p,dot:1,lab:p.c==='food'||p.c==='shop'?4:3}))];
  if(pins.length&&!o.nm)add('map','The route',c=>{pbT(c,'The route',Mg,Mg+22,PBF.t(26),PBI);if(mi)pbT(c,mi,W-Mg,Mg+22,PBF.b(10.5,500),PBM,'right');pbMap(c,Mg,Mg+38,cw,ch-38,{runs,air,pins,min:30,rad:st==='c'?2:8})});
  if(pages.length<2)add('blank','Blank page',()=>{},{full:1});
  // title page
  const art=parks.slice(0,6),facts=[pl(t.b-t.a+1,'day'),parks.length?pl(parks.length,'national park'):'',...mi.replace(/^About/,'about').split(', ').filter(Boolean),all.length?pl(all.length,'photo'):''].filter(Boolean),note=t.note?pbWrap(t.note,PBF.b(11),Math.min(cw,430)).slice(0,10):[];
  add('title','Title page',(c,I)=>{const f=PBF.t(W*.052),L=pbBal(t.name,f,cw*.9).slice(0,4),lh=W*.06,aw=art.length?Math.min(104,(cw-12*(art.length-1))/art.length):0;let y=(H-(L.length*lh+66+note.length*16+(aw?aw+50:0)))/2+lh*.7;for(const l of L){pbT(c,l,W/2,y,f,PBI,'center');y+=lh}pbT(c,when,W/2,y-4,PBF.b(14,500),ac,'center');y+=14;c.fillStyle=LC[2];c.fillRect(W/2-22,y,44,2);y+=22;for(const l of pbWrap(facts.join(', '),PBF.b(11,600),cw)){pbT(c,l,W/2,y,PBF.b(11,600),PBM,'center');y+=16}y+=8;for(const l of note){pbT(c,l,W/2,y,PBF.b(11),PBI,'center');y+=l?16:9}y+=12;let x=(W-aw*art.length-12*(art.length-1))/2;for(const k of art){pbFill(c,I.get('a:'+k),x,y,aw,aw,8);pbT(c,pbCut(PARKS[k].n,PBF.b(8.5,600),aw+8),x+aw/2,y+aw+13,PBF.b(8.5,600),PBI,'center');x+=aw+12}},{im:art.map(k=>'a:'+k)});
  if(parks.length>6){const n=Math.ceil(Math.sqrt(parks.length*cw/ch)),s=Math.min(120,(cw-12*(n-1))/n),per=n*Math.max(1,Math.floor((ch-44)/(s+30)));for(let i=0;i<parks.length;i+=per){const K=parks.slice(i,i+per);add('parks','The parks',(c,I)=>{pbT(c,'The parks',Mg,Mg+22,PBF.t(26),PBI);K.forEach((k,j)=>{const x=Mg+(j%n)*(s+12),y=Mg+44+Math.floor(j/n)*(s+30);pbFill(c,I.get('a:'+k),x,y,s,s,8);pbT(c,pbCut(PARKS[k].n,PBF.b(9,600),s+6),x+s/2,y+s+13,PBF.b(9,600),PBI,'center')})},{im:K.map(k=>'a:'+k)})}}
  // the days
  const tf=PBF.b(11),TL=16;
  const text=(c,L,x,y)=>{for(const l of L){if(l)pbT(c,l,x,y+11,tf,PBI);y+=l?TL:TL*.6}},fit=(L,h)=>{let y=0,i=0;while(i<L.length){y+=L[i]?TL:TL*.6;if(y>h+2)break;i++}return i},hOf=L=>L.reduce((n,l)=>n+(l?TL:TL*.6),0);
  const take=(Q,w,h,mx=3,mn=1)=>{let b=null;for(let n=mn;n<=Math.min(mx,Q.length);n++){const m=pbMos(Q.slice(0,n).map(p=>pbR.get(p.id)),w,h),c=m.c+(n===1?.12:n*.05);if(!b||c<b.c)b={c,n,q:m.q}}return b};
  for(const d of D){
    const Q=[...d.ph],n=toD(d.date)-t.a+1,day=n>0&&n<=t.b-t.a+1?'Day '+n:'',lab=day||md(toD(d.date)),big=d.S.length||d.pk.length,none=!d.tx&&!d.es.some(e=>e.title),map=big&&!o.nm?{runs:d.runs,air:d.air,pins:[...(d.st?[{...d.st,no:'S',st:1}]:[]),...d.S,...d.pk.map(p=>({...p,no:'★',pk:1}))]}:null,miles=d.runs.reduce((a,r)=>a+runMi(r),0),sub=[F(toD(d.date),d.ti?{weekday:'long',month:'long',day:'numeric'}:{weekday:'long'}),miles>=.5?`${N(miles)} miles`:''].filter(Boolean).join(', ');
    const head=w=>{const s=wide?25:28,f=PBF.t(s),L=pbWrap(d.ti||F(toD(d.date),{month:'long',day:'numeric'}),f,w).slice(0,4);return {h:(day?17:0)+L.length*s*1.16+24,draw:(c,x,y)=>{if(day){pbT(c,day,x,y+11,PBF.b(11.5,700),LC[0]);y+=17}for(const l of L){pbT(c,l,x,y+s*.86,f,PBI);y+=s*1.16}pbT(c,sub,x,y+11,PBF.b(10,500),PBM)}}};
    const mp=(c,b)=>pbMap(c,...b,{...map,rad:st==='c'?2:6}),tape=(c,b)=>{if(st!=='c')return;c.save();c.translate(b[0]+b[2]/2,b[1]);c.rotate(-.04);c.fillStyle='#ffd97dcc';c.fillRect(-24,-7,48,14);c.restore()};let T=[],i=0;
    if(wide){
      const lw=cw*(d.tx.length>500?.47:none&&!map?.3:.38),rx=Mg+lw+gap,rw=cw-lw-gap,hd=head(lw),nt=pbNotes(d,lw);T=pbWrap(d.tx,tf,lw);const nh=Math.min(nt.h,ch-hd.h),top=ch-hd.h-nh-(T.length?10:0);i=fit(T,top);const L=T.slice(0,i),low=map&&Q.length&&hd.h+hOf(L)+nh+24<ch*.56,mh=map&&!low?Q.length?Math.min(ch*.42,rw*.62):ch:0,ph=Q.length?take(Q,rw,ch-mh-(mh?10:0)):null,pp=ph?set(Q.splice(0,ph.n),ph.q,rx,Mg):[];
      add('day',lab,(c,I)=>{hd.draw(c,Mg,Mg);text(c,L,Mg,Mg+hd.h);nt.draw(c,Mg,Mg+Math.min(ch-nh,hd.h+(L.length?hOf(L)+12:4)));pp.forEach(p=>put(c,I,p,p.b));if(pp[0])tape(c,pp[0].b);if(low){const y=hd.h+(L.length?hOf(L)+12:4)+nh+12,z=Math.min(ch-y,lw*.95);mp(c,[Mg,Mg+ch-z,lw,z])}else if(map)mp(c,[rx,Mg+ch-mh,rw,mh])},{d,im:pp.map(p=>p.id),ph:pp});
    }else{
      const th=ch*(d.tx.length>900?.32:d.tx.length>200?.4:.5),ph=Q.length?take(Q,cw,th):null,pp=ph?set(Q.splice(0,ph.n),ph.q,Mg,Mg):[],y0=ph||map?Mg+th+16:Mg,hd=head(cw),y1=y0+hd.h,rh=Mg+ch-y1,side=ph&&map,lw=cw*(d.tx?.58:.34),rw=cw-lw-gap;const nt=pbNotes(d,!d.tx&&side?lw:d.tx?rw:cw),tw=nt.h||side?lw:cw;T=pbWrap(d.tx,tf,tw);i=fit(T,rh);const L=T.slice(0,i),mh=side?Math.min(rw*.95,Math.max(70,rh-(d.tx?nt.h+10:0))):0;
      add('day',lab,(c,I)=>{pp.forEach(p=>put(c,I,p,p.b));if(pp[0])tape(c,pp[0].b);if(!ph&&map)mp(c,[Mg,Mg,cw,th]);hd.draw(c,Mg,y0);text(c,L,Mg,y1);const nx=d.tx||side?Mg+lw+gap:Mg;if(side)mp(c,[nx,y1,rw,mh]);d.tx?nt.draw(c,nx,y1+(mh?mh+8:0)):nt.draw(c,Mg,y1)},{d,im:pp.map(p=>p.id),ph:pp});
    }
    // More to say than fits: it carries on in columns, with photos beside a short ending
    if(i<T.length){const kw=(cw-gap)/2;let R=pbWrap(pbRest(d.tx,T.slice(0,i)),tf,kw);while(R.length){const a=fit(R,ch),A=R.slice(0,a);R=R.slice(a);while(R[0]==='')R.shift();let B=[],pp=[];if(R.length){const b=fit(R,ch);B=R.slice(0,b);R=R.slice(b);while(R[0]==='')R.shift()}else if(Q.length){const m=take(Q,kw,ch,3);pp=set(Q.splice(0,m.n),m.q,Mg+kw+gap,Mg)}add('day',lab+', continued',(c,I)=>{text(c,A,Mg,Mg);text(c,B,Mg+kw+gap,Mg);pp.forEach(p=>put(c,I,p,p.b))},{d,im:pp.map(p=>p.id),ph:pp})}}
    if(Q.length)for(const g of pbSplit(Q,cw,ch,more,W/H)){const pp=g.one?[{...g.L[0],b:[-PBB,-PBB,W+2*PBB,H+2*PBB]}]:set(g.L,g.q,Mg,Mg);add('photos',lab+' photos',(c,I)=>pp.forEach(p=>put(c,I,p,p.b,g.one?0:3)),{d,full:g.one,im:pp.map(p=>p.id),ph:pp})}
  }
  // everything you saw, in columns
  const G=[],got=new Set();{const by={};for(const d of D)for(const p of d.n){const k=KIND[p.c][0];if(!got.has(p.n)){got.add(p.n);(by[k]??=new Map()).set(p.n,d.date)}}for(const [k,m] of Object.entries(by))G.push([k,[...m.keys()]]);const hk=treks().filter(h=>ofTrip(h,id)).reverse();if(hk.length)G.push(['Hikes',hk.map(h=>h.n+(h.mi?`, ${h.mi} ${h.mi===1?'mile':'miles'}`:''))]);const bd=[...new Set(D.map(d=>d.bed?.n).filter(Boolean))];if(bd.length)G.push(['Where we slept',bd])}
  if(G.length){const nc=wide?3:2,kw=(cw-gap*(nc-1))/nc,X=[];for(const [k,L] of G){X.push([k,1,L.length]);for(const n of L)for(const [j,l] of pbWrap(n,PBF.b(10),kw-8).entries())X.push([l,0,j])}let q=0,first=true;const even=X.reduce((a,x)=>a+(x[1]?32:14),0)/nc+34;while(q<X.length){const C=[],top=first?44:0,lim=Math.min(ch,top+Math.max(even,150));for(let k=0;k<nc&&q<X.length;k++){let y=top;while(q<X.length){const [l,hd]=X[q],h=hd?(y>top?32:18):14;if(y+h>lim||hd&&y+h+14>lim)break;y+=h;C.push([l,hd,Mg+k*(kw+gap),Mg+y]);q++}if(!C.length)break}const f0=first;first=false;if(!C.length)break;add('list','Everything we saw',c=>{if(f0)pbT(c,'Everything we saw',Mg,Mg+22,PBF.t(26),PBI);for(const [l,hd,x,y] of C)pbT(c,l,x,y,hd?PBF.b(11,700):PBF.b(10),hd?LC[0]:PBI)})}}
  if(pages.length%2===0)add('blank','Blank page',()=>{},{full:1});
  add('back','Back cover',(c,I)=>pbBack(c,{W,H,st,LC,t,m:I.get('a:'+(parks[0]||'road'))}),{im:['a:'+(parks[0]||'road')]});
  return {W,H,pages,miss,photos:all.length,left:hide.size,more};
}
// What's left of a text after the lines already printed
function pbRest(t,L){let i=0;for(const l of L)for(const ch of l.replace(/\s/g,'')){while(/\s/.test(t[i]))i++;i++}return t.slice(i).replace(/^\s+/,'')}

/* ---------- covers ---------- */
function pbLeather(c,W,H,LC,seed){const [a,d,l]=LC,R=bkR(seed+'p'),x0=-PBB,y0=-PBB,w=W+2*PBB,h=H+2*PBB;c.fillStyle=a;c.fillRect(x0,y0,w,h);const g=c.createRadialGradient(W*.55,H*.45,H*.2,W*.5,H*.5,W*.75);g.addColorStop(0,'#ffffff14');g.addColorStop(1,'#00000040');c.fillStyle=g;c.fillRect(x0,y0,w,h);c.lineCap='round';
  for(let i=0;i<900;i++){const x=x0+R()*w,y=y0+R()*h;c.globalAlpha=.05+R()*.07;c.strokeStyle=R()<.5?'#000':l;c.lineWidth=.5+R()*.7;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+(R()-.5)*9,y+(R()-.5)*9,x+(R()-.5)*14,y+(R()-.5)*14);c.stroke()}
  for(let i=0;i<70;i++){const e=R()<.65,x=e?(R()<.5?R()*22:W-R()*22):R()*W,y=R()*H,n=6+R()*30,q=(R()-.5)*1.2+(e?1.5:0);c.globalAlpha=.12+R()*.25;c.strokeStyle=l;c.lineWidth=.6+R()*1.5;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(q)*n,y+Math.sin(q)*n);c.stroke()}c.globalAlpha=1}
const pbSpine=(c,W,H,col,l,w)=>{c.fillStyle=col;c.fillRect(-PBB,-PBB,w+PBB,H+2*PBB);const g=c.createLinearGradient(w-6,0,w+7,0);g.addColorStop(0,'#0000');g.addColorStop(.5,'#0005');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(w-6,-PBB,13,H+2*PBB)};
function pbCover(c,{W,H,st,LC,t,when,m,r,runs,air,seed}){
  const [a,d,l]=LC,wide=W>=H;
  if(st==='b'){
    const s=W*.085;pbFill(c,m,s,-PBB,W-s+PBB,H+2*PBB);c.strokeStyle='#f7ecd2';c.globalAlpha=.9;c.lineWidth=2;c.strokeRect(s+18,18,W-s-36,H-36);c.globalAlpha=1;pbSpine(c,W,H,a,l,s);c.fillStyle=l;for(const y of [.1,.14,.86,.9])c.fillRect(-PBB,H*y,s+PBB,2);
    const f=PBF.t(W*.043),lw=W*.5,L=pbWrap(t.name,f,lw-44).slice(0,4),lh=W*.05,h=L.length*lh+62,x=s+42,y=H-42-h;c.save();c.shadowColor='#0006';c.shadowBlur=12;c.shadowOffsetY=3;c.fillStyle='#f7ecd2';c.fillRect(x,y,lw,h);c.restore();c.strokeStyle='#8a4433';c.lineWidth=1;c.strokeRect(x+7,y+7,lw-14,h-14);pbT(c,'TRIP LOG',x+22,y+28,PBF.b(9.5,700),'#8a4433');let q=y+28+lh*.95;for(const z of L){pbT(c,z,x+22,q,f,'#3d2a1e');q+=lh}pbT(c,when,x+22,q-lh*.95+22,PBF.b(11,500),'#6b4a35');return}
  const framed=(cx,cy,mw,mh,rot,b,tp)=>{const q=Math.max(.72,Math.min(1.6,r)),w=Math.min(mw,mh*q),h=w/q;c.save();c.translate(cx,cy);c.rotate(rot);c.save();c.shadowColor='#0007';c.shadowBlur=14;c.shadowOffsetY=4;c.fillStyle='#fffaf0';c.fillRect(-w/2-b,-h/2-b,w+2*b,h+2*b);c.restore();pbFill(c,m,-w/2,-h/2,w,h);if(tp)for(const s of [-1,1]){c.save();c.translate(s*w*.36,-h/2-b);c.rotate(s*.12);c.fillStyle='#ffd97dd0';c.fillRect(-28,-9,56,18);c.restore()}c.restore()};
  if(st==='a'){
    pbLeather(c,W,H,LC,seed);const s=W*.075;pbSpine(c,W,H,d,l,s);c.strokeStyle=l;c.lineWidth=1.6;c.setLineDash([7,5]);c.strokeRect(s+14,14,W-s-28,H-28);c.setLineDash([]);
    const f=PBF.t(W*.05),L=pbBal(t.name,f,W*.74).slice(0,3),lh=W*.057,th=L.length*lh+30,mh=H-th-94,cx=(W+s)/2;framed(cx,40+mh/2,W*.7,mh-18,-.014,9);let y=40+mh+lh*.85;for(const z of L){c.save();c.shadowColor='#0008';c.shadowOffsetY=1;c.shadowBlur=1;pbT(c,z,cx,y,f,'#f3dcae','center');c.restore();y+=lh}pbT(c,when,cx,y-lh*.86+24,PBF.b(12.5,500),'#f3dcae','center');return}
  c.fillStyle='#f8eed6';c.fillRect(-PBB,-PBB,W+2*PBB,H+2*PBB);c.strokeStyle='#d9c391';c.lineWidth=.7;c.globalAlpha=.6;for(let y=54;y<H;y+=24){c.beginPath();c.moveTo(-PBB,y);c.lineTo(W+PBB,y);c.stroke()}c.globalAlpha=1;const g=c.createLinearGradient(-PBB,0,W*.12,0);g.addColorStop(0,'#a8895566');g.addColorStop(1,'#a8895500');c.fillStyle=g;c.fillRect(-PBB,-PBB,W*.12+PBB,H+2*PBB);c.fillStyle=a;c.fillRect(-PBB,-PBB,W*.022+PBB,H+2*PBB);
  const f=PBF.t(W*(wide?.047:.06)),tw=wide?W*.36:W*.8,L=pbBal(t.name,f,tw).slice(0,5),lh=W*(wide?.055:.068),x=W*.08;let y=wide?H*.2:H*.62;framed(wide?W*.71:W*.52,wide?H*.46:H*.31,wide?W*.42:W*.72,wide?H*.66:H*.44,.02,10,1);
  for(const z of L){pbT(c,z,x,y,f,'#8a4433');y+=lh}pbT(c,when,x,y-lh*.3+8,PBF.b(12.5,500),'#4c4335');
  // the real route, inked underneath
  const A=[...runs.flatMap(q=>runLine(q)),...air.flat()].map(mproj);if(A.length>1){const X=A.map(p=>p[0]),Y=A.map(p=>p[1]),bx=x,by=y+26,bw=wide?W*.33:W*.62,bh=H-by-44;if(bh>50){const x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y),k=Math.min(bw/Math.max(1,x1-x0),bh/Math.max(1,y1-y0));c.save();c.lineJoin=c.lineCap='round';c.strokeStyle='#b9472f';c.lineWidth=2.4;const go=(q,da)=>{c.setLineDash(da);c.beginPath();q.map(mproj).forEach((p,i)=>{const u=bx+(p[0]-x0)*k,v=by+(p[1]-y0)*k;i?c.lineTo(u,v):c.moveTo(u,v)});c.stroke()};runs.forEach(q=>go(runLine(q),[]));air.forEach(q=>go(q,[2,6]));c.restore()}}
}
function pbBack(c,{W,H,st,LC,t,m}){if(st==='c'){c.fillStyle=LC[0];c.fillRect(-PBB,-PBB,W+2*PBB,H+2*PBB)}pbLeather(c,W,H,LC,t.id+'b');const s=W*.13;c.save();c.translate(W/2,H/2);pbFill(c,m,-s/2,-s/2,s,s,s/2);c.strokeStyle='#f3dcae';c.lineWidth=2.5;c.beginPath();c.arc(0,0,s/2+4,0,7);c.stroke();c.restore();pbT(c,String(new Date(t.a*DAY).getUTCFullYear()),W/2,H/2+s/2+34,PBF.t(18),'#f3dcae','center')}

/* ---------- on screen ---------- */
const PB={k:'',B:null,run:0,q:[],on:false,busy:false};
const pbSig=()=>{const f=e=>ofTrip(e,tv)?[e.id,e.at,e.photos?.length]:0;return JSON.stringify([tv,pbOf(tv),bookOf(tv),bookCol(tv),tripOf(tv)?.name,tripOf(tv)?.a,tripOf(tv)?.b,tripOf(tv)?.note,tripOf(tv)?.parks,...['log','pics','hikes'].map(c=>Object.values(HUB[c]).map(f).filter(Boolean)),live])};
const pbSay=t=>{const s=$('pb-say');if(s)s.textContent=t};
function tbookView(again){
  const el=$('v-tbook'),t=tripOf(tv);if(!t){el.innerHTML='<p>Choose a trip in your <a href="#trips">Trip Log</a>.</p>';PB.k='';return}const k=pbSig();if(k===PB.k&&el.firstChild&&!again)return;PB.k=k;const o=pbOf(tv);
  if(!$('pb-p')||PB.id!==tv){PB.id=tv;el.innerHTML='<div class="phead"><div><p class="m"><button class="lk" data-trip="'+E(tv)+'">Back to the trip</button></p><h2 id="pb-t"></h2></div><p class="row"><button class="b go" id="pb-go" disabled>Save as a PDF</button></p></div><div id="pb-o"></div><p class="m" id="pb-say" role="status"></p><div id="pb-p"></div>'}
  $('pb-t').textContent='The book for '+t.name;const sel=(i,l,v,O)=>`<label>${l}<select id="${i}">${O.map(([a,b])=>`<option value="${a}"${String(a)===String(v)?' selected':''}>${b}</option>`).join('')}</select></label>`;
  $('pb-o').innerHTML=`${sel('pb-s','Size',o.s||'l',Object.entries(PBS).map(([k,v])=>[k,v[0]]))}${sel('pb-w','Paper color',o.w?1:0,[[0,'Cream'],[1,'White']])}${sel('pb-m','Photos on a page',o.m??(PB.B?.more||0),[[0,'A few, larger'],[1,'More, smaller']])}<label class="ck"><input type="checkbox" id="pb-nm"${o.nm?'':' checked'}><span>Maps</span></label><label class="ck"><input type="checkbox" id="pb-b"${o.b?' checked':''}><span>Extra edge for a print shop to trim</span></label><button class="b" data-book="${E(tv)}">Change the cover style</button>`;
  pbBuild(!!again);
}
async function pbBuild(quiet){
  const run=++PB.run,id=tv,ok=()=>run===PB.run&&view==='tbook'&&tv===id;if(!quiet)pbSay('Laying out your pages');
  await Promise.all([PBF.t(20),PBF.b(12,400),PBF.b(12,500),PBF.b(12,600),PBF.b(12,700),PBF.b(12,800)].map(f=>document.fonts?.load(f).catch(()=>{})));
  const D=pbDays(id),L=D.flatMap(d=>d.ph.map(p=>p.id));await pbSizes(L,(a,b)=>ok()&&pbSay(`Getting your photos, ${a} of ${b}`));if(!ok())return;
  if(!quiet)wantRoads(D.flatMap(d=>d.runs));const B=PB.B=pbPages(id),el=$('pb-p');$('pb-m').value=B.more?1:0;$('pb-go').disabled=PB.busy;
  pbSay(`${pl(B.pages.length,'page')}, ${pl(B.photos,'photo')}. Press a photo to put it on the cover, lead the day with it, or leave it out.${B.miss?` ${pl(B.miss,'photo')} ${B.miss===1?"isn't":"aren't"} on this device yet.`:''}`);
  if(B.left){const b=document.createElement('button');b.className='lk';b.dataset.pball='1';b.textContent=`Bring back ${pl(B.left,'photo')} you left out`;$('pb-say').append(' ',b)}
  el.style.setProperty('--pr',B.W/B.H);el.classList.toggle('tall',B.W<B.H);el.innerHTML=B.pages.map((p,i)=>`<figure class="pbf${i===0?' c0':i%2?' lf':' rt'}"><canvas data-pbc="${i}" width="0" height="0" role="img" aria-label="${E(p.l)}"></canvas><figcaption><span>${E(p.l)}</span>${p.ph.length?`<button class="lk" data-pbh="${i}">${p.ph.length===1?'Photo':'Photos'}</button>`:''}${p.k==='day'&&p.d?.es.length&&!/continued/.test(p.l)?`<button class="lk" data-entry="${E(p.d.es[0].id)}">Edit day</button>`:''}</figcaption></figure>`).join('');
  PB.io?.disconnect();PB.q=[];PB.io=new IntersectionObserver(a=>{for(const x of a){const c=x.target;c._in=x.isIntersecting;if(x.isIntersecting){if(!c._ok&&!PB.q.includes(c))PB.q.push(c)}else if(c._ok){c.width=c.height=0;c._ok=false}}pbNext()},{rootMargin:'500px'});el.querySelectorAll('canvas').forEach(c=>PB.io.observe(c));
}
async function pbNext(){if(PB.on)return;PB.on=true;let c;while(c=PB.q.shift()){if(!c.isConnected||!c._in||view!=='tbook')continue;const w=c.clientWidth*Math.min(2,devicePixelRatio||1);if(w){try{await pbDraw(c,PB.B,+c.dataset.pbc,w/PB.B.W,0)}catch{}c._ok=true}}PB.on=false}
async function pbDraw(c,B,i,k,bleed,low){
  const p=B.pages[i],I=new Map();for(const x of new Set(p.im)){const b=p.ph.find(q=>q.id===x)?.b,wide=b?Math.max(b[2],b[3])*k:900,m=await pbPic(x,wide>620);I.set(x,m);if(m&&low&&b&&!x.startsWith('a:')&&b[2]*k/m.naturalWidth>2.2&&b[3]*k/m.naturalHeight>2.2)low.add(x)}
  c.width=Math.round((B.W+2*bleed)*k);c.height=Math.round((B.H+2*bleed)*k);const g=c.getContext('2d');g.setTransform(k,0,0,k,bleed*k,bleed*k);p.draw(g,I);for(const m of I.values())if(m)m.src='';
}
const pbAgain=()=>{clearTimeout(PB.t);PB.t=setTimeout(()=>{if(view==='tbook'&&!PB.busy)PB.on||PB.q.length?pbAgain():document.querySelectorAll('#pb-p canvas').forEach(c=>{if(c._in){c._ok=false;PB.q.push(c)}}),pbNext()},1200)};

/* ---------- the PDF ---------- */
// One picture per page at 300 dots an inch, so it looks the same on every printer
async function pbPdf(){
  if(PB.busy||!PB.B)return;PB.busy=true;const B=PB.B,t=tripOf(tv),b=pbOf(tv).b?PBB:0,k=300/72,n=B.pages.length,go=$('pb-go'),old=$('pb-say').textContent,low=new Set(),parts=[],at=[];let len=0;
  const push=x=>{parts.push(x);len+=x.size??x.length},obj=(i,s)=>{at[i]=len;push(`${i} 0 obj\n${s}\nendobj\n`)},w=+(B.W+2*b).toFixed(2),h=+(B.H+2*b).toFixed(2);go.disabled=true;
  try{
    push('%PDF-1.4\n');obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,`<</Type/Pages/Count ${n}/Kids[${B.pages.map((_,i)=>`${4+i*3} 0 R`).join(' ')}]>>`);obj(3,`<</Title<FEFF${[...Array(t.name.length)].map((_,i)=>t.name.charCodeAt(i).toString(16).padStart(4,'0')).join('')}>/Producer(Trip Hub)>>`);const c=document.createElement('canvas');
    for(let i=0;i<n;i++){
      if(view!=='tbook')throw Error('left');pbSay(`Making page ${i+1} of ${n}. Keep this page open.`);await pbDraw(c,B,i,k,b,low);const j=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.9));if(!j)throw Error('image');const q=4+i*3,s=`q ${w} 0 0 ${h} 0 0 cm /I Do Q`;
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
  if(D.tbook){tv=D.tbook;gset('parks27trip',tv);go('tbook');return true}
  if(D.pbh!==undefined){pbAsk(+D.pbh,PB.B.pages[+D.pbh].ph);return true}
  if(D.pball){pbSave({h:[]});return true}
  if(D.pbu){const [a,id,d]=D.pbu.split(':'),o=pbOf(tv);$('pbd').close();if(a==='c')pbSave({c:id});else if(a==='f')pbSave({f:{...o.f,[d]:id}});else pbSave({h:[...(o.h||[]),id],...(o.c===id?{c:''}:{})});toast(a==='c'?'That photo is on the cover.':a==='f'?'That photo leads the day.':'Left out of the book. It stays in your photos.');return true}
  return false;
}
function pbInit(){
  $('v-tbook').addEventListener('click',e=>{if(e.target.id==='pb-go')pbPdf();const c=e.target.closest('canvas');if(!c||!PB.B)return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*PB.B.W,y=(e.clientY-r.top)/r.height*PB.B.H,i=+c.dataset.pbc,p=PB.B.pages[i]?.ph.find(p=>x>=p.b[0]&&x<=p.b[0]+p.b[2]&&y>=p.b[1]&&y<=p.b[1]+p.b[3]);if(p)pbAsk(i,[p])});
  $('v-tbook').addEventListener('change',e=>{const v=e.target;if(v.id==='pb-s')pbSave({s:v.value});else if(v.id==='pb-w')pbSave({w:+v.value});else if(v.id==='pb-m')pbSave({m:+v.value});else if(v.id==='pb-nm')pbSave({nm:v.checked?0:1});else if(v.id==='pb-b')pbSave({b:v.checked?1:0})});
  $('pbd-x').onclick=()=>$('pbd').close();
}
