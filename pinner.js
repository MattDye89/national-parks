// Finds the places named in your notes on the map.
// Each name is asked about with its town, scored on how well the words match, and weighed against where you should have been.
// Then the day is settled as a whole: of all the matches, the ones that make a sensible route win.
const PNA=[[/ mt /g,' mount '],[/ ft /g,' fort '],[/ st /g,' saint '],[/ natl? /g,' national '],[/ n(?:at)?l? ?p(?:ark)? /g,' national park '],[/ rainforest /g,' rain forest '],[/ camp ?(?:ground|site|sites) /g,' campground '],[/ centre /g,' center '],[/ visitors /g,' visitor '],[/ theatre /g,' theater '],[/ view ?point /g,' viewpoint '],[/ look ?out /g,' overlook '],[/ rd /g,' road '],[/ hwy /g,' highway '],[/ caffe /g,' cafe '],[/ brewing (?:company|co) /g,' brewery '],[/ brewing /g,' brewery ']];
const PNG=/^(national|state|park|monument|memorial|historic|historical|site|trail|trailhead|loop|beach|overlook|viewpoint|point|visitor|center|museum|restaurant|cafe|diner|hotel|motel|inn|lodge|resort|campground|rv|koa|area|recreation|scenic|company|co|bar|grill|brewery|bakery|market|store|shop|mount|mountain|lake|river|creek|falls|waterfall|bridge|canyon|island|forest|county|city|town|saint|fort|drive|road|highway|nature|preserve|reserve|wilderness|north|south|east|west|old|new|upper|lower|world|worlds|famous|only|official|usa|inc|llc)$/;
const pnT=s=>{let t=' '+plainTxt(String(s)).replace(/&/g,' and ').replace(/'s\b/g,'s').replace(/[^a-z0-9]+/g,' ').trim()+' ';for(const [a,b] of PNA)t=t.replace(a,b);return t.split(' ').filter(x=>x&&!/^(the|and|of|at|a|an|in|on|to)$/.test(x))};
const pnLev=(a,b)=>{let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=q}return p[b.length]};
// 1 for the same word, a little less for one that looks misspelled
const pnEq=(a,b)=>a===b?1:a[0]===b[0]&&a.length>3&&b.length>3&&(a+'s'===b||b+'s'===a)?.97:a[0]===b[0]&&Math.min(a.length,b.length)>3&&Math.max(a.length,b.length)>4&&!/\d/.test(a+b)&&pnLev(a,b)<=(Math.min(a.length,b.length)>7?2:1)?.85:0;
// 1 when every word of the name is there. Extra words, as in "Mount Rushmore National Memorial", cost little. Missing ones cost a lot.
function pnScore(q,n){
  const Q=pnT(q),M=pnT(n),w=x=>PNG.test(x)?.35:1;if(!Q.length||!M.length)return 0;if(Q.join('')===M.join(''))return 1;const used=new Set();let hit=0,all=0,own=0;
  for(const x of Q){all+=w(x);let i=-1,v=0;M.forEach((y,j)=>{const e=used.has(j)?0:pnEq(x,y);if(e>v){v=e;i=j}});if(i>=0){used.add(i);hit+=w(x)*v;own+=w(M[i])}}
  const tot=M.reduce((a,x)=>a+w(x),0);return hit/all*(1-.3*(1-own/tot));
}
const PNST=Object.fromEntries('Alabama AL,Alaska AK,Arizona AZ,Arkansas AR,California CA,Colorado CO,Connecticut CT,Delaware DE,Florida FL,Georgia GA,Hawaii HI,Idaho ID,Illinois IL,Indiana IN,Iowa IA,Kansas KS,Kentucky KY,Louisiana LA,Maine ME,Maryland MD,Massachusetts MA,Michigan MI,Minnesota MN,Mississippi MS,Missouri MO,Montana MT,Nebraska NE,Nevada NV,New Hampshire NH,New Jersey NJ,New Mexico NM,New York NY,North Carolina NC,North Dakota ND,Ohio OH,Oklahoma OK,Oregon OR,Pennsylvania PA,Rhode Island RI,South Carolina SC,South Dakota SD,Tennessee TN,Texas TX,Utah UT,Vermont VT,Virginia VA,Washington WA,West Virginia WV,Wisconsin WI,Wyoming WY'.split(',').map(x=>{const i=x.lastIndexOf(' ');return [x.slice(0,i).toLowerCase(),x.slice(i+1)]}));
const pnSt=s=>{const t=String(s||'').trim().replace(/[.\d]+/g,'').trim();return /^[A-Z]{2}$/.test(t)?t:PNST[t.toLowerCase()]||''},pnStates=new Set(Object.values(PNST));
// "Lone Pine, California" becomes a town and a state. Park names count as places too.
const pnSplit=h=>{const A=String(h||'').split(/,\s*/).map(x=>x.trim()).filter(Boolean),st=pnSt(A.at(-1));if(st&&A.length>1)A.pop();return {t:st&&A.length===1&&pnSt(A[0])===st?'':A.join(', '),st}};
const pnTown=(n,st,near)=>{const f=flat(n.replace(/, [A-Z]{2}$/,'')),L=CITIES.filter(c=>{const [a,b]=c.n.split(/, (?=[A-Z]{2}$)/);return flat(a)===f&&(!st||b===st)});if(!L.length)return null;return near?L.reduce((a,c)=>crow(c,near)<crow(a,near)?c:a):st||L.length===1?L[0]:null};
const pnHints=new Map();
async function pnHint(h,near){
  const {t,st}=pnSplit(h);if(!t)return null;const k=t+'|'+st;if(pnHints.has(k))return pnHints.get(k);let p=null;const pk1=PARKS_BY.get(flat(t.replace(/ national park.*$/i,'')));
  if(pk1)p={lat:PARKS[pk1].lat,lon:PARKS[pk1].lon,r:45};else{const c=pnTown(t.split(', ')[0],st,near);if(c)p={lat:c.lat,lon:c.lon,r:16};else try{const F=(await named(t+(st?', '+st:''),near,8,6)).map(f=>({...at2(f),s:pnScore(t,f.properties.name||''),st:pnSt(f.properties.state)})).filter(x=>x.s>=.7&&(!st||!x.st||x.st===st)).sort((a,b)=>b.s-a.s);if(F[0])p={lat:F[0].lat,lon:F[0].lon,r:18}}catch{return null}}
  pnHints.set(k,p);return p;
}
const pnFeat=(f,q,i,src)=>{const p=f.properties,ll=at2(f);return {n:str(p.name,80),c:kindOf(p),lat:+ll.lat.toFixed(5),lon:+ll.lon.toFixed(5),s:pnScore(q,p.name),st:pnSt(p.state),i,src,where:[p.city||p.county||'',p.state||''].filter(Boolean).join(', '),...(p.g?{g:p.g,gt:GF.now()}:{})}};
// Everything with that name, from Google when it's on, the open map, and Wikipedia
async function pnLook(x,at){
  const q=x.n,{t,st}=pnSplit(x.near),town=x.c==='town',has=t&&pnT(q).join(' ').includes(pnT(t).join(' ')),full=[q,has?'':t,st].filter(Boolean).join(', '),C=[],top=()=>Math.max(0,...C.map(c=>c.s-(at?Math.min(.5,Math.max(0,crow(c,at)-40)/200):0))),ok=f=>f.properties?.name&&/^(US|CA|MX|VI|AS|PR)$/i.test(f.properties.countrycode||'US');
  if(town){const c=pnTown(q.split(',')[0],st,at);if(c)C.push({n:c.n.replace(/, [A-Z]{2}$/,''),c:'town',lat:c.lat,lon:c.lon,s:1,st:c.n.slice(-2),i:0,src:'own',where:''});if(top()>.95)return C}
  for(const c in AREA)if(!PARKS[c]){const s=pnScore(q,AREA[c].n);if(s>=.8)C.push({n:str(AREA[c].n.replace(/\s+/g,' '),80),c:'hist',...SITE1(c),s:s-.02,st:'',i:0,src:'own',where:''})}
  const G=async v=>{try{C.push(...(await gNamed(v,at)).filter(ok).map((f,i)=>pnFeat(f,q,i,'g')))}catch(e){gfFail(e)}};
  if(gFind()){await G(x.find&&!has?x.find:full);if(top()<.72&&full!==q)await G(q)}
  if(top()<.72){try{C.push(...(await named(q,at,10,10)).filter(ok).map((f,i)=>pnFeat(f,q,i,'o')))}catch{}
    if(top()<.72&&full!==q)try{C.push(...(await named(full,at,10,8)).filter(ok).map((f,i)=>pnFeat(f,q,i,'o')))}catch{}}
  if(top()<.72&&!/^(food|shop|hotel)$/.test(x.c))try{const j=await grab(WP+`&generator=search&gsrlimit=6&gsrsearch=${encodeURIComponent(at?`${q} nearcoord:80km,${at.lat.toFixed(3)},${at.lon.toFixed(3)}`:full)}&prop=coordinates|description&colimit=max`);for(const p of j.query?.pages||[]){const c=p.coordinates?.[0],n=p.title.replace(/ \([^)]*\)$/,'');if(c&&!/^List of/.test(n))C.push({n:str(n,80),c:kindFrom(n,p.description||''),lat:+c.lat.toFixed(5),lon:+c.lon.toFixed(5),s:pnScore(q,n),st:'',i:(p.index||9)-1,src:'w',where:''})}}catch{}
  return C;
}
// What a match costs: words that don't fit, miles from where it should be, the wrong state
function pnCost(c,x){
  const a=x.at,d=a?crow(c,a):0,far=!a?0:a.w?Math.min(.45,Math.max(0,d-60)/500):Math.min(.7,Math.max(0,d-(a.r||14))/90),st=pnSplit(x.near).st;let s=c.s;
  // Google knows other names for a place. Its first answer counts when it's right where you said you were.
  if(c.src==='g'&&c.i===0&&a&&!a.w&&d<(a.r||14)+6)s=Math.max(s,.68);
  return 1-s+far+(st&&c.st&&c.st!==st?.3:0)+(x.c==='town'&&c.c!=='town'?.14:x.c!=='town'&&c.c==='town'?.12:0)+c.i*.008;
}
async function pinDay(L,K,say){
  const X=L.filter(x=>!x.park&&!x.passed0);let n=0;
  // Where each one should be: Gemini's own estimate, the town it named, or else the places around it
  await pool(X,3,async x=>{const h=x.near?await pnHint(x.near,x.gp||K.near):null,g=x.gp;x.at=g&&(!h||crow(g,h)<Math.max(70,h.r*2))?{...g,r:h?14:22}:h;if(x.lat!=null&&x.at&&crow(x,x.at)>Math.max(60,(x.at.r||0)*2)){x.lat=x.lon=null;x.known=false}});
  const around=x=>{const i=L.indexOf(x),p=y=>y.park?PARKS[y.park]:y.lat!=null?y:y.at&&!y.at.w?y.at:null;for(let d=1;d<L.length;d++)for(const y of [L[i-d],L[i+d]])if(y&&p(y))return {lat:p(y).lat,lon:p(y).lon,w:1};return K.near?{lat:K.near.lat,lon:K.near.lon,w:1}:null};
  for(const x of X)x.at??=around(x);
  const todo=X.filter(x=>x.lat==null);await pool(todo,3,async x=>{say?.(++n,todo.length);x.C=[];const C=await pnLook(x,x.at);for(const c of C.map(c=>({...c,v:pnCost(c,x)})).sort((a,b)=>a.v-b.v)){if(c.s<.5&&c.v>.45||c.v>.62||x.C.some(y=>crow(c,y)<(flat(y.n)===flat(c.n)?8:1)))continue;x.C.push(c);if(x.C.length>6)break}});
  // Pick one for each, so the drive from the night before, through the day, comes out shortest
  const R=X.filter(x=>x.lat!=null||x.C?.length),step=(a,b)=>a?Math.min(.5,Math.max(0,crow(a,b)-50)/700):0;let S=[{c:0,p:K.wake||null,b:null}];
  for(const x of R)S=(x.lat!=null?[{lat:x.lat,lon:x.lon,v:0}]:x.C).map(c=>{let b=null;for(const s of S){const v=s.c+c.v+step(s.p,c);if(!b||v<b.c)b={c:v,p:c,b:s}}return b});
  let e=S.reduce((a,s)=>s.c<a.c?s:a);for(const x of [...R].reverse()){if(x.lat==null)x.got=e.p;e=e.b}
  for(const x of X){
    const c=x.got;if(c){Object.assign(x,{lat:c.lat,lon:c.lon,g:c.g,gt:c.gt,where:c.where||(t=>t?'near '+t:'')(nearTown(c.lat,c.lon)),sure:c.v<.42});if(x.c==='poi')x.c=c.c;const A=x.C.filter(y=>y!==c&&y.v<c.v+.1&&y.s>=c.s-.1&&crow(y,c)>3);if(A.length){x.alts=[c,...A].slice(0,4);x.pick=0}if(!x.sure)x.ask=true}
    // No match, but it's known roughly where: better a pin that says so than nothing
    else if(x.lat==null&&x.at&&!x.at.w&&!x.guess){x.lat=+x.at.lat.toFixed(4);x.lon=+x.at.lon.toFixed(4);x.ap=1;x.where=x.near}
    else if(x.lat==null&&(x.guess||x.c==='town'&&!x.w))x.drop=true;
    delete x.C;delete x.got}
  return L;
}
// Stops on a day that never got a pin, looked for again all at once
async function pinMissing(e){
  const K=dayKnown(e.trip,e.date),L=e.places.map(p=>({...p,near:'',known:p.lat!==null,w:p.n}));await pinDay(L,K);return e.places.map((p,i)=>p.lat===null&&L[i].lat!=null&&!L[i].ap&&!L[i].drop?{n:p.n,c:p.c==='poi'?L[i].c:p.c,lat:L[i].lat,lon:L[i].lon,...gid(L[i]),...(p.q?{q:p.q}:{})}:p);
}
