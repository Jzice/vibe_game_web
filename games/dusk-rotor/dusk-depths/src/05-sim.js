
// ============================================================ game state
var G={mode:'attract',score:0,group:0,best:0,sunk:0,overT:0,god:false,nextT:0,msgs:[]};
try{G.best=+localStorage.getItem('duskdepths.best')||0;}catch(e){}
var inp={left:false,right:false,up:false,down:false,steer:0,dz:0,cx:innerWidth/2,cy:innerHeight/2,touch:false};
var view=1,VIEWN=['CHART','CHASE','PERISCOPE'];                      // 0 chart, 1 chase camera, 2 periscope
var ENG=[-8,0,7,13,19,26,33],ENGN=['BACK','STOP','1/3','2/3','STD','FULL','FLANK'];
var boat={},ships=[],helos=[],torps=[],charges=[],decoys=[],blasts=[],pings=[],groups=[],grp=null,gid=0;
var clock=0,tscale=1,flash=0,shake=0,started=false,attract=true;
var scope={brg:0,el:0.02,zoom:4},chase={yaw:0,pitch:0.34,dist:135,sy:0,sp:0.34};
var tcam={on:true,act:false,torp:null,prev:1,slow:0,slowDone:false,hold:0,side:1,p:[0,0,10],l:[0,0,0],cut:true,salvo:[]};
function msg(t,k,d){G.msgs.push({t:t,k:k||0,t0:clock,d:d||3.2});if(G.msgs.length>3)G.msgs.shift();}
function basis(psi,pitch,roll){
  var sp=Math.sin(psi),cp=Math.cos(psi),f=[sp,cp,0],l=[-cp,sp,0],u=[0,0,1],c,s;
  if(pitch){c=Math.cos(pitch);s=Math.sin(pitch);var f2=[f[0]*c,f[1]*c,s];u=[-f[0]*s,-f[1]*s,c];f=f2;}
  if(roll){c=Math.cos(roll);s=Math.sin(roll);var l2=[l[0]*c+u[0]*s,l[1]*c+u[1]*s,l[2]*c+u[2]*s];u=[-l[0]*s+u[0]*c,-l[1]*s+u[1]*c,-l[2]*s+u[2]*c];l=l2;}
  return {f:f,l:l,u:u};
}
function toWorld(o,bs,p){return [o[0]+bs.f[0]*p[0]+bs.l[0]*p[1]+bs.u[0]*p[2],o[1]+bs.f[1]*p[0]+bs.l[1]*p[1]+bs.u[1]*p[2],o[2]+bs.f[2]*p[0]+bs.l[2]*p[1]+bs.u[2]*p[2]];}
function shipBasis(s){
  var hx=Math.sin(s.psi),hy=Math.cos(s.psi),L=s.T.L*0.4,Bm=s.T.B*0.4,k=s.alive?1:Math.max(0,1-s.sink/8);
  var pw=(waveH(s.x+hx*L,s.y+hy*L)-waveH(s.x-hx*L,s.y-hy*L))/(2*L)*0.55*k;
  var rw=(waveH(s.x-hy*Bm,s.y+hx*Bm)-waveH(s.x+hy*Bm,s.y-hx*Bm))/(2*Bm)*0.3*k;
  return basis(s.psi,s.pitch+pw,s.roll+s.heel+rw);
}
function shipPos(s){return [s.x,s.y,s.z+(s.alive?waveH(s.x,s.y)*0.35:0)];}

// ============================================================ particles
var P={n:0,x:new Float32Array(MAXP),y:new Float32Array(MAXP),z:new Float32Array(MAXP),vx:new Float32Array(MAXP),vy:new Float32Array(MAXP),vz:new Float32Array(MAXP),
  age:new Float32Array(MAXP),life:new Float32Array(MAXP),size:new Float32Array(MAXP),grow:new Float32Array(MAXP),grav:new Float32Array(MAXP),drag:new Float32Array(MAXP),ty:new Uint8Array(MAXP)};
