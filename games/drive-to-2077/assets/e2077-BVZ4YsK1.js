import{c as e,i as t,l as n,n as r,r as i,t as a,u as o}from"./post-DIFztkqj.js";var s=(e,t)=>{let n=new e.Color(t);return`vec3(${n.r.toFixed(4)},${n.g.toFixed(4)},${n.b.toFixed(4)})`},c=e=>`${e.PATH_GLSL}
uniform float uS,uWrap,uWrapA;uniform vec4 uCurl; // start, twist rad/m, climb slope, sweep metres
vec3 bend(vec3 p,inout vec3 n){
  float s=-p.z,px=pathX(s),lat=p.x-px,h=p.y,ns=-n.z;vec2 nc=n.xy;
  // the dream remembers the street lower and wider than it was, so that the sky gets in
  {float al=abs(lat);lat+=sign(lat)*4.5*smoothstep(9.58,9.74,al);h=min(h,7.)+max(h-7.,0.)*.56;}
  if(uWrapA>0.){
    float al=abs(lat);lat=sign(lat)*(min(al,7.5)+clamp(al-7.5,0.,26.5)*(1.+1.5*uWrapA)+max(al-34.,0.)*(1.-.4*uWrapA));h=min(h,6.)+max(h-6.,0.)*(1.-.68*uWrapA);
    float th=clamp(lat*uWrap,-3.12,3.12),R=1./uWrap,r=R-h,c=cos(th),sn=sin(th);
    lat=r*sn+(lat-th*R)*c;h=R-r*c;nc=vec2(c*nc.x-sn*nc.y,sn*nc.x+c*nc.y);
  }
  float a=s-uS-uCurl.x;
  if(a>0.){
    float f=clamp((a-10.)/230.,0.,1.);f*=f*(3.-2.*f);
    float al=abs(lat);lat=sign(lat)*(min(al,16.)*(1.+1.15*f)+max(al-16.,0.)*(1.-.2*f));h=min(h,6.)+max(h-6.,0.)*(1.-.35*f);
    float tw=max(a-150.,0.),phi=uCurl.y*(tw-90.*(1.-exp(-tw/90.))),c=cos(phi),sn=sin(phi);const float H=9.;
    vec2 q=vec2(c*lat-sn*(h-H),sn*lat+c*(h-H));nc=vec2(c*nc.x-sn*nc.y,sn*nc.x+c*nc.y);
    float e=1.-exp(-a/100.),Y=uCurl.z*(a-100.*e),m=uCurl.z*e,cb=inversesqrt(1.+m*m),sb=m*cb;
    float X=uCurl.w*sin(.0094*a)*smoothstep(0.,190.,a);
    lat=q.x+X;h=H+q.y*cb+Y;s-=q.y*sb;float ny=nc.y;nc.y=ny*cb+ns*sb;ns=ns*cb-ny*sb;
  }
  n=vec3(nc,-ns);return vec3(px+lat,h,-s);
}
vec3 bend(vec3 p){vec3 n=vec3(0.,1.,0.);return bend(p,n);}
`,l=(e,t)=>{let n=e=>(e/t.LOOP).toFixed(9);return`uniform vec3 uCam,uZen,uUp,uMid,uHor,uSun,uSunC;uniform float uTime,uGold,uFog,uBoost,uQ;uniform sampler2D uNoise;
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
/** soap film: pastel rainbow by optical path x */
vec3 film(float x){return .62+.38*cos(6.28318*(x+vec3(0.,.33,.67)));}
/** the sky without bodies: peach at the rim, lilac, blue, then deep teal night overhead */
vec3 skyBase(vec3 d){
  float e=d.y;vec3 c=mix(uHor,uMid,smoothstep(-.01,.085,e));c=mix(c,uUp,smoothstep(.055,.19,e));c=mix(c,uZen,smoothstep(.13,.40,e));
  float s=max(dot(d,uSun),0.),s2=s*s,s8=s2*s2*s2*s2;
  return c+uSunC*(s8*s2*.20+s8*s8*s8*s8*s2*.22)*(1.-.6*smoothstep(.2,.5,e));
}
/** the sea of clouds far under the street, seen along d (d.y < 0) */
vec3 clouds(vec3 eye,vec3 d){
  float t=(eye.y+70.)/max(-d.y,.012);vec2 p=eye.xz+d.xz*t;
  vec2 w=vec2(p.x*${n(3)},p.y*${n(3)}),w2=vec2(p.x*${n(9)},p.y*${n(9)})+uTime*vec2(.004,.001);
  float lod=log2(1.+t*.004);
  float n=textureLod(uNoise,w+uTime*vec2(.0012,0.),lod*.5).r*.68+textureLod(uNoise,w2,lod).r*.32;
  float n2=textureLod(uNoise,w+uTime*vec2(.0012,0.)+uSun.xz*.022,lod*.5+1.).r*.68+textureLod(uNoise,w2+uSun.xz*.05,lod+1.).r*.32;
  float body=smoothstep(.36,.66,n),lit=clamp(.5+(n-n2)*4.2,0.,1.);
  vec3 gap=mix(uZen,uUp,.30)*.75;
  vec3 top=mix(uUp*.95+uMid*.15,uHor*1.04+vec3(.05,.02,0.),lit*lit*(3.-2.*lit));
  top+=film(n*2.2+t*.0006)*.05;
  vec3 c=mix(gap,top,body);
  return mix(c,skyBase(normalize(vec3(d.x,.012,d.z))),1.-exp(-t*.00075));
}
/** what is seen along d through glass or off water */
vec3 through(vec3 eye,vec3 d){return d.y<-.012?clouds(eye,d):skyBase(d);}
vec3 haze(vec3 c,vec3 v,float dist,float k){return mix(c,skyBase(v)*(1.+uGold*.18),(1.-exp(-max(dist-70.,0.)*uFog))*k);}
`};async function u({THREE:e,core:t,U:n,raw:r,HEAD:i,bendG:a,ADD:o,breathe:c}){let l=new e.Group,u=t.live,d=t.LOOP,f=e.Vector3,p=t.rng(2076),m={transparent:!0,depthWrite:!1,side:e.DoubleSide,blending:e.CustomBlending,blendSrc:e.OneFactor,blendDst:e.OneMinusSrcAlphaFactor,blendSrcAlpha:e.ZeroFactor,blendDstAlpha:e.OneFactor},h=(e,t)=>(e.frustumCulled=!1,e.renderOrder=t,l.add(e),e),g=(t,n={})=>{let r=new e.InstancedBufferGeometry;r.setAttribute(`position`,new e.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)),r.setIndex([0,1,2,0,2,3]);for(let t in n)r.setAttribute(t,new e.InstancedBufferAttribute(n[t][0],n[t][1]));return r.instanceCount=t,r},_=e=>Float32Array.from({length:e*4},p),v=(()=>{let t=[],n=[],r=(e,r,i)=>{let a=t.length/4;for(let n=0;n<=e;n++)for(let a=0;a<=r;a++)t.push(...i(n/e,a/r));for(let t=0;t<e;t++)for(let e=0;e<r;e++){let i=a+t*(r+1)+e,o=i+r+1;n.push(i,o,i+1,i+1,o,o+1)}};for(let e of[1,-1])r(56,16,(t,n)=>{let r=t*2-1;return[Math.sign(r)*Math.abs(r)**1.25,n,0,e]});r(2,40,(e,t)=>[e*2-1,t,1,1]);for(let e of[1,-1])r(2,10,(t,n)=>[t*2-1,n,2,e]);let i=new e.BufferGeometry;return i.setAttribute(`position`,new e.Float32BufferAttribute(new Float32Array(t.length/4*3),3)),i.setAttribute(`a`,new e.Float32BufferAttribute(t,4)),i.setIndex(n),i})(),y=i+`in vec3 vW,vA;in float vSide;uniform float uPhase,uFade;
void main(){
  float u=clamp(vA.x,-1.,1.),v=clamp(vA.y,0.,1.),kind=vA.z,au=abs(u),back=step(0.,vSide);
  vec3 V=normalize(uCam-vW),N=cross(dFdx(vW),dFdy(vW));N*=inversesqrt(max(dot(N,N),1e-18));float nv=abs(dot(N,V));
  float rim=pow(1.-nv,2.),out_=smoothstep(.02,.72,au);
  vec3 c=mix(${s(e,`#6a58c0`)},${s(e,`#11728e`)},smoothstep(.04,.55,au));
  c=mix(c,${s(e,`#2b1f74`)},smoothstep(.55,1.,au));
  c*=(.55+.42*nv)*mix(1.,.62,back);
  c=mix(c,film(nv*1.3+au*.5+v*.2+uTime*.02)*1.05,rim*.5+.06);
  // where the dawn reaches it, along the trailing edge, it warms
  c=mix(c,${s(e,`#ffb68c`)},smoothstep(.45,1.,v)*(1.-out_)*.6);
  float alpha=mix(.94,.70,out_);
  float fw=fwidth(v)*1.5;
  float edge=(exp(-v*19.)*.66+smoothstep(.88-fw,1.,v)*.55+smoothstep(.90,1.,au)*.6)*step(kind,.5);
  // two rows of lamps that run from the heart to the tips
  float row=exp(-pow((v-.46)*9.,2.))+exp(-pow((v-.70)*13.,2.))*.6;
  float dots=pow(.5+.5*cos(au*44.),14.)*row*smoothstep(.10,.16,au)*smoothstep(.78,.55,au);
  float run=.45+.9*pow(.5+.5*sin(au*11.-uTime*1.9+uPhase),3.);
  float spine=exp(-u*u*700.)*smoothstep(.02,.25,v)*smoothstep(1.,.65,v);
  float heart=exp(-u*u*38.-pow((v-.34)*3.2,2.))*(.8+.2*sin(uTime*1.4+uPhase));
  vec3 glow=vec3(1.,.97,.94)*edge+vec3(.80,1.,.96)*(spine*.7+dots*run*1.3)+vec3(1.,.86,.72)*heart*.34;
  if(kind>.5&&kind<1.5){alpha=.85*(1.-v*.8);c=mix(${s(e,`#e8dcff`)},${s(e,`#4fd0d6`)},v);glow=vec3(.8,1.,.95)*pow(.5+.5*sin(v*30.-uTime*4.),8.)*(1.-v);}
  if(kind>1.5){alpha=.9;glow=vec3(1.,.92,.84)*smoothstep(.45,1.,v)*.8;}
  alpha=clamp(alpha+rim*.25,0.,.95);
  // the air between: they sit in the haze of the sky
  float far=smoothstep(170.,560.,distance(vW,uCam))*.45;
  c=mix(c,skyBase(-V),far);
  o=vec4(pk(c)*alpha+pk(glow)*.85,alpha)*uFade;
}`,b=[{at:[34,43,165],rx:20,rz:22,span:52,w:.055,ph:1,from:-1},{at:[-62,62,215],rx:24,rz:34,span:46,w:-.047,ph:3.6,from:1.6},{at:[40,92,300],rx:52,rz:45,span:44,w:.07,ph:5.1,from:5.5}].map(t=>{let i=r(`precision highp float;in vec4 a;uniform mat4 viewMatrix,projectionMatrix,uM;uniform float uTime,uPhase;out vec3 vW,vA;out float vSide;
vec3 shape(float u,float v,float side,float w){
  float au=abs(u);
  float lead=-.38+.17*au+.56*au*au*au-.075*exp(-au*au*55.);
  float chord=.84*pow(max(1.-au,0.),1.75)+.19*max(1.-au,0.)+.012;
  float z=lead+chord*v;
  float body=exp(-u*u*30.)*pow(max(sin(3.14159*clamp(v*.94+.03,0.,1.)),0.),.8);
  float flap=pow(au,1.55)*sin(w-au*1.7-v*.9)*.34+.05*au*au+sin(w-v*2.4)*.018;
  return vec3(u,flap+body*(side>0.?.115:-.065),z);
}
void main(){
  float u=a.x,v=a.y,kind=a.z,side=a.w,w=uTime*1.05+uPhase;vec3 q;
  if(kind<.5)q=shape(u,v,side,w);
  else if(kind<1.5){vec3 root=shape(0.,.96,0.,w);q=root+vec3(u*.014*(1.-v)+sin(w-v*4.2)*v*v*.09,sin(w*.8-v*5.)*v*.09,v*1.25);}
  else {vec3 root=shape(side*.075,.02,1.,w);q=root+vec3(side*(.012*v+.028*sin(v*3.14))+u*.040*(1.-v*.75),-.04*v*v+sin(w)*.012*v,-.23*v);}
  vA=vec3(kind<.5?u:u*.5,v,kind);vSide=side;
  vec4 wp=uM*vec4(q,1.);vW=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;
}`,y,m);return i.uniforms={...n,uM:{value:new e.Matrix4},uPhase:{value:t.ph*2},uFade:{value:1}},t.mesh=h(new e.Mesh(v,i),4),t});await c();let x=h(new e.Mesh(g(420,{h:[_(420),4]}),r(`precision highp float;in vec3 position;in vec4 h;uniform mat4 viewMatrix,projectionMatrix;uniform vec3 uCam;uniform float uTime,uBoost,uWide;out vec2 q;out vec4 vC;
vec3 path(float k,float t){float ph=k*2.39996;
  float az=sin(t*(.045+.006*k)+ph)*(.20+.55*uWide)+sin(t*.021+ph*1.7)*.18+(mod(k,3.)-1.)*.14*uWide;
  float el=.215+.026*k+.055*sin(t*(.062+.005*k)+ph*2.)+.02*sin(t*.17+ph);
  return vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));}
