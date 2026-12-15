
// ============================================================ the sea bed: a tiling height field, 20 to 250 m down
var GX=new Float32Array(256),GY=new Float32Array(256);
for(var gi=0;gi<256;gi++){var ga=gi/256*TAU;GX[gi]=Math.cos(ga);GY[gi]=Math.sin(ga);}
function ih(x,y,s){var h=(Math.imul(x,0x27d4eb2d)+Math.imul(y,0x165667b1)+Math.imul(s,0x9e3779b1))|0;
  h^=h>>>15;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);h^=h>>>16;return h>>>0;}
// periodic gradient noise: wraps every `per` lattice cells, so every octave tiles
function pn(x,y,per,s){
  var x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0;
  var xa=x0%per;if(xa<0)xa+=per;var ya=y0%per;if(ya<0)ya+=per;
  var xb=(xa+1)%per,yb=(ya+1)%per;
  var u=fx*fx*fx*(fx*(fx*6-15)+10),v=fy*fy*fy*(fy*(fy*6-15)+10);
  var a=ih(xa,ya,s)&255,b=ih(xb,ya,s)&255,c=ih(xa,yb,s)&255,d=ih(xb,yb,s)&255;
  var n00=GX[a]*fx+GY[a]*fy,n10=GX[b]*(fx-1)+GY[b]*fy,n01=GX[c]*fx+GY[c]*(fy-1),n11=GX[d]*(fx-1)+GY[d]*(fy-1);
  var m0=n00+(n10-n00)*u,m1=n01+(n11-n01)*u;
  return (m0+(m1-m0)*v)*1.414;
}
function fbm(u,v,f,oct,s,g){var a=1,sum=0,nr=0;for(var o=0;o<oct;o++){sum+=a*pn(u*f,v*f,f,s+o*19);nr+=a;a*=g;f*=2;}return sum/nr;}
function ridge(u,v,f,oct,s){var a=1,sum=0,nr=0,w=1;for(var o=0;o<oct;o++){var n=1-Math.abs(pn(u*f,v*f,f,s+o*23));n*=n;sum+=a*n*w;nr+=a;w=Math.min(1,n*1.5+0.15);a*=0.5;f*=2;}return sum/nr;}
// broad basins with banks and reefs rising out of them, cut by a few ridges
function heightAt(u,v){
  var wx=fbm(u,v,3,3,11,0.5)*0.06,wy=fbm(u,v,3,3,47,0.5)*0.06;
  var uu=u+wx,vv=v+wy;
  var c=fbm(uu,vv,4,5,101,0.5);
  var r=ridge(uu,vv,7,4,307);
  var hl=fbm(uu,vv,30,4,211,0.55);
  var d=146-c*330-(r-0.3)*62*sstep(-0.25,0.1,c)+hl*10;
  var t=clamp((d-20)/230,0,1);
  t=lerp(t,t*t*(3-2*t),0.55);
  return -(20+230*t);
}
var H=new Float32Array(N*N),hTop=-250,chartB=new Uint8Array(N*N);
var texH=null,texD=null,detail=null;
// the bed as the shader draws it close up: the height field plus the same two noise channels of relief
function groundD(x,y){
  var h=groundH(x,y);if(!detail)return h;
  var fx=x/64*256-0.5,fy=y/64*256-0.5,x0=Math.floor(fx),y0=Math.floor(fy),ax=fx-x0,ay=fy-y0,a=(x0&255)+(y0&255)*256,b=((x0+1)&255)+(y0&255)*256,c=(x0&255)+((y0+1)&255)*256,d=((x0+1)&255)+((y0+1)&255)*256;
  function ch(o){var p=detail[a*4+o],q=detail[b*4+o],r=detail[c*4+o],s=detail[d*4+o];return (p+(q-p)*ax+((r+(s-r)*ax)-(p+(q-p)*ax))*ay)/255-0.5;}
  return h+ch(0)*4.6+ch(2)*1.4;
}
function groundH(x,y){
  var fx=x/CELL-0.5,fy=y/CELL-0.5,x0=Math.floor(fx),y0=Math.floor(fy),ax=fx-x0,ay=fy-y0,M=N-1;
  var xi=x0&M,yi=y0&M,x2=(xi+1)&M,y2=(yi+1)&M;
  var a=H[yi*N+xi],b=H[yi*N+x2],c=H[y2*N+xi],d=H[y2*N+x2];
  return a+(b-a)*ax+((c+(d-c)*ax)-(a+(b-a)*ax))*ay;
}
function setProgress(f,label){$('barFill').style.width=Math.round(f*100)+'%';if(label)$('stat').textContent=label;}
function generate(done){
  var j=0;
  function chunk(){
    var t0=performance.now();
    while(j<N&&performance.now()-t0<24){
      var v=(j+0.5)/N;
      for(var i=0;i<N;i++){var h=heightAt((i+0.5)/N,v);H[j*N+i]=h;if(h>hTop)hTop=h;}
      j++;
    }
    setProgress(j/N*0.9);
    if(j<N)setTimeout(chunk,0);else finish();
  }
  function finish(){
    // chart bands: 0 shoal, 1 above the layer, 2..4 deeper; bit 3 marks a contour, bit 4 the 95 m line
    var M=N-1,i,k;
    function band(h){var d=-h;return d<50?0:d<LAYER?1:d<150?2:d<200?3:4;}
    for(k=0;k<N*N;k++)chartB[k]=band(H[k]);
    for(var y=0;y<N;y++)for(var x=0;x<N;x++){
      k=y*N+x;var b=chartB[k]&7,r=chartB[y*N+((x+1)&M)]&7,u=chartB[((y+1)&M)*N+x]&7;
      if(b!==r||b!==u){chartB[k]|=8;if(Math.min(b,r,u)<=1&&Math.max(b,r,u)>=2)chartB[k]|=16;}
    }
    gl.activeTexture(gl.TEXTURE0);
    texH=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texH);
    var lv=H,ln=N,L=0;                                    // mip levels averaged here: R16F cannot always be mip-mapped by the GPU
    for(;;){
      gl.texImage2D(gl.TEXTURE_2D,L,gl.R16F,ln,ln,0,gl.RED,gl.FLOAT,lv);
      if(ln===1)break;
      var hn=ln>>1,nx=new Float32Array(hn*hn);
      for(var yy=0;yy<hn;yy++)for(var xx=0;xx<hn;xx++)nx[yy*hn+xx]=(lv[yy*2*ln+xx*2]+lv[yy*2*ln+xx*2+1]+lv[(yy*2+1)*ln+xx*2]+lv[(yy*2+1)*ln+xx*2+1])*0.25;
      lv=nx;ln=hn;L++;
    }
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
    // detail noise: three tiling fields and a hash
    var D=256,dd=new Uint8Array(D*D*4);k=0;
    function q(x){x=0.5+x*1.5;return (x<0?0:x>1?1:x)*255;}
    for(var jj=0;jj<D;jj++)for(i=0;i<D;i++){
      var u2=(i+0.5)/D,v2=(jj+0.5)/D;
      dd[k++]=q(fbm(u2,v2,4,5,701,0.55));dd[k++]=q(fbm(u2,v2,4,5,733,0.55));dd[k++]=q(fbm(u2,v2,8,4,761,0.5));dd[k++]=ih(i,jj,797)&255;
    }
    detail=dd;
    gl.activeTexture(gl.TEXTURE2);
    texD=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texD);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,D,D,0,gl.RGBA,gl.UNSIGNED_BYTE,dd);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
    setProgress(1);done();
  }
  setTimeout(chunk,30);
}
