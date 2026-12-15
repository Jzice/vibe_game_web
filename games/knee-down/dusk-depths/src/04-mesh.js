
// ============================================================ meshes (built from code, flat faces)
// local axes: x forward, y to port, z up; z = 0 is the waterline of a ship and the axis of the boat
function MB(){
  var V=[],TF=null;
  function face(pts,mat,cen){
    if(TF){pts=pts.map(TF);if(cen)cen=TF(cen);}
    var n=[0,0,0],c=[0,0,0],k=pts.length;
    for(var i=0;i<k;i++){var a=pts[i],b=pts[(i+1)%k];
      n[0]+=(a[1]-b[1])*(a[2]+b[2]);n[1]+=(a[2]-b[2])*(a[0]+b[0]);n[2]+=(a[0]-b[0])*(a[1]+b[1]);
      c[0]+=a[0]/k;c[1]+=a[1]/k;c[2]+=a[2]/k;}
    var l=Math.hypot(n[0],n[1],n[2]);if(l<1e-7)return;
    n=[n[0]/l,n[1]/l,n[2]/l];
    if(cen&&dot(n,vsub(c,cen))<0)n=[-n[0],-n[1],-n[2]];
    for(var j=1;j<k-1;j++){var t=[pts[0],pts[j],pts[j+1]];
      for(var q=0;q<3;q++)V.push(t[q][0],t[q][1],t[q][2],n[0],n[1],n[2],mat);}
  }
  function cen(r){var c=[0,0,0];r.forEach(function(p){c[0]+=p[0]/r.length;c[1]+=p[1]/r.length;c[2]+=p[2]/r.length;});return c;}
  // rings: arrays of points; mats: one material, one per segment, or a function of (segment, side)
  function loft(rings,mats,capA,capB){
    for(var k=0;k<rings.length-1;k++){
      var a=rings[k],b=rings[k+1],c=mix3(cen(a),cen(b),0.5),n=a.length;
      for(var i=0;i<n;i++){var m=typeof mats==='function'?mats(k,i):(Array.isArray(mats)?mats[k]:mats);
        face([a[i],a[(i+1)%n],b[(i+1)%n],b[i]],m,c);}
    }
    var mid=mix3(cen(rings[0]),cen(rings[rings.length-1]),0.5);
    if(capA!=null)face(rings[0],capA,mid);
    if(capB!=null)face(rings[rings.length-1],capB,mid);
  }
  function box(x0,x1,y0,y1,z0,z1,m,mt){
    var c=[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2];
    var p=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
    face([p[0],p[1],p[2],p[3]],m,c);face([p[4],p[5],p[6],p[7]],mt==null?m:mt,c);
    face([p[0],p[1],p[5],p[4]],m,c);face([p[2],p[3],p[7],p[6]],m,c);face([p[1],p[2],p[6],p[5]],m,c);face([p[3],p[0],p[4],p[7]],m,c);
  }
  function prism(poly,z0,z1,mTop,mSide,mBot){
    var a=poly.map(function(p){return [p[0],p[1],z0];}),b=poly.map(function(p){return [p[0],p[1],z1];});
    loft([a,b],mSide,mBot==null?mSide:mBot,mTop);
  }
  function tube(p0,p1,r0,r1,n,m,capA,capB){
    var ax=norm(vsub(p1,p0)),ref=Math.abs(ax[2])>0.9?[1,0,0]:[0,0,1],u=norm(cross(ax,ref)),w=cross(ax,u),ra=[],rb=[];
    for(var i=0;i<n;i++){var a=(i+0.5)/n*TAU,c=Math.cos(a),s=Math.sin(a);
      ra.push([p0[0]+(u[0]*c+w[0]*s)*r0,p0[1]+(u[1]*c+w[1]*s)*r0,p0[2]+(u[2]*c+w[2]*s)*r0]);
      rb.push([p1[0]+(u[0]*c+w[0]*s)*r1,p1[1]+(u[1]*c+w[1]*s)*r1,p1[2]+(u[2]*c+w[2]*s)*r1]);}
    loft([ra,rb],m,capA===undefined?m:capA,capB===undefined?m:capB);
  }
  // a faceted lump: a sphere of rings, optionally squashed (sz) and roughened (jit)
  function ball(c,r,m,n,sz,jit,seed){
    n=n||6;sz=sz==null?1:sz;var rings=[],lat=[-1.25,-0.62,0,0.62,1.25];
    lat.forEach(function(l,li){var ring=[];
      for(var i=0;i<n;i++){var a=(i+(li&1)*0.5)/n*TAU,k=jit?1+((ih(i,li,seed||1)&255)/255-0.5)*jit:1,rr=Math.cos(l)*r*k;
        ring.push([c[0]+Math.cos(a)*rr,c[1]+Math.sin(a)*rr,c[2]+Math.sin(l)*r*sz*k]);}
      rings.push(ring);});
    loft(rings,m,m,m);
  }
  function at(fn,body){var o=TF;TF=o?function(p){return o(fn(p));}:fn;body();TF=o;}
  return {V:V,face:face,loft:loft,box:box,prism:prism,tube:tube,ball:ball,at:at,data:function(){return new Float32Array(V);}};
}
function place(x,y,z,yaw,s){s=s||1;var c=Math.cos(yaw||0),sn=Math.sin(yaw||0);return function(p){return [x+(p[0]*c-p[1]*sn)*s,y+(p[0]*sn+p[1]*c)*s,z+p[2]*s];};}
function rotX(a){var c=Math.cos(a),s=Math.sin(a);return function(p){return [p[0],p[1]*c-p[2]*s,p[1]*s+p[2]*c];};}
// a ship's hull from stations: [x, half beam at deck, half beam at the waterline, deck height, keel depth]
function hull(B,st,mSide,mDeck){
  B.loft(st.map(function(s){var x=s[0],bd=s[1],bw=s[2],zd=s[3],zk=s[4];
    return [[x,bd,zd],[x,bw,1.2],[x,bw*0.93,zk*0.55],[x,bw*0.55,zk],[x,-bw*0.55,zk],[x,-bw*0.93,zk*0.55],[x,-bw,1.2],[x,-bd,zd]];}),
    function(k,i){return i===7?mDeck:mSide;},mSide,mSide);
}
function hexRing(S,B,m,capA,capB){
  B.loft(S.map(function(s){var x=s[0],w=s[1],zt=s[2],zb=s[3],zm=(zt+zb)/2;
    return [[x,-0.5*w,zt],[x,0.5*w,zt],[x,w,zm],[x,0.5*w,zb],[x,-0.5*w,zb],[x,-w,zm]];}),m,capA,capB);
}
function jetMini(B){
  hexRing([[8.2,0.06,1.7,1.5],[6,0.6,2.4,1.2],[3,0.95,2.7,1.0],[-3,1.2,2.6,1.0],[-7.5,0.95,2.3,1.2]],B,4,null,3);
  B.box(3.2,5.6,-0.42,0.42,2.5,3.1,19);
  B.prism([[2,1],[-4.6,5.6],[-6.2,5.6],[-6,1]],1.6,1.86,4,4);B.prism([[2,-1],[-4.6,-5.6],[-6.2,-5.6],[-6,-1]],1.6,1.86,4,4);
  B.prism([[-5,0.9],[-7.8,3.2],[-8.6,3.2],[-7.8,0.9]],1.9,2.1,4,4);B.prism([[-5,-0.9],[-7.8,-3.2],[-8.6,-3.2],[-7.8,-0.9]],1.9,2.1,4,4);
  B.box(-7.6,-5,0.75,0.95,2.3,4.7,4);B.box(-7.6,-5,-0.95,-0.75,2.3,4.7,4);
  B.box(2.6,3,-0.15,0.15,0,1.2,3);B.box(-3.4,-3,-1.3,-1.1,0,1.2,3);B.box(-3.4,-3,1.1,1.3,0,1.2,3);
}
function screws(B,x,ys,z,r){ys.forEach(function(y){B.tube([x,y,z],[x-0.5,y,z],r,r,8,13);B.tube([x+9,y,z+0.9],[x,y,z],0.3,0.3,5,3);B.box(x-6.5,x-2.5,y-0.25,y+0.25,z-r,z+r+1.6,0);});}
function buildCarrier(){
  var B=MB();
  hull(B,[[-166,16,14,19,-5],[-160,19,17,19,-9],[-120,20,19.5,19,-11],[0,20,20,19,-11],[92,20,19,19,-11],[132,16,12.5,19,-10.5],[154,8.5,4.6,19,-9],[166,2.6,0.3,19,-4]],0,3);
  B.tube([150,0,-7.2],[171,0,-7.4],3.3,1.1,8,0);
  // sponsons under the overhang, then the flight deck in three convex plates
  B.box(-112,72,19.5,35,11.5,19.5,0);B.box(-102,60,-35,-19.5,11.5,19.5,0);
  B.box(72,104,19.5,27,13,19.5,0);B.box(60,100,-27,-19.5,13,19.5,0);
  B.prism([[166,-13],[166,13],[104,30],[-150,30],[-164,22],[-164,-22],[-150,-30],[104,-30]],19.5,21,1,3);
  B.prism([[104,30],[72,39],[-48,46],[-112,44],[-146,30]],19.5,21,1,3);
  B.prism([[66,-30],[-104,-30],[-96,-40],[58,-40]],19.5,21,1,3);
  B.box(-150,100,30,31.4,17.6,18.4,3);B.box(-150,-104,-31.4,-30,17.6,18.4,3);B.box(66,104,-31.4,-30,17.6,18.4,3);
  B.box(-166.4,-165.8,-12,12,9,16,19);
  // island
  B.box(-36,2,-39.5,-28.5,21,29,2);
  B.box(-33,-1,-39.2,-28.8,29,32.6,9);
  B.box(-31,-4,-38.6,-29.4,32.6,36,2);
  B.box(-27,-9,-38.2,-30,36,38.8,9);
  B.box(-25,-11,-37.6,-30.6,38.8,40.2,2);
  B.box(-22,-13,-36.8,-31.2,40.2,45.5,3);B.box(-22.5,-12.5,-37.2,-30.8,43.4,44.3,12);
  B.tube([-6,-34,36],[-6,-34,60],1.0,0.4,6,3);
  B.box(-6.6,-5.4,-42,-26,50,50.7,3);B.box(-6.6,-5.4,-39,-29,55,55.6,3);B.box(-8.5,-3.5,-36,-32,46,47,3);
  B.ball([-6,-34,61.4],1.6,6);B.box(-6.3,-5.7,-34.3,-33.7,63,63.7,21);
  B.box(-31,-30.2,-38,-30,41,47.5,3);B.tube([-30.6,-34,40.2],[-30.6,-34,44],0.5,0.5,5,3);
  B.ball([-1,-31.5,37.6],1.8,6);B.ball([-33,-36.5,34],1.5,6);
  B.box(-20,-19.2,-27,-26.2,29.4,30.2,22);B.box(-20,-19.2,-41.6,-40.8,29.4,30.2,23);
  B.ball([150,-15.5,22.2],1.4,6);B.ball([-158,20,22.2],1.4,6);B.ball([-158,-20,22.2],1.4,6);
  // crash crane and tractors
  B.box(-46,-40,-36.5,-33,21,24.4,12);B.tube([-43,-34.5,24],[-34,-33,31],0.5,0.35,5,12);
  B.box(60,63,-9.8,-8.2,21,22.3,12);B.box(-20,-17,10,11.6,21,22.3,12);B.box(-118,-115,-10,-8.4,21,22.3,12);
  // the air wing, parked
  [[128,-20,0.5],[114,-22,0.5],[100,-23,0.5],[86,-24,0.5],[52,-24,0.6],[38,-24,0.6],[-52,-24,0.6],[-66,-24,0.6],[-80,-24,0.6],
   [-96,38,-0.5],[-82,40,-0.5],[-68,41,-0.5],[-150,-17,0.3],[-150,-4,0.2],[98,7,0]].forEach(function(s){B.at(place(s[0],s[1],21,s[2]),function(){jetMini(B);});});
  screws(B,-146,[-11,-4,4,11],-8.6,3.1);
  return B;
}
function escortBits(B,xs,deck){
  // depth charge racks with charges in them, and the screws
  [4.5,-4.5].forEach(function(y){B.box(xs,xs+6.5,y-0.9,y+0.9,deck,deck+0.5,3);for(var i=0;i<4;i++)B.tube([xs+0.9+i*1.55,y-0.8,deck+1.15],[xs+0.9+i*1.55,y+0.8,deck+1.15],0.62,0.62,6,3);});
  screws(B,xs+11,[-3.2,3.2],-5.2,2.1);
}
function buildDestroyer(){
  var B=MB();
  hull(B,[[-77,8.2,7.4,6.6,-4.2],[-71,9.3,8.7,6.6,-5.8],[-30,9.6,9.4,6.6,-6.3],[8,9.5,9.0,7.4,-6.3],[38,8.4,6.4,9.2,-6.1],[60,5,2.6,10.6,-5.5],[78,1.1,0.15,11.8,-2.4]],0,1);
  B.tube([58,0,-6.2],[73,0,-6.4],2.3,1.0,8,0);
  B.box(43,50,-2.4,2.4,9.4,12,2);B.tube([50,0,11.1],[60,0,11.9],0.32,0.26,6,3);
  B.box(30,40,-3.6,3.6,8.6,9.5,3);
  B.box(6,28,-8,8,7.2,13.6,2);B.box(9,27,-7.6,7.6,13.6,16.6,9);B.box(10,25,-6.4,6.4,16.6,18.4,2);
  B.box(27.9,28.3,-6,-1.6,9.2,13,3);B.box(27.9,28.3,1.6,6,9.2,13,3);
  B.tube([15,0,18.4],[13,0,35],1.5,0.35,4,3);
  B.box(12.6,13.8,-6,6,26,26.6,3);B.box(12.8,13.6,-3.6,3.6,30.5,31,3);B.ball([13,0,36],1.1,6);B.box(12.7,13.3,-0.3,0.3,37.1,37.7,21);
  B.box(16,18,-1.6,1.6,21,24.5,3);B.ball([20,0,19.9],1.5,6);
  B.box(19,19.8,8,8.7,14,14.8,22);B.box(19,19.8,-8.7,-8,14,14.8,23);
  B.box(-8,2,-3.4,3.4,7.2,16.5,2);B.box(-7.4,1.4,-2.9,2.9,16.5,17.6,3);
  B.box(-28,-18,-3.4,3.4,7,15.5,2);B.box(-27.4,-18.6,-2.9,2.9,15.5,16.6,3);
  B.box(-36,6,-7.2,7.2,6.9,10.4,2);
  [[-14,-9,11.2],[-34,-30,10.9]].forEach(function(r){[7.6,-7.6].forEach(function(y){B.tube([r[0],y,r[2]],[r[1],y,r[2]],0.6,0.6,6,5);});});
  [8.5,-8.5].forEach(function(y){B.tube([-4,y,7.9],[2,y,7.9],0.45,0.45,6,3);B.tube([-4,y,8.8],[2,y,8.8],0.45,0.45,6,3);});
  B.box(-52,-36,-7.6,7.6,6.7,13.2,2);B.box(-52.3,-52,-5.2,5.2,6.9,12.2,19);B.ball([-44,0,14.4],1.5,6);
  B.box(-76.6,-76,-0.3,0.3,6.6,8.2,21);
  escortBits(B,-77,6.6);
  return B;
}
function buildCruiser(){
  var B=MB();
  hull(B,[[-86,8,7.2,7.2,-4.6],[-79,9,8.5,7.2,-6.2],[-30,9.4,9.2,7.2,-6.8],[14,9.3,8.8,8,-6.8],[46,8,6,9.8,-6.6],[68,4.6,2.4,11.2,-6],[87,1,0.15,12.6,-2.6]],0,1);
  B.tube([66,0,-6.6],[82,0,-6.8],2.5,1.0,8,0);
  B.box(50,57,-2.6,2.6,10.3,13,2);B.tube([57,0,12],[68,0,12.9],0.36,0.28,6,3);
  B.box(-66,-59,-2.6,2.6,7.2,10,2);B.tube([-66,0,9],[-76,0,9.8],0.36,0.28,6,3);
  B.box(36,47,-4,4,9.3,10.3,3);B.box(-57,-46,-4,4,7.2,8.4,3);
  B.box(4,34,-8.4,8.4,7.8,16,2);B.box(8,32,-8,8,16,19.4,9);B.box(8,30,-7,7,19.4,23,2);B.box(10,26,-5,5,23,25,2);
  B.box(34,34.4,-7,-2,10,15,3);B.box(34,34.4,2,7,10,15,3);B.box(12,18,8.4,8.8,10,15,3);B.box(12,18,-8.8,-8.4,10,15,3);
  B.tube([18,0,25],[16,0,41],1.6,0.4,4,3);B.box(15.6,16.8,-6.5,6.5,31,31.6,3);B.box(15.8,16.6,-4,4,36,36.5,3);B.ball([16,0,42],1.2,6);B.box(15.7,16.3,-0.3,0.3,43.2,43.8,21);
  B.box(22,23,8,8.7,17,17.8,22);B.box(22,23,-8.7,-8,17,17.8,23);
  B.ball([28,0,26.4],1.7,6);
  B.box(-10,0,-3.6,3.6,7.4,19,2);B.box(-9.4,-0.6,-3.1,3.1,19,20.2,3);
  B.box(-26,-17,-3.6,3.6,7.4,18,2);B.box(-25.4,-17.6,-3.1,3.1,18,19.2,3);
  B.box(-30,6,-7,7,7.2,11,2);
  B.box(-46,-28,-8,8,7.2,15,2);B.box(-44,-30,-7,7,15,18,2);
  B.tube([-37,0,18],[-38,0,32],1.3,0.35,4,3);B.box(-38.6,-37.4,-5,5,26,26.6,3);B.box(-40,-36,-1.4,1.4,20,23,3);B.ball([-33,0,19.6],1.5,6);
  [[-6,-1,11.8],[-22,-17,11.8],[10,15,16.6]].forEach(function(r){[7.4,-7.4].forEach(function(y){B.tube([r[0],y,r[2]],[r[1],y,r[2]],0.6,0.6,6,5);});});
  B.box(-85.6,-85,-0.3,0.3,7.2,8.8,21);
  escortBits(B,-86,7.2);
  return B;
}
function buildOiler(){
  var B=MB(),x;
  hull(B,[[-103,12.5,11.5,9,-6.5],[-96,14.6,14,9,-9],[-60,15,15,9,-9.6],[66,15,15,9,-9.6],[90,10.5,7,10.6,-9],[103,2,0.3,12.4,-4]],0,1);
  B.tube([90,0,-7],[107,0,-7.2],2.8,1,8,0);
  B.box(-94,-64,-13.4,13.4,9,15.6,2);B.box(-92,-66,-12.4,12.4,15.6,21.6,2);B.box(-91,-68,-13,13,21.6,25,9);B.box(-90,-70,-11,11,25,26.4,2);
  B.box(-86,-77,-4.2,4.2,26.4,35,3);B.box(-86.5,-76.5,-4.6,4.6,30.6,32.4,12);
  B.tube([-72,0,26.4],[-72,0,40],0.8,0.3,5,3);B.box(-72.5,-71.5,-6,6,34,34.6,3);B.ball([-72,0,41],1.1,6);B.box(-72.3,-71.7,-0.3,0.3,42.1,42.7,21);
  B.box(-70,-69.2,13,13.7,23,23.8,22);B.box(-70,-69.2,-13.7,-13,23,23.8,23);
  [14.4,-16.6].forEach(function(y){B.box(-88,-80,y,y+2.2,17.2,19.4,5);B.box(-88.4,-88,y,y+2.2,16,20.4,3);B.box(-80,-79.6,y,y+2.2,16,20.4,3);});
  B.box(86,91,-3,3,10.8,12.6,3);B.tube([94,0,11.8],[94,0,18],0.5,0.3,5,3);
  // cargo deck: catwalk, pipe runs, valves, tank hatches
  B.box(-64,80,-0.9,0.9,10.7,11.2,3);
  for(x=-56;x<=76;x+=12)B.box(x-0.3,x+0.3,-0.9,0.9,9,10.7,3);
  B.box(-60,76,3.2,4,9,9.9,2);B.box(-60,76,-4,-3.2,9,9.9,2);B.box(-60,76,6.4,7,9,9.7,3);B.box(-60,76,-7,-6.4,9,9.7,3);
  for(x=-50;x<=70;x+=24){B.box(x,x+0.8,-12.5,12.5,9,9.8,3);B.box(x-0.5,x+1.3,9.4,10.6,9.8,10.9,7);B.box(x-0.5,x+1.3,-10.6,-9.4,9.8,10.9,7);}
  for(x=-44;x<=68;x+=16){B.tube([x,10.6,9],[x,10.6,10.1],1.2,1.2,6,3);B.tube([x,-10.6,9],[x,-10.6,10.1],1.2,1.2,6,3);}
  // replenishment rigs: goalposts, booms and hoses
  [-40,-8,24,56].forEach(function(gx){
    B.tube([gx,11.5,9],[gx,11.5,27],0.8,0.6,5,2);B.tube([gx,-11.5,9],[gx,-11.5,27],0.8,0.6,5,2);
    B.box(gx-0.8,gx+0.8,-12.3,12.3,25,26.6,2);
    B.tube([gx,11.5,26],[gx,25,19],0.45,0.3,5,12);B.tube([gx,-11.5,26],[gx,-25,19],0.45,0.3,5,12);
    B.tube([gx,24,19.4],[gx,18,10.2],0.35,0.35,5,3);B.tube([gx,-24,19.4],[gx,-18,10.2],0.35,0.35,5,3);
  });
  screws(B,-88,[0],-7.4,3.2);
  return B;
}
function buildHelo(){
  var B=MB();
  hexRing([[6.4,0.25,1.6,1.0],[5,1.0,2.4,0.3],[2.6,1.3,3.2,0.1],[-2,1.3,3.2,0.1],[-4.2,0.9,2.9,0.9]],B,10,19,10);
  B.box(3.5,5.7,-0.98,0.98,1.9,2.9,19);
  B.box(-2.6,2.4,-0.8,0.8,3.2,4.1,10);B.tube([0,0,4.1],[0,0,4.95],0.3,0.3,5,3);
  B.tube([-4.2,0,2.2],[-11.8,0,3.0],0.75,0.3,6,10);
  B.tube([-8,0,2.6],[-9.4,0,2.75],0.62,0.52,6,5);
  B.box(-12.8,-10.9,-0.15,0.15,2.6,5.5,10);B.box(-12.2,-10.2,-1.8,1.8,2.85,3.0,10);
  B.tube([-11.9,0.25,4.7],[-11.9,0.42,4.7],1.5,1.5,10,11);
  B.box(0.4,2.4,-1.95,-1.3,0.2,1.0,10);B.box(0.4,2.4,1.3,1.95,0.2,1.0,10);
  B.box(1,1.8,-1.9,-1.6,-0.5,0.2,3);B.box(1,1.8,1.6,1.9,-0.5,0.2,3);B.box(-9.6,-9,-0.15,0.15,1.2,2.4,3);
  B.box(1.2,1.7,1.95,2.3,1.0,1.4,22);B.box(1.2,1.7,-2.3,-1.95,1.0,1.4,23);B.box(-12.9,-12.5,-0.2,0.2,5.5,5.9,21);
  return B;
}
function buildRotor(){
  var B=MB(),i,poly=[];
  for(i=0;i<4;i++)B.at(place(0,0,0,i*Math.PI/2),function(){B.box(0.4,8.4,-0.32,0.32,0,0.14,3);});
  B.tube([0,0,-0.2],[0,0,0.3],0.6,0.6,6,3);
  for(i=0;i<12;i++)poly.push([Math.cos(i/12*TAU)*8.5,Math.sin(i/12*TAU)*8.5]);
  B.prism(poly,0.03,0.07,11,11);
  return B;
}
function buildSub(){
  var B=MB(),n=12;
  var S=[[55,0.35],[53,2.3],[49,3.8],[42,4.9],[32,5.25],[-12,5.25],[-30,4.5],[-42,3],[-50,1.5],[-54.5,0.7]];
  B.loft(S.map(function(s){var r=[];for(var i=0;i<n;i++){var a=(i+0.5)/n*TAU;r.push([s[0],Math.sin(a)*s[1],Math.cos(a)*s[1]]);}return r;}),8,8,8);
  B.prism([[23,0],[21,1.5],[12,1.9],[7,1.3],[4.5,0],[7,-1.3],[12,-1.9],[21,-1.5]],4.6,11.5,8,8);
  B.prism([[19,1.4],[18.2,6.4],[15.4,6.4],[13.6,1.4]],8.4,8.75,8,8);B.prism([[19,-1.4],[18.2,-6.4],[15.4,-6.4],[13.6,-1.4]],8.4,8.75,8,8);
  B.prism([[40,0.9],[40,-0.9],[-28,-1.3],[-28,1.3]],5.05,5.4,8,8);
  B.prism([[-43,2],[-45,7],[-49,7],[-50.5,1]],-0.2,0.2,8,8);B.prism([[-43,-2],[-45,-7],[-49,-7],[-50.5,-1]],-0.2,0.2,8,8);
  B.box(-50,-44.5,-0.2,0.2,1.2,7.2,8);B.box(-50,-44.5,-0.2,0.2,-7.2,-1.2,8);
  B.tube([10,0.5,11.5],[10,0.5,12.5],0.3,0.3,5,3);B.box(14,16,-0.5,0.5,11.5,11.9,3);
  return B;
}
function buildProp(){
  var B=MB(),i;
  B.tube([1.4,0,0],[-1.6,0,0],0.95,0.15,7,13);
  for(i=0;i<7;i++)(function(a){B.at(rotX(a),function(){B.at(place(0,0,0,0.55),function(){B.box(-0.09,0.09,-0.85,0.85,0.7,3.5,13);});});})(i/7*TAU);
  return B;
}
function buildMast(){
  var B=MB();
  B.tube([0,0,0],[0,0,8.5],0.24,0.2,6,3);B.box(-0.3,0.34,-0.24,0.24,8.1,8.9,3);B.box(0.34,0.4,-0.16,0.16,8.3,8.7,19);
  return B;
}
function buildTorpedo(){
  var B=MB(),n=8,S=[[5,0.15],[4.75,0.42],[4.2,0.58],[3.3,0.62],[-0.9,0.62],[-1.8,0.62],[-3.3,0.62],[-4.6,0.3],[-5,0.22]];
  B.loft(S.map(function(s){var r=[];for(var i=0;i<n;i++){var a=(i+0.5)/n*TAU;r.push([s[0],Math.sin(a)*s[1],Math.cos(a)*s[1]]);}return r;}),[5,5,5,6,7,6,3,3],5,3);
  B.box(-4.9,-3.6,-0.06,0.06,0.25,1.15,3);B.box(-4.9,-3.6,-0.06,0.06,-1.15,-0.25,3);
  B.box(-4.9,-3.6,0.25,1.15,-0.06,0.06,3);B.box(-4.9,-3.6,-1.15,-0.25,-0.06,0.06,3);
  B.tube([-5.1,0,0],[-5.22,0,0],0.62,0.62,8,11);
  return B;
}
function buildCharge(){var B=MB();B.tube([-0.9,0,0],[0.9,0,0],0.7,0.7,8,3);B.tube([-0.3,0,0],[0.3,0,0],0.76,0.76,8,12);return B;}
function buildDecoy(){var B=MB();B.tube([-1.1,0,0],[1.1,0,0],0.5,0.5,8,6);B.tube([-1.5,0,0],[-1.1,0,0],0.3,0.5,8,5);B.tube([1.1,0,0],[1.5,0,0],0.5,0.3,8,5);return B;}
function buildSonar(){var B=MB();B.tube([0,0,-1.8],[0,0,0],0.55,0.55,8,12);B.ball([0,0,-1.9],0.55,3,6);return B;}
// what grows on the bed: three corals, a sea fan, a boulder and a stand of weed
function buildDecor(k){
  var B=MB(),i;
  if(k===0){B.ball([0,0,0.6],2.2,14,7,0.75,0.25,5);B.ball([2.2,1,0.3],1.2,14,6,0.8,0.25,9);B.ball([-1.4,-1.8,0.2],0.9,15,6,0.8,0.2,3);}
  else if(k===1){for(i=0;i<7;i++){var a=i*2.4,r=0.6+((i*37)%10)/10*1.6,h=2+((i*53)%10)/10*2.6,tx=Math.cos(a)*r,ty=Math.sin(a)*r;
      B.tube([tx*0.25,ty*0.25,0],[tx,ty,h],0.36,0.2,5,15);B.tube([tx*0.7,ty*0.7,h*0.6],[tx*1.5-ty*0.3,ty*1.5+tx*0.3,h*1.1],0.2,0.1,4,15);}}
  else if(k===2){var poly=[],p2=[];for(i=0;i<8;i++){poly.push([Math.cos(i/8*TAU)*2.6,Math.sin(i/8*TAU)*2.6]);p2.push([0.9+Math.cos(i/8*TAU)*1.5,0.6+Math.sin(i/8*TAU)*1.5]);}
    B.tube([0,0,0],[0,0,1.7],0.5,0.4,6,16);B.prism(poly,1.6,1.95,16,16);B.tube([0.9,0.6,1.9],[0.9,0.6,2.8],0.35,0.3,5,16);B.prism(p2,2.7,2.95,16,16);}
  else if(k===3){B.at(rotX(Math.PI/2),function(){B.prism([[0,0],[1.8,1.4],[2.4,3.2],[1.4,4.6],[0,5],[-1.4,4.6],[-2.4,3.2],[-1.8,1.4]],-0.07,0.07,20,20);});B.tube([0,0,0],[0,0,0.8],0.25,0.2,5,20);}
  else if(k===4){B.ball([0,0,0.5],2.6,18,7,0.7,0.5,11);B.ball([2.4,-1.2,0.2],1.3,18,6,0.7,0.5,17);}
  else{for(i=0;i<7;i++){var a2=i*0.9,r2=0.3+((i*29)%10)/10*1.5,h2=4+((i*41)%10)/10*5,bx=Math.cos(a2)*r2,by=Math.sin(a2)*r2;
      B.tube([bx,by,0],[bx*1.2,by*1.2,h2],0.3,0.05,3,17);}}
  return B;
}

