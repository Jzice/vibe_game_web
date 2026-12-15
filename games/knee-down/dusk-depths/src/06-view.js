
// ============================================================ sizes: about 540 rows inside, nearest-neighbour upscale; the HUD has its own coarser grid
var GW=1,GH=1,OW=1,OH=1,gScale=2,oScale=2,resDrop=0,aspect=1,mFBO=null,mCol=null,mDep=null;
var ov={w:1,h:1,b:null},oimg=null,octx=ovc.getContext('2d');
function sizeGL(){
  var s=gScale+resDrop;
  GW=Math.max(96,Math.round(innerWidth/s));GH=Math.max(64,Math.round(innerHeight/s));
  glc.width=GW;glc.height=GH;
  if(mFBO){gl.deleteFramebuffer(mFBO);gl.deleteTexture(mCol);gl.deleteTexture(mDep);}
  gl.activeTexture(gl.TEXTURE4);
  mCol=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,mCol);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,GW,GH,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.activeTexture(gl.TEXTURE5);
  mDep=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,mDep);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,GW,GH,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  mFBO=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,mFBO);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,mCol,0);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,mDep,0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
}
function resize(){
  gScale=Math.max(1,Math.round(innerHeight/540));
  oScale=Math.max(document.body.classList.contains('touch')?2:1,Math.round(Math.min(innerWidth,innerHeight)/330));
  aspect=innerWidth/innerHeight;
  OW=Math.max(96,Math.round(innerWidth/oScale));OH=Math.max(96,Math.round(innerHeight/oScale));
  ovc.width=OW;ovc.height=OH;
  oimg=octx.createImageData(OW,OH);ov={w:OW,h:OH,b:new Uint32Array(oimg.data.buffer)};
  sizeGL();
  var fs=8*Math.max(2,Math.min(9,Math.round(innerWidth/8/15)));
  $('h1').style.fontSize=fs+'px';
}

