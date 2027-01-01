// Each trip's cover in the Trip Log: a weathered book in one of three styles, with its parks on the front.
let bkN=0;
const bkR=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909);return((h^=h>>>16)>>>0)/4294967296}};
const bkArt=(K,x,y,w,h)=>{const n=K.length||1;return (K.length?K.slice(0,4):['road']).map((k,i,A)=>`<svg x="${x+w*i/A.length}" y="${y}" width="${w/A.length+.4}" height="${h}" viewBox=".6 .6 118.8 118.8" preserveAspectRatio="xMidYMid slice">${SCENE(k)}</svg>`).join('')};
// a rectangle whose edges have been knocked about a little
const bkEdge=(R,x,y,w,h,r,j)=>{const P=[],q=()=>(R()-.5)*j,seg=(x0,y0,x1,y1,n)=>{for(let i=0;i<=n;i++)P.push([x0+(x1-x0)*i/n+q(),y0+(y1-y0)*i/n+q()])};seg(x+r,y,x+w-r,y,9);P.push([x+w-r*.3,y+r*.3]);seg(x+w,y+r,x+w,y+h-r,11);P.push([x+w-r*.3,y+h-r*.3]);seg(x+w-r,y+h,x+r,y+h,9);P.push([x+r*.3,y+h-r*.3]);seg(x,y+h-r,x,y+r,11);P.push([x+r*.3,y+r*.3]);return 'M'+P.map(p=>p.map(v=>v.toFixed(1)).join()).join('L')+'Z'};
const LEA=[['#8d5a36','#6f4426','#c79461'],['#5f6340','#474b2e','#9da06f'],['#7b3f2f','#5e2d21','#bf7d62'],['#6a4c38','#4f3727','#ab8564'],['#3f5a58','#2d4341','#84a19c']];
const scuffs=(R,x,y,w,h,c,n)=>{let s='';for(let i=0;i<n;i++){const e=R()<.6,px=e?(R()<.5?x+2+R()*6:x+w-2-R()*8):x+R()*w,py=y+4+R()*(h-8),L=3+R()*10,a=(R()-.5)*1.2+(e?1.5:0);s+=`<path d="M${px.toFixed(1)} ${py.toFixed(1)}l${(Math.cos(a)*L).toFixed(1)} ${(Math.sin(a)*L).toFixed(1)}" stroke="${c}" stroke-width="${(.6+R()*1.3).toFixed(1)}" stroke-linecap="round" opacity="${(.3+R()*.4).toFixed(2)}"/>`}return s};
const rub=(x,y,w,h,c)=>[[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]].map(([a,b,i,j],n)=>`<path d="M${a+1.5*i} ${b+3*j}Q${a+2*i} ${b+1*j} ${a+(9+n*2)*i} ${b+1*j}Q${a+7*i} ${b+4*j} ${a+5*i} ${b+(7+n)*j}Q${a+3*i} ${b+11*j} ${a+1*i} ${b+13*j}Z" fill="${c}" opacity=".55"/>`).join('');
const pagesEdge=(R,x,y,w,h)=>{let s=`<path d="${bkEdge(R,x,y,w,h,2,1.4)}" fill="#efe0bd"/>`;for(let i=1;i<4;i++)s+=`<path d="M${x+w-i*1.7} ${y+3}V${y+h-i*1.6}H${x+6}" fill="none" stroke="#cdb78a" stroke-width=".7"/>`;return s};
// A. a leather journal with a print pasted on the front
function bookA(t,i){const R=bkR(t.id+'a'),[c,d,l]=LEA[i],id='tb'+ ++bkN,y=t.y;return `<svg class="tbk" aria-hidden="true" viewBox="0 0 156 192"><defs><clipPath id="${id}"><path d="${bkEdge(R,42,31,82,84,2,.9)}"/></clipPath></defs>
<path d="M94 176V199L98.5 194.5L103 199V176z" fill="#b9472f"/>${pagesEdge(R,16,9,134,175)}<path d="${bkEdge(R,8,5,136,176,6,1.5)}" fill="${c}"/><path d="M9 11Q9 5 15 5H27V181H15Q9 181 9 175Z" fill="${d}"/><path d="M27 5.500V180.500" stroke="#0003" stroke-width="1.6"/><path d="M32 12V174" stroke="${l}" stroke-width="1.5" stroke-dasharray="5 3.500"/>
<path d="M31 128Q70 121 143 131M100 5Q104 16 122 20T143 38" stroke="${d}" stroke-width="1.1" fill="none" opacity=".7"/>${rub(8,5,136,176,l)}${scuffs(R,8,5,134,176,l,20)}
<g transform="rotate(${(R()*4-2).toFixed(1)} 83 73)"><path d="${bkEdge(R,37,26,92,94,1,1.8)}" fill="#0002" transform="translate(1.500 2)"/><path d="${bkEdge(R,37,26,92,94,1,1.8)}" fill="#f7ecd2"/><g clip-path="url(#${id})">${bkArt(t.k,42,31,82,84)}<rect x="42" y="31" width="82" height="84" fill="#c98f4a" opacity=".13"/></g></g>
<text x="83" y="153" text-anchor="middle" font-family="Young Serif,Georgia,serif" font-size="22" fill="#f3dcae">${y}</text><path d="M58 160H108" stroke="${l}" stroke-width="1.3"/><path d="M83 160m-5 0l5-3.500l5 3.500l-5 3.500z" fill="${l}"/>
<path d="M130 4.500V181.500H136V4.500Z" fill="#2b2119"/><path d="M131.500 5V181" stroke="#fff3" stroke-width="1"/></svg>`}
// B. a cloth-bound field book, the scene printed across the whole cover
function bookB(t,i){const R=bkR(t.id+'b'),[c,d,l]=LEA[i],id='tb'+ ++bkN;return `<svg class="tbk" aria-hidden="true" viewBox="0 0 156 192"><defs><clipPath id="${id}"><path d="M28 5H138L143.500 9L143 100L144 151L121 181L28 181Z"/></clipPath></defs>
${pagesEdge(R,16,9,134,175)}<g clip-path="url(#${id})">${bkArt(t.k,27,4,118,178)}<rect x="27" y="4" width="118" height="178" fill="#c48a45" opacity=".17"/><path d="M27 4H145V182H27Z" fill="none" stroke="#f7ecd2" stroke-width="9" opacity=".95"/></g>
<path d="M144 151L121 181L124 160Q125 154 131 153.500Z" fill="#e2cda0"/><path d="M144 151L121 181" stroke="#a98f60" stroke-width=".8"/>
<path d="M8 11Q8 5 14 5H31V181H14Q8 181 8 175Z" fill="${c}"/><path d="M31 5V181" stroke="#0004" stroke-width="1.4"/>${[24,34,152,162].map(y=>`<path d="M8 ${y}H31" stroke="${l}" stroke-width="1.6"/>`).join('')}${scuffs(R,8,5,24,176,l,12)}<path d="M28 5L45 5L28 23Z" fill="${c}"/>
<path d="M52 5Q55 30 49 60T54 118" stroke="#fff8e6" stroke-width="1" opacity=".55" fill="none"/><path d="M143 62Q118 66 104 60" stroke="#fff8e6" stroke-width="1.200" opacity=".6" fill="none"/>${scuffs(R,33,5,110,150,'#fff6dd',15)}
<g transform="rotate(${(R()*2-1).toFixed(1)} 88 146)"><path d="${bkEdge(R,43,128,74,36,2,1.2)}" fill="#f7ecd2"/><path d="M46.500 131.500H113.500V160.500H46.500Z" fill="none" stroke="#8a4433" stroke-width="1"/><text x="80" y="144" text-anchor="middle" font-family="Jost,Futura,sans-serif" font-weight="700" font-size="8.500" letter-spacing="1.500" fill="#8a4433">TRIP LOG</text><text x="80" y="157" text-anchor="middle" font-family="Young Serif,Georgia,serif" font-size="13" fill="#3d2a1e">${t.y}</text></g></svg>`}
// C. the log lying open, a print taped in and notes beside it
function bookC(t,i){const R=bkR(t.id+'c'),[c,d,l]=LEA[i],id='tb'+ ++bkN,L=[];for(let k=0;k<5;k++){let x=112,y=66+k*10,s=`M${x} ${y}`,end=172-(k===4?26:R()*12);while(x<end){const w=3+R()*4;s+=`q${w/2} ${-3-R()*2} ${w} 0`;x+=w;if(R()<.22){x+=3;s+=`m3 0`}}L.push(s)}
return `<svg class="tbk wide" aria-hidden="true" viewBox="0 0 196 156"><defs><clipPath id="${id}"><path d="${bkEdge(R,20,27,64,82,1,.8)}"/></clipPath></defs>
<path d="${bkEdge(R,4,10,188,136,6,1.8)}" fill="${c}"/>${rub(4,10,188,136,l)}${scuffs(R,4,10,186,136,l,10)}
<path d="M98 19Q56 9 10 16V137Q56 131 98 141Q140 131 186 137V16Q140 9 98 19Z" fill="#d9c391"/><path d="M98 16Q56 6 12 13V133Q56 127 98 137Z" fill="#f8eed6"/><path d="M98 16Q140 6 184 13V133Q140 127 98 137Z" fill="#f4e7c8"/><path d="M98 16Q90 13 82 12V131Q91 133 98 137Z" fill="#c9ad74" opacity=".35"/><path d="M98 16V137" stroke="#a88a55" stroke-width="1.200"/>
<circle cx="160" cy="112" r="13" fill="none" stroke="#b98a4e" stroke-width="2.200" opacity=".4" stroke-dasharray="60 9"/><path d="M184 118L171 132L184 133Z" fill="#d9c391"/>
<g transform="rotate(-3 52 68)"><path d="${bkEdge(R,16,23,72,90,1,1)}" fill="#0002" transform="translate(1 1.500)"/><path d="${bkEdge(R,16,23,72,90,1,1)}" fill="#fffaf0"/><g clip-path="url(#${id})">${bkArt(t.k,20,27,64,82)}<rect x="20" y="27" width="64" height="82" fill="#c98f4a" opacity=".1"/></g><path d="M40 17l24-1l1 9l-25 1z" fill="#ffd97d" opacity=".85"/></g>
<text x="142" y="46" text-anchor="middle" font-family="Young Serif,Georgia,serif" font-size="21" fill="#8a4433">${t.y}</text><path d="${L.join('')}" fill="none" stroke="#4c4335" stroke-width="1.300" stroke-linecap="round" opacity=".75"/><path d="M112 124Q126 113 138 121T158 117" fill="none" stroke="#b9472f" stroke-width="1.800" stroke-dasharray="4 3"/><circle cx="112" cy="124" r="2.600" fill="#355a40"/><path d="M155 114l6 6m0-6l-6 6" stroke="#b9472f" stroke-width="2"/></svg>`}

