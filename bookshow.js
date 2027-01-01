// Your trip as a book, on screen: opens the slideshow, and shares it with people who don't have an account here.
const SHPX=1080,SHC='23456789abcdefghjkmnpqrstuvwxyz';
// How long each page stays up, in milliseconds. Words get time to be read.
const bkTime=p=>({cover:2600,title:7500,map:8600,glance:6500,toc:6500,park:9000,fav:8000,end:4200,photos:4300+(p.ph?.length||1)*650,list:6500,back:3600,blank:400})[p.k]??Math.min(26000,4200+(p.w||0)*250+(p.ph?.length||0)*500);
const TBK={
  id:'',S:null,run:0,old:false,
  async open(at=0){
    const id=tv,d=$('bkd2');this.shut();this.id=id;const run=++this.run;d.innerHTML='<div class="bs in"><p class="bs-load" role="status" id="bs-ld">Gathering your photos</p><div class="bs-top bs-ui"><b></b><button type="button" class="bs-w" id="bs-x">Close</button></div></div>';if(!d.open)d.showModal();const ok=()=>run===this.run&&d.open;
    await Promise.all([PBF.t(20),PBF.h(20,700),PBF.b(12,400),PBF.b(12,500),PBF.b(12,600),PBF.b(12,700),PBF.b(12,800)].map(f=>document.fonts?.load(f).catch(()=>{})));
    const D=pbDays(id);await pbSizes(D.flatMap(d=>d.ph.map(p=>p.id)),(a,b)=>{const l=$('bs-ld');if(ok()&&l)l.textContent=`Gathering your photos, ${a} of ${b}`});if(!ok())return;wantRoads(D.flatMap(d=>d.runs));
    const B=pbPages(id,true);this.B=B;this.sig=pbSig();this.old=false;
    this.S=new BookShow(d,{W:B.W,H:B.H,title:B.name,at,pages:B.pages.map(p=>({l:p.l,t:bkTime(p),geo:()=>p.geo,pops:()=>p.pops})),close:()=>d.close(),get:async(i,w)=>{const c=document.createElement('canvas');await pbDraw(c,B,i,w/B.W,0,null,true);return c},
      buttons:`${HOSTED?'':'<button type="button" class="bs-w" id="bs-sh">Share</button>'}<button type="button" class="bs-w" id="bs-pr">Print it</button>`});
    this.S.photo=k=>pbPic(k,true);this.S.hold=()=>$('pbx').open||$('shd').open||$('pbd').open||$('bookd').open;await this.S.open(!at);
  },
  shut(){this.S?.end();this.S=null},
  stale(){this.old=!!this.S},
  // Coming back from the print window with a new cover or fewer photos shows them
  back(){if(this.old&&$('bkd2').open&&this.sig!==pbSig())this.open(Math.min(this.S?.p||0,1))}
};

