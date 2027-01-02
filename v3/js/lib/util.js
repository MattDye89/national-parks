// Dates, distances, words and small tools used everywhere.
export const DAY=864e5;
// Dates are whole UTC days, so daylight saving never shifts a stop.
export const toD=s=>Date.parse(s+'T00:00:00Z')/DAY,iso=d=>new Date(d*DAY).toISOString().slice(0,10);
export const F=(d,o)=>new Date(d*DAY).toLocaleDateString('en-US',{timeZone:'UTC',...o});
export const md=d=>F(d,{month:'short',day:'numeric'}),dow=d=>F(d,{weekday:'short'}),mon=d=>new Date(d*DAY).getUTCMonth(),wd=d=>new Date(d*DAY).getUTCDay(),yr=d=>new Date(d*DAY).getUTCFullYear();
export const MON=['January','February','March','April','May','June','July','August','September','October','November','December'],M3=MON.map(m=>m.slice(0,3));
export const span=(a,b)=>a===b?md(a):mon(a)===mon(b)&&yr(a)===yr(b)?md(a)+' to '+new Date(b*DAY).getUTCDate():md(a)+' to '+md(b);
export const longDate=d=>F(d,{weekday:'long',month:'long',day:'numeric',year:'numeric'}),midDate=d=>F(d,{weekday:'short',month:'short',day:'numeric'});
export const spanY=(a,b)=>yr(a)===yr(b)?span(a,b)+', '+yr(b):md(a)+', '+yr(a)+' to '+md(b)+', '+yr(b);
let fake=null;export const setNow=t=>fake=t;   // for checks that need another day
export const now=()=>fake??Date.now();
export const today=()=>iso(Math.floor((now()-new Date(now()).getTimezoneOffset()*6e4)/DAY)),tday=()=>toD(today());
export const okDate=v=>/^(19|20)\d\d-\d\d-\d\d$/.test(v||'')&&!isNaN(toD(v));
export const N=n=>Math.round(n).toLocaleString('en-US'),pl=(n,w,ws)=>(n%1&&n<100?Math.round(n*10)/10:N(n))+' '+(n===1?w:ws||w+'s'),uid=()=>Math.random().toString(36).slice(2,9),cl=o=>o===undefined?o:JSON.parse(JSON.stringify(o));
export const str=(v,n)=>String(v??'').slice(0,n),num=(v,a,b,d)=>{v=+v;return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d};
export const list=a=>a.length<2?a.join(''):a.length===2?a.join(' and '):a.slice(0,-1).join(', ')+' and '+a.at(-1);
export const flat=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'');
export const plainTxt=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’‘ʻ]/g,"'");
export const jhash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return h.toString(36)};
export const clock=h=>{const m=Math.round(h*60),H=Math.floor(m/60)%24;return (H%12||12)+':'+String(m%60).padStart(2,'0')+(H<12?' am':' pm')};
export const clockT=t=>t?clock(+t.slice(0,2)+t.slice(3)/60).replace(':00',''):'';
export const hm=h=>{const m=Math.round(h*60);return m<60?m+' min':Math.floor(m/60)+(m%60>=5?' h '+(Math.round(m%60/5)*5===60?55:Math.round(m%60/5)*5)+' min':' h')};
export const ago=t=>{const m=(now()-t)/6e4;return m<2?'just now':m<60?Math.round(m)+' min ago':m<1440?pl(Math.round(m/60),'hour')+' ago':m<43200?pl(Math.round(m/1440),'day')+' ago':md(Math.floor(t/DAY))};
export const rad=x=>x*Math.PI/180;
export const crow=(a,b)=>{const h=Math.sin(rad(b.lat-a.lat)/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(rad(b.lon-a.lon)/2)**2;return 3959*2*Math.asin(Math.sqrt(h))};
export const bearing=(a,b)=>{const y=Math.sin(rad(b.lon-a.lon))*Math.cos(rad(b.lat)),x=Math.cos(rad(a.lat))*Math.sin(rad(b.lat))-Math.sin(rad(a.lat))*Math.cos(rad(b.lat))*Math.cos(rad(b.lon-a.lon));return (Math.atan2(y,x)*180/Math.PI+360)%360};
export const compass=b=>['north','northeast','east','southeast','south','southwest','west','northwest'][Math.round(b/45)%8];
// Google's packed line format, with a chosen number of decimals
export const unpack=(s,dec=5)=>{const o=[],k=10**dec;let i=0,a=0,b=0;const n=()=>{let r=0,h=0,c;do{c=s.charCodeAt(i++)-63;r|=(c&31)<<h;h+=5}while(c>=32&&i<s.length);return r&1?~(r>>1):r>>1};while(i<s.length){a+=n();b+=n();o.push([b/k,a/k])}return o};
export const inRing=(x,y,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[d,e]=r[j];if(b>y!==e>y&&x<(d-a)*(y-b)/(e-b)+a)c=!c}return c};
// Distance in miles from a point to a line of [lon,lat] points, and how far along the line that is
export function nearLine(p,L,cum){let best=[1e9,0,0];const k=Math.cos(rad(p.lat));for(let i=1;i<L.length;i++){const ax=(L[i-1][0]-p.lon)*k,ay=L[i-1][1]-p.lat,bx=(L[i][0]-p.lon)*k,by=L[i][1]-p.lat,dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/(dx*dx+dy*dy||1e-12))),d=Math.hypot(ax+dx*t,ay+dy*t)*69.1;if(d<best[0])best=[d,cum?cum[i-1]+(cum[i]-cum[i-1])*t:0,i]}return best}
export const cumul=L=>{const c=[0];for(let i=1;i<L.length;i++)c.push(c[i-1]+crow({lat:L[i-1][1],lon:L[i-1][0]},{lat:L[i][1],lon:L[i][0]}));return c};
export const alongAt=(L,c,d)=>{if(d<=0)return L[0];for(let i=1;i<L.length;i++)if(c[i]>=d){const t=(d-c[i-1])/(c[i]-c[i-1]||1);return [L[i-1][0]+(L[i][0]-L[i-1][0])*t,L[i-1][1]+(L[i][1]-L[i-1][1])*t]}return L.at(-1)};
export const gget=k=>{try{return localStorage.getItem(k)||''}catch{return ''}},gset=(k,v)=>{try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch{}};
export const gmaps=(a,b)=>b?`https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=${a.lat},${a.lon}&destination=${b.lat},${b.lon}`:`https://www.google.com/maps/search/?api=1&query=${a.lat},${a.lon}`;
export const gmapsAll=P=>{const A=P.length>10?P.filter((_,i)=>i===0||i===P.length-1||i%Math.ceil(P.length/8)===0).slice(0,10):P,f=p=>p.lat+','+p.lon;return A.length>1?`https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=${f(A[0])}&destination=${f(A.at(-1))}${A.length>2?'&waypoints='+encodeURIComponent(A.slice(1,-1).map(f).join('|')):''}`:''};
export const save=async(name,blob)=>{if(window.claude?.use){const d=await window.claude.use('downloads');try{await d?.save({filename:name,data:blob})}catch{}return}const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
export const fileName=s=>plainTxt(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'wayside';