void main(){
  float k=floor(float(gl_InstanceID)/60.),lag=h.x*h.x*9.+h.y*1.2,t=uTime-lag;
  vec3 d=path(k,t),d2=path(k,t-.4),vel=normalize(d-d2),Y=normalize(cross(d,vel));
  float wig=sin(uTime*(3.+h.w*2.)+h.z*40.);
  d=normalize(d+Y*((h.z-.5)*.075*(.3+h.x)+wig*.0016)+cross(Y,d)*(h.w-.5)*.03);
  float len=.0062+.0075*h.w*h.w,wd=len*.30;
  vec3 p=uCam+d*560.+(vel*position.x*len+Y*(position.y*wd+wig*(1.-position.x)*.45*wd))*560.;
  q=position.xy;
  float tw=.6+.4*sin(uTime*1.3+h.y*50.);
  vC=vec4(mix(vec3(1.,.93,.80),mix(vec3(.72,1.,.95),vec3(1.,.74,.86),step(.5,h.z)),step(.55,h.w))*tw*(1.-.55*h.x)*(1.+uBoost*.6),1.);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,`precision highp float;in vec2 q;in vec4 vC;out vec4 o;void main(){float head=exp(-pow((q.x-.55)*3.4,2.)-q.y*q.y*9.);float tail=exp(-q.y*q.y*(10.+22.*(.6-q.x)))*smoothstep(-1.,.55,q.x)*step(q.x,.62);o=vec4(vC.rgb*(head*.75+tail*.30),0.);}`,o)),4);x.material.uniforms.uWide=n.uWide={value:1},await c();let S=(()=>{let t=[],n=[],r=[],i=[],a=[],o=new f,s=new f,c=new f,l=new f(0,1,0),u=new f(1,0,0),d=(e,a,d,f,p)=>{let m=-1;for(let h=0;h<e.length;h++){let g=h/(e.length-1),_=a+(d-a)*g;o.subVectors(e[Math.min(h+1,e.length-1)],e[Math.max(h-1,0)]).normalize(),s.crossVectors(o,Math.abs(o.y)>.9?u:l).normalize(),c.crossVectors(o,s);let v=t.length/3;for(let i=0;i<f;i++){let a=i/f*Math.PI*2,o=Math.cos(a),l=Math.sin(a),u=s.x*o+c.x*l,d=s.y*o+c.y*l,m=s.z*o+c.z*l;t.push(e[h].x+u*_,e[h].y+d*_,e[h].z+m*_),n.push(u,d,m),r.push(p,g)}if(m>=0)for(let e=0;e<f;e++){let t=(e+1)%f;i.push(m+e,v+e,m+t,m+t,v+e,v+t)}m=v}},m=(t,n,r,i,o)=>{let s=t.clone().addScaledVector(n,r*.5).add(new f((p()-.5)*r*.35,(p()-.5)*r*.2,(p()-.5)*r*.35)),c=t.clone().addScaledVector(n,r);if(d(new e.QuadraticBezierCurve3(t,s,c).getPoints(6),i,i*.55,o>1?6:4,0),o===0)a.push(c);else{o===1&&a.push(s);for(let e=0;e<3;e++){let e=n.clone().add(new f((p()-.5)*1.9,(p()-.42)*.9,(p()-.5)*1.9)).normalize();m(c,e,r*(.66+p()*.14),i*.55,o-1)}}};m(new f(0,-4.5,0),new f(.12,1,.05).normalize(),5.2,.75,2);for(let t=0;t<7;t++){let n=t/7*Math.PI*2+p(),r=7+p()*9,i=new f(0,-4.3,0);d(new e.CatmullRomCurve3([i,new f(Math.cos(n)*1.8,-5.5-r*.15,Math.sin(n)*1.8),new f(Math.cos(n+.7)*(1+p()*2),-6-r*.6,Math.sin(n+.7)*2),new f(Math.cos(n+1.5)*2.6*p(),-5-r,Math.sin(n+1.5)*2)]).getPoints(14),.3,.012,3,1)}let h=new e.InstancedBufferGeometry;return h.setAttribute(`position`,new e.Float32BufferAttribute(t,3)),h.setAttribute(`normal`,new e.Float32BufferAttribute(n,3)),h.setAttribute(`k`,new e.Float32BufferAttribute(r,2)),h.setIndex(i),{g:h,ends:a}})();await c();let C=Array.from({length:16},(e,t)=>({s0:(t+.2+p()*.5)*d/16,lat:(t%2?1:-1)*(21+p()*17),h:36+p()*24,sc:.85+p()*.75,turn:p()*6.28,rank:[0,3,7,10,1,12,5,9,2,14,6,11,4,15,8,13][t]}));n.uTree={value:C.map(()=>new e.Vector4)},n.uTreeT={value:C.map(()=>new e.Vector2)},n.uTrees={value:0};let w=`uniform vec4 uTree[16];uniform vec2 uTreeT[16];
vec3 place(int t,vec3 q){vec4 T=uTree[t];float c=cos(uTreeT[t].x),s=sin(uTreeT[t].x);q.xz=mat2(c,s,-s,c)*q.xz;q*=uTreeT[t].y;
  float at=T.z;float y=T.y+sin(uTime*.33+T.z)*1.1;return vec3(pathX(at)+T.x+q.x,y+q.y,-at+q.z);}`,T=h(new e.Mesh(S.g,r(`precision highp float;in vec3 position,normal;in vec2 k;uniform mat4 viewMatrix,projectionMatrix;uniform float uTime;out vec3 vW,vN;out vec2 vK;
${a}${w}
void main(){vec3 w=place(gl_InstanceID,position);vec3 n=normal;float c=cos(uTreeT[gl_InstanceID].x),s=sin(uTreeT[gl_InstanceID].x);n.xz=mat2(c,s,-s,c)*n.xz;vec3 b=bend(w,n);vW=b;vN=n;vK=k;gl_Position=projectionMatrix*viewMatrix*vec4(b,1.);}`,i+`in vec3 vW,vN;in vec2 vK;
void main(){vec3 N=normalize(vN),V=uCam-vW;float dist=length(V);V/=dist;float nv=max(dot(N,V),0.),rim=pow(1.-nv,2.);
  vec3 c;if(vK.x<.5)c=mix(uMid*.55+uUp*.25,uHor*1.05,clamp(dot(N,uSun)*.6+.4+N.y*.25,0.,1.))+film(nv*1.8+vW.y*.05)*rim*.4;
  else {float run=pow(.5+.5*sin(vK.y*16.-uTime*2.2),6.);c=mix(uHor*.9,film(vK.y*1.4),.4)*(.55+run*1.2)*(1.-vK.y*.45);}
  o=vec4(pk(haze(c,-V,dist,.9)),1.);}`,{side:e.DoubleSide})),0),E=S.ends,D=new Float32Array(2080),O=new Float32Array(2080);for(let e=0;e<520;e++){let t=E[e%E.length],n=p()*Math.PI*2,r=p()*2-1,i=Math.sqrt(1-r*r),a=p()**.45*2.5;D.set([t.x+Math.cos(n)*i*a*1.25,t.y+r*a*.72,t.z+Math.sin(n)*i*a*1.25,.3+p()**3*.62],e*4),O.set([p(),p(),r*a/2.5,p()],e*4)}let k=g(520,{b:[D,4],c:[O,4]});for(let e of[`b`,`c`])k.attributes[e].meshPerAttribute=16;let A=h(new e.Mesh(k,r(`precision highp float;in vec3 position;in vec4 b,c;uniform mat4 viewMatrix,projectionMatrix;uniform float uTime;uniform vec3 uCam,uSun;out vec2 q;out vec4 vC;out vec3 vW;
${a}${w}
void main(){
  int t=gl_InstanceID%16;float sw=uTreeT[t].y;
  vec3 p=b.xyz+vec3(sin(uTime*.9+c.x*6.28),sin(uTime*1.3+c.y*6.28),cos(uTime*.7+c.w*6.28))*.14;
  vec3 w=bend(place(t,p));vec3 to=normalize(w-uCam),X=normalize(cross(to,vec3(0.,1.,0.))),Y=cross(X,to);
  float sz=b.w*sw*1.15,an=c.x*6.28+sin(uTime*.6+c.y*9.)*.35;vec2 r=mat2(cos(an),sin(an),-sin(an),cos(an))*position.xy;
  q=position.xy;vW=w;vC=vec4(c.z,c.y,c.w,step(.93,c.x));
  gl_Position=projectionMatrix*viewMatrix*vec4(w+(X*r.x+Y*r.y)*sz,1.);}`,i+`in vec2 q;in vec4 vC;in vec3 vW;
void main(){
  float R=length(q),an=atan(q.y,q.x),petal=.70+.28*abs(cos(an*2.5));if(R>petal)discard;
  vec3 V=uCam-vW;float dist=length(V);V/=dist;
  float top=clamp(vC.x*.9+.5,0.,1.);
  vec3 c=mix(mix(uUp*.85+uMid*.35,vec3(.93,.36,.47),smoothstep(.1,.55,top)),vec3(1.,.77,.66),smoothstep(.5,.95,top));
  c=mix(c,vec3(1.,.94,.90),step(.62,vC.y)*smoothstep(.35,.9,top));
  c+=vec3(1.,.62,.40)*exp(-R*R*7.)*.30+vC.w*vec3(1.,.82,.55)*exp(-R*R*4.)*1.1;
  c=haze(c,-V,dist,.9);
  float a=smoothstep(petal,petal-.28,R)*.94;
  o=vec4(pk(c)*a,a);}`,m)),3);await c();let j=1500,ee=h(new e.Mesh(g(j,{h:[_(j),4]}),r(`precision highp float;in vec3 position;in vec4 h;uniform mat4 viewMatrix,projectionMatrix;uniform vec3 uCam,uUp;uniform float uTime,uBurstT,uSideB;uniform vec3 uBurst;out vec2 q;out vec4 vC;
${a}
void main(){
  int i=gl_InstanceID;vec3 p;float a=1.,sz=.055+.085*h.w*h.w;
  if(i<90){ // the burst: petals thrown from the near miss
    float t=uBurstT;if(t>1.3){gl_Position=vec4(2.,2.,2.,1.);return;}
    vec3 d=vec3((h.x-.5)*2.+uSideB*.7,h.y*1.5-.25,(h.z-.5)*2.4);float sp=(3.+h.w*6.)*(1.-exp(-t*3.))/1.6;
    p=uBurst+normalize(d)*sp+vec3(0.,-t*t*1.2,t*t*6.*h.z);a=smoothstep(1.3,.5,t);sz=.07+.07*h.w;
  } else {
    vec3 box=vec3(54.,19.,120.);p=h.xyz*box+vec3(sin(uTime*.4+h.w*20.)*1.6+uTime*.9,-uTime*(.45+h.w*.7),cos(uTime*.3+h.x*20.)*1.4);
    vec3 c=uCam+vec3(0.,4.,-52.);p=mod(p-c+box*.5,box)-box*.5+c;p.y=mod(p.y-.2,box.y)+.2;
    float ds=distance(p,uCam);a=smoothstep(3.,8.,ds)*smoothstep(64.,36.,ds);
    p=bend(p);
  }
  vec3 to=normalize(p-uCam),X=normalize(cross(to,vec3(0.,1.,0.))),Y=cross(X,to);
  float an=h.w*6.28+uTime*(h.x-.5)*3.,fl=.25+.75*abs(cos(uTime*(1.2+h.y*2.)+h.z*9.));vec2 r=mat2(cos(an),sin(an),-sin(an),cos(an))*(position.xy*vec2(1.,fl*.72));
  q=position.xy;vC=vec4(mix(mix(vec3(1.,.55,.64),vec3(1.,.78,.66),h.y),vec3(1.,.95,.93),step(.74,h.z))*(.75+.55*fl),a);
  gl_Position=projectionMatrix*viewMatrix*vec4(p+(X*r.x+Y*r.y)*sz,1.);}`,i+`in vec2 q;in vec4 vC;void main(){float d=length(vec2(q.x,q.y*(1.+q.x*.35)));float a=smoothstep(1.,.55,d)*vC.a*.92;if(a<.004)discard;o=vec4(pk(vC.rgb*(.9+.25*q.x))*a,a);}`,m)),5);Object.assign(n,{uBurst:{value:new f},uBurstT:{value:9},uSideB:{value:1}});let te=h(new e.Mesh(g(1),r(`precision highp float;in vec3 position;uniform mat4 viewMatrix,projectionMatrix;uniform vec3 uCam,uBurst;uniform float uBurstT;out vec2 q;
void main(){vec3 to=normalize(uBurst-uCam),X=normalize(cross(to,vec3(0.,1.,0.))),Y=cross(X,to);q=position.xy;float R=.5+5.2*(1.-exp(-uBurstT*3.4));gl_Position=projectionMatrix*viewMatrix*vec4(uBurst+(X*q.x+Y*q.y)*R,1.);}`,i+`in vec2 q;uniform float uBurstT;void main(){float R=length(q),a=atan(q.y,q.x);float w=exp(-pow((R-.86)*15.,2.))+exp(-pow((R-.66)*11.,2.))*.35;float k=pow(max(1.-uBurstT/.9,0.),1.6);o=vec4(mix(film(a*.318+R*1.4-uBurstT),vec3(1.,.95,.9),.3)*w*k*.62,0.);}`,o)),6);await c();let ne=new e.Matrix4,re=new e.Matrix4,M=new f,N=new f,P=new f,F=new f,I=new f,L=new f,R=2;return{group:l,setLevel(e){R=e},update(e,r,i,{p:a,f:o,wrap:s,gold:c,dt:l,head:f}){let p=Math.sin(f),m=-Math.cos(f),h=t.clamp((u.aspect-.46)/1.3);n.uWide.value=h,b.forEach((n,i)=>{let o=i===0?1:t.smooth(i===1?1.4:5.4,i===1?2.2:6.2,a);if(n.mesh.visible=o>0,!o)return;n.mesh.material.uniforms.uFade.value=o*(1-s);let c=n.from+n.w*e*(1+.25*u.boost),l=.34+.66*h,d=n.at[1]*(1.12-.12*h),g=n.at[0]*l+n.rx*l*Math.sin(c),_=n.at[2]+n.rz*Math.cos(c);F.set(r.position.x+p*_-m*g,d+7*Math.sin(c*2+n.ph),r.position.z+m*_+p*g);let v=Math.cos(c)*Math.sign(n.w);I.set(v*.42,.8+.12*Math.cos(c*2+n.ph),-.62).normalize(),N.set(-v*.3+.05*Math.sin(e*.3+n.ph),.42,.9).normalize(),P.copy(I).negate(),M.crossVectors(N,P).normalize(),N.crossVectors(P,M).normalize();let y=n.span*.5*(.84+.16*h);L.set(y,y,y),ne.makeBasis(M,N,P).premultiply(re.makeRotationY(-f)).scale(L).setPosition(F),n.mesh.material.uniforms.uM.value.copy(ne)}),x.geometry.instanceCount=Math.min(420,Math.round((150+12*a)*[.5,.75,1][R]));let g=7+a*.42,_=i.s-90,v=0;for(let r of C){let a=r.s0+d*Math.ceil((_-r.s0)/d),o=r.rank<g&&a-i.s<[330,430,560][R]?t.clamp(g-r.rank)*t.clamp(([330,430,560][R]-(a-i.s))/90):0;o<=0||(n.uTree.value[v].set(r.lat,r.h,a,0),n.uTreeT.value[v].set(r.turn+e*.02,r.sc*o),v++)}n.uTrees.value=v,T.geometry.instanceCount=v,A.geometry.instanceCount=8320,T.visible=A.visible=v>0;for(let e=v;e<16;e++)n.uTreeT.value[e].set(0,0);ee.geometry.instanceCount=90+Math.min(1410,Math.round((260+52*a+500*s)*[.45,.7,1][R])),n.uBurstT.value=u.close,te.visible=u.close<.9;let y=Math.cos(i.yaw),S=-Math.sin(i.yaw);n.uSideB.value=u.closeSide,n.uBurst.value.set(i.pos.x+y*u.closeSide*2.1,1,i.pos.z+S*u.closeSide*2.1)}}}var d=2077;async function f({THREE:f,renderer:p,core:m,breathe:h}){let g=await e(p,m,h),_=m.live,v=f.Vector3,y=m.LOOP,b=e=>({value:e}),x=e=>b(new f.Color(e)),S=e=>(e/y).toFixed(9),C=e=>s(f,e),w={uNoise:g.U.uNoise,uFac:g.U.uFac,uStone:g.U.uStone,uWalk:g.U.uWalk,uShop:g.U.uShop,uSign:g.U.uSign,uLed:g.U.uLed,uCam:b(new v),uTime:b(0),uS:b(0),uWrap:b(0),uWrapA:b(0),uCurl:b(new f.Vector4(82,.0118,.5,55)),uZen:x(`#08384e`),uUp:x(`#5a74b4`),uMid:x(`#ab9ad8`),uHor:x(`#ffd4b4`),uSun:b(new v(0,.2,-1).normalize()),uSunC:x(`#ffd2a0`),uGold:b(0),uFog:b(.001),uBoost:b(0),uQ:b(2),uP:b(0),uFin:b(0),uIV:b(new f.Matrix4),uCarLS:b(new f.Vector2),uHide:b(0),uNear:b(Array.from({length:8},()=>new f.Vector4))},T=c(m),E=`precision highp float;precision highp int;precision highp sampler2DArray;out vec4 o;
`+l(f,m)+a+`
`,D=(e,t,n={})=>new f.RawShaderMaterial({glslVersion:f.GLSL3,uniforms:w,vertexShader:e,fragmentShader:t,...n}),O={transparent:!0,depthWrite:!1,side:f.DoubleSide,blending:f.CustomBlending,blendSrc:f.OneFactor,blendDst:f.OneFactor,blendSrcAlpha:f.ZeroFactor,blendDstAlpha:f.OneFactor},k=new f.Scene;k.matrixWorldAutoUpdate=!1;let A=`precision highp float;in vec4 position;in vec4 normal;in vec2 uv;in vec4 color;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec3 vW,vN,vC,vR;out vec2 vU;flat out int vM;
${T}
void main(){vM=int(position.w+.5);vec4 w=modelMatrix*vec4(position.xyz,1.);float s=-w.z;vR=vec3(w.x-pathX(s),w.y,s);vec3 n=normal.xyz;
  float lat=vR.x,h=w.y,al=abs(lat),a=s-uS-uCurl.x;
  if(a>0.&&al>9.7){float f=smoothstep(30.,190.,a)*(1.-uWrapA),id=floor(s/26.)+step(0.,lat)*57.;id=mod(id,109.);
    float r1=fract(sin(id*12.9898)*43758.5453),r2=fract(sin(id*78.233)*24634.6345);
    if(al>34.){lat+=sign(lat)*f*130.;h+=f*(10.+40.*r2);}   // the back streets drift away
    else {float gone=step(r1,.40)*f;h*=1.-.88*gone;lat=sign(lat)*(al-(al-11.4)*.8*gone*step(11.4,al));h+=f*r2*5.*(1.-gone);}}
  vec3 q=bend(vec3(pathX(s)+lat,h,-s),n);vW=q;vN=n;vU=uv*${o.toFixed(10)};vC=color.rgb*color.rgb*${12 .toFixed(1)};gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
  // far off the glass pavement is clear: clipped away, so the moon and the stars stand behind the rising street
  if((vM==9&&s-uS>125.&&uWrapA<.02)||(uWrapA>.25&&vM>=6&&vM<=8&&al<11.&&w.y<3.))gl_Position.z=gl_Position.w*2.;}`,j=E+`in vec3 vW,vN,vC,vR;in vec2 vU;flat in int vM;uniform sampler2DArray uFac;uniform sampler2D uStone,uWalk;uniform float uFin;
float h1(float n){return fract(sin(n)*43758.5453);}
void main(){
  vec3 N=normalize(vN),V=uCam-vW;float dist=length(V);V/=dist;if(dot(N,V)<0.)N=-N;
  float nv=max(dot(N,V),0.),h=vR.y,sd=step(0.,vR.x);
  float bs=h1(floor(vR.z/13.)*12.9898+sd*4.1+floor(abs(vR.x)/30.)*7.3);
  vec2 dx=dFdx(vU),dy=dFdy(vU);
  // the long gradient of the pearl: warm at the street, lilac, then deep teal in the heights
  float g=clamp((h-3.)/34.+(bs-.5)*.60+(1.-sd)*.30,0.,1.);
  vec3 pearl=mix(${C(`#d9c6e0`)},${C(`#9c8fcf`)},smoothstep(0.,.30,g));pearl=mix(pearl,${C(`#4f86ae`)},smoothstep(.24,.56,g));pearl=mix(pearl,${C(`#12606e`)},smoothstep(.52,.92,g));
  if(bs>.80)pearl=mix(pearl,${C(`#e6e8f6`)},.55);
  pearl=mix(pearl,vec3(.80,.78,.86),.16);
  // the low sun beyond the moon, the night overhead, the dawn lit clouds below
  float ndl=max(dot(N,uSun),0.),side=clamp(N.z*.6+.4,0.,1.),across=clamp(-N.x*sign(vR.x),0.,1.);
  vec3 amb=mix(uZen*1.15+uUp*.52,uMid*.34+uUp*.38,side);
  amb=mix(amb,uUp*.44+uZen*.5,clamp(N.y,0.,1.));
  // the two sides of the street are not lit alike: peach on the right, teal and lilac on the left
  amb+=(uUp*.08+uZen*.70)*across;
  // the dawn rakes across the right hand side in long slants; where it lands the pearl turns peach
  float ray=smoothstep(.15,.75,sin(vR.z*.052-h*.21)+.45*sin(vR.z*.017+h*.09+1.3))*across*sd*smoothstep(1.5,7.,h);
  amb+=${C(`#ffb78a`)}*ray*1.1;
  pearl=mix(pearl,${C(`#ffd2b4`)},ray*.72);
  amb=mix(amb,${C(`#2f9aa0`)},(1.-sd)*.58*(1.-clamp(N.y,0.,1.)));
  vec3 lig=amb+uSunC*(ndl*.55+pow(side,4.)*.16)*(1.-uGold*.3);
  vec3 alb=pearl,em=vec3(0.);float pane=0.,film_=.30;
  vec3 warm=bs<.45?${C(`#ffdcae`)}:bs<.72?${C(`#c3b2ff`)}:${C(`#9af0e2`)};
  if(vM<4){
    vec4 f=textureGrad(uFac,vec3(vU,float(vM)),dx,dy);float lit=smoothstep(.4,1.,f.a),wl=lum(f.rgb);
    pane=(1.-smoothstep(.0,.3,f.a));
    float detail=clamp(.62+wl*4.2,.62,1.12);
    alb=pearl*mix(detail,1.,max(pane,lit));
    em=warm*(.10+1.35*wl)*lit*(vM==1?1.0:.85);
    if(vM==1){alb=mix(pearl,uUp,.5);pane=max(pane,.55*(1.-lit));film_=.55;}
    // every room breathes a little
    em*=.86+.14*sin(uTime*.6+floor(vU.x*16.)*1.7+floor(vU.y*16.)*2.9+bs*20.);
  } else if(vM==4){alb*=mix(.72,1.1,textureGrad(uStone,vU,dx,dy).r);}
  else if(vM==5){alb=mix(pearl,${C(`#eef0f6`)},.55);film_=.85;pane=.50;}
  else if(vM==6){alb=mix(pearl,${C(`#e4e4fa`)},.5);film_=.9;em=warm*.10+film(nv*1.6+h*.2)*pow(1.-nv,2.)*.45;}
  else if(vM==7){alb=mix(pearl,${C(`#d8d0ee`)},.45);pane=.45;film_=.8;}
  else if(vM==8){alb=${C(`#4d5c92`)};pane=.9;film_=.6;}
  else if(vM==9){
    // the pavement is glass: the clouds far below show through it
    vec3 under=through(uCam,-V);
    vec2 q=vec2(vR.x/2.,vR.z/4.),e=abs(fract(q)-.5),w=fwidth(q)*1.2;
    float seam=max(smoothstep(.5-w.x,.5,e.x),smoothstep(.5-w.y,.5,e.y))*clamp(1.-dist/120.,0.,1.);
    float fr=.06+.94*pow(1.-nv,4.);
    vec3 c=mix(mix(under*vec3(.42,.52,.80),uZen*.9+uUp*.22+uMid*.10,.74),skyBase(reflect(-V,N))*.95,fr*.62)+${C(`#bdfff0`)}*seam*.10;
    if(dot(N,V)<0.||N.y<.0&&h<1.)c=under;
    c+=film(vR.z*.03+nv*2.)*seam*.07;
    if(uFin>0.){vec2 k=vec2(vR.x*.95,vR.z/2.4),f_=fract(k)-.5,id=floor(k);id.y=mod(id.y,${(y/2.4).toFixed(6)});float n=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453);
      float px_=clamp(max(fwidth(k.x),fwidth(k.y))*1.4,0.,1.),lamp=mix(step(.42,n)*(1.-smoothstep(.17,.25,abs(f_.x)))*(1.-smoothstep(.12,.20,abs(f_.y))),.11,px_);
      vec3 lc=n<.62?${C(`#ffc56e`)}:n<.80?${C(`#fff0d0`)}:n<.91?${C(`#ff9fb0`)}:${C(`#9af0e4`)};
      float on=smoothstep(.04,.45,uFin-.12*fract(n*7.3));
      c=mix(c,c*.16+lc*lamp*(1.4+uGold)+${C(`#ffb45c`)}*(seam*1.2+.012),on);}
    o=vec4(pk(haze(c,-V,dist,1.-.6*uGold)),1.);return;
  }
  vec3 c=alb*lig+em*(1.+uGold*2.4);
  // the street's own light climbs the fronts
  c+=warm*exp(-max(h,0.)/4.5)*.13*(1.-pane*.5);
  vec3 R=reflect(-V,N);float fr=.05+.95*pow(1.-nv,4.);
  vec3 env=skyBase(vec3(R.x,abs(R.y),R.z));
  c=mix(c,env*mix(vec3(1.),pearl*1.6,.35),clamp(.12+fr*.55+pane*.40,0.,.9)*(1.-step(.9,lum(em))*.7));
  // soap film over everything, brightest where the surface turns away
  vec3 fm=film(nv*1.7+h*.013+bs*.6+vR.z*.0021);
  c+=fm*pow(1.-nv,3.)*film_*(.34+.45*uBoost);
  c*=mix(vec3(1.),fm*1.18,.10*film_);
  c+=uSunC*pow(max(dot(R,uSun),0.),24.)*(.25+pane*.9);
  // a thin bright edge where each floor of glass catches the dawn
  if(vM<4&&pane<.5){float fy=h/3.2,w=fwidth(fy);c+=mix(uHor,fm,.4)*smoothstep(w*1.6,0.,abs(fract(fy)-.5))*.11*clamp(1.-dist/160.,0.,1.)*abs(N.x);}
  if((vM==6||vM==7||vM==8)&&abs(vR.x)<11.&&h<3.)c=mix(mix(through(uCam,-V)*vec3(.42,.52,.80),uZen*.9+uUp*.22+uMid*.10,.74),c,.22)+mix(uUp,fm,.6)*pow(1.-nv,2.2)*.6;
  // the heights thin out into the sky, lit rooms last of all
  c=mix(c,skyBase(-V),smoothstep(13.,46.,h+(bs-.5)*9.)*.62*(1.-clamp(lum(em)*1.4,0.,.8)));
  o=vec4(pk(haze(c,-V,dist,1.)),1.);}`,ee=E+`in vec3 vW,vN,vC,vR;in vec2 vU;flat in int vM;uniform sampler2D uShop,uSign,uLed;
