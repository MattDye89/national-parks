// Trip ideas from Claude. On your own site this uses a Claude API key kept only in this browser, or a copy-and-paste route that needs no key.
// Inside Claude it asks through the page itself. Miles, days and costs always come from this site's own math, not from Claude.
const LC='parks27claude',LI='parks27ideas',MODELS=[['claude-sonnet-5-6','Quicker, lower cost'],['claude-opus-5-6','More thorough, higher cost']],WANTS=['Hiking','Scenic drives','Wildlife','Fewer crowds','History','Water and beaches','Night skies','Easy pace'],AREAS=['Anywhere','Within a day of home','East','South','Southwest','Rockies','West Coast','Upper Midwest'];
const idq={when:'',days:10,new:true,fly:SET.fly>0,area:'Anywhere',wants:[],text:'',model:MODELS[0][0]};let ideas=[],idBusy=null,idErr='',idAsk=null,sampler=null,idDone=new Set();
try{const v=JSON.parse(localStorage.getItem(LI)||'null');if(v){Object.assign(idq,v.q);ideas=v.i||[]}}catch{}
const goodMonths=(s,c='3')=>{const m=[...s].map((x,i)=>x===c?i:-1).filter(i=>i>=0);if(!m.length)return c==='3'?goodMonths(s,'2'):'';if(m.length===12)return 'All year';const h=new Set(m),out=[],nm=i=>F(toD('2027-'+String(i%12+1).padStart(2,'0')+'-01'),{month:'short'});for(const i of m)if(!h.has((i+11)%12)){let e=i;while(h.has((e+1)%12))e++;out.push(e===i?nm(i):nm(i)+' to '+nm(e))}return out.join(', ')};
const ideaSchema=()=>({type:'object',additionalProperties:false,required:['ideas'],properties:{ideas:{type:'array',items:{type:'object',additionalProperties:false,required:['name','summary','why','start','fly','stops','tips'],properties:{name:{type:'string'},summary:{type:'string'},why:{type:'string'},start:{type:'string'},fly:{type:'boolean'},stops:{type:'array',items:{type:'object',additionalProperties:false,required:['park','days','plan'],properties:{park:{type:'string',enum:ids},days:{type:'integer'},plan:{type:'string'}}}},tips:{type:'array',items:{type:'string'}}}}}}});
function ideaPrompt(paste){
  const up=nextUp(),busy=new Set(plans().filter(p=>p.status==='next').flatMap(p=>p.trips.flatMap(t=>t.stops.map(s=>s.id)))),row=k=>`${k} | ${PARKS[k].n} | ${PARKS[k].lat}, ${PARKS[k].lon} | best: ${goodMonths(PARKS[k].s)}${INFO[k].p.some(x=>x.need)?' | needs a ticket or ferry booked ahead':''}${isSeen(k)?' | VISITED':''}${busy.has(k)?' | already on an upcoming trip':''}`;
  return `Suggest exactly 3 different national park trips for two adults who live in Indianapolis, Indiana. Today is ${today()}.

What they asked for:
- When: ${idq.when?`leaving around ${longDate(toD(idq.when))}`:'flexible, so choose good dates in the next 12 months'}
- Total length: about ${idq.days} days, counting travel days
- Area: ${idq.area}
- ${idq.new?'Only parks they have not visited':'Parks they have visited are fine too'}
- Getting there: ${idq.fly?'driving, or flying and renting a car when the drive is long':'driving only'}
- Interests: ${idq.wants.join(', ')||'open to anything'}
- In their words: ${idq.text.trim()||'nothing more'}

How they travel: up to ${SET.max} hours of driving a day and no more than ${SET.run} long driving days in a row. The trip starts and ends in Indianapolis.

Rules:
- Use only the park codes in the list below. Put stops in a sensible driving order.
- Choose dates when every park on the trip is in a good season.
- Leave enough days for the driving to and from home. Prefer fewer parks with time to enjoy them over many rushed stops.
- Skip parks already on an upcoming trip unless they ask for them.
- "summary" is one or two plain sentences. "why" says why this fits their request and dates. "plan" is one sentence on what to do at that stop. "tips" holds 1 to 3 short, practical tips.
- Do not state mileage, prices, or booking dates, because the planner works those out. Do not invent closures or events.

Parks, as code | name | location | season:
${ids.map(row).join('\n')}${paste?`

Reply with only JSON in this shape, with "start" as YYYY-MM-DD and "fly" as true or false:
{"ideas":[{"name":"","summary":"","why":"","start":"","fly":false,"stops":[{"park":"code","days":2,"plan":""}],"tips":[""]}]}`:'\n\n"start" is the departure date as YYYY-MM-DD.'}`;
}
// Checks everything Claude sends back before it reaches the page or a plan.
function readIdeas(v){
  if(typeof v==='string'){const a=v.indexOf('{'),b=v.lastIndexOf('}');if(a<0||b<a)throw Error('shape');v=JSON.parse(v.slice(a,b+1))}
  const L=(Array.isArray(v?.ideas)?v.ideas:[]).slice(0,5).map(x=>{const seen=new Set(),stops=(Array.isArray(x.stops)?x.stops:[]).filter(s=>ids.includes(s?.park)&&!seen.has(s.park)&&seen.add(s.park)).slice(0,20).map(s=>({park:s.park,days:Math.round(num(s.days,1,14,2)),plan:str(s.plan,300)}));
    return {name:str(x.name,40)||'Trip idea',summary:str(x.summary,500),why:str(x.why,500),start:okDate(x.start)&&x.start>=today()?x.start:iso(tday()+30),fly:x.fly===true&&idq.fly,stops,tips:(Array.isArray(x.tips)?x.tips:[]).slice(0,4).map(t=>str(t,250))}}).filter(x=>x.stops.length);
  if(!L.length)throw Error('shape');return L;
}
const ideaPlan=x=>{const p=blank();p.name=x.name;p.trips[0]={k:uid(),name:x.name,start:x.start,ret:0,from:'home',to:'home',stops:x.stops.map(s=>({...mk(PARKS[s.park]),d:s.days,note:s.plan}))};if(x.fly&&SET.fly>0&&canFly(p.trips[0]))p.trips[0].fly=true;return p};
const keepIdeas=()=>{try{localStorage.setItem(LI,JSON.stringify({q:idq,i:ideas}))}catch{}};
async function askClaude(change){
  if(idBusy)return;const c=idBusy=new AbortController();idErr='';render();
  const msgs=[{role:'user',content:ideaPrompt(HOSTED)}];if(change)msgs.push({role:'assistant',content:JSON.stringify({ideas})},{role:'user',content:`Update the 3 ideas with this change, and follow all the same rules: ${change}`});
  try{let v;
    if(HOSTED){if(!sampler)throw Error('off');v=await sampler.json(msgs,{modelTier:'complex',signal:c.signal})}
    else{const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',signal:c.signal,headers:{'content-type':'application/json','x-api-key':gget(LC)||'','anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify({model:idq.model,max_tokens:16000,messages:msgs,output_config:{format:{type:'json_schema',schema:ideaSchema()}}})});
      const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error('api'),{s:r.status,m:str(j.error?.message,200)});if(j.stop_reason==='refusal')throw Error('refused');if(j.stop_reason==='max_tokens')throw Error('long');v=(j.content||[]).filter(x=>x.type==='text').at(-1)?.text||''}
    ideas=readIdeas(v);idDone.clear();keepIdeas()}
  catch(e){idErr=c.signal.aborted?'':e.message==='off'||e.code==='not_granted'?'Claude isn\'t available here. Use the copy and paste option below.':e.code==='rate_limited'||e.s===429?'Claude is busy or you\'ve reached a limit. Try again in a few minutes.':e.s===401||e.s===403?'Claude did not accept that key. Check it under Connection.':e.s===400&&/credit|balance|billing/i.test(e.m)?'Your Claude API account needs credit before it can answer.':e.s===404?'That Claude model isn\'t available to your key. Choose the other one under Connection.':e.s>=500?'Claude is overloaded right now. Try again shortly.':e.message==='long'?'The answer was cut short. Ask for a shorter trip and try again.':e.message==='refused'?'Claude declined that request. Try wording it differently.':e.message==='shape'||e instanceof SyntaxError?'The answer came back in a form the planner can\'t read. Try again.':e.m?'Claude returned an error: '+e.m:'Could not reach Claude. Check your connection and try again.'}
  idBusy=null;render();if(ideas.length&&!idErr&&view==='ideas')$('idout').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
}
function ideasView(){
  const keyed=HOSTED?!!sampler:!!gget(LC),ae=document.activeElement?.id;
  if(ae!=='iq-when')$('iq-when').value=idq.when;if(ae!=='iq-days')$('iq-days').value=idq.days;if(ae!=='iq-text')$('iq-text').value=idq.text;$('iq-area').innerHTML=AREAS.map(a=>`<option${a===idq.area?' selected':''}>${a}</option>`).join('');$('iq-new').checked=idq.new;$('iq-fly').checked=idq.fly&&SET.fly>0;$('iq-fly').disabled=SET.fly===0;
  $('iq-wants').innerHTML=WANTS.map(w=>`<button type="button" class="chip${idq.wants.includes(w)?' on':''}" data-want="${w}" aria-pressed="${idq.wants.includes(w)}">${w}</button>`).join('');
  $('idgo').disabled=!keyed||!!idBusy;$('idgo').textContent=idBusy?'Asking Claude':ideas.length?'Get new ideas':'Get 3 ideas';$('idstop').hidden=!idBusy;$('iderr').textContent=idErr;
  $('idwait').textContent=idBusy?'Claude is working out routes and seasons. You can keep using the site.':!keyed?HOSTED?'Checking whether Claude is available here.':'Add a Claude API key under Connection, or use copy and paste.':'';
  $('idconn').hidden=HOSTED;$('idkeym').textContent=gget(LC)?'A key is saved in this browser.':'No key saved.';$('idkeydel').hidden=!gget(LC);$('iq-model').innerHTML=MODELS.map(([a,b])=>`<option value="${a}"${a===idq.model?' selected':''}>${b}</option>`).join('');
  $('idout').innerHTML=ideas.length?`<h3 class="sh">Three ways to go</h3><div class="tcs">${ideas.map((x,i)=>{const p=ideaPlan(x),t=p.trips[0],c=calc(t),s=stats(p),w=c.rows.flatMap(r=>checks(r).filter(k=>k.l===2).map(k=>PARKS[r.s.id].n+': '+k.m)),nw=x.stops.filter(s=>!isSeen(s.park)).length;
    return `<article class="tc idea"><div class="strip">${x.stops.slice(0,5).map(s=>ART(s.park)).join('')}</div><div><h3>${E(x.name)}</h3><p>${dates(c.start,c.end)}</p><p class="m">${pl(c.days,'day')}, ${pl(c.wk,'weekday')}, ${N(c.mi)} miles${c.fly?' with flights':''}, about $${N(Math.round(s.cost/50)*50)}, ${nw} new to you</p><p>${E(x.summary)}</p><p class="m">${E(x.why)}</p><ol class="idl">${c.rows.map((r,j)=>`<li><b>${E(r.s.n)}</b>, ${span(r.a,r.b)}<br><span class="m">${E(x.stops[j].plan)}</span></li>`).join('')}</ol>${x.tips.length?`<ul class="idt">${x.tips.map(t=>`<li>${E(t)}</li>`).join('')}</ul>`:''}${w.length?`<p class="hot">${w.map(E).join('<br>')}</p>`:''}${c.days>+idq.days+3?`<p class="hot">Runs ${c.days} days with your driving limits, longer than you asked for.</p>`:''}<p class="row">${idDone.has(i)?'<span class="m">Saved to your ideas.</span>':`<button class="b sm go" data-idsave="${i}">Save to Ideas</button><button class="b sm" data-idopen="${i}">Save and open route</button>`}</p></div></article>`}).join('')}</div>${keyed?`<div class="row idmore"><label>Ask for a change<input id="idchg" maxlength="400" placeholder="Make them shorter, or swap in more hiking"></label><button class="b" id="idchgo"${idBusy?' disabled':''}>Update ideas</button></div>`:''}<p class="m">Claude suggests the parks, order and stops, and can be wrong. Dates, miles and costs come from this planner and your settings. Check each park's page before you book.</p>`:'';
}
const IACT={idgo:()=>askClaude(),idstop:()=>idBusy?.abort(),idchgo:()=>{const v=$('idchg').value.trim();if(v)askClaude(v)},
  idkeysave:()=>{const v=$('idkey').value.trim();if(!/^sk-ant-[\w-]{20,}$/.test(v)){idErr='That doesn\'t look like a Claude API key. It should start with sk-ant-';render();return}$('idkey').value='';gset(LC,v);idErr=gget(LC)!==v?'This browser blocks storage, so the key can\'t be saved.':'';render()},
  idkeydel:()=>{try{localStorage.removeItem(LC)}catch{}render();toast('Key removed from this browser.')},
  idcopy:()=>navigator.clipboard.writeText(ideaPrompt(true)).then(()=>toast('Copied. Paste it into a chat with Claude.'),()=>{$('idpaste').value=ideaPrompt(true);$('idpaste').select();toast('Copy the text in the box.')}),
  idread:()=>{try{ideas=readIdeas($('idpaste').value);idDone.clear();idErr='';$('idpaste').value='';keepIdeas()}catch{idErr='That answer isn\'t in the right form. Copy Claude\'s whole reply and paste it again.'}render()}};
function ideaClick(D){
  if(D.want){idq.wants=idq.wants.includes(D.want)?idq.wants.filter(w=>w!==D.want):[...idq.wants,D.want];keepIdeas();render();return true}
  const s=D.idsave??D.idopen;if(s===undefined)return false;const c=cur,p=ideaPlan(ideas[+s]);p.at=Date.now();addPlan(p);idDone.add(+s);if(D.idopen!==undefined){tr=0;go('plan');toast(p.name+' is saved. Change anything you like.')}else{cur=c;render();toast(p.name+' saved to your ideas.')}return true;
}
function ideaChange(x){
  if(!/^iq-/.test(x.id))return x.id==='idkey'||x.id==='idpaste'||x.id==='idchg';const k=x.id.slice(3);if(k==='new'||k==='fly')idq[k]=x.checked;else if(k==='days')idq.days=Math.round(num(x.value,2,120,idq.days));else if(k==='when')idq.when=okDate(x.value)&&x.value>=today()?x.value:'';else idq[k]=x.value;keepIdeas();render();return true;
}
if(window.claude?.use)claude.use('sample').then(s=>{sampler=s;if(typeof view!=='undefined'&&view==='ideas')render()}).catch(()=>{});
