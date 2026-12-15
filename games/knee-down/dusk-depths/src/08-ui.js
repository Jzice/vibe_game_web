
// ============================================================ sound: synthesised with Web Audio, off until asked for
var audio={on:false,ctx:null,master:null};
function audioInit(){
  var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
  var c=new AC(),m=c.createGain(),comp=c.createDynamicsCompressor();
  m.gain.value=0;m.connect(comp);comp.connect(c.destination);
  var len=c.sampleRate*2,buf=c.createBuffer(1,len,c.sampleRate),d=buf.getChannelData(0),b=0;
  for(var i=0;i<len;i++){var w=Math.random()*2-1;b=(b+0.02*w)/1.02;d[i]=w*0.3+b*2.4;}
  function noise(){var s=c.createBufferSource();s.buffer=buf;s.loop=true;s.start();return s;}
  function filt(type,f,q){var x=c.createBiquadFilter();x.type=type;x.frequency.value=f;if(q)x.Q.value=q;return x;}
  function gain(v,to){var x=c.createGain();x.gain.value=v;x.connect(to);return x;}
  var eg=gain(0.16,m),lp=filt('lowpass',180);lp.connect(eg);noise().connect(lp);
  var o1=c.createOscillator(),o2=c.createOscillator(),og=gain(0.05,lp);
  o1.type='sawtooth';o2.type='sawtooth';o1.frequency.value=38;o2.frequency.value=57.4;o1.connect(og);o2.connect(og);o1.start();o2.start();
  var wn=gain(0.03,m),bp=filt('bandpass',420,0.5);noise().connect(bp);bp.connect(wn);
  audio.ctx=c;audio.master=m;audio.buf=buf;audio.eg=eg;audio.lp=lp;audio.o1=o1;audio.o2=o2;audio.wn=wn;audio.bp=bp;
  return true;
}
function audioUpdate(){
  if(!audio.on||!audio.ctx)return;
  var t=audio.ctx.currentTime,k=Math.abs(boat.spd)/33,up=cam.under?0:1;
  audio.eg.gain.setTargetAtTime(0.1+k*0.22,t,0.2);audio.lp.frequency.setTargetAtTime(130+k*420,t,0.2);
  audio.o1.frequency.setTargetAtTime(30+k*42,t,0.2);audio.o2.frequency.setTargetAtTime(45+k*64,t,0.2);
  audio.wn.gain.setTargetAtTime(0.02+up*0.05+k*0.03,t,0.3);audio.bp.frequency.setTargetAtTime(up?1500:380,t,0.3);
}
function tone(type,f0,f1,dur,vol,delay){
  var c=audio.ctx,t=c.currentTime+(delay||0),o=c.createOscillator(),g=c.createGain();
  o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(f1,1),t+dur);
  g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol,t+0.008);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g);g.connect(audio.master);o.start(t);o.stop(t+dur+0.05);
}
function burst(type,f0,f1,dur,vol,delay,q){
  var c=audio.ctx,t=c.currentTime+(delay||0),s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
  s.buffer=audio.buf;s.loop=true;f.type=type;f.Q.value=q||0.7;
  f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(f1,10),t+dur);
  g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol,t+0.012);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  s.connect(f);f.connect(g);g.connect(audio.master);s.start(t,Math.random()*1.5);s.stop(t+dur+0.05);
}
function sfx(name,d){
  if(!audio.on||!audio.ctx||paused)return;
  var v,dl;
  if(name==='ping'){tone('sine',1320,1290,1.6,0.3);tone('sine',1320,1300,1.2,0.1,0.9);}
  else if(name==='eping'){v=clamp(1.1-d/3200,0,1);if(v>0.02){tone('sine',3100,3050,0.5,0.16*v);tone('sine',3100,3080,0.35,0.05*v,0.55);}}
  else if(name==='fire'){burst('lowpass',900,120,1.0,0.6);tone('sine',90,40,0.5,0.4);burst('bandpass',2400,600,0.6,0.2,0.05,0.8);}
  else if(name==='boom'){v=clamp(1.15-d/4200,0.12,1);dl=Math.min(d/1500,2);burst('lowpass',1000,60,2.2,0.9*v,dl);tone('sine',95,28,0.9,0.75*v,dl);}
  else if(name==='dc'){v=clamp(1.2-d/500,0.1,1);burst('lowpass',600,40,1.6,0.9*v);tone('sine',70,24,0.8,0.8*v);}
  else if(name==='plop'){v=clamp(1-d/900,0,1);if(v>0.03)burst('bandpass',700,300,0.18,0.25*v);}
  else if(name==='thud'){tone('sine',80,30,0.4,0.6);burst('lowpass',400,60,0.5,0.4);}
  else if(name==='view'){tone('square',660,660,0.05,0.05);tone('square',990,990,0.07,0.05,0.06);}
  else if(name==='lock'){tone('square',880,880,0.04,0.05);tone('square',1175,1175,0.06,0.05,0.05);}
  else if(name==='ready'){tone('square',1320,1320,0.07,0.06);tone('square',1320,1320,0.07,0.06,0.12);tone('square',1760,1760,0.12,0.06,0.24);}
  else if(name==='tick')tone('square',520,520,0.04,0.04);
  else if(name==='dry')tone('square',150,110,0.07,0.06);
  else if(name==='alarm'){tone('square',740,740,0.12,0.07);tone('square',554,554,0.14,0.07,0.14);tone('square',740,740,0.12,0.07,0.3);}
  else if(name==='decoy')burst('bandpass',1800,3000,0.5,0.2,0,2);
  else if(name==='lost'){tone('sawtooth',160,30,2.4,0.3,0.3);burst('lowpass',500,40,2.6,0.5,0.2);}
  else if(name==='bell')tone('triangle',1046,1040,0.25,0.12);
}
function toggleSound(){
  if(!audio.ctx&&!audioInit()){$('snd').textContent='NO AUDIO';return;}
  audio.on=!audio.on;
  if(audio.on){audio.ctx.resume();audio.master.gain.setTargetAtTime(0.7,audio.ctx.currentTime,0.08);}
  else audio.master.gain.setTargetAtTime(0,audio.ctx.currentTime,0.03);
  var b=$('snd');b.textContent=audio.on?'SOUND ON':'SOUND OFF';b.classList.toggle('on',audio.on);b.setAttribute('aria-pressed',audio.on?'true':'false');
}

