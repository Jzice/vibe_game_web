// Sky seen from the pool, raycast against the arena (12 azimuths per elevation): walls and cliffs 16-50 m away hide
// it below ~5 degrees of elevation, half of it at ~22, nearly none of it above ~32. Without the planar mirror (mobile)
// reflected rays keep the sky light only where it is visible; elsewhere they meet the walls, whose light is taken from
// the environment's lower half (the bounce off the surroundings).
const SKY_OCCLUSION = [Math.sin(5 * Math.PI / 180), Math.sin(32 * Math.PI / 180)];
// M_SLWater_DirtyBlood_Interactive floater layer: FloaterTintColor (linear) and FloaterOpacity. The floater texture is
// not extracted; its coverage comes from the detail normal's height channel and FLOATER_ALBEDO scales the tint to the
// Steam screenshots' brightness.
const FLOATER_TINT = [0.276042, 0.07547, 0.036844], FLOATER_OPACITY = 0.88, FLOATER_ALBEDO = 0.5;
// Fresh blood (blood-pool.js FreshBlood) over the old pool: an opaque oxygenated-red film (linear albedo, blood absorbs
// green/blue) over the brown pool; density 0.45 reads as fully fresh [INFERENCE: colour and response]
const FRESH_BLOOD = [0.24, 0.018, 0.014];
// Specular_Water 0.5: UE's dielectric F0 = 0.08 * Specular.
const WATER_F0 = 0.08 * 0.5;
// Sun glint. The DirectionalLight (arena.json, 10 lux, colour defaulted) is far brighter than the sky light the
// original balanced it against, and GGX on this surface gives a sea of white sparkles whenever the camera looks into
// the sun. In the Steam screenshots the pool shows the far wall and the sky, with a few faint sparkles near the
// characters: 25 % of the analytic term matches their highlight coverage (section 3 of docs/steam-reference.md).
const SUN_GLINT = 0.25;

/** Keep the existing PBR lighting, but composite a depth-tested refracted scene with wavelength-dependent
 * extinction and the roughness-aware Fresnel of three's environment BRDF (UE Specular 0.5). Dynamic
 * normals/geometry come from the shallow-water state. */
