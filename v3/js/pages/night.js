// The dark weekends: when the moon is out of the way and a dark park is in season.
import {html,useState,useMemo} from '../vendor/preact.js';
import {PARKS} from '../../data/parks.js';
import {span,toD,iso,tday,md,mon,MON,yr,clock,hm,N,pl,midDate} from '../lib/util.js';
import {newMoons,moon,darkHours,sunAt} from '../lib/sky.js';
import {IDS,fromHome,seen,wanted} from '../life.js';
import {home} from '../plan.js';
import {Pic,Btn,A,Ic,Head,Seg,cx,Credit} from '../ui.js';
import {ics} from '../out.js';
const SH=[['Quadrantids',1,3],['Lyrids',4,22],['Eta Aquariids',5,5],['Perseids',8,12],['Orionids',10,21],['Leonids',11,17],['Geminids',12,13]];
const weekend=x=>{const d=Math.floor(x),w=new Date(d*864e5).getUTCDay(),sat=d+((6-w+7)%7);return sat-d>3?sat-7:sat};
export const MoonPic=({f,s=34})=>{const r=s/2-1,lit=(1-Math.cos(2*Math.PI*f))/2,wax=f<.5,k=Math.cos(2*Math.PI*f),c=s/2;return html`<svg width=${s} height=${s} viewBox=${`0 0 ${s} ${s}`} aria-hidden="true"><circle cx=${c} cy=${c} r=${r} fill="#2a3350"/>${lit>.01&&html`<path fill="#f3efdc" d=${`M${c} ${c-r}A${r} ${r} 0 0 ${wax?1:0} ${c} ${c+r}A${Math.abs(k)*r} ${r} 0 0 ${(wax?k>0:k<=0)?0:1} ${c} ${c-r}z`}/>`}</svg>`};
export function Night(){
  const t=tday(),y0=yr(t),W=useMemo(()=>newMoons(t-2,t+390).map(x=>{const s=weekend(x),m=mon(s),L=IDS.filter(k=>!PARKS[k].far&&PARKS[k].dark>=3&&+PARKS[k].s[m]>=2).map(k=>({k,v:PARKS[k].dark*3+ +PARKS[k].s[m]*2-(+PARKS[k].c[m])+(wanted(k)?3:0)-(fromHome(k)?.hr||30)/14})).sort((a,b)=>b.v-a.v).slice(0,3).map(x=>x.k);return {x,s,L}}).filter(w=>w.s>=t-1).slice(0,12),[t]),m=moon(t),dh=darkHours(home(),t),sh=SH.flatMap(([n,a,b])=>[y0,y0+1].map(y=>({n,d:toD(`${y}-${String(a).padStart(2,'0')}-${String(b).padStart(2,'0')}`)}))).filter(x=>x.d>=t).sort((a,b)=>a.d-b.d).slice(0,7);
  return html`<main class="page nightp"><div class="phero sh"><${Pic} k="_night" eager/><div class="htx"><h1>The dark weekends</h1><p>Most people have never seen the Milky Way. You need a dark park and no moon, so here's every weekend that has both.</p></div><${Credit} k="_night"/></div>
    <div class="wrap"><div class="tonight"><${MoonPic} f=${m.f} s=${64}/><div><b>Tonight: ${m.name.toLowerCase()}</b><p>${Math.round(m.lit*100)}% lit. ${dh.h>=1?`From ${home().n}, the sky is fully dark and moonless from ${clock(dh.a%24)} to ${clock(dh.b%24)}.`:'The moon is up through most of the dark hours.'}</p></div></div>
    <ol class="dkw">${W.map(w=>html`<li><div class="dkd"><b>${span(w.s-1,w.s+1)}</b><small>${yr(w.s)!==y0?yr(w.s)+'. ':''}New moon ${md(Math.floor(w.x))}</small><button type="button" class="lk" onClick=${()=>ics([{d:w.s-1,e:w.s+1,t:`Dark weekend: ${PARKS[w.L[0]].n}`,n:`New moon ${md(Math.floor(w.x))}. Also good: ${w.L.slice(1).map(k=>PARKS[k].n).join(', ')}.`}],'dark weekend')}>Add to calendar</button></div><div class="dkp">${w.L.map(k=>{const q=darkHours(PARKS[k],w.s),d=fromHome(k);return html`<a href=${'#/park/'+k}><${Pic} k=${k} small alt=""/><span><b>${PARKS[k].n}</b><small>${q.h?`Dark ${clock(q.a%24).replace(/ [ap]m/,'')} to ${clock(q.b%24)}`:''}${d?`. ${hm(d.hr)} away`:''}</small></span></a>`})}</div></li>`)}</ol>
    <section><${Head} t="Meteor showers"/><div class="rows">${sh.map(x=>{const q=moon(x.d);return html`<div class="row"><${MoonPic} f=${q.f} s=${30}/><span class="rt"><b>${x.n}</b><small>Peaks around ${midDate(x.d)}, ${yr(x.d)}. ${q.lit<.25?'The moon is out of the way.':q.lit<.6?'Some moonlight.':'A bright moon will drown most of it.'}</small></span></div>`})}</div></section></div></main>`;
}
