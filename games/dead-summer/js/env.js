// Day/night cycle (sun + moon), weather (rain, wetness), sky dome
import * as THREE from 'three';
import { M, wetU } from './tex.js';
import { world } from './props.js';

const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const C = (h) => new THREE.Color(h);
const K = {
  hemiNight: C(0x2c4f96), hemiDay: C(0xc4d2ea), hemiGold: C(0xffc08a), gndNight: C(0x0a1020), gndDay: C(0x8a7a58),
  fogNight: C(0x03060d), fogDay: C(0xcfc09a), fogGold: C(0xd9a26a), fogRain: C(0x6a7078),
  sunLow: C(0xff8d45), sunHigh: C(0xfff0d8), moon: C(0x9ebcff),
};

export class Env {
  constructor(scene) {
    this.scene = scene; this.time = 19.2; this.day = 12; this.rain = 0; this.rainTarget = 0; this.wet = 0; this.auto = true; this.under = false; this.inside = 0; this.inK = 0; this.weatherT = 300 + Math.random() * 240; /* no rain at the start; it comes later and rarely */ this.dayLen = 480;
    this.dir = new THREE.DirectionalLight(0xffffff, 1); this.dir.castShadow = true;
    const s = this.dir.shadow; s.mapSize.set(2048, 2048); s.camera.left = -46; s.camera.right = 46; s.camera.top = 46; s.camera.bottom = -46; s.camera.near = 1; s.camera.far = 260; s.bias = -0.0005; s.normalBias = 0.06; s.radius = 2.5;
    scene.add(this.dir, this.dir.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1); scene.add(this.hemi);
    scene.fog = new THREE.FogExp2(0x000000, 0.005); scene.background = new THREE.Color(0);
    this.sunDir = new THREE.Vector3(); this.moonDir = new THREE.Vector3(); this.night = 0; this.dayF = 1;
    this._c = new THREE.Color(); this._c2 = new THREE.Color();
    this.buildRain(); this.buildSky();
  }
  buildRain() {
    const n = 7000, pos = new Float32Array(n * 6), end = new Float32Array(n * 2), sp = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const x = Math.random() * 70, y = Math.random() * 34, z = Math.random() * 70, v = 0.7 + Math.random() * 0.6;
      pos.set([x, y, z, x, y, z], i * 6); end[i * 2] = 0; end[i * 2 + 1] = 1; sp[i * 2] = sp[i * 2 + 1] = v;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aEnd', new THREE.BufferAttribute(end, 1)); g.setAttribute('aSp', new THREE.BufferAttribute(sp, 1));
    this.rainU = { uTime: wetU.uTime, uC: { value: new THREE.Vector3() }, uAmt: { value: 0 }, uCol: { value: new THREE.Color(0.6, 0.7, 0.85) } };
    const m = new THREE.ShaderMaterial({
      uniforms: this.rainU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float aEnd; attribute float aSp; uniform float uTime; uniform vec3 uC; uniform float uAmt; varying float vA;
        void main(){ vec3 p = position; p.y = mod(p.y - uTime*24.0*aSp, 34.0); vec3 w = vec3(2.2,0.0,1.0)*(p.y/34.0);
          p.xz = uC.xz + mod(p.xz + w.xz*3.0 - uC.xz, 70.0) - 35.0; p += vec3(0.12,-1.0,0.05)*aEnd*1.15*aSp;
          vA = (1.0-aEnd*0.6) * step(fract(aSp*37.0), uAmt);
          gl_Position = projectionMatrix * viewMatrix * vec4(p,1.0); }`,
      fragmentShader: `uniform vec3 uCol; varying float vA; void main(){ gl_FragColor = vec4(uCol*vA, 1.0); }`,
    });
    this.rainMesh = new THREE.LineSegments(g, m); this.rainMesh.frustumCulled = false; this.rainMesh.renderOrder = 5; this.scene.add(this.rainMesh);
    // splashes
    const sn = 2600, spos = new Float32Array(sn * 3), ph = new Float32Array(sn);
    for (let i = 0; i < sn; i++) { spos.set([Math.random() * 60, 0.09, Math.random() * 60], i * 3); ph[i] = Math.random(); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(spos, 3)); sg.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
    const smat = new THREE.ShaderMaterial({
      uniforms: this.rainU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float aPh; uniform float uTime; uniform vec3 uC; uniform float uAmt; varying float vL;
        void main(){ float t = uTime*2.2 + aPh*13.0; float cyc = floor(t); vL = fract(t); vec3 p = position;
          p.xz += vec2(fract(sin(cyc*12.9898+aPh*78.233)*43758.5453), fract(sin(cyc*39.346+aPh*11.135)*24634.63))*60.0;
          p.xz = uC.xz + mod(p.xz - uC.xz, 60.0) - 30.0; vL = aPh < uAmt ? vL : 2.0;
          vec4 mv = viewMatrix*vec4(p,1.0); gl_Position = projectionMatrix*mv; gl_PointSize = (4.0 + vL*16.0) * (42.0 / -mv.z); }`,
      fragmentShader: `uniform vec3 uCol; varying float vL; void main(){ if (vL > 1.0) discard; vec2 q = gl_PointCoord-0.5; q.y *= 1.6; float r = length(q)*2.0; float ring = smoothstep(0.55,0.8,r)*smoothstep(1.0,0.85,r); gl_FragColor = vec4(uCol*ring*(1.0-vL)*1.2, 1.0); }`,
    });
    this.splash = new THREE.Points(sg, smat); this.splash.frustumCulled = false; this.splash.renderOrder = 4; this.scene.add(this.splash);
  }
  buildSky() {
    // sky dome, only visible when the camera tilts up (hold V)
    this.skyU = { uMoonDir: wetU.uMoonDir, uSunDir: { value: new THREE.Vector3() }, uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uNight: { value: 0 }, uCloud: { value: 0 } };
    const m = new THREE.ShaderMaterial({
      uniforms: this.skyU, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position,1.0); gl_Position = p.xyww; }`,
      fragmentShader: `varying vec3 vD; uniform vec3 uMoonDir; uniform vec3 uSunDir; uniform vec3 uTop; uniform vec3 uHor; uniform float uNight; uniform float uCloud;
        float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
        void main(){ vec3 d = normalize(vD); vec3 c = mix(uHor, uTop, smoothstep(-0.05,0.6,d.y));
          vec3 sp = d*380.0; vec3 g = floor(sp); float st = step(0.9982, h(g)) * smoothstep(0.5,0.1,length(fract(sp)-0.5)) * uNight * (1.0-uCloud*0.85) * smoothstep(0.0,0.3,d.y); c += vec3(st)*(1.2+2.0*h(g+1.0));
          float md = max(dot(d,uMoonDir),0.0); float disc = smoothstep(0.9992,0.9995,md);
          vec3 q = d*60.0; float crater = 0.8 + 0.2*h(floor(q*2.0));
          c += vec3(0.75,0.85,1.0)*(disc*3.0*crater + pow(md,400.0)*0.25 + pow(md,30.0)*0.03)*uNight;
          float sd = max(dot(d,uSunDir),0.0); c += vec3(1.0,0.8,0.5)*(smoothstep(0.9993,0.9996,sd)*20.0 + pow(sd,200.0)*0.8 + pow(sd,12.0)*0.25)*(1.0-uNight);
          gl_FragColor = vec4(c,1.0); }`,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), m); this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.scene.add(this.sky);
  }
  setTime(h) { this.time = ((h % 24) + 24) % 24; }
  setRain(v) { this.auto = false; this.rainTarget = v === true ? 1 : v === false ? 0 : +v; this.rain = this.rainTarget; this.wet = this.rainTarget > 0 ? 1 : 0; }
  update(dt, focus, camPos) {
    this.time += dt * 24 / this.dayLen; if (this.time >= 24) { this.time -= 24; this.day++; }
    // weather
    if (this.auto) { this.weatherT -= dt; if (this.weatherT < 0) { this.rainTarget = this.rainTarget > 0 || Math.random() > 0.35 ? 0 : 0.45 + Math.random() * 0.55; this.weatherT = this.rainTarget > 0 ? 45 + Math.random() * 60 : 200 + Math.random() * 220; } }
    this.rain += (this.rainTarget - this.rain) * Math.min(1, dt * 0.25);
    this.wet += ((this.rain > 0.05 ? 1 : 0) - this.wet) * Math.min(1, dt * (this.rain > 0.05 ? 0.12 : 0.02));
    const t = this.time, rain = this.rain;
    // sun: up 5:00 -> 21:00, passes through the south
    const a = (t - 5) / 16 * Math.PI; this.sunDir.set(Math.cos(a), Math.sin(a) * 0.9, Math.abs(Math.sin(a)) * 0.5 + 0.18).normalize();
    if (t < 5 || t > 21) this.sunDir.y = -Math.abs(this.sunDir.y) - 0.05;
    // moon: up 18:30 -> 05:30, passes north-east (in front of the camera, so it mirrors in puddles)
    const b = (((t - 18.5) % 24) + 24) % 24 / 11 * Math.PI; this.moonDir.set(Math.cos(b) * 0.75 + 0.2, Math.sin(b) * 1.25, -Math.sin(b) * 0.8 - 0.12).normalize();
    if (b > Math.PI) this.moonDir.y = -0.3;
    const sy = this.sunDir.y, my = this.moonDir.y;
    const dayF = sstep(-0.1, 0.22, sy), gold = (1 - sstep(0.12, 0.55, sy)) * sstep(-0.12, 0.06, sy);
    this.dayF = dayF; this.night = 1 - sstep(-0.02, 0.16, sy);
    const sunI = 3.6 * sstep(0.0, 0.22, sy) * (1 - 0.65 * rain), moonI = 1.7 * sstep(0.0, 0.25, my) * (1 - sstep(-0.12, 0.02, sy)) * (1 - 0.35 * rain);
    const useSun = sunI >= moonI, d = useSun ? this.sunDir : this.moonDir;
    this.dir.color.copy(useSun ? this._c.copy(K.sunLow).lerp(K.sunHigh, sstep(0.08, 0.5, sy)) : K.moon); this.dir.intensity = useSun ? sunI : moonI;
    this.dir.target.position.set(focus.x, 0, focus.z); this.dir.position.copy(this.dir.target.position).addScaledVector(d, 120);
    this.hemi.color.copy(K.hemiNight).lerp(K.hemiDay, dayF).lerp(K.hemiGold, gold * 0.55); this.hemi.groundColor.copy(K.gndNight).lerp(K.gndDay, dayF);
    this.hemi.intensity = (0.8 + 1.3 * dayF) * (1 - 0.2 * rain);
    const fog = this.scene.fog; fog.color.copy(K.fogNight).lerp(K.fogDay, dayF).lerp(K.fogGold, gold * 0.6).lerp(this._c2.copy(K.fogRain).multiplyScalar(0.08 + dayF * 0.9), rain * 0.6);
    fog.density = 0.0052 + 0.0016 * dayF + 0.003 * rain; this.scene.background.copy(fog.color);
    this.inK += ((this.inside ? 1 : 0) - this.inK) * Math.min(1, dt * 3.5); this.dir.intensity *= 1 - 0.6 * this.inK; this.hemi.intensity *= 1 - 0.55 * this.inK; // outside dims while you are in a cutaway
    { const k = this.ugK || 0; if (k > 0) { this.dir.intensity *= 1 - k; this.hemi.intensity += (1.75 - this.hemi.intensity) * k; this.hemi.color.lerp(this._c.setRGB(0.34, 0.46, 0.5), k); this.hemi.groundColor.lerp(this._c.setRGB(0.1, 0.13, 0.12), k); fog.color.multiplyScalar(1 - k); fog.density += (0.006 - fog.density) * k; this.scene.background.copy(fog.color); if (k > 0.5) { this.night = 1; this.dayF = 0; } }
      fog.density = Math.min(0.99, fog.density) + Math.floor((this.surfR || 0) * 4); } // integer part carries the surface-dissolve radius to every fogged shader
    // night lights
    const on = this.night;
    for (const l of world.lights) l.intensity = l.userData.base * on;
    for (const m of M.nightEmis) m.emissiveIntensity = m.userData.baseI * (0.12 + 0.88 * on);
    // wet ground + sky reflections in puddles
    wetU.uWet.value = this.wet; wetU.uStars.value = rain;
    const moonUp = sstep(0, 0.2, my) * this.night;
    wetU.uMoonDir.value.copy(useSun ? this.sunDir : this.moonDir);
    wetU.uMoonCol.value.setRGB(0.8, 0.9, 1.0).multiplyScalar(useSun ? 2.5 * dayF : 1.25 * moonUp * (1 - rain * 0.3));
    wetU.uSkyCol.value.copy(K.hemiNight).multiplyScalar(0.1).lerp(this._c.copy(K.hemiDay).multiplyScalar(0.8), dayF).lerp(K.fogGold, gold * 0.5);
    // rain particles
    this.rainU.uC.value.copy(focus); this.rainU.uAmt.value = rain; this.rainMesh.visible = this.splash.visible = rain > 0.02 && !this.under; this.sky.visible = !this.under;
    this.rainU.uCol.value.setRGB(0.55, 0.65, 0.8).multiplyScalar(0.10 + 0.35 * dayF);
    // sky dome
    this.sky.position.copy(camPos); this.skyU.uSunDir.value.copy(this.sunDir); this.skyU.uNight.value = this.night; this.skyU.uCloud.value = rain;
    this.skyU.uTop.value.setRGB(0.01, 0.02, 0.06).lerp(this._c.setRGB(0.22, 0.42, 0.85), dayF).lerp(this._c.setRGB(0.25, 0.27, 0.3).multiplyScalar(0.1 + dayF), rain * 0.8);
    this.skyU.uHor.value.setRGB(0.03, 0.05, 0.1).lerp(this._c.setRGB(0.75, 0.82, 0.95), dayF).lerp(this._c.setRGB(1.0, 0.5, 0.2), gold * 0.7).lerp(this._c.setRGB(0.3, 0.32, 0.35).multiplyScalar(0.1 + dayF), rain * 0.8);
  }
}