// ============================================================ interface and input
var paused=false;
function takeStick(){
  if(!started||!attract||paused)return false;
  attract=false;document.body.classList.add('play');$('title').classList.add('gone');
  newGame();return true;
}
function again(){if(G.mode==='dead'&&clock-G.overT>1.5){newGame();return true;}return false;}
function engine(d){
  if(G.mode!=='play'||boat.dead)return;
  var e=clamp(boat.eng+d,0,6);if(e!==boat.eng){boat.eng=e;sfx('bell');}
}
function zoom(d){
  if(tcam.act)return;
  if(view===0){chartScale();chartI=clamp(chartI+d,0,chartLv.length-1);}
  else if(view===2){var z=[2,4,8],i=clamp(z.indexOf(scope.zoom)-d,0,2);scope.zoom=z[i];}
  else chase.dist=clamp(chase.dist*(d>0?1.18:0.85),70,320);
}
var stage=$('stage'),moveAcc=0,lastMX=null,lastMY=0;
window.addEventListener('mousemove',function(e){
  if(lastMX!==null)moveAcc+=Math.abs(e.clientX-lastMX)+Math.abs(e.clientY-lastMY);
  lastMX=e.clientX;lastMY=e.clientY;inp.cx=e.clientX;inp.cy=e.clientY;
  if(inp.touch&&moveAcc>40){inp.touch=false;}
  if(moveAcc>6)takeStick();
});
stage.addEventListener('mousedown',function(e){
  e.preventDefault();if(e.button!==0||paused)return;
  if(takeStick()||again())return;
  lockAt(e.clientX,e.clientY);
});
window.addEventListener('contextmenu',function(e){e.preventDefault();});
window.addEventListener('wheel',function(e){if(paused||attract)return;zoom(e.deltaY>0?1:-1);},{passive:true});
window.addEventListener('keydown',function(e){
  var c=e.code;
  if(c==='Tab'||c==='Space'||c.indexOf('Arrow')===0)e.preventDefault();
  if(c==='KeyA'||c==='ArrowLeft')inp.left=true;
  else if(c==='KeyD'||c==='ArrowRight')inp.right=true;
  else if(c==='KeyQ'||c==='ArrowUp')inp.up=true;
  else if(c==='KeyE'||c==='ArrowDown')inp.down=true;
  if(e.repeat)return;
  if(c==='KeyM'){toggleSound();return;}
  if(takeStick())return;
  if(c==='Enter'||c==='NumpadEnter'){again();return;}
  if(c==='KeyW')engine(1);
  else if(c==='KeyS')engine(-1);
  else if(c==='Tab')cycleLock();
  else if(c==='KeyF')fire();
  else if(c==='KeyP')ping();
  else if(c==='KeyG')dropDecoy();
  else if(c==='Space')cycleView();
  else if(c==='KeyK')toggleTcam();
  else if(c==='KeyZ')zoom(-1);
  else if(c==='KeyX')zoom(1);
  else if(c==='Digit1')cycleView(0);
  else if(c==='Digit2')cycleView(1);
  else if(c==='Digit3')cycleView(2);
});
window.addEventListener('keyup',function(e){
  var c=e.code;
  if(c==='KeyA'||c==='ArrowLeft')inp.left=false;
  else if(c==='KeyD'||c==='ArrowRight')inp.right=false;
  else if(c==='KeyQ'||c==='ArrowUp')inp.up=false;
  else if(c==='KeyE'||c==='ArrowDown')inp.down=false;
});
function clearInput(){inp.left=inp.right=inp.up=inp.down=false;inp.steer=0;inp.dz=0;}
window.addEventListener('blur',clearInput);
$('snd').addEventListener('click',function(e){e.stopPropagation();toggleSound();e.currentTarget.blur();});
// touch: drag sideways to steer and up or down to change depth, tap a ship to lock it, buttons for the rest
var tch={id:null,x:0,y:0,t:0,moved:false};
function setTouch(){if(!document.body.classList.contains('touch')){document.body.classList.add('touch');resize();}inp.touch=true;moveAcc=0;}
stage.addEventListener('touchstart',function(e){
  e.preventDefault();setTouch();
  var t=e.changedTouches[0];
  if(takeStick()||again())return;
  if(tch.id===null){tch.id=t.identifier;tch.x=t.clientX;tch.y=t.clientY;tch.t=performance.now();tch.moved=false;}
},{passive:false});
stage.addEventListener('touchmove',function(e){
  e.preventDefault();
  for(var i=0;i<e.changedTouches.length;i++){var t=e.changedTouches[i];if(t.identifier!==tch.id)continue;
    var dx=t.clientX-tch.x,dy=t.clientY-tch.y;
    if(Math.abs(dx)+Math.abs(dy)>12)tch.moved=true;
    inp.steer=Math.abs(dx)<10?0:clamp((dx-(dx>0?10:-10))/70,-1,1);
    inp.dz=Math.abs(dy)<34?0:clamp((dy-(dy>0?34:-34))/80,-1,1);}
},{passive:false});
function touchEnd(e){
  e.preventDefault();
  for(var i=0;i<e.changedTouches.length;i++){var t=e.changedTouches[i];if(t.identifier!==tch.id)continue;
    if(!tch.moved&&performance.now()-tch.t<350&&!paused)lockAt(t.clientX,t.clientY);
    tch.id=null;inp.steer=0;inp.dz=0;}
}
stage.addEventListener('touchend',touchEnd,{passive:false});stage.addEventListener('touchcancel',touchEnd,{passive:false});
function btn(id,down,up){
  var b=$(id);
  b.addEventListener('pointerdown',function(e){e.preventDefault();e.stopPropagation();if(e.pointerType==='touch')setTouch();if(takeStick()||again())return;b.classList.add('act');down();});
  var end=function(){if(!b.classList.contains('act'))return;b.classList.remove('act');if(up)up();};
  b.addEventListener('pointerup',end);b.addEventListener('pointercancel',end);b.addEventListener('pointerleave',end);
  b.addEventListener('touchstart',function(e){e.stopPropagation();},{passive:true});
}
btn('bAhd',function(){engine(1);});btn('bAst',function(){engine(-1);});
btn('bUp',function(){inp.up=true;},function(){inp.up=false;});btn('bDn',function(){inp.down=true;},function(){inp.down=false;});
btn('bFire',fire);btn('bLock',cycleLock);btn('bView',function(){cycleView();});btn('bPing',ping);btn('bDcy',dropDecoy);
if(window.matchMedia&&matchMedia('(pointer:coarse)').matches){document.body.classList.add('touch');inp.touch=true;}

