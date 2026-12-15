// The film's shots. Each one records a real game page; times come from DIRECTION.md.
// `each(i)` runs before frame i (negative i during the pre-roll); `probe` is logged when it changes.
export const HELPERS = `(() => {
  const s = document.createElement('style');
  s.textContent = \`
  #title,#title *{transition:none!important;animation:none!important}
  #filmov{position:fixed;inset:0;z-index:50;pointer-events:none}
  .fcap{position:absolute;left:64px;bottom:72px;}
  .fcap.top{bottom:auto;top:64px}
  .fcap{background:rgba(23,19,43,.88);border:2px solid #fff1d6;box-shadow:6px 6px 0 #17132b;padding:24px 30px 22px 28px;color:#fff1d6}
  .fcap .n{font:400 20px/1 'Press Start 2P',monospace;color:#ffc983;margin-bottom:16px}
  .fcap .t{font:400 42px/1.1 'Press Start 2P',monospace;letter-spacing:.02em;text-shadow:3px 3px 0 #e8483a,6px 6px 0 #17132b;margin-bottom:16px;white-space:nowrap}
  .fcap .e{font:500 26px/1.35 'JetBrains Mono',monospace;color:rgba(255,241,214,.92);letter-spacing:.02em}
  .fcap .z{font:500 30px/1.4 'PingFang SC','Hiragino Sans GB','Noto Sans SC',sans-serif;color:#ffc983;margin-top:6px;letter-spacing:.06em}\`;
  document.head.appendChild(s);
  // a caption steps in (6 steps over 18 frames) and out (4 steps over 12 frames): never eased
  window.filmCap = (i, a, b) => {
    const el = document.querySelector('.fcap'); if (!el) return;
    let k = 0;
    if (i >= a && i < b) k = Math.min(1, Math.floor((i - a) / 3 + 1) / 6);
    if (i >= b - 12 && i < b) k = Math.min(k, Math.max(0, 1 - Math.floor((i - (b - 12)) / 3 + 1) / 4));
    el.style.clipPath = 'inset(0 ' + (100 - k * 100) + '% 0 0)'; el.style.visibility = k > 0 ? 'visible' : 'hidden';
  };
  // the game's own title card, stepped out in 5 steps over 0.5 s from frame a
  window.filmTitle = (i, a) => {
    const t = document.getElementById('title'); if (!t) return;
    const k = i < a ? 1 : Math.max(0, 1 - Math.floor((i - a) / 6 + 1) / 5);
    t.style.opacity = k; t.style.display = k > 0 ? 'flex' : 'none';
    const st = document.getElementById('stat'); if (st) st.style.opacity = (Math.floor((i + 600) / 33) % 2) ? .25 : 1;
  };
})();`;
const cap = (n, t, e, z, k = '') => `<div class="fcap ${k}"><div class="n">${n}</div><div class="t">${t}</div><div class="e">${e}</div><div class="z">${z}</div></div>`;
const HUDOFF = '#hints,#tr,#mark,#res{visibility:hidden!important}';