var PCAP=MAXP-520;                                                  // the rest is kept for fish and drifting specks
function spawn(ty,x,y,z,vx,vy,vz,life,size,grow,grav,drag){
  if(P.n>=PCAP)return;var i=P.n++;
  P.ty[i]=ty;P.x[i]=x;P.y[i]=y;P.z[i]=z;P.vx[i]=vx;P.vy[i]=vy;P.vz[i]=vz;P.age[i]=0;P.life[i]=life;P.size[i]=size;P.grow[i]=grow||0;P.grav[i]=grav||0;P.drag[i]=drag||0;
}
function stepParticles(dt){
  for(var i=0;i<P.n;i++){
    var a=P.age[i]+dt,ty=P.ty[i],kill=a>=P.life[i];
    if(!kill){
      P.vz[i]+=P.grav[i]*dt;var k=Math.exp(-P.drag[i]*dt);P.vx[i]*=k;P.vy[i]*=k;P.vz[i]*=k;
      P.x[i]+=P.vx[i]*dt;P.y[i]+=P.vy[i]*dt;P.z[i]+=P.vz[i]*dt;P.age[i]=a;
      var z=P.z[i];
      if(ty===0&&z<0&&P.vz[i]<0)kill=true;
      else if(ty===5&&z<0&&P.grav[i]<0){P.grav[i]=0;P.vz[i]=-4;P.vx[i]*=0.2;P.vy[i]*=0.2;P.drag[i]=0.4;if(a<P.life[i]-2.5)P.age[i]=P.life[i]-2.5;
        if(P.n<PCAP-4)spawn(0,P.x[i],P.y[i],0.3,rnd(-2,2),rnd(-2,2),rnd(5,9),0.7,2.4,0.4,-20,0.3);}
      else if((ty===4||ty===10)&&z>-0.25)kill=true;
      else if((ty===1||ty===3)&&z<-0.5)kill=true;
    }
    if(kill){var j=--P.n;if(i<j){P.ty[i]=P.ty[j];P.x[i]=P.x[j];P.y[i]=P.y[j];P.z[i]=P.z[j];P.vx[i]=P.vx[j];P.vy[i]=P.vy[j];P.vz[i]=P.vz[j];
      P.age[i]=P.age[j];P.life[i]=P.life[j];P.size[i]=P.size[j];P.grow[i]=P.grow[j];P.grav[i]=P.grav[j];P.drag[i]=P.drag[j];i--;}}
  }
}
var WINDX=-2.4,WINDY=1.3;
function camNear(x,y,r){var d=Math.hypot(cam.p[0]-x,cam.p[1]-y);return clamp(1.2-d/r,0,1);}
function fxHit(x,y){
  var i,a,r,sp;
  blasts.push({x:x,y:y,t:simT,k:1});
  // a tall column of water, a skirt of spray round its foot, then fire, wreckage and a little smoke
  for(i=0;i<96;i++){a=rnd(0,TAU);r=rnd(0,5);sp=rnd(0,5);spawn(0,x+Math.cos(a)*r,y+Math.sin(a)*r,rnd(0,6),Math.cos(a)*sp,Math.sin(a)*sp,rnd(34,88),rnd(2.6,4.6),rnd(4,10),0.7,-23,0.22);}
  for(i=0;i<30;i++){a=rnd(0,TAU);sp=rnd(14,42);spawn(0,x,y,1,Math.cos(a)*sp,Math.sin(a)*sp,rnd(4,16),rnd(1,2),rnd(3,6),0.8,-20,0.6);}
  for(i=0;i<30;i++)spawn(1,x+rnd(-6,6),y+rnd(-6,6),rnd(2,12),rnd(-8,8),rnd(-8,8),rnd(6,26),rnd(0.6,1.5),rnd(5,12),0.9,-2,0.8);
  spawn(6,x,y,8,0,0,0,0.2,44,0,0,0);
  for(i=0;i<28;i++)spawn(5,x,y,5,rnd(-28,28),rnd(-28,28),rnd(18,54),rnd(4,6),rnd(0.9,2.3),0,-20,0.08);
  for(i=0;i<20;i++)spawn(3,x,y,6,rnd(-30,30),rnd(-30,30),rnd(10,44),rnd(0.8,1.8),1.2,0,-16,0.2);
  for(i=0;i<7;i++)spawn(9,x+rnd(-6,6),y+rnd(-6,6),rnd(10,24),rnd(-2,2)+WINDX,rnd(-2,2)+WINDY,rnd(5,10),rnd(4,6),rnd(5,9),1.1,0,0.3);
  for(i=0;i<26;i++)spawn(4,x+rnd(-9,9),y+rnd(-9,9),rnd(-13,-2),rnd(-3,3),rnd(-3,3),rnd(2,7),rnd(1.5,3.5),rnd(0.8,2.4),0,0,0.5);
  spawn(10,x,y,-6,0,0,0,0.7,26,1.5,0,0);
  var n=camNear(x,y,900);flash=Math.max(flash,0.6*n);shake=Math.max(shake,1.2*n);
  sfx('boom',Math.hypot(cam.p[0]-x,cam.p[1]-y));
}
function fxSplash(x,y,s){
  for(var i=0;i<10*s;i++){var a=rnd(0,TAU),sp=rnd(1,5)*s;spawn(0,x,y,0.3,Math.cos(a)*sp,Math.sin(a)*sp,rnd(7,15)*Math.sqrt(s),rnd(0.8,1.5),rnd(1.5,3.4)*s,0.5,-20,0.3);}
}
function fxCharge(x,y,z){
  var i,dep=-z;
  spawn(10,x,y,z,0,0,0,0.9,34,1.4,0,0);spawn(6,x,y,z,0,0,0,0.22,40,0,0,0);
  for(i=0;i<46;i++){var a=rnd(0,TAU),e=rnd(-1,1),sp=rnd(6,22),c=Math.cos(e);spawn(4,x,y,z,Math.cos(a)*c*sp,Math.sin(a)*c*sp,Math.sin(e)*sp+4,rnd(2,5),rnd(0.8,2.6),0,4,1.1);}
  blasts.push({x:x,y:y,t:simT+dep/70,k:2});
  if(dep<75){var k=1-dep/75;for(i=0;i<40*k+6;i++){a=rnd(0,TAU);var r=rnd(0,10);spawn(0,x+Math.cos(a)*r,y+Math.sin(a)*r,0.5,Math.cos(a)*5,Math.sin(a)*5,rnd(14,50)*k+6,rnd(1.6,3.2),rnd(4,10),0.6,-22,0.3);}}
}

// ============================================================ the boat
function resetBoat(x,y,psi){
  boat={x:x,y:y,z:-60,psi:psi,spd:7,eng:2,rud:0,ordD:60,vz:0,pitch:0,roll:0,hull:100,noise:10,mast:0,tubes:[0,0,0,0],decoys:4,lock:null,
    prop:0,pingT:0,trans:0,detT:-99,pingedT:-99,dead:0,ground:0,det:0,threat:0,fired:0,hits:0};
}
function pickStart(){
  for(var k=0;k<400;k++){var x=rnd(0,T),y=rnd(0,T);if(groundH(x,y)<-170&&groundH(x+600,y)<-120&&groundH(x,y+600)<-120)return [x,y];}
  return [T/2,T/2];
}
function hurt(d,why){
  if(G.god||boat.dead)return;
  boat.hull-=d;flash=Math.max(flash,0.35);
  if(d>4)msg(why+'  HULL '+Math.max(0,Math.round(boat.hull))+'%',2,2.6);
  if(boat.hull<=0){
    boat.hull=0;boat.dead=simT;boat.eng=1;boat.lock=null;G.mode='dead';G.overT=clock;
    if(G.score>G.best){G.best=G.score;try{localStorage.setItem('duskdepths.best',String(G.best));}catch(e){}}
    for(var i=0;i<60;i++)spawn(4,boat.x+rnd(-30,30),boat.y+rnd(-6,6),boat.z+rnd(-4,4),rnd(-4,4),rnd(-4,4),rnd(3,9),rnd(3,7),rnd(1,3.4),0,2,0.5);
    spawn(10,boat.x,boat.y,boat.z,0,0,0,1.1,40,1.2,0,0);sfx('boom',0);sfx('lost');
  }
}
function stepBoat(dt){
  var b=boat,play=G.mode==='play';
  if(play){
    var tr=clamp((inp.right?1:0)-(inp.left?1:0)+inp.steer,-1,1);
    b.rud+=clamp(tr-b.rud,-dt*5,dt*5);
    var dd=clamp((inp.down?1:0)-(inp.up?1:0)+inp.dz,-1,1);
    if(dd)b.ordD=clamp(b.ordD+dd*dt*24,DMIN,DMAX);
  }else{b.rud+=clamp(-b.rud,-dt*2,dt*2);}
  var tv=b.dead?0:ENG[b.eng];
  b.spd+=clamp(tv-b.spd,-dt*3.4,dt*2.8);
  b.psi=wrapPi(b.psi+b.rud*Math.min(0.2,0.045+0.0085*Math.abs(b.spd))*(b.spd<-0.5?-1:1)*dt);
  b.x+=Math.sin(b.psi)*b.spd*dt;b.y+=Math.cos(b.psi)*b.spd*dt;
  // depth keeping: follow the ordered depth, but never drive into the bed
  var hx=Math.sin(b.psi),hy=Math.cos(b.psi),la=clamp(b.spd*5,-60,180);
  var gz=Math.max(groundH(b.x,b.y),groundH(b.x+hx*la*0.5,b.y+hy*la*0.5),groundH(b.x+hx*la,b.y+hy*la));
  b.under=b.z-groundH(b.x,b.y);
  var tz=Math.max(-b.ordD,gz+12);
  if(b.dead)tz=groundH(b.x,b.y)+5.5;
  var vm=b.dead?5:3+0.42*Math.abs(b.spd),dv=clamp((tz-b.z)*0.8,-vm,vm);
  b.vz+=(dv-b.vz)*Math.min(1,dt*2.6);b.z=Math.min(b.z+b.vz*dt,-DMIN);
  var g0=groundH(b.x,b.y)+5.5;
  if(b.z<g0){b.z=g0;b.vz=Math.max(b.vz,0);
    if(!b.dead&&Math.abs(b.spd)>4){b.spd*=Math.exp(-dt*1.5);if(simT-b.ground>1.5){b.ground=simT;hurt(4,'GROUNDING');shake=Math.max(shake,0.6);sfx('thud');}}}
  var pt=b.dead?-0.25:clamp(Math.atan2(b.vz,Math.max(Math.abs(b.spd),7))*0.85,-0.36,0.36);
  b.pitch+=(pt-b.pitch)*Math.min(1,dt*2.2);
  var rt=b.dead?0.5:-b.rud*clamp(b.spd/33,-1,1)*0.26;
  b.roll+=(rt-b.roll)*Math.min(1,dt*2);
  b.prop+=b.spd*dt*0.75;
  b.mast+=clamp(((view===2&&!b.dead&&play)?1:0)-b.mast,-dt*0.55,dt*0.55);
  for(var i=0;i<4;i++)if(b.tubes[i]>0){b.tubes[i]-=dt;if(b.tubes[i]<=0){b.tubes[i]=0;if(play)sfx('tick');}}
  b.pingT=Math.max(0,b.pingT-dt);b.trans=Math.max(0,b.trans-dt*9);
  var sp=Math.abs(b.spd),dep=-b.z;
  b.noise=clamp(6+80*sq(sp/33)+(dep<40&&sp>13?14:0)+b.trans+(simT-b.ground<1.5?20:0),0,100);
  if(play&&!b.dead&&b.hull<100){var hunted=false;groups.forEach(function(g){if(g.datum)hunted=true;});if(!hunted)b.hull=Math.min(100,b.hull+dt*0.45);}
  // what the hunters know: 0 nothing, 1 a suspicion, 2 a datum they are running down
  var mx=0,th=0;
  ships.forEach(function(s){if(s.alive&&s.sus>mx)mx=s.sus;});
  groups.forEach(function(g){if(g.datum&&g.datum.boat)th=2;});
  b.det=mx;b.threat=th?2:(mx>0.3?1:0);
  // bubbles off the screw, more of them when it cavitates
  if(sp>3&&camNear(b.x,b.y,500)>0&&Math.random()<dt*(sp>13?30:8)){
    var bs=basis(b.psi,b.pitch,b.roll),p=toWorld([b.x,b.y,b.z],bs,[-57,rnd(-1.5,1.5),rnd(-1.5,1.5)]);
    spawn(4,p[0],p[1],p[2],-hx*b.spd*0.2+rnd(-1,1),-hy*b.spd*0.2+rnd(-1,1),rnd(0.5,2),rnd(1.5,3.5),rnd(0.3,0.9),0,1.2,0.6);
  }
  if(b.mast>0.6&&sp>3&&b.z+11.5+b.mast*8.5>0.5&&Math.random()<dt*14)spawn(0,b.x+hx*17+rnd(-0.5,0.5),b.y+hy*17+rnd(-0.5,0.5),0.3,-hx*sp*0.4+rnd(-1,1),-hy*sp*0.4+rnd(-1,1),rnd(2,5),rnd(0.5,1),rnd(0.8,1.6),0.5,-14,0.4);
}

