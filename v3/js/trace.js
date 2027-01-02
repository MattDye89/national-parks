// A trip's route as a small line drawing
import {html,useMemo} from './vendor/preact.js';
import {lines,wayPts} from './life.js';
import {ready} from './lib/roads.js';
import {S} from './store.js';
export function Trace({t,w=120,h=90,cls=''}){const d=useMemo(()=>{const L=lines(t).map(l=>l.c);if(!L.length)return null;const A=L.flat(),kx=Math.cos(40*Math.PI/180),x=A.map(p=>p[0]*kx),y=A.map(p=>-p[1]),a=Math.min(...x),b=Math.max(...x),c=Math.min(...y),e=Math.max(...y),s=Math.min((w-12)/(b-a||1e-6),(h-12)/(e-c||1e-6)),ox=(w-(b-a)*s)/2-a*s,oy=(h-(e-c)*s)/2-c*s;return L.map(l=>{const n=Math.max(1,Math.floor(l.length/60));return 'M'+l.filter((_,i)=>i%n===0||i===l.length-1).map(p=>(p[0]*kx*s+ox).toFixed(1)+' '+(-p[1]*s+oy).toFixed(1)).join('L')}).join('')},[t.id,S.ver,ready(),w,h]);return d&&html`<svg class=${'trace '+cls} viewBox=${`0 0 ${w} ${h}`} aria-hidden="true"><path class="tb" d=${d}/><path d=${d}/></svg>`}
