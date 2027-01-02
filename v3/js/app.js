// Wayside. Where each address goes, and the frame around every page.
import {html,render,useState,useEffect,useRef} from './vendor/preact.js';
import {S,start,signIn,CLOUD,HOSTED,who,emit} from './store.js';
import {roadsReady} from './lib/roads.js';
import {setAreas} from './lib/sky.js';
import {setNow} from './lib/util.js';
import {Mark,Ic,Toast,useStore,cx,go,Btn} from './ui.js';
import {paint} from './theme.js';
import {nowTrip} from './life.js';
import {Finder} from './find.js';
import {Home} from './pages/home.js';
import {Parks,Park} from './pages/parks.js';
import {BigMap} from './pages/map.js';
import {Trips,Trip,New} from './pages/trips.js';
import {Lost} from './pages/lost.js';
import {Night} from './pages/night.js';
import {Drives} from './pages/drives.js';
import {Book} from './pages/book.js';
import {Glove,Settings,Credits,Replay,Poster} from './pages/more.js';
import {serve} from './offline.js';
paint();
const parse=()=>{const [p,q]=location.hash.replace(/^#\/?/,'').split('?'),a=p.split('/').map(decodeURIComponent);return {a,q:Object.fromEntries(new URLSearchParams(q||'')),key:p}};
const R={'':()=>html`<${Home}/>`,map:r=>html`<${BigMap} q=${r.q}/>`,parks:r=>html`<${Parks} q=${r.q}/>`,park:r=>html`<${Park} key=${r.a[1]} id=${r.a[1]} q=${r.q}/>`,trips:()=>html`<${Trips}/>`,trip:r=>html`<${Trip} key=${r.a[1]} id=${r.a[1]} tab=${r.a[2]} sub=${r.a[3]}/>`,new:r=>html`<${New} key=${r.q.past||''} q=${r.q}/>`,lost:()=>html`<${Lost}/>`,night:()=>html`<${Night}/>`,drives:r=>html`<${Drives} q=${r.q}/>`,book:r=>html`<${Book} tab=${r.a[1]||'days'} sub=${r.a[2]}/>`,glove:()=>html`<${Glove}/>`,settings:()=>html`<${Settings}/>`,credits:()=>html`<${Credits}/>`,replay:r=>html`<${Replay} id=${r.a[1]}/>`,poster:r=>html`<${Poster} id=${r.a[1]}/>`};
const NAV=[['','Home','home'],['map','Map','map'],['parks','Parks','parks'],['trips','Trips','trips'],['book','Field book','book']],UNDER={park:'parks',trip:'trips',new:'trips',replay:'trips',poster:'trips',lost:'',night:'',drives:'map'},TITLE={map:'Map',parks:'Parks',trips:'Trips',book:'Field book',lost:'Get lost',night:'Dark weekends',drives:'Scenic drives',glove:'Glovebox',settings:'Settings',new:'New trip',credits:'Credits'};
function App(){
  useStore();const [r,setR]=useState(parse),[find,setFind]=useState(false),[,re]=useState(0),pos=useRef({}),last=useRef(location.hash),main=useRef();
  useEffect(()=>{const f=()=>{pos.current[last.current]=scrollY;const same=last.current.split('?')[0]===location.hash.split('?')[0];last.current=location.hash;const n=parse();setR(n);if(!same){const back=f.pop&&pos.current[location.hash];f.pop=false;requestAnimationFrame(()=>scrollTo(0,back||0))}},p=()=>{f.pop=true;setTimeout(()=>f.pop=false,80)},k=e=>{if((e.key==='k'&&(e.metaKey||e.ctrlKey))||e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)&&!document.querySelector('dialog[open]')){e.preventDefault();setFind(true)}};addEventListener('hashchange',f);addEventListener('popstate',p);addEventListener('keydown',k);
    roadsReady().then(()=>{emit();re(n=>n+1)}).catch(()=>{});fetch(new URL('../map/areas.json',import.meta.url)).then(r=>r.json()).then(a=>{setAreas(a);re(n=>n+1)}).catch(()=>{});return ()=>{removeEventListener('hashchange',f);removeEventListener('popstate',p);removeEventListener('keydown',k)}},[]);
  const p=r.a[0]||'',V=R[p]||R[''],on=UNDER[p]??p,full=p==='map'||p==='replay';useEffect(()=>{document.title=(TITLE[p]?TITLE[p]+' · ':'')+'Wayside'},[p]);
  const bad=!/^(All changes saved|Saving|Connecting|Saved on this device|Sign in to share|)$/.test(S.sync);
  return html`<div class=${cx('app','at-'+(p||'home'),full&&'full')}><a class="skip" href="#main" onClick=${e=>{e.preventDefault();document.querySelector('main')?.focus()}}>Skip to the page</a><header class="top"><a class="logo" href="#/" aria-label="Wayside, home"><${Mark}/><span>Wayside</span></a><nav aria-label="Main">${NAV.map(([k,n,i])=>html`<a href=${'#/'+k} aria-current=${on===k?'page':undefined}><${Ic} n=${i} s=${22}/><span>${k===''&&nowTrip()?'Today':n}</span></a>`)}</nav><div class="tools"><button type="button" class="ib" aria-label="Search" onClick=${()=>setFind(true)}><${Ic} n="search"/></button><a class="ib" href="#/glove" aria-label="Glovebox"><${Ic} n="bag"/></a>${CLOUD&&!S.user?html`<button type="button" class="btn sm lite" onClick=${signIn}>Sign in</button>`:html`<a class="me" href="#/settings" aria-label="Settings">${who()?who()[0].toUpperCase():html`<${Ic} n="gear" s=${18}/>`}</a>`}</div></header>
    ${(bad||S.up>0)&&html`<p class="syn" role="status">${S.up>0?`${S.up} ${S.up===1?'photo or paper':'photos and papers'} still to share. `:''}${bad?S.sync:''}</p>`}
    ${S.ready?html`<div ref=${main} class="body">${V(r)}</div>`:html`<div class="body"></div>`}
    ${!full&&html`<footer class="foot"><div class="wrap"><${Mark} s=${30}/><p>Parks, the roads between them, and time to get lost.</p><nav><a href="#/lost">Get lost</a><a href="#/drives">Scenic drives</a><a href="#/night">Dark weekends</a><a href="#/glove">Glovebox</a><a href="#/settings">Settings</a><a href="#/credits">Credits</a></nav></div></footer>`}
    ${find&&html`<${Finder} close=${()=>setFind(false)}/>`}<${Toast}/></div>`;
}
const t=new URLSearchParams(location.search).get('now');if(t&&/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(t)){const d=new Date(t)-Date.now();setInterval(()=>setNow(Date.now()+d),1000);setNow(Date.now()+d)}
render(html`<${App}/>`,document.getElementById('app'));start();serve();