function staticVAO(B,layout){
  var data=B.data(),vao=gl.createVertexArray(),buf=gl.createBuffer();
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  var stride=layout.reduce(function(a,b){return a+b;},0)*4,off=0;
  layout.forEach(function(n,i){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride,off);off+=n*4;});
  return {vao:vao,n:data.length/(stride/4)};
}
function dynVAO(cap,layout){
  var vao=gl.createVertexArray(),buf=gl.createBuffer(),fl=layout.reduce(function(a,b){return a+b;},0);
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,cap*fl*4,gl.DYNAMIC_DRAW);
  var off=0;layout.forEach(function(n,i){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,fl*4,off);off+=n*4;});
  return {vao:vao,buf:buf,data:new Float32Array(cap*fl),fl:fl,cap:cap};
}
var ML=[3,3,1];
var mCV=staticVAO(buildCarrier(),ML),mDD=staticVAO(buildDestroyer(),ML),mCG=staticVAO(buildCruiser(),ML),mAO=staticVAO(buildOiler(),ML),
    mHelo=staticVAO(buildHelo(),ML),mRotor=staticVAO(buildRotor(),ML),mSub=staticVAO(buildSub(),ML),mProp=staticVAO(buildProp(),ML),
    mMast=staticVAO(buildMast(),ML),mTorp=staticVAO(buildTorpedo(),ML),mCharge=staticVAO(buildCharge(),ML),mDecoy=staticVAO(buildDecoy(),ML),
    mSonar=staticVAO(buildSonar(),ML),mDecor=[0,1,2,3,4,5].map(function(k){return staticVAO(buildDecor(k),ML);});
