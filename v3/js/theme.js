// Light, dark, or whatever the device uses
import {gget,gset} from './lib/util.js';
const mq=matchMedia('(prefers-color-scheme:dark)');export const theme=()=>gget('way3theme')||'light';
export const paint=()=>{const t=theme(),d=t==='dark'||t==='auto'&&mq.matches;document.documentElement.dataset.theme=d?'dark':'light'};
export const setTheme=t=>{gset('way3theme',t);paint();import('./map.js').then(m=>m.restyle())};mq.addEventListener?.('change',()=>{if(theme()==='auto'){paint();import('./map.js').then(m=>m.restyle())}});