// ============================================================ the carrier group
function mkShip(g,type,off,num){
  var c=g.course,t=TYPES[type];
  var s={g:g,type:type,T:t,x:g.cx+Math.sin(c)*off[0]+Math.cos(c)*off[1],y:g.cy+Math.cos(c)*off[0]-Math.sin(c)*off[1],z:0,psi:c,spd:g.spd,yawRate:0,
    hp:t.hp+(type==='CV'&&g.level>=4?1:0),num:num,off:off,role:0,run:0,sus:0,pingT:rnd(4,18),dcT:-99,sol:0,alive:true,gone:false,sink:0,sinkDur:rnd(26,34),
    pitch:0,roll:0,heel:0,pitchT:0,rollT:0,wreck:false,trail:[],trailD:0,hits:[],vmax:t.vmax,emit:0,seen:false,side:Math.random()<0.5?1:-1};
  s.maxhp=s.hp;g.ships.push(s);ships.push(s);return s;
}
function spawnGroup(first){
  var lvl=G.group+1,b=boat,brg=first?b.psi+rnd(-0.45,0.45):rnd(0,TAU),dist=first?4300:5600;
  var cx=b.x+Math.sin(brg)*dist,cy=b.y+Math.cos(brg)*dist,side=Math.random()<0.5?-1:1,off=rnd(700,1400)*side;
  var course=brgTo(cx,cy,b.x+Math.cos(brg)*off,b.y-Math.sin(brg)*off);
  var g={id:++gid,level:lvl,base:course,course:course,zig:1,zigT:simT+rnd(34,55),spd:15,alert:0,datum:null,cv:null,ships:[],helos:[],done:0,cx:cx,cy:cy,farT:0};
  var used={},num=function(a,b2){var n;do{n=Math.floor(rnd(a,b2));}while(used[n]);used[n]=1;return n;};
  g.cv=mkShip(g,'CV',[0,0],num(60,80));
  var offs=[[1300,0],[450,1150],[450,-1150],[-550,1300],[-550,-1300]],nDD=Math.min(1+lvl,5);
  for(var i=0;i<nDD;i++)mkShip(g,'DD',offs[i],num(40,99));
  if(lvl>=2)mkShip(g,'AO',[-820,0],num(10,40));
  if(lvl>=3)mkShip(g,'CG',[640,-420],num(40,60));
  var nh=lvl>=4?2:1;
  for(i=0;i<nh;i++){var h={g:g,x:g.cx+rnd(-300,300),y:g.cy+rnd(-300,300),z:60,vx:0,vy:0,psi:course,state:0,tx:0,ty:0,t:0,cable:0,dipD:i?150:40,rot:0,pitch:0,roll:0,pingT:0};
    heloPick(h);g.helos.push(h);helos.push(h);}
  groups.push(g);grp=g;
  if(!first&&G.mode==='play')msg('NEW CONTACT  BEARING '+pad(deg360(brg),3)+'  GROUP '+lvl,1,4.5);
  return g;
}
function stationOf(s){var g=s.g,c=g.course;return [g.cx+Math.sin(c)*s.off[0]+Math.cos(c)*s.off[1],g.cy+Math.cos(c)*s.off[0]-Math.sin(c)*s.off[1]];}
function reportContact(g,x,y,z,q,zk,isBoat){
  g.datum={x:x,y:y,z:z,t:simT,q:q,zk:zk,boat:isBoat};
  if(g.alert<2&&isBoat&&G.mode==='play'){msg('THEY HAVE A CONTACT - ESCORTS TURNING IN',2,3.4);sfx('alarm');}
  g.alert=2;
  var es=g.ships.filter(function(s){return s.alive&&s.role!==3&&(s.type==='DD'||s.type==='CG');});
  es.sort(function(a,b){return Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y);});
  var nH=g.done?es.length:(g.level>=3?3:2);
  es.forEach(function(s,i){s.role=i<nH?1:0;});
  if(isBoat)boat.detT=simT;
}
function stepGroup(g,dt){
  if(g.cv.alive){g.cx=g.cv.x;g.cy=g.cv.y;}else{g.cx+=Math.sin(g.course)*g.spd*dt;g.cy+=Math.cos(g.course)*g.spd*dt;}
  var d=g.datum;
  // the escorts work a datum for two and a half minutes; the carrier runs from it for the first eighty seconds
  if(d&&simT-d.t>150){g.datum=null;d=null;g.alert=0;g.ships.forEach(function(s){if(s.role===1)s.role=0;});}
  if(g.done){if(!d)g.ships.forEach(function(s){if(s.alive)s.role=3;});g.spd=22;return;}
  if(d&&simT-d.t<80){g.course=brgTo(d.x,d.y,g.cx,g.cy);g.spd=27;g.fled=true;}
  else{
    if(g.fled){g.fled=false;g.course=g.base+g.zig*26*DEG;g.zigT=simT+rnd(30,50);}
    g.spd=15;
    if(simT>g.zigT){                                              // the zig-zag: every leg throws the firing solution off
      g.zig=-g.zig;g.zigT=simT+rnd(46,76)/(1+0.08*(g.level-1));g.course=g.base+g.zig*rnd(20,34)*DEG;
      g.ships.forEach(function(s){s.sol*=0.55;});
      if(boat.lock&&boat.lock.g===g&&G.mode==='play')msg('TARGET ZIG - SOLUTION DEGRADED',1,2.6);
    }
  }
  // out of reach: the group has run clear, another one is found
  if(G.mode==='play'&&g===grp){
    var far=Math.hypot(g.cx-boat.x,g.cy-boat.y);
    if(far>9500){g.farT+=dt;if(g.farT>6){g.ships.forEach(function(s){if(s.alive)s.gone=true;});g.helos.forEach(function(h){h.gone=true;});
      msg('CONTACT LOST - THE GROUP HAS RUN CLEAR',1,3.5);G.nextT=simT+3;grp=null;}}else g.farT=0;
  }
}
function steerShip(s,want,spd,dt){
  var t=s.T,d=wrapPi(want-s.psi),rate=t.turn*DEG*(0.3+0.7*Math.min(1,Math.abs(s.spd)/12));
  s.yawRate+=(clamp(d*1.4,-rate,rate)-s.yawRate)*Math.min(1,dt*1.1);
  s.psi=wrapPi(s.psi+s.yawRate*dt);
  spd=Math.min(spd,s.vmax);s.spd+=clamp(spd-s.spd,-t.acc*1.6*dt,t.acc*dt);
  s.x+=Math.sin(s.psi)*s.spd*dt;s.y+=Math.cos(s.psi)*s.spd*dt;
  s.heel+=(clamp(s.yawRate*s.spd*0.05,-0.1,0.1)-s.heel)*Math.min(1,dt);
}
function dropPattern(s,d){
  // two charges rolled off the stern, the rest thrown by the projectors to land around the datum
  var n=5+(s.g.level>3?1:0),setD=d.zk?clamp(-d.z+gauss()*(8+24*(1-d.q)),18,240):[45,80,120,170][Math.floor(Math.random()*4)];
  for(var i=0;i<n;i++)charges.push({t0:simT+i*0.5,s:s,roll:i<2,side:i%2?1:-1,tx:d.x+gauss()*30,ty:d.y+gauss()*30,set:setD+gauss()*6,live:false,wet:false,x:0,y:0,z:0,vx:0,vy:0,vz:0,spin:rnd(0,6)});
  if(G.mode==='play'&&Math.hypot(s.x-boat.x,s.y-boat.y)<700){msg('DEPTH CHARGES IN THE WATER',2,2.6);sfx('alarm');}
}
function escortPing(s){
  var g=s.g,b=boat,lvl=1+0.07*(g.level-1),Ra=(s.role===1?1500:1100)*lvl;
  pings.push({x:s.x,y:s.y,t:simT,r:Ra,own:false});
  var d=Math.hypot(b.x-s.x,b.y-s.y,b.z),deep=-b.z>LAYER,f=(deep?0.36:1)*(b.under<24?0.72:1);
  if(G.mode==='play')sfx('eping',d);
  var best=0,bx=0,by=0,bz=0,isB=false;
  if(G.mode==='play'&&!b.dead&&d<Ra*f){best=1.05-d/(Ra*f);bx=b.x;by=b.y;bz=b.z;isB=true;}
  decoys.forEach(function(k){var dd=Math.hypot(k.x-s.x,k.y-s.y,k.z);if(dd<Ra*0.9){var q=0.7*(1-dd/Ra)+Math.random()*0.35;if(q>best){best=q;bx=k.x;by=k.y;bz=k.z;isB=false;}}});
  if(best>0){var e=(25+150*(1-Math.min(best,1)))*(deep?1.8:1);
    reportContact(g,bx+gauss()*e,by+gauss()*e,bz+gauss()*(8+30*(1-Math.min(best,1)))*(deep?2:1),Math.min(best,1),true,isB);
    if(isB)b.pingedT=simT;}
}
function sense(s,dt){
  var g=s.g,b=boat,lvl=1+0.07*(g.level-1);
  s.pingT-=dt;
  if(s.pingT<=0){s.pingT=s.role===1?rnd(3.6,4.8):rnd(15,22)/lvl;escortPing(s);}
  if(G.mode!=='play'||b.dead){s.sus=0;return;}
  var d=Math.hypot(b.x-s.x,b.y-s.y,b.z),deep=-b.z>LAYER,Rp=b.noise*42*lvl*(deep?0.33:1);
  if(d<Rp)s.sus+=dt*(1-d/Rp)*0.24;else s.sus-=dt*0.04;
  if(-b.z<9&&d<4500)s.sus+=dt*0.5;                                                // on the surface
  else if(b.mast>0.5&&-b.z<PD+4&&Math.abs(b.spd)>8&&d<900)s.sus+=dt*0.25;         // the feather behind the periscope
  s.sus=clamp(s.sus,0,1.2);
  if(s.sus>=1){s.sus=0.55;var e=120+260*clamp(d/Math.max(Rp,1),0,1);reportContact(g,b.x+gauss()*e,b.y+gauss()*e,b.z,0.35,false,true);}
}
function stepShip(s,dt){
  var g=s.g,want=s.psi,spd=0,d=g.datum,dx,dy,dist;
  if(!s.alive){
    if(s.wreck)return;
    s.sink+=dt;var k=s.sink/s.sinkDur,gz=groundH(s.x,s.y)+s.T.draft*0.4;
    s.spd*=Math.exp(-dt*0.3);s.x+=Math.sin(s.psi)*s.spd*dt;s.y+=Math.cos(s.psi)*s.spd*dt;
    s.pitch+=(s.pitchT-s.pitch)*Math.min(1,dt*0.12);s.roll+=(s.rollT-s.roll)*Math.min(1,dt*0.1);s.heel*=0.98;
    s.z-=dt*(k<1?0.3+k*k*3.3:6.5);
    if(s.z<gz){s.z=gz;s.wreck=true;s.pitch*=0.4;}
    if(s.z>-70&&camNear(s.x,s.y,1500)>0){
      if(Math.random()<dt*26){var a=rnd(-0.5,0.5)*s.T.L,o=rnd(-0.5,0.5)*s.T.B;
        spawn(4,s.x+Math.sin(s.psi)*a+Math.cos(s.psi)*o,s.y+Math.cos(s.psi)*a-Math.sin(s.psi)*o,Math.min(-1,s.z+rnd(0,s.T.top)),rnd(-1,1),rnd(-1,1),rnd(3,8),rnd(2,5),rnd(0.8,2.6),0,1.5,0.4);}
      if(k>0.3&&s.z>-40&&Math.random()<dt*9){a=rnd(-0.45,0.45)*s.T.L;fxSplash(s.x+Math.sin(s.psi)*a,s.y+Math.cos(s.psi)*a,rnd(0.8,2));}
    }
  }else{
    if(s.role===3){want=brgTo(boat.x,boat.y,s.x,s.y);spd=30;if(Math.hypot(s.x-boat.x,s.y-boat.y)>7500)s.gone=true;}
    else if(s.role===1&&d){
      dx=d.x-s.x;dy=d.y-s.y;dist=Math.hypot(dx,dy);
      if(s.run>0){s.run-=dt;spd=24;want=s.psi;}
      else{
        // run in on the datum; fire the pattern as it comes abeam, even if the pass is a little wide
        var fw=dx*Math.sin(s.psi)+dy*Math.cos(s.psi);
        want=Math.atan2(dx,dy);spd=dist>500?31:(dist>220?22:15);
        if(dist<150&&fw<35){if(simT-s.dcT>11&&simT-d.t<45&&d.q>0.2){dropPattern(s,d);s.dcT=simT;s.run=9;}else s.run=6;}
      }
    }else if(s===g.cv){want=g.course;spd=g.spd;}
    else{
      // hold station: close the cross-track error with a small heading offset and the rest with the engines
      var st=stationOf(s),c=g.course;dx=st[0]-s.x;dy=st[1]-s.y;
      var along=dx*Math.sin(c)+dy*Math.cos(c),crs=dx*Math.cos(c)-dy*Math.sin(c);
      want=c+clamp(crs/260,-0.7,0.7);spd=g.spd+clamp(along/22,-7,15);
    }
    steerShip(s,want,spd,dt);
    if((s.type==='DD'||s.type==='CG')&&s.role!==3)sense(s,dt);
    // fires where she was hit, haze from the funnels otherwise
    if(camNear(s.x,s.y,5000)>0){
      var bs=shipBasis(s),o2=shipPos(s);s.emit+=dt;
      if(s.hits.length){
        for(var i=0;i<s.hits.length;i++){var h=s.hits[i],p=toWorld(o2,bs,[h[0]+rnd(-9,9),h[1]*0.5+rnd(-4,4),s.T.top*0.5+rnd(-2,4)]);
          if(Math.random()<dt*15)spawn(1,p[0],p[1],p[2],rnd(-2,2)+WINDX,rnd(-2,2)+WINDY,rnd(6,13),rnd(0.9,1.8),rnd(6,13),0.8,-1,0.5);
          if(Math.random()<dt*9)spawn(s.type==='AO'?9:(Math.random()<0.5?9:2),p[0],p[1],p[2]+6,rnd(-1.5,1.5)+WINDX*2,rnd(-1.5,1.5)+WINDY*2,rnd(7,12),rnd(4.5,7),rnd(5,9),1.3,0,0.12);
          if(Math.random()<dt*2)spawn(3,p[0],p[1],p[2],rnd(-9,9),rnd(-9,9),rnd(8,22),rnd(0.8,1.6),1.2,0,-14,0.2);}
      }else if(s.emit>0.45){s.emit=0;var fx=s.type==='CV'?[-17,-34,46]:(s.type==='AO'?[-81,0,35.5]:(s.type==='CG'?[-5,0,20.5]:[-3,0,18])),q=toWorld(o2,bs,fx);
        spawn(2,q[0],q[1],q[2],rnd(-1,1)+WINDX*1.5,rnd(-1,1)+WINDY*1.5,rnd(2,4),rnd(2.5,4),rnd(3,5),1.6,0,0.1);}
    }
  }
  // the wake: a ribbon of points dropped astern
  s.trailD+=Math.abs(s.spd)*dt;
  if(s.trailD>14&&s.z>-3){s.trailD=0;var hl=s.T.L*0.47;s.trail.push({x:s.x-Math.sin(s.psi)*hl,y:s.y-Math.cos(s.psi)*hl,dx:Math.sin(s.psi),dy:Math.cos(s.psi),t:simT,k:clamp(s.spd/16,0.2,1.4)});}
  while(s.trail.length&&simT-s.trail[0].t>24)s.trail.shift();
}