// ============================================================ pause menu
// Esc or the MENU button freeze the simulation, the picture and the sound; leaving the tab pauses a live patrol
var pzDirty=false,pzI=0,pzList=[],pzMX=0,pzMY=0;                  // hover selects only once the mouse moves after opening
function pzSel(i){pzI=(i+pzList.length)%pzList.length;pzList.forEach(function(b,k){b.classList.toggle('sel',k===pzI);});pzList[pzI].focus({preventScroll:true});}
function pzSound(){$('pzSnd').textContent='SOUND: '+(audio.on?'ON':'OFF');}
function pzClear(){clearInput();tch.id=null;var a=document.querySelectorAll('.tb.act');for(var i=0;i<a.length;i++)a[i].classList.remove('act');}
function pause(){
  if(paused)return;paused=true;pzClear();pzMX=inp.cx;pzMY=inp.cy;
  if(audio.ctx)audio.ctx.suspend();
  $('pzRestart').hidden=attract||!started;
  document.body.classList.add('paused');pzSound();
  pzList=[].slice.call(document.querySelectorAll('#pz .pzb button')).filter(function(b){return !b.hidden;});pzSel(0);
}
function resume(){
  if(!paused)return;paused=false;pzClear();
  document.body.classList.remove('paused');
  if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
  if(audio.ctx&&audio.on)audio.ctx.resume();
  last=performance.now();
}
function pzDo(a){
  if(a==='resume')resume();
  else if(a==='restart'){newGame();resume();}
  else if(a==='sound'){toggleSound();if(audio.ctx&&paused)audio.ctx.suspend();pzSound();}
  else if(a==='home')location.href='../index.html';
}
[].slice.call(document.querySelectorAll('#pz .pzb button')).forEach(function(b){
  b.addEventListener('click',function(e){e.stopPropagation();pzDo(b.getAttribute('data-a'));});
  b.addEventListener('mousemove',function(e){if(Math.abs(e.clientX-pzMX)+Math.abs(e.clientY-pzMY)<5)return;var k=pzList.indexOf(b);if(k>=0&&k!==pzI)pzSel(k);});
});
$('pz').addEventListener('mousedown',function(e){e.stopPropagation();});
$('pz').addEventListener('touchstart',function(e){e.stopPropagation();},{passive:true});
$('pzOpen').addEventListener('click',function(e){e.stopPropagation();e.currentTarget.blur();if(paused)resume();else pause();});
// capture phase on window: runs before the game's own key handlers and keeps them quiet while paused
window.addEventListener('keydown',function(e){
  var c=e.code;
  if(c==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat){if(paused)resume();else pause();}return;}
  if(!paused)return;
  e.stopImmediatePropagation();
  if(c==='ArrowDown'||c==='ArrowRight'||c==='KeyS'||c==='KeyD'||(c==='Tab'&&!e.shiftKey)){e.preventDefault();pzSel(pzI+1);}
  else if(c==='ArrowUp'||c==='ArrowLeft'||c==='KeyW'||c==='KeyA'||(c==='Tab'&&e.shiftKey)){e.preventDefault();pzSel(pzI-1);}
  else if(c==='Enter'||c==='Space'||c==='NumpadEnter'){e.preventDefault();if(!e.repeat)pzDo(pzList[pzI].getAttribute('data-a'));}
  else if(c==='KeyM'){if(!e.repeat)pzDo('sound');}
},true);
document.addEventListener('visibilitychange',function(){if(document.hidden){if(started&&G.mode==='play')pause();}else pzDirty=true;});
window.addEventListener('blur',function(){if(started&&G.mode==='play')pause();});
window.addEventListener('resize',function(){pzDirty=true;});
window.addEventListener('pageshow',function(e){if(e.persisted)pzDirty=true;});

