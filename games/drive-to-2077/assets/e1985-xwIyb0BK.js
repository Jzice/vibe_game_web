async function e({THREE:e,renderer:t,core:n,breathe:r}){let{LOOP:i,pathX:a,rng:o,PATH_GLSL:s}=n,c=i/104,l=e=>[1,3,5].map(t=>parseInt(e.slice(t,t+2),16)/255),u=e=>`vec3(${l(e).map(e=>e.toFixed(4)).join(`,`)})`,d={SKY0:`#fff6c4 #fff3b4 #ffd9a0`,SKY1:`#d4f6d4 #ffe38c #ffb57c`,SKY2:`#8eebdc #ffd172 #ff8d72`,SKY3:`#52d6ea #fbbd6a #ea6a7e`,SKY4:`#2ebdf2 #e8ab78 #b9528a`,SKY5:`#1ca2f6 #c79b8c #80428c`,SKY6:`#1287ee #9c8ea2 #53357f`,SKY7:`#0b6edc #7480ae #34286a`,SUNGLOW:`#ffffe0 #ffe9a0 #ffb27a`,SUNLO:`#fff3a0 #ffd45c #ff6f7a`,SUNMID:`#fff8c0 #ffe684 #ffc861`,SUNHI:`#fffde8 #fff6c0 #fff0b8`,CLOUDLO:`#c2e6fc #f2a262 #d05f86`,CLOUD:`#f6fcff #ffd594 #f7939a`,CLOUDHI:`#ffffff #fff2c8 #ffc9a8`,CLOUDRIM:`#9fd2f4 #ffba68 #ffb08a`,FAR0:`#93cde2 #d99c6c #a85488`,FAR1:`#5b9ec6 #a96662 #6d3a78`,FARWIN0:`#d4f2f6 #ffd894 #ff9e8a`,FARWIN1:`#b2e4f0 #ffe8a8 #ffc46e`,HORIZON:`#fff4bc #ffd67a #e8788a`,HAZE:`#c4ece4 #efb57a #d9708a`,BACK:`#96cade #dd9c6c #c96a86`,ROAD0:`#56627c #5b455a #3c3763`,ROAD1:`#5e6a85 #634b60 #413b68`,GUTTER:`#4b566f #503b52 #353058`,EDGE:`#ffffff #fff0c0 #f6e4c4`,LANE:`#f4f8ff #ffe6b8 #efe0c8`,CENTRE:`#ffcc1c #ffc22c #ffc04f`,KERB0:`#ee2c3a #e05a40 #e4566a`,KERB1:`#ffffff #ffe6b4 #f7dcc0`,WALK0:`#ead4a8 #dda268 #c98276`,WALK1:`#d9be92 #c88e5a #b97070`,CURB:`#a2866e #8e5e50 #8c5570`,YARD0:`#3fa456 #8b7c34 #5b3d6e`,YARD1:`#50b862 #9d8b3a #66466f`,GLINT:`#ffffff #ffc860 #ff8f70`,SHADE:`#24558c #6c3a50 #4a2f6e`,TRIM:`#fffaf0 #fff0c4 #ffe6c4`,GLASS:`#245a92 #5c3c62 #3b3470`,WARM:`#c4eef8 #ffd86e #ffd36e`,WARM2:`#74c2e2 #ffab68 #ff9f7a`,REFL:`#7abce4 #c48c80 #8a6fc4`,SHOPLO:`#6fb0d0 #ffbc5c #ffb45e`,SHOPHI:`#dcf6f8 #ffe694 #ffe08a`,SHOPOFF:`#2c5680 #6c4060 #5a3f86`,SHOPPANE:`#3c76a8 #7e546a #6a4a94`,PLINTH:`#47607e #6c3e48 #5a3058`,RAIL:`#2c5074 #5c2e3c #4a2450`},f=Object.keys(d),p=f.map(e=>d[e].split(` `).map(l)),m={uT:{value:0},uYear:{value:0},uCam:{value:new e.Vector3},uHigh:{value:0},uP:{value:f.map(()=>new e.Vector3)},uSun:{value:new e.Vector4},uWall:{value:new e.Vector4},uAir:{value:new e.Vector4},uSoft:{value:new e.Vector4}},h=[{sun:[.07,.33,.042,0],wall:[1.04,1.05,1.06,1.18],air:[1.5,5,0,0],soft:[.24,.66,.85,0]},{sun:[0,.2,.115,0],wall:[1.1,.97,.78,1.05],air:[1.2,6,0,.34],soft:[.3,.34,.5,1]},{sun:[0,.14,.17,1],wall:[1,1,1,1],air:[1,6,1,.3],soft:[.34,.12,0,0]}],g=-1;function _(e){g=e,p.forEach((t,n)=>m.uP.value[n].fromArray(t[e]));let t=h[e],n=e?t.air:[t.air[0],4+m.uYear.value,t.air[2],t.air[3]];m.uSun.value.fromArray(t.sun),m.uWall.value.fromArray(t.wall),m.uAir.value.fromArray(n),m.uSoft.value.fromArray(t.soft)}_(2);let v=`uniform vec3 uP[${f.length}];uniform vec4 uSun,uWall,uAir,uSoft;
`+f.map((e,t)=>`#define C_${e} uP[${t}]
`).join(``)+`float span(float x,float a,float b,float w){return clamp((min(x+.5*w,b)-max(x-.5*w,a))/w,0.,1.);}
    float cum(float x,float p,float a,float b){return floor(x/p)*(b-a)+clamp(mod(x,p)-a,0.,b-a);}
    float per(float x,float p,float a,float b,float w){return clamp((cum(x+.5*w,p,a,b)-cum(x-.5*w,p,a,b))/w,0.,1.);}
    float h21(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
    vec3 haze(vec3 c,vec3 w,vec3 cam,float high){float d=length(w.xz-cam.xz);return mix(c,C_HAZE,clamp((d-70.)/460.,0.,.72)*(1.-high));}`,ee=(t,n,r={})=>new e.ShaderMaterial({uniforms:m,vertexShader:t,fragmentShader:`uniform float uT,uYear,uHigh;uniform vec3 uCam;`+v+n,...r}),y=new e.Scene,b={...m,uPI:{value:new e.Matrix4},uVI:{value:new e.Matrix4}},x=new e.Mesh(new e.PlaneGeometry(2,2),new e.ShaderMaterial({uniforms:b,depthWrite:!1,vertexShader:`uniform mat4 uPI,uVI;varying vec3 vD;void main(){vec4 p=uPI*vec4(position.xy,1.,1.);vD=(uVI*vec4(p.xyz/p.w,0.)).xyz;gl_Position=vec4(position.xy,.9999999,1.);}`,fragmentShader:`uniform float uT,uYear,uHigh;uniform vec3 uCam;varying vec3 vD;`+v+`
      float puff(vec2 q,vec2 c,float r){return length((q-c)*vec2(1.,1.35))-r;}
      void main(){ vec3 d=normalize(vD); float az=atan(d.x,-d.z), el=asin(d.y), px=max(fwidth(el),.0005);
        float x=pow(clamp(el*1.55,0.,.999),.72)*7.4; int i=int(x); float w=fwidth(x)+.001;
        vec3 c=mix(uP[i],uP[min(i+1,7)],smoothstep(1.-w*1.5-.06,1.,fract(x)));
        // the sun: high and small at noon, broad at gold, sliced at sunset
        vec2 q=vec2(az-uSun.x,el-uSun.y); float r=length(q), R=uSun.z;
        c=mix(c,C_SUNGLOW,.45*exp(-max(r-R,0.)*13.)*step(R,r));
        if(r<R+px){ float k=(q.y+R)/(2.*R); vec3 s=mix(C_SUNLO,C_SUNMID,smoothstep(.05,.55,k)); s=mix(s,C_SUNHI,smoothstep(.5,.92,k));
          float gap=clamp((.56-k)*.62,0.,.34)*uSun.w; s=mix(s,c,per(q.y+uT*.004,.034,0.,.034*gap,px)*step(k,.56)); c=mix(c,s,clamp((R-r)/px+.5,0.,1.)); }
        // stars high up
        vec2 cell=floor(vec2(az,el)*150.); if(el>.3&&h21(cell)>.994) c=mix(c,${u(`#fff0d8`)},smoothstep(.3,.5,el)*.8*uAir.z);
        if(uYear>.5||uSun.w<.5){ // clouds: flat-bottomed heaps, fat and white at noon, lit from below later
          for(int k=0;k<6;k++){ float f=float(k); if(f>=uAir.y) break; float cx=mod(f*1.07+.35+uT*(.004+.0012*f)+3.1416,6.2832)-3.1416, cy=.17+.055*mod(f*3.,5.)+(k>3?.06:0.), s=(.05+.022*mod(f*2.,3.))*uAir.x;
            // by day the heaps drift through the slot of sky over the street, and wrap round behind the buildings
            if(uSun.w<.5){ cx=mod(f*.6*uAir.x*.5+.13+uT*(.006+.0008*f)+.66,1.32)-.66; cy=.115+.078*mod(f*2.,3.)+.016*f; s=(.042+.009*mod(f,3.))*uAir.x; }
            vec2 p=vec2(az-cx,el-cy)/s; if(abs(p.x)>4.||abs(p.y)>2.) continue;
            float m=min(min(puff(p,vec2(0.,.25),.95),puff(p,vec2(-1.15,0.),.66)),min(puff(p,vec2(1.2,.05),.72),puff(p,vec2(2.1,-.18),.42))); m=min(m,puff(p,vec2(-2.,-.2),.38));
            m=max(m,-p.y-.32); float a=clamp(.5-m/(px/s*1.3),0.,1.);
            vec3 cc=p.y<-.04?C_CLOUDLO:C_CLOUD; if(puff(p+vec2(.16,-.2),vec2(0.,.25),.95)>-.0&&p.y>.3) cc=C_CLOUDHI; if(p.y<-.21) cc=C_CLOUDRIM;
            c=mix(c,cc,a); } }
        // far skylines
        for(int l=uYear>.5?0:1;l<2;l++){ float s=l==0?30.:19., par=l==0?.00016:.00042, xx=(az+uCam.x*par*(1.-uHigh))*s+float(l)*11.3, id=floor(xx), f=fract(xx);
          float H=(l==0?.045:.012)+(l==0?.085:.05)*h21(vec2(id,float(l)))+.02*step(.86,h21(vec2(id,7.)));
          float top=H; float t2=h21(vec2(id,3.)); if(t2<.3) top=H+.018*step(.3,f)*step(f,.7); else if(t2<.45) top=H+.016*max(0.,1.-abs(f-.5)*2.6); else if(t2<.55) top=max(H,(H+.04)*step(abs(f-.5),.04));
          float a=clamp((top-el)/px+.5,0.,1.); if(a<=0.) continue;
          vec3 bc=l==0?C_FAR0:C_FAR1; if(f>.72&&el<H) bc*=.88;
          float win=per(xx,.2,.06,.14,fwidth(xx))*per(el,.014,.004,.009,px)*step(el,H-.01)*step(.72,h21(vec2(floor(xx*5.),floor(el/.014)+id)));
          bc=mix(bc,l==0?C_FARWIN0:C_FARWIN1,win); c=mix(c,bc,a); }
        c=mix(c,C_HORIZON,smoothstep(.035,0.,el)*.6);
        gl_FragColor=vec4(c,1.); }`}));x.frustumCulled=!1,x.renderOrder=5,y.add(x);let te=new e.Mesh(new e.PlaneGeometry(3600,3600).rotateX(-Math.PI/2),ee(`varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,s+`varying vec3 vW;void main(){ float s=-vW.z, l=vW.x-pathX(s), a=abs(l), wl=max(fwidth(l),.001), ws=max(fwidth(s),.001);
      vec3 c=mix(C_ROAD0,C_ROAD1,per(s,26.,0.,13.,ws));
      c=mix(c,C_GUTTER,span(a,1.1,2.4,wl)*.6);
      c=mix(c,C_EDGE,span(a,6.3,6.62,wl));
      c=mix(c,C_LANE,span(a,3.41,3.6,wl)*per(s,8.6667,0.,3.9,ws));
      c=mix(c,C_CENTRE,span(a,.14,.34,wl));
      c=mix(c,mix(C_KERB0,C_KERB1,per(s,5.2,0.,2.6,ws)),span(a,7.,7.75,wl));
      vec3 walk=mix(C_WALK0,C_WALK1,max(per(s,2.6,0.,.14,ws),span(a,9.7,9.84,wl))); walk=mix(walk,C_CURB,span(a,7.75,8.05,wl));
      c=mix(c,walk,smoothstep(7.75-wl,7.75+wl,a));
      c=mix(c,mix(C_YARD0,C_YARD1,per(s,13.,0.,6.5,ws)),smoothstep(12.2-wl,12.2+wl,a));
      // a low sun lies on the road
      float dist=length(vW.xz-uCam.xz); c=mix(c,C_GLINT,(1.-smoothstep(7.,8.,a))*uAir.w*exp(-abs(vW.x-uCam.x)*.16)*smoothstep(12.,160.,dist)*(1.-uHigh));
      gl_FragColor=vec4(haze(c,vW,uCam,uHigh),1.); }`));y.add(te);let ne=ee(`attribute vec3 color;attribute vec4 face,info;varying vec3 vC,vW;varying vec4 vF,vI;
     void main(){vC=color;vF=face;vI=info;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,`varying vec3 vC,vW;varying vec4 vF,vI;
     void main(){ float u=vF.x, v=vF.y, L=vF.z, H=vF.w, kind=vI.x, seed=vI.y, style=vI.z, lit=vI.w;
       float wu=max(fwidth(u),.001), wv=max(fwidth(v),.001);
       vec3 tone=clamp(mix(vec3(dot(vC,vec3(.3,.55,.15))),vC,uWall.w)*uWall.rgb,0.,1.);
       tone=mix(tone,C_RAIL,uSoft.z*step(dot(vC,vec3(.3,.55,.15)),.25)); // poles and masts follow the light
       vec3 wall=tone*lit, trim=C_TRIM*mix(.8,1.,lit), glass=C_GLASS, warm=C_WARM; if(lit<.8) wall=mix(wall,C_SHADE,uSoft.x);
       vec3 accent=mod(seed,4.)<1.?${u(`#e8465a`)}:mod(seed,4.)<2.?${u(`#2aa7a0`)}:mod(seed,4.)<3.?${u(`#ffb03c`)}:${u(`#8d5bc4`)};
       vec3 c=wall;
       if(kind<1.5){
         float cw=style<.5?3.1:style<1.5?2.8:style<2.5?2.3:3.6, fh=3.4, base=4.7;
         float n=max(1.,floor((L-.9)/cw)), m=(L-n*cw)*.5, x=u-m, y=v-base, rows=max(0.,floor((H-base-1.1)/fh));
         float in_=span(x,0.,n*cw,wu)*span(y,0.,rows*fh,wv);
         vec2 id=vec2(floor(clamp(x/cw,0.,n-1.)),floor(clamp(y/fh,0.,30.))); float rnd=h21(id+vec2(seed,seed*.37));
         float calm=smoothstep(.35,1.1,max(wu/cw,wv/fh)); // far away every window becomes the average window
         vec3 pane=mix(rnd>.74?warm:rnd>.62?C_WARM2:glass, mix(glass,warm,.34), calm);
         float wx=style<.5?.72:style<1.5?.1:style<2.5?.62:.85, y0=style<1.5&&style>.5?1.:.75, y1=style<.5?2.6:style<1.5?2.45:style<2.5?2.95:2.85;
         float fx=per(x,cw,wx-.2,cw-wx+.2,wu), fy=per(y,fh,y0-.2,y1+.2,wv), gx=per(x,cw,wx,cw-wx,wu), gy=per(y,fh,y0,y1,wv);
         if(style>.5&&style<1.5){ fx=1.; gx=1.-per(x,1.4,0.,.16,wu); }
         c=mix(c,trim,fx*fy*in_);
         vec3 p2=pane; if(rnd<=.62) p2=mix(glass,C_REFL,span(mod(x,cw)+mod(y,fh)*.7,cw*.55,cw*.55+.7,wu+wv)*(1.-calm));
         c=mix(c,p2,gx*gy*in_);
         c=mix(c,trim*.92,gx*gy*in_*max(per(x,cw,cw*.5-.06,cw*.5+.06,wu)*step(style,.5),per(y,fh,1.9,2.02,wv)*step(1.5,style))*(1.-calm));
         c=mix(c,wall*.66,per(y,fh,y0-.42,y0-.2,wv)*fx*in_); // sill shadow
         if(style>2.5){ c=mix(c,trim,per(y,fh,.3,.55,wv)*per(x,cw,.35,cw-.35,wu)*in_); c=mix(c,C_RAIL,per(y,fh,.55,1.35,wv)*per(x,.36,0.,.11,wu)*per(x,cw,.45,cw-.45,wu)*in_); c=mix(c,trim,per(y,fh,1.35,1.48,wv)*per(x,cw,.35,cw-.35,wu)*in_);
           if(uYear>2.5) c=mix(c,mix(${u(`#3f9a6e`)},${u(`#ff6a7e`)},step(.5,fract(x*2.3))),per(y,fh,1.45,1.75,wv)*per(x,cw,.6,cw-.6,wu)*in_*step(.55,h21(id+3.+seed))*(1.-calm)); }
         c=mix(c,wall*.78,span(u,0.,.34,wu)+span(u,L-.34,L,wu)); // corner pilasters
         c=mix(c,wall*.62,span(v,H-1.25,H-.85,wv)); c=mix(c,trim,span(v,H-.85,H,wv)); // cornice
         c=mix(c,accent*lit,span(v,H-.6,H-.4,wv));
         // the shop floor
         float shop=span(v,0.,4.25,wv);
         if(shop>0.){ vec3 s=wall*.8; float sw=3.2, ns=max(1.,floor((L-.6)/sw)), xs=u-(L-ns*sw)*.5, ins=span(xs,0.,ns*sw,wu); float sid=floor(clamp(xs/sw,0.,ns-1.)), sr=h21(vec2(sid,seed));
           if(uYear>1.5){ vec3 inside=mix(C_SHOPLO,C_SHOPHI,clamp((v-.5)/2.,0.,1.)); if(sr<.25) inside=C_SHOPOFF;
             float goods=span(v,.55,1.15+.5*h21(vec2(floor(xs*2.2),seed)),wv)*per(xs,.45,.05,.33,wu); inside=mix(inside,h21(vec2(floor(xs/.45),seed+2.))>.5?accent:${u(`#8a3f68`)},goods*step(sr,.75));
             s=mix(s,trim,per(xs,sw,.18,sw-.18,wu)*span(v,.3,2.85,wv)*ins); s=mix(s,inside,per(xs,sw,.34,sw-.34,wu)*span(v,.46,2.68,wv)*ins);
             s=mix(s,trim,per(xs,sw,sw*.5-.05,sw*.5+.05,wu)*span(v,.46,2.68,wv)*ins*step(.5,sr));
             s=mix(s,accent*.9,span(v,3.25,4.05,wv)*span(u,.4,L-.4,wu)); s=mix(s,trim,per(u,.8,.12,.5,wu)*span(v,3.5,3.82,wv)*span(u,1.,L-1.,wu)*step(.25,h21(vec2(floor(u/.8),seed)))); }
           else { s=mix(s,trim*.86,per(xs,sw,.3,sw-.3,wu)*span(v,.3,2.8,wv)*ins); s=mix(s,mix(C_SHOPPANE,glass,step(.5,sr)),per(xs,sw,.45,sw-.45,wu)*span(v,.45,2.65,wv)*ins); s=mix(s,warm,per(xs,sw,.45,sw*.5,wu)*span(v,.45,2.65,wv)*ins*step(.45,sr)); s=mix(s,accent*.85,span(v,3.3,3.75,wv)); }
           s=mix(s,C_PLINTH,span(v,0.,.3,wv));
           c=mix(c,s,shop); }
       } else if(kind<2.5){ // roofs
         vec3 slab=mix(tone,C_WALK1,uSoft.z*.6); c=mix(slab*.78,trim,max(span(u,0.,.55,wu)+span(u,L-.55,L,wu),span(v,0.,.55,wv)+span(v,H-.55,H,wv))*.75);
         c=mix(c,slab*.55,per(u,4.,1.,2.2,wu)*per(v,5.,1.,2.4,wv)*.7);
       } else if(kind<3.5){ // the city behind
         c=mix(tone,C_BACK,uSoft.y);
         float g_=per(u,3.6,1.,2.6,wu)*per(v,4.,1.2,2.9,wv)*span(u,.8,L-.8,wu)*span(v,6.,H-1.6,wv); float rnd=h21(floor(vec2(u/3.6,v/4.))+seed);
         c=mix(c,mix(rnd>.8?warm:c*.62,mix(c*.62,warm,.2),smoothstep(.5,1.4,wu/3.6)),g_); c=mix(c,trim*.8,span(v,H-.7,H,wv));
       } else if(kind<4.5){ // awnings: stripes and a scalloped lip
         c=mix(accent,trim,per(u,.9,0.,.45,wu)); c*=v<.25?.72:1.;
       } else if(kind<5.5){ // neon blade signs: three shapes that light in turn
         float on=uYear>3.5?floor(mod(uT*2.2+seed,4.)):3.;
         c=mix(${u(`#2c1a52`)},accent,.3); vec2 q=vec2(u-L*.5,v); float frame=max(span(u,0.,.2,wu)+span(u,L-.2,L,wu),span(v,0.,.2,wv)+span(v,H-.2,H,wv));
         c=mix(c,trim,clamp(frame,0.,1.));
         float n=max(1.,floor((H-.5)/1.05)), k=floor(clamp((v-.3)/((H-.6)/n),0.,n-1.)); vec2 p=vec2(q.x,v-.3-(k+.5)*(H-.6)/n);
         float sh=mod(k+seed,3.)<1.?abs(p.x)+abs(p.y)-.46:mod(k+seed,3.)<2.?length(p)-.38:max(abs(p.x)-L*.34,abs(p.y)-.24);
         vec3 tube=mod(k+seed,2.)<1.?${u(`#fff0c0`)}:${u(`#8ff8e8`)};
         c=mix(c,mod(k,3.)<on||on>2.5?tube:accent*.55,clamp(.5-sh/max(wu,wv),0.,1.));
       } else if(kind<6.5){ // rooftop billboards: a little poster
         c=mix(${u(`#ff9a6a`)},${u(`#6a3f9a`)},clamp(v/H*1.3-.2,0.,1.)); float r=length(vec2(u-L*(.3+.4*h21(vec2(seed,1.))),v-H*.45)); c=mix(c,${u(`#fff0b0`)},clamp((H*.28-r)/wu+.5,0.,1.));
         c=mix(c,${u(`#3a2466`)},clamp((H*.24+H*.14*sin(u*1.1+seed)-v)/wv+.5,0.,1.)); c=mix(c,trim,clamp(span(u,0.,.25,wu)+span(u,L-.25,L,wu)+span(v,0.,.25,wv)+span(v,H-.25,H,wv),0.,1.));
       }
       gl_FragColor=vec4(haze(c,vW,uCam,uHigh),1.); }`,{side:e.DoubleSide}),S=()=>{let t=[],n=[],r=[],i=[];return{quad:(e,a,o,s,c,u,d,f,p=0,m=0,h=1)=>{let g=l(c),_=[[0,0],[u,0],[u,d],[0,d]],v=[e,a,o,s];for(let e of[0,1,2,0,2,3])t.push(...v[e]),n.push(...g),r.push(_[e][0],_[e][1],u,d),i.push(f,p,m,h)},mesh(){let a=new e.BufferGeometry;a.setAttribute(`position`,new e.Float32BufferAttribute(t,3)),a.setAttribute(`color`,new e.Float32BufferAttribute(n,3)),a.setAttribute(`face`,new e.Float32BufferAttribute(r,4)),a.setAttribute(`info`,new e.Float32BufferAttribute(i,4));let o=new e.Mesh(a,ne);return o.frustumCulled=!1,o}}},re=[`#e2705f`,`#f0ad55`,`#3f9c9c`,`#5873c4`,`#a2579a`,`#efcaa0`,`#e57c98`,`#66b394`],C=(e,t,n)=>[a(e)+t,n,-e],w=(e,t,n,r,i,a,o,s,c,l,u,d)=>{e.quad(C(t,r,a),C(n,r,a),C(n,r,o),C(t,r,o),s,n-t,o-a,l,u,d,1),e.quad(C(t,i,a),C(t,r,a),C(t,r,o),C(t,i,o),s,Math.abs(i-r),o-a,l,u,d,.74),e.quad(C(n,r,a),C(n,i,a),C(n,i,o),C(n,r,o),s,Math.abs(i-r),o-a,l,u,d,.9),e.quad(C(t,r,o),C(n,r,o),C(n,i,o),C(t,i,o),c,n-t,Math.abs(i-r),2,u)},ie=[],ae=[];for(let t=0;t<c;t++){let i=t*104,a=S(),s=S(),c=S();for(let e of n.BUILDINGS){if(e.block*n.BLOCK<i||e.block*n.BLOCK>=i+104)continue;e.id%24==0&&await r();let t=o(e.seed+9),l=e.side,u=l*e.front,d=l*(e.front+e.depth),f=e.seed%97,p=e.s1-e.s0,m=e.h;if(e.row){let t=e.row===1?[`#8c4a84`,`#70468c`,`#a65682`][f%3]:[`#6a3f80`,`#583c7c`][f%2];w(a,e.s0,e.s1,u,d,0,m,t,t,3,f,0);continue}let h=re[e.seed%8],g=[`#9a4f72`,`#7d4a86`,`#a85c6c`][f%3],_=m>12?m:12;if(w(a,e.s0+.1,e.s1-.1,u,d,0,_,h,g,1,f,e.type),_>26){w(a,e.s0+p*.2,e.s1-p*.2,l*(e.front+2.5),l*(e.front+e.depth-3),_,_+4,h,g,0,f,0);let t=C(e.s0+p/2,l*(e.front+6),0);a.quad([t[0]-.18,_+4,t[2]],[t[0]+.18,_+4,t[2]],[t[0]+.18,_+11,t[2]],[t[0]-.18,_+11,t[2]],`#5a3060`,.36,7,0),a.quad([t[0]-.45,_+11,t[2]],[t[0]+.45,_+11,t[2]],[t[0]+.45,_+11.8,t[2]],[t[0]-.45,_+11.8,t[2]],`#ff5a6a`,.9,.8,0)}else if(t()<.45){let n=e.s0+p*(.3+t()*.4),r=l*(e.front+3.5);for(let e of[-1.3,1.3])w(a,n-.12,n+.12,r+e-.12,r+e+.12,_,_+2,`#4a2450`,`#4a2450`,0,0,0);w(a,n-1.6,n+1.6,r-1.6,r+1.6,_+1.8,_+4.6,`#b8685c`,`#8c4a64`,0,0,0),w(a,n-.9,n+.9,r-.9,r+.9,_+4.6,_+5.4,`#8c4a64`,`#8c4a64`,0,0,0)}else if(t()<.5){let t=e.s0+p/2,n=l*(e.front+1.5),r=3.4,i=C(t,n-r,0),a=C(t,n+r,0);c.quad([i[0],_+1.4,i[2]],[a[0],_+1.4,a[2]],[a[0],_+5.6,a[2]],[i[0],_+5.6,i[2]],`#ffffff`,r*2,4.2,6,f);for(let e of[-2.04,r*.6])c.quad([i[0]+r+e-.12,_,i[2]],[i[0]+r+e+.12,_,i[2]],[i[0]+r+e+.12,_+1.4,i[2]],[i[0]+r+e-.12,_+1.4,i[2]],`#3a1c48`,.24,1.4,0)}if(t()<.7){let n=Math.max(1,Math.floor(p/6)),r=(p-1)/n;for(let i=0;i<n;i++){if(t()<.25)continue;let n=e.s0+.6+i*r,a=n+r-.7,o=l*(e.front-1.25);s.quad(C(n,o,2.62),C(a,o,2.62),C(a,u-l*.02,3.3),C(n,u-l*.02,3.3),`#ffffff`,a-n,1.4,4,f+i),s.quad(C(n,o,2.34),C(a,o,2.34),C(a,o,2.62),C(n,o,2.62),`#ffffff`,a-n,.2,4,f+i)}}}for(let e of n.SIGNS){if(e.s<i||e.s>=i+104||e.kind!==`blade`)continue;let t=e.lat-e.w/2,n=e.lat+e.w/2,r=e.y-e.h/2,o=e.y+e.h/2,s=C(e.s,t,0),c=C(e.s,n,0);a.quad([s[0],r,s[2]],[c[0],r,c[2]],[c[0],o,c[2]],[s[0],o,s[2]],`#ffffff`,e.w,e.h,5,e.seed%4);let l=C(e.s,e.lat+e.side*(e.w/2+.6),0);a.quad([s[0]+e.w/2,o-.2,s[2]-.03],[l[0],o-.2,l[2]-.03],[l[0],o,l[2]-.03],[s[0]+e.w/2,o,s[2]-.03],`#3a1c48`,1,.2,0)}for(let e of n.LAMPS)if(e.s>=i&&e.s<i+104){let t=e.lat-e.side*e.arm;w(a,e.s-.12,e.s+.12,e.lat-.12,e.lat+.12,0,e.h,`#4a2a58`,`#4a2a58`,0,0,0),w(a,e.s-.08,e.s+.08,e.lat,t,e.h-.1,e.h+.12,`#4a2a58`,`#4a2a58`,0,0,0),w(a,e.s-.4,e.s+.4,t-.45,t+.45,e.h-.45,e.h-.05,`#fff2b8`,`#8c4a64`,0,0,0)}for(let e of n.GANTRIES)if(e>=i&&e<i+104){for(let t of[-9,9])w(a,e-.2,e+.2,t-.22,t+.22,0,7.8,`#2f8f98`,`#2f8f98`,0,0,0);w(a,e-.2,e+.2,-9.2,9.2,7.3,7.85,`#3aa6a8`,`#3aa6a8`,0,0,0);for(let t=-6;t<=6;t++){let n=C(e+.1,t*1.25-.55,0),r=C(e+.1,t*1.25+.55,0),i=t&1?`#ffc04f`:`#f06a80`;a.quad([n[0],7.3,n[2]],[n[0],7.3,n[2]],[(n[0]+r[0])/2,6.3,n[2]],[r[0],7.3,r[2]],i,1.1,1,0)}}let l=new e.Group,u=a.mesh(),d=s.mesh(),f=c.mesh();l.add(u,d,f),ae.push([d,f]),ie.push(l),y.add(l),await r()}let T=(t,n,r)=>{let i=new Uint8Array(t*n*4),a=[];for(let e=0;e<n;e++)for(let n=0;n<t;n++)a.push(r(n+.5,e+.5));for(let e=0;e<n;e++)for(let n=0;n<t;n++){let r=a[e*t+n];!r&&[[1,0],[-1,0],[0,1],[0,-1]].some(([r,i])=>a[(e+i)*t+n+r]&&n+r>=0&&n+r<t)&&(r=`#2b1440`),r&&i.set([...l(r).map(e=>e*255),255],(e*t+n)*4)}let o=new e.DataTexture(i,t,n);return o.magFilter=e.NearestFilter,o.minFilter=e.LinearMipmapLinearFilter,o.generateMipmaps=!0,o.needsUpdate=!0,o},E=(e,t,n,r,i,a)=>{let o=i-n,s=a-r,c=Math.max(0,Math.min(1,((e-n)*o+(t-r)*s)/(o*o+s*s)));return[Math.hypot(e-n-o*c,t-r-s*c),c]},oe=[[-21,-8],[-17,6],[-6,11],[8,10],[19,4],[22,-9],[-12,-14],[13,-15]],se=T(52,72,(e,t)=>{for(let[n,r]of oe){let i=27+n*.55,a=55+r*.55+6,[o,s]=E(e,t,27,55,i,a),[c,l]=E(e,t,i,a,27+n,55+r);if(Math.min(o,c)<(o<c?2+s*2.2:4.2-l*3.4))return t>(o<c?55+(a-55)*s:a+(55+r-a)*l)?n>0?`#9ad06a`:`#57b070`:n>0?`#3f9a68`:`#237058`}if(Math.hypot(e-27+3,t-55+3)<2.8||Math.hypot(e-27-3,t-55+3.5)<2.8)return`#8c4a34`;let n=27-3*Math.sin((1-t/55)*2.6);return t<55&&Math.abs(e-n)<2.2+(1-t/55)?Math.floor(t/4)%2?e>n?`#d8905a`:`#a2604a`:e>n?`#b8734c`:`#7e4844`:null}),ce=T(44,52,(e,t)=>{let n=[[22,36,13],[13,29,10],[31,29,10],[22,26,11]],r=null;for(let[i,a,o]of n)if(Math.hypot(e-i,t-a)<o){let n=((e-i)*.6+(t-a)*.8)/o,s=n>.42?`#a8d46a`:n>-.15?`#54a96c`:`#2c7462`;(!r||a<r[0])&&(r=[a,s])}return r?(Math.floor(e/3)*7+Math.floor(t/3)*13)%11==0?`#7cc06e`:r[1]:t<22&&Math.abs(e-22)<2.6?e>22?`#b8734c`:`#7e4844`:null}),le=T(16,14,(e,t)=>{let n=Math.hypot((e-7)/1.25,t-4)<4.2,r=Math.hypot(e-4.5,t-8.5)<3.2,i=Math.abs(e-2.4)<(13.6-t)*.5&&t>10&&t<13.6||Math.abs(e-6.6)<(13.6-t)*.5&&t>10&&t<13.6,a=E(e,t,11,2.5,14.5,9)[0]<1.1;return Math.hypot(e-3.3,t-8.8)<.75||Math.hypot(e-5.9,t-8.8)<.75?`#ffd86b`:n||r||i||a?`#3a2058`:null}),ue=new e.PlaneGeometry(1,1).translate(0,.5,0),D=new e.Object3D,O=(t,n)=>{let r=new e.InstancedMesh(ue,new e.ShaderMaterial({uniforms:{...m,m:{value:t}},side:e.DoubleSide,vertexShader:`uniform vec3 uCam;varying vec2 v;varying vec3 vW;void main(){v=uv;vec3 c=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;vec2 sc=vec2(instanceMatrix[0].x,instanceMatrix[1].y);
        vec3 to=uCam-c,r=normalize(vec3(to.z,0.,-to.x));vW=c+r*position.x*sc.x+vec3(0.,position.y*sc.y,0.);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,fragmentShader:`uniform float uHigh;uniform vec3 uCam;uniform sampler2D m;varying vec2 v;varying vec3 vW;`+v+`void main(){vec4 t=texture2D(m,v);if(t.a<.45)discard;vec3 c=min(t.rgb/t.a*mix(vec3(1.),vec3(1.16,1.,.7),uSoft.w),1.);gl_FragColor=vec4(haze(c,vW,uCam,uHigh),1.);}`}),n.length);return r.frustumCulled=!1,n.forEach(([e,t,n,i,a],o)=>{let s=C(e,t,n);D.position.set(...s),D.scale.set(i,a,1),D.updateMatrix(),r.setMatrixAt(o,D.matrix)}),y.add(r),r},de=e=>e*7919%101,k=[],et=[];for(let e of[-1,0,1])for(let t=0;t<i/13;t++)for(let n of[-1,1]){let r=t*13+5+e*i,a=t*2+ +(n>0);(t+ +(n>0))%2==0?k.push([r,n*9.2,0,(t%3?4.6:5.2)*(t%2?1:-1),6.6+t%3*.8,de(a)]):et.push([r,n*9.4,0,2.9,3.4+t%2*.5,de(a)])}await r();let A=e=>e.sort((e,t)=>e[5]-t[5]),tt=O(se,A(k)),nt=O(ce,A(et)),rt=O(le,n.BUILDINGS.filter(e=>!e.row&&e.h<16).filter((e,t)=>t%9==2).flatMap(e=>[-1,0,1].map(t=>[(e.s0+e.s1)/2+t*i,e.side*(e.front+.4),Math.max(12,e.h),2.6,2.3]))),j=new Float32Array(288),M=new Float32Array(288),N=new Float32Array(216),P=new e.InstancedBufferGeometry;{let t=new e.BufferGeometry;t.setAttribute(`position`,new e.Float32BufferAttribute([0,0,0,1,0,0,1,1,0,0,1,0],3)),P.setAttribute(`position`,t.attributes.position),P.setIndex([0,1,2,0,2,3])}for(let[t,n,r]of[[`r`,j,4],[`m`,M,4],[`k`,N,3]])P.setAttribute(t,new e.InstancedBufferAttribute(n,r).setUsage(e.DynamicDrawUsage));let F={uRes:{value:new e.Vector2},uT:m.uT},I=new e.Mesh(P,new e.ShaderMaterial({uniforms:F,side:e.DoubleSide,vertexShader:`attribute vec4 r,m;attribute vec3 k;uniform vec2 uRes;flat varying vec4 vR,vM;flat varying vec3 vK;
      void main(){vR=r;vM=m;vK=k;vec2 c=r.xy-vec2(3.)+position.xy*(r.zw+6.);gl_Position=vec4(c/uRes*2.-1.,m.x,1.);}`,fragmentShader:`uniform float uT;flat varying vec4 vR,vM;flat varying vec3 vK;
      const vec3 INK=${u(`#1d0b2e`)}, GLASS=${u(`#2c2a66`)}, SHINE=${u(`#8fd0ff`)}, CHROME=${u(`#e6def8`)}, TYRE=${u(`#241436`)}, TREAD=${u(`#5a4670`)}, CREAM=${u(`#fff2cc`)}, AMBER=${u(`#ffc04a`)};
      // cars: x -1..1 across, y 0 road .. 1 roof. type 0 coupe, 1 van, 2 taxi, 3 hatch. front = oncoming
      vec4 car(vec2 q){ float W=vR.z,H=vR.w,y=(q.y+.5)/H,px=2./W,py=1./H; float lean=vM.z, type=vM.w<0.?-vM.w-1.:vM.w; bool front=vM.y>1.5, hero=vM.y<.5;
        float blink=hero?0.:floor(vM.z+.5); if(!hero) lean=0.;
        float shift=floor(lean*max(y-.22,0.)*W*.085+.5); float x=(q.x+.5-shift)/W*2.-1., a=abs(x), x0=(q.x+.5)/W*2.-1., a0=abs(x0);
        vec3 base=vK, hi=mix(base,CREAM,.42), lo=mix(base,INK,.36), deep=mix(base,INK,.62);
        if(y<0.) return (y>-py*2.2&&a0<1.04)?vec4(${u(`#241440`)},1.):vec4(0.);
        if(y>1.+(type==2.?.16:0.)) return vec4(0.);
        bool van=type==1.;
        float tyreTop=.3;
        if(a0>.64&&a0<.97&&y<tyreTop&&y<.16) return vec4(fract(y*H*.34+floor(uT*20.)*.5)<.5?TREAD:TYRE,1.);
        // bumper and pipes
        if(y>=.12&&y<.25&&a<.95){ if(y>.25-py*1.01) return vec4(mix(base,CHROME,.55),1.); if(!front&&a>.34&&a<.56&&y<.19) return vec4(a>.4&&a<.5?INK:CHROME,1.); return vec4(mix(INK,deep,.6),1.); }
        if(y<.12) return (a0>.64&&a0<.97)?vec4(TYRE,1.):vec4(0.);
        // the tail
        if(y>=.25&&y<.48&&a<(y>.48-py*1.4?.94:.99)){
          if(!front){
            if(a>.46&&a<.94&&y>.27&&y<.455&&!(a>.5&&a<.9&&y>.295&&y<.43)) return vec4(deep,1.);
            if(a>.5&&a<.9&&y>.295&&y<.43){ bool sig=blink!=0.&&x*blink>0.&&fract(uT*2.6)<.55; vec3 l=sig?AMBER:${u(`#ff3a4a`)}; if(!hero&&blink!=0.&&x*blink>0.&&!sig) l=${u(`#8a1a34`)};
              if(hero) l=a>.7?${u(`#ffb03c`)}:${u(`#ff6a4a`)};
              if(y>.43-py*1.05) l=mix(l,CREAM,.6); return vec4(l,1.); }
            if(a<.25&&y>.285&&y<.415){ bool mark=y>.32&&y<.38&&fract((x+.25)*W*.25)<.5&&a<.19; return vec4(mark?INK:CREAM,1.); }
            if(y>.345&&y<.375&&a<.5) return vec4(INK,1.);
          } else {
            if(a>.48&&a<.92&&y>.28&&y<.45&&!(a>.54&&a<.84&&y>.31&&y<.43)) return vec4(deep,1.);
            if(a>.54&&a<.84&&y>.31&&y<.43){ bool sig=blink!=0.&&x*blink>0.&&fract(uT*2.6)<.55; return vec4(sig?${u(`#ff8a20`)}:CREAM,1.); }
            if(a<.34&&y>.28&&y<.4) return vec4(fract(y*H*.5)<.5?INK:CHROME,1.);
          }
          if(y<.25+py*1.1) return vec4(lo,1.);
          if(van&&!front&&a<px*.55) return vec4(deep,1.);
          return vec4(x<-.93+px?hi:x>.99-px*1.4?lo:base,1.); }
        if(van){ // a tall box with rear doors
          if(y>=.48&&y<1.&&a<(y>1.-py*1.5?.86:.95)){ if(y>1.-py*2.) return vec4(hi,1.); if(y>.62&&y<.86&&a<(front?.82:.64)) { if(!front&&a<px*.8) return vec4(base,1.); return vec4(x+(y-.74)*1.4>.12&&x+(y-.74)*1.4<.34?SHINE:GLASS,1.); } if(!front&&a<px*.55) return vec4(deep,1.); return vec4(x<-.86?hi:x>.82?lo:base,1.); }
          return vec4(0.); }
        // deck with a spoiler lip
        float dw=mix(.98,.86,clamp((y-.48)/.14,0.,1.));
        if(y>=.48&&y<.62&&a<dw){ if(type!=3.&&y<.48+py*1.1) return vec4(deep,1.); if(y<.48+py*2.2) return vec4(mix(base,CREAM,.62),1.); if(y>.62-py*1.05) return vec4(lo,1.); return vec4(a<.3&&!hero?base:hi,1.); }
        if(y>=.57&&y<.68&&a>.84&&a<1.05) return vec4(y>.68-py*1.2?hi:lo,1.);
        // cabin, glass, roof
        float top=type==3.?1.:.97, hw=mix(.76,.52,clamp((y-.62)/(top-.62),0.,1.)); if(type==3.) hw=mix(.86,.68,clamp((y-.62)/.38,0.,1.));
        if(y>=.62&&y<top&&a<hw-(y>top-py*1.3?px*1.6:0.)){
          if(y>top-py*2.2) return vec4(mix(base,CREAM,y>top-py*1.1?.55:.28),1.);
          if(y>.66&&y<top-.08&&a<hw-max(.11,px*1.6)){ float d=x*.8+(y-.76)*1.5; bool sh=(d>.02&&d<.16)||(d>.22&&d<.28);
            if(hero&&y<.66+.1&&a>.14&&a<.4) return vec4(INK,1.); return vec4(sh?SHINE:GLASS,1.); }
          return vec4(x<-hw+px*2.2?hi:lo,1.); }
        if(type==2.&&y>=top&&y<top+.15&&a<.3) return vec4(y>top+.15-py*1.2||a>.3-px*1.2?AMBER:CREAM,1.);
        // the flank shows when the car is pointed aside
        if(abs(lean)>.3){ float s=-sign(lean)*x0; if(s>.9&&s<.98+.11*abs(lean)&&y>.16&&y<.56) return vec4(y>.48?lo:deep,1.); }
        return vec4(0.); }
      void main(){ vec2 q=floor(gl_FragCoord.xy-vR.xy); float type=vM.y, W=vR.z, H=vR.w;
        if(type<2.5){ vec4 c=car(q); if(c.a<.5){ if(car(q+vec2(1.,0.)).a<.5&&car(q-vec2(1.,0.)).a<.5&&car(q+vec2(0.,1.)).a<.5&&car(q-vec2(0.,1.)).a<.5) discard; c=vec4(INK,1.); } gl_FragColor=c; return; }
        vec2 p=(q+.5)/vR.zw*2.-1.; if(abs(p.x)>1.||abs(p.y)>1.) discard;
        if(type<3.5){ // flame
          float d=abs(p.x)*1.15+max(0.,-p.y)*.85+fract(sin(floor(uT*24.)*12.3+vM.z)*43.7)*.25; if(d>1.||p.y>.9&&abs(p.x)>.5) discard; gl_FragColor=vec4(d<.45?CREAM:d<.72?AMBER:${u(`#ff5a4a`)},1.); return; }
        if(type<4.5){ // coin
          float d=length(p); if(d>1.) discard; vec3 c=d>.72?${u(`#b85a2a`)}:(p.x<-.1&&p.y>0.?CREAM:AMBER); if(abs(p.x)<.18&&abs(p.y)<.45) c=${u(`#e0862e`)}; gl_FragColor=vec4(c,1.); return; }
        if(type<5.5){ // sparkle
          float d=abs(p.x)*abs(p.y)*6.+max(abs(p.x),abs(p.y))*.9; if(d>.9) discard; gl_FragColor=vec4(d<.45?CREAM:AMBER,1.); return; }
        if(type<6.5){ // bird
          float flap=vM.z; float wing=abs(p.y-(abs(p.x)*flap*.9)+flap*.2); if(wing>.36-.18*abs(p.x)) discard; gl_FragColor=vec4(INK,1.); return; }
        // puff
        if(length(p)>1.) discard; gl_FragColor=vec4(p.y>.2?${u(`#f4cbd0`)}:${u(`#b88ab0`)},1.); }`}));I.frustumCulled=!1;let L=new e.Scene;L.add(I);let R=t=>new e.WebGLRenderTarget(8,8,{minFilter:t,magFilter:t,depthTexture:new e.DepthTexture(8,8,e.FloatType)}),z=R(e.NearestFilter),B=R(e.NearestFilter),it=new e.ShaderMaterial({uniforms:{m:{value:z.texture},z:{value:z.depthTexture}},depthFunc:e.AlwaysDepth,vertexShader:`void main(){gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`uniform sampler2D m,z;void main(){ivec2 b=ivec2(gl_FragCoord.xy)*3;vec3 c=vec3(0.);for(int i=0;i<3;i++)for(int j=0;j<3;j++)c+=texelFetch(m,b+ivec2(i,j),0).rgb;
      vec3 mid=texelFetch(m,b+1,0).rgb;gl_FragColor=vec4(mix(c/9.,mid,.3),1.);gl_FragDepth=texelFetch(z,b+1,0).r;}`}),V=new e.Mesh(new e.PlaneGeometry(2,2),it),at=new e.Scene,H=new e.Camera;V.frustumCulled=!1,at.add(V);let U=0,W=0,G=0,K=0,q=0,J=new e.Vector3,Y={x:0,y:0,z:0,d:0,ppm:0},X=(e,t,n,r,i=.97)=>(J.set(t,n,r).applyMatrix4(e.matrixWorldInverse),Y.d=-J.z,J.multiplyScalar(i).applyMatrix4(e.projectionMatrix),Y.x=(J.x+1)*U/2,Y.y=(J.y+1)*W/2,Y.z=J.z,Y.ppm=W*.5*e.projectionMatrix.elements[5]/Math.max(.3,Y.d),Y),ot={},st=e=>ot[e]||(ot[e]=l(e)),Z=(e,t,n,r,i,a,o,s,c)=>{if(q>=72)return;j[q*4]=e,j[q*4+1]=t,j[q*4+2]=n,j[q*4+3]=r,M[q*4]=i,M[q*4+1]=a,M[q*4+2]=o,M[q*4+3]=s;let l=st(c);N[q*3]=l[0],N[q*3+1]=l[1],N[q*3+2]=l[2],q++},Q=(e,t,n,r,i,a,o,s=`#ffffff`,c=i)=>{let l=X(e,t,n,r);if(l.d<1)return;let u=Math.max(2,Math.round(i*l.ppm)),d=Math.max(2,Math.round(c*l.ppm));Z(Math.round(l.x-u/2),Math.round(l.y-d/2),u,d,l.z,a,o,0,s)},ct=[`#2fc4c0`,`#ffc83c`,`#5a8cf0`,`#f4ead8`,`#9c5ad0`,`#58c070`],$=Array.from({length:20},()=>({x:0,y:0,z:0,d:0,ppm:0,car:null}));function lt(e,t,r){q=0;let i=n.live,o=n.carState(e),s=0;for(let i of n.trafficAt(e)){if(!i.on)continue;let e=X(t,i.pos.x,0,i.pos.z+(r?0:1.9));if(e.d<3||e.d>(r?560:330)||e.x<-60||e.x>U+60)continue;let n=$[s++];Object.assign(n,e),n.car=i}Object.assign($[s],X(t,o.pos.x,0,o.pos.z+(r?-1.9:1.9))),$[s++].car=null;for(let e of $.slice(0,s).sort((e,t)=>t.d-e.d)){let t=e.car;if(t){let n=[0,1,2,3,0][t.seed%5],i=t.dir<0!==r,a=Math.max(7,Math.round(e.ppm*2.08)),o=Math.max(6,Math.round(a*(n===1?.9:.66)));Z(Math.round(e.x-a/2),Math.round(e.y),a,o,e.z,i?2:1,t.blink*(i?-1:1),n,n===2?`#ffc21e`:ct[t.seed*7%6])}else if(!i.blink){let t=e.ppm*(i.portrait||r?2.2:2.42);Math.abs(t-G)>.8&&(G=Math.round(t/2)*2);let n=Math.max(10,G),a=Math.round(n*.68),o=e.x-n/2;Math.abs(o-K)>.65&&(K=Math.round(o));let s=r?0:Math.max(-1,Math.min(1,i.latV/9)),c=Math.round(e.y);if(Z(K,c,n,a,e.z,r?2:0,r?0:s,0,`#e3162f`),i.boost>.05&&!r)for(let t of[-1,1]){let r=Math.max(3,Math.round(n*.14)),o=Math.round(n*.24*i.boost)+3;Z(Math.round(K+n/2+t*n*.225-r/2),Math.round(c+a*.17-o),r,o,e.z-3e-5,3,t*3,0,`#ffffff`)}}}if(!i.blink&&!r){let n=Math.min(1,Math.max(0,(Math.abs(o.steer)-.14)*2.4));if(n>0)for(let r=0;r<6;r++){let a=(e*3.2+r/6)%1;Q(t,o.pos.x+(r%2?.95:-.95)-Math.sign(i.latV)*a*.9,.18+a*.5,o.pos.z+1.7+a*2.2,(.2+a*.55)*n,7,0)}else for(let n=0;n<2;n++){let r=(e*1.7+n/2)%1;r<.6&&Q(t,o.pos.x+.46,.24+r*.5,o.pos.z+2.4+r*1.6,.12+r*.28,7,0)}}let c=i.close;if(c<.6)for(let n=0;n<5;n++){let r=(n-2)*.35;Q(t,o.pos.x+i.closeSide*(1.6+c*2+n*.15)+Math.sin(r)*c*4,1.3+c*7-c*c*9+Math.cos(r)*c*2,o.pos.z-c*5,.62*(Math.abs(Math.cos(e*14+n))*.8+.2),4,0,`#ffffff`,.62)}if(c<.28)for(let e=0;e<7;e++){let n=e/7*Math.PI*2+.5,r=1.2+c*8;Q(t,o.pos.x+i.closeSide*1.3+Math.cos(n)*r*.8,1.2+Math.sin(n)*r*.6,o.pos.z,.8*(1-c*2),5,0)}if(i.year>=1988&&!r)for(let r=0;r<7;r++){let s=o.s+90+r%3*7+Math.abs(r-3)*3,c=n.mod(e*3.4+r*1.6,46)-23;Q(t,a(s)+c,(i.portrait?30:19)+r%3*1.7+Math.sin(e*2.4+r),-s,2,6,Math.sin(e*9+r*1.7),`#ffffff`,1.1)}P.instanceCount=q;for(let e of[`r`,`m`,`k`])P.attributes[e].needsUpdate=!0}let ut=[27e3,3e4,33e3,37e3,41e3,46e3];return{async warm(){let n=new e.Scene;n.add(new e.Mesh(V.geometry,it)),await Promise.all([t.compileAsync(y,H),t.compileAsync(L,H),t.compileAsync(n,H)])},render(e,r){let i=n.live,a=i.high>.2,o=Math.min(5,Math.max(0,i.year-1985)),s=n.carState(e),[c,l]=n.raster(a?1e5:ut[o]*(i.portrait?1.15:1));(c!==U||l!==W)&&(U=c,W=l,z.setSize(c*3,l*3),B.setSize(c,l),F.uRes.value.set(c,l));let u=o<2?0:o<3?1:2;m.uYear.value=o,(u!==g||!u&&m.uAir.value.y!==4+o)&&_(u),m.uT.value=e,m.uCam.value.copy(r.position),m.uHigh.value=+!!a,b.uPI.value.copy(r.projectionMatrixInverse),b.uVI.value.copy(r.matrixWorld),te.position.set(r.position.x,0,r.position.z),n.ring(ie,104,s.s,a?500:30,a?160:470);for(let[e,t]of ae)e.visible=o>=2,t.visible=o>=5;return tt.count=Math.floor(tt.instanceMatrix.count*[.55,.65,.75,.9,1,1][o]),nt.count=Math.floor(nt.instanceMatrix.count*[.15,.3,.55,.85,1,1][o]),rt.visible=o>=1,lt(e,r,a),t.setRenderTarget(z),t.render(y,r),t.setRenderTarget(B),t.render(at,H),t.autoClear=!1,t.render(L,H),t.autoClear=!0,t.setRenderTarget(null),{color:B.texture,depth:B.depthTexture}}}}export{e as create};