// ---------- the helicopter: dash, hover, dip, listen
function heloPick(h){
  var g=h.g,d=g.datum;
  if(d&&simT-d.t<80){h.tx=d.x+rnd(-380,380);h.ty=d.y+rnd(-380,380);}
  else{var a=rnd(700,2500),o=rnd(-1500,1500),c=g.course;h.tx=g.cx+Math.sin(c)*a+Math.cos(c)*o;h.ty=g.cy+Math.cos(c)*a-Math.sin(c)*o;}
  h.dipD=h.dipD>100?40:150;h.state=0;
}
function stepHelo(h,dt){
  var g=h.g,dx=h.tx-h.x,dy=h.ty-h.y,d=Math.hypot(dx,dy),tz=55,tvx=0,tvy=0;
  h.rot+=dt*26;
  if(g.done&&!g.datum){h.state=5;}
  if(h.state===5){var a=brgTo(boat.x,boat.y,h.x,h.y);tvx=Math.sin(a)*60;tvy=Math.cos(a)*60;if(Math.hypot(h.x-boat.x,h.y-boat.y)>7000)h.gone=true;}
  else if(h.state===0){var sp=Math.min(62,d*0.5+4);tvx=dx/(d||1)*sp;tvy=dy/(d||1)*sp;if(d<14){h.state=1;}}
  else{
    tz=22;tvx=dx*0.4;tvy=dy*0.4;
    var dep=Math.min(h.dipD,-groundH(h.x,h.y)-8);
    if(h.state===1){if(h.z<25){h.state=2;}}
    else if(h.state===2){h.cable=Math.min(h.cable+dt*16,h.z+dep);if(h.cable>=h.z+dep){h.state=3;h.t=simT;h.pingT=0.5;fxSplash(h.x,h.y,0.8);}}
    else if(h.state===3){
      h.pingT-=dt;
      if(h.pingT<=0){h.pingT=3;
        var lvl=1+0.07*(g.level-1),Ra=1250*lvl,b=boat,sz=-dep;pings.push({x:h.x,y:h.y,t:simT,r:Ra,own:false});
        var dd=Math.hypot(b.x-h.x,b.y-h.y,b.z-sz),f=((dep>LAYER)===(-b.z>LAYER))?1:0.3;
        if(G.mode==='play'){sfx('eping',dd);
          if(!b.dead&&dd<Ra*f){var q=1.05-dd/(Ra*f),e=40+160*(1-q);reportContact(g,b.x+gauss()*e,b.y+gauss()*e,b.z+gauss()*12,Math.min(q,1),true,true);b.pingedT=simT;}}
      }
      if(simT-h.t>10)h.state=4;
    }
    else if(h.state===4){h.cable=Math.max(0,h.cable-dt*20);if(h.cable<=0)heloPick(h);}
    if(h.z<30&&Math.random()<dt*20){var an=rnd(0,TAU);spawn(0,h.x+Math.cos(an)*11,h.y+Math.sin(an)*11,0.3,Math.cos(an)*9,Math.sin(an)*9,rnd(1,3),rnd(0.5,0.9),rnd(1.2,2.4),0.6,-9,0.5);}
  }
  var ax=clamp((tvx-h.vx)*1.2,-14,14),ay=clamp((tvy-h.vy)*1.2,-14,14);
  h.vx+=ax*dt;h.vy+=ay*dt;h.x+=h.vx*dt;h.y+=h.vy*dt;h.z+=clamp((tz-h.z)*0.8,-9,9)*dt;
  var v=Math.hypot(h.vx,h.vy);
  if(v>3)h.psi+=wrapPi(Math.atan2(h.vx,h.vy)-h.psi)*Math.min(1,dt*2.5);
  var fa=ax*Math.sin(h.psi)+ay*Math.cos(h.psi),la=-ax*Math.cos(h.psi)+ay*Math.sin(h.psi);
  h.pitch+=(clamp(-fa*0.022-v*0.0022,-0.4,0.3)-h.pitch)*Math.min(1,dt*2);h.roll+=(clamp(-la*0.03,-0.4,0.4)-h.roll)*Math.min(1,dt*2);
}

