// Roads worth driving for their own sake.
import {html,useState,useEffect,useMemo} from '../vendor/preact.js';
import {PARKS} from '../../data/parks.js';
import {DRIVES} from '../../data/waysides.js';
import {PHOTOS} from '../../data/photos.js';
import {N,hm,crow,pl,gmapsAll,list} from '../lib/util.js';
import {wasAt,setWent,fromHome,way} from '../life.js';
import {home} from '../plan.js';
import {drive} from '../lib/roads.js';
import {Pic,Btn,A,Ic,Head,Seg,Blaze,Sel,cx,go} from '../ui.js';
import {Map} from '../map.js';
import {Strip} from '../strip.js';
import {AddTo} from '../sheets.js';
const rig=()=>way('card').find(c=>c.t==='rig');
export function rigSays(d){const r=rig(),lim=+String(d.rig).split('-')[1]||0;if(!r?.len)return lim?{w:1,t:`Vehicles over ${lim} feet can't take ${lim<12?'the narrow tunnels':'this road'}.`}:null;if(!lim)return null;if(lim<12)return r.hgt&&r.hgt>lim+2||r.len>25?{w:2,t:'Too narrow for your rig. Take the car.'}:{w:1,t:'One-lane tunnels, some about eight feet wide.'};return r.len>lim?{w:2,t:`Your ${r.len}-foot rig is over the ${lim}-foot limit here.`}:{w:0,t:`Your ${r.len}-foot rig is under the ${lim}-foot limit.`}}
export function Drives({q}){
  const [id,setId]=useState(q.d||''),[add,setAdd]=useState(null),d=DRIVES.find(x=>x.id===id),from=x=>{const p={lat:x.pts[0][0],lon:x.pts[0][1]};return crow(home(),p)},L=useMemo(()=>DRIVES.slice().sort((a,b)=>from(a)-from(b)),[]);useEffect(()=>{if(q.d)setId(q.d)},[q.d]);const n=DRIVES.filter(x=>wasAt(x.id)).length;
  const road=useMemo(()=>{if(!d)return null;const P=d.pts.map(p=>({lat:p[0],lon:p[1]})),o={line:[],steps:[],mi:d.mi,hr:d.mi/38};for(let i=1;i<P.length;i++){const r=drive(P[i-1],P[i],{style:'long'});if(r&&r.mi<crow(P[i-1],P[i])*2.4+6){o.line.push(...r.line.slice(o.line.length?1:0));o.steps.push(...r.steps)}else o.line.push(...[[P[i-1].lon,P[i-1].lat],[P[i].lon,P[i].lat]].slice(o.line.length?1:0))}return o},[id]),say=d&&rigSays(d);
  return html`<main class="page split"><div class="pane"><header class="plain"><a class="bk" href=${d?'#/drives':'#/map'} onClick=${e=>{if(d){e.preventDefault();setId('');go('drives',1)}}}><${Ic} n="back" s=${18}/>${d?'All drives':'Map'}</a>${d?html`<h1>${d.n}</h1><p>${d.st}</p>`:html`<h1>Roads worth driving</h1><p>${DRIVES.length} of them, closest first. ${n?`You've driven ${n}.`:''}</p>`}</header><div class="pin">
    ${d?html`<p class="big">${d.t}</p><dl class="mini big"><div><dt>Miles</dt><dd>${d.mi}</dd></div><div><dt>Allow</dt><dd>${hm(Math.max(1,d.mi/32))}</dd></div><div><dt>Open</dt><dd class="s">${d.when[0].toUpperCase()+d.when.slice(1)}</dd></div></dl>${say&&html`<p class=${cx('alert',say.w<2&&'soft')}><${Ic} n=${say.w?'warn':'check'}/><span>${say.t} Limits change, so check before you go.</span></p>`}
      <p class="acts"><${Btn} k="pri" ic="plus" onClick=${()=>{const m=d.pts[d.pts.length>>1];setAdd({n:d.n,c:'poi',lat:m[0],lon:m[1]})}}>Add to a trip</${Btn}><button type="button" class=${cx('btn',wasAt(d.id)&&'on')} aria-pressed=${wasAt(d.id)} onClick=${()=>setWent({id:d.id,n:d.n,lat:d.pts[0][0],lon:d.pts[0][1]},!wasAt(d.id))}><${Blaze} on=${wasAt(d.id)}/>${wasAt(d.id)?'Driven':'Driven it?'}</button><${A} k="" to=${gmapsAll(d.pts.map(p=>({lat:p[0],lon:p[1]})))}>Directions</${A}></p><p class="dim"><small>The line on the map is a sketch. Follow the signs.</small></p>${d.pk.length>0&&html`<section><h3>Goes with</h3><div class="rows">${d.pk.map(k=>html`<a class="row" href=${'#/park/'+k}><${Pic} k=${k} small cls="thb2" alt=""/><span class="rt"><b>${PARKS[k].n}</b><small>${PARKS[k].a}</small></span></a>`)}</div></section>`}${road&&road.mi>15&&road.steps.length>0&&html`<section><h3>Along the way</h3><${Strip} road=${road}/></section>`}`:
    html`<div class="rows">${L.map(x=>html`<button type="button" class="row" onClick=${()=>{setId(x.id);go('drives?d='+x.id,1)}}><${Blaze} on=${wasAt(x.id)}/><span class="rt"><b>${x.n}</b><small>${x.st}, ${x.mi} miles. ${x.t}</small></span><${Ic} n="fwd" s=${16} cls="dim"/></button>`)}</div>`}</div></div>
    <${Map} cls="side" parks=${Object.keys(PARKS).map(k=>({id:k,ic:d?.pk.includes(k)?'b-on':'b-not',w:d?.pk.includes(k)?3:1}))} lines=${d&&road?[{c:road.line}]:DRIVES.map(x=>({c:x.line||x.pts.map(p=>[p[1],p[0]]),col:wasAt(x.id)?'#ff5b14':'#2f7f92'}))} fit=${d?d.pts.map(p=>({lat:p[0],lon:p[1]})):[{lat:26,lon:-123},{lat:49,lon:-68}]} fitKey=${id} onPick=${e=>e.f?.src==='parks'&&go('park/'+e.f.id)}/>${add&&html`<${AddTo} x=${add} close=${()=>setAdd(null)}/>`}</main>`;
}
