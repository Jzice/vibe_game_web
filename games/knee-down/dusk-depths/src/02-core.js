(function(){
'use strict';
// ============================================================ constants & helpers
var T=16384,N=1024,CELL=T/N,DEG=Math.PI/180,TAU=Math.PI*2,LAYER=95,PD=15,DMIN=5,DMAX=245;
var SUN_E=5.5*DEG,SUN_A=-58*DEG;                      // the sun sits low in the west-north-west
var SUN=[Math.sin(SUN_A)*Math.cos(SUN_E),Math.cos(SUN_A)*Math.cos(SUN_E),Math.sin(SUN_E)];
function norm(a){var l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l];}
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
function add(a,b){return [a[0]+b[0],a[1]+b[1],a[2]+b[2]];}
function vsub(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]];}
function mul(a,s){return [a[0]*s,a[1]*s,a[2]*s];}
function mix3(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}
function clamp(x,a,b){return x<a?a:x>b?b:x;}
function lerp(a,b,t){return a+(b-a)*t;}
function sstep(a,b,x){x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);}
function rnd(a,b){return a+Math.random()*(b-a);}
function gauss(){return (Math.random()+Math.random()+Math.random()-1.5)*1.15;}
function wrapPi(a){a=(a+Math.PI)%TAU;if(a<0)a+=TAU;return a-Math.PI;}
function sq(x){return x*x;}
function brgTo(ax,ay,bx,by){return Math.atan2(bx-ax,by-ay);}          // compass bearing: 0 = north (+y), clockwise
function deg360(a){a=a/DEG%360;if(a<0)a+=360;return a;}
var KEY=norm([SUN[0]*0.82,SUN[1]*0.82,0.6]);                           // key light for the three tones
var $=function(id){return document.getElementById(id);};
function fail(msg){var e=$('err');e.textContent=msg;e.style.display='flex';throw new Error(msg);}
var simT=0;
// the swell: four sine trains; the shaders use the same sum, so hulls sit in the water they are drawn in
function waveH(x,y){var t=simT;return 0.62*Math.sin(x*0.052+y*0.031+t*0.72)+0.36*Math.sin(-x*0.071+y*0.094+t*1.05+1.3)
  +0.20*Math.sin(x*0.19-y*0.11+t*1.6+4.1)+0.11*Math.sin(x*0.07+y*0.33+t*2.3);}

var glc=$('gl'),ovc=$('ov');
var gl=glc.getContext('webgl2',{antialias:false,alpha:false,depth:true,stencil:false,powerPreference:'high-performance'});
if(!gl)fail('DUSK DEPTHS NEEDS WEBGL2. THIS BROWSER DID NOT PROVIDE IT.');

var FONT={'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111',
 '6':'111100111101111','7':'111001001010010','8':'111101111101111','9':'111101111001111','A':'111101111101101','B':'110101110101110',
 'C':'111100100100111','D':'110101101101110','E':'111100110100111','F':'111100110100100','G':'111100101101111','H':'101101111101101',
 'I':'111010010010111','J':'001001001101111','K':'101101110101101','L':'100100100100111','M':'101111111101101','N':'110101101101101',
 'O':'111101101101111','P':'111101111100100','Q':'111101101111001','R':'111101110101101','S':'011100010001110','T':'111010010010010',
 'U':'101101101101111','V':'101101101101010','W':'101101111111101','X':'101101010101101','Y':'101101010010010','Z':'111001010100111',
 '-':'000000111000000','.':'000000000000010',':':'000010000010000','/':'001001010100100','%':'101001010100101','+':'000010111010000',
 '>':'100010001010100','<':'001010100010001','^':'010101000000000','*':'010101010000000','!':'010010010000010','?':'111001010000010',
 '=':'000111000111000',"'":'010010000000000'};

// ============================================================ shaders
var HEAD='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n';
var BAYER='float bayer(){ivec2 p=ivec2(gl_FragCoord.xy)&3;const float m[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);return (m[p.x+p.y*4]+.5)/16.;}\n';
var CAMV='uniform vec3 uCam,uR,uU,uF;uniform vec2 uTan,uDepth;uniform float uShift;\n'+
 'vec4 camProj(vec3 w){vec3 d=w-uCam;vec3 v=vec3(dot(d,uR),dot(d,uU),dot(d,uF));return vec4(v.x/uTan.x,v.y/uTan.y+uShift*v.z,uDepth.x*v.z+uDepth.y,v.z);}\n';
var DGTS='const int DG[10]=int[10]('+'0123456789'.split('').map(function(c){return parseInt(FONT[c],2);}).join(',')+');\n';
// shared by the world, the meshes and the particles: the swell, and what open water looks like from inside it
var COMMON=BAYER+`
uniform float uTime,uUnder;uniform vec3 uCam,uSun;
float bay;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float waveH(vec2 p){float t=uTime;
  return 0.62*sin(dot(p,vec2(0.052,0.031))+t*0.72)+0.36*sin(dot(p,vec2(-0.071,0.094))+t*1.05+1.3)
        +0.20*sin(dot(p,vec2(0.19,-0.11))+t*1.6+4.1)+0.11*sin(dot(p,vec2(0.07,0.33))+t*2.3);}
vec2 waveG(vec2 p){float t=uTime;
  return 0.62*cos(dot(p,vec2(0.052,0.031))+t*0.72)*vec2(0.052,0.031)+0.36*cos(dot(p,vec2(-0.071,0.094))+t*1.05+1.3)*vec2(-0.071,0.094)
        +0.20*cos(dot(p,vec2(0.19,-0.11))+t*1.6+4.1)*vec2(0.19,-0.11)+0.11*cos(dot(p,vec2(0.07,0.33))+t*2.3)*vec2(0.07,0.33);}
const vec3 UW[7]=vec3[7](#a9c8f2,#7f9fe4,#5f78cc,#4658ae,#343f8c,#262a68,#1a1a46);
vec3 wcol(vec3 rd){
  float dep=max(-uCam.z,0.);
  float L=(0.24+0.76*smoothstep(-0.55,0.95,rd.z))*exp(-dep/120.)+0.04;
  L+=0.1*max(dot(normalize(rd.xy+1e-4),normalize(uSun.xy)),0.)*exp(-dep/60.)*(1.-abs(rd.z));
  float g=(1.-clamp(L,0.,1.))*6.;
  return UW[int(clamp(floor(g+(bay-.5)*0.9+0.5),0.,6.))];
}
float uwFog(float t){float f=1.-exp(-t/90.);return clamp(floor(f*8.+bay)/8.,0.,1.);}
`;
var VS_FULL=HEAD+'void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}';