export const SHOTS = [
  // ---------------------------------------------------------------- JET ARM
  { name: 'J1', page: 'jet-arm/index.html', handle: 'JETARM', frames: 210, seed: 11, css: HUDOFF, pre: 2,
    setup: `JETARM.lock();`,
    each: `(i)=>{filmTitle(i,120);if(i===120){JETARM.inp.cx=innerWidth*0.5;JETARM.inp.cy=innerHeight*0.5;JETARM.take();}}` },
  { name: 'J2', page: 'jet-arm/index.html', handle: 'JETARM', frames: 150, seed: 12, css: HUDOFF + '#title{display:none!important}', pre: 120,
    overlay: cap('01', 'JET ARM', 'Fly a fighter low over lakes and peaks.', '湖区黄昏，贴着山脊低空飞行'),
    setup: `JETARM.lock();JETARM.take();`,
    each: `(i)=>{filmCap(i,6,150);JETARM.inp.cx=innerWidth*(0.5+0.10*Math.sin(i/40));JETARM.inp.cy=innerHeight*0.52;if(i===30)JETARM.roll();}` },
  { name: 'J3', page: 'jet-arm/index.html', handle: 'JETARM', frames: 150, seed: 13, css: HUDOFF + '#title{display:none!important}', pre: 150,
    setup: `JETARM.lock();JETARM.take();JETARM.view(2);`,
    each: `(i)=>{JETARM.inp.cx=innerWidth*(0.5+0.28*Math.sin((i+150)/55));JETARM.inp.cy=innerHeight*0.5;}` },
  { name: 'J4', page: 'jet-arm/index.html', handle: 'JETARM', frames: 360, seed: 14, css: HUDOFF + '#title{display:none!important}', pre: 150,
    // low over open water, heading toward the sun, nose a little down: the strike lands in front of the jet
    setup: `JETARM.lock();JETARM.take();const J=JETARM.jet,SA=Math.atan2(-0.905,0.4254);let best=null;
      for(let k=0;k<40&&!best;k++){const a=SA+((k%2)?1:-1)*Math.floor(k/2)*0.05;for(let d=0;d<14000&&!best;d+=300){const x=J.x+Math.sin(a)*d,y=J.y+Math.cos(a)*d;let ok=true;for(let q=0;q<=2800;q+=200){if(JETARM.ground(x+Math.sin(a)*q,y+Math.cos(a)*q)>-12)ok=false;}if(ok)best={x,y,a};}}
      if(best){J.x=best.x;J.y=best.y;J.psi=best.a;}window.__best=best;`,
    each: `(i)=>{const J=JETARM.jet;JETARM.inp.cx=innerWidth*0.5;JETARM.inp.cy=innerHeight*(i<200?0.5:0.4);if(i===-90){J.z=330;J.gam=-0.15;}if(i>=-90&&i<200)JETARM.inp.cy=innerHeight*0.646;if(i===24||i===54)JETARM.fire();}`,
    probe: `(()=>{const i=JETARM.info();return [i.missiles,i.blasts];})()` },
  // ---------------------------------------------------------------- KNEE DOWN
  { name: 'K1', page: 'knee-down/index.html?course=coast', handle: 'KD', frames: 240, seed: 21, css: HUDOFF, pre: 154,
    setup: `KD.lock();KD.take();KD.auto(true);`,
    each: `(i)=>{filmTitle(i,i<0?9999:(KD.info().state==='run'?Math.min(window.__go??(window.__go=i),i):9999));}`,
    probe: `KD.info().state` },
  { name: 'K2', page: 'knee-down/index.html?course=coast', handle: 'KD', frames: 180, seed: 22, css: HUDOFF + '#ov{visibility:hidden!important}' + '#title{display:none!important}', pre: 900,
    overlay: cap('02', 'KNEE DOWN', 'Race the island, the coast, the desert.', '三条赛道，三种比赛：计时、集团、竞速'),
    setup: `KD.lock();KD.take();KD.auto(true);`,
    each: `(i)=>{filmCap(i,6,180);}` },
  { name: 'K3', page: 'knee-down/index.html?course=mountain', handle: 'KD', frames: 210, seed: 23, css: HUDOFF + '#ov{visibility:hidden!important}' + '#title{display:none!important}', pre: 900,
    setup: `KD.lock();KD.take();KD.auto(true);`,
    each: `(i)=>{if(i===-200)KD.view(0);}` },
  { name: 'K4', page: 'knee-down/index.html?course=mesa', handle: 'KD', frames: 240, seed: 24, css: HUDOFF + '#title{display:none!important}', pre: 1200,
    setup: `KD.lock();KD.take();KD.auto(true);`,
    each: `(i)=>{if(i===-200)KD.view(2);}` },

  // ---------------------------------------------------------------- DUSK ROTOR
  { name: 'R1', page: 'dusk-rotor/index.html', handle: 'DUSK', frames: 210, seed: 31, css: HUDOFF, pre: 2,
    setup: `DUSK.lock();`,
    each: `(i)=>{filmTitle(i,120);if(i===120){DUSK.inp.cx=innerWidth*0.5;DUSK.inp.cy=innerHeight*0.42;DUSK.take();}if(i>120){DUSK.inp.cx=innerWidth*(0.5+0.08*Math.sin((i-120)/30));DUSK.inp.cy=innerHeight*0.4;}}` },
  { name: 'R2', page: 'dusk-rotor/index.html', handle: 'DUSK', frames: 150, seed: 32, css: HUDOFF + '#title{display:none!important}', pre: 150,
    overlay: cap('03', 'DUSK ROTOR', 'Weave a gunship through a harbour city.', '直升机穿行于亮灯的港口城市', 'top'),
    setup: `DUSK.lock();DUSK.take();DUSK.place(70*64,72*64,34,Math.PI/2);DUSK.view(2);`,
    each: `(i)=>{filmCap(i,6,150);DUSK.inp.cx=innerWidth*(0.5+0.06*Math.sin((i+150)/50));DUSK.inp.cy=innerHeight*0.38;}` },
  { name: 'R3', page: 'dusk-rotor/index.html', handle: 'DUSK', frames: 180, seed: 33, css: HUDOFF + '#title{display:none!important}', pre: 90,
    setup: `DUSK.lock();DUSK.take();DUSK.place(68*64,70*64,24,0);`,
    each: `(i)=>{DUSK.inp.cx=innerWidth*0.5;DUSK.inp.cy=innerHeight*0.44;if(i>=12&&i<=54&&i%6===0)DUSK.fire();}`,
    probe: `(()=>{const i=DUSK.info();return [i.rockets,i.blasts];})()` },
  { name: 'R4', page: 'dusk-rotor/index.html', handle: 'DUSK', frames: 210, seed: 34, css: HUDOFF + '#title{display:none!important}', pre: 300,
    setup: `DUSK.lock();DUSK.take();`,
    each: `(i)=>{DUSK.inp.cx=innerWidth*(0.5+0.07*Math.sin((i+300)/60));DUSK.inp.cy=innerHeight*0.33;}` },

  // ---------------------------------------------------------------- DUSK DEPTHS
  { name: 'D1', page: 'dusk-depths/index.html', handle: 'DEPTHS', frames: 210, seed: 41, css: HUDOFF + '#ov{visibility:hidden!important}', pre: 2,
    overlay: cap('04', 'DUSK DEPTHS', 'Hunt a carrier group from under the layer.', '潜入温跃层之下，猎杀航母编队'),
    setup: `DEPTHS.lock();`,
    each: `(i)=>{filmTitle(i,84);filmCap(i,96,210);}` },
  { name: 'D2', page: 'dusk-depths/index.html', handle: 'DEPTHS', frames: 150, seed: 42, css: HUDOFF + '#title{display:none!important}', pre: 200,
    setup: `DEPTHS.take();DEPTHS.G.god=true;DEPTHS.lock();const cv=DEPTHS.groups()[0].cv,b=DEPTHS.boat();b.x=cv.x+Math.cos(cv.psi)*640;b.y=cv.y-Math.sin(cv.psi)*640;b.z=-15;b.ordD=15;b.psi=cv.psi;b.eng=2;DEPTHS.setLock(cv);DEPTHS.view(2);DEPTHS.inp.cx=innerWidth/2;DEPTHS.inp.cy=innerHeight/2;window.__cv=cv;`,
    each: `(i)=>{if(i===-1)__cv.sol=0.86;}`,
    probe: `DEPTHS.info().sol>=1` },
  { name: 'D3', page: 'dusk-depths/index.html', handle: 'DEPTHS', frames: 300, seed: 43, css: HUDOFF + '#title{display:none!important}#ov{visibility:hidden!important}', pre: 484,
    setup: `DEPTHS.take();DEPTHS.G.god=true;DEPTHS.lock();const cv=DEPTHS.groups()[0].cv,b=DEPTHS.boat();b.x=cv.x+Math.cos(cv.psi)*520+Math.sin(cv.psi)*250;b.y=cv.y-Math.sin(cv.psi)*520+Math.cos(cv.psi)*250;b.z=-15;b.ordD=15;b.psi=cv.psi;DEPTHS.inp.cx=innerWidth/2;DEPTHS.inp.cy=innerHeight/2;DEPTHS.setLock(cv);cv.sol=1;`,
    each: `(i)=>{if(i===-464)DEPTHS.fire();}`,
    probe: `[DEPTHS.info().hits,DEPTHS.info().tscale<1]` },
  { name: 'D4', page: 'dusk-depths/index.html', handle: 'DEPTHS', frames: 180, seed: 44, css: HUDOFF + '#title{display:none!important}#ov{visibility:hidden!important}', pre: 150,
    setup: `DEPTHS.take();DEPTHS.G.god=true;DEPTHS.lock();const b=DEPTHS.boat();for(let k=0;k<20000;k++){const x=Math.random()*16384,y=Math.random()*16384,h=DEPTHS.ground(x,y);if(h>-48&&h<-34){b.x=x;b.y=y;break;}}b.z=DEPTHS.ground(b.x,b.y)+14;b.ordD=-b.z;b.eng=2;b.psi=1.2;DEPTHS.inp.cx=innerWidth*0.3;DEPTHS.inp.cy=innerHeight*0.76;window.__d4=[b.x,b.y,b.z];`,
    each: `(i)=>{DEPTHS.inp.cx=innerWidth*(0.3+0.0005*i);}`,
    probe: `window.__d4.map(Math.round)` },

  // ---------------------------------------------------------------- the arcade itself: opening and closing cards
  { name: 'OPEN', page: 'index.html', handle: null, frames: 390, seed: 1, pre: 0,
    css: `main,footer,.lead{display:none!important}header{min-height:100vh!important;padding:0!important}
      h1{font-size:104px!important;white-space:nowrap;line-height:1.3!important;text-shadow:8px 8px 0 #17132b,0 8px 0 #17132b,8px 0 0 #17132b!important}
      .kicker{font-size:20px!important;padding:14px 18px 14px 24px!important;margin-bottom:44px!important}
      .tagl{position:fixed;left:0;right:0;top:calc(50% + 220px);text-align:center;z-index:5}
      .tagl span{display:inline-block;background:rgba(23,19,43,.86);padding:16px 26px;font:500 28px/1.4 'JetBrains Mono',monospace;color:#fff1d6;letter-spacing:.08em}
      .tagl b{display:block;font:500 30px/1.4 'PingFang SC','Hiragino Sans GB',sans-serif;color:#ffc983;letter-spacing:.12em;margin-top:6px}`,
    overlay: `<div class="tagl"><span>Four games, all drawn by code. Play in your browser.<b>四款像素游戏，全部由代码绘制，打开浏览器就能玩</b></span></div>`,
    setup: `document.querySelector('.kicker').textContent='Four pixel-art games · Free · Open source';`,
    each: `(i)=>{const t=document.querySelector('.tagl span');const k=i<120?0:Math.min(1,Math.floor((i-120)/3+1)/6);t.style.clipPath='inset(0 '+(100-k*100)+'% 0 0)';}` },
  { name: 'END', page: 'index.html', handle: null, frames: 480, seed: 2, pre: 0,
    css: `.wrap{max-width:1780px!important}header{min-height:0!important;padding:56px 0 34px!important}.lead,.kicker,footer,.desc,.keys,.where,.tag,.play{display:none!important}
      h1{font-size:76px!important;white-space:nowrap}main{grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:26px!important}
      .body{padding:16px 18px 18px!important}h2{font-size:22px!important;margin:4px 0!important}.num{font-size:14px!important}
      .cta{position:fixed;left:0;right:0;bottom:84px;text-align:center;z-index:5}
      .cta .a{display:inline-block;background:#e8483a;color:#fff1d6;font:400 30px/1 'Press Start 2P',monospace;padding:22px 30px 20px;box-shadow:8px 8px 0 #17132b}
      .cta .z{font:500 32px/1.4 'PingFang SC','Hiragino Sans GB',sans-serif;color:#ffc983;margin-top:26px;letter-spacing:.14em;text-shadow:3px 3px 0 #17132b}
      .cta .u{display:inline-block;margin-top:18px;background:rgba(23,19,43,.88);padding:14px 22px;font:500 24px/1.6 'JetBrains Mono',monospace;color:#fff1d6;letter-spacing:.03em}
      .cta .u b{color:#ffc983;font-weight:500}
      .ink{position:fixed;inset:0;background:#17132b;z-index:9;opacity:0}`,
    overlay: `<div class="cta"><div class="a">PLAY FREE IN YOUR BROWSER</div><div class="z">免费 · 无需安装 · 开源</div><div class="u"><b>PLAY</b> last-light-arcade.2020124002.workers.dev<br><b>CODE</b> github.com/LeeHongji/last-light-arcade</div></div><div class="ink"></div>`,
    setup: `scrollTo(0,0);`,
    each: `(i)=>{const g=[...document.querySelectorAll('#home .game')];g.forEach((e,k)=>{e.style.visibility=i>=k*15?'visible':'hidden';});
      const c=document.querySelector('.cta');const k=i<75?0:Math.min(1,Math.floor((i-75)/3+1)/6);c.style.clipPath='inset(0 '+(100-k*100)+'% 0 0)';
      document.querySelector('.ink').style.opacity=i<420?0:Math.min(1,Math.floor((i-420)/6+1)/8);}` },

  // ---------------------------------------------------------------- the montage: eight half-second cuts
  { name: 'M1', page: 'jet-arm/index.html', handle: 'JETARM', frames: 30, seed: 51, css: HUDOFF + '#title{display:none!important}', pre: 260,
    setup: `JETARM.lock();JETARM.take();`, each: `(i)=>{JETARM.inp.cx=innerWidth*0.62;JETARM.inp.cy=innerHeight*0.5;if(i===-12)JETARM.roll();}` },
  { name: 'M2', page: 'knee-down/index.html?course=coast', handle: 'KD', frames: 30, seed: 52, css: HUDOFF + '#title{display:none!important}', pre: 1300,
    setup: `KD.lock();KD.take();KD.auto(true);`, each: `(i)=>{if(i===-200)KD.view(2);}` },
  { name: 'M3', page: 'dusk-rotor/index.html', handle: 'DUSK', frames: 30, seed: 53, css: HUDOFF + '#title{display:none!important}', pre: 160,
    setup: `DUSK.lock();DUSK.take();DUSK.place(71*64,69*64,40,Math.PI);`, each: `(i)=>{DUSK.inp.cx=innerWidth*0.55;DUSK.inp.cy=innerHeight*0.42;if(i===-14)DUSK.roll();}` },
  { name: 'M4', page: 'dusk-depths/index.html', handle: 'DEPTHS', frames: 30, seed: 54, css: HUDOFF + '#title{display:none!important}', pre: 60,
    setup: `DEPTHS.take();DEPTHS.G.god=true;DEPTHS.lock();DEPTHS.view(0);DEPTHS.ping();`, each: `(i)=>{}` },
  { name: 'M5', page: 'jet-arm/index.html', handle: 'JETARM', frames: 30, seed: 55, css: HUDOFF + '#title{display:none!important}', pre: 200,
    setup: `JETARM.lock();JETARM.take();JETARM.view(0);`, each: `(i)=>{JETARM.inp.cx=innerWidth*0.5;JETARM.inp.cy=innerHeight*0.3;}` },
  { name: 'M6', page: 'knee-down/index.html?course=mountain', handle: 'KD', frames: 30, seed: 56, css: HUDOFF + '#ov{visibility:hidden!important}#title{display:none!important}', pre: 1500,
    setup: `KD.lock();KD.take();KD.auto(true);`, each: `(i)=>{}` },
  { name: 'M7', page: 'dusk-rotor/index.html', handle: 'DUSK', frames: 30, seed: 57, css: HUDOFF + '#title{display:none!important}', pre: 160,
    setup: `DUSK.lock();DUSK.take();DUSK.place(70*64,72*64,30,Math.PI/2);DUSK.view(2);`, each: `(i)=>{DUSK.inp.cx=innerWidth*0.5;DUSK.inp.cy=innerHeight*0.42;if(i>=-60&&i<=-30&&i%6===0)DUSK.fire();}` },
  { name: 'M8', page: 'dusk-depths/index.html', handle: 'DEPTHS', frames: 60, seed: 58, css: HUDOFF + '#title{display:none!important}', pre: 200,
    setup: `DEPTHS.take();DEPTHS.G.god=true;DEPTHS.lock();const s=DEPTHS.groups()[0].ships[1],b=DEPTHS.boat();b.x=s.x+Math.cos(s.psi)*230+Math.sin(s.psi)*40;b.y=s.y-Math.sin(s.psi)*230+Math.cos(s.psi)*40;b.z=-15;b.ordD=15;b.psi=s.psi;b.eng=3;DEPTHS.setLock(s);DEPTHS.view(2);DEPTHS.scope.zoom=4;DEPTHS.inp.cx=innerWidth/2;DEPTHS.inp.cy=innerHeight/2;`,
    each: `(i)=>{}` },
];
