
// ============================================================ pixel plotting for the HUD (Canvas 2D, one buffer, no anti-aliasing)
function C(h,a){return (((a==null?255:a)<<24)|((h&255)<<16)|(h&0xff00)|(h>>16&255))>>>0;}
var S=null,CX0=0,CY0=0,CX1=0,CY1=0;
function tgt(s){S=s;CX0=0;CY0=0;CX1=s.w;CY1=s.h;}
function px(x,y,c){x=Math.floor(x);y=Math.floor(y);if(x>=CX0&&x<CX1&&y>=CY0&&y<CY1)S.b[y*S.w+x]=c;}
function hl(x,y,w,c){for(var i=0;i<w;i++)px(x+i,y,c);}
function vl(x,y,h,c){for(var i=0;i<h;i++)px(x,y+i,c);}
function box(x,y,w,h,c){x=Math.floor(x);y=Math.floor(y);var x1=Math.min(CX1,x+w),y1=Math.min(CY1,y+h);x=Math.max(CX0,x);y=Math.max(CY0,y);
  for(var j=y;j<y1;j++)S.b.fill(c,j*S.w+x,j*S.w+Math.max(x,x1));}
// a translucent ink panel; over pixels that are already opaque (the chart, the periscope mask) it darkens them instead
function panel(x,y,w,h){x=Math.floor(x);y=Math.floor(y);var x1=Math.min(CX1,x+w),y1=Math.min(CY1,y+h);x=Math.max(CX0,x);y=Math.max(CY0,y);
  for(var j=y;j<y1;j++)for(var i=j*S.w+x,e=j*S.w+x1;i<e;i++){var v=S.b[i];
    S.b[i]=(v>>>24)===255?((255<<24)|(((v>>16&255)*0.33+31)<<16)|(((v>>8&255)*0.33+11)<<8)|((v&255)*0.33+14))>>>0:PNL;}}
function rect(x,y,w,h,c){hl(x,y,w,c);hl(x,y+h-1,w,c);vl(x,y,h,c);vl(x+w-1,y,h,c);}
function ln(x0,y0,x1,y1,c,on,off){
  x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);
  var dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1,e=dx+dy,n=0,per=on?on+off:0;
  if(dx-dy>4000)return;
  for(;;){
    if(!per||n%per<on)px(x0,y0,c);n++;
    if(x0===x1&&y0===y1)break;
    var e2=2*e;if(e2>=dy){e+=dy;x0+=sx;}if(e2<=dx){e+=dx;y0+=sy;}
  }
}
function disc(cx,cy,r,c){var rr=r*r+r*0.8;for(var y=-r;y<=r;y++)for(var x=-r;x<=r;x++)if(x*x+y*y<=rr)px(cx+x,cy+y,c);}
function circ(cx,cy,r,c,skip){if(r<1||r>3000)return;var n=Math.max(12,Math.ceil(r*6.4));for(var i=0;i<n;i++){if(skip&&i%skip)continue;var a=i/n*TAU;px(cx+Math.cos(a)*r+0.5,cy+Math.sin(a)*r+0.5,c);}}
var INK=C(0x15102e),PNL=C(0x15102e,172),K3=C(0x33306a),CRM=C(0xfff1d6),DIM=C(0xa29ac6),DIM2=C(0x6a639a),GOLD=C(0xffc983),RED=C(0xff5a50),REDD=C(0x8a2a46),
    GRN=C(0x7dffa0),GRND=C(0x2f7f72),AMB=C(0xffb347),CYN=C(0xa9c8f2),BLU=C(0x5f78cc),ORG=C(0xff8a34),WHT=C(0xffffff),GRID=C(0x4a4f96),SCF=C(0x1b1740);