// ============================================================ weapons
function stepCharges(dt){
  for(var i=0;i<charges.length;i++){
    var c=charges[i];
    if(!c.live){
      if(simT<c.t0)continue;
      var s=c.s;if(!s.alive){charges.splice(i--,1);continue;}
      var bs=shipBasis(s),p=toWorld(shipPos(s),bs,[-s.T.L/2+3,c.side*4.5,s.T.HP2[1]+1.6]);
      c.x=p[0];c.y=p[1];c.z=p[2];c.live=true;
      if(c.roll){c.vx=Math.sin(s.psi)*s.spd*0.5;c.vy=Math.cos(s.psi)*s.spd*0.5;c.vz=2;}
      else{var tf=1.9,ddx=c.tx-c.x,ddy=c.ty-c.y,dr=Math.hypot(ddx,ddy),lim=Math.min(1,165/Math.max(dr,1));
        c.vx=ddx*lim/tf;c.vy=ddy*lim/tf;c.vz=4.9*tf-c.z/tf;}
      continue;
    }
    c.spin+=dt*4;
    if(!c.wet){c.vz-=9.8*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.z+=c.vz*dt;
      if(c.z<=0){c.wet=true;c.vx*=0.15;c.vy*=0.15;c.vz=-12.5;fxSplash(c.x,c.y,1.2);if(G.mode==='play')sfx('plop',Math.hypot(c.x-boat.x,c.y-boat.y,boat.z));}}
    else{
      c.x+=c.vx*dt;c.y+=c.vy*dt;c.z+=c.vz*dt;
      if(Math.random()<dt*8)spawn(4,c.x,c.y,c.z+1,rnd(-0.5,0.5),rnd(-0.5,0.5),2,rnd(1,2),rnd(0.3,0.7),0,1,0.5);
      if(-c.z>=c.set||c.z<=groundH(c.x,c.y)+1.5){
        fxCharge(c.x,c.y,c.z);
        var b=boat,r=Math.hypot(c.x-b.x,c.y-b.y,c.z-b.z),dm=r<26?rnd(27,37):(r<70?5+20*(1-(r-26)/44):(r<130?4*(1-(r-70)/60):0));
        if(G.mode==='play'){if(dm>0)hurt(dm,'DEPTH CHARGE');shake=Math.max(shake,clamp(1.6-r/160,0,1.3));sfx('dc',r);}
        for(var k=0;k<decoys.length;k++)if(Math.hypot(c.x-decoys[k].x,c.y-decoys[k].y,c.z-decoys[k].z)<45)decoys.splice(k--,1);
        charges.splice(i--,1);
      }
    }
  }
}
function aimBearing(){
  var b=boat;
  if(b.lock&&b.lock.alive)return brgTo(b.x,b.y,b.lock.x,b.lock.y);
  var v=tcam.act?tcam.prev:view;
  return v===2?scope.brg:(v===1?chase.sy:b.psi);
}
function fire(){
  var b=boat;
  if(G.mode!=='play'||b.dead)return false;
  var i=b.tubes.indexOf(0);
  if(i<0){msg('TUBES RELOADING',1,1.4);sfx('dry');return false;}
  var tgt=b.lock&&b.lock.alive?b.lock:null,aim=aimBearing(),guided=!!tgt&&tgt.sol>=1;
  // the fish leaves along the aim: it starts just clear of the hull on that bearing
  var rel=wrapPi(aim-b.psi),ext=1/Math.sqrt(sq(Math.cos(rel)/57)+sq(Math.sin(rel)/7));
  var t={x:b.x+Math.sin(aim)*(ext+7),y:b.y+Math.cos(aim)*(ext+7),z:b.z-1,psi:aim,aim0:aim,pit:0,spd:20,tgt:tgt,guided:guided,t0:simT,fuel:85,trail:[],trailD:0,alive:true,tube:i,hit:null,endT:0};
  torps.push(t);b.tubes[i]=9;b.trans=Math.max(b.trans,26);b.fired++;
  for(var k=0;k<14;k++)spawn(4,t.x+rnd(-2,2),t.y+rnd(-2,2),t.z+rnd(-2,2),rnd(-2,2),rnd(-2,2),rnd(1,4),rnd(1.5,3),rnd(0.6,1.8),0,1.5,0.6);
  sfx('fire');
  msg(guided?'TUBE '+(i+1)+' FIRED - RUNNING ON THE '+tgt.T.name:(tgt?'TUBE '+(i+1)+' FIRED - NO SOLUTION, RUNNING STRAIGHT':'TUBE '+(i+1)+' FIRED ON BEARING '+pad(deg360(aim),3)),0,2.6);
  // the launch is heard: escorts in earshot get a rough datum
  groups.forEach(function(g){var near=false;g.ships.forEach(function(s){if(s.alive&&(s.type==='DD'||s.type==='CG')&&Math.hypot(s.x-b.x,s.y-b.y)<4200)near=true;});
    if(near&&!g.datum)reportContact(g,b.x+gauss()*330,b.y+gauss()*330,b.z,0.3,false,true);});
  if(tcam.on){if(!tcam.act){tcam.act=true;tcam.prev=view;tcam.torp=t;tcam.slowDone=false;tcam.hold=0;tcam.cut=true;tcam.salvo=[];
      var sd=-Math.cos(aim)*SUN[0]+Math.sin(aim)*SUN[1];tcam.side=sd>0?-1:1;}                 // look toward the low sun
    tcam.salvo.push(t);}
  return true;
}
function sinkShip(s){
  s.alive=false;s.sink=0;s.role=0;
  var fwd=0;s.hits.forEach(function(h){fwd+=h[0];});fwd/=Math.max(1,s.hits.length);
  s.pitchT=(fwd>=0?-1:1)*rnd(0.2,0.5);s.rollT=s.side*rnd(0.25,0.7);
  G.score+=s.T.tons;G.sunk++;
  msg(s.T.name+' '+s.num+' IS GOING DOWN  +'+s.T.tons+' TONS',3,4);
  if(boat.lock===s)boat.lock=null;
  var g=s.g;
  if(s===g.cv&&!g.done){g.done=simT;G.group++;G.nextT=simT+30;if(grp===g)grp=null;msg('CARRIER DOWN - GROUP '+g.level+' BROKEN',3,5);}
}
function torpHit(t,s,lx,ly){
  t.alive=false;t.hit=s;t.endT=clock;
  s.hp--;s.hits.push([clamp(lx,-s.T.L*0.42,s.T.L*0.42),ly>0?s.T.B*0.4:-s.T.B*0.4,2]);if(s.hits.length>3)s.hits.shift();
  s.vmax*=0.7;s.side=ly>0?1:-1;
  fxHit(t.x,t.y);boat.hits++;
  if(G.mode==='play'){
    if(s.hp<=0)sinkShip(s);else msg('HIT ON THE '+s.T.name+' '+s.num+' - '+s.hp+' MORE TO SINK HER',3,3.2);
    var g=s.g;if(!g.datum)reportContact(g,boat.x+gauss()*500,boat.y+gauss()*500,boat.z,0.25,false,true);
  }else if(s.hp<=0){s.alive=false;s.sink=0;s.pitchT=-0.3;s.rollT=0.4;}
  if(tcam.act&&tcam.torp===t&&!tcam.slowDone){tcam.slowDone=true;tcam.slow=1.25;}
}
function stepTorps(dt){
  for(var i=0;i<torps.length;i++){
    var t=torps[i],j,s;
    if(!t.alive){while(t.trail.length&&simT-t.trail[0].t>11)t.trail.shift();if(!t.trail.length&&tcam.torp!==t&&tcam.salvo.indexOf(t)<0)torps.splice(i--,1);continue;}
    t.spd=Math.min(55,t.spd+dt*16);t.fuel-=dt;
    if(t.tgt&&!t.tgt.alive){t.tgt=null;t.guided=false;}
    if((!t.guided||!t.tgt)&&!(t.blind>simT)){                       // its own seeker: the nearest ship in a cone ahead
      var best=760;
      for(j=0;j<ships.length;j++){s=ships[j];if(!s.alive)continue;var d=Math.hypot(s.x-t.x,s.y-t.y);
        if(d<best&&s!==t.tried&&Math.abs(wrapPi(brgTo(t.x,t.y,s.x,s.y)-t.psi))<0.85){best=d;t.tgt=s;t.guided=true;}}
    }
    // escorts tow a noisemaker: close in, a fish homing on one may be drawn off, and then runs on straight
    if(t.guided&&t.tgt&&t.tgt!==t.tried&&(t.tgt.type==='DD'||t.tgt.type==='CG')&&Math.hypot(t.tgt.x-t.x,t.tgt.y-t.y)<330){
      t.tried=t.tgt;
      if(Math.random()<Math.min(0.45,0.22+0.06*(t.tgt.g.level-1))){if(G.mode==='play')msg('TORPEDO DRAWN OFF BY '+t.tgt.T.name+' '+t.tgt.num+"'S DECOY",1,2.6);t.tgt=null;t.guided=false;t.blind=simT+5;}
    }
    // pure pursuit: the nose turns onto the target itself, never ahead of it
    if(t.guided&&t.tgt)t.psi=wrapPi(t.psi+clamp(wrapPi(brgTo(t.x,t.y,t.tgt.x,t.tgt.y)-t.psi),-dt*0.95,dt*0.95));
    var oz=t.z;t.z+=clamp(-4-t.z,-dt*14,dt*14);t.pit=Math.atan2((t.z-oz)/Math.max(dt,1e-4),t.spd);
    t.x+=Math.sin(t.psi)*t.spd*dt;t.y+=Math.cos(t.psi)*t.spd*dt;
    for(j=0;j<ships.length;j++){s=ships[j];if(!s.alive)continue;
      var dx=t.x-s.x,dy=t.y-s.y;if(Math.abs(dx)+Math.abs(dy)>s.T.L)continue;
      var lx=dx*Math.sin(s.psi)+dy*Math.cos(s.psi),ly=-dx*Math.cos(s.psi)+dy*Math.sin(s.psi);
      if(Math.abs(lx)<s.T.L/2+1&&Math.abs(ly)<s.T.B/2+1.5&&t.z>-s.T.draft-3.5){torpHit(t,s,lx,ly);break;}}
    if(!t.alive)continue;
    if(t.z<groundH(t.x,t.y)+1.5){t.alive=false;t.endT=clock;fxCharge(t.x,t.y,t.z);if(G.mode==='play')msg('TORPEDO STRUCK THE BOTTOM',1,2.2);continue;}
    if(t.fuel<=0){t.alive=false;t.endT=clock;if(G.mode==='play')msg('TORPEDO SPENT',1,2);continue;}
    t.trailD+=t.spd*dt;
    if(t.trailD>7){t.trailD=0;if(t.z>-14)t.trail.push({x:t.x,y:t.y,dx:Math.sin(t.psi),dy:Math.cos(t.psi),t:simT,k:1,z:t.z});while(t.trail.length&&simT-t.trail[0].t>11)t.trail.shift();}
    if(Math.random()<dt*34)spawn(4,t.x-Math.sin(t.psi)*5+rnd(-0.4,0.4),t.y-Math.cos(t.psi)*5+rnd(-0.4,0.4),t.z+rnd(-0.3,0.3),rnd(-0.6,0.6),rnd(-0.6,0.6),rnd(0.6,1.6),rnd(1.2,2.6),rnd(0.4,1),0,0.8,0.5);
  }
}
function dropDecoy(){
  var b=boat;if(G.mode!=='play'||b.dead)return;
  if(b.decoys<=0){msg('NO DECOYS LEFT',1,1.4);sfx('dry');return;}
  b.decoys--;decoys.push({x:b.x-Math.sin(b.psi)*40,y:b.y-Math.cos(b.psi)*40,z:b.z,t0:simT,spin:0});
  msg('DECOY AWAY  '+b.decoys+' LEFT',0,2);sfx('decoy');
}
function stepDecoys(dt){
  for(var i=0;i<decoys.length;i++){var k=decoys[i];k.z-=dt*1.1;k.spin+=dt*3;
    if(Math.random()<dt*26)spawn(4,k.x+rnd(-1,1),k.y+rnd(-1,1),k.z,rnd(-2,2),rnd(-2,2),rnd(1,4),rnd(1.5,3.5),rnd(0.4,1.4),0,1.5,0.6);
    if(simT-k.t0>38||k.z<groundH(k.x,k.y)+2)decoys.splice(i--,1);}
}
function ping(){
  var b=boat;if(G.mode!=='play'||b.dead)return;
  if(b.pingT>0){sfx('dry');return;}
  b.pingT=6;b.trans=Math.max(b.trans,45);pings.push({x:b.x,y:b.y,t:simT,r:5000,own:true});sfx('ping');
  var n=0;
  ships.forEach(function(s){if(s.alive&&Math.hypot(s.x-b.x,s.y-b.y)<5000){s.sol=Math.max(s.sol,0.7);n++;}});
  groups.forEach(function(g){var near=g.ships.some(function(s){return s.alive&&Math.hypot(s.x-b.x,s.y-b.y)<5200;});if(near)reportContact(g,b.x+gauss()*40,b.y+gauss()*40,b.z,0.9,true,true);});
  msg(n?'ACTIVE PING - '+n+' RETURNS - THEY HEARD THAT':'ACTIVE PING - NO RETURNS',n?2:0,2.8);
}
function lockables(){return ships.filter(function(s){return s.alive&&!s.gone&&Math.hypot(s.x-boat.x,s.y-boat.y)<9000;});}
function setLock(s){
  if(G.mode!=='play'||boat.dead)return;
  boat.lock=s;if(s){msg('LOCKED  '+s.T.name+' '+s.num,0,1.8);sfx('lock');}
}
function cycleLock(){
  var l=lockables();if(!l.length){setLock(null);return;}
  l.sort(function(a,b){return Math.hypot(a.x-boat.x,a.y-boat.y)-Math.hypot(b.x-boat.x,b.y-boat.y);});
  setLock(l[(l.indexOf(boat.lock)+1)%l.length]);
}
function stepLock(dt){
  var b=boat,L=b.lock;
  if(L&&(!L.alive||L.gone)){b.lock=null;L=null;}
  for(var i=0;i<ships.length;i++){var s=ships[i];if(!s.alive)continue;
    if(s===L){
      var d=Math.hypot(s.x-b.x,s.y-b.y),r=0.07*clamp(1-(d-1200)/3300,0.08,1);        // a solution comes quickly inside a mile, hardly at all beyond two
      if(view===2&&!tcam.act&&b.z+11.5+b.mast*8.5>1&&Math.abs(wrapPi(brgTo(b.x,b.y,s.x,s.y)-scope.brg))<0.12)r*=2.6;       // eyes on the target
      if(Math.abs(b.spd)>20)r*=0.5;
      if(-b.z>LAYER)r*=0.45;
      var was=s.sol;s.sol=Math.min(1,s.sol+r*dt);
      if(was<1&&s.sol>=1){msg('FIRING SOLUTION READY',3,2.2);sfx('ready');}
    }else s.sol=Math.max(0,s.sol-dt*0.012);
  }
}

