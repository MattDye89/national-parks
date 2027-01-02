// Road routes worked out on the device from a built-in map of the country's highways (Natural Earth, public domain).
// No signal needed. "fast" is the quickest way. "long" stays off the interstates and leans toward the scenic drives.
import {crow,nearLine,cumul} from './util.js';
import {DRIVES} from '../../data/waysides.js';
let G=null,load=null;
const V=[67,56,50,45,12],mph=(c,s)=>c===0?68:c===1?(s?V[s]:63):c===2?(s?V[s]:62):Math.min(V[s],36);
export const ready=()=>!!G;
export const roadsReady=()=>load??=fetch(new URL('../../map/roads.json',import.meta.url)).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(build).catch(e=>{load=null;throw e});
function build(j){
  const ints=s=>{const o=[];let i=0;while(i<s.length){let r=0,h=0,c;do{c=s.charCodeAt(i++)-63;r|=(c&31)<<h;h+=5}while(c>=32);o.push(r&1?~(r>>1):r>>1)}return o};
  const a=ints(j.n),n=a.length/2,X=new Float32Array(n),Y=new Float32Array(n);let y=0,x=0;for(let i=0;i<n;i++){y+=a[2*i];x+=a[2*i+1];Y[i]=y/1e3;X[i]=x/1e3}
  const e=ints(j.e),m=j.c,A=new Int32Array(m),B=new Int32Array(m),C=new Uint8Array(m),S=new Uint8Array(m),R=new Uint16Array(m),L=new Float32Array(m),P=new Array(m);let p=0,l=0;
  for(let i=0;i<m;i++){const s=l+e[p++],t=s+e[p++],k=e[p++];l=s;A[i]=s;B[i]=t;C[i]=Math.floor(k/5);S[i]=k%5;R[i]=e[p++];L[i]=e[p++]/10;const c=e[p++];P[i]=p;p+=c*2}
  const deg=new Int32Array(n+1);for(let i=0;i<m;i++){deg[A[i]+1]++;deg[B[i]+1]++}for(let i=0;i<n;i++)deg[i+1]+=deg[i];const adj=new Int32Array(2*m),at=deg.slice();for(let i=0;i<m;i++){adj[at[A[i]]++]=i;adj[at[B[i]]++]=i}
  const grid=new Map();for(let i=0;i<n;i++){const k=Math.floor(X[i]*2)+','+Math.floor(Y[i]*2);(grid.get(k)||grid.set(k,[]).get(k)).push(i)}
  const comp=new Int32Array(n).fill(-1);let c=0;const size=[];for(let i=0;i<n;i++){if(comp[i]>=0)continue;const q=[i];comp[i]=c;let z=0;while(q.length){const u=q.pop();z++;for(let k=deg[u];k<deg[u+1];k++){const w=adj[k],v=A[w]===u?B[w]:A[w];if(comp[v]<0){comp[v]=c;q.push(v)}}}size.push(z);c++}
  // Which pieces of road belong to a scenic drive
  const sc=new Uint8Array(m);for(const d of DRIVES){const D=d.pts.map(q=>[q[1],q[0]]),xs=D.map(q=>q[0]),ys=D.map(q=>q[1]),b=[Math.min(...xs)-.15,Math.min(...ys)-.15,Math.max(...xs)+.15,Math.max(...ys)+.15];for(let i=0;i<m;i++){const mx=(X[A[i]]+X[B[i]])/2,my=(Y[A[i]]+Y[B[i]])/2;if(mx<b[0]||mx>b[2]||my<b[1]||my>b[3]||C[i]===0)continue;if(nearLine({lat:my,lon:mx},D)[0]<Math.min(7,2+d.mi/40))sc[i]=1}}
  G={n,m,X,Y,A,B,C,S,R,L,P,e,deg,adj,grid,comp,size,names:j.r,sc};return G;
}
const label=i=>{const r=G.names[G.R[i]],c=G.C[i];return !r?'':(c===0?(/BUS|ALT|SPUR|LOOP/i.test(r)?'I-'+r.replace(/^(BUS|ALT)/i,'')+' Business':'I-'+r):c===1?'U.S. '+r:'Route '+r)};
export function nearNode(p,main=true,far=3){const gx=Math.floor(p.lon*2),gy=Math.floor(p.lat*2);let b=-1,bd=1e9;for(let r=0;r<=far*2&&(b<0||r<2);r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;for(const k of G.grid.get((gx+i)+','+(gy+j))||[]){if(main&&G.size[G.comp[k]]<20)continue;const d=Math.hypot((G.X[k]-p.lon)*Math.cos(p.lat*Math.PI/180),G.Y[k]-p.lat);if(d<bd){bd=d;b=k}}}return b<0?null:{k:b,d:bd*69.1}}
class Heap{constructor(){this.k=[];this.v=[]}push(k,v){let i=this.k.length;this.k.push(k);this.v.push(v);while(i){const p=i-1>>1;if(this.k[p]<=k)break;this.k[i]=this.k[p];this.v[i]=this.v[p];i=p}this.k[i]=k;this.v[i]=v}pop(){const v=this.v[0],k=this.k.pop(),w=this.v.pop(),n=this.k.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&this.k[c+1]<this.k[c])c++;if(this.k[c]>=k)break;this.k[i]=this.k[c];this.v[i]=this.v[c];i=c}this.k[i]=k;this.v[i]=w}return v}get size(){return this.k.length}}
const cost=(i,long,avoid)=>{const c=G.C[i],s=G.S[i];let h=G.L[i]/mph(c,s);if(long)h*=(c===0?3.2:s===0?2.2:s===1?1.12:1)*(G.sc[i]?.45:1);if(avoid?.has(i))h*=5;return h};
// Dijkstra toward b (or everywhere within max hours when b is null)
function solve(a,b,long,avoid,max=1e9){
  const D=new Float64Array(G.n).fill(Infinity),E=new Int32Array(G.n).fill(-1),T=new Float32Array(G.n),h=new Heap(),bx=b!=null&&{lat:G.Y[b],lon:G.X[b]},v=long?150:70,est=u=>bx?crow({lat:G.Y[u],lon:G.X[u]},bx)/v:0;D[a]=0;h.push(est(a),a);const done=new Uint8Array(G.n);
  while(h.size){const u=h.pop();if(done[u])continue;done[u]=1;if(u===b)break;for(let k=G.deg[u];k<G.deg[u+1];k++){const i=G.adj[k],w=G.A[i]===u?G.B[i]:G.A[i];if(done[w])continue;const d=D[u]+cost(i,long,avoid),t=T[u]+G.L[i]/mph(G.C[i],G.S[i]);if(d<D[w]&&t<=max){D[w]=d;T[w]=t;E[w]=i;h.push(d+est(w),w)}}}
  return {D,E,T};
}
const pts=(i,from)=>{const o=[[G.X[G.A[i]],G.Y[G.A[i]]]];let y=Math.round(o[0][1]*1e3),x=Math.round(o[0][0]*1e3);const p=G.P[i],end=i+1<G.m?G.P[i+1]-6:G.e.length;for(let q=p;q<end;q+=2){y+=G.e[q];x+=G.e[q+1];o.push([x/1e3,y/1e3])}o.push([G.X[G.B[i]],G.Y[G.B[i]]]);return from===G.A[i]?o:o.reverse()};
const memo=new Map();
// One drive between two places. null when there's no road, which means a boat or a plane.
export function drive(a,b,{style='fast',avoid=null}={}){
  if(!G||a.lat==null||b.lat==null)return null;const key=avoid?'':[a.lat.toFixed(3),a.lon.toFixed(3),b.lat.toFixed(3),b.lon.toFixed(3),style].join();if(key&&memo.has(key))return memo.get(key);
  const out=drive1(a,b,style,avoid);if(key){if(memo.size>600)memo.clear();memo.set(key,out)}return out;
}
function drive1(a,b,style,avoid){
  const straight=crow(a,b);if(straight<4)return {mi:straight*1.3,hr:straight*1.3/28,line:[[a.lon,a.lat],[b.lon,b.lat]],steps:[],edges:[],sc:0,int:0};
  const s=nearNode(a),t=nearNode(b);if(!s||!t||G.comp[s.k]!==G.comp[t.k]||s.d>90||t.d>90)return null;const long=style==='long',{E}=solve(s.k,t.k,long,avoid);if(s.k!==t.k&&E[t.k]<0)return null;
  const ed=[];let u=t.k;while(u!==s.k){const i=E[u];ed.push([i,u]);u=G.A[i]===u?G.B[i]:G.A[i]}ed.reverse();
  const line=[[a.lon,a.lat]],steps=[];let mi=s.d*1.25,hr=s.d*1.25/32,sc=0,int=0;u=s.k;const add=(n,m,p)=>{const z=steps.at(-1);if(z&&(z.r===n||!n&&m<6)){z.mi+=m;return}if(z&&z.mi<2&&steps.length>1&&steps.at(-2).r===n){steps.pop();steps.at(-1).mi+=z.mi+m;return}steps.push({r:n,mi:m,at:p})};if(s.d>1.5)add('',s.d*1.25,line[0]);
  for(const [i,w] of ed){const L=pts(i,u),m=G.L[i];line.push(...L.slice(line.length>1?1:0));mi+=m;hr+=m/mph(G.C[i],G.S[i]);if(G.sc[i])sc+=m;if(G.C[i]===0)int+=m;add(label(i),m,L[0]);u=w}
  line.push([b.lon,b.lat]);mi+=t.d*1.25;hr+=t.d*1.25/32;if(t.d>1.5)add('',t.d*1.25,line.at(-2));
  return {mi,hr,line,steps:steps.filter((x,i,A)=>x.mi>=1||A.length<3),edges:ed.map(x=>x[0]),sc,int};
}
// Everywhere you can be within so many hours. Returns a lookup from a place to hours.
export function reach(p,hours){if(!G)return null;const s=nearNode(p);if(!s)return null;const {T,E}=solve(s.k,null,false,null,hours);return {T,E,s,at:q=>{const n=nearNode(q);return !n||n.d>30||n.k!==s.k&&E[n.k]<0?null:T[n.k]+(s.d+n.d)*1.25/32},nodes:()=>{const o=[];for(let i=0;i<G.n;i++)if(i===s.k||E[i]>=0)o.push([G.X[i],G.Y[i],T[i]]);return o}}}
// The highways themselves, for drawing the map with no signal
export function roadLines(){const F=[[],[],[],[]];for(let i=0;i<G.m;i++)F[G.C[i]].push(pts(i,G.A[i]).map(q=>[+q[0].toFixed(3),+q[1].toFixed(3)]));return {type:'FeatureCollection',features:F.map((c,i)=>({type:'Feature',properties:{c:i},geometry:{type:'MultiLineString',coordinates:c}}))}}
export function shields(){const o=[],seen=new Set();for(let i=0;i<G.m;i++){if(G.C[i]>1||G.L[i]<14)continue;const q=pts(i,G.A[i]),m=q[q.length>>1],r=G.names[G.R[i]];if(!r||r.length>4)continue;const k=G.C[i]+r+Math.round(m[0]*.8)+','+Math.round(m[1]*.8);if(seen.has(k))continue;seen.add(k);o.push({type:'Feature',properties:{r,c:G.C[i]},geometry:{type:'Point',coordinates:m}})}return {type:'FeatureCollection',features:o}}
export const lineOf=r=>({L:r.line,c:cumul(r.line)});