void main(){
  vec2 dx=dFdx(vU),dy=dFdy(vU);
  vec3 V=uCam-vW;float dist=length(V);V/=dist;
  float m=max(vC.r,max(vC.g,vC.b));vec3 hue=vC/max(m,1e-3);
  vec3 soft=mix(${C(`#e8eeff`)},hue,.34);
  if(hue.r>.95&&hue.g<.25)soft=${C(`#c9a8ff`)}; // the old neon reds bloom lilac
  vec3 c;
  if(vM==10){vec3 t=textureGrad(uShop,vU,dx,dy).rgb;c=mix(vec3(lum(t)),t,.55)*mix(vec3(.72,.98,1.10),vec3(1.18,.94,.76),step(0.,vR.x))+soft*.02;}
  else if(vM==11){float g=textureGrad(uSign,vU,dx,dy).r;c=mix(uUp,soft,.45)*.42+vec3(.94,.97,1.)*g*g*1.35;}
  else if(vM==12){float t=lum(textureGrad(uLed,vU+vec2(0.,uTime*.012),dx/1.,dy).rgb);c=mix(${C(`#4a8fae`)},${C(`#d9d2ff`)},smoothstep(.02,.45,t))*(.42+t*1.3)+film(vU.y*5.+uTime*.05)*.08;}
  else c=m<1.6?mix(uUp*.9,soft*.85,.45)+film(vR.y*.09+vR.z*.02)*.06:soft*min(.34+m*.11,1.30);
  o=vec4(pk(haze(c*(1.+uGold*.9),-V,dist,.82*(1.-uGold*.6))),1.);}`,te=D(A,j,{side:f.DoubleSide}),ne=D(A,ee,{side:f.DoubleSide}),re=D(A,`precision highp float;in vec3 vW,vN,vC,vR;in vec2 vU;flat in int vM;out vec4 o;void main(){vec2 q=fract(vU)*2.-1.;float m=max(vC.r,max(vC.g,vC.b));o=vec4(mix(vec3(.66,.74,1.),vC/max(m,1e-3),.3)*min(m,6.)*.022*pow(max(1.-dot(q,q),0.),2.),0.);}`,O),M=g.cityMeshes({lit:te,glow:ne,pool:re});k.add(M.group);for(let e of M.list)for(let t of e.m)t.frustumCulled=!1,t.renderOrder=t.userData.kind===`pool`?4:0;await h();let N=e=>n.indexOf(e),P=`precision highp float;in vec3 position;in vec4 normal;in vec4 mat;in mat4 instanceMatrix;in vec3 instanceColor;in vec4 fx;