// ---------- fish: a few schools that stay near the camera when it is under water
var fish=[],schools=[];
function stepFish(dt){
  var under=cam.p[2]<0,i;
  if(!under){schools.length=0;return;}
  for(i=0;i<schools.length;i++){var s=schools[i];s.a+=dt*s.w;s.x+=Math.cos(s.a)*s.v*dt;s.y+=Math.sin(s.a)*s.v*dt;
    if(Math.hypot(s.x-cam.p[0],s.y-cam.p[1],s.z-cam.p[2])>230)schools.splice(i--,1);}
  if(schools.length<5&&cam.p[2]>-140&&Math.random()<dt*1.5){
    var a=Math.atan2(cam.F[1],cam.F[0])+rnd(-1.1,1.1),r=rnd(60,170),x=cam.p[0]+Math.cos(a)*r,y=cam.p[1]+Math.sin(a)*r;
    var z=clamp(cam.p[2]+rnd(-28,22),groundH(x,y)+5,-5),n=Math.floor(rnd(14,34)),o=[];
    for(i=0;i<n;i++)o.push([rnd(-9,9),rnd(-9,9),rnd(-4,4),rnd(0,TAU)]);
    schools.push({x:x,y:y,z:z,a:rnd(0,TAU),w:rnd(-0.25,0.25),v:rnd(3,7),o:o,c:1+Math.floor(rnd(0,3)),sz:rnd(0.7,1.5)});
  }
}