// D. a travel poster, with the park's drawing and the year set big
function bookD(t,i){const R=bkR(t.id+'d'),[c,d,l]=LEA[i],id='tb'+ ++bkN;let rays='';for(let k=0;k<14;k++){const a=k*Math.PI/7,b=a+.22;rays+=`<path d="M78 46L${(78+Math.cos(a)*200).toFixed(1)} ${(46+Math.sin(a)*200).toFixed(1)}L${(78+Math.cos(b)*200).toFixed(1)} ${(46+Math.sin(b)*200).toFixed(1)}Z"/>`}return `<svg class="tbk" aria-hidden="true" viewBox="0 0 156 192"><defs><clipPath id="${id}"><path d="M16 14H140V132H16Z"/></clipPath></defs>${pagesEdge(R,16,9,134,175)}<path d="${bkEdge(R,8,5,136,176,3,1.2)}" fill="#f6e9c8"/><g clip-path="url(#${id})">${bkArt(t.k.slice(0,1),16,14,124,118)}<g fill="#fff3c9" opacity=".2">${rays}</g></g><path d="M16 14H136V132H16Z" fill="none" stroke="${c}" stroke-width="2.4"/><text x="76" y="161" text-anchor="middle" font-family="Young Serif,Georgia,serif" font-size="31" fill="${c}">${t.y}</text><path d="M16 168H136V174H16Z" fill="#b9472f"/><path d="M12 5V181" stroke="#0002" stroke-width="1.5"/>${scuffs(R,8,5,136,176,'#c9ad74',10)}</svg>`}