uniform mat4 viewMatrix,projectionMatrix;out vec3 vW,vN,vP,vCol;flat out int vM;flat out vec4 vF;
${T}
void main(){vM=int(mat.x+.5);vF=fx;vCol=instanceColor;vP=position;vec4 w=instanceMatrix*vec4(position,1.);vec3 n=mat3(instanceMatrix)*normal.xyz;vec3 q=bend(w.xyz,n);vW=q;vN=n;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`,F=E+`in vec3 vW,vN,vP,vCol;flat in int vM;flat in vec4 vF;
void main(){
  bool hero=vF.w>.5;vec3 N=normalize(vN),V=uCam-vW;float dist=length(V);V/=dist;if(dot(N,V)<0.)N=-N;
  float nv=max(dot(N,V),0.),fr=.05+.95*pow(1.-nv,4.),up=N.y;vec3 R=reflect(-V,N);
  // what the lacquer sees: the sky above, the dark water below, and two long soft windows of light
  vec3 env=R.y>-.03?skyBase(R):mix(uZen*.9,skyBase(vec3(R.x,-R.y*.4,R.z))*.45,exp(R.y*5.));
  env+=vec3(1.,.93,.88)*(exp(-pow((R.y-.52)*8.,2.))*.55+exp(-pow((R.y-.16)*22.,2.))*.35*smoothstep(.2,.8,abs(R.x)));
  float sp=pow(max(dot(R,uSun),0.),40.);
  vec3 lig=mix(uMid*.5,uUp*.6+uHor*.35,clamp(up*.5+.5,0.,1.))+uSunC*max(dot(N,uSun),0.)*.6;
  int gem=int(mod(vF.z,4.));
  vec3 jewel=gem==0?${C(`#1a46c8`)}:gem==1?${C(`#5b25a6`)}:gem==2?${C(`#075a80`)}:${C(`#242b86`)};
  vec3 c;
  if(vM==${N(`paint`)}){
    if(hero){
      vec3 ruby=${C(`#c8102e`)};
      c=ruby*(.16+.55*lig.r);
      // light held inside the glass: it wells up where you look straight in, and along the waist
      c+=vec3(1.,.004,.022)*(.08+.34*pow(nv,2.5))+vec3(1.,.14,.05)*exp(-pow((vP.y-.52)*4.4,2.))*.13;
      c+=vec3(.36,.0,.07)*pow(1.-nv,1.5);
      c=mix(c,env*vec3(.85,.38,.46),fr*.55);
      c+=mix(vec3(1.,.36,.30),film(nv*2.1+vP.z*.18+uTime*.05),.40)*pow(1.-nv,4.)*(.42+.7*uBoost);
      c+=vec3(1.,.66,.66)*(exp(-pow((R.y-.56)*15.,2.))*.24+sp*.8);
    } else {
      c=jewel*(.05+lig*.22)+jewel*(.85*exp(-pow((vP.y-.50)*3.4,2.))+.06)*pow(nv,1.5);
      c=mix(c,env*(jewel*1.1+.02),fr*.50);
      c+=mix(jewel*2.5,vec3(.9,1.,1.),.6)*exp(-pow((vP.y-.93)*17.,2.))*.55;
      c+=vec3(.85,.95,1.)*exp(-pow((R.y-.30)*19.,2.))*.16;
      c+=mix(jewel*2.2,vec3(.72,.95,1.),.45)*pow(1.-nv,3.)*.85+uSunC*sp*.8;
    }
  } else if(vM==${N(`glass`)}){
    vec3 base=hero?${C(`#3a0b1c`)}:jewel*.35;
    c=base+env*(.05+fr*.55)+film(nv*2.4+vP.y)*pow(1.-nv,2.)*.20+uSunC*sp;
  } else if(vM==${N(`tail`)}){c=hero?vec3(1.,.05,.09)*(2.6*vF.y)+vec3(.3,.05,.03):vec3(.86,.20,.72)*2.8;}
  else if(vM==${N(`tailDim`)}){c=(hero?vec3(.9,.03,.06):vec3(.6,.12,.55))*(1.1*vF.y);}
  else if(vM==${N(`head`)}){c=vec3(1.,.93,.82)*(hero?2.:5.);}
  else if(vM==${N(`drl`)}){c=vec3(.8,.95,1.)*3.5;}
  else if(vM==${N(`signal`)}){float on=vF.x*vP.x>0.?step(.45,fract(uTime*2.6)):0.;c=vec3(1.,.42,.015)*mix(.35,9.,on);}
  else if(vM==${N(`rubber`)}||vM==${N(`liner`)}){c=${C(`#141a2c`)}+env*fr*.25+mix(jewel,vec3(1.,.3,.4),float(hero))*pow(1.-nv,3.)*.3;}
  else if(vM==${N(`chrome`)}||vM==${N(`rim`)}||vM==${N(`disc`)}){c=env*vec3(.9,.86,.92)+film(nv*3.)*.12;}
  else if(vM==${N(`caliper`)}){c=vec3(1.,.66,.2)*.9;}
  else if(vM==${N(`screen`)}){c=vec3(.3,.9,1.);}
  else if(vM==${N(`plain`)}){c=${C(`#f4ece8`)}*.8;}
  else {c=${C(`#241a30`)}+env*fr*.4+(hero?vec3(.5,.02,.08):jewel*.4)*pow(1.-nv,2.);}
  o=vec4(pk(haze(c,-V,dist,.45)),vM==${N(`glass`)}&&hero?.82:1.);}`,I=D(P,F,{side:f.DoubleSide}),L=D(P,F,{transparent:!0,depthWrite:!1,side:f.DoubleSide,blending:f.CustomBlending,blendSrc:f.SrcAlphaFactor,blendDst:f.OneMinusSrcAlphaFactor,blendSrcAlpha:f.ZeroFactor,blendDstAlpha:f.OneFactor}),R=g.carMeshes({body:I,glass:L});R.group.traverse(e=>{e.frustumCulled=!1}),k.add(R.group),R.glass.renderOrder=3,await h();{let e=[-7.05,-6.6,-5.25,-3.5,-1.75,0,1.75,3.5,5.25,6.6,7.05],t=[];for(let e=-44;e<420;e+=3)t.push(e);for(let e=420;e<=1e3;e+=7)t.push(e);let n=[],r=[],i=e.length;for(let r of t)for(let t of e)n.push(t,0,r);for(let e=0;e<t.length-1;e++)for(let t=0;t<i-1;t++){let n=e*i+t;r.push(n,n+1,n+i,n+1,n+i+1,n+i)}let a=new f.BufferGeometry;a.setAttribute(`position`,new f.Float32BufferAttribute(n,3)),a.setIndex(r);let o=D(`precision highp float;in vec3 position;uniform mat4 viewMatrix,projectionMatrix;out vec3 vW,vN;out vec2 vR;
${T}
void main(){float s=floor(uS)+position.z;vR=vec2(position.x,s);vec3 n=vec3(0.,1.,0.);vec3 w=bend(vec3(pathX(s)+position.x,0.,-s),n);vW=w;vN=n;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,E+`in vec3 vW,vN;in vec2 vR;uniform vec2 uCarLS;uniform float uS,uHide,uP;uniform vec4 uNear[8];
float line(float d,float w,float aw){w=max(w,aw*.62);return clamp((w-d)/max(aw,1e-4)+.5,0.,1.);}
float hh(float n){return fract(sin(n*91.345)*47453.21);}
void main(){
  vec3 V=uCam-vW;float dist=length(V);V/=dist;vec3 N=normalize(vN);float under=step(dot(N,V),0.);if(under>0.)N=-N;
  float x=vR.x,ax=abs(x),s=vR.y,aw=fwidth(x),ahead=s-uS;
  float lod=clamp(1.-dist/170.,0.,1.);
  vec3 T=normalize(cross(vec3(0.,0.,-1.),N)),F=cross(N,T);
  // ---- the water: a slow swell, and what the tyres leave on it
  vec2 b=(texture(uNoise,vec2(x*.055,s*${S(26)})+uTime*vec2(.006,.021)).ba-.5)*.55+(texture(uNoise,vec2(x*.19,s*${S(120)})-uTime*vec2(.017,.009)).ba-.5)*.34*lod;
  float wake=0.,glint=0.;
  {float z=uCarLS.y-1.3-s,dx=x-uCarLS.x;if(z>-.5&&z<60.&&uHide<.5){
    float env=exp(-z*.060)*smoothstep(-.5,1.5,z);
    for(int k=0;k<2;k++){float d=abs(dx)-(.84+z*(k==0?.040:.135)),w=exp(-d*d*(k==0?16.:8.));float ph=d*12.-z*1.9+uTime*4.;b+=vec2(sign(dx)*sin(ph),cos(ph*.8)*.6)*w*env*(k==0?.9:.55);wake+=w*env*(k==0?.8:.4)*(.55+.45*sin(ph));}
    float rr=length(vec2(dx*1.6,fract(z/4.2-uTime*.0)*4.2-2.1));b+=vec2(dx,1.)*sin(rr*7.-uTime*8.)*exp(-rr*1.3)*exp(-dx*dx*.35)*env*.4;
  }}
  vec3 lamps=vec3(0.);float occ=1.;
  for(int i=0;i<8;i++){vec4 n=uNear[i];if(n.w<.5)continue;float z=(s-n.y)*n.z,q=x-n.x; // z: along that car, negative is behind it
    if(z<1.&&z>-30.){float d=abs(q)-(.82-z*.07),w=exp(-d*d*11.)*exp(z*.11)*smoothstep(1.,-1.5,z);float ph=d*12.+z*1.7+uTime*4.;b+=vec2(sign(q)*sin(ph),cos(ph)*.5)*w*.6;wake+=w*.35;}
    lamps+=vec3(.66,.24,.70)*.55*exp(-q*q*.62-pow(z+3.4,2.)*.10)+vec3(1.,.86,.70)*.75*exp(-q*q*.45-pow(z-4.4,2.)*.05);
    vec2 k=max(abs(vec2(q,z))-vec2(.78,2.0),0.);occ*=1.-.62*exp(-dot(k,k)*3.5);}
  vec3 Nw=normalize(N+(T*b.x+F*b.y)*.085*(.35+lod));
  vec3 R=reflect(-V,Nw);float rn=dot(R,N);if(rn<.015)R=normalize(R+N*(.03-rn));
  // the fronts of the street stand in the water as soft columns of light
  vec3 rr=vec3(dot(R,T),dot(R,N),dot(R,F));
  vec3 env=skyBase(R);
  {float t=((rr.x<0.?-12.6:12.6)-x)/(abs(rr.x)<1e-3?1e-3:rr.x);if(t>0.&&t<260.){float hy=rr.y*t,al=s+rr.z*t;
    vec4 nn=textureLod(uNoise,vec2(al*${S(34)}+step(0.,rr.x)*.37,hy*.011),1.+t*.012);float wall=smoothstep(27.,9.,hy+(nn.r-.5)*26.)*exp(-t*.0055);
    vec3 wc=mix(${C(`#4f6aa8`)},${C(`#c4aef0`)},smoothstep(.38,.66,nn.r));wc=mix(wc,${C(`#2a8890`)},smoothstep(9.,24.,hy));wc+=${C(`#ffd9b0`)}*smoothstep(.62,.86,nn.g*.5+nn.r*.5)*.6;
    env=mix(env,wc,wall*.92);}}
  float nv=max(dot(Nw,V),0.),fres=.045+.955*pow(1.-nv,4.2);
  vec3 deep=mix(${C(`#0d3a52`)},${C(`#24325f`)},smoothstep(.3,.7,texture(uNoise,vec2(x*.02,s*${S(6)})).r));
  deep=mix(deep,uZen*1.2,.3);
  vec3 c=mix(deep,env*${C(`#e4dcf0`)},fres*(.80-.14*smoothstep(0.,1.,lod)));
  // far off the water turns into a calm bright ribbon that the cars stand out against
  c+=env*.06*(1.-lod);
  c+=uSunC*pow(max(dot(R,uSun),0.),420.)*.55+uHor*smoothstep(.34,.5,b.x*.6+b.y*.5)*.10*lod;
  c*=occ;
  c+=lamps*(.34+.66*fres)*occ;
  c+=mix(${C(`#bff4ee`)},uUp,.35)*wake*.12*lod;
  // ---- the hero's light lies on the water
  {float q=x-uCarLS.x,z=s-uCarLS.y;if(uHide<.5){vec2 k=max(abs(vec2(q,z))-vec2(.82,2.05),0.);c*=1.-.55*exp(-dot(k,k)*4.);
    if(z<-2.){float w=exp(-pow((abs(q)-.72)*11.,2.));c+=mix(uHor,film(s*.03-uTime*.3),.55)*w*exp(z*.085)*smoothstep(-2.,-4.,z)*(.07+uBoost*.85);}}}
  // ---- lanes: cream dashes, a double line of gold, edges of mint glass
  float dash=step(fract(s/13.),.46),as=fwidth(s/13.);dash=mix(dash,.55,smoothstep(.12,.45,as));
  float ln=line(abs(ax-3.5),.085,aw)*dash,cl=line(abs(ax-.19),.065,aw),ed=line(abs(ax-6.55),.075,aw);
  c=mix(c,${C(`#fff6ea`)}*1.45,ln*.96);
  c=mix(c,${C(`#ffc869`)}*1.6,cl*.95);
  c=mix(c,${C(`#b9fff0`)}*1.5,ed);
  // far off the two edges burn brighter: that is the ribbon you see going up into the sky
  c+=(${C(`#dffff6`)}*1.3+film(ahead*.006-uTime*.08)*.5)*line(abs(ax-6.8),.30,aw)*smoothstep(110.,260.,ahead);
  c+=${C(`#8ff2e0`)}*exp(-abs(ax-6.55)*3.4)*.16+${C(`#ffc869`)}*exp(-ax*2.6)*.035;
  // glass shoulders: the clouds under the world
  if(ax>6.68){vec3 u=through(uCam,-V);c=mix(u*vec3(.86,.96,1.),c,.22);c+=${C(`#d8fff6`)}*line(abs(ax-7.0),.05,aw)*1.3+film(s*.012+uTime*.04)*.09;}
  // 2080s: points of light begin to sail along the edges, more every year
  {float k=smoothstep(3.,4.,uP);float q=fract(s/9.75-uTime*.35),p=exp(-pow((q-.5)*16.,2.)-pow((ax-6.1)*7.,2.));c+=film(s*.02)*p*k*1.4;}
  // ---- boost: the light of the road starts to run
  if(uBoost>0.){float lane=floor(x/.62),h=hh(lane+3.);float q=fract((s-uTime*(40.+70.*h))/(30.+h*40.)+h*7.);float st=smoothstep(0.,.02,q)*smoothstep(.55,0.,q)*exp(-pow((fract(x/.62)-.5)*4.2,2.))*step(.35,h);
    c+=mix(vec3(1.,.9,.8),film(h*3.+s*.006),.65)*st*uBoost*1.15;c+=film(s*.01-uTime*.4)*ed*uBoost*.8;}
  if(under>0.)c=mix(through(uCam,-V),c,.55)+film(s*.008+x*.05)*.08;
  {float k=smoothstep(95.,230.,ahead);if(k>0.){
    vec3 silk=mix(${C(`#fff0e4`)},film(s*.0035+x*.055-uTime*.04),.45+.2*smoothstep(1.,6.,ax));
    silk=mix(silk,${C(`#2e7f92`)},smoothstep(4.9,5.5,ax)*smoothstep(6.5,6.0,ax));
    silk=mix(silk,vec3(1.5,1.3,1.05),line(abs(ax-3.5),.22,aw)*.7+cl);
    silk=mix(silk,vec3(1.8,1.7,1.55),smoothstep(6.45,6.75,ax));
    c=mix(c,silk,k*.90);}}
  o=vec4(pk(haze(c,-V,dist,.22)),1.);}`,{side:f.DoubleSide}),s=new f.Mesh(a,o);s.frustumCulled=!1,k.add(s)}await h();let ie=new f.BufferGeometry().setAttribute(`position`,new f.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),z=new f.Mesh(ie,D(`precision highp float;in vec3 position;uniform mat4 uIV;uniform vec3 uCam;out vec3 d;void main(){vec4 w=uIV*vec4(position.xy,1.,1.);d=w.xyz/w.w-uCam;gl_Position=vec4(position.xy,1.,1.);}`,E+`in vec3 d;uniform float uP;