export function patchWaterShader(shader, reflection) {
  const uniforms = `
    uniform sampler2D poolMask, poolWave, poolState, poolSceneColor, poolSceneDepth, poolMirror, poolFresh;
    uniform float poolTime, poolSceneReady, poolMirrorReady;
    uniform vec2 poolMin, poolSize, poolMaskSize, poolSceneSize, poolNearFar;
    varying vec2 vPoolXZ; varying vec4 vPoolMirror;
    const vec2 POOL_SKY_OCCLUSION = vec2(${SKY_OCCLUSION.map((s) => s.toFixed(4)).join(", ")});
    const vec3 POOL_FLOATER_TINT = vec3(${FLOATER_TINT.map((c) => (c * FLOATER_ALBEDO).toFixed(5)).join(", ")});
    const float POOL_FLOATER_OPACITY = ${FLOATER_OPACITY.toFixed(3)};
    const vec3 POOL_FRESH_BLOOD = vec3(${FRESH_BLOOD.map((c) => c.toFixed(4)).join(", ")});
    float poolEyeDepth(float d) { return poolNearFar.x * poolNearFar.y / (poolNearFar.y - d * (poolNearFar.y - poolNearFar.x)); }
  `;
  shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>
    uniform sampler2D poolState; uniform vec2 poolMin, poolSize, poolMaskSize; uniform mat4 poolMirrorMatrix;
    varying vec2 vPoolXZ; varying vec4 vPoolMirror;`)
    .replace("#include <begin_vertex>", `#include <begin_vertex>
      vec2 simUV = ((modelMatrix * vec4(position, 1.0)).xz - poolMin) / poolSize;
      vec2 stateUV = (simUV * (poolMaskSize - 1.0) + 0.5) / poolMaskSize;
      float waveHeight = (texture2D(poolState, stateUV).a - 128.0 / 255.0) * 0.32;
      transformed.y += waveHeight;`)
    .replace("#include <worldpos_vertex>", `#include <worldpos_vertex>
      vec4 poolWorld = modelMatrix * vec4(transformed, 1.0);
      vPoolXZ = poolWorld.xz; vPoolMirror = poolMirrorMatrix * poolWorld;`);
  shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\n" + uniforms)
    .replace("#include <color_fragment>", `#include <color_fragment>
      vec2 poolUV = (vPoolXZ - poolMin) / poolSize;
      vec2 maskUV = (poolUV * (poolMaskSize - 1.0) + 0.5) / poolMaskSize;
      float floorDepth = texture2D(poolMask, maskUV).r;
      if (floorDepth < 0.025) discard;
      vec2 screenUV = gl_FragCoord.xy / poolSceneSize;
      float waterZ = vViewPosition.z;
      float opaqueZ = poolEyeDepth(texture2D(poolSceneDepth, screenUV).r);
      float gap = mix(floorDepth, max(0.0, opaqueZ - waterZ), poolSceneReady);
      float shore = smoothstep(0.006, 0.11, gap) * smoothstep(0.025, 0.13, floorDepth);
      vec2 edgeMeters = min(poolUV, 1.0 - poolUV) * poolSize;
      shore *= smoothstep(0.0, 0.5, min(edgeMeters.x, edgeMeters.y));
      vec4 broad = texture2D(poolWave, vPoolXZ * 0.18 + vec2(poolTime * 0.01, -poolTime * 0.008));
      vec4 fine = texture2D(poolWave, vPoolXZ * 0.73 + broad.rg * 0.13 + vec2(-poolTime * 0.018, poolTime * 0.013));
      vec4 state = texture2D(poolState, maskUV);
      float stains = smoothstep(0.46, 0.8, broad.a * 0.6 + fine.a * 0.4);
      float foam = clamp(state.b * 0.65 + (1.0 - shore) * stains * 0.15, 0.0, 0.65);
      // Murky brown-red body (the screenshots show no pool floor): what the blood scatters back, before floaters.
      diffuseColor.rgb = mix(vec3(0.044, 0.019, 0.015), vec3(0.054, 0.023, 0.017), stains * 0.25 + foam);
      // Sparse scum flakes on the fine detail scale; none in the thin shore rim, where the foam takes over.
      float floater = smoothstep(0.62, 0.9, fine.a * 0.65 + broad.a * 0.35) * shore * POOL_FLOATER_OPACITY;
      diffuseColor.rgb = mix(diffuseColor.rgb, POOL_FLOATER_TINT, floater);
      float fresh = smoothstep(0.0, 0.45, texture2D(poolFresh, maskUV).r);
      diffuseColor.rgb = mix(diffuseColor.rgb, POOL_FRESH_BLOOD, fresh);
      floater *= 1.0 - fresh;
      diffuseColor.a = shore;`)
    .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      vec2 hL = texture2D(poolState, maskUV - vec2(1.0 / poolMaskSize.x, 0.0)).aa;
      vec2 hR = texture2D(poolState, maskUV + vec2(1.0 / poolMaskSize.x, 0.0)).aa;
      float hB = texture2D(poolState, maskUV - vec2(0.0, 1.0 / poolMaskSize.y)).a;
      float hF = texture2D(poolState, maskUV + vec2(0.0, 1.0 / poolMaskSize.y)).a;
      vec2 waterSlope = vec2(hR.x - hL.x, hF - hB) * 1.6;
      vec2 flow = (state.rg - 128.0 / 255.0) * 2.0;
      vec2 slope = waterSlope + flow * 0.12;
      // ripple slopes: the base layer's normal is softer than a bare detail normal (blood is viscous); the
      // originals' mirrored far wall is rippled but still readable
      slope += (broad.rg * 2.0 - 1.0) * 0.09 + (fine.rg * 2.0 - 1.0) * 0.04;
      normal = normalize(mat3(viewMatrix) * vec3(-slope.x, 1.0, -slope.y));
      roughnessFactor = 0.19 + stains * 0.12 + foam * 0.12;`)
    .replace("vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;", `
      // A refracted lookup is accepted only if its depth is behind the water. This prevents foreground halos.
      vec2 viewSlope = (mat3(viewMatrix) * vec3(slope.x, 0.0, slope.y)).xy;
      vec2 offset = viewSlope * 0.03 * clamp(gap, 0.0, 1.0) / max(1.0, waterZ * 0.2);
      vec2 refractUV = clamp(screenUV + offset, 0.001, 0.999);
      float refractZ = poolEyeDepth(texture2D(poolSceneDepth, refractUV).r);
      if (refractZ < waterZ + 0.005) { refractUV = screenUV; refractZ = opaqueZ; }
      float pathLength = clamp((refractZ - waterZ) * length(vViewPosition) / max(waterZ, 0.1), 0.0, 5.0);
      pathLength = mix(floorDepth, pathLength, poolSceneReady);
      vec3 transmission = exp(-vec3(6.5, 14.0, 18.0) * pathLength * (1.0 + stains * 0.2 + fresh * 2.0));
      vec3 bottom = texture2D(poolSceneColor, refractUV).rgb;
      vec3 scattering = totalDiffuse + vec3(0.009, 0.0006, 0.0002);
      vec3 bodyLight = mix(scattering, bottom * transmission + scattering * (1.0 - transmission), poolSceneReady);
      // Floaters hide the water body beneath them; the surface still reflects over them.
      bodyLight = mix(bodyLight, totalDiffuse, floater);
      // reflectance: the DFG term (dfgLUT) at this roughness, like three's own environment reflection; the smooth
      // Schlick curve over-reflected the grazing far pool (the viewer sees a rippled, not a mirror, surface)
      float fresnel = EnvironmentBRDF(normal, geometryViewDir, vec3(${WATER_F0.toFixed(3)}), 1.0, roughnessFactor).r;
      // Dielectric reflection is untinted: the sky, the walls, the fog and the eye adaptation decide what shows.
      vec3 reflected = reflectedLight.indirectSpecular / max(fresnel, 0.03);
      ${reflection ? `
        vec2 reflectUV = vPoolMirror.xy / max(vPoolMirror.w, 0.001);
        reflectUV += viewSlope * 0.05 * clamp(5.0 / max(length(vViewPosition), 1.0), 0.25, 1.0);
        // The mirror covers the view frustum: clamp at its border rather than fade to the open-sky environment.
        // Ripples break the mirror into streaks; a light prefilter only hides the low-resolution target.
        vec3 planar = textureLod(poolMirror, clamp(reflectUV, 0.002, 0.998), 0.5 + roughnessFactor * 3.0).rgb;
        reflected = mix(reflected, planar, poolMirrorReady);
      ` : `
        #ifdef ENVMAP_TYPE_CUBE_UV
          vec3 reflectWorld = transformDirectionByInverseViewMatrix(reflect(-geometryViewDir, normal), viewMatrix);
          vec3 wallDir = normalize(vec3(reflectWorld.x, -max(abs(reflectWorld.y), 0.2), reflectWorld.z));
          vec3 walls = textureCubeUV(envMap, envMapRotation * wallDir, roughnessFactor).rgb * envMapIntensity;
          reflected = mix(walls, reflected, smoothstep(POOL_SKY_OCCLUSION.x, POOL_SKY_OCCLUSION.y, reflectWorld.y));
        #endif
      `}
      vec3 outgoingLight = bodyLight * (1.0 - fresnel) + reflected * fresnel +
        reflectedLight.directSpecular * ${SUN_GLINT.toFixed(2)} + totalEmissiveRadiance;
      outgoingLight = mix(outgoingLight, totalDiffuse * 1.4, foam * 0.35);`);
}
