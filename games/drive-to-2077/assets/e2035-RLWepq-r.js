import{F as e,I as t,K as n,Q as r,R as i,S as a,T as o,V as s,W as c,X as l,Z as u,_ as d,et as f,g as p,j as m,v as h,w as g,x as _}from"./index-DhntV4kG.js";import{a as v,c as y,i as b,l as x,n as ee,o as S,r as C,t as w}from"./post-DIFztkqj.js";var T={NS:1024,NL:40,NH:12,TOP:48},E=e=>T.TOP*(e/(T.NH-1))**2;function D(e){let t=e.rng(99),n=[];for(let r=20;r<e.LOOP-10;r+=17.7)for(let i of[-1,1])if(!(Math.floor(r/88)%2!=(i>0?0:1)||t()<.2||e.LAMPS.some(e=>Math.abs(e.s-r)<2))){n.push({s:r,lat:i*10.6,side:i});for(let e=0;e<429;e++)t()}return n}function O(e){let t=e.rng(777),n=[];for(let r=6;r<e.LOOP-6;r+=7.2)for(let i of[-1,1]){if(t()<.63)continue;let a=r+(t()-.5)*1.5;t(),t(),e.LAMPS.some(e=>e.side===i&&Math.abs(e.s-a)<2.6)||e.GANTRIES.some(e=>Math.abs(e-a)<3.5)||n.push({s:a,lat:i*8.55})}return n}async function k({core:e,breathe:t,azim:s,trees:l}){let u=e.LOOP,d=u,f=new Float32Array(d*180),p=(t,n,r,i,a)=>{for(let o=Math.round(t);o<Math.round(n);o++){let t=e.mod(o,d);for(let e=Math.max(0,Math.round(r)+90);e<Math.min(180,Math.round(i)+90);e++){let n=t*180+e;f[n]<a&&(f[n]=a)}}};for(let t of e.BUILDINGS){let e=Math.max(t.h,9)+.5,n=t.side*t.front,r=t.side*(t.front+t.depth);p(t.s0,t.s1,Math.min(n,r),Math.max(n,r),e*(t.row?.8:.62))}for(let t of O(e))p(t.s-2.2,t.s+2.2,t.lat-1,t.lat+1,1.35);for(let e of l)p(e.s-1.2,e.s+1.2,e.lat-1,e.lat+1,4.6);await t();let{NS:m,NL:h,NH:g}=T,_=u/m,v=new Uint8Array(m*h*g*2),y=Float32Array.from({length:g},(e,t)=>E(t)),b=new Float32Array(u+1);for(let t=0;t<=u;t++)b[t]=e.pathX(t);let x=e=>{let t=e|0;return b[t]+(b[t+1]-b[t])*(e-t)},ee=Math.sin(s),S=Math.cos(s),C=[];for(let e=1.4;e<560;e+=Math.max(1,e*.032))C.push(e);let w=new Float32Array(g),D=h,k=Float32Array.from({length:D},(e,t)=>t-19.5),A=new Uint8Array(h);for(let e=0;e<m;e++){let n=(e+.5)*_,r=x(n%u);for(let t=0;t<D;t++){w.fill(0);let i=0,a=r+k[t];for(let e=0;e<C.length;e++){let t=C[e],r=n+S*t;r>=u&&(r-=u),r>=u&&(r-=u);let o=Math.floor(a+ee*t-x(r))+90;if(o<0||o>=180)continue;let s=f[(r|0)*180+o];if(!(s<=i)){i=s;for(let e=0;e<g&&y[e]<s;e++){let n=(s-y[e])/t;n>w[e]&&(w[e]=n)}}}for(let n=0;n<g;n++)v[((n*h+t)*m+e)*2]=Math.sqrt(Math.min(1,w[n]))*255+.5}e%8==7&&await t()}let j=[[1,0],[-1,0],[0,1],[0,-1],[.75,.66],[-.75,.66],[.75,-.66],[-.75,-.66]],M=[];for(let e=.8;e<46;e+=Math.max(1.1,e*.11))M.push(e);let N=new Float32Array(g*j.length),P=new Uint8Array(g);for(let e=0;e<m;e+=2){let n=(e+1)*_;for(let t=0;t<D;t++){N.fill(0);for(let e=0;e<j.length;e++){let r=j[e][0],i=j[e][1],a=0;for(let o=0;o<M.length;o++){let s=M[o],c=Math.floor(k[t]+r*s)+90;if(c<0||c>=180)break;let l=n+i*s|0;l<0?l+=u:l>=u&&(l-=u);let d=f[l*180+c];if(!(d<=a)){a=d;for(let t=0;t<g&&y[t]<d;t++){let n=(d-y[t])/s,r=e*g+t;n>N[r]&&(N[r]=n)}}}}for(let e=0;e<g;e++){let t=0;for(let n=0;n<j.length;n++){let r=N[n*g+e];t+=1/(1+r*r)}P[e]=t/j.length*255+.5}for(let n=0;n<g;n++){let r=((n*h+t)*m+e)*2+1;v[r]=P[n],v[r+2]=P[n]}}e%16==14&&await t()}for(let e=0;e<m;e++){let n=Math.min(u-1,(e+.5)*_|0);for(let e=0;e<D;e++)A[e]=+(f[n*180+Math.floor(k[e])+90]>6);for(let t=0;t<D;t++){if(!A[t])continue;let n=k[t]>0?-1:1,r=t;for(;A[r]&&r+n>=0&&r+n<D;)r+=n;for(let n=0;n<g;n++){let i=((n*h+t)*m+e)*2,a=((n*h+r)*m+e)*2;v[i]=v[a],v[i+1]=v[a+1]}}e%128==127&&await t()}let F=new o(v,m,h,g);return Object.assign(F,{format:c,type:r,minFilter:i,magFilter:i,wrapS:n,wrapT:a,wrapR:a,unpackAlignment:1,needsUpdate:!0}),{tex:F,sunAt:(t,n,r,i)=>{if(Math.abs(t)>19.5||n>T.TOP)return 1;let a=Math.floor(e.mod(r,u)/_),o=Math.max(0,Math.min(h-1,Math.floor(t+20))),s=Math.max(0,Math.min(g-1,Math.round(Math.sqrt(Math.max(0,n)/T.TOP)*(g-1)))),c=v[((s*h+o)*m+a)*2]/255;return e.smooth(-.015,.02,i-c*c)}}}async function A({core:n,kit:r,U:i,raw:a,scene:o,breathe:c,trees:v,cars:y}){let b=n.LOOP,x=n.live,ee=b/104,S=(e=0)=>({value:e});Object.assign(i,{uSpeed:S(50),uSide:S(1),uClose:S(9),uWet:S(1),uDust:S(0),uFwd:{value:new f(0,0,-1)}});let C=`precision highp float;precision highp int;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix;uniform vec3 uCam,uFwd,uCarP,uSun;uniform float uTime,uS,uY,uSpeed,uSide,uClose,uWet,uDust;
#define LOOP ${b.toFixed(1)}
${n.PATH_GLSL}
vec3 road(float s,float lat,float y){return vec3(pathX(s)+lat,y,-s);}
vec3 toR(vec3 w){return vec3(w.x-pathX(-w.z),w.y,-w.z);}
void clip(vec3 w){gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}
#define GONE {gl_Position=vec4(2.,2.,2.,1.);return;}
`,w={transparent:!0,depthWrite:!1,side:2,blending:5,blendSrc:201,blendDst:205,blendSrcAlpha:200,blendDstAlpha:201},T=(e,t,n=0)=>{let r=new s(e,t);return r.frustumCulled=!1,r.matrixAutoUpdate=!1,r.renderOrder=n,o.add(r),r},E=(n,r,i)=>{let a=new t;for(let e in n.attributes)a.setAttribute(e,n.attributes[e]);n.index&&a.setIndex(n.index);for(let[t,n,i]of r)a.setAttribute(t,new e(n instanceof Float32Array?n:new Float32Array(n),i));return a.instanceCount=i,a},D=()=>{let e=new h;return e.setAttribute(`position`,new m([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)),e.setIndex([0,1,2,0,2,3]),e},O=()=>Array.from({length:ee},()=>({a:[],b:[],n:0})),k=(e,t)=>e[Math.floor(n.mod(t,b)/104)],A=(()=>{let e=n.rng(1201),t=[],r=[],i=[],a=[],o=new f,s=new f,c=new f,l=new f;for(let n=0;n<40;n++){do o.set(e()*2-1,e()*2-1,e()*2-1);while(o.lengthSq()>1);l.set(e()-.5,e()*.8,e()-.5).normalize(),s.set(e()-.5,e()-.5,e()-.5).cross(l).normalize(),c.crossVectors(l,s);let u=e(),d=n*4;for(let[e,n]of[[-1,-1],[1,-1],[1,1],[-1,1]])t.push(s.x*e+c.x*n*.62,s.y*e+c.y*n*.62,s.z*e+c.z*n*.62),r.push(o.x,o.y,o.z,u),i.push(e,n);a.push(d,d+1,d+2,d,d+2,d+3)}let u=new h;return u.setAttribute(`position`,new m(t,3)),u.setAttribute(`lc`,new m(r,4)),u.setAttribute(`q`,new m(i,2)),u.setIndex(a),u})(),j=O(),M=O(),N=(e,t,r,i,a,o,s,c)=>{let l=k(j,e);l.a.push(t,r,n.mod(e,b),i),l.b.push(a,o,s,c),l.n++},P=(e,t,r,i,a,o)=>{for(let n=0;n<21;n++){let o=r()*6.283,s=Math.sqrt(r()),c=r();N(e+Math.sin(o)*s*1.45,t+Math.cos(o)*s*1.25,3.3+c*2.3-s*s*.5,.66+r()*.36,n<a?i:i+1+r()*7,0,r(),0)}if(o){let a=k(M,e);a.a.push(t,.9+r()*.2,n.mod(e,b),0),a.b.push(i,0,0,0),a.n++}};{let e=n.rng(88);for(let t of v)P(t.s,t.lat,e,-2,13,!1);for(let t=9;t<b-9;t+=11.8)for(let r of[-1,1]){let i=t+(r>0?4:0),a=n.mod(i-118,208),o=Math.round((i-75)/149);if(v.some(e=>e.side===r&&Math.abs(e.s-i)<6)||n.LAMPS.some(e=>e.side===r&&Math.abs(e.s-i)<2.8)||n.GANTRIES.some(e=>Math.abs(e-i)<3.5)||a<2.5||a>205.5||Math.abs(i-75-o*149)<5&&(o%2?1:-1)===r)continue;let s=e();P(i,r*10.5,e,s<.4?-2:s*9-2,16,!0)}}await c();let F=e=>4.6+Math.max(1,Math.round((e-4.6)/3.2))*3.2;for(let e of n.BUILDINGS){if(e.row)continue;let t=n.rng(e.id*13+7),r=e.side,i=e.front,a=e.s1-e.s0,o=Math.max(e.h,9),s=n.rng(e.seed+5);s(),s(),s();let c=F(o),l=o>24&&s()<.65?F(o*(.5+s()*.2)):c;for(let n=0,o=t()<.42?0:1+Math.floor(t()*2.6);n<o;n++){let o=n===0?e.s0+.5:n===1?e.s1-.6:e.s0+1+t()*(a-2),s=Math.min(l,30),c=2.5+t()*4;for(let e=4.5;e<s;e+=.62)N(o+(t()-.5)*1.3+Math.sin(e*.7+n)*.35,r*(i-.36),e,.42+t()*.5,c+(e-4.5)*.28,1,t(),.86)}for(let n=0,o=t()<.3?0:3+Math.floor(t()*9);n<o;n++){let n=e.s0+.8+t()*(a-1.6),o=4.75+Math.floor(t()*Math.max(1,(Math.min(l,24)-4.6)/3.2))*3.2+.7,s=5+t()*7;for(let e of[-.3,.3])N(n+e,r*(i-.3),o,.3+t()*.12,s,2,t(),.6)}if(t()<.5)for(let n=e.s0+1;n<e.s1-.5;n+=3.1+t())N(n,r*(i-.75),2.95,.27,3.5+t()*2,2,t(),.1);if(t()<.62){let n=6+t()*6;for(let a=e.s0+.7;a<e.s1-.4;a+=1.05)N(a,r*(i+.15+t()*.5),l+.85+t()*.4,.55+t()*.45,n+t()*2,3,t(),.3),t()<.3&&N(a,r*(i-.3),l-.3-t()*1.2,.4,n+2+t()*2,3,t(),.8)}}await c();let te=a(C+`in vec3 position;in vec4 lc;in vec2 q;in vec4 a,b;out vec3 vR,vN,vW;out vec2 vQ;out vec3 vK;
void main(){float g=clamp((uY-b.x)/1.4+.0,0.,1.);if(b.x<-1.)g=1.;if(g<=0.)GONE
  float R=a.w*(.35+.65*g);vec3 c=lc.xyz*R;c.x*=1.-.82*b.w;vec3 off=position*(.092+.05*fract(lc.w*13.1))*(.55+.45*g)*(b.y==2.?.8:1.);off.x*=1.-.6*b.w;
  vec3 p=road(a.z,a.x,a.y)+c+off;p.x+=sin(uTime*1.3+a.z+lc.y*4.+b.z*9.)*.04*(1.-b.w);p.y+=sin(uTime*2.1+lc.x*9.+b.z*20.)*.012;
  vec3 w=(modelMatrix*vec4(p,1.)).xyz;vW=w;vR=toR(w);vQ=q;vN=normalize(lc.xyz+vec3(0.,.25,0.)+position*.3);vN.x*=1.+b.w*2.;vK=vec3(b.y,lc.w,b.z);clip(w);}`,`in vec3 vR,vN,vW;in vec2 vQ;in vec3 vK;
void main(){
  if(abs(vQ.y)>(1.-vQ.x*vQ.x)*.92+.06)discard;
  vec3 V=normalize(uCam-vW),N=normalize(vN);if(dot(N,V)<0.)N=normalize(N+V*.7);
  float r=fract(vK.y*7.3+vK.z*3.1);
  vec3 alb=mix(vec3(.028,.070,.012),vec3(.115,.165,.028),r*r+.25*vK.z);if(vK.x==1.)alb*=vec3(.85,1.,.9);if(vK.x==3.)alb=mix(alb,vec3(.16,.13,.035),step(.7,vK.z));
  float bloom=vK.x==0.?step(vK.z,.62*smoothstep(7.,9.5,uY))*step(vK.y,.72):vK.x==2.?step(vK.y,.34*smoothstep(6.,8.,uY)):0.;
  if(bloom>.5)alb=vK.x==0.?mix(vec3(.82,.42,.50),vec3(.95,.78,.76),r):(vK.z<.34?vec3(.70,.05,.04):vK.z<.67?vec3(.85,.50,.04):vec3(.80,.30,.50));
  vec2 li=lightAt(vR);
  vec3 c=alb*(uSunE*li.x*max(dot(N,uSun),0.)*.85+ambient(N)*(.28+.8*li.y)*(.7+.5*N.y*.5));
  float back=pow(max(dot(-V,uSun),0.),2.);
  c+=alb*vec3(.95,1.15,.34)*uSunE*li.x*(back*.7+.05)*(.35+.65*r);
  c*=.7+.3*smoothstep(-.1,.7,abs(vQ.y));
  o=pack(c,1.);}`,{side:2}),I=j.map(e=>T(E(A,[[`a`,e.a,4],[`b`,e.b,4]],e.n),te)),ne=(()=>{let e=new g(.09,.17,3.6,7,1,!0);return e.translate(0,1.8,0),e})(),L=a(C+`in vec3 position,normal;in vec4 a,b;out vec3 vR,vN,vW;
void main(){float g=b.x<-1.?1.:clamp((uY-b.x)/1.4,0.,1.);if(g<=0.)GONE
  vec3 w=(modelMatrix*vec4(road(a.z,a.x,0.)+position*vec3(a.y,.45+.55*g,a.y),1.)).xyz;vW=w;vR=toR(w);vN=normal;clip(w);}`,`in vec3 vR,vN,vW;void main(){vec3 N=normalize(vN),V=normalize(uCam-vW);vec2 li=lightAt(vR);
  float bark=texture(uNoise,vec2(atan(N.z,N.x)*.7,vR.y*.35)).g;vec3 alb=vec3(.085,.062,.045)*(.6+.8*bark);
  vec3 c=alb*(uSunE*li.x*max(dot(N,uSun),0.)+ambient(N)*(.25+.8*li.y))+uSunE*li.x*pow(1.-max(dot(N,V),0.),3.)*max(dot(-V,uSun),0.)*.12;o=pack(c,1.);}`),R=M.map(e=>T(E(ne,[[`a`,e.a,4],[`b`,e.b,4]],e.n),L));await c();let z=(()=>{let e=new h;e.setAttribute(`position`,new m([0,0,-.22,0,0,.16,-.62,0,.1,0,0,.16,0,0,-.22,.62,0,.1,-.05,0,.1,.05,0,.1,0,0,.34],3));let t=n.rng(55),r=new Float32Array(216);for(let e=0;e<54;e++)r.set([Math.floor(e/18),t(),t(),t()],e*4);return T(E(e,[[`a`,r,4]],54),a(C+`in vec3 position;in vec4 a;out vec3 vW;out float vT;
void main(){float born=a.x<.5?.6:a.x<1.5?8.6:10.6;if(uY<born)GONE
  float P=LOOP/3.,anchor=a.x*P/3.+120.,rel=mod(anchor-uS+40.,P)-40.;
  float k=clamp((190.-rel+a.y*30.)/170.,0.,1.),up=k*k*(3.-2.*k),side=a.x==1.?1.:-1.;
  float s=uS+rel+(a.z-.5)*16.+up*(10.+a.w*26.),lat=side*(12.5-up*(10.+a.w*14.))+(a.y-.5)*7.*(.3+up),y=13.+up*(7.+a.z*13.)+sin(uTime*.7+a.w*9.)*up*1.6+(a.w-.5)*2.;
  float beat=sin(uTime*(11.+a.z*4.)+a.w*30.),flap=step(.03,k)*(abs(position.x)*(beat*.62+.1));
  vec3 p=position*(.75+.2*a.y);p.y+=flap*(.75+.2*a.y);p.x*=mix(.25,1.,smoothstep(0.,.08,k));
  float an=side*-.6*(1.-up*.4)+(a.z-.5)*.5;p.xz=mat2(cos(an),sin(an),-sin(an),cos(an))*p.xz;
  vec3 w=road(s,lat,y)+p;vW=w;vT=abs(position.x);clip(w);}`,`in vec3 vW;in float vT;void main(){vec3 V=normalize(uCam-vW);float b=pow(max(dot(-V,uSun),0.),5.);o=pack(mix(vec3(.022,.022,.028),airC(-V)*.5,1.-exp(-distance(vW,uCam)*.002))+uSunE*b*.14*vT,1.);}`,{side:2}))})(),B=(()=>{let e=[],t=(t,n)=>{t=t.index?t.toNonIndexed():t,e.push([t,n])},n=(e,n,r,i,a,o,s,c=14,u=10)=>{let d=new l(1,c,u);d.scale(e,n,r),d.translate(i,a,o),t(d,s)};n(1.05,.72,2.2,0,0,0,0),n(.93,.58,1.25,0,.24,-.95,1),n(.2,.26,.9,0,.12,2.3,0,8,6);for(let e of[-1,1])for(let r of[-1,1]){let i=new u(.82,.07,6,22);i.rotateX(Math.PI/2),i.translate(e*2.05,.42,r*1.55),t(i,0);let a=new p(1.5,.09,.2);a.translate(e*1.15,.3,r*1.45),t(a,2);let o=new _(.76,20);o.rotateX(-Math.PI/2),o.translate(e*2.05,.42,r*1.55),t(o,4),n(.09,.09,.09,e*2.88,.42,r*1.55,3,6,4)}for(let e of[-.75,.75]){let n=new p(.08,.08,2.6);n.translate(e,-.92,0),t(n,2);for(let n of[-.8,.8]){let r=new p(.07,.4,.07);r.translate(e,-.72,n),t(r,2)}}let r=0;for(let[t]of e)r+=t.attributes.position.count;let i=new Float32Array(r*3),o=new Float32Array(r*3),s=new Float32Array(r),c=0;for(let[t,n]of e)i.set(t.attributes.position.array,c*3),o.set(t.attributes.normal.array,c*3),s.fill(n,c,c+t.attributes.position.count),c+=t.attributes.position.count;let f=new h;f.setAttribute(`position`,new d(i,3)),f.setAttribute(`normal`,new d(o,3)),f.setAttribute(`part`,new d(s,1));let m=[[.06,4.5,13,9,5],[.34,-5,17,-13,5],[.55,3,26,15,5.2],[.8,-2.5,15,-8,6.5],[.18,-8,30,17,9.6],[.44,7,23,-12,9.6],[.68,-4,39,21,9.6],[.91,1.5,28,-17,10.5],[.27,9,42,14,12]],g=new Float32Array(m.flatMap(e=>e.slice(0,4))),v=new Float32Array(m.map(e=>e[4]));return T(E(f,[[`a`,g,4],[`born`,v,1]],m.length),a(C+`in vec3 position,normal;in float part;in vec4 a;in float born;out vec3 vW,vN,vP;flat out float vM;
void main(){float g=clamp((uY-born)*1.5,0.,1.);if(g<=0.)GONE
  float rel=mod(a.x*520.+a.w*uTime-uS+90.,520.)-90.,s=uS+rel,fly=a.w<0.?-1.:1.;
  vec3 p=position;p.x*=fly;p.z*=-fly;vec3 n=normal;n.x*=fly;n.z*=-fly;
  float bank=sin(uTime*.5+a.x*20.)*.06;mat2 R=mat2(cos(bank),sin(bank),-sin(bank),cos(bank));p.xy=R*p.xy;n.xy=R*n.xy;
  vec3 w=road(s,a.y+sin(uTime*.23+a.x*9.)*1.2,a.z+sin(uTime*.9+a.x*31.)*.25)+p*g*1.3;vW=w;vN=n;vP=position;vM=part;clip(w);}`,`in vec3 vW,vN,vP;flat in float vM;void main(){
  vec3 N=normalize(vN),V=uCam-vW;float d=length(V);V/=d;if(dot(N,V)<0.)N=-N;vec3 R=reflect(-V,N);float nv=max(dot(N,V),0.),fr=.05+.95*pow(1.-nv,5.);
  vec3 env=R.y>0.?skyC(R):mix(vec3(.06,.055,.05),airC(R)*.4,smoothstep(-.4,0.,R.y));vec3 alb=vM<.5?vec3(.62,.64,.66):vM<1.5?vec3(.01,.015,.02):vec3(.06);
  if(vM>3.5){float a=.5+.5*sin(length(fract(vP.xz*.5)-.5)*34.+uTime*47.);if(fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9,78.2))+uTime)*43758.5)>.16+.14*a)discard;}
  vec3 c=alb*(uSunE*max(dot(N,uSun),0.)+ambient(N))+env*fr*(vM<1.5?1.:.4)+uSunE*pow(1.-nv,3.)*max(dot(-V,uSun),0.)*.4;
  if(vM==1.)c+=env*.12;
  if(vM>2.5&&vM<3.5)c=(vP.x>0.?vec3(.1,1.,.5):vec3(1.,.12,.08))*(.6+5.*step(.86,fract(uTime*.9+vP.z*.2)));
  c=mix(c,airC(-V),1.-exp(-d*uBeta*.55));o=pack(c,1.);}`,{side:2}))})();await c();let V=(()=>{let e=n.rng(61),t=[];for(let n of r.steam)for(let r=0;r<6;r++)t.push(n.x,-n.z,r/6+e()*.08,1);for(let r=0;r<520;r++){let r=e()*b,i=(e()<.5?-1:1)*(5.4+e()*3.4);t.push(n.pathX(r)+i,r,e(),0)}return T(E(D(),[[`a`,t,4]],t.length/4),a(C+`in vec3 position;in vec4 a;out vec3 vW,vR;out vec3 q;
void main(){float rel=mod(a.y-uS+LOOP*.5,LOOP)-LOOP*.5;if(rel<-12.||rel>170.)GONE
  float vent=a.w,age=fract(uTime*(vent>.5?.17:.075)+a.z),seed=fract(a.z*91.7+a.y);
  float y=vent>.5?.25+age*3.4:.12+age*1.2,sz=vent>.5?.28+age*1.35:.55+age*1.1;
  vec3 p=vec3(a.x+sin(age*4.+seed*9.)*.3*age+age*.7*(seed-.3),y,-(uS+rel-age*(vent>.5?1.4:.8)));
  vec3 to=normalize(p-uCam),X=normalize(cross(to,vec3(0.,1.,0.))),Y=cross(X,to);
  vec3 w=p+(X*position.x*(vent>.5?1.:1.9)+Y*position.y)*sz;vW=w;vR=toR(p);
  float fade=(vent>.5?.42:.11*max(1.-uY/7.,0.))*smoothstep(0.,.18,age)*(1.-smoothstep(.45,1.,age))*smoothstep(3.,11.,distance(p,uCam))*(1.-smoothstep(120.,170.,rel));
  q=vec3(position.xy,fade);if(fade<.004)GONE clip(w);}`,`in vec3 vW,vR;in vec3 q;void main(){float R=dot(q.xy,q.xy);if(R>1.)discard;
  float n=texture(uNoise,q.xy*.21+vec2(vR.z*.13,vR.x*.17-uTime*.025)).r,m=texture(uNoise,q.xy*.67+vec2(vR.z*.3,-uTime*.06)).r;
  float a=q.z*(1.-R)*(1.-R)*smoothstep(.34,.72,n*.66+m*.34)*2.2;a=min(a,.6);
  vec3 V=normalize(uCam-vW);float fwd=max(dot(-V,uSun),0.);vec2 li=lightAt(vec3(vR.x,vR.y,vR.z));
  vec3 c=uSkyE*.55*(.4+.6*li.y)+uSunE*li.x*(.14+1.3*pow(fwd,5.));
  o=vec4(pk(c)*a,a);}`,w),5)})(),H=(()=>{let e=n.rng(62),t=new Float32Array(2480);for(let n=0;n<620;n++)t.set([e(),e(),e(),n<260?0:1+n%4],n*4);let r=Float32Array.from({length:620},(e,t)=>t);return T(E(D(),[[`a`,t,4],[`ix`,r,1]],620),a(C+`in vec3 position;in vec4 a;in float ix;uniform vec4 uCars[9];out vec3 vW,vR;out vec4 q;
void main(){
  int who=int(a.w+.5);vec4 car=uCars[who];if(car.y<-9000.)GONE
  float dir=who==0?1.:(car.x<0.?-1.:1.),life=.28+a.x*.4,ph=uTime/life+a.y*7.,k=floor(ph),ag=fract(ph),z=fract(sin(k*12.9+ix*78.2)*43758.5),z2=fract(sin(k*39.3+ix*11.1)*24634.6);
  vec3 F=vec3(0.,0.,-dir),R=vec3(1.,0.,0.),o=who==0?uCarP:road(car.y,car.x,0.);
  float side=mod(ix,2.)*2.-1.,T=ag*life;bool burst=who==0&&side*uSide>0.&&uClose<.5;
  float b=burst?smoothstep(.5,.05,uClose):0.;bool sheet=burst&&z2>.35;
  float wet=max(uWet,b*.8);if(!sheet&&wet<.04)GONE
  float spd=who==0?uSpeed:uSpeed*(dir>0.?.5:.38),drag=(1.-exp(-T*3.2))/3.2;
  vec3 p=o+F*-1.55+R*side*(.86+z*.14);p-=F*(spd*T-drag*spd*(.62+z*.3))*.34;
  p+=R*side*(.5+z2*1.5)*T*(.5+z);p.y+=.08+(1.+z2*2.2)*T-3.*T*T;
  float sz=(.09+T*(1.1+z))*(who==0?1.:1.25);
  if(sheet){float u=(uClose+a.x*.16);p=o+F*(1.6-z*5.5-u*5.)+R*side*(1.05+u*(2.+4.*z));p.y=.15+(2.8+3.4*a.y)*u-5.5*u*u+z*.5;sz=(.14+u*.95)*(.4+z);}
  if(p.y<.02)p.y=.02;
  vec3 to=normalize(p-uCam),X=normalize(cross(to,vec3(0.,1.,0.))),Y=cross(X,to);float an=z*6.28;vec2 c=mat2(cos(an),sin(an),-sin(an),cos(an))*position.xy;vec3 w=p+(X*c.x+Y*c.y)*sz;
  float al=(sheet?min(1.,b*1.4)*.66*(1.-.45*ag):.085*wet*smoothstep(0.,.08,ag)*pow(1.-ag,1.6))*smoothstep(1.2,3.5,distance(p,uCam));
  vW=w;vR=toR(p);q=vec4(position.xy,al,sheet?z2+2.:z2);clip(w);}`,`in vec3 vW,vR;in vec4 q;void main(){float R=dot(q.xy,q.xy);if(R>1.)discard;
  float n=texture(uNoise,q.xy*.34+q.w*7.).r,g=texture(uNoise,q.xy*1.7+q.w*3.).g;
  float a=q.z*pow(1.-R,1.3)*smoothstep(.3,.7,n+.18*(1.-R))*(.55+.9*step(.62,g));float drop=step(2.,q.w)*smoothstep(.60,.70,texture(uNoise,q.xy*.9+q.w*5.3).g);a=step(2.,q.w)>.5?q.z*(drop*(1.-R)*1.5+.55*pow(1.-R,1.5)*smoothstep(.3,.75,n)):a;a=min(a,.85);
  vec3 V=normalize(uCam-vW);float fwd=max(dot(-V,uSun),0.);vec2 li=lightAt(vec3(vR.x,max(vR.y,.3),vR.z));
  vec3 c=uSkyE*.6+uSunE*li.x*(.22+2.4*pow(fwd,4.))*(1.+drop*1.5)+step(2.,q.w)*uSunE*.3;o=vec4(pk(c)*a,a);}`,w),6)})(),U=(()=>{let e=n.rng(63),t=new Float32Array(1680);for(let n=0;n<420;n++)t.set([e(),e(),e(),e()],n*4);return T(E(D(),[[`a`,t,4]],420),a(C+`in vec3 position;in vec4 a;out vec3 vW;out vec3 q;
void main(){float amt=.3*smoothstep(7.4,8.4,uY)+.7*smoothstep(9.,11.,uY);if(a.w>amt)GONE
  vec3 B=vec3(26.,7.,60.),p=a.xyz*B+vec3(sin(uTime*.4+a.w*30.)*.8+uTime*.5,-uTime*(.35+a.x*.3),uTime*(a.y-.5));
  vec3 c=vec3(uCam.x,3.4,uCam.z+uFwd.z*26.);p=mod(p-c+B*.5,B)-B*.5+c;
  float an=uTime*(2.+a.x*4.)+a.w*40.;vec3 X=vec3(cos(an),sin(an*.7),sin(an)),Y=vec3(-sin(an*.6),cos(an*.6),.3);
  vec3 w=p+(X*position.x+Y*position.y*.65)*.045;vW=w;q=vec3(position.xy,a.z);if(distance(p,uCam)<3.)GONE clip(w);}`,`in vec3 vW;in vec3 q;vec3 toRoad(vec3 w){return vec3(w.x-pathX(-w.z),w.y,-w.z);}void main(){if(dot(q.xy,q.xy)>1.)discard;vec3 V=normalize(uCam-vW);vec3 alb=mix(vec3(.80,.38,.48),vec3(.96,.80,.76),q.z);vec2 li=lightAt(toRoad(vW));
  o=pack(alb*(uSkyE*.8+uSunE*li.x*(.35+.8*pow(max(dot(-V,uSun),0.),2.))),1.);}`,{side:2}))})(),re=O();{let e=n.rng(64),t=(t,r,i,a)=>{let o=k(re,t);o.a.push(r,i,n.mod(t,b),e()),o.b.push(a),o.n++};for(let r of n.BUILDINGS){if(r.row>1)continue;let i=Math.max(r.h,9),a=F(i)+.85,o=r.side*r.front,s=r.s1-r.s0,c=n.rng(r.seed+5);c(),c(),c();let l=r.row?a:i>24&&c()<.65?F(i*(.5+c()*.2))+.85:a;for(let n=0,i=s*(r.row?5:13);n<i;n++)t(r.s0+e()*s,o,l,1);if(!r.row){for(let n=0;n<90;n++)t(r.s0+n%2*s,o,4.6+e()*(l-4.6),.6);if(l<a)for(let n=0;n<50;n++)t(r.s0+e()*s,o+r.side*3,a,1)}}for(let r of n.LAMPS)for(let n=0;n<26;n++)t(r.s+(e()-.5)*.2,r.lat-r.side*e()*(n%2?r.arm:0),n%2?r.h+.1:e()*r.h,.25)}await c();let ie=a(C+`in vec3 position;in vec4 a;in float spread;out vec3 q;out vec4 vC;
void main(){if(fract(a.w*17.3)>uDust*.95)GONE
  float age=fract(uTime*(.10+a.w*.14)+a.w*53.),an=a.w*437.;
  vec3 p=road(a.z,a.x,a.y)+vec3(sin(an+uTime*.8)*.35-sign(a.x)*age*.5,age*age*(1.2+fract(a.w*9.)*2.6)+sin(an*3.)*.12,cos(an*1.7+uTime*.6)*.4)*spread*(.25+uDust);
  vec3 w0=(modelMatrix*vec4(p,1.)).xyz;float d=distance(w0,uCam);if(d>260.)GONE
  vec3 to=normalize(w0-uCam),X=normalize(cross(to,vec3(0.,1.,0.))),Y=cross(X,to);float sz=max(.028+.03*fract(a.w*31.),d*.0011);
  vec3 w=w0+(X*position.x+Y*position.y)*sz*2.;float tw=pow(.5+.5*sin(uTime*(3.+fract(a.w*7.)*9.)+a.w*200.),6.);
  vec3 V=normalize(uCam-w0);
  vC=vec4(mix(vec3(1.,.66,.36),vec3(.62,.80,1.),step(.62,fract(a.w*3.7)))*(.10+.85*tw+.3*pow(max(dot(-V,uSun),0.),3.)),sin(age*3.1416)*(1.-smoothstep(180.,260.,d)));q=vec3(position.xy,0.);clip(w);}`,`in vec3 q;in vec4 vC;void main(){float r=dot(q.xy,q.xy);float g=exp(-r*11.)+exp(-abs(q.y)*14.)*exp(-abs(q.x)*3.)*.35+exp(-abs(q.x)*14.)*exp(-abs(q.y)*3.)*.35;o=vec4(vC.rgb*vC.a*g*max(1.-r*.5,0.)*.55,0.);}`,{...w,blendDst:201}),W=re.map(e=>T(E(D(),[[`a`,e.a,4],[`spread`,e.b,1]],e.n),ie,6));await c();let G=[I,R,W],K=e=>{for(let t of e)t.updateMatrix(),t.matrixWorld.copy(t.matrix)},q=[];return{level(e){let t=[20,30,40][e]*6;for(let e of I)e.geometry.setDrawRange(0,t);V.geometry.setDrawRange(0,6),H.geometry.instanceCount=[340,460,620][e],U.geometry.instanceCount=[160,280,420][e]},update(e,t,r,a){n.ring(I,104,t,a?320:6,a?40:x.level?230:150),n.ring(R,104,t,a?320:6,a?40:230),n.ring(W,104,t,a?260:0,a?20:230);let o=n.clamp((r-11.2)/2.8);i.uDust.value=o;for(let e of W)e.visible=e.visible&&o>.01;for(let e of G)K(e);i.uSpeed.value=x.speed,i.uSide.value=x.closeSide,i.uClose.value=x.close,i.uWet.value=n.clamp(1.05-r/9),i.uFwd.value.set(0,0,a?1:-1),z.visible=r>.5&&!a,B.visible=r>4.9&&!a,V.visible=!a,H.visible=!a,U.visible=r>7.3&&!a},mirror(e){let t=[z,B,V,H,U,...W];if(e){q=t.map(e=>e.visible);for(let e of t)e.visible=!1}else t.forEach((e,t)=>{e.visible=q[t]})}}}var j=1.3*Math.PI/180,M=e=>(8.6+.58*e)*Math.PI/180;async function N({THREE:e,renderer:t,core:n,breathe:r}){let i=await y(t,n,r),a=n.live,o=e.Vector3,s=n.LOOP,c=D(n),l=await k({core:n,breathe:r,azim:j,trees:c}),u=(e=0,t=0,n=0)=>({value:new o(e,t,n)}),d=(e=0)=>({value:e}),f={uFac:i.U.uFac,uShop:i.U.uShop,uSign:i.U.uSign,uLed:i.U.uLed,uStone:i.U.uStone,uWalk:i.U.uWalk,uNoise:i.U.uNoise,uHz:{value:l.tex},uEnv:{value:null},uM:{value:null},uCam:u(),uSun:u(0,.14,-1),uSunE:u(4,2.3,1),uSkyE:u(.4,.55,.85),uSunTan:d(.13),uTime:d(),uY:d(),uFlat:d(),uQ:d(2),uHigh:d(),uS:d(),uMir:d(),uCarP:u(),uCars:{value:Array.from({length:9},()=>new e.Vector4(0,-9999,1.3,2.3))},uK:{value:new e.Vector2},uIV:{value:new e.Matrix4},uBeta:d(.0034)},p=`
#define LOOP ${s.toFixed(1)}
${n.PATH_GLSL}
uniform highp sampler3D uHz;uniform sampler2D uNoise,uEnv;
uniform vec3 uSun,uSunE,uSkyE,uCam;uniform float uSunTan,uTime,uY,uFlat,uQ,uHigh,uBeta,uMir;
/** r = (lat, height, s). x: how much of the sun reaches it, y: how much sky it sees */
vec2 lightAt(vec3 r){
  if(abs(r.x)>19.5){float k=smoothstep(3.,24.,r.y);return vec2(max(k,.25),.5+.5*k);}
  vec2 t=texture(uHz,vec3(r.z/LOOP,r.x/40.+.5,(sqrt(clamp(r.y,0.,48.)/48.)*11.+.5)/12.)).rg;float h=t.x*t.x;
  return vec2(max(smoothstep(h-.008,h+.012,uSunTan),smoothstep(34.,48.,r.y)),t.y);}
/** the colour of lit air looking along d: cool haze, blazing warm towards the sun */
vec3 airC(vec3 d){float c=max(dot(d,uSun),0.),c2=c*c,c8=c2*c2*c2*c2;
  return uSkyE*.62+uSunE*(.035+.05*c2+.10*c8+.22*c8*c8*c8*c8);}
vec3 skyC(vec3 d){
  float e=max(d.y,0.),c=max(dot(d,uSun),0.);
  vec3 a=mix(vec3(.50,.66,.90),vec3(.075,.19,.50),pow(smoothstep(0.,.75,e),.6));
  a=mix(a,vec3(1.15,.66,.36),pow(c,3.)*exp(-e*3.2)*.85);
  a+=vec3(.30,.13,.10)*exp(-e*7.)*(1.-c);
  vec2 q=d.xz/(e+.11);
  float n=texture(uNoise,q*vec2(.055,.085)+vec2(uTime*.0011,.13)).r,m=texture(uNoise,q*vec2(.19,.34)+vec2(uTime*.0024,.71)).r;
  float cov=smoothstep(.56,.83,n+m*.42-.2)*smoothstep(.015,.13,e);
  vec3 cl=mix(vec3(.30,.33,.46),vec3(1.9,.93,.50),pow(c,2.)*.85+.08)*(1.-.45*smoothstep(.55,.95,m));
  cl+=vec3(2.2,1.3,.7)*pow(c,10.)*(1.-smoothstep(.62,.8,n+m*.42-.2));
  a=mix(a,cl,cov*.82);
  float wisp=texture(uNoise,q*vec2(.021,.16)+vec2(.4,uTime*.0006)).r;a+=vec3(.36,.22,.19)*smoothstep(.52,.86,wisp)*smoothstep(.04,.3,e)*(.35+c);
  a=mix(a,airC(d),exp(-e*11.));
  float c2=c*c,c8=c2*c2*c2*c2,c64=pow(c8,8.);
  a+=uSunE*(c64*c64*.30+pow(c64,18.)*.9+smoothstep(.999935,.999975,dot(d,uSun))*16.*(1.-cov*.6));
  return a;}
`,m=`precision highp float;precision highp int;precision highp sampler2DArray;out vec4 o;
${p}${w}
float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
/** the two street fronts in today's light, seen from r (road space) along d (world) */
vec3 envAt(vec3 r,vec3 d,float rough){
  float side=d.x<0.?0.:1.,plane=(side*2.-1.)*12.2-r.x,t=clamp(plane/(abs(d.x)<1e-3?(side*2.-1.)*1e-3:d.x),0.,300.),y=r.y+d.y*t,g=1.;
  if(y<0.){return mix(vec3(.055,.048,.045),airC(d)*.25,.3)*(.6+uSunE.r*.1);}
  float lod=clamp(log2(1.+(rough*t*2.+t*.012)*1.5),0.,6.);
  vec4 c=textureLod(uEnv,vec2((r.z-d.z*t)/LOOP,(clamp(y/44.,.012,.988)+side)*.5),lod);
  float open=max(1.-c.a,smoothstep(40.,44.,y));
  vec3 w=c.rgb*c.rgb*6.;w=mix(w,airC(d)*.8,1.-exp(-t*.0035));
  return mix(w,skyC(d),open);}
vec3 ambient(vec3 N){float up=N.y*.5+.5;vec3 h=vec3(uSun.x,0.,uSun.z);
  return mix(vec3(.30,.22,.17)*(.25+uSunE.r*.09),uSkyE,up*up*.75+up*.25)+uSunE*.045*(1.-abs(N.y))*(.6+.4*dot(N,h));}
float ggx(vec3 N,vec3 V,vec3 Ld,float ro,float F0){vec3 H=normalize(V+Ld);float a=ro*ro,a2=a*a,nh=max(dot(N,H),0.),nl=max(dot(N,Ld),0.),nv=max(dot(N,V),.001),q=nh*nh*(a2-1.)+1.;
  float k=a*.5,G=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k)),F=F0+(1.-F0)*pow(1.-max(dot(V,H),0.),5.);return a2/(3.1416*q*q)*G*F*nl*3.1416;}
vec4 pack(vec3 c,float a){return vec4(pk(min(c,vec3(80.))),a);}
`,h=(t,n,r={})=>new e.RawShaderMaterial({glslVersion:e.GLSL3,uniforms:f,vertexShader:t,fragmentShader:m+n,...r}),g=S(n).replace(`vR.y/20.-1.`,`vR.y/22.-1.`),_=h(g,`in vec3 vW,vN,vC,vR;in vec2 vU;flat in int vM;uniform sampler2DArray uFac;uniform sampler2D uStone,uWalk;
void main(){
  vec3 N=normalize(vN),V=uCam-vW;float dist=length(V);V/=dist;if(uFlat==0.&&dot(N,V)<0.)N=-N;
  if(uFlat!=0.){V=normalize(vec3((vR.x>0.?-1.:1.),0.,.35));if(dot(N,V)<0.)N=-N;}
  vec3 Nr=vec3(N.x,N.y,-N.z);vec2 dx=dFdx(vU),dy=dFdy(vU);
  vec2 li=lightAt(vR+Nr*vec3(1.15,.25,1.6));float vis=li.x,open=li.y,nl=max(dot(N,uSun),0.);
  vec3 sun=uSunE*vis,amb=ambient(N)*(.22+.95*open);
  float grain=texture(uNoise,vec2(vR.z*.09+vR.x*.07,vR.y*.11)).r,dirt=texture(uNoise,vec2(vR.z*.031+vR.x*.02,vR.y*.012+.4)).r;
  vec3 alb=vec3(.2),c;float ro=.75,F0=.04,env=0.;vec3 Nm=N;
  if(vM<4){
    vec4 t=textureGrad(uFac,vec3(vU,float(vM)),dx,dy);float a=t.a,glass=1.-smoothstep(.02,.28,a),lit=smoothstep(.45,.95,a);
    float block=floor(vR.z/13.2),hb=hh(vec2(block,vR.x>0.?3.:7.)),hb2=hh(vec2(block*1.7,11.));
    // a street is never one colour: stucco, sandstone, brick, white render, slate
    vec3 pal=hb<.2?vec3(1.38,1.22,.98):hb<.38?vec3(1.34,.86,.62):hb<.55?vec3(.98,.99,1.):hb<.72?vec3(1.62,1.56,1.46):hb<.86?vec3(.72,.82,.92):vec3(1.2,1.02,.82);
    vec2 pane=floor(vU*vec2(vM==1?16.:8.,16.));float hp=hh(pane+vec2(block*7.,float(vM))),hp2=hh(pane*1.7+block);
    float glassy=max(glass,lit);
    vec3 wall=(t.rgb*(vM==1?1.6:2.5)*mix(vec3(1.),pal,.9)*mix(vec3(1.),vC,.45)+.012)*(.78+.44*grain)*(1.-.38*smoothstep(.45,.75,dirt)*(1.-.6*smoothstep(4.,30.,vR.y)));
    wall=mix(wall,wall*vec3(.55,.6,.66),(1.-smoothstep(4.6,7.5,vR.y))*.5*(1.-clamp(uY/9.,0.,1.))); // the foot of every wall is still wet
    vec3 cw=wall*(sun*nl+amb);
    cw+=sun*ggx(N,V,uSun,.6,.04)*.6;
    // windows are sheets of glass, never quite flat: each pane catches its own piece of sky
    vec3 Ng=normalize(N+(vec3(hp,hp2,fract(hp*7.3))-.5)*.032+vec3(0.,(fract(vU.y*16.)-.5)*.006,0.));
    vec3 R=reflect(-V,Ng);float fr=.10+.90*pow(1.-max(dot(Ng,V),0.),4.);
    float solar=smoothstep(6.,7.,uY)*step(.62,hb2);
    fr=mix(fr,max(fr,.34),vM==1?.7:0.);fr=mix(fr,max(fr,.5),solar);
    vec3 tint=mix(mix(vec3(1.),vec3(.78,.90,1.),step(.5,hb2)),vec3(.42,.92,1.05),solar);
    // behind the glass: a dim room, a blind, sometimes a lamp that was never switched off
    vec3 room=vec3(.014,.016,.02)*(.5+2.*open)+vec3(.20,.17,.13)*step(.72,hp2)*(sun*nl*.45+amb*.55)*step(.55,fract(vU.y*16.));
    if(lit>.01&&hp>.8)room+=t.rgb*(.55+.6*vC)*.75;else room+=t.rgb*lit*.025;
    vec3 cg=room*(1.-fr)+envAt(vR+Nr*.05,R,.015)*tint*fr*1.05;
    float g=max(dot(R,uSun),0.);cg+=uSunE*vis*(pow(g,900.)*14.+pow(g,60.)*.20)*fr;
    c=mix(cw,cg,glassy);
  } else {
    if(vM==4){alb=vC*textureGrad(uStone,vU,dx,dy).rgb*2.3*(.8+.4*grain);ro=.65;}
    else if(vM==5){alb=vC*1.1+.015;ro=.34;F0=.28;env=.55;}
    else if(vM==6){alb=vC*1.5+.008;ro=.8;}
    else if(vM==7){alb=vC*1.1;ro=.22;F0=.05;env=1.;if(uY>2.&&vR.y>1.75&&vR.y<2.55&&abs(vR.x)>9.3&&abs(vR.x)<11.8)discard;} // by 2037 the umbrellas are folded
    else if(vM==8){alb=vC*.35;ro=.05;F0=.12;env=1.;}
    else if(vM==9){
      vec3 t=textureGrad(uWalk,vU,dx,dy).rgb;float pave=step(abs(vR.x),14.)*step(vR.y,1.);
      float big=texture(uNoise,vR.xz*vec2(.06,.031)+.17).r,wet=smoothstep(.0,.14,big-(.38+uY*.026))*step(.5,N.y);
      alb=vC*mix(vec3(.42),vec3(.20)+vec3(dot(t,vec3(.33)))*3.2,pave)*(.8+.4*grain)*vec3(1.05,1.,.94);
      alb*=1.-.45*wet;ro=mix(.75,.09,wet);F0=.03;env=mix(.08,.75,wet);
      if(abs(vR.x)<9.6&&vR.y<.5){float kerb=smoothstep(7.3,8.4,abs(vR.x));alb*=.75+.25*kerb;}
    }
    c=alb*(sun*nl+amb*mix(1.,.6,step(vR.y,.6)*(1.-open)))+sun*ggx(N,V,uSun,ro,F0)*(vM==5?vC*2.5+.2:vec3(1.));
    if(env>0.&&dist<190.){vec3 R=reflect(-V,N);if(R.y<0.&&vM==9)R.y=-R.y;float fr=F0+(1.-F0)*pow(1.-max(dot(N,V),0.),5.);
      vec3 e=envAt(vR+vec3(0.,.03,0.),R,ro*.5);c=c*(1.-fr*env*.7)+e*fr*env*(vM==5?vC*1.8+.35:vec3(1.));}
    // edges that stick out catch the low sun
    c+=sun*alb*pow(1.-max(dot(N,V),0.),3.)*max(dot(-V,uSun),0.)*.6;
  }
  if(uFlat!=0.){o=vec4(sqrt(clamp(c/6.,0.,1.)),1.);return;}
  o=pack(c,1.);}`,{side:e.DoubleSide}),T=h(g,`in vec3 vW,vN,vC,vR;in vec2 vU;flat in int vM;uniform sampler2D uShop,uSign,uLed;
void main(){vec2 dx=dFdx(vU),dy=dFdy(vU);
  vec3 N=normalize(vN),V=uCam-vW;float dist=length(V);V/=dist;if(dot(N,V)<0.)N=-N;
  if(uFlat!=0.){V=normalize(vec3((vR.x>0.?-1.:1.),0.,.35));if(dot(N,V)<0.)N=-N;}
  vec3 Nr=vec3(N.x,N.y,-N.z);vec2 li=lightAt(vR+Nr*vec3(1.1,.2,1.5));vec3 sun=uSunE*li.x*max(dot(N,uSun),0.),amb=ambient(N)*(.2+.9*li.y),R=reflect(-V,N);
  float fr=.05+.95*pow(1.-max(dot(N,V),0.),5.),peak=max(vC.r,max(vC.g,vC.b));vec3 hue=vC/max(peak,1e-3),c;
  if(vM==10){vec3 t=textureGrad(uShop,vU,dx,dy).rgb;float open=step(.45,hh(vec2(floor(vR.z/4.7),vR.x>0.?1.:2.)));
    c=t*vC*(.07+.5*open)+vec3(.006);c=c*(1.-fr)+envAt(vR,R,.02)*max(fr,.11);}
  else if(vM==11){vec3 t=textureGrad(uSign,vU,dx,dy).rgb;float m=max(t.r,t.g);vec3 face=mix(vec3(.30,.29,.27),hue*.55+.05,.55);
    c=mix(face*.55,vec3(.62,.6,.55),smoothstep(.04,.5,m))*(sun+amb)+hue*m*.14*step(.6,hh(floor(vR.zy*.4)));c+=envAt(vR,R,.1)*fr*.6;}
  else if(vM==12){vec3 t=textureGrad(uLed,vU,dx,dy).rgb;c=t*.34+vec3(.008);c=c*(1.-fr)+envAt(vR,R,.02)*max(fr,.09);}
  else {
    float ax=abs(vR.x);
    bool signal=ax>7.4&&ax<8.1&&vR.y>2.4&&vR.y<5.4,gantry=ax<7.2&&vR.y>7.3&&vR.y<9.1,small=peak>1.&&vR.y<2.4&&ax>6.8&&ax<10.;
    if(signal)c=vC*.34+vec3(.004);
    else if(gantry)c=vC*.20+vec3(.05);
    else if(small)c=hue*.14*(sun+amb)+vec3(.02);
    else if(peak<2.){ // a window: most are dark glass by now
      float h=hh(vec2(floor(vR.z/2.1),floor(vR.y/3.2)+vR.x*.1));
      c=vec3(.012,.015,.02)*(1.-fr)+envAt(vR,R,.02)*max(fr,.1)+(h>.78?vC*.6:vec3(0.));}
    else { // neon tubes and lamps, switched off: pale glass with a memory of its colour
      c=mix(vec3(.5),hue*.8,.42)*(sun+amb)*.8+envAt(vR,R,.15)*fr*.5;
      if(hh(floor(vR.zy*.23)+3.)>.86)c+=hue*.45;}
  }
  if(uFlat!=0.){o=vec4(sqrt(clamp(c/6.,0.,1.)),1.);return;}
  o=pack(c,1.);}`,{side:e.DoubleSide}),E=i.cityMeshes({lit:_,glow:T}),O=new e.Scene;O.matrixWorldAutoUpdate=!1,O.add(E.group);let N=new e.WebGLRenderTarget(2048,192,{depthBuffer:!0,wrapS:e.RepeatWrapping,minFilter:e.LinearMipmapLinearFilter,magFilter:e.LinearFilter,generateMipmaps:!0}),P=e=>{let t=M(e),n=Math.cos(t),r=Math.min(1,e/13);f.uSun.value.set(n*Math.sin(j),Math.sin(t),-n*Math.cos(j)),f.uSunTan.value=Math.tan(t),f.uSunE.value.set(7.2,3.9+1.3*r,1.7+1.7*r),f.uSkyE.value.set(.29+.06*r,.42+.09*r,.72+.1*r)},F=e=>x.indexOf(e),te=`in vec3 vW,vN,vR,vP,vCol;flat in int vM;flat in vec4 vF;
void main(){
  bool hero=vF.w>.5;vec3 N=normalize(vN),V=uCam-vW;float dist=length(V);V/=dist;if(dot(N,V)<0.)N=-N;
  vec3 alb=vec3(.03),em=vec3(0.);float ro=.45,me=0.,coat=0.;
  if(vM==${F(`paint`)}){alb=hero?vCol*vec3(.72,.22,.30):vCol*.42+.003;ro=.30;me=hero?.2:.45;coat=1.;}
  else if(vM==${F(`glass`)}){alb=vec3(.006,.008,.011);ro=.06;coat=1.;}
  else if(vM==${F(`interior`)}){alb=vec3(.09,.04,.028);ro=.6;}
  else if(vM==${F(`screen`)})em=vec3(.05,.35,.6);
  else if(vM==${F(`trim`)}){alb=vec3(.008);ro=.22;coat=.8;}
  else if(vM==${F(`carbon`)}){alb=vec3(.028,.03,.035);ro=.42;me=.35;coat=.8;}
  else if(vM==${F(`liner`)}){alb=vec3(.004);ro=.9;}
  else if(vM==${F(`chrome`)}){alb=vec3(.55,.56,.58);ro=.16;me=1.;}
  else if(vM==${F(`tail`)}){alb=vec3(.12,.004,.006);coat=1.;ro=.2;em=vec3(1.,.015,.012)*(hero?1.25*vF.y:2.6);}
  else if(vM==${F(`tailDim`)}){alb=vec3(.08,.003,.005);coat=1.;ro=.2;em=vec3(1.,.02,.02)*(.35*vF.y);}
  else if(vM==${F(`head`)}){alb=vec3(.3);coat=1.;ro=.1;em=vec3(.9,.95,1.)*(hero?1.2:4.5);}
  else if(vM==${F(`drl`)})em=vec3(.75,.86,1.)*4.;
  else if(vM==${F(`rubber`)}){alb=vec3(.014,.014,.015);ro=.7;}
  else if(vM==${F(`rim`)}){alb=vec3(.38,.39,.41);ro=.3;me=1.;coat=.4;}
  else if(vM==${F(`rimDark`)}){alb=vec3(.016);ro=.4;me=.8;}
  else if(vM==${F(`disc`)}){alb=vec3(.3,.3,.32);ro=.35;me=1.;}
  else if(vM==${F(`caliper`)}){alb=vec3(.85,.45,.015);ro=.3;coat=1.;}
  else if(vM==${F(`signal`)}){float on=vF.x*(vP.x)>0.?step(.45,fract(uTime*2.6)):0.;alb=vec3(.25,.09,.01);coat=1.;ro=.2;em=vec3(1.,.42,.015)*on*7.;}
  else if(vM==${F(`plain`)}){alb=vec3(.55);ro=.4;}
  vec2 li=lightAt(vec3(vR.x,vR.y+.4,vR.z));float vis=li.x,open=li.y,nl=max(dot(N,uSun),0.),nv=max(dot(N,V),0.);
  float occ=mix(.22,1.,smoothstep(-.05,.85,vR.y+N.y*.45));
  vec3 sun=uSunE*vis;
  vec3 bounce=vec3(.12,.10,.085)*(.35+uSunE.r*.12)*max(-N.y*.5+.5,0.);
  vec3 c=em+alb*(1.-me*.75)*(sun*nl*(hero?.6:1.)*(hero?vec3(1.,.8,.8):vec3(1.))+(ambient(N)*(.3+.85*open)+bounce)*occ);
  vec3 R=reflect(-V,N),F=mix(vec3(.04),alb,me);F+=(max(vec3(1.-ro),F)-F)*pow(1.-nv,5.);
  c+=sun*min(ggx(N,V,uSun,ro,.04),.5)*mix(vec3(.35),alb*2.,me)*(hero&&vM==${F(`paint`)}?.22:1.);
  if(me>.15||ro<.3)c+=min(envAt(vR,R,ro*ro),vec3(2.5))*F*occ*(.55+.45*open)*(hero?.55:1.);
  if(coat>0.){float fr=(hero?.045+.60*pow(1.-nv,4.6):.085+.915*pow(1.-nv,4.))*coat;vec3 Rc=R;vec3 e=min(envAt(vR,Rc,.012),vec3(hero?.62:2.6));
    if(Rc.y<0.)e=mix(e,vec3(.045,.042,.042)*(1.+2.*vis),smoothstep(0.,-.25,Rc.y));
    c=c*(1.-fr)+e*fr*occ*(hero?.8:1.5);float g=max(dot(Rc,uSun),0.);c+=sun*(pow(g,900.)*2.2+pow(g,60.)*.02)*coat;}
  // the low sun wraps a bright edge round everything it stands behind
  float edge=pow(1.-nv,3.)*smoothstep(-.1,.7,dot(-V,uSun));c+=sun*edge*(.10+.24*max(N.y,0.))*(hero?.12:.8)*occ*mix(vec3(1.),alb*2.+.25,hero?.8:0.);
  if(!hero&&vM==${F(`paint`)})c+=uSkyE*pow(max(N.y,0.),3.)*.10;
  bool g=vM==${F(`glass`)}&&hero;
  o=pack(c,0.);if(g)o.a=.82;}`,I=h(v(n),te,{side:e.DoubleSide}),ne=h(v(n),te,{transparent:!0,depthWrite:!1,blending:e.CustomBlending,blendSrc:e.SrcAlphaFactor,blendDst:e.OneMinusSrcAlphaFactor,blendSrcAlpha:e.ZeroFactor,blendDstAlpha:e.ZeroFactor}),L=i.carMeshes({body:I,glass:ne});O.add(L.group);let R=(()=>{let t=[],r=[];for(let e=0;e<=420;e++){let n=e/420*2-1,r=Math.sign(n)*Math.abs(n)**1.8*760;for(let e of[-7.05,0,7.05])t.push(e,0,r)}for(let e=0;e<420;e++)for(let t=0;t<2;t++){let n=e*3+t;r.push(n,n+1,n+3,n+1,n+4,n+3)}let i=new e.BufferGeometry;i.setAttribute(`position`,new e.Float32BufferAttribute(t,3)),i.setIndex(r);let a=e=>(e/s).toFixed(9),o=n.LAMPS.length,c=h(`precision highp float;in vec3 position;uniform mat4 viewMatrix,projectionMatrix;uniform float uS;out vec3 vW;out vec2 vR;out vec4 vC;
#define LOOP ${s.toFixed(1)}
${n.PATH_GLSL}
void main(){float s=floor(uS)+position.z;vR=vec2(position.x,s);vW=vec3(pathX(s)+position.x,0.,-s);vC=projectionMatrix*viewMatrix*vec4(vW,1.);gl_Position=vC;}`,`
in vec3 vW;in vec2 vR;in vec4 vC;uniform sampler2D uM;uniform vec2 uK;uniform vec4 uCars[9];
/** how much of the sun a car at rel (lat, s) takes from the ground; k lat and m height per metre towards the sun */
float carShade(vec2 rel,float k,float m,float H,float hl){
  float a=max(0.,-hl-rel.y),b=min(H/m,hl-rel.y),pen=.07+a*.022;
  if(b<a-pen*3.)return 1.;
  float x0=rel.x+a*k,x1=rel.x+max(a,b)*k,d=max(min(x0,x1)-.94,-.94-max(x0,x1));
  return 1.-smoothstep(-pen*3.,pen*3.,b-a)*(1.-smoothstep(-pen,pen,d));}
void main(){
  vec2 r=vR;vec3 V=uCam-vW;float d=length(V);V/=d;float ct=max(V.y,.0015),lod=clamp(1.-d/90.,0.,1.);
  float big=texture(uNoise,r*vec2(.040,${a(11)})+.3).r,mid=texture(uNoise,r*vec2(.11,${a(52)})).r;vec4 fi=texture(uNoise,r*vec2(.45,${a(610)})),fg=texture(uNoise,r*vec2(1.9,${a(2500)}));
  float x=abs(r.x),track=exp(-pow((abs(abs(x-3.5)-1.75)-.82)/.36,2.));
  // water lies in the hollows, the ruts and the gutter; wheels and sun take the rest away
  float w=big*.76+mid*.26-.02+smoothstep(5.6,7.,x)*.20+track*.05+(fi.r-.5)*.03*lod;
  float thr=.485+uY*.022;
  float soft=.02+d*.0006,pud=smoothstep(thr+.035-soft,thr+.08+soft,w),damp=smoothstep(thr-.16,thr+.07,w);
  float ro=mix(mix(.52,.30,damp),.055,pud);
  vec2 slope=(fi.ba-.5)*mix(mix(.20,.09,damp),.004,pud)*lod+(fg.ba-.5)*mix(.22,.0,max(pud,damp*.6))*lod+(texture(uNoise,r*vec2(.03,${a(24)})+uTime*vec2(.003,.006)).ba-.5)*.012*pud;
  vec3 N=normalize(vec3(slope.x,1.,-slope.y));
  float patch_=texture(uNoise,r*vec2(.021,${a(11)})+.6).r;
  vec3 alb=vec3(.082,.078,.074)*(.62+.62*patch_+.5*(fg.g-.5)*lod+.30*(fi.r-.5))*(1.-.16*track);
  float crack=smoothstep(.014,.0,abs(texture(uNoise,r*vec2(.11,${a(120)})).r-.5))*step(.55,big)*lod;alb*=1.-.45*crack;
  alb*=mix(1.,.70,damp)*mix(1.,.62,pud);
  float aw=fwidth(r.x)*.8,dash=step(fract(r.y/13.),.42);
  float ln=smoothstep(.085+aw,.075-aw,abs(x-3.5))*dash,ye=smoothstep(.062+aw,.05-aw,abs(x-.17));ln=max(ln,smoothstep(.075+aw,.062-aw,abs(x-6.62)));
  float worn=clamp(smoothstep(.20,.55,mid+.15)*(.72+.56*fg.g)*(1.-track*.25),0.,1.);
  alb=mix(alb,vec3(.56,.55,.50)*mix(1.,.6,damp),ln*worn*.9);alb=mix(alb,vec3(.55,.34,.045)*mix(1.,.6,damp),ye*worn*.9);
  // ---- shadows: buildings from the bake; lamps, gantries and cars worked out here
  vec2 li=lightAt(vec3(r.x,.12,r.y));float vis=li.x,open=li.y;
  float slopeX=(pathX(r.y+1.)-pathX(r.y-1.))*.5,k=uSun.x/-uSun.z-slopeX,m=uSunTan;
  float b0=floor((r.y-13.)/26.)+1.;
  for(int i=0;i<3;i++){float b=b0+float(i),S=b*26.+13.,t=S-r.y,sd=mod(mod(b,${o}.),2.)>.5?1.:-1.,h=t*m,pen=.02+t*.006;
    if(h<8.6&&t>0.)vis*=1.-(1.-smoothstep(.09-pen*.5,.11+pen,abs(r.x+k*t-sd*7.8)))*min(1.,.2/(pen+.09))*1.15;
    float ta=8.5/m,z=abs(S-ta-r.y),xx=(r.x+k*ta)*sd;vis*=1.-(1.-smoothstep(.1,.25+ta*.006,z))*step(4.9,xx)*step(xx,7.9)*.6;}
  ${n.GANTRIES.map(e=>`{float t=mod(${e.toFixed(1)}-r.y+LOOP*.5,LOOP)-LOOP*.5,h=t*m,pen=.05+t*.006;if(t>0.&&h<9.2)vis*=1.-.7*smoothstep(7.4-pen,7.6+pen,h)*(1.-smoothstep(8.6-pen,8.9+pen,h));}`).join(`
  `)}
  float ao=1.;
  for(int i=0;i<9;i++){vec4 c=uCars[i];vec2 rel=vec2(r.x-c.x,r.y-c.y);if(abs(rel.x)>9.||rel.y>c.w+1.||rel.y<-48.)continue;
    vis*=mix(1.,carShade(rel,k,m,c.z*.93,c.w*.96),.96);
    vec2 q=max(abs(rel)-vec2(.76,c.w-.38),0.);ao*=1.-.72*exp(-dot(q,q)*3.2)-.25*exp(-dot(q,q)*.55);}
  float nl=max(dot(N,uSun),0.);
  vec3 c=alb*(uSunE*vis*nl+(uSkyE*(.2+.95*open)+uSunE*.018)*ao);
  // the sun on the ground: a wide sheen where dry, a blazing path where wet
  float sp=ggx(N,V,uSun,max(ro,.075),.028);
  c+=uSunE*vis*ao*min(sp,1.6)*mix(mix(.34,.70,damp),.95,pud);
  float gl=step(.93,texture(uNoise,r*vec2(3.7,${a(5e3)})).g)*pow(max(dot(reflect(-V,N),uSun),0.),24.);c+=uSunE*vis*gl*lod*1.3*(1.-pud);
  // ---- what the water and the damp mirror
  float F=.022+.978*pow(1.-ct,5.);F*=mix(mix(.24,.62,damp),1.,pud);
  vec3 R;
  if(uQ>.5){
    vec2 uv=vec2(vC.x,-vC.y)/vC.w/1.12,kk=vec2(ct*1.4+.05,1.)*uK,bb=vec2(slope.x,-slope.y);
    float spread=max(ro*ro*1.9,.004);vec3 acc=vec3(0.);float W=0.;
    for(int i=0;i<6;i++){float t=float(i)/5.*2.-1.;float ww=exp(-t*t*1.2);vec2 q=uv+(bb*vec2(1.,.5)+vec2(t*spread*.14,t*spread))*kk;q.y=min(q.y,.985);
      acc+=un(textureLod(uM,q*.5+.5,clamp(log2(spread*260.),0.,5.)).rgb)*ww;W+=ww;}
    R=min(acc/W,vec3(9.));
  } else {vec3 dr=reflect(-V,N);R=envAt(vec3(r.x,.05,r.y),dr,ro*ro+.01);}
  c=c*(1.-F*.85)+R*F*(.18+.82*ao*ao)*(1.+.5*uHigh);
  // ---- years: the lane guides wake up in the sunlight, then solar lane paint
  float ys=smoothstep(10.,11.,uY);if(ys>0.){float e=exp(-pow((x-6.86)/.045,2.));c+=vec3(.12,.55,.72)*e*ys*.55;}
  o=pack(c,1.);}`,{side:e.DoubleSide}),l=new e.Mesh(i,c);return l.frustumCulled=!1,O.add(l),l})(),z=new e.Mesh(new e.BufferGeometry().setAttribute(`position`,new e.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),h(`precision highp float;in vec3 position;uniform mat4 uIV;out vec3 d;void main(){vec4 w=uIV*vec4(position.xy,1.,1.);d=w.xyz/w.w;gl_Position=vec4(position.xy,1.,1.);}`,`in vec3 d;void main(){o=pack(skyC(normalize(d-uCam)),1.);}`,{depthWrite:!1}));z.frustumCulled=!1,z.renderOrder=1,O.add(z);let B=await A({THREE:e,core:n,kit:i,U:f,raw:h,scene:O,breathe:r,trees:c,cars:L}),V=C(t),H=ee(V,{from:1.6,to:6.5,levels:6}),U=()=>({value:null}),re=V.pass(`precision highp sampler3D;${p}
uniform sampler2D d;uniform mat4 uIV;uniform float uN;
void main(){
  float z=textureLod(d,v,0.).r;vec4 w=uIV*vec4(v*2.-1.,z*2.-1.,1.);vec3 r=w.xyz/w.w-uCam;float full=z>=.99999?900.:length(r);r=normalize(r);
  float Lm=min(full,230.),j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))),T=1.,pt=0.;
  float c=max(dot(r,uSun),0.),c2=c*c,c8=c2*c2*c2*c2;
  vec3 src=uSunE*(.05*c2+.10*c8+.22*c8*c8*c8*c8+.035),amb=uSkyE*.62,I=vec3(0.);
  for(float i=0.;i<uN;i++){
    float u=(i+j)/uN,t=Lm*u*(.35+.65*u),dt=t-pt;pt=t;vec3 p=uCam+r*t;float s=-p.z,h=max(p.y,0.);
    vec2 li=lightAt(vec3(p.x-pathX(s),h,s));
    float low=exp(-h*.55)*texture(uNoise,vec2(p.x*.021,s*.009+uTime*.006)).r*2.6*max(1.-uY/8.,0.);
    float den=uBeta*(exp(-h/17.)+low)*smoothstep(3.,28.,t);
    float a=exp(-den*dt);I+=T*(1.-a)*(amb*(.35+.65*li.y)+src*li.x*1.12);T*=a;
  }
  if(full>Lm&&z<.99999){float a=exp(-uBeta*.55*(full-Lm));I+=T*(1.-a)*airC(r);T*=a;}
  o=vec4(I,T);}`,Object.assign(f,{d:U(),uN:d(20)})),ie=V.pass(`uniform sampler2D a,d,air,b;uniform mat4 uIV,uPrev;uniform vec2 px,lp,uNF;uniform float t,pulse,uN,uHigh,expo,flare,boost,dust,aspect;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float lin(float z){return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));}
vec3 agx(vec3 v){const mat3 A=mat3(.842479,.042328,.042376,.078434,.878469,.078434,.079224,.079166,.879143),B=mat3(1.196879,-.052897,-.052972,-.098021,1.151903,-.098043,-.099030,-.098961,1.151074);
  v=clamp(log2(max(A*v,1e-10)),-12.47393,4.026069);v=(v+12.47393)/16.5;vec3 x2=v*v,x4=x2*x2;
  v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;return clamp(B*v,0.,1.);}
void main(){
  vec2 uv=v;
  // the operator's hand: a breath of a pixel, never the camera itself
  uv+=vec2(sin(t*2.3)+.6*sin(t*5.9+1.),sin(t*3.1+2.)+.6*sin(t*7.3))*px*.32;
  if(boost>.01){float z=textureLod(d,uv,0.).r,far=smoothstep(14.,60.,lin(z)),band=exp(-pow((uv.y-lp.y+.09)*7.,2.));
    vec2 n=vec2(h(floor(vec2(uv.x*90.,uv.y*240.-t*31.))),h(floor(vec2(uv.x*70.+9.,uv.y*190.-t*23.))))-.5;
    n=vec2(sin(uv.y*260.-t*29.+sin(uv.x*37.)*3.),sin(uv.x*190.+t*17.+uv.y*90.));uv+=n*px*vec2(1.3,2.2)*boost*far*band;}
  float z=textureLod(d,uv,0.).r,zl=lin(z);
  // edges coming apart into light (the last years)
  float edge=0.;
  if(dust>0.){vec2 cell=floor(gl_FragCoord.xy/2.);vec2 o1=(vec2(h(cell),h(cell+7.3))-.5)*px*(10.+34.*dust);
    float z2=lin(textureLod(d,uv+o1,0.).r);edge=step(.12,abs(z2-zl)/min(z2,zl))*step(min(z2,zl),260.)*step(9.,min(z2,zl));
    if(edge>0.&&h(cell+floor(t*9.)*.37)<dust*.55){uv+=o1;z=textureLod(d,uv,0.).r;zl=lin(z);}}
  vec4 m=texture(a,uv);vec3 x=un(m.rgb);
  // a 180 degree shutter smears the street; the cars the camera follows stay sharp
  if(uN>.5&&m.a>.9){vec4 w=uIV*vec4(uv*2.-1.,z*2.-1.,1.);vec4 q=uPrev*vec4(w.xyz/w.w,1.);vec2 u=uv-(q.xy/q.w*.5+.5);float l=length(u/px);
    if(q.w>0.&&l>1.){u*=min(1.,54./l);float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5;vec3 s=x;float W=1.;
      for(float i=0.;i<uN;i++){vec4 k=texture(a,uv+u*((i+.5+j*.9)/uN-.5));float g=step(.9,k.a);s+=un(k.rgb)*g;W+=g;}x=s/W;}}
  // the air between, taken from the small buffer without bleeding over edges
  {vec2 ts=vec2(textureSize(air,0)),p=uv*ts-.5,f0=fract(p),b0=(floor(p)+.5)/ts;vec4 acc=vec4(0.);float W=0.;
    for(int i=0;i<4;i++){vec2 o2=vec2(i&1,i>>1),c=b0+o2/ts;float zc=lin(textureLod(d,c,0.).r);
      float wb=(o2.x>0.?f0.x:1.-f0.x)*(o2.y>0.?f0.y:1.-f0.y),wz=1./(.02+abs(zc-zl)/min(zc,zl));float ww=(wb+.02)*wz;acc+=texture(air,c)*ww;W+=ww;}
    acc/=W;x=x*acc.a+acc.rgb;}
  // halation: bright things bleed warm into the film around them
  vec3 bl=texture(b,uv).rgb;x+=bl*vec3(.045,.027,.018);
  // the sun in the lens: a soft veil, two faint ghosts
  if(flare>.001){vec2 q=(uv-lp)*vec2(aspect,1.);float rr=length(q);
    x+=vec3(1.,.55,.26)*flare*(.055*exp(-rr*3.6)+.18*exp(-rr*14.)+.05*exp(-abs(q.y)*60.)*exp(-rr*2.6));
    vec2 g=(uv-(1.-lp))*vec2(aspect,1.);x+=flare*(vec3(.12,.30,.22)*smoothstep(.055,.04,length(g*1.0-(lp-.5)*.35))*.10+vec3(.35,.18,.30)*exp(-pow((length(g+(lp-.5)*.7)-.11)*60.,2.))*.035);}
  // boost: the sun's highlights stretch past the lens
  if(boost>.01){vec3 s=vec3(0.);vec2 dir=(lp-uv);for(float i=1.;i<=9.;i++)s+=texture(b,uv+dir*i*.045).rgb*(1.-i/11.);
    float n=h(vec2(floor(atan(dir.y,dir.x*aspect)*60.),floor(t*9.)));x+=s*vec3(1.,.70,.40)*boost*(.009+.008*n*n)*smoothstep(.08,.6,length(dir*vec2(aspect,1.)));}
  if(edge>0.){vec2 cell=floor(gl_FragCoord.xy/2.);float tw=h(cell*1.3+floor(t*7.)*3.1);if(tw>1.-.10*dust)x+=vec3(1.4,.95,.55)*(tw-.9)*22.*dust;}
  vec2 c=v-.5;float r2=dot(c,c);
  x*=expo*(1.+pulse*.35);x*=mix(1.,.62,smoothstep(.10,.66,r2*1.25)*(1.-.5*uHigh));
  x=agx(x);
  float l=dot(x,vec3(.2126,.7152,.0722));x=mix(vec3(l),x,1.22);x=pow(max(x,0.),vec3(1.16))*1.05;x=mix(x,x*x*(3.-2.*x),.16);
  x+=vec3(-.006,.001,.012)*(1.-l)*(1.-l)+vec3(.012,.004,-.010)*l;x=x*.985+.009;
  float gr=h(gl_FragCoord.xy+fract(t*11.31)*877.)+h(gl_FragCoord.yx*1.37+fract(t*7.7)*431.)-1.;
  x+=gr*.030*(1.-l*.65);
  o=vec4(clamp(x,0.,1.),1.);}`,{a:U(),d:U(),air:U(),b:U(),uIV:f.uIV,uPrev:{value:new e.Matrix4},px:{value:new e.Vector2},lp:{value:new e.Vector2(.5,.6)},uNF:{value:new e.Vector2(n.NEAR,n.FAR)},t:f.uTime,pulse:d(),uN:d(8),uHigh:f.uHigh,expo:d(1),flare:d(),boost:d(),dust:d(),aspect:d(1.7)}),W=0,G=0,K=2,q,J,Y,X,Z=-1,ae=0,oe=.5;function se(t,n,r){if(t===W&&n===G&&r===K&&q)return;W=t,G=n,K=r;for(let e of[q,J,Y,X])e?.dispose();q=b(t,n,{depthBuffer:!0,samples:r>1?4:r?2:0,depthTexture:new e.DepthTexture(t,n,e.UnsignedIntType)});let i=r>1?.42:.32;J=b(t*i,n*i,{depthBuffer:!0,generateMipmaps:!0,minFilter:e.LinearMipmapLinearFilter});let a=r>1?4:5;Y=b(t/a,n/a),X=new e.WebGLRenderTarget(t,n,{depthBuffer:!1}),H.resize(t,n),f.uQ.value=r,f.uM.value=J.texture,f.uN.value=[9,14,20][r],B.level(r)}let Q=new e.PerspectiveCamera,ce=new e.Matrix4().makeScale(1,-1,1),le=n.makeCamera(),ue=new e.Matrix4,$=new o;Q.matrixAutoUpdate=Q.matrixWorldAutoUpdate=!1;let de=[1.45,1.75,2.05,1.32],et=[2.25,2.33,2.52,2.2];return P(0),await async function(){P(6),f.uEnv.value=i.tex.noise;let n=new e.Camera,a=new e.Scene;a.matrixWorldAutoUpdate=!1;let o=t.getClearColor(new e.Color),s=t.getClearAlpha(),c=t.autoClear;t.setClearColor(0,0),t.setRenderTarget(N),t.clear(),t.autoClear=!1;let l=0;for(let i of E.list){for(let r of[1,-1]){f.uFlat.value=r;let o=new e.Group;a.add(o);for(let e of i.m)if(!e.userData.fine){let t=e.clone();t.frustumCulled=!1,t.position.set(0,0,-i.s),t.updateMatrix(),t.matrixWorld.copy(t.matrix),o.add(t)}N.viewport.set(0,r>0?96:0,2048,96),N.scissor.copy(N.viewport),N.scissorTest=!0,t.setRenderTarget(N),t.render(a,n),a.remove(o)}++l%2==0&&(t.autoClear=c,t.setRenderTarget(null),await r(),t.autoClear=!1,t.setClearColor(0,0))}N.scissorTest=!1,N.viewport.set(0,0,2048,192),t.autoClear=c,t.setRenderTarget(null),t.setClearColor(o,s),f.uFlat.value=0,f.uEnv.value=N.texture}(),{render:function(e,r){q||se(a.W,a.H,a.level);let i=a.high>.2,s=a.year-2035,c=Math.min(.1,Math.max(0,e-ae));ae=e,Z=Z<0||Math.abs(s-Z)>1.6?s:Z+(s-Z)*Math.min(1,c*2.2),f.uY.value=Z,P(Z);let u=L.pose(e),d=u.s;f.uCam.value.copy(r.position),f.uTime.value=e%1e3,f.uS.value=d,f.uCarP.value.copy(u.pos),f.uHigh.value=a.high,f.uBeta.value=(.0027-.0015*n.smooth(0,8,Z))*(i?.3:1);let p=f.uCars.value;p[0].set(u.lat,d,a.blink?-1:1.22,2.3),a.blink&&(p[0].y=-9999);for(let e=1;e<9;e++)p[e].y=-9999;let m=1;for(let e of L.list){if(m>8)break;let t=e.s-d;if(t<-25||t>190)continue;let n=e.seed*7%5%4;p[m++].set(e.lat,e.s,de[n],et[n])}n.applyCamera(le,e-1/120),ue.copy(le.projectionMatrix).multiply(le.matrixWorldInverse),f.uIV.value.copy(r.matrixWorld).multiply(r.projectionMatrixInverse),B.update(e,d,Z,i);let h=t.autoClear;if(t.autoClear=!1,K>0){E.view(d,i?300:8,i?30:260,0,-60),Q.fov=2*Math.atan(Math.tan(r.fov*Math.PI/360)*1.12)*180/Math.PI,Q.aspect=r.aspect,Q.near=r.near,Q.far=r.far,Q.updateProjectionMatrix(),Q.matrixWorld.copy(ce).multiply(r.matrixWorld).multiply(ce),Q.matrixWorldInverse.copy(Q.matrixWorld).invert();let e=2/Math.tan(r.fov*Math.PI/360)/1.12;f.uK.value.set(e/r.aspect,e),f.uMir.value=1,R.visible=!1,B.mirror(!0),t.setRenderTarget(J),t.setClearColor(0,0),t.clear(),t.render(O,Q),f.uMir.value=0,R.visible=!0,B.mirror(!1)}i?E.view(d,520,40,200,20):E.view(d,12,470,10,K>1?120:K?85:55),t.setRenderTarget(q),t.setClearColor(0,1),t.clear(),t.render(O,r),f.d.value=q.depthTexture,V.run(re,Y);let g=H.run(q.texture,W,G);$.copy(f.uSun.value).multiplyScalar(900).add(r.position).project(r);let _=f.uSun.value.dot(r.getWorldDirection(new o))>0,v=_?n.smooth(1.35,.85,Math.max(Math.abs($.x),Math.abs($.y))):0,y=l.sunAt(r.position.x-n.pathX(d),r.position.y,-r.position.z,f.uSunTan.value);oe+=(v*y-oe)*Math.min(1,c*3.5);let b=ie.uniforms;return b.a.value=q.texture,b.d.value=q.depthTexture,b.air.value=Y.texture,b.b.value=g,b.uPrev.value.copy(ue),b.px.value.set(1/W,1/G),b.aspect.value=W/G,b.lp.value.set(_?$.x*.5+.5:.5,_?$.y*.5+.5:.6),b.flare.value=oe,b.boost.value=i?0:a.boost,b.dust.value=n.clamp((Z-11.2)/2.8),b.expo.value=(1.14-.34*oe-.15*n.smooth(1,12,Z))*(1+.012*Math.sin(e*1.7)*Math.sin(e*.61))*(i?.95:1),b.pulse.value=a.pulse,b.uN.value=[0,6,9][K],V.run(ie,X),t.autoClear=h,{color:X.texture,depth:q.depthTexture}},resize:se,warm:async function(e){q||se(a.W,a.H,a.level);let r=n.makeCamera();await t.compileAsync(O,r),await e();for(let e of E.list)for(let t of e.m)t.visible=!1},kit:i,scale:.85}}export{N as create};