float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 body(vec3 c,vec3 r,vec3 M,float rad,float seed,float ring,float k){
  float cm=dot(r,M);if(cm<.6)return c;
  vec3 X=normalize(cross(M,vec3(0.,1.,0.))),Y=cross(X,M);vec2 q=vec2(dot(r,X),dot(r,Y))/rad;float R=length(q),aa=fwidth(R)*1.1+.002;
  float out_=max(R-1.,0.);
  c+=mix(uSunC,uHor,.5)*(exp(-out_*7.)*.20+exp(-out_*1.7)*.085)*k*step(1.,R);
  float vis=mix(.55,1.,smoothstep(-.01,.13,r.y));
  if(R<1.+aa){
    float z=sqrt(max(1.-R*R,0.));vec3 n=vec3(q,z);
    float diff=smoothstep(-.55,.80,dot(n,normalize(vec3(-.36,-.12,.92))));
    vec2 uv=vec2(atan(n.x,n.z+.001)*.19+seed+uTime*.0012,asin(clamp(n.y,-1.,1.))*.22);
    float wp=texture(uNoise,uv*1.1).r-.5;
    float band=texture(uNoise,vec2(uv.x*.42+wp*.30,uv.y*2.6+wp*.55+seed)).r,fine=texture(uNoise,uv*3.3+wp*.6).r,pit=texture(uNoise,uv*7.+seed*3.).r;
    float t=mix(.5,band*.66+fine*.26+pit*.08,.82);
    vec3 day=mix(${C(`#fff3e6`)},${C(`#ffd3b4`)},smoothstep(.40,.56,t));day=mix(day,${C(`#b79fd6`)},smoothstep(.54,.70,t)*.8);day=mix(day,${C(`#fffaf2`)},smoothstep(.36,.22,t));
    vec3 night=mix(uUp*1.0+uMid*.2,uMid*.85,smoothstep(.3,.7,t));
    vec3 m=mix(night,day*1.04,diff);
    float rim=pow(1.-z,2.2);
    m=mix(m,film(z*2.6+t*1.6+uTime*.01)*1.06,rim*.50);
    m+=vec3(1.,.95,.9)*pow(1.-z,7.)*.5;
    c=mix(c,m,smoothstep(1.+aa,1.-aa,R)*vis);
  }
  if(ring>0.){
    vec2 g=mat2(.94,.34,-.34,.94)*q;float e=length(vec2(g.x,g.y/.17));
    float band=smoothstep(1.28,1.36,e)*smoothstep(2.05,1.85,e);
    if(band>0.&&!(g.y>0.&&R<1.)){float st=texture(uNoise,vec2(e*.9,.31)).g*.4+texture(uNoise,vec2(e*.23,.63)).r;c=mix(c,mix(film(e*1.3),uHor*1.1,.55),band*ring*smoothstep(.25,.95,st)*.62*vis);}
  }
  return c;
}
void main(){
  vec3 r=normalize(d);float e=r.y,az=atan(r.x,-r.z);
  vec3 c;
  if(e<-.012){c=clouds(uCam,r);o=vec4(pk(c*(1.+uGold*.15)),1.);return;}
  c=skyBase(r);
  // stars in the night overhead, a few larger ones with a soft cross
  {vec2 sp=vec2(az*62.,e*96.),cell=floor(sp);float h=hh(cell);if(h>.955){vec2 q=fract(sp)-.5-(vec2(hh(cell+7.),hh(cell+13.))-.5)*.6;float big=step(.994,h),tw=.65+.35*sin(uTime*(1.+h*3.)+h*400.);
    float s=exp(-dot(q,q)*mix(70.,38.,big))+big*(exp(-abs(q.x)*34.-abs(q.y)*7.)+exp(-abs(q.y)*34.-abs(q.x)*7.))*.5;c+=mix(vec3(.85,.92,1.),film(h*37.),.3)*s*tw*smoothstep(.13,.36,e)*(.75+big);}}
  // aurora: slow curtains, sharp below, long and faint above
  for(int i=0;i<3;i++){
    float fi=float(i),on=i<2?1.:smoothstep(4.,5.,uP);if(on<=0.||(uQ<.5&&i==1))continue;
    float base=.165+.085*fi+.040*sin(az*(2.1+fi*.7)+fi*2.1+uTime*.045)+.020*sin(az*(5.3-fi)-uTime*.08+fi);
    float x=e-base-(texture(uNoise,vec2(az*.42+fi*.3+uTime*.0025,.2+fi*.21)).r-.5)*.09;
    float cur=x>0.?exp(-x*x/.0075)*exp(-x*7.):exp(-x*x/.00022);
    float ray=texture(uNoise,vec2(az*1.3+fi*.57+uTime*.006+x*.55,.55+fi*.13)).r*.82+texture(uNoise,vec2(az*4.1+fi*.31-uTime*.011+x*1.1,.8)).r*.18;
    float patch_=smoothstep(.30,.68,texture(uNoise,vec2(az*.33-uTime*.004+fi*.47,.9)).r);
    vec3 ac=i==0?${C(`#9dffd8`)}:i==1?${C(`#c9a6ff`)}:${C(`#a9c4ff`)};
    ac=mix(ac,film(az*.35+fi*.3+uP*.04),.22);
    c+=ac*cur*(.25+.75*smoothstep(.30,.72,ray))*patch_*on*(.50+.022*uP)*(1.+uBoost*.5)*smoothstep(.03,.14,e);
  }
  // high thin cloud, lit from under by the dawn
  {vec2 p=r.xz/(e+.10);float n=texture(uNoise,p*vec2(.030,.085)+vec2(uTime*.0018,0.)).r*.65+texture(uNoise,p*vec2(.11,.27)).r*.35;
   float w=smoothstep(.50,.78,n)*smoothstep(.005,.06,e)*smoothstep(.34,.10,e);c=mix(c,mix(uHor*1.08,uMid*1.1,smoothstep(.03,.2,e)),w*.55);}
  c=body(c,r,uSun,.150,.13,smoothstep(8.,9.2,uP),1.);
  // a small companion rises in the third year
  {float k=smoothstep(2.4,3.2,uP);if(k>0.){vec3 M=normalize(vec3(.20,.285+.004*uP,-.93));c=mix(c,body(c,r,M,.034,.61,0.,.6),k);}}
  // a bank of soft cloud along the rim of the world
  {float n=texture(uNoise,vec2(az*.62+uTime*.0015,e*2.2+.4)).r*.6+texture(uNoise,vec2(az*2.3,e*9.)).r*.4;float w=smoothstep(.45,.72,n+(0.030-e)*4.)*smoothstep(.085,.02,e);
   c=mix(c,mix(uMid*.9+uUp*.25,uHor*1.12,smoothstep(.45,.75,n))+uSunC*pow(max(dot(r,uSun),0.),30.)*.25,w*.85);}
  c+=uSunC*pow(max(dot(r,uSun),0.),14.)*uGold*1.1;
  o=vec4(pk(c*(1.+uGold*.15)),1.);}`,{depthWrite:!1}));z.frustumCulled=!1,z.renderOrder=2,k.add(z),await h();let B=(()=>{let e=new f.InstancedBufferGeometry;e.setAttribute(`position`,new f.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)),e.setIndex([0,1,2,0,2,3]),e.setAttribute(`p`,new f.InstancedBufferAttribute(new Float32Array(176),4).setUsage(f.DynamicDrawUsage)),e.setAttribute(`c`,new f.InstancedBufferAttribute(new Float32Array(176),4).setUsage(f.DynamicDrawUsage));let t=new f.Mesh(e,D(`precision highp float;in vec3 position;in vec4 p,c;uniform mat4 viewMatrix,projectionMatrix;uniform vec3 uCam;out vec4 vC;out vec2 q;
