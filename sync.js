// Combining two people's edits. b is the last version both sides knew, m is mine, t is theirs.
// Each leg and stop is compared on its own, so two people can work on the same trip at the same time.
const canon=o=>o===null||typeof o!=='object'?JSON.stringify(o)??'':Array.isArray(o)?'['+o.map(canon)+']':'{'+Object.keys(o).filter(k=>o[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+canon(o[k]))+'}';
const same=(a,b)=>canon(a)===canon(b),plain=o=>o&&typeof o==='object'&&!Array.isArray(o);
const merge=(b,m,t)=>{   // a value changed on one side only takes that side. If both changed it, mine stays.
  if(same(m,b))return t;if(same(t,b)||t===undefined)return m;if(m===undefined)return t;if(!plain(m)||!plain(t))return m;
  const o={};for(const k of new Set([...Object.keys(m),...Object.keys(t)])){const v=merge(plain(b)?b[k]:undefined,m[k],t[k]);if(v!==undefined)o[k]=v}return o};
// Order of legs or stops. Adding or removing isn't reordering, so if only one side reordered, that side leads.
const lineup=(b,m,t,ok)=>{const kept=l=>{const k=new Set(l);return b.filter(x=>k.has(x))},moved=l=>!same(l.filter(x=>b.includes(x)),kept(l)),[p,q]=moved(t)&&!moved(m)?[t,m]:[m,t],l=[...p];
  q.forEach((k,i)=>{if(!l.includes(k))l.splice(i?l.indexOf(q[i-1])+1:0,0,k)});return [...new Set(l)].filter(ok)};
function mergePlan(b,m,t){
  const flat=p=>{const f={rest:{...p},legs:{},order:[],stops:{},at:{},list:{}};delete f.rest.trips;for(const x of p?.trips||[]){const {stops,...l}=x;f.legs[x.k]=l;f.order.push(x.k);f.list[x.k]=stops.map(s=>s.k);for(const s of stops){f.stops[s.k]=s;f.at[s.k]=x.k}}return f};
  const B=flat(b),M=flat(m),T=flat(t),o=merge(B.rest,M.rest,T.rest),legs=merge(B.legs,M.legs,T.legs)||{},stops=merge(B.stops,M.stops,T.stops)||{},at={};
  const order=lineup(B.order,M.order,T.order,k=>legs[k]);for(const k in legs)if(!order.includes(k))order.push(k);if(!order.length)return m;
  for(const k in stops){const w=merge(B.at[k],M.at[k],T.at[k]);at[k]=legs[w]?w:order.at(-1)}
  o.trips=order.map(k=>{const l=lineup(B.list[k]||[],M.list[k]||[],T.list[k]||[],s=>stops[s]&&at[s]===k);for(const s in stops)if(at[s]===k&&!l.includes(s))l.push(s);return {...legs[k],stops:l.map(s=>stops[s])}});
  return o;
}

// Firebase: sign-in plus a shared Firestore database. Used only when firebase-config.js is filled in.
const FBV='13.5.1';
async function firebaseConnect(cfg){
  const u='https://www.gstatic.com/firebasejs/'+FBV+'/firebase-',c=new AbortController(),T=setTimeout(()=>c.abort(),25000);
  try{await Promise.all(['app','auth','firestore'].map(x=>fetch(u+x+'.js',{signal:c.signal}).then(async r=>{if(!r.ok)throw Error(r.status);await r.arrayBuffer()})))}finally{clearTimeout(T)}
  const [A,U,F]=await Promise.all(['app','auth','firestore'].map(x=>import(u+x+'.js')));
  const app=A.initializeApp(cfg),auth=U.getAuth(app),fs=F.getFirestore(app),ref=p=>F.doc(fs,...p.split('/'));
  let ck=null,ai=null;
  return {
    // Asks Gemini through Firebase AI Logic. The reCAPTCHA site key proves the request comes from this site.
    ask:async({key,models,system,text})=>{
      const [M,C]=await Promise.all([import(u+'ai.js'),import(u+'app-check.js')]);ck??=C.initializeAppCheck(app,{provider:new C.ReCaptchaEnterpriseProvider(key),isTokenAutoRefreshEnabled:true});ai??=M.getAI(app,{backend:new M.GoogleAIBackend()});
      const Z=M.Schema,t=d=>Z.string(d?{description:d}:{}),schema=Z.object({properties:{title:t(),items:Z.array({items:Z.object({properties:{name:t(),quote:t(),kind:Z.enumString({enum:['park','hist','state','beach','hike','poi','tour','town','food','camp','hotel','shop']}),status:Z.enumString({enum:['visited','passed','skipped']}),near:t(),hike:Z.boolean(),miles:Z.number()}})}),starts:Z.array({items:Z.object({properties:{date:t('YYYY-MM-DD'),words:t()}})})}});
      // Each try is [model, thinking level, seconds, with a fixed answer shape]. Anything but a failed site check moves on to the next one.
      const why=[];for(const [model,level,sec,shape] of models)try{const g=M.getGenerativeModel(ai,{model,systemInstruction:system,generationConfig:{responseMimeType:'application/json',...(shape?{responseSchema:schema}:{}),...(level?{thinkingConfig:{thinkingLevel:level}}:{})}},{timeout:sec*1000}),t=(await g.generateContent(text)).response.text(),a=t.indexOf('{'),j=JSON.parse(t.slice(a,t.lastIndexOf('}')+1));return JSON.stringify(j)}
        catch(e){const m=String(e?.message||e).replace(/https:\/\/\S+/g,'').replace(/\s+/g,' ');why.push(model+': '+m.slice(0,240));if(/app-?check|recaptcha|\[?401/i.test(m)){const x=Error(m);x.why=why;throw x}}
      const err=Error(why.join(' | '));err.why=why;
      throw err;
    },
    onUser:f=>U.onAuthStateChanged(auth,f),signIn:()=>U.signInWithPopup(auth,new U.GoogleAuthProvider()),signOut:()=>U.signOut(auth),
    // After a long pause the old connection can be dead without anyone noticing, so start a new one
    wake:async()=>{if(!('disableNetwork' in F))return;try{await F.disableNetwork(fs)}catch{}try{await F.enableNetwork(fs)}catch{}},
    db:{collection:p=>({onSnapshot:(f,e)=>F.onSnapshot(F.collection(fs,p),f,e)}),
      doc:p=>({get:()=>F.getDoc(ref(p)).then(s=>({exists:s.exists(),data:()=>s.data()})),onSnapshot:(f,e)=>F.onSnapshot(ref(p),s=>f({exists:s.exists(),data:()=>s.data(),metadata:s.metadata}),e)}),
      put:(p,v)=>F.setDoc(ref(p),v),   // for photos, which never change once saved
      // Reads the newest saved version and writes the combined one as a single step. fn returns null to delete.
      update:(p,fn)=>F.runTransaction(fs,async tx=>{const s=await tx.get(ref(p)),v=fn(s.exists()?s.data():undefined);v?tx.set(ref(p),v):tx.delete(ref(p));return v})}
  };
}
