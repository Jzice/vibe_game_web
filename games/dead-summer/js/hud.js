// HUD: minimap, clock, stat bars, hotbar, weapon + weight, world-anchored prompts
import { world } from './props.js';
import { ITEMS, SLOTS, DEFAULTS } from './gear.js';
import { WEAPONS, AMMO, FIREARMS } from './weapons.js';

const $ = (id) => document.getElementById(id);
const IC = {
  health: '<svg viewBox="0 0 24 24"><path d="M8.5 2h7v6.5H22v7h-6.5V22h-7v-6.5H2v-7h6.5z"/></svg>',
  stamina: '<svg viewBox="0 0 24 24"><circle cx="15.5" cy="3.6" r="2.6"/><path d="M12.6 7.2l-5 1.6-2.2 4.4 2.2 1 1.6-3.2 2-.6-1.8 6-4.6 5.2 2 1.8 5-5.6.9-2.9 2.9 2.9v6h2.8v-7.2l-3-3.4 1-3.6 1.6 2.2 4.6 1 .5-2.4-3.6-.9-2.6-4.3z"/></svg>',
  hunger: '<svg viewBox="0 0 24 24"><path d="M5 1h1.6v7h1.2V1h1.6v7h1.2V1h1.6v8.5c0 1.8-1.2 2.9-2.6 3.3V23H7.2V12.800C5.800 12.400 4.600 11.300 4.600 9.500V1zM16 1c3 1 4.400 4.500 4.400 8.500 0 2.300-1 3.700-2.200 4.300V23h-2.400V1z"/></svg>',
  thirst: '<svg viewBox="0 0 24 24"><path d="M12 1.500C8.500 7 5 10.800 5 15.200 5 19.300 8.100 22.500 12 22.500s7-3.200 7-7.300C19 10.800 15.500 7 12 1.500z"/></svg>',
  sleep: '<svg viewBox="0 0 24 24"><path d="M1 5h2.400v8H22c1 0 1.500.6 1.500 1.500V20h-2.400v-3H3.400v3H1zM4.600 9a2.600 2.600 0 1 1 5.200 0 2.600 2.600 0 0 1-5.200 0zM11 7.500h7.500c2 0 3.500 1.500 3.500 3.500v1H11z"/></svg>',
  pin: '<svg viewBox="0 0 13 17"><path fill="#e9e4d6" d="M6.500 0C2.900 0 0 2.800 0 6.300 0 10.800 6.500 17 6.500 17S13 10.800 13 6.300C13 2.800 10.100 0 6.500 0zm0 9a2.700 2.700 0 1 1 0-5.400 2.700 2.700 0 0 1 0 5.400z"/></svg>',
  moon: '<svg viewBox="0 0 20 20"><path fill="#e9e4d6" d="M13.500 1.200A9 9 0 1 0 18.800 14 7.500 7.500 0 0 1 13.500 1.200z"/></svg>',
  sun: '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="4.500" fill="#e9e4d6"/><g stroke="#e9e4d6" stroke-width="1.800"><path d="M10 .5v3M10 16.500v3M.5 10h3M16.500 10h3M3.300 3.300l2.100 2.100M14.600 14.600l2.100 2.100M3.300 16.700l2.100-2.100M14.600 5.400l2.100-2.100"/></g></svg>',
  pack: '<svg viewBox="0 0 30 34"><path d="M10 3.500C10 1.500 12 0 15 0s5 1.500 5 3.500V5c4 1 7 4.500 7 9v16c0 2.200-1.800 4-4 4H7c-2.200 0-4-1.800-4-4V14c0-4.500 3-8 7-9zm2.600 1h4.800V3.600c0-.7-1-1.200-2.400-1.200s-2.400.5-2.400 1.200zM9 13v3.500h12V13zm-.5 9.500V28h13v-5.500h-3v2.300h-2.300v-2.300z" fill-rule="evenodd"/></svg>',
  crowbar: '<svg viewBox="0 0 92 86"><defs><linearGradient id="cb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2523f"/><stop offset="1" stop-color="#8f1d16"/></linearGradient></defs><path d="M12 80 L62 18 C66 12 74 9 79 13 C82 16 81 20 78 22" fill="none" stroke="#140a08" stroke-width="9" stroke-linecap="round"/><path d="M12 80 L62 18 C66 12 74 9 79 13 C82 16 81 20 78 22" fill="none" stroke="url(#cb)" stroke-width="5.500" stroke-linecap="round"/><path d="M15 76 L60 20" stroke="#ff9a85" stroke-width="1.200" opacity=".7"/><path d="M9 84l5-7 3 2.500-4.500 6z" fill="#b8b2a6"/></svg>',
  torchBig: '<svg viewBox="0 0 92 86"><g transform="rotate(-38 46 46)"><rect x="14" y="36" width="44" height="18" rx="3" fill="#a52a20" stroke="#1a0a08" stroke-width="2"/><rect x="20" y="36" width="5" height="18" fill="#6e1812"/><rect x="30" y="36" width="5" height="18" fill="#6e1812"/><path d="M58 33h8l10-6v36l-10-6h-8z" fill="#c9c4b6" stroke="#1a0a08" stroke-width="2"/><ellipse cx="77" cy="45" rx="3.500" ry="17" fill="#fff3c2"/></g></svg>',
  torch: '<svg viewBox="0 0 52 52"><g transform="rotate(-35 26 26)"><rect x="6" y="20" width="26" height="12" rx="2" fill="#a52a20" stroke="#150806" stroke-width="1.500"/><rect x="10" y="20" width="3" height="12" fill="#6e1812"/><rect x="16" y="20" width="3" height="12" fill="#6e1812"/><path d="M32 18h5l7-4v24l-7-4h-5z" fill="#c9c4b6" stroke="#150806" stroke-width="1.500"/><ellipse cx="44.500" cy="26" rx="2.200" ry="11.500" fill="#fff3c2"/></g></svg>',
  bandage: '<svg viewBox="0 0 52 52"><g transform="rotate(-20 26 26)"><rect x="8" y="16" width="34" height="22" rx="10" fill="#e6dfcf" stroke="#2a2420" stroke-width="1.500"/><ellipse cx="38" cy="27" rx="6" ry="11" fill="#cfc6b2" stroke="#2a2420" stroke-width="1.500"/><ellipse cx="38" cy="27" rx="2" ry="4" fill="#5a5044"/><path d="M12 22h20M11 27h21M12 32h20" stroke="#b9ae98" stroke-width="1.200"/><path d="M22 20v6M19 23h6" stroke="#c0392b" stroke-width="2.400"/></g></svg>',
  can: '<svg viewBox="0 0 52 52"><defs><linearGradient id="cn" x1="0" x2="1"><stop offset="0" stop-color="#6e6a62"/><stop offset=".35" stop-color="#d9d4c8"/><stop offset="1" stop-color="#5a564e"/></linearGradient></defs><rect x="13" y="9" width="26" height="36" rx="3" fill="url(#cn)" stroke="#1c1a17" stroke-width="1.500"/><rect x="13" y="17" width="26" height="19" fill="#a0522d"/><rect x="13" y="17" width="26" height="4" fill="#d9b24a"/><path d="M18 26h16M18 30h11" stroke="#f1e2c0" stroke-width="2"/><ellipse cx="26" cy="10" rx="13" ry="3.200" fill="#bdb8ac" stroke="#1c1a17" stroke-width="1.200"/><path d="M13 13.500h26M13 41h26" stroke="#3a3731" stroke-width="1"/></svg>',
  aa: '<svg viewBox="0 0 52 52"><g transform="rotate(-18 26 26)"><rect x="10" y="12" width="13" height="30" rx="2.5" fill="#e2b81e" stroke="#15120a" stroke-width="1.5"/><rect x="10" y="12" width="13" height="9" fill="#22201c"/><rect x="14" y="8.500" width="5" height="4" fill="#b9b4a8" stroke="#15120a" stroke-width="1.2"/><rect x="28" y="12" width="13" height="30" rx="2.5" fill="#e2b81e" stroke="#15120a" stroke-width="1.5"/><rect x="28" y="12" width="13" height="9" fill="#22201c"/><rect x="32" y="8.500" width="5" height="4" fill="#b9b4a8" stroke="#15120a" stroke-width="1.2"/><path d="M14 31h5M16.500 28.500v5M32 31h5" stroke="#15120a" stroke-width="1.6"/></g></svg>',
  pistol: '<svg viewBox="0 0 52 52"><path d="M7 15h36v3h2v6H30c-1.500 0-2.500 1-2.500 2.500V29h-6l-2 14c-.200 1.200-1 2-2.200 2H11c-1.300 0-2-1-1.800-2.200L12 25H9c-1.200 0-2-.8-2-2z" fill="#3b3d42" stroke="#0c0c0d" stroke-width="1.500"/><path d="M9 17.500h32" stroke="#6a6d73" stroke-width="1.500"/><path d="M22 25h5v3c0 2-1.500 3.500-3.500 3.500H21z" fill="none" stroke="#0c0c0d" stroke-width="1.500"/><path d="M13 30l-1.500 12M16 30l-1.500 12" stroke="#25262a" stroke-width="1.200"/></svg>',
  bat: '<svg viewBox="0 0 52 52"><g transform="rotate(-45 26 26)"><path d="M4 23.5h13l26-3.2c3.2 0 5 2.5 5 5.7s-1.8 5.7-5 5.7L17 28.5H4z" fill="#c89a5c" stroke="#1a120a" stroke-width="1.5"/><path d="M19 25h24" stroke="#e8c48a" stroke-width="1.2"/><rect x="3" y="22.6" width="11" height="6.8" rx="1" fill="#1c1c1e"/><rect x="1.2" y="21.2" width="2.6" height="9.6" rx="1" fill="#1c1c1e"/></g></svg>',
  machete: '<svg viewBox="0 0 52 52"><g transform="rotate(-40 26 26)"><path d="M17 21.5h24c4.5 0 8 2 9 5-2.2 2.3-5.5 3.5-9.5 3.5H17z" fill="#c8ccd0" stroke="#15171a" stroke-width="1.5"/><path d="M19 23h22" stroke="#f4f6f8" stroke-width="1.1"/><rect x="3" y="22.5" width="13.5" height="7" rx="2" fill="#2a1d14" stroke="#0c0a08" stroke-width="1.2"/><rect x="15.5" y="19.5" width="2.6" height="13" fill="#2a1d14"/></g></svg>',
  shotgun: '<svg viewBox="0 0 52 52"><g transform="rotate(-32 26 26)"><path d="M1.5 26.5L15 22.6v7.6L3.5 34z" fill="#7a4a2a" stroke="#120a06" stroke-width="1.3"/><rect x="15" y="21.6" width="10" height="7.2" fill="#2a2b2e" stroke="#0c0c0d" stroke-width="1.2"/><rect x="25" y="21.8" width="25.5" height="2.8" fill="#2a2b2e" stroke="#0c0c0d" stroke-width="1"/><rect x="25" y="25" width="19" height="2.3" fill="#2a2b2e"/><rect x="28.5" y="24.2" width="10.5" height="4.6" rx="1.2" fill="#7a4a2a" stroke="#120a06" stroke-width="1"/><path d="M17.5 28.8l-1.6 4.4h3.2l1.2-4.4" fill="#2a2b2e"/></g></svg>',
  rifle: '<svg viewBox="0 0 52 52"><g transform="rotate(-32 26 26)"><path d="M0.5 27.5L13.5 24v6.6L2.5 34z" fill="#8a5432" stroke="#120a06" stroke-width="1.3"/><path d="M13.5 24.2h23l-1.6 3.8H13.5z" fill="#8a5432" stroke="#120a06" stroke-width="1"/><rect x="14" y="22.6" width="10" height="3.6" fill="#2a2b2e"/><rect x="24" y="23.2" width="27" height="1.9" fill="#2a2b2e" stroke="#0c0c0d" stroke-width=".6"/><rect x="14.5" y="17.6" width="14" height="3.4" rx="1.6" fill="#2a2b2e" stroke="#0c0c0d" stroke-width="1"/><path d="M18 21v1.8M25 21v1.8" stroke="#2a2b2e" stroke-width="1.6"/><circle cx="26" cy="26.6" r="1.2" fill="#2a2b2e"/></g></svg>',
  ammo: '<svg viewBox="0 0 52 52"><g fill="#d8a840" stroke="#2a1d08" stroke-width="1.2"><path d="M11 44V22c0-6 3-10 4.5-11 1.5 1 4.5 5 4.5 11v22z"/><path d="M22 44V22c0-6 3-10 4.5-11 1.5 1 4.5 5 4.5 11v22z"/><path d="M33 44V22c0-6 3-10 4.5-11 1.5 1 4.5 5 4.5 11v22z"/></g><path d="M11 38h9M22 38h9M33 38h9" stroke="#8a6420" stroke-width="2"/></svg>',
};
const BIG = (svg) => svg.replace('viewBox="0 0 52 52"', 'viewBox="-6 -4 64 60"');
// hotbar: 1 headlamp · 2 melee · 3 pistol · 4 shotgun · 5 rifle · 6 bandage · 7 food · 8 batteries
export const HOT = ['torch', 'melee', 'pistol', 'shotgun', 'rifle', 'bandage', 'can', 'aa'];

