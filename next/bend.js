// The turning page: a sheet of paper that lifts, bends, catches the light and lands. Drawn in WebGL over the book, which lies still underneath.
// A sheet is worked out from its spine outward. Each strip leans a little more or less than the one before it, and the strips add up to the curve.
class Bend{
  constructor(cv){
    const g=this.g=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true})||cv.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});if(!g)throw Error('no gl');this.cv=cv;
    const sh=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(o));return o},pr=(v,f)=>{const p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,v));g.attachShader(p,sh(g.FRAGMENT_SHADER,f));g.bindAttribLocation(p,0,'a');g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error('link');const u={};for(let i=0;i<g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i++){const n=g.getActiveUniform(p,i).name;u[n]=g.getUniformLocation(p,n)}return {p,u}};
    const V=`attribute vec3 a;attribute vec3 n;attribute vec2 t;uniform vec2 R;uniform vec2 O;uniform vec2 C;uniform float D;varying vec2 T;varying vec3 N;varying vec3 P;
      void main(){float k=D/(D-a.z);vec2 s=(O+a.xy-C)*k+C;gl_Position=vec4((s.x/R.x*2.-1.)/1.,1.-s.y/R.y*2.,-a.z/D*.9,1.);T=t;N=n;P=a;}`;
    this.page=pr(V,`precision highp float;uniform sampler2D F;uniform sampler2D B;uniform float M;uniform float H;uniform float S;uniform float back;varying vec2 T;varying vec3 N;varying vec3 P;
      void main(){vec3 n=normalize(N);bool f=M>0.?!gl_FrontFacing:gl_FrontFacing;if(!f)n=-n;vec2 uf=M>0.?T:vec2(1.-T.x,T.y),ub=M>0.?vec2(1.-T.x,T.y):T;vec4 c=f?texture2D(F,uf):texture2D(B,ub);vec4 o=f?texture2D(B,ub):texture2D(F,uf);
      if(!f&&back>.5)c=vec4(mix(vec3(.972,.945,.88),texture2D(F,uf).rgb,.07),1.);
      vec3 L=normalize(vec3(-.35,-.45,1.));float d=max(dot(n,L),0.)/L.z;float up=abs(n.x);
      // light comes through the sheet when it stands up
      vec3 q=c.rgb*mix(1.,.55+.5*d,1.)+o.rgb*.07*up*(1.-S);float sp=pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),38.)*.13*up;q+=sp;
      q*=1.-.22*exp(-T.x*16.)*(1.-S);gl_FragColor=vec4(min(q,1.),1.);}`);
    this.shade=pr(`attribute vec3 a;uniform vec2 R;varying vec2 P;void main(){P=a.xy;gl_Position=vec4(a.x/R.x*2.-1.,1.-a.y/R.y*2.,0.,1.);}`,`precision highp float;varying vec2 P;uniform vec4 E;uniform float K;uniform float Z;
      void main(){float d=max(max(E.x-P.x,P.x-E.y),0.);float in1=step(d,.01);float a=K*exp(-d/max(Z,1.))*mix(1.,.8,in1);gl_FragColor=vec4(0.,0.,0.,a);}`);
    const NX=this.NX=56,NY=this.NY=12,I=[];for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){const a=y*(NX+1)+x,b=a+1,c=a+NX+1,d=c+1;I.push(a,b,c,b,d,c)}this.cnt=I.length;this.v=new Float32Array((NX+1)*(NY+1)*8);this.vb=g.createBuffer();this.ib=g.createBuffer();g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,this.ib);g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),g.STATIC_DRAW);this.qb=g.createBuffer();
    this.tx=[g.createTexture(),g.createTexture()];cv.addEventListener('webglcontextlost',e=>{e.preventDefault();this.lost=true});
  }
  set(i,src){const g=this.g;g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,this.tx[i]);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);if(src)g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,src);else g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array([251,246,232,255]));const two=!!g.texStorage2D&&!!src;for(const [k,v] of [[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_MIN_FILTER,two?g.LINEAR_MIPMAP_LINEAR:g.LINEAR]])g.texParameteri(g.TEXTURE_2D,k,v);if(two)g.generateMipmap(g.TEXTURE_2D)}
  // t: how far the page has gone, 0 to 1. dir: 1 turns toward the left, -1 back again. y0: the corner that leads, 0 top to 1 bottom
  draw({t,dir,w,h,x,y,stiff,lead=.85,back=false,two=true,curl=1}){
    const g=this.g,{NX,NY,v}=this,W=this.cv.clientWidth,H=this.cv.clientHeight,px=Math.min(2,devicePixelRatio||1);if(this.lost)return;
    if(this.cv.width!==Math.round(W*px)||this.cv.height!==Math.round(H*px)){this.cv.width=Math.round(W*px);this.cv.height=Math.round(H*px)}
    let q=0,tip=0,tz=0,lo=1e9,hi=-1e9;const ds=w/NX;
    for(let j=0;j<=NY;j++){
      const fy=j/NY,lag=stiff?0:((fy-lead)**2*1.15-.28)*.17*Math.sin(Math.PI*t),T=Math.max(0,Math.min(1,t-lag)),A=Math.PI*(T<.5?2*T*T*.96+.04*T:1-(2*(1-T)*(1-T)*.96+.04*(1-T)));
      // The free edge is pulled ahead while it lifts, then drags behind as the page falls
      const c=stiff?0:curl*(1.9*Math.sin(Math.PI*Math.min(1,T*1.55))*(1-T)**.8-1.05*Math.sin(Math.PI*Math.max(0,(T-.42)/.58))*T);let X=0,Z=0;
      for(let i=0;i<=NX;i++){const s=i/NX;let a=A+c*(s**1.5-.42)*(c<0?1-.25*s:1);a+=stiff?0:.05*curl*Math.sin(s*7-T*9)*Math.sin(Math.PI*T)*s;a=Math.max(0,Math.min(Math.PI,a));if(i){X+=Math.cos(a)*ds;Z+=Math.sin(a)*ds}const o=(j*(NX+1)+i)*8;v[o]=X*dir;v[o+1]=fy*h;v[o+2]=Math.max(0,Z)+.4;v[o+3]=-Math.sin(a)*dir;v[o+4]=0;v[o+5]=Math.cos(a);v[o+6]=s;v[o+7]=fy;if(j===NY>>1){lo=Math.min(lo,X*dir);hi=Math.max(hi,X*dir);if(i===NX){tip=X*dir;tz=Z}}}
    }
    g.viewport(0,0,this.cv.width,this.cv.height);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.disable(g.DEPTH_TEST);g.disable(g.CULL_FACE);
    // shadow on the pages below, softer the higher the sheet is
    const zz=Math.max(tz,0),K=.42*Math.sin(Math.PI*Math.min(1,Math.max(0,t)))**.6,L=x-(two?w:0),Rr=x+w;g.useProgram(this.shade.p);g.bindBuffer(g.ARRAY_BUFFER,this.qb);g.bufferData(g.ARRAY_BUFFER,new Float32Array([L,y,0,Rr,y,0,L,y+h,0,Rr,y+h,0]),g.DYNAMIC_DRAW);for(let i=0;i<3;i++)g.disableVertexAttribArray(i);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,3,g.FLOAT,false,0,0);g.uniform2f(this.shade.u.R,W,H);g.uniform4f(this.shade.u.E,x+lo+zz*.12,x+hi+zz*.12,0,0);g.uniform1f(this.shade.u.K,K);g.uniform1f(this.shade.u.Z,8+zz*.42);g.drawArrays(g.TRIANGLE_STRIP,0,4);
    const p=this.page;g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.useProgram(p.p);g.bindBuffer(g.ARRAY_BUFFER,this.vb);g.bufferData(g.ARRAY_BUFFER,v,g.DYNAMIC_DRAW);const an=g.getAttribLocation(p.p,'n'),at=g.getAttribLocation(p.p,'t');g.enableVertexAttribArray(0);g.vertexAttribPointer(0,3,g.FLOAT,false,32,0);g.enableVertexAttribArray(an);g.vertexAttribPointer(an,3,g.FLOAT,false,32,12);g.enableVertexAttribArray(at);g.vertexAttribPointer(at,2,g.FLOAT,false,32,24);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,this.ib);
    g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.tx[0]);g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,this.tx[1]);g.uniform1i(p.u.F,0);g.uniform1i(p.u.B,1);g.uniform2f(p.u.R,W,H);g.uniform2f(p.u.O,x,y);g.uniform2f(p.u.C,W/2,H*.46);g.uniform1f(p.u.D,Math.max(1500,w*3.2));g.uniform1f(p.u.M,dir);g.uniform1f(p.u.S,stiff?1:0);g.uniform1f(p.u.back,back?1:0);g.drawElements(g.TRIANGLES,this.cnt,g.UNSIGNED_SHORT,0);
  }
  clear(){const g=this.g;g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)}
  end(){this.g.getExtension('WEBGL_lose_context')?.loseContext()}
}
// A soft rustle, made on the spot from filtered noise
class Rustle{
  constructor(){const C=window.AudioContext||window.webkitAudioContext;this.c=C?new C():null}
  play(ms,thud){const c=this.c;if(!c)return;c.resume?.();const n=Math.floor(c.sampleRate*ms/1000),b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);let v=0;for(let i=0;i<n;i++){const t=i/n;v=v*.5+(Math.random()*2-1)*.5;d[i]=v*(Math.sin(Math.PI*t)**1.6*(.55+.45*Math.sin(t*41+Math.sin(t*17)*3))+(t>.86?Math.sin((t-.86)/.14*Math.PI)*.9:0))}const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=b;f.type='bandpass';f.frequency.setValueAtTime(thud?900:2600,c.currentTime);f.frequency.linearRampToValueAtTime(thud?400:1500,c.currentTime+ms/1000);f.Q.value=.6;g.gain.value=thud?.22:.13;s.connect(f);f.connect(g);g.connect(c.destination);s.start()}
  tap(){const c=this.c;if(!c)return;const o=c.createOscillator(),g=c.createGain(),t=c.currentTime;o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(55,t+.07);g.gain.setValueAtTime(.16,t);g.gain.exponentialRampToValueAtTime(.001,t+.1);o.connect(g);g.connect(c.destination);o.start();o.stop(t+.11)}
}