var FS_WORLD=HEAD+COMMON+`
uniform vec2 uRes;
uniform vec3 uR,uU,uF;
uniform vec2 uTan,uDepth;
uniform float uShift,uPix,uFlash,uHTop;
uniform sampler2D uH,uD;
uniform vec4 uBlast[6];
uniform vec4 uShipA[12],uShipB[12];
uniform int uShipN;
out vec4 o;
const float T=16384.,IT=1./16384.,CELL=16.;
vec4 dtl(vec2 p,float sc,float foot){return textureLod(uD,p*sc,max(log2(foot*sc*256.),0.));}

// ---------- sky: stepped bands, pink and orange toward the sun, lilac away from it
const vec3 SKA[7]=vec3[7](#dba6b6,#bd90ba,#9b7cb6,#7b6aab,#5f589c,#494287,#39316f);
const vec3 SKS[7]=vec3[7](#ffd08a,#ffab72,#f98a78,#dd6f8a,#a95c98,#74509a,#4b3f86);
float sunward(vec3 rd){
  float l=length(rd.xy);
  float s=dot(rd.xy,normalize(uSun.xy))/max(l,1e-4);
  s=smoothstep(-0.55,0.97,s);s=mix(0.45,s,clamp(l*4.,0.,1.));
  return clamp(floor(s*4.+bay)/4.,0.,1.);
}
vec3 haze(float sw){return mix(SKA[0],SKS[0],sw);}
vec3 skyBand(vec3 rd,float sw){
  float g=pow(clamp(rd.z,0.,1.),0.5)*6.9;
  int i=int(clamp(floor(g+(bay-.5)*.8+.3),0.,6.));
  return mix(SKA[i],SKS[i],sw);
}
vec3 sky(vec3 rd,float sw){
  float g=pow(clamp(rd.z,0.,1.),0.5)*6.9;
  int i=int(clamp(floor(g+(bay-.5)*.8+.3),0.,6.));
  vec3 c=mix(SKA[i],SKS[i],sw);
  if(rd.z>0.012){                                   // long streaks of cloud, lit from underneath
    vec2 q=rd.xy/(rd.z+0.11);
    float n=textureLod(uD,q*vec2(0.021,0.105)+vec2(uTime*0.0005,0.),0.).r*0.6+textureLod(uD,q*vec2(0.062,0.3)+vec2(0.37,0.11),0.).g*0.4;
    float th=0.565+0.06*smoothstep(0.2,0.7,rd.z);
    float e=n-th-(bay-.5)*0.03;
    if(e>0.){int j=min(i+1,6);c=e<0.022?mix(#e9b7c9,#ffdca6,sw):mix(SKA[j],mix(SKS[j],#7a4f8e,0.45),sw);}
  }
  if(rd.z>0.3&&sw<0.3){vec2 s=floor(rd.xy/(rd.z+0.4)*210.);if(hash(mod(s,1024.))>0.9972+0.002*sin(uTime*2.+s.x))c=#fff2d8;}
  float sd=dot(rd,uSun);
  if(sd>0.9990)c=#fff8dc;
  else if(sd>0.9978)c=#ffe9ae;
  else if(sd>0.993&&bay<(sd-0.993)/0.0048*0.9+0.1)c=#ffdc98;
  else if(sd>0.972&&bay<(sd-0.972)/0.021*0.45)c=mix(c,#ffdc98,0.6);
  return c;
}

// ---------- the sea from above
vec3 seaTop(vec3 P,float t,vec3 rd){
  float foot=t*uPix;
  float fade=clamp(1.7-foot/4.,0.,1.);                   // waves smaller than a pixel flatten out
  vec2 g=waveG(P.xy)*fade;
  vec4 n1=dtl(P.xy+uTime*vec2(1.3,0.7),0.011,foot),n2=dtl(P.xy-uTime*vec2(0.6,1.1),0.047,foot);
  vec2 ch=(n1.rg-.5)*0.6+(n2.rg-.5)*0.42;
  vec3 n=normalize(vec3(-g*1.5-ch*0.42,1.));
  float cv=clamp(dot(n,-rd),0.,1.);
  float fr=pow(1.-cv,2.4);
  vec3 rr=reflect(rd,n);rr.z=abs(rr.z)+0.015;rr=normalize(rr);
  float v=fr+(bay-.5)*0.2;
  vec3 c=v<0.07?#22225f:(v<0.19?#2a2c74:(v<0.34?#33398a:#3d479c));
  float sl=dot(n.xy,normalize(uSun.xy));
  if(sl>0.07+bay*0.1&&fade>0.2)c=v<0.19?#33398a:#4a55ac;       // faces tilted toward the sun
  float k=smoothstep(0.26,0.9,fr);
  if(bay<k){float sw=sunward(rr);c=mix(skyBand(rr,sw),#3d479c,0.24);}      // the sky lies in the water at low angles
  // glints, thick along the path under the sun
  vec2 gr=normalize(uR.xy+vec2(1e-4,0.));vec2 gq=vec2(dot(P.xy,gr),dot(P.xy,vec2(-gr.y,gr.x)));
  float sx=exp2(floor(log2(max(foot,.2)))),sy=exp2(floor(log2(max(foot/max(-rd.z,0.04),.2))));
  vec2 gc=gq/vec2(sx*5.,sy*1.3);vec2 gi=mod(floor(gc),4096.);
  float gh=hash(gi+floor(uTime*4.+hash(gi.yx)*4.)*17.31);
  float az=dot(normalize(rr.xy+1e-5),normalize(uSun.xy));
  float pg=smoothstep(0.93,0.998,az)*exp(-pow((rr.z-uSun.z)/0.3,2.));
  if(gh<0.0014+pg*0.78&&fract(gc.x)<0.62)c=pg>0.22?#fff0c0:#f3efff;
  // a few whitecaps
  if(n2.b*0.72+n1.b*0.28>0.762&&fade>0.25&&waveH(P.xy)>0.35)c=#e9e5ff;
  // hulls: foam along the sides, a bow wave and the churn astern
  for(int i=0;i<uShipN;i++){
    vec4 a=uShipA[i],b=uShipB[i];
    vec2 d=P.xy-a.xy;if(dot(d,d)>b.x*b.x*3.5)continue;
    float lx=dot(d,a.zw),ly=dot(d,vec2(a.w,-a.z));
    float sp=clamp(b.z/14.,0.,1.7);
    float q=pow(abs(lx)/b.x,2.6)+pow(abs(ly)/b.y,2.);
    float rag=textureLod(uD,P.xy*0.045+uTime*0.03,0.).r;
    float hc=hash(mod(floor(P.xy/max(foot,1.2)),4096.)+floor(uTime*6.)*2.3);
    float bw=(lx>b.x*0.25?0.5:0.16)*sp*b.w;
    if(q>0.78&&q<1.+bw+rag*0.55*sp*b.w&&hc>0.25)c=hc>0.7?#ffffff:#e9e5ff;
    if(lx<-b.x*0.85&&lx>-b.x*(1.2+0.5*sp)&&abs(ly)<b.y*(0.75+rag*0.6)&&sp*b.w>0.15&&hc>0.3)c=#e9e5ff;
    if(b.w<0.99&&q<1.6+rag&&hc>0.55+0.4*b.w)c=#c9c6f4;                // boiling water over a sinking hull
  }
  // torpedo hits and depth charges: a ring racing out, then a patch of foam
  for(int i=0;i<6;i++){
    vec4 b=uBlast[i];if(b.w<.5)continue;
    float age=uTime-b.z;vec2 dv=P.xy-b.xy;float d=length(dv);if(d>430.)continue;
    float rag=textureLod(uD,dv*0.008+float(i)*0.13,0.).r;
    float big=b.w>1.5?0.5:1.;
    float rf=(14.+62.*(1.-exp(-age*0.8)))*big,fd=1.-smoothstep(4.,13.,age);
    float hc=hash(mod(floor(P.xy/max(foot,1.1)),4096.)+floor(uTime*5.)*3.7);
    if(bay<fd){if(d<rf&&d>rf-3.-rag*9.)c=#fff8ee;else if(d<rf&&hc>0.66+age*0.03-0.3*exp(-d*d/(rf*rf*0.2)))c=hc>0.88?#fff8ee:#c9c6f4;}
    if(age<1.6){float R=(22.+330.*(1.-exp(-age*2.)))*big,w=(3.+6.*age+foot)*(1.-age/1.6);if(abs(d-R)<w&&bay<1.3-age)c=#ffffff;}
  }
  return c;
}

// ---------- the sea bed
float bedH(vec2 p,float foot){
  float h=textureLod(uH,p*IT,max(log2(foot/CELL),0.)).r;
  float k=clamp(1.6-foot/2.5,0.,1.);
  if(k>0.){vec4 d=textureLod(uD,p*(1./64.),0.);h+=((d.r-.5)*4.6+(d.b-.5)*1.4)*k;}
  return h;
}
vec3 bed(vec3 P,float t,vec3 rd){
  float foot=t*uPix,e=max(foot,0.55);
  float h0=bedH(P.xy,foot);
  vec3 n=normalize(vec3(h0-bedH(P.xy+vec2(e,0.),foot),h0-bedH(P.xy+vec2(0.,e),foot),e));
  float dep=-P.z,slope=1.-n.z;
  vec4 d1=dtl(P.xy,1./21.,foot),d2=dtl(P.xy,1./170.,foot);
  float lum=smoothstep(0.5,1.,dot(n,normalize(vec3(uSun.xy*0.5,1.))));
  float ca=0.;
  if(dep<85.&&foot<2.2){                                  // caustics: where two drifting ripple fields agree
    vec2 q=P.xy*0.055;
    float a=textureLod(uD,q+uTime*vec2(0.013,0.009),0.).r,b=textureLod(uD,q*1.31-uTime*vec2(0.011,0.014)+0.3,0.).g;
    ca=(1.-smoothstep(0.,0.03,abs(a-b)))*(1.-dep/85.);
  }
  vec3 A,B,C;float tx=0.;
  if(slope>0.13+(d1.g-.5)*0.1||d2.b>0.64){A=#9096c8;B=#5c61a0;C=#363972;tx=(d1.r-.5)*0.55;}        // rock
  else{
    A=#c2bbe0;B=#8388c4;C=#4d5298;                                                                  // sand
    if(foot<0.8&&sin(dot(P.xy,vec2(0.9,0.5))*1.5+d2.r*16.)>0.72)tx-=0.2;                            // ripple marks
    if(dep<82.&&d2.g>0.54){                                                                         // reef flats: heads of coral
      vec2 cq=P.xy/3.4,ci=mod(floor(cq),1024.);float hc=hash(ci);
      vec2 cf=fract(cq)-.5+(vec2(hash(ci+3.3),hash(ci+7.7))-.5)*0.4;float r=length(cf);
      if(r<0.38&&hc<0.5){
        if(hc<0.14){A=#ff9ab8;B=#dc669c;C=#8c4288;}else if(hc<0.27){A=#ffb878;B=#e67e4e;C=#92506a;}
        else if(hc<0.38){A=#f2e27a;B=#b8b85c;C=#5e7a6e;}else{A=#c0a4dc;B=#8660b0;C=#4e3a80;}
        tx+=0.34-r*1.5-cf.y*0.5;
      }
    }else if(dep<125.&&d2.g<0.4){A=#6cc4b0;B=#3e8896;C=#2a5380;tx=(d1.b-.5)*0.8;}                    // meadows of sea grass
  }
  float at=floor(clamp(exp(-dep/95.),0.,1.)*5.+bay)/5.;
  float v=(lum*0.62+0.26+tx)*(0.5+0.5*at)+ca*0.4+(bay-.5)*0.16;
  vec3 c=v>0.56?A:(v>0.3?B:C);
  return c*mix(vec3(0.36,0.4,0.72),vec3(0.94,0.97,1.06),at);
}

void main(){
  bay=bayer();
  vec2 ndc=gl_FragCoord.xy/uRes*2.-1.;
  vec3 rd=normalize(uF+uR*(ndc.x*uTan.x)+uU*((ndc.y-uShift)*uTan.y));
  vec3 ro=uCam,col;float th=1e9;
  if(uUnder<.5){
    float sw=sunward(rd);
    if(rd.z>=-1e-4)col=sky(rd,sw);
    else{
      const float A=1.32;
      float ta=max((ro.z-A)/-rd.z,0.),tb=(ro.z+A)/-rd.z,t=ro.z/-rd.z;
      if(ta*uPix<3.2){
        float dt=(tb-ta)/14.,tp=ta;t=ta;bool hit=false;
        for(int i=0;i<15;i++){vec3 p=ro+rd*t;if(p.z<waveH(p.xy)){hit=true;break;}tp=t;t+=dt;}
        if(hit){float a=tp,b=t;for(int i=0;i<5;i++){float m=.5*(a+b);vec3 p=ro+rd*m;if(p.z<waveH(p.xy))b=m;else a=m;}t=b;}
      }
      vec3 P=ro+rd*t;
      col=seaTop(P,t,rd);
      float f=smoothstep(1500.,10000.,t);f=floor(f*7.+bay)/7.;col=mix(col,haze(sw),clamp(f,0.,1.));
    }
  }else{
    // --- under water: the bed, or the underside of the surface, through the murk
    float tS=rd.z>1e-4?-ro.z/rd.z:1e9;
    float tM=min(tS,460.),t=0.6,tp=0.;int kind=0;
    if(rd.z<0.||ro.z<uHTop){
      for(int i=0;i<64;i++){
        vec3 p=ro+rd*t;
        float d=p.z-bedH(p.xy,t*uPix);
        if(d<0.){kind=1;break;}
        if(rd.z>0.&&p.z>uHTop)break;
        tp=t;t+=max(d*0.45,t*0.018)+0.2;
        if(t>tM)break;
      }
      if(kind==1){float a=tp,b=t;for(int j=0;j<6;j++){float m=.5*(a+b);vec3 p=ro+rd*m;if(p.z<bedH(p.xy,m*uPix))b=m;else a=m;}t=b;}
    }
    vec3 wc=wcol(rd);
    if(kind==1){th=t;vec3 P=ro+rd*t;col=mix(bed(P,t,rd),wc,uwFog(t));}
    else if(tS<460.){
      // the surface from below: a bright window overhead, the deep mirrored everywhere else
      vec3 P=ro+rd*tS;
      vec2 g=waveG(P.xy);
      vec4 n1=textureLod(uD,P.xy*0.013+uTime*vec2(0.016,0.009),0.),n2=textureLod(uD,P.xy*0.05-uTime*vec2(0.02,0.013),0.);
      float rip=(n1.r-.5)*0.7+(n2.g-.5)*0.5+g.x*4.+g.y*3.;
      float s=rd.z+rip*0.22;
      vec3 c;
      if(s>0.66){
        float sd=dot(normalize(rd.xy+1e-4),normalize(uSun.xy));
        c=s>0.86+rip*0.2?#dfeaff:#a9c8f2;
        if(sd>0.2&&rip>0.02&&s<0.9)c=mix(#ffd9b0,#ffb894,step(0.12,rip));          // last light coming through the edge of the window
      }else c=rip>0.16?#7f9fe4:(rip>0.02?#4658ae:#343f8c);
      col=mix(c,wc,uwFog(tS)*0.9);
    }else col=wc;
    // shafts of light slanting down from the surface
    if(ro.z>-130.){
      float sh=0.;vec2 sd=normalize(uSun.xy);
      for(int k=0;k<5;k++){
        float tt=10.+float(k)*20.+bay*14.;if(tt>min(th,tS))break;
        vec3 p=ro+rd*tt;
        vec2 q=p.xy+sd*p.z*0.85;
        float n=textureLod(uD,q*0.0065+uTime*vec2(0.004,0.002),0.).r*0.62+textureLod(uD,q*0.021-uTime*vec2(0.003,0.005),0.).g*0.38;
        sh+=smoothstep(0.54,0.6,n)*exp(p.z/60.);
      }
      sh*=0.2;
      if(sh>0.1+bay*0.14)col=mix(col,#a9c8f2,sh>0.34?0.4:0.22);
    }
  }
  if(uFlash>0.&&bay<uFlash)col=mix(col,#fff3d0,0.75);
  o=vec4(col,1.);
  float zv=min(th,25000.)*dot(rd,uF);
  gl_FragDepth=th>1e8?0.999999:clamp(0.5*(uDepth.x+uDepth.y/max(zv,1.1))+0.5,0.,0.999999);
}`;

