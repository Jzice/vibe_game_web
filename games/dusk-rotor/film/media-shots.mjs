// Stills for the README that are not frames of the film: the trailer poster and the arcade page itself.
import { SHOTS as FILM, HELPERS } from './shots.mjs';
export { HELPERS };
const open = FILM.find(s => s.name === 'OPEN');
export const SHOTS = [
  { ...open, name: 'POSTER', frames: 2,
    overlay: `<div class="tagl"><span style="clip-path:none">Four games, all drawn by code. Play in your browser.<b>四款像素游戏，全部由代码绘制，打开浏览器就能玩</b></span></div>
      <div style="position:fixed;left:50%;top:calc(50% + 380px);transform:translateX(-50%);z-index:6;display:flex;align-items:center;gap:22px;background:#e8483a;color:#fff1d6;font:400 30px/1 'Press Start 2P',monospace;padding:24px 34px 22px 28px;box-shadow:8px 8px 0 #17132b;white-space:nowrap">
      <i style="width:0;height:0;border-left:26px solid #fff1d6;border-top:16px solid transparent;border-bottom:16px solid transparent"></i>WATCH THE TRAILER · 72 S</div>`,
    css: open.css + `header{min-height:100vh!important;padding:0 0 120px!important}.tagl{top:calc(50% + 150px)!important}`,
    each: `(i)=>{}` },
  { name: 'ARCADE', page: 'index.html', handle: null, frames: 2, pre: 0, css: '', setup: `scrollTo(0,0);`, each: `(i)=>{}` },
];