/* ---------- sharing ---------- */
// The pages go up as pictures, under a name nobody could guess. Nothing else from your log goes with them.
const shNew=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(b=>SHC[b%31]).join(''),shUrl=id=>new URL('view.html?b='+id,location.href.split(/[?#]/)[0]).href,shRest=k=>`https://firestore.googleapis.com/v1/projects/${encodeURIComponent(FIREBASE_CONFIG.projectId)}/databases/(default)/documents/shared/${k}?key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}`;
const shOf=()=>{const m=(pbOf(tv).sh||'').split(':');return m.length===3?{id:m[0],n:+m[1],at:+m[2]}:null},SHR='match /shared/{page} {\n  allow get: if true;\n}';
let shRun=0,shSay='';
function shDraw(mode){
  const b=$('sh-b'),s=shOf();if(!live){b.innerHTML=`<p>${CLOUD?'Sign in first. The book is shared from your own Firebase, so the site needs to know it\'s you.':'Sharing needs the Firebase setup in the README.'}</p>`;return}
  if(mode==='busy'){b.innerHTML=`<p id="sh-s" role="status">${E(shSay)}</p><div class="prog"><i id="sh-i"></i></div>`;return}
  if(mode==='rule'){b.innerHTML=`<p>One setup step, just this once. Your database is locked to the two of you, so it needs a rule that lets people with a link see a shared book, and nothing else.</p><ol><li><a href="https://console.firebase.google.com/project/${encodeURIComponent(FIREBASE_CONFIG.projectId)}/firestore/rules" target="_blank" rel="noopener">Open your Firestore rules</a>.</li><li>Paste these lines just above <b>match /{document=**}</b>, then press <b>Publish</b>.<pre class="shr">${E(SHR)}</pre><button class="b sm" type="button" data-sh="copyrule">Copy the lines</button></li><li>Wait a minute, then come back and try again.</li></ol><p class="row"><button class="b go" type="button" data-sh="make">Try again</button></p>`;return}
  if(!s){b.innerHTML=`<p>Makes a link that opens this book in any browser: phone, iPad, computer or TV. People don't need an account.</p><p class="m">Anyone with the link can see the pages, including photos of people and the places you stayed. Your log, plans and documents stay private. You can turn the link off at any time.</p>${shSay?`<p class="w2">${E(shSay)}</p>`:''}<p class="row"><button class="b go" type="button" data-sh="make">Make a link</button></p>`;return}
  const u=shUrl(s.id);b.innerHTML=`<label>Link to your book<input id="sh-u" readonly value="${E(u)}"></label><p class="row">${navigator.share&&TOUCH.matches?'<button class="b go" type="button" data-sh="send">Send it</button><button class="b" type="button" data-sh="copy">Copy link</button>':'<button class="b go" type="button" data-sh="copy">Copy link</button>'}<a class="b" href="${E(u)}" target="_blank" rel="noopener">See what they see</a></p><p class="m">Made ${ago(s.at)}. It keeps the pages as they were then. On a TV, open the link in its browser, or mirror your phone, and use the arrow keys or remote.</p>${shSay?`<p class="w2">${E(shSay)}</p>`:''}<p class="row"><button class="b sm" type="button" data-sh="make">Update it with recent changes</button><button class="b sm del" type="button" data-sh="off">Turn the link off</button></p>`;
}
const shPut=(k,v)=>Promise.race([db.put('shared/'+k,v),new Promise((_,no)=>setTimeout(()=>no(Error('slow')),60000))]);
const shDel=async(id,a,b)=>{const L=[];for(let i=a;i<b;i++)L.push(id+'_'+i);await pool(L,6,k=>Promise.resolve(db.update('shared/'+k,()=>null)).catch(()=>{}))};
async function shMake(){
  if(!live||!db?.put)return;if(!navigator.onLine){shSay='You need a signal to share.';shDraw();return}const id0=tv,run=++shRun,ok=()=>run===shRun&&$('shd').open&&tv===id0,was=shOf(),id=was?.id||shNew();shSay='Checking your setup';shDraw('busy');
  const say=(t,f)=>{shSay=t;const s=$('sh-s');if(s){s.textContent=t;$('sh-i').style.width=f*100+'%'}};
  try{
    // A one-line test page first, so nothing else goes up until people could actually see it
    await shPut(id+'_t',{ok:1});const r=await fetch(shRest(id+'_t'),{cache:'no-store'});Promise.resolve(db.update('shared/'+id+'_t',()=>null)).catch(()=>{});if(!ok())return;if(r.status===403||r.status===401){shSay='';shDraw('rule');return}if(!r.ok)throw Error('rest '+r.status);
    const B=TBK.id===id0&&TBK.B&&TBK.sig===pbSig()?TBK.B:(await pbSizes(pbDays(id0).flatMap(d=>d.ph.map(p=>p.id)),()=>{}),pbPages(id0,true)),n=B.pages.length,c=document.createElement('canvas'),M=[],r1=a=>Math.round(a*10)/10;
    for(let i=0;i<n;i++){if(!ok())return;say(`Sending page ${i+1} of ${n}. Keep this open.`,i/n);await pbDraw(c,B,i,SHPX/B.W,0,null,true);// The loose pieces go up beside the page, so they can still land one by one. If that's too much for one record, they're drawn onto the page.
      let rec=null;for(const q of [.84,.7,.55]){const d=c.toDataURL('image/jpeg',q).split(',')[1],p=JSON.stringify((B.pages[i].pops||[]).map(o=>({b:o.b.map(r1),r:+o.r.toFixed(3),k:(o.ink?1:0)+(o.near?2:0)+(o.thud?4:0),ph:o.ph?1:0,d:o.el.toDataURL(o.ink?'image/png':'image/jpeg',q)})));if(d.length+p.length<9.4e5){rec={d,p};break}}
      if(!rec){await pbDraw(c,B,i,SHPX/B.W,0,null,false);for(const q of [.8,.66,.5]){rec={d:c.toDataURL('image/jpeg',q).split(',')[1]};if(rec.d.length<9e5)break}}await shPut(id+'_'+i,rec);
      const p=B.pages[i],g=p.geo&&{b:p.geo.b.map(r1),pins:p.geo.pins.map(a=>a.map(r1)),paths:p.geo.paths.map(q=>{const s=Math.max(1,Math.ceil(q.p.length/220));return {k:q.k,p:q.p.filter((_,j)=>j%s===0||j===q.p.length-1).map(a=>a.map(r1))}})};M.push({l:p.l,t:bkTime(p),...(g?{g}:{})})}
    c.width=c.height=0;let j=JSON.stringify(M);if(j.length>8e5)j=JSON.stringify(M.map(({l,t})=>({l,t})));await shPut(id,{title:B.name,when:B.when,w:B.W,h:B.H,n,at:Date.now(),pages:j});if(was&&was.n>n)await shDel(id,n,was.n);if(tv!==id0)return;
    shSay='';pbSave({sh:`${id}:${n}:${Date.now()}`});if($('shd').open)shDraw();toast(was?'The shared book is up to date.':'Your book has a link.');
  }catch(e){if(!ok())return;shSay=e?.code==='permission-denied'?'This account isn\'t allowed to share from this site.':'The book didn\'t go up. Check your signal and try again.';shDraw()}
}
async function shOff(){const s=shOf();if(!s)return;shSay='Turning the link off';shDraw('busy');try{await db.update('shared/'+s.id,()=>null);await shDel(s.id,0,s.n);shSay='';pbSave({sh:''});toast('The link no longer works.')}catch{shSay='The link is still on. Check your signal and try again.'}shDraw()}
const shCopy=async(t,m)=>{try{await navigator.clipboard.writeText(t);toast(m)}catch{const i=$('sh-u');i?.focus();i?.select()}};
function bkInit(){
  const d=$('bkd2');d.addEventListener('close',()=>{if(d.open)return;TBK.run++;TBK.shut();d.replaceChildren()});
  d.addEventListener('click',e=>{const i=e.target.closest('button')?.id;if(i==='bs-x')d.close();else if(i==='bs-pr'){TBK.S?.setPlay(false);pbxOpen()}else if(i==='bs-sh'){TBK.S?.setPlay(false);shSay='';shDraw();$('shd').showModal()}});
  $('pbx').addEventListener('close',()=>{if(!$('pbx').open)TBK.back()});$('sh-x').onclick=()=>$('shd').close();$('shd').addEventListener('close',()=>{if(!$('shd').open)shRun++});
  $('shd').addEventListener('click',e=>{const a=e.target.closest('[data-sh]')?.dataset.sh;if(!a)return;if(a==='make')shMake();else if(a==='copyrule')shCopy(SHR,'Copied.');else if(a==='copy')shCopy(shUrl(shOf().id),'Link copied.');else if(a==='send')navigator.share({title:tripOf(tv).name,url:shUrl(shOf().id)}).catch(()=>{});else if(a==='off')sure('Turn the link off?','Anyone you sent it to will no longer be able to open the book.',shOff,'Turn it off')});
}