const BKS={a:['Leather journal',bookA],b:['Field book',bookB],c:['Open log',bookC],d:['Travel poster',bookD]},BKC=['Saddle','Olive','Oxblood','Walnut','Slate'],bookOk=v=>/^[a-d][0-4]?$/.test(v||'')?v:'';
// The look saved with the trip. With no color chosen, trips take turns through the five.
const bookOf=id=>bookOk(P[id]&&!P[id].gone?P[id].book:HUB.past[id]?.book)||'a',bookCol=id=>{const v=bookOf(id)[1];if(v!==undefined)return +v;const T=taken(),i=T.indexOf(id);return i<0?0:(T.length-1-i)%5};
const bookKs=id=>[...new Set([...(tripOf(id)?.parks||[]),...story().filter(e=>ofTrip(e,id)).flatMap(e=>e.parks)])];
const tripBook=(id,s=bookOf(id)[0],c=bookCol(id))=>BKS[s][1]({id,k:bookKs(id),y:new Date(tripOf(id).a*DAY).getUTCFullYear()},c);
const bookBtn=id=>`<button class="tbb" data-book="${E(id)}" aria-label="Change this trip's book" title="Change this trip's book">${tripBook(id)}<i class="pcl" aria-hidden="true">${PCL}</i></button>`;
const PCL='<svg viewBox="0 0 24 24"><path d="M4 20l1-4.500L16.500 4a1.800 1.800 0 0 1 2.600 0l.9.9a1.800 1.800 0 0 1 0 2.600L8.500 19z M14.500 6l3.500 3.500"/></svg>';
let bkT='';
function bookSave(v){const id=bkT;if(P[id]&&!P[id].gone){P[id].book=v;P[id].at=Date.now();save(id)}else if(HUB.past[id])hubSet('past',id,{...HUB.past[id],book:v});render();bookDraw();pbRefresh()}
function bookDraw(){
  const id=bkT,t=tripOf(id);if(!t){$('bookd').close();return}const s=bookOf(id)[0],c=bookCol(id);$('book-t').textContent='The book for '+t.name;
  $('book-s').innerHTML=Object.entries(BKS).map(([k,[n]])=>`<button type="button" class="bko${k===s?' on':''}" data-bks="${k}" aria-pressed="${k===s}">${tripBook(id,k,c)}<b>${n}</b></button>`).join('');
  $('book-c').innerHTML=BKC.map((n,i)=>`<button type="button" class="bkc${i===c?' on':''}" data-bkc="${i}" aria-pressed="${i===c}" aria-label="${n}" title="${n}" style="background:${LEA[i][0]}"></button>`).join('');
}
function bookClick(D){if(pbClick(D))return true;
  if(D.book){bkT=D.book;bookDraw();$('bookd').showModal();return true}
  if(D.bks){bookSave(D.bks+bookCol(bkT));document.querySelector(`[data-bks="${D.bks}"]`)?.focus();return true}if(D.bkc){bookSave(bookOf(bkT)[0]+D.bkc);document.querySelector(`[data-bkc="${D.bkc}"]`)?.focus();return true}return false;
}