function glyphs(s,x,y,c,k){
  for(var i=0;i<s.length;i++){var g=FONT[s[i]];if(g)for(var q=0;q<15;q++)if(g.charCodeAt(q)===49){if(k===1)px(x+i*4+q%3,y+(q/3|0),c);else box(x+(i*4+q%3)*k,y+(q/3|0)*k,k,k,c);}}
}
function tw(s,k){return (s.length*4-1)*(k||1);}
// text with a one-pixel ink shadow; al: 0 left, 1 centred, 2 right
function txt(s,x,y,c,al,k){k=k||1;x=Math.round(al===1?x-tw(s,k)/2:(al===2?x-tw(s,k):x));glyphs(s,x+k,y+k,INK,k);glyphs(s,x,y,c,k);}
function pad(n,w){var s=String(Math.max(0,Math.round(n)));while(s.length<w)s='0'+s;return s;}
function bar(x,y,w,h,f,c,cb){box(x,y,w,h,cb||K3);box(x,y,Math.round(w*clamp(f,0,1)),h,c);}

// ============================================================ the chart
var chartLv=[5,8,12,18,27,40],chartI=-1,chartM=null;
var CB=[C(0x4658ac),C(0x364492),C(0x2b347a),C(0x222764),C(0x1a1c4e)],CC=[C(0x6072c2),C(0x4e5cac),C(0x3f4a94),C(0x333b7e),C(0x282c66)],CLAY=C(0xd9a45e);
function chartInit(){
  chartM=[chartB];var src=chartB,n=N;
  for(var l=0;l<2;l++){var h=n>>1,d=new Uint8Array(h*h);
    for(var y=0;y<h;y++)for(var x=0;x<h;x++){var a=src[y*2*n+x*2],b=src[y*2*n+x*2+1],c=src[(y*2+1)*n+x*2],e=src[(y*2+1)*n+x*2+1];
      d[y*h+x]=Math.min(a&7,b&7,c&7,e&7)|((a|b|c|e)&24);}
    chartM.push(d);src=d;n=h;}
}
function chartScale(){
  if(chartI<0){var want=4700/(Math.min(OW,OH)/2);chartI=0;for(var i=1;i<chartLv.length;i++)if(Math.abs(chartLv[i]-want)<Math.abs(chartLv[chartI]-want))chartI=i;}
  return chartLv[chartI];
}
function chartPt(x,y){var s=chartScale();return [(OW>>1)+(x-boat.x)/s,(OH>>1)-(y-boat.y)/s];}
function shipIcon(p,psi,len,c){
  var hx=Math.sin(psi),hy=-Math.cos(psi),h=Math.max(2.5,len/2);
  ln(p[0]-hx*h,p[1]-hy*h,p[0]+hx*h,p[1]+hy*h,c);
  if(h>3){ln(p[0]-hx*h+hy,p[1]-hy*h-hx,p[0]+hx*(h-2)+hy,p[1]+hy*(h-2)-hx,c);ln(p[0]-hx*h-hy,p[1]-hy*h+hx,p[0]+hx*(h-2)-hy,p[1]+hy*(h-2)+hx,c);}
}
function drawChart(){
  var W=OW,H=OH,s=chartScale(),b=boat,cx=W>>1,cy=H>>1,buf=ov.b,lv=s>=36?2:(s>=18?1:0),mp=chartM[lv],n=N>>lv,M=n-1,cell=CELL*(1<<lv),i,p,q;
  var x0=b.x-cx*s,y0=b.y+cy*s;
  for(var py=0;py<H;py++){
    var wy=y0-py*s,iy=(Math.floor(wy/cell)&M)*n,gy=Math.floor(wy/1000)!==Math.floor((wy+s)/1000),row=py*W;
    for(var qx=0;qx<W;qx++){
      var wx=x0+qx*s,v=mp[iy+(Math.floor(wx/cell)&M)],c;
      if(v&16)c=((qx+py)&1)?CLAY:CC[v&7];else if(v&8)c=CC[v&7];else c=CB[v&7];
      if((gy||Math.floor(wx/1000)!==Math.floor((wx-s)/1000))&&((qx+py)&1))c=GRID;
      buf[row+qx]=c;
    }
  }
  // range rings every kilometre
  for(i=1;i<=6;i++){var r=i*1000/s;if(r>Math.max(W,H))break;circ(cx,cy,r,i%2?DIM2:DIM,2);if(r<cy-8)txt(i+'KM',cx+2,cy-r-7,DIM);}
  // sonar: their pings are red rings, ours is pale
  for(i=0;i<pings.length;i++){p=pings[i];q=chartPt(p.x,p.y);circ(q[0],q[1],(simT-p.t)/3.2*p.r/s,p.own?CYN:RED,p.own?1:2);}
  // where they think the boat is
  groups.forEach(function(g){var d=g.datum;if(!d)return;var o=chartPt(d.x,d.y),bl=(clock*3|0)&1;
    ln(o[0]-4,o[1]-4,o[0]+4,o[1]+4,RED);ln(o[0]-4,o[1]+4,o[0]+4,o[1]-4,RED);if(bl)circ(o[0],o[1],7,RED,2);txt('DATUM',o[0],o[1]+8,RED,1);});
  for(i=0;i<blasts.length;i++){var bl2=blasts[i];if(bl2.k===2&&simT>bl2.t&&simT-bl2.t<3){q=chartPt(bl2.x,bl2.y);circ(q[0],q[1],2+(simT-bl2.t)*3,WHT,2);}}
  for(i=0;i<decoys.length;i++){q=chartPt(decoys[i].x,decoys[i].y);rect(q[0]-2,q[1]-2,5,5,CYN);txt('DECOY',q[0],q[1]+5,CYN,1);}
  for(i=0;i<charges.length;i++)if(charges[i].live){q=chartPt(charges[i].x,charges[i].y);box(q[0]-1,q[1]-1,2,2,RED);}
  // contacts
  for(i=0;i<ships.length;i++){
    var sh=ships[i];q=chartPt(sh.x,sh.y);
    if(q[0]<-20||q[0]>W+20||q[1]<-20||q[1]>H+20)continue;
    if(!sh.alive){var cw=sh.wreck?DIM2:(((clock*4|0)&1)?RED:ORG);ln(q[0]-3,q[1]-3,q[0]+3,q[1]+3,cw);ln(q[0]-3,q[1]+3,q[0]+3,q[1]-3,cw);continue;}
    var col=sh.type==='CV'?GOLD:(sh.type==='AO'?AMB:(sh.role===1?RED:CRM));
    ln(q[0],q[1],q[0]+Math.sin(sh.psi)*sh.spd*60/s,q[1]-Math.cos(sh.psi)*sh.spd*60/s,DIM,1,2);
    shipIcon(q,sh.psi,sh.T.L/s*1.4,col);
    txt(sh.T.ab+' '+sh.num,q[0]+5,q[1]+3,col);
    if(sh===b.lock){var lc=sh.sol>=1?GRN:RED,e=8;
      hl(q[0]-e,q[1]-e,4,lc);vl(q[0]-e,q[1]-e,4,lc);hl(q[0]+e-3,q[1]-e,4,lc);vl(q[0]+e,q[1]-e,4,lc);hl(q[0]-e,q[1]+e,4,lc);vl(q[0]-e,q[1]+e-3,4,lc);hl(q[0]+e-3,q[1]+e,4,lc);vl(q[0]+e,q[1]+e-3,4,lc);
      ln(cx,cy,q[0],q[1],lc,1,3);}
  }
  for(i=0;i<helos.length;i++){var h=helos[i];q=chartPt(h.x,h.y);if(h.state>=2&&h.state<=4)circ(q[0],q[1],5,AMB,2);
    ln(q[0]-3,q[1]-3,q[0]+3,q[1]+3,AMB);ln(q[0]-3,q[1]+3,q[0]+3,q[1]-3,AMB);txt('HELO',q[0]+5,q[1]-6,AMB);}
  for(i=0;i<torps.length;i++){var t=torps[i];if(!t.alive)continue;q=chartPt(t.x,t.y);
    ln(q[0],q[1],q[0]-Math.sin(t.psi)*8,q[1]+Math.cos(t.psi)*8,WHT);box(q[0]-1,q[1]-1,3,3,ORG);}
  // own ship
  var hx=Math.sin(b.psi),hy=-Math.cos(b.psi);
  ln(cx+hx*8,cy+hy*8,cx+hx*26,cy+hy*26,CRM,1,2);shipIcon([cx,cy],b.psi,10,WHT);
  // key, scale bar, and what lies under the cursor
  var trH2=Math.ceil(40/oScale),kx=W-34,ky=(W<330?trH2+30:trH2+2)+50,lab=['0-50','-95','-150','-200','200+'];
  panel(kx-3,ky-9,36,46);txt('DEPTH M',kx-1,ky-7,DIM);
  for(i=0;i<5;i++){box(kx,ky+i*7,5,5,CB[i]);rect(kx-1,ky+i*7-1,7,7,CC[i]);txt(lab[i],kx+9,ky+i*7,i===1?CLAY:DIM);}
  var bw=1000/s,sby=H-hudB()-(W<330?44:9);box(W-10-bw,sby,bw,2,CRM);vl(W-10-bw,sby-2,5,CRM);vl(W-11,sby-2,5,CRM);txt('1 KM',W-10-bw/2,sby-9,CRM,1);
  if(!inp.touch){var mx=inp.cx/oScale,my=inp.cy/oScale,wx2=b.x+(mx-cx)*s,wy2=b.y-(my-cy)*s,rg=Math.hypot(wx2-b.x,wy2-b.y);
    if(rg>60&&my>24&&my<H-hudB()-30)txt('BRG '+pad(deg360(brgTo(b.x,b.y,wx2,wy2)),3)+'  RNG '+Math.round(rg/10)*10+'  BED '+Math.round(-groundH(wx2,wy2))+'M',clamp(mx,60,W-60),my+8,CRM,1);}
}

