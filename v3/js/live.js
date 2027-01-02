// Things that need a signal: forecasts, weather alerts and park alerts. The last good answer is kept for when there isn't one.
import {S,SET,HOSTED} from './store.js';
import {str,ago} from './lib/util.js';
const K='way3wx';let C={};try{C=JSON.parse(localStorage.getItem(K)||'{}')}catch{}
const keep=()=>{const E=Object.entries(C).sort((a,b)=>b[1].t-a[1].t).slice(0,40);C=Object.fromEntries(E);try{localStorage.setItem(K,JSON.stringify(C))}catch{}};
const grab=async u=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw Error(r.status);return await r.json()}finally{clearTimeout(t)}};
const busy={};
export async function wx(p){const k=p.lat.toFixed(2)+','+p.lon.toFixed(2),h=C[k];if(h&&Date.now()-h.t<36e5)return h;if(HOSTED||!navigator.onLine)return h?{...h,old:'From '+ago(h.t)}:null;
  return busy[k]??=(async()=>{try{const j=await grab('https://api.weather.gov/points/'+k),[f,hr,al]=await Promise.all([grab(j.properties.forecast),grab(j.properties.forecastHourly).catch(()=>null),grab('https://api.weather.gov/alerts/active?point='+k).catch(()=>null)]),D=[];
    for(const x of f.properties.periods){const d=x.startTime.slice(0,10);let o=D.find(y=>y.d===d);if(!o){if(!x.isDaytime&&D.length===0)o=D[D.push({d,n:'Tonight'})-1];else o=D[D.push({d,n:D.length?new Date(d+'T12:00').toLocaleDateString('en-US',{weekday:'short'}):'Today'})-1]}if(x.isDaytime){o.hi=x.temperature;o.f=str(x.shortForecast,60);o.w=x.windSpeed}else{o.lo=x.temperature;o.f??=str(x.shortForecast,60)}}
    C[k]={t:Date.now(),days:D,hours:(hr?.properties.periods||[]).slice(0,36).map(x=>({s:x.startTime,t:x.temperature,f:str(x.shortForecast,40),r:x.probabilityOfPrecipitation?.value||0})),alerts:(al?.features||[]).slice(0,3).map(a=>({event:str(a.properties.event,80),headline:str(a.properties.headline,200)}))};keep();return C[k]}catch{return h?{...h,old:'From '+ago(h.t)}:null}finally{delete busy[k]}})();
}
export const wxIcon=f=>/thunder|storm|rain|shower|drizzle/i.test(f||'')?'rain':/snow|flurr|sleet|ice/i.test(f||'')?'snow':/fog|haze|smoke/i.test(f||'')?'fog':/cloud|overcast/i.test(f||'')&&!/partly|mostly sunny/i.test(f||'')?'cloud':/partly|mostly sunny/i.test(f||'')?'part':'sun';
export async function parkAlerts(id){const code={sequ:'seki',kica:'seki'}[id]||id,k='pa'+code,h=C[k];if(h&&Date.now()-h.t<6*36e5)return h.L;if(HOSTED||!navigator.onLine||!SET.nps)return h?.L||[];try{const j=await grab(`https://developer.nps.gov/api/v1/alerts?parkCode=${code}&limit=10&api_key=${encodeURIComponent(SET.nps)}`);C[k]={t:Date.now(),L:(j.data||[]).map(a=>({t:str(a.title,200),d:str(a.description,600),c:str(a.category,30),u:/^https:\/\//.test(a.url||'')?a.url:''}))};keep();return C[k].L}catch{return h?.L||[]}}
