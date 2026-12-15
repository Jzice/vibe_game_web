// UE ExponentialHeightFog with volumetric fog, evaluated analytically for every fogged material (three's fog chunks
// are replaced) and for the sky. Level values: arena.json fog.ue (CLSSplinePrismVolume_0). Unit mapping from ThreeRT
// ExponentialHeightFog.fromUnreal (MIT, github.com/meshy-dev/ThreeRT packages/scene/src/core.ts): extinction (1/m) =
// FogDensity * ln2^2 / 10 * exp(-FogHeightFalloff * ln2 / 10 * (y - height)). Lit scattering is single scattering of
// the sun (Henyey-Greenstein) and the sky light, without volume shadows, inside VolumetricFogDistance; beyond it the
// height fog only absorbs (the level's FogInscatteringLuminance is black). As in the level, the sky light (a specified
// cubemap there, a two-tone dome here) lights the scene, and the visible sky is the fog: SkyAtmosphere is hidden.
// The fromUnreal mapping: Copyright (c) 2026 Meshy LLC, MIT License (full notice in ue-post.js).
import * as THREE from "three";

// lights.json CLSSplinePrismVolume_0 VolumetricFogScatteringDistribution (not carried into arena.json).
const SCATTERING_G = 0.5;

const glslFloat = (x) => { const s = Number(x).toPrecision(8); return /[.e]/.test(s) ? s : `${s}.0`; };
const glslVec3 = (v) => `vec3(${glslFloat(v.x ?? v.r)}, ${glslFloat(v.y ?? v.g)}, ${glslFloat(v.z ?? v.b)})`;

export class Atmosphere {
  /** sun: { direction (travel, normalised), color (linear), intensity }; sky / ground: sky light radiance above and
   *  below the horizon (environment lighting; the fog scatters their average). */
  constructor(arena, sun, { sky, ground }) {
    const ue = arena.fog?.ue ?? {}, ln2 = Math.LN2;
    this.sky = sky; this.ground = ground;
    // CLS volumes blend their component settings into the CLS manager's fog component, which sits at the manager's
    // origin, UE Z = 0 [INFERENCE: the volume's own component placement is not used].
    const height = -(arena.originUE?.[2] ?? 0) / 100;
    const layer = (density = 0, falloff = 0) => new THREE.Vector3(density * ln2 * ln2 / 10, falloff * ln2 / 10, height);
    const albedo = new THREE.Color(1, 1, 1), a = ue.VolumetricFogAlbedo;
    if (a) albedo.setRGB(a.R / 255, a.G / 255, a.B / 255, THREE.SRGBColorSpace);
    const sunScatter = albedo.clone().multiply(sun.color).multiplyScalar(sun.intensity);
    this.glsl = `
      const vec3 ATMO_LAYER0 = ${glslVec3(layer(ue.FogDensity, ue.FogHeightFalloff))};
      const vec3 ATMO_LAYER1 = ${glslVec3(layer(ue.SecondFogData?.FogDensity, ue.SecondFogData?.FogHeightFalloff))};
      const float ATMO_RANGE = ${glslFloat((ue.VolumetricFogDistance ?? 0) / 100)};
      const vec3 ATMO_TO_SUN = ${glslVec3(sun.direction.clone().negate())};
      const vec3 ATMO_SUN = ${glslVec3(sunScatter)};
      const vec3 ATMO_SKY = ${glslVec3(albedo.clone().multiply(sky.clone().add(ground).multiplyScalar(0.5)))};
      // Optical depth of one layer (x density at its height, y falloff, z height) along y0 + ray.
      float atmoDepth(vec3 layer, float y0, vec3 ray) {
        float k = max(layer.y * ray.y, -80.0);
        float base = layer.x * exp(clamp(-layer.y * (y0 - layer.z), -80.0, 80.0));
        return base * length(ray) * (abs(k) > 1e-4 ? (1.0 - exp(-k)) / k : 1.0 - 0.5 * k);
      }
      float atmoTransmittance(float y0, vec3 ray) {
        return exp(-atmoDepth(ATMO_LAYER0, y0, ray) - atmoDepth(ATMO_LAYER1, y0, ray));
      }
      // Radiance the lit fog scatters towards the viewer along dir, per unit opacity.
      vec3 atmoInscatter(vec3 dir) {
        const float g = ${glslFloat(SCATTERING_G)};
        float phase = (1.0 - g * g) / (12.566371 * pow(1.0 + g * g - 2.0 * g * dot(dir, ATMO_TO_SUN), 1.5));
        return ATMO_SUN * phase + ATMO_SKY;
      }
      vec3 atmoApply(vec3 color, vec3 ray, float y0) {
        float len = max(length(ray), 1e-4);
        float t = atmoTransmittance(y0, ray);
        float lit = len > ATMO_RANGE ? atmoTransmittance(y0, ray * (ATMO_RANGE / len)) : t;
        return color * t + atmoInscatter(ray / len) * (1.0 - lit);
      }`;
  }

  /** Replace three's distance fog for every material compiled afterwards (the scene still needs a `fog` to set USE_FOG). */
  install() {
    Object.assign(THREE.ShaderChunk, {
      fog_pars_vertex: "#ifdef USE_FOG\n\tvarying vec3 vFogRay;\n#endif",
      // camera -> vertex in world space: the view rotation is orthonormal
      fog_vertex: "#ifdef USE_FOG\n\tvFogRay = transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif",
      fog_pars_fragment: `#ifdef USE_FOG\n\tvarying vec3 vFogRay;\n${this.glsl}\n#endif`,
      fog_fragment: "#ifdef USE_FOG\n\tgl_FragColor.rgb = atmoApply(gl_FragColor.rgb, vFogRay, cameraPosition.y);\n#endif",
    });
  }

  /** Background cube: the fog seen from height y0, in front of a sky that is itself the lit fog's colour (also below
   *  the horizon, seen through gaps). Environment: the sky light dome, prefiltered (PMREM). */
  bake(renderer, y0) {
    const dome = (body) => {
      const scene = new THREE.Scene();
      scene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false,
        vertexShader: "varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `${this.glsl}\nvarying vec3 vDir;\nvoid main() { vec3 d = normalize(vDir); gl_FragColor = vec4(${body}, 1.0); }`,
      })));
      return scene;
    };
    const fogSky = dome(`atmoApply(atmoInscatter(d), d * 1e5, ${glslFloat(y0)})`);
    const skyLight = dome(`mix(${glslVec3(this.ground)}, ${glslVec3(this.sky)}, smoothstep(-0.1, 0.02, d.y))`);
    const type = renderer.extensions.has("EXT_color_buffer_float") ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.backgroundTarget = new THREE.WebGLCubeRenderTarget(128, { type });
    new THREE.CubeCamera(0.1, 100, this.backgroundTarget).update(renderer, fogSky);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const environment = pmrem.fromScene(skyLight, 0.04).texture;
    pmrem.dispose();
    for (const scene of [fogSky, skyLight]) scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
    return { background: this.backgroundTarget.texture, environment };
  }
}