// ============================================================ one step of the world
function newGame(){
  ships.length=0;helos.length=0;torps.length=0;charges.length=0;decoys.length=0;blasts.length=0;pings.length=0;groups.length=0;P.n=0;G.msgs.length=0;
  G.score=0;G.group=0;G.sunk=0;G.mode='play';G.nextT=0;
  var st=pickStart();resetBoat(st[0],st[1],rnd(0,TAU));
  tcam.act=false;tcam.slow=0;tcam.salvo=[];view=1;chase.sy=boat.psi;scope.brg=boat.psi;
  spawnGroup(true);
  msg('CARRIER GROUP  BEARING '+pad(deg360(brgTo(boat.x,boat.y,grp.cx,grp.cy)),3)+'  RANGE '+Math.round(Math.hypot(grp.cx-boat.x,grp.cy-boat.y)/100)*100+' M',0,6);
}
function simulate(dtReal){
  clock+=dtReal;
  if(tcam.slow>0){tcam.slow-=dtReal;tscale=tcam.slow>0.35?0.2:lerp(1,0.2,Math.max(0,tcam.slow)/0.35);}else tscale=1;
  var dt=dtReal*tscale,i;simT+=dt;
  stepBoat(dt);
  for(i=0;i<groups.length;i++)stepGroup(groups[i],dt);
  for(i=0;i<ships.length;i++)stepShip(ships[i],dt);
  for(i=0;i<helos.length;i++)stepHelo(helos[i],dt);
  stepTorps(dt);stepCharges(dt);stepDecoys(dt);stepLock(dt);stepParticles(dt);stepFish(dt);
  for(i=0;i<ships.length;i++)if(ships[i].gone){var s=ships[i];if(boat.lock===s)boat.lock=null;ships.splice(i--,1);}
  var wk=0;for(i=ships.length-1;i>=0;i--)if(ships[i].wreck&&++wk>5)ships.splice(i,1);            // keep the five newest wrecks
  for(i=0;i<helos.length;i++)if(helos[i].gone)helos.splice(i--,1);
  for(i=0;i<groups.length;i++){var g=groups[i];if(g!==grp&&!g.ships.some(function(q){return ships.indexOf(q)>=0&&q.alive;})&&!g.datum){g.helos.forEach(function(h){h.gone=true;});groups.splice(i--,1);}}
  while(blasts.length>6)blasts.shift();
  for(i=0;i<blasts.length;i++)if(simT-blasts[i].t>16)blasts.splice(i--,1);
  for(i=0;i<pings.length;i++)if(simT-pings[i].t>3.2)pings.splice(i--,1);
  if(!grp&&G.mode!=='dead'&&G.nextT&&simT>G.nextT){G.nextT=0;spawnGroup(false);if(G.mode==='play')boat.decoys=Math.min(6,boat.decoys+2);}
  flash=Math.max(0,flash-dtReal*2.2);shake=Math.max(0,shake-dtReal*1.6);
}