// ============================================================ cameras
var cam={p:[0,0,60],F:[0,1,0],R:[1,0,0],U:[0,0,1],tan:0.466,tanX:0.8,sh:0,under:false,yaw:0,pit:0,side:1};
function setCam(p,yaw,pit,tan){
  var sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pit),cp=Math.cos(pit);
  cam.p=p;cam.yaw=yaw;cam.pit=pit;cam.F=[sy*cp,cy*cp,sp];cam.R=[cy,-sy,0];cam.U=[-sy*sp,-cy*sp,cp];cam.tan=tan;cam.tanX=tan*aspect;
  cam.under=p[2]<waveH(p[0],p[1]);
}
function lookAt(p,t,tan){var d=vsub(t,p);setCam(p,Math.atan2(d[0],d[1]),Math.atan2(d[2],Math.hypot(d[0],d[1])),tan);}
// a camera never sits in the surface itself: inside the band it stays on the side it came from
function offSurface(p){
  var h=waveH(p[0],p[1]),B=2.4;
  if(p[2]-h>B)cam.side=1;else if(p[2]-h<-B)cam.side=-1;else p[2]=h+B*cam.side;
  var g=groundH(p[0],p[1])+6;if(p[2]<g)p[2]=g;
  return p;
}
function project(w){
  var d=vsub(w,cam.p),z=dot(d,cam.F);if(z<1)return null;
  return {x:(dot(d,cam.R)/(z*cam.tanX)*0.5+0.5)*OW,y:(0.5-dot(d,cam.U)/(z*cam.tan)*0.5)*OH,z:z};
}
// a camera that is following a torpedo in must not end up inside the ship it hits
function clearOfShips(p,m){
  for(var i=0;i<ships.length;i++){var s=ships[i];if(s.wreck)continue;
    var dx=p[0]-s.x,dy=p[1]-s.y;if(Math.abs(dx)+Math.abs(dy)>s.T.L+2*m)continue;
    var sn=Math.sin(s.psi),cs=Math.cos(s.psi),lx=dx*sn+dy*cs,ly=dx*cs-dy*sn,hb=s.T.B/2+m;
    if(Math.abs(lx)<s.T.L/2+m&&Math.abs(ly)<hb){var k=(ly<0?-hb:hb)-ly;p[0]+=cs*k;p[1]-=sn*k;}}
  return p;
}
function endTcam(){if(!tcam.act)return;tcam.act=false;tcam.torp=null;tcam.salvo=[];tcam.slow=0;}
function updateCamera(dt){
  var b=boat,mx=inp.touch?0:clamp((inp.cx/innerWidth-0.5)*2,-1,1),my=inp.touch?0:clamp((inp.cy/innerHeight-0.5)*2,-1,1),p,k;
  if(attract){
    // the title: a slow pass around the carrier, low over the water
    var tg=grp&&grp.cv?grp.cv:(ships[0]||b),a=clock*0.05+2.3,r=410+60*Math.sin(clock*0.07);
    lookAt([tg.x+Math.sin(a)*r,tg.y+Math.cos(a)*r,26+12*Math.sin(clock*0.11)],[tg.x,tg.y,17],0.42);
    return;
  }
  if(tcam.act){
    var t=tcam.torp;
    if(t.alive){
      var d=[Math.sin(t.psi),Math.cos(t.psi)],rr=[d[1],-d[0]],tg2=t.tgt&&t.tgt.alive?t.tgt:null,want,look;
      var dT=tg2?Math.hypot(tg2.x-t.x,tg2.y-t.y):1e9,pull=sstep(320,80,dT);
      if(t.z<-11){                                                  // fired from deep: ride its quarter under water until it comes up
        want=[t.x-d[0]*30+rr[0]*12*tcam.side,t.y-d[1]*30+rr[1]*12*tcam.side,t.z+6];look=[t.x+d[0]*8,t.y+d[1]*8,t.z];
      }else{                                                        // low over the water off its quarter, pulling back and up for the impact
        var back=lerp(30,104,pull),sd=lerp(15,60,pull)*tcam.side,h=lerp(5.5,27,pull);
        want=[t.x-d[0]*back+rr[0]*sd,t.y-d[1]*back+rr[1]*sd,h];
        look=[t.x+d[0]*10,t.y+d[1]*10,-1];
        if(tg2&&pull>0)look=mix3(look,[tg2.x,tg2.y,8],pull*0.62);
      }
      clearOfShips(want,46);
      if(tcam.cut){tcam.p=want;tcam.l=look;tcam.cut=false;}
      else{tcam.p=mix3(tcam.p,want,1-Math.exp(-dt*5));tcam.l=mix3(tcam.l,look,1-Math.exp(-dt*7));}
      tcam.hold=0;
    }else{
      tcam.hold+=dt;
      if(t.hit)tcam.l=mix3(tcam.l,[t.hit.x,t.hit.y,12],1-Math.exp(-dt*2.5));
      if(tcam.hold>(t.hit?4.8:1.3)&&tcam.slow<=0){
        var nx=null;tcam.salvo.forEach(function(q){if(q.alive&&!nx)nx=q;});
        if(nx){tcam.torp=nx;tcam.cut=true;tcam.hold=0;}else{endTcam();return updateCamera(0);}
      }
    }
    p=tcam.p.slice();
    if(shake>0){p[0]+=rnd(-1,1)*shake*0.5;p[2]+=rnd(-1,1)*shake*0.4;}
    lookAt(offSurface(p),tcam.l,0.45);
    return;
  }
  if(view===2){
    // periscope: the head of the mast; with a lock it trains itself on the target
    var L=b.lock;
    if(L&&L.alive)scope.brg=wrapPi(scope.brg+wrapPi(brgTo(b.x,b.y,L.x,L.y)+mx*0.22*(4/scope.zoom)-scope.brg)*Math.min(1,dt*5));
    else if(inp.touch)scope.brg=wrapPi(scope.brg+wrapPi(b.psi-scope.brg)*Math.min(1,dt*3));
    else{var m=Math.abs(mx)<0.14?0:(mx-(mx>0?0.14:-0.14))/0.86;scope.brg=wrapPi(scope.brg+m*Math.abs(m)*dt*1.5*(4/scope.zoom));}
    scope.el+=((0.012-my*0.07*(4/scope.zoom))-scope.el)*Math.min(1,dt*6);
    var hx=Math.sin(b.psi),hy=Math.cos(b.psi);
    p=[b.x+hx*17,b.y+hy*17,b.z+11.5+b.mast*8.5-0.3];
    if(shake>0)p[2]+=rnd(-1,1)*shake*0.3;
    setCam(p,scope.brg,scope.el,0.466/scope.zoom);
    return;
  }
  // chase: an orbit around the boat; it goes under with her and comes up when she is shallow
  k=Math.min(1,dt*6);
  chase.sy=wrapPi(chase.sy+wrapPi(b.psi+mx*2.9-chase.sy)*k);chase.sp+=((0.34-my*0.62)-chase.sp)*k;
  var cp=Math.cos(chase.sp),tg3=[b.x,b.y,b.z+5];
  p=[tg3[0]-Math.sin(chase.sy)*cp*chase.dist,tg3[1]-Math.cos(chase.sy)*cp*chase.dist,tg3[2]+Math.sin(chase.sp)*chase.dist];
  if(shake>0){p[0]+=rnd(-1,1)*shake*1.5;p[1]+=rnd(-1,1)*shake*1.5;p[2]+=rnd(-1,1)*shake;}
  lookAt(offSurface(p),tg3,0.466);
}
function cycleView(v){
  if(G.mode==='attract')return;
  if(tcam.act){endTcam();sfx('view');return;}                    // Space leaves the torpedo camera early
  view=v==null?(view+1)%3:v;sfx('view');
  if(view===2){scope.brg=boat.lock&&boat.lock.alive?brgTo(boat.x,boat.y,boat.lock.x,boat.lock.y):chase.sy;
    if(-boat.z>PD+3&&G.mode==='play')msg('SCOPE IS UNDER - COME UP TO '+PD+' M',1,3);}
}
function toggleTcam(){tcam.on=!tcam.on;if(!tcam.on)endTcam();msg('TORPEDO CAMERA '+(tcam.on?'ON':'OFF'),0,1.6);sfx('view');}