${T}
void main(){vec3 w=bend(p.xyz);float ds=distance(w,uCam),z=max(p.w,ds*.010);vec3 to=normalize(w-uCam),X=normalize(cross(to,vec3(0.,1.,0.))),Y=cross(X,to);q=position.xy;vC=c;gl_Position=projectionMatrix*viewMatrix*vec4(w-to*.4+(X*q.x*c.a+Y*q.y)*z,1.);}`,`precision highp float;in vec4 vC;in vec2 q;out vec4 o;void main(){float r=dot(q,q);o=vec4(vC.rgb*(exp(-r*15.)*.9+exp(-r*4.)*.18)*max(1.-r,0.),0.);}`,O));return t.frustumCulled=!1,t.renderOrder=6,k.add(t),t})();function ae(e,t){let n=B.geometry.attributes.p,r=B.geometry.attributes.c,i=0,a=(e,t,a,o,s,c,l,u)=>{i<44&&(n.setXYZW(i,e,t,a,o),r.setXYZW(i++,s,c,l,u))},o=(e,n,r,i,o,s,c,l,u)=>{let d=-Math.sin(r),f=-Math.cos(r),p=Math.cos(r),m=-Math.sin(r);for(let t of[-1,1])s&&a(e-d*i+p*.64*t,o,n-f*i+m*.64*t,.62,s,(u?.07:.26)*s,(u?.12:.92)*s,1.7),c&&a(e+d*i+p*.64*t,.72,n+f*i+m*.64*t,.75,c,.86*c,.66*c,1.3);if(l&&t*2.6%1>.45)for(let t of[-1,1])a(e+d*i*t+p*.95*l,.85,n+f*i*t+m*.95*l,.9,.75,.34,.02,1.2)};_.blink||o(e.pos.x,e.pos.z,e.yaw,2.35,.78,.16+.22*_.boost,0,0,!0);for(let e of R.list){let t=-Math.cos(e.yaw)*(w.uCam.value.z-e.pos.z)>0;o(e.pos.x,e.pos.z,e.yaw,2.4,.9,t?0:.42,t?.46:0,e.blink)}B.geometry.instanceCount=i,n.needsUpdate=r.needsUpdate=!0}let V=await u({THREE:f,core:m,U:w,raw:D,HEAD:E,bendG:T,ADD:O,breathe:h});k.add(V.group);let H=i(p),U=r(H,{from:1.15,to:3.4}),W=()=>({value:null}),G=H.pass(`uniform sampler2D a,b,s;uniform float uTime,uGold,uPulse,uBoost,uBloom;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
  vec2 c=v-.5;float r2=dot(c,c);
  vec3 x;
  {vec2 ca=c*r2*(.0015+.012*uBoost);x=un(texture(a,v).rgb);if(uBoost>.01){x.r=mix(x.r,un(texture(a,v-ca).rgb).r,.8);x.b=mix(x.b,un(texture(a,v+ca).rgb).b,.8);}}
  vec3 bl=texture(b,v).rgb,soft=texture(s,v).rgb;
  x+=bl*uBloom*(1.+uPulse*.6)+soft*.022;
  float l=dot(x,vec3(.3,.59,.11));
  // the last seconds: everything rises to white gold
  float red=clamp((x.r-max(x.g,x.b)*1.7)*3.,0.,1.);
  x=mix(x,pow(max(l,0.),1.3)*vec3(1.85,1.38,.76)+vec3(.045,.018,.006),uGold*.78*(1.-.8*red));x*=1.+uGold*.20;
  x*=1.-.16*smoothstep(.10,.60,r2)*(1.-uGold);
  // keep colour in the shadows, let only the brightest roll off to white
  x=mix(x,.78+.22*(1.-exp(-(x-.78)/.30)),step(.78,x));
  x=pow(max(x,0.),vec3(1./2.2));
  l=dot(x,vec3(.3,.59,.11));x=mix(vec3(l),x,1.07);
  x=mix(x,x*x*(3.-2.*x),.34);
  x+=(h(gl_FragCoord.xy+fract(uTime*7.13)*911.)-.5)/160.;
  o=vec4(clamp(x,0.,1.),1.);}`,{a:W(),b:W(),s:W(),uTime:w.uTime,uGold:w.uGold,uPulse:{value:0},uBoost:w.uBoost,uBloom:{value:.06}}),K=0,q=0,J=2,Y,X;function Z(e,n,r){e===K&&n===q&&r===J&&Y||(K=e,q=n,J=r,Y?.dispose(),X?.dispose(),Y?.depthTexture?.dispose(),Y=t(e,n,{depthBuffer:!0,samples:r>1?4:r?2:0,depthTexture:new f.DepthTexture(e,n,f.UnsignedIntType)}),X=new f.WebGLRenderTarget(e,n,{depthBuffer:!1}),U.resize(e,n),w.uQ.value=r,V.setLevel(r))}let oe=[[`#08384e`,`#5a74b4`,`#ab9ad8`,`#ffd4b4`,`#ffd0a0`],[`#14265a`,`#6f6cb6`,`#bc9cd6`,`#ffe0b8`,`#ffd9a4`],[`#05454e`,`#4b86b0`,`#9aa8de`,`#ffd6c4`,`#ffcab0`]].map(e=>e.map(e=>new f.Color(e))),se=[`#5c3448`,`#c4806a`,`#ffc47e`,`#fff4d8`,`#ffe8b8`].map(e=>new f.Color(e)),ce=[`uZen`,`uUp`,`uMid`,`uHor`,`uSunC`];new v;let Q=0,$=-1,le=new f.Color;return{render:function(e,t){Y||Z(_.W,_.H,_.level);let n=R.pose(e),r=n.s,i=_.finale||0,a=m.clamp(Math.max(_.year-d,(_.k||0)*23),0,23),o=$<0||e<$||e-$>.2?1/60:e-$;$=e,Q+=(_.boost-Q)*Math.min(1,o*2.5);let s=m.smooth(0,.62,i),c=m.smooth(.12,.8,i);w.uCam.value.copy(t.position),w.uTime.value=e%1e3,w.uS.value=r,w.uP.value=a,w.uBoost.value=_.boost,w.uGold.value=c,w.uFin.value=i,w.uCurl.value.set(m.lerp(84+34*Q,24,s),.0114*(1+.011*a)*(1-.24*Q)*(1+1.1*s),(.5+.006*a)*(1-.22*Q)*(1-.62*s),(52+.6*a)*(1-.2*Q)*(1-.8*s)),w.uWrapA.value=s,w.uWrap.value=Math.max(1e-4,s/18),w.uFog.value=95e-5-4e-4*c;let l=a/23*2,u=Math.min(1,Math.floor(l)),f=l-u,h=[0,1,2];ce.forEach((e,t)=>{w[e].value.copy(oe[h[u]][t]).lerp(oe[h[u+1]][t],f).lerp(se[t],c)});let g=t.matrixWorld.elements,v=Math.atan2(-g[8],g[10]),y=m.clamp((_.aspect-.46)/1.3),b=v+m.lerp(.135,.3,y)*(1-s),x=.232+.0014*a+.09*s;w.uSun.value.set(Math.sin(b)*Math.cos(x),Math.sin(x),-Math.cos(b)*Math.cos(x)),w.uCarLS.value.set(n.lat,r),w.uHide.value=+!!_.blink,w.uNear.value=R.near,w.uIV.value.copy(t.matrixWorld).multiply(t.projectionMatrixInverse),M.view(r,46,J>1?540:J?480:390,10,J>1?120:J?80:50),ae(n,e),V.update(e,t,n,{p:a,f:i,wrap:s,gold:c,dt:o,head:v});let S=p.getClearColor(le),C=p.getClearAlpha(),T=p.autoClear;p.autoClear=!1,p.setRenderTarget(Y),p.setClearColor(0,1),p.clear(),p.render(k,t);let E=U.run(Y.texture,K,q),D=G.uniforms;return D.a.value=Y.texture,D.b.value=E,D.s.value=U.small(),D.uPulse.value=_.pulse,D.uBloom.value=.046+.025*_.boost+.03*c,H.run(G,X),p.setClearColor(S,C),p.autoClear=T,{color:X.texture,depth:Y.depthTexture}},resize:Z,warm:async function(e){Y||Z(_.W,_.H,_.level);let t=m.makeCamera();await p.compileAsync(k,t),await e(),await p.compileAsync(new f.Scene().add(new f.Mesh(ie,G)),t),await e();for(let e of M.list)for(let t of e.m)t.visible=!1},kit:g,life:V}}export{f as create};