/* ---------- editing one photo, from the pencil or the viewer ---------- */
let PH=null;
function phEdit(k){
  const [id,i]=k.split(':'),e=picDoc(id),p=e?.photos[+i];if(!p)return;const own=!!HUB.pics[id],w=picWhere(e,p);PH={id,pid:p.id,own,at:null,base:cl(e)};
  $('ph-im').innerHTML=`<img data-img="thumbs/${p.id}" alt="">`;$('ph-c').value=p.cap||'';$('ph-p').value=own?e.place||e.places[0]?.n||'':p.pn||w.spot||'';PH.p0=$('ph-p').value;
  $('ph-ow').hidden=!own;if(own){$('ph-trip').innerHTML=tripOpts(e.trip||'');$('ph-d').value=e.date;$('ph-by').value=e.by||''}
  $('ph-k').innerHTML=parkOpts(e.parks[0]||'','Not in a national park');$('ph-err').textContent='';phSay();hydrate();$('phd').showModal();$('phd').scrollTop=0;
}
const phNow=()=>picDoc(PH?.id),phDay=()=>{const e=phNow();return !e?null:PH.own?dayDocOn($('ph-d').value):e};
// Where it was taken, and the entry it belongs with
function phSay(){
  const e=phNow(),p=e?.photos.find(x=>x.id===PH.pid);if(!p)return;const w=picWhere(PH.own&&PH.at?{...e,lat:PH.at.lat,lon:PH.at.lon,parks:PH.at.park?[PH.at.park]:[],places:[]}:e,!PH.own&&PH.at?{...p,la:PH.at.lat,lo:PH.at.lon}:p),pt=PH.at||w.pt;
  $('ph-w').textContent=w.line||(pt?'On the map':'No spot on the map yet');$('ph-m').textContent=pt?'Change the spot':'Find the spot';$('ph-kw').hidden=!PH.own||!!pt;
  const d=phDay();$('ph-et').textContent=d?`${PH.own?'That day in your Trip Log':'In your Trip Log'}: ${d.title||autoTitle(d)||longDate(toD(d.date))}`:'Nothing is written for that day yet.';$('ph-e').textContent=d?'Open the entry':'Write about that day';
}
function phSave(then){
  const S=PH,e=phNow();if(!e){$('phd').close();return}const cap=$('ph-c').value.trim(),n=$('ph-p').value.trim(),a=S.at,was=cl(e);let v;
  if(S.own){
    const date=$('ph-d').value;if(!okDate(date)){$('ph-err').textContent='Give the photo a date.';return}
    v={...e,date,trip:$('ph-trip').value,by:$('ph-by').value.trim(),photos:e.photos.map(p=>p.id===S.pid?{...p,cap}:p)};
    if(a){delete v.nl;Object.assign(v,{lat:a.lat,lon:a.lon,geo:1,parks:a.park?[a.park]:[],place:n||a.n,places:n===a.n||!n?[{n:a.n,c:a.c,lat:a.lat,lon:a.lon,...gid(a)}]:[]})}
    else{if(n!==S.p0)Object.assign(v,{place:n,places:[],geo:1});if(!$('ph-kw').hidden)v.parks=[$('ph-k').value,...e.parks.slice(1)].filter((k,i,A)=>k&&A.indexOf(k)===i)}
  }else v={...e,photos:e.photos.map(p=>{if(p.id!==S.pid)return p;const q={...p,cap,...(a?{la:a.lat,lo:a.lon}:{})};if(a||n!==S.p0){if(n)q.pn=n;else delete q.pn}return q})};
  const c=S.own?'pics':'log',go=typeof then==='function';PH=null;$('phd').close();if(!same(v,was)){hubSet(c,S.id,rebase(c,S.base,v));if(!go)toast('Photo updated.',()=>hubSet(c,S.id,was))}if(view==='photos')photosView();if(go)then();
}
const PHACT={'book-x':()=>$('bookd').close(),'ph-save':()=>phSave(),'ph-cancel':()=>{PH=null;$('phd').close()},
  'ph-e':()=>{const d=phDay(),date=PH.own?$('ph-d').value:'',trip=PH.own?$('ph-trip').value:'';phSave(()=>{if(d)openEntry(HUB.log[d.id]);else{openEntry(null,{trip});$('l-date').value=date;$('l-date').dispatchEvent(new Event('change',{bubbles:true}))}})},
  'ph-del':()=>{const id=PH.pid,own=PH.own;sure('Delete this photo?',`This removes it for both of you.${own?'':' The entry it\'s in stays.'} ${BINT}`,()=>{PH=null;$('phd').close();const back=picsDrop(new Set([id]));toast('Photo deleted.',back)})},
  'ph-m':()=>{const S=PH,e=phNow(),p=e.photos.find(x=>x.id===S.pid),pt=S.at||picWhere(e,p).pt,n=$('ph-p').value.trim()||'Place',put=o=>{if(PH!==S||o.lat==null)return;const lat=+(+o.lat).toFixed(5),lon=+(+o.lon).toFixed(5);S.at={n:o.n,c:KIND[o.c]?o.c:'poi',lat,lon,park:unitAt(lat,lon)?.park||'',...gid(o)};$('ph-p').value=o.n;$('phd').dataset.typed='1';phSay()},near=pt?{...pt,n}:dayKnown(e.trip,e.date).near||PARKS[e.parks[0]]||PTS.home;
    pickNew(n,pt?{p:{n,c:'poi',lat:pt.lat,lon:pt.lon},title:'Where this photo was taken',near,day:[],put}:{title:'Where this photo was taken',near,day:[],kind:'poi',put})}};
function phInit(){$('ph-d').addEventListener('change',phSay)}