// ============================================================ main loop
var last=0,ema=16,slowT=0,frames=0,lockRes=false,probe=null,skipPerf=3;
function tick(dt){simulate(dt);updateCamera(dt);render();drawOverlay();audioUpdate();}
function frame(now){
  requestAnimationFrame(frame);
  if(paused){last=now;skipPerf=3;if(pzDirty&&started){pzDirty=false;updateCamera(0);render();drawOverlay();}return;}
  var raw=(now-last)/1000,dt=raw;last=now;if(dt>0.25||dt<=0)dt=0.016;
  tick(Math.min(dt,0.05));
  frames++;
  if(skipPerf>0||document.hidden){skipPerf=Math.max(skipPerf-1,document.hidden?3:0);return;}
  if(frames>30&&!lockRes&&!(view===0&&!tcam.act&&!attract)){      // slow frames: drop the internal resolution a step
    var ms=Math.min(raw,1)*1000;
    ema+=(ms-ema)*(ms>60?0.3:0.05);
    if(probe){
      if(now>probe.at){                                 // a drop that bought nothing (capped frame rate, busy CPU) is undone
        if(ema>probe.ema*0.88){resDrop--;sizeGL();lockRes=true;}
        probe=null;slowT=0;
      }
    }else if(ema>23){
      slowT+=Math.min(raw,1);
      if(slowT>1.3&&resDrop<3){probe={ema:ema,at:now+2600};resDrop++;slowT=0;sizeGL();}
    }else slowT=Math.max(0,slowT-raw*2);
  }
}
function boot(){
  resize();window.addEventListener('resize',function(){chartI=-1;resize();});
  setProgress(0,'SOUNDING THE SEA BED');
  generate(function(){
    chartInit();
    var st=pickStart();resetBoat(st[0],st[1],rnd(0,TAU));boat.eng=1;boat.spd=0;
    G.group=2;spawnGroup(true);G.group=0;                          // the title plays over a full group steaming at dusk
    started=true;updateCamera(0);
    $('title').classList.add('live');
    $('stat').textContent=inp.touch?'TOUCH TO TAKE THE CONN':'MOVE THE MOUSE TO TAKE THE CONN';
    last=performance.now();requestAnimationFrame(frame);
  });
}
// a small handle for testing from the console
window.DEPTHS={G:G,cam:cam,inp:inp,tcam:tcam,scope:scope,chase:chase,gl:gl,
  boat:function(){return boat;},ships:function(){return ships;},torps:function(){return torps;},groups:function(){return groups;},helos:function(){return helos;},charges:function(){return charges;},
  res:function(d){resDrop=d;sizeGL();},lock:function(b){lockRes=b!==false;},view:function(v){if(v==null)return view;cycleView(v);},
  fire:fire,ping:ping,decoy:dropDecoy,hurt:hurt,cycleLock:cycleLock,setLock:setLock,take:takeStick,newGame:newGame,ground:groundH,wave:waveH,project:project,
  step:function(dt,n){for(var i=0;i<(n||1);i++){simulate(dt);updateCamera(dt);}},draw:function(){render();drawOverlay();},
  info:function(){return {GW:GW,GH:GH,OW:OW,OH:OH,gScale:gScale,oScale:oScale,resDrop:resDrop,ema:ema,started:started,attract:attract,loading:!started,view:view,mode:G.mode,simT:simT,
    score:G.score,group:G.group,sunk:G.sunk,ships:ships.length,alive:ships.filter(function(s){return s.alive;}).length,torps:torps.filter(function(t){return t.alive;}).length,
    charges:charges.length,particles:P.n,tcam:tcam.act,under:cam.under,hull:boat.hull,depth:-boat.z,spd:boat.spd,psi:boat.psi,eng:boat.eng,noise:boat.noise,threat:boat.threat,
    lock:boat.lock?boat.lock.T.ab+boat.lock.num:null,sol:boat.lock?boat.lock.sol:0,tscale:tscale,paused:paused,hTop:hTop,fired:boat.fired,hits:boat.hits};}};
boot();
})();
</script>
</body>
</html>
