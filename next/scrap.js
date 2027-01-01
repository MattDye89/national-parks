// Everything that makes a book page look put together by hand: prints, tape, ink stamps, signs, tags and the land along the bottom of the page.
PBF.h=(s,w=600)=>`${w} ${s}px Caveat,"Bradley Hand","Segoe Print",cursive`;
// What each kind of country looks like: its color, its ink and the wash behind a print
const THM={coast:['#2f7f8c','#1f5d73','#cfe3df'],forest:['#4f7d4a','#2f5c3a','#d5e2c6'],desert:['#b9623c','#8f3f2a','#f3d9b4'],mountain:['#4d6b86','#34506b','#d6e0e4'],plains:['#9a7b2f','#6f5a1e','#f0e3b4'],town:['#8a4433','#6b3328','#f0dcc4']},THP={};
for(const [t,k] of Object.entries({coast:'acad bisc chis drto ever indu isro olym voya redw',forest:'cong cuva grsm hosp maca neri sequ shen kica',desert:'arch brca cany care deva grca jotr zion bibe cave chir gumo pefo pinn sagu whsa meve grsa blca',mountain:'crla glac grte grba lavo mora noca romo yose yell',plains:'badl thro wica',town:'jeff'}))for(const x of k.split(' '))THP[x]=t;
const thOf=(d,was)=>{for(const e of d.es)for(const k of e.parks)if(THP[k])return THP[k];for(const p of d.n){if(p.c==='beach')return 'coast';if(p.c==='state')return 'forest'}const q=d.S.find(p=>p.lat!=null);if(q){const k=Object.keys(PARKS).map(k=>[crow(PARKS[k],q),k]).sort((a,b)=>a[0]-b[0])[0];if(k[0]<160)return THP[k[1]]||'mountain';if(q.lon>-104&&q.lon<-94)return 'plains'}return was||'town'};
// The land runs along the bottom of every page of a day, drawn from one continuous line so it carries over from page to page
function pbLandLine(c,W,H,th,n){
  const col=THM[th][0],x0=-PBB,x1=W+PBB,bot=H+PBB,hh=H*.085,at=(x,a,b,s)=>Math.sin((x+n*W)/W*a+s)*b;c.save();c.fillStyle=col;
  const layer=(al,base,f)=>{c.globalAlpha=al;c.beginPath();c.moveTo(x0,bot);for(let x=x0;x<=x1;x+=4)c.lineTo(x,H-base-f(x));c.lineTo(x1,bot);c.fill()};
  if(th==='coast'){for(let i=0;i<3;i++)layer(.09,hh*(.75-i*.22),x=>at(x,26+i*7,2.6,i*2)+at(x,9,2,i))}
  else if(th==='desert'){const mesa=x=>{const q=((x+n*W)/W*2.3+.4)%1;return q<.16?0:q<.2?(q-.16)/.04*hh*.5:q<.42?hh*.5:q<.48?hh*.32:q<.6?hh*.32*(1-(q-.48)/.12):0};layer(.1,hh*.5,mesa);layer(.1,hh*.28,x=>at(x,7,hh*.14,1))}
  else if(th==='mountain'){const pk=(x,s,a)=>{const q=((x+n*W)/W*s)%1;return Math.abs(q-.5)*-2*a+a+((x*7|0)%3)};layer(.09,hh*.3,x=>Math.max(pk(x,2.7,hh*.9),pk(x+60,4.1,hh*.6)));layer(.1,hh*.18,x=>pk(x+30,5.3,hh*.4))}
  else if(th==='forest'){const tr=(x,s,a)=>{const q=((x+n*W)/s)%1,i=Math.floor((x+n*W)/s);return (1-Math.abs(q-.5)*2)*a*(.55+((i*37)%10)/22)};layer(.08,hh*.45,x=>tr(x,17,hh*.75));layer(.1,hh*.22,x=>tr(x+8,13,hh*.6))}
  else if(th==='plains'){layer(.1,hh*.4,x=>at(x,5,hh*.16,0));c.globalAlpha=.16;c.strokeStyle=col;c.lineWidth=.9;c.lineCap='round';for(let x=x0;x<x1;x+=5){const a=((x*13|0)%7-3)*.9,y=H-hh*.4-at(x,5,hh*.16,0)+2;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+a*.3,y-6,x+a,y-9-((x*31|0)%6));c.stroke()}}
  else{layer(.11,hh*.32,()=>0);c.globalAlpha=.3;c.fillStyle='#fffaf0';for(let x=x0+((n*17)%30);x<x1;x+=30)c.fillRect(x,H-hh*.17,15,1.6)}
  c.restore();
}
/* ---------- things laid on the page ---------- */
// In the slideshow each of these is kept apart, so it can land on the page by itself. In print it's drawn where it lies.
function pbPop(c,o,fn){
  if(PBN.live){PBN.pops.push({...o,fn});return}
  c.save();c.translate(o.x+o.w/2,o.y+o.h/2);c.rotate(o.r||0);c.translate(-o.w/2,-o.h/2);if(!o.ink){const k=Math.hypot(c.getTransform().a,c.getTransform().b);c.save();c.shadowColor='#2d1f1466';c.shadowBlur=7*k;c.shadowOffsetY=2.4*k;c.fillStyle='#fffaf0';c.fillRect(0,0,o.w,o.h);c.restore()}fn(c);c.restore();
}
// A print with a white edge. A caption is written along the bottom.
const prPad=(b,cap)=>cap?b+14:b;
function pbPrint(c,m,p,[x,y,w,h],{r=0,b=5,cap=p.cap,hold=''}={}){
  const q=cap&&w>80?prPad(b,cap):b;pbPop(c,{x,y,w,h,r,ph:p.id,cap:p.cap||'',m},g=>{g.fillStyle='#fffcf4';g.fillRect(0,0,w,h);pbFill(g,m,b,b,w-2*b,h-b-q);if(q>b)pbT(g,pbCut(cap,PBF.h(13.5),w-2*b-4),w/2,h-b-.5,PBF.h(13.5),'#3d3428','center')});
  if(hold==='tape'){const tw=Math.min(46,w*.36);pbTape(c,x+w/2-tw/2+Math.sin(r)*h/2,y-7+(1-Math.cos(r))*h/2,tw,r+(r>0?-.06:.05))}
  if(hold==='clips')for(const s of [-1,1]){const cx=x+w/2+s*w*.43,cy=y+h/2-h*.44;pbTape(c,cx-15,cy-6,30,s*.75)}
}
function pbTape(c,x,y,w,r,col='#f6d98acc'){pbPop(c,{x,y,w,h:14,r,ink:1,near:1},g=>{g.fillStyle=col;g.beginPath();g.moveTo(0,0);g.lineTo(w,0);for(let i=0;i<5;i++)g.lineTo(w-(i%2?0:2.2),2.8*i+1.4);g.lineTo(w,14);g.lineTo(0,14);for(let i=4;i>=0;i--)g.lineTo(i%2?0:2.2,2.8*i+1.4);g.fill();g.fillStyle='#ffffff30';g.fillRect(3,2,w-6,3)})}
// Ink that didn't take evenly
function pbInk(c,w,h,seed,fn){const t=c.getTransform(),k=Math.max(.2,Math.hypot(t.a,t.b)),v=document.createElement('canvas');v.width=Math.ceil(w*k);v.height=Math.ceil(h*k);const g=v.getContext('2d');g.scale(k,k);fn(g);g.globalCompositeOperation='destination-out';const R=bkR(seed+'ink');for(let i=0;i<w*h/26;i++){g.globalAlpha=.25+R()*.65;g.beginPath();g.arc(R()*w,R()*h,R()**3*1.5+.15,0,7);g.fill()}const a=R()*6,gr=g.createLinearGradient(w/2+Math.cos(a)*w/2,h/2+Math.sin(a)*h/2,w/2,h/2);gr.addColorStop(0,'#0009');gr.addColorStop(1,'#0000');g.globalAlpha=.7;g.fillStyle=gr;g.fillRect(0,0,w,h);c.drawImage(v,0,0,w,h)}
function pbArcT(c,t,cx,cy,r,mid,f,col,inv){c.font=f;c.fillStyle=col;c.textAlign='center';c.textBaseline='alphabetic';const W=[...t].map(x=>c.measureText(x).width+.9),all=W.reduce((a,b)=>a+b,0),s=inv?-1:1;let a=mid-s*all/r/2;[...t].forEach((x,i)=>{a+=s*W[i]/r/2;c.save();c.translate(cx+Math.cos(a)*r,cy+Math.sin(a)*r);c.rotate(a+(inv?-1:1)*Math.PI/2);c.fillText(x,0,0);c.restore();a+=s*W[i]/r/2})}
// A round stamp with a place and a date, like the ones at a visitor center desk
function pbStamp(c,x,y,s,r,{top,mid,bot='',col}){pbPop(c,{x,y,w:s,h:s,r,ink:1,thud:1},g=>pbInk(g,s,s,top+mid,q=>{const R=s/2-1.6,fs=Math.min(s*.105,(R*2.5)/Math.max(8,top.length)*1.9);q.strokeStyle=col;q.lineWidth=s*.022;q.beginPath();q.arc(s/2,s/2,R,0,7);q.stroke();q.lineWidth=s*.011;q.beginPath();q.arc(s/2,s/2,R-s*.165,0,7);q.stroke();pbArcT(q,top.toUpperCase(),s/2,s/2,R-s*.125,-Math.PI/2,PBF.b(fs,700),col);if(bot)pbArcT(q,bot.toUpperCase(),s/2,s/2,R-s*.045,Math.PI/2,PBF.b(Math.min(s*.085,fs),700),col,true);const L=mid.split('\n');L.forEach((l,i)=>{const z=i===0?s*.2:s*.125;pbT(q,l,s/2,s/2+(L.length>1?(i?s*.16:s*.02):s*.07),PBF.b(z,700),col,'center')})}))}
// A wooden sign with routed letters
function pbSign(g,w,h,t,f,{col='#6b4a33',arrow=false}={}){g.fillStyle=col;if(arrow){g.beginPath();g.moveTo(3,0);g.lineTo(w-h*.45,0);g.lineTo(w,h/2);g.lineTo(w-h*.45,h);g.lineTo(3,h);g.quadraticCurveTo(0,h,0,h-3);g.lineTo(0,3);g.quadraticCurveTo(0,0,3,0);g.fill()}else{pbRR(g,0,0,w,h,4);g.fill()}g.save();g.clip();g.globalAlpha=.16;g.strokeStyle='#000';g.lineWidth=.7;const R=bkR(t+w);for(let y=3;y<h;y+=4+R()*3){g.beginPath();g.moveTo(0,y);g.bezierCurveTo(w*.3,y+(R()-.5)*5,w*.7,y+(R()-.5)*5,w,y);g.stroke()}g.restore();if(!arrow){g.strokeStyle='#f0dcae';g.globalAlpha=.75;g.lineWidth=1;pbRR(g,3.500,3.500,w-7,h-7,2.500);g.stroke();g.globalAlpha=1}}
const pbSignT=(g,t,x,y,f,al='center')=>{pbT(g,t,x,y+1,f,'#2b1a0f99',al);pbT(g,t,x,y,f,'#f8e6bb',al)};
// The edge of a sheet that was torn, not cut
function pbTorn(c,x0,x1,y,down,col,seed){const R=bkR(seed+'torn'),P=[];let v=0;for(let x=x0;x<=x1;x+=5){v=v*.7+(R()-.5)*5;P.push([x,y+v])}for(const [o,f] of [[-3.5,'#fffdf7'],[0,col]]){c.fillStyle=f;c.beginPath();c.moveTo(x0,down);for(const [x,z] of P)c.lineTo(x,z+o*(.6+Math.abs(Math.sin(x))*.7)*(o?1:0));c.lineTo(x1,down);c.fill()}}
function pbTornV(c,y0,y1,x,right,col,seed){const R=bkR(seed+'torn'),P=[];let v=0;for(let y=y0;y<=y1;y+=5){v=v*.7+(R()-.5)*5;P.push([x+v,y])}for(const [o,f] of [[-3.5,'#fffdf7'],[0,col]]){c.fillStyle=f;c.beginPath();c.moveTo(right,y0);for(const [z,y] of P)c.lineTo(z+o*(.6+Math.abs(Math.sin(y))*.7)*(o?1:0),y);c.lineTo(right,y1);c.fill()}}
// A colored wash with the land on it, behind a print
function pbWash(c,x,y,w,h,th,seed){c.save();c.beginPath();c.rect(x,y,w,h);c.clip();const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,THM[th][2]);g.addColorStop(1,'#fbf3df');c.fillStyle=g;c.fillRect(x,y,w,h);const R=bkR(seed+'wash');c.strokeStyle=THM[th][0];c.globalAlpha=.16;c.lineWidth=.8;const cx=x+w*(.2+R()*.6),cy=y+h*(.2+R()*.6),a=R()*6;for(let i=1;i<17;i++){c.beginPath();for(let t=0;t<=6.3;t+=.1){const q=i*w*.055*(1+.16*Math.sin(t*3+a)+.09*Math.sin(t*5+a*2)+.05*Math.sin(t*2+i*.3)),X=cx+Math.cos(t)*q,Y=cy+Math.sin(t)*q*.8;t?c.lineTo(X,Y):c.moveTo(X,Y)}c.closePath();c.stroke()}c.restore()}
/* ---------- words that run around the pictures ---------- */
// Lays text into one column after another. A picture goes in beside the sentence that talks about it.
class PbFlow{
  constructor(tx,anch,marks,f,lh,minW){tx=tx.replace(/\r/g,'').replace(/[ \t\u00a0]+/g,' ');Object.assign(this,{tx,f,lh,A:anch,M:marks,t:0,side:0,T:[]});let br=0;for(const m of tx.matchAll(/\n|[^\s]+/g)){if(m[0]==='\n'){br++;continue}let w=m[0],i=m.index,g=0;while(pbW(w,f)>minW){let n=w.length-1;while(n>1&&pbW(w.slice(0,n),f)>minW)n--;this.T.push({w:w.slice(0,n),i,br:g?0:br,g});w=w.slice(n);i+=n;g=1;br=0}this.T.push({w,i,br:g?0:br,g});br=0}}
  get more(){return this.t<this.T.length}
  size(p,w,h,flt){const r=Math.max(.45,Math.min(2.6,pbR.get(p.id))),b=5,cp=p.cap?14:0;let iw=(flt?w*(r<1?.37:.47):w*(r<1?.66:.95))-2*b,ih=iw/r;const mx=(flt?h*.62:h*.5);if(ih>mx){ih=mx;iw=ih*r}return [iw+2*b,ih+2*b+cp]}
  col([X,Y,w,h],flt){
    const {T,f,lh}=this,L=[],P=[];let y=0,fl=null,words=0;
    while(this.t<T.length){
      const k=T[this.t];if(k.br>1&&y>0){y+=lh*.55;k.br=1}let ax=0,aw=w;if(fl&&y<fl.y2-3){aw=w-fl.w-13;if(fl.left)ax=fl.w+13}else fl=null;
      let j=this.t,s='';while(j<T.length&&(j===this.t||!T[j].br)){const q=s?s+(T[j].g?'':' ')+T[j].w:T[j].w;if(s&&pbW(q,f)>aw)break;s=q;j++}
      const end=T[j-1].i+T[j-1].w.length;
      if(this.A.length&&this.A[0].i<=end&&!fl){const p=this.A[0].p,[pw,ph]=this.size(p,w,h,flt);if(y+ph<=h){this.A.shift();const left=flt?this.side++%2===1:false,x=flt?left?0:w-pw:(w-pw)*(this.side++%2?.85:.15);P.push({p,b:[X+x,Y+y+3,pw,ph],r:(left?-1:1)*(.014+(this.side*37%5)*.005)});if(flt)fl={w:pw,left,y2:y+ph+10};else y+=ph+12;continue}}
      if(y+lh>h)break;L.push({s,x:X+ax,y:Y+y,a:k.i});words+=j-this.t;y+=lh;this.t=j;
    }
    return {L,P,words,y:Math.max(y,fl?fl.y2:0)};
  }
  draw(c,L,col){for(const l of L){const e=l.a+l.s.length;for(const [a,b] of this.M){const p=Math.max(a,l.a),q=Math.min(b,e);if(p>=q)continue;const x0=l.x+pbW(this.tx.slice(l.a,p),this.f),x1=l.x+pbW(this.tx.slice(l.a,q),this.f),y=l.y+this.lh*.34;c.fillStyle='#ffd97d9e';c.beginPath();c.moveTo(x0-2,y+1);c.lineTo(x1+2,y-.6);c.lineTo(x1+1.200,y+this.lh*.52);c.lineTo(x0-1,y+this.lh*.56);c.fill()}pbT(c,l.s,l.x,l.y+this.lh*.74,this.f,col)}}
}
// One of your own sentences that's worth a page to itself
function pbQuote(tx){let best=null;for(const m of String(tx).replace(/\s+/g,' ').matchAll(/[^.!?]+[.!?]+/g)){const s=m[0].trim(),n=s.length;if(n<32||n>130||/[•:]/.test(s))continue;const v=(/!/.test(s)?2:0)+(/\b(best|favou?rite|amazing|beautiful|incredible|never|worst|perfect|stunning|gorgeous|unreal|love[d]?|finally|wow|worth|felt|laugh|magic\w*|quiet|huge|tiny|first)\b/i.test(s)?3:0)+(/\b(I|we|us|our|my)\b/i.test(s)?1:0)-(n>105?1:0);if(v>=3&&(!best||v>best.v))best={v,s}}return best?.s||''}