export class Hud {
  constructor() {
    $('stats').innerHTML = ['health', 'stamina', 'hunger', 'thirst', 'sleep'].map((k, i) => `<div class="st">${IC[k]}<div class="bar ${i === 0 ? 'r' : ''}"><i id="b_${k}"></i></div></div>`).join('');
    $('tags').innerHTML = '<div class="tag"><b></b><span id="bit">BITTEN 21 H</span></div><div class="tag c"><b></b><span id="cold">COLD</span></div>';
    $('hot').innerHTML = HOT.map((k, i) => `<div class="slot" id="s${i}"><span class="n">${i + 1}</span><div class="ic" id="ic${i}">${k === 'melee' ? IC.crowbar : IC[k]}</div><span class="q" id="q${i}"></span></div>`).join('');
    $('s0').insertAdjacentHTML('beforeend', '<div class="bat"><i id="batb"></i></div><span class="bp" id="batp"></span>');
    $('s1').insertAdjacentHTML('beforeend', '<div class="bat"><i id="mdur"></i></div>');
    $('wpn').innerHTML = `<div class="am" id="wam"></div><div id="wic">${IC.crowbar}</div><div class="dur"><i id="dur" style="width:46%"></i></div><div class="lb" id="wlb">CROWBAR</div>`;
    this.k = {};
    $('wgt').innerHTML = `${IC.pack}<div class="lb" id="wtl">WEIGHT 22 / 28 KG</div><div class="ar" id="arm">ARMOR 0</div>`;
    this.mm = $('mm').firstElementChild.getContext('2d'); this.slot = -1; this.clockKey = ''; this.toastT = 0;
    // dotted teal pattern
    const pc = document.createElement('canvas'); pc.width = pc.height = 6; const pg = pc.getContext('2d'); pg.fillStyle = '#2e9084'; pg.fillRect(0, 0, 6, 6); pg.fillStyle = '#3fb0a2'; pg.fillRect(0, 0, 2, 2); pg.fillRect(3, 3, 2, 2);
    this.pat = this.mm.createPattern(pc, 'repeat');
  }
  toast(msg) { const t = $('toast'); t.textContent = msg; t.style.opacity = 1; this.toastT = 2.2; }
  update(dt, g) {
    const p = g.player, e = g.env;
    for (const k of ['health', 'stamina', 'hunger', 'thirst', 'sleep']) $('b_' + k).style.width = Math.max(0, Math.min(100, p.stats[k])) + '%';
    const hh = Math.floor(e.time), mm = Math.floor((e.time - hh) * 60), key = hh + ':' + mm + ':' + e.day + (e.night > 0.5);
    if (key !== this.clockKey) { this.clockKey = key; $('clock').innerHTML = `${e.night > 0.5 ? IC.moon : IC.sun}<span class="t">${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}</span><span class="d">DAY ${e.day}</span>`; }
    const w = p.weapon, W = WEAPONS[w], fire = !W.melee, wk = p.slot + w;
    if (wk !== this.slot) {
      this.slot = wk; for (let i = 0; i < 8; i++) $('s' + i).classList.toggle('on', i === p.slot);
      $('wic').innerHTML = p.slot === 0 ? IC.torchBig : w === 'crowbar' ? IC.crowbar : BIG(IC[w]); $('wlb').textContent = p.slot === 0 ? 'HEADLAMP' : W.name; $('ic1').innerHTML = IC[p.melee];
    }
    $('dur').style.width = (fire ? p.mag[w] / W.mag * 100 : p.slot === 0 ? p.battery : p.dur[p.melee]) + '%'; $('dur').style.background = p.slot === 0 && p.battery >= 20 ? 'var(--teal)' : fire ? '#e9e4d6' : '';
    { const am = fire ? `${p.mag[w]}<small> / ${p.res[W.ammo]}</small>` : ''; if (this.k.am !== am) { this.k.am = am; $('wam').innerHTML = am; } }
    for (let i = 2; i <= 4; i++) { const g = FIREARMS[i - 2], own = p.guns.includes(g), q = own ? `${p.mag[g]}/${p.res[WEAPONS[g].ammo]}` : ''; if (this.k['q' + i] !== q) { this.k['q' + i] = q; $('q' + i).textContent = q; $('ic' + i).style.opacity = own ? 1 : 0.18; } }
    { const q5 = p.bandages ? '×' + p.bandages : '', q6 = p.food ? '×' + p.food : ''; if (this.k.q5 !== q5) { this.k.q5 = q5; $('q5').textContent = q5; $('ic5').style.opacity = p.bandages ? 1 : 0.18; } if (this.k.q6 !== q6) { this.k.q6 = q6; $('q6').textContent = q6; $('ic6').style.opacity = p.food ? 1 : 0.18; } }
    $('mdur').style.width = p.dur[p.melee] + '%';
    { const rl = $('reload'); let t = ''; if (fire && !p.driving) { if (p.reloadT > 0) t = 'RELOADING…'; else if (p.mag[w] === 0) t = p.res[W.ammo] > 0 ? 'EMPTY — PRESS R TO RELOAD' : 'NO ' + AMMO[W.ammo].name + ' AMMO'; }
      if (this.k.rl !== t) { this.k.rl = t; rl.textContent = t; rl.style.display = t ? 'block' : 'none'; } }
    const bt = Math.ceil(p.battery), low = p.battery < 20; $('batb').style.width = bt + '%'; $('batb').style.background = low ? 'var(--red)' : ''; $('batp').textContent = bt + '%'; $('batp').style.color = low ? 'var(--red)' : '';
    $('q7').textContent = p.batteries ? '×' + p.batteries : ''; $('ic7').style.opacity = p.batteries ? 1 : 0.18;
    const lb = $('lowbat'); lb.style.display = low && p.torchOn && !p.driving ? 'block' : 'none'; if (low) lb.textContent = p.battery <= 0 ? 'BATTERY DEAD' + (p.batteries ? ' — B TO SWAP' : '') : 'LOW BATTERY' + (p.batteries ? ' — B TO SWAP' : '');
    const gs = p.gear; $('wtl').textContent = `WEIGHT ${gs.weight} / ${gs.cap} KG`; $('arm').textContent = `ARMOR ${gs.armor} · NOISE ${gs.noise > 0 ? '+' : ''}${gs.noise}`;
    const dr = $('drive'); dr.style.display = p.driving ? 'block' : 'none'; if (p.driving) dr.innerHTML = `${Math.round(Math.abs(g.car.v) * 3.6)} km/h &nbsp;&nbsp;&nbsp; fuel ${Math.round(g.car.fuel)} L`;
    $('cold').textContent = e.rain > 0.3 ? 'WET' : e.night > 0.5 ? 'COLD' : 'WARM';
    // target
    const t = world.target, dx = t.x - p.p.x, dz = t.z - p.p.z, dist = Math.round(Math.hypot(dx, dz) / 5) * 5;
    const ang = Math.atan2(dx, -dz) - g.camYaw; // screen-space bearing
    $('tgt').innerHTML = `${IC.pin}<span>${t.name}&nbsp; ${dist} M</span><span class="arr" style="transform:rotate(${ang}rad)">▲</span>`;
    $('dmg').style.opacity = Math.max(0, p.hurtT) * 1.2;
    if (this.toastT > 0) { this.toastT -= dt; if (this.toastT <= 0) $('toast').style.opacity = 0; }
    this.minimap(g);
  }
  minimap(g) {
    const c = this.mm, S = 256, p = g.player, sc = 1.05;
    if (p.floor === 2) { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = this.pat; c.fillRect(0, 0, S, S); c.fillStyle = '#f1eee4'; c.fillRect(64, 150, 128, 34); c.fillStyle = '#1d5a52'; c.font = '26px "Bebas Neue"'; c.textAlign = 'center'; c.fillText('NO MAP', 128, 177); c.translate(128, 100); c.rotate(-p.facing + Math.PI - g.camYaw); c.fillStyle = '#d6352b'; c.beginPath(); c.moveTo(0, -9); c.lineTo(6, 7); c.lineTo(0, 3); c.lineTo(-6, 7); c.closePath(); c.fill(); return; }
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = this.pat; c.fillRect(0, 0, S, S);
    c.translate(S / 2, S / 2); c.rotate(-g.camYaw); c.scale(sc, sc); c.translate(-p.p.x, -p.p.z);
    c.fillStyle = 'rgba(214,190,96,.55)'; c.fillRect(5.5, -76, 170, 34); c.fillRect(-175.5, -76, 170, 34);
    c.fillStyle = '#f1eee4'; for (const r of world.roads) c.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
    c.fillStyle = 'rgba(241,238,228,.5)'; c.fillRect(6, -31, 52, 26); c.fillRect(-36, -31, 30, 26);
    c.strokeStyle = '#1d5a52'; c.lineWidth = 1.2; c.setLineDash([3, 2]); for (const z of [-80.6, -84.9]) { c.beginPath(); c.moveTo(-200, z); c.lineTo(200, z); c.stroke(); } c.setLineDash([]);
    for (const b of world.buildings) { c.fillStyle = '#fbf9f2'; c.fillRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0); c.strokeStyle = '#1d5a52'; c.lineWidth = 0.8; c.strokeRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0); }
    c.fillStyle = '#fbf9f2'; c.fillRect(33.500, -23.200, 15, 10.500); c.fillRect(18, -110, 22, 16); c.fillRect(-57, -121, 10, 10);
    c.fillStyle = '#d6352b'; for (const z of g.zombies) if (!z.dead && Math.hypot(z.p.x - p.p.x, z.p.z - p.p.z) < 60) { c.beginPath(); c.arc(z.p.x, z.p.z, 2.2, 0, 6.28); c.fill(); }
    // target pin
    const t = world.target; c.fillStyle = '#d6352b'; c.beginPath(); c.arc(t.x, t.z - 2, 3.4, 0, 6.28); c.fill(); c.fillStyle = '#fbf9f2'; c.beginPath(); c.arc(t.x, t.z - 2, 1.3, 0, 6.28); c.fill();
    // player arrow
    c.translate(p.p.x, p.p.z); c.rotate(-p.facing + Math.PI); c.scale(1 / sc, 1 / sc);
    c.fillStyle = '#111'; c.beginPath(); c.moveTo(0, -11); c.lineTo(8, 9); c.lineTo(0, 4.500); c.lineTo(-8, 9); c.closePath(); c.fill();
    c.fillStyle = '#d6352b'; c.beginPath(); c.moveTo(0, -8); c.lineTo(5.500, 6.500); c.lineTo(0, 3); c.lineTo(-5.500, 6.500); c.closePath(); c.fill();
  }
  inventory(open, gear, owned, gs, bat = 0, p = null) {
    $('inv').style.display = open ? 'block' : 'none'; if (!open) return;
    const st = (it) => `ARMOR ${it.armor} · ${it.weight} KG · NOISE ${it.noise > 0 ? '+' : ''}${it.noise}`;
    $('invL').innerHTML = SLOTS.map((s) => { const it = ITEMS[gear[s]]; return `<div class="row ${gear[s] !== DEFAULTS[s] ? 'mod' : ''}" data-un="${s}"><div class="sl">${s}</div><div class="nm">${it.name}<div class="sx">${it.name === '—' ? 'EMPTY' : st(it)}</div></div></div>`; }).join('');
    const bag = owned.filter((id) => !Object.values(gear).includes(id));
    const gun = (g) => `<div class="row sm ${p.weapon === g ? 'mod' : ''}" data-gun="${g}"><div class="sl">FIREARM</div><div class="nm">${WEAPONS[g].name}<div class="sx">${p.mag[g]} / ${WEAPONS[g].mag} LOADED · ${AMMO[WEAPONS[g].ammo].name} · HOTKEY ${WEAPONS[g].slot + 1}</div></div></div>`;
    $('invR').innerHTML = (p ? `<h3>WEAPONS · AMMO</h3>` + p.guns.map(gun).join('') + `<div class="row sm" style="cursor:default"><div class="sl">AMMO</div><div class="nm" style="font-size:calc(var(--u)*17)">${['9mm', '12ga', '308'].map((a) => `${AMMO[a].name} <b style="color:var(--teal);font-weight:400">×${p.res[a]}</b>`).join(' &nbsp; ')}<div class="sx">FIND MORE IN CARS · DESKS · SHELVES</div></div></div>` : '')
      + `<h3>BACKPACK · LOOTED GEAR</h3>` + (bag.length ? bag.map((id) => `<div class="row" data-eq="${id}"><div class="sl">${ITEMS[id].slot}</div><div class="nm">${ITEMS[id].name}<div class="sx">${st(ITEMS[id])}</div></div></div>`).join('') : '<div class="row" style="opacity:.5;cursor:default"><div class="nm" style="font-size:calc(var(--u)*15)">NOTHING SPARE — LOOT WITH F</div></div>')
      + `<div class="row" style="cursor:default;${bat ? '' : 'opacity:.45'}"><div class="sl">ITEM</div><div class="nm">AA BATTERIES ×${bat}<div class="sx">0.1 KG EACH · B TO SWAP INTO THE HEADLAMP</div></div></div>`
      + `<div class="tot"><div>ARMOR<b>${gs.armor}</b></div><div>WEIGHT<b>${gs.weight}<span style="font-size:55%;opacity:.6"> / ${gs.cap}</span></b></div><div>NOISE<b>${gs.noise > 0 ? '+' : ''}${gs.noise}</b></div></div>`;
  }
  // world-anchored labels (interaction prompt, ammo pips)
  anchor(el, v, cam, show) {
    if (!show) { el.style.display = 'none'; return; }
    v.project(cam); el.style.display = 'flex'; el.style.left = ((v.x * 0.5 + 0.5) * 100) + 'vw'; el.style.top = ((-v.y * 0.5 + 0.5) * 100) + 'vh';
  }
  prompt(pos, cam, label, key = 'F', hold = false) { const el = $('prompt'); if (label && el.dataset.l !== label) { el.innerHTML = `${hold ? '<span>HOLD</span>' : ''}<b>${key}</b><em>${label}</em>`; el.dataset.l = label; } this.anchor(el, pos, cam, !!label); }
  zbar(pos, cam, frac, show) { const el = $('zbar'), k = Math.max(0, Math.ceil(frac * 8)); if (el.dataset.k !== '' + k) { el.dataset.k = k; el.innerHTML = Array.from({ length: 8 }, (_, i) => `<i class="${i < k ? '' : 'e'}"></i>`).join(''); } this.anchor(el, pos, cam, show); }
  pips(pos, cam, ammo, show, n = 7, shell = false) { const el = $('pips'); const k = ammo + ':' + n + shell; if (el.dataset.k !== k) { el.dataset.k = k; el.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < ammo ? '' : 'e'}${shell ? ' s' : ''}"></i>`).join(''); } this.anchor(el, pos, cam, show); }
}
