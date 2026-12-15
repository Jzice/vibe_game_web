// Renderer, scene and lighting from arena.json: the sun with shadows following the action, the level's height fog and
// haze sky (atmosphere.js), and one HDR frame finished by the UE post chain (water-frame.js, ue-post.js).
import * as THREE from "three";
import { Stage, hFovToVFovDeg } from "3a/3d";
import { Atmosphere } from "./atmosphere.js";
import { WaterFrame } from "./water-frame.js";

export { hFovToVFovDeg };

// Calibrated against the Steam screenshots of this arena (docs/steam-reference.md): the sky light's radiance above and
// below the horizon (HDRI_01 is not extracted), and the eye adaptation's compensation (EV) and exposure-scale limits;
// `fixed` replaces adaptation where float render targets are missing (it settles at 0.25-0.39 in the fight views).
const LOOK = {
  sky: [0.8, 0.76, 0.7], ground: [0.25, 0.19, 0.14],
  exposure: { compensation: -2.5, min: 0.2, max: 1.2, fixed: 0.33 },
};

const col = (c, fallback) => {
  if (c == null) return new THREE.Color(fallback);
  if (Array.isArray(c)) return new THREE.Color().setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace);
  return new THREE.Color(c);
};

export class Renderer {
  /** mobile: phone / tablet GPU budget (no supersampling, smaller sun shadow map) */
  constructor(container, { mobile = false } = {}) {
    const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.mobile = mobile;
    r.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1 : 1.5));
    this.shadowSize = mobile ? 1024 : 2048;
    r.setSize(innerWidth, innerHeight);
    r.toneMapping = THREE.NoToneMapping; // the frame's output pass applies UE's filmic curve
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(r.domElement);
    this.renderer = r;
    this.waterFrame = new WaterFrame(r, { exposure: LOOK.exposure });
    this.scene = new THREE.Scene();
    const aspect = innerWidth / Math.max(innerHeight, 1);
    this.camera = new THREE.PerspectiveCamera(hFovToVFovDeg(65, aspect), aspect, 0.1, 3000);
    addEventListener("resize", () => {
      r.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1 : 1.5)); // browser zoom / another display changes the DPR
      r.setSize(innerWidth, innerHeight);
      this.camera.aspect = innerWidth / Math.max(innerHeight, 1);
      this.camera.fov = hFovToVFovDeg(65, this.camera.aspect);
      this.camera.updateProjectionMatrix();
    });
  }

  get dom() { return this.renderer.domElement; }

  setupEnvironment(arena) {
    const s = this.scene;
    const sun = arena.sun || {};
    const dir = new THREE.Vector3(...(sun.direction || [-0.4, -1, -0.3])).normalize();
    // contract: direction the light travels (towards the ground). Light object sits opposite to it.
    if (dir.y > 0) dir.negate();
    this.sunDir = dir;
    const sunColor = col(sun.color, 0xfff1dc), sunIntensity = sun.intensity ?? 3;
    const atmosphere = new Atmosphere(arena, { direction: dir, color: sunColor, intensity: sunIntensity },
      { sky: new THREE.Color(...LOOK.sky), ground: new THREE.Color(...LOOK.ground) });
    atmosphere.install();
    s.fog = new THREE.FogExp2(0x000000, 0); // only switches USE_FOG on: the replaced chunks evaluate the height fog
    this.camera.far = Math.max(600, (arena.fog?.far ?? 400) * 1.5);
    this.camera.updateProjectionMatrix();
    const { background, environment } = atmosphere.bake(this.renderer, (arena.playArea?.center?.[1] ?? 0) + 2);
    s.background = background;
    s.environment = environment;

    const light = new THREE.DirectionalLight(sunColor, sunIntensity);
    light.castShadow = true;
    light.shadow.mapSize.set(this.shadowSize, this.shadowSize);
    const S = 22;
    Object.assign(light.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 200 });
    light.shadow.bias = -0.0002;
    light.shadow.normalBias = this.mobile ? 0.025 : 0.018;
    light.shadow.radius = this.mobile ? 1.5 : 2.5;
    s.add(light, light.target);
    this.sun = light;
    // Fixed light-space basis: snap XY to shadow texels, preserving the light direction.
    this.shadowRight = new THREE.Vector3().crossVectors(dir, light.up).normalize();
    this.shadowUp = new THREE.Vector3().crossVectors(this.shadowRight, dir).normalize();
    this.shadowFocus = new THREE.Vector3();
    this.shadowTexel = 2 * S / this.shadowSize;
  }

  /** Follow the action on a texel grid to stop static surfaces shimmering as the player moves. */
  followSun(focus) {
    if (!this.sun) return;
    const x = focus.dot(this.shadowRight), y = focus.dot(this.shadowUp), t = this.shadowTexel;
    this.shadowFocus.copy(focus)
      .addScaledVector(this.shadowRight, Math.round(x / t) * t - x)
      .addScaledVector(this.shadowUp, Math.round(y / t) * t - y);
    this.sun.target.position.copy(this.shadowFocus);
    this.sun.position.copy(this.shadowFocus).addScaledVector(this.sunDir, -80);
  }

  /** Precompiles shaders & GPU textures up front via 3a/3d Stage.warmUp so first VFX/transform frames never hitch.
   * Compiles against the HDR target the frame renders into (WaterFrame): the program key includes the output colour
   * space, so programs built for the sRGB canvas were all rebuilt on the first frame. (No extraObjects: 3a's warmUp
   * leaves them in its temporary group, detached from the scene; objects outside the scene use compileDetached.) */
  async warmUp(opts = {}) {
    const r = this.renderer, previous = r.getRenderTarget();
    r.setRenderTarget(this.waterFrame.target);
    try {
      return await Stage.prototype.warmUp.call({ renderer: r, scene: this.scene, camera: this.camera, warmUpVariants: [] }, opts);
    } finally {
      r.setRenderTarget(previous);
    }
  }

  /** compiles the materials of an object that is not in the scene (a template or a variant cloned at runtime) for the
   * HDR target with the scene's lights. A material must stay undisposed for three to keep its program cached. */
  compileDetached(object) {
    const r = this.renderer, previous = r.getRenderTarget();
    r.setRenderTarget(this.waterFrame.target);
    try { r.compile(object, this.camera, this.scene); } finally { r.setRenderTarget(previous); }
  }

  /** Camera cut (fight start, restart): eye adaptation snaps to the new view instead of easing over seconds. */
  cut() { this.waterFrame.post.resetExposure(); }

  render() { this.waterFrame.render(this.scene, this.camera); }
}