// ============================================================ the head-up display
function hudB(){return Math.ceil((inp.touch?(OW<OH?128:8):30)/oScale);}                    // room left for the hint bar or the touch buttons
function hudS(){return Math.ceil((inp.touch?128:30)/oScale);}
function brackets(x,y,h,v,c){var a=Math.max(3,Math.min(h,v)>>1);
  hl(x-h,y-v,a,c);vl(x-h,y-v,a,c);hl(x+h-a+1,y-v,a,c);vl(x+h,y-v,a,c);hl(x-h,y+v,a,c);vl(x-h,y+v-a+1,a,c);hl(x+h-a+1,y+v,a,c);vl(x+h,y+v-a+1,a,c);}
function drawMarks(){
  var b=boat,i,p;
  for(i=0;i<ships.length;i++){
    var s=ships[i];if(!s.alive)continue;
    var d=Math.hypot(s.x-b.x,s.y-b.y);if(d>9000)continue;
    p=project([s.x,s.y,s.T.top*0.4]);if(!p||p.x<-30||p.x>OW+30||p.y<-30||p.y>OH+30)continue;
    var lim=view===2&&!tcam.act?Math.min(OW,OH)*0.3:OW*0.4,hw=clamp(s.T.L*0.55/(p.z*cam.tanX)*OW*0.5,5,lim),hv=clamp(s.T.top*1.6/(p.z*cam.tan)*OH*0.5,4,Math.min(OH*0.3,lim));
    if(s===b.lock){
      var c=s.sol>=1?GRN:RED;
      if(!tcam.act)brackets(Math.round(p.x),Math.round(p.y),Math.round(hw),Math.round(hv),c);
      txt(s.T.name+' '+s.num,p.x,p.y-hv-14,c,1);txt(Math.round(d/10)*10+' M',p.x,p.y-hv-7,CRM,1);
    }else if(!tcam.act){
      px(p.x,p.y-hv-2,DIM);hl(p.x-1,p.y-hv-3,3,DIM);hl(p.x-2,p.y-hv-4,5,DIM);
      if(hw>7||view===2)txt(s.T.ab+' '+s.num,p.x,p.y-hv-11,s.role===1?RED:DIM,1);
    }
  }
}
function drawScope(){
  var W=OW,H=OH,cx=W>>1,cy=H>>1,R=Math.floor(Math.min(W,H)*0.47),b=boat,y,x,i;
  for(y=0;y<H;y++){var dy=y-cy,hw=Math.abs(dy)<R?Math.floor(Math.sqrt(R*R-dy*dy)):-1,row=y*W;
    if(hw<0)S.b.fill(INK,row,row+W);else{S.b.fill(INK,row,row+Math.max(0,cx-hw));S.b.fill(INK,row+Math.min(W,cx+hw),row+W);}}
  circ(cx,cy,R,K3);circ(cx,cy,R-1,INK);
  hl(cx-R+4,cy,R-10,INK);hl(cx+7,cy,R-10,INK);vl(cx,cy-R+4,R-10,INK);vl(cx,cy+7,R-10,INK);
  for(i=-8;i<=8;i++){if(!i)continue;var l=i%4?2:4;vl(cx+i*Math.round(R/10),cy-l,l*2+1,INK);hl(cx-l,cy+i*Math.round(R/10),l*2+1,INK);}
  var under=cam.under;
  txt('BRG '+pad(deg360(scope.brg),3),cx-22,cy+R-26,CRM,1);
  txt('REL '+pad(deg360(scope.brg-b.psi),3),cx+22,cy+R-26,DIM,1);
  if(under&&((clock*3|0)&1))txt(b.mast<0.95&&-b.z<PD+3?'RAISING SCOPE':'SCOPE UNDER  COME UP TO '+PD+'M',cx,cy+18,AMB,1);
}
function drawSonar(cx,cy,r){
  var b=boat,i,R=4000,k=r/R,cs=Math.cos(b.psi),sn=Math.sin(b.psi);
  function rel(x,y){var dx=x-b.x,dy=y-b.y;return [cx+(dx*cs-dy*sn)*k,cy-(dx*sn+dy*cs)*k];}
  var d=-b.z>LAYER,p,q,pr;
  disc(cx,cy,r+1,SCF);circ(cx,cy,r+1,d?GRN:DIM2);circ(cx,cy,r/2,K3,2);vl(cx,cy-r,r*2+1,K3);hl(cx-r,cy,r*2+1,K3);
  for(i=0;i<pings.length;i++){p=pings[i];q=rel(p.x,p.y);pr=(simT-p.t)/3.2*p.r*k;
    var n=Math.max(12,Math.ceil(pr*6));for(var a=0;a<n;a+=2){var ax=q[0]+Math.cos(a/n*TAU)*pr,ay=q[1]+Math.sin(a/n*TAU)*pr;if(sq(ax-cx)+sq(ay-cy)<r*r)px(ax,ay,p.own?CYN:RED);}}
  function dot2(x,y,c,big){var o=rel(x,y),dd=Math.hypot(o[0]-cx,o[1]-cy);if(dd>r-1){o[0]=cx+(o[0]-cx)/dd*(r-1);o[1]=cy+(o[1]-cy)/dd*(r-1);}
    if(big)box(o[0]-1,o[1]-1,3,3,c);else box(o[0],o[1],2,2,c);return o;}
  groups.forEach(function(g){if(g.datum){var o=dot2(g.datum.x,g.datum.y,RED,false);if((clock*3|0)&1)circ(o[0],o[1],3,RED);}});
  for(i=0;i<ships.length;i++){var s=ships[i];if(!s.alive)continue;var o2=dot2(s.x,s.y,s===b.lock?(s.sol>=1?GRN:RED):(s.type==='CV'?GOLD:(s.role===1?RED:CRM)),s.type==='CV'||s.type==='AO');
    if(s===b.lock)circ(o2[0],o2[1],3,s.sol>=1?GRN:RED);}
  for(i=0;i<helos.length;i++)dot2(helos[i].x,helos[i].y,AMB,false);
  for(i=0;i<torps.length;i++)if(torps[i].alive)dot2(torps[i].x,torps[i].y,ORG,false);
  px(cx,cy,WHT);px(cx,cy-1,WHT);px(cx,cy-2,WHT);px(cx-1,cy,WHT);px(cx+1,cy,WHT);
}
function drawPanels(){
  var W=OW,H=OH,b=boat,i,compact=W<330,bB=hudB(),bS=hudS(),trH=Math.ceil(40/oScale),blink=(clock*3|0)&1,x,y;
  var chart=view===0&&!tcam.act,cx=W>>1;
  // rows from the top: score beside the menu buttons, the heading tape, then status on the right and messages
  var ty=compact?trH+4:4,sy=compact?ty+26:trH+2,my=compact?sy+40:ty+24;
  // rows from the bottom: weapons, and on a narrow screen the telegraph and the sonar scope stacked above them
  var wy=H-bB-2,ey=compact?wy-30:H-bS-2,gy0=compact?ty+26:22,ladder=ey-gy0>150;
  // ---- score
  panel(2,2,60,16);txt('TONS '+pad(G.score,6),4,4,GOLD);txt('GROUP '+(G.group+1)+'  SUNK '+G.sunk,4,11,DIM);
  // ---- heading tape
  var hw=compact?Math.floor(W/2)-8:Math.min(96,Math.floor(W/2)-112),ppd=hw/45,hd=deg360(b.psi);
  if(hw>24){
    panel(cx-hw-2,ty-2,hw*2+5,15);
    for(var dg=Math.ceil((hd-45)/5)*5;dg<=hd+45;dg+=5){var X=Math.round(cx+(dg-hd)*ppd),m=((dg%360)+360)%360;
      vl(X,ty,m%10?2:3,m%30?DIM2:CRM);
      if(m%30===0){var lb=m===0?'N':(m===90?'E':(m===180?'S':(m===270?'W':pad(m,3))));if(X-tw(lb)/2>cx-hw&&X+tw(lb)/2<cx+hw)txt(lb,X,ty+5,m%90?DIM:GOLD,1);}}
    var mark=function(a,c){var dd=wrapPi(a-b.psi)/DEG;if(Math.abs(dd)>44)dd=dd>0?44:-44;var X2=Math.round(cx+dd*ppd);px(X2,ty-1,c);hl(X2-1,ty-2,3,c);};
    if(!chart&&!tcam.act)mark(view===2?scope.brg:chase.sy,CYN);
    if(b.lock)mark(brgTo(b.x,b.y,b.lock.x,b.lock.y),b.lock.sol>=1?GRN:RED);
    vl(cx,ty-1,5,WHT);
  }
  txt((tcam.act?'TORPEDO CAM':VIEWN[view]+(view===2?' X'+scope.zoom:''))+'  HDG '+pad(hd,3),compact?4:cx,ty+15,DIM,compact?0:1);
  // ---- status, on the right
  x=W-4;y=sy;
  panel(x-64,y-2,66,37);
  txt('HULL',x-62,y,DIM);bar(x-42,y,28,5,b.hull/100,b.hull>50?GRN:(b.hull>25?AMB:RED));txt(pad(b.hull,3),x,y,CRM,2);
  y+=8;txt('NOISE',x-62,y,DIM);bar(x-42,y,28,5,b.noise/100,b.noise<25?GRN:(b.noise<55?AMB:RED));txt(pad(b.noise,3),x,y,CRM,2);
  y+=8;var deep=-b.z>LAYER;txt('LAYER',x-62,y,DIM);txt(deep?'BELOW':'ABOVE',x,y,deep?GRN:AMB,2);
  y+=8;var thr=b.threat;if(thr<2||blink)txt(['UNDETECTED','SUSPECTED','HUNTED'][thr],x,y,[GRN,AMB,RED][thr],2);
  if(simT-b.pingedT<1.2&&blink)txt('SONAR CONTACT ON US',x,y+10,RED,2);
  // ---- messages, then the torpedo camera's own line
  y=my;
  for(i=G.msgs.length-1;i>=0;i--){var mm=G.msgs[i],age=clock-mm.t0;if(age>mm.d){G.msgs.splice(i,1);continue;}
    if(age>mm.d-0.5&&((clock*10|0)&1))continue;
    var mc=[CRM,AMB,RED,GRN][mm.k],wd=tw(mm.t);
    if(wd>W-8){var cut=mm.t.lastIndexOf(' ',Math.floor((W-8)/4));var a1=mm.t.slice(0,cut),a2=mm.t.slice(cut+1);
      panel(cx-tw(a1)/2-3,y-2,tw(a1)+7,9);txt(a1,cx,y,mc,1);y+=9;panel(cx-tw(a2)/2-3,y-2,tw(a2)+7,9);txt(a2,cx,y,mc,1);}
    else{panel(cx-wd/2-3,y-2,wd+7,9);txt(mm.t,cx,y,mc,1);}
    y+=10;}
  if(tcam.act&&tcam.torp){var tt=tcam.torp,tg=tt.tgt&&tt.tgt.alive?tt.tgt:null;
    var st=tt.alive?'RUN '+Math.round(simT-tt.t0)+'S'+(tg?'  RANGE '+Math.round(Math.hypot(tg.x-tt.x,tg.y-tt.y)/10)*10+'M':'  NO TARGET'):(tt.hit?'IMPACT':'LOST');
    txt(st,cx,wy-(compact?86:40),CRM,1);if(!inp.touch)txt('SPACE: BACK TO THE BOAT',cx,wy-(compact?79:33)-(compact?0:0)+0,DIM,1);}
  // ---- depth gauge, left
  var gy1=ey-(ladder?67:30),gh=gy1-gy0,dep=-b.z,bed=-groundH(b.x,b.y),sc=gh/250;
  if(gh>40){
    panel(2,gy0-2,34,gh+5);
    box(4,gy0,7,Math.round(LAYER*sc),BLU);box(4,gy0+Math.round(LAYER*sc),7,gh-Math.round(LAYER*sc),C(0x343f8c));
    for(i=0;i<=250;i+=50){hl(11,gy0+Math.round(i*sc),2,DIM);}
    hl(4,gy0+Math.round(LAYER*sc),7,GOLD);txt('LYR',14,gy0+Math.round(LAYER*sc)-2,GOLD);
    var by=gy0+Math.round(Math.min(bed,250)*sc);box(4,by,7,gy0+gh-by,K3);hl(4,by,7,DIM);
    var oy=gy0+Math.round(b.ordD*sc);px(2,oy,AMB);px(3,oy,AMB);px(2,oy-1,AMB);px(2,oy+1,AMB);
    var dy=gy0+Math.round(Math.min(dep,250)*sc);hl(3,dy,9,WHT);hl(5,dy-1,5,CRM);
    var ly=clamp(dy-2,gy0+1,gy0+gh-6);if(Math.abs(ly-(gy0+Math.round(LAYER*sc)-2))<7)ly+=dy>gy0+Math.round(LAYER*sc)?8:-8;
    txt(pad(dep,3),14,ly,CRM);
    panel(2,gy1+3,46,16);txt('ORD '+pad(b.ordD,3),4,gy1+5,AMB);txt('BED '+pad(bed,3),4,gy1+12,b.under<25?RED:DIM);
  }else{panel(2,gy0-2,50,16);txt('DEP '+pad(dep,3)+'/'+pad(b.ordD,3),4,gy0,CRM);txt('BED '+pad(bed,3),4,gy0+7,b.under<25?RED:DIM);}
  // ---- telegraph and helm
  if(ladder){
    panel(2,ey-44,46,44);
    for(i=0;i<7;i++){var k=6-i,yy=ey-42+i*6;if(k===b.eng){box(3,yy-1,23,7,GOLD);glyphs(ENGN[k],5,yy,INK,1);}else txt(ENGN[k],5,yy,DIM2);}
    txt(pad(Math.abs(b.spd),2),30,ey-42,CRM,0,2);txt('KN',31,ey-30,DIM);
    hl(29,ey-20,17,DIM2);vl(37,ey-22,5,DIM2);box(36+Math.round(b.rud*8),ey-22,3,5,CYN);txt('HELM',30,ey-14,DIM);
  }else{panel(2,ey-9,62,9);txt(ENGN[b.eng]+' '+pad(Math.abs(b.spd),2)+'KN',4,ey-7,GOLD);hl(47,ey-5,13,DIM2);box(52+Math.round(b.rud*5),ey-7,3,5,CYN);}
  // ---- weapons, bottom centre
  var L=b.lock;
  panel(cx-66,wy-27,133,27);
  if(L){var dd2=Math.hypot(L.x-b.x,L.y-b.y);
    txt(L.T.ab+' '+L.num+'  RNG '+Math.round(dd2/10)*10+'  BRG '+pad(deg360(brgTo(b.x,b.y,L.x,L.y)),3),cx,wy-25,CRM,1);
    txt('SOL',cx-64,wy-17,DIM);bar(cx-50,wy-17,70,5,L.sol,L.sol>=1?GRN:AMB);
    if(L.sol>=1){if(blink)txt('READY',cx+64,wy-17,GRN,2);}else txt(pad(L.sol*100,2)+'%',cx+64,wy-17,AMB,2);
  }else{txt(inp.touch?'NO LOCK - TAP A SHIP':'NO LOCK - TAB OR CLICK A SHIP',cx,wy-25,DIM,1);txt('UNLOCKED FISH RUN STRAIGHT',cx,wy-17,DIM2,1);}
  for(i=0;i<4;i++){var tx=cx-64+i*19,rd=b.tubes[i]<=0;box(tx,wy-9,17,7,rd?GRND:K3);if(!rd)box(tx,wy-9,Math.round(17*(1-b.tubes[i]/9)),7,REDD);
    glyphs(String(i+1),tx+2,wy-8,rd?GRN:AMB,1);if(rd)glyphs('RDY',tx+6,wy-8,GRN,1);}
  txt('DCY '+b.decoys,cx+16,wy-8,b.decoys?CYN:DIM2);txt('CAM',cx+64,wy-8,tcam.on?CYN:DIM2,2);
  // ---- the round sonar scope, bottom right
  if(!chart){var sb=compact?ey:H-bS,rs=Math.min(30,Math.floor((sb-sy-50)/2));if(rs>12)drawSonar(W-5-rs,sb-5-rs,rs);}
  // ---- the end
  if(G.mode==='dead'){
    var py=Math.round(H*0.36);panel(cx-78,py-8,157,58);rect(cx-78,py-8,157,58,RED);
    txt('BOAT LOST',cx,py,RED,1,2);txt('TONS SUNK '+pad(G.score,6),cx,py+16,GOLD,1);txt('BEST '+pad(G.best,6)+'   SHIPS '+G.sunk,cx,py+24,DIM,1);
    if(clock-G.overT>1.5&&blink)txt(inp.touch?'TAP FOR A NEW PATROL':'PRESS ENTER FOR A NEW PATROL',cx,py+36,CRM,1);
  }
}
function drawOverlay(){
  tgt(ov);ov.b.fill(0);
  if(!attract){
    if(view===0&&!tcam.act)drawChart();
    else{if(view===2&&!tcam.act)drawScope();drawMarks();}
    drawPanels();
  }
  octx.putImageData(oimg,0,0);
}
// lock whatever is nearest the cursor: a contact on the chart, a hull in the 3D views
function lockAt(cx,cy){
  if(G.mode!=='play'||boat.dead)return;
  var x=cx/oScale,y=cy/oScale,best=null,bd=1e9,l=lockables(),i,p,d;
  for(i=0;i<l.length;i++){
    if(view===0&&!tcam.act){p=chartPt(l[i].x,l[i].y);d=Math.hypot(p[0]-x,p[1]-y);if(d<16&&d<bd){bd=d;best=l[i];}}
    else{p=project([l[i].x,l[i].y,l[i].T.top*0.4]);if(!p)continue;
      var hw=clamp(l[i].T.L*0.55/(p.z*cam.tanX)*OW*0.5,8,OW*0.4)+8;d=Math.hypot(p.x-x,(p.y-y)*2);if(d<hw+14&&d<bd){bd=d;best=l[i];}}
  }
  if(best)setLock(best);
}