// ---------- hulls and everything else that is built from triangles: flat faces, three tones, detail painted per fragment
var VS_MESH=HEAD+CAMV+`
in vec3 aPos;in vec3 aNor;in float aMat;
uniform vec3 uMP,uMF,uML,uMU;uniform float uTime;
flat out vec3 vN;flat out float vMat;out vec3 vL;out vec3 vW;
void main(){
  vec3 w=uMP+uMF*aPos.x+uML*aPos.y+uMU*aPos.z;
  if(aMat>16.5&&aMat<17.5){float s=aPos.z*aPos.z*0.014;w.xy+=s*vec2(sin(uTime*1.3+uMP.x*0.3+aPos.z*0.25),cos(uTime*1.1+uMP.y*0.3+aPos.z*0.2));}
  vN=uMF*aNor.x+uML*aNor.y+uMU*aNor.z;vMat=aMat;vL=aPos;vW=w;
  gl_Position=camProj(w);
}`;
var FS_MESH=HEAD+COMMON+DGTS+`
flat in vec3 vN;flat in float vMat;in vec3 vL;in vec3 vW;
uniform vec3 uKey;uniform float uNum,uDmg,uLit,uPix,uClar;uniform int uKind;
uniform vec4 uHP,uHP2,uHit[3];
uniform sampler2D uD;
out vec4 o;
bool dg(int d,vec2 uv){if(uv.x<0.||uv.x>=3.||uv.y<0.||uv.y>=5.)return false;int b=14-(int(uv.y)*3+int(uv.x));return ((DG[d]>>b)&1)==1;}
bool num2(vec2 uv){int n=int(uNum+.5);return dg(n/10,uv)||dg(n-(n/10)*10,uv-vec2(4.,0.));}
void main(){
  bay=bayer();
  int m=int(vMat+.5);
  vec3 N=normalize(vN);
  vec3 vd=vW-uCam;float dist=length(vd);vec3 rd=vd/dist;
  float foot=dist*uPix;
  float v=dot(N,uKey)*0.5+0.5+(bay-.5)*0.13;
  vec3 A,B,C;float tx=0.,sm=0.;vec3 ov=vec3(-1.);
  bool side=abs(N.z)<0.7;
  float lw=max(0.17,foot*0.55);                          // the thinnest line that still fills a pixel
  float x=vL.x,z=vL.z;
  if(m==0){
    A=#e6c6b6;B=#948aae;C=#544e82;
    if(uKind==3){A=#cfae9e;B=#857a9c;C=#4b4576;}
    if(z<0.7){A=#c2525c;B=#853856;C=#4f2649;}                // anti-fouling red below the waterline
    else if(z<1.5){A=#4c476c;B=#312d50;C=#201d38;}           // boot topping
    else if(side){
      if(foot<0.6){                                          // plating seams
        float row=floor(z/2.6);
        if(fract(z/2.6)*2.6<lw||fract((x+row*4.3)/11.)*11.<lw)sm=1.;
      }
      if(foot<1.4){                                          // rust weeping down from the scuppers
        float cx=floor(x/3.7),hr=hash(vec2(cx,7.+float(uKind)+uNum));
        float top=uHP2.y-0.2-hash(vec2(cx,3.))*2.;
        if(hr<(uKind==3?0.36:0.17)&&z<top&&z>top-2.-hr*28.&&abs(fract(x/3.7)-.5)*3.7<max(0.3,foot*0.5)){A=#dd8c52;B=#9c5a48;C=#603854;}
      }
      if(foot<3.4&&abs(x)<uHP2.z*0.84){                      // portholes, most of them lit
        float pz=abs(z-uHP.w)<abs(z-uHP2.x)?uHP.w:uHP2.x;
        float id=floor(x/5.5),r=max(0.34,foot*0.5);
        if(pz>0.&&abs(z-pz)<r&&abs(fract(x/5.5)-.5)*5.5<r&&hash(vec2(id,pz))>0.3)
          ov=(uLit>.5&&hash(vec2(id,pz+9.))>0.42)?#ffe49a:#2b2850;
      }
      float c=uHP.z;                                         // the hull number, readable from either side
      vec2 nu=vec2(vL.y>0.?(uHP.x-x)/c:(x-uHP.x)/c+7.,(uHP.y-z)/c+5.);
      if(c>0.&&foot<c*1.3&&num2(nu))ov=#fff6ea;
      if(uKind==0&&z>9.5&&z<16.5&&(abs(x-34.)<15.||abs(x+62.)<15.))        // hangar bays open to the dusk
        ov=(uLit>.5&&z<12.4+(bay-.5)*1.6)?#ffcf86:#3a2f5c;
    }
  }else if(m==1){
    A=#978aa8;B=#665f8c;C=#403c68;
    if(foot<1.2){float hn=hash(floor(vL.xy/1.3));if(hn<0.1)tx-=0.16;else if(hn>0.93)tx+=0.12;}
    if(N.z>0.5){
      vec2 p=vL.xy;
      if(uKind==0){
        vec2 a=vec2(-150.,3.),ab=normalize(vec2(216.,34.));
        float al=dot(p-a,ab),ac=dot(p-a,vec2(-ab.y,ab.x));
        if(al>4.&&al<214.){                                  // the angled landing area
          if(abs(ac)<lw*1.2&&fract(al/9.)<0.6)ov=#ffe9a8;
          if(abs(abs(ac)-13.)<lw*1.2)ov=#f4eee6;
          if(abs(ac)<13.&&al>22.&&al<72.&&fract(al/12.)*12.<lw*0.8)ov=#2a2646;       // arrestor wires
        }
        if(p.x>66.&&p.x<160.&&abs(abs(p.y)-7.)<lw)ov=#2a2646;                        // catapult tracks
        if(p.x>-140.&&p.x<96.&&abs(p.y+17.)<lw&&fract(p.x/6.)<0.5)ov=#e8483a;        // foul line
        if(abs(abs(p.y)-28.8)<lw&&p.x>-148.&&p.x<100.)ov=#f4eee6;
        vec2 e1=abs(p-vec2(34.,-34.5))-vec2(13.,5.),e2=abs(p-vec2(-62.,-34.5))-vec2(13.,5.),e3=abs(p-vec2(-18.,38.))-vec2(12.,5.5);
        float eb=min(min(abs(max(e1.x,e1.y)),abs(max(e2.x,e2.y))),abs(max(e3.x,e3.y)));
        if(eb<lw*0.8)ov=#2a2646;                                                      // elevators
        if(num2(vec2((11.9-p.y)/3.4,(151.-p.x)/3.4)))ov=#f4eee6;                      // the number on the bow
      }else if(uHP2.w!=0.){
        vec2 q=p-vec2(uHP2.w,0.);float r=length(q);                                   // helicopter deck
        if(abs(r-6.2)<lw||(abs(q.y)<lw&&abs(q.x)<9.)||(abs(q.x)<lw&&abs(q.y)<4.5))ov=#f4eee6;
      }
    }
  }else if(m==2){
    A=#f2d8c8;B=#aea2c0;C=#665f92;
    if(side&&foot<2.8){
      float u=vL.x+vL.y,wz=fract(z/3.1)*3.1,id=floor(u/2.4)+floor(z/3.1)*13.,r=max(0.3,foot*0.5);
      if(abs(wz-1.7)<r&&abs(fract(u/2.4)-.5)*2.4<r&&hash(vec2(id,1.))>0.45)ov=(uLit>.5&&hash(vec2(id,5.))>0.4)?#ffe49a:#2b2850;
      if(foot<0.5&&wz<lw)sm=1.;
    }
  }
  else if(m==3){A=#5e5880;B=#3d395e;C=#24213e;}
  else if(m==4){A=#efe6ea;B=#b1acc6;C=#6e6a94;}
  else if(m==5){A=#ffc05c;B=#ff8a34;C=#d5522e;}
  else if(m==6){A=#ffffff;B=#eeeaff;C=#bab6e2;}
  else if(m==7){A=#ff6a5a;B=#e2343e;C=#9c2444;}
  else if(m==8){                                             // the boat: dark tiles, a lighter sonar dome and walkway
    A=#676990;B=#3d3f66;C=#212240;
    if(x>44.)tx+=0.12;
    if(foot<0.45){float an=atan(vL.y,z);if(fract(x/4.)*4.<lw||(fract(an/0.5236)*2.7<lw&&z<4.8))sm=1.;}
    if(N.z>0.9&&abs(vL.y)<1.7&&z>4.9)tx+=0.22;
  }else if(m==9){                                            // bridge windows
    A=#3a3566;B=#2b2850;C=#1c1a38;
    if(side){float u=vL.x+vL.y,id=floor(u/1.9);
      if(abs(fract(u/1.9)-.5)>0.41&&foot<0.9){A=#aea2c0;B=#aea2c0;C=#665f92;}
      else if(uLit>.5&&hash(vec2(id,floor(z)))>0.5)ov=#ffe49a;}
  }
  else if(m==10){A=#7c8ab2;B=#4e5a88;C=#2e335a;}
  else if(m==11){if(bay>0.3)discard;A=#3a3566;B=A;C=A;}
  else if(m==12){A=#ffd75e;B=#e29c3c;C=#8e5c4a;}
  else if(m==13){A=#f0c070;B=#b07c48;C=#6a4440;}
  else if(m==14){A=#ff9ab8;B=#dc669c;C=#8c4288;}
  else if(m==15){A=#ffb878;B=#e67e4e;C=#92506a;}
  else if(m==16){A=#f2e27a;B=#b8b85c;C=#5e7a6e;}
  else if(m==17){A=#72d8a2;B=#369688;C=#225c70;}
  else if(m==18){A=#8e94c6;B=#5a5f9c;C=#34376e;}
  else if(m==19){A=#4a4a80;B=#2b2850;C=#1c1a38;}
  else if(m==20){A=#c0a4dc;B=#8660b0;C=#4e3a80;}
  else{A=#3a3566;B=A;C=A;if(uLit>.5)ov=m==22?#ff5a50:(m==23?#7dffa0:#fff6d6);}
  float vv=v+tx;
  vec3 c=ov.x>=0.?ov:(vv>0.6?A:(vv>0.37?B:C));
  if(sm>0.&&ov.x<0.)c=vv>0.6?B:(vv>0.37?C:C*0.8);            // a seam: one tone down, whatever the light
  if(uDmg>0.&&m<11){                                         // soot around the hits, spreading as she burns
    float sn=hash(floor(vL.xy/2.4)+floor(z/2.4)*5.3),nr=1.;
    for(int i=0;i<3;i++){if(uHit[i].w>.5){vec3 d=vL-uHit[i].xyz;nr=min(nr,dot(d,d)/1100.);}}
    if(sn<(1.-nr)*0.9+max(uDmg-0.85,0.)*0.8)c=vv>0.6?#4a4266:(vv>0.37?#2e2948:#1b182e);
  }
  float al=1.;
  if(uUnder<.5){
    float h=waveH(vW.xy);
    if(vW.z<h){                                              // below the waterline, seen down through the water
      // the water hides more at a low angle: a longer path through it, and more sky mirrored on top
      float kr=smoothstep(0.26,0.9,pow(1.-clamp(-rd.z,0.,1.),2.4))*(uClar>80.?0.45:1.);
      float k=1.-exp(-(h-vW.z)/max(-rd.z,0.05)/uClar)*(1.-kr);
      if(k>0.955)discard;
      c=c*vec3(0.56,0.68,0.98)+vec3(0.02,0.03,0.1);
      c=mix(c,#2a2c74,floor(k*6.+bay)/6.);
      al=0.6;
    }
  }else{
    if(vW.z>0.4)discard;
    float dep=-vW.z;
    float at=floor(clamp(exp(-dep/95.),0.,1.)*5.+bay)/5.;
    c*=mix(vec3(0.4,0.44,0.76),vec3(0.92,0.96,1.06),at);
    if(dep<75.&&N.z>0.25&&foot<1.6){
      vec2 q=vW.xy*0.055;
      float a=textureLod(uD,q+uTime*vec2(0.013,0.009),0.).r,b=textureLod(uD,q*1.31-uTime*vec2(0.011,0.014)+0.3,0.).g;
      if(abs(a-b)<0.016*(1.-dep/75.)+0.004)c=min(c*1.4+0.06,vec3(1.));
    }
    float fg=uwFog(dist);if(fg>0.99)discard;                 // lost in the murk
    c=mix(c,wcol(rd),fg);
  }
  o=vec4(c,al);
}`;
// the outline pass: ink around every silhouette and along big steps in depth inside it
var FS_COMP=HEAD+`
uniform sampler2D uCol,uDep;uniform ivec2 uSize;uniform vec2 uDepth;uniform float uUnder;
out vec4 o;
float lin(float d){return uDepth.y/(d*2.-1.-uDepth.x);}
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);
  vec4 c=texelFetch(uCol,p,0);float d=texelFetch(uDep,p,0).r;
  const ivec2 O[4]=ivec2[4](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1));
  if(c.a>0.3){
    vec3 col=c.rgb;
    if(c.a>0.9){
      float z=lin(d);
      for(int i=0;i<4;i++){
        ivec2 q=clamp(p+O[i],ivec2(0),uSize-1);
        if(texelFetch(uCol,q,0).a>0.9){float zn=lin(texelFetch(uDep,q,0).r);if(z-zn>1.4+z*0.03){col=mix(#15102e,col*0.42,uUnder*0.85);break;}}
      }
    }
    o=vec4(col,1.);gl_FragDepth=d;return;
  }
  float dm=2.;vec3 nc=vec3(0.);
  for(int i=0;i<4;i++){
    ivec2 q=clamp(p+O[i],ivec2(0),uSize-1);vec4 n=texelFetch(uCol,q,0);
    if(n.a>0.9){float dn=texelFetch(uDep,q,0).r;if(dn<dm){dm=dn;nc=n.rgb;}}
  }
  if(dm>1.5)discard;
  o=vec4(mix(#15102e,nc*0.42,uUnder*0.85),1.);gl_FragDepth=dm;
}`;
var VS_PART=HEAD+CAMV+`
in vec3 aP;in vec3 aQ;uniform float uResY,uMaxPS;
flat out float vTy,vAge,vPx,vZ,vDist;
void main(){
  gl_Position=camProj(aP);
  float ps=aQ.x/(max(gl_Position.w,1.)*uTan.y)*uResY*.5;
  vPx=clamp(ps,1.,uMaxPS);gl_PointSize=vPx;vTy=aQ.y;vAge=aQ.z;vZ=aP.z;vDist=gl_Position.w;
}`;
var FS_PART=HEAD+COMMON+`
flat in float vTy,vAge,vPx,vZ,vDist;out vec4 o;
void main(){
  vec2 pc=gl_PointCoord*2.-1.;float r2=dot(pc,pc);
  int ty=int(vTy+.5);
  if(vPx>2.5&&r2>1.&&ty!=7)discard;
  float b=bayer();float a=1.;vec3 c;
  float lt=-(pc.x+pc.y)*0.7;
  if(ty==0){c=lt>0.1?#ffffff:#d6d2f6;a=(1.-vAge)*1.25;}                                                       // spray
  else if(ty==1){float k=vAge+r2*0.28-lt*0.1;c=k<0.2?#fffbe0:(k<0.44?#ffd75e:(k<0.64?#ff9a3c:(k<0.82?#e8552f:#6a3a58)));a=1.-smoothstep(0.72,1.,vAge);}   // fire
  else if(ty==2){c=lt>0.15?#8a7aa0:(lt>-0.4?#5d4f78:#3d3358);a=1.-smoothstep(0.4,1.,vAge);}                   // grey smoke
  else if(ty==3){c=vAge<0.5?#ffe08a:#ff7a3c;a=1.-vAge*0.5;}                                                    // sparks
  else if(ty==4){c=(r2>0.45||vPx<3.)?#dfeaff:#a9c8f2;if(vPx>4.&&r2<0.3&&lt<0.2)discard;a=1.-vAge*vAge;}        // bubbles
  else if(ty==5){c=lt>0.?#4a4266:#1b182e;}                                                                     // wreckage
  else if(ty==6){c=vAge<0.4?#fffbe0:#ffd75e;a=1.-vAge;}                                                        // flash
  else if(ty==7){                                                                                              // fish: a body and a tail
    float f=vAge<0.?-1.:1.;float id=abs(vAge);vec2 q=vec2(pc.x*f,pc.y);
    bool body=q.x>-0.35&&(q.x-0.3)*(q.x-0.3)/0.49+q.y*q.y/0.12<1.;
    bool tail=q.x<=-0.35&&abs(q.y)<(-0.35-q.x)*0.9+0.06&&q.x>-1.;
    if(!(body||tail))discard;
    c=id<1.5?(q.y<-0.05?#ffd9b0:#ff9a5c):(id<2.5?(q.y<-0.05?#dfeaff:#8ea4dc):(q.y<-0.05?#ffe9a8:#f2c14a));
    if(body&&q.x>0.55&&abs(q.y+0.08)<0.09)c=#15102e;
  }
  else if(ty==8){c=#a9c8f2;a=0.75;}                                                                            // drifting specks
  else if(ty==9){c=lt>0.2?#3d3358:#231d3c;a=1.-smoothstep(0.55,1.,vAge);}                                      // oil smoke
  else{float k=vAge+r2*0.4;c=k<0.3?#ffffff:(k<0.6?#dfeaff:#7f9fe4);a=1.-vAge;}                                 // underwater burst
  if(uUnder>.5){
    if(vZ>0.6)discard;
    if(ty!=7&&ty!=8)c=mix(c,#5f78cc,clamp(vDist/260.,0.,0.55));
    a*=exp(-vDist/(ty==7?75.:150.));
  }else if(vZ<-0.4){
    a*=exp(vZ/((ty==4||ty==10||ty==6)?26.:8.));c=mix(#3d479c,c,0.62);
  }
  if(a<b)discard;
  o=vec4(c,1.);
}`;
var VS_LINE=HEAD+CAMV+`
in vec4 aP;out float vA;
void main(){gl_Position=camProj(aP.xyz);vA=aP.w;}`;
var FS_LINE=HEAD+BAYER+`
in float vA;uniform vec3 uCol;out vec4 o;
void main(){if(vA<bayer())discard;o=vec4(uCol,1.);}`;
var VS_WAKE=HEAD+CAMV+`
in vec3 aP;in vec2 aQ;out vec2 vQ;out vec2 vW;out float vD;
void main(){gl_Position=camProj(aP);vQ=aQ;vW=aP.xy;vD=gl_Position.w;}`;
var FS_WAKE=HEAD+BAYER+`
in vec2 vQ;in vec2 vW;in float vD;uniform float uTime,uDense,uUnder,uPix;out vec4 o;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
  float age=vQ.x,s=abs(vQ.y);
  float hc=hash(mod(floor(vW/max(vD*uPix,1.4)),4096.)+floor(uTime*6.)*1.7);
  float keep=uDense>0.5?1.2-age*1.7-(s>0.55?0.25:0.):(s>0.6?1.1:0.45)-age*1.15;
  if(hc>keep||bayer()>1.35-age)discard;
  if(uUnder>.5&&bayer()>exp(-vD/120.))discard;
  o=vec4(s>0.6||uDense>0.5?#ffffff:#dcd8f8,1.);
}`;

