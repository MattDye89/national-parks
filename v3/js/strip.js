// The strip map: one drive, top to bottom, with what's beside it. Towns, state lines, clocks, long gaps, and places worth the turn.
import {html,useMemo,useState} from './vendor/preact.js';
import {TOWNS} from '../data/towns.js';
import {WAYSIDES,DRIVES} from '../data/waysides.js';
import {unitsNear,UNITS,centerOf,unitName} from './lib/units.js';
import {PARKS} from '../data/parks.js';
import {cumul,nearLine,alongAt,crow,N,hm,clock} from './lib/util.js';
import {stateOf,stateName,zoneOf,ZNAME,offset} from './lib/sky.js';
import {Ic,cx,go} from './ui.js';
const memo=new WeakMap();
// Everything within reach of a road, with the mile it's at and how far off the road it is
export function along(road,{town=5,way=16,unit=18}={}){
  if(memo.has(road.line))return memo.get(road.line);const L0=road.line,step=Math.max(1,Math.floor(L0.length/700)),L=L0.filter((_,i)=>i%step===0||i===L0.length-1),c=cumul(L),all=c.at(-1)||1,k=road.mi/all,x=L.map(p=>p[0]),y=L.map(p=>p[1]),B=[Math.min(...x)-.4,Math.min(...y)-.3,Math.max(...x)+.4,Math.max(...y)+.3],inB=p=>p.lon>B[0]&&p.lon<B[2]&&p.lat>B[1]&&p.lat<B[3];
  const near=(A,max)=>A.filter(p=>p.lat!=null&&inB(p)).map(p=>{const [d,m]=nearLine(p,L,c);return {p,off:d,m:m*k}}).filter(x=>x.off<=max);
  const towns=near(TOWNS,town).sort((a,b)=>a.m-b.m),ways=near(WAYSIDES,way).map(x=>({...x,t:'way'})),units=near(UNITS.filter(u=>!u.park).map(u=>({...centerOf(u),u,n:unitName(u),id:u.id})),unit).filter(x=>!ways.some(w=>crow(w.p,x.p)<3)).map(x=>({...x,t:'unit'})),parks=near(Object.values(PARKS),25).map(x=>({...x,t:'park'}));
  const marks=[];let st='',zn='';const n=Math.max(20,Math.ceil(road.mi/6));for(let i=0;i<=n;i++){const [lo,la]=alongAt(L,c,all*i/n),p={lat:la,lon:lo},s=stateOf(p),z=zoneOf(p);if(s&&s!==st){if(st)marks.push({m:road.mi*i/n,t:'state',n:stateName(p)||s});st=s}if(z!==zn){if(zn&&ZNAME[z]!==ZNAME[zn]){const now=Date.now(),d=offset(z,now)-offset(zn,now);if(d)marks.push({m:road.mi*i/n,t:'zone',n:ZNAME[z]+' time',d})}zn=z}}
  const gaps=[];let last=0,ln='';for(const t of [...towns,{m:road.mi,p:{n:''}}]){if(t.m-last>=50)gaps.push({a:last,b:t.m,mi:t.m-last,from:ln,to:t.p.n});if(t.m>last){last=t.m;ln=t.p.n}}
  const o={towns,ways,units,parks,marks,gaps,L,c,all,k};memo.set(road.line,o);return o;
}
export const worth=(road,max=12)=>{const a=along(road);return [...a.ways,...a.units].filter(x=>x.off<=max).sort((x,y)=>x.m-y.m)};
export const Shield=({r})=>{const i=/^I-/.test(r),u=/^U\.S\./.test(r);return html`<span class=${cx('shl',i?'i':u?'u':'s')}>${r.replace(/^(I-|U\.S\. |Route )/,'')||''}</span>`};
// a and b: which miles to draw, for a drive split over several days
export function Strip({road,a=0,b=road.mi,via=[],at,onAdd,has,from,to,start}){
  const all=useMemo(()=>along(road),[road.line]),len=Math.max(1,b-a),H=Math.max(360,Math.min(1500,len*3.1)),y=m=>(m-a)/len*(H-20)+10,inn=m=>m>=a-.01&&m<=b+.01,[open,setOpen]=useState('');
  const V=useMemo(()=>via.filter(v=>v.lat!=null).map(v=>({p:v,off:0,m:nearLine(v,all.L,all.c)[1]*all.k,t:'via'})),[via.map(v=>v.i).join(),road.line]);
  const right=[...V,...all.ways,...all.units,...all.parks.filter(p=>crow(p.p,from||p.p)>20&&crow(p.p,to||p.p)>20)].filter(x=>inn(x.m)&&!(x.t!=='via'&&V.some(v=>crow(v.p,x.p)<2))).sort((p,q)=>p.m-q.m);
  // Too many close together would overlap, so the nearest to the road win
  const R=[];for(const x of right.slice().sort((p,q)=>(q.t==='via')-(p.t==='via')||(q.t==='park')-(p.t==='park')||p.off-q.off))if(!R.some(q=>Math.abs(y(q.m)-y(x.m))<44)&&R.length<26)R.push(x);R.sort((p,q)=>p.m-q.m);
  const M=[];for(const q of all.marks.filter(q=>inn(q.m))){const z=M.at(-1);if(z&&y(q.m)-y(z.m)<20)z.L.push(q);else M.push({...q,L:[q]})}
  const T=[];for(const t of all.towns.filter(t=>inn(t.m)).sort((p,q)=>q.p.p-p.p.p))if(!T.some(q=>Math.abs(y(q.m)-y(t.m))<20)&&!all.marks.some(q=>inn(q.m)&&Math.abs(y(q.m)-y(t.m))<15))T.push(t);
  let m0=0;const S=road.steps.map(s=>{const o={r:s.r,a:m0,b:m0+s.mi};m0+=s.mi;return o}).filter(s=>s.r&&s.b>a+4&&s.a<b-4&&s.b-s.a>6),SH=[];for(const s of S){const q=(Math.max(a,s.a)+Math.min(b,s.b))/2;if(!SH.some(z=>Math.abs(y(z.q)-y(q))<30))SH.push({r:s.r,q})}
  const ticks=[];for(let m=Math.ceil(a/25)*25;m<b;m+=25)if(m>a+3)ticks.push(m);const spd=road.hr/road.mi;
  return html`<div class="strip" style=${`--h:${H}px`}>
    <div class="st-l">${T.map(t=>html`<div class=${cx('st-t',t.p.p>20000&&'big')} style=${`top:${y(t.m)}px`}><b>${t.p.n}</b><small>${N(t.m-a)}</small></div>`)}${all.gaps.filter(g=>g.b>a+20&&g.a<b-20).map(g=>{const p=Math.max(a,g.a),q=Math.min(b,g.b);return q-p>=40&&html`<div class="st-gap" style=${`top:${y(p)+14}px;height:${Math.max(20,y(q)-y(p)-28)}px`}><span>${N(g.mi)} miles without a town${g.mi>=90?'. Fill up first':''}</span></div>`})}</div>
    <div class="st-r">${S.map(s=>html`<i class=${cx('st-s',/^I-/.test(s.r)?'i':/^U/.test(s.r)?'u':'')} style=${`top:${y(Math.max(a,s.a))}px;height:${y(Math.min(b,s.b))-y(Math.max(a,s.a))}px`}></i>`)}${ticks.map(m=>html`<i class=${cx('tick',m%100===0&&'c')} style=${`top:${y(m)}px`}></i>`)}${SH.map(s=>html`<span class="st-sh" style=${`top:${y(s.q)}px`}><${Shield} r=${s.r}/></span>`)}${at!=null&&inn(at)&&html`<span class="st-me" style=${`top:${y(at)}px`}></span>`}</div>
    <div class="st-o">${M.map(q=>html`<div class=${'st-m '+q.t} style=${`top:${y(q.m)}px`}>${q.L.map(z=>z.t==='state'?html`<span>Enter ${z.n}</span>`:html`<span class="zn">${z.n}, ${z.d>0?'ahead':'back'} ${Math.abs(z.d)===1?'an hour':Math.abs(z.d)+' hours'}</span>`)}</div>`)}
    ${R.map(x=>{const id=x.p.id||x.p.i||x.p.n,on=x.t==='via'||has?.(x.p.n),op=open===id;return html`<div class=${cx('st-w',x.t,on&&'on',op&&'op')} style=${`top:${y(x.m)}px`}><button type="button" class="st-b" aria-expanded=${op} onClick=${()=>setOpen(op?'':id)}><i class=${'dia '+(x.p.k||x.t)}></i><span><b>${x.p.n}</b><small>${x.t==='via'?'On your route':x.off<1.5?'Right on the road':N(Math.max(2,x.off))+' mi off'}${start!=null&&x.t==='via'?', about '+clock(start+(x.m-a)*spd*1.12):''}</small></span></button>${op&&html`<div class="st-x"><p>${x.p.t||x.p.a||(x.p.u?x.p.u.ty:x.p.note||'')}</p>${onAdd&&!on&&html`<button type="button" class="btn sm pri" onClick=${()=>{onAdd({n:x.p.n,c:x.t==='unit'||x.p.k==='history'?'hist':x.p.k==='eat'?'food':x.p.k==='town'?'town':'poi',lat:x.p.lat,lon:x.p.lon});setOpen('')}}>Add this stop</button>`}${x.t==='park'&&html`<a class="btn sm" href=${'#/park/'+x.p.id}>Open the guide</a>`}</div>`}</div>`})}</div></div>`;
}