var MAXP=4200,dPart=dynVAO(MAXP,[3,3]),dWake=dynVAO(5200,[3,2]),dLine=dynVAO(64,[4]);
var vaoFull=gl.createVertexArray();
var maxPS=Math.min(240,gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1]||64);
// the ships: sizes, what they are worth, and where the paint goes (hull number, portholes, helicopter deck)
var TYPES={
  CV:{kind:0,name:'CARRIER',ab:'CV',mesh:mCV,L:332,B:40,draft:11,top:21,tons:81000,hp:4,vmax:30,turn:1.5,acc:0.55,HP:[140,8.5,1.1,6.8],HP2:[10.6,19,166,0]},
  DD:{kind:1,name:'DESTROYER',ab:'DD',mesh:mDD,L:155,B:19.2,draft:6.3,top:10,tons:8300,hp:1,vmax:33,turn:4.4,acc:1.3,HP:[62,4.6,0.8,4.4],HP2:[0,6.6,77,-64]},
  CG:{kind:2,name:'CRUISER',ab:'CG',mesh:mCG,L:173,B:18.8,draft:6.8,top:11,tons:9800,hp:2,vmax:32,turn:3.5,acc:1.1,HP:[70,5,0.85,4.8],HP2:[0,7.2,86,-77]},
  AO:{kind:3,name:'OILER',ab:'AO',mesh:mAO,L:206,B:30,draft:9.6,top:10,tons:40500,hp:2,vmax:21,turn:1.8,acc:0.5,HP:[86,5,0.9,5.2],HP2:[0,9,103,0]}
};