function hexify(src){
  return src.replace(/#([0-9a-fA-F]{6})\b/g,function(_,h){
    var v=parseInt(h,16);
    return 'vec3('+((v>>16&255)/255).toFixed(4)+','+((v>>8&255)/255).toFixed(4)+','+((v&255)/255).toFixed(4)+')';
  });
}
function compile(type,src){
  var s=gl.createShader(type);gl.shaderSource(s,hexify(src));gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){
    var log=gl.getShaderInfoLog(s);console.error(log);fail('SHADER ERROR: '+log);
  }
  return s;
}
function program(vs,fs,attribs){
  var p=gl.createProgram();
  gl.attachShader(p,compile(gl.VERTEX_SHADER,vs));gl.attachShader(p,compile(gl.FRAGMENT_SHADER,fs));
  if(attribs)attribs.forEach(function(n,i){gl.bindAttribLocation(p,i,n);});
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))fail('LINK ERROR: '+gl.getProgramInfoLog(p));
  var u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);
  for(var i=0;i<n;i++){var inf=gl.getActiveUniform(p,i);var nm=inf.name.replace(/\[0\]$/,'');u[nm]=gl.getUniformLocation(p,inf.name);}
  return {p:p,u:u};
}
var PW=program(VS_FULL,FS_WORLD),
    PM=program(VS_MESH,FS_MESH,['aPos','aNor','aMat']),
    PC=program(VS_FULL,FS_COMP),
    PT=program(VS_PART,FS_PART,['aP','aQ']),
    PL=program(VS_LINE,FS_LINE,['aP']),
    PK=program(VS_WAKE,FS_WAKE,['aP','aQ']);
