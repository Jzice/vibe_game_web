async function e({THREE:e,renderer:t,core:n,breathe:r}){let{LOOP:i,pathX:a,at:o,rng:s,ROAD_HALF:c}=n,l=i/52,u={uRes:{value:new e.Vector2(160,90)},uYear:{value:0},uFar:{value:170},uHigh:{value:0},uT:{value:0}},d=new e.ShaderMaterial({uniforms:u,transparent:!0,depthWrite:!1,side:e.DoubleSide,blending:e.CustomBlending,blendEquation:e.MaxEquation,blendSrc:e.OneFactor,blendDst:e.OneFactor,vertexShader:`attribute vec3 a,b;attribute vec4 k;uniform vec2 uRes;uniform float uYear,uFar,uHigh,uT;flat varying vec4 vS;flat varying float vB,vK,vC;flat varying vec2 vHW;
      void main(){ float kd=k.w; vC=step(7.5,kd); kd-=8.*vC; vec4 A=modelViewMatrix*vec4(a,1.),B=modelViewMatrix*vec4(b,1.);
        if(k.z>uYear+.5||(A.z>-.4&&B.z>-.4)){gl_Position=vec4(2.,2.,2.,1.);return;}
        if(A.z>-.4)A=mix(A,B,(-.4-A.z)/(B.z-A.z)); if(B.z>-.4)B=mix(B,A,(-.4-B.z)/(A.z-B.z));
        float da=-A.z,db=-B.z,dist=.5*(da+db); A.xyz*=.985;B.xyz*=.985;
        vec4 CA=projectionMatrix*A,CB=projectionMatrix*B;
        vec2 p=(CA.xy/CA.w*.5+.5)*uRes,q=(CB.xy/CB.w*.5+.5)*uRes;
        float ppm=uRes.y*.5*projectionMatrix[1][1]/.985, w=k.y*ppm/max(dist,.3), br=k.x; vec2 wAB=k.y*ppm/max(vec2(da,db),vec2(.3));
        float fade=clamp(1.-(dist-22.)/uFar,0.,1.); fade=mix(fade*(.25+.75*fade),1.45,uHigh);
        vK=kd;
        if(kd>4.5){ // a post is a solid block of whole cells, never under one, bright out to 90 m, a touch softer where traffic lives
          float wc=max(1.,floor(k.y*ppm/max(dist,.3)+.5)), hc=max(1.,floor(length(q-p)+.5)); vec2 o=floor(vec2(p.x-wc*.5,p.y)+.5);
          vB=br*mix((1.-.25*smoothstep(45.,75.,dist))*(1.-smoothstep(90.,130.,dist)),.75,uHigh); vS=vec4(o,o+vec2(wc,hc)); vHW=vec2(0.);
          vec2 c=vec2(position.x<.5?vS.x:vS.z,position.y<0.?vS.y:vS.w); gl_Position=vec4(c/uRes*2.-1.,CA.z/CA.w,1.); return; }
        if(kd>1.5&&kd<2.5){ p=floor(p)+.5;q=p;vHW=vec2(.5); br*=.75+.25*sin(uT*1.7+a.x*7.+a.y*3.); }
        else { br*=fade; if(kd>.5&&kd<1.5){vHW=wAB*.5; br*=min(1.,.35+w);} else vHW=clamp(wAB*.5,.5,1.6); }
        if(kd>2.5&&kd<3.5) br*=.55+.45*smoothstep(-.3,.3,sin(uT*3.+a.z*.21));
        vB=br; vS=vec4(p,q);
        vec2 d=q-p;float L=length(d);d=L>.001?d/L:vec2(1.,0.);vec2 n=vec2(-d.y,d.x);
        float e=max(vHW.x,vHW.y)*(vK>.5&&vK<1.5?1.8:1.)+1.; vec2 c=(position.x<.5?p-d*e:q+d*e)+n*position.y*e;
        gl_Position=vec4(c/uRes*2.-1.,position.x<.5?CA.z/CA.w:CB.z/CB.w,1.); }`,fragmentShader:`flat varying vec4 vS;flat varying float vB,vK,vC;flat varying vec2 vHW;
      void main(){ if(vK>4.5){ if(vB<.015)discard; gl_FragColor=vec4(vB,0.,.6,0.); return; }
        vec2 r=gl_FragCoord.xy-vS.xy,d=vS.zw-vS.xy;float L=length(d);d=L>.001?d/L:vec2(1.,0.);
        float t=dot(r,d),n=abs(r.x*d.y-r.y*d.x), v;
        float hw=mix(vHW.x,vHW.y,clamp(t/max(L,.001),0.,1.)); float cn=clamp(min(n+.5,hw)-max(n-.5,-hw),0.,1.);
        if(vK>.5&&vK<1.5&&abs(vS.z-vS.x)>.4*L){ // a window keeps upright sides: its height is measured down the screen
          float u=clamp((gl_FragCoord.x-vS.x)/(vS.z-vS.x),0.,1.), h=mix(vHW.x,vHW.y,u), e=gl_FragCoord.y-mix(vS.y,vS.w,u), x0=min(vS.x,vS.z), x1=max(vS.x,vS.z);
          v=vB*clamp(min(e+.5,h)-max(e-.5,-h),0.,1.)*clamp(min(gl_FragCoord.x+.5,x1)-max(gl_FragCoord.x-.5,x0),0.,1.);
          if(v<.015)discard; gl_FragColor=vec4(v,0.,0.,v*vC); return; }
        if(vK>.5&&vK<1.5) v=cn*clamp(min(t+.5,L)-max(t-.5,0.),0.,1.);
        else v=smoothstep(.12,.8,cn)*clamp(min(t+.5,L+.5)-max(t-.5,-.5),0.,1.);
        v*=vB; if(v<.015)discard;
        gl_FragColor=vec4(v,vK>3.5?v:0.,0.,v*vC); }`}),f=new e.BufferGeometry;f.setAttribute(`position`,new e.Float32BufferAttribute([0,-1,0,1,-1,0,1,1,0,0,1,0],3)),f.setIndex([0,1,2,0,2,3]);let p=(t,n,r,i)=>{let a=new e.InstancedBufferGeometry;a.index=f.index,a.setAttribute(`position`,f.attributes.position);for(let[o,s,c]of[[`a`,t,3],[`b`,n,3],[`k`,r,4]]){let t=new e.InstancedBufferAttribute(s instanceof Float32Array?s:new Float32Array(s),c);i&&t.setUsage(e.DynamicDrawUsage),a.setAttribute(o,t)}a.instanceCount=r.length/4;let o=new e.Mesh(a,d);return o.frustumCulled=!1,o},ee=new e.ShaderMaterial({uniforms:u,vertexShader:`uniform float uFar,uHigh;varying float v;void main(){ vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);
      float fade=mix(clamp(1.-(-mv.z-30.)/uFar,0.,1.),1.,uHigh); v=(position.y==0.?0.:normal.z>.5?.05:abs(normal.x)>.5?.022:normal.y>.5?mix(.0,.04,uHigh):0.)*fade; gl_Position=projectionMatrix*mv; }`,fragmentShader:`varying float v;void main(){gl_FragColor=vec4(0.,0.,v,0.);}`}),te=new e.BoxGeometry(1,1,1),m=new e.Object3D,h=new e.Scene,ne=[],g=(e,t,n)=>[a(e)+t,n,-e];for(let t=0;t<l;t++){t%3==0&&await r();let i=t*52,o=[],l=[],u=[],d=[],f=0,_=(e,t,n,r=.08,i=0,a=0)=>{o.push(...e),l.push(...t),u.push(n,r,i,a+f)},v=(e,t,n,r,i,a,o,s)=>_(g(e,n,r),g(t,n,r),i,a,o,s),y=(e,t,n,r,i,a,o,s)=>_(g(e,t,n),g(e,t,r),i,a,o,s);for(let e=i;e<i+52-.1;e+=13){for(let t of[-1,1]){for(let n of[0,6.5])v(e+n,e+n+6.5,t*c,.02,.42,.1);v(e,e+13,t*11,.02,.17,.06,1)}v(e,e+5.5,0,.02,.6,.18,0,1);for(let t of[-3.5,3.5])v(e+6.5,e+10,t,.02,.5,.15,0,1)}for(let e=0;e<6;e++)for(let t of[-1,1])y(i+(e+.5)*52/6,t*7.8,0,.8,1,.35,0,5);f=8;for(let e of n.BUILDINGS){if(e.block*n.BLOCK<i||e.block*n.BLOCK>=i+52)continue;let t=s(e.seed+7),r=e.side,a=r*e.front,o=r*(e.front+e.depth),c=e.s1-e.s0,l=e.h;if(d.push([(e.s0+e.s1)/2,r*(e.front+e.depth/2+.06),l/2-.06,e.depth,l-.12,c-.1]),e.row){let n=e.row===1?.22:.16,i=e.row===1?0:1;v(e.s0,e.s1,a,l,n,.1,i),_(g(e.s0,a,l),g(e.s0,o,l),n,.1,i),y(e.s0,a,Math.min(l,8),l,n*.8,.1,i),y(e.s0,o,Math.min(l,8),l,n*.8,.1,i);for(let n=0;n<7;n++){let i=r*(e.front+1.5+t()*(e.depth-3)),a=5+t()*Math.max(1,l-7);_(g(e.s0-.05,i-.6,a),g(e.s0-.05,i+.6,a),.36+t()*.3,1.3,n<2?0:1,1)}continue}let u=.3+.22*t();if(y(e.s0,a,0,l,u,.1),y(e.s1,a,0,l,u*.45,.1),v(e.s0,e.s1,a,l,u+.08,.12),_(g(e.s0,a,l),g(e.s0,o,l),u,.1),y(e.s0,o,0,l,u*.7,.1),v(e.s0,e.s1,a,3.4,u*.55,.08,1),l>24){let t=r*(e.front+4),n=e.s0+c/2;y(n,t,l,l+5,.3,.08),y(n,t,l+5,l+5.5,1,.5,0,3)}else if(t()<.35){let t=r*(e.front+5),n=e.s0+c*.4;for(let e of[-1.2,1.2])y(n,t+e,l,l+2,.25,.08,1);_(g(n,t-1.8,l+2),g(n,t+1.8,l+2),.3,.08,1),_(g(n,t-1.8,l+4.4),g(n,t+1.8,l+4.4),.3,.08,1);for(let e of[-1.8,1.8])y(n,t+e,l+2,l+4.4,.3,.08,1)}let f=Math.max(1,Math.floor(c/3.1)),p=c/f;for(let n=5.2;n<l-1.4;n+=3.6)for(let i=0;i<f;i++){let o=t(),s=o<.14?0:o<.34?1:-1;if(s<0)continue;let c=e.s0+(i+.24)*p;v(c,c+p*.55,a-r*.06,n,.4+.4*t(),1.45,s,1)}for(let n=5.2;n<l-1.4;n+=3.6)for(let i=0;i<4;i++){let a=t(),o=a<.13?0:a<.3?1:-1;if(o<0)continue;let s=e.front+1.1+i*2.7;_(g(e.s0-.06,r*s,n),g(e.s0-.06,r*(s+1.2),n),.5+.4*t(),1.5,o,1)}if(t()<.5){let n=t()<.5?0:1,i=Math.max(2,Math.floor(c/3.4)),o=c*.72/i,s=e.s0+c*.14;for(let e=0;e<i;e++)v(s+e*o,s+e*o+o*.58,a-r*.06,1.4,.3+.2*t(),1.5,n,1);v(s,s+i*o-o*.42,a-r*.08,2.7,.62,.16,1,1)}}for(let e of n.SIGNS){if(e.s<i||e.s>=i+52||e.kind!==`blade`)continue;let t=e.lat-e.w/2,n=e.lat+e.w/2,r=e.y-e.h/2,a=e.y+e.h/2,o=e.seed%3?0:3,s=.55;for(let i of[r,a])_(g(e.s,t,i),g(e.s,n,i),s,.1,0,o);for(let i of[t,n])_(g(e.s,i,r),g(e.s,i,a),s,.1,0,o);for(let i=r+.9;i<a-.5;i+=1.1)_(g(e.s,t+.4,i),g(e.s,n-.4,i),.85,.45,1,1)}for(let e of n.LAMPS)if(e.s>=i&&e.s<i+52){let t=e.lat-e.side*e.arm;y(e.s,e.lat,0,e.h,.3,.1),_(g(e.s,e.lat,e.h),g(e.s,t,e.h),.34,.1),_(g(e.s,t-.55,e.h-.25),g(e.s,t+.55,e.h-.25),1,.34,0,1)}for(let e of n.GANTRIES)if(e>=i&&e<i+52){for(let t of[-8.6,8.6])y(e,t,0,7.4,.34,.12);for(let t of[6.6,7.4])_(g(e,-8.6,t),g(e,8.6,t),.45,.12);for(let t=-8.6;t<8.5;t+=2.15)_(g(e,t,6.6),g(e,t+1.075,7.4),.25,.08,1);for(let t of[7.7,10.6])_(g(e,-3.4,t),g(e,3.4,t),.5,.1,2);for(let t of[-3.4,3.4])_(g(e,t,7.7),g(e,t,10.6),.5,.1,2)}let b=new e.Group,x=new e.InstancedMesh(te,ee,d.length);x.frustumCulled=!1,d.forEach(([e,t,r,i,o,s],c)=>{m.position.set(a(e)+t,r,-e),m.rotation.set(0,n.yawAt(e),0),m.scale.set(i,o,s),m.updateMatrix(),x.setMatrixAt(c,m.matrix)}),b.add(x,p(o,l,u)),ne.push(b),h.add(b)}let _=new e.InstancedMesh(new e.PlaneGeometry(4e3,4e3).rotateX(-Math.PI/2),ee,1);_.setMatrixAt(0,m.matrix.identity()),_.frustumCulled=!1,h.add(_);let v=(()=>{let e=[],t=[],n=s(76);for(let r=0;r<320;r++){let i=(n()-.5)*2.6+(r%4==3?Math.PI:0),a=.035+n()*n()*.75;e.push(Math.sin(i)*1200*Math.cos(a),Math.sin(a)*1200,-Math.cos(i)*1200*Math.cos(a));let o=n();t.push(.2+.55*o*o,0,r<130?0:r<210?1:r<270?2:3,2)}return p(e,e,t)})();h.add(v);let y={...u,uPI:{value:new e.Matrix4},uVI:{value:new e.Matrix4},uMoon:{value:new e.Vector2(-.09,.2)}},b=new e.Mesh(new e.PlaneGeometry(2,2),new e.ShaderMaterial({uniforms:y,depthWrite:!1,depthTest:!1,vertexShader:`uniform mat4 uPI,uVI;varying vec3 vD;void main(){vec4 p=uPI*vec4(position.xy,1.,1.);vD=(uVI*vec4(p.xyz/p.w,0.)).xyz;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`varying vec3 vD;uniform float uYear,uHigh;uniform vec2 uMoon;
      float hh(float n){return fract(sin(n*91.345+17.1)*47453.5);}
      void main(){ vec3 d=normalize(vD); float az=atan(d.x,-d.z), el=asin(d.y), px=fwidth(el), v=0., town=0.;
        vec2 m=vec2((az-uMoon.x)*cos(uMoon.y), el-uMoon.y); float R=.043, r=length(m);
        if(r<R+px){ float a=clamp((R-r)/px+.5,0.,1.); float shade=smoothstep(-.004,.012,length(m-vec2(.028,.016))-R*.82);
          float cr=0.; for(int i=0;i<5;i++){vec2 c=(vec2(hh(float(i)+3.),hh(float(i)+9.))-.5)*R*1.35; cr=max(cr,1.-smoothstep(.0,px*1.2,length(m-c)-R*(.1+.14*hh(float(i)))));}
          v=a*mix(.16,.82-cr*.3,shade); }
        v=max(v,.1*exp(-max(r-R,0.)*55.)*step(R,r));
        if(uHigh<.5 && el>-.01 && el<.16){
          for(int i=0;i<2;i++){ float s=i==0?34.:21., x=az*s+float(i)*7.3, c=floor(x), H=(.012+.075*hh(c+float(i)*50.)*hh(c*1.7))*(i==0?1.:.72);
            if(el<H){ float e=min(fract(x),1.-fract(x))/s; float lum=i==0?.2:.3;
              v=(el>H-px*1.05 || (e<px*.55 && el>.004)) ? lum : 0.;
              vec2 g=vec2(x*4., el/(px*2.2)); if(el<H-px*2.&&el>px*2.&&hh(floor(g.x)*13.+floor(g.y)*7.+c)>(uYear>.5?.91:.955)) v=.3+.08*float(i);
              town=1.; } } }
        gl_FragColor=vec4(v,0.,0.,v*town); }`}));b.frustumCulled=!1,b.renderOrder=-1,h.add(b);let x=new Float32Array(270),S=new Float32Array(270),C=new Float32Array(360),w=p(x,S,C,!0);h.add(w);let T=0,E=(e,t,n,r,i,a,o,s,c=0)=>{T>=90||(x[T*3]=e,x[T*3+1]=t,x[T*3+2]=n,S[T*3]=r,S[T*3+1]=i,S[T*3+2]=a,C[T*4]=o,C[T*4+1]=s,C[T*4+2]=0,C[T*4+3]=c,T++)},D=new Float32Array(96),O=new Float32Array(96),re=new Float32Array(48),k=new e.InstancedBufferGeometry;{let t=new e.BufferGeometry;t.setAttribute(`position`,new e.Float32BufferAttribute([0,0,0,1,0,0,1,1,0,0,1,0],3)),k.setAttribute(`position`,t.attributes.position),k.setIndex([0,1,2,0,2,3])}for(let[t,n,r]of[[`r`,D,4],[`m`,O,4],[`o`,re,2]])k.setAttribute(t,new e.InstancedBufferAttribute(n,r).setUsage(e.DynamicDrawUsage));let ie=new e.Mesh(k,new e.ShaderMaterial({uniforms:u,side:e.DoubleSide,vertexShader:`attribute vec4 r,m;attribute vec2 o;uniform vec2 uRes;flat varying vec4 vR,vM;flat varying vec2 vO;
      void main(){vR=r;vM=m;vO=o; vec2 c=r.xy-vec2(3.)+position.xy*(r.zw+6.); gl_Position=vec4(c/uRes*2.-1.,m.x,1.);}`,fragmentShader:`uniform float uT,uYear;flat varying vec4 vR,vM;flat varying vec2 vO;
      // x: -1..1 across the car, y: 0 road .. 1 roof. returns brightness, or -1 outside
      float hero(vec2 q){ float W=vR.z,H=vR.w; float y=(q.y+.5)/H; float lean=vM.z;
        float x=(q.x+.5-floor(lean*max(y-.25,0.)*W*.07+.5))/W*2.-1.; float a=abs(x), x0=(q.x+.5)/W*2.-1.;
        float px=2./W;
        if(y<0.||y>1.) return -1.;
        if(abs(x0)>.66&&abs(x0)<1.&&y<.3){ return fract(y*H*.5 - floor(uT*24.)*.5)<.5?.28:.55; }
        if(y>=.14&&y<.52&&a<.98-max(0.,.24-y)*1.2){
          if(y<.23) return .2;
          if(y>.34&&y<.47&&a>.46&&a<.86) return 1.;
          if(y>.26&&y<.38&&a<.2) return .82;
          if(y>.45) return .42;
          return .52; }
        if(y>=.52&&y<.6&&a<.94) return y>.555?.92:.3;
        if(y>=.54&&y<.68&&a>.8&&a<1.04&&x*lean<=.2) return .65;
        float hw=mix(.78,.5,clamp((y-.6)/.36,0.,1.));
        if(y>=.6&&y<=1.&&a<hw){ if(y>.9) return .82; if(a>hw-px*1.3) return .72;
          if(y>.66&&y<.86&&a<hw-.14) return (abs(x-.14-(y-.75)*1.2)<px*.9)?.45:.1; return .55; }
        if(abs(lean)>.15){ float s=-sign(lean)*x0; if(s>.9&&s<.98+.13*abs(lean)&&y>.16&&y<.5) return .3; }
        return -1.; }
      float other(vec2 q){ float W=vR.z,H=vR.w,y=(q.y+.5)/H,x=(q.x+.5)/W*2.-1.,a=abs(x); bool front=vM.y>1.5; float van=vM.z;
        if(y<0.||y>1.) return -1.;
        if(y<.24) return (a>.56&&a<.98)?.3:(y>.12&&a<.56?.12:-1.);
        float blink=vM.w; bool sig=blink!=0.&&x*blink>0.&&fract(uT*2.6)<.55;
        if(y<.6){ if(a>.98) return -1.;
          if(!front){ if(y>.3&&y<.56&&a>.5) return sig?1.:(blink!=0.&&x*blink>0.?.3:1.); if(y>.52) return .6; return .34; }
          if(y>.3&&y<.58&&a>.42&&a<.9) return sig?.2:1.; if(y>.52) return .55; if(a<.36&&y>.32) return .1; return .34; }
        float hw=van>.5?.94:mix(.82,.58,(y-.6)/.4);
        if(a>hw) return -1.;
        if(y>1.-1.25/H) return .55;
        if(y>.66&&y<.9&&a<hw-.18) return van>.5&&!front?.3:.08;
        return .4; }
      float shape(vec2 q){ return vM.y<.5 ? hero(q) : vM.y<2.5 ? other(q) : -1.; }
      void main(){ vec2 q=floor(gl_FragCoord.xy-vR.xy); float v;
        if(vM.y>3.5){ // speed scale: square ticks with a dark cell between, the lit ones two cells tall
          if(q.x<0.||q.y<0.||q.x>=vR.z||q.y>1.||mod(q.x,2.)>.5) discard;
          bool lit=q.x*.5<vM.z-.5; if(!lit&&q.y>.5) discard;
          gl_FragColor=vec4(lit?.7*vM.w:.3,0.,0.,0.); return; }
        if(vM.y>2.5){ // exhaust flame
          float n=floor(uT*22.); float y=-q.y; float len=vR.w*(.65+.35*fract(sin((n+vM.z)*12.3)*43.7)); float w=vR.z*.5*(1.-y/(len+1.));
          if(y<0.||y>len||abs(q.x+.5-vR.z*.5)>w+.3) discard; v=y<len*.4?1.:.55; gl_FragColor=vec4(v,uYear>2.5?v:0.,0.,0.); return; }
        v=shape(q);
        if(v<0.){ if(shape(q+vec2(1.,0.))<0.&&shape(q-vec2(1.,0.))<0.&&shape(q+vec2(0.,1.))<0.&&shape(q-vec2(0.,1.))<0.) discard; v=0.; }
        float red=0.; if(vO.x>.5){ float y=(q.y+.5)/vR.w; red=(y<.3&&v<.6&&y<.2)?0.:(v>.8&&y>.88?.45:v)*1.; if(v<.12) red=0.; if(v>.25&&v<.58&&y<.3&&abs((q.x+.5)/vR.z*2.-1.)>.66) red=0.; }
        gl_FragColor=vec4(v,min(red,v),0.,0.); }`}));ie.frustumCulled=!1;let A=new e.Scene;A.add(ie);let j=(t,n,r,i)=>new e.WebGLRenderTarget(t,n,{minFilter:r,magFilter:r,depthBuffer:!!i,...i?{depthTexture:new e.DepthTexture(t,n,e.FloatType)}:{}}),M=j(160,90,e.NearestFilter,!0),N=j(160,90,e.LinearFilter),P=j(160,90,e.LinearFilter),F=j(80,45,e.LinearFilter),I=j(80,45,e.LinearFilter),L=j(1280,720,e.LinearFilter,!0),R=(t,n)=>new e.ShaderMaterial({depthTest:!1,depthWrite:!1,uniforms:n,vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:t}),z=R(`uniform sampler2D a,b;uniform float x;void main(){ivec2 i=ivec2(gl_FragCoord.xy);vec4 c=texelFetch(a,i,0),p=texelFetch(b,i,0);gl_FragColor=vec4(max(c.rg,p.rg*x-.012),c.b,max(c.a,p.a*x-.012));}`,{a:{value:null},b:{value:null},x:{value:.6}}),B=R(`varying vec2 v;uniform sampler2D a;uniform vec2 d;vec4 S(vec2 u){vec4 t=texture2D(a,u);if(t.b>.07)t.b=0.;return t;}void main(){vec4 c=S(v)*.24;for(int i=1;i<5;i++){float w=.19*exp(-float(i*i)*.11);c+=(S(v+d*float(i))+S(v-d*float(i)))*w;}gl_FragColor=c;}`,{a:{value:null},d:{value:new e.Vector2}}),V=R(`varying vec2 v;uniform sampler2D a,g,z;uniform vec2 R,O;uniform float uN,uTint,uRich,uHz,uCity;
    vec3 zone(float y){ // strips of cellophane taped to the glass
      vec3 white=vec3(1.,.93,.8), sky=vec3(.42,.66,1.), road=vec3(1.,.69,.3);
      vec3 c=mix(road,sky,smoothstep(uHz-.012,uHz+.012,y));
      if(uRich>.5){ c=mix(c,vec3(1.,.52,.56),smoothstep(uHz-.012,uHz+.004,y)*(1.-smoothstep(uHz+.1,uHz+.13,y)));
        c=mix(c,vec3(.64,.55,1.),smoothstep(.83,.845,y));
        c=mix(c,vec3(1.,.55,.26),1.-smoothstep(.17,.185,y)); }
      return mix(white,c*(1.+.14*uTint),uTint); }
    void main(){
      vec2 c=v*2.-1.; vec2 k=c*vec2(1.+.016*c.y*c.y,1.+.024*c.x*c.x)*.987; vec2 u=k*.5+.5;
      vec2 gr=u*R; ivec2 ic=clamp(ivec2(floor(gr)),ivec2(0),ivec2(R)-1); vec2 f=fract(gr);
      vec4 s=texelFetch(a,ic,0);
      float x=clamp(s.r,0.,1.)*(uN-1.); float q=(floor(x)+smoothstep(.22,.78,fract(x)))/(uN-1.);
      float red=clamp(s.g/max(s.r,.01),0.,1.);
      vec3 tint=zone(u.y), R3=vec3(1.,.13,.11);
      float post=step(.3,s.b), town=step(.02,s.a)*step(s.r-.006,s.a);
      vec3 col=mix(tint*pow(q,1.2)*.86, R3*pow(q,.85)+vec3(.75,.5,.4)*max(q-.86,0.)*1.6, red)*mix(1.,uCity,town);
      col=mix(col,mix(vec3(.93),tint*.95,step(.1,uTint))*q,post) + tint*s.b*(1.-post); // posts: pure white until the cellophane
      float px=O.y/R.y; if(px>3.5){ col*=mix(.62,1.,smoothstep(0.,1.6,f.y*px)); col*=mix(.82,1.,smoothstep(0.,1.3,f.x*px)); }
      vec4 gl=texture2D(g,u); col+=(tint*max(gl.r-gl.g-gl.a*(1.-uCity),0.)+R3*gl.g)*.62;
      col+=tint*gl.b*.5;
      col+=vec3(.007,.008,.012);
      col*=1.-.34*smoothstep(.45,1.45,length(c*vec2(.86,.92)));
      col+=vec3(.55,.66,.8)*(.016*exp(-pow((c.x*.55-c.y+1.15)*2.4,2.))*smoothstep(-.2,1.,c.y)+.006*smoothstep(.7,1.,c.y)*(1.-c.x*c.x));
      vec2 e=abs(k)-vec2(.955,.955); float m=1.-smoothstep(.036,.046,length(max(e,0.)*vec2(O.x/O.y,1.)));
      gl_FragColor=vec4(col*m,1.); gl_FragDepth=texelFetch(z,ic,0).r; }`,{a:{value:null},g:{value:I.texture},z:{value:M.depthTexture},R:{value:new e.Vector2},O:{value:new e.Vector2(1280,720)},uN:{value:3},uTint:{value:0},uRich:{value:0},uHz:{value:.58},uCity:{value:1}});V.depthTest=!0,V.depthWrite=!0,V.depthFunc=e.AlwaysDepth;let H=new e.Mesh(new e.PlaneGeometry(2,2),V),ae=new e.Scene,U=new e.Camera;H.frustumCulled=!1,ae.add(H);let W=(e,n)=>{H.material=e,t.setRenderTarget(n),t.render(ae,U)},G=0,K=0,q=-9,J=0,Y=0,X=new e.Vector3,Z={x:0,y:0,z:0,d:0,ppm:0},oe=(e,t,n,r)=>(X.set(t,n,r).applyMatrix4(e.matrixWorldInverse),Z.d=-X.z,X.multiplyScalar(.97).applyMatrix4(e.projectionMatrix),Z.x=(X.x+1)*G/2,Z.y=(X.y+1)*K/2,Z.z=X.z,Z.ppm=K*.5*e.projectionMatrix.elements[5]/Math.max(.3,Z.d),Z),Q=0,$=(e,t,n,r,i,a,o,s,c)=>{Q>=24||(D[Q*4]=e,D[Q*4+1]=t,D[Q*4+2]=n,D[Q*4+3]=r,O[Q*4]=i,O[Q*4+1]=a,O[Q*4+2]=o,O[Q*4+3]=s,re[Q*2]=c,Q++)},se=Array.from({length:20},()=>({x:0,y:0,z:0,d:0,ppm:0,car:null}));function ce(e,t,r){Q=0;let i=n.live,a=n.carState(e),o=n.trafficAt(e),s=+(i.year>=1979),c=0;for(let e of o){if(!e.on)continue;let n=r?0:(e.dir,-1.8),i=oe(t,e.pos.x,0,e.pos.z-n*(r?-1:1));if(i.d<3||i.d>(r?520:210)||i.x<-30||i.x>G+30)continue;let a=se[c++];Object.assign(a,i),a.car=e}let l=oe(t,a.pos.x,0,a.pos.z+(r?-1.8:1.9)),u=se[c++];Object.assign(u,l),u.car=null;let d=se.slice(0,c).sort((e,t)=>t.d-e.d);for(let e of d){let t=e.car;if(t){let n=+(t.seed%4==0),i=Math.max(5,Math.round(e.ppm*2.05)),a=Math.max(4,Math.round(i*(n?.82:.64))),o=t.dir<0!==r;$(Math.round(e.x-i/2),Math.round(e.y),i,a,e.z,o?2:1,n,t.blink,0)}else if(!i.blink){let t=e.ppm*2.2;Math.abs(t-Y)>.8&&(Y=Math.round(t/2)*2);let n=Math.max(8,Y),a=Math.max(6,Math.round(n*.64)),o=e.x-n/2;Math.abs(o-J)>.65&&(J=Math.round(o));let c=Math.round(e.y),l=Math.max(-1,Math.min(1,i.latV/9));if($(J,c,n,a,e.z,r?2:0,r?0:l,0,s),i.boost>.05&&!r)for(let t of[-1,1]){let r=Math.max(2,Math.round(n*.13)),o=Math.round(n*.34*i.boost)+1;$(Math.round(J+n/2+t*n*.24-r/2),c+Math.round(a*.12),r,o,e.z-2e-5,3,t*3,0,s)}}}if(!r){let t=Math.round(n.clamp((i.speed-18)/48)*14),r=i.boost>.05?1.05+.2*Math.sin(e*12):1;$(Math.round(G/2-14+.5),i.portrait?4:1,27,2,-.999,4,t,r,0)}k.instanceCount=Q;for(let e of[`r`,`m`,`o`])k.attributes[e].needsUpdate=!0}function le(e,t,r){T=0;let o=n.live;if(!o.blink&&!r)for(let t=1;t<7;t++){let r=n.carState(e-t*.028),i=n.carState(e-t*.028-.014),a=Math.min(1,Math.max(0,(Math.abs(r.steer)-.14)*2.4));if(!(a<=0))for(let e of[-.86,.86])E(r.pos.x+e,.03,r.pos.z+1.5,i.pos.x+e,.03,i.pos.z+1.5,.75*a*(1-t/8),.28,1)}if(!o.blink&&!r)for(let n=0;n<3;n++){let r=(e*2.4+n/3)%1,i=t.pos.x+(n%2?.5:-.5),a=.25+r*.5,s=t.pos.z+2.5+r*2.6;E(i,a,s,i+.02,a,s,(.34+o.boost*.4)*(1-r),.16+r*.2,0)}if(o.close<.4)for(let e=0;e<9;e++){let n=e*.698+.3,r=.5+o.close*6.5,i=r+.75*(1-o.close*2),a=t.pos.x+o.closeSide*1.5,s=t.pos.z+.6;i>r&&E(a+Math.cos(n)*r,1+Math.sin(n)*r*.7,s,a+Math.cos(n)*i,1+Math.sin(n)*i*.7,s,1-o.close,.1,0)}if(o.year>=1978)for(let r of n.GANTRIES){let o=n.mod(r-t.s+i/2,i)-i/2;if(o<-10||o>200)continue;let s=t.s+o,c=a(s),l=-s+.15,u=e=>Math.abs(n.mod(e,2)-1)*2-1,d=u(e*.7)*2.5,f=9.15+u(e*1.13+.3)*1.05;E(c+d-.18,f,l,c+d+.18,f,l,1,.36,1);for(let t of[-1,1]){let n=9.15+u(e*1.13+.3+t*.06)*.75;E(c+t*2.9,n-.5,l,c+t*2.9,n+.5,l,.85,.22,1)}for(let e=0;e<4;e++)E(c,7.95+e*.65,l,c,8.3+e*.65,l,.3,.08,0)}w.geometry.instanceCount=T;for(let e of[`a`,`b`,`k`])w.geometry.attributes[e].needsUpdate=!0}let ue=[11500,14500,18e3,21500];return{resize(e,t){L.setSize(e,t),V.uniforms.O.value.set(e,t)},async warm(){let n=new e.Scene;for(let t of[z,B,V])n.add(new e.Mesh(H.geometry,t));await Promise.all([t.compileAsync(h,U),t.compileAsync(A,U),t.compileAsync(n,U)])},render(e,r){let i=n.live,a=i.high>.2,o=i.year<=1977?+(i.k>.16):Math.min(3,i.year-1976),s=n.carState(e),[c,l]=n.raster(a?4e4:ue[o]*(i.portrait?1.3:1));(c!==G||l!==K)&&(G=c,K=l,M.setSize(c,l),N.setSize(c,l),P.setSize(c,l),F.setSize(c>>1,l>>1),I.setSize(c>>1,l>>1),q=-9),u.uRes.value.set(G,K),u.uYear.value=o,u.uFar.value=170+o*30,u.uHigh.value=+!!a,u.uT.value=e,n.ring(ne,52,s.s,a?500:30,a?140:300),_.position.set(r.position.x,-.04,r.position.z),v.position.copy(r.position),v.visible=!a,y.uPI.value.copy(r.projectionMatrixInverse),y.uVI.value.copy(r.matrixWorld),y.uMoon.value.set(i.portrait?-.07:-.04,i.portrait?.24:.31),le(e,s,a),ce(e,r,a),t.setClearColor(0,1),t.setRenderTarget(M),t.render(h,r),t.autoClear=!1,t.render(A,U),t.autoClear=!0;let d=e-q;q=e,z.uniforms.a.value=M.texture,z.uniforms.b.value=N.texture,z.uniforms.x.value=d>0&&d<.2?Math.exp(-d*30):0,W(z,P),[N,P]=[P,N],B.uniforms.a.value=N.texture,B.uniforms.d.value.set(1.3/F.width,0),W(B,F),B.uniforms.a.value=F.texture,B.uniforms.d.value.set(0,1.3/F.height),W(B,I),r.getWorldDirection(X),X.y=0,X.setLength(2e3).add(r.position).project(r);let f=a?.56:Math.min(.75,Math.max(.45,X.y*.5+.5)),p=V.uniforms;return p.a.value=N.texture,p.R.value.set(G,K),p.uN.value=o?5:3,p.uTint.value=o>=2?o>2?1:.8:0,p.uRich.value=+(o>=3),p.uHz.value=f,p.uCity.value=a||i.year>=1979?1:i.year===1978?.72:.46,W(V,L),t.setRenderTarget(null),{color:L.texture,depth:L.depthTexture}}}}export{e as create};