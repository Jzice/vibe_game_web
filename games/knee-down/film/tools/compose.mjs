// Cuts the recorded shots into the film: hard cuts inside a section, a 0.5 s Bayer dissolve between sections.
//   node tools/compose.mjs [master|web]
import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
const FILM = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const FF = process.env.FFMPEG || 'ffmpeg', S = p => path.join(FILM, 'build/shots', p + '.mp4');
const SEGS = [['OPEN'], ['J1', 'J2', 'J3', 'J4'], ['K1', 'K2', 'K3', 'K4'], ['R1', 'R2', 'R3', 'R4'],
  ['D1', 'D2', 'D3', 'D4', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8'], ['END']];
const AT = [6, 20, 34, 46, 64];                   // dissolve starts, from DIRECTION.md
// the games' own 4x4 Bayer matrix, on 6-pixel cells: a cell flips once progress passes its threshold
const c = (k) => `mod(floor(X/${k}),2)`, r = (k) => `mod(floor(Y/${k}),2)`;
const BAYER = `(4*(2*abs(${c(6)}-${r(6)})+${r(6)})+2*abs(${c(12)}-${r(12)})+${r(12)}+0.5)/16`;
const mode = process.argv[2] || 'master';
const inputs = SEGS.flat(), args = ['-y', '-loglevel', 'error'];
for (const n of inputs) args.push('-i', S(n));
args.push('-i', path.join(FILM, 'build/audio/mix-norm.wav'));
let g = [], k = 0;
SEGS.forEach((seg, si) => { const ins = seg.map(() => `[${k++}:v]`).join(''); g.push(`${ins}concat=n=${seg.length}:v=1:a=0,settb=1/60,fps=60[s${si}]`); });
let cur = 's0';
AT.forEach((t, i) => { const out = i === AT.length - 1 ? 'vx' : `x${i}`; g.push(`[${cur}][s${i + 1}]xfade=transition=custom:duration=0.5:offset=${t}:expr='if(lt(${BAYER},P),A,B)'[${out}]`); cur = out; });
g.push(`[vx]format=yuv420p[v]`);
fs.writeFileSync(path.join(FILM, 'build/graph.txt'), g.join(';\n'));
args.push('-/filter_complex', path.join(FILM, 'build/graph.txt'), '-map', '[v]', '-map', `${inputs.length}:a`);
const out = path.join(FILM, 'build', mode === 'web' ? 'last-light-arcade-web.mp4' : 'last-light-arcade.mp4');
if (mode === 'web') args.push('-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-maxrate', '2.4M', '-bufsize', '5M', '-tune', 'animation');
else args.push('-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-tune', 'animation');
args.push('-r', '60', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', out);
const t0 = Date.now(); const p = spawnSync(FF, args, { stdio: 'inherit' });
console.log(mode, 'done in', ((Date.now() - t0) / 1000).toFixed(0), 's, exit', p.status, out);