// ============================================================ drawing the frame
var NEAR=1,FARZ=30000,DA=(FARZ+NEAR)/(FARZ-NEAR),DB=-2*FARZ*NEAR/(FARZ-NEAR);
function camUniforms(pr){
  var u=pr.u;
  gl.uniform3fv(u.uCam,cam.p);gl.uniform3fv(u.uR,cam.R);gl.uniform3fv(u.uU,cam.U);gl.uniform3fv(u.uF,cam.F);
  gl.uniform2f(u.uTan,cam.tanX,cam.tan);gl.uniform2f(u.uDepth,DA,DB);gl.uniform1f(u.uShift,cam.sh);
}
var blastU=new Float32Array(24),shipA=new Float32Array(48),shipB=new Float32Array(48),hitU=new Float32Array(12),NOHP=[0,0,0,0];
function mesh(m,o,bs,kind,clar,num,dmg,lit,T2,hits){
  var u=PM.u;
  gl.uniform3fv(u.uMP,o);gl.uniform3fv(u.uMF,bs.f);gl.uniform3fv(u.uML,bs.l);gl.uniform3fv(u.uMU,bs.u);
  gl.uniform1i(u.uKind,kind);gl.uniform1f(u.uClar,clar);gl.uniform1f(u.uNum,num||0);gl.uniform1f(u.uDmg,dmg||0);gl.uniform1f(u.uLit,lit==null?1:lit);
  gl.uniform4fv(u.uHP,T2?T2.HP:NOHP);gl.uniform4fv(u.uHP2,T2?T2.HP2:NOHP);
  for(var i=0;i<3;i++){var h=hits&&hits[i];hitU[i*4]=h?h[0]:0;hitU[i*4+1]=h?h[1]:0;hitU[i*4+2]=h?h[2]:0;hitU[i*4+3]=h?1:0;}
  gl.uniform4fv(u.uHit,hitU);
  gl.bindVertexArray(m.vao);gl.drawArrays(gl.TRIANGLES,0,m.n);
}
function seen(x,y,z,r){var d=[x-cam.p[0],y-cam.p[1],z-cam.p[2]],f=dot(d,cam.F);return f>-r&&f<(cam.under?520:17000)+r;}
function scaled(bs,s){return {f:mul(bs.f,s),l:mul(bs.l,s),u:mul(bs.u,s)};}
function drawDecor(){
  var cx=cam.p[0],cy=cam.p[1],cz=cam.p[2];
  if(!cam.under||cz-groundH(cx,cy)>150)return;
  var CS=13,R=9,x0=Math.floor(cx/CS),y0=Math.floor(cy/CS);
  for(var j=-R;j<=R;j++)for(var i=-R;i<=R;i++){
    var gx=x0+i,gy=y0+j,h=ih(gx,gy,5);if((h&255)>72)continue;
    var px=(gx+0.2+((h>>>8)&255)/255*0.6)*CS,py=(gy+0.2+((h>>>16)&255)/255*0.6)*CS,dx=px-cx,dy=py-cy;
    if(dx*dx+dy*dy>115*115||dx*cam.F[0]+dy*cam.F[1]<-20)continue;
    var gz=groundD(px,py),dep=-gz,r=(h>>>24)&255,k;
    if(dep<80)k=r<150?(r%4):(r<215?5:4);else if(dep<125){if(r<110)k=5;else if(r<160)k=4;else continue;}else{if(r<70)k=4;else continue;}
    mesh(mDecor[k],[px,py,gz-0.3],scaled(basis((h&1023)/1023*TAU,0,0),0.7+((h>>>4)&15)/15),7,30,0,0,0);
  }
}
function ribbon(tr,hx,hy,hw0,grow,life,z,k){
  var d=dWake.data,q=k,start=k/5,n=tr.length;
  for(var i=0;i<=n;i++){
    var w=i<n?tr[i]:null,x=w?w.x:hx,y=w?w.y:hy,age=w?(simT-w.t)/life:0,kk=w?w.k:tr[n-1].k,dx=w?w.dx:tr[n-1].dx,dy=w?w.dy:tr[n-1].dy;
    if(q+10>d.length)break;
    var hw=(hw0+(w?simT-w.t:0)*grow)*kk;
    d[q++]=x-dy*hw;d[q++]=y+dx*hw;d[q++]=z;d[q++]=age;d[q++]=1;
    d[q++]=x+dy*hw;d[q++]=y-dx*hw;d[q++]=z;d[q++]=age;d[q++]=-1;
  }
  return [start,(q-k)/5,q];
}
var snow=[];for(var si=0;si<130;si++)snow.push([Math.random()*70,Math.random()*70,Math.random()*70]);
function render(){
  var b=boat,i,u,s;
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,GW,GH);
  if(view===0&&!tcam.act&&!attract)return;                           // the chart covers everything: nothing to draw under it
  gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);
  var und=cam.under?1:0,pix=2*cam.tan/GH;
  // 1. the world: one ray-marched pass for sky, sea and bed, which also writes depth
  gl.depthFunc(gl.ALWAYS);
  gl.useProgram(PW.p);camUniforms(PW);u=PW.u;
  gl.uniform2f(u.uRes,GW,GH);gl.uniform1f(u.uTime,simT);gl.uniform1f(u.uPix,pix);gl.uniform1f(u.uUnder,und);gl.uniform1f(u.uHTop,hTop+6);
  gl.uniform1f(u.uFlash,flash);gl.uniform1i(u.uH,0);gl.uniform1i(u.uD,2);gl.uniform3fv(u.uSun,SUN);
  for(i=0;i<6;i++){var bl=blasts[i];if(bl&&simT>=bl.t){blastU[i*4]=bl.x;blastU[i*4+1]=bl.y;blastU[i*4+2]=bl.t;blastU[i*4+3]=bl.k;}else blastU[i*4+3]=0;}
  gl.uniform4fv(u.uBlast,blastU);
  var near=ships.filter(function(q){return q.z>-12;});
  if(near.length>12){near.sort(function(p,q){return sq(p.x-cam.p[0])+sq(p.y-cam.p[1])-sq(q.x-cam.p[0])-sq(q.y-cam.p[1]);});near.length=12;}
  for(i=0;i<near.length;i++){s=near[i];shipA[i*4]=s.x;shipA[i*4+1]=s.y;shipA[i*4+2]=Math.sin(s.psi);shipA[i*4+3]=Math.cos(s.psi);
    shipB[i*4]=s.T.L/2;shipB[i*4+1]=s.T.B/2;shipB[i*4+2]=Math.abs(s.spd);shipB[i*4+3]=s.alive?1:Math.max(0,1-s.sink/s.sinkDur);}
  gl.uniform4fv(u.uShipA,shipA);gl.uniform4fv(u.uShipB,shipB);gl.uniform1i(u.uShipN,near.length);
  gl.bindVertexArray(vaoFull);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.depthFunc(gl.LEQUAL);
  // 2. everything built from triangles goes to its own buffer, then comes back with an ink outline
  gl.bindFramebuffer(gl.FRAMEBUFFER,mFBO);gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.useProgram(PM.p);camUniforms(PM);u=PM.u;
  gl.uniform3fv(u.uKey,KEY);gl.uniform1f(u.uTime,simT);gl.uniform1f(u.uUnder,und);gl.uniform1f(u.uPix,pix);gl.uniform3fv(u.uSun,SUN);gl.uniform1i(u.uD,2);
  for(i=0;i<ships.length;i++){s=ships[i];
    if(!seen(s.x,s.y,s.z,s.T.L))continue;
    mesh(s.T.mesh,shipPos(s),shipBasis(s),s.T.kind,26,s.num,s.alive?(1-s.hp/s.maxhp)*0.9:1,s.alive&&(s.hp===s.maxhp||Math.sin(simT*9+s.num)>-0.3)?1:0,s.T,s.hits);}
  for(i=0;i<helos.length;i++){var h=helos[i];if(!seen(h.x,h.y,h.z,20))continue;
    var hb=basis(h.psi,h.pitch,h.roll),ho=[h.x,h.y,h.z],c=Math.cos(h.rot),sn=Math.sin(h.rot);
    mesh(mHelo,ho,hb,4,26);
    mesh(mRotor,toWorld(ho,hb,[0,0,4.95]),{f:add(mul(hb.f,c),mul(hb.l,sn)),l:add(mul(hb.f,-sn),mul(hb.l,c)),u:hb.u},4,26);
    if(h.cable>1.5)mesh(mSonar,[h.x,h.y,h.z-h.cable],basis(0,0,0),4,40);}
  if(!(view===2&&!tcam.act&&!attract)){
    var bb=basis(b.psi,b.pitch,b.roll),bo=[b.x,b.y,b.z],pc=Math.cos(b.prop),ps=Math.sin(b.prop);
    mesh(mSub,bo,bb,5,56);
    mesh(mProp,toWorld(bo,bb,[-55.8,0,0]),{f:bb.f,l:add(mul(bb.l,pc),mul(bb.u,ps)),u:add(mul(bb.l,-ps),mul(bb.u,pc))},5,34);
    if(b.mast>0.03)mesh(mMast,toWorld(bo,bb,[17,0,3+b.mast*8.5]),bb,5,34);
  }
  for(i=0;i<torps.length;i++){var t=torps[i];if(t.alive&&seen(t.x,t.y,t.z,10))mesh(mTorp,[t.x,t.y,t.z],basis(t.psi,t.pit,simT*5+t.t0),6,95);}
  for(i=0;i<charges.length;i++){var ch=charges[i];if(ch.live&&seen(ch.x,ch.y,ch.z,4))mesh(mCharge,[ch.x,ch.y,ch.z],scaled(basis(ch.spin,ch.spin*0.7,0),1.5),7,45);}
  for(i=0;i<decoys.length;i++){var dk=decoys[i];if(seen(dk.x,dk.y,dk.z,4))mesh(mDecoy,[dk.x,dk.y,dk.z],scaled(basis(dk.spin,1.2,0),1.4),7,60);}
  drawDecor();
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.useProgram(PC.p);gl.uniform1i(PC.u.uCol,4);gl.uniform1i(PC.u.uDep,5);gl.uniform2i(PC.u.uSize,GW,GH);gl.uniform2f(PC.u.uDepth,DA,DB);gl.uniform1f(PC.u.uUnder,und);
  gl.bindVertexArray(vaoFull);gl.drawArrays(gl.TRIANGLES,0,3);
  // 3. wakes: a ribbon of foam behind every hull, a hard white line behind every torpedo
  var k=0,strips=[],r;
  for(i=0;i<ships.length;i++){s=ships[i];if(s.trail.length<2||!seen(s.x,s.y,0,900))continue;
    r=ribbon(s.trail,s.x-Math.sin(s.psi)*s.T.L*0.47,s.y-Math.cos(s.psi)*s.T.L*0.47,s.T.B*0.42,1.5,24,0.5,k);strips.push([r[0],r[1],0]);k=r[2];}
  for(i=0;i<torps.length;i++){t=torps[i];if(t.trail.length<2)continue;
    r=ribbon(t.trail,t.alive&&t.z>-14?t.x:t.trail[t.trail.length-1].x,t.alive&&t.z>-14?t.y:t.trail[t.trail.length-1].y,0.9,0.22,11,0.45,k);strips.push([r[0],r[1],1]);k=r[2];}
  if(strips.length){
    gl.useProgram(PK.p);camUniforms(PK);gl.uniform1f(PK.u.uTime,simT);gl.uniform1f(PK.u.uUnder,und);gl.uniform1f(PK.u.uPix,pix);
    gl.bindVertexArray(dWake.vao);gl.bindBuffer(gl.ARRAY_BUFFER,dWake.buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,dWake.data.subarray(0,k));
    for(i=0;i<strips.length;i++){gl.uniform1f(PK.u.uDense,strips[i][2]);gl.drawArrays(gl.TRIANGLE_STRIP,strips[i][0],strips[i][1]);}
  }
  // 4. the dipping sonar's cable
  var ld=dLine.data,q=0;
  for(i=0;i<helos.length&&q<56;i++){h=helos[i];if(h.cable<1.5)continue;
    var z0=h.z-0.5,z1=h.z-h.cable;if(cam.under)z0=Math.min(z0,0);else z1=Math.max(z1,0);if(z1>=z0)continue;
    ld[q++]=h.x;ld[q++]=h.y;ld[q++]=z0;ld[q++]=1;ld[q++]=h.x;ld[q++]=h.y;ld[q++]=z1;ld[q++]=1;}
  if(q){gl.useProgram(PL.p);camUniforms(PL);gl.uniform3f(PL.u.uCol,0.08,0.06,0.18);
    gl.bindVertexArray(dLine.vao);gl.bindBuffer(gl.ARRAY_BUFFER,dLine.buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,ld.subarray(0,q));gl.drawArrays(gl.LINES,0,q/4);}
  // 5. particles: spray, fire, smoke, bubbles, and under water the fish and the drifting specks
  var pd=dPart.data,n=0,j;
  for(i=0;i<P.n;i++){var a=P.age[i]/P.life[i];pd[n++]=P.x[i];pd[n++]=P.y[i];pd[n++]=P.z[i];pd[n++]=P.size[i]*(1+P.grow[i]*a);pd[n++]=P.ty[i];pd[n++]=a;}
  if(cam.under){
    for(i=0;i<schools.length;i++){var sc=schools[i],fc=(Math.cos(sc.a)*cam.R[0]+Math.sin(sc.a)*cam.R[1])>=0?1:-1;
      for(j=0;j<sc.o.length&&n<MAXP*6-6;j++){var o=sc.o[j],w=simT*1.7+o[3];
        pd[n++]=sc.x+o[0]+Math.sin(w)*1.2;pd[n++]=sc.y+o[1]+Math.cos(w*0.8)*1.2;pd[n++]=sc.z+o[2]+Math.sin(w*1.3)*0.5;pd[n++]=sc.sz;pd[n++]=7;pd[n++]=fc*sc.c;}}
    for(i=0;i<snow.length&&n<MAXP*6-6;i++){var sw=snow[i];
      pd[n++]=cam.p[0]+((sw[0]-cam.p[0])%70+70)%70-35;pd[n++]=cam.p[1]+((sw[1]-cam.p[1])%70+70)%70-35;pd[n++]=Math.min(cam.p[2]+((sw[2]-cam.p[2])%70+70)%70-35,-0.5);pd[n++]=0.1;pd[n++]=8;pd[n++]=0;}
  }
  if(n){
    gl.useProgram(PT.p);camUniforms(PT);gl.uniform1f(PT.u.uResY,GH);gl.uniform1f(PT.u.uMaxPS,Math.min(maxPS,GH*0.5));gl.uniform1f(PT.u.uUnder,und);gl.uniform1f(PT.u.uTime,simT);
    gl.bindVertexArray(dPart.vao);gl.bindBuffer(gl.ARRAY_BUFFER,dPart.buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,pd.subarray(0,n));
    gl.drawArrays(gl.POINTS,0,n/6);
  }
  gl.bindVertexArray(null);
}
