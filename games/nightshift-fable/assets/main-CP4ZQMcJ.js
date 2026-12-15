import{$ as e,A as t,B as n,C as r,Ct as i,D as a,Dt as o,E as s,Et as c,F as l,G as u,H as d,I as f,J as p,K as m,L as h,M as g,N as _,O as v,P as y,Q as b,R as x,S,St as C,T as w,Tt as T,U as E,V as D,W as ee,X as O,Y as k,Z as te,_ as ne,_t as re,a as ie,at as ae,b as oe,bt as se,c as ce,ct as le,d as ue,dt as de,et as fe,f as pe,ft as A,g as me,gt as he,h as ge,ht as _e,i as ve,it as ye,j as be,k as xe,l as Se,lt as Ce,m as we,mt as Te,n as Ee,nt as De,o as Oe,ot as ke,p as Ae,pt as je,q as Me,r as Ne,rt as Pe,s as Fe,st as Ie,t as Le,tt as Re,u as ze,ut as Be,v as Ve,vt as He,w as Ue,wt as We,x as j,xt as Ge,y as Ke,yt as qe,z as Je}from"./three-BuFZTjLb.js";(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var Ye=class{handlers=new Map;on(e,t){let n=this.handlers.get(e);return n||this.handlers.set(e,n=[]),n.push(t),()=>this.off(e,t)}off(e,t){let n=this.handlers.get(e);if(!n)return;let r=n.indexOf(t);r>=0&&n.splice(r,1)}emit(e,t){let n=this.handlers.get(e);if(n)for(let r of n.slice())try{r(t)}catch(t){console.error(`[events] handler for "${e}" failed`,t)}}},Xe={camera:[`KeyC`],pause:[`Escape`,`KeyP`],restart:[`KeyR`],confirm:[`Enter`,`NumpadEnter`]},Ze=new Set([`ArrowUp`,`ArrowDown`,`ArrowLeft`,`ArrowRight`,`Space`,`KeyW`,`KeyA`,`KeyS`,`KeyD`,`ShiftLeft`,`ShiftRight`]),Qe=class{controls={throttle:0,brake:0,steer:0,handbrake:!1,nitro:!1};down=new Set;justPressed=new Set;frameActions=new Set;override=null;captureKeys=!0;constructor(e=window){e.addEventListener(`keydown`,e=>{this.captureKeys&&Ze.has(e.code)&&e.preventDefault(),e.repeat||(this.down.add(e.code),this.justPressed.add(e.code))}),e.addEventListener(`keyup`,e=>{this.down.delete(e.code)}),e.addEventListener(`blur`,()=>this.down.clear()),document.addEventListener(`visibilitychange`,()=>{document.hidden&&this.down.clear()})}key(...e){for(let t of e)if(this.down.has(t))return!0;return!1}pressed(e){return this.frameActions.has(e)}setOverride(e){this.override=e}update(){this.frameActions.clear();for(let e of Object.keys(Xe))for(let t of Xe[e])this.justPressed.has(t)&&this.frameActions.add(e);this.justPressed.clear();let e=this.controls;e.throttle=+!!this.key(`KeyW`,`ArrowUp`),e.brake=+!!this.key(`KeyS`,`ArrowDown`),e.steer=+!!this.key(`KeyD`,`ArrowRight`)-!!this.key(`KeyA`,`ArrowLeft`),e.handbrake=this.key(`Space`),e.nitro=this.key(`ShiftLeft`,`ShiftRight`);let t=typeof navigator.getGamepads==`function`?navigator.getGamepads():[];for(let n of t){if(!n||!n.connected||n.mapping!==`standard`)continue;let t=Math.abs(n.axes[0])>.12?n.axes[0]:0;t!==0&&(e.steer=t),e.throttle=Math.max(e.throttle,n.buttons[7]?.value??0),e.brake=Math.max(e.brake,n.buttons[6]?.value??0),e.handbrake=e.handbrake||!!n.buttons[0]?.pressed,e.nitro=e.nitro||!!n.buttons[2]?.pressed||!!n.buttons[5]?.pressed;break}this.override&&Object.assign(e,this.override)}},$e={low:{level:`low`,maxPixelRatio:1,renderScale:.8,minRenderScale:.55,dynamicResolution:!0,msaa:0,planarReflection:!1,reflectionScale:.4,envProbeSize:0,envProbeFacesPerFrame:0,bloom:!0,motionBlur:!1,lensRain:!1,shadowMapSize:0,rainCount:2500,particleScale:.4,trafficMax:14,oncomingMax:8,chunksAhead:4,anisotropy:2,volumetrics:!1,filmGrain:!1},medium:{level:`medium`,maxPixelRatio:1,renderScale:1,minRenderScale:.65,dynamicResolution:!0,msaa:2,planarReflection:!0,reflectionScale:.4,envProbeSize:128,envProbeFacesPerFrame:1,bloom:!0,motionBlur:!0,lensRain:!0,shadowMapSize:0,rainCount:5e3,particleScale:.7,trafficMax:18,oncomingMax:12,chunksAhead:5,anisotropy:4,volumetrics:!0,filmGrain:!0},high:{level:`high`,maxPixelRatio:1.25,renderScale:1,minRenderScale:.7,dynamicResolution:!0,msaa:4,planarReflection:!0,reflectionScale:.5,envProbeSize:256,envProbeFacesPerFrame:2,bloom:!0,motionBlur:!0,lensRain:!0,shadowMapSize:1024,rainCount:9e3,particleScale:1,trafficMax:22,oncomingMax:16,chunksAhead:6,anisotropy:8,volumetrics:!0,filmGrain:!0},ultra:{level:`ultra`,maxPixelRatio:2,renderScale:1,minRenderScale:.8,dynamicResolution:!1,msaa:4,planarReflection:!0,reflectionScale:.75,envProbeSize:512,envProbeFacesPerFrame:3,bloom:!0,motionBlur:!0,lensRain:!0,shadowMapSize:2048,rainCount:14e3,particleScale:1.5,trafficMax:26,oncomingMax:20,chunksAhead:7,anisotropy:16,volumetrics:!0,filmGrain:!0}},et=`nightshift.quality`,tt=class{events;settings;dynamicScale=1;auto=!0;constructor(e,t){this.events=e;let n=t??`high`;if(t&&(this.auto=!1),!t)try{let e=localStorage.getItem(et);e&&e in $e&&(n=e,this.auto=!1)}catch{}this.settings={...$e[n]}}get level(){return this.settings.level}get pixelRatio(){return Math.min(window.devicePixelRatio||1,this.settings.maxPixelRatio)*this.settings.renderScale*this.dynamicScale}set(e){this.settings={...$e[e]},this.dynamicScale=1,this.auto=!1;try{localStorage.setItem(et,e)}catch{}this.events.emit(`quality`,{settings:this.settings})}stepDown(){let e=[`low`,`medium`,`high`,`ultra`],t=e.indexOf(this.settings.level);return t<=0?null:(this.settings={...$e[e[t-1]]},this.dynamicScale=1,this.events.emit(`quality`,{settings:this.settings}),e[t-1])}},nt={DEFAULT:0,MAIN_ONLY:1,PARTICLES:2,PLAYER:3,NO_PROBE:4,ROAD:5},rt=Math.PI*2,M=(e,t,n)=>e<t?t:e>n?n:e,it=e=>e<0?0:e>1?1:e,N=(e,t,n)=>e+(t-e)*n,P=(e,t,n)=>{let r=it((n-e)/(t-e));return r*r*(3-2*r)},F=(e,t,n,r)=>t+(e-t)*Math.exp(-n*r),at=e=>(e=(e+Math.PI)%rt,e<0&&(e+=rt),e-Math.PI),ot=(e,t,n)=>Math.abs(t-e)<=n?t:e+Math.sign(t-e)*n;function st(e){let t=e>>>0||2654435769;return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function ct(e){let t=(e|0)^1540483477;return t=Math.imul(t^t>>>15,739982445),t=Math.imul(t^t>>>12,695872825),t^=t>>>15,(t>>>0)/4294967296}function lt(e,t){return ct(Math.imul(e|0,73856093)^Math.imul(t|0,19349663)|0)}function ut(e,t=0){let n=Math.floor(e),r=e-n,i=r*r*(3-2*r);return N(lt(n,t),lt(n+1,t),i)}var dt=class{facesPerFrame;target;cubeCamera;face=0;pmremEvery=1;frame=0;position=new T;mask=1<<nt.DEFAULT|1<<nt.ROAD;onBefore=null;onAfter=null;pmrem=null;filtered=null;constructor(e,t){this.facesPerFrame=t,this.target=new ne(e,{type:x,generateMipmaps:!1,minFilter:Me,magFilter:Me,depthBuffer:!0}),this.target.texture.name=`EnvProbe`,this.cubeCamera=new a(.4,700,this.target);for(let e of this.cubeCamera.children)e.layers.mask=this.mask;this.pmremEvery=e>=512?2:1}get texture(){return this.filtered?this.filtered.texture:null}filter(e){this.pmrem||=new we(e);let t=e.getRenderTarget(),n=e.autoClear;this.filtered=this.pmrem.fromCubemap(this.target.texture,this.filtered),e.setRenderTarget(t),e.autoClear=n}renderAll(e,t){for(let n=0;n<6;n++)this.renderFace(e,t,n);this.filter(e)}renderFace(e,t,n){let r=this.cubeCamera.children;this.cubeCamera.coordinateSystem!==e.coordinateSystem&&(this.cubeCamera.coordinateSystem=e.coordinateSystem,this.cubeCamera.updateCoordinateSystem()),this.cubeCamera.position.copy(this.position),this.cubeCamera.updateMatrixWorld(!0);let i=r[n];i.layers.mask=this.mask;let a=e.getRenderTarget(),o=e.autoClear,s=e.shadowMap.autoUpdate;e.shadowMap.autoUpdate=!1,e.autoClear=!0,this.onBefore?.(),e.setRenderTarget(this.target,n),e.render(t,i),this.onAfter?.(),e.setRenderTarget(a),e.autoClear=o,e.shadowMap.autoUpdate=s}update(e,t){for(let n=0;n<this.facesPerFrame;n++)this.renderFace(e,t,this.face),this.face=(this.face+1)%6;this.frame++,this.frame%this.pmremEvery===0&&this.filter(e)}dispose(){this.target.dispose(),this.filtered?.dispose(),this.pmrem?.dispose()}},ft=new T,pt=new T,mt=new T,ht=new ye,gt=new c,_t=new c,vt=new O,yt=class{target;camera=new Pe;scale=.5;mask=1<<nt.DEFAULT|1<<nt.PLAYER|1<<nt.NO_PROBE|1<<nt.PARTICLES;constructor(){this.target=new o(4,4,{type:x,minFilter:p,magFilter:Me,generateMipmaps:!0,depthBuffer:!0,stencilBuffer:!1}),this.target.texture.name=`PlanarReflection`,this.camera.matrixAutoUpdate=!1}get texture(){return this.target.texture}setSize(e,t){let n=Math.max(16,Math.round(e*this.scale)),r=Math.max(16,Math.round(t*this.scale));(n!==this.target.width||r!==this.target.height)&&this.target.setSize(n,r)}render(e,t,n){n.updateMatrixWorld();let r=this.camera,i=ft.setFromMatrixPosition(n.matrixWorld),a=Math.max(.05,i.y);vt.extractRotation(n.matrixWorld),pt.set(0,0,-1).applyMatrix4(vt).add(i),mt.set(0,1,0).applyMatrix4(vt),r.position.set(i.x,-a,i.z),pt.y=-pt.y,r.up.set(mt.x,-mt.y,mt.z),r.matrixAutoUpdate=!0,r.lookAt(pt),r.updateMatrixWorld(!0),r.matrixAutoUpdate=!1,r.near=n.near,r.far=n.far,r.projectionMatrix.copy(n.projectionMatrix),r.projectionMatrixInverse.copy(n.projectionMatrixInverse),ht.set(ft.set(0,1,0),0).applyMatrix4(r.matrixWorldInverse),gt.set(ht.normal.x,ht.normal.y,ht.normal.z,ht.constant);let o=r.projectionMatrix.elements;_t.x=(Math.sign(gt.x)+o[8])/o[0],_t.y=(Math.sign(gt.y)+o[9])/o[5],_t.z=-1,_t.w=(1+o[10])/o[14],gt.multiplyScalar(2/gt.dot(_t)),o[2]=gt.x,o[6]=gt.y,o[10]=gt.z+1-.003,o[14]=gt.w,r.projectionMatrixInverse.copy(r.projectionMatrix).invert(),r.layers.mask=this.mask;let s=e.getRenderTarget(),c=e.autoClear,l=e.shadowMap.autoUpdate;e.shadowMap.autoUpdate=!1,e.autoClear=!0,e.setRenderTarget(this.target),e.render(t,r),e.setRenderTarget(s),e.autoClear=c,e.shadowMap.autoUpdate=l}dispose(){this.target.dispose()}},bt=class extends Fe{constructor(){super(`NsGrade`,`
uniform float uExposure;
uniform float uSaturation;
uniform float uContrast;
uniform vec3 uShadowTint;
uniform vec3 uHighTint;
uniform vec3 uFlashTint;
uniform float uFlash;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = inputColor.rgb * uExposure;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  // Split toning by log luminance.
  float ll = clamp((log2(max(l, 1e-5)) + 8.0) / 10.0, 0.0, 1.0);
  vec3 tint = mix(uShadowTint, uHighTint, smoothstep(0.25, 0.85, ll));
  c *= tint;
  // Contrast around mid grey in log space.
  vec3 lc = log2(max(c, vec3(1e-6)));
  lc = (lc - log2(0.18)) * uContrast + log2(0.18);
  c = exp2(lc);
  l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uSaturation);
  c += uFlashTint * uFlash;
  outputColor = vec4(max(c, 0.0), inputColor.a);
}
`,{blendFunction:ie.SET,uniforms:new Map([[`uExposure`,new Ge(1)],[`uSaturation`,new Ge(.92)],[`uContrast`,new Ge(1.06)],[`uShadowTint`,new Ge(new w(.93,1,1.1))],[`uHighTint`,new Ge(new w(1.06,1,.93))],[`uFlashTint`,new Ge(new w(1,.75,.5))],[`uFlash`,new Ge(0)]])})}get exposure(){return this.uniforms.get(`uExposure`).value}set exposure(e){this.uniforms.get(`uExposure`).value=e}set flash(e){this.uniforms.get(`uFlash`).value=e}},xt=class extends Fe{constructor(){super(`NsFilm`,`
uniform float uVignette;
uniform float uGrain;
uniform float uSeed;
uniform float uRed;
float nsH(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = inputColor.rgb;
  vec2 q = uv - 0.5;
  q.x *= 1.25;
  float v = 1.0 - uVignette * smoothstep(0.25, 0.85, length(q));
  c *= v;
  // Damage: red edge pulse.
  c = mix(c, c * vec3(1.25, 0.55, 0.5) + vec3(0.06, 0.0, 0.0), uRed * smoothstep(0.3, 0.8, length(q)));
  float g = nsH(uv * resolution + uSeed * 91.7) - 0.5;
  // Grain strongest in the mid tones, invisible in pure black.
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  c += g * uGrain * (0.25 + 0.75 * smoothstep(0.02, 0.4, lum)) * (1.0 - smoothstep(0.6, 1.0, lum));
  outputColor = vec4(c, inputColor.a);
}
`,{blendFunction:ie.SET,uniforms:new Map([[`uVignette`,new Ge(.32)],[`uGrain`,new Ge(.035)],[`uSeed`,new Ge(0)],[`uRed`,new Ge(0)]])})}update(e,t,n){let r=this.uniforms.get(`uSeed`);r.value=(r.value+(n??.016)*7.31)%97}set grain(e){this.uniforms.get(`uGrain`).value=e}set damage(e){this.uniforms.get(`uRed`).value=e}},St=class extends Fe{constructor(){super(`NsSpeedBlur`,`
uniform float uStrength;
uniform vec2 uCenter;
float nsIgn(vec2 px) { return fract(52.9829189 * fract(dot(px, vec2(0.06711056, 0.00583715)))); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  if (uStrength < 0.002) { outputColor = inputColor; return; }
  vec2 dir = uv - uCenter;
  float dist = length(dir * vec2(aspect, 1.0));
  // Only the periphery streaks: the car and the road ahead stay sharp.
  float mask = smoothstep(0.3, 1.0, dist);
  float amt = uStrength * mask;
  if (amt < 0.001) { outputColor = inputColor; return; }
  vec3 acc = inputColor.rgb;
  float j = nsIgn(gl_FragCoord.xy);
  const int N = 10;
  for (int i = 1; i <= N; i++) {
    float t = (float(i) - j) / float(N);
    acc += texture2D(inputBuffer, uv - dir * t * amt * 0.085).rgb;
  }
  acc /= float(N + 1);
  // A whisper of radial chromatic fringe at the very edge.
  vec2 off = dir * amt * 0.0035;
  acc.r = mix(acc.r, texture2D(inputBuffer, uv + off).r, 0.3 * mask);
  acc.b = mix(acc.b, texture2D(inputBuffer, uv - off).b, 0.3 * mask);
  outputColor = vec4(acc, inputColor.a);
}
`,{attributes:ce.CONVOLUTION,blendFunction:ie.SET,uniforms:new Map([[`uStrength`,new Ge(0)],[`uCenter`,new Ge(new We(.5,.56))]])})}set strength(e){this.uniforms.get(`uStrength`).value=e}get strength(){return this.uniforms.get(`uStrength`).value}},Ct=class extends A{constructor(){super({name:`NsSafeCopy`,uniforms:{inputBuffer:new Ge(null)},blending:0,toneMapped:!1,depthWrite:!1,depthTest:!1,vertexShader:`
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 1.0, 1.0);
}
`,fragmentShader:`
uniform sampler2D inputBuffer;
varying vec2 vUv;
void main() {
  vec4 c = texture2D(inputBuffer, vUv);
  bool bad = isnan(c.r) || isnan(c.g) || isnan(c.b) || isinf(c.r) || isinf(c.g) || isinf(c.b);
  gl_FragColor = vec4(bad ? vec3(0.0) : clamp(c.rgb, 0.0, 4000.0), 1.0);
}
`})}},wt=class extends ue{worldScene;worldCamera;shared;target;depthCopy=null;copy=new Ct;constructor(e,t,n,r){super(`NsScenePass`),this.worldScene=e,this.worldCamera=t,this.shared=n,this.needsSwap=!0,this.target=new o(4,4,{type:x,samples:r,depthBuffer:!0,stencilBuffer:!1,depthTexture:Tt()}),this.target.texture.name=`NsScene`,r===0&&(this.depthCopy=new o(4,4,{depthBuffer:!0,stencilBuffer:!1,depthTexture:Tt()}),this.depthCopy.texture.name=`NsSceneDepthCopy`),this.fullscreenMaterial=this.copy}get depthTexture(){return(this.depthCopy??this.target).depthTexture}setSize(e,t){for(let n of[this.target,this.depthCopy]){if(!n||n.width===e&&n.height===t)continue;n.setSize(e,t);let r=n.depthTexture.image;r.width=e,r.height=t,n.depthTexture.dispose()}}render(e,t,n){let r=this.worldScene,i=this.worldCamera,a=this.shared.uniforms;a.uSceneDepth.value=this.depthTexture,a.uSoftParticles.value=0,e.setRenderTarget(this.target),e.render(r,i),this.depthCopy&&this.blitDepth(e);let o=i.layers.mask;i.layers.set(nt.PARTICLES);let s=r.background;r.background=null;let c=e.autoClear;e.autoClear=!1;let l=e.shadowMap.autoUpdate;e.shadowMap.autoUpdate=!1,a.uSoftParticles.value=1,a.uResolution.value.x=this.target.width,a.uResolution.value.y=this.target.height,e.setRenderTarget(this.target),e.render(r,i),e.autoClear=c,e.shadowMap.autoUpdate=l,r.background=s,i.layers.mask=o,a.uSoftParticles.value=0,this.copy.uniforms.inputBuffer.value=this.target.texture,e.setRenderTarget(this.renderToScreen?null:n),e.render(this.scene,this.camera)}blitDepth(e){let t=this.depthCopy,n=e.getContext(),r=e.properties;e.setRenderTarget(t),n.bindFramebuffer(n.READ_FRAMEBUFFER,r.get(this.target).__webglFramebuffer),n.bindFramebuffer(n.DRAW_FRAMEBUFFER,r.get(t).__webglFramebuffer),n.blitFramebuffer(0,0,this.target.width,this.target.height,0,0,t.width,t.height,n.DEPTH_BUFFER_BIT,n.NEAREST),n.bindFramebuffer(n.READ_FRAMEBUFFER,null),n.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),e.setRenderTarget(null)}dispose(){this.target.depthTexture?.dispose(),this.target.dispose(),this.depthCopy?.depthTexture?.dispose(),this.depthCopy?.dispose(),this.copy.dispose()}};function Tt(){let e=new t(4,4);return e.type=l,e.name=`NsSceneDepth`,e}var Et=class{gl;available;ms=0;samples=0;ext;active=null;pending=[];constructor(e){this.gl=e,this.ext=e.getExtension(`EXT_disjoint_timer_query_webgl2`),this.available=!!this.ext}begin(){let{gl:e,ext:t}=this;if(!t||this.active||this.pending.length>4||e.getQuery(t.TIME_ELAPSED_EXT,e.CURRENT_QUERY))return;let n=e.createQuery();n&&(e.beginQuery(t.TIME_ELAPSED_EXT,n),this.active=n)}end(){let{gl:e,ext:t}=this;if(t)for(this.active&&=(e.endQuery(t.TIME_ELAPSED_EXT),this.pending.push(this.active),null);this.pending.length;){let n=this.pending[0];if(!e.getQueryParameter(n,e.QUERY_RESULT_AVAILABLE))break;if(!e.getParameter(t.GPU_DISJOINT_EXT)){let t=e.getQueryParameter(n,e.QUERY_RESULT)/1e6;this.ms=this.samples===0?t:this.ms+(t-this.ms)*.12,this.samples++}e.deleteQuery(n),this.pending.shift()}}},Dt=`
#ifndef NS_PARTICLES
#define NS_PARTICLES
uniform sampler2D uSceneDepth;
uniform vec2 uResolution;
uniform float uCameraNear;
uniform float uCameraFar;
uniform float uSoftParticles;
float nsLinearDepth(float fragCoordZ) {
  return uCameraNear * uCameraFar / (uCameraFar - fragCoordZ * (uCameraFar - uCameraNear));
}
float nsSceneLinearDepth(vec2 screenUv) {
  return nsLinearDepth(texture2D(uSceneDepth, screenUv).r);
}
float nsSoftFade(float softness) {
  if (uSoftParticles < 0.5) return 1.0;
  vec2 suv = gl_FragCoord.xy / uResolution;
  float sceneZ = nsSceneLinearDepth(suv);
  float myZ = nsLinearDepth(gl_FragCoord.z);
  return clamp((sceneZ - myZ) / max(softness, 1e-3), 0.0, 1.0);
}
#endif
`,Ot=class{quality;renderer;scene=new de;camera;canvas;particles;fog;composer;scenePass=null;distortionEffects=[];distortionPasses=[];speedPass;finalPass;speedBlur=new St;grade=new bt;skyFill=new Je(9414344,461068,0);film=new xt;bloom;tone;reflection=null;probe=null;staticEnv=null;receivers=[];envListeners=[];width=1;height=1;frameMs=16.7;displayMs=16.7;gpu;debug={reflection:!0,probe:!0};dynTimer=0;dynBase=0;dynCalm=0;dynOver=0;overloadTime=0;lastResizeKey=``;stats={calls:0,triangles:0,programs:0,geometries:0,textures:0};constructor(e,t,n){this.quality=t,this.canvas=e,this.renderer=new Ve({canvas:e,antialias:!1,alpha:!1,depth:!0,stencil:!1,powerPreference:`high-performance`,preserveDrawingBuffer:!1});let r=this.renderer;r.outputColorSpace=Be,r.toneMapping=0,r.shadowMap.enabled=!0,r.shadowMap.type=1,r.info.autoReset=!1,this.gpu=new Et(r.getContext()),this.camera=new Pe(58,16/9,.1,2600),this.camera.layers.enableAll(),this.camera.layers.disable(nt.PARTICLES),this.fog=new f(329482,.0036),this.scene.fog=this.fog,this.scene.add(this.skyFill),this.scene.background=new w(131845),this.scene.matrixWorldAutoUpdate=!0,this.particles={uniforms:{uSceneDepth:{value:null},uResolution:{value:{x:1,y:1}},uCameraNear:{value:this.camera.near},uCameraFar:{value:this.camera.far},uSoftParticles:{value:0}},glsl:Dt},this.buildStaticEnvironment(),this.buildPipeline(),n.on(`quality`,()=>this.buildPipeline()),window.addEventListener(`resize`,()=>this.resize()),this.resize()}buildStaticEnvironment(){let e=new de,t=new A({side:1,depthWrite:!1,uniforms:{},vertexShader:`varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,fragmentShader:`
varying vec3 vDir;
void main(){
  float y = vDir.y;
  vec3 zenith = vec3(0.010, 0.013, 0.020);
  vec3 horizon = vec3(0.070, 0.050, 0.038);
  vec3 ground = vec3(0.012, 0.011, 0.010);
  vec3 c = y > 0.0 ? mix(horizon, zenith, pow(clamp(y, 0.0, 1.0), 0.45)) : mix(horizon * 0.6, ground, clamp(-y * 3.0, 0.0, 1.0));
  // Sodium lamp rows along the road direction (±Z) give car paint long warm highlights.
  float band = exp(-pow(abs((y - 0.42) / 0.05), 2.0));
  float along = pow(abs(vDir.z), 6.0);
  c += vec3(1.0, 0.62, 0.3) * band * along * 2.2;
  // Soft overhead cloud glow.
  c += vec3(0.03, 0.028, 0.03) * smoothstep(0.6, 1.0, y);
  gl_FragColor = vec4(c, 1.0);
}`});e.add(new te(new re(10,48,24),t));let n=new we(this.renderer),r=n.fromScene(e,.02);this.staticEnv=r.texture,n.dispose(),t.dispose(),this.scene.environment=this.staticEnv,this.scene.environmentIntensity=1}get envMap(){return this.probe?this.probe.texture:this.staticEnv}onEnvMap(e){this.envListeners.push(e),e(this.envMap)}addReflectionReceiver(e){this.receivers.push(e),this.syncReceivers()}syncReceivers(){for(let e of this.receivers)e.uniforms.tRefl.value=this.reflection?this.reflection.texture:null,e.uniforms.uReflOn.value=+!!this.reflection}addDistortionEffect(e){this.distortionEffects.push(e),this.buildPipeline()}buildPipeline(){let e=this.quality.settings,t=this.renderer;t.shadowMap.enabled=e.shadowMapSize>0,e.planarReflection?(this.reflection||=new yt,this.reflection.scale=e.reflectionScale):this.reflection&&=(this.reflection.dispose(),null);let n=`${e.envProbeSize}:${e.envProbeFacesPerFrame}`;e.envProbeSize>0?this.probe&&this.probe.key===n||(this.probe?.dispose(),this.probe=new dt(e.envProbeSize,Math.max(1,e.envProbeFacesPerFrame)),this.probe.key=n,this.probe.onBefore=()=>{for(let e of this.receivers)e.uniforms.uReflOn.value=0},this.probe.onAfter=()=>this.syncReceivers(),this.probe.position.set(0,1.2,0),this.probe.renderAll(t,this.scene)):this.probe&&=(this.probe.dispose(),null),this.syncReceivers();for(let e of this.envListeners)e(this.envMap);this.composer&&this.composer.dispose(),this.scenePass?.dispose(),this.composer=new Se(t,{frameBufferType:x,multisampling:0,depthBuffer:!1,stencilBuffer:!1}),this.scenePass=new wt(this.scene,this.camera,this.particles,e.msaa),this.composer.addPass(this.scenePass),this.distortionPasses=[];for(let e of this.distortionEffects){let t=new ze(this.camera,e);this.distortionPasses.push(t),this.composer.addPass(t)}e.motionBlur&&(this.speedPass=new ze(this.camera,this.speedBlur),this.composer.addPass(this.speedPass)),this.bloom=new Oe({mipmapBlur:!0,luminanceThreshold:.9,luminanceSmoothing:.35,intensity:.85,radius:.72,levels:e.level===`low`?5:7}),this.tone=new pe({mode:Ae.ACES_FILMIC}),this.film.grain=e.filmGrain?.035:0;let r=[];e.bloom&&r.push(this.bloom),r.push(this.grade,this.tone,this.film),this.finalPass=new ze(this.camera,...r),this.composer.addPass(this.finalPass),this.lastResizeKey=``,this.resize()}resize(){let e=Math.max(1,this.canvas.clientWidth||window.innerWidth),t=Math.max(1,this.canvas.clientHeight||window.innerHeight),n=this.quality.pixelRatio,r=`${e}x${t}@${n.toFixed(3)}`;if(r===this.lastResizeKey)return;this.lastResizeKey=r,this.width=e,this.height=t,this.renderer.setPixelRatio(n),this.renderer.setSize(e,t,!1),this.composer.setSize(e,t,!1),this.camera.aspect=e/t,this.camera.updateProjectionMatrix();let i=Math.round(e*n),a=Math.round(t*n);this.reflection?.setSize(i,a);for(let e of this.receivers)e.uniforms.uNsResolution.value.set(i,a)}get gpuMs(){return this.gpu.samples>0?this.gpu.ms:0}updateDynamicResolution(e){let t=this.quality.settings,n=e*1e3;if(this.frameMs=F(this.frameMs,n,3,e),this.displayMs=Math.min(this.displayMs+e*.25,Math.max(4,n)),!t.dynamicResolution||(this.dynTimer+=e,this.dynTimer<1.2))return;let r=this.dynTimer-this.dynBase,i=Math.max(16.67,Math.min(this.displayMs,34)),a=t.minRenderScale/t.renderScale,o=this.quality.dynamicScale;if(this.gpu.samples>30){let e=this.gpu.ms/i;e>.92?(this.dynOver+=r,o<=a+.001&&(this.overloadTime+=r),this.dynOver>1.6&&(o=Math.max(a,o*Math.max(.9,Math.sqrt(.82/e))))):(this.dynOver=0,this.overloadTime=0,e<.74&&o<1&&(o=Math.min(1,o*1.06)))}else this.frameMs>i*1.22?(o<=a+.001&&(this.overloadTime+=r),o=Math.max(a,o-.07),this.dynCalm=0):this.frameMs<i*1.06&&(this.overloadTime=0,this.dynCalm+=r,this.dynCalm>8&&o<1&&(o=Math.min(1,o+.04),this.dynCalm=4));Math.abs(o-this.quality.dynamicScale)>.004?(this.quality.dynamicScale=o,this.dynTimer=this.dynBase=0,this.resize()):this.dynTimer=this.dynBase=.7}render(e){let t=this.renderer;if(t.info.reset(),this.updateDynamicResolution(e.rawDt),this.resize(),this.gpu.begin(),this.particles.uniforms.uCameraNear.value=this.camera.near,this.particles.uniforms.uCameraFar.value=this.camera.far,this.scene.updateMatrixWorld(),this.camera.updateMatrixWorld(),this.probe&&e.player&&this.debug.probe&&(this.probe.position.set(e.player.position.x,1.1,e.player.position.z),this.probe.update(t,this.scene)),this.reflection&&!this.debug.reflection)for(let e of this.receivers)e.uniforms.uReflOn.value=0;else if(this.reflection){for(let e of this.receivers)e.uniforms.uReflOn.value=0;this.particles.uniforms.uSoftParticles.value=0,this.reflection.render(t,this.scene,this.camera),this.syncReceivers()}let n=M(((e.player?Math.abs(e.player.speedKmh):0)-185)/165,0,1);this.speedBlur.strength=F(this.speedBlur.strength,Math.min(1,n*.4+e.speedFx*.6),6,e.rawDt),this.grade.flash=e.flash,this.film.damage=M(e.damage,0,1)*.5,this.composer.render(e.dt),this.gpu.end();let r=t.info;this.stats.calls=r.render.calls,this.stats.triangles=r.render.triangles,this.stats.programs=r.programs?.length??0,this.stats.geometries=r.memory.geometries,this.stats.textures=r.memory.textures}setNightAdaptation(e){this.grade.exposure=1+.7*e,this.skyFill.intensity=.6*e,this.scene.environmentIntensity=1+1.1*e}get inputBuffer(){return this.composer.inputBuffer}},kt=2,At=-880,jt=260,Mt=.85,Nt=class{xs=[];zs=[];hs=[];ks=[];rng=st(1);seg={s0:At,s1:jt,k0:0,k1:0,ease:1};tmp={s:0,x:0,z:0,h:0,k:0,tx:0,tz:-1,rx:1,rz:0};constructor(e=1){this.reset(e)}reset(e){this.rng=st(e*7919+13),this.xs=[0],this.zs=[880],this.hs=[0],this.ks=[0],this.seg={s0:At,s1:jt,k0:0,k1:0,ease:1},this.ensure(2400)}get sMax(){return At+(this.xs.length-1)*kt}nextSegment(e,t){let n=this.rng,r=this.seg.k1,i=0,a=n()<.3&&r!==0;if(!a){let e=800+n()*n()*1600,a=n()<.5?-1:1;t>Mt*.55?a=-1:t<-.4675?a=1:r!==0&&n()<.65&&(a=-Math.sign(r)),i=a/e}let o=a?180+n()*420:260+n()*520;this.seg={s0:e,s1:e+o,k0:r,k1:i,ease:Math.min(o*.45,140+n()*80)}}ensure(e){let t=this.sMax;if(t>=e)return;let n=this.xs.length-1,r=this.xs[n],i=this.zs[n],a=this.hs[n];for(;t<e+kt;){t>=this.seg.s1&&this.nextSegment(t,a);let e=this.seg,o=e.k0+(e.k1-e.k0)*P(0,e.ease,t-e.s0),s=a+o*kt*.5;r+=Math.sin(s)*kt,i-=Math.cos(s)*kt,a+=o*kt,t+=kt,this.xs.push(r),this.zs.push(i),this.hs.push(a),this.ks.push(o),n++}}frameAt(e,t=this.tmp){e>this.sMax-kt&&this.ensure(e+400);let n=M((e-At)/kt,0,this.xs.length-1.001),r=Math.floor(n),i=n-r,a=this.hs[r]+(this.hs[r+1]-this.hs[r])*i;t.s=e,t.x=this.xs[r]+(this.xs[r+1]-this.xs[r])*i,t.z=this.zs[r]+(this.zs[r+1]-this.zs[r])*i,t.h=a,t.k=this.ks[r]+(this.ks[r+1]-this.ks[r])*i;let o=Math.sin(a),s=Math.cos(a);return t.tx=o,t.tz=-s,t.rx=s,t.rz=o,e<At&&(t.x+=t.tx*(e-At),t.z+=t.tz*(e-At)),t}toWorld(e,t,n,r){let i=this.frameAt(e,this.tmp);return r.x=i.x+i.rx*t,r.y=n,r.z=i.z+i.rz*t,r}headingAt(e){return this.frameAt(e,this.tmp).h}curvatureAt(e){return this.frameAt(e,this.tmp).k}project(e,t,n,r={s:0,d:0}){let i=this.tmp,a=n;this.frameAt(a,i);let o=(e-i.x)*i.tx+(t-i.z)*i.tz;if(Math.abs(o)>60){let r=1/0,o=a;for(let a=-600;a<=600;a+=20){this.frameAt(n+a,i);let s=e-i.x,c=t-i.z,l=s*s+c*c;l<r&&(r=l,o=n+a)}a=o}for(let n=0;n<5;n++){this.frameAt(a,i),o=(e-i.x)*i.tx+(t-i.z)*i.tz;let n=(e-i.x)*i.rx+(t-i.z)*i.rz,r=1/Math.max(.2,1-i.k*n);if(a+=o*r,Math.abs(o)<1e-4)break}return this.frameAt(a,i),r.s=a,r.d=(e-i.x)*i.rx+(t-i.z)*i.rz,r}},Pt=3.7,I=[-5.55,-1.85,1.85,5.55],Ft=7.4,It=.3,Lt=1.05,Rt=-8.7,zt=10.4,Bt=.8,L=e=>-18-e,Vt=I.map(L),Ht=L(11),Ut=10.5,Wt=-6.4,Gt=8.4,Kt=11.5,qt=L(Wt),Jt=L(Gt),Yt=L(Kt),Xt=10.9,Zt=6.4,Qt=[-4.6,5.4],$t=6.1,en=6.2,tn=7.6;function nn(e){return Math.max(0,Math.min(3,Math.floor((e+Ft)/Pt)))}var rn=4096,an=new w(1,.62,.3),on=new w(1,.86,.66),sn=2,cn=class{road;uniforms;worldUniforms={uNsWet:{value:1}};lampTexture;lampData=new Uint8Array(rn);tunnels=[];uTunnelRange={value:new c(1e9,1e9+1,1e9,1e9+1)};uLampTex;flashes=[];playerS=0;tmpV=new T;tmpC=new w;glslLampField;constructor(e){this.road=e,this.lampTexture=new xe(this.lampData,rn,1,le,i),this.lampTexture.minFilter=Re,this.lampTexture.magFilter=Re,this.lampTexture.generateMipmaps=!1,this.lampTexture.needsUpdate=!0,this.uLampTex={value:this.lampTexture};let t=[],n=[];for(let e=0;e<12;e++)t.push(new T(0,-1e3,0)),n.push(new w(0,0,0));let r=[],a=[];for(let e=0;e<sn;e++)r.push(new T(0,-1e3,0)),a.push(new w(0,0,0)),this.flashes.push({pos:new T,color:new w,intensity:0,duration:1,age:0,active:!1});this.uniforms={uLampPos:{value:t},uLampColor:{value:n},uHeadPos:{value:new T(0,.7,0)},uHeadDir:{value:new T(0,-.05,-1).normalize()},uHeadColor:{value:new w(0,0,0)},uHeadCone:{value:new T(Math.cos(.3),Math.cos(.62),160)},uAmbient:{value:new w(.012,.016,.024)},uFogColor:{value:new w(.012,.016,.024)},uFogDensity:{value:.0022},uTime:{value:0},uFlashPos:{value:r},uFlashColor:{value:a}},this.glslLampField=`
#ifndef NS_LAMP_FIELD
#define NS_LAMP_FIELD
#define NS_MAX_LAMPS 12
uniform vec3 uLampPos[NS_MAX_LAMPS];
uniform vec3 uLampColor[NS_MAX_LAMPS];
uniform vec3 uFlashPos[${sn}];
uniform vec3 uFlashColor[${sn}];
uniform vec3 uHeadPos;
uniform vec3 uHeadDir;
uniform vec3 uHeadColor;
uniform vec3 uHeadCone;
uniform vec3 uAmbient;
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform float uTime;
// Isotropic irradiance (no surface normal): lamps + explosion flashes.
vec3 nsLampLight(vec3 worldPos) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < NS_MAX_LAMPS; i++) {
    vec3 lv = uLampPos[i] - worldPos;
    sum += uLampColor[i] / (dot(lv, lv) + ${4 .toFixed(1)});
  }
  for (int i = 0; i < ${sn}; i++) {
    vec3 lv = uFlashPos[i] - worldPos;
    sum += uFlashColor[i] / (dot(lv, lv) + 9.0);
  }
  return sum;
}
// Lambert irradiance on a surface with the given world normal.
vec3 nsLampLightN(vec3 worldPos, vec3 normal) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < NS_MAX_LAMPS; i++) {
    vec3 lv = uLampPos[i] - worldPos;
    float r2 = dot(lv, lv);
    sum += uLampColor[i] * max(dot(normal, lv) * inversesqrt(r2), 0.0) / (r2 + ${4 .toFixed(1)});
  }
  for (int i = 0; i < ${sn}; i++) {
    vec3 lv = uFlashPos[i] - worldPos;
    float r2 = dot(lv, lv);
    sum += uFlashColor[i] * max(dot(normal, lv) * inversesqrt(r2), 0.0) / (r2 + 9.0);
  }
  return sum;
}
// Player headlight cone irradiance (no normal term): use to light rain / spray / smoke.
vec3 nsHeadlight(vec3 worldPos) {
  vec3 lv = worldPos - uHeadPos;
  float r2 = dot(lv, lv);
  float r = sqrt(r2);
  float c = dot(lv / max(r, 1e-3), uHeadDir);
  float cone = smoothstep(uHeadCone.y, uHeadCone.x, c);
  float range = 1.0 - smoothstep(uHeadCone.z * 0.55, uHeadCone.z, r);
  return uHeadColor * cone * range / (r2 + 6.0);
}
vec3 nsApplyFog(vec3 color, float viewDist) {
  float f = 1.0 - exp(-uFogDensity * uFogDensity * viewDist * viewDist);
  return mix(color, uFogColor, f);
}
#endif
`}static slotIndex(e){return Math.round(e/22)}setLamp(e,t){let n=(e%rn+rn)%rn,r=t?255:0;this.lampData[n]!==r&&(this.lampData[n]=r,this.lampTexture.needsUpdate=!0)}lampOn(e){return this.lampData[(e%rn+rn)%rn]!==0}setTunnels(e){this.tunnels=e}tunnelAt(e,t=12){for(let[n,r]of this.tunnels)if(e>n-t&&e<r+t){let i=Math.min(1,Math.max(0,(e-(n-t))/(2*t))),a=Math.min(1,Math.max(0,(r+t-e)/(2*t)));return Math.min(i,a)}return 0}irradianceAt(e,t,n,r,i,a,o){let s=0,c=0,l=0,u=Math.round(e/22);for(let o=u-3;o<=u+3;o++){if(!this.lampOn(o))continue;let u=o*22-e,d=!(o&1);for(let e=0;e<2;e++){let o=(d?e===0?Wt:qt:e===0?Gt:Jt)-t,f=Ut-n,p=-u,m=o*o+f*f+p*p,h=1/Math.sqrt(m),g=(r*o+i*f+a*p)*h;if(g<=0)continue;let _=620*g/(m+4);s+=an.r*_,c+=an.g*_,l+=an.b*_}}let d=this.tunnelAt(e,6);if(d>0){let e=t<-9;for(let o=0;o<Qt.length;o++){let u=(e?L(Qt[o]):Qt[o])-t,f=$t-n,p=Math.sqrt(u*u+f*f);if(p<.05)continue;let m=Math.max(0,(r*u+i*f)/p)*.85+Math.abs(a)*.35,h=34*d*m/(p+.6);s+=on.r*h,c+=on.g*h,l+=on.b*h}}return o.setRGB(s,c,l)}flash(e,t,n,r){let i=this.flashes.find(e=>!e.active);i||=this.flashes.reduce((e,t)=>e.intensity*(1-e.age/e.duration)<t.intensity*(1-t.age/t.duration)?e:t),i.pos.copy(e),typeof t==`number`?i.color.setHex(t):i.color.copy(t),i.intensity=n,i.duration=Math.max(.05,r),i.age=0,i.active=!0}setPlayerS(e){this.playerS=e}update(e,t){let n=this.uniforms;n.uTime.value=t%3600;let r=n.uLampPos.value,i=n.uLampColor.value,a=0,o=this.playerS,s=Math.round(o/22),c=this.tunnelAt(o,30);if(c<1){let e=c>0?3:6;for(let t=s-e+1;t<=s+e&&a<12;t++){if(!this.lampOn(t))continue;let e=t&1?Gt:Wt;this.road.toWorld(t*22,e,Ut,r[a]),i[a].copy(an).multiplyScalar(620),a++}}if(c>0){let e=Math.round(o/11);for(let t=e-2;t<=e+3&&a<12;t++){let e=t*11,n=this.tunnelAt(e,4);if(!(n<=0))for(let t=0;t<Qt.length&&a<12;t++)this.road.toWorld(e,Qt[t],$t,r[a]),i[a].copy(on).multiplyScalar(190*n),a++}}for(;a<12;a++)r[a].set(0,-1e3,0),i[a].setRGB(0,0,0);for(let t=0;t<sn;t++){let r=this.flashes[t];if(r.active){r.age+=e;let i=r.age/r.duration;if(i>=1){r.active=!1,n.uFlashColor.value[t].setRGB(0,0,0);continue}let a=(1-i)**2.2*Math.min(1,r.age/.03);n.uFlashPos.value[t].copy(r.pos),n.uFlashColor.value[t].copy(r.color).multiplyScalar(r.intensity*a)}else n.uFlashColor.value[t].setRGB(0,0,0)}let l=this.uTunnelRange.value;l.set(1e9,1e9+1,1e9,1e9+1);let u=0;for(let[e,t]of this.tunnels)t<o-400||e>o+2500||(u===0?(l.x=e,l.y=t):u===1&&(l.z=e,l.w=t),u++);this.tmpV,this.tmpC}patchDynamic(e){let t=this.uniforms,n=e.onBeforeCompile;e.onBeforeCompile=(r,i)=>{n?.call(e,r,i),r.uniforms.uLampPos=t.uLampPos,r.uniforms.uLampColor=t.uLampColor,r.uniforms.uFlashPos=t.uFlashPos,r.uniforms.uFlashColor=t.uFlashColor,r.fragmentShader=r.fragmentShader.replace(`#include <common>`,`#include <common>
#define NS_MAX_LAMPS 12
uniform vec3 uLampPos[NS_MAX_LAMPS];
uniform vec3 uLampColor[NS_MAX_LAMPS];
uniform vec3 uFlashPos[${sn}];
uniform vec3 uFlashColor[${sn}];`).replace(`#include <lights_fragment_begin>`,`#include <lights_fragment_begin>
#ifdef RE_Direct
{
  IncidentLight nsLight;
  nsLight.visible = true;
  for (int i = 0; i < NS_MAX_LAMPS; i++) {
    vec3 lc = uLampColor[i];
    if (lc.r + lc.g + lc.b > 0.0) {
      vec3 lv = (viewMatrix * vec4(uLampPos[i], 1.0)).xyz - geometryPosition;
      float r2 = dot(lv, lv);
      nsLight.direction = lv * inversesqrt(r2);
      nsLight.color = lc / (r2 + ${4 .toFixed(1)});
      RE_Direct(nsLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
    }
  }
  for (int i = 0; i < ${sn}; i++) {
    vec3 lc = uFlashColor[i];
    if (lc.r + lc.g + lc.b > 0.0) {
      vec3 lv = (viewMatrix * vec4(uFlashPos[i], 1.0)).xyz - geometryPosition;
      float r2 = dot(lv, lv);
      nsLight.direction = lv * inversesqrt(r2);
      nsLight.color = lc / (r2 + 9.0);
      RE_Direct(nsLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
    }
  }
}
#endif`)};let r=e.customProgramCacheKey;return e.customProgramCacheKey=()=>(r?r.call(e):``)+`|nsDyn`,e.needsUpdate=!0,e}patchStatic(e,t={}){let n=this.uniforms,r=this.worldUniforms,i=t.wetness??1,a=t.retroReflect??0,o=e.onBeforeCompile;e.onBeforeCompile=(t,s)=>{o?.call(e,t,s),t.uniforms.uNsWet=r.uNsWet,t.uniforms.uFlashPos=n.uFlashPos,t.uniforms.uFlashColor=n.uFlashColor,t.uniforms.uHeadPos=n.uHeadPos,t.uniforms.uHeadDir=n.uHeadDir,t.uniforms.uHeadColor=n.uHeadColor,t.uniforms.uHeadCone=n.uHeadCone,t.vertexShader=t.vertexShader.replace(`#include <common>`,`#include <common>
#ifndef USE_INSTANCING
attribute vec3 bakedLight;
#endif
varying vec3 vNsBaked;
varying vec3 vNsWorldPos;
varying float vNsUp;`).replace(`#include <color_vertex>`,`#if defined( USE_COLOR_ALPHA )
  vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
  vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
  vColor *= color;
#endif`).replace(`#include <project_vertex>`,`#include <project_vertex>
#ifdef USE_INSTANCING
  #ifdef USE_INSTANCING_COLOR
    vNsBaked = instanceColor.xyz;
  #else
    vNsBaked = vec3(0.0);
  #endif
  vec4 nsWp = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
  vNsUp = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal).y;
#else
  vNsBaked = bakedLight;
  vec4 nsWp = modelMatrix * vec4(transformed, 1.0);
  vNsUp = normalize(mat3(modelMatrix) * objectNormal).y;
#endif
  vNsWorldPos = nsWp.xyz;`),t.fragmentShader=t.fragmentShader.replace(`#include <common>`,`#include <common>
uniform float uNsWet;
uniform vec3 uFlashPos[${sn}];
uniform vec3 uFlashColor[${sn}];
uniform vec3 uHeadPos;
uniform vec3 uHeadDir;
uniform vec3 uHeadColor;
uniform vec3 uHeadCone;
varying vec3 vNsBaked;
varying vec3 vNsWorldPos;
varying float vNsUp;`).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
{
  float nsWet = uNsWet * ${i.toFixed(3)};
  float nsUp = clamp(vNsUp * 0.5 + 0.5, 0.0, 1.0);
  roughnessFactor *= mix(1.0, 0.45, nsWet * (0.35 + 0.65 * nsUp));
  diffuseColor.rgb *= mix(1.0, 0.62, nsWet);
}`).replace(`#include <lights_fragment_begin>`,`#include <lights_fragment_begin>
#ifdef RE_Direct
{
  reflectedLight.directDiffuse += vNsBaked * BRDF_Lambert(material.diffuseColor);
  IncidentLight nsLight;
  nsLight.visible = true;
  for (int i = 0; i < ${sn}; i++) {
    vec3 lc = uFlashColor[i];
    if (lc.r + lc.g + lc.b > 0.0) {
      vec3 lv = (viewMatrix * vec4(uFlashPos[i], 1.0)).xyz - geometryPosition;
      float r2 = dot(lv, lv);
      nsLight.direction = lv * inversesqrt(r2);
      nsLight.color = lc / (r2 + 9.0);
      RE_Direct(nsLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
    }
  }
  ${a>0?`{
    // Retro-reflective sheeting / paint: returns headlight light towards the driver regardless of the surface normal.
    vec3 hv = vNsWorldPos - uHeadPos;
    float hr2 = dot(hv, hv);
    float hr = sqrt(hr2);
    float hc = dot(hv / max(hr, 1e-3), uHeadDir);
    float cone = smoothstep(uHeadCone.y - 0.25, uHeadCone.x, hc);
    float range = 1.0 - smoothstep(uHeadCone.z * 0.8, uHeadCone.z * 1.6, hr);
    reflectedLight.directDiffuse += material.diffuseColor * uHeadColor * (cone * range * ${a.toFixed(3)} * 0.9 / (hr2 * 0.35 + 30.0));
  }`:``}
}
#endif`)};let s=e.customProgramCacheKey;return e.customProgramCacheKey=()=>(s?s.call(e):``)+`|nsStatic:${i.toFixed(3)}:${a.toFixed(3)}`,e.needsUpdate=!0,e}},ln=e=>e===`double`?2:+(e===`back`);function un(e){return new URL(`./`+e.replace(/^\//,``),document.baseURI).href}var dn=class{lighting;cache=new Map;textures=new Map;loader=new qe;shared=new WeakSet;anisotropy=8;pending=[];constructor(e){this.lighting=e}standard(e){let t=new fe({name:e.name??`static`,color:e.color===void 0?new w(16777215):new w(e.color),map:e.map??null,normalMap:e.normalMap??null,roughnessMap:e.roughnessMap??null,roughness:e.roughness??.8,metalness:e.metalness??0,emissive:e.emissive===void 0?new w(0):new w(e.emissive),emissiveIntensity:e.emissiveIntensity??1,emissiveMap:e.emissiveMap??null,transparent:e.transparent??!1,opacity:e.opacity??1,side:ln(e.side),fog:!e.noFog,vertexColors:e.vertexColors??!1,alphaTest:e.alphaTest??0});return this.lighting.patchStatic(t,{wetness:e.wetness??1,retroReflect:e.retroReflect??0})}cached(e,t){let n=this.cache.get(e);return n||(n=t(),this.cache.set(e,n),this.shared.add(n)),n}emissive(e,t,n={}){let r=new w(e).multiplyScalar(t),i=new b({color:r,map:n.map??null,transparent:n.transparent??!1,side:ln(n.side),fog:!0,toneMapped:!1}),a=n.fogScale??.6;return a!==1&&(i.onBeforeCompile=e=>{e.fragmentShader=e.fragmentShader.replace(`#include <fog_fragment>`,`#ifdef USE_FOG
  #ifdef FOG_EXP2
    float nsFog = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth * ${(a*a).toFixed(4)});
  #else
    float nsFog = smoothstep(fogNear, fogFar, vFogDepth);
  #endif
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, nsFog);
#endif`)},i.customProgramCacheKey=()=>`nsEmissive:${a.toFixed(3)}`),i}texture(e,t={}){let n=`${e}|${t.srgb?`s`:`l`}|${t.repeat?t.repeat.join(`,`):``}`,r=this.textures.get(n);if(!r){let i;this.pending.push(new Promise(e=>i=e)),r=this.loader.load(un(`assets/textures/${e}`),()=>i(),void 0,()=>{console.warn(`[ns] texture failed to load: ${e}`),i()}),r.wrapS=r.wrapT=Ce,t.srgb&&(r.colorSpace=Be),t.repeat&&r.repeat.set(t.repeat[0],t.repeat[1]),r.anisotropy=this.anisotropy,this.textures.set(n,r)}return r}patchStatic(e,t){return this.lighting.patchStatic(e,t)}},fn={s:0,x:0,z:0,h:0,k:0,tx:0,tz:-1,rx:1,rz:0},pn=new w,mn=new O,hn=new ke,gn=new T,_n=new T,vn=new T(0,1,0),yn=class{spec;group=new h;updaters=[];disposers=[];jobs=[];built=!1;constructor(e){this.spec=e,this.group.name=`chunk${e.index}`,this.group.matrixAutoUpdate=!1}dispose(){for(let e of this.disposers)try{e()}catch(e){console.warn(`[ns] chunk dispose error`,e)}this.disposers.length=0,this.updaters.length=0,this.jobs.length=0,this.group.removeFromParent()}},bn=class{chunk;road;quality;lighting;mats;spec;group;rng;constructor(e,t,n,r,i,a){this.chunk=e,this.road=t,this.quality=n,this.lighting=r,this.mats=i,this.spec=e.spec,this.group=e.group,this.rng=st(e.spec.seed*31+a)}get materials(){return this.mats}rand(){return this.rng()}applyLayers(e,t){t.noReflect?e.layers.set(nt.MAIN_ONLY):t.noProbe&&e.layers.set(nt.NO_PROBE)}trackDisposal(e,t){this.chunk.disposers.push(()=>{if(e?.dispose(),t)for(let e of Array.isArray(t)?t:[t])this.mats.shared.has(e)||e.dispose()})}addBent(e,t,n={}){let r=e.getAttribute(`position`),i=e.getAttribute(`normal`),a=r.count,o=n.bake===!1?null:new Float32Array(a*3),s=this.spec.s0,c=this.road;for(let e=0;e<a;e++){let t=r.getX(e),n=r.getY(e),a=s-r.getZ(e),l=0,u=1,d=0;i&&(l=i.getX(e),u=i.getY(e),d=i.getZ(e)),o&&(this.lighting.irradianceAt(a,t,n,l,u,d,pn),o[e*3]=pn.r,o[e*3+1]=pn.g,o[e*3+2]=pn.b);let f=c.frameAt(a,fn);r.setXYZ(e,f.x+f.rx*t,n,f.z+f.rz*t),i&&i.setXYZ(e,f.rx*l-f.tx*d,u,f.rz*l-f.tz*d)}r.needsUpdate=!0,i&&(i.needsUpdate=!0);let l=e.getAttribute(`tangent`);if(l){let e=c.frameAt((this.spec.s0+this.spec.s1)*.5,fn);for(let t=0;t<a;t++){let n=l.getX(t),r=l.getZ(t);l.setXYZW(t,e.rx*n-e.tx*r,l.getY(t),e.rz*n-e.tz*r,l.getW(t))}l.needsUpdate=!0}e.setAttribute(`bakedLight`,new j(o??new Float32Array(a*3),3)),e.computeBoundingBox(),e.computeBoundingSphere();let u=new te(e,t);return u.matrixAutoUpdate=!1,u.castShadow=n.castShadow??!1,u.receiveShadow=!1,n.name&&(u.name=n.name),this.applyLayers(u,n),this.group.add(u),this.trackDisposal(e,t),u}addInstances(e,t,n,r={}){let i=n.length,a=new ee(e,t,Math.max(1,i));a.count=i;let o=r.bake!==!1;for(let e=0;e<i;e++){let t=n[e],r=t.y??0,i=this.road.frameAt(t.s,fn);gn.set(i.x+i.rx*t.d,r,i.z+i.rz*t.d),hn.setFromAxisAngle(vn,-(i.h+(t.yaw??0))),Array.isArray(t.scale)?_n.set(t.scale[0],t.scale[1],t.scale[2]):_n.setScalar(t.scale??1),mn.compose(gn,hn,_n),a.setMatrixAt(e,mn),o?this.lighting.irradianceAt(t.s,t.d,r+1.2,0,1,0,pn).multiplyScalar(.55):pn.setRGB(0,0,0),a.setColorAt(e,pn)}return a.instanceMatrix.needsUpdate=!0,a.instanceColor&&(a.instanceColor.needsUpdate=!0),a.computeBoundingSphere(),a.matrixAutoUpdate=!1,a.castShadow=r.castShadow??!1,r.name&&(a.name=r.name),this.applyLayers(a,r),this.group.add(a),this.chunk.disposers.push(()=>{r.sharedGeometry||e.dispose(),a.dispose(),this.mats.shared.has(t)||t.dispose()}),a}addObject(e){this.group.add(e)}onUpdate(e){this.chunk.updaters.push(e)}onDispose(e){this.chunk.disposers.push(e)}},xn=[[`city`,10],[`industrial`,3],[`bridge`,4],[`city`,2],[`tunnel`,4],[`city`,3]],Sn=-4,Cn=new Set([3,20]),wn=new Set([1,5,8,14,19]),Tn=class{road;lighting;quality;materials;group=new h;runs=[];specs=new Map;chunks=new Map;features=[];rng=st(1);seed=1;lastIndex=0;buildBudgetMs=3.5;constructor(e,t,n,r,i){this.road=t,this.lighting=n,this.quality=r,this.materials=i,this.group.name=`world`,this.group.matrixAutoUpdate=!1,e.add(this.group),this.reset(1)}addFeature(e,t){this.features.push({name:e,fn:t,seed:101+this.features.length*977})}reset(e){for(let e of this.chunks.values())e.dispose();this.chunks.clear(),this.specs.clear(),this.runs=[],this.seed=e,this.rng=st(e*2654435761+17);let t=Sn;for(let[e,n]of xn)this.runs.push({zone:e,start:t,end:t+n}),t+=n;this.syncTunnels()}syncTunnels(){let e=[];for(let t of this.runs)t.zone===`tunnel`&&e.push([t.start*220,t.end*220]);this.lighting.setTunnels(e)}extendRuns(e){let t=this.runs[this.runs.length-1],n=!1;for(;t.end<=e;){let e=this.rng(),r=t.zone,i=this.runs.length>1?this.runs[this.runs.length-2].zone:`city`,a,o=e=>e===`tunnel`||e===`bridge`,s=[[`city`,3],[`industrial`,2.2],[`rural`,1.3],[`bridge`,o(r)||o(i)?.3:1.8],[`tunnel`,o(r)||o(i)?.3:1.8]].filter(([e])=>e!==r),c=e*s.reduce((e,[,t])=>e+t,0);a=s[0][0];for(let[e,t]of s)if(c-=t,c<=0){a=e;break}let l=a===`tunnel`||a===`bridge`?3+Math.floor(this.rng()*3):a===`rural`?2+Math.floor(this.rng()*2):2+Math.floor(this.rng()*3);t={zone:a,start:t.end,end:t.end+l},this.runs.push(t),n=!0}n&&this.syncTunnels()}runAt(e){if(e<Sn)return{zone:`city`,start:e,end:Sn};this.extendRuns(e+1);for(let t=this.runs.length-1;t>=0;t--){let n=this.runs[t];if(e>=n.start&&e<n.end)return n}return this.runs[0]}specAt(e){let t=this.specs.get(e);if(t)return t;let n=this.runAt(e),r=n.zone,i=this.runAt(e-1).zone,a=this.runAt(e+1).zone,o=e*220,s=o+220,c=(Math.imul(e+7919,2654435761)^Math.imul(this.seed,40503))>>>0,l=lt(e,this.seed*13+5),u=null;e>=0&&(r===`city`||r===`industrial`||r===`rural`)&&i!==`tunnel`&&a!==`tunnel`&&i!==`bridge`&&a!==`bridge`&&(e<=21?Cn.has(e):l<(r===`city`?.42:r===`rural`?.3:.22))&&(u=o+110);let d=null;e>=0&&r!==`tunnel`&&r!==`rural`&&(e<=21?wn.has(e):lt(e,this.seed*29+11)<.36)&&u===null&&(d=o+66+11);let f=r===`city`||r===`industrial`||r===`bridge`,p=[],m=Math.ceil(o/22-1e-6),h=Math.ceil(s/22-1e-6);for(let e=m;e<h;e++){let t=e*22,n=!(e&1),r=f;r&&u!==null&&Math.abs(t-u)<17&&(r=!1),r&&a===`tunnel`&&t>s-30&&(r=!1),p.push({s:t,d:n?Wt:Gt,poleD:n?-9:Kt,h:Ut,side:n?`median`:`right`,on:r}),this.lighting.setLamp(e,r)}return t={index:e,s0:o,s1:s,zone:r,prevZone:i,nextZone:a,seed:c,lamps:p,overpassS:u,gantryS:d,zoneIndex:e-n.start,zoneLength:n.end-n.start},this.specs.set(e,t),t}chunkAt(e){return this.specAt(Math.floor(e/220))}zoneAt(e){return this.runAt(Math.floor(e/220)).zone}tunnelAt(e){return this.lighting.tunnelAt(e,12)}rainAt(e){return 1-this.lighting.tunnelAt(e,10)}nextOverpass(e){let t=Math.floor(e/220);for(let n=t;n<t+12;n++){let t=this.specAt(n);if(t.overpassS!==null&&t.overpassS>=e)return t.overpassS}return null}createChunk(e){this.specAt(e-1),this.specAt(e+1);let t=new yn(this.specAt(e)),n=this.quality.settings;for(let r of this.features)t.jobs.push(()=>{try{r.fn(new bn(t,this.road,n,this.lighting,this.materials,r.seed))}catch(t){console.error(`[ns] feature "${r.name}" failed on chunk ${e}`,t)}});return this.group.add(t.group),this.chunks.set(e,t),t}buildAll(){for(let e of this.chunks.values()){for(;e.jobs.length;)e.jobs.shift()();e.built=!0}}get settled(){for(let e of this.chunks.values())if(e.jobs.length)return!1;return!0}update(e,t,n){let r=this.quality.settings.chunksAhead,i=Math.floor(e/220);this.lastIndex=i,this.road.ensure((i+r+3)*220);let a=i-1,o=i+r;for(let e=a;e<=o;e++)this.chunks.has(e)||this.createChunk(e);for(let[e,t]of this.chunks)(e<a||e>o+1)&&(t.dispose(),this.chunks.delete(e));if(this.specs.size>96)for(let e of this.specs.keys())e<a-4&&this.specs.delete(e);let s=performance.now();outer:for(let e=a;e<=o;e++){let t=this.chunks.get(e);if(t){for(;t.jobs.length;)if(t.jobs.shift()(),performance.now()-s>this.buildBudgetMs)break outer;t.built=!0}}for(let e of this.chunks.values())for(let r of e.updaters)r(n,t)}},En=4,R=e=>Number.isInteger(e)?e.toFixed(1):String(e),Dn=class{lighting;quality;material;uniforms;constructor(e,t,n){this.lighting=e,this.quality=t;let r=[],i=[];for(let e=0;e<10;e++)r.push(new c(0,0,1,0)),i.push(new c(0,0,0,0));let a=[],o=[];for(let e=0;e<14;e++)a.push(new c(0,0,0,-1)),o.push(new c(0,0,0,0));this.uniforms={uAsphalt:{value:n.texture(`asphalt_albedo.webp`,{srgb:!0})},uAsphaltN:{value:n.texture(`asphalt_normal.webp`)},uAsphaltR:{value:n.texture(`asphalt_rough.webp`)},tRefl:{value:null},uReflOn:{value:0},uNsResolution:{value:new We(1,1)},uCarA:{value:r},uCarB:{value:i},uPoolA:{value:a},uPoolB:{value:o},uRain:{value:1},uStreak:{value:1},uReflGain:{value:1}},this.material=new fe({name:`wetAsphalt`,color:16777215,roughness:1,metalness:0,fog:!0}),this.material.onBeforeCompile=e=>this.patch(e),this.material.customProgramCacheKey=()=>`nsRoad:${this.quality.level}`}refreshQuality(){this.material.needsUpdate=!0}setCars(e){let t=this.uniforms.uCarA.value,n=this.uniforms.uCarB.value;for(let r=0;r<10;r++){let i=e[r];i?(t[r].set(i.x,i.z,Math.cos(i.heading),Math.sin(i.heading)),n[r].set(i.halfWidth,i.halfLength,i.height,1)):n[r].set(0,0,0,0)}}setPools(e){let t=this.uniforms.uPoolA.value,n=this.uniforms.uPoolB.value;for(let r=0;r<14;r++){let i=e[r];i?(t[r].set(i.x,i.z,i.dx,i.dz),n[r].set(i.r,i.g,i.b,i.size)):n[r].set(0,0,0,0)}}build=e=>{let t=e.spec,n=Math.round(220/En)+1,r=[];for(let e=Ht;e<10.99;e+=Pt*.5)r.push(e);r.push(11);let i=r.length,a=new Float32Array(n*i*3),o=new Float32Array(n*i*3),s=new Float32Array(n*i*3),c=new Float32Array(n*i*3),l=(Math.round(t.s0/22)%rn+rn)%rn,u={s:0,x:0,z:0,h:0,k:0,tx:0,tz:-1,rx:1,rz:0},d=0;for(let f=0;f<n;f++){let n=f*En,p=t.s0+n;e.road.frameAt(p,u);let m=this.lighting.tunnelAt(p,14);for(let e=0;e<i;e++){let t=r[e];a[d]=u.x+u.rx*t,a[d+1]=0,a[d+2]=u.z+u.rz*t,o[d]=0,o[d+1]=1,o[d+2]=0,s[d]=t,s[d+1]=n,s[d+2]=l,c[d]=u.rx,c[d+1]=u.rz,c[d+2]=m,d+=3}}let f=new Uint16Array((n-1)*(i-1)*6),p=0;for(let e=0;e<n-1;e++)for(let t=0;t<i-1;t++){let n=e*i+t,r=n+1,a=n+i,o=a+1;f[p++]=n,f[p++]=r,f[p++]=a,f[p++]=r,f[p++]=o,f[p++]=a}let m=new S;m.setAttribute(`position`,new j(a,3)),m.setAttribute(`normal`,new j(o,3)),m.setAttribute(`aRoad`,new j(s,3)),m.setAttribute(`aRoad2`,new j(c,3)),m.setIndex(new j(f,1)),m.computeBoundingSphere(),m.computeBoundingBox();let h=new te(m,this.material);h.name=`road`,h.matrixAutoUpdate=!1,h.layers.set(nt.ROAD),h.receiveShadow=!0,e.addObject(h),e.onDispose(()=>m.dispose())};patch(e){let t=this.quality.settings,n=this.lighting,r=this.uniforms;Object.assign(e.uniforms,r,{uLampTex:n.uLampTex,uNsTime:n.uniforms.uTime,uNsWet:n.worldUniforms.uNsWet,uHeadPos:n.uniforms.uHeadPos,uHeadDir:n.uniforms.uHeadDir,uHeadColor:n.uniforms.uHeadColor,uHeadCone:n.uniforms.uHeadCone,uFlashPos:n.uniforms.uFlashPos,uFlashColor:n.uniforms.uFlashColor});let i=t.level===`low`?1:t.level===`medium`?5:10,a=t.level===`ultra`?16:t.level===`high`?12:8,o=t.level===`ultra`?7:t.level===`high`?6:t.level===`medium`?4:2,s=t.planarReflection,c=`vec3(${R(an.r*620)}, ${R(an.g*620)}, ${R(an.b*620)})`,l=`vec3(${R(on.r*34)}, ${R(on.g*34)}, ${R(on.b*34)})`;e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
attribute vec3 aRoad;
attribute vec3 aRoad2;
varying vec3 vRoad;
varying vec3 vRoad2;
varying vec3 vNsWorldPos;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vRoad = aRoad;
vRoad2 = aRoad2;
vNsWorldPos = position;`);let u=`
#define NS_CARS 10
#define NS_SHADOW_CARS ${i}
#define NS_POOLS 14
#define NS_TAPS ${a}
#define NS_LAMP_AHEAD ${o}
${s?`#define NS_PLANAR`:``}
uniform sampler2D uAsphalt;
uniform sampler2D uAsphaltN;
uniform sampler2D uAsphaltR;
uniform sampler2D tRefl;
uniform float uReflOn;
uniform vec2 uNsResolution;
uniform sampler2D uLampTex;
uniform vec4 uCarA[NS_CARS];
uniform vec4 uCarB[NS_CARS];
uniform vec4 uPoolA[NS_POOLS];
uniform vec4 uPoolB[NS_POOLS];
uniform float uRain;
uniform float uStreak;
uniform float uReflGain;
uniform float uNsTime;
uniform float uNsWet;
uniform vec3 uHeadPos;
uniform vec3 uHeadDir;
uniform vec3 uHeadColor;
uniform vec3 uHeadCone;
uniform vec3 uFlashPos[2];
uniform vec3 uFlashColor[2];
varying vec3 vRoad;
varying vec3 vRoad2;
varying vec3 vNsWorldPos;

float nsHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec2 nsHash2(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}
// Value noise, periodic along y with period py (cells), so chunks tile seamlessly along the road.
float nsNoiseP(vec2 p, float py) {
  vec2 i = floor(p);
  vec2 fr = fract(p);
  fr = fr * fr * (3.0 - 2.0 * fr);
  float y0 = mod(i.y, py);
  float y1 = mod(i.y + 1.0, py);
  float a = nsHash(vec2(i.x, y0));
  float b = nsHash(vec2(i.x + 1.0, y0));
  float c = nsHash(vec2(i.x, y1));
  float d = nsHash(vec2(i.x + 1.0, y1));
  return mix(mix(a, b, fr.x), mix(c, d, fr.x), fr.y);
}
float nsIGN(vec2 px) {
  return fract(52.9829189 * fract(dot(px, vec2(0.06711056, 0.00583715))));
}
// Expanding ring ripples from rain drops: returns a normal offset (xz). Each cell holds at most one
// drop; cells take turns (most are idle at any moment) so the rings never read as a grid.
vec2 nsRipple(vec2 uv, float t) {
  vec2 cell = floor(uv);
  vec2 fr = fract(uv);
  vec2 h = nsHash2(cell);
  float cyc = t * (0.55 + h.y * 0.5) + h.x * 7.0;
  float phase = fract(cyc);
  // A new random drop position and an on/off decision every cycle.
  vec2 hc = nsHash2(cell + floor(cyc) * 7.31 + 17.0);
  if (hc.x > 0.45) return vec2(0.0);
  vec2 c = 0.25 + 0.5 * nsHash2(cell + floor(cyc) * 3.17 + 5.0);
  vec2 dv = fr - c;
  float dist = length(dv) + 1e-4;
  float radius = phase * (0.16 + 0.1 * hc.y);
  float band = smoothstep(radius - 0.05, radius, dist) * (1.0 - smoothstep(radius, radius + 0.012, dist));
  float fade = (1.0 - phase);
  float ring = sin((dist - radius) * 150.0) * band * fade * fade;
  return dv / dist * ring;
}
// Lane paint mask for our carriageway coordinates (d relative to carriageway centre). Returns x = white, y = yellow.
vec2 nsPaint(float d, float sL, float aa) {
  float hw = 0.085; // half line width
  float lane = ${R(Pt)};
  // Interior dashed lines at -lane, 0, +lane.
  float dl = abs(mod(d + lane * 0.5, lane) - lane * 0.5);
  float inner = (1.0 - smoothstep(hw - aa, hw + aa, dl)) * step(abs(d), lane * 1.5);
  float ph = mod(sL, 11.0);
  float dash = smoothstep(0.0, 0.06, ph) * (1.0 - smoothstep(3.6, 3.66, ph));
  inner *= dash;
  // Solid edge lines just inside the lane edges.
  float er = abs(d - (${R(Ft)} - 0.12));
  float el = abs(d + (${R(Ft)} - 0.12));
  float right = 1.0 - smoothstep(hw + 0.01 - aa, hw + 0.01 + aa, er);
  float left = 1.0 - smoothstep(hw + 0.01 - aa, hw + 0.01 + aa, el);
  return vec2(max(inner, right), left);
}
struct NsSurface {
  vec3 albedo;
  vec3 normalW;
  float rough;
  float puddle;
  float paint;
  float wet;
};
float nsCarAO(vec3 P) {
  float ao = 1.0;
  for (int i = 0; i < NS_CARS; i++) {
    vec4 b = uCarB[i];
    if (b.w < 0.5) continue;
    vec4 a = uCarA[i];
    vec2 rel = P.xz - a.xy;
    if (dot(rel, rel) > 400.0) continue;
    vec2 loc = vec2(dot(rel, a.zw), dot(rel, vec2(a.w, -a.z)));
    vec2 qd = abs(loc) - b.xy;
    float sd = length(max(qd, 0.0)) + min(max(qd.x, qd.y), 0.0);
    ao *= 1.0 - 0.82 * (1.0 - smoothstep(-0.35, 0.6, sd));
  }
  return ao;
}
// Soft analytic shadow of the car boxes for a light at P + Lv.
float nsCarShadow(vec3 P, vec3 Lv) {
  float sh = 1.0;
  for (int i = 0; i < NS_SHADOW_CARS; i++) {
    vec4 b = uCarB[i];
    if (b.w < 0.5) continue;
    vec4 a = uCarA[i];
    vec2 rel = P.xz - a.xy;
    if (dot(rel, rel) > 1600.0) continue;
    vec2 rgt = a.zw;
    vec2 fwd = vec2(a.w, -a.z);
    vec3 o = vec3(dot(rel, rgt), P.y, dot(rel, fwd));
    vec3 dir = vec3(dot(Lv.xz, rgt), Lv.y, dot(Lv.xz, fwd));
    dir += step(abs(dir), vec3(1e-4)) * 1e-4;
    vec3 inv = 1.0 / dir;
    vec3 t0 = (vec3(-b.x, 0.2, -b.y) - o) * inv;
    vec3 t1 = (vec3(b.x, b.z, b.y) - o) * inv;
    vec3 tmn = min(t0, t1);
    vec3 tmx = max(t0, t1);
    float tn = max(max(tmn.x, tmn.y), tmn.z);
    float tf = min(min(tmx.x, tmx.y), tmx.z);
    float chord = (min(tf, 1.0) - max(tn, 0.0)) * length(dir);
    sh *= 1.0 - clamp(chord * 2.2, 0.0, 1.0) * 0.9;
  }
  return sh;
}
vec3 nsPools(vec3 P) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < NS_POOLS; i++) {
    vec4 b = uPoolB[i];
    if (b.w <= 0.0) continue;
    vec4 a = uPoolA[i];
    vec2 rel = P.xz - a.xy;
    if (b.w > 5.0) {
      float along = dot(rel, a.zw);
      float lat = dot(rel, vec2(-a.w, a.z));
      float w = 1.25 + max(along, 0.0) * 0.16;
      // max(): far behind the lamp exp(+x) overflows to inf, and 0 * inf is a NaN texel that the bloom
      // mip chain smears into a screen-sized black block.
      sum += b.rgb * (smoothstep(0.3, 3.5, along) * exp(-max(along, 0.0) / b.w) * exp(-lat * lat / (2.0 * w * w)));
    } else {
      sum += b.rgb * exp(-dot(rel, rel) / (b.w * b.w));
    }
  }
  return sum;
}
#ifdef NS_PLANAR
vec3 nsPlanar(vec2 sUv, vec2 distort, float rough, float viewDist) {
  vec2 uv = vec2(1.0 - sUv.x, sUv.y) + distort;
  // Horizontal blur from the mip chain stays small; roughness mostly stretches highlights
  // vertically (anisotropic microfacet streaks, the classic wet-asphalt light pillars).
  float lod = clamp(rough * 4.0 - 0.2, 0.0, 3.2);
  float streak = uStreak * (0.004 + rough * rough * 0.5) * (0.45 + 0.55 / (1.0 + viewDist * 0.02));
  float jitter = nsIGN(gl_FragCoord.xy);
  vec3 acc = vec3(0.0);
  float wsum = 0.0;
  for (int i = 0; i < NS_TAPS; i++) {
    float t = (float(i) + jitter) / float(NS_TAPS);
    // Skewed towards +v: the smear reaches down the screen, towards the viewer.
    float o = t * 1.35 - 0.35;
    float w = exp(-2.2 * abs(o));
    vec2 tuv = uv + vec2(0.0, o * streak);
    vec3 c = textureLod(tRefl, clamp(tuv, vec2(0.001), vec2(0.999)), lod).rgb;
    // RMS accumulation: smooth areas stay unchanged, point lights keep a visible streak core.
    acc += c * c * w;
    wsum += w;
  }
  return sqrt(acc / wsum);
}
#endif
`,d=`
NsSurface nsSurf;
vec2 nsSoftN = vec2(0.0);
float nsViewDist = length(cameraPosition - vNsWorldPos);
{
  float d = vRoad.x;
  float sL = vRoad.y;
  // Our carriageway and the mirrored opposite one share the same markings.
  float opp = step(d, ${R(-9)});
  float dc = mix(d, ${R(-18)} - d, opp);
  vec2 tuv = vec2(d, sL) * 0.25;
  // Anti-tiling: blend a second, rotated, larger-scale sample.
  vec2 tuv2 = vec2(d * 0.8 + sL * 0.6, sL * 0.8 - d * 0.6) * 0.085 + 0.37;
  float farFade = smoothstep(25.0, 140.0, nsViewDist);
  vec3 alb = texture2D(uAsphalt, tuv).rgb;
  vec3 alb2 = texture2D(uAsphalt, tuv2).rgb;
  alb = mix(alb, alb2, 0.35 + 0.4 * farFade);
  float rgh = texture2D(uAsphaltR, tuv).g;
  vec3 nt = texture2D(uAsphaltN, tuv).xyz * 2.0 - 1.0;
  vec3 nt2 = texture2D(uAsphaltN, tuv2).xyz * 2.0 - 1.0;
  nt = normalize(vec3(nt.xy + nt2.xy * 0.6, nt.z));
  nt.xy *= 1.0 - 0.75 * farFade;

  // Large-scale tone variation, repaired patches and longitudinal joints.
  float macro = nsNoiseP(vec2(d * 0.11 + 31.0, sL * 0.05), 11.0);
  float patchN = nsNoiseP(vec2(d * 0.35 + 7.0, sL * 0.2), 44.0);
  alb *= 0.82 + 0.36 * macro;
  alb = mix(alb, alb * 0.72, smoothstep(0.62, 0.7, patchN) * 0.6);
  float lane = ${R(Pt)};
  float jointD = abs(mod(dc + lane * 0.5, lane) - lane * 0.5);
  float joint = (1.0 - smoothstep(0.015, 0.05, jointD)) * step(abs(dc), ${R(Ft+.5)});
  alb *= 1.0 - 0.35 * joint;

  // Wheel tracks: polished, slightly depressed, hold water.
  float laneX = mod(dc + ${R(Ft)}, lane) - lane * 0.5;
  float inLanes = step(abs(dc), ${R(Ft)});
  float rut = exp(-pow(abs((abs(laneX) - 0.86) / 0.36), 2.0)) * inLanes;
  // Oil / drip line down the lane centre.
  float oil = exp(-pow(abs(laneX / 0.33), 2.0)) * inLanes;
  alb *= 1.0 - 0.14 * oil;

  // Paint.
  float aa = clamp(fwidth(d) * 1.2, 0.002, 0.2);
  vec2 paint = nsPaint(dc, sL, aa);
  float wear = smoothstep(0.18, 0.55, nsNoiseP(vec2(d * 5.0, sL * 2.5), 550.0) * 0.6 + nsNoiseP(vec2(d * 21.0, sL * 9.0), 1980.0) * 0.5);
  paint *= mix(0.5, 1.0, wear);
  paint *= 1.0 - smoothstep(0.12, 0.2, aa) * 0.5;
  float paintAny = clamp(paint.x + paint.y, 0.0, 1.0);
  vec3 paintCol = (vec3(0.62, 0.62, 0.6) * paint.x + vec3(0.62, 0.43, 0.06) * paint.y) / max(paint.x + paint.y, 1e-3);
  alb = mix(alb, paintCol, paintAny);

  // Water.
  float tunnel = vRoad2.z;
  float wet = uNsWet * (1.0 - 0.9 * tunnel);
  float pn = nsNoiseP(vec2(d * 0.16 + 3.0, sL * 0.045), 9.9) * 0.62 + nsNoiseP(vec2(d * 0.45 + 11.0, sL * 0.15), 33.0) * 0.38;
  // Water gathers in the ruts and against the barriers / kerbs.
  float edgePool = smoothstep(${R(Ft+.4)}, ${R(Ft+2.6)}, abs(dc - 0.6)) * 0.22;
  float puddle = smoothstep(0.585, 0.66, pn + rut * 0.2 + edgePool - paintAny * 0.05) * wet;
  // Thin film everywhere, thicker in ruts.
  float film = wet * (0.55 + 0.45 * rut);
  alb *= mix(1.0, 0.4, film);
  alb *= mix(1.0, 0.7, puddle);
  float roughWet = mix(0.36, 0.2, rut) * mix(0.8, 1.2, rgh);
  float rough = mix(mix(0.62, 0.95, rgh), roughWet, film);
  rough = mix(rough, rough * 1.25, paintAny * 0.5);
  rough = mix(rough, 0.035, puddle);

  // Normal: asphalt grain flattened by water, rain ripples in standing water.
  float grainK = mix(1.0, 0.5, film) * (1.0 - puddle);
  vec2 ripN = vec2(0.0);
  float rainHere = uRain * (1.0 - tunnel);
  float rippleFade = 1.0 - smoothstep(14.0, 45.0, nsViewDist);
  if (rainHere * rippleFade > 0.01) {
    vec2 rp = vec2(d, sL);
    vec2 rip = nsRipple(rp * 4.3, uNsTime) + nsRipple(rp * 6.1 + 13.7, uNsTime * 1.13 + 0.4) + nsRipple(rp * 3.1 + 41.3, uNsTime * 0.9 + 0.7);
    ripN = rip * rainHere * rippleFade * (0.035 + 0.16 * puddle);
  }
  vec2 nxy = nt.xy * grainK + ripN;
  vec2 rightW = vRoad2.xy;
  vec2 fwdW = vec2(rightW.y, -rightW.x);
  vec3 nW = normalize(vec3(rightW.x * nxy.x + fwdW.x * nxy.y, 1.0, rightW.y * nxy.x + fwdW.y * nxy.y));
  // Smoothed normal (three mips up) for the reflection wobble: per-pixel grain would shred the
  // mirror image into noise.
  vec2 nLow = (texture2D(uAsphaltN, tuv, 3.0).xy * 2.0 - 1.0) * grainK * (1.0 - 0.75 * farFade) + ripN * 0.35;
  nsSoftN = vec2(rightW.x * nLow.x + fwdW.x * nLow.y, rightW.y * nLow.x + fwdW.y * nLow.y);

  // Specular anti-aliasing (Tokuyoshi-Kaplanyan): sub-pixel normal variation widens the lobe
  // instead of sparkling.
  vec3 ndx = dFdx(nW);
  vec3 ndy = dFdy(nW);
  float nVar = min(0.5 * (dot(ndx, ndx) + dot(ndy, ndy)), 0.18);
  rough = sqrt(clamp(rough * rough + nVar, 0.0, 1.0));

  nsSurf.albedo = alb;
  nsSurf.normalW = nW;
  nsSurf.rough = clamp(rough, 0.03, 1.0);
  nsSurf.puddle = puddle;
  nsSurf.paint = paintAny;
  nsSurf.wet = film;
}
diffuseColor.rgb = nsSurf.albedo;
`,f=`
#include <lights_fragment_begin>
float nsAO = nsCarAO(vNsWorldPos);
{
  float d = vRoad.x;
  float sL = vRoad.y;
  vec2 rightW = vRoad2.xy;
  vec2 fwdW = vec2(rightW.y, -rightW.x);
  vec3 lamb = BRDF_Lambert(material.diffuseColor);
  IncidentLight nsLight;
  nsLight.visible = true;

  // Street lamps. Highlights on a grazing wet surface come from lamps far AHEAD of the shaded
  // point (the light pillar), so the slot window is biased forwards.
  float kf = floor(sL / ${R(22)} + 0.5);
  for (int j = -1; j <= NS_LAMP_AHEAD; j++) {
    float kr = kf + float(j);
    // vRoad.z is a per-chunk constant, but an interpolated one: round it, or the parity test
    // below flips from pixel to pixel and stipples the highlight.
    float kAbs = mod(floor(vRoad.z + kr + 0.5), ${R(rn)});
    float on = texelFetch(uLampTex, ivec2(int(kAbs + 0.5), 0), 0).r;
    if (on < 0.5) continue;
    float ds = kr * ${R(22)} - sL;
    bool even = mod(kAbs, 2.0) < 0.5;
    // The slot window slides with the shaded point: fade lamps in and out at its ends so no
    // highlight pops along a line across the road.
    float winBack = smoothstep(${R(-33)}, ${R(-11)}, ds);
    for (int side = 0; side < 2; side++) {
      if (side == 1 && j > 2) break;
      float aheadEnd = side == 0 ? float(NS_LAMP_AHEAD) : 2.0;
      float win = winBack * (1.0 - smoothstep((aheadEnd - 0.5) * ${R(22)}, (aheadEnd + 0.5) * ${R(22)}, ds));
      float ld = even ? (side == 0 ? ${R(Wt)} : ${R(qt)}) : (side == 0 ? ${R(Gt)} : ${R(Jt)});
      vec3 Lv = vec3(rightW.x * (ld - d) + fwdW.x * ds, ${R(Ut)}, rightW.y * (ld - d) + fwdW.y * ds);
      float r2 = dot(Lv, Lv);
      float atten = 1.0 / (r2 + ${R(4)});
      float sh = side == 0 ? nsCarShadow(vNsWorldPos, Lv) : 1.0;
      vec3 Ldir = Lv * inversesqrt(r2);
      nsLight.color = ${c} * (atten * sh * win);
      nsLight.direction = normalize(mat3(viewMatrix) * Ldir);
      // Lambert diffuse + analytic GGX highlight (at grazing angles it stretches into the
      // wet-road light pillar). Roughness is clamped so mirror-flat puddles do not sparkle with
      // fireflies; there the planar reflection shows the luminaire itself.
      float nsNL = max(dot(nsSurf.normalW, Ldir), 0.0);
      reflectedLight.directDiffuse += nsLight.color * nsNL * lamb;
      float nsR = material.roughness;
      material.roughness = max(nsR, 0.2);
      vec3 nsLd = nsLight.direction;
      reflectedLight.directSpecular += nsLight.color * (1.0 - 0.8 * nsSurf.puddle) * saturate(dot(geometryNormal, nsLd))
        * BRDF_GGX(nsLd, geometryViewDir, geometryNormal, material);
      material.roughness = nsR;
    }
  }

  // Tunnel luminaire strips (line lights).
  float tunnel = vRoad2.z;
  if (tunnel > 0.001) {
    float oppT = step(d, ${R(-9)});
    for (int i = 0; i < 2; i++) {
      float ld0 = i == 0 ? ${R(Qt[0])} : ${R(Qt[1])};
      float ld = mix(ld0, ${R(-18)} - ld0, oppT);
      vec2 lp = vec2(ld - d, ${R($t)});
      float rp = length(lp);
      vec3 Ldir = normalize(vec3(rightW.x * lp.x, lp.y, rightW.y * lp.x));
      float e = tunnel * max(dot(nsSurf.normalW, Ldir), 0.0) / (rp + 0.6);
      reflectedLight.directDiffuse += ${l} * e * lamb * mix(1.0, nsAO, 0.85);
    }
  }

  // Vehicle light pools.
  reflectedLight.directDiffuse += nsPools(vNsWorldPos) * lamb;

  // Explosion flashes.
  for (int i = 0; i < 2; i++) {
    vec3 lc = uFlashColor[i];
    if (lc.r + lc.g + lc.b > 0.0) {
      vec3 lv = (viewMatrix * vec4(uFlashPos[i], 1.0)).xyz - geometryPosition;
      float r2 = dot(lv, lv);
      nsLight.direction = lv * inversesqrt(max(r2, 1e-4));
      nsLight.color = lc / (r2 + 9.0);
      // A fireball is a large area light, not a point: on the mirror-wet road a point light gives
      // a small blinding highlight next to the car (worst on LOW, where nothing else softens it).
      float nsRF = material.roughness;
      material.roughness = max(nsRF, 0.5);
      RE_Direct(nsLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
      material.roughness = nsRF;
    }
  }

  // Light thrown straight back at the driver from the player's headlights: retro-reflective
  // paint, and a little backscatter from the wet aggregate (a mirror-wet road would otherwise
  // send the whole beam away from the camera and stay black on an unlit stretch).
  {
    vec3 hv = vNsWorldPos - uHeadPos;
    float hr2 = dot(hv, hv);
    float hr = sqrt(hr2);
    float hc = dot(hv / max(hr, 1e-3), uHeadDir);
    float cone = smoothstep(uHeadCone.y - 0.2, uHeadCone.x, hc);
    float range = 1.0 - smoothstep(uHeadCone.z * 0.9, uHeadCone.z * 1.8, hr);
    float back = cone * range * smoothstep(3.0, 16.0, hr) / (hr2 * 0.3 + 60.0);
    vec3 grit = vec3(0.0065) * (1.0 - nsSurf.paint) * (1.0 - 0.7 * nsSurf.puddle) * mix(0.75, 1.25, nsSurf.rough);
    reflectedLight.directDiffuse += uHeadColor * back * (material.diffuseColor * nsSurf.paint * 0.26 + grit);
  }
}
`;e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>\n${u}`).replace(`#include <map_fragment>`,`#include <map_fragment>\n${d}`).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
roughnessFactor = nsSurf.rough;`).replace(`#include <normal_fragment_maps>`,`#include <normal_fragment_maps>
normal = normalize(mat3(viewMatrix) * nsSurf.normalW);`).replace(`#include <lights_fragment_begin>`,f).replace(`#include <lights_fragment_end>`,`
#include <lights_fragment_end>
{
  // Contact occlusion under vehicles dims ambient light.
  reflectedLight.indirectDiffuse *= nsAO;
#ifdef NS_PLANAR
  vec3 Vw = normalize(cameraPosition - vNsWorldPos);
  float NdV = clamp(Vw.y, 0.0, 1.0);
  float F0 = 0.025;
  float fres = F0 + (1.0 - F0) * pow(1.0 - NdV, 5.0);
  // Rough wet asphalt scatters the mirror image: less energy reaches the eye than from a puddle.
  float mirror = mix(1.0, 0.7, smoothstep(0.05, 0.5, nsSurf.rough));
  vec2 sUv = gl_FragCoord.xy / uNsResolution;
  // Map the world-space normal tilt to screen space (x ≈ camera right, y ≈ away from camera).
  vec3 camR = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
  vec2 nTilt = vec2(dot(nsSoftN, camR.xz), dot(nsSoftN, vec2(-camR.z, camR.x)));
  vec2 distort = vec2(nTilt.x, -nTilt.y * 0.6) * (0.3 / (1.0 + nsViewDist * 0.05));
  vec3 refl = nsPlanar(sUv, distort, nsSurf.rough, nsViewDist);
  vec3 planarSpec = refl * (fres * mirror * uReflGain) * mix(1.0, nsAO, 0.6);
  reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, planarSpec, uReflOn);
#else
  reflectedLight.indirectSpecular *= nsAO;
#endif
}
`)}},On=new T,kn=new T;function An(){let e=document.createElement(`canvas`);e.width=e.height=256;let t=e.getContext(`2d`),n=t.createImageData(256,256);for(let e=0;e<256;e++)for(let t=0;t<256;t++){let r=t/255*2-1,i=e/255*2-1,a=.06+Math.max(0,r)*.07,o=-i-a,s=o>0?Math.exp(-o*o*90)*.5:1,c=Math.exp(-((r/.78)**4)),l=Math.exp(-((Math.max(0,i)/.62)**2.2)),u=Math.exp(-(((r-.16)/.3)**2+((i-.06)/.12)**2))+Math.exp(-(((r+.16)/.3)**2+((i-.06)/.12)**2)),d=s*c*l*(.34+.66*Math.min(1,u));d=Math.max(d,.035*Math.max(0,1-Math.hypot(r,i)));let f=Math.max(0,Math.min(255,Math.round(d*255))),p=(e*256+t)*4;n.data[p]=f,n.data[p+1]=f,n.data[p+2]=f,n.data[p+3]=255}t.putImageData(n,0,0);let i=new r(e);return i.colorSpace=Be,i.minFilter=Me,i.magFilter=Me,i.generateMipmaps=!1,i}var jn=class{lighting;light;target=new De;color=new w(.86,.92,1);intensity=5200;on=!0;health=1;constructor(e,t,n){this.lighting=t,this.light=new He(this.color,this.intensity,190,.62,.55,2),this.light.map=An(),e.add(this.light,this.target),this.light.target=this.target,this.applyQuality(n),t.uniforms.uHeadCone.value.set(Math.cos(.2),Math.cos(.6),170)}applyQuality(e){let t=e.shadowMapSize>0;this.light.castShadow=t,t&&(this.light.shadow.mapSize.set(e.shadowMapSize,e.shadowMapSize),this.light.shadow.camera.near=1.2,this.light.shadow.camera.far=150,this.light.shadow.bias=-6e-4,this.light.shadow.normalBias=.03,this.light.shadow.map?.dispose(),this.light.shadow.map=null)}update(e,t){let n=e.heading;On.set(Math.sin(n),0,-Math.cos(n));let r=e.dims.frontAxle+(e.dims.frontOverhang??.95)-.75;kn.copy(e.position).addScaledVector(On,r),kn.y=.66,this.light.position.copy(kn),this.target.position.copy(kn).addScaledVector(On,40),this.target.position.y=-.1;let i=this.on?this.health:0;if(this.health<.99&&this.on){let e=Math.sin(t*37)*Math.sin(t*13.7+1.3);i*=e>.2*this.health?1:.25}this.light.intensity=this.intensity*i;let a=this.lighting.uniforms;a.uHeadPos.value.copy(kn),a.uHeadDir.value.copy(this.target.position).sub(kn).normalize(),a.uHeadColor.value.copy(this.color).multiplyScalar(this.intensity*i)}},Mn={length:4.33,width:2,height:1.2,wheelBase:2.72,trackFront:1.7,trackRear:1.7,wheelRadius:.38,frontAxle:1.36,rearAxle:1.36,cgHeight:.45,mass:1500};function Nn(e=Mn){return{position:new T,quaternion:new ke,velocity:new T,heading:0,yawRate:0,speed:0,speedKmh:0,lateralSpeed:0,s:0,d:0,relHeading:0,throttle:0,brake:0,steerAngle:0,handbrake:!1,rpm:900,rpm01:.1,gear:1,nitro01:1,nitroActive:!1,accelLong:0,accelLat:0,wheelSkid:[0,0,0,0],wheelSpin:[0,0,0,0],suspension:[0,0,0,0],bodyPitch:0,bodyRoll:0,wheelContacts:[new T,new T,new T,new T],damage:0,alive:!0,wrecked:!1,dims:e}}var Pn=class{ctx;controls={throttle:1,brake:0,steer:0,handbrake:!1,nitro:!1};targetLane=2;cruise=62;risk=.5;useNitro=!0;hazard=null;hold=0;stuck=0;reverse=0;reverseSteer=0;backedUp=0;waiting=0;escape=!1;escapeWait=0;turnDir=0;turn=0;steerSmooth=0;lanes=[];here={dist:400,speed:100,warned:!1};constructor(e){this.ctx=e;for(let e=0;e<4;e++)this.lanes.push({dist:400,speed:100,warned:!1})}reset(){this.targetLane=M(nn(this.ctx.player.d),0,3),this.hold=0,this.steerSmooth=0,this.stuck=0,this.reverse=0,this.backedUp=0,this.waiting=0,this.escape=!1,this.escapeWait=0,this.turnDir=0,this.turn=0}scan(e,t,n){let r=this.ctx.player,i=r.s+r.dims.length*.5,a=r.s-r.dims.length*.5;n.dist=400,n.speed=100,n.warned=!1;let o=1/0,s=(e,t)=>{if(e>400)return;let i=Math.max(0,r.speed-t),a=e-i*i/18;a<o&&(o=a,n.dist=e,n.speed=t)},c=(n,r,o,c,l)=>{Math.abs(r-e)>c+t||n+o<a-1.5||s(n-o-i,l)},l=this.ctx.traffic?.vehicles;if(l)for(let e of l){if(e.mode===`wreck`)continue;let t=e.speed*(1-.7*M(e.braking,0,1));c(e.s,e.d,e.halfLength,e.halfWidth,t),e.targetLane!==e.lane&&c(e.s,I[M(e.targetLane,0,3)],e.halfLength,e.halfWidth,t)}let u=this.hazard;u&&(c(u.s,u.d,u.halfS,u.halfD,u.speed),n.warned=Math.abs(u.d-e)<=u.halfD+t&&u.s+u.halfS>=a-1.5);let d=this.ctx.crash?.bodies;if(d)for(let n of d){if(n.owner===`player`||n.mass<600)continue;let o=this.ctx.road.project(n.position.x,n.position.z,r.s);if(o.s<a-30||o.s>i+420)continue;let c=n.quaternion,l=-2*(c.x*c.z+c.w*c.y),u=-(1-2*(c.x*c.x+c.y*c.y)),d=Math.hypot(l,u)||1,f=this.ctx.road.frameAt(o.s),p=(l*f.tx+u*f.tz)/d,m=(l*f.rx+u*f.rz)/d,h=n.halfExtents.z+1,g=Math.max(n.halfExtents.x,n.halfExtents.y)+.5;this.clip(o.s,o.d,p,m,h,g,e-t,e+t)&&(this.clipMax<a-1.5||s(this.clipMin-i,Math.min(Math.hypot(n.linvel.x,n.linvel.z),12)))}return n}polyA=new Float64Array(16);polyB=new Float64Array(16);clipMin=0;clipMax=0;clip(e,t,n,r,i,a,o,s){let c=this.polyA,l=this.polyB;c[0]=e+n*i-r*a,c[1]=t+r*i+n*a,c[2]=e+n*i+r*a,c[3]=t+r*i-n*a,c[4]=e-n*i+r*a,c[5]=t-r*i-n*a,c[6]=e-n*i-r*a,c[7]=t-r*i+n*a;let u=Fn(c,4,l,o,1);if(u=Fn(l,u,c,s,-1),u===0)return!1;let d=1/0,f=-1/0;for(let e=0;e<u;e++){let t=c[e*2];t<d&&(d=t),t>f&&(f=t)}return this.clipMin=d,this.clipMax=f,!0}besideTail(e){let t=this.ctx.player,n=t.s-t.dims.length*.5,r=t.dims.width*.5,i=n-7,a=n+1.5,o=this.ctx.traffic?.vehicles;if(o)for(let n of o){if(n.mode===`wreck`||n.s+n.halfLength<i||n.s-n.halfLength>a)continue;let o=(n.d-t.d)*e-n.halfWidth-r;if(o>-1.2&&o<1.8)return!0}let s=e>0?t.d+r-.3:t.d-r-1.8,c=e>0?t.d+r+1.8:t.d-r+.3,l=this.ctx.crash?.bodies;if(l)for(let e of l){if(e.owner===`player`||e.mass<600)continue;let n=this.ctx.road.project(e.position.x,e.position.z,t.s);if(Math.abs(n.s-t.s)>30)continue;let r=e.quaternion,o=-2*(r.x*r.z+r.w*r.y),l=-(1-2*(r.x*r.x+r.y*r.y)),u=Math.hypot(o,l)||1,d=this.ctx.road.frameAt(n.s);if(this.clip(n.s,n.d,(o*d.tx+l*d.tz)/u,(o*d.rx+l*d.rz)/u,e.halfExtents.z,Math.max(e.halfExtents.x,e.halfExtents.y),s,c)&&this.clipMax>i&&this.clipMin<a)return!0}return!1}rearBlocked(e,t){let n=this.ctx.player,r=n.s-n.dims.length*.5,i=this.ctx.traffic?.vehicles;if(!i)return!1;for(let a of i){if(a.mode===`wreck`)continue;let i=a.targetLane===a.lane?a.d:I[M(a.targetLane,0,3)];if(Math.abs(a.d-e)>a.halfWidth+t&&Math.abs(i-e)>a.halfWidth+t)continue;let o=r-(a.s+a.halfLength);if(o<0)continue;let s=a.speed-n.speed;if(o<(n.speed<3&&a.speed<12?4+Math.max(0,s)*1.3:3+Math.max(0,s)*2.5))return!0}return!1}update(e){let t=this.ctx.player,n=this.controls,r=t.dims.width*.5;this.hold-=e,this.targetLane=M(this.targetLane,0,3);let i=e=>e.dist<=0?0:e.dist/Math.max(1.5,t.speed-e.speed),a=this.targetLane,o=-1/0;for(let e=0;e<4;e++){let t=this.scan(I[e],r+.45,this.lanes[e]),n=Math.min(14,i(t));t.warned&&(n-=20),n-=Math.abs(e-this.targetLane)*.45,n-=Math.abs(e-1.5)*.08,n>o&&(o=n,a=e)}let s=i(this.lanes[this.targetLane]),c=6.2-3.6*this.risk,l=this.lanes[this.targetLane].warned&&!this.lanes[a].warned;if(this.hold<=0&&a!==this.targetLane&&(s<c||o>s+5||l)){let e=this.targetLane+(a>this.targetLane?1:-1),n=this.lanes[e],i=Math.max(0,t.speed-n.speed),o=Math.max(5+i*1.1,i*i/18*(1.1-.5*this.risk)+6);a!==e&&(o=Math.max(o,i*i/18+6+i*(.25+.35*(1-this.risk))));let s=this.lanes[this.targetLane],c=a!==e&&n.dist>8&&n.dist>=s.dist-2&&n.speed>=s.speed-1,l=I[this.targetLane]-t.d,u=Math.abs(l)>1&&(I[e]-I[this.targetLane])*l>0,d=(Math.abs(l)+r+1.6)/4+.35;(!u||t.speed<8||s.dist>Math.max(0,t.speed-s.speed)*d+6)&&(n.dist>o||c)&&!this.rearBlocked(I[e],r+.45)&&(this.targetLane=e,this.hold=c?.25:.5)}let u=a!==this.targetLane&&this.lanes[a].dist>60,d=u?a:this.targetLane,f=Math.abs(I[d]-t.d),p=6+f*2.2,m=400;if(t.speed<2.5){let e=M(nn(t.d),0,3);m=this.scan(t.d,r+.25,this.here).dist;let n=d>e?1:-1;for(let t=e+n;t!==d&&t>=0&&t<4;t+=n)m=Math.min(m,this.lanes[t].dist)}let h=f>1.2&&m<p&&this.lanes[d].dist>25;if(this.waiting=(u||h)&&t.speed<1.5?this.waiting+e:0,!this.escape&&t.speed<2.5&&this.reverse<=0&&(u&&s<c||this.waiting>(h?1.2:2.5))&&(this.escape=!0,this.escapeWait=0),this.escape){if(!(u||h)||t.speed>6)this.escape=!1;else{let n=this.rearBlocked(t.d,r+.45);if(n&&(this.escapeWait+=e),m>=p||this.backedUp>=10||this.escapeWait>5)this.escape=!1,this.targetLane=d,this.hold=4;else if(!n){this.reverse=Math.max(this.reverse,.15),this.backedUp+=e;let n=Math.sign(I[d]-t.d)||1;this.reverseSteer=this.besideTail(-n)&&!this.rearBlocked(I[d],r+.45)?n*.45:-n*.3}}}else t.speed>12&&(this.backedUp=0);let g=this.escape&&this.reverse<=0,_=M(I[this.targetLane],Rt+1.5,zt-1.5)-t.d,v=t.speed*Math.sin(t.relHeading),y=M(_*1.35,-4.4,4.4),b=this.ctx.road.curvatureAt(t.s+t.speed*.25),x=t.speed*t.speed*b/9.5157,S=t.yawRate-t.speed*b,C=M(x+(y-v)*.32-S*.1,-1,1);this.steerSmooth+=(C-this.steerSmooth)*Math.min(1,e*14),n.steer=Math.abs(this.steerSmooth)<.03&&Math.abs(_)<.2?0:this.steerSmooth;let w=this.scan(t.d,r+.25,this.here);if(Math.abs(_)>.4){let e=e=>e.dist-Math.max(0,t.speed-e.speed)**2/18,n=M(nn(t.d),0,3),r=Math.min(n,this.targetLane),i=Math.max(n,this.targetLane);for(let t=r;t<=i;t++){if(t===n&&n!==this.targetLane)continue;let r=this.lanes[t];e(r)<e(w)&&(w=r)}}let T=t.speed-w.speed,E=T>.5?w.dist/T:99,D=T*T/18+6+T*(.25+.35*(1-this.risk)),ee=T>.5&&w.dist<D,O=ee&&t.speed<7&&Math.abs(_)>.5&&this.lanes[this.targetLane].dist>12;n.brake=ee&&!O?1:0;let k=!ee&&T>-1&&w.dist<22;if(n.throttle=O?.35:ee?0:k?.2:t.speed<this.cruise?1:.12,n.nitro=this.useNitro&&!ee&&!k&&t.speed>38&&t.speed<this.cruise-2&&E>6&&Math.abs(_)<.6&&t.nitro01>.45,n.handbrake=!1,g&&(n.throttle=0,n.handbrake=!0),Math.abs(t.relHeading)>(this.turnDir===0?.8:.4)&&Math.abs(t.speed)<7){this.turnDir===0&&(this.turnDir=1,this.turn=0),this.turn+=e,(this.turn>1.6||this.turn>.6&&Math.abs(t.speed)<.3)&&(this.turnDir=-this.turnDir,this.turn=0);let r=-Math.sign(t.relHeading);return n.steer=this.turnDir>0?r:-r,n.throttle=this.turnDir>0?.55:0,n.brake=this.turnDir>0?0:1,n.handbrake=!1,n.nitro=!1,this.steerSmooth=0,this.reverse=0,this.stuck=0,this.escape=!1,this.waiting=0,n}return this.turnDir=0,t.speed<.6&&n.throttle>.1&&w.dist<3?this.stuck+=e:this.stuck=Math.max(0,this.stuck-e*2),this.stuck>1.2&&(this.stuck=0,this.reverse=1.5,this.reverseSteer=-Math.sign(_||1)*.6),this.reverse>0&&(this.reverse-=e,n.throttle=0,n.brake=1,n.steer=this.reverseSteer,n.nitro=!1),n}};function Fn(e,t,n,r,i){let a=0;for(let o=0;o<t;o++){let s=(o+1)%t,c=e[o*2],l=e[o*2+1],u=e[s*2],d=e[s*2+1],f=i*(l-r)>=0,p=i*(d-r)>=0;if(f&&(n[a*2]=c,n[a*2+1]=l,a++),f!==p){let e=(r-l)/(d-l);n[a*2]=c+(u-c)*e,n[a*2+1]=r,a++}}return a}var In=[0,0,0],Ln=[0,0,0],Rn=class{uvScale;step;latStep;pos=[];nor=[];uv=[];col=[];ext=[];idx=[];aux=[];sx=1;ox=0;sz=1;oz=0;cr=1;cg=1;cb=1;shade=null;light=null;lightColor=[1,1,1];hasLight=!1;auxFn=null;hasAux=!1;constructor(e=.25,t=4,n=t){this.uvScale=e,this.step=t,this.latStep=n}get vertexCount(){return this.pos.length/3}transform(e,t,n=1,r=0){return this.sx=e,this.ox=t,this.sz=n,this.oz=r,this}identity(){return this.transform(1,0,1,0)}tint(e,t=e,n=e){return this.cr=e,this.cg=t,this.cb=n,this}v(e,t,n,r,i,a,o,s){let c=this.sx*e+this.ox,l=this.sz*n+this.oz,u=r*this.sx,d=a*this.sz,f=this.pos.length/3;if(this.pos.push(c,t,l),this.nor.push(u,i,d),o===void 0||s===void 0){let e=this.uvScale,n=Math.abs(u),r=Math.abs(i),a=Math.abs(d);r>n&&r>a?(o=c*e,s=-l*e):n>=a?(o=(u>0?-l:l)*e,s=t*e):(o=(d>0?c:-c)*e,s=t*e)}this.uv.push(o,s);let p=this.shade?this.shade(c,t,l):1;if(this.col.push(this.cr*p,this.cg*p,this.cb*p),this.light){let e=this.light(c,t,l,u,i,d),n=this.lightColor;this.ext.push(n[0]*e,n[1]*e,n[2]*e),this.hasLight=!0}else this.ext.push(0,0,0);if(this.auxFn){let e=this.auxFn(c,t,l,u,i,d);this.aux.push(e[0],e[1]),this.hasAux=!0}else this.aux.push(0,0);return f}tri(e,t,n){this.idx.push(e,t,n)}quad(e,t,n,r){let i=this.pos,a=this.nor,o=i[n*3]-i[e*3],s=i[n*3+1]-i[e*3+1],c=i[n*3+2]-i[e*3+2],l=i[r*3]-i[t*3],u=i[r*3+1]-i[t*3+1],d=i[r*3+2]-i[t*3+2],f=s*d-c*u,p=c*l-o*d,m=o*u-s*l;f*a[e*3]+p*a[e*3+1]+m*a[e*3+2]>=0?this.idx.push(e,t,n,e,n,r):this.idx.push(e,n,t,e,r,n)}patch(e,t,n,r,i,a,o,s){let c,l,u;if(i)[c,l,u]=i;else{let i=t[0]-e[0]+(r[0]-n[0]),o=t[1]-e[1]+(r[1]-n[1]),s=t[2]-e[2]+(r[2]-n[2]),d=n[0]-e[0]+(r[0]-t[0]),f=n[1]-e[1]+(r[1]-t[1]),p=n[2]-e[2]+(r[2]-t[2]);c=o*p-s*f,l=s*d-i*p,u=i*f-o*d;let m=Math.hypot(c,l,u)||1;c/=m,l/=m,u/=m,a&&c*a[0]+l*a[1]+u*a[2]<0&&(c=-c,l=-l,u=-u)}let d=o??this.segs(e,t,n,r),f=s??this.segs(e,n,t,r),p=this.pos.length/3;for(let i=0;i<=f;i++){let a=i/f;for(let i=0;i<=d;i++){let o=i/d;Bn(e,t,o,In),Bn(n,r,o,Ln),this.v(In[0]+(Ln[0]-In[0])*a,In[1]+(Ln[1]-In[1])*a,In[2]+(Ln[2]-In[2])*a,c,l,u)}}let m=d+1;for(let e=0;e<f;e++)for(let t=0;t<d;t++){let n=p+e*m+t;this.quad(n,n+1,n+m+1,n+m)}}segs(e,t,n,r){let i=Math.max(Math.abs(t[2]-e[2]),Math.abs(r[2]-n[2])),a=Math.max(zn(e,t),zn(n,r));return Math.max(1,Math.ceil(i/this.step-1e-6),Math.ceil(a/this.latStep-1e-6))}box(e,t,n,r,i,a,o=0){e>t&&([e,t]=[t,e]),n>r&&([n,r]=[r,n]),i>a&&([i,a]=[a,i]),o&1||this.patch([e,n,a],[e,n,i],[e,r,a],[e,r,i],[-1,0,0]),o&2||this.patch([t,n,i],[t,n,a],[t,r,i],[t,r,a],[1,0,0]),o&4||this.patch([e,n,i],[t,n,i],[e,n,a],[t,n,a],[0,-1,0]),o&8||this.patch([e,r,a],[t,r,a],[e,r,i],[t,r,i],[0,1,0]),o&16||this.patch([t,n,i],[e,n,i],[t,r,i],[e,r,i],[0,0,-1]),o&32||this.patch([e,n,a],[t,n,a],[e,r,a],[t,r,a],[0,0,1])}hexa(e,t=0){let n=[0,0,0];for(let t of e)n[0]+=t[0]/8,n[1]+=t[1]/8,n[2]+=t[2]/8;let r=(e,t,r,i)=>{let a=[(e[0]+t[0]+r[0]+i[0])/4-n[0],(e[1]+t[1]+r[1]+i[1])/4-n[1],(e[2]+t[2]+r[2]+i[2])/4-n[2]];this.patch(e,t,r,i,null,a)};t&1||r(e[0],e[3],e[4],e[7]),t&2||r(e[1],e[2],e[5],e[6]),t&4||r(e[0],e[1],e[3],e[2]),t&8||r(e[4],e[5],e[7],e[6]),t&16||r(e[0],e[1],e[4],e[5]),t&32||r(e[3],e[2],e[7],e[6])}beam(e,t,n,r,i=0){let a=-(t[2]-e[2]),o=t[0]-e[0],s=Math.hypot(a,o);s<1e-6?(a=1,o=0):(a/=s,o/=s);let c=n/2,l=(e,t,n)=>[e[0]+a*c*t,e[1]+n,e[2]+o*c*t];this.hexa([l(e,-1,0),l(t,-1,0),l(t,1,0),l(e,1,0),l(e,-1,r),l(t,-1,r),l(t,1,r),l(e,1,r)],i)}extrude(e,t,n){for(let r=0;r+3<e.length;r+=2){let i=e[r],a=e[r+1],o=e[r+2],s=e[r+3],c=o-i,l=s-a,u=Math.hypot(c,l);u<1e-6||this.patch([i,a,t],[o,s,t],[i,a,n],[o,s,n],[-l/u,c/u,0])}}tube(e,t,n,r=!1,i=!1){let a=e.length,o=this.pos.length/3,s=0,c=0,l=0,u=0;for(let r=0;r<a;r++){let i=e[r],o=e[Math.max(0,r-1)],d=e[Math.min(a-1,r+1)],f=d[0]-o[0],p=d[1]-o[1],m=d[2]-o[2],h=Math.hypot(f,p,m)||1;f/=h,p/=h,m/=h,r===0&&(Math.abs(p)<.9?[c,l,u]=[0,1,0]:[c,l,u]=[1,0,0]);let g=l*m-u*p,_=u*f-c*m,v=c*p-l*f,y=Math.hypot(g,_,v)||1;g/=y,_/=y,v/=y;let b=p*v-m*_,x=m*g-f*v,S=f*_-p*g;r>0&&(s+=zn(i,e[r-1]));let C=typeof t==`number`?t:t[r];for(let e=0;e<=n;e++){let t=e/n*Math.PI*2,r=Math.cos(t),a=Math.sin(t),o=g*r+b*a,c=_*r+x*a,l=v*r+S*a;this.v(i[0]+o*C,i[1]+c*C,i[2]+l*C,o,c,l,e/n*C*Math.PI*2*this.uvScale,s*this.uvScale)}}let d=n+1;for(let e=0;e<a-1;e++)for(let t=0;t<n;t++){let n=o+e*d+t;this.quad(n,n+1,n+d+1,n+d)}r&&this.cap(e[0],e[1],typeof t==`number`?t:t[0],n),i&&this.cap(e[a-1],e[a-2],typeof t==`number`?t:t[a-1],n)}cap(e,t,n,r){let i=e[0]-t[0],a=e[1]-t[1],o=e[2]-t[2],s=Math.hypot(i,a,o)||1;i/=s,a/=s,o/=s;let c,l,u;Math.abs(a)<.9?[c,l,u]=[o,0,-i]:[c,l,u]=[0,-o,a];let d=Math.hypot(c,l,u)||1;c/=d,l/=d,u/=d;let f=a*u-o*l,p=o*c-i*u,m=i*l-a*c,h=this.v(e[0],e[1],e[2],i,a,o),g=this.pos.length/3;for(let t=0;t<r;t++){let s=t/r*Math.PI*2,d=Math.cos(s)*n,h=Math.sin(s)*n;this.v(e[0]+c*d+f*h,e[1]+l*d+p*h,e[2]+u*d+m*h,i,a,o)}for(let e=0;e<r;e++){let t=g+e,n=g+(e+1)%r;this.quad(h,t,n,n)}}cylY(e,t,n,r,i,a,o=!0){this.tube([[e,n,t],[e,r,t]],i,a,!1,o)}uvQuad(e,t,n,r,i,a,o,s,c){let l=this.v(e[0],e[1],e[2],i[0],i[1],i[2],a,o),u=this.v(t[0],t[1],t[2],i[0],i[1],i[2],s,o),d=this.v(n[0],n[1],n[2],i[0],i[1],i[2],s,c),f=this.v(r[0],r[1],r[2],i[0],i[1],i[2],a,c);this.quad(l,u,d,f)}build(){let e=new S;e.setAttribute(`position`,new j(new Float32Array(this.pos),3)),e.setAttribute(`normal`,new j(new Float32Array(this.nor),3)),e.setAttribute(`uv`,new j(new Float32Array(this.uv),2)),e.setAttribute(`color`,new j(new Float32Array(this.col),3)),this.hasAux&&e.setAttribute(`stAux`,new j(new Float32Array(this.aux),2));let t=this.pos.length/3;return e.setIndex(new j(t>65535?new Uint32Array(this.idx):new Uint16Array(this.idx),1)),e}};function zn(e,t){return Math.hypot(e[0]-t[0],e[1]-t[1],e[2]-t[2])}function Bn(e,t,n,r){return r[0]=e[0]+(t[0]-e[0])*n,r[1]=e[1]+(t[1]-e[1])*n,r[2]=e[2]+(t[2]-e[2])*n,r}var Vn={bentMs:0,verts:0};function Hn(e,t,n,r,i){if(!t.idx.length)return null;let a=performance.now(),o=e.addBent(t.build(),n,r);if(Vn.bentMs+=performance.now()-a,Vn.verts+=t.vertexCount,t.hasLight){let e=o.geometry.getAttribute(`bakedLight`),n=e.array,r=t.ext;for(let e=0;e<n.length;e++)n[e]+=r[e];e.needsUpdate=!0}return i&&(i.calls++,i.tris+=t.idx.length/3),o}var Un=null;function Wn(){if(!Un){let e=new Rn(1,10);e.tint(.46,.47,.5),e.box(-.5,.5,0,1,-.5,.5,4),Un=e.build(),Un.computeBoundingSphere()}return Un}function Gn(e,t,n,r){n.length&&(e.addInstances(Wn(),t,n,{sharedGeometry:!0,noProbe:!0,name:`posts`}),r&&(r.calls++,r.tris+=n.length*10))}var Kn=(e,t)=>-(t-e),qn=new w(1,.07,.03),Jn=.13,Yn={tunnelName:[0,0,0,0],exit:[0,0,0,0],sos:[0,0,0,0],hazard:[0,0,0,0],height:[0,0,0,0],chevron:[0,0,0,0],plate:[0,0,0,0],lcsArrow:[0,0,0,0],lcsCross:[0,0,0,0],speed:[0,0,0,0],dist200:[0,0,0,0],dist400:[0,0,0,0],dist600:[0,0,0,0],dist800:[0,0,0,0]},Xn=5.5,Zn=1.5,Qn=Zn*.5,$n=1024,er=1024;function tr(e,t,n,r,i){Yn[e]=[t/$n,1-(n+i)/er,(t+r)/$n,1-n/er]}var nr=null;function rr(){let e=document.createElement(`canvas`);e.width=$n,e.height=er;let t=e.getContext(`2d`);t.fillStyle=`#000`,t.fillRect(0,0,$n,er);let n=e=>`bold ${e}px "Arial Narrow", Arial, Helvetica, sans-serif`;tr(`tunnelName`,0,0,1024,128),t.fillStyle=`#0b1219`,t.fillRect(0,0,1024,128),t.fillStyle=`#1b2834`,t.fillRect(0,0,1024,6),t.fillRect(0,122,1024,6),t.fillStyle=`#f2f4f0`,t.font=n(78),t.textBaseline=`middle`,t.letterSpacing=`10px`,t.fillText(`MERIDIAN TUNNEL`,40,66),t.fillStyle=`#ffb347`,t.font=n(70),t.letterSpacing=`4px`,t.fillText(`4.8 m`,820,66),t.beginPath(),t.moveTo(790,18),t.lineTo(774,44),t.lineTo(806,44),t.closePath(),t.moveTo(790,112),t.lineTo(774,86),t.lineTo(806,86),t.closePath(),t.fill(),t.fillRect(786,40,8,50),tr(`exit`,0,128,256,128),t.fillStyle=`#0a9a46`,t.fillRect(0,128,256,128),t.strokeStyle=`#f4fff6`,t.fillStyle=`#f4fff6`,t.lineWidth=6,t.strokeRect(150,146,76,94),t.lineCap=`round`,t.lineWidth=11,t.beginPath(),t.arc(108,156,10,0,Math.PI*2),t.fill(),t.beginPath(),t.moveTo(100,172),t.lineTo(88,204),t.moveTo(98,180),t.lineTo(122,192),t.moveTo(96,178),t.lineTo(74,186),t.moveTo(88,204),t.lineTo(112,216),t.lineTo(116,238),t.moveTo(88,204),t.lineTo(76,224),t.lineTo(56,230),t.stroke(),t.lineWidth=9,t.beginPath(),t.moveTo(18,192),t.lineTo(48,192),t.moveTo(18,192),t.lineTo(30,180),t.moveTo(18,192),t.lineTo(30,204),t.stroke(),tr(`sos`,256,128,256,128),t.fillStyle=`#1556b8`,t.fillRect(256,128,256,128),t.fillStyle=`#ffffff`,t.font=n(84),t.letterSpacing=`6px`,t.textAlign=`center`,t.fillText(`SOS`,384,196),t.textAlign=`left`,tr(`hazard`,0,256,1024,64),t.save(),t.beginPath(),t.rect(0,256,1024,64),t.clip(),t.fillStyle=`#111111`,t.fillRect(0,256,1024,64),t.fillStyle=`#f2b705`;for(let e=-64;e<1088;e+=64)t.beginPath(),t.moveTo(e,320),t.lineTo(e+32,320),t.lineTo(e+96,256),t.lineTo(e+64,256),t.closePath(),t.fill();t.restore(),tr(`height`,0,320,256,256),t.fillStyle=`#000`,t.fillRect(0,320,256,256),t.fillStyle=`#d41a1a`,t.beginPath(),t.arc(128,448,124,0,Math.PI*2),t.fill(),t.fillStyle=`#f3f3ee`,t.beginPath(),t.arc(128,448,96,0,Math.PI*2),t.fill(),t.fillStyle=`#111`,t.font=n(64),t.textAlign=`center`,t.letterSpacing=`0px`,t.fillText(`6.0m`,128,452),t.beginPath(),t.moveTo(128,392),t.lineTo(110,414),t.lineTo(146,414),t.closePath(),t.moveTo(128,506),t.lineTo(110,484),t.lineTo(146,484),t.closePath(),t.fill(),t.textAlign=`left`,tr(`chevron`,256,320,256,256),t.fillStyle=`#f2b705`,t.fillRect(256,320,256,256),t.fillStyle=`#111`;for(let e=0;e<3;e++){let n=330+e*82;t.beginPath(),t.moveTo(276,n+70),t.lineTo(384,n+14),t.lineTo(492,n+70),t.lineTo(492,n+40),t.lineTo(384,n-16),t.lineTo(276,n+40),t.closePath(),t.fill()}tr(`plate`,512,320,512,128),t.fillStyle=`#0f3d2a`,t.fillRect(512,320,512,128),t.strokeStyle=`#e8f0ea`,t.lineWidth=6,t.strokeRect(522,330,492,108),t.fillStyle=`#e8f0ea`,t.font=n(60),t.letterSpacing=`6px`,t.fillText(`RIVER  VALE  BRIDGE`,548,386);let i=(e,n,r,i)=>{t.fillStyle=i;for(let[i,a]of r)t.beginPath(),t.arc(e+i*11,n+a*11,4.6,0,Math.PI*2),t.fill()};tr(`lcsArrow`,0,576,128,128),tr(`lcsCross`,128,576,128,128),t.fillStyle=`#020202`,t.fillRect(0,576,256,128);let a=[];for(let e=-4;e<=1;e++)a.push([0,e],[-.5,e],[.5,e]);for(let e=1;e<=4;e++)a.push([-e,4-e-1.5],[e,4-e-1.5]);a.push([0,2.5],[0,3.5]),i(64,636,a,`#3dff6e`);let o=[];for(let e=-4;e<=4;e++)o.push([e,e],[e,-e]);i(192,640,o,`#ff2a1a`),tr(`speed`,256,576,128,128),t.fillStyle=`#000`,t.fillRect(256,576,128,128),t.fillStyle=`#d8141a`,t.beginPath(),t.arc(320,640,62,0,Math.PI*2),t.fill(),t.fillStyle=`#f6f6f2`,t.beginPath(),t.arc(320,640,48,0,Math.PI*2),t.fill(),t.fillStyle=`#101010`,t.font=n(56),t.textAlign=`center`,t.letterSpacing=`0px`,t.fillText(`80`,320,644);let s=(e,r,i,a)=>{tr(e,r,i,512,96),t.fillStyle=`#0b6b3a`,t.fillRect(r,i,512,96),t.strokeStyle=`#eef6f0`,t.lineWidth=5,t.strokeRect(r+6,i+6,500,84),t.fillStyle=`#eef6f0`,t.font=n(50),t.textAlign=`left`,t.letterSpacing=`3px`,t.fillText(`TUNNEL EXIT`,r+26,i+50),t.textAlign=`right`,t.fillText(`${a} m`,r+486,i+50),t.textAlign=`left`};s(`dist200`,0,704,200),s(`dist400`,512,704,400),s(`dist600`,0,800,600),s(`dist800`,512,800,800);let c=new r(e);return c.colorSpace=Be,c.anisotropy=8,c.needsUpdate=!0,c}function ir(){return nr||=rr(),nr}var ar=null;function or(){let e=document.createElement(`canvas`);e.width=e.height=512;let t=document.createElement(`canvas`);t.width=t.height=512;let n=e.getContext(`2d`),i=t.getContext(`2d`);n.fillStyle=`#55544e`,n.fillRect(0,0,512,512),i.fillStyle=`#f0f0f0`,i.fillRect(0,0,512,512);let a=7,o=()=>(a=a*16807%2147483647)/2147483647;for(let e=0;e<4;e++)for(let t=0;t<2;t++){let r=172+Math.floor(o()*18);n.fillStyle=`rgb(${r},${r-3},${r-12})`,n.fillRect(t*256+2,e*128+2,252,124);let a=n.createLinearGradient(0,e*128,0,(e+1)*128);a.addColorStop(0,`rgba(255,255,255,0.05)`),a.addColorStop(1,`rgba(0,0,0,0.06)`),n.fillStyle=a,n.fillRect(t*256+2,e*128+2,252,124);let s=50+Math.floor(o()*30);i.fillStyle=`rgb(${s},${s},${s})`,i.fillRect(t*256+2,e*128+2,252,124)}let s=new r(e);s.colorSpace=Be;let c=new r(t);for(let e of[s,c])e.wrapS=e.wrapT=Ce,e.anisotropy=8,e.needsUpdate=!0;return{map:s,rough:c}}var sr=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
  vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
  vColor *= color;
#elif defined( USE_COLOR )
  vColor.rgb *= color;
#endif`;function cr(e){e.vertexShader=e.vertexShader.replace(`#include <color_vertex>`,sr)}function lr(e,t,n,r,i=!1){e.onBeforeCompile=e=>{cr(e),e.uniforms.uStGrime={value:t},i&&(e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
attribute vec2 stAux;
varying vec2 vStAux;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vStAux = stAux;`));let r=i?`
{
  float stR = vStAux.y;
  // Fade out where one pixel spans a good part of the pitch (grazing far walls): no moiré.
  float stFw = fwidth(vStAux.x) / ${Xn.toFixed(3)};
  if (stR > 0.0 && stFw < 0.45) {
    const float P = ${Xn.toFixed(3)};
    float d0 = (fract((vStAux.x - ${Qn.toFixed(3)}) / P + 0.5) - 0.5) * P;
    float r2 = stR * stR;
    float sum = 0.0;
    for (int k = -2; k <= 2; k++) {
      float dk = d0 + float(k) * P;
      float q = r2 + dk * dk;
      sum += 1.0 / (q * sqrt(q));
    }
    float f = clamp(0.5 * P * r2 * sum, 0.3, 2.6);
    diffuseColor.rgb *= mix(f, 1.0, smoothstep(0.12, 0.45, stFw));
  }
}`:``;e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>\nuniform sampler2D uStGrime;${i?`
varying vec2 vStAux;`:``}`).replace(`#include <map_fragment>`,`#include <map_fragment>
#ifdef USE_MAP
{
  float stB = texture2D(uStGrime, vMapUv * 0.29 + vec2(0.17, 0.43)).r;
  float stS = texture2D(uStGrime, vec2(vMapUv.x * 0.61 + 0.31, vMapUv.y * 0.19)).r;
  float stG = clamp(stB * 0.65 + stS * 0.75, 0.0, 1.0) * ${n.toFixed(3)};
  diffuseColor.rgb *= 1.0 - 0.5 * stG;
}
#endif${r}`)},e.customProgramCacheKey=()=>`stGrime:${r}${i?`:rhythm`:``}`}function ur(e){let t=()=>e.texture(`grunge_mask.webp`),n=(n,r,i,a,o,s,c=!1)=>e.cached(`structures:${n}`,()=>{let l=new fe({name:`st-${n}`,color:new w(a),map:e.texture(`${r}_albedo.webp`,{srgb:!0}),normalMap:e.texture(`${r}_normal.webp`),roughnessMap:e.texture(`${r}_rough.webp`),roughness:o,metalness:0,vertexColors:!0});return l.normalScale.set(.9,.9),lr(l,t(),s,n,c),e.patchStatic(l,{wetness:i})});return{panel:n(`panel`,`concrete_panel`,1,14210768,1,.9),plain:n(`plain`,`concrete`,1,13618632,1,.8),tunnel:n(`tunnel`,`concrete`,.12,12104876,1,1,!0),tiles:e.cached(`structures:tiles`,()=>{ar||=or();let n=new fe({name:`st-tiles`,color:16777215,map:ar.map,roughnessMap:ar.rough,roughness:1,metalness:0,vertexColors:!0,envMapIntensity:.4});return lr(n,t(),.55,`tiles`,!0),e.patchStatic(n,{wetness:.08})}),steel:e.cached(`structures:steel`,()=>{let t=new fe({name:`st-steel`,color:16777215,map:e.texture(`metal_galv_albedo.webp`,{srgb:!0}),normalMap:e.texture(`metal_galv_normal.webp`),roughnessMap:e.texture(`metal_galv_rough.webp`),roughness:.9,metalness:.25,vertexColors:!0,envMapIntensity:.45});return t.onBeforeCompile=cr,t.customProgramCacheKey=()=>`stSteel`,e.patchStatic(t,{wetness:.8})}),cable:e.cached(`structures:cable`,()=>{let t=new fe({name:`st-cable`,color:16777215,roughness:.55,metalness:0,vertexColors:!0,envMapIntensity:.3});return t.onBeforeCompile=e=>{cr(e),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
varying float vStCov;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
{
  vec4 stW = modelMatrix * vec4(transformed, 1.0);
  float stDist = length(stW.xyz - cameraPosition);
  // ≈ 0.8 px radius at 1080p × 0.7 render scale and a ~60° vertical field of view.
  float stMin = stDist * ${.0013.toFixed(5)};
  float stR = ${Jn.toFixed(3)};
  float stE = max(stR, stMin);
  transformed += objectNormal * (stE - stR);
  vStCov = stR / stE;
}`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
varying float vStCov;`).replace(`#include <color_fragment>`,`#include <color_fragment>
  diffuseColor.rgb *= vStCov;`)},t.customProgramCacheKey=()=>`stCable2`,e.patchStatic(t,{wetness:.7})}),glow:e.cached(`structures:glow`,()=>{let t=e.emissive(16777215,1);return t.vertexColors=!0,t.needsUpdate=!0,t}),signs:e.cached(`structures:signs`,()=>{let t=e.emissive(16777215,1,{map:ir()});return t.vertexColors=!0,t.needsUpdate=!0,t}),retro:e.cached(`structures:retro`,()=>e.standard({name:`st-retro`,map:ir(),roughness:.5,retroReflect:.45,wetness:.6})),glass:e.cached(`structures:glass`,()=>{let t=e.standard({name:`st-glass`,color:11848646,roughness:.08,metalness:0,transparent:!0,opacity:.38,side:`double`,wetness:.4});return t.depthWrite=!1,t}),beacon:e.cached(`structures:beacon`,()=>e.emissive(qn,12,{fogScale:.45})),tunnelLens:e.cached(`structures:tunnelLens`,()=>e.emissive(new w(1,.9,.74),14))}}var dr=46,fr=-52,pr=-10.5,mr=12.5,hr=tn+.32,gr=[[-4.5,6.5],[-6.5,4.5]],_r=en-.12,vr=8.85,yr=9.25,br=6.9,xr=14.5,Sr=[1,.62,.3],Cr=[1,.84,.62],wr=9,Tr=4.2,Er=new Map;function Dr(e,t){let n=Er.get(Math.round(e));if(!n)return!1;n.intact&&(n.intact.visible=!1);let r=t>0?0:1;return n.broken.forEach((e,t)=>{e&&(e.visible=t===r)}),!0}function Or(e,t,n){let r=t-.42+.12,i=e=>n!==null&&e>n[0]-.3&&e<n[1]+.3,a=n?[[pr,n[0]],[n[1],mr]]:[[pr,mr]];for(let[n,i]of a)e.tint(.62,.64,.66),e.box(n,i,hr+.22,hr+.36,r,r+.06),e.tint(.48,.5,.53),e.box(n,i,hr+.36,hr+.5,r+.03,r+.09),e.tint(.62,.64,.66),e.box(n,i,hr+.5,hr+.64,r,r+.06),e.tint(.55,.57,.6),e.box(n,i,hr+.94,hr+1.01,t-.25,t-.18),e.box(n,i,9.15,yr,t-.3,t-.14);e.tint(.42,.44,.47);for(let n=-10.25;n<mr;n+=2)i(n)||(e.box(n-.06,n+.06,hr,9.15,t-.3,t-.14,4),e.box(n-.05,n+.05,hr+.24,hr+.62,r+.06,t-.3,3));if(!n)return;for(let[i,a]of[[n[0],1],[n[1],-1]]){e.tint(.6,.62,.64),e.beam([i,hr+.22,r+.03],[i+a*1.6,hr-.55,t+.95],.07,.42),e.beam([i,9.15,t-.22],[i+a*1.3,8.5,t+.7],.1,.1),e.beam([i,hr+.94,t-.22],[i+a*.9,hr+.5,t+.5],.07,.07),e.tint(.4,.42,.45);let n=i-a*.15;e.beam([n,hr,t-.22],[n+a*.35,8.9,t+.55],.16,.12)}let o=(n[0]+n[1])/2-1.5;e.tint(.58,.6,.62),e.beam([o,tn-1.9,t+.3],[o+2.8,hr-.05,t+.08],.08,.36)}var kr=null;function Ar(){if(!kr){let e=new Rn;for(let t of[-.68,.68])e.tint(14,13,11),e.box(t-.14,t+.14,.6,.72,-2.3,-2.22),e.tint(6,.3,.15),e.box(t-.16,t+.16,.82,.9,2.22,2.3);kr=e.build(),kr.computeBoundingSphere()}return kr}var jr=3,Mr=[14.5,12.5,16],Nr=[0,.37,.71],Pr=new O,Fr=new T,Ir=new T(1,1,1),Lr=new T(0,0,0),Rr={s:0,x:0,z:0,h:0,k:0,tx:0,tz:-1,rx:1,rz:0};function zr(e,t){let n=e.spec.overpassS;if(n===null)return;let r=ur(e.materials),i=Kn(e.spec.s0,n),a=13/2,o=i+a,s=i-a,c=new Rn(.25,4),l=new Rn(.25,4),u=new Rn(.5,4),d=new Rn,f=new Rn,p=[],m=[];for(let e=Ht+2.5;e<zt;e+=4.6)if(!(Math.abs(e- -9)<1.2))for(let t of[-3,3])m.push([e,en-.01,i+t]);let h=(e,t,n,r,i,a)=>{let o=0;for(let s of m){let c=s[0]-e,l=s[1]-t,u=s[2]-n,d=c*c+l*l+u*u;if(d>160)continue;let f=Math.sqrt(d)+1e-4,p=Math.max(0,(r*c+i*l+a*u)/f),m=Math.max(0,-l/f);o+=Tr*p*(.25+.75*m)/(d+.5),i<-.5&&(o+=.9*Math.exp(-d/2.5))}return o};c.light=h,c.lightColor=Cr,u.light=h,u.lightColor=Cr,c.shade=(e,t)=>t<6.95?.55:.9,c.box(-38,20,br,tn,s+.8,o-.8);for(let[e,t]of[[o-.8,o],[s,s+.8]]){c.box(-38,20,en,tn,e,t);let n=e===o-.8?[o,o+.22]:[s-.22,s];c.box(-38.2,20.2,tn-.2,tn+.15,n[0],n[1])}for(let e of[-3,0,3])c.box(-38,20,en+.12,br,i+e-.35,i+e+.35,8);c.shade=(e,t)=>.62+.3*Math.min(1,t/2.2);let g=(e,t)=>{for(let n of[-3.4,3.4])c.cylY(e,i+n,0,en-.3,t,14,!1);c.box(e-t-.15,e+t+.15,_r-.55,_r,o-.15,s+.15,0);for(let t of[o-.4,i-3,i,i+3,s+.4]){let n=Math.abs(t-i)>4?en:en+.12;u.tint(.14,.14,.15),u.box(e-.32,e+.32,_r,_r+.05,t-.32,t+.32,4),u.tint(.07,.07,.075),u.box(e-.26,e+.26,_r+.05,n,t-.26,t+.26,12)}};g(-9,.45),g(xr,.6),g(L(xr),.6),c.shade=(e,t)=>.55+.35*Math.min(1,t/1.1);let _=1.15;c.box(-9.45,-8.55,0,_,i-12,i+12,4);for(let e of[1,-1]){let t=i+e*12,n=i+e*16;c.hexa([[-9.45,0,t],[-8.55,0,t],[-8.7,0,n],[-9.3,0,n],[-9.45,_,t],[-8.55,_,t],[-8.7,1.05,n],[-9.3,1.05,n]],20);let r=n+e*.04,[a,o,s,l]=Yn.chevron,u=e>0?-9.29:-8.71,d=e>0?-8.71:-9.29;f.uvQuad([u,.2,r],[d,.2,r],[d,.98,r],[u,.98,r],[0,0,e],a,o,s,l)}l.shade=(e,t)=>.6+.35*Math.min(1,t/3);for(let e of[1,-1]){let t=e>0?20:fr,n=e>0?dr:-38;l.box(t,n,0,tn,s,o,4);let r=e>0?20:-38;l.box(r-.6*e,r,6.1000000000000005,6.4,s+.3,o-.3,0);let i=e>0?20:-38.7,a=i+.7;for(let e of[1,-1]){let t=e>0?o:s,n=t+e*16;l.hexa([[i,0,Math.min(t,n)],[a,0,Math.min(t,n)],[a,0,Math.max(t,n)],[i,0,Math.max(t,n)],[i,e>0?tn:1,Math.min(t,n)],[a,e>0?tn:1,Math.min(t,n)],[a,e>0?1:tn,Math.max(t,n)],[i,e>0?1:tn,Math.max(t,n)]],4)}}l.shade=(e,t)=>t>8.65?.95:.8,u.tint(.55,.57,.6);for(let t of[1,-1]){let n=t>0?o:s,r=n-t*.42,i=(n+r)/2,a=t>0?[[fr,pr],[mr,dr]]:[[fr,dr]];for(let[o,s]of a){l.box(o,s,tn,8.7,Math.min(n,r),Math.max(n,r),4),l.box(o,s,8.7,vr,Math.min(n+t*.06,r-t*.05),Math.max(n+t*.06,r-t*.05),4);for(let t=o+.5;t<s;t+=2)p.push({s:e.spec.s0-i,d:t,y:vr,scale:[.08,.34999999999999964,.08]});u.box(o,s,9.15,yr,i-.06,i+.06),u.box(o,s,9.02,9.08,i-.035,i+.035)}t>0&&l.box(pr,mr,tn,hr,Math.min(n,r),Math.max(n,r),7)}u.tint(.22,.23,.24);for(let e=-33;e<20;e+=11.5)u.box(e-.08,e+.08,en+.25,en+.4,o,o+.35),u.box(e-.08,e+.08,en+.25,en+.4,s-.35,s);for(let e of[xr,L(xr),-9]){let t=e+(e>-9?-.68:e<-9?.68:.55);u.cylY(t,i+3.7,.15,6.550000000000001,.09,8,!1);for(let e of[1.6,3.6,5.4])u.box(t-.12,t+.12,e,e+.08,i+3.58,i+3.82)}u.tube([[L(xr)+.68,6.550000000000001,i+3.7],[-9,6.550000000000001,i+3.7],[13.82,6.550000000000001,i+3.7]],.11,8);for(let e=L(xr)+2;e<xr;e+=4)u.box(e-.04,e+.04,6.430000000000001,br,i+3.66,i+3.74);for(let e of m)u.tint(.2,.2,.21),u.box(e[0]-.36,e[0]+.36,e[1]+.03,en+.12,e[2]-.24,e[2]+.24,8),d.tint(Cr[0]*wr,Cr[1]*wr,Cr[2]*wr),d.box(e[0]-.3,e[0]+.3,e[1],e[1]+.03,e[2]-.14,e[2]+.14,8);c.light=null,u.light=null;for(let[e,t]of[[-24,1],[8,1],[-8,-1],[26,-1]]){let n=(t>0?o:s)-t*.21;u.tint(.32,.33,.35),u.cylY(e,n,vr,16.4,.1,8,!0);let r=n-t*1.9;u.box(e-.05,e+.05,16.2,16.32,Math.min(n,r),Math.max(n,r)),u.tint(.18,.19,.2),u.box(e-.26,e+.26,16.05,16.3,Math.min(r,r-t*.75),Math.max(r,r-t*.75));let i=Sr;d.tint(i[0]*40,i[1]*40,i[2]*40),d.box(e-.22,e+.22,16,16.06,Math.min(r+t*0,r-t*.7),Math.max(r,r-t*.7),8)}let v=(e,t,n,r)=>{let[i,a,o,s]=Yn.hazard,c=7.2;for(let l=e;l<t-.01;l+=c){let e=Math.min(t,l+c),u=i+(e-l)/c*(o-i),d=en+.05,p=d+.45;r>0?f.uvQuad([l,d,n],[e,d,n],[e,p,n],[l,p,n],[0,0,1],i,a,u,s):f.uvQuad([e,d,n],[l,d,n],[l,p,n],[e,p,n],[0,0,-1],i,a,u,s)}};v(-8.6,zt+.6,o+.012,1),v(Ht,-9.4,s-.012,-1);let y=(e,t,n)=>{let[r,i,a,o]=Yn.height,s=.62,c=en+.6,l=e-n*s/2,u=e+n*s/2;f.uvQuad([l,c,t],[u,c,t],[u,c+s,t],[l,c+s,t],[0,0,n],r,i,a,o)};y(0,o+.012,1),y(L(0),s-.012,-1),Hn(e,c,r.plain,{name:`overpass-deck`},t),Hn(e,l,r.panel,{name:`overpass-walls`},t),Hn(e,u,r.steel,{name:`overpass-steel`,noProbe:!0},t);let b={intact:null,broken:[]};for(let n of[null,...gr]){let i=new Rn(.5,4);Or(i,o,n);let a=Hn(e,i,r.steel,{name:n?`overpass-rail-torn`:`overpass-rail`,noProbe:!0},n?void 0:t);n?(a&&(a.visible=!1),b.broken.push(a)):b.intact=a}let x=Math.round(n);Er.set(x,b),e.onDispose(()=>{Er.get(x)===b&&Er.delete(x)});let S=new ee(Ar(),r.glow,jr);S.name=`overpass-cars`,S.frustumCulled=!1,S.layers.set(nt.NO_PROBE);let C=n+2.6,w=e.road.frameAt(C,Rr).h,T=new ke().setFromAxisAngle(Fr.set(0,1,0),-(w-Math.PI/2)),E=e.road,D=e=>{for(let t=0;t<jr;t++){let n=e*Mr[t]/98+Nr[t],r=dr-(n-Math.floor(n))*98;E.toWorld(C,r,tn,Fr),Pr.compose(Fr,T,r>-49&&r<43?Ir:Lr),S.setMatrixAt(t,Pr)}S.instanceMatrix.needsUpdate=!0};D(0),e.addObject(S),e.onUpdate(e=>D(e)),t&&(t.calls++,t.tris+=144),Hn(e,d,r.glow,{name:`overpass-lamps`,bake:!1},t),Gn(e,r.steel,p,t);let O=Hn(e,f,r.retro,{name:`overpass-signs`},t);O&&O.layers.set(nt.NO_PROBE)}var Br=1.1,Vr=10.92,Hr=12.6,Ur=.15,Wr=13.8,Gr=.3,Kr=-.7,qr=-2.6,Jr=13.15,Yr=-30,Xr=72,Zr=16.6,Qr=12,$r=Jn,ei=-110,ti=[55,165],ni=(e,t)=>.5+4.5*Math.exp(-t/16)+2.5*Math.exp(-(68-t)/8),ri=new T,ii=new T,ai={s:0,x:0,z:0,h:0,k:0,tx:0,tz:-1,rx:1,rz:0};function oi(e,t){let n=e.spec;if(n.zone!==`bridge`)return;let r=ur(e.materials),i=-220,a=new Rn(.25,4),o=new Rn(.25,4),s=new Rn(.5,4),c=new Rn,l=new Rn(.25,4,14),u=[];for(let e of[!1,!0]){for(let t of[a,o,s])t.transform(e?-1:1,e?-18:0);a.shade=(e,t)=>.55+.4*P(0,.9,t);let t=zt;a.extrude([t,0,t,.08,t+.15,.3,t+.18,Br,Vr,Br,Vr,Ur],0,i),o.shade=(e,t)=>t<0?.5:.75,o.extrude([Vr,Ur,Hr,Ur,Hr,Gr,Wr,Gr,Wr,qr,12.4,qr,12.4,Kr],0,i),s.tint(.5,.52,.55);let r=t+.35;for(let t=n.s0+1.25;t<n.s1;t+=2.5)u.push({s:t,d:e?L(r):r,y:Br,scale:[.07,.32,.1]});s.box(r-.07,r+.07,1.4000000000000001,1.48,i,0),s.tint(.42,.44,.46);let c=12.52;for(let t=n.s0+1;t<n.s1;t+=2)u.push({s:t,d:e?L(c):c,y:Ur,scale:[.06,1.1,.06]});s.box(12.48,12.559999999999999,1.2,1.27,i,0),s.box(12.495,12.545,.68,.73,i,0,4)}for(let e of[a,o,s])e.identity();a.shade=null,l.tint(.4),l.extrude([12.4,Kr,L(12.4),Kr],0,i);for(let e of[1.5,-9,L(1.5)]){let t=e-2.4,n=e+2.4;l.extrude([n,Kr,n,-3,t,-3,t,Kr],0,i)}for(let e=-11;e>i;e-=22)l.box(L(12.4),12.4,-2.3000000000000003,Kr,e-.18,e+.18,8);let d=[...ti];n.zoneIndex===0&&d.push(.6),n.zoneIndex===n.zoneLength-1&&d.push(219.4);for(let e of d){let t=-e;s.tint(.32,.33,.34),s.box(Ht,11,.004,.018,t-.28,t+.28,4),s.tint(.04);for(let e of[-.1,.1])s.box(Ht,11,.018,.022,t+e-.03,t+e+.03,4);s.tint(.4);for(let e of[!1,!0]){let n=e?L(Wr):Vr,r=e?L(Vr):Wr;s.box(n,r,.305,.32,t-.3,t+.3,4)}}let f=[];n.zoneIndex===0&&f.push(!1),n.zoneIndex===n.zoneLength-1&&f.push(!0);for(let e of f){let t=e?-1:1,n=e?-220:0;o.transform(1,0,t,n),a.transform(1,0,t,n),o.shade=(e,t)=>.45+.3*P(-28,-2,t),o.box(L(Wr)-1,14.8,-30,Kr,-1.2,9,12);for(let e of[14.8,L(Wr)-1.8])o.box(e,e+.8,-30,.7,-1.2,16,4);a.shade=()=>.85;for(let e of[!1,!0])a.transform(e?-1:1,e?-18:0,t,n),a.box(zt,11.22,0,1.45,-1,2,4);o.identity(),a.identity(),c.transform(e?-1:1,e?-18:0,t,n),s.transform(e?-1:1,e?-18:0,t,n);let[r,i,l,u]=Yn.plate;c.uvQuad([11.4,1.45,7.04],[13.8,1.45,7.04],[13.8,2.05,7.04],[11.4,2.05,7.04],[0,0,1],r,i,l,u),s.tint(.3),s.box(11.4,13.8,1.43,2.07,6.98,7.035);for(let e of[11.7,13.5])s.box(e-.04,e+.04,0,1.45,6.96,7.04,4);c.identity(),s.identity()}o.shade=null,a.shade=null,Hn(e,a,r.panel,{name:`bridge-parapets`},t),Hn(e,o,r.plain,{name:`bridge-deck`},t),Hn(e,l,r.plain,{name:`bridge-underside`,bake:!1},t),Gn(e,r.steel,u,t),Hn(e,s,r.steel,{name:`bridge-steel`,noProbe:!0},t),Hn(e,c,r.retro,{name:`bridge-plate`,noProbe:!0},t)}function si(e,t){let n=e.spec;if(n.zone!==`bridge`)return;let r=ur(e.materials),i=new Rn(.2,4),a=new Rn(.5,4),o=new Rn,s=new Rn,c=ei,l=e=>Zr+-.8000000000000007*(e-Yr)/102,u=[.82,.9,1];i.lightColor=u,i.light=(e,t,n,r,i)=>{let a=i>.5?.5:i<-.5?.15:1;return t<-.5?a*3.2*Math.exp((t+.5)/9):a*(10*Math.exp(-t/22)+1.1+8*Math.exp(-(Xr-t)/5))},i.shade=(e,t)=>.72+.2*P(-28,10,t);for(let e of[!1,!0]){i.transform(e?-1:1,e?-18:0);let t=Yr,n=Xr;i.hexa([[14.900000000000002,t,-112.4],[18.3,t,-112.4],[18.3,t,-107.6],[14.900000000000002,t,-107.6],[14.8,n,-111.45],[16.8,n,-111.45],[16.8,n,-108.55],[14.8,n,-108.55]],4),i.box(13.200000000000001,20,-31,-26.4,-114.6,-105.4,4)}i.identity();let d=(e,t,n)=>{let r=l((e+t)/2)-.9;i.box(L(r),r,e,t,c-n,c+n)};d(-6.6,-.75,2),d(38,41.5,1.6),d(66,69.2,1.35),i.light=null,i.shade=null,a.tint(.5,.52,.54),a.lightColor=u,a.light=ni;let f=n.s0;for(let t of[!1,!0])for(let n=0;n<Qr;n++){let r=44+n*2,i=16+n*7.6;for(let n of[1,-1]){let o=t?L(l(r)):l(r),s=t?L(Jr):Jr,u=f-c,d=u+n*i;e.road.toWorld(u,o,r,ri),e.road.toWorld(d,s,.6499999999999999,ii);let p=Math.max(2,Math.ceil(i/4)+1),m=[];for(let t=0;t<p;t++){let n=t/(p-1),r=u+(d-u)*n,i=o+(s-o)*n,a=e.road.frameAt(r,ai),c=ri.x+(ii.x-ri.x)*n-(a.x+a.rx*i),l=ri.z+(ii.z-ri.z)*n-(a.z+a.rz*i),h=r+c*a.tx+l*a.tz,g=i+c*a.rx+l*a.rz;m.push([g,ri.y+(ii.y-ri.y)*n,-(h-f)])}a.tube(m,$r,6);let h=-(d-f);a.tint(.3),a.light=null,a.box(s-.28,s+.28,Gr,.75,h-.5,h+.5,4),a.tint(.5,.52,.54),a.light=ni}}o.tint(u[0]*22,u[1]*22,u[2]*22);for(let e of[!1,!0]){o.transform(e?-1:1,e?-18:0);for(let e of[-3.1,3.1])o.box(13.25,13.65,Gr,.45999999999999996,c+e-.2,c+e+.2,4);s.transform(e?-1:1,e?-18:0),s.box(15.58,16.02,Xr,72.5,-110.22,-109.78,4);let t=l(40)+1.25;s.box(t,t+.3,39.6,40,-110.18,-109.82,1)}o.identity(),s.identity(),Hn(e,i,r.plain,{name:`pylon`},t),Hn(e,a,r.cable,{name:`pylon-cables`,noProbe:!0,bake:!1},t),Hn(e,o,r.glow,{name:`pylon-floods`,bake:!1,noProbe:!0},t),Hn(e,s,r.beacon,{name:`pylon-beacons`,bake:!1},t);let p=r.beacon;e.onUpdate(e=>{let t=e%2/2,n=t<.42?P(0,.06,t)*(1-P(.34,.42,t)):0;p.color.copy(qn).multiplyScalar(12*(.04+.96*n))})}var ci=zt+2.4,li=4,ui=8;function di(e,t){let n=e.spec;if(n.zone!==`city`||n.overpassS!==null)return;let r=e=>e===`tunnel`||e===`bridge`;if(r(n.prevZone)||r(n.nextZone))return;let i=ur(e.materials),a=new Rn(.25,4),o=new Rn(.5,4),s=new Rn(.25,4),c=[],l=e.rand(),u=l<.42?`concrete`:l<.74?`glass`:`retaining`,d=n.s1-n.s0;for(let t of[!1,!0]){if(e.rand()<.3)continue;let r=e.rand()<.5?0:Math.round(e.rand()*60/li)*li,i=e.rand()<.5?d:d-Math.round(e.rand()*60/li)*li;if(i-r<60)continue;let l=u===`retaining`?6+e.rand()*2.5:u===`glass`?3.4+e.rand()*.8:3.6+e.rand()*1.4,f=[];if(n.gantryS!==null){let e=n.gantryS-n.s0,t=Math.floor((e-14)/li)*li,a=Math.ceil((e+14)/li)*li;t-r>=24&&f.push([r,t]),i-a>=24&&f.push([a,i])}else f.push([r,i]);for(let e of[a,o,s])e.transform(t?-1:1,t?-18:0);for(let[d,p]of f){r=d,i=p;let f=e=>Math.min(P(r,r+ui,e),1-P(i-ui,i,e));fi(u,r,i,e=>1+(l-1)*f(e),a,o,s,c,t,n.s0,()=>e.rand())}}Hn(e,a,i.panel,{name:`walls-concrete`},t),Hn(e,o,i.steel,{name:`walls-steel`,noProbe:!0},t),Hn(e,s,i.glass,{name:`walls-glass`},t),Gn(e,i.steel,c,t)}function fi(e,t,n,r,i,a,o,s,c,l,u){let d=ci,f=e=>c?L(e):e,p=(e,t,n,r,i,a,o,s,c,l,u,d)=>{e.hexa([[t,o,-c],[n,o,-c],[n,a,-s],[t,a,-s],[r,u,-c],[i,u,-c],[i,l,-s],[r,l,-s]],d)},m=Math.round((n-t)/li),h=e=>.5+.45*P(0,1.6,e);for(let n=0;n<m;n++){let c=t+n*li,g=c+li,_=r(c),v=r(g),y=.86+u()*.18;if(i.shade=(e,t)=>y*h(t),e===`concrete`){let e=4|(n>0?32:0)|(n<m-1?16:0),t=_>3.2?2.6:_,r=v>3.2?2.6:v;p(i,d-.05,d+.25,d-.05,d+.25,0,0,c,g,.6,.6,e);let s=(t+r)/2;if(i.shade=(e,t)=>y*h(t)*(1-.28*P(s-.9,s,t)),p(i,d,d+.18,d,d+.18,.6,.6,c,g,t,r,e),i.shade=()=>.75,p(i,d-.06,d+.24,d-.06,d+.24,t,r,c,g,t+.12,r+.12,e),_>t+.3||v>r+.3){let e=d+.09;o.patch([e,t+.12,-c-.06],[e,r+.12,-g+.06],[e,_-.05,-c-.06],[e,v-.05,-g+.06],[-1,0,0]),a.tint(.32,.34,.36),p(a,d+.01,d+.17,d+.01,d+.17,_-.08,v-.08,c,g,_+.04,v+.04,0)}}else if(e===`glass`){if(p(i,d-.05,d+.3,d-.05,d+.3,0,0,c,g,1,1,4|(n>0?32:0)|(n<m-1?16:0)),(_+v)/2>1.6){let e=d+.12;o.patch([e,1.05,-c-.06],[e,1.05,-g+.06],[e,_-.05,-c-.06],[e,v-.05,-g+.06],[-1,0,0])}a.tint(.32,.34,.36),p(a,d+.04,d+.2,d+.04,d+.2,_-.08,v-.08,c,g,_+.04,v+.04,0),p(a,d+.04,d+.2,d+.04,d+.2,1,1,c,g,1.1,1.1,4),(_+v)/2>2.6&&p(a,d+.07,d+.17,d+.07,d+.17,2.3,2.3,c,g,2.37,2.37,0)}else{let e=_/8*.3,t=v/8*.3;p(i,d,d+.7,d+(e+t)/2,d+.7,0,0,c,g,_,v,4|(n>0?32:0)|(n<m-1?16:0)),i.shade=()=>.7;let r=d+(e+t)/2-.12;p(i,r,d+.85,r,d+.85,_,v,c,g,_+.25,v+.25,4|(n>0?32:0)|(n<m-1?16:0)),i.shade=()=>.18,p(i,d+.85,d+4.5,d+.85,d+4.5,_+.05,v+.05,c,g,_+.2,v+.2,5|(n>0?32:0)|(n<m-1?16:0))}let b=l+c;e===`concrete`?s.push({s:b,d:f(d+.09),y:.55,scale:[.26,_-.4,.26]}):e===`glass`?s.push({s:b,d:f(d+.12),y:1,scale:[.16,_-.9,.12]}):s.push({s:b,d:f(d+.45),y:_+.25,scale:[.07,1.4,.07]})}let g=l+n,_=r(n);if(e===`concrete`)s.push({s:g,d:f(d+.09),y:.55,scale:[.26,_-.4,.26]});else if(e===`glass`)s.push({s:g,d:f(d+.12),y:1,scale:[.16,_-.9,.12]});else{s.push({s:g,d:f(d+.45),y:_+.25,scale:[.07,1.4,.07]}),a.tint(.4,.42,.44);let e=[];for(let i=t;i<=n+.01;i+=li)e.push([d+.45,r(i)+1.6,-i]);a.tube(e,.035,5),a.tube(e.map(e=>[e[0],e[1]-.7,e[2]]),.025,5)}i.shade=null}var pi=.32,mi=[0,0];function hi(e){return(t,n,r)=>{let i=t<-9,a=1e9;for(let e of Qt){let r=i?L(e):e;a=Math.min(a,Math.hypot(t-r,n-$t))}return mi[0]=e-r,mi[1]=Math.max(.25,a*pi),mi}}var z=Xt,B=-8.75,gi=Zt,_i=.3,vi=.95,yi=3.2,bi=.45,xi=-45,Si=28,Ci=13,wi=1.2,Ti=60,Ei=12.6,Di=Zn,Oi=Xn,ki=110,Ai=null;function ji(e,t){let n=e.spec,r=[],i=Oi,a=Math.ceil((n.s0-Qn)/i)*i+Qn,o=n.s0-n.zoneIndex*220,s=o+n.zoneLength*220;for(let e=a;e<n.s1;e+=i){r.push(e);let a=e+i/2;a>=n.s1||(t?a>s-ki:a<o+ki)&&r.push(a)}return r}function Mi(e,t){if(e.spec.zone!==`tunnel`)return;let n=ur(e.materials),r=-220,i=e.spec.s0,a=new Rn(.25,4),o=new Rn(.25,4),s=new Rn(.5,4),c=new Rn,l=new Rn;a.auxFn=hi(i),o.auxFn=a.auxFn;for(let t of[!1,!0]){for(let e of[a,o,s])e.transform(t?-1:1,t?-18:0);let n=e=>.86+.14*ut((i-e)/13,t?3:1);a.tint(.95,.68,.12),a.shade=(e,t,r)=>.8*n(r),a.extrude([zt,0,zt,_i],0,r),a.tint(1),a.shade=(e,t,r)=>.66*n(r),a.extrude([zt,_i,z,_i],0,r),a.shade=(e,t,r)=>(.4+.3*P(0,vi,t))*n(r),a.extrude([B,vi,B+.05,vi,B+.05,0],0,r),a.shade=(e,t,r)=>(t>gi-.01?.17+.05*Math.abs(Math.sin(e*.7)):.4-.18*P(yi,gi,t))*n(r),a.extrude([z,3.3200000000000003,z,gi-bi,z-bi,gi,B+bi,gi,B,gi-bi,B,3.3200000000000003],0,r),o.shade=(e,t,r)=>(.38+.62*P(.25,2.3,t))*(1-.22*P(2.3,yi,t))*n(r),o.extrude([z,_i,z,yi],0,r),o.extrude([B,yi,B,vi],0,r),o.shade=(e,t,r)=>.22*n(r),o.extrude([z,yi,z-.04,yi,z-.04,3.3200000000000003,z,3.3200000000000003],0,r),o.extrude([B,3.3200000000000003,B+.04,3.3200000000000003,B+.04,yi,B,yi],0,r),s.tint(.42,.43,.45);for(let e of Qt)s.box(e-.09,e+.09,$t+.17,gi,r,0,8);s.tint(.2,.2,.21);for(let n of ji(e,t)){let e=-(n-i);for(let t of Qt)s.box(t-.24,t+.24,$t+.02,$t+.17,e-Di/2-.08,e+Di/2+.08,8)}s.tint(.42,.43,.45),t||(s.tint(.36,.37,.39),s.extrude([z-.02,5.25,z-.46,5.25,z-.46,5.42,z-.43,5.42,z-.43,5.31,z-.02,5.31],0,r),s.extrude([B+.02,5.31,B+.43,5.31,B+.43,5.42,B+.46,5.42,B+.46,5.25,B+.02,5.25],0,r),s.tint(.08,.08,.085),s.extrude([z-.42,5.31,z-.42,5.37,z-.05,5.37],0,r),s.extrude([B+.05,5.37,B+.39,5.37,B+.39,5.31],0,r))}for(let e of[a,o,s])e.identity();a.shade=null,o.shade=null;let u=[1.4,.7,.08*1.4];c.tint(u[0],u[1],u[2]);for(let t=Math.ceil(i/11)*11;t<e.spec.s1;t+=11){let e=-(t-i);c.box(z-.02,z,.95,1.09,e-.05,e+.05,2),c.box(B+.05,B+.07,.66,.8,e-.05,e+.05,1)}for(let e of[-40,-150])for(let t of[-1,2.4]){let n=gi-.3-.6;s.tint(.5,.51,.52),s.tube([2.35,2.2,1.7,-1.7,-2.2,-2.35].map(r=>[t,n,e+r]),[.66,.62,.6,.6,.62,.66],18),s.tint(.05,.05,.055),s.tube([[t,n,e+2.25],[t,n,e-2.25]],.55,12,!0,!0),s.tint(.3,.3,.32);for(let r of[-1.2,1.2])s.box(t-.05,t+.05,n+.55,gi,e+r-.06,e+r+.06,8);s.box(t-.35,t+.35,gi-.06,gi,e-1.4,e+1.4,8)}for(let e of[-95,-205]){a.tint(.8,.8,.78),a.box(z-.12,z,_i,2.78,e-.95,e+.95,6),s.tint(.03,.3,.12),s.box(z-.15,z-.12,.32999999999999996,2.5,e-.62,e+.62,2),s.tint(.7,.7,.7),s.box(z-.2,z-.15,1.05,1.1,e-.45,e+.3,2);let[t,n,r,i]=Yn.exit;l.tint(3);let o=z-.125;l.uvQuad([o,2.82,e-.42],[o,2.82,e+.42],[o,3.24,e+.42],[o,3.24,e-.42],[-1,0,0],t,n,r,i);let u=z-.95,d=z-.15,f=e+1.4;l.uvQuad([u,3.55,f+.03],[d,3.55,f+.03],[d,3.95,f+.03],[u,3.95,f+.03],[0,0,1],t,n,r,i),l.uvQuad([d,3.55,f-.03],[u,3.55,f-.03],[u,3.95,f-.03],[d,3.95,f-.03],[0,0,-1],t,n,r,i),s.tint(.25),s.box(u-.02,z,3.53,3.97,f-.025,f+.025),s.box(d,z,3.95,4.05,f-.03,f+.03),c.tint(.05*3,3,.35*3);for(let t of[-1,1])c.box(z-.14,z-.12,.6,2.6,e+t-.03,e+t+.03,2)}for(let e of[-40,-150]){a.tint(.12),a.box(z-.04,z,.9,2.2,e-.7,e+.7,2),s.tint(.6,.28,.06),s.box(z-.07,z-.04,.95,2.15,e-.6,e+.6,2);let[t,n,r,i]=Yn.sos;l.tint(2.2);let o=z-.075;l.uvQuad([o,2.3,e-.45],[o,2.3,e+.45],[o,2.75,e+.45],[o,2.75,e-.45],[-1,0,0],t,n,r,i)}a.tint(1),a.auxFn=null,o.auxFn=null;let d=(e,t,n,r,i,a)=>{let[o,s,c,u]=Yn[e];l.uvQuad([t-i/2,n-a/2,r],[t+i/2,n-a/2,r],[t+i/2,n+a/2,r],[t-i/2,n+a/2,r],[0,0,1],o,s,c,u)};for(let e of[-20,-130]){s.tint(.3,.31,.33),s.box(B+.1,z-.1,gi-.24,gi,e-.12,e+.12,8);let t=[...I.map(e=>[e,`lcsArrow`]),[8.9,`lcsCross`],[-7.85,`speed`]];for(let[n,r]of t)s.tint(.09,.09,.1),s.box(n-.44,n+.44,5,5.88,e-.18,e+.18),s.tint(.25,.26,.28),s.box(n-.05,n+.05,5.88,gi-.24,e-.05,e+.05,12),l.tint(r===`speed`?1.4:4.5),d(r,n,5.44,e+.185,.74,.74)}{let t=i+(e.spec.zoneLength-e.spec.zoneIndex)*220;for(let[n,r]of[[200,`dist200`],[400,`dist400`],[600,`dist600`],[800,`dist800`]]){let a=t-n;if(a<i+2||a>e.spec.s1-2)continue;let o=-(a-i);s.tint(.22),s.box(z-1.86,z,3.88,4.42,o-.03,o+.03),s.box(z-.12,z,3.8,4.5,o-.08,o+.08),l.tint(1.3),d(r,z-.96,4.15,o+.035,1.7,.32)}}s.tint(.05,.05,.055);for(let t=Math.ceil(i/44)*44+3;t<e.spec.s1;t+=44){let e=-(t-i);s.box(z-.012,z-.002,_i,gi-bi,e-.06,e+.06,14),s.box(B+.002,B+.012,vi,gi-bi,e-.06,e+.06,13),s.box(B+bi,z-bi,gi-.012,gi-.002,e-.06,e+.06,8)}s.tint(.34,.06,.045);let f=[];for(let e=0;e>=-220.01;e-=4)f.push([z-.26,4.72,e]);s.tube(f,.1,8),s.tint(.25);for(let t=Math.ceil(i/Oi)*Oi;t<e.spec.s1;t+=Oi){let e=-(t-i);s.box(z-.4,z,4.58,4.62,e-.04,e+.04,2)}Hn(e,a,n.tunnel,{name:`tunnel-concrete`},t),Hn(e,o,n.tiles,{name:`tunnel-tiles`},t),Hn(e,s,n.steel,{name:`tunnel-steel`,noProbe:!0},t),Hn(e,c,n.glow,{name:`tunnel-glow`,bake:!1,noProbe:!0},t),Hn(e,l,n.signs,{name:`tunnel-signs`,bake:!1,noProbe:!0},t),Ai||(Ai=new oe(.34,.06,Di),Ai.translate(0,.03,0));let p=[];for(let t of[!1,!0]){let n=ji(e,t);for(let e of Qt){let r=t?L(e):e;for(let e of n)p.push({s:e,d:r,y:$t+.01})}}let m=e.addInstances(Ai,n.tunnelLens,p,{bake:!1,sharedGeometry:!0,name:`tunnel-lenses`});m.instanceColor=null,t&&(t.calls++,t.tris+=p.length*12)}function Ni(e,t){let n=e.spec;if(n.zone!==`tunnel`)return;let r=[];if(n.zoneIndex===0&&r.push(!1),n.zoneIndex===n.zoneLength-1&&r.push(!0),!r.length)return;let i=ur(e.materials),a=new Rn(.25,4),o=new Rn(.25,4),s=new Rn,c=new Rn;for(let t of r){let r=t?-1:1,i=t?-(n.s1-n.s0):0;for(let e of[a,o,s,c])e.transform(1,0,r,i);let l=r;a.light=(e,t,n,r,i,a)=>a*l>.5?5*Math.exp(-(13.3-t)/3.2)+1*Math.exp(-t/2.5):0,a.lightColor=[1,.9,.76],a.shade=(e,t)=>.62+.3*P(0,3,t)-.12*P(11.5,13,t);let u=-.6;a.box(xi,-28.9,0,Ci,u,wi,4),a.box(z,Si,0,Ci,u,wi,4),a.box(L(B),B,0,gi,u,wi,12),a.box(-28.9,z,gi,Ci,u,wi,0),a.box(-45.5,28.5,Ci,13.6,-.8,1.65,0);for(let e of[xi,-30.3,z,26.6])a.box(e,e+1.4,0,Ci,wi,1.5,20);for(let[e,t]of[[B,z],[-28.9,L(B)]])a.box(e-.4,t+.4,gi,gi+.75,wi,1.5,16);a.light=null,a.shade=(e,t)=>.6+.3*P(0,3,t);for(let e of[1,-1]){let t=e>0?28.4:-45.4,n=t+e*12,r=wi,i=(e,i,a,o,s)=>[[t-s,e,r],[t+s,e,r],[n+s,a,31],[n-s,a,31],[t-s,i,r],[t+s,i,r],[n+s,o,31],[n-s,o,31]];a.hexa(i(0,Ci,0,3,.45),20),a.hexa(i(Ci,13.35,3,3.35,.5700000000000001),16)}o.shade=(e,t)=>t>12.9?.16:.4,o.box(xi,Si,gi,Ci,-46,u,36),o.shade=null;for(let e of[1,L(1)]){o.tint(.18),o.box(e-6.3,e+6.3,7.55,9.45,wi,1.3499999999999999,16),o.tint(1);let[n,r,i,a]=Yn.tunnelName,s=1.3599999999999999;c.tint(1.1);let l=t?e+6:e-6,u=t?e-6:e+6;c.uvQuad([l,7.75,s],[u,7.75,s],[u,9.25,s],[l,9.25,s],[0,0,1],n,r,i,a)}s.tint(18,15,11);for(let e=-42;e<27;e+=6.5)s.box(e-.3,e+.3,12.88,Ci,1.65,1.85,8);let d=4.8,f=gi+.75;a.shade=(e,t)=>t<f+.05?.5:.8,a.light=(e,t,n,r,i)=>i<-.5?1.6:.5,a.lightColor=[1,.9,.76];for(let[e,t]of[[B,z],[-28.9,L(B)]]){a.box(e-.4,t+.4,f,f+.55,1.5,d,16),a.box(e-.4,t+.4,f-.35,f,4.45,d,24),s.tint(16,14,10.5);for(let n=e+1.6;n<t-.8;n+=3.2)s.box(n-.35,n+.35,f-.03,f,2.8,3.0999999999999996,8)}a.light=null,o.tint(.07,.1,.05),o.shade=null;for(let t=-44.6;t<27.6;t+=1.7){let n=.6+e.rand()*1.8,r=.6+e.rand()*1.8,i=-1.2-e.rand()*1.2,a=i-1.6-e.rand()*2.2,s=Math.min(27.6,t+2.1);o.hexa([[t,Ci,a],[s,Ci,a],[s,Ci,i],[t,Ci,i],[t+.35,Ci+n,a+.5],[s-.35,Ci+r,a+.5],[s-.35,Ci+r*.85,i-.4],[t+.35,Ci+n*.85,i-.4]],4)}o.tint(1)}Hn(e,a,i.panel,{name:`portal-walls`},t),Hn(e,o,i.plain,{name:`portal-dark`},t),Hn(e,s,i.glow,{name:`portal-glow`,bake:!1},t),Hn(e,c,i.signs,{name:`portal-signs`,bake:!1},t)}function Pi(e,t){let n=e.spec;if(n.zone===`tunnel`)return;let r=[];if(n.nextZone===`tunnel`&&r.push(!1),n.prevZone===`tunnel`&&r.push(!0),!r.length)return;let i=ur(e.materials),a=new Rn(.25,4),o=new Rn(.5,4),s=n.s1-n.s0,c=[];for(let e of r)for(let t of[!1,!0]){let r=e?-1:1,i=e?0:-s;for(let e of[a,o])e.transform(t?-1:1,t?-18:0,r,i);let l=e=>1+9*(1-e/Ti)**1.6;a.shade=(e,t)=>.55+.35*P(0,2.5,t);let u=Ei,d=13.2;for(let e=0;e<20;e++){let t=e/20*Ti,n=(e+1)/20*Ti,r=l(t),i=l(n),o=4|(e>0?16:0)|(e<19?32:0);a.hexa([[u,0,t],[d,0,t],[d,0,n],[u,0,n],[u,r,t],[d,r,t],[d,i,n],[u,i,n]],o),a.hexa([[12.45,r,t],[13.299999999999999,r,t],[13.299999999999999,i,n],[12.45,i,n],[12.45,r+.3,t],[13.299999999999999,r+.3,t],[13.299999999999999,i+.3,n],[12.45,i+.3,n]],e>0?16:0)}o.tint(.4,.42,.44);let f=25.799999999999997/2,p=[];for(let r=0;r<=60.01;r+=3){let i=l(r)+.3;c.push({s:e?n.s0+r:n.s1-r,d:t?L(f):f,y:i,scale:[.08,1.3,.08]}),p.push([f,i+1.3,r])}o.tube(p,.035,5),o.tube(p.map(e=>[e[0],e[1]-.6,e[2]]),.025,5)}Hn(e,a,i.panel,{name:`approach-walls`},t),Hn(e,o,i.steel,{name:`approach-fence`,noProbe:!0},t),Gn(e,i.steel,c,t)}var Fi=[{name:`structures-overpass`,build:e=>zr(e)},{name:`structures-tunnel`,build:e=>Mi(e)},{name:`structures-portal`,build:e=>Ni(e)},{name:`structures-approach`,build:e=>Pi(e)},{name:`structures-bridge`,build:e=>oi(e)},{name:`structures-pylon`,build:e=>si(e)},{name:`structures-walls`,build:e=>di(e)}],Ii=new T,Li=new T,V=new T,Ri=new ke,zi=new T;new T(0,1,0);var Bi=23,Vi=13,Hi=31,Ui=5.2,Wi=110,Gi=300,Ki=130,qi=-3.3,Ji=3.3,Yi=I[3]+2.05,Xi=45,Zi=class{ctx;score;factory;phase=`idle`;active=null;t=0;cooldown=24;lastWasA=!1;eventsDone=0;release=null;fires=[];loose=[];timers=[];clock=0;slowMo=0;lastEnd=``;tanker=null;truck=null;follower=null;ids=[-1,-1,-1];stageTimer=0;pack=[];packOffsets=[];packSpeed=Bi;stageS=0;clearTo=0;tankerS=0;keepLeftUntil=0;overpassS=0;bVisual=null;bBody=null;bSide=1;bEta0=5;bProgress=0;bBroke=!1;bImpactAt=-1;bExploded=!1;constructor(e,t,n){this.ctx=e,this.score=t,this.factory=n}get current(){return this.active}reset(){this.phase=`idle`,this.active=null,this.t=0,this.cooldown=24,this.lastWasA=!1,this.eventsDone=0,this.release?.(),this.release=null;for(let e of this.fires)e.stop();this.fires.length=0;for(let e of this.loose)this.factory?.release(e.visual);this.loose.length=0,this.bVisual&&!this.bBody&&(this.bVisual.object.removeFromParent(),this.factory?.release(this.bVisual)),this.bVisual=null,this.bBody=null,this.timers.length=0,this.clock=0,this.slowMo=0,this.tanker=this.truck=this.follower=null,this.pack.length=0,this.ctx.ui?.banner(null)}after(e,t){this.timers.push({at:this.clock+e,fn:t})}end(e,t){let n=e===`chainReaction`&&this.phase===`setup`;this.lastEnd=`${e}:${t}`,this.ctx.events.emit(`cinematic`,{id:e,phase:`end`}),this.phase=`idle`,this.active=null,n?(this.cooldown=6+Math.random()*4,this.lastWasA=!1):(this.eventsDone++,this.cooldown=38+Math.random()*26-Math.min(14,this.eventsDone*2)),this.release?.(),this.release=null,this.ctx.ui?.banner(null)}hazard(e){return this.active===`chainReaction`?this.phase===`setup`||this.phase===`aftermath`?!1:(e.s=this.tankerS+10,e.halfS=70,e.d=(qi+zt)/2,e.halfD=(zt-qi)/2,e.speed=this.phase===`warned`&&this.tanker?this.tanker.speed:0,!0):this.active!==`lastSecondEscape`||this.bExploded?!1:(e.s=this.overpassS-12,e.d=this.bTargetD,e.halfS=15,e.halfD=3.9,e.speed=0,!0)}trigger(e){return this.phase!==`idle`||!this.ctx.player.alive?!1:e===`chainReaction`?this.startA():this.startB(!0)}startA(){let e=this.ctx,t=e.traffic;if(!t)return!1;let n=e.player,r=n.s+M(n.speed*7.5,480,680),i=r+30,a=M(n.speed-30,Vi,Bi),o=Math.max(8,n.speed-a),s=Math.max(0,i-n.s-(o*Ui+40))/o;if(s>32)return!1;let c=i+a*s;if(!this.stageClear(i-Wi,c+Ki+Gi))return!1;for(let e of t.vehicles.slice())e.s>r-170&&e.s<r+270&&t.remove(e);this.release=t.reserve(r-180,r+280),this.tanker=t.spawn(`tanker`,r+30,2,a,`drive`),this.truck=t.spawn(`boxtruck`,r+46,1,a+.4,`drive`),this.follower=t.spawn(`sedan`,r-4,2,a+1,`drive`);let l=[t.spawn(`suv`,r+14,1,a+.5,`drive`),t.spawn(`hatch`,r+22,3,a,`drive`),t.spawn(`van`,r+70,3,a,`drive`)];if(!this.tanker||!this.truck){for(let e of[this.tanker,this.truck,this.follower,...l])e&&t.remove(e);return this.tanker=this.truck=this.follower=null,this.release(),this.release=null,!1}this.ids[0]=this.tanker.id,this.ids[1]=this.truck.id,this.ids[2]=this.follower?.id??-1,this.pack.length=0,this.packOffsets.length=0;let u=[0,.4,1,.5,0,0];return[this.tanker,this.truck,this.follower,...l].forEach((e,t)=>{e&&(this.pack.push({v:e,id:e.id}),this.packOffsets.push(u[t]))}),this.packSpeed=a,this.stageS=c,this.clearTo=c+Ki+Gi,this.tankerS=this.tanker.s,this.stageTimer=1,this.active=`chainReaction`,this.phase=`setup`,this.t=0,!0}stageClear(e,t){let n=this.ctx.world;for(let r=e;r<=t;r+=40)if(n.tunnelAt(r)>0)return!1;if(n.tunnelAt(t)>0)return!1;let r=n.nextOverpass(e);return r===null||r>t}live(e,t){return e!==null&&e.id===t&&!!this.ctx.traffic?.vehicles.includes(e)}pacePack(e,t){let n=this.ctx.traffic;if(n)for(let r=0;r<this.pack.length;r++){let i=this.pack[r];if(!this.live(i.v,i.id)||i.v.mode!==`drive`)continue;let a=e+this.packOffsets[r];n.setCruise?.(i.v,a),i.v.speed<a-.3&&(i.v.speed=Math.min(a,i.v.speed+1.2*t))}}updateA(e){let t=this.ctx,n=t.player,r=this.phase===`setup`||this.phase===`warned`,i=this.live(this.tanker,this.ids[0]);if(r&&(!i||!this.live(this.truck,this.ids[1]))){this.end(`chainReaction`,`pack-gone`);return}this.live(this.follower,this.ids[2])||(this.follower=null),i&&(this.tankerS=this.sOf(this.tanker));let a=this.tankerS-n.s;if(r){let r=this.tanker,i=this.truck,o=Math.max(8,n.speed-r.speed),s=o*Ui+40;if((this.stageTimer-=e)<=0&&t.traffic&&(this.stageTimer=1,this.release?.(),this.release=t.traffic.reserve(r.s-210,r.s+250),this.clearTo-r.s<700&&this.stageClear(this.clearTo-20,this.clearTo+160)&&(this.clearTo+=160)),this.phase===`setup`){let o=this.stageS-s-n.s;if(o>5){let t=o/Math.max(n.speed,10),i=M((this.stageS-r.s)/t,Vi,Hi);this.packSpeed+=M(i-this.packSpeed,-3.5*e,2.2*e)}if(this.pacePack(this.packSpeed,e),r.mode===`drive`&&i.mode===`drive`&&(i.speed+=(r.s+15-i.s)*.5*e),a<s){if(!this.stageClear(r.s-Wi,r.s+Gi)){this.end(`chainReaction`,`stage-unsafe`);return}this.phase=`warned`,this.t=0,t.ui?.banner(`PILE-UP AHEAD — KEEP LEFT`,`warning`),t.audio?.play(`warning`),t.events.emit(`cinematic`,{id:`chainReaction`,phase:`warn`})}else a<-30?this.end(`chainReaction`,`passed-in-setup`):this.t>45?this.end(`chainReaction`,`setup-timeout`):r.s+Gi>this.clearTo&&this.end(`chainReaction`,`stage-missed`);return}this.pacePack(this.packSpeed,e),(a<Math.max(105,o*2.9)||this.t>6)&&(this.phase=`running`,this.t=0,this.beginPileUp());return}if(this.clock<this.keepLeftUntil&&t.crash)for(let n of t.crash.bodies){if(n.owner===`player`)continue;let r=t.road.project(n.position.x,n.position.z,this.tankerS),i=qi,a=Math.max(n.halfExtents.x,n.halfExtents.z);if(r.d-a<i&&Math.abs(r.s-this.tankerS)<140){let o=t.road.frameAt(r.s),s=M((i-(r.d-a))*3.5,0,9)*e*n.mass;Ii.set(o.rx*s,0,o.rz*s),t.crash.applyImpulse(n,Ii)}}let o=n.s>this.tankerS+30;this.phase===`running`&&this.t>2.6&&(this.phase=`aftermath`),o&&n.alive?(this.score.bonus(`CHAIN REACTION SURVIVED`,3e3),t.audio?.play(`bonus`),this.end(`chainReaction`,`survived`)):this.t>30&&this.end(`chainReaction`,`aftermath-timeout`)}beginPileUp(){let e=this.ctx,t=e.traffic,n=this.tanker,r=this.truck;e.events.emit(`cinematic`,{id:`chainReaction`,phase:`start`,position:n.position.clone()}),e.ui?.banner(null),this.keepLeftUntil=this.clock+9;let i=e.road.frameAt(r.s);V.copy(r.position).addScaledVector(Ii.set(i.rx,0,i.rz),1.1),V.y=.5,e.vfx?.sparks(V,Ii.set(-i.tx,.4,-i.tz),60,16),e.vfx?.smokePuff(V,Ii.set(i.tx*12,1.5,i.tz*12),1.6),e.audio?.play(`crashHeavy`,{position:r.position,volume:.9});let a=Math.max(8,r.speed)*.74;Ii.set(i.tx*a+i.rx*6.5,.4,i.tz*a+i.rz*6.5),Li.set(0,-1.5,.5),t.wreck(r,Ii,Li);let o=this.ids[0],s=this.ids[1],c=this.ids[2];this.after(.35,()=>{if(!this.live(n,o)||n.mode===`wreck`)return;let r=e.road.frameAt(n.s),i=Math.max(8,n.speed)*.87;Ii.set(r.tx*i+r.rx*1.5,.3,r.tz*i+r.rz*1.5),Li.set(0,.9,.25),t.wreck(n,Ii,Li),V.copy(n.position).addScaledVector(Li.set(r.tx,0,r.tz),n.halfLength),V.y=1.2,e.vfx?.sparks(V,Li.set(-r.tx,.5,-r.tz),90,20),e.vfx?.debris(V,Li.set(r.tx*10,5,r.tz*10),16),e.audio?.play(`crashHeavy`,{position:n.position}),e.events.emit(`collision`,{kind:`traffic`,position:V.clone(),normal:new T(-r.tx,0,-r.tz),relSpeed:12,intensity:.5,fatal:!1})}),this.after(.8,()=>{let r=this.follower;if(this.live(r,c)&&this.live(n,o)&&r.mode===`drive`&&r.s<n.s&&n.s-r.s<45){let n=e.road.frameAt(r.s),i=Math.max(8,r.speed)*.67;Ii.set(n.tx*i+n.rx*3,.8,n.tz*i+n.rz*3),Li.set(.4,2.2,.6),t.wreck(r,Ii,Li),e.audio?.play(`crashLight`,{position:r.position})}}),this.after(1.25,()=>this.live(n,o)&&this.explodeVehicle(n,2.5,46,11,30)),this.after(2.3,()=>this.live(r,s)&&this.explodeVehicle(r,1.15,28,6,16))}sOf(e){if(e.mode!==`wreck`)return e.s;let t=this.bodyOf(e);return t?this.ctx.road.project(t.position.x,t.position.z,e.s).s:e.s}bodyOf(e){let t=this.ctx.crash?.bodies;if(!t)return null;for(let n of t)if(n.owner===e)return n;return null}explodeVehicle(e,t,n,r,i){let a=this.ctx,o=this.bodyOf(e);if(V.copy(o?o.position:e.position),V.y=Math.max(.8,V.y),this.explodeAt(V,t,r,i,o?o.linvel:null),e.visual.setCharred(1),a.vfx){let r=o??e;o&&(o.burning=!0),this.fires.push(a.vfx.attachFire(r,t*.9,n))}a.events.emit(`cinematic`,{id:this.active??`chainReaction`,phase:`climax`,position:V.clone()})}explodeAt(e,t,n,r,i){let a=this.ctx;a.vfx?a.vfx.explosion(e,{scale:t,velocity:i?Li.copy(i).multiplyScalar(.35):void 0,smoke:14,debris:!0}):a.events.emit(`explosion`,{position:e.clone(),scale:t}),a.crash?.applyBlast(e,n,r)}startB(e=!1){let t=this.ctx;if(!this.factory||!t.crash?.ready)return!1;let n=t.player,r=t.world.nextOverpass(n.s+120);if(r===null)return!1;let i=r-n.s,a=Math.max(250,n.speed*5.4);return!e&&(i>a||i<a*.72)||e&&(i>900||i<a*.72)?!1:(this.overpassS=r,this.bSide=n.d>0?1:-1,this.bVisual=this.factory.acquire(`tanker`,7+this.eventsDone),this.bVisual.setLights(0,0,0,!0),t.engine.scene.add(this.bVisual.object),this.bBody=null,this.bBroke=!1,this.bExploded=!1,this.bImpactAt=-1,this.bProgress=0,this.bEta0=i/Math.max(20,n.speed),this.release=t.traffic?t.traffic.reserve(r-70,r+80):null,this.active=`lastSecondEscape`,this.phase=`warned`,this.t=0,t.ui?.banner(this.bSide>0?`INCOMING — KEEP LEFT`:`INCOMING — KEEP RIGHT`,`warning`),t.audio?.play(`warning`),t.audio?.play(`horn`,{position:t.road.toWorld(r,0,tn,V),volume:.8}),t.events.emit(`cinematic`,{id:`lastSecondEscape`,phase:`warn`}),this.placeOverpassTruck(0),!0)}get bTargetD(){return this.bSide>0?(I[2]+I[3])/2:(I[0]+I[1])/2}placeOverpassTruck(e){let t=this.ctx,n=this.bVisual,r=t.road.frameAt(this.overpassS),i=this.bTargetD-this.bSide*42,a=i+(this.bTargetD-this.bSide*5-i)*e,o=M((e-.6)/.4,0,1)**2,s=-1.5-o*3.2;t.road.toWorld(this.overpassS+s,a,tn,n.object.position);let c=r.h+(this.bSide>0?Math.PI/2:-Math.PI/2),l=this.bSide*o*.5+Math.sin(this.t*9)*.04*o;n.object.rotation.set(0,-(c+l),0),n.setLights(+(e>.55),0,this.clock,!0)}updateB(e){let t=this.ctx,n=t.player,r=(this.overpassS-11-n.s)/Math.max(18,n.speed);if(!this.bBroke){let n=1-M((r-2)/Math.max(.5,this.bEta0-2),0,1);this.bProgress=Math.min(1,Math.max(this.bProgress+e*Math.min(.07,.75/this.bEta0),n)),this.placeOverpassTruck(this.bProgress),this.bProgress>.7&&Math.random()<e*30&&(V.copy(this.bVisual.object.position),V.y+=.3,t.vfx?.sparks(V,Ii.set(0,1,0),6,6)),this.bProgress>=1&&this.breakThrough();return}let i=this.bBody;if(i&&!this.bExploded&&(i.position.y-Math.min(i.halfExtents.x,i.halfExtents.y)<.9||this.clock-this.bImpactAt>2.2)&&(this.bExploded=!0,V.copy(i.position),V.y=Math.max(1,V.y),this.explodeAt(V,2.4,11,30,i.linvel),t.weather?.splash(V,2.5),i.burning=!0,this.bVisual.setCharred(1),t.vfx&&this.fires.push(t.vfx.attachFire(i,2.1,50)),t.events.emit(`cinematic`,{id:`lastSecondEscape`,phase:`climax`,position:V.clone()}),t.ui?.banner(null),this.bImpactAt=this.clock),n.alive&&n.s>this.overpassS+14){let e=!this.bExploded||this.clock-this.bImpactAt<2.6;this.score.bonus(e?`LAST-SECOND ESCAPE`:`ESCAPED THE WRECK`,e?4e3:1500),t.audio?.play(`bonus`),e&&(this.slowMo=.9),this.end(`lastSecondEscape`,e?`escaped-tight`:`escaped`)}else this.t>Math.max(28,this.bEta0*1.4+8)&&this.end(`lastSecondEscape`,`timeout`)}breakThrough(){let e=this.ctx,t=this.bVisual;this.bBroke=!0,Dr(this.overpassS,this.bSide),this.bImpactAt=this.clock;let n=e.road.frameAt(this.overpassS),r=t.def;zi.set(r.width/2,r.height/2,r.length/2),V.copy(t.object.position),V.y+=r.height/2,Ri.copy(t.object.quaternion),Ii.set(n.rx*this.bSide*4.5-n.tx*5,1,n.rz*this.bSide*4.5-n.tz*5),Li.set(-n.rx*1*this.bSide,-1.15*this.bSide,-n.rz*1*this.bSide),this.bBody=e.crash.addBox(t.object,zi,r.mass,V,Ri,Ii,Li,`director`,r.height/2),this.loose.push({visual:t,body:this.bBody}),V.copy(t.object.position),V.y=tn+.8,e.vfx?.sparks(V,Ii.set(-n.tx,.3,-n.tz),140,18),e.vfx?.debris(V,Ii.set(-n.tx*9,3,-n.tz*9),22),e.vfx?.smokePuff(V,Ii.set(-n.tx*4,2,-n.tz*4),2.2),e.audio?.play(`crashHeavy`,{position:V}),e.audio?.play(`glass`,{position:V,delay:.1}),e.events.emit(`cinematic`,{id:`lastSecondEscape`,phase:`start`,position:V.clone()}),e.events.emit(`collision`,{kind:`debris`,position:V.clone(),normal:new T(0,1,0),relSpeed:10,intensity:.45,fatal:!1})}pile=[];pileProj={s:0,d:0};keepLaneOpen(e){let t=this.ctx.crash;if(!t||t.bodies.length===0)return;let n=this.ctx.road,r=this.ctx.player,i=this.pile,a=0;for(let e of t.bodies){if(e.owner===`player`||e.mass<600||e.position.y-Math.max(e.halfExtents.x,e.halfExtents.y)>2.5)continue;let t=n.project(e.position.x,e.position.z,r.s,this.pileProj);if(t.s<r.s-80||t.s>r.s+450)continue;let o=n.frameAt(t.s),s=e.quaternion,c=-2*(s.x*s.z+s.w*s.y),l=-(1-2*(s.x*s.x+s.y*s.y)),u=Math.hypot(c,l)||1,d=(c*o.tx+l*o.tz)/u,f=(c*o.rx+l*o.rz)/u,p=Math.max(e.halfExtents.x,e.halfExtents.y)*Math.abs(d)+e.halfExtents.z*Math.abs(f)+.3;if(t.d+p<-8.7||t.d-p>10.4)continue;let m=i[a];m||i.push(m={body:e,s:0,d:0,lo:0,hi:0,ax:1,ay:0,wx:0,wz:0,hl:0}),m.body=e,m.s=t.s,m.d=t.d,m.lo=t.d-p,m.hi=t.d+p,m.ax=d,m.ay=f,m.wx=c/u,m.wz=l/u,m.hl=e.halfExtents.z,a++}for(let e=1;e<a;e++){let t=i[e],n=e-1;for(;n>=0&&i[n].s>t.s;)i[n+1]=i[n],n--;i[n+1]=t}let o=0,s=0;this.active===`chainReaction`&&(this.phase===`running`||this.phase===`aftermath`)?(o=-1,s=this.tankerS):this.active===`lastSecondEscape`&&this.bBroke&&(o=-this.bSide,s=this.overpassS);for(let r=0;r<a;){let c=r+1;for(;c<a&&i[c].s-i[c-1].s<Xi;)c++;let l=0,u=0;for(let e=r;e<c;e++){let t=i[e];l=Math.max(l,qi-t.lo),u=Math.max(u,Math.min(t.hi,Yi)-Math.max(t.lo,Ji))}let d=o!==0&&i[r].s-150<s&&i[c-1].s+150>s?o:l<=.05||u<=.05?0:l<=u?-1:1;if(d!==0)for(let a=r;a<c;a++){let r=i[a],o,s;if(d<0?(o=qi-r.lo,s=1):(o=Math.min(r.hi,Yi)-Math.max(r.lo,Ji),s=r.d>I[3]+1.2?1:-1),o<=.05)continue;let c=n.frameAt(r.s),l=Math.abs(r.ay),u=r.ay*s<0?1:-1,f=u*r.ax>=0?1:-1,p=M(9.5+o*3,0,15)*e*r.body.mass,m=p*s*(1-.5*l),h=p*f*l;Ii.set(c.rx*m+c.tx*h,0,c.rz*m+c.tz*h),V.copy(r.body.position),V.x+=r.wx*r.hl*u*l,V.z+=r.wz*r.hl*u*l,t.applyImpulse(r.body,Ii,V)}r=c}}update(e,t){this.clock+=e,this.t+=e;for(let e=this.timers.length-1;e>=0;e--)if(this.timers[e].at<=this.clock){let t=this.timers[e].fn;this.timers.splice(e,1),t()}if(this.slowMo>0&&(this.slowMo=Math.max(0,this.slowMo-e/.35)),this.keepLaneOpen(e),this.phase===`idle`){if(this.cooldown-=e,this.cooldown>0||!this.ctx.player.alive)return;let n=this.lastWasA&&t>40;if(n&&this.startB()){this.lastWasA=!1;return}(!n||this.cooldown<-22)&&(this.startA()?this.lastWasA=!0:this.cooldown=Math.max(this.cooldown,1.5))}else this.active===`chainReaction`?this.updateA(e):this.active===`lastSecondEscape`&&this.updateB(e)}cleanup(e){for(let t=this.loose.length-1;t>=0;t--){let n=this.loose[t];this.ctx.road.project(n.body.position.x,n.body.position.z,e).s<e-170&&(this.ctx.crash?.remove(n.body),n.visual.object.removeFromParent(),this.factory?.release(n.visual),this.loose.splice(t,1))}}},Qi={mass:1650,yawInertiaIndex:1.05,length:4.6,width:1.95,height:1.25,wheelBase:2.7,trackFront:1.64,trackRear:1.62,wheelRadius:.345,cgHeight:.48,idleRpm:900,redlineRpm:8200,limiterRpm:8400,torqueCurve:[[0,380],[1e3,430],[2e3,590],[3e3,700],[4500,740],[6e3,715],[7200,650],[8200,560],[8600,420]],engineBrake0:45,engineBrakePerRpm:.016,gearRatios:[3.3,2.25,1.72,1.4,1.17,.99,.86],reverseRatio:3.1,finalDrive:3.45,drivetrainEfficiency:.9,frontDriveShare:.22,shiftUpRpm:8e3,kickdownRpm:7300,shiftTime:.12,shiftInterval:.32,launchRpm:4200,mu:1.15,loadSensitivity:.12,tyreBFront:12,tyreBRear:14.5,tyreC:1.45,tyreE:.3,rollStiffnessFront:.56,brakeForce:23e3,brakeBiasFront:.62,absLimit:.96,tcLimit:.86,handbrakeLong:.3,handbrakeRearGripLow:.55,handbrakeRearGripHigh:.65,handbrakeSteerBoost:2,airDensity:1.225,dragArea:1.25,downforceArea:.5,downforceFront:.45,rollingResistance:.013,maxSteerLock:.6,steerTargetLatG:.97,steerRateLow:5,steerRateHigh:3.4,steerReturnRate:7,escOversteer:3,escUndersteer:.6,escHandbrake:1,countersteerGain:.75,slipRecoveryGain:1.6,headingHoldGain:1.6,laneTapMax:.65,nitroForceBoost:.45,nitroBoostAccel:6,nitroBoostFadeStart:70,nitroBoostFadeSpeed:95,nitroDuration:4,nitroRefillTime:25,nitroRefillDelay:.8,reverseMaxSpeed:9.5,maxSpeed:99,pitchPerG:.032,rollPerG:.048,attitudeFreq:1.5,attitudeDamping:.55,heavePerKN:.006};function $i(e){return{length:e.length,width:e.width,height:e.height,wheelBase:e.wheelBase,trackFront:e.trackFront,trackRear:e.trackRear,wheelRadius:e.wheelRadius,frontAxle:e.wheelBase/2,rearAxle:e.wheelBase/2,cgHeight:e.cgHeight,mass:e.mass}}function ea(e,t){let n=e.torqueCurve;if(t<=n[0][0])return n[0][1];for(let e=1;e<n.length;e++)if(t<=n[e][0]){let[r,i]=n[e-1],[a,o]=n[e];return i+(o-i)*(t-r)/(a-r)}return n[n.length-1][1]}var ta=9.81,na=60/rt,ra=1/240,ia=0,aa=1,oa=2,sa=class{params;dims;x=0;z=0;heading=0;vx=0;vz=0;yawRate=0;speed=0;lateralSpeed=0;rpm=900;gear=1;steerAngle=0;throttle=0;brake=0;handbrake=!1;nitro01=1;nitroActive=!1;accelLong=0;accelLat=0;wheelSkid=[0,0,0,0];wheelSpin=[0,0,0,0];suspension=[0,0,0,0];bodyPitch=0;bodyRoll=0;shifted=!1;L=2.7;a=1.35;b=1.35;Iz=3e3;fzStaticF=0;fzStaticR=0;alphaPeakF=.15;alphaPeakR=.13;kUs=.001;steerState=0;axLT=0;ayLT=0;shiftTimer=0;gearTimer=1;reverseTimer=0;nitroIdle=10;nitroLatch=!1;pitchVel=0;rollVel=0;hbAmt=0;hbOff=10;holdAmt=0;laneMode=ia;laneRef=0;laneHold=0;laneRet=0;prevRoadHeading=NaN;roadRate=0;rearSpin=0;frontSpin=0;alphaF=0;alphaR=0;absF=0;fzW=[0,0,0,0];constructor(e){this.params={...Qi,...e??{}},this.dims=$i(this.params),this.derive(),this.reset(0,0,0,0)}setDims(e){Object.assign(this.dims,e),this.derive()}derive(){let e=this.dims,t=this.params;this.a=Math.max(.5,e.frontAxle),this.b=Math.max(.5,e.rearAxle),this.L=this.a+this.b,this.Iz=e.mass*this.a*this.b*t.yawInertiaIndex,this.fzStaticF=e.mass*ta*this.b/this.L,this.fzStaticR=e.mass*ta*this.a/this.L,this.alphaPeakF=this.findPeak(t.tyreBFront),this.alphaPeakR=this.findPeak(t.tyreBRear),this.kUs=Math.max(0,(1/t.tyreBFront-1/t.tyreBRear)/(t.tyreC*t.mu*ta))}mf(e,t){let n=this.params,r=t*e;return Math.sin(n.tyreC*Math.atan(r-n.tyreE*(r-Math.atan(r))))}findPeak(e){let t=0,n=.1;for(let r=1;r<=400;r++){let i=r*.001,a=this.mf(i,e);a>t&&(t=a,n=i)}return n}invMf(e,t,n){if(e<=0)return 0;if(e>=.999)return n;let r=0,i=n;for(let n=0;n<24;n++){let n=.5*(r+i);this.mf(n,t)<e?r=n:i=n}return .5*(r+i)}axleGrip(e,t,n){let r=this.params,i=n*.5,a=Math.max(0,e*.5+t),o=Math.max(0,e*.5-t),s=M(1-r.loadSensitivity*(a/i-1),.55,1.25),c=M(1-r.loadSensitivity*(o/i-1),.55,1.25);return r.mu*(s*a+c*o)}maxSteerFor(e,t){let n=this.params,r=this.dims.mass,i=Math.max(e,.5),a=n.steerTargetLatG*ta*Math.min(1,t),o=this.L*a/(i*i);if(o>=n.maxSteerLock)return n.maxSteerLock;let s=.5*n.airDensity*n.downforceArea*i*i,c=this.dims.cgHeight,l=r*a*c/this.dims.trackFront*n.rollStiffnessFront,u=r*a*c/this.dims.trackRear*(1-n.rollStiffnessFront),d=this.axleGrip(this.fzStaticF+s*n.downforceFront,l,this.fzStaticF)*t,f=this.axleGrip(this.fzStaticR+s*(1-n.downforceFront),u,this.fzStaticR)*t,p=r*(this.b/this.L)*a/d,m=r*(this.a/this.L)*a/f,h=this.invMf(p,n.tyreBFront,this.alphaPeakF),g=this.invMf(m,n.tyreBRear,this.alphaPeakR);return Math.min(n.maxSteerLock,Math.max(.002,o+h-g))}wheelRpmFor(e,t){let n=this.params,r=e>0?n.gearRatios[e-1]:e<0?n.reverseRatio:0;return t/this.dims.wheelRadius*r*n.finalDrive*na}reset(e,t,n,r){this.x=e,this.z=t,this.heading=n,this.vx=Math.sin(n)*r,this.vz=-Math.cos(n)*r,this.yawRate=0,this.speed=r,this.lateralSpeed=0,this.steerState=0,this.steerAngle=0,this.throttle=0,this.brake=0,this.handbrake=!1,this.nitro01=1,this.nitroActive=!1,this.nitroIdle=10,this.nitroLatch=!1,this.accelLong=0,this.accelLat=0,this.axLT=0,this.ayLT=0,this.bodyPitch=0,this.bodyRoll=0,this.pitchVel=0,this.rollVel=0,this.hbAmt=0,this.hbOff=10,this.holdAmt=0,this.laneMode=ia,this.laneRef=n,this.prevRoadHeading=NaN,this.roadRate=0,this.rearSpin=0,this.frontSpin=0,this.shiftTimer=0,this.gearTimer=1,this.reverseTimer=0,this.shifted=!1;for(let e=0;e<4;e++)this.wheelSkid[e]=0,this.suspension[e]=0;let i=Math.abs(r),a=1;for(;a<this.params.gearRatios.length&&this.wheelRpmFor(a,i)>6500;)a++;this.gear=r<-.5?-1:a,this.rpm=Math.max(this.params.idleRpm,this.wheelRpmFor(this.gear,i))}applyImpulse(e,t,n){this.vx+=e,this.vz+=t,this.yawRate+=n,this.laneMode=ia,this.holdAmt=0,this.updateCarFrame()}addNitro(e){this.nitro01=it(this.nitro01+e)}step(e,t,n){if(this.shifted=!1,!(e>0))return;if(n.roadHeading!==void 0){if(Number.isFinite(this.prevRoadHeading)){let t=at(n.roadHeading-this.prevRoadHeading);this.roadRate=Math.abs(t)<.3?t/e:0}this.prevRoadHeading=n.roadHeading}else this.prevRoadHeading=NaN,this.roadRate=0;let r=Math.max(1,Math.ceil(e/ra-1e-6)),i=e/r;for(let e=0;e<r;e++)this.substep(i,t,n)}writeState(e){let t=this.dims;e.position.set(this.x,0,this.z),e.quaternion.set(0,Math.sin(-this.heading*.5),0,Math.cos(-this.heading*.5)),e.velocity.set(this.vx,0,this.vz),e.heading=this.heading,e.yawRate=this.yawRate,e.speed=this.speed,e.speedKmh=this.speed*3.6,e.lateralSpeed=this.lateralSpeed,e.throttle=this.throttle,e.brake=this.brake,e.steerAngle=this.steerAngle,e.handbrake=this.handbrake,e.rpm=this.rpm,e.rpm01=it(this.rpm/this.params.redlineRpm),e.gear=this.gear,e.nitro01=this.nitro01,e.nitroActive=this.nitroActive,e.accelLong=this.accelLong,e.accelLat=this.accelLat,e.bodyPitch=this.bodyPitch,e.bodyRoll=this.bodyRoll;let n=Math.sin(this.heading),r=Math.cos(this.heading);for(let i=0;i<4;i++){e.wheelSkid[i]=this.wheelSkid[i],e.wheelSpin[i]=this.wheelSpin[i],e.suspension[i]=this.suspension[i];let a=i<2?t.frontAxle:-t.rearAxle,o=(i<2?t.trackFront:t.trackRear)*.5,s=i%2==0?-o:o;e.wheelContacts[i].set(this.x+n*a+r*s,0,this.z-r*a+n*s)}e.dims=this.dims}updateCarFrame(){let e=Math.sin(this.heading),t=Math.cos(this.heading);this.speed=this.vx*e-this.vz*t,this.lateralSpeed=this.vx*t+this.vz*e}substep(e,t,n){let r=this.params,i=this.dims,a=i.mass,o=i.wheelRadius,s=M(Number.isFinite(n.grip)?n.grip:1,.05,2);this.updateCarFrame();let c=this.speed,l=this.lateralSpeed,u=this.yawRate,d=Math.abs(c),f=Math.hypot(c,l),p=it(t.throttle||0),m=it(t.brake||0),h=!!t.handbrake,g,_;this.gear===-1?(g=m,_=p,p>.05&&c>-.6&&this.setGear(1,0)):(g=p,_=m,m>.1&&p<.05&&d<.6?this.reverseTimer+=e:this.reverseTimer=0,this.reverseTimer>.2&&(this.reverseTimer=0,this.setGear(-1,0),g=m,_=0)),this.throttle=g,this.brake=_,this.handbrake=h,this.hbAmt=ot(this.hbAmt,+!!h,e*(h?10:3)),this.hbOff=h?0:this.hbOff+e;let v=this.hbAmt,y=M(t.steer||0,-1,1),b=d*3.6,x=N(r.steerRateLow,r.steerRateHigh,P(20,220,b)),S=Math.abs(y)<Math.abs(this.steerState)||y*this.steerState<0;this.steerState=ot(this.steerState,y,(S?r.steerReturnRate:x)*e);let C=Math.min(r.maxSteerLock,this.maxSteerFor(d,s)*N(1,r.handbrakeSteerBoost,v)),w=this.steerState*C,T=f>1&&c>0?Math.atan2(l,c):0,E=P(3,8,c),D=r.countersteerGain*T*P(.035,.12,Math.abs(T))*(1-.75*v)*E,ee=Math.abs(y)>.05,O=c>14&&!h&&this.hbOff>1.2&&Math.abs(T)<.12,k=0,te=!1;if(n.roadHeading!==void 0){this.laneMode=ia;let e=at(n.roadHeading-this.heading);!ee&&O&&Math.abs(e)<.21&&(te=!0,k=this.roadRate+r.headingHoldGain*e)}else switch(this.laneMode){case ia:ee&&O&&(this.laneMode=aa,this.laneRef=this.heading,this.laneHold=0);break;case aa:ee?(this.laneHold+=e,(this.laneHold>r.laneTapMax||!O)&&(this.laneMode=ia)):(this.laneMode=oa,this.laneRet=0);break;case oa:{this.laneRet+=e;let t=at(this.laneRef-this.heading);ee?this.laneMode=aa:!O||this.laneRet>3||Math.abs(t)>.35||Math.abs(t)<.002&&Math.abs(u)<.004?this.laneMode=ia:(te=!0,k=r.headingHoldGain*t);break}}this.holdAmt=ot(this.holdAmt,+!!te,e*(te?4:8));let ne=Math.max(d,1),re=this.L+this.kUs*c*c,ie=this.holdAmt*M(k*re/ne,-C,C),ae=M(w+D+ie,-r.maxSteerLock,r.maxSteerLock);this.steerAngle=ae;let oe=.5*r.airDensity*f*f*r.downforceArea,se=i.cgHeight,ce=a*this.axLT*se/this.L,le=Math.max(.1*this.fzStaticF,this.fzStaticF+oe*r.downforceFront-ce),ue=Math.max(.1*this.fzStaticR,this.fzStaticR+oe*(1-r.downforceFront)+ce),de=a*this.ayLT*se/i.trackFront*r.rollStiffnessFront,fe=a*this.ayLT*se/i.trackRear*(1-r.rollStiffnessFront),pe=this.axleGrip(le,de,this.fzStaticF)*s,A=this.axleGrip(ue,fe,this.fzStaticR)*s;this.fzW[0]=Math.max(0,le*.5+de),this.fzW[1]=Math.max(0,le*.5-de),this.fzW[2]=Math.max(0,ue*.5+fe),this.fzW[3]=Math.max(0,ue*.5-fe),this.gearTimer+=e,this.shiftTimer>0&&(this.shiftTimer-=e);let me=r.gearRatios.length;if(this.gear>=1&&this.gearTimer>r.shiftInterval){let e=N(3800,r.shiftUpRpm,g),t=g>.05?N(2600,r.kickdownRpm,g*g):_>.1?3200:1900;this.gear<me&&this.wheelRpmFor(this.gear,d)>e&&!h?this.setGear(this.gear+1,r.shiftTime):this.gear>1&&this.wheelRpmFor(this.gear-1,d)<t&&this.setGear(this.gear-1,r.shiftTime*.6)}let he=this.gear,ge=(he>0?r.gearRatios[he-1]:he<0?r.reverseRatio:0)*r.finalDrive,_e=d/o*ge*na,ve=he===1||he===-1?N(r.idleRpm,r.launchRpm,g):r.idleRpm,ye=Math.min(r.limiterRpm+60,Math.max(_e,ve,r.idleRpm)),be=0;g>.001&&he!==0&&(be=ea(r,ye)*g,_e>=r.limiterRpm&&(be=0),this.shiftTimer>0&&(be*=.15),he===-1&&(be*=it((r.reverseMaxSpeed+c)/1.5)));let xe=be*ge*r.drivetrainEfficiency/o;t.nitro||(this.nitroLatch=!1);let Se=!!t.nitro&&!this.nitroLatch&&he>0&&g>.1;this.nitroActive=Se&&(this.nitroActive?this.nitro01>0:this.nitro01>.05);let Ce=0;if(this.nitroActive){let t=it((r.nitroBoostFadeSpeed-d)/(r.nitroBoostFadeSpeed-r.nitroBoostFadeStart));xe*=1+r.nitroForceBoost,Ce=a*r.nitroBoostAccel*t*g*(this.shiftTimer>0?.5:1),this.nitro01-e/r.nitroDuration<=0&&(this.nitroLatch=!0),this.nitro01=Math.max(0,this.nitro01-e/r.nitroDuration),this.nitroIdle=0}else this.nitroIdle+=e,this.nitroIdle>r.nitroRefillDelay&&(this.nitro01=Math.min(1,this.nitro01+e/r.nitroRefillTime));let we=he<0?-1:1,Te=0;he!==0&&_e>r.idleRpm*1.2&&g<.3&&(Te=(r.engineBrake0+r.engineBrakePerRpm*ye)*ge/o*(1-g/.3),this.shiftTimer>0&&(Te*=.3));let Ee=r.frontDriveShare,De=xe*Ee,Oe=xe*(1-Ee)*(1-v),ke=r.tcLimit*pe,Ae=r.tcLimit*A,je=Math.min(De,ke),Me=Math.min(Oe,Ae);this.frontSpin=De>ke?it((De-ke)/(.5*pe)):0,this.rearSpin=Oe>Ae?it((Oe-Ae)/(.5*A)):0;let Ne=_*r.brakeForce,Pe=Ne*r.brakeBiasFront,Fe=Ne*(1-r.brakeBiasFront),Ie=g<.02&&d<2.5?a*.9:0,Le=r.rollingResistance*(le+ue),Re=r.absLimit*pe,ze=r.absLimit*A;this.absF=Pe>1?it(Pe/Re):0;let Be=Math.min(Pe,Re)+Te*Ee+Le*.5+Ie*.5,Ve=Math.min(Fe+r.handbrakeLong*A*v,v>.5?A:ze)+Te*(1-Ee)+Le*.5+Ie*.5;Be=Math.min(Be,pe),Ve=Math.min(Ve,A);let He=c>0?1:c<0?-1:0,Ue=M(we*je-He*Be,-pe,pe),We=M(we*Me-He*Ve,-A,A),j=Math.sqrt(Math.max(0,1-(Ue/pe)**2)),Ge=Math.sqrt(Math.max(0,1-(We/A)**2)),Ke=Math.cos(ae),qe=Math.sin(ae),Je=l+this.a*u,Ye=c*Ke+Je*qe,Xe=-c*qe+Je*Ke,Ze=Math.atan2(Xe,Math.max(Math.abs(Ye),1.5)),Qe=l-this.b*u,$e=Math.atan2(Qe,Math.max(d,1.5));this.alphaF=Ze,this.alphaR=$e;let et=N(1,N(r.handbrakeRearGripLow,r.handbrakeRearGripHigh,P(60,220,b)),v),tt=-this.mf(Ze,r.tyreBFront)*pe*j,nt=-this.mf($e,r.tyreBRear)*A*Ge*et,rt=Ue*Ke-tt*qe,st=Ue*qe+tt*Ke,ct=.5*r.airDensity*r.dragArea*f,lt=rt+We-ct*c+Ce,ut=st+nt-ct*l,dt=c*(w+ie)/re,ft=r.steerTargetLatG*ta*1.1/ne;dt=M(dt,-ft,ft),this.holdAmt>0&&(dt=N(dt,k,this.holdAmt)),dt+=r.slipRecoveryGain*T*P(.05,.15,Math.abs(T))*(1-v)*E;let pt=-((u*dt<0||Math.abs(u)>Math.abs(dt)?r.escOversteer:r.escUndersteer)*N(1,r.escHandbrake,v)*P(2,8,d))*this.Iz*(u-dt),mt=this.a*st-this.b*nt+pt,ht=lt/a,gt=ut/a,_t=c+(ht+l*u)*e,vt=l+(gt-c*u)*e,yt=u+mt/this.Iz*e;c!==0&&_t*c<0&&(we*Math.sign(_t)>0&&je+Me>Be+Ve||(_t=0));let bt=1-P(.8,4.5,Math.abs(_t));if(bt>0){let e=_t*Math.tan(ae)/this.L;yt=N(yt,e,bt),vt=N(vt,this.b*e,bt)}Math.abs(_t)<.05&&Math.abs(vt)<.05&&g<.01&&(_t=0,vt=0,yt=0);let xt=Math.hypot(_t,vt);if(xt>r.maxSpeed){let e=r.maxSpeed/xt;_t*=e,vt*=e}Number.isFinite(_t)&&Number.isFinite(vt)&&Number.isFinite(yt)||(_t=0,vt=0,yt=0),this.yawRate=yt,this.heading=at(this.heading+yt*e);let St=Math.sin(this.heading),Ct=Math.cos(this.heading);this.vx=_t*St+vt*Ct,this.vz=-_t*Ct+vt*St,this.x+=this.vx*e,this.z+=this.vz*e,this.speed=_t,this.lateralSpeed=vt;let wt=1-bt;this.axLT=F(this.axLT,ht*wt,14,e),this.ayLT=F(this.ayLT,gt*wt,14,e),this.accelLong=F(this.accelLong,ht*wt/ta,9,e),this.accelLat=F(this.accelLat,gt*wt/ta,9,e);let Tt=this.rearSpin*1600*(he===1||he===2?1:.4),Et=Math.min(r.limiterRpm+60,ye+Tt);this.rpm=F(this.rpm,Et,28,e),this.updateAttitude(e,oe),this.updateWheels(e,_t,f,v,pe,A)}setGear(e,t){e!==this.gear&&(this.gear=e,this.shiftTimer=t,this.gearTimer=0,this.shifted=!0)}updateAttitude(e,t){let n=this.params,r=rt*n.attitudeFreq,i=2*n.attitudeDamping*r,a=this.axLT/ta*n.pitchPerG,o=-(this.ayLT/ta)*n.rollPerG;this.pitchVel+=(r*r*(a-this.bodyPitch)-i*this.pitchVel)*e,this.bodyPitch+=this.pitchVel*e,this.rollVel+=(r*r*(o-this.bodyRoll)-i*this.rollVel)*e,this.bodyRoll+=this.rollVel*e;let s=t/1e3*n.heavePerKN,c=this.dims;for(let e=0;e<4;e++){let t=e<2?c.frontAxle:-c.rearAxle,n=(e<2?c.trackFront:c.trackRear)*.5,r=e%2==0?-n:n;this.suspension[e]=s-this.bodyPitch*t+this.bodyRoll*r}}updateWheels(e,t,n,r,i,a){let o=this.params,s=this.dims.wheelRadius,c=t/s,l=r>.5&&Math.abs(t)>.5?0:t/s*(1+this.rearSpin*2.5)+(t>=0?1:-1)*this.rearSpin*25,u=c*(1+this.frontSpin*1.5);for(let t=0;t<4;t++){let n=t<2?u:l;this.wheelSpin[t]=(this.wheelSpin[t]+n*e)%rt}let d=P(1,5,n),f=P(.75,1.25,Math.abs(this.alphaF)/this.alphaPeakF)*d,p=P(.75,1.25,Math.abs(this.alphaR)/this.alphaPeakR)*d,m=r*P(1,6,Math.abs(t)),h=P(.85,1,this.absF)*.45*d,g=it(Math.max(f,this.frontSpin,h)),_=it(Math.max(p,this.rearSpin,m,h*.8)),v=Math.max(1,i/o.mu/2),y=Math.max(1,a/o.mu/2);for(let t=0;t<4;t++){let n=it((t<2?g:_)*(.75+.25*(this.fzW[t]/(t<2?v:y))));this.wheelSkid[t]=F(this.wheelSkid[t],n,20,e)}}};function ca(e,t,n,r,i,a){return e.x=t,e.z=n,e.hw=i,e.hl=a,e.sin=Math.sin(r),e.cos=Math.cos(r),e}var la=()=>({x:0,z:0,hw:1,hl:2,sin:0,cos:1});function ua(e,t,n){let r=t.x-e.x,i=t.z-e.z,a=e.hw+e.hl,o=t.hw+t.hl;if(r*r+i*i>(a+o)*(a+o))return!1;let s=1/0,c=0,l=0;for(let n=0;n<4;n++){let a=n<2?e:t,o=n%2==0?a.cos:a.sin,u=n%2==0?a.sin:-a.cos,d=r*o+i*u,f=e.hw*Math.abs(o*e.cos+u*e.sin)+e.hl*Math.abs(o*e.sin-u*e.cos)+(t.hw*Math.abs(o*t.cos+u*t.sin)+t.hl*Math.abs(o*t.sin-u*t.cos))-Math.abs(d);if(f<=0)return!1;if(f<s){s=f;let e=d>=0?1:-1;c=o*e,l=u*e}}n.nx=c,n.nz=l,n.depth=s;let u=e.hw*Math.abs(c*e.cos+l*e.sin)+e.hl*Math.abs(c*e.sin-l*e.cos),d=-l,f=c,p=Math.max(-1.2,Math.min(1.2,(r*d+i*f)*.5));return n.px=e.x+c*(u-s*.5)+d*p,n.pz=e.z+l*(u-s*.5)+f*p,!0}var da=11.5,fa=9.5,pa=15,ma=1.2,ha=new T,ga=new T,_a=new T,va=new T,ya=new T,ba=new ke,xa=new T,Sa=new T,Ca=new T,wa={heading:0,hw:0,hl:0};function Ta(e,t,n=wa){Sa.set(1,0,0).applyQuaternion(e),Ca.set(0,1,0).applyQuaternion(e),xa.set(0,0,-1).applyQuaternion(e);let r=Math.abs(Sa.y),i=Math.abs(Ca.y),a=Math.abs(xa.y),o=xa,s=t.z,c=Sa,l=t.x;a>=r&&a>=i?(o=Ca,s=t.y):r>i&&(c=Ca,l=t.y);let u=s>=l?o:c;return n.heading=Math.atan2(u.x,-u.z),n.hl=Math.max(s,l),n.hw=Math.min(s,l),n}var Ea=class{ctx;sim=new sa;state;scrape=0;crashInfo=null;onCrash=null;body=null;dummy=new De;obb=la();other=la();contact={nx:0,nz:0,depth:0,px:0,pz:0};hitCooldown=0;sparkTimer=0;lastNitro=!1;grace=0;constructor(e){this.ctx=e,this.state=e.player,this.sim.setDims(this.state.dims)}reset(e,t,n){let r=this.state,i=this.ctx.road.frameAt(e);this.sim.setDims(r.dims),this.sim.reset(i.x+i.rx*t,i.z+i.rz*t,i.h,n),r.s=e,r.d=t,r.relHeading=0,r.damage=0,r.alive=!0,r.wrecked=!1,this.body=null,this.crashInfo=null,this.scrape=0,this.hitCooldown=0,this.grace=1.5,this.sim.writeState(r)}step(e,t){let n=this.state;if(!n.alive)return;let r=this.ctx,i=this.sim,a=r.road,o=a.headingAt(n.s);i.step(e,t,{grip:1,roadHeading:o}),this.hitCooldown=Math.max(0,this.hitCooldown-e),this.grace=Math.max(0,this.grace-e),this.scrape=Math.max(0,this.scrape-e*4);let s=a.project(i.x,i.z,n.s);n.s=s.s,n.d=s.d;let c=a.frameAt(s.s);n.relHeading=at(i.heading-c.h),this.collideBarriers(e,c.rx,c.rz,c.tx,c.tz),n.alive&&this.collideVehicles(),n.alive&&n.damage>=1&&this.crash(`TOTALLED`,null,ha.set(i.x,.5,i.z),ga.set(0,0,0),null),i.nitroActive!==this.lastNitro&&(this.lastNitro=i.nitroActive,r.events.emit(`nitro`,{active:i.nitroActive})),i.writeState(n)}collideBarriers(e,t,n,r,i){let a=this.state,o=this.sim,s=a.dims.width*.5,c=a.dims.length*.5,l=s*Math.abs(Math.cos(a.relHeading))+c*Math.abs(Math.sin(a.relHeading)),u=0,d=0;if(a.d+l>10.4?(u=1,d=a.d+l-zt):a.d-l<-8.7&&(u=-1,d=Rt-(a.d-l)),u===0)return;o.x-=u*t*d,o.z-=u*n*d,a.d-=u*d;let f=o.vx*t+o.vz*n,p=o.vx*r+o.vz*i,m=f*u;if(ha.set(o.x+t*u*l+r*c*.6*Math.sign(p||1),.45,o.z+n*u*l+i*c*.6*Math.sign(p||1)),ga.set(-t*u,0,-n*u),m>0){if(m>pa&&this.grace<=0){this.crash(`SLAMMED INTO THE BARRIER`,null,ha,ga,null);return}let e=-1.18*m*u,s=Math.min(Math.abs(p),m*.55)*Math.sign(p);if(o.applyImpulse(t*e-r*s,n*e-i*s,M(-a.relHeading*6,-2.5,2.5)),m>1.6&&this.hitCooldown<=0){this.hitCooldown=.3;let e=M(m/12,.15,1);this.grace<=0&&(a.damage=Math.min(1,a.damage+.03+(m/pa)**2*.75)),this.ctx.events.emit(`collision`,{kind:`barrier`,position:ha.clone(),normal:ga.clone(),relSpeed:m,intensity:e,fatal:!1,player:!0})}}let h=Math.abs(p);if(h>3){this.scrape=Math.max(this.scrape,M(h/45,.25,1)),this.grace<=0&&(a.damage=Math.min(1,a.damage+e*.035*M(h/40,.2,1.5)));let t=Math.min(h,e*5.5)*Math.sign(p);o.applyImpulse(-r*t,-i*t,M(-a.relHeading*2.5,-1,1)*e*20),this.sparkTimer-=e,this.sparkTimer<=0&&(this.sparkTimer=.035,_a.set(-r*Math.sign(p),.25,-i*Math.sign(p)).addScaledVector(ga,.35).normalize(),this.ctx.vfx?.sparks(ha,_a,5+Math.round(h/9),h*.45+4))}}collideVehicles(){let e=this.state,t=this.sim,n=this.ctx,r=ca(this.obb,t.x,t.z,t.heading,e.dims.width*.5-.04,e.dims.length*.5-.05),i=this.contact,a=n.traffic?.vehicles;if(a)for(let o=0;o<a.length;o++){let s=a[o];if(s.mode===`wreck`||Math.abs(s.s-e.s)>s.halfLength+e.dims.length||!ua(r,ca(this.other,s.position.x,s.position.z,s.heading,s.halfWidth,s.halfLength),i))continue;let c=Math.sin(s.heading)*s.speed,l=-Math.cos(s.heading)*s.speed,u=(t.vx-c)*i.nx+(t.vz-l)*i.nz;if(t.x-=i.nx*i.depth,t.z-=i.nz*i.depth,r.x=t.x,r.z=t.z,u<=0)continue;if(ha.set(i.px,.55,i.pz),ga.set(-i.nx,0,-i.nz),u>da&&this.grace<=0){let e=i.nx*r.sin-i.nz*r.cos,t=s.type===`semi`||s.type===`tanker`||s.type===`boxtruck`?`A TRUCK`:s.type===`van`?`A VAN`:`TRAFFIC`;this.crash(e>.7?`REAR-ENDED ${t}`:e<-.7?`HIT FROM BEHIND`:`COLLIDED WITH ${t}`,s,ha,ga,s);return}let d=s.def.mass/(s.def.mass+e.dims.mass),f=-1.2*u*Math.max(.55,d),p=i.px-t.x,m=i.pz-t.z,h=M((p*-i.nz-m*-i.nx)*u*.06,-1.6,1.6);t.applyImpulse(i.nx*f,i.nz*f,h),this.hitCooldown<=0&&u>ma&&(this.hitCooldown=.25,this.grace<=0&&(e.damage=Math.min(1,e.damage+.05+(u/da)**2*.5)),n.events.emit(`collision`,{kind:`traffic`,position:ha.clone(),normal:ga.clone(),relSpeed:u,intensity:M(u/10,.2,1),fatal:!1,player:!0})),u>6.5&&n.traffic?(_a.set(c+i.nx*u*.5,.6,l+i.nz*u*.5),va.set(0,(Math.random()-.5)*3,0),n.traffic.wreck(s,_a,va)):(s.braking=1,s.speed=Math.max(0,s.speed-u*.3))}let o=n.crash?.bodies;if(o)for(let a=0;a<o.length;a++){let s=o[a];if(s.owner===`player`||s.position.y-Math.max(s.halfExtents.y,.3)>1.5)continue;let c=s.position.x-t.x,l=s.position.z-t.z,u=Math.max(s.halfExtents.x,s.halfExtents.y,s.halfExtents.z)+e.dims.length;if(c*c+l*l>u*u)continue;let d=Ta(s.quaternion,s.halfExtents);if(!ua(r,ca(this.other,s.position.x,s.position.z,d.heading,d.hw,d.hl),i))continue;let f=(t.vx-s.linvel.x)*i.nx+(t.vz-s.linvel.z)*i.nz;if(t.x-=i.nx*i.depth,t.z-=i.nz*i.depth,r.x=t.x,r.z=t.z,f<=0)continue;ha.set(i.px,.55,i.pz),ga.set(-i.nx,0,-i.nz);let p=s.mass>600;if(p&&f>fa&&this.grace<=0){this.crash(s.burning?`DROVE INTO THE FIRE`:`HIT A WRECK`,s,ha,ga,null);return}let m=s.mass/(s.mass+e.dims.mass),h=-1.15*f*m;t.applyImpulse(i.nx*h,i.nz*h,M(((i.px-t.x)*-i.nz-(i.pz-t.z)*-i.nx)*f*.05,-1.4,1.4)),_a.set(i.nx,.15,i.nz).multiplyScalar(f*e.dims.mass*(1-m)*1.1),n.crash.applyImpulse(s,_a,ha),this.hitCooldown<=0&&f>ma&&(this.hitCooldown=.25,this.grace<=0&&(e.damage=Math.min(1,e.damage+(p?.06+(f/fa)**2*.5:.03))),n.events.emit(`collision`,{kind:p?`wreck`:`debris`,position:ha.clone(),normal:ga.clone(),relSpeed:f,intensity:M(f/10,.2,1),fatal:!1,player:!0}))}}crash(e,t,n,r,i){let a=this.state;if(!a.alive)return;let o=this.sim,s=this.ctx;a.alive=!1,a.wrecked=!0,a.damage=1,o.writeState(a);let c=Math.hypot(o.vx,o.vz),l=c,u=0,d=0,f=0;i?(u=Math.sin(i.heading)*i.speed,d=-Math.cos(i.heading)*i.speed,f=i.def.mass):t&&`linvel`in t?(u=t.linvel.x,d=t.linvel.z,f=t.mass):t===null&&r.lengthSq()>0&&(f=1e6);let p=a.dims.mass,m=f>0?p/(p+f):1,h=f>0?Math.max(m,.45):.9,g=o.vx*h+u*(1-h)+r.x*3,_=o.vz*h+d*(1-h)+r.z*3;if(s.crash?.ready){let e=a.dims.height*.5;ya.set(a.dims.width*.5,e*.92,a.dims.length*.5),ha.set(o.x,e+.08,o.z),ba.copy(a.quaternion),_a.set(g,2.2+Math.min(4,c*.05),_);let t=Math.random()<.5?-1:1,n=M(c/45,.35,1.6);va.set((Math.random()-.3)*3*n,t*(1.5+Math.random()*2.5)*n,t*(1+Math.random()*3)*n),this.dummy.position.copy(a.position),this.dummy.quaternion.copy(a.quaternion),this.body=s.crash.addBox(this.dummy,ya,p,ha,ba,_a,va,`player`,e+.08)}if(i&&s.traffic&&i.mode!==`wreck`){let e=p/(p+f);_a.set(u+(o.vx-u)*e*1.4,1.2,d+(o.vz-d)*e*1.4),va.set(0,(Math.random()-.5)*2.5,(Math.random()-.5)*.8),s.traffic.wreck(i,_a,va)}this.crashInfo={cause:e,speed:c,other:t,position:n.clone()},s.events.emit(`collision`,{kind:t&&`linvel`in t?`wreck`:i?`traffic`:`barrier`,position:n.clone(),normal:r.clone(),relSpeed:l,intensity:1,fatal:!0,player:!0}),this.onCrash?.(this.crashInfo)}updateWrecked(e){let t=this.state;if(this.body){t.position.copy(this.dummy.position),t.quaternion.copy(this.dummy.quaternion),t.velocity.copy(this.body.linvel);let e=this.body.linvel.length();t.speed=e,t.speedKmh=e*3.6;let n=this.ctx.road.project(t.position.x,t.position.z,t.s);t.s=n.s,t.d=n.d;for(let e=0;e<4;e++)t.wheelSkid[e]=0}else{let n=Math.exp(-e*1.5);t.velocity.multiplyScalar(n),t.position.addScaledVector(t.velocity,e),t.speed*=n,t.speedKmh=t.speed*3.6}t.throttle=0,t.brake=0,t.nitroActive=!1,t.rpm01=Math.max(.08,t.rpm01-e*.8)}get wreckBody(){return this.body}},Da=`nightshift.best`,Oa=4.5,ka=10,Aa=0;function ja(){try{let e=Number(localStorage.getItem(Da));return Number.isFinite(e)?Math.max(e,Aa):Aa}catch{return Aa}}function Ma(e){Aa=Math.max(Aa,Math.round(e));try{localStorage.setItem(Da,String(Math.round(e)))}catch{}}var Na=class{events;score=0;distance=0;topSpeedKmh=0;nearMisses=0;survivalTime=0;riskBonus=0;combo=1;bestCombo=1;comboTimer=0;track=new Map;speedRiskTimer=0;lastNearMissTime=-10;time=0;stamp=0;constructor(e){this.events=e}reset(){this.score=0,this.distance=0,this.topSpeedKmh=0,this.nearMisses=0,this.survivalTime=0,this.riskBonus=0,this.combo=1,this.bestCombo=1,this.comboTimer=0,this.track.clear(),this.speedRiskTimer=0,this.lastNearMissTime=-10,this.time=0}get comboTimer01(){return this.combo>1?M(this.comboTimer/Oa,0,1):0}award(e){let t=Math.round(e*this.combo);return this.score+=t,t}bonus(e,t){let n=this.award(t);this.riskBonus+=n,this.events.emit(`bonus`,{label:e,points:n})}update(e,t,n){this.time+=e,this.survivalTime+=e;let r=Math.max(0,t.speed)*e;this.distance+=r;let i=Math.abs(t.speedKmh);this.topSpeedKmh=Math.max(this.topSpeedKmh,i);let a=M((i-60)/100,0,3.2);this.score+=r*a*this.combo,this.combo>1&&(this.comboTimer-=e,this.comboTimer<=0&&(this.combo=1,this.comboTimer=0)),i>240?(this.speedRiskTimer+=e,this.speedRiskTimer>=5&&(this.speedRiskTimer=0,this.bonus(i>300?`RED LINE`:`HIGH SPEED`,i>300?600:300))):this.speedRiskTimer=Math.max(0,this.speedRiskTimer-e*2);let o=t.dims.width*.5,s=t.dims.length*.5,c=++this.stamp,l=0;for(let e of n){if(e.mode===`wreck`)continue;let n=e.s-t.s,r=this.track.get(e.id);r||(r={rel:n,minGap:1/0,overlapped:!1,stamp:c},this.track.set(e.id,r)),r.stamp=c;let a=Math.abs(n)<e.halfLength+s+.6,u=Math.abs(e.d-t.d)-e.halfWidth-o;if(a&&(r.overlapped=!0,u<r.minGap&&(r.minGap=u),u<1.4&&l++),r.rel>-(e.halfLength+s)&&n<=-(e.halfLength+s)&&r.overlapped&&!e.nearMissDone){let n=(t.speed-e.speed)*3.6;if(r.minGap>-.05&&r.minGap<1.25&&n>12&&i>90){e.nearMissDone=!0,this.nearMisses++;let n=(r.minGap<.45?450:250)*(1+M((i-150)/150,0,1.2))*(t.nitroActive?1.25:1);this.combo=this.time-this.lastNearMissTime<4.5||this.combo>1?Math.min(ka,this.combo+1):Math.max(this.combo,2),this.bestCombo=Math.max(this.bestCombo,this.combo),this.comboTimer=Oa,this.lastNearMissTime=this.time;let a=this.award(n);this.events.emit(`nearMiss`,{vehicleId:e.id,gap:r.minGap,speedKmh:i,points:a,side:e.d<t.d?-1:1,combo:this.combo})}r.overlapped=!1,r.minGap=1/0}r.rel=n}l>=2&&i>140&&this.time-this.lastThread>2&&(this.lastThread=this.time,this.bonus(`THREAD THE NEEDLE`,500));for(let e of this.track.keys())this.track.get(e).stamp!==c&&this.track.delete(e)}lastThread=-10;finish(e){let t=ja(),n=this.score>t;return n&&Ma(this.score),{score:Math.round(this.score),distance:this.distance,topSpeedKmh:this.topSpeedKmh,nearMisses:this.nearMisses,survivalTime:this.survivalTime,riskBonus:Math.round(this.riskBonus),bestCombo:this.bestCombo,bestScore:Math.round(Math.max(t,this.score)),isNewBest:n,cause:e}}},Pa=1/120,Fa=20,Ia=1.85,La=33,Ra=24,za=8.85,Ba=4.08,Va=2.2,Ha=new T,Ua=new T,Wa=new T,Ga=new ke,Ka=class{d;state=`boot`;player;score;director;autopilot;autopilotOn=!1;ctx;acc=0;trafficAcc=0;stateTime=0;seed=1;worldSeed=1;timeScale=1;flash=0;crashInfo=null;crashExploded=!1;crashClock=0;playerFire=null;cameraPref=`chase`;volume=.8;muted=!1;cleanupTimer=0;smokeTimer=0;lastGear=1;rain=1;hud={speedKmh:0,gear:1,rpm01:0,nitro01:1,nitroActive:!1,distance:0,score:0,combo:1,comboTimer01:0,damage01:0,survivalTime:0};audioFrame={state:`boot`,rpm01:.1,throttle:0,speedKmh:0,skid:0,brake:0,nitroActive:!1,rain:1,tunnel:0,scrape:0,timeScale:1,shifted:!1};introControls={throttle:1,brake:0,steer:0,handbrake:!1,nitro:!1};idleControls={throttle:0,brake:1,steer:0,handbrake:!0,nitro:!1};roadCars=[];roadPools=[];debug=!1;fpsEma=60;constructor(e){this.d=e;let t=this.ctx=e.ctx;this.player=new Ea(t),this.score=new Na(t.events),this.director=new Zi(t,this.score,e.factory),this.autopilot=new Pn(t);for(let e=0;e<10;e++)this.roadCars.push({x:0,z:0,heading:0,halfWidth:0,halfLength:0,height:0});for(let e=0;e<14;e++)this.roadPools.push({x:0,z:0,dx:0,dz:1,r:0,g:0,b:0,size:0});this.player.onCrash=e=>this.onPlayerCrash(e);try{let e=localStorage.getItem(`nightshift.volume`);e!==null&&(this.volume=M(Number(e),0,1)),this.muted=localStorage.getItem(`nightshift.muted`)===`1`;let t=localStorage.getItem(`nightshift.camera`);(t===`hood`||t===`chase`)&&(this.cameraPref=t)}catch{}this.wireEvents()}wireEvents(){let{ctx:e,d:t}=this,n=e.events;n.on(`uiPlay`,()=>this.startRun()),n.on(`uiRestart`,()=>this.startRun()),n.on(`uiResume`,()=>this.state===`paused`&&this.setState(`playing`)),n.on(`uiPauseToggle`,()=>this.togglePause()),n.on(`uiQuitToMenu`,()=>this.toMenu()),n.on(`uiSetQuality`,({level:e})=>{t.quality.set(e),this.pushSettings()}),n.on(`uiSetVolume`,({master:t})=>{this.volume=M(t,0,1),e.audio?.setMasterVolume(this.volume);try{localStorage.setItem(`nightshift.volume`,String(this.volume))}catch{}}),n.on(`uiSetMuted`,({muted:t})=>{this.muted=t,e.audio?.setMuted(t);try{localStorage.setItem(`nightshift.muted`,t?`1`:`0`)}catch{}}),n.on(`quality`,({settings:e})=>{t.surface.refreshQuality(),t.headlights.applyQuality(e),t.materials.anisotropy=e.anisotropy}),n.on(`nearMiss`,n=>{e.ui?.popup(`NEAR MISS  +${n.points}`,`nearMiss`),e.audio?.play(`nearMiss`,{pan:n.side*.7,pitch:1+Math.min(.5,(n.combo-1)*.06)}),e.audio?.play(`passBy`,{pan:n.side*.9,volume:.7}),this.player.sim.addNitro(n.gap<.45?.2:.13),t.rig.addShake(.1)}),n.on(`bonus`,t=>e.ui?.popup(`${t.label}  +${t.points}`,`bonus`)),n.on(`nitro`,t=>{e.audio?.play(t.active?`nitroStart`:`nitroEnd`),e.vfx?.setNitro(t.active,1)}),n.on(`collision`,n=>{let r=n.position.distanceTo(e.player.position)<9,i=n.position.distanceTo(t.engine.camera.position);t.rig.addShake(n.intensity*(r?.75:.4/(1+i/30))),n.fatal?(e.audio?.play(`crashHeavy`,{position:n.position}),e.audio?.play(`glass`,{position:n.position,delay:.05})):n.intensity>.55?e.audio?.play(`crashHeavy`,{position:n.position,volume:.5+n.intensity*.5}):e.audio?.play(`crashLight`,{position:n.position,volume:.45+n.intensity}),e.vfx&&(Ha.copy(n.normal),Ha.y+=.35,e.vfx.sparks(n.position,Ha,Math.round(18+70*n.intensity),7+n.relSpeed*.7),n.intensity>.4&&e.vfx.debris(n.position,Ha.multiplyScalar(4+n.relSpeed*.3),Math.round(6+16*n.intensity))),n.player&&this.state===`playing`&&(this.score.combo=1,this.score.comboTimer=0,this.flash=Math.max(this.flash,.05))}),n.on(`explosion`,n=>{let r=this.blasts[0];for(let e of this.blasts)(e.scale<=0||e.age>r.age)&&(r=e);r.pos.copy(n.position),this.blastVel?r.vel.copy(this.blastVel):r.vel.set(0,0,0),this.blastVel=null,r.scale=n.scale,r.age=0;let i=t.engine.camera.position,a=n.position.distanceTo(i);t.rig.addShake(M(n.scale*1.5/(1+a/22),.1,1)),this.flash=Math.max(this.flash,M(n.scale*.1/(1+a/30),0,.13)),e.audio?.play(n.scale>1.7?`explosionBig`:`explosion`,{position:n.position,delay:Math.min(.6,a/343)})}),n.on(`lightning`,t=>{e.audio?.play(`thunder`,{delay:1.2+Math.random()*2.8,volume:.35+.5*t.intensity,pan:Math.random()*1.2-.6})})}pushSettings(){this.ctx.ui?.setSettings({quality:this.d.quality.level,volume:this.volume,muted:this.muted,cameraMode:this.cameraPref})}setState(e){let t=this.state;t!==e&&(this.state=e,this.ctx.state=e,this.stateTime=0,this.d.engine.overloadTime=0,this.ctx.ui?.setState(e),this.ctx.events.emit(`state`,{from:t,to:e}))}boot(){let e=this.ctx;e.audio?.setMasterVolume(this.volume),e.audio?.setMuted(this.muted),this.pushSettings(),this.enterMenuScene()}showMenu(){this.setState(`menu`)}resetWorld(e){let{ctx:t,d:n}=this;e!==this.worldSeed&&(this.worldSeed=e,t.road.reset(e),n.world.reset(e)),t.traffic?.reset(),n.crash.reset(),t.vfx?.reset(),t.weather?.reset(),this.director.reset(),this.playerFire=null,this.crashInfo=null,this.crashExploded=!1;for(let e of this.blasts)e.scale=0;this.blastVel=null,this.camPush.set(0,0,0),this.camLift=0,this.timeScale=1,this.flash=0,this.acc=0,n.car.setDamage(0),n.car.setVisible(!0),n.car.setLights({headlights:!0,brake:0,reverse:!1}),n.headlights.health=1,n.headlights.on=!0,t.vfx?.setNitro(!1,0),t.ui?.banner(null)}placePlayer(e,t,n){let{ctx:r,d:i}=this;this.player.reset(e,t,n),i.lighting.setPlayerS(e),i.world.update(e,0,r.time.now),i.world.buildAll()}enterMenuScene(){let{ctx:e,d:t}=this;this.resetWorld(this.worldSeed),this.placePlayer(Ra,za,0),e.traffic?.setDensity(Va),e.traffic?.setAggression(0),t.rig.setOrbit({radius:6.9,height:.9,speed:0,angle:Ba,fov:33,targetHeight:.6}),t.rig.setMode(`orbit`),t.rig.snap()}toMenu(){this.enterMenuScene(),this.setState(`menu`)}startRun(){let{ctx:e,d:t}=this;this.state!==`intro`&&this.state!==`boot`&&(e.audio?.unlock(),this.state===`crashed`&&this.crashInfo&&this.endRun(this.crashInfo),this.state!==`menu`&&this.seed++,this.resetWorld(this.seed),this.placePlayer(Fa,Ia,La),this.player.sim.addNitro(1),this.autopilot.reset(),this.score.reset(),e.traffic?.setDensity(3.5),e.traffic?.setAggression(.1),t.rig.setMode(this.cameraPref),t.rig.snap(),e.events.emit(`cameraMode`,{mode:this.cameraPref}),e.events.emit(`runStart`,{seed:this.worldSeed}),this.setState(`intro`))}teleport(e,t=Ia,n=La){this.ctx.traffic?.reset(),this.d.crash.reset(),this.director.reset(),this.placePlayer(e,t,n),this.d.rig.snap()}togglePause(){this.state===`playing`?this.setState(`paused`):this.state===`paused`&&this.setState(`playing`)}onPlayerCrash(e){let{ctx:t,d:n}=this;this.crashInfo=e,this.crashExploded=!1,this.crashClock=0,this.timeScale=.2,n.rig.setOrbit({radius:13.5,height:3.2,speed:.5,fov:46,targetHeight:.8}),n.rig.setMode(`crash`),n.rig.addShake(1),t.vfx?.setNitro(!1,0),t.vfx?.smokePuff(e.position,Ha.copy(t.player.velocity).multiplyScalar(.3),1.4),t.ui?.banner(null),this.flash=Math.max(this.flash,.12),this.setState(`crashed`)}updateCrashSequence(e,t){let{ctx:n,d:r}=this,i=this.crashInfo;if(!i)return;this.crashClock+=e;let a=this.stateTime<1.5?.2:.6;this.timeScale=F(this.timeScale,a,2.5,t);let o=n.player.position,s=this.player.wreckBody;n.traffic?.setCaution?.(n.player.s);let c=i.speed>38||i.other!==null&&`type`in i.other&&i.other.type===`tanker`;if(!this.crashExploded&&this.crashClock>(c?.42:.3)){if(this.crashExploded=!0,Ha.copy(o),Ha.y+=.7,c){let e=s?s.linvel.clone().multiplyScalar(.4):void 0;this.blastVel=e??null,n.vfx?n.vfx.explosion(Ha,{scale:1.1,velocity:e,smoke:10}):n.events.emit(`explosion`,{position:Ha.clone(),scale:1.1}),r.crash.applyBlast(Ha,5,14)}n.vfx&&(this.playerFire=n.vfx.attachFire(s??{position:o},c?1:.55,30)),s&&(s.burning=!0),r.car.setDamage(1),r.headlights.on=!1,r.car.setLights({headlights:!1,brake:0})}if(this.stateTime>3.6){let e=this.endRun(i);n.ui?.showGameOver(e),n.audio?.play(e.isNewBest?`newBest`:`gameOver`),this.setState(`gameover`)}}endRun(e){let t=this.score.finish(e.cause);return this.ctx.events.emit(`runEnd`,t),t}update(e){let{ctx:t,d:n}=this,r=t.input;r.update(),this.stateTime+=e;let i=t.player;if(r.pressed(`pause`)&&(this.state===`playing`||this.state===`paused`)&&this.togglePause(),r.pressed(`camera`)&&(this.state===`playing`||this.state===`intro`)){this.cameraPref=n.rig.nextMode(),t.events.emit(`cameraMode`,{mode:this.cameraPref});try{localStorage.setItem(`nightshift.camera`,this.cameraPref)}catch{}}r.pressed(`restart`)&&(this.state===`gameover`||this.state===`playing`||this.state===`crashed`)&&this.startRun(),r.pressed(`confirm`)&&this.state===`gameover`&&this.startRun();let a=this.state===`paused`,o=a?0:this.timeScale;this.state===`playing`&&this.director.slowMo>0&&(o=Math.min(o,1-.62*Math.min(1,this.director.slowMo))),this.state===`playing`&&(this.timeScale=F(this.timeScale,1,4,e));let s=e*o,c=t.time;if(c.rawDt=e,c.dt=s,c.scale=o,c.now+=s,c.real+=e,c.frame++,(this.state===`playing`||this.state===`intro`||this.state===`menu`||this.state===`crashed`||this.state===`gameover`)&&s>0){this.acc+=s;let e=0;for(;this.acc>=Pa&&e<8;)this.fixedStep(Pa),this.acc-=Pa,e++;e===8&&(this.acc=0),i.alive||this.player.updateWrecked(s),n.crash.step(s,i.s)}this.state===`intro`&&this.stateTime>1.1&&this.setState(`playing`),this.state===`crashed`&&this.updateCrashSequence(s,e),n.lighting.setPlayerS(i.s),n.world.update(i.s,s,c.now),n.lighting.update(s,c.now);{let r=Math.round(i.s/22),a=0;for(let e=-2;e<=5;e++)n.lighting.lampOn(r+e)&&a++;let o=M(1-a/3,0,1)*(1-M(t.world.tunnelAt(i.s),0,1));this.nightAdapt=F(this.nightAdapt,o,.8,e),n.engine.setNightAdaptation(this.nightAdapt)}n.headlights.health=i.damage>.55?1-(i.damage-.55)*1.6:1,n.headlights.update(i,c.now),n.backdrop?.update(s,c.now),n.car.update(s,i),n.car.setDamage(i.damage),t.traffic?.syncVisuals(s,c.now),this.updateRoadUniforms(),i.alive&&i.damage>.6&&t.vfx&&(this.smokeTimer-=s,this.smokeTimer<=0&&(this.smokeTimer=.09,Ua.set(Math.sin(i.heading),0,-Math.cos(i.heading)),Ha.copy(i.position).addScaledVector(Ua,i.dims.frontAxle+.3),Ha.y=.75,t.vfx.smokePuff(Ha,Ua.multiplyScalar(i.speed*.6),.35+(i.damage-.6)*1.2))),this.rain=.82+.18*Math.sin(c.now*.05)*Math.sin(c.now*.017+1.3),t.weather?.setIntensity(this.rain),n.surface.uniforms.uRain.value=this.rain;let l=this.state===`menu`||this.state===`boot`;l&&n.rig.setOrbit({angle:Ba+.6*Math.sin(c.real*.085)}),a||n.rig.update(e,i,c.real),this.ageBlasts(s),l?n.engine.camera.rotateY(.14):!a&&n.rig.mode!==`hood`&&(this.keepCameraClear(e),this.keepCameraOutOfFire(e)),t.vfx?.update(s,c.now),t.weather?.update(s,c.now),this.updateAudio(e),this.updateHud(e);let u=this.director.current!==null||this.director.slowMo>0;if(n.quality.auto&&this.state===`playing`&&!u&&n.engine.overloadTime>5){n.engine.overloadTime=0;let e=n.quality.stepDown();e&&(this.pushSettings(),t.ui?.popup(`GRAPHICS: ${e.toUpperCase()}`,`info`))}this.cleanupTimer-=e,this.cleanupTimer<=0&&(this.cleanupTimer=.5,this.cleanup()),this.flash=Math.max(0,this.flash-e*1.7),n.engine.render({dt:s,rawDt:e,time:c.now,player:i,speedFx:i.nitroActive?.55:0,flash:this.flash,damage:this.state===`playing`?Math.max(0,i.damage-.35)*1.2:0})}fixedStep(e){let{ctx:t}=this,n=t.player,r,i=this.state===`menu`||this.state===`boot`;if(i?r=this.idleControls:this.state===`intro`?(r=this.introControls,r.steer=t.input.controls.steer):this.autopilotOn?(this.autopilot.hazard=this.director.hazard(this.hazardBox)?this.hazardBox:null,r=this.autopilot.update(e)):r=t.input.controls,n.alive&&!i){let t=n.gear;this.player.step(e,r),n.gear!==t&&(this.lastGear=t)}if(this.trafficAcc+=e,this.trafficAcc>=1/60&&(t.traffic?.step(this.trafficAcc),this.trafficAcc=0),this.state===`playing`){this.score.update(e,n,t.traffic?.vehicles??[]),this.director.update(e,this.score.survivalTime);let r=M(this.score.distance/14e3,0,1);t.traffic?.setDensity((3.5+r*7.5)*this.trafficScale),t.traffic?.setAggression(.1+r*.8)}else(this.state===`crashed`||this.state===`gameover`)&&this.director.update(e,this.score.survivalTime)}updateRoadUniforms(){let{ctx:e,d:t}=this,n=e.player,r=this.roadCars,i=this.roadPools,a=0,o=0,s=(e,t,n,i,o,s)=>{if(a>=10)return;let c=r[a++];c.x=e,c.z=t,c.heading=n,c.halfWidth=i,c.halfLength=o,c.height=s},c=(e,t,n,r,a,s,c,l)=>{if(o>=14)return;let u=i[o++];u.x=e,u.z=t,u.dx=n,u.dz=r,u.r=a,u.g=s,u.b=c,u.size=l};if((n.alive||this.state===`crashed`||this.state===`gameover`)&&n.position.y<1.2&&(s(n.position.x,n.position.z,n.heading,n.dims.width*.5,n.dims.length*.5,n.dims.height),n.alive)){let e=Math.sin(n.heading),t=-Math.cos(n.heading),r=1.2+n.brake*2.4;c(n.position.x-e*(n.dims.rearAxle+1.5),n.position.z-t*(n.dims.rearAxle+1.5),-e,-t,r,r*.05,r*.03,2)}let l=e.traffic?.vehicles;if(l){let e=this.nearList;e.length=0;for(let t of l){let r=t.s-n.s;r<-40||r>150||e.push(t)}e.sort((e,t)=>Math.abs(e.s-n.s)-Math.abs(t.s-n.s));for(let t=0;t<e.length;t++){let n=e[t];if(s(n.position.x,n.position.z,n.heading,n.halfWidth,n.halfLength,n.def.height),n.mode===`wreck`)continue;let r=Math.sin(n.heading),i=-Math.cos(n.heading);if(o<10){let e=1.2+n.braking*2.6;c(n.position.x-r*(n.halfLength+1.3),n.position.z-i*(n.halfLength+1.3),-r,-i,e,e*.05,e*.03,2.1)}t<4&&o<10&&c(n.position.x+r*n.halfLength,n.position.z+i*n.halfLength,r,i,15,15.5,17,13)}}let u=t.oncoming?.();if(u){let e=0;for(let t=0;t<u.length&&e<4&&o<14;t++){let r=u[t],i=r.position.x-n.position.x,a=r.position.z-n.position.z;if(i*i+a*a>25600)continue;let o=Math.sin(r.heading),s=-Math.cos(r.heading);c(r.position.x+o*2.2,r.position.z+s*2.2,o,s,16,16.5,18,14),e++}}for(let e=a;e<10;e++)r[e].halfWidth=0;for(let e=o;e<14;e++)i[e].size=0;t.surface.setCars(r.filter(e=>e.halfWidth>0)),t.surface.setPools(i.filter(e=>e.size>0))}nearList=[];nightAdapt=0;blasts=Array.from({length:4},()=>({pos:new T,vel:new T,scale:0,age:0}));blastVel=null;camPush=new T;hazardBox={s:0,d:0,halfS:0,halfD:0,speed:0};trafficScale=1;camLift=0;keepCameraClear(e){let{ctx:t,d:n}=this,r=n.engine.camera,i=r.position.x,a=r.position.y,o=r.position.z,s=0,c=t.traffic?.vehicles;if(c)for(let e=0;e<c.length;e++){let t=c[e];if(t.mode===`wreck`)continue;let n=i-t.position.x,r=o-t.position.z;if(n*n+r*r>400)continue;let l=Math.sin(t.heading),u=Math.cos(t.heading),d=n*u+r*l,f=n*l-r*u;Math.abs(d)<t.halfWidth+.45&&Math.abs(f)<t.halfLength+.6&&a<t.def.height+.35&&(s=Math.max(s,t.def.height+.9-a))}let l=n.crash.bodies;for(let e=0;e<l.length;e++){let t=l[e];if(t.owner===`player`||(Ha.set(i-t.position.x,a-t.position.y,o-t.position.z),Ha.lengthSq()>500))continue;Ga.copy(t.quaternion).invert(),Ua.copy(Ha).applyQuaternion(Ga);let n=t.halfExtents;if(Math.abs(Ua.x)<n.x+.45&&Math.abs(Ua.y)<n.y+.45&&Math.abs(Ua.z)<n.z+.6){Wa.set(0,1,0).applyQuaternion(Ga);let e=t.position.y+Math.abs(Wa.x)*n.x+Math.abs(Wa.y)*n.y+Math.abs(Wa.z)*n.z;s=Math.max(s,e+.8-a)}}s=Math.min(s,7),this.camLift=F(this.camLift,s,s>this.camLift?16:2.5,e),this.camLift>.01&&(r.position.y+=this.camLift,r.rotateX(-Math.atan2(this.camLift,9)))}ageBlasts(e){for(let t of this.blasts)t.scale<=0||(t.age+=e,t.age>1.5+t.scale*.9?t.scale=0:(t.pos.addScaledVector(t.vel,e),t.vel.multiplyScalar(Math.max(0,1-e*1.2))))}keepCameraOutOfFire(e){let{ctx:t,d:n}=this,r=n.engine.camera,i=0,a=0,o=0,s=n.rig.mode===`crash`;for(let e of this.blasts){if(e.scale<=0||!s)continue;let t=1.5+e.scale*.9,n=Math.min(1,e.age/.3),c=1-P(t*.55,t,e.age),l=(6.5*e.scale+3)*n*c,u=r.position.x-e.pos.x,d=r.position.y-e.pos.y,f=r.position.z-e.pos.z,p=Math.hypot(u,d,f);if(p>=l)continue;let m=Math.hypot(u,f),h=(l-p)/Math.max(m,.5);i+=(m>.2?u:1)*h,o+=(m>.2?f:0)*h,a+=(l-p)*.3}let c=this.camPush,l=i*i+a*a+o*o>c.lengthSq()?9:1.6;c.x=F(c.x,i,l,e),c.y=F(c.y,a,l,e),c.z=F(c.z,o,l,e),c.lengthSq()>1e-4&&(r.position.add(c),s&&r.lookAt(t.player.position.x,t.player.position.y+.8,t.player.position.z))}updateAudio(e){let{ctx:t,d:n}=this,r=t.audio;if(!r)return;let i=t.player,a=this.audioFrame;a.state=this.state,a.rpm01=i.rpm01,a.throttle=i.alive?i.throttle:0,a.speedKmh=Math.abs(i.speedKmh),a.skid=i.alive?Math.max(i.wheelSkid[0],i.wheelSkid[1],i.wheelSkid[2],i.wheelSkid[3]):0,a.brake=i.brake,a.nitroActive=i.nitroActive&&i.alive,a.rain=this.rain*t.world.rainAt(i.s),a.tunnel=t.world.tunnelAt(i.s),a.scrape=i.alive?this.player.scrape:0,a.timeScale=Math.max(.05,t.time.scale),a.shifted=i.alive&&i.gear!==this.lastGear&&i.gear>0,this.lastGear=i.gear;let o=n.engine.camera;o.getWorldDirection(Wa),r.setListener(o.position,Wa),r.update(e,a)}updateHud(e){let{ctx:t,d:n}=this,r=t.player,i=this.hud;if(i.speedKmh=Math.abs(r.speedKmh),i.gear=r.gear,i.rpm01=r.rpm01,i.nitro01=r.nitro01,i.nitroActive=r.nitroActive,i.distance=this.score.distance,i.score=Math.round(this.score.score),i.combo=this.score.combo,i.comboTimer01=this.score.comboTimer01,i.damage01=r.damage,i.survivalTime=this.score.survivalTime,t.ui?.updateHud(i),this.debug){this.fpsEma=F(this.fpsEma,1/Math.max(.001,e),2,e);let i=n.engine.stats;t.ui?.setDebug(`${this.fpsEma.toFixed(0)} fps · ${n.engine.frameMs.toFixed(1)} ms · gpu ${n.engine.gpuMs.toFixed(1)} ms · calls ${i.calls} · tris ${(i.triangles/1e3).toFixed(0)}k · scale ${n.quality.pixelRatio.toFixed(2)} · ${n.quality.level} · s ${r.s.toFixed(0)} ${t.world.zoneAt(r.s)} · traffic ${t.traffic?.vehicles.length??0} · wrecks ${n.crash.bodies.length} · ${this.director.current??`-`}`)}}cleanup(){let{ctx:e,d:t}=this,n=e.player.s,r=t.crash.bodies;for(let i=r.length-1;i>=0;i--){let a=r[i];if(a.owner===`player`||a.owner===`director`)continue;let o=e.road.project(a.position.x,a.position.z,n);if(o.s<n-170||o.s>n+1200){let n=a.owner;n&&typeof n==`object`&&`visual`in n&&e.traffic&&e.traffic.remove(n),t.crash.bodies.includes(a)&&t.crash.remove(a)}}this.director.cleanup(n)}get bestScore(){return ja()}},qa=`modulepreload`,Ja=function(e,t){return new URL(e,t).href},Ya={},Xa=function(e){return e.pathname.endsWith(`.css`)},Za=function(e,t,n){if(t in e)return e[t];let r=n();if(!r){e[t]=void 0;return}let i=r.then(()=>{e[t]=void 0},n=>{throw e[t]=void 0,n});return e[t]=i,i},Qa=function(e,t,n){let r=Promise.resolve();if(t&&t.length>0){let e,i=document.querySelector(`meta[property=csp-nonce]`),a=i?.nonce||i?.getAttribute(`nonce`);function o(e){return Promise.all(e.map(e=>Promise.resolve(e).then(e=>({status:`fulfilled`,value:e}),e=>({status:`rejected`,reason:e}))))}function s(e){return import.meta.resolve?new URL(import.meta.resolve(e)):new URL(e,import.meta.url)}r=o(t.map(t=>{t=Ja(t,n);let r=s(t),i=Xa(r);return Za(Ya,r.href,()=>{if(e===void 0){e={all:new Set,styles:new Set};let t=document.getElementsByTagName(`link`);for(let n=t.length-1;n>=0;n--){let r=t[n];e.all.add(r.href),r.rel===`stylesheet`&&e.styles.add(r.href)}}if((i?e.styles:e.all).has(r.href))return;let t=document.createElement(`link`);if(t.rel=i?`stylesheet`:qa,i||(t.as=`script`),t.crossOrigin=``,t.href=r.href,a&&t.setAttribute(`nonce`,a),document.head.appendChild(t),i)return new Promise((e,n)=>{let i=a=>{t.removeEventListener(`load`,i),t.removeEventListener(`error`,i),a.type===`error`?n(Error(`Unable to preload CSS for ${r}`)):e(a)};t.addEventListener(`load`,i),t.addEventListener(`error`,i)})})}).filter(e=>e!==void 0))}function i(e){let t=new Event(`vite:preloadError`,{cancelable:!0});if(t.payload=e,window.dispatchEvent(t),!t.defaultPrevented)throw e}return r.then(t=>{for(let e of t||[])e.status===`rejected`&&i(e.reason);return e().catch(i)})},$a=24,eo=14,to=-9.81*1.35,no=40,ro=20,io=8,ao=5,oo=110,so=45,co=14,lo,uo=new ke,fo=new T,po=new T(0,1,0),mo=class{road;bodies=[];ready=!1;world;ground;walls=[];wallsAtS=1/0;nextId=1;acc=0;ceil=io;raise(e){e>this.ceil&&(this.ceil=Math.min(oo,e))}constructor(e){this.road=e}async init(){lo=(await Qa(async()=>{let{default:e}=await import(`./rapier-Ct8Isipz.js`);return{default:e}},[],import.meta.url)).default,await lo.init(),this.world=new lo.World({x:0,y:to,z:0}),this.world.timestep=1/60,this.ground=this.world.createRigidBody(lo.RigidBodyDesc.fixed().setTranslation(0,-5,0)),this.world.createCollider(lo.ColliderDesc.cuboid(1500,5,1500).setFriction(.75).setRestitution(.1),this.ground);for(let e=0;e<28;e++){let e=this.world.createRigidBody(lo.RigidBodyDesc.fixed().setTranslation(0,-100,0));this.world.createCollider(lo.ColliderDesc.cuboid(.35,ro,12.4).setFriction(.4).setRestitution(.2),e),this.walls.push(e)}this.ready=!0}layWalls(e){let t=Math.round(e/$a)*$a;if(Math.abs(t-this.wallsAtS)<48)return;this.wallsAtS=t;for(let e=0;e<eo;e++){let n=t+(e-eo/2+2)*$a+$a*.5,r=this.road.frameAt(n);uo.setFromAxisAngle(po,-r.h);for(let t=0;t<2;t++){let n=t===0?Rt-.35:zt+.35,i=this.walls[e*2+t];i.setTranslation({x:r.x+r.rx*n,y:ro,z:r.z+r.rz*n},!1),i.setRotation({x:uo.x,y:uo.y,z:uo.z,w:uo.w},!1)}}let n=this.road.frameAt(e);this.ground.setTranslation({x:n.x,y:-5,z:n.z},!1)}addBox(e,t,n,r,i,a,o,s=null,c=0){if(this.bodies.length>=no){let e=this.bodies.find(e=>e.owner!==`player`&&e.owner!==`director`)??this.bodies.find(e=>e.owner!==`player`);e&&this.remove(e)}let l=Math.hypot(a.x,a.z),u=l>oo?oo/l:1,d=a.x*u,f=Math.max(-45,Math.min(so,a.y)),p=a.z*u,m=lo.RigidBodyDesc.dynamic().setTranslation(r.x,r.y,r.z).setRotation({x:i.x,y:i.y,z:i.z,w:i.w}).setLinvel(d,f,p).setAngvel({x:o.x,y:o.y,z:o.z}).setLinearDamping(.04).setAngularDamping(.25).setCcdEnabled(!0),h=this.world.createRigidBody(m);this.world.createCollider(lo.ColliderDesc.cuboid(t.x,t.y,t.z).setMass(n).setFriction(.62).setRestitution(.18),h);let g={id:this.nextId++,object:e,halfExtents:t.clone(),position:r.clone(),quaternion:i.clone(),linvel:new T(d,f,p),angvel:o.clone(),mass:n,awake:!0,owner:s,burning:!1,rb:h,yOffset:c,p0:r.clone(),q0:i.clone()};return this.bodies.push(g),this.raise(l*u+ao),this.syncObject(g,0),g}syncObject(e,t){let n=e.object;n.quaternion.slerpQuaternions(e.q0,e.quaternion,t),fo.set(0,-e.yOffset,0).applyQuaternion(n.quaternion),n.position.lerpVectors(e.p0,e.position,t).add(fo)}remove(e){let t=this.bodies.indexOf(e);t<0||(this.world.removeRigidBody(e.rb),this.bodies.splice(t,1))}applyImpulse(e,t,n){let r=e.rb,i=t.length()/Math.max(1,e.mass);i>.5&&this.raise(Math.hypot(e.linvel.x,e.linvel.z)+i),n?r.applyImpulseAtPoint({x:t.x,y:t.y,z:t.z},{x:n.x,y:n.y,z:n.z},!0):r.applyImpulse({x:t.x,y:t.y,z:t.z},!0)}applyBlast(e,t,n){for(let r of this.bodies){fo.copy(r.position).sub(e);let i=fo.length();if(i>n)continue;let a=Math.min(1.2,Math.max(.3,Math.sqrt(1500/Math.max(200,r.mass)))),o=(1-i/n)*t*a;this.raise(Math.hypot(r.linvel.x,r.linvel.z)+o),fo.normalize(),fo.y=r.position.y>5?.1:Math.abs(fo.y)*.5+.55,fo.normalize().multiplyScalar(o*r.mass);let s={x:r.position.x+(Math.random()-.5)*r.halfExtents.x,y:r.position.y-r.halfExtents.y*.6,z:r.position.z+(Math.random()-.5)*r.halfExtents.z};r.rb.applyImpulseAtPoint({x:fo.x,y:fo.y,z:fo.z},s,!0)}}step(e,t){if(!this.ready)return;if(this.layWalls(t),this.bodies.length===0){this.acc=0,this.ceil=io;return}this.acc+=e;let n=0;for(;this.acc>=1/60&&n<3;){for(let e of this.bodies)e.p0.copy(e.position),e.q0.copy(e.quaternion);this.world.step(),this.acc-=1/60,n++,this.readBack()}n===3&&(this.acc=0);let r=Math.min(1,this.acc*60);for(let e of this.bodies)this.syncObject(e,r)}readBack(){let e=this.ceil,t=0;for(let n of this.bodies){let r=n.rb.translation(),i=n.rb.rotation(),a=n.rb.linvel(),o=n.rb.angvel();n.position.set(r.x,r.y,r.z),n.quaternion.set(i.x,i.y,i.z,i.w),n.linvel.set(a.x,a.y,a.z),n.angvel.set(o.x,o.y,o.z);let s=Math.hypot(n.linvel.x,n.linvel.z),c=n.linvel.y<-45?-45:n.linvel.y>so?so:n.linvel.y;if(s>e||c!==n.linvel.y){let t=s>e?e/s:1;n.linvel.set(n.linvel.x*t,c,n.linvel.z*t),n.rb.setLinvel({x:n.linvel.x,y:n.linvel.y,z:n.linvel.z},!0),s*=t}s>t&&(t=s);let l=n.angvel.length();l>co&&(n.angvel.multiplyScalar(co/l),n.rb.setAngvel({x:n.angvel.x,y:n.angvel.y,z:n.angvel.z},!0)),n.awake=!n.rb.isSleeping()&&n.linvel.lengthSq()+n.angvel.lengthSq()>.05,(r.y<-3||!Number.isFinite(r.y))&&(n.rb.setTranslation({x:r.x,y:n.halfExtents.y+.2,z:r.z},!0),n.rb.setLinvel({x:0,y:0,z:0},!0),n.position.y=n.halfExtents.y+.2,n.p0.copy(n.position))}this.ceil=Math.max(io,Math.min(e,t+ao))}reset(){if(this.ready){for(let e of this.bodies)this.world.removeRigidBody(e.rb);this.bodies.length=0,this.wallsAtS=1/0,this.acc=0,this.ceil=io}}},ho={graphite:{base:[.042,.044,.048],metalness:.85,roughness:.34,flake:.12,accent:[.012,.012,.013],accentMetal:.6,accentRough:.3,iridescence:0,caliper:[.62,.025,.012]},carmine:{base:[.3,.004,.009],metalness:.7,roughness:.3,flake:.12,accent:[.01,.01,.011],accentMetal:.5,accentRough:.28,iridescence:0,caliper:[.7,.55,.05]},pearl:{base:[.72,.71,.69],metalness:.25,roughness:.28,flake:.08,accent:[.03,.032,.035],accentMetal:.7,accentRough:.3,iridescence:.35,caliper:[.62,.025,.012]},midnight:{base:[.006,.016,.075],metalness:.8,roughness:.3,flake:.14,accent:[.008,.009,.012],accentMetal:.6,accentRough:.3,iridescence:0,caliper:[.62,.025,.012]}},go=40,_o=0,vo=6,yo=8,bo=.26,xo=.35,So=7,Co=.045,wo=.035,To=.8,Eo=.18,Do=3,Oo=8,ko=.03,Ao=.22,jo=.17,Mo=.04,No=.0025,Po=4,Fo=16,Io=.22,Lo=.011,Ro=.0019,zo=64,Bo=.58,Vo=.92,Ho=.1,Uo=`assets/models/player_car.glb`;function Wo(e){return new URL(`./`+e,document.baseURI).href}function Go(e,t,n,r,i){let a=Math.hypot(n,r,i)||1;e[t]=Math.round((n/a*.5+.5)*255),e[t+1]=Math.round((r/a*.5+.5)*255),e[t+2]=Math.round((i/a*.5+.5)*255),e[t+3]=255}function Ko(e,t,n){let r=Math.imul(e,668265261)^Math.imul(t,374761393)^Math.imul(n,2654435761);return r=Math.imul(r^r>>>15,2246822507),r=Math.imul(r^r>>>13,3266489909),(r^r>>>16)>>>0}function qo(e=512,t=1400,n=1337,r=[0,0]){let i=new Uint8Array(e*e*4);for(let t=0;t<e*e;t++)Go(i,t*4,0,0,1);let a=n>>>0,o=()=>(a=a*1664525+1013904223>>>0)/4294967296,s=t=>(t%e+e)%e,c=new Uint8Array(e*e);for(let n=0;n<t;n++){let t=1.6+o()**3*7.5,n=o()*e+r[0],a=o()*e+r[1],l=Math.floor(n),u=Math.floor(a),d=Math.ceil(t),f=!0;for(let n=-d;n<=d&&f;n+=2)for(let r=-d;r<=d;r+=2)if(!(r*r+n*n>t*t)&&c[s(u+n)*e+s(l+r)]){f=!1;break}if(f)for(let r=-d-1;r<=d+1;r++)for(let o=-d-1;o<=d+1;o++){let d=l+o+.5-n,f=u+r+.5-a;if((d*d+f*f)/(t*t)>=1)continue;let p=s(l+o),m=s(u+r);c[m*e+p]=1;let h=.85,g=d/t*h,_=f/t*h;Go(i,(m*e+p)*4,g,-_,Math.sqrt(Math.max(.05,1-g*g-_*_)))}}return i}function Jo(e=256,t=2,n=7){let r=new Uint8Array(e*e*4);for(let i=0;i<e;i++)for(let a=0;a<e;a++){let o=Ko(Math.floor(a/t),Math.floor(i/t),n),s=(o&255)<154,c=(o>>>8&255)/255,l=s?.25+.45*c:.06*c,u=(o>>>16&65535)/65536*Math.PI*2;Go(r,(i*e+a)*4,Math.sin(l)*Math.cos(u),Math.sin(l)*Math.sin(u),Math.cos(l))}return r}function Yo(e,t){return((t-e)%4+4)%4<2}function Xo(e=Fo,t=Po){let n=e*t,r=new Float32Array(n*n),i=new Float32Array(n*n);for(let t=0;t<n;t++)for(let a=0;a<n;a++){let o=Math.floor(a/e),s=Math.floor(t/e),c=(a+.5)/e-o,l=(t+.5)/e-s,u=((s-o)%4+4)%4,d=Yo(o,s),f=d?c:l,p=d?(u+l)/2:(3-u+c)/2,m=Math.sin(Math.PI*f)**.6;r[t*n+a]=m*(.55+.45*Math.sin(Math.PI*p));let h=.93+.07*Math.cos(Math.PI*2*f*4);i[t*n+a]=(d?1:.72)*(.5+.5*m)*h}let a=new Uint8Array(n*n*4),o=new Uint8Array(n*n*4),s=(e,t)=>r[(t%n+n)%n*n+(e%n+n)%n],c=e*.25;for(let e=0;e<n;e++)for(let t=0;t<n;t++){let r=(e*n+t)*4,l=Math.round(Math.min(1,i[e*n+t])*255);a[r]=a[r+1]=a[r+2]=l,a[r+3]=255;let u=(s(t+1,e)-s(t-1,e))*.5,d=(s(t,e+1)-s(t,e-1))*.5;Go(o,r,-u*c,-d*c,1)}return{size:n,albedo:a,normal:o}}function Zo(e){return 2*Math.round(e*Math.sqrt(3)/2)}function Qo(e=zo,t=Ro/Lo,n=1){let r=e,i=Zo(e),a=r*n,o=i*n,s=Math.sqrt(3),c=t/2,l=(e,t)=>{let n=e,r=t*s,i=n-Math.round(n),a=r-Math.round(r/s)*s,o=n-(Math.floor(n)+.5),l=r-(Math.floor(r/s)+.5)*s,[u,d]=i*i+a*a<=o*o+l*l?[i,a]:[o,l],f=.5-Math.max(Math.abs(u),.5*Math.abs(u)+s/2*Math.abs(d));return f<c?{h:Math.cos(Math.PI/2*(f/c)),w:1}:{h:0,w:0}},u=new Float32Array(a*o),d=new Float32Array(a*o);for(let e=0;e<o;e++)for(let t=0;t<a;t++){let n=0,o=0;for(let a=0;a<4;a++)for(let s=0;s<4;s++){let c=l((t+(s+.5)/4)/r,(e+(a+.5)/4)/i);n+=c.h,o+=c.w}u[e*a+t]=n/16,d[e*a+t]=o/16}let f=new Uint8Array(a*o*4),p=new Uint8Array(a*o*4),m=new Uint8Array(a*o*4),h=(e,t)=>u[(t%o+o)%o*a+(e%a+a)%a],g=3.2,_=e=>Math.round(Math.min(1,Math.max(0,e))*255);for(let e=0;e<o;e++)for(let t=0;t<a;t++){let n=e*a+t,r=n*4,i=d[n],o=u[n];f[r]=f[r+1]=f[r+2]=_(i*(.78+.22*o)+(1-i)*.1),f[r+3]=255,m[r]=_(i+(1-i)*.3),m[r+1]=_(i*.35+(1-i)*.62),m[r+2]=_(i*.6+(1-i)*.2),m[r+3]=255;let s=(h(t+1,e)-h(t-1,e))*.5,c=(h(t,e+1)-h(t,e-1))*.5;Go(p,r,-s*g,-c*g,1)}return{width:a,height:o,albedo:f,normal:p,orm:m}}function $o(e,t,n,r,i=r){let a=new xe(e,t,n,Ie);return a.colorSpace=``,a.wrapS=a.wrapT=Ce,a.magFilter=Me,a.minFilter=p,a.generateMipmaps=!0,a.repeat.set(1/r,1/i),a.needsUpdate=!0,a}function es(){let e=Xo(),t=No*Po,n=Qo(),r=Lo,i=Lo*Math.sqrt(3);return{means:{weaveAlbedo:is(e.albedo,0),mesh:{albedo:is(n.albedo,0),ao:is(n.orm,0),rough:is(n.orm,1),metal:is(n.orm,2)}},beads:$o(qo(512),512,512,jo),flake:$o(Jo(256),256,256,Mo),weaveAlbedo:$o(e.albedo,e.size,e.size,t),weaveNormal:$o(e.normal,e.size,e.size,t),meshAlbedo:$o(n.albedo,n.width,n.height,r,i),meshNormal:$o(n.normal,n.width,n.height,r,i),meshOrm:$o(n.orm,n.width,n.height,r,i)}}function ts(e,t,n){let r=e.onBeforeCompile;e.onBeforeCompile=(t,i)=>{r?.call(e,t,i),n(t)};let i=e.customProgramCacheKey;e.customProgramCacheKey=()=>(i?i.call(e):``)+`|`+t}var ns=e=>e.toFixed(4);function rs(e,t,n){ts(e,`nsBeads`,e=>{e.uniforms.nsBeadSheen=t,e.uniforms.nsBeadGain=n,e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
uniform float nsBeadSheen;
uniform float nsBeadGain;`).replace(`#include <clearcoat_normal_fragment_begin>`,`#include <clearcoat_normal_fragment_begin>
float nsBeadFade = 0.0;`).replace(`#include <clearcoat_normal_fragment_maps>`,`#ifdef USE_CLEARCOAT_NORMALMAP
{
  float nsTpx = max(length(dFdx(vClearcoatNormalMapUv)), length(dFdy(vClearcoatNormalMapUv))) * 512.0;
  nsBeadFade = (1.0 - smoothstep(${ns(Do)}, ${ns(Oo)}, nsTpx)) * nsBeadGain;
  vec3 clearcoatMapN = texture2D(clearcoatNormalMap, vClearcoatNormalMapUv).xyz * 2.0 - 1.0;
  clearcoatMapN.xy *= clearcoatNormalScale * nsBeadFade;
  clearcoatNormal = normalize(tbn2 * clearcoatMapN);
}
#endif`).replace(`#include <lights_physical_fragment>`,`#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
material.clearcoatRoughness = min(1.0, material.clearcoatRoughness + nsBeadSheen * (1.0 - nsBeadFade));
#endif`)})}function is(e,t){let n=0;for(let r=t;r<e.length;r+=4)n+=e[r];return n/(e.length/4)/255}function as(e,t,n,r,i,a,o){ts(e,`nsFade_${t}`,e=>{let t=e.fragmentShader,s=(e,t)=>e===void 0?t:`mix(${ns(e)}, ${t}, nsMapFade)`;t=t.replace(`#include <map_fragment>`,`float nsNFade = 1.0, nsMapFade = 1.0;
#if defined( USE_NORMALMAP_TANGENTSPACE )
{
  vec2 nsT = vec2(${ns(n[0])}, ${ns(n[1])});
  float nsTpx = max(length(dFdx(vNormalMapUv) * nsT), length(dFdy(vNormalMapUv) * nsT));
  nsNFade = 1.0 - smoothstep(${ns(r[0])}, ${ns(r[1])}, nsTpx);
  nsMapFade = 1.0 - smoothstep(${ns(a[0])}, ${ns(a[1])}, nsTpx);
}
#endif
`+(o.albedo===void 0?ge.map_fragment:ge.map_fragment.replace(`diffuseColor *= sampledDiffuseColor;`,`sampledDiffuseColor.rgb = mix(vec3(${ns(o.albedo)}), sampledDiffuseColor.rgb, nsMapFade);
	diffuseColor *= sampledDiffuseColor;`))),t=t.replace(`#include <roughnessmap_fragment>`,ge.roughnessmap_fragment.replace(`texelRoughness.g;`,s(o.rough,`texelRoughness.g`)+`;`)).replace(`#include <metalnessmap_fragment>`,ge.metalnessmap_fragment.replace(`texelMetalness.b;`,s(o.metal,`texelMetalness.b`)+`;`)).replace(`#include <aomap_fragment>`,ge.aomap_fragment.replace(`texture2D( aoMap, vAoMapUv ).r`,s(o.ao,`texture2D( aoMap, vAoMapUv ).r`))).replace(`#include <normal_fragment_maps>`,ge.normal_fragment_maps.replace(`mapN.xy *= normalScale;`,`mapN.xy *= normalScale * nsNFade;`)).replace(`#include <lights_physical_fragment>`,`#include <lights_physical_fragment>
material.roughness = min(1.0, material.roughness + ${ns(i)} * (1.0 - nsNFade));`),e.fragmentShader=t})}function os(e,t){e.blending=5,e.blendEquation=100,e.blendSrc=201,e.blendDst=205,e.premultipliedAlpha=!1,t<=e.opacity||ts(e,`nsGlass`,e=>{e.fragmentShader=e.fragmentShader.replace(`#include <opaque_fragment>`,`diffuseColor.a = mix(diffuseColor.a, max(diffuseColor.a, ${ns(t)}), pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 5.0));
#include <opaque_fragment>`)})}function ss(e){let t=e.every(e=>e.geometry.getAttribute(`color`)),n=0,r=0;for(let t of e){let e=t.geometry.getAttribute(`position`).count;n+=e,r+=t.geometry.index?t.geometry.index.count:e}let i=new Float32Array(n*3),a=new Float32Array(n*3),o=new Float32Array(n*2),s=t?new Float32Array(n*3):null,c=new Uint16Array(n*4),l=new Float32Array(n*4),u=n>65535?new Uint32Array(r):new Uint16Array(r),d=new T,f=new T,p=new k,m=0,h=0;for(let t of e){let e=t.geometry,n=e.getAttribute(`position`),r=e.getAttribute(`normal`),g=e.getAttribute(`uv`),_=e.getAttribute(`color`);p.getNormalMatrix(t.matrix);let v=t.matrix.determinant()<0;for(let e=0;e<n.count;e++){if(d.fromBufferAttribute(n,e).applyMatrix4(t.matrix),i.set([d.x,d.y,d.z],(m+e)*3),r?f.fromBufferAttribute(r,e).applyNormalMatrix(p):f.set(0,1,0),a.set([f.x,f.y,f.z],(m+e)*3),g)o.set([g.getX(e),g.getY(e)],(m+e)*2);else{let t=Math.abs(f.x),n=Math.abs(f.y),r=Math.abs(f.z);t>=n&&t>=r?o.set([d.z,d.y],(m+e)*2):n>=r?o.set([d.x,d.z],(m+e)*2):o.set([d.x,d.y],(m+e)*2)}s&&_&&s.set([_.getX(e),_.getY(e),_.getZ(e)],(m+e)*3),c[(m+e)*4]=t.bone,l[(m+e)*4]=1}let y=e.index,b=y?y.count:n.count;for(let e=0;e<b;e+=3){let t=y?y.getX(e):e,n=y?y.getX(e+1):e+1,r=y?y.getX(e+2):e+2;u[h+e]=m+t,u[h+e+1]=m+(v?r:n),u[h+e+2]=m+(v?n:r)}m+=n.count,h+=b}let g=new S;return g.setAttribute(`position`,new j(i,3)),g.setAttribute(`normal`,new j(a,3)),g.setAttribute(`uv`,new j(o,2)),s&&g.setAttribute(`color`,new j(s,3)),g.setAttribute(`skinIndex`,new se(c,4)),g.setAttribute(`skinWeight`,new j(l,4)),g.setIndex(new j(u,1)),g.computeBoundingBox(),g.computeBoundingSphere(),g}var cs={paint_main:1,paint_accent:1,carbon:1,glass:2,lens:1.8,mirror:1.2,reflector:1.2,rim_chrome:1.1,hardware:1,disc:.9,reverse:.6};function ls(t,n){let r=e=>t.get(e),i=new Map,a=e=>{let t=r(e),n=new fe;return t&&(n.color.copy(t.color),n.metalness=t.metalness,n.roughness=t.roughness,n.emissive.copy(t.emissive),n.emissiveIntensity=t.emissiveIntensity,n.side=t.side),n.name=e,n};for(let t of[`paint_main`,`paint_accent`]){let a=r(t),o=new e({name:t});a&&(o.side=a.side),o.normalMap=n.flake,o.clearcoat=1,o.clearcoatRoughness=.04,o.clearcoatNormalMap=n.beads,o.clearcoatNormalScale=new We(.18,.18),o.iridescenceIOR=1.45,o.iridescenceThicknessMinimum=180,o.iridescenceThicknessMaximum=520,i.set(t,o)}{let t=r(`carbon`),a=new e({name:`carbon`,color:new w(.034,.035,.038),metalness:.3,roughness:.38});t&&(a.side=t.side),a.map=n.weaveAlbedo,a.normalMap=n.weaveNormal,a.normalScale.set(Io,Io),a.clearcoat=1,a.clearcoatRoughness=.06,a.clearcoatNormalMap=n.beads,a.clearcoatNormalScale=new We(.18,.18),i.set(`carbon`,a)}{let t=new e({name:`glass`,color:new w(.008,.009,.011),metalness:0,roughness:.02,transparent:!0,opacity:Bo,depthWrite:!1,side:2,specularIntensity:1,ior:1.52});i.set(`glass`,t)}{let t=new e({name:`lens`,color:new w(.006,.006,.007),metalness:0,roughness:.03,transparent:!0,opacity:Ho,depthWrite:!1,side:2,specularIntensity:1,ior:1.49});i.set(`lens`,t)}let o=a(`trim`);o.roughness=.65,i.set(`trim`,o);let s=a(`grille`);s.color.setRGB(.003,.003,.003),s.metalness=.1,s.roughness=.8,i.set(`grille`,s);{let e=a(`grille_mesh`);e.color.setRGB(.035,.035,.037),e.metalness=1,e.roughness=1,e.map=n.meshAlbedo,e.normalMap=n.meshNormal,e.normalScale.set(1,1),e.aoMap=n.meshOrm,e.aoMapIntensity=1,e.roughnessMap=n.meshOrm,e.metalnessMap=n.meshOrm,e.emissive.setRGB(0,0,0),i.set(`grille_mesh`,e)}i.set(`mechanical`,a(`mechanical`));let c=a(`interior`);c.color.setRGB(.012,.012,.013),c.roughness=.75,i.set(`interior`,c);let l=a(`interior_accent`);l.color.setRGB(.03,.0055,.006),l.metalness=0,l.roughness=.78,i.set(`interior_accent`,l);let u=a(`dashboard`);u.emissive.setRGB(.3,.42,.62),u.emissiveIntensity=bo,i.set(`dashboard`,u);let d=a(`hardware`);d.roughness=.32,i.set(`hardware`,d);let f=a(`mirror`);f.color.setRGB(.9,.9,.9),f.roughness=.02,i.set(`mirror`,f);let p=a(`plate`);p.color.setRGB(.015,.016,.018),p.metalness=.3,p.roughness=.45,i.set(`plate`,p);for(let e of[`headlight_L`,`headlight_R`]){let t=a(e);t.color.setRGB(.02,.02,.022),t.metalness=.6,t.roughness=.15,t.emissive.setRGB(.86,.93,1),t.emissiveIntensity=go,t.toneMapped=!0,i.set(e,t)}{let e=a(`taillight`);e.color.setRGB(.03,.002,.002),e.roughness=.2,e.emissive.setRGB(1,.018,.01),e.emissiveIntensity=vo,i.set(`taillight`,e)}{let e=a(`reverse`);e.color.setRGB(.025,.025,.027),e.metalness=0,e.roughness=.35,e.emissive.setRGB(1,.96,.9),e.emissiveIntensity=0,i.set(`reverse`,e)}{let e=a(`signal`);e.color.setRGB(.03,.012,.002),e.roughness=.2,e.emissive.setRGB(1,.35,.02),e.emissiveIntensity=0,i.set(`signal`,e)}let m=a(`reflector`);m.color.setRGB(.8,.8,.82),m.metalness=1,m.roughness=.1,m.emissive.setRGB(0,0,0),i.set(`reflector`,m);let h=a(`rim_chrome`);h.color.setRGB(.62,.63,.65),h.metalness=1,h.roughness=.16,i.set(`rim_chrome`,h);let g=a(`rim_dark`);g.color.setRGB(.02,.02,.022),g.metalness=.7,g.roughness=.38,i.set(`rim_dark`,g);let _=a(`caliper`);_.metalness=.2,_.roughness=.35,i.set(`caliper`,_);let v=a(`disc`);v.roughness=.42,i.set(`disc`,v);let y=a(`tyre_side`);y.color.setRGB(.018,.018,.019),y.roughness=.72,y.metalness=0,i.set(`tyre_side`,y);let b=a(`tyre_tread`);b.color.setRGB(.014,.014,.015),b.roughness=.85,b.metalness=0,i.set(`tyre_tread`,b);for(let[e,n]of t)i.has(e)||i.set(e,n);return i}function us(e,t,n){let r=0;for(let n of t)r=Math.max(r,e.heave+e.pitch*n.z+e.roll*n.x);if(r<=n)return;let i=n/r;e.heave*=i,e.pitch*=i,e.roll*=i}async function ds(e={}){let t=new Ee;t.setMeshoptDecoder(Le);let n=(await t.loadAsync(e.url??Wo(Uo))).scene;n.updateMatrixWorld(!0);let r=n.userData.nightshift;if(r||n.traverse(e=>{!r&&e.userData?.nightshift&&(r=e.userData.nightshift)}),!r)throw Error(`player_car.glb: missing nightshift extras (rebuild: tools/car/build_car.py in Blender, then node tools/car/pack.mjs)`);let i=r,a=e=>new T(e[0],e[1],e[2]),o=new h;o.name=`PlayerCar`;let s=new h;s.name=`BodyAttitude`,s.position.set(0,xo,0);let c=new h;c.name=`Body`,c.position.set(0,-.35,0),o.add(s),s.add(c);let l=[],u=new Map,d=(e,t,n)=>{let r=new Ke;return r.name=e,n&&r.position.copy(n),t.add(r),u.set(e,l.length),l.push(r),r};d(`Body`,c);let f=d(`MirrorL`,c,a(i.parts.MirrorL?.pivot??[-1,.9,-.3])),p=d(`MirrorR`,c,a(i.parts.MirrorR?.pivot??[1,.9,-.3])),m=d(`Steering`,c,a(i.steering.pivot)),g=a(i.steering.axis).normalize(),_=[`FL`,`FR`,`RL`,`RR`],v=[],y=[],b=[];for(let e of _){let t=i.wheels.find(t=>t.key===e);if(!t)throw Error(`player_car.glb: wheel ${e} missing from the extras (tools/car/pack.mjs should have refused this file)`);let n=new h;n.name=`Hub_${e}`,n.position.copy(a(t.hub)),o.add(n),v.push(n),b.push(n.position.clone()),y.push(d(`Wheel_${e}_Spin`,n)),d(`Wheel_${e}_Caliper`,n)}let x=e=>{let t=new De;return t.name=`Anchor_${e}`,t.position.copy(a(i.anchors[e])),c.add(t),t},S={headlightL:x(`headlightL`),headlightR:x(`headlightR`),taillightL:x(`taillightL`),taillightR:x(`taillightR`),exhaustL:x(`exhaustL`),exhaustR:x(`exhaustR`),hoodCam:x(`hoodCam`)},C=/^(Body|MirrorL|MirrorR|Steering|Wheel_(?:FL|FR|RL|RR)_(?:Spin|Caliper))$/,E=new Map,D=new Map;n.traverse(e=>{let t=e;if(!t.isMesh)return;let n=``;for(let e=t;e;e=e.parent)if(C.test(e.name)){n=e.name;break}n||=`Body`;let r=t.material;E.set(r.name,r),D.has(r.name)||D.set(r.name,[]),D.get(r.name).push({geometry:t.geometry,matrix:t.matrixWorld.clone(),bone:u.get(n)})}),o.updateMatrixWorld(!0);let ee=new Te(l),O=es(),k=ls(E,O),te={value:ko},ne={value:1};for(let e of[`paint_main`,`paint_accent`,`carbon`])rs(k.get(e),te,ne);as(k.get(`carbon`),`carbon`,[64,64],[4,12],.06,[10,20],{albedo:O.means.weaveAlbedo}),as(k.get(`grille_mesh`),`mesh`,[zo,Zo(zo)],[5,20],.12,[14,28],O.means.mesh),os(k.get(`glass`),Vo),os(k.get(`lens`),0);let re=e.anisotropy??8,ie=[],ae=0,oe=new T,se=i.dims.width/2,ce=i.dims.length/2,le=i.dims.height+.5;for(let[e,t]of D){let n=ss(t),r=k.get(e);n.getAttribute(`color`)&&(r.vertexColors=!0);let i=new _e(n,r);i.name=`car_${e}`,i.bind(ee);let a=n.boundingSphere.clone();i.boundingSphere=new he(a.center,a.radius+.5),e===`lens`&&(i.renderOrder=1),e===`glass`&&(i.renderOrder=2),(e===`paint_main`||e===`paint_accent`||e===`carbon`)&&(i.onBeforeRender=(e,t,n)=>{oe.setFromMatrixPosition(n.matrixWorld),o.worldToLocal(oe);let r=Math.abs(oe.x)<se&&Math.abs(oe.z)<ce&&oe.y>0&&oe.y<le;ne.value=r?Ao:1}),o.add(i),ie.push(i),ae+=(n.index?.count??0)/3;for(let e of t)e.geometry.dispose()}for(let e of Object.values(O))e instanceof xe&&(e.anisotropy=re);let ue=[...new Set(k.values())];if(e.lighting)for(let t of ue)e.lighting.patchDynamic(t);let de=ue;o.traverse(e=>e.layers.set(nt.PLAYER));let fe=i.dims,pe={length:fe.length,width:fe.width,height:fe.height,wheelBase:fe.wheelBase,trackFront:fe.trackFront,trackRear:fe.trackRear,wheelRadius:fe.wheelRadius??i.wheelRadius,frontAxle:fe.frontAxle,rearAxle:fe.rearAxle,frontOverhang:fe.frontOverhang,rearOverhang:fe.rearOverhang,cgHeight:.45,mass:1500},A=e=>k.get(e),me=A(`paint_main`),ge=A(`paint_accent`),ve=A(`carbon`),ye=A(`glass`),be=A(`lens`),Se=A(`headlight_L`),Ce=A(`headlight_R`),we=A(`taillight`),Oe=A(`reverse`),Ae=A(`caliper`),je=Ae.roughness,Me=A(`rim_chrome`),Ne=A(`rim_dark`),Pe=A(`hardware`),Fe=`graphite`,Ie=!0,Re=0,ze=!1,Be=0,Ve=1,He=!1,Ue=0,We=!0,j=ye.opacity,Ge=be.opacity,qe=ve.color.clone(),Je=ye.color.clone(),Ye=be.color.clone(),Xe=Me.color.clone(),Ze=Me.roughness,Qe=Ne.color.clone(),$e=Ne.roughness,et=Pe.color.clone(),tt=[`interior`,`interior_accent`,`dashboard`,`trim`].map(e=>A(e)).map(e=>({m:e,base:e.color.clone(),glow:e.emissiveIntensity})),rt=.006,M=(e,t,n)=>e+(t-e)*n,it=1,N=new Map;function P(){for(let e of de)e.envMapIntensity=it*(cs[e.name]??1)*(N.get(e)??1)}function F(){let e=ho[Fe],t=Be,n=1-.55*t,r=Math.min(1,Math.max(0,(t-To)/.19999999999999996)),i=(e,t,n)=>e.setRGB(M(t[0]*n,rt,r),M(t[1]*n,rt,r),M(t[2]*n,rt,r));i(me.color,e.base,n),me.metalness=M(e.metalness,.15,r),me.roughness=M(Math.min(1,e.roughness+.35*t),.85,r),me.normalScale.set(e.flake*(1-r),e.flake*(1-r)),me.clearcoat=M(1-.6*t,.05,r),me.clearcoatRoughness=.04+.4*t,me.iridescence=e.iridescence*(1-r),i(ge.color,e.accent,n),ge.metalness=M(e.accentMetal,.15,r),ge.roughness=M(Math.min(1,e.accentRough+.35*t),.85,r),ge.normalScale.set(e.flake*.8*(1-r),e.flake*.8*(1-r)),ge.clearcoat=M(1-.6*t,.05,r),ge.clearcoatRoughness=.04+.4*t,i(ve.color,qe.toArray(),n),ve.roughness=M(Math.min(1,.38+.35*t),.85,r),ve.clearcoat=M(1-.6*t,.05,r),ve.clearcoatRoughness=.06+.4*t;let a=M(1,.12,r);Ae.color.setRGB(e.caliper[0]*a,e.caliper[1]*a,e.caliper[2]*a),Ae.roughness=M(je,.75,r),Me.color.copy(Xe).multiplyScalar(M(1,.3,r)),Me.roughness=M(Ze,.55,r),Ne.color.copy(Qe).multiplyScalar(M(1,.4,r)),Ne.roughness=M($e,.75,r),Pe.color.copy(et).multiplyScalar(M(1,.3,r));for(let e of tt)e.m.color.copy(e.base).multiplyScalar(M(1,.35,r)),e.m.emissiveIntensity=e.glow*(1-r);let o=He?0:Eo*Ve;me.clearcoatNormalScale.set(o,o),ge.clearcoatNormalScale.set(o,o),ve.clearcoatNormalScale.set(o,o),te.value=ko*Ve;let s=Math.min(.4,Math.max(0,t-.4));ye.opacity=M(j+.2*s,.75,r),ye.roughness=M(.02+.25*s,.35,r),ye.color.copy(Je).lerp(new w(rt,rt,rt),r),be.opacity=M(Ge+.3*s,.6,r),be.roughness=M(.03+.3*s,.35,r),be.color.copy(Ye).lerp(new w(rt,rt,rt),r);for(let e of[me,ge,ve])N.set(e,1-.7*r);for(let e of[Me,Ne,Pe])N.set(e,1-.6*r);for(let e of[ye,be])N.set(e,1-.8*r);P()}let at=new w(1,.018,.01);we.emissive.copy(at);function ot(){let e=Be,t=Ie?go:_o;Se.emissiveIntensity=e>.9?0:t,Ce.emissiveIntensity=e>.5&&!We?t*.04:t,we.emissiveIntensity=vo+14*Math.min(1,Math.max(0,Re)),Oe.emissiveIntensity=ze?yo:0}function st(){f.scale.setScalar(Be>.6?1e-4:1),p.scale.setScalar(Be>.85?1e-4:1)}let ct=new ke,lt={heave:0,pitch:0,roll:0},ut=null,dt={root:o,dims:pe,wheelLocal:b,anchors:S,get paint(){return Fe},drawCalls:ie.length,triangles:ae,update(t,n){o.position.copy(n.position),o.quaternion.copy(n.quaternion);let r=n.suspension;lt.heave=Math.max(-.045,Math.min(Co,(r[0]+r[1]+r[2]+r[3])*.25)),lt.pitch=n.bodyPitch,lt.roll=n.bodyRoll,us(lt,b,wo),s.position.y=xo-lt.heave,s.rotation.set(lt.pitch,0,-lt.roll,`XYZ`);let i=e.quality?.level===`low`;i!==He&&(He=i,F());let a=n.steerAngle;v[0].rotation.y=-a,v[1].rotation.y=-a;for(let e=0;e<4;e++)y[e].rotation.x=-n.wheelSpin[e];m.quaternion.copy(ct.setFromAxisAngle(g,-a*So)),Re=n.brake,ze=n.gear===-1,Be>.5?(Ue-=t,Ue<=0&&(We=!We,Ue=We?.05+Math.random()*.6:.03+Math.random()*.08)):We=!0,ot()},setLights(e){e.headlights!==void 0&&(Ie=e.headlights),e.brake!==void 0&&(Re=e.brake),e.reverse!==void 0&&(ze=e.reverse),ot()},setEnvMap(e,t){ut=e,it=t;for(let e of de)e.envMap=ut,e.needsUpdate=!0;P()},setDamage(e){Be=Math.min(1,Math.max(0,e)),F(),st(),ot()},setVisible(e){o.visible=e},setWetness(e){Ve=Math.min(1,Math.max(0,e)),F()},setPaint(e){ho[e]&&(Fe=e,F())}};F(),ot();for(let e of ue)e.side!==2&&(e.side=0);return dt}var fs=Math.PI/180,ps=new T(0,1,0),ms={forward:.62,up:.13,pitch:.05};function hs(e,t,n,r,i,a){let o=Math.exp(-r*i),s=e-n,c=t+r*s;a.x=n+(s+c*i)*o,a.v=(c-r*(s+c*i))*o}var gs=class e{p=new T;v=new T;static tmp={x:0,v:0};step(t,n,r){let i=e.tmp;hs(this.p.x,this.v.x,t.x,n,r,i),this.p.x=i.x,this.v.x=i.v,hs(this.p.y,this.v.y,t.y,n,r,i),this.p.y=i.x,this.v.y=i.v,hs(this.p.z,this.v.z,t.z,n,r,i),this.p.z=i.x,this.v.z=i.v}snap(e){this.p.copy(e),this.v.set(0,0,0)}},_s=class{mode=`chase`;hoodEye={...ms};camera;hoodAnchor;orbit={radius:6.2,height:1.05,speed:.11,angle:2.4,fov:38,targetHeight:.62};snapNext=!0;trauma=0;yaw=0;yawVel=0;chaseOff=new gs;lookOff=new gs;chaseRoll=0;nitroFov=0;speedFov=0;hoodYaw=0;hoodYawVel=0;hoodPitch=0;hoodLagF=0;hoodLagFv=0;hoodBob=0;hoodBobV=0;hoodBlend=0;orbitAngle=0;crashRadius=0;crashHeight=0;crashTime=0;orbitTarget=new gs;orbitPos=new gs;orbitFov=40;cineBasePos=new T;cineBaseQuat=new ke;lastPos=new T;lastQuat=new ke;cineValid=!1;tA=new T;tB=new T;tC=new T;carPos=new T;chasePos=new T;chaseQuat=new ke;hoodPos=new T;hoodQuat=new ke;qTmp=new ke;mTmp=new O;shakeQ=new ke;fwdAxis=new T(0,0,-1);constructor(e,t){this.camera=e,this.hoodAnchor=t?.hoodAnchor}nextMode(){return this.setMode(this.mode===`hood`?`chase`:`hood`),this.mode}setMode(e){if(e===this.mode)return;let t=this.mode;this.mode=e,e===`crash`&&(this.crashTime=0,this.crashRadius=-1),e===`orbit`&&(this.orbitAngle=this.orbit.angle),e===`cinematic`&&(this.cineValid=!1),(t!==`chase`&&t!==`hood`||e!==`chase`&&e!==`hood`)&&(e===`chase`||e===`hood`)&&(this.hoodBlend=+(e===`hood`),this.snapNext=!0),(e===`orbit`||e===`crash`&&t!==`chase`&&t!==`hood`)&&(this.snapNext=!0)}addShake(e){e>0&&(this.trauma=Math.min(1,this.trauma+e))}setOrbit(e){let t=this.orbit;e.radius!==void 0&&(t.radius=e.radius),e.height!==void 0&&(t.height=e.height),e.speed!==void 0&&(t.speed=e.speed),e.fov!==void 0&&(t.fov=e.fov),e.targetHeight!==void 0&&(t.targetHeight=e.targetHeight),e.angle!==void 0&&(t.angle=e.angle,this.orbitAngle=e.angle)}snap(){this.snapNext=!0}update(e,t,n){e=M(Number.isFinite(e)?e:0,0,.1);let r=this.camera,i=this.snapNext;this.snapNext=!1,this.carPos.set(t.position.x,t.position.y,t.position.z),this.trauma=Math.max(0,this.trauma-1.4*e);let a=r.fov;switch(this.mode){case`chase`:case`hood`:{let o=+(this.mode===`hood`);i&&(this.hoodBlend=o);let s=this.updateChase(e,t,n,i),c=this.updateHood(e,t,i);this.hoodBlend=it(this.hoodBlend+Math.sign(o-this.hoodBlend)*(e/.6));let l=P(0,1,this.hoodBlend);r.position.lerpVectors(this.chasePos,this.hoodPos,l),r.quaternion.slerpQuaternions(this.chaseQuat,this.hoodQuat,l),a=N(s,c,l);break}case`orbit`:a=this.updateOrbit(e,t,i);break;case`crash`:a=this.updateCrash(e,t,i);break;case`cinematic`:this.cineValid&&r.position.equals(this.lastPos)&&r.quaternion.equals(this.lastQuat)||(this.cineBasePos.copy(r.position),this.cineBaseQuat.copy(r.quaternion),this.cineValid=!0),r.position.copy(this.cineBasePos),r.quaternion.copy(this.cineBaseQuat)}this.applyShake(n),this.mode!==`cinematic`&&r.position.y<.4&&(r.position.y=.4),Math.abs(r.fov-a)>1e-4&&(r.fov=a,r.updateProjectionMatrix()),this.lastPos.copy(r.position),this.lastQuat.copy(r.quaternion)}updateChase(e,t,n,r){let i=Math.abs(t.speedKmh),a=it(i/300),o=t.velocity.x,s=t.velocity.z,c=Math.hypot(o,s),l=t.heading;if(c>2&&t.speed>0){let e=Math.atan2(o,-s);l=t.heading+.55*at(e-t.heading)*P(2,8,c)}if(r)this.yaw=l,this.yawVel=0;else{let t=vs;hs(at(this.yaw-l),this.yawVel,0,N(5.5,7.5,a),e,t),this.yaw=at(l+t.x),this.yawVel=t.v}let u=Math.sin(this.yaw),d=Math.cos(this.yaw),f=it(-t.accelLong-.25)*it(t.speed/10),p=it(t.accelLong),m=6+.85*a*a+.35*p-.55*f+(t.nitroActive?.3:0),h=1.65+.1*a-.18*f,g=M(-t.accelLat*.42,-.5,.5);this.tA.set(-u*m+d*g,h,d*m+u*g);let _=12+4*a;this.tB.set(u*_,.8,-d*_),r?(this.chaseOff.snap(this.tA),this.lookOff.snap(this.tB)):(this.chaseOff.step(this.tA,7.5,e),this.lookOff.step(this.tB,10,e)),this.chasePos.copy(this.carPos).add(this.chaseOff.p),this.tC.copy(this.carPos).add(this.lookOff.p);let v=P(240,330,i)*.014;v>0&&(this.chasePos.y+=(ut(n*31,11)-.5)*2*v,this.chasePos.x+=(ut(n*27,12)-.5)*2*v*d,this.chasePos.z+=(ut(n*27,12)-.5)*2*v*u),this.chasePos.y<.4&&(this.chasePos.y=.4),this.lookAt(this.chasePos,this.tC,this.chaseQuat);let y=M(t.accelLat*1.8,-2,2)*fs;this.chaseRoll=r?y:F(this.chaseRoll,y,4,e),this.qTmp.setFromAxisAngle(this.fwdAxis,-this.chaseRoll),this.chaseQuat.multiply(this.qTmp);let b=55+17*P(0,1,a);this.speedFov=r?b:F(this.speedFov,b,3,e);let x=+!!t.nitroActive;return this.nitroFov=r?x:F(this.nitroFov,x,x>this.nitroFov?7:1.1,e),this.speedFov+6*this.nitroFov}updateHood(e,t,n){let r=it(Math.abs(t.speedKmh)/300);if(n)this.hoodYaw=t.heading,this.hoodYawVel=0;else{let n=vs;hs(at(this.hoodYaw-t.heading),this.hoodYawVel,0,16,e,n),this.hoodYaw=at(t.heading+n.x),this.hoodYawVel=n.v}let i=vs;hs(this.hoodLagF,this.hoodLagFv,-M(t.accelLong,-1.2,1.2)*.06,9,e,i),this.hoodLagF=n?0:i.x,this.hoodLagFv=n?0:i.v;let a=(t.suspension[0]+t.suspension[1]+t.suspension[2]+t.suspension[3])*.25;hs(this.hoodBob,this.hoodBobV,-a*.5,11,e,i),this.hoodBob=n?0:i.x,this.hoodBobV=n?0:i.v;let o=Math.sin(this.hoodYaw),s=Math.cos(this.hoodYaw);if(this.hoodAnchor){let e=this.hoodEye;this.hoodAnchor.getWorldPosition(this.hoodPos),this.hoodPos.x+=Math.sin(t.heading)*e.forward,this.hoodPos.z-=Math.cos(t.heading)*e.forward,this.hoodPos.y+=e.up}else{let e=Math.sin(t.heading),n=Math.cos(t.heading);this.hoodPos.set(t.position.x+e*.35,1.12,t.position.z-n*.35)}this.hoodPos.x+=o*this.hoodLagF,this.hoodPos.z-=s*this.hoodLagF,this.hoodPos.y+=this.hoodBob;let c=t.bodyPitch*.6+this.hoodEye.pitch;return this.hoodPitch=n?c:F(this.hoodPitch,c,10,e),this.tB.set(this.hoodPos.x+o*20,this.hoodPos.y+Math.tan(this.hoodPitch)*20,this.hoodPos.z-s*20),this.lookAt(this.hoodPos,this.tB,this.hoodQuat),this.qTmp.setFromAxisAngle(this.fwdAxis,-t.bodyRoll*.6),this.hoodQuat.multiply(this.qTmp),68+16*P(0,1,r)+4*this.nitroFov}updateOrbit(e,t,n){let r=this.orbit;this.orbitAngle+=r.speed*e;let i=Math.sin(this.orbitAngle*.7)*.12;return this.tA.set(this.carPos.x+Math.sin(this.orbitAngle)*r.radius,Math.max(.4,r.height+i),this.carPos.z+Math.cos(this.orbitAngle)*r.radius),this.tB.set(this.carPos.x,r.targetHeight,this.carPos.z),n?(this.orbitPos.snap(this.tA),this.orbitTarget.snap(this.tB),this.orbitFov=r.fov):(this.orbitPos.step(this.tA,3,e),this.orbitTarget.step(this.tB,4,e),this.orbitFov=F(this.orbitFov,r.fov,2,e)),this.camera.position.copy(this.orbitPos.p),this.lookAt(this.orbitPos.p,this.orbitTarget.p,this.camera.quaternion),this.orbitFov}updateCrash(e,t,n){let r=this.camera;if(this.crashTime+=e,this.crashRadius<0||n){let e=r.position.x-this.carPos.x,t=r.position.z-this.carPos.z;this.crashRadius=M(Math.hypot(e,t),4,30),this.crashHeight=M(r.position.y-this.carPos.y,.8,20),this.orbitAngle=Math.atan2(e,t),this.orbitPos.snap(r.position),this.tB.copy(this.carPos).y+=.6,this.orbitTarget.snap(this.tB),this.orbitFov=r.fov}return this.crashRadius=F(this.crashRadius,14.5,1.1,e),this.crashHeight=F(this.crashHeight,7.6,.75,e),this.orbitAngle+=.16*e*P(0,1.5,this.crashTime),this.tA.set(this.carPos.x+Math.sin(this.orbitAngle)*this.crashRadius,Math.max(.6,this.carPos.y+this.crashHeight),this.carPos.z+Math.cos(this.orbitAngle)*this.crashRadius),this.tB.set(this.carPos.x,Math.max(.3,this.carPos.y+.6),this.carPos.z),this.orbitPos.step(this.tA,2.2,e),this.orbitTarget.step(this.tB,5,e),this.orbitFov=F(this.orbitFov,50,1.2,e),r.position.copy(this.orbitPos.p),this.lookAt(this.orbitPos.p,this.orbitTarget.p,r.quaternion),this.orbitFov}lookAt(e,t,n){this.mTmp.lookAt(e,t,ps),n.setFromRotationMatrix(this.mTmp)}applyShake(e){let t=this.trauma*this.trauma;if(t<=1e-5)return;let n=this.camera,r=e*18,i=bs,a=2.5*fs*t;this.tA.set(i(r,1)*a,i(r,2)*a,i(r,3)*a*.7),this.shakeQ.setFromEuler(ys.set(this.tA.x,this.tA.y,this.tA.z)),n.quaternion.multiply(this.shakeQ);let o=.25*t;this.tA.set(i(r,4)*o,i(r,5)*o*.7,i(r,6)*o*.5).applyQuaternion(n.quaternion),n.position.add(this.tA)}},vs={x:0,v:0},ys=new g;function bs(e,t){return(ut(e,t)-.5)*2}function H(e,t,...n){let[r,...i]=e.split(`.`),a=document.createElement(r||`div`);if(i.length&&(a.className=i.join(` `)),t)for(let[e,n]of Object.entries(t))n!==void 0&&n!==!1&&a.setAttribute(e,n===!0?``:String(n));for(let e of n)e!=null&&e!==!1&&a.append(typeof e==`string`?document.createTextNode(e):e);return a}function xs(e,t,...n){let r=document.createElementNS(`http://www.w3.org/2000/svg`,e);for(let[e,n]of Object.entries(t))n!==void 0&&n!==!1&&r.setAttribute(e,String(n));return r.append(...n),r}var Ss=class{node;value=``;constructor(e=``){this.node=document.createTextNode(e),this.value=e}set(e){return e!==this.value&&(this.value=e,this.node.data=e,!0)}get(){return this.value}};function Cs(e,t,n){e.hasAttribute(t)!==n&&e.toggleAttribute(t,n)}function ws(e,t){Cs(e,`data-open`,t),e.inert=!t,e.setAttribute(`aria-hidden`,t?`false`:`true`)}var Ts=()=>typeof matchMedia==`function`&&matchMedia(`(prefers-reduced-motion: reduce)`).matches;function Es(e){let t={up:0,right:90,down:180,left:270}[e];return xs(`svg`,{viewBox:`0 0 12 12`,class:`ns-arrow`,"aria-hidden":`true`,style:`transform: rotate(${t}deg)`},xs(`path`,{d:`M6 2.2v7.6M2.8 5.2 6 2.2l3.2 3`,fill:`none`,stroke:`currentColor`,"stroke-width":1.4,"stroke-linecap":`round`,"stroke-linejoin":`round`}))}function Ds(...e){let t=H(`kbd.ns-key`);return t.append(...e),t}function Os(e,t=``){let n=H(`${e}.ns-wordmark${t?`.`+t:``}`,{"aria-label":`Nightshift`});return n.append(H(`span.ns-wm-a`,{"aria-hidden":`true`},`NIGHT`),H(`span.ns-wm-b`,{"aria-hidden":`true`},`SHIFT`)),n}var ks={display:`assets/fonts/saira-latin-var.woff2`,text:`assets/fonts/inter-latin-var.woff2`},As=null;function js(e){return new URL(`./`+e,document.baseURI).href}function Ms(){if(As)return As;if(typeof FontFace>`u`||!document.fonts)return As=Promise.resolve();let e=[new FontFace(`NS Display`,`url("${js(ks.display)}") format("woff2")`,{weight:`100 900`,stretch:`50% 125%`,style:`normal`,display:`swap`}),new FontFace(`NS Text`,`url("${js(ks.text)}") format("woff2")`,{weight:`100 900`,style:`normal`,display:`swap`})];for(let t of e)document.fonts.add(t);return As=Promise.all(e.map(e=>e.load().catch(t=>console.warn(`[ui] font failed`,e.family,t)))).then(()=>void 0),As}var Ns=(e,t)=>Math.round(Math.max(0,Math.min(1,e))*t)/t,Ps=new Intl.NumberFormat(`en-US`,{maximumFractionDigits:0});function Fs(e){return Ps.format(Math.max(0,Math.floor(e)))}function Is(e){let t=Math.max(0,e),n=Math.floor(t/60),r=Math.floor(t%60),i=Math.floor(t*10%10),a=e=>String(e).padStart(2,`0`);return{main:n>=60?`${Math.floor(n/60)}:${a(n%60)}:${a(r)}`:`${a(n)}:${a(r)}`,frac:`.${i}`}}function Ls(e){return(Math.max(0,e)/1e3).toFixed(2)}var Rs=3,zs=9,Bs=!1,Vs=class{el;popupHost;hints;vignette;distText=new Ss(`0.00`);timeMain=new Ss(`00:00`);timeFrac=new Ss(`.0`);scoreText=new Ss(`0`);comboWrap;comboValue;comboText=new Ss(`×1`);comboBar;digits=[];gearText=new Ss(`N`);rpmFill;rpmWrap;nitroWrap;nitroFill;integrityWrap;integrityText=new Ss(`100`);integrityFill;last={speed:NaN,rpm:NaN,band:``,nitro:NaN,nitroOn:!1,combo:NaN,comboT:NaN,dmg:NaN,dmgLevel:-1,vig:NaN,hintsOn:!1,score:NaN};hintsEnabled=!1;hintsHideAt=zs;lastSurvival=0;constructor(){let e=H(`div.ns-hud__tl.ns-corner`,null,H(`div.ns-stat`,null,H(`span.ns-label`,null,`Distance`),H(`span.ns-stat__value`,null,this.distText.node,H(`span.ns-unit`,null,`km`))),H(`span.ns-vrule`,{"aria-hidden":`true`}),H(`div.ns-stat`,null,H(`span.ns-label`,null,`Time`),H(`span.ns-stat__value`,null,this.timeMain.node,H(`span.ns-frac`,null,this.timeFrac.node))));this.comboBar=H(`span.ns-combo__fill`),this.comboValue=H(`span.ns-combo__value`,null,this.comboText.node),this.comboWrap=H(`div.ns-combo`,null,H(`div.ns-combo__head`,null,H(`span.ns-label.ns-label--amber`,null,`Combo`),this.comboValue),H(`span.ns-combo__track`,null,this.comboBar)),this.popupHost=H(`div.ns-popups`,{"aria-live":`polite`});let t=H(`div.ns-hud__tr.ns-corner`,null,H(`div.ns-score`,null,H(`span.ns-label`,null,`Score`),H(`span.ns-score__value`,null,this.scoreText.node)),this.comboWrap,this.popupHost),n=H(`span.ns-speed__num`,{"aria-hidden":`true`});for(let e=0;e<3;e++){let e=new Ss(`0`),t=H(`span.ns-digit`,null,e.node);n.append(t),this.digits.push({el:t,t:e})}this.rpmFill=H(`span.ns-rpm__fill`),this.rpmWrap=H(`div.ns-rpm`,{"aria-hidden":`true`},H(`span.ns-rpm__track`,null,this.rpmFill,H(`span.ns-rpm__red`))),this.nitroFill=H(`span.ns-meter__fill`),this.nitroWrap=H(`div.ns-meter.ns-meter--nitro`,null,H(`span.ns-label`,null,`Nitro`),H(`span.ns-meter__track`,null,this.nitroFill,H(`span.ns-meter__glow`))),this.integrityFill=H(`span.ns-meter__fill`),this.integrityWrap=H(`div.ns-meter.ns-meter--integrity`,null,H(`span.ns-label`,null,`Integrity`),H(`span.ns-meter__track`,null,this.integrityFill),H(`span.ns-meter__value`,null,this.integrityText.node,`%`));let r=H(`div.ns-hud__br.ns-corner`,null,H(`div.ns-speed`,null,H(`div.ns-gear`,null,H(`span.ns-label`,null,`Gear`),H(`span.ns-gear__value`,null,this.gearText.node)),H(`div.ns-speed__main`,null,n,H(`span.ns-speed__unit`,null,`km/h`))),this.rpmWrap,this.nitroWrap,this.integrityWrap),i=(e,t)=>H(`div.ns-hint`,null,H(`span.ns-hint__keys`,null,...e.map(e=>Ds(...e))),H(`span.ns-hint__label`,null,t));this.hints=H(`div.ns-hints`,{"aria-hidden":`true`},H(`div.ns-hints__group`,null,i([[`W`],[Es(`up`)]],`Accelerate`),i([[`S`],[Es(`down`)]],`Brake`),i([[`A`],[`D`]],`Steer`),i([[`Shift`]],`Nitro`)),H(`div.ns-hints__group`,null,i([[`Space`]],`Handbrake`),i([[`C`]],`Camera`),i([[`Esc`]],`Pause`))),this.vignette=H(`div.ns-vignette`,{"aria-hidden":`true`}),this.el=H(`div.ns-layer.ns-hud`,{"aria-hidden":`true`},this.vignette,e,t,r,this.hints)}resetRun(){this.hintsEnabled=!Bs,this.hintsHideAt=zs,this.lastSurvival=0;for(let e of Array.from(this.popupHost.children))e.remove()}noteDriveInput(){this.hintsEnabled&&(this.hintsHideAt=Math.min(this.hintsHideAt,this.lastSurvival+Rs))}setHintsAllowed(e){e||this.disableHints(),this.applyHints(this.hintsEnabled&&e)}disableHints(){this.hintsEnabled&&(Bs=!0),this.hintsEnabled=!1}applyHints(e){e!==this.last.hintsOn&&(this.last.hintsOn=e,Cs(this.hints,`data-on`,e))}update(e){let t=this.last,n=Math.min(999,Math.round(Math.abs(e.speedKmh)));if(n!==t.speed){t.speed=n;let e=String(n).padStart(3,`0`),r=n===0?2:3-String(n).length;for(let t=0;t<3;t++){let n=this.digits[t];n.t.set(e[t]),Cs(n.el,`data-ghost`,t<r)}}this.gearText.set(e.gear<0?`R`:e.gear===0?`N`:String(e.gear));let r=Ns(e.rpm01,200);r!==t.rpm&&(t.rpm=r,this.rpmFill.style.transform=`scaleX(${r})`);let i=e.rpm01>.93?`hot`:e.rpm01>.8?`warm`:`normal`;i!==t.band&&(t.band=i,this.rpmWrap.setAttribute(`data-band`,i));let a=Ns(e.nitro01,200);a!==t.nitro&&(t.nitro=a,this.nitroFill.style.transform=`scaleX(${a})`,Cs(this.nitroWrap,`data-full`,a>=.999)),e.nitroActive!==t.nitroOn&&(t.nitroOn=e.nitroActive,Cs(this.nitroWrap,`data-active`,e.nitroActive)),this.distText.set(Ls(e.distance));let o=Is(e.survivalTime);this.timeMain.set(o.main),this.timeFrac.set(o.frac);let s=Math.floor(e.score);s!==t.score&&(t.score=s,this.scoreText.set(Fs(s)));let c=Math.max(1,Math.floor(e.combo));if(c!==t.combo){let e=Number.isFinite(t.combo)&&c>t.combo;t.combo=c,Cs(this.comboWrap,`data-on`,c>1),c>1&&this.comboText.set(`×${c}`),e&&c>1&&this.pulse(this.comboValue)}let l=Ns(e.comboTimer01,300);l!==t.comboT&&(t.comboT=l,this.comboBar.style.transform=`scaleX(${l})`);let u=Math.max(0,Math.min(1,e.damage01)),d=Math.round((1-u)*100);d!==t.dmg&&(t.dmg=d,this.integrityText.set(String(d)),this.integrityFill.style.transform=`scaleX(${d/100})`);let f=u<.06?0:u<.4?1:u<.7?2:3;f!==t.dmgLevel&&(t.dmgLevel=f,this.integrityWrap.setAttribute(`data-level`,String(f)));let p=Ns(Math.max(0,(u-.45)/.55),40);p!==t.vig&&(t.vig=p,this.vignette.style.opacity=String(p*.85)),this.lastSurvival=e.survivalTime,this.hintsEnabled&&e.survivalTime>=this.hintsHideAt&&this.disableHints(),this.applyHints(this.hintsEnabled)}pulse(e){Ts()||(e.getAnimations().forEach(e=>e.cancel()),e.animate([{transform:`scale(1)`,textShadow:`0 0 0 rgba(246,166,60,0)`},{transform:`scale(1.22)`,textShadow:`0 0 18px rgba(246,166,60,0.65)`,offset:.3},{transform:`scale(1)`,textShadow:`0 0 0 rgba(246,166,60,0)`}],{duration:320,easing:`cubic-bezier(0.23, 1, 0.32, 1)`}))}},Hs=new Set([`ArrowUp`,`KeyW`]),Us=new Set([`ArrowDown`,`KeyS`]),Ws=new Set([`ArrowLeft`,`KeyA`]),Gs=new Set([`ArrowRight`,`KeyD`]),Ks=new Set([`Enter`,`NumpadEnter`,`Space`]),qs=new Set([`Escape`,`Backspace`]),Js=class{items;sound;index=0;onBack=null;constructor(e,t){this.items=e,this.sound=t,e.forEach((e,t)=>{e.el.setAttribute(`data-nav`,``),!e.el.hasAttribute(`tabindex`)&&!(e.el instanceof HTMLButtonElement)&&(e.el.tabIndex=-1),e.el.addEventListener(`pointerenter`,e=>{e.pointerType===`mouse`&&this.index!==t&&this.select(t,!0)}),e.el.addEventListener(`click`,n=>{n.target.closest(`[data-subcontrol]`)||(this.index!==t&&this.select(t,!1),e.activate?.())})}),this.select(0,!1,!1)}select(e,t,n=!0){let r=this.items.length;if(!r)return;e=(e%r+r)%r;let i=this.items[this.index];i&&i.el.removeAttribute(`data-selected`),this.index=e;let a=this.items[e];a.el.setAttribute(`data-selected`,``),n&&!a.el.closest(`[inert]`)&&a.el.focus({preventScroll:!0}),t&&this.sound(`uiHover`)}refresh(e=this.index){this.select(e,!1,!0)}handleKey(e){let t=e.code||e.key;if(Hs.has(t)||t===`Tab`&&e.shiftKey)return this.select(this.index-1,!0),!0;if(Us.has(t)||t===`Tab`)return this.select(this.index+1,!0),!0;let n=this.items[this.index];return Ws.has(t)||Gs.has(t)?(n?.adjust&&n.adjust(Ws.has(t)?-1:1),!0):Ks.has(t)?(e.repeat||n?.activate?.(),!0):qs.has(t)?(!e.repeat&&this.onBack&&this.onBack(),!0):!1}};function Ys(e,t={}){let n=H(`button.ns-btn`,{type:`button`});t.primary&&n.classList.add(`ns-btn--primary`);let r=H(`span.ns-btn__label`,null,e);return n.append(H(`span.ns-btn__bar`,{"aria-hidden":`true`}),r),t.sub&&n.append(H(`span.ns-btn__sub`,null,t.sub)),t.hint&&n.append(H(`span.ns-btn__hint`,{"aria-hidden":`true`},t.hint)),n}function Xs(e,t,n){let r=H(`div.ns-row`);return r.append(H(`span.ns-row__label`,null,e),t),n&&r.append(n),r}function Zs(e,t,n,r){let i=H(`div.ns-seg`,{role:`radiogroup`,"aria-label":e,"data-subcontrol":``});i.style.setProperty(`--n`,String(t.length));let a=H(`span.ns-seg__thumb`,{"aria-hidden":`true`});i.append(a);let o=-1,s=t.map((e,t)=>{let n=H(`button.ns-seg__opt`,{type:`button`,role:`radio`,tabindex:-1},e);return n.addEventListener(`click`,()=>u(t)),i.append(n),n}),c=Xs(e,i);c.classList.add(`ns-row--seg`);function l(e){e!==o&&(o=e,s.forEach((t,n)=>t.setAttribute(`aria-checked`,n===e?`true`:`false`)),a.style.transform=`translateX(${e*100}%)`)}function u(e){e=Math.max(0,Math.min(t.length-1,e)),e!==o&&(l(e),r(`uiClick`),n(e))}return{el:c,set:l,adjust:e=>u(o+e),activate:()=>u((o+1)%t.length)}}function Qs(e,t,n,r=.05){let i=H(`span.ns-slider__fill`),a=H(`span.ns-slider__rail`,null,H(`span.ns-slider__thumb`)),o=H(`div.ns-slider`,{"data-subcontrol":``},H(`span.ns-slider__track`,null,i),a),s=H(`span.ns-row__value`),c=Xs(e,o,s);c.classList.add(`ns-row--slider`),c.setAttribute(`role`,`slider`),c.setAttribute(`aria-label`,e),c.setAttribute(`aria-valuemin`,`0`),c.setAttribute(`aria-valuemax`,`100`);let l=-1;function u(e){if(e=Math.max(0,Math.min(1,e)),e===l)return;l=e,i.style.transform=`scaleX(${e})`,a.style.transform=`translateX(${(e-1)*100}%)`;let t=String(Math.round(e*100));s.textContent=t,c.setAttribute(`aria-valuenow`,t)}function d(e,r){e=Math.round(Math.max(0,Math.min(1,e))*100)/100,e!==l&&(u(e),r&&n(`uiClick`),t(e))}let f=-1,p=e=>{let t=o.getBoundingClientRect();return(e.clientX-t.left)/Math.max(1,t.width)};o.addEventListener(`pointerdown`,e=>{f===-1&&e.button===0&&(f=e.pointerId,o.setPointerCapture(e.pointerId),c.setAttribute(`data-dragging`,``),d(p(e),!1))}),o.addEventListener(`pointermove`,e=>{e.pointerId===f&&d(p(e),!1)});let m=e=>{e.pointerId===f&&(f=-1,c.removeAttribute(`data-dragging`),n(`uiClick`))};return o.addEventListener(`pointerup`,m),o.addEventListener(`pointercancel`,m),{el:c,set:u,adjust:e=>d(l+e*r,!0)}}function $s(e,t,n){let r=H(`span.ns-switch__state`),i=Xs(e,H(`span.ns-switch-wrap`,null,r,H(`span.ns-switch`,{"aria-hidden":`true`},H(`span.ns-switch__knob`))));i.classList.add(`ns-row--toggle`),i.setAttribute(`role`,`switch`),i.setAttribute(`aria-label`,e);let a=null;function o(e){e!==a&&(a=e,i.setAttribute(`aria-checked`,e?`true`:`false`),i.toggleAttribute(`data-on`,e),r.textContent=e?`On`:`Off`)}function s(e){e!==a&&(o(e),n(`uiClick`),t(e))}return{el:i,set:o,activate:()=>s(!a),adjust:e=>s(e>0)}}var ec=class{el;nav;cause;score;badge;best;stats;summary=null;raf=0;counting=!1;guardUntil=0;constructor(e,t){let n=(e,t)=>{let n=H(`span.ns-go__stat-value`);return[H(`div.ns-go__stat`,null,H(`span.ns-label`,null,e),H(`span.ns-go__stat-line`,null,n,t?H(`span.ns-unit`,null,t):null)),n]},[r,i]=n(`Distance`,`km`),[a,o]=n(`Top speed`,`km/h`),[s,c]=n(`Near misses`),[l,u]=n(`Survival time`),[d,f]=n(`Best combo`),[p,m]=n(`Risk bonus`);this.stats={distance:i,top:o,near:c,time:u,combo:f,risk:m},this.cause=H(`div.ns-go__cause`),this.score=H(`div.ns-go__score`,null,`0`),this.badge=H(`span.ns-badge`,null,`New best`),this.best=H(`div.ns-go__best`);let h=Ys(`Play again`,{primary:!0,hint:`Enter`}),g=Ys(`Main menu`,{hint:`Esc`});this.nav=new Js([{el:h,activate:t.again},{el:g,activate:t.menu}],e),this.nav.onBack=t.menu;let _=H(`div.ns-go__panel.ns-stagger`,null,H(`div.ns-eyebrow`,null,`Run over`),this.cause,H(`div.ns-go__scorehead`,null,H(`span.ns-label`,null,`Final score`),this.badge),this.score,H(`div.ns-go__grid`,null,r,a,s,l,d,p),this.best,H(`div.ns-go__actions`,{role:`menu`},h,g));this.el=H(`section.ns-layer.ns-go`,{"aria-label":`Run summary`},H(`div.ns-scrim.ns-scrim--go`),_)}setSummary(e){this.summary=e,this.cause.textContent=e.cause||`Wrecked`,this.stats.distance.textContent=Ls(e.distance),this.stats.top.textContent=String(Math.round(e.topSpeedKmh)),this.stats.near.textContent=String(e.nearMisses);let t=Is(e.survivalTime);this.stats.time.textContent=t.main+t.frac,this.stats.combo.textContent=e.bestCombo>1?`×${Math.floor(e.bestCombo)}`:`—`,this.stats.risk.textContent=e.riskBonus>0?`+${Fs(e.riskBonus)}`:`0`,this.best.replaceChildren(H(`span.ns-label`,null,`Best score`),H(`span.ns-go__best-value`,null,Fs(Math.max(e.bestScore,e.isNewBest?e.score:0)))),this.el.toggleAttribute(`data-newbest`,e.isNewBest),this.score.textContent=`0`,this.badge.removeAttribute(`data-on`)}play(){cancelAnimationFrame(this.raf),this.counting=!1,this.guardUntil=performance.now()+350,this.nav.refresh(0);let e=this.summary;if(!e)return;let t=Math.max(0,Math.floor(e.score)),n=()=>{this.counting=!1,this.score.textContent=Fs(t),e.isNewBest&&this.badge.setAttribute(`data-on`,``)};if(Ts()||t===0)return n();let r=Math.min(1400,650+Math.log10(t+1)*120),i=performance.now()+180;this.counting=!0;let a=e=>{let o=Math.max(0,Math.min(1,(e-i)/r)),s=1-(1-o)**4;this.score.textContent=Fs(t*s),o<1?this.raf=requestAnimationFrame(a):n()};this.raf=requestAnimationFrame(a)}stop(){cancelAnimationFrame(this.raf),this.counting&&this.summary&&(this.counting=!1,this.score.textContent=Fs(Math.max(0,Math.floor(this.summary.score))),this.summary.isNewBest&&this.badge.setAttribute(`data-on`,``))}};function tc(){try{let e=localStorage.getItem(`nightshift.best`);if(e===null)return null;let t=Number(e);return Number.isFinite(t)&&t>0?t:null}catch{return null}}var nc=[`low`,`medium`,`high`,`ultra`],rc=class{sound;actions;el;screens;current=null;returnTo=`main`;bestLine;quality;volume;mute;constructor(e,t){this.sound=e,this.actions=t;let n=Os(`h1`),r=H(`p.ns-tagline`,null,`Survive the Midnight.`),i=Ys(`Play`,{primary:!0}),a=Ys(`Settings`),o=Ys(`Controls`);this.bestLine=H(`div.ns-bestline`);let s=H(`div.ns-kbnote`,{role:`note`},H(`div.ns-kbnote__icon`,{"aria-hidden":`true`},...[`W`,`A`,`S`,`D`].map(e=>Ds(e))),H(`p.ns-kbnote__title`,null,`NIGHTSHIFT needs a keyboard`),H(`p.ns-kbnote__body`,null,`Steering, braking and nitro live on the keys and there are no touch controls. Open this page on a computer to drive.`),H(`p.ns-kbnote__hint`,null,`Keyboard connected? Press any key.`)),c=new Js([{el:i,activate:()=>(this.sound(`uiStart`),this.actions.play())},{el:a,activate:()=>this.open(`settings`,!0)},{el:o,activate:()=>this.open(`controls`,!0)}],e),l=H(`section.ns-screen.ns-screen--main.ns-stagger`,{"aria-label":`Main menu`},H(`header.ns-brand`,null,n,H(`span.ns-brand__rule`,{"aria-hidden":`true`}),r),s,H(`nav.ns-list`,{role:`menu`},i,a,o),this.bestLine,H(`footer.ns-foot`,null,`Best experienced with a keyboard`,H(`span.ns-dot`,{"aria-hidden":`true`},`·`),`headphones recommended`)),u=Ys(`Resume`,{primary:!0,hint:`Esc`}),d=Ys(`Restart`,{hint:`R`}),f=Ys(`Settings`),p=Ys(`Quit to menu`),m=new Js([{el:u,activate:()=>(this.sound(`uiClick`),this.actions.resume())},{el:d,activate:()=>(this.sound(`uiStart`),this.actions.restart())},{el:f,activate:()=>this.open(`settings`,!0)},{el:p,activate:()=>(this.sound(`uiBack`),this.actions.quit())}],e);m.onBack=()=>(this.sound(`uiBack`),this.actions.pauseToggle());let h=H(`section.ns-screen.ns-screen--pause.ns-stagger`,{"aria-label":`Paused`},H(`header.ns-head`,null,H(`div.ns-eyebrow`,null,`Run paused`),H(`h2.ns-title`,null,`Paused`)),H(`nav.ns-list`,{role:`menu`},u,d,f,p));this.quality=Zs(`Graphics quality`,[`Low`,`Medium`,`High`,`Ultra`],e=>this.actions.setQuality(nc[e]),e),this.volume=Qs(`Master volume`,e=>this.actions.setVolume(e),e),this.mute=$s(`Mute audio`,e=>this.actions.setMuted(e),e);let g=Ys(`Back`,{hint:`Esc`});g.classList.add(`ns-btn--back`);let _=new Js([this.quality,this.volume,this.mute,{el:g,activate:()=>this.back()}],e);_.onBack=()=>this.back();let v=H(`section.ns-screen.ns-screen--settings.ns-stagger`,{"aria-label":`Settings`},H(`header.ns-head`,null,H(`div.ns-eyebrow`,null,`Options`),H(`h2.ns-title`,null,`Settings`)),H(`div.ns-rows`,null,this.quality.el,this.volume.el,this.mute.el),H(`div.ns-list.ns-list--back`,null,g),ic(!0)),y=Ys(`Back`,{hint:`Esc`});y.classList.add(`ns-btn--back`);let b=new Js([{el:y,activate:()=>this.back()}],e);b.onBack=()=>this.back();let x=e=>Ds(e),S=()=>H(`span.ns-or`,null,`/`),C=(e,t)=>H(`div.ns-ctl`,null,H(`span.ns-ctl__keys`,null,...e),H(`span.ns-ctl__label`,null,t)),w=H(`section.ns-screen.ns-screen--controls.ns-stagger`,{"aria-label":`Controls`},H(`header.ns-head`,null,H(`div.ns-eyebrow`,null,`Keyboard`),H(`h2.ns-title`,null,`Controls`)),H(`div.ns-ctls`,null,C([x(`W`),S(),x(Es(`up`))],`Accelerate`),C([x(`S`),S(),x(Es(`down`))],`Brake / Reverse`),C([x(`A`),x(`D`),S(),x(Es(`left`)),x(Es(`right`))],`Steer`),C([x(`Space`)],`Handbrake`),C([x(`Shift`)],`Nitro`),C([x(`C`)],`Change camera`),C([x(`Esc`),S(),x(`P`)],`Pause`),C([x(`R`)],`Quick restart`)),H(`div.ns-list.ns-list--back`,null,y));this.screens={main:{el:l,nav:c,onShow:()=>this.renderBest()},pause:{el:h,nav:m},settings:{el:v,nav:_},controls:{el:w,nav:b}};for(let e of Object.values(this.screens))ws(e.el,!1);this.el=H(`div.ns-layer.ns-menu`,null,H(`div.ns-scrim.ns-scrim--menu`,{"aria-hidden":`true`}),l,h,v,w)}get screen(){return this.current}get nav(){return this.current?this.screens[this.current].nav:null}open(e,t=!1){t&&(this.sound(`uiClick`),(this.current===`main`||this.current===`pause`)&&(this.returnTo=this.current)),(e===`main`||e===`pause`)&&(this.returnTo=e),this.current&&this.current!==e&&ws(this.screens[this.current].el,!1),this.current=e;let n=this.screens[e];n.onShow?.(),ws(n.el,!0),n.nav.refresh(0),this.el.setAttribute(`data-screen`,e)}close(){this.current&&ws(this.screens[this.current].el,!1),this.current=null}back(){if(this.current===`settings`||this.current===`controls`){this.sound(`uiBack`);let e=this.current;this.open(this.returnTo);let t=this.screens[this.returnTo].nav,n=t.items.findIndex(t=>t.el.textContent?.toLowerCase().startsWith(e));n>=0&&t.refresh(n)}}setSettings(e){this.quality.set(Math.max(0,nc.indexOf(e.quality))),this.volume.set(e.volume),this.mute.set(e.muted)}renderBest(){let e=tc();this.bestLine.replaceChildren(),e!==null&&this.bestLine.append(H(`span.ns-label`,null,`Best score`),H(`span.ns-bestline__value`,null,Fs(e)))}};function ic(e){let t=(e,t)=>H(`span.ns-legend__item`,null,...e,H(`span`,null,t));return H(`div.ns-legend`,{"aria-hidden":`true`},t([Ds(Es(`up`)),Ds(Es(`down`))],`Select`),e?t([Ds(Es(`left`)),Ds(Es(`right`))],`Adjust`):null,t([Ds(`Enter`)],`Confirm`),t([Ds(`Esc`)],`Back`))}var ac={nearMiss:1700,bonus:2100,warning:2600,info:2e3},oc=4,sc=220;function cc(e){let t=e.trim(),n=null,r=null,i=/\s*[x×]\s?(\d+)$/i.exec(t);i&&(r=`×${i[1]}`,t=t.slice(0,i.index));let a=/^([+\-−]\s?[\d,.]+)\s*(.*)$/.exec(t)??/^(.*?)\s*([+\-−]\s?[\d,.]+)$/.exec(t);if(a){let e=/^[+\-−]/.test(a[1]);n=(e?a[1]:a[2]).replace(/\s/g,``),t=e?a[2]:a[1];let r=Number(n.slice(1).replace(/,/g,``));Number.isFinite(r)&&Number.isInteger(r)&&(n=n[0]+r.toLocaleString(`en-US`))}return{points:n,label:t.trim(),mult:r}}var lc=class{host;live=[];constructor(e){this.host=e}push(e,t){let{points:n,label:r,mult:i}=cc(e),a=H(`div.ns-popup__inner`,null,n?H(`span.ns-popup__pts`,null,n):null,r?H(`span.ns-popup__label`,null,r):null,i?H(`span.ns-popup__mult`,null,i):null),o=H(`div.ns-popup`,{"data-kind":t},a);this.host.prepend(o);let s={el:o,leaving:!1,timer:window.setTimeout(()=>this.remove(s),ac[t])};this.live.unshift(s),this.live.filter(e=>!e.leaving).slice(oc).forEach(e=>this.remove(e)),this.layout(),o.setAttribute(`data-enter`,``),requestAnimationFrame(()=>requestAnimationFrame(()=>o.removeAttribute(`data-enter`)))}clear(){for(let e of this.live)clearTimeout(e.timer),e.el.remove();this.live=[]}remove(e){e.leaving||(e.leaving=!0,clearTimeout(e.timer),e.el.setAttribute(`data-leave`,``),window.setTimeout(()=>{e.el.remove(),this.live=this.live.filter(t=>t!==e)},sc),this.layout())}layout(){let e=0;for(let t of this.live)t.el.style.translate=`0 ${e*120}%`,t.leaving||e++}},uc=class{el;text;eyebrow;current=null;constructor(){this.text=H(`div.ns-banner__text`),this.eyebrow=H(`div.ns-banner__eyebrow`),this.el=H(`div.ns-banner`,{role:`status`,"aria-live":`assertive`},H(`span.ns-banner__rule.ns-banner__rule--l`,{"aria-hidden":`true`}),H(`div.ns-banner__body`,null,this.eyebrow,this.text),H(`span.ns-banner__rule.ns-banner__rule--r`,{"aria-hidden":`true`}))}set(e,t=`warning`){if(e===null){this.current=null,this.el.removeAttribute(`data-open`);return}let n=e!==this.current||this.el.getAttribute(`data-kind`)!==t;this.current=e,this.el.setAttribute(`data-kind`,t),this.eyebrow.textContent=t===`warning`?`Warning`:`Notice`,this.text.textContent=e,(n||!this.el.hasAttribute(`data-open`))&&(this.el.hasAttribute(`data-open`)&&!Ts()&&this.text.animate([{opacity:.2,filter:`blur(4px)`},{opacity:1,filter:`blur(0)`}],{duration:220,easing:`ease-out`}),this.el.setAttribute(`data-open`,``))}},dc=new Set([`menu`,`paused`,`gameover`]),fc=new Set([`intro`,`playing`,`crashed`]),pc=new Set([`KeyW`,`KeyA`,`KeyS`,`KeyD`,`ArrowUp`,`ArrowDown`,`ArrowLeft`,`ArrowRight`,`ShiftLeft`,`ShiftRight`,`Space`]),mc=new Set([`KeyP`,`KeyR`,`KeyC`,`ShiftLeft`,`ShiftRight`,`Tab`]);function hc(e){Ms();let{events:t}=e,n=0,r=t=>{if(t===`uiHover`){let e=performance.now();if(e-n<45)return;n=e}e.onSound?.(t)},i=document.documentElement.dataset.nsTouch===`1`||typeof matchMedia==`function`&&matchMedia(`(hover: none) and (pointer: coarse)`).matches&&!matchMedia(`(any-pointer: fine)`).matches,a=H(`span.ns-progress__fill`),o=new Ss(`0%`),s=new Ss(`Loading`),c=H(`section.ns-layer.ns-loading`,{role:`progressbar`,"aria-label":`Loading`,"aria-valuemin":0,"aria-valuemax":100},H(`div.ns-loading__inner`,null,Os(`div`,`ns-wordmark--loading`),H(`div.ns-progress`,null,H(`span.ns-progress__track`,null,a)),H(`div.ns-loading__meta`,null,H(`span.ns-loading__label`,null,s.node),H(`span.ns-loading__pct`,null,o.node)))),l=!1,u=0,d=e=>()=>{l||(l=!0,clearTimeout(u),u=window.setTimeout(()=>l=!1,1500),S(),e())},f=new rc(r,{play:d(()=>t.emit(`uiPlay`,{})),resume:d(()=>t.emit(`uiResume`,{})),pauseToggle:d(()=>t.emit(`uiPauseToggle`,{})),restart:d(()=>t.emit(`uiRestart`,{})),quit:d(()=>t.emit(`uiQuitToMenu`,{})),setQuality:e=>t.emit(`uiSetQuality`,{level:e}),setVolume:e=>t.emit(`uiSetVolume`,{master:e}),setMuted:e=>t.emit(`uiSetMuted`,{muted:e})}),p=new ec(r,{again:d(()=>(r(`uiStart`),t.emit(`uiRestart`,{}))),menu:d(()=>(r(`uiBack`),t.emit(`uiQuitToMenu`,{})))}),m=new Vs,h=new lc(m.popupHost),g=new uc,_=H(`section.ns-layer.ns-intro`,{"aria-live":`polite`},H(`div.ns-intro__inner`,null,H(`div.ns-intro__text`,null,`Get ready`),H(`span.ns-intro__line`,{"aria-hidden":`true`}))),v=(()=>{try{return new URLSearchParams(location.search).has(`debug`)}catch{return!1}})(),y=new Ss(``),b=v?H(`div.ns-debug`,{"aria-hidden":`true`},y.node):null,x=H(`div.ns`,{"data-state":`boot`},m.el,g.el,_,f.el,p.el,c,b);Cs(x,`data-touch`,i),e.root.append(x);for(let e of[f.el,p.el,_,m.el])ws(e,!1);ws(c,!0);function S(){let e=document.activeElement;e instanceof HTMLElement&&x.contains(e)&&e.blur()}let C=`boot`;function w(e){let t=C;C=e,l=!1,x.setAttribute(`data-state`,e),e!==`boot`&&ws(c,!1),(e===`intro`||e===`playing`&&(t===`menu`||t===`gameover`||t===`boot`))&&(m.resetRun(),h.clear(),g.set(null)),e===`menu`?(ws(f.el,!0),f.open(`main`)):e===`paused`?(ws(f.el,!0),f.open(`pause`)):(f.close(),ws(f.el,!1)),e===`gameover`?(ws(p.el,!0),p.play(),g.set(null)):(p.stop(),ws(p.el,!1)),ws(_,e===`intro`),ws(m.el,e===`playing`||e===`paused`||e===`crashed`),e===`crashed`?m.el.setAttribute(`data-dim`,`crash`):e===`paused`?m.el.setAttribute(`data-dim`,`pause`):m.el.removeAttribute(`data-dim`),E(e===`crashed`?1/0:0),document.documentElement.toggleAttribute(`data-ns-play`,fc.has(e)),m.setHintsAllowed(e===`intro`||e===`playing`),(e===`menu`||e===`gameover`)&&h.clear(),dc.has(e)||S()}let T=0;function E(e){clearTimeout(T),e<=0?C!==`crashed`&&Cs(m.el,`data-glare`,!1):(Cs(m.el,`data-glare`,!0),Number.isFinite(e)&&(T=window.setTimeout(()=>C!==`crashed`&&Cs(m.el,`data-glare`,!1),e)))}return t.on(`explosion`,e=>{(C===`playing`||C===`intro`)&&E(1300+500*Math.min(2.5,e.scale))}),window.addEventListener(`keydown`,e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(!dc.has(C)){(C===`intro`||C===`playing`)&&(pc.has(e.code)&&m.noteDriveInput(),e.code===`Tab`&&e.preventDefault());return}if(i&&!x.hasAttribute(`data-kb`)&&C===`menu`){if(/^(Shift|Control|Alt|Meta)/.test(e.code)||e.code===``)return;x.setAttribute(`data-kb`,``),f.nav?.refresh(0),e.preventDefault(),e.stopImmediatePropagation();return}let t=!1;if(C===`gameover`){if(!p.el.hasAttribute(`data-open`))return;performance.now()<p.guardUntil?t=/^(Enter|NumpadEnter|Space|KeyR|Escape)$/.test(e.code):e.code===`KeyR`&&!e.repeat?(p.nav.items[0].activate?.(),t=!0):t=p.nav.handleKey(e)}else{let n=f.nav;if(!n)return;C===`paused`&&f.screen===`pause`&&e.code===`KeyR`&&!e.repeat?(n.items[1].activate?.(),t=!0):C===`paused`&&f.screen===`pause`&&e.code===`KeyP`&&!e.repeat?(n.onBack?.(),t=!0):t=n.handleKey(e)}!t&&mc.has(e.code)&&(t=!0),t&&(e.preventDefault(),e.stopImmediatePropagation())},{capture:!0}),{setLoading(e,t){let n=Math.max(0,Math.min(1,e));a.style.transform=`scaleX(${n})`;let r=Math.round(n*100);o.set(`${r}%`),c.setAttribute(`aria-valuenow`,String(r)),t!==void 0&&s.set(t)},setState:w,updateHud(e){m.update(e)},popup(e,t){C!==`menu`&&C!==`gameover`&&h.push(e,t)},banner(e,t){g.set(e,t)},showGameOver(e){p.setSummary(e),C===`gameover`&&p.play()},setSettings(e){f.setSettings(e)},setDebug(e){if(!b)return;y.set(e);let t=e.length>0;Cs(b,`data-on`,t),Cs(x,`data-debug`,t)}}}function gc(e){let t=e>>>0||2654435769;return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}var U=(e,t,n)=>t+(n-t)*e(),_c=e=>10**(e/20),vc=Math.PI*2;function yc(e,t){let n=Math.max(1,Math.ceil(e*t));return{sr:e,L:new Float32Array(n),R:new Float32Array(n)}}function bc(e,t){let n=new Float32Array(e);for(let r=0;r<e;r++)n[r]=t()*2-1;return n}function xc(e,t){let n=new Float32Array(e),r=0,i=0,a=0,o=0,s=0,c=0,l=0;for(let u=0;u<e;u++){let e=t()*2-1;r=.99886*r+e*.0555179,i=.99332*i+e*.0750759,a=.969*a+e*.153852,o=.8665*o+e*.3104856,s=.55*s+e*.5329522,c=-.7616*c-e*.016898,n[u]=(r+i+a+o+s+c+l+e*.5362)*.11,l=e*.115926}return n}function Sc(e,t){let n=new Float32Array(e),r=0;for(let i=0;i<e;i++)r=(r+.02*(t()*2-1))*.997,n[i]=r*3.5;return n}var Cc=class{sr;type;b0=1;b1=0;b2=0;a1=0;a2=0;z1=0;z2=0;constructor(e,t=`lowpass`,n=1e3,r=.707,i=0){this.sr=e,this.type=t,this.set(n,r,i)}set(e,t=.707,n=0){let r=this.sr;e=Math.min(Math.max(e,5),r*.49),t=Math.max(t,.05);let i=vc*e/r,a=Math.cos(i),o=Math.sin(i)/(2*t),s=10**(n/40),c=1,l=0,u=0,d=1,f=0,p=0;switch(this.type){case`lowpass`:c=(1-a)/2,l=1-a,u=c,d=1+o,f=-2*a,p=1-o;break;case`highpass`:c=(1+a)/2,l=-(1+a),u=c,d=1+o,f=-2*a,p=1-o;break;case`bandpass`:c=o,l=0,u=-o,d=1+o,f=-2*a,p=1-o;break;case`notch`:c=1,l=-2*a,u=1,d=1+o,f=-2*a,p=1-o;break;case`peak`:c=1+o*s,l=-2*a,u=1-o*s,d=1+o/s,f=-2*a,p=1-o/s;break;case`lowshelf`:{let e=2*Math.sqrt(s)*o;c=s*(s+1-(s-1)*a+e),l=2*s*(s-1-(s+1)*a),u=s*(s+1-(s-1)*a-e),d=s+1+(s-1)*a+e,f=-2*(s-1+(s+1)*a),p=s+1+(s-1)*a-e;break}case`highshelf`:{let e=2*Math.sqrt(s)*o;c=s*(s+1+(s-1)*a+e),l=-2*s*(s-1+(s+1)*a),u=s*(s+1+(s-1)*a-e),d=s+1-(s-1)*a+e,f=2*(s-1-(s+1)*a),p=s+1-(s-1)*a-e;break}}return this.b0=c/d,this.b1=l/d,this.b2=u/d,this.a1=f/d,this.a2=p/d,this}tick(e){let t=this.b0*e+this.z1;return this.z1=this.b1*e-this.a1*t+this.z2,this.z2=this.b2*e-this.a2*t,t}};function W(e,t,n,r,i=.707,a=0){let o=e.length,s=typeof r==`function`?r:null,c=new Cc(t,n,s?s(0):r,i,a);for(let t=0;t<o;t++)s&&!(t&31)&&c.set(s(t/o),i,a),e[t]=c.tick(e[t]);return e}function wc(e,t,n,r,i=.707){return W(W(e,t,n,r,i),t,n,r,i)}function Tc(e,t,n=18){let r=Math.exp(-vc*n/t),i=0,a=0;for(let t=0;t<e.length;t++){let n=e[t]-i+r*a;i=e[t],a=n,e[t]=n}return e}function Ec(e,t,n,r){let i=e.length,a=r??new Float32Array(i);for(let r of n){if(r.f>=t*.47)continue;let n=Math.exp(-6.9/(r.t60*t)),o=vc*r.f/t,s=2*n*Math.cos(o),c=-n*n,l=r.amp*Math.sin(o),u=0,d=0;for(let t=0;t<i;t++){let n=e[t]*l+s*u+c*d;d=u,u=n,a[t]+=n}}return a}function Dc(e,t,n){return e<0?0:e<t?e/t:Math.exp(-(e-t)/n)}function Oc(e,t,n,r){if(e<0)return 0;if(e<t)return .5-.5*Math.cos(Math.PI*e/t);if(e<t+n)return 1;let i=(e-t-n)/r;return i>=1?0:.5+.5*Math.cos(Math.PI*i)}function kc(e,t,n,r=0){for(let i=0;i<e.length;i++)e[i]*=n(i/t-r);return e}function Ac(e,t=1){let n=Math.tanh(t);for(let r=0;r<e.length;r++)e[r]=Math.tanh(e[r]*t)/n;return e}function jc(e,t){for(let n=0;n<e.length;n++)e[n]*=t;return e}function Mc(e,t,n=0,r=1){n=Math.round(n);let i=Math.min(t.length,e.length-n);for(let a=Math.max(0,-n);a<i;a++)e[n+a]+=t[a]*r}function G(e,t,n,r,i){let a=(Math.max(-1,Math.min(1,i))+1)*Math.PI/4;Mc(e.L,t,n,r*Math.cos(a)),Mc(e.R,t,n,r*Math.sin(a))}function Nc(e,t,n){let r=e.slice(),i=gc(n);for(let e=0;e<4;e++){let e=Math.round(t*U(i,.0011,.0063)),n=.55,a=new Float32Array(e),o=0;for(let t=0;t<r.length;t++){let i=a[o],s=r[t]+n*i;r[t]=i-n*s,a[o]=s,o=(o+1)%e}}return r}function Pc(e,t,n,r){let i=new Float32Array(e),a=typeof n==`function`?n:null,o=new Float64Array(r.length);for(let s=0;s<e;s++){let c=a?a(s/e):n,l=s/t,u=0;for(let e=0;e<r.length;e++){let n=r[e],i=c*n.ratio;if(i>=t*.45)continue;o[e]+=i/t;let a=n.decay?Math.exp(-l/n.decay):1;u+=Math.sin(vc*o[e])*n.amp*a}i[s]=u}return i}var Fc=(e,t=1.15)=>Array.from({length:e},(e,n)=>({ratio:n+1,amp:1/(n+1)**+t}));function Ic(e,t,n,r){let i=new Float32Array(e),a=0;for(let o=0;o<e;o++){let e=o/t;a+=n(e)/t,i[o]=Math.sin(vc*a)*r(e)}return i}function Lc(e,t={}){let{room:n=.8,damp:r=.4,wet:i=.3,dry:a=1,predelay:o=.01}=t,s=e.sr,c=s/44100,l=[1116,1188,1277,1356,1422,1491,1557,1617],u=[556,441,341,225],d=.7+.28*n,f=Math.round(o*s),p=(e,t)=>{let n=e.length,i=new Float32Array(n),a=new Float32Array(n);for(let t=f;t<n;t++)a[t]=e[t-f]*.015;for(let e of l){let o=Math.round((e+t)*c),s=new Float32Array(o),l=0,u=0;for(let e=0;e<n;e++){let t=s[l];u=t*(1-r)+u*r,s[l]=a[e]+u*d,i[e]+=t,l=l+1===o?0:l+1}}for(let e of u){let r=Math.round((e+t)*c),a=new Float32Array(r),o=0;for(let e=0;e<n;e++){let t=a[o],n=i[e];i[e]=t-n,a[o]=n+t*.5,o=o+1===r?0:o+1}}return i},m=p(e.L,0),h=p(e.R,23);for(let t=0;t<e.L.length;t++)e.L[t]=e.L[t]*a+m[t]*i,e.R[t]=e.R[t]*a+h[t]*i;return e}function Rc(e){let t=0;for(let n=0;n<e.L.length;n++){let r=Math.abs(e.L[n]),i=Math.abs(e.R[n]);r>t&&(t=r),i>t&&(t=i)}return t}function zc(e,t=.9){let n=Rc(e);if(n>1e-9){let r=t/n;jc(e.L,r),jc(e.R,r)}return e}function Bc(e){let t=0;for(let n=0;n<e.L.length;n++)t+=e.L[n]*e.L[n]+e.R[n]*e.R[n];return Math.sqrt(t/(2*e.L.length))}function Vc(e,t=.25){let n=Bc(e);return n>1e-9&&(jc(e.L,t/n),jc(e.R,t/n)),e}function Hc(e,t=.001,n=.03){Tc(e.L,e.sr),Tc(e.R,e.sr);let r=e.L.length,i=Math.max(1,Math.round(t*e.sr)),a=Math.max(1,Math.round(n*e.sr));for(let t=0;t<i&&t<r;t++){let n=.5-.5*Math.cos(Math.PI*t/i);e.L[t]*=n,e.R[t]*=n}for(let t=0;t<a&&t<r;t++){let n=.5-.5*Math.cos(Math.PI*t/a);e.L[r-1-t]*=n,e.R[r-1-t]*=n}return e}function Uc(e,t,n,r){let i=yc(e,t+n);r(i);let a=Math.round(t*e),o=Math.round(n*e),s=yc(e,t);for(let t of[`L`,`R`]){let n=i[t];Tc(n,e);let r=s[t];r.set(n.subarray(0,a));for(let e=0;e<o;e++){let t=e/o,i=Math.sin(t*Math.PI/2),s=Math.cos(t*Math.PI/2);r[e]=n[e]*i+n[a+e]*s}}return s}var Wc=48e3,Gc=e=>Math.min(e,Wc);function Kc(e,t){let n;try{n=new AudioBuffer({numberOfChannels:2,length:e.L.length,sampleRate:e.sr})}catch(r){if(!t)throw r;n=t.createBuffer(2,e.L.length,e.sr)}return n.copyToChannel(e.L,0),n.copyToChannel(e.R,1),n}var qc=e=>440*2**(e/12);function Jc(e,t,n,r,i=1){return kc(Pc(Math.ceil(e*n),e,t,[{ratio:1,amp:1,decay:r},{ratio:2,amp:.32*i,decay:r*.55},{ratio:3.01,amp:.14*i,decay:r*.35},{ratio:4.12,amp:.07*i,decay:r*.22},{ratio:5.43,amp:.035*i,decay:r*.15}]),e,e=>Math.min(1,e/.003))}function Yc(e,t,n,r,i=.3){let a=Math.ceil(e*(r*6+.01)),o=new Float32Array(a),s=0;for(let c=0;c<a;c++){let a=c/e;s+=n/e,o[c]=Math.sin(s*Math.PI*2)*Math.exp(-a/r)*Math.min(1,a/6e-4)+(t()*2-1)*i*Math.exp(-a/6e-4)}return o}function Xc(e,t){let n=yc(e,.09),r=Yc(e,t,3300,.0055,.2);return W(r,e,`highpass`,900),G(n,r,0,.6,-.08),G(n,Nc(r,e,3),0,.6,.08),n}function Zc(e,t){let n=yc(e,.2),r=Yc(e,t,1350,.016,.25),i=Yc(e,t,2950,.007,0),a=Yc(e,t,210,.022,0);return Mc(r,i,0,.45),Mc(r,a,0,.55),G(n,r,0,.8,0),Lc(n,{room:.2,wet:.06})}function Qc(e,t){let n=yc(e,.28),r=Yc(e,t,1150,.014,.2),i=Yc(e,t,760,.02,.15);return G(n,r,0,.7,.05),G(n,i,.065*e,.75,-.05),Lc(n,{room:.2,wet:.06})}function $c(e,t){let n=2.4,r=yc(e,n),i=.42,a=xc(Math.ceil(e*n),t);W(a,e,`bandpass`,e=>250*18**Math.min(1,e*n/i),1.3),kc(a,e,e=>e<i?(e/i)**2.2:Math.exp(-(e-i)/.12)),G(r,a,0,.55,-.2),G(r,Nc(a,e,61),0,.55,.2);let o=Ic(Math.ceil(e*1.2),e,e=>42+40*Math.exp(-e/.05),e=>Dc(e,.002,.3));Ac(o,1.8),G(r,o,i*e,.9,0);let s=[-19,-12,-5,-4,0];return s.forEach((t,n)=>{let a=Pc(Math.ceil(e*1.98),e,qc(t)*(1+(n-2)*.0015),Fc(10,1.6));wc(a,e,`lowpass`,e=>2400*Math.exp(-e*2.2)+500,.6),kc(a,e,e=>Dc(e,.025,.65)),G(r,a,i*e,.16,n/(s.length-1)*1.2-.6)}),G(r,Jc(e,qc(12),1.2,.5,.7),i*e,.22,.15),Lc(r,{room:.82,damp:.45,wet:.3,predelay:.02})}function el(e,t){let n=.85,r=yc(e,n),i=Math.ceil(e*n),a=bc(i,t);W(a,e,`bandpass`,e=>2800*.28**e,1.3),kc(a,e,e=>Oc(e,.09,.02,.4)),G(r,a,0,.9,-.3),G(r,Nc(a,e,67),0,.9,.3);let o=Pc(i,e,e=>{let t=e*n;return qc(7)*1.5**Math.min(1,Math.max(0,(t-.03)/.16))},[{ratio:1,amp:1},{ratio:2,amp:.25},{ratio:3,amp:.08}]);return kc(o,e,e=>Dc(e-.02,.04,.22)),G(r,o,0,.17,.1),Lc(r,{room:.5,wet:.16})}function tl(e,t){let n=yc(e,1.3);[7,11,14,19].forEach((t,r)=>{G(n,Jc(e,qc(t),1,.32,.8),r*.065*e,.42-r*.04,-.3+r*.2)});let r=bc(Math.ceil(e*.5),t);return W(r,e,`highpass`,7e3),kc(r,e,e=>Dc(e-.12,.05,.12)),G(n,r,0,.06,.4),Lc(n,{room:.6,wet:.22})}function nl(e,t){let n=yc(e,.6);for(let[t,r]of[[0,880],[.2,880]]){let i=Pc(Math.ceil(e*.14),e,r,[{ratio:1,amp:1},{ratio:2,amp:.3},{ratio:3,amp:.12},{ratio:.5,amp:.25}]);kc(i,e,e=>Oc(e,.006,.085,.035)),G(n,i,t*e,.6,0)}return Lc(n,{room:.3,wet:.1})}function rl(e,t){let n=4.2,r=yc(e,n),i=Ic(Math.ceil(e*2),e,e=>36+30*Math.exp(-e/.08),e=>Dc(e,.003,.7));Ac(i,2),G(r,i,0,.95,0);let a=Sc(Math.ceil(e*2.5),t);wc(a,e,`lowpass`,180),kc(a,e,e=>Dc(e,.01,.6)),G(r,a,0,.6,-.2),G(r,Nc(a,e,71),0,.6,.2);let o=[-31,-24,-21,-17,-11];o.forEach((t,i)=>{let a=Pc(Math.ceil(e*n),e,e=>qc(t)*(1-.03*e)*(1+(i-2)*.002),Fc(14,1.3));wc(a,e,`lowpass`,e=>1100*Math.exp(-e*2.5)+220,.7),kc(a,e,e=>Oc(e,.04,.4,3.2)),G(r,a,0,.11,i/(o.length-1)*1-.5)});let s=bc(Math.ceil(e*n),t);return W(s,e,`bandpass`,2300,6),kc(s,e,e=>Oc(e,.6,.6,2.2)),G(r,s,0,.12,.3),Lc(r,{room:.9,damp:.6,wet:.35,predelay:.03})}function il(e,t){let n=2.6,r=yc(e,n);[0,4,7,12,16,19].forEach((t,n)=>{G(r,Jc(e,qc(t),1.6,.6,.9),n*.075*e,.3,-.5+n*.2)}),[-12,-5,0,4].forEach((t,i)=>{let a=Pc(Math.ceil(e*n),e,qc(t)*(1+(i-1.5)*.002),Fc(8,1.7));W(a,e,`lowpass`,1500,.6),kc(a,e,e=>Oc(e,.35,.4,1.6)),G(r,a,0,.07,i%2?.4:-.4)});let i=new Float32Array(Math.ceil(e*n));for(let n=0;n<40;n++){let n=U(t,.3,2);Mc(i,Yc(e,t,U(t,4e3,9e3),U(t,.01,.03),0),n*e,.1*t())}return G(r,i,0,.8,-.3),G(r,Nc(i,e,79),0,.8,.3),Lc(r,{room:.75,wet:.28,predelay:.02})}function al(e,t,n,r,i,a,o=1.6){return Ac(Ic(Math.ceil(e*t),e,e=>r+(n-r)*Math.exp(-e/i),e=>Dc(e,.003,a)),o)}function ol(e,t,n,r,i,a=`white`){let o=Math.ceil(e*n),s=a===`white`?bc(o,t):a===`pink`?xc(o,t):Sc(o,t);return i(s),kc(s,e,r)}var sl=(e,t,n,r,i,a=1)=>Array.from({length:t},()=>({f:n*(r/n)**+e(),t60:U(e,i[0],i[1]),amp:U(e,.2,1)**+a}));function cl(e,t,n,r,i=.002,a=0){let o=Math.ceil(e*n),s=new Float32Array(o),c=Math.ceil(i*e),l=Math.round(a*e);for(let e=0;e<c&&l+e<o;e++)s[l+e]=(t()*2-1)*(1-e/c);return Ec(s,e,r)}function ll(e,t,n,r,i,a=1.2){let o=Math.ceil(e*n),s=new Float32Array(o);for(let n=0;n<o;n++)if(t()<r(n/e)/e){let r=t()**1.8*(t()<.5?-1:1),i=Math.ceil(e*U(t,3e-4,.002));for(let e=0;e<i&&n+e<o;e++)s[n+e]+=r*(1-e/i)*(t()*2-1)}return W(s,e,`bandpass`,Math.sqrt(i[0]*i[1]),a),W(s,e,`highpass`,i[0]*.7),s}function ul(e,t,n,r,i=.5){let a=yc(e,t),o=Nc(n,e,r),s=1-i*.3,c=i*.5,l=Math.min(a.L.length,n.length);for(let e=0;e<l;e++)a.L[e]=n[e]*s+o[e]*c,a.R[e]=n[e]*s-o[e]*c;return a}function dl(e,t,n=1){let r=1.2+.3*n,i=yc(e,r);G(i,ol(e,t,.03,e=>Dc(e,3e-4,.004),t=>W(t,e,`highpass`,2500)),0,.9,0);let a=Math.round(90*n);for(let n=0;n<a;n++){let o=n<a*.7,s=o?-Math.log(1-t()*.98)*.07:U(t,.15,r-.25),c=U(t,2600,10500),l=U(t,.012,o?.07:.11),u=Math.ceil(e*l*4),d=new Float32Array(u),f=t(),p=t(),m=U(t,1.47,2.3);for(let n=0;n<u;n++){let r=n/e;f+=c/e,p+=c*m/e,d[n]=(Math.sin(f*6.2832)+.45*Math.sin(p*6.2832)+(t()*2-1)*.6*Math.exp(-r/7e-4))*Math.exp(-r/l)}let h=(o?.5:.28)*t()**1.4*Math.exp(-s/.6);G(i,d,s*e,h,U(t,-.85,.85))}let o=ol(e,t,.5,e=>Dc(e,.001,.08),t=>{W(t,e,`highpass`,3500),W(t,e,`peak`,7e3,1,4)});return G(i,o,0,.35,-.2),G(i,Nc(o,e,3),0,.35,.2),Lc(i,{room:.35,damp:.5,wet:.12})}function fl(e,t){let n=yc(e,1);G(n,al(e,.5,150,85,.03,.07,1.4),0,.9,0);let r=cl(e,t,1,sl(t,12,260,4200,[.05,.3]),.003);G(n,r,0,.55,-.15),G(n,Nc(r,e,5),0,.45,.15),G(n,ol(e,t,.05,e=>Dc(e,4e-4,.006),t=>W(t,e,`bandpass`,2600,.8)),0,.8,.1);for(let r=0;r<6;r++){let r=U(t,.04,.35);G(n,cl(e,t,.25,sl(t,5,900,5e3,[.02,.08]),.001),r*e,.25*Math.exp(-r/.2),U(t,-.7,.7))}return Lc(n,{room:.3,wet:.1})}function pl(e,t){let n=2.4,r=yc(e,n);G(r,al(e,1,95,48,.06,.2,2.2),0,1,0),G(r,ol(e,t,.6,e=>Dc(e,.002,.09),t=>wc(t,e,`lowpass`,420),`pink`),0,.8,0);let i=sl(t,18,180,5200,[.04,.22]),a=new Float32Array(Math.ceil(e*n));for(let n=0;n<55;n++){let n=-Math.log(1-t()*.97)*.11,r=Math.round(n*e),i=Math.ceil(e*U(t,8e-4,.004)),o=t()**.8*Math.exp(-n/.35);for(let e=0;e<i&&r+e<a.length;e++)a[r+e]+=(t()*2-1)*o}let o=Ec(a,e,i),s=W(a.slice(),e,`highpass`,1800);for(let e=0;e<o.length;e++)o[e]=o[e]*.8+s[e]*1.4;G(r,o,0,.6,-.2),G(r,Nc(o,e,9),0,.6,.2);let c=dl(e,t,.8);Mc(r.L,c.L,.012*e,.5),Mc(r.R,c.R,.012*e,.5);let l=ll(e,t,n,e=>e<.25?0:160*Math.exp(-(e-.25)/.5),[1500,7e3],.9);return G(r,l,0,.6,-.3),G(r,Nc(l,e,13),0,.6,.3),Lc(r,{room:.55,damp:.45,wet:.14})}function ml(e,t){let n=1.1,r=Math.ceil(e*n),i=new Float32Array(r);for(let e=0;e<r;e++)t()<.018&&(i[e]=(t()*2-1)*(.3+t()));let a=Ec(i,e,sl(t,16,600,6800,[.03,.15])),o=bc(r,t);W(o,e,`highpass`,3500);let s=1,c=new Float32Array(r);for(let n=0;n<r;n++){n&127||(s=.4+.6*t());let r=n/e;c[n]=(a[n]*.7+o[n]*.25*s)*Oc(r,.02,.55,.45)}return Mc(c,al(e,.3,140,90,.03,.05),0,.5),Lc(ul(e,n,c,17,.6),{room:.3,wet:.08})}function hl(e,t,n=!1){let r=n?6.5:3.8,i=yc(e,r),a=ol(e,t,.05,e=>Dc(e,2e-4,n?.009:.006),t=>{W(t,e,`highpass`,600),W(t,e,`peak`,3500,.8,4)});Ac(a,2),G(i,a,0,1,-.05),G(i,Nc(a,e,23),0,.8,.05),G(i,al(e,n?2.2:1.4,n?54:62,n?30:36,n?.35:.25,n?.55:.36,2),0,1.25,0);let o=ol(e,t,1.6,e=>Dc(e,.002,n?.35:.22),t=>{wc(t,e,`lowpass`,e=>2200*Math.exp(-e*4)+250,.7)},`pink`);Ac(o,1.8),G(i,o,0,.9,-.1),G(i,Nc(o,e,29),0,.9,.1);let s=ol(e,t,r,e=>Dc(e,.06,n?1.8:.9)*(e<.04?0:1),t=>{wc(t,e,`lowpass`,750,.6),W(t,e,`highpass`,60)},`brown`);{let n=1,r=1;for(let i=0;i<s.length;i++)i%Math.round(e*.06)===0&&(r=.55+.9*t()),n+=(r-n)*.0012,s[i]*=n}if(G(i,s,0,.9,-.35),G(i,Nc(s,e,31),0,.9,.35),n)for(let n=0;n<7;n++){let n=U(t,.4,3.2);G(i,ol(e,t,2.2,e=>Oc(e,U(t,.1,.35),.1,U(t,.8,1.6)),n=>wc(n,e,`lowpass`,U(t,140,320)),`brown`),n*e,U(t,.35,.7)*Math.exp(-n/2.5),U(t,-.7,.7))}let c=ll(e,t,r,e=>e<.15?0:(n?260:170)*Math.exp(-(e-.15)/(n?1.6:.9)),[1200,6500],.8);G(i,c,0,.8,-.4),G(i,Nc(c,e,37),0,.8,.4);for(let a=0;a<(n?22:12);a++){let n=U(t,.3,r*.7);G(i,cl(e,t,.35,sl(t,6,500,4800,[.03,.12]),.001),n*e,.3*Math.exp(-n/1.5),U(t,-.8,.8))}return Lc(i,{room:n?.85:.75,damp:.55,wet:.22,predelay:.03})}function gl(e,t){let n=U(t,4.8,6.2),r=yc(e,n);G(r,ol(e,t,.6,e=>Oc(e,.02,.05,.4),t=>wc(t,e,`lowpass`,1100),`pink`),U(t,0,.1)*e,.45,U(t,-.4,.4));for(let i=0;i<16;i++){let a=t()**1.5*(n-1.8),o=U(t,1,2.4);G(r,ol(e,t,o,e=>Oc(e,U(t,.08,.5),U(t,0,.3),o*.6),n=>{wc(n,e,`lowpass`,U(t,110,380),.7),W(n,e,`highpass`,28)},`brown`),a*e,U(t,.4,1)*Math.exp(-a/2.6),Math.sin(i*.9+t()*2)*.7)}return G(r,ol(e,t,n,e=>Oc(e,.6,1,n-1.6),t=>wc(t,e,`lowpass`,120),`brown`),0,.35,0),Lc(r,{room:.92,damp:.7,wet:.35,predelay:.05})}function _l(e,t){let n=1.2,r=yc(e,n),i=ol(e,t,.4,e=>Dc(e,.002,.06),t=>{W(t,e,`lowpass`,3200),W(t,e,`highpass`,200)},`pink`);G(r,i,0,.9,-.1),G(r,Nc(i,e,41),0,.9,.1),G(r,ol(e,t,.9,e=>Oc(e,.02,.05,.6),t=>W(t,e,`bandpass`,e=>700-350*e,.9),`white`),.01*e,.6,0);for(let n=0;n<34;n++){let n=U(t,.06,1),i=U(t,700,2200),a=U(t,.01,.03);G(r,Ic(Math.ceil(e*a*3),e,e=>i*(1+25*e),e=>Dc(e,8e-4,a)),n*e,.25*t()**1.2*Math.exp(-n/.5),U(t,-.8,.8))}return G(r,ll(e,t,n,e=>400*Math.exp(-e/.25),[2e3,8e3]),0,.5,.3),r}function vl(e,t){let n=1.1,r=yc(e,n);G(r,cl(e,t,.08,[{f:3100,t60:.03,amp:1},{f:5200,t60:.02,amp:.6}],6e-4),0,.5,0);let i=ol(e,t,.7,e=>Dc(e-.012,.008,.18),t=>{W(t,e,`highpass`,1800),W(t,e,`peak`,5200,1.2,5)});return G(r,i,0,.6,-.15),G(r,Nc(i,e,43),0,.6,.15),G(r,ol(e,t,n,e=>Oc(e-.02,.35,.1,.55),t=>W(t,e,`bandpass`,e=>350*9**e,1.4),`pink`),0,.9,0),G(r,al(e,.6,95,55,.05,.12,1.5),.03*e,.6,0),Lc(r,{room:.3,wet:.08})}function yl(e,t){let n=.9,r=yc(e,n),i=ol(e,t,n,e=>Dc(e,.006,.22)*(1-.35*Math.max(0,Math.sin(e*2*Math.PI*26))*Math.exp(-e/.15)),t=>{W(t,e,`bandpass`,e=>3200*.3**e,1.1)});return G(r,i,0,.9,-.1),G(r,Nc(i,e,47),0,.9,.1),G(r,ol(e,t,.12,e=>Dc(e-.05,5e-4,.012),t=>W(t,e,`bandpass`,1500,1)),0,.8,0),r}function bl(e,t){let n=U(t,.65,.95),r=Math.ceil(e*n),i=new Float32Array(r),a=U(t,405,425),o=a*1.26;for(let[t,s]of[[a,1],[o,.85]])Mc(i,Pc(r,e,e=>t*(1-.02*Math.exp(-e*n/.04)),Fc(18,.9)),0,s);return W(i,e,`peak`,1700,1.2,7),W(i,e,`peak`,3100,1.5,5),W(i,e,`lowpass`,6500),W(i,e,`highpass`,300),Ac(i,1.6),kc(i,e,e=>Oc(e,.012,n-.08,.06)),Lc(ul(e,n+.3,i,53,.3),{room:.55,wet:.18,predelay:.02})}function xl(e,t){let n=1.3,r=Math.ceil(e*n),i=U(t,.38,.48),a=e=>Math.exp(-(((e-i)/(e<i?.2:.3))**2)),o=xc(r,t);W(o,e,`bandpass`,e=>{let t=e*n;return 700+1300/(1+Math.exp((t-i)*10))},.9),kc(o,e,a);let s=Sc(r,t);wc(s,e,`lowpass`,e=>260+260/(1+Math.exp((e*n-i)*10)),.8),kc(s,e,a);let c=Pc(r,e,e=>95+40/(1+Math.exp((e*n-i)*9)),Fc(6,1.6));kc(c,e,a);let l=new Float32Array(r);for(let e=0;e<r;e++)l[e]=o[e]*1+s[e]*.6+c[e]*.06;return ul(e,n,l,59,.4)}var Sl={uiHover:{render:Xc,variants:2,peakDb:-20,bus:`ui`,poly:2,spread:.01},uiClick:{render:Zc,variants:2,peakDb:-14,bus:`ui`,poly:2,spread:.01},uiStart:{render:$c,variants:1,peakDb:-9,bus:`ui`,poly:1,spread:0},uiBack:{render:Qc,variants:1,peakDb:-15,bus:`ui`,poly:2,spread:.01},nearMiss:{render:el,variants:3,peakDb:-11,bus:`ui`,poly:3,spread:.02},bonus:{render:tl,variants:1,peakDb:-12,bus:`ui`,poly:2,spread:0},warning:{render:nl,variants:1,peakDb:-12,bus:`ui`,poly:1,spread:0},gameOver:{render:rl,variants:1,peakDb:-7,bus:`ui`,poly:1,spread:0},newBest:{render:il,variants:1,peakDb:-9,bus:`ui`,poly:1,spread:0},crashLight:{render:fl,variants:3,peakDb:-6,bus:`sfx`,poly:4,spread:.05},crashHeavy:{render:pl,variants:3,peakDb:-3,bus:`sfx`,poly:3,spread:.04,duck:{depth:.55,release:1.2}},scrape:{render:ml,variants:2,peakDb:-9,bus:`sfx`,poly:3,spread:.06},glass:{render:(e,t)=>dl(e,t,1),variants:3,peakDb:-8,bus:`sfx`,poly:3,spread:.05},explosion:{render:(e,t)=>hl(e,t,!1),variants:2,peakDb:-2.5,bus:`sfx`,poly:3,spread:.04,duck:{depth:.4,release:2}},explosionBig:{render:(e,t)=>hl(e,t,!0),variants:2,peakDb:-1.5,bus:`sfx`,poly:2,spread:.03,duck:{depth:.3,release:3.2}},thunder:{render:gl,variants:3,peakDb:-6,bus:`ambience`,poly:2,spread:.06},nitroStart:{render:vl,variants:1,peakDb:-8,bus:`sfx`,poly:1,spread:.02},nitroEnd:{render:yl,variants:1,peakDb:-11,bus:`sfx`,poly:1,spread:.02},horn:{render:bl,variants:2,peakDb:-10,bus:`sfx`,poly:3,spread:.015},passBy:{render:xl,variants:3,peakDb:-10,bus:`sfx`,poly:4,spread:.07},splash:{render:_l,variants:3,peakDb:-10,bus:`sfx`,poly:3,spread:.06}},Cl=Object.keys(Sl);function wl(e,t){let n=2166136261;for(let t=0;t<e.length;t++)n=Math.imul(n^e.charCodeAt(t),16777619);return(n^Math.imul(t+1,2654435761))>>>0}function Tl(e,t){let n=Sl[e],r=[];for(let i=0;i<n.variants;i++){let a=n.render(t,gc(wl(e,i))),o=a.L.length/t;Hc(a,8e-4,Math.min(.35,Math.max(.03,o*.12))),zc(a,_c(n.peakDb)),r.push(a)}return r}var El=[`uiHover`,`uiClick`,`uiBack`,`warning`,`crashLight`,`crashHeavy`,`glass`,`nearMiss`,`passBy`,`nitroStart`,`nitroEnd`,`explosion`,`explosionBig`,`scrape`,`bonus`,`horn`,`splash`,`thunder`,`uiStart`,`gameOver`,`newBest`],Dl=new Map,Ol=new Map,kl=class{ctx;renderer;sr;cursor=new Map;missed=0;constructor(e,t=null){this.ctx=e,this.renderer=t,this.sr=Gc(e.sampleRate)}key(e){return this.sr+`:`+e}has(e){return Dl.has(this.key(e))}render(e){let t=this.key(e),n=Dl.get(t);return n||(n=Tl(e,this.sr).map(e=>Kc(e,this.ctx)),Dl.set(t,n)),n}load(e){let t=this.key(e),n=Dl.get(t);if(n)return Promise.resolve(n);let r=Ol.get(t);if(!r){let n={kind:`sfx`,name:e,sr:this.sr};r=(this.renderer?this.renderer.request(n):new Promise(t=>setTimeout(()=>t(Tl(e,this.sr)),0))).then(e=>{let n=Dl.get(t)??e.map(e=>Kc(e,this.ctx));return Dl.set(t,n),Ol.delete(t),n},n=>(console.warn(`[audio] render failed`,e,n),Ol.delete(t),null)),Ol.set(t,r)}return r}next(e){let t=Dl.get(this.key(e));if(!t)return this.missed++,this.load(e),null;let n=this.cursor.get(e);return n===void 0&&(n=Math.random()*t.length|0),this.cursor.set(e,(n+1)%t.length),t[n%t.length]}async warm(e=El){for(let t of e)await this.load(t);for(let e of Cl)await this.load(e)}},Al=`/*
 * NIGHTSHIFT engine synthesiser — AudioWorkletProcessor (plain JS on purpose: it is imported as a
 * raw string and loaded from a Blob URL, so it never goes through TypeScript or the bundler).
 *
 * Model (physically flavoured, not physically exact):
 *   crank phase → 8 combustion events per 720° (flat-plane V8, banks alternate L/R)
 *   each event deposits a pressure impulse (+ a burst of combustion noise) with per-cylinder
 *   gain/timing offsets and per-cycle random irregularity (stronger at idle / on overrun)
 *   → per-bank pulse shaper (2× one-pole, width follows rpm)
 *   → per-bank exhaust pipe waveguide (delay line with inverting, lossy open-end reflection)
 *   → muffler formant bank (parallel band-passes) + load-dependent low-pass (overrun = muffled)
 *   → soft saturation (drive rises with load = "bark") → DC blocker
 *   + intake roar (noise gated by the intake pulses through an rpm-tracking band-pass)
 *   + overrun afterfire crackle and shift pops (message 'pop')
 *
 * Parameters (k-rate, smoothed again per sample here so there is no zipper noise):
 *   rpm   crank speed            load  0..1 throttle/load      cut   0..1 ignition cut (shifts)
 *   pitch time-scale factor (slow motion: lowers firing rate AND resonances, like slowed tape)
 *   boost 0..1 nitro (more intake roar + brightness)
 */
const TAU = Math.PI * 2;

class BP {
  constructor() {
    this.b0 = 0; this.b1 = 0; this.b2 = 0; this.a1 = 0; this.a2 = 0; this.z1 = 0; this.z2 = 0;
  }
  bandpass(f, q) {
    const w = (TAU * Math.min(f, sampleRate * 0.45)) / sampleRate;
    const al = Math.sin(w) / (2 * q);
    const a0 = 1 + al;
    this.b0 = al / a0; this.b1 = 0; this.b2 = -al / a0; this.a1 = (-2 * Math.cos(w)) / a0; this.a2 = (1 - al) / a0;
  }
  lowpass(f, q) {
    const w = (TAU * Math.min(f, sampleRate * 0.45)) / sampleRate;
    const al = Math.sin(w) / (2 * q);
    const c = Math.cos(w);
    const a0 = 1 + al;
    this.b0 = (1 - c) / 2 / a0; this.b1 = (1 - c) / a0; this.b2 = this.b0; this.a1 = (-2 * c) / a0; this.a2 = (1 - al) / a0;
  }
  tick(x) {
    const y = this.b0 * x + this.z1;
    this.z1 = this.b1 * x - this.a1 * y + this.z2;
    this.z2 = this.b2 * x - this.a2 * y;
    return y;
  }
}

class Pipe {
  constructor(maxLen) {
    this.buf = new Float32Array(maxLen);
    this.mask = maxLen - 1;
    this.w = 0;
    this.lp = 0;
  }
  /** delay = round-trip time in samples (fractional), refl = end reflection (negative for an open end). */
  tick(x, delay, refl, loss) {
    let rp = this.w - delay;
    const i = Math.floor(rp);
    const fr = rp - i;
    const a = this.buf[i & this.mask];
    const b = this.buf[(i + 1) & this.mask];
    const d = a + (b - a) * fr;
    this.lp += (d - this.lp) * loss; // high frequencies die faster in the pipe
    const y = x + refl * this.lp;
    this.buf[this.w & this.mask] = y;
    this.w++;
    return y;
  }
}

const FIRING = [0, 4, 2, 6, 3, 7, 1, 5]; // cylinders 0-3 = bank A, 4-7 = bank B → alternate banks
const RING = 512;
const LAT = 48; // samples of look-ahead so timing jitter can move events both ways

class EngineProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'rpm', defaultValue: 900, minValue: 0, maxValue: 14000, automationRate: 'k-rate' },
      { name: 'load', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'cut', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'pitch', defaultValue: 1, minValue: 0.05, maxValue: 2, automationRate: 'k-rate' },
      { name: 'boost', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
    ];
  }

  constructor(options) {
    super();
    const seed = (options && options.processorOptions && options.processorOptions.seed) || 1234567;
    this.s = seed >>> 0;
    this.slotAcc = 0;
    this.slot = 0;
    this.ex = [new Float32Array(RING), new Float32Array(RING)];
    this.rp = 0;
    this.nz = [0, 0];
    this.sh = [[0, 0], [0, 0]];
    this.pipes = [new Pipe(8192), new Pipe(8192)];
    this.intakeEnv = 0;
    this.popEnv = 0;
    this.popQueue = [];
    this.pendingPops = 0;
    // Static per-cylinder character: slightly different charge and spark timing.
    this.cylGain = new Float32Array(8);
    this.cylTime = new Float32Array(8);
    for (let c = 0; c < 8; c++) {
      this.cylGain[c] = 1 + (this.rand() - 0.5) * 0.14;
      this.cylTime[c] = (this.rand() - 0.5) * 0.02;
    }
    // Smoothed controls.
    this.rpm = 900; this.load = 0; this.cut = 0; this.pitch = 1; this.boost = 0;
    this.lastPitch = -1;
    // Muffler formants: [freq, Q, gain]
    this.formants = [
      [92, 2.2, 1.0],
      [205, 2.8, 0.75],
      [450, 3.0, 0.55],
      [980, 2.6, 0.38],
      [2150, 2.0, 0.22],
    ];
    this.fb = this.formants.map(() => new BP());
    this.toneL = new BP();
    this.toneR = new BP();
    this.sideLp = new BP();
    this.intakeBp = new BP();
    this.inductBp = new BP();
    this.popBp = new BP();
    this.popBp.bandpass(1700, 1.1);
    this.dcL = [0, 0]; this.dcR = [0, 0];
    this.hpA = [0, 0]; this.hpB = [0, 0];
    this.whinePh = 0;
    this.port.onmessage = (e) => {
      const d = e.data;
      // Capped: a burst of lift-offs / shifts must never queue minutes of crackle.
      if (d && d.type === 'pop') this.pendingPops = Math.min(8, this.pendingPops + (d.count | 0));
      // Test hook (NightshiftAudio.debugFail('worklet')): throw from process() → 'processorerror'.
      if (d && d.type === 'die') this.dead = true;
      if (d && d.type === 'seed') this.s = d.seed >>> 0;
    };
  }

  rand() {
    // mulberry32
    this.s = (this.s + 0x6d2b79f5) | 0;
    let t = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  fire(samplesAgo, interval) {
    const c = FIRING[this.slot & 7];
    this.slot++;
    const bank = c < 4 ? 0 : 1;
    const loadEff = this.load * (1 - this.cut);
    const rpm01 = Math.min(1.1, this.rpm / 8200);
    // Irregularity: lumpy at idle, burbly on overrun, tight at high load.
    const irr = 0.05 + 0.16 * (1 - loadEff) * (1 - 0.6 * rpm01) + 0.1 * (1 - loadEff) * rpm01;
    let amp = this.cylGain[c] * (0.2 + 0.8 * Math.pow(loadEff, 0.8)) * (1 + (this.rand() - 0.5) * 2 * irr);
    if (this.cut > 0.5) amp *= 0.3; // no combustion, just pumping
    // Overrun misfire / weak cycle now and then — the "burble".
    if (loadEff < 0.15 && this.rand() < 0.05 + 0.08 * rpm01) amp *= 0.35 + this.rand() * 0.4;
    const jit = (this.cylTime[c] + (this.rand() - 0.5) * 2 * (0.008 + 0.022 * (1 - loadEff))) * interval;
    let off = LAT - samplesAgo + jit;
    if (off < 1) off = 1;
    if (off > RING - 4) off = RING - 4;
    const i = Math.floor(off);
    const fr = off - i;
    const ring = this.ex[bank];
    ring[(this.rp + i) & (RING - 1)] += amp * (1 - fr);
    ring[(this.rp + i + 1) & (RING - 1)] += amp * fr;
    this.nz[bank] = Math.max(this.nz[bank], amp * (0.25 + 0.75 * loadEff));
    this.intakeEnv = Math.max(this.intakeEnv, amp);
    // Afterfire crackle on overrun at mid/high rpm, plus queued shift pops.
    let popP = loadEff < 0.12 && this.rpm > 2800 ? 0.018 + 0.05 * Math.max(0, rpm01 - 0.35) : 0;
    if (this.pendingPops > 0 && this.rand() < 0.45) {
      this.pendingPops--;
      popP = 1;
    }
    if (this.rand() < popP) this.popQueue.push(LAT + Math.floor(this.rand() * interval * 0.5), 0.5 + this.rand() * 0.7);
  }

  updateCoefs() {
    const p = this.pitch;
    if (Math.abs(p - this.lastPitch) > 0.002) {
      this.lastPitch = p;
      for (let k = 0; k < this.formants.length; k++) {
        const f = this.formants[k];
        this.fb[k].bandpass(f[0] * p, f[1]);
      }
      this.sideLp.lowpass(1400 * p, 0.7);
    }
    const ld = this.load * (1 - this.cut * 0.8);
    const rpm01 = Math.min(1.1, this.rpm / 8200);
    // Overrun: closed throttle and the exhaust note goes dull; on load it opens right up.
    const tone = (750 + 5200 * Math.pow(ld, 1.3) + 1800 * this.boost) * (0.65 + 0.45 * rpm01) * p;
    this.toneL.lowpass(tone, 0.75);
    this.toneR.lowpass(tone * 1.04, 0.75);
    const rpmE = this.rpm * p;
    this.intakeBp.bandpass(170 + rpmE * 0.075, 1.6);
    this.inductBp.bandpass((1500 + rpmE * 0.12) * (1 + 0.15 * this.boost), 1.1);
  }

  process(inputs, outputs, parameters) {
    if (this.dead) throw new Error('nightshift-engine: simulated processor failure');
    const out = outputs[0];
    const L = out[0];
    const R = out[1] || out[0];
    const n = L.length;
    const sr = sampleRate;
    const tRpm = parameters.rpm[0];
    const tLoad = parameters.load[0];
    const tCut = parameters.cut[0];
    const tPitch = parameters.pitch[0];
    const tBoost = parameters.boost[0];
    // Block-level smoothing (≈ 6 ms) on top of the main thread's setTargetAtTime ramps.
    const k = 1 - Math.exp(-n / (0.006 * sr));
    this.rpm += (tRpm - this.rpm) * k;
    this.load += (tLoad - this.load) * k;
    this.cut += (tCut - this.cut) * Math.min(1, k * 3);
    this.pitch += (tPitch - this.pitch) * k;
    this.boost += (tBoost - this.boost) * k;
    this.updateCoefs();

    const rpmE = Math.max(60, this.rpm * this.pitch);
    const slotInc = (rpmE / 15) / sr; // firing events per sample
    const interval = 1 / slotInc;
    const ld = this.load * (1 - this.cut);
    const rpm01 = Math.min(1.1, this.rpm / 8200);
    // Pulse shaper width tracks rpm (shorter, sharper pulses when revving).
    const aSh = 1 - Math.exp((-TAU * (320 + rpmE * 0.2)) / sr);
    const shGain = 1.0 / aSh;
    const dA = (2 * 1.66 * sr) / 343 / this.pitch;
    const dB = (2 * 1.74 * sr) / 343 / this.pitch;
    const nzDecay = Math.exp(-1 / (0.0016 * sr));
    const inDecay = Math.exp(-1 / (Math.max(0.0015, interval * 0.45 / sr) * sr));
    const popDecay = Math.exp(-1 / (0.007 * sr));
    const dcR = Math.exp((-TAU * 24) / sr);
    const hpR = Math.exp((-TAU * 35) / sr);
    const drive = 1.1 + 2.0 * ld + 0.6 * this.boost;
    const satNorm = 1 / Math.pow(drive, 0.72);
    const intakeG = (0.08 + 0.42 * ld + 0.35 * this.boost) * (0.5 + 0.7 * rpm01);
    const inductG = 0.1 * rpm01 * rpm01 * (0.25 + ld) + 0.08 * this.boost;
    const whineInc = (rpmE / 60) * 7.0 / sr;
    const whineG = 0.0035 * (0.3 + rpm01);
    const fm = this.formants;
    const fb = this.fb;
    const out0 = 0.32;

    for (let i = 0; i < n; i++) {
      this.slotAcc += slotInc;
      if (this.slotAcc >= 1) {
        this.slotAcc -= 1;
        this.fire(this.slotAcc / slotInc, interval);
      }
      // Popping queue (sample countdowns).
      for (let q = 0; q < this.popQueue.length; q += 2) {
        if (--this.popQueue[q] <= 0) {
          this.popEnv = Math.max(this.popEnv, this.popQueue[q + 1]);
          this.popQueue.splice(q, 2);
          q -= 2;
        }
      }
      const idx = this.rp & (RING - 1);
      let xA = this.ex[0][idx];
      let xB = this.ex[1][idx];
      this.ex[0][idx] = 0;
      this.ex[1][idx] = 0;
      this.rp++;

      // Pulse shaping.
      const shA = this.sh[0];
      shA[0] += aSh * (xA * shGain - shA[0]);
      shA[1] += aSh * (shA[0] - shA[1]);
      const shB = this.sh[1];
      shB[0] += aSh * (xB * shGain - shB[0]);
      shB[1] += aSh * (shB[0] - shB[1]);
      // Combustion turbulence.
      this.nz[0] *= nzDecay;
      this.nz[1] *= nzDecay;
      const pA = shA[1] + (this.rand() * 2 - 1) * this.nz[0] * 0.35;
      const pB = shB[1] + (this.rand() * 2 - 1) * this.nz[1] * 0.35;
      // Remove the pulse train's DC before the pipes/saturation so the bias doesn't skew the drive.
      const hA = pA - this.hpA[0] + hpR * this.hpA[1];
      this.hpA[0] = pA; this.hpA[1] = hA;
      const hB = pB - this.hpB[0] + hpR * this.hpB[1];
      this.hpB[0] = pB; this.hpB[1] = hB;
      // Exhaust pipes.
      const yA = this.pipes[0].tick(hA, dA, -0.52, 0.55);
      const yB = this.pipes[1].tick(hB, dB, -0.5, 0.5);
      const m = yA + yB;
      const side = this.sideLp.tick(yA - yB);
      // Muffler formants.
      let f = m * 0.35;
      for (let kf = 0; kf < fb.length; kf++) f += fb[kf].tick(m) * fm[kf][2];
      let l = this.toneL.tick(f + side * 0.3);
      let r = this.toneR.tick(f - side * 0.3);
      // Saturation = exhaust bark.
      l = Math.tanh(l * drive) * satNorm;
      r = Math.tanh(r * drive) * satNorm;
      // Intake roar & induction.
      this.intakeEnv *= inDecay;
      const nzI = this.rand() * 2 - 1;
      const intake = this.intakeBp.tick(nzI * (0.25 + this.intakeEnv)) * intakeG;
      const induct = this.inductBp.tick(nzI * (0.4 + 0.6 * this.intakeEnv)) * inductG;
      // Afterfire crackle.
      this.popEnv *= popDecay;
      const pop = this.popEnv > 1e-4 ? this.popBp.tick((this.rand() * 2 - 1) * this.popEnv) * 2.2 + (this.rand() - 0.5) * this.popEnv * 0.4 : 0;
      // Faint mechanical whine (cam drive), very low level.
      this.whinePh += whineInc;
      if (this.whinePh > 1) this.whinePh -= 1;
      const whine = Math.sin(TAU * this.whinePh) * whineG;
      let oL = (l + intake * 0.9 + induct + pop + whine) * out0;
      let oR = (r + intake + induct * 0.9 + pop * 0.9 + whine) * out0;
      // DC blockers.
      const yl = oL - this.dcL[0] + dcR * this.dcL[1];
      this.dcL[0] = oL; this.dcL[1] = yl;
      const yr = oR - this.dcR[0] + dcR * this.dcR[1];
      this.dcR[0] = oR; this.dcR[1] = yr;
      L[i] = yl;
      R[i] = yr;
    }
    return true;
  }
}

registerProcessor('nightshift-engine', EngineProcessor);
`,jl=8200,Ml=new WeakMap;function Nl(e){let t=Ml.get(e);return t||(t=(async()=>{if(!e.audioWorklet)return!1;let t=URL.createObjectURL(new Blob([Al],{type:`application/javascript`}));try{return await e.audioWorklet.addModule(t),!0}catch(e){return console.warn(`[audio] engine worklet failed to load, using fallback`,e),!1}finally{URL.revokeObjectURL(t)}})(),Ml.set(e,t)),t}var Pl=class e{ctx;output;node=null;rpm=null;load=null;cut=null;pitch=null;boost=null;fbOsc=[];fbFilter=null;lastShift=-1;holdUntil=-1;restarts=0;disposed=!1;static MAX_RESTARTS=3;constructor(e){this.ctx=e,this.output=e.createGain(),this.output.gain.value=3}async init(){await Nl(this.ctx)&&this.spawn()||this.initFallback()}spawn(){try{let e=new AudioWorkletNode(this.ctx,`nightshift-engine`,{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2],processorOptions:{seed:1592594996+this.restarts}});e.connect(this.output),e.onprocessorerror=()=>this.onProcessorError(e),this.node=e;let t=e.parameters;return this.rpm=t.get(`rpm`)??null,this.load=t.get(`load`)??null,this.cut=t.get(`cut`)??null,this.pitch=t.get(`pitch`)??null,this.boost=t.get(`boost`)??null,this.holdUntil=-1,!0}catch(e){return console.warn(`[audio] engine worklet node failed`,e),!1}}onProcessorError(t){t!==this.node||this.disposed||(this.release(t),this.node=this.rpm=this.load=this.cut=this.pitch=this.boost=null,this.restarts++,console.warn(`[audio] engine processor error (${this.restarts})`),this.restarts<=e.MAX_RESTARTS&&this.spawn()||this.initFallback())}release(e){e.onprocessorerror=null,e.port.onmessage=null;try{e.port.close()}catch{}try{e.disconnect()}catch{}}dispose(){this.disposed=!0,this.node&&this.release(this.node),this.node=null;for(let e of this.fbOsc)try{e.stop(),e.disconnect()}catch{}this.fbOsc=[];try{this.output.disconnect()}catch{}}debugKill(){return this.node?(this.node.port.postMessage({type:`die`}),!0):!1}get restartCount(){return this.restarts}initFallback(){if(this.fbFilter)return;let e=this.ctx,t=e.createBiquadFilter();t.type=`lowpass`,t.frequency.value=600,t.Q.value=2;let n=e.createWaveShaper(),r=new Float32Array(1024);for(let e=0;e<r.length;e++)r[e]=Math.tanh((e/1023*2-1)*2.5)*.8;n.curve=r;let i=e.createGain();i.gain.value=.12;for(let n of[0,7]){let r=e.createOscillator();r.type=`sawtooth`,r.frequency.value=60,r.detune.value=n,r.connect(t),r.start(),this.fbOsc.push(r)}t.connect(n).connect(i).connect(this.output),this.fbFilter=t}set(e,t,n=.03){if(this.node)this.rpm.setTargetAtTime(e.rpm,t,n),t>=this.holdUntil&&this.load.setTargetAtTime(e.load,t,n*1.6),this.pitch.setTargetAtTime(e.pitch,t,.08),this.boost.setTargetAtTime(e.boost,t,.12);else if(this.fbFilter){let r=e.rpm*e.pitch/15;for(let e of this.fbOsc)e.frequency.setTargetAtTime(r,t,n);this.fbFilter.frequency.setTargetAtTime(400+2600*e.load*(e.rpm/jl),t,n)}}shift(e,t,n){e-this.lastShift<.12||(this.lastShift=e,this.cut&&(this.holdUntil=e+.16,this.cut.cancelScheduledValues(e),this.cut.setValueAtTime(1,e),this.cut.setTargetAtTime(0,e+(t?.065:.04),.012),this.load.cancelScheduledValues(e),this.load.setTargetAtTime(.05,e,.01),this.load.setTargetAtTime(1,e+.07,.015),this.load.setTargetAtTime(n,e+.11,.03),t&&this.node?.port.postMessage({type:`pop`,count:1+(e*1e3%2|0)})))}pops(e){this.node?.port.postMessage({type:`pop`,count:e})}get usingWorklet(){return this.node!==null}},Fl=[`white`,`brown`,`rainShower`,`rainPatter`,`tyreSpray`,`skid`,`scrape`];function Il(e){{let t={white:Uc(e,4,.05,e=>{e.L.set(bc(e.L.length,gc(11))),e.R.set(bc(e.R.length,gc(12)))}),brown:Uc(e,4,.4,e=>{e.L.set(Sc(e.L.length,gc(21))),e.R.set(Sc(e.R.length,gc(22)))}),rainShower:Ll(e),rainPatter:zl(e),tyreSpray:Vl(e),skid:Hl(e),scrape:Wl(e)};for(let e of Object.values(t))Vc(e,.25);return t}}function Ll(e){return Uc(e,7.3,.6,t=>{let n=t.L.length;for(let[r,i]of[[t.L,31],[t.R,32]]){let t=gc(i),a=xc(n,t);W(a,e,`highpass`,380,.6),W(a,e,`peak`,4800,.7,4),W(a,e,`lowpass`,11e3,.6);let o=Sc(n,t);W(o,e,`lowpass`,260);let s=new Float32Array(n);for(let r=0;r<n;r++){let n=.035*(.75+.25*Math.sin(r/e*.9+i));t()<n&&(s[r]=(t()*2-1)*t()**2.5)}W(s,e,`highpass`,2500,.7),W(s,e,`lowpass`,9e3,.7);for(let e=0;e<n;e++)r[e]=a[e]*.55+o[e]*.12+s[e]*.9}})}var Rl=11.7;function zl(e){let t=Uc(e,Rl,.5,t=>{let n=t.L.length,r=gc(41),i=n/e,a=(t,n,i,a)=>{let o=Math.ceil(e*(a+i*6)),s=bc(o,r);W(s,e,`bandpass`,t,n),W(s,e,`lowpass`,Math.min(t*2.2,6e3),.6);let c=1e-9;for(let t=0;t<o;t++){let n=t/e;s[t]*=n<a?n/a:Math.exp(-(n-a)/i),c=Math.max(c,Math.abs(s[t]))}for(let e=0;e<o;e++)s[e]/=c;return s},o=Math.round(i*30);for(let n=0;n<o;n++){let n=r()*i,o=r(),s=.06+r()**4*.94,c=U(r,-.9,.9),l=.62+.38*Math.sin(n*.83+1.1)*Math.sin(n*.29+.4);if(r()>l)continue;let u=Math.floor(n*e);o<.66?G(t,a(U(r,320,1300),U(r,.8,1.5),U(r,.006,.016),.0012),u,s,c):o<.93?G(t,a(U(r,1400,3e3),U(r,.9,1.6),U(r,.0025,.006),6e-4),u,s*.6,c):G(t,a(U(r,110,240),.9,U(r,.018,.03),.003),u,s*1.2,c*.5)}W(t.L,e,`highpass`,120),W(t.R,e,`highpass`,120)});for(let e=0;e<4;e++){let e=4*Math.max(1e-9,Math.sqrt((Bl(t.L)+Bl(t.R))/(t.L.length+t.R.length)));for(let n of[t.L,t.R])for(let t=0;t<n.length;t++)n[t]=e*Math.tanh(n[t]/e)}return t}function Bl(e){let t=0;for(let n=0;n<e.length;n++)t+=e[n]*e[n];return t}function Vl(e){return Uc(e,4.1,.3,t=>{let n=t.L.length;for(let[r,i]of[[t.L,51],[t.R,52]]){let t=gc(i),a=xc(n,t);W(a,e,`highpass`,500,.6),W(a,e,`peak`,2600,.8,5);let o=new Float32Array(n);for(let e=0;e<n;e++)t()<.02&&(o[e]=(t()*2-1)*t()**2);W(o,e,`bandpass`,4200,.8);for(let e=0;e<n;e++)r[e]=a[e]*.6+o[e]*2.2}})}function Hl(e){return Uc(e,3.2,.25,t=>{let n=t.L.length;for(let[r,i]of[[t.L,61],[t.R,62]]){let t=gc(i),a=bc(n,t);W(a,e,`bandpass`,2400,.7);let o=bc(n,t),s=t()*6;W(o,e,`bandpass`,e=>1150+180*Math.sin(e*9+s)+90*Math.sin(e*23+s*2),28),W(o,e,`bandpass`,e=>1150+180*Math.sin(e*9+s)+90*Math.sin(e*23+s*2),6);let c=.5;for(let e=0;e<n;e++)e&255||(c=.45+.55*t()),r[e]=a[e]*.55+o[e]*7*c}})}var Ul=(e,t,n,r,i)=>Array.from({length:t},()=>({f:n*(r/n)**+e(),t60:U(e,i[0],i[1]),amp:U(e,.3,1)}));function Wl(e){return Uc(e,3,.25,t=>{let n=t.L.length;for(let[r,i]of[[t.L,71],[t.R,72]]){let t=gc(i),a=new Float32Array(n);for(let e=0;e<n;e++)t()<.012&&(a[e]=(t()*2-1)*(.3+t()));let o=Ec(a,e,Ul(t,14,700,6500,[.03,.14])),s=bc(n,t);W(s,e,`highpass`,2800,.7);let c=1;for(let e=0;e<n;e++)e&127||(c=.35+.65*t()),r[e]=o[e]*.5+s[e]*.22*c}})}function Gl(e,t=2.2,n=77){let r=yc(e,t*1.25),i=r.L.length,a=gc(n);for(let[n,o]of[[r.L,0],[r.R,1]]){let r=[],s=()=>{let e=new Float32Array(i);for(let t=0;t<i;t++)e[t]=a()*2-1;return e},c=W(W(s(),e,`lowpass`,320),e,`lowpass`,320),l=W(W(s(),e,`bandpass`,1200,.5),e,`highpass`,250),u=W(s(),e,`highpass`,3200);r.push([c,t*1.2],[l,t],[u,t*.5]);let d=[1,.8,.35];for(let t=0;t<i;t++){let i=t/e,a=Math.min(1,i/.04),o=0;for(let e=0;e<3;e++)o+=r[e][0][t]*d[e]*Math.exp(-6.9*i/r[e][1]);n[t]=o*a*.5}let f=.029+o*.0013;for(let r=1;r<40;r++){let s=.011+r*f*U(a,.97,1.03),c=Math.round(s*e);if(c>=i)break;let l=.55*Math.exp(-6.9*s/(t*.8))*(r%2===o?1:.7);for(let e=-6;e<=6;e++)c+e>=0&&c+e<i&&(n[c+e]+=l*Math.exp(-(e*e)/8)*(a()<.5?1:-1)*.5)}let p=Math.round((.035+o*.002)*e);for(let e=-8;e<=8;e++)n[p+e]+=.35*Math.exp(-(e*e)/12)}let o=0;for(let e=0;e<i;e++)o+=r.L[e]*r.L[e]+r.R[e]*r.R[e];let s=1/Math.sqrt(o/2);for(let e=0;e<i;e++)r.L[e]*=s,r.R[e]*=s;return r}function Kl(e){if(e.kind===`sfx`)return Tl(e.name,e.sr);if(e.kind===`ir`)return[Gl(e.sr,2.2)];let t=Il(e.sr);return Fl.map(e=>t[e])}var ql="(function(){function e(e){let t=e>>>0||2654435769;return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}let t=(e,t,n)=>t+(n-t)*e(),n=e=>10**(e/20),r=Math.PI*2;function i(e,t){let n=Math.max(1,Math.ceil(e*t));return{sr:e,L:new Float32Array(n),R:new Float32Array(n)}}function a(e,t){let n=new Float32Array(e);for(let r=0;r<e;r++)n[r]=t()*2-1;return n}function o(e,t){let n=new Float32Array(e),r=0,i=0,a=0,o=0,s=0,c=0,l=0;for(let u=0;u<e;u++){let e=t()*2-1;r=.99886*r+e*.0555179,i=.99332*i+e*.0750759,a=.969*a+e*.153852,o=.8665*o+e*.3104856,s=.55*s+e*.5329522,c=-.7616*c-e*.016898,n[u]=(r+i+a+o+s+c+l+e*.5362)*.11,l=e*.115926}return n}function s(e,t){let n=new Float32Array(e),r=0;for(let i=0;i<e;i++)r=(r+.02*(t()*2-1))*.997,n[i]=r*3.5;return n}var c=class{sr;type;b0=1;b1=0;b2=0;a1=0;a2=0;z1=0;z2=0;constructor(e,t=`lowpass`,n=1e3,r=.707,i=0){this.sr=e,this.type=t,this.set(n,r,i)}set(e,t=.707,n=0){let i=this.sr;e=Math.min(Math.max(e,5),i*.49),t=Math.max(t,.05);let a=r*e/i,o=Math.cos(a),s=Math.sin(a)/(2*t),c=10**(n/40),l=1,u=0,d=0,f=1,p=0,m=0;switch(this.type){case`lowpass`:l=(1-o)/2,u=1-o,d=l,f=1+s,p=-2*o,m=1-s;break;case`highpass`:l=(1+o)/2,u=-(1+o),d=l,f=1+s,p=-2*o,m=1-s;break;case`bandpass`:l=s,u=0,d=-s,f=1+s,p=-2*o,m=1-s;break;case`notch`:l=1,u=-2*o,d=1,f=1+s,p=-2*o,m=1-s;break;case`peak`:l=1+s*c,u=-2*o,d=1-s*c,f=1+s/c,p=-2*o,m=1-s/c;break;case`lowshelf`:{let e=2*Math.sqrt(c)*s;l=c*(c+1-(c-1)*o+e),u=2*c*(c-1-(c+1)*o),d=c*(c+1-(c-1)*o-e),f=c+1+(c-1)*o+e,p=-2*(c-1+(c+1)*o),m=c+1+(c-1)*o-e;break}case`highshelf`:{let e=2*Math.sqrt(c)*s;l=c*(c+1+(c-1)*o+e),u=-2*c*(c-1+(c+1)*o),d=c*(c+1+(c-1)*o-e),f=c+1-(c-1)*o+e,p=2*(c-1-(c+1)*o),m=c+1-(c-1)*o-e;break}}return this.b0=l/f,this.b1=u/f,this.b2=d/f,this.a1=p/f,this.a2=m/f,this}tick(e){let t=this.b0*e+this.z1;return this.z1=this.b1*e-this.a1*t+this.z2,this.z2=this.b2*e-this.a2*t,t}};function l(e,t,n,r,i=.707,a=0){let o=e.length,s=typeof r==`function`?r:null,l=new c(t,n,s?s(0):r,i,a);for(let t=0;t<o;t++)s&&!(t&31)&&l.set(s(t/o),i,a),e[t]=l.tick(e[t]);return e}function u(e,t,n,r,i=.707){return l(l(e,t,n,r,i),t,n,r,i)}function d(e,t,n=18){let i=Math.exp(-r*n/t),a=0,o=0;for(let t=0;t<e.length;t++){let n=e[t]-a+i*o;a=e[t],o=n,e[t]=n}return e}function f(e,t,n,i){let a=e.length,o=i??new Float32Array(a);for(let i of n){if(i.f>=t*.47)continue;let n=Math.exp(-6.9/(i.t60*t)),s=r*i.f/t,c=2*n*Math.cos(s),l=-n*n,u=i.amp*Math.sin(s),d=0,f=0;for(let t=0;t<a;t++){let n=e[t]*u+c*d+l*f;f=d,d=n,o[t]+=n}}return o}function p(e,t,n){return e<0?0:e<t?e/t:Math.exp(-(e-t)/n)}function m(e,t,n,r){if(e<0)return 0;if(e<t)return .5-.5*Math.cos(Math.PI*e/t);if(e<t+n)return 1;let i=(e-t-n)/r;return i>=1?0:.5+.5*Math.cos(Math.PI*i)}function h(e,t,n,r=0){for(let i=0;i<e.length;i++)e[i]*=n(i/t-r);return e}function g(e,t=1){let n=Math.tanh(t);for(let r=0;r<e.length;r++)e[r]=Math.tanh(e[r]*t)/n;return e}function _(e,t){for(let n=0;n<e.length;n++)e[n]*=t;return e}function v(e,t,n=0,r=1){n=Math.round(n);let i=Math.min(t.length,e.length-n);for(let a=Math.max(0,-n);a<i;a++)e[n+a]+=t[a]*r}function y(e,t,n,r,i){let a=(Math.max(-1,Math.min(1,i))+1)*Math.PI/4;v(e.L,t,n,r*Math.cos(a)),v(e.R,t,n,r*Math.sin(a))}function b(n,r,i){let a=n.slice(),o=e(i);for(let e=0;e<4;e++){let e=Math.round(r*t(o,.0011,.0063)),n=.55,i=new Float32Array(e),s=0;for(let t=0;t<a.length;t++){let r=i[s],o=a[t]+n*r;a[t]=r-n*o,i[s]=o,s=(s+1)%e}}return a}function x(e,t,n,i){let a=new Float32Array(e),o=typeof n==`function`?n:null,s=new Float64Array(i.length);for(let c=0;c<e;c++){let l=o?o(c/e):n,u=c/t,d=0;for(let e=0;e<i.length;e++){let n=i[e],a=l*n.ratio;if(a>=t*.45)continue;s[e]+=a/t;let o=n.decay?Math.exp(-u/n.decay):1;d+=Math.sin(r*s[e])*n.amp*o}a[c]=d}return a}let S=(e,t=1.15)=>Array.from({length:e},(e,n)=>({ratio:n+1,amp:1/(n+1)**+t}));function C(e,t,n,i){let a=new Float32Array(e),o=0;for(let s=0;s<e;s++){let e=s/t;o+=n(e)/t,a[s]=Math.sin(r*o)*i(e)}return a}function w(e,t={}){let{room:n=.8,damp:r=.4,wet:i=.3,dry:a=1,predelay:o=.01}=t,s=e.sr,c=s/44100,l=[1116,1188,1277,1356,1422,1491,1557,1617],u=[556,441,341,225],d=.7+.28*n,f=Math.round(o*s),p=(e,t)=>{let n=e.length,i=new Float32Array(n),a=new Float32Array(n);for(let t=f;t<n;t++)a[t]=e[t-f]*.015;for(let e of l){let o=Math.round((e+t)*c),s=new Float32Array(o),l=0,u=0;for(let e=0;e<n;e++){let t=s[l];u=t*(1-r)+u*r,s[l]=a[e]+u*d,i[e]+=t,l=l+1===o?0:l+1}}for(let e of u){let r=Math.round((e+t)*c),a=new Float32Array(r),o=0;for(let e=0;e<n;e++){let t=a[o],n=i[e];i[e]=t-n,a[o]=n+t*.5,o=o+1===r?0:o+1}}return i},m=p(e.L,0),h=p(e.R,23);for(let t=0;t<e.L.length;t++)e.L[t]=e.L[t]*a+m[t]*i,e.R[t]=e.R[t]*a+h[t]*i;return e}function T(e){let t=0;for(let n=0;n<e.L.length;n++){let r=Math.abs(e.L[n]),i=Math.abs(e.R[n]);r>t&&(t=r),i>t&&(t=i)}return t}function E(e,t=.9){let n=T(e);if(n>1e-9){let r=t/n;_(e.L,r),_(e.R,r)}return e}function D(e){let t=0;for(let n=0;n<e.L.length;n++)t+=e.L[n]*e.L[n]+e.R[n]*e.R[n];return Math.sqrt(t/(2*e.L.length))}function O(e,t=.25){let n=D(e);return n>1e-9&&(_(e.L,t/n),_(e.R,t/n)),e}function k(e,t=.001,n=.03){d(e.L,e.sr),d(e.R,e.sr);let r=e.L.length,i=Math.max(1,Math.round(t*e.sr)),a=Math.max(1,Math.round(n*e.sr));for(let t=0;t<i&&t<r;t++){let n=.5-.5*Math.cos(Math.PI*t/i);e.L[t]*=n,e.R[t]*=n}for(let t=0;t<a&&t<r;t++){let n=.5-.5*Math.cos(Math.PI*t/a);e.L[r-1-t]*=n,e.R[r-1-t]*=n}return e}function A(e,t,n,r){let a=i(e,t+n);r(a);let o=Math.round(t*e),s=Math.round(n*e),c=i(e,t);for(let t of[`L`,`R`]){let n=a[t];d(n,e);let r=c[t];r.set(n.subarray(0,o));for(let e=0;e<s;e++){let t=e/s,i=Math.sin(t*Math.PI/2),a=Math.cos(t*Math.PI/2);r[e]=n[e]*i+n[o+e]*a}}return c}let j=e=>440*2**(e/12);function M(e,t,n,r,i=1){return h(x(Math.ceil(e*n),e,t,[{ratio:1,amp:1,decay:r},{ratio:2,amp:.32*i,decay:r*.55},{ratio:3.01,amp:.14*i,decay:r*.35},{ratio:4.12,amp:.07*i,decay:r*.22},{ratio:5.43,amp:.035*i,decay:r*.15}]),e,e=>Math.min(1,e/.003))}function N(e,t,n,r,i=.3){let a=Math.ceil(e*(r*6+.01)),o=new Float32Array(a),s=0;for(let c=0;c<a;c++){let a=c/e;s+=n/e,o[c]=Math.sin(s*Math.PI*2)*Math.exp(-a/r)*Math.min(1,a/6e-4)+(t()*2-1)*i*Math.exp(-a/6e-4)}return o}function P(e,t){let n=i(e,.09),r=N(e,t,3300,.0055,.2);return l(r,e,`highpass`,900),y(n,r,0,.6,-.08),y(n,b(r,e,3),0,.6,.08),n}function F(e,t){let n=i(e,.2),r=N(e,t,1350,.016,.25),a=N(e,t,2950,.007,0),o=N(e,t,210,.022,0);return v(r,a,0,.45),v(r,o,0,.55),y(n,r,0,.8,0),w(n,{room:.2,wet:.06})}function I(e,t){let n=i(e,.28),r=N(e,t,1150,.014,.2),a=N(e,t,760,.02,.15);return y(n,r,0,.7,.05),y(n,a,.065*e,.75,-.05),w(n,{room:.2,wet:.06})}function ee(e,t){let n=2.4,r=i(e,n),a=.42,s=o(Math.ceil(e*n),t);l(s,e,`bandpass`,e=>250*18**Math.min(1,e*n/a),1.3),h(s,e,e=>e<a?(e/a)**2.2:Math.exp(-(e-a)/.12)),y(r,s,0,.55,-.2),y(r,b(s,e,61),0,.55,.2);let c=C(Math.ceil(e*1.2),e,e=>42+40*Math.exp(-e/.05),e=>p(e,.002,.3));g(c,1.8),y(r,c,a*e,.9,0);let d=[-19,-12,-5,-4,0];return d.forEach((t,n)=>{let i=x(Math.ceil(e*1.98),e,j(t)*(1+(n-2)*.0015),S(10,1.6));u(i,e,`lowpass`,e=>2400*Math.exp(-e*2.2)+500,.6),h(i,e,e=>p(e,.025,.65)),y(r,i,a*e,.16,n/(d.length-1)*1.2-.6)}),y(r,M(e,j(12),1.2,.5,.7),a*e,.22,.15),w(r,{room:.82,damp:.45,wet:.3,predelay:.02})}function te(e,t){let n=.85,r=i(e,n),o=Math.ceil(e*n),s=a(o,t);l(s,e,`bandpass`,e=>2800*.28**e,1.3),h(s,e,e=>m(e,.09,.02,.4)),y(r,s,0,.9,-.3),y(r,b(s,e,67),0,.9,.3);let c=x(o,e,e=>{let t=e*n;return j(7)*1.5**Math.min(1,Math.max(0,(t-.03)/.16))},[{ratio:1,amp:1},{ratio:2,amp:.25},{ratio:3,amp:.08}]);return h(c,e,e=>p(e-.02,.04,.22)),y(r,c,0,.17,.1),w(r,{room:.5,wet:.16})}function ne(e,t){let n=i(e,1.3);[7,11,14,19].forEach((t,r)=>{y(n,M(e,j(t),1,.32,.8),r*.065*e,.42-r*.04,-.3+r*.2)});let r=a(Math.ceil(e*.5),t);return l(r,e,`highpass`,7e3),h(r,e,e=>p(e-.12,.05,.12)),y(n,r,0,.06,.4),w(n,{room:.6,wet:.22})}function re(e,t){let n=i(e,.6);for(let[t,r]of[[0,880],[.2,880]]){let i=x(Math.ceil(e*.14),e,r,[{ratio:1,amp:1},{ratio:2,amp:.3},{ratio:3,amp:.12},{ratio:.5,amp:.25}]);h(i,e,e=>m(e,.006,.085,.035)),y(n,i,t*e,.6,0)}return w(n,{room:.3,wet:.1})}function L(e,t){let n=4.2,r=i(e,n),o=C(Math.ceil(e*2),e,e=>36+30*Math.exp(-e/.08),e=>p(e,.003,.7));g(o,2),y(r,o,0,.95,0);let c=s(Math.ceil(e*2.5),t);u(c,e,`lowpass`,180),h(c,e,e=>p(e,.01,.6)),y(r,c,0,.6,-.2),y(r,b(c,e,71),0,.6,.2);let d=[-31,-24,-21,-17,-11];d.forEach((t,i)=>{let a=x(Math.ceil(e*n),e,e=>j(t)*(1-.03*e)*(1+(i-2)*.002),S(14,1.3));u(a,e,`lowpass`,e=>1100*Math.exp(-e*2.5)+220,.7),h(a,e,e=>m(e,.04,.4,3.2)),y(r,a,0,.11,i/(d.length-1)*1-.5)});let f=a(Math.ceil(e*n),t);return l(f,e,`bandpass`,2300,6),h(f,e,e=>m(e,.6,.6,2.2)),y(r,f,0,.12,.3),w(r,{room:.9,damp:.6,wet:.35,predelay:.03})}function R(e,n){let r=2.6,a=i(e,r);[0,4,7,12,16,19].forEach((t,n)=>{y(a,M(e,j(t),1.6,.6,.9),n*.075*e,.3,-.5+n*.2)}),[-12,-5,0,4].forEach((t,n)=>{let i=x(Math.ceil(e*r),e,j(t)*(1+(n-1.5)*.002),S(8,1.7));l(i,e,`lowpass`,1500,.6),h(i,e,e=>m(e,.35,.4,1.6)),y(a,i,0,.07,n%2?.4:-.4)});let o=new Float32Array(Math.ceil(e*r));for(let r=0;r<40;r++){let r=t(n,.3,2);v(o,N(e,n,t(n,4e3,9e3),t(n,.01,.03),0),r*e,.1*n())}return y(a,o,0,.8,-.3),y(a,b(o,e,79),0,.8,.3),w(a,{room:.75,wet:.28,predelay:.02})}function z(e,t,n,r,i,a,o=1.6){return g(C(Math.ceil(e*t),e,e=>r+(n-r)*Math.exp(-e/i),e=>p(e,.003,a)),o)}function B(e,t,n,r,i,c=`white`){let l=Math.ceil(e*n),u=c===`white`?a(l,t):c===`pink`?o(l,t):s(l,t);return i(u),h(u,e,r)}let V=(e,n,r,i,a,o=1)=>Array.from({length:n},()=>({f:r*(i/r)**+e(),t60:t(e,a[0],a[1]),amp:t(e,.2,1)**+o}));function H(e,t,n,r,i=.002,a=0){let o=Math.ceil(e*n),s=new Float32Array(o),c=Math.ceil(i*e),l=Math.round(a*e);for(let e=0;e<c&&l+e<o;e++)s[l+e]=(t()*2-1)*(1-e/c);return f(s,e,r)}function U(e,n,r,i,a,o=1.2){let s=Math.ceil(e*r),c=new Float32Array(s);for(let r=0;r<s;r++)if(n()<i(r/e)/e){let i=n()**1.8*(n()<.5?-1:1),a=Math.ceil(e*t(n,3e-4,.002));for(let e=0;e<a&&r+e<s;e++)c[r+e]+=i*(1-e/a)*(n()*2-1)}return l(c,e,`bandpass`,Math.sqrt(a[0]*a[1]),o),l(c,e,`highpass`,a[0]*.7),c}function W(e,t,n,r,a=.5){let o=i(e,t),s=b(n,e,r),c=1-a*.3,l=a*.5,u=Math.min(o.L.length,n.length);for(let e=0;e<u;e++)o.L[e]=n[e]*c+s[e]*l,o.R[e]=n[e]*c-s[e]*l;return o}function G(e,n,r=1){let a=1.2+.3*r,o=i(e,a);y(o,B(e,n,.03,e=>p(e,3e-4,.004),t=>l(t,e,`highpass`,2500)),0,.9,0);let s=Math.round(90*r);for(let r=0;r<s;r++){let i=r<s*.7,c=i?-Math.log(1-n()*.98)*.07:t(n,.15,a-.25),l=t(n,2600,10500),u=t(n,.012,i?.07:.11),d=Math.ceil(e*u*4),f=new Float32Array(d),p=n(),m=n(),h=t(n,1.47,2.3);for(let t=0;t<d;t++){let r=t/e;p+=l/e,m+=l*h/e,f[t]=(Math.sin(p*6.2832)+.45*Math.sin(m*6.2832)+(n()*2-1)*.6*Math.exp(-r/7e-4))*Math.exp(-r/u)}let g=(i?.5:.28)*n()**1.4*Math.exp(-c/.6);y(o,f,c*e,g,t(n,-.85,.85))}let c=B(e,n,.5,e=>p(e,.001,.08),t=>{l(t,e,`highpass`,3500),l(t,e,`peak`,7e3,1,4)});return y(o,c,0,.35,-.2),y(o,b(c,e,3),0,.35,.2),w(o,{room:.35,damp:.5,wet:.12})}function K(e,n){let r=i(e,1);y(r,z(e,.5,150,85,.03,.07,1.4),0,.9,0);let a=H(e,n,1,V(n,12,260,4200,[.05,.3]),.003);y(r,a,0,.55,-.15),y(r,b(a,e,5),0,.45,.15),y(r,B(e,n,.05,e=>p(e,4e-4,.006),t=>l(t,e,`bandpass`,2600,.8)),0,.8,.1);for(let i=0;i<6;i++){let i=t(n,.04,.35);y(r,H(e,n,.25,V(n,5,900,5e3,[.02,.08]),.001),i*e,.25*Math.exp(-i/.2),t(n,-.7,.7))}return w(r,{room:.3,wet:.1})}function q(e,n){let r=2.4,a=i(e,r);y(a,z(e,1,95,48,.06,.2,2.2),0,1,0),y(a,B(e,n,.6,e=>p(e,.002,.09),t=>u(t,e,`lowpass`,420),`pink`),0,.8,0);let o=V(n,18,180,5200,[.04,.22]),s=new Float32Array(Math.ceil(e*r));for(let r=0;r<55;r++){let r=-Math.log(1-n()*.97)*.11,i=Math.round(r*e),a=Math.ceil(e*t(n,8e-4,.004)),o=n()**.8*Math.exp(-r/.35);for(let e=0;e<a&&i+e<s.length;e++)s[i+e]+=(n()*2-1)*o}let c=f(s,e,o),d=l(s.slice(),e,`highpass`,1800);for(let e=0;e<c.length;e++)c[e]=c[e]*.8+d[e]*1.4;y(a,c,0,.6,-.2),y(a,b(c,e,9),0,.6,.2);let m=G(e,n,.8);v(a.L,m.L,.012*e,.5),v(a.R,m.R,.012*e,.5);let h=U(e,n,r,e=>e<.25?0:160*Math.exp(-(e-.25)/.5),[1500,7e3],.9);return y(a,h,0,.6,-.3),y(a,b(h,e,13),0,.6,.3),w(a,{room:.55,damp:.45,wet:.14})}function J(e,t){let n=1.1,r=Math.ceil(e*n),i=new Float32Array(r);for(let e=0;e<r;e++)t()<.018&&(i[e]=(t()*2-1)*(.3+t()));let o=f(i,e,V(t,16,600,6800,[.03,.15])),s=a(r,t);l(s,e,`highpass`,3500);let c=1,u=new Float32Array(r);for(let n=0;n<r;n++){n&127||(c=.4+.6*t());let r=n/e;u[n]=(o[n]*.7+s[n]*.25*c)*m(r,.02,.55,.45)}return v(u,z(e,.3,140,90,.03,.05),0,.5),w(W(e,n,u,17,.6),{room:.3,wet:.08})}function Y(e,n,r=!1){let a=r?6.5:3.8,o=i(e,a),s=B(e,n,.05,e=>p(e,2e-4,r?.009:.006),t=>{l(t,e,`highpass`,600),l(t,e,`peak`,3500,.8,4)});g(s,2),y(o,s,0,1,-.05),y(o,b(s,e,23),0,.8,.05),y(o,z(e,r?2.2:1.4,r?54:62,r?30:36,r?.35:.25,r?.55:.36,2),0,1.25,0);let c=B(e,n,1.6,e=>p(e,.002,r?.35:.22),t=>{u(t,e,`lowpass`,e=>2200*Math.exp(-e*4)+250,.7)},`pink`);g(c,1.8),y(o,c,0,.9,-.1),y(o,b(c,e,29),0,.9,.1);let d=B(e,n,a,e=>p(e,.06,r?1.8:.9)*(e<.04?0:1),t=>{u(t,e,`lowpass`,750,.6),l(t,e,`highpass`,60)},`brown`);{let t=1,r=1;for(let i=0;i<d.length;i++)i%Math.round(e*.06)===0&&(r=.55+.9*n()),t+=(r-t)*.0012,d[i]*=t}if(y(o,d,0,.9,-.35),y(o,b(d,e,31),0,.9,.35),r)for(let r=0;r<7;r++){let r=t(n,.4,3.2);y(o,B(e,n,2.2,e=>m(e,t(n,.1,.35),.1,t(n,.8,1.6)),r=>u(r,e,`lowpass`,t(n,140,320)),`brown`),r*e,t(n,.35,.7)*Math.exp(-r/2.5),t(n,-.7,.7))}let f=U(e,n,a,e=>e<.15?0:(r?260:170)*Math.exp(-(e-.15)/(r?1.6:.9)),[1200,6500],.8);y(o,f,0,.8,-.4),y(o,b(f,e,37),0,.8,.4);for(let i=0;i<(r?22:12);i++){let r=t(n,.3,a*.7);y(o,H(e,n,.35,V(n,6,500,4800,[.03,.12]),.001),r*e,.3*Math.exp(-r/1.5),t(n,-.8,.8))}return w(o,{room:r?.85:.75,damp:.55,wet:.22,predelay:.03})}function X(e,n){let r=t(n,4.8,6.2),a=i(e,r);y(a,B(e,n,.6,e=>m(e,.02,.05,.4),t=>u(t,e,`lowpass`,1100),`pink`),t(n,0,.1)*e,.45,t(n,-.4,.4));for(let i=0;i<16;i++){let o=n()**1.5*(r-1.8),s=t(n,1,2.4);y(a,B(e,n,s,e=>m(e,t(n,.08,.5),t(n,0,.3),s*.6),r=>{u(r,e,`lowpass`,t(n,110,380),.7),l(r,e,`highpass`,28)},`brown`),o*e,t(n,.4,1)*Math.exp(-o/2.6),Math.sin(i*.9+n()*2)*.7)}return y(a,B(e,n,r,e=>m(e,.6,1,r-1.6),t=>u(t,e,`lowpass`,120),`brown`),0,.35,0),w(a,{room:.92,damp:.7,wet:.35,predelay:.05})}function ie(e,n){let r=1.2,a=i(e,r),o=B(e,n,.4,e=>p(e,.002,.06),t=>{l(t,e,`lowpass`,3200),l(t,e,`highpass`,200)},`pink`);y(a,o,0,.9,-.1),y(a,b(o,e,41),0,.9,.1),y(a,B(e,n,.9,e=>m(e,.02,.05,.6),t=>l(t,e,`bandpass`,e=>700-350*e,.9),`white`),.01*e,.6,0);for(let r=0;r<34;r++){let r=t(n,.06,1),i=t(n,700,2200),o=t(n,.01,.03);y(a,C(Math.ceil(e*o*3),e,e=>i*(1+25*e),e=>p(e,8e-4,o)),r*e,.25*n()**1.2*Math.exp(-r/.5),t(n,-.8,.8))}return y(a,U(e,n,r,e=>400*Math.exp(-e/.25),[2e3,8e3]),0,.5,.3),a}function ae(e,t){let n=1.1,r=i(e,n);y(r,H(e,t,.08,[{f:3100,t60:.03,amp:1},{f:5200,t60:.02,amp:.6}],6e-4),0,.5,0);let a=B(e,t,.7,e=>p(e-.012,.008,.18),t=>{l(t,e,`highpass`,1800),l(t,e,`peak`,5200,1.2,5)});return y(r,a,0,.6,-.15),y(r,b(a,e,43),0,.6,.15),y(r,B(e,t,n,e=>m(e-.02,.35,.1,.55),t=>l(t,e,`bandpass`,e=>350*9**e,1.4),`pink`),0,.9,0),y(r,z(e,.6,95,55,.05,.12,1.5),.03*e,.6,0),w(r,{room:.3,wet:.08})}function oe(e,t){let n=.9,r=i(e,n),a=B(e,t,n,e=>p(e,.006,.22)*(1-.35*Math.max(0,Math.sin(e*2*Math.PI*26))*Math.exp(-e/.15)),t=>{l(t,e,`bandpass`,e=>3200*.3**e,1.1)});return y(r,a,0,.9,-.1),y(r,b(a,e,47),0,.9,.1),y(r,B(e,t,.12,e=>p(e-.05,5e-4,.012),t=>l(t,e,`bandpass`,1500,1)),0,.8,0),r}function se(e,n){let r=t(n,.65,.95),i=Math.ceil(e*r),a=new Float32Array(i),o=t(n,405,425),s=o*1.26;for(let[t,n]of[[o,1],[s,.85]])v(a,x(i,e,e=>t*(1-.02*Math.exp(-e*r/.04)),S(18,.9)),0,n);return l(a,e,`peak`,1700,1.2,7),l(a,e,`peak`,3100,1.5,5),l(a,e,`lowpass`,6500),l(a,e,`highpass`,300),g(a,1.6),h(a,e,e=>m(e,.012,r-.08,.06)),w(W(e,r+.3,a,53,.3),{room:.55,wet:.18,predelay:.02})}function ce(e,n){let r=1.3,i=Math.ceil(e*r),a=t(n,.38,.48),c=e=>Math.exp(-(((e-a)/(e<a?.2:.3))**2)),d=o(i,n);l(d,e,`bandpass`,e=>{let t=e*r;return 700+1300/(1+Math.exp((t-a)*10))},.9),h(d,e,c);let f=s(i,n);u(f,e,`lowpass`,e=>260+260/(1+Math.exp((e*r-a)*10)),.8),h(f,e,c);let p=x(i,e,e=>95+40/(1+Math.exp((e*r-a)*9)),S(6,1.6));h(p,e,c);let m=new Float32Array(i);for(let e=0;e<i;e++)m[e]=d[e]*1+f[e]*.6+p[e]*.06;return W(e,r,m,59,.4)}let Z={uiHover:{render:P,variants:2,peakDb:-20,bus:`ui`,poly:2,spread:.01},uiClick:{render:F,variants:2,peakDb:-14,bus:`ui`,poly:2,spread:.01},uiStart:{render:ee,variants:1,peakDb:-9,bus:`ui`,poly:1,spread:0},uiBack:{render:I,variants:1,peakDb:-15,bus:`ui`,poly:2,spread:.01},nearMiss:{render:te,variants:3,peakDb:-11,bus:`ui`,poly:3,spread:.02},bonus:{render:ne,variants:1,peakDb:-12,bus:`ui`,poly:2,spread:0},warning:{render:re,variants:1,peakDb:-12,bus:`ui`,poly:1,spread:0},gameOver:{render:L,variants:1,peakDb:-7,bus:`ui`,poly:1,spread:0},newBest:{render:R,variants:1,peakDb:-9,bus:`ui`,poly:1,spread:0},crashLight:{render:K,variants:3,peakDb:-6,bus:`sfx`,poly:4,spread:.05},crashHeavy:{render:q,variants:3,peakDb:-3,bus:`sfx`,poly:3,spread:.04,duck:{depth:.55,release:1.2}},scrape:{render:J,variants:2,peakDb:-9,bus:`sfx`,poly:3,spread:.06},glass:{render:(e,t)=>G(e,t,1),variants:3,peakDb:-8,bus:`sfx`,poly:3,spread:.05},explosion:{render:(e,t)=>Y(e,t,!1),variants:2,peakDb:-2.5,bus:`sfx`,poly:3,spread:.04,duck:{depth:.4,release:2}},explosionBig:{render:(e,t)=>Y(e,t,!0),variants:2,peakDb:-1.5,bus:`sfx`,poly:2,spread:.03,duck:{depth:.3,release:3.2}},thunder:{render:X,variants:3,peakDb:-6,bus:`ambience`,poly:2,spread:.06},nitroStart:{render:ae,variants:1,peakDb:-8,bus:`sfx`,poly:1,spread:.02},nitroEnd:{render:oe,variants:1,peakDb:-11,bus:`sfx`,poly:1,spread:.02},horn:{render:se,variants:2,peakDb:-10,bus:`sfx`,poly:3,spread:.015},passBy:{render:ce,variants:3,peakDb:-10,bus:`sfx`,poly:4,spread:.07},splash:{render:ie,variants:3,peakDb:-10,bus:`sfx`,poly:3,spread:.06}};Object.keys(Z);function le(e,t){let n=2166136261;for(let t=0;t<e.length;t++)n=Math.imul(n^e.charCodeAt(t),16777619);return(n^Math.imul(t+1,2654435761))>>>0}function ue(t,r){let i=Z[t],a=[];for(let o=0;o<i.variants;o++){let s=i.render(r,e(le(t,o))),c=s.L.length/r;k(s,8e-4,Math.min(.35,Math.max(.03,c*.12))),E(s,n(i.peakDb)),a.push(s)}return a}let de=[`white`,`brown`,`rainShower`,`rainPatter`,`tyreSpray`,`skid`,`scrape`];function fe(t){{let n={white:A(t,4,.05,t=>{t.L.set(a(t.L.length,e(11))),t.R.set(a(t.R.length,e(12)))}),brown:A(t,4,.4,t=>{t.L.set(s(t.L.length,e(21))),t.R.set(s(t.R.length,e(22)))}),rainShower:pe(t),rainPatter:me(t),tyreSpray:he(t),skid:ge(t),scrape:_e(t)};for(let e of Object.values(n))O(e,.25);return n}}function pe(t){return A(t,7.3,.6,n=>{let r=n.L.length;for(let[i,a]of[[n.L,31],[n.R,32]]){let n=e(a),c=o(r,n);l(c,t,`highpass`,380,.6),l(c,t,`peak`,4800,.7,4),l(c,t,`lowpass`,11e3,.6);let u=s(r,n);l(u,t,`lowpass`,260);let d=new Float32Array(r);for(let e=0;e<r;e++){let r=.035*(.75+.25*Math.sin(e/t*.9+a));n()<r&&(d[e]=(n()*2-1)*n()**2.5)}l(d,t,`highpass`,2500,.7),l(d,t,`lowpass`,9e3,.7);for(let e=0;e<r;e++)i[e]=c[e]*.55+u[e]*.12+d[e]*.9}})}function me(n){let r=A(n,11.7,.5,r=>{let i=r.L.length,o=e(41),s=i/n,c=(e,t,r,i)=>{let s=Math.ceil(n*(i+r*6)),c=a(s,o);l(c,n,`bandpass`,e,t),l(c,n,`lowpass`,Math.min(e*2.2,6e3),.6);let u=1e-9;for(let e=0;e<s;e++){let t=e/n;c[e]*=t<i?t/i:Math.exp(-(t-i)/r),u=Math.max(u,Math.abs(c[e]))}for(let e=0;e<s;e++)c[e]/=u;return c},u=Math.round(s*30);for(let e=0;e<u;e++){let e=o()*s,i=o(),a=.06+o()**4*.94,l=t(o,-.9,.9),u=.62+.38*Math.sin(e*.83+1.1)*Math.sin(e*.29+.4);if(o()>u)continue;let d=Math.floor(e*n);i<.66?y(r,c(t(o,320,1300),t(o,.8,1.5),t(o,.006,.016),.0012),d,a,l):i<.93?y(r,c(t(o,1400,3e3),t(o,.9,1.6),t(o,.0025,.006),6e-4),d,a*.6,l):y(r,c(t(o,110,240),.9,t(o,.018,.03),.003),d,a*1.2,l*.5)}l(r.L,n,`highpass`,120),l(r.R,n,`highpass`,120)});for(let e=0;e<4;e++){let e=4*Math.max(1e-9,Math.sqrt((Q(r.L)+Q(r.R))/(r.L.length+r.R.length)));for(let t of[r.L,r.R])for(let n=0;n<t.length;n++)t[n]=e*Math.tanh(t[n]/e)}return r}function Q(e){let t=0;for(let n=0;n<e.length;n++)t+=e[n]*e[n];return t}function he(t){return A(t,4.1,.3,n=>{let r=n.L.length;for(let[i,a]of[[n.L,51],[n.R,52]]){let n=e(a),s=o(r,n);l(s,t,`highpass`,500,.6),l(s,t,`peak`,2600,.8,5);let c=new Float32Array(r);for(let e=0;e<r;e++)n()<.02&&(c[e]=(n()*2-1)*n()**2);l(c,t,`bandpass`,4200,.8);for(let e=0;e<r;e++)i[e]=s[e]*.6+c[e]*2.2}})}function ge(t){return A(t,3.2,.25,n=>{let r=n.L.length;for(let[i,o]of[[n.L,61],[n.R,62]]){let n=e(o),s=a(r,n);l(s,t,`bandpass`,2400,.7);let c=a(r,n),u=n()*6;l(c,t,`bandpass`,e=>1150+180*Math.sin(e*9+u)+90*Math.sin(e*23+u*2),28),l(c,t,`bandpass`,e=>1150+180*Math.sin(e*9+u)+90*Math.sin(e*23+u*2),6);let d=.5;for(let e=0;e<r;e++)e&255||(d=.45+.55*n()),i[e]=s[e]*.55+c[e]*7*d}})}let $=(e,n,r,i,a)=>Array.from({length:n},()=>({f:r*(i/r)**+e(),t60:t(e,a[0],a[1]),amp:t(e,.3,1)}));function _e(t){return A(t,3,.25,n=>{let r=n.L.length;for(let[i,o]of[[n.L,71],[n.R,72]]){let n=e(o),s=new Float32Array(r);for(let e=0;e<r;e++)n()<.012&&(s[e]=(n()*2-1)*(.3+n()));let c=f(s,t,$(n,14,700,6500,[.03,.14])),u=a(r,n);l(u,t,`highpass`,2800,.7);let d=1;for(let e=0;e<r;e++)e&127||(d=.35+.65*n()),i[e]=c[e]*.5+u[e]*.22*d}})}function ve(n,r=2.2,a=77){let o=i(n,r*1.25),s=o.L.length,c=e(a);for(let[e,i]of[[o.L,0],[o.R,1]]){let a=[],o=()=>{let e=new Float32Array(s);for(let t=0;t<s;t++)e[t]=c()*2-1;return e},u=l(l(o(),n,`lowpass`,320),n,`lowpass`,320),d=l(l(o(),n,`bandpass`,1200,.5),n,`highpass`,250),f=l(o(),n,`highpass`,3200);a.push([u,r*1.2],[d,r],[f,r*.5]);let p=[1,.8,.35];for(let t=0;t<s;t++){let r=t/n,i=Math.min(1,r/.04),o=0;for(let e=0;e<3;e++)o+=a[e][0][t]*p[e]*Math.exp(-6.9*r/a[e][1]);e[t]=o*i*.5}let m=.029+i*.0013;for(let a=1;a<40;a++){let o=.011+a*m*t(c,.97,1.03),l=Math.round(o*n);if(l>=s)break;let u=.55*Math.exp(-6.9*o/(r*.8))*(a%2===i?1:.7);for(let t=-6;t<=6;t++)l+t>=0&&l+t<s&&(e[l+t]+=u*Math.exp(-(t*t)/8)*(c()<.5?1:-1)*.5)}let h=Math.round((.035+i*.002)*n);for(let t=-8;t<=8;t++)e[h+t]+=.35*Math.exp(-(t*t)/12)}let u=0;for(let e=0;e<s;e++)u+=o.L[e]*o.L[e]+o.R[e]*o.R[e];let d=1/Math.sqrt(u/2);for(let e=0;e<s;e++)o.L[e]*=d,o.R[e]*=d;return o}function ye(e){if(e.kind===`sfx`)return ue(e.name,e.sr);if(e.kind===`ir`)return[ve(e.sr,2.2)];let t=fe(e.sr);return de.map(e=>t[e])}self.onmessage=e=>{let{id:t,job:n}=e.data;try{let e=ye(n),r=/* @__PURE__ */ new Set;for(let t of e)r.add(t.L.buffer).add(t.R.buffer);self.postMessage({id:t,ok:!0,out:e},{transfer:[...r]})}catch(e){self.postMessage({id:t,ok:!1,error:String(e)})}}})();",Jl=typeof self<`u`&&self.Blob&&new Blob([`(self.URL || self.webkitURL).revokeObjectURL(self.location.href);`,ql],{type:`text/javascript;charset=utf-8`});function Yl(e){let t;try{if(t=Jl&&(self.URL||self.webkitURL).createObjectURL(Jl),!t)throw``;let n=new Worker(t,{name:e?.name});return n.addEventListener(`error`,()=>{(self.URL||self.webkitURL).revokeObjectURL(t)}),n}catch{return new Worker(`data:text/javascript;charset=utf-8,`+encodeURIComponent(ql),{name:e?.name})}}var Xl=class{fallback;worker=null;broken=!1;seq=0;pending=new Map;stats={jobs:0,workerJobs:0,mainThreadJobs:0,mainThreadMs:0};constructor(e){this.fallback=e}request(e){this.stats.jobs++;let t=this.getWorker();if(!t)return this.runHere(e);let n=++this.seq;return new Promise((r,i)=>{this.pending.set(n,{res:r,rej:i,job:e});try{t.postMessage({id:n,job:e})}catch(t){this.pending.delete(n),this.fail(t),this.runHere(e).then(r,i)}})}get pendingJobs(){return this.pending.size}getWorker(){if(this.worker||this.broken)return this.worker;if(typeof Worker>`u`)return this.broken=!0,null;try{let e=new Yl;e.onmessage=e=>{let t=this.pending.get(e.data.id);t&&(this.pending.delete(e.data.id),e.data.ok&&e.data.out?(this.stats.workerJobs++,t.res(e.data.out)):this.runHere(t.job).then(t.res,t.rej))},e.onerror=e=>{e.preventDefault?.(),this.fail(e.message)},this.worker=e}catch(e){this.fail(e)}return this.worker}fail(e){if(this.broken)return;console.warn(`[audio] render worker unavailable, rendering on the main thread`,e),this.broken=!0;try{this.worker?.terminate()}catch{}this.worker=null;let t=[...this.pending.values()];this.pending.clear();for(let e of t)this.runHere(e.job).then(e.res,e.rej)}runHere(e){return new Promise((t,n)=>setTimeout(()=>{let r=performance.now();try{t(this.fallback(e))}catch(e){n(e)}this.stats.mainThreadJobs++,this.stats.mainThreadMs+=performance.now()-r},0))}},Zl=e=>e>0?e<1?e:1:0,Ql=(e,t)=>Number.isFinite(e)?e:t,$l=5,eu=[250,1e3,3e3,8e3,15e3],tu=4e3,nu=28,ru=.03,iu=.12,au=1.6,ou=new Map,su=new Map;function cu(e,t,n){let r=su.get(t);return r||(r=e.request({kind:`ir`,sr:t}).then(e=>Kc(e[0],n)),r.catch(()=>su.delete(t)),su.set(t,r)),r}function lu(e,t,n){let r=ou.get(t);return r||(r=e.request({kind:`loops`,sr:t}).then(e=>{let t={};return Fl.forEach((r,i)=>t[r]=Kc(e[i],n)),t}),r.catch(()=>ou.delete(t)),ou.set(t,r)),r}var uu=class{ctx=null;ready=!1;unlocking=null;volume=.8;muted=!1;hidden=typeof document<`u`&&document.visibilityState===`hidden`;master;out;buses;pauseGain;pauseLp;engine;engineState;reverbSend;reverbReturn;ambDuck;roadDuck;ambLp;rainGain;patterGain;sprayGain;spraySrc;rumbleGain;rumbleLp;windGain;windBp;skidGain;skidSrc;brakeGain;brakeBp;scrapeGain;scrapeSrc;nitroGain;nitroBp;bank;voices=new Map;live=[];dying=new Set;lastStart=new Map;renderer=new Xl(Kl);gen=0;wanted=!1;failStreak=0;retryAt=0;gaveUp=!1;gaveUpAt=0;healthySince=0;lastCtxTime=-1;lastAdvance=0;ctxAbort=null;gestureAbort=null;excCount=0;buildStart=0;fakeStallGen=-1;excWindow=0;analyser=null;anBuf=null;counters={rebuilds:0,failures:0,lastFailure:``,plays:0,merged:0,noBuffer:0,stolen:0,exceptions:0,deviceChanges:0,gestureResumes:0,nodesMade:0,nodesFreed:0};listenerPos={x:0,y:0,z:0};listenerFwd={x:0,y:0,z:-1};prevRpm01=0;prevThrottle=0;timeScale=1;t=0;lastState=null;constructor(){typeof document<`u`&&document.addEventListener(`visibilitychange`,()=>{try{this.hidden=document.visibilityState===`hidden`;let e=this.ctx;if(!e)return;this.hidden?e.suspend().catch(()=>void 0):(this.lastAdvance=performance.now(),this.tryResume(e))}catch(e){this.onException(`visibilitychange`,e)}});let e=typeof navigator<`u`?navigator.mediaDevices:void 0;e&&typeof e.addEventListener==`function`&&e.addEventListener(`devicechange`,()=>{this.counters.deviceChanges++;let e=this.ctx;e&&!this.hidden&&(this.lastAdvance=performance.now(),e.state!==`running`&&this.tryResume(e))})}get unlocked(){return this.ready}unlock(){try{if(this.wanted=!0,this.ctx)return!this.hidden&&this.ctx.state!==`running`&&this.tryResume(this.ctx),this.unlocking??Promise.resolve();let e=performance.now();return this.gaveUp&&e-this.gaveUpAt>3e4&&(this.gaveUp=!1,this.failStreak=4,this.retryAt=0),this.gaveUp||e<this.retryAt?Promise.resolve():this.open(!1)}catch(e){return this.onException(`unlock`,e),Promise.resolve()}}open(e){let t=typeof window<`u`?window.AudioContext??window.webkitAudioContext:void 0;if(!t)return this.gaveUp=!0,Promise.resolve();let n;try{n=new t({latencyHint:`interactive`})}catch(e){return this.noteFailure(`context creation failed: `+String(e)),Promise.resolve()}this.ctx=n,this.ready=!1,this.gen++,this.buildStart=performance.now(),e&&this.counters.rebuilds++;let r=new AbortController;this.ctxAbort=r,n.addEventListener(`statechange`,()=>this.onStateChange(n),{signal:r.signal}),n.addEventListener(`error`,()=>this.fail(`audio device / renderer error`,n),{signal:r.signal});let i=Promise.resolve();this.hidden?n.suspend().catch(()=>void 0):i=n.resume().catch(()=>void 0);let a=(async()=>{try{await this.build(n);let t=performance.now()-this.buildStart;if(n!==this.ctx||(await Promise.race([i,new Promise(e=>setTimeout(e,1e3))]),n!==this.ctx))return;this.ready=!0,this.healthySince=this.lastAdvance=performance.now(),this.lastCtxTime=-1,!this.hidden&&n.state!==`running`&&this.tryResume(n),e&&console.warn(`[audio] rebuilt (generation ${this.gen}, ${n.state}; graph ${t.toFixed(0)} ms, ready ${(performance.now()-this.buildStart).toFixed(0)} ms)`),this.bank.warm()}catch(e){n===this.ctx?this.fail(`init failed: `+String(e),n):console.warn(`[audio] init failed`,e)}})();return this.unlocking=a,a}onStateChange(e){try{if(e!==this.ctx)return;let t=e.state;t===`closed`?this.fail(`context closed`,e):t===`running`?(this.disarmGesture(),this.lastAdvance=performance.now(),this.lastCtxTime=-1):this.hidden||this.tryResume(e)}catch(e){this.onException(`statechange`,e)}}tryResume(e){e.state!==`closed`&&(e.resume().catch(()=>void 0),this.armGesture())}armGesture(){if(this.gestureAbort||typeof window>`u`)return;let e=new AbortController;this.gestureAbort=e;let t=()=>{let e=this.ctx;!e||e.state===`running`||e.state===`closed`?this.disarmGesture():this.hidden||(this.counters.gestureResumes++,e.resume().catch(()=>void 0))};for(let n of[`pointerdown`,`keydown`,`touchend`])window.addEventListener(n,t,{capture:!0,passive:!0,signal:e.signal})}disarmGesture(){this.gestureAbort?.abort(),this.gestureAbort=null}fail(e,t){t&&t===this.ctx&&(this.teardown(),this.noteFailure(e))}noteFailure(e){if(this.counters.failures++,this.counters.lastFailure=e,this.failStreak++,this.failStreak>$l){this.gaveUp=!0,this.gaveUpAt=performance.now(),console.warn(`[audio] ${e}; ${$l} rebuilds failed in a row: running silent`);return}let t=eu[Math.min(eu.length-1,this.failStreak-1)];this.retryAt=performance.now()+t,console.warn(`[audio] ${e}; graph torn down, rebuilding in ${t} ms (attempt ${this.failStreak}/${$l})`)}teardown(){let e=this.ctx;this.ctx=null,this.ready=!1,this.unlocking=null,this.ctxAbort?.abort(),this.ctxAbort=null,this.disarmGesture();for(let e of[...this.live,...this.dying])e.src.onended=null,this.counters.nodesFreed+=e.nodes.length;this.live.length=0,this.dying.clear(),this.voices.clear(),this.lastStart.clear(),this.analyser=null;try{this.engine?.dispose()}catch{}try{this.master?.disconnect()}catch{}e&&e.state!==`closed`&&e.close().catch(()=>void 0)}onException(e,t){this.counters.exceptions++;let n=performance.now();if(n-this.excWindow>5e3&&(this.excWindow=n,this.excCount=0),++this.excCount<=3&&console.warn(`[audio] ${e} threw`,t),this.excCount>=3&&this.ctx)try{this.fail(`${e} keeps throwing`,this.ctx)}catch{}}async build(e){let t=(t=1)=>{let n=e.createGain();return n.gain.value=t,n},n=(t,n,r=.707)=>{let i=e.createBiquadFilter();return i.type=t,i.frequency.value=n,i.Q.value=r,i};this.master=t(this.muted?0:this.volume);let r=e.createDynamicsCompressor();r.threshold.value=-16,r.knee.value=10,r.ratio.value=2.5,r.attack.value=.012,r.release.value=.25;let i=e.createDynamicsCompressor();i.threshold.value=-4,i.knee.value=1,i.ratio.value=20,i.attack.value=.001,i.release.value=.12;let a=t(.5),o=e.createWaveShaper(),s=new Float32Array(2049);for(let e=0;e<s.length;e++){let t=(e/(s.length-1)*2-1)*2,n=Math.abs(t),r=n<.8?n:.8+.17*Math.tanh((n-.8)/.17);s[e]=Math.sign(t)*r}o.curve=s,o.oversample=`4x`;let c=n(`highpass`,22,.6),l=n(`highpass`,12,.6);this.master.connect(c).connect(r).connect(i).connect(l).connect(a).connect(o).connect(e.destination),this.out=o,this.pauseLp=n(`lowpass`,2e4,.5),this.pauseGain=t(1);let u=t(1);u.connect(this.pauseLp).connect(this.pauseGain).connect(this.master),this.buses={engine:t(.9),road:t(.7),ambience:t(.7),sfx:t(.95),ui:t(.8)};for(let e of[`engine`,`road`,`ambience`,`sfx`])this.buses[e].connect(u);this.buses.ui.connect(this.master);let d=e.createConvolver();d.normalize=!1;let f=cu(this.renderer,e.sampleRate,e).then(t=>{e===this.ctx&&(d.buffer=t)});this.reverbSend=t(0),this.reverbReturn=t(.55),this.buses.engine.connect(this.reverbSend),this.buses.road.connect(this.reverbSend),this.buses.sfx.connect(this.reverbSend),this.reverbSend.connect(n(`highpass`,90)).connect(d).connect(this.reverbReturn).connect(u),this.engine=new Pl(e),this.engineState=t(0),this.engine.output.connect(this.engineState).connect(this.buses.engine);let[,p]=await Promise.all([this.engine.init(),lu(this.renderer,Gc(e.sampleRate),e),f]);if(e!==this.ctx)return;let m=(t,n)=>{let r=e.createBufferSource();return r.buffer=t,r.loop=!0,r.start(e.currentTime+.05,n%t.duration),r},h=p.white,g=p.brown;this.roadDuck=t(1),this.roadDuck.connect(this.buses.road),this.ambDuck=t(1),this.ambDuck.connect(this.buses.ambience),this.ambLp=n(`lowpass`,18e3,.6),this.ambLp.connect(this.ambDuck),this.rainGain=t(0),this.patterGain=t(0),m(p.rainShower,0).connect(this.rainGain).connect(this.ambLp),m(p.rainPatter,Math.random()*p.rainPatter.duration).connect(this.patterGain).connect(this.ambLp),this.sprayGain=t(0),this.spraySrc=m(p.tyreSpray,0),this.spraySrc.connect(this.sprayGain).connect(this.roadDuck),this.rumbleGain=t(0),this.rumbleLp=n(`lowpass`,120,.9),m(g,.7).connect(this.rumbleLp).connect(this.rumbleGain).connect(this.roadDuck),this.windGain=t(0),this.windBp=n(`bandpass`,500,.55),m(h,1.9).connect(this.windBp).connect(n(`lowpass`,7e3,.5)).connect(this.windGain).connect(this.roadDuck),this.skidGain=t(0),this.skidSrc=m(p.skid,0),this.skidSrc.connect(this.skidGain).connect(this.roadDuck),this.brakeGain=t(0),this.brakeBp=[n(`bandpass`,3150,14),n(`bandpass`,3150,14)],m(h,2.7).connect(this.brakeBp[0]).connect(this.brakeBp[1]).connect(this.brakeGain).connect(this.roadDuck),this.scrapeGain=t(0),this.scrapeSrc=m(p.scrape,0),this.scrapeSrc.connect(this.scrapeGain).connect(this.buses.sfx),this.nitroGain=t(0),this.nitroBp=n(`bandpass`,900,.8),m(h,.4).connect(this.nitroBp).connect(this.nitroGain);let _=n(`lowpass`,260,.8),v=t(.9);m(g,2.2).connect(_).connect(v).connect(this.nitroGain),this.nitroGain.connect(this.buses.road),this.bank=new kl(e,this.renderer)}update(e,t){try{let n=this.ctx,r=performance.now();if(!n){this.wanted&&!this.gaveUp&&!this.hidden&&r>=this.retryAt&&this.open(!0);return}if(!this.ready){r-this.buildStart>1e4&&this.fail(`init timed out`,n);return}if(n.state!==`running`){this.lastAdvance=r;return}let i=this.fakeStallGen===this.gen?this.lastCtxTime:n.currentTime;if(i!==this.lastCtxTime)this.lastCtxTime=i,this.lastAdvance=r;else if(!this.hidden&&r-this.lastAdvance>tu){this.fail(`audio clock stalled`,n);return}this.failStreak>0&&r-this.healthySince>2e4&&(this.failStreak=0),this.tick(i,Ql(e,0),t)}catch(e){this.onException(`update`,e)}}tick(e,t,n){this.t+=t;let r=n.state,i=(t,n,r=.05)=>{Number.isFinite(n)&&t.setTargetAtTime(n,e,r)},a=r===`paused`;i(this.pauseGain.gain,a?.22:1,.08),i(this.pauseLp.frequency,a?650:2e4,.08),this.timeScale=Math.max(.05,Ql(n.timeScale,1));let o=r===`playing`||r===`intro`||r===`paused`,s=r===`menu`,c=r===`crashed`||r===`gameover`,l=.35+.65*Math.min(1,this.timeScale),u=900+Zl(n.rpm01)*(jl-900),d=Math.max(Zl(n.throttle),.22*(1-Zl(n.rpm01))**3);(s||r===`boot`)&&(u=900*(1+.025*Math.sin(this.t*.7)+.012*Math.sin(this.t*2.3)),d=.1),c&&(u=720,d=0);let f=o?1+.25*Zl(n.tunnel):s?.8:0;i(this.engineState.gain,f,c?r===`gameover`?.6:.35:.25),o&&n.shifted&&this.engine.shift(e,n.rpm01<=this.prevRpm01+.01,d),o&&this.prevThrottle>.6&&d<.15&&n.rpm01>.5&&this.engine.pops(2+(Math.random()*3|0)),this.engine.set({rpm:u,load:d,pitch:l,boost:n.nitroActive&&o?1:0},e,n.shifted?.02:.035),this.prevRpm01=Zl(n.rpm01),this.prevThrottle=d;let p=+!!o,m=Math.max(0,Ql(n.speedKmh,0))*p,h=Zl(m/300),g=.45+.55*Zl(n.rain),_=1-.45*Zl(n.tunnel);i(this.sprayGain.gain,.75*h**.75*g*_,.08),this.spraySrc.playbackRate.setTargetAtTime((.7+.6*h)*l,e,.1),i(this.rumbleGain.gain,.9*h**.7,.1),i(this.rumbleLp.frequency,(70+220*h)*l,.1);let v=1+.12*Math.sin(this.t*.37)+.08*Math.sin(this.t*1.13+1.7);i(this.windGain.gain,.55*h*h*v*(1-.3*Zl(n.tunnel)),.12),i(this.windBp.frequency,(350+2300*h)*l*v,.12);let y=Zl(n.skid)*Zl(m/25);i(this.skidGain.gain,.7*y,.04),this.skidSrc.playbackRate.setTargetAtTime((.9+.2*h)*l,e,.1);let b=Zl(n.brake)*Math.exp(-(((m-45)/35)**2))*+(m>3);i(this.brakeGain.gain,au*b,.15);let x=3150*(1+.012*Math.sin(this.t*5.3))*l;for(let e of this.brakeBp)i(e.frequency,x,.05);i(this.scrapeGain.gain,.8*Zl(n.scrape)*p,.03),this.scrapeSrc.playbackRate.setTargetAtTime((.85+.35*h)*l,e,.1);let S=n.nitroActive&&o;i(this.nitroGain.gain,S?.42:0,S?.06:.22),i(this.nitroBp.frequency,(700+1600*h)*l,.2);let C=Zl(n.rain),w=Zl(n.tunnel),T=(1-w)**1.5;i(this.rainGain.gain,.36*C*T,.25),i(this.patterGain.gain,iu*C*T*(r===`boot`?0:1),.25),i(this.ambLp.frequency,400+17600*(1-w)**2,.2),i(this.reverbSend.gain,.6*w,.2),r!==this.lastState&&(c&&i(this.scrapeGain.gain,0,.3),this.lastState=r)}play(e,t={}){try{this.playOne(e,t)}catch(e){this.onException(`play`,e)}}playOne(e,t){let n=this.ctx;if(!this.ready||!n||n.state!==`running`)return;let r=Sl[e];if(!r)return;let i=Math.max(0,Ql(t.delay??0,0)),a=Math.max(0,Ql(t.volume??1,1)),o=Math.max(-1,Math.min(1,Ql(t.pan??0,0))),s=0;if(t.position){let e=this.spatial(t.position);if(!Number.isFinite(e.gain+e.pan+e.lpHz+e.delay)||(a*=e.gain,o=e.pan,s=e.lpHz,i+=e.delay,a<.003))return}let c=n.currentTime+i,l=this.lastStart.get(e);if(l!==void 0&&Math.abs(c-l)<ru){this.counters.merged++;return}let u=this.bank.next(e);if(!u){this.counters.noBuffer++;return}this.lastStart.set(e,c);let d=r.bus===`sfx`||r.bus===`ambience`?.45+.55*Math.min(1,this.timeScale):1,f=Math.max(.25,Ql(t.pitch??1,1)*d*(1+(Math.random()*2-1)*r.spread)),p=n.createBufferSource();p.buffer=u,p.playbackRate.value=f;let m=n.createGain();m.gain.value=a;let h=[p,m],g=p;if(s>0&&s<18e3){let e=n.createBiquadFilter();e.type=`lowpass`,e.frequency.value=s,e.Q.value=.5,g=g.connect(e),h.push(e)}if(g=g.connect(m),o!==0){let e=n.createStereoPanner();e.pan.value=o,g=g.connect(e),h.push(e)}g.connect(this.buses[r.bus]),p.start(c),this.counters.plays++,this.counters.nodesMade+=h.length;let _=this.voices.get(e)??[];this.voices.set(e,_);let v={name:e,src:p,gain:m,nodes:h};for(_.push(v),this.live.push(v),p.onended=()=>this.release(v);_.length>r.poly;)this.steal(_[0]);if(this.live.length>nu){let e=this.live.find(e=>Sl[e.name].bus!==`ui`&&e!==v)??this.live[0];this.steal(e)}r.duck&&this.duck(c,r.duck.depth,r.duck.release/Math.max(.5,d))}steal(e){this.unlist(e),this.dying.add(e),this.counters.stolen++;let t=this.ctx;if(!t)return;let n=t.currentTime;e.gain.gain.setTargetAtTime(0,n,.02);try{e.src.stop(n+.12)}catch{}}unlist(e){let t=this.voices.get(e.name),n=t?t.indexOf(e):-1;n>=0&&t.splice(n,1);let r=this.live.indexOf(e);r>=0&&this.live.splice(r,1)}release(e){e.src.onended=null,this.unlist(e),this.dying.delete(e);for(let t of e.nodes)try{t.disconnect()}catch{}this.counters.nodesFreed+=e.nodes.length,e.nodes.length=0}duck(e,t,n){for(let[r,i]of[[this.ambDuck,t],[this.roadDuck,.5+.5*t]]){let t=r.gain,a=this.ctx.currentTime;typeof t.cancelAndHoldAtTime==`function`?t.cancelAndHoldAtTime(a):(t.cancelScheduledValues(a),t.setValueAtTime(t.value,a)),t.setTargetAtTime(i,e,.03),t.setTargetAtTime(1,e+.35,n/3)}}spatial(e){let t=this.listenerPos,n=this.listenerFwd,r=e.x-t.x,i=e.y-t.y,a=e.z-t.z,o=Math.hypot(r,i,a),s=Math.hypot(n.x,n.z)||1,c=-n.z/s,l=n.x/s,u=o>.5?Math.max(-1,Math.min(1,(r*c+a*l)/o*.9)):0,d=o>.5&&(r*n.x+a*n.z)/(o*s)<-.3;return{gain:6/(6+Math.max(0,o-6)),pan:u,lpHz:Math.max(900,2e4*Math.exp(-o/140))*(d?.7:1),delay:Math.min(1.5,o/343)}}setMasterVolume(e){Number.isFinite(e)&&(this.volume=Zl(e),this.applyMaster())}setMuted(e){this.muted=!!e,this.applyMaster()}applyMaster(){try{if(!this.ctx||!this.master||this.ctx.state===`closed`)return;this.master.gain.setTargetAtTime(this.muted?0:this.volume,this.ctx.currentTime,.03)}catch(e){this.onException(`volume`,e)}}setListener(e,t){try{let n=this.listenerPos,r=this.listenerFwd;n.x=Ql(e.x,n.x),n.y=Ql(e.y,n.y),n.z=Ql(e.z,n.z),r.x=Ql(t.x,r.x),r.y=Ql(t.y,r.y),r.z=Ql(t.z,r.z)}catch{}}debugFail(e){let t=this.ctx;if(!t)return`no context`;if(e===`error`)t.dispatchEvent(new Event(`error`));else if(e===`close`)t.close().catch(()=>void 0);else if(e===`worklet`)return this.engine?.debugKill()?`worklet killed`:`no worklet`;else e===`suspend`?t.suspend().catch(()=>void 0):e===`stall`&&(this.fakeStallGen=this.gen);return e}level(){try{let e=this.ctx;if(!e||!this.ready||e.state!==`running`)return-200;this.analyser&&this.analyser.context===e||(this.analyser=e.createAnalyser(),this.analyser.fftSize=4096,this.out.connect(this.analyser),this.anBuf=new Float32Array(4096));let t=this.anBuf;this.analyser.getFloatTimeDomainData(t);let n=0;for(let e=0;e<t.length;e++)n+=t[e]*t[e];return 10*Math.log10(Math.max(1e-20,n/t.length))}catch{return-200}}health(){let e=this.counters,t=this.ctx,n=-1;try{n=t&&this.master?this.master.gain.value:-1}catch{}return{state:t?t.state+(this.ready?``:` (building)`):this.gaveUp?`silent`:this.wanted?`down`:`locked`,generation:this.gen,rebuilds:e.rebuilds,failures:e.failures,lastFailure:e.lastFailure,failStreak:this.failStreak,gaveUp:this.gaveUp,liveVoices:this.live.length,nodesLive:e.nodesMade-e.nodesFreed,plays:e.plays,merged:e.merged,noBuffer:e.noBuffer,stolen:e.stolen,exceptions:e.exceptions,deviceChanges:e.deviceChanges,gestureResumes:e.gestureResumes,engineRestarts:this.engine?.restartCount??0,worklet:!!this.engine?.usingWorklet,renderJobs:this.renderer.stats.jobs,renderPending:this.renderer.pendingJobs,mainThreadRenderMs:Math.round(this.renderer.stats.mainThreadMs),volume:this.volume,muted:this.muted,masterGain:n}}debug(){return!this.ready||!this.ctx?null:{ctx:this.ctx,master:this.out,buses:this.buses,reverb:this.reverbReturn,bank:this.bank,engineUsesWorklet:this.engine.usingWorklet}}};function du(){return new uu}var fu=[`sedan`,`hatch`,`suv`,`van`,`boxtruck`,`semi`,`tanker`,`sports`],pu=6,mu=20,hu=10,gu=40,_u=4,vu=120;function yu(e,t,n,r,i,a,o){return{type:e,length:t,width:n,height:r,mass:i,speedMin:a,speedMax:o,tailY:r*.55,tailX:n*.38,headY:r*.48,headX:n*.36}}var bu={sedan:yu(`sedan`,4.75,1.85,1.45,1500,26,36),hatch:yu(`hatch`,4.25,1.8,1.5,1500,26,34),suv:yu(`suv`,4.85,1.95,1.75,2100,25,33),van:yu(`van`,5.4,2,2.5,2600,25,31),boxtruck:yu(`boxtruck`,8.2,2.5,3.5,9e3,22,25),semi:yu(`semi`,16.5,2.55,4,26e3,22,26),tanker:yu(`tanker`,16,2.55,3.7,3e4,22,25),sports:yu(`sports`,4.4,1.95,1.25,1500,30,36)},K=(e,t,n,r,i)=>({c:[e,t,n],rough:r,metal:i}),xu=[[22,K(.78,.78,.76,.16,0)],[4,K(.66,.66,.62,.18,.15)],[19,K(.012,.012,.013,.12,0)],[15,K(.5,.51,.52,.22,.65)],[10,K(.14,.145,.15,.2,.5)],[5,K(.26,.27,.28,.2,.3)],[8,K(.012,.028,.075,.16,.45)],[6,K(.22,.012,.012,.15,.3)],[2,K(.02,.045,.03,.18,.4)],[2,K(.36,.3,.22,.22,.4)],[2,K(.13,.24,.42,.18,.4)],[1,K(.32,.1,.02,.18,.45)],[1,K(.55,.36,0,.16,.1)]],Su=[[5,K(.3,.008,.006,.12,.25)],[3,K(.012,.012,.013,.1,0)],[3,K(.75,.75,.74,.12,0)],[3,K(.34,.35,.37,.16,.7)],[2,K(.02,.07,.3,.12,.5)],[2,K(.6,.2,0,.12,.2)],[1,K(.6,.45,0,.12,.1)],[1,K(.06,.2,.06,.14,.4)]],Cu=[[10,K(.75,.75,.73,.25,0)],[4,K(.32,.33,.34,.25,.35)],[3,K(.02,.05,.16,.22,.3)],[2,K(.28,.015,.012,.22,.2)],[1,K(.012,.012,.013,.2,0)],[1,K(.04,.12,.06,.24,.2)]],wu=[[12,K(.72,.72,.7,.4,0)],[2,K(.6,.6,.57,.45,0)],[4,K(.62,.63,.64,.32,.85)],[2,K(.42,.43,.44,.4,.2)],[1,K(.03,.06,.18,.35,.1)],[1,K(.2,.012,.01,.38,.05)],[1,K(.025,.07,.035,.38,.05)],[1,K(.012,.012,.013,.36,0)]];function Tu(e){let t=e*2654435761>>>0||2654435769;return()=>{t=t+1831565813>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}function Eu(e,t){let n=0;for(let[t]of e)n+=t;let r=t*n;for(let[t,n]of e)if(r-=t,r<=0)return n;return e[e.length-1][1]}var Du=65,Ou=`#include <common>
attribute vec4 _surf;
uniform mat4 uNsRootInv;
varying vec4 vSurf;
varying vec3 vNsTrafficPos;
varying vec3 vNsLocal;`,ku=`#include <common>
uniform vec3 uPaint;
uniform vec3 uPaint2;
uniform vec4 uPaintMR;
uniform vec4 uLamps;
uniform vec4 uLamps2;
uniform vec4 uNsChar;
uniform vec3 uNsHeadPos;
uniform vec3 uNsHeadDir;
uniform vec3 uNsHeadColor;
uniform vec3 uNsHeadCone;
varying vec4 vSurf;
varying vec3 vNsTrafficPos;
varying vec3 vNsLocal;
float nsHash3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
const mat3 nsTurn = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6);
float nsNoise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(nsHash3(i), nsHash3(i + vec3(1, 0, 0)), f.x), mix(nsHash3(i + vec3(0, 1, 0)), nsHash3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(nsHash3(i + vec3(0, 0, 1)), nsHash3(i + vec3(1, 0, 1)), f.x), mix(nsHash3(i + vec3(0, 1, 1)), nsHash3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}`,Au=`#include <color_fragment>
float nsCls = floor(vSurf.x + 0.5);
float nsChar = uLamps2.z;
bool nsP1 = abs(nsCls - 1.0) < 0.5;
bool nsP2 = abs(nsCls - 2.0) < 0.5;
if (nsP1) diffuseColor.rgb *= uPaint;
else if (nsP2) diffuseColor.rgb *= uPaint2;
float nsCharR = 1.0;
float nsCharM = 0.0;
vec3 nsGlow = vec3(0.0);
if (nsChar > 0.0) {
  // Burnt-out shell (object space, so the pattern sticks to a tumbling wreck): grey-black scale and soot, light ash
  // settled on top faces, rust-brown and heat-blued bare steel where the paint burnt off, worn edges, blackened glass.
  vec3 L = vNsLocal + uNsChar.w;
  // (each octave on its own turned lattice, the fine one doubled: value noise straight on the object
  // axes shows as a grid of squares on a big flat panel — a box truck looked like pixel camouflage)
  float nA = nsNoise3((L * nsTurn) * 1.15 + 3.7);
  float nB = nsNoise3((nsTurn * L) * 3.4 + 17.0);
  float nC = 0.6 * nsNoise3((nsTurn * L).zxy * 9.0 + 5.0) + 0.4 * nsNoise3((L * nsTurn).yzx * 19.0 + 11.0);
  nC = clamp((nC - 0.5) * 1.4 + 0.5, 0.0, 1.0);
  float yN = clamp(vNsLocal.y * uNsChar.z, 0.0, 1.0);
  vec3 nsDx = dFdx(vNsLocal);
  vec3 nsDy = dFdy(vNsLocal);
  vec3 nsFn = normalize(cross(nsDx, nsDy) + 1e-7);
  float nsUp = clamp(nsFn.y, 0.0, 1.0);
  // panel edges / creases: normal change per metre of surface
  float nsCurv = length(fwidth(vNormal)) / max(length(fwidth(vNsLocal)), 1e-4);
  float nsEdge = smoothstep(4.0, 14.0, nsCurv) * (1.0 - smoothstep(60.0, 120.0, nsCurv));
  // baked AO (paint classes carry AO only) marks recesses and seams
  float nsAo = max(vColor.r, max(vColor.g, vColor.b));
  // (deep recesses only, broken up by noise: the AO is per vertex and shows the mesh grid on big flat panels)
  float nsRecess = ((nsP1 || nsP2) ? 1.0 - smoothstep(0.12, 0.45, nsAo) : 0.35 * (1.0 - smoothstep(0.05, 0.3, nsAo))) * (0.6 + 0.4 * nB);

  vec3 nsC = mix(vec3(0.04, 0.038, 0.036), vec3(0.11, 0.105, 0.098), smoothstep(0.3, 0.65, nA * 0.7 + nC * 0.3));
  float nsRustM = smoothstep(0.45, 0.72, nA * 0.55 + nB * 0.45 + nsUp * 0.12);
  nsC = mix(nsC, mix(vec3(0.085, 0.036, 0.017), vec3(0.2, 0.078, 0.03), nC), nsRustM * 0.85);
  float nsMetalM = smoothstep(0.62, 0.78, nB * 0.6 + nC * 0.4) * (1.0 - nsRustM * 0.6);
  nsMetalM = max(nsMetalM, nsEdge * 0.75);
  nsC = mix(nsC, mix(vec3(0.3, 0.29, 0.28), vec3(0.2, 0.22, 0.3), smoothstep(0.35, 0.65, nA)), nsMetalM);
  float nsAshM = smoothstep(0.6, 0.85, nB + (nC - 0.5) * 0.35) * (0.25 + 0.75 * nsUp) * (1.0 - nsMetalM);
  nsC = mix(nsC, vec3(0.2, 0.19, 0.175), nsAshM * 0.75);
  // soot is heaviest low on the body and in recesses (flames lick up from below)
  float nsSoot = max(1.0 - smoothstep(0.04, 0.35, yN), nsRecess * 0.7) * (1.0 - nsMetalM * 0.7);
  nsC *= 1.0 - 0.45 * nsSoot;
  float nsR = mix(0.78, 0.95, nC) - 0.28 * nsMetalM + 0.05 * nsAshM;
  float nsM = nsMetalM * 0.85;
  if (nsCls > 11.5 && nsCls < 12.5) {
    // glass: blackened, crazed, still glossy
    nsC = vec3(0.012 + 0.012 * nC);
    nsR = 0.22 + 0.35 * smoothstep(0.4, 0.7, nB);
    nsM = 0.0;
  } else if (nsCls > 2.5 && nsCls != 11.0) {
    // lamp lenses / reflectors: melted smoked plastic
    nsC = vec3(0.03, 0.028, 0.026);
    nsR = 0.45;
    nsM = 0.0;
  }
  // rain on top faces
  nsR *= 1.0 - 0.3 * nsUp;
  // heat glow: thin sheet metal, seams, recesses and the lower body, slow flicker; fades with uNsChar.x
  if (uNsChar.x > 0.0) {
    // hot zones: a few large patches (thin panels over the fire), the lower body, recesses; sparse seams inside them
    float nsHot = smoothstep(0.5, 0.8, nA * 0.8 + nC * 0.2);
    float nsLow = 1.0 - smoothstep(0.0, 0.4, yN);
    float nsRec = nsRecess * (0.5 + 0.5 * nC);
    float nsSeam = (1.0 - smoothstep(0.0, 0.025, abs(nB - 0.5))) * smoothstep(0.55, 0.75, nA * 0.7 + nsLow * 0.4);
    float nsThin = (nsP1 || nsP2) ? 1.0 : (nsCls > 11.5 && nsCls < 12.5 ? 0.0 : 0.6);
    float nsT = 0.45 * nsHot + 0.4 * nsLow * (0.4 + 0.6 * nC) + 0.6 * nsRec + 0.35 * nsSeam;
    float nsFl = nsNoise3(vec3(L.x * 0.6, L.z * 0.6 + uNsChar.y * 0.35, uNsChar.y * 0.55));
    nsT *= nsThin * uNsChar.x * (0.6 + 0.55 * nsFl) * (1.0 - 0.6 * nsMetalM * (1.0 - nsEdge));
    nsT = clamp(nsT, 0.0, 1.0);
    // 4 at the hottest point, dull red at the low end (T^3: the cool majority of the shell stays dark)
    nsGlow = mix(vec3(1.0, 0.06, 0.01), vec3(1.0, 0.28, 0.05), nsT) * (4.0 * nsT * nsT * nsT) * nsChar;
    nsC *= 1.0 - 0.4 * nsT;
  }
  diffuseColor.rgb = mix(diffuseColor.rgb, nsC, nsChar);
  nsCharR = nsR;
  nsCharM = nsM;
}`,ju=`#include <roughnessmap_fragment>
roughnessFactor = nsP1 ? uPaintMR.x : (nsP2 ? uPaintMR.z : vSurf.y / 255.0);
roughnessFactor = mix(roughnessFactor, nsCharR, nsChar);`,Mu=`#include <metalnessmap_fragment>
metalnessFactor = nsP1 ? uPaintMR.y : (nsP2 ? uPaintMR.w : vSurf.z / 255.0);
metalnessFactor = mix(metalnessFactor, nsCharM, nsChar);`,Nu=`#include <emissivemap_fragment>
{
  vec3 nsE = vec3(0.0);
  const vec3 RED = vec3(1.0, 0.025, 0.012);
  const vec3 AMBER = vec3(1.0, 0.42, 0.04);
  if (nsCls > 2.5) {
    if (nsCls < 3.5) nsE = vec3(1.0, 0.95, 0.88) * uLamps2.x;
    else if (nsCls < 4.5) nsE = RED * uLamps.x;
    else if (nsCls < 5.5) nsE = RED * uLamps.y;
    else if (nsCls < 6.5) nsE = AMBER * uLamps.z;
    else if (nsCls < 7.5) nsE = AMBER * uLamps.w;
    else if (nsCls < 8.5) nsE = AMBER * uLamps2.y;
    else if (nsCls < 9.5) nsE = RED * uLamps2.y;
    else if (nsCls < 10.5) nsE = vec3(0.9, 0.92, 1.0) * uLamps2.y * 0.8;
    else if (nsCls < 11.5) {
      // retro-reflective sheeting (plates, reflectors, conspicuity tape): returns the player's headlight
      vec3 hv = vNsTrafficPos - uNsHeadPos;
      float hr2 = dot(hv, hv);
      float hr = sqrt(hr2);
      float cone = smoothstep(uNsHeadCone.y - 0.25, uNsHeadCone.x, dot(hv / max(hr, 1e-3), uNsHeadDir));
      float range = 1.0 - smoothstep(uNsHeadCone.z * 0.8, uNsHeadCone.z * 1.6, hr);
      nsE = diffuseColor.rgb * uNsHeadColor * (cone * range * uLamps2.w / (hr2 * 0.35 + 30.0));
    }
    else if (nsCls < 12.5) nsE = vec3(0.0);
    else if (nsCls < 13.5) nsE = vec3(0.92, 0.95, 1.0) * uLamps2.x * 0.45;
    else nsE = RED * uLamps.x * 0.05;
  }
  totalEmissiveRadiance += nsE * (1.0 - nsChar) + nsGlow;
}`;function Pu(e,t,n,r){e.onBeforeCompile=e=>{Object.assign(e.uniforms,t,r),e.vertexShader=e.vertexShader.replace(`#include <common>`,Ou).replace(`#include <color_vertex>`,`#include <color_vertex>
vColor.rgb = pow(vColor.rgb, vec3(2.2));
vSurf = _surf;`).replace(`#include <project_vertex>`,`#include <project_vertex>
vNsTrafficPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
vNsLocal = (uNsRootInv * vec4(vNsTrafficPos, 1.0)).xyz;`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,ku).replace(`#include <color_fragment>`,Au).replace(`#include <roughnessmap_fragment>`,ju).replace(`#include <metalnessmap_fragment>`,Mu).replace(`#include <emissivemap_fragment>`,Nu)},e.customProgramCacheKey=()=>`nsTraffic5`,n&&n.patchDynamic(e)}var Fu=class{def;object=new h;mesh;material;u;constructor(e,t,n,r,i,a){this.def=e,this.u={uPaint:{value:new w(.8,.8,.8)},uPaint2:{value:new w(.75,.75,.75)},uPaintMR:{value:new c(.18,0,.35,0)},uLamps:{value:new c(pu,0,0,0)},uLamps2:{value:new c(gu,_u,0,1)},uNsRootInv:{value:new O},uNsChar:{value:new c(0,0,1/Math.max(.5,e.height),0)}},this.clock=r?r.uniforms.uTime:null;let o=new fe({vertexColors:!0,roughness:1,metalness:1,envMap:a,envMapIntensity:1});o.name=`traffic.${e.type}`,Pu(o,this.u,r,i),this.material=o;let s=(e,t)=>{let n=new te(e.geometry,o);return n.position.copy(e.position),n.quaternion.copy(e.quaternion),n.scale.copy(e.scale),n.name=t,n.layers.set(nt.NO_PROBE),n.castShadow=!1,n.receiveShadow=!1,n.onBeforeRender=this.beforeRender,n};if(this.mesh=s(t,e.type),this.object.name=`traffic-${e.type}`,n){let t=new m;t.name=`traffic-${e.type}-lod`,t.addLevel(this.mesh,0,.04),t.addLevel(s(n,`${e.type}_lod1`),vu,.04),this.object.add(t)}else this.object.add(this.mesh)}clock;charredAt=0;now(){return this.clock?this.clock.value:performance.now()/1e3%3600}beforeRender=()=>{if(this.u.uLamps2.value.z<=0)return;this.u.uNsRootInv.value.copy(this.object.matrixWorld).invert();let e=this.u.uNsChar.value,t=this.now(),n=(t-this.charredAt+3600)%3600,r=n>=Du?0:1-n/Du;e.x=Math.exp(-n/16)*r*r,e.y=t};setPaint(e){let t=Tu(e),n=this.def.type,r=n===`boxtruck`||n===`semi`||n===`tanker`,i=Eu(n===`sports`?Su:r?Cu:xu,t()),a=r?Eu(wu,t()):i,o=t();this.u.uPaint.value.setRGB(i.c[0],i.c[1],i.c[2]),this.u.uPaint2.value.setRGB(a.c[0],a.c[1],a.c[2]);let s=o>.75?(o-.75)*4:0;this.u.uPaint.value.multiplyScalar(1-.12*s),this.u.uPaintMR.value.set(i.rough+.12*s,i.metal,a.rough+.1*s,a.metal)}setLights(e,t,n,r=!1){let i=e<0?0:e>1?1:e,a=n*1.45%1<.55?hu:0,o=this.u.uLamps.value;o.x=pu+14*i,o.y=mu*i,o.z=r||t===-1?a:0,o.w=r||t===1?a:0}setCharred(e){let t=e<0?0:e>1?1:e,n=this.u.uLamps2.value;if(t>0&&n.z<=0){this.charredAt=this.now();let e=this.u.uNsChar.value;e.x=1,e.w=Math.floor(Math.random()*97)*1.37}n.z=t,this.material.envMapIntensity=1-.45*t}reset(){this.setLights(0,0,0),this.setCharred(0);let e=this.u.uLamps2.value;e.x=gu,e.y=_u,this.object.visible=!0,this.object.position.set(0,0,0),this.object.rotation.set(0,0,0),this.object.scale.set(1,1,1)}setEnvMap(e){this.material.envMap!==e&&(!this.material.envMap!=!e&&(this.material.needsUpdate=!0),this.material.envMap=e)}dispose(){this.material.dispose()}};function Iu(e={}){let t={};for(let e of fu)t[e]={...bu[e]};let n=new Map,r=new Map,i=new Map,a=[],o=e.envMap??null,s=null,c=e.lighting?.uniforms,l={uNsHeadPos:c?c.uHeadPos:{value:new T},uNsHeadDir:c?c.uHeadDir:{value:new T(0,0,-1)},uNsHeadColor:c?c.uHeadColor:{value:new w(0,0,0)},uNsHeadCone:c?c.uHeadCone:{value:new T(.95,.85,120)}},u=e.quality?.level===`low`?0:.045;async function d(){let e=new Ee;e.setMeshoptDecoder(Le);let i=await e.loadAsync(un(`assets/models/traffic/traffic.glb`));for(let e of fu){let a=i.scene.getObjectByName(e);if(!a||!a.isMesh)continue;let o=a.geometry;o.computeBoundingSphere(),o.computeBoundingBox(),n.set(e,a);let s=i.scene.getObjectByName(`${e}_lod1`);s&&s.isMesh&&(s.geometry.computeBoundingSphere(),r.set(e,s));let c=a.userData,l=t[e];for(let e of[`length`,`width`,`height`,`tailY`,`tailX`,`headY`,`headX`]){let t=c[e];typeof t==`number`&&t>0&&(l[e]=t)}}let a={sedan:[`hatch`,`sports`,`suv`],hatch:[`sedan`],suv:[`sedan`],sports:[`sedan`],van:[`suv`,`sedan`],boxtruck:[`van`,`semi`],semi:[`tanker`,`boxtruck`],tanker:[`semi`,`boxtruck`]};for(let e of fu){if(n.has(e))continue;let i=a[e].find(e=>n.has(e))??[...n.keys()][0];if(!i)throw Error(`traffic.glb contains no vehicles`);n.set(e,n.get(i));let o=r.get(i);o&&r.set(e,o),Object.assign(t[e],{...t[i],type:e,mass:bu[e].mass,speedMin:bu[e].speedMin,speedMax:bu[e].speedMax}),console.warn(`[traffic] missing model '${e}', using '${i}'`)}}return{defs:t,load(){return s??=d(),s},acquire(s,c){let d=n.get(s);if(!d)throw Error(`traffic factory: call load() first`);let f=i.get(s);f||i.set(s,f=[]);let p=f.pop();return p||(p=new Fu(t[s],d,r.get(s),e.lighting,l,o),p.u.uLamps2.value.w=u,a.push(p)),p.reset(),p.setPaint(c),p},release(e){let t=e;t.reset(),t.object.removeFromParent();let n=i.get(t.def.type);n||i.set(t.def.type,n=[]),n.includes(t)||n.push(t)},setEnvMap(e){o=e;for(let t of a)t.setEnvMap(e)},dispose(){for(let e of a)e.dispose();a.length=0,i.clear();let e=new Set;for(let t of n.values())e.add(t.geometry);for(let t of r.values())e.add(t.geometry);for(let t of e)t.dispose();n.clear(),r.clear(),s=null}}}function Lu(e,t,n){let r=e/Math.max(.5,t),i=r*r;return Math.max(-4,n*(1-i*i))}function Ru(e,t,n,r){let i=Lu(e,t.v0,t.a),a=e-r,o=(t.s0+Math.max(0,e*t.T+e*a/(2*Math.sqrt(t.a*t.b))))/Math.max(.05,n),s=i-t.a*o*o;return s<-9?-9:s}function zu(e){let t=e<0?0:e>1?1:e;return t*t*t*(t*(t*6-15)+10)}function Bu(e){let t=e<0?0:e>1?1:e;return 30*t*t*(1-t)*(1-t)}function Vu(e){return e===`boxtruck`||e===`semi`||e===`tanker`}function Hu(e,t,n){return e<n?t<.35?`van`:t<.6?`boxtruck`:t<.85?`semi`:`tanker`:t<.34?`sedan`:t<.56?`hatch`:t<.84?`suv`:`sports`}var Uu={spawnMin:470,spawnMax:820,removeBehind:120,minGap:30},Wu=class{ctx;factory;rng;list=[];pool=[];laneSpeed=[34,31,28,25];f={s:0,x:0,z:0,h:0,k:0,tx:0,tz:-1,rx:1,rz:0};spawnCooldown=0;seq=0;densityScale=1.4;constructor(e,t,n){this.ctx=e,this.factory=t,this.rng=n,this.shuffleSpeeds()}shuffleSpeeds(){let e=[34,31,28,25];for(let t=0;t<4;t++)this.laneSpeed[t]=Math.min(36,Math.max(24,e[t]+(this.rng()-.5)*3))}reset(){for(;this.list.length;)this.release(this.list.length-1);this.shuffleSpeeds(),this.spawnCooldown=0}release(e){let t=this.list[e];t.visual&&=(t.visual.object.removeFromParent(),this.factory.release(t.visual),null);let n=this.list.pop();e<this.list.length&&(this.list[e]=n),this.pool.push(t)}step(e,t){let n=this.ctx.road,r=this.ctx.player.s,i=this.f;for(let t=this.list.length-1;t>=0;t--){let a=this.list[t];n.frameAt(a.s,i),a.s-=this.laneSpeed[a.lane]/Math.max(.5,1-i.k*a.d)*e,a.s<r-Uu.removeBehind||a.s>r+1200?this.release(t):this.pose(a)}let a=this.ctx.quality.settings.oncomingMax,o=Math.min(a,Math.round(t*this.densityScale));this.spawnCooldown-=e,this.list.length<o&&this.spawnCooldown<=0&&(this.trySpawn(r),this.spawnCooldown=.12+this.rng()*.25)}trySpawn(e){let t=this.rng,n=Hu(t(),t(),.24),r=this.factory.defs[n],i=n===`boxtruck`||n===`semi`||n===`tanker`?2+ +(t()<.7):Math.floor(t()*4),a=e+Uu.spawnMin+t()*(Uu.spawnMax-Uu.spawnMin);for(let e of this.list)if(e.lane===i&&Math.abs(e.s-a)<e.def.length*.5+r.length*.5+Uu.minGap)return;let o=this.pool.pop()??{position:new T,heading:0,s:0,d:0,def:r,visual:null,lane:0};o.def=r,o.s=a,o.lane=i,o.d=Vt[i],o.visual=this.factory.acquire(n,this.seq++*2654435761>>>8),this.ctx.engine.scene.add(o.visual.object),this.list.push(o),this.pose(o)}pose(e){let t=this.ctx.road.frameAt(e.s,this.f);e.position.set(t.x+t.rx*e.d,0,t.z+t.rz*e.d),e.heading=t.h+Math.PI}sync(e){for(let t of this.list){let n=t.visual.object;n.position.copy(t.position),n.rotation.set(0,-t.heading,0),t.visual.setLights(0,0,e)}}},Gu={spawnMinAhead:320,spawnAheadMin:420,spawnAheadMax:700,despawnBehind:140,despawnAhead:950,spawnBehindMin:150,spawnBehindMax:230,slowPlayerSpeed:18,laneChangeTtc:3.5,abortTtc:1.5,abortProgress:.4,roadblockWindow:45,roadblockControl:72,signalMin:.8,moveMin:2.2,moveMax:3.5,densitySpanM:840},Ku=0,qu=1,Ju=2,Yu=3,Xu=15,Zu=Pt/2;function Qu(e,t){let n=0;for(let r=0;r<4;r++){let i=I[r];e<i+Zu-.25&&t>i-Zu+.25&&(n|=1<<r)}return n}function $u(e,t){return new td(e,t)}var ed=7,td=class{ctx;factory;list=[];pool=[];items=[];nItems=0;sorted=[];nSorted=0;reserves=[];rng=st(499996);f={s:0,x:0,z:0,h:0,k:0,tx:0,tz:-1,rx:1,rz:0};hints=new Map;coverS=new Float64Array(256);coverM=new Int32Array(256);tmpA=new T;tmpB=new T;wreckPos=new T;onc;nextId=1;prefill=!0;cautionS=null;spawnTimer=0;time=0;qBlockGap=1/0;density=8;aggression=.5;stats={spawns:0,despawns:0,laneChanges:0,aborts:0,roadblockFixes:0,clamps:0,crashes:0,evictions:0,rejectGap:0,rejectPlayer:0,rejectRoadblock:0};hooks={};constructor(e,t){this.ctx=e,this.factory=t,this.onc=new Wu(e,t,st(3264))}get vehicles(){return this.list}get oncoming(){return this.onc.list}setDensity(e){this.density=M(e,0,30)}setAggression(e){this.aggression=it(e);for(let e of this.list)this.params(e)}setCruise(e,t){e.baseV0=t}setCaution(e){this.cautionS=e}reset(){for(this.cautionS=null;this.list.length;)this.release(this.list.length-1,!0);this.reserves.length=0,this.hints.clear(),this.onc.reset(),this.prefill=!0,this.spawnTimer=0,this.nItems=0,this.nSorted=0}reserve(e,t){let n={s0:Math.min(e,t),s1:Math.max(e,t)};return this.reserves.push(n),()=>{let e=this.reserves.indexOf(n);e>=0&&this.reserves.splice(e,1)}}spawn(e,t,n,r,i=`drive`){let a=this.factory.defs[e];n=M(Math.round(n),0,3);let o=I[n],s=a.width/2,c=a.length/2;for(let e of this.list)if(Math.abs(e.d-o)<e.halfWidth+s+.2&&Math.abs(e.s-t)<e.halfLength+c+2)return null;let l=this.ctx.player;if(Math.abs(l.d-o)<l.dims.width/2+s+.2&&Math.abs(l.s-t)<l.dims.length/2+c+2)return null;for(let e of this.list){if(e.mode!==`drive`||e.s>=t||Math.abs(e.d-o)>=e.halfWidth+s+.2)continue;let n=e.speed-r,i=t-c-e.s-e.halfLength;if(n>0&&i<n*n/12+3)return null}this.list.length>=this.ctx.quality.settings.trafficMax&&this.evict(-1/0);let u=this.create(e,t,n,r,!1);return u.mode=i,u}remove(e){let t=this.list.indexOf(e);t>=0&&this.release(t,!0)}wreck(e,t,n){let r=e;if(r.mode===`wreck`)return;r.mode=`wreck`,r.braking=0,r.indicator=0,r.lc=0,r.hazard=!0;let i=this.ctx.crash,a=r.def;if(i&&i.ready)r.halfExt.set(a.width/2,a.height/2,a.length/2),this.wreckPos.set(r.position.x,a.height/2,r.position.z),r.quat.set(0,Math.sin(-r.heading*.5),0,Math.cos(-r.heading*.5)),r.body=i.addBox(r.visual.object,r.halfExt,a.mass,this.wreckPos,r.quat,t,n,r,a.height/2);else{let e=this.ctx.road.frameAt(r.s,this.f);r.wvs=t.x*e.tx+t.z*e.tz,r.wvd=t.x*e.rx+t.z*e.rz,r.spin=-n.y,r.speed=Math.hypot(r.wvs,r.wvd)}}debugInfo(){let e=0,t=0,n=0,r=0,i=0;for(let a of this.list)a.mode===`drive`?(e++,r+=a.speed,a.lc===2&&i++):a.mode===`scripted`?t++:n++;let a=this.stats;return`traffic ${e}d/${t}s/${n}w onc ${this.onc.list.length} avg ${(e?r/e*3.6:0).toFixed(0)}km/h lc ${i} (tot ${a.laneChanges} ab ${a.aborts}) rb ${a.roadblockFixes} clamp ${a.clamps} crash ${a.crashes} dens ${this.density.toFixed(1)} agg ${this.aggression.toFixed(2)}`}step(e){if(e>0){this.time+=e,this.buildItems(),this.roadblockControl(e);for(let t=0;t<this.list.length;t++){let n=this.list[t];n.mode===`drive`&&this.think(n,e)}for(let t=0;t<this.list.length;t++)this.integrate(this.list[t],e);this.resolve(),this.despawn(),this.spawnAmbient(e),this.onc.step(e,this.density)}}syncVisuals(e,t){for(let e of this.list){let n=e.visual.object;e.body||(n.position.copy(e.position),n.rotation.set(0,-e.heading,0)),e.visual.setLights(e.braking,e.indicator,t,e.hazard)}this.onc.sync(t)}create(e,t,n,r,i){let a=this.factory.defs[e],o=this.nextId++,s=this.factory.acquire(e,Math.imul(o,2654435761)>>>9^o);this.ctx.engine.scene.add(s.object);let c=this.pool.pop();c||={__traffic:!0,id:0,type:e,def:a,visual:s,s:0,d:0,speed:0,lane:0,targetLane:0,relYaw:0,position:new T,heading:0,halfLength:0,halfWidth:0,mode:`drive`,braking:0,indicator:0,nearMissDone:!1,userData:{},ambient:i,r1:0,r2:0,idm:{v0:30,T:1.2,a:1.5,b:2.5,s0:4},baseV0:30,keepRight:0,accel:0,lc:0,lcTimer:0,lcSignal:0,lcDur:3,lcFrom:0,lcTo:0,lcOrigin:0,lcUrgent:!1,aborting:!1,decide:0,cap:1/0,capHold:0,capHard:!1,latVel:0,hazard:!1,body:null,wvs:0,wvd:0,spin:0,halfExt:new T,quat:new ke,item:null,k:0},c.id=o,c.type=e,c.def=a,c.visual=s,c.s=t,c.lane=n,c.targetLane=n,c.d=I[n],c.speed=Math.max(0,r),c.relYaw=0,c.halfLength=a.length/2,c.halfWidth=a.width/2,c.mode=`drive`,c.braking=0,c.indicator=0,c.nearMissDone=!1;for(let e in c.userData)delete c.userData[e];return c.ambient=i,c.r1=this.rng(),c.r2=this.rng(),c.accel=0,c.lc=0,c.lcTimer=0,c.aborting=!1,c.decide=1+this.rng()*3,c.cap=1/0,c.capHold=0,c.capHard=!1,c.latVel=0,c.hazard=!1,c.body=null,c.wvs=c.wvd=c.spin=0,c.item=null,this.params(c),this.pose(c),this.list.push(c),c}params(e){let t=this.aggression,n=e.def;e.baseV0=N(n.speedMin,n.speedMax,e.r1)*(1+(e.r2-.5)*.24*t);let r=e.idm;Vu(e.type)?(r.a=.8,r.b=2.2,r.T=N(1.7,1.35,t),r.s0=5,e.keepRight=.6):e.type===`van`?(r.a=1.3,r.b=2.5,r.T=N(1.5,1.1,t),r.s0=4,e.keepRight=.4):e.type===`sports`?(r.a=2.6,r.b=3,r.T=N(1.2,.85,t),r.s0=3,e.keepRight=0):(r.a=1.8,r.b=2.8,r.T=N(1.35,.95,t),r.s0=3.5,e.keepRight=e.baseV0>31?.05:N(.3,.12,t)),r.v0=e.baseV0}release(e,t){let n=this.list[e];if(n.body){let e=this.ctx.crash;t&&e&&e.bodies.indexOf(n.body)>=0&&e.remove(n.body),this.hints.delete(n.body),n.body=null}n.visual.object.removeFromParent(),this.factory.release(n.visual);let r=this.list.pop();e<this.list.length&&(this.list[e]=r),n.item=null,n.id=-1,this.pool.push(n),this.stats.despawns++}evict(e){let t=this.ctx.player.s,n=-1,r=1/0;for(let e=0;e<this.list.length;e++){let i=this.list[e];if(!i.ambient||i.mode===`scripted`)continue;let a=i.s-t;a<r&&(r=a,n=e)}if(n<0||e!==-1/0&&r>e){if(e!==-1/0)return!1;let r=-1,i=-1/0;for(let e=0;e<this.list.length;e++){let n=this.list[e];n.ambient&&n.mode!==`scripted`&&n.s-t>i&&(i=n.s-t,r=e)}if(r<0)return!1;n=r}return this.release(n,!0),this.stats.evictions++,!0}item(){let e=this.items[this.nItems];return e||(e={s:0,lo:0,hi:0,plo:0,phi:0,hl:0,speed:0,kind:0,veh:null,body:null,mask:0},this.items.push(e)),this.nItems++,e}buildItems(){this.nItems=0;let e=this.ctx.road,t=this.f,n=this.ctx.player;for(let n of this.list){if(!n.body)continue;let r=n.body;n.position.copy(r.position),n.heading=nd(r.quaternion),e.project(r.position.x,r.position.z,n.s,this.tmpProj),n.s=this.tmpProj.s,n.d=this.tmpProj.d,n.relYaw=n.heading-e.headingAt(n.s),e.frameAt(n.s,t),n.speed=r.linvel.x*t.tx+r.linvel.z*t.tz}for(let e of this.list){if(e.body){e.item=null;continue}let t=this.item();t.veh=e,t.body=null,t.s=e.s,t.speed=e.mode===`wreck`?e.wvs:e.speed,t.kind=e.mode===`drive`?Ku:e.mode===`scripted`?qu:Ju,e.mode===`drive`&&e.relYaw*e.relYaw<.01?(t.hl=e.halfLength,t.plo=e.d-e.halfWidth,t.phi=e.d+e.halfWidth):(rd(e.relYaw,e.halfWidth,e.halfLength,this.ext),t.hl=this.ext.lon,t.plo=e.d-this.ext.lat,t.phi=e.d+this.ext.lat),e.mode===`drive`&&e.lc===2?(t.lo=Math.min(t.plo,e.lcTo-e.halfWidth),t.hi=Math.max(t.phi,e.lcTo+e.halfWidth)):(t.lo=t.plo,t.hi=t.phi),t.mask=Qu(t.lo,t.hi),e.item=t}let r=this.ctx.crash;if(r){let i=n.s;for(let a of r.bodies){let r=a.owner,o,s;if(r&&r.__traffic&&r.body===a)o=r.s,s=r.d;else{let t=a.position.x-n.position.x,r=a.position.z-n.position.z;if(t*t+r*r>121e4)continue;let c=this.hints.get(a)??i;e.project(a.position.x,a.position.z,c,this.tmpProj),o=this.tmpProj.s,s=this.tmpProj.d,(this.hints.has(a)||this.hints.size<512)&&this.hints.set(a,o)}if(o<i-400||o>i+1100||s<-11.7||s>12.4||a.position.y-Math.max(a.halfExtents.x,a.halfExtents.y)>3)continue;e.frameAt(o,t),rd(nd(a.quaternion)-t.h,Math.max(a.halfExtents.x,a.halfExtents.y),a.halfExtents.z,this.ext);let c=this.item();c.veh=r&&r.__traffic?r:null,c.body=a,c.s=o,c.hl=this.ext.lon,c.plo=c.lo=s-this.ext.lat,c.phi=c.hi=s+this.ext.lat,c.speed=a.linvel.x*t.tx+a.linvel.z*t.tz,c.kind=Ju,c.mask=Qu(c.lo,c.hi)}}if(n.alive&&!n.wrecked){let e=this.item();e.veh=null,e.body=null,e.s=n.s,rd(n.relHeading,n.dims.width/2,n.dims.length/2,this.ext),e.hl=this.ext.lon,e.plo=e.lo=n.d-this.ext.lat,e.phi=e.hi=n.d+this.ext.lat,e.speed=n.speed,e.kind=Yu,e.mask=0}let i=this.sorted,a=this.nItems;for(let e=0;e<a;e++){let t=this.items[e],n=e-1;for(;n>=0&&i[n].s>t.s;)i[n+1]=i[n],n--;i[n+1]=t}this.nSorted=a}tmpProj={s:0,d:0};ext={lon:0,lat:0};roadblockControl(e){for(let t of this.list)t.capHold>0?t.capHold-=e:(t.cap=1/0,t.capHard=!1);let t=this.sorted,n=this.nSorted,r=Gu.roadblockControl;for(let e=0;e<n;e++){let i=t[e];if(i.kind===Yu||i.mask===0)continue;let a=i.mask,o=-1,s=e+1;for(;s<n;s++){let e=t[s];if(e.kind!==Yu&&e.mask!==0){if(e.s-i.s>r)break;if(a|=e.mask,a===Xu){o=e.s-i.s;break}}}if(a!==Xu&&i.mask!==Xu)continue;o<0&&(o=0);let c=null;for(let r=e;r<=Math.min(s,n-1);r++){let e=t[r];if(e.kind===Ku&&e.veh){c=e.veh;break}}if(!c)continue;let l=1/0;for(let r=e;r<=Math.min(s,n-1);r++){let e=t[r];e.kind!==Yu&&e.mask!==0&&e.veh!==c&&e.speed<l&&(l=e.speed)}if(l===1/0)continue;let u=o<Gu.roadblockWindow+8;c.speed<l-.8&&!u||(c.cap=Math.min(c.cap,Math.max(2,l-(u?3.5:1.5))),c.capHold=.6,c.capHard=c.capHard||u,this.stats.roadblockFixes++)}}coverWith(e,t,n,r=110){let i=this.coverS,a=this.coverM,o=0,s=-1,c=this.sorted;for(let l=0;l<this.nSorted&&o<250;l++){let u=c[l];if(u!==n&&u.kind!==Yu&&u.mask!==0&&!(u.s<e-r)){if(u.s>e+r)break;s<0&&u.s>=e&&(s=o,i[o]=e,a[o]=t,o++),i[o]=u.s,a[o]=u.mask,o++}}s<0&&(s=o,i[o]=e,a[o]=t,o++);let l=1/0;for(let e=0;e<=s;e++){let t=0;for(let n=e;n<o;n++){if(t|=a[n],t===Xu&&n>=s){let t=i[n]-i[e];t<l&&(l=t);break}if(i[n]-i[e]>l)break}}return l}accelIn(e,t,n){let r=Lu(e.speed,e.idm.v0,e.idm.a);this.qBlockGap=1/0;let i=this.items;for(let a=0;a<this.nItems;a++){let o=i[a];if(o.veh===e||!(o.lo<n&&o.hi>t))continue;let s=o.s-e.s;if(s<0||s===0&&o.veh!==null&&o.veh.id<e.id)continue;let c=s-o.hl-e.halfLength;if(c>230||o.kind===Yu&&c<=0)continue;let l=Ru(e.speed,e.idm,c,Math.max(0,o.speed));l<r&&(r=l),(o.kind===Ju||o.speed<4||o.kind===qu&&o.speed<e.speed-6)&&c<this.qBlockGap&&(this.qBlockGap=c)}return r}think(e,t){let n=this.aggression;e.idm.v0=Math.min(e.baseV0,e.cap);let r=e.halfWidth,i=this.accelIn(e,e.d-r,e.d+r),a=this.qBlockGap,o=i;e.lc===2&&e.item&&(o=Math.min(o,this.accelIn(e,e.item.lo,e.item.hi)));let s=a<Math.max(35,e.speed*4.5);if(e.lc===0){if(e.decide-=t,s&&e.decide>.25&&(e.decide=.25),e.decide<=0){e.decide=s?.25:N(4.5,1.5,n)*(.6+this.rng()*.8);let t=Vu(e.type),o=t?s?1:2:e.type===`van`?+!s:0,c=N(.4,.08,n),l=-1,u=s?-1/0:c;for(let n=-1;n<=1;n+=2){let c=e.lane+n;if(c<o||c>=4)continue;let d=I[c],f=this.accelIn(e,d-r-.3,d+r+.3),p=this.qBlockGap;if(s&&p<a+15)continue;let m=f-i+(n>0?e.keepRight:-e.keepRight*.3);!s&&t&&n<0&&(m-=.4),s&&(m+=5+ +(p===1/0)),m>u&&this.laneChangeSafe(e,c,s)&&(u=m,l=c)}if(l<0&&!s&&this.rng()<.05+n*.5){let t=e.lane+(this.rng()<.5?-1:1);if(t>=o&&t<4){let n=I[t];this.accelIn(e,n-r-.3,n+r+.3)>i-.3&&this.laneChangeSafe(e,t,!1)&&(l=t)}}l>=0&&(e.lc=1,e.lcTimer=0,e.lcSignal=Gu.signalMin+(s?.05:this.rng()*.6),e.lcUrgent=s,e.lcOrigin=e.lane,e.targetLane=l,e.indicator=l>e.lane?1:-1)}}else if(e.lc===1&&(e.lcTimer+=t,e.lcTimer>=e.lcSignal)){if(this.laneChangeSafe(e,e.targetLane,e.lcUrgent||s)){e.lc=2,e.lcTimer=0,e.lcFrom=e.d,e.lcTo=I[e.targetLane],e.aborting=!1;let t=e.lcUrgent?2.2+this.rng()*.4:N(Gu.moveMax,Gu.moveMin,it(n*.7+this.rng()*.3));e.lcDur=Math.min(Gu.moveMax,t+(Vu(e.type)?.35:0)),this.stats.laneChanges++,this.hooks.laneChangeStart?.(e,e.lane,e.targetLane)}else e.lcTimer>e.lcSignal+3&&(e.lc=0,e.targetLane=e.lane,e.indicator=0,e.decide=.5+this.rng())}if(e.lc===2){e.lcTimer+=t;let n=e.lcTimer/e.lcDur;!e.aborting&&n<Gu.abortProgress&&this.dangerInTarget(e)&&(this.hooks.laneChangeAbort?.(e,n),this.stats.aborts++,e.aborting=!0,e.lcFrom=e.d,e.lcTo=I[e.lcOrigin],e.lcDur=M(n*e.lcDur*1.4,1,2.4),e.lcTimer=0,e.targetLane=e.lcOrigin,e.lane=e.lcOrigin,e.indicator=0,n=0),e.d=e.lcFrom+(e.lcTo-e.lcFrom)*zu(n),e.latVel=(e.lcTo-e.lcFrom)*Bu(n)/e.lcDur,!e.aborting&&n>=.5&&(e.lane=e.targetLane),n>=1&&(e.d=e.lcTo,e.lc=0,e.lane=e.targetLane,e.indicator=0,e.latVel=0,e.aborting=!1,e.decide=(e.lcUrgent?1:3)+this.rng()*3)}else{e.latVel=0;let n=I[e.lane];e.d!==n&&(e.d=F(e.d,n,2,t))}if(e.speed>e.cap+.3&&(o=Math.min(o,-M((e.speed-e.cap)*.8,.6,e.capHard?5:2.5))),this.cautionS!==null){let t=this.cautionS-e.s;if(t>-30&&t<260){let n=t<70?ed:ed+(e.baseV0-ed)*(t-70)/190;e.speed>n+.3?o=Math.min(o,-M((e.speed-n)*.7,.6,4)):o>0&&e.speed>n-.5&&(o=0)}}e.accel=o,o<-1.2||e.speed<.5?e.braking=1:o>-.5&&(e.braking=0),e.hazard=a<40&&e.speed<4}laneChangeSafe(e,t,n){let r=I[t],i=e.halfWidth,a=e.halfLength,o=r-i-.35,s=r+i+.35,c=Math.min(e.d,r)-i-.3,l=Math.max(e.d,r)+i+.3,u=n?4.5:N(2.2,3.2,this.aggression),d=this.items;for(let t=0;t<this.nItems;t++){let n=d[t];if(n.veh===e)continue;let i=n.plo,f=n.phi,p=n.veh;if(p&&p.mode===`drive`&&p.lc>0){let e=I[p.targetLane];i=Math.min(i,e-p.halfWidth),f=Math.max(f,e+p.halfWidth)}let m=n.s-e.s;if(n.kind===Yu){let t=this.playerLatRate();if(t<0?i+=t:f+=t,i<l&&f>c&&Math.abs(m)<n.hl+a+4)return this.rej(1);if(i<r+Zu&&f>r-Zu){if(m<0){let t=-m-n.hl-a,r=n.speed-e.speed;if(t<10||r>0&&t/r<Gu.laneChangeTtc)return this.rej(1)}else{let t=m-n.hl-a;if(t<6||Ru(e.speed,e.idm,t,n.speed)<-u)return this.rej(1)}}}else if(i<s&&f>o){if(Math.abs(m)<n.hl+a+1.5)return this.rej(0);if(m>0){let t=m-n.hl-a;if(t<3+e.speed*.3||Ru(e.speed,e.idm,t,Math.max(0,n.speed))<-u)return this.rej(0)}else{let t=-m-n.hl-a;if(t<3+n.speed*.3)return this.rej(0);if(p&&n.kind===Ku){if(Ru(n.speed,p.idm,t,e.speed)<-u)return this.rej(0)}else if(n.speed>e.speed+2&&t/(n.speed-e.speed)<4)return this.rej(0)}}}let f=Qu(Math.min(e.d,r)-i,Math.max(e.d,r)+i);return this.coverWith(e.s,f,e.item)<(n?Gu.roadblockWindow+3:Gu.roadblockWindow+18)?this.rej(2):!0}rej(e){return e===0?this.stats.rejectGap++:e===1?this.stats.rejectPlayer++:this.stats.rejectRoadblock++,!1}playerLatRate(){let e=this.ctx.player,t=this.ctx.road.frameAt(e.s,this.f);return e.velocity.x*t.rx+e.velocity.z*t.rz}dangerInTarget(e){let t=I[e.targetLane],n=e.halfWidth,r=e.halfLength,i=t-n-.2,a=t+n+.2,o=this.items;for(let n=0;n<this.nItems;n++){let s=o[n];if(s.veh===e||(s.kind===Yu?!(s.plo<t+Zu&&s.phi>t-Zu):!(s.plo<a&&s.phi>i)))continue;let c=s.s-e.s;if(c<0){let t=-c-s.hl-r;if(s.kind===Yu){let n=s.speed-e.speed;if(t<3||n>0&&t/n<Gu.abortTtc)return!0}else if(s.kind===Ku&&s.veh){if(t<1.5||Ru(s.speed,s.veh.idm,t,e.speed)<-6.5)return!0}else if(t<1.5)return!0}else if(c-s.hl-r<1.5)return!0}return!1}integrate(e,t){if(e.mode===`drive`){e.speed=Math.max(0,e.speed+e.accel*t);let n=Math.atan2(e.latVel,Math.max(4,e.speed));e.relYaw=F(e.relYaw,n,12,t),e.s+=e.speed*Math.cos(e.relYaw)/Math.max(.5,1-e.k*e.d)*t}else if(e.mode===`wreck`&&!e.body){let n=Math.hypot(e.wvs,e.wvd);if(n>.001){let r=Math.max(0,n-6.5*t)/n;e.wvs*=r,e.wvd*=r}e.s+=e.wvs*t,e.d+=e.wvd*t;let r=Rt+e.halfWidth,i=zt-e.halfWidth;e.d<r?(e.d=r,e.wvd=Math.abs(e.wvd)*.3):e.d>i&&(e.d=i,e.wvd=-Math.abs(e.wvd)*.3),e.relYaw+=e.spin*t,e.spin=F(e.spin,0,1.6,t),e.speed=Math.hypot(e.wvs,e.wvd)}e.body||this.pose(e)}pose(e){let t=this.ctx.road.frameAt(e.s,this.f);e.position.set(t.x+t.rx*e.d,0,t.z+t.rz*e.d),e.heading=t.h+e.relYaw,e.k=t.k}resolve(){let e=this.items;for(let t=0;t<this.list.length;t++){let n=this.list[t];if(n.mode!==`drive`)continue;let r=n.d-n.halfWidth,i=n.d+n.halfWidth;for(let t=0;t<this.nItems;t++){let a=e[t];if(a.veh===n||a.kind===Yu)continue;let o=a.veh,s=o&&!a.body?o.s:a.s,c=a.plo,l=a.phi;if(o&&o.mode===`drive`&&(c=o.d-o.halfWidth,l=o.d+o.halfWidth),!(c<i-.05&&l>r+.05))continue;let u=s-n.s;if(!(Math.abs(u)>=a.hl+n.halfLength)&&!(u<0||u===0&&o!==null&&o.id<n.id)){if(a.kind===Ku&&o)n.s=s-a.hl-n.halfLength-.05,n.speed>o.speed&&(n.speed=o.speed),this.stats.clamps++,this.pose(n);else{let e=n.speed-Math.max(0,a.speed);if(e>4){this.crashInto(n,a,e);break}n.s=s-a.hl-n.halfLength-.05,n.speed=Math.max(0,Math.min(n.speed,a.speed)),this.pose(n)}}}}}crashInto(e,t,n){let r=this.ctx.road.frameAt(e.s,this.f),i=this.rng,a=e.speed*.55+Math.max(0,t.speed)*.45,o=(i()-.5)*4,s=this.tmpA.set(r.tx*a+r.rx*o,.5+i()*1.5,r.tz*a+r.rz*o),c=this.tmpB.set((i()-.5)*1.2,(i()<.5?-1:1)*(1+i()*2.5),(i()-.5)*1.2),l=this.ctx.crash;if(t.body&&l&&l.ready){let i=new T(r.tx,0,r.tz).multiplyScalar(e.def.mass*n*.35);l.applyImpulse(t.body,i,e.position)}this.stats.crashes++;let u=e.position.clone();u.y=e.def.height*.5,this.wreck(e,s,c),this.ctx.events.emit(`collision`,{kind:`traffic`,position:u,normal:new T(-r.tx,0,-r.tz),relSpeed:n,intensity:it(n/30),fatal:!1})}despawn(){let e=this.ctx.player.s,t=this.ctx.crash;for(let n=this.list.length-1;n>=0;n--){let r=this.list[n],i=r.s-e;r.mode===`scripted`?i<-600&&this.release(n,!0):r.body&&t&&t.bodies.indexOf(r.body)<0?(r.body=null,this.release(n,!1)):(i<-Gu.despawnBehind||i>Gu.despawnAhead)&&this.release(n,!0)}}heavyShare(){return .22+.1*it(this.ctx.player.s/15e3)}ambientTarget(){return Math.round(this.density*4*(Gu.densitySpanM/1e3))}spawnAmbient(e){let t=this.ctx.player,n=this.ctx.quality.settings.trafficMax,r=this.ambientTarget(),i=0;for(let e of this.list)e.ambient&&e.mode===`drive`&&i++;if(this.prefill){this.prefill=!1,this.buildItems();let e=Math.min(r,n),a=Gu.spawnAheadMax-Gu.spawnMinAhead;for(let n=0;n<e*6&&i<e;n++){let e=t.s+Gu.spawnMinAhead+5+this.rng()*(a-5);this.trySpawn(e)&&(i++,this.buildItems())}return}if(i>=r||(this.spawnTimer-=e,this.spawnTimer>0))return;if(this.spawnTimer=.05,this.list.length>=n){if(!this.evict(-40))return;this.buildItems()}let a=t.speed<Gu.slowPlayerSpeed&&this.rng()<.5;for(let e=0;e<3;e++){let e=a?t.s-N(Gu.spawnBehindMin,Gu.spawnBehindMax,this.rng()):t.s+N(Gu.spawnAheadMax-140,Gu.spawnAheadMax,this.rng());if(this.trySpawn(e))return}}trySpawn(e){let t=this.rng,n=e-this.ctx.player.s;if(n>-Gu.spawnBehindMin+1&&n<Gu.spawnMinAhead)return!1;let r=Hu(t(),t(),this.heavyShare()),i=this.factory.defs[r],a=i.length/2;for(let t of this.reserves)if(e+a>t.s0&&e-a<t.s1)return!1;let o;if(Vu(r))o=t()<.7?3:2;else if(r===`van`)o=1+Math.floor(t()*3);else if(r===`sports`)o=t()<.7?0:1;else{let e=(N(i.speedMin,i.speedMax,t())-26)/8;o=M(Math.round(3-e*3+(t()-.5)*1.8),0,3)}let s=I[o],c=i.width/2,l=s-c-.4,u=s+c+.4,d=N(i.speedMin,i.speedMax,.5),f=this.items;for(let t=0;t<this.nItems;t++){let n=f[t];if(!(n.lo<u&&n.hi>l))continue;let r=n.s-e;if(r>=0){let e=r-n.hl-a;if(e<8)return!1;d=Math.min(d,Math.max(0,n.speed)+Math.max(0,e-25)*.12)}}for(let t=0;t<this.nItems;t++){let n=f[t];if(!(n.lo<u&&n.hi>l))continue;let r=n.s-e,i=Math.max(0,n.speed);if(r>=0){if(r-n.hl-a<4+d*1.3+Math.max(0,d-i)*2.5)return!1}else if(-r-n.hl-a<5+i*1.5+Math.max(0,i-d)*3)return!1}if(d<8||this.coverWith(e,1<<o,null)<Gu.roadblockControl+18)return!1;let p=this.create(r,e,o,d,!0);return this.stats.spawns++,this.hooks.spawned?.(p),!0}};function nd(e){let t=-2*(e.x*e.z+e.w*e.y),n=-(1-2*(e.x*e.x+e.y*e.y));return Math.atan2(t,-n)}function rd(e,t,n,r){let i=Math.abs(Math.cos(e)),a=Math.abs(Math.sin(e));r.lon=i*n+a*t,r.lat=a*n+i*t}var id=new T,ad=new T,od=new T,sd=new T,cd=new O,ld=new k,ud=new ke,dd=new T,fd=new T,pd=new T(0,1,0),md=new T,hd=class{pos=[];nor=[];uv=[];col=[];idx=[];r=1;g=1;b=1;get count(){return this.pos.length/3}color(e){return this.r=e[0],this.g=e[1],this.b=e[2],this}v(e,t,n,r,i,a,o,s){return this.pos.push(e,t,n),this.nor.push(r,i,a),this.uv.push(o,s),this.col.push(this.r,this.g,this.b),this.pos.length/3-1}tri(e,t,n){let r=this.pos;id.set(r[t*3]-r[e*3],r[t*3+1]-r[e*3+1],r[t*3+2]-r[e*3+2]),ad.set(r[n*3]-r[e*3],r[n*3+1]-r[e*3+1],r[n*3+2]-r[e*3+2]),od.crossVectors(id,ad);let i=this.nor;od.x*(i[e*3]+i[t*3]+i[n*3])+od.y*(i[e*3+1]+i[t*3+1]+i[n*3+1])+od.z*(i[e*3+2]+i[t*3+2]+i[n*3+2])>=0?this.idx.push(e,t,n):this.idx.push(e,n,t)}quad(e,t,n,r){this.tri(e,t,n),this.tri(e,n,r)}face(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h=[0,0,1,1]){let g=this.v(e,t,n,f,p,m,h[0],h[1]),_=this.v(r,i,a,f,p,m,h[2],h[1]),v=this.v(o,s,c,f,p,m,h[2],h[3]),y=this.v(l,u,d,f,p,m,h[0],h[3]);this.quad(g,_,v,y)}prim(e,t,n=0){let r=e.getAttribute(`position`),i=e.getAttribute(`normal`),a=e.getAttribute(`uv`);ld.getNormalMatrix(t);let o=this.count;for(let e=0;e<r.count;e++){fd.set(r.getX(e),r.getY(e),r.getZ(e)).applyMatrix4(t),sd.set(i.getX(e),i.getY(e),i.getZ(e)).applyMatrix3(ld).normalize();let o=a?a.getX(e):0,s=a?a.getY(e):0;if(n>0){let e=Math.abs(sd.x),t=Math.abs(sd.y),r=Math.abs(sd.z);t>=e&&t>=r?(o=fd.x/n,s=fd.z/n):e>=r?(o=fd.z/n,s=fd.y/n):(o=fd.x/n,s=fd.y/n)}this.v(fd.x,fd.y,fd.z,sd.x,sd.y,sd.z,o,s)}let s=e.getIndex(),c=t.determinant();if(s)for(let e=0;e<s.count;e+=3){let t=o+s.getX(e),n=o+s.getX(e+1),r=o+s.getX(e+2);c>=0?this.idx.push(t,n,r):this.idx.push(t,r,n)}else for(let e=0;e<r.count;e+=3)c>=0?this.idx.push(o+e,o+e+1,o+e+2):this.idx.push(o+e,o+e+2,o+e+1)}append(e,t,n,r){let i=e.getAttribute(`position`),a=e.getAttribute(`normal`),o=e.getAttribute(`uv`),s=e.getAttribute(`color`),c=this.count;for(let e=0;e<i.count;e++)s&&(this.r=s.getX(e),this.g=s.getY(e),this.b=s.getZ(e)),this.v(i.getX(e)+t,i.getY(e)+n,i.getZ(e)+r,a.getX(e),a.getY(e),a.getZ(e),o?o.getX(e):0,o?o.getY(e):0);let l=e.getIndex();if(l)for(let e=0;e<l.count;e++)this.idx.push(c+l.getX(e));else for(let e=0;e<i.count;e++)this.idx.push(c+e)}primAt(e,t,n,r,i,a,o,s=0,c=0){ud.setFromAxisAngle(pd,s),cd.compose(fd.set(t,n,r),ud,dd.set(i,a,o)),this.prim(e,cd,c)}member(e,t,n,r,i,a,o,s,c=s,l=0){md.set(i-t,a-n,o-r);let u=md.length();u<1e-5||(md.multiplyScalar(1/u),ud.setFromUnitVectors(pd,md),cd.compose(fd.set((t+i)*.5,(n+a)*.5,(r+o)*.5),ud,dd.set(s,u,c)),this.prim(e,cd,l))}tube(e,t,n,r=1){let i=e.length,a=new T,o=new T,s=new T,c=new T,l=0,u=-1;a.set(e[1][0]-e[0][0],e[1][1]-e[0][1],e[1][2]-e[0][2]).normalize(),o.set(0,0,1),Math.abs(a.dot(o))>.9&&o.set(1,0,0),s.crossVectors(a,o).normalize();for(let o=0;o<i;o++){let d=e[o];if(o>0){let t=e[o-1];l+=Math.hypot(d[0]-t[0],d[1]-t[1],d[2]-t[2])}let f=e[Math.max(0,o-1)],p=e[Math.min(i-1,o+1)];a.set(p[0]-f[0],p[1]-f[1],p[2]-f[2]).normalize(),s.addScaledVector(a,-s.dot(a)).normalize(),c.crossVectors(a,s).normalize();let m=this.count;for(let e=0;e<=n;e++){let i=e/n*Math.PI*2,a=Math.cos(i),u=Math.sin(i),f=s.x*a+c.x*u,p=s.y*a+c.y*u,m=s.z*a+c.z*u,h=t[o];this.v(d[0]+f*h,d[1]+p*h,d[2]+m*h,f,p,m,e/n,l/r)}if(u>=0)for(let e=0;e<n;e++)this.quad(u+e,u+e+1,m+e+1,m+e);u=m}}extrude(e,t,n,r,i={}){let a=i.flat??!1,o=i.normalSign??1,s=i.uvScale??1,c=i.vBase??0,l=Math.max(1,Math.ceil(Math.abs(t-n)/r)),u=e.length,d=[0];for(let t=1;t<u;t++)d.push(d[t-1]+Math.hypot(e[t][0]-e[t-1][0],e[t][1]-e[t-1][1]));let f=[];for(let t=0;t<u-1;t++){let n=e[t+1][0]-e[t][0],r=e[t+1][1]-e[t][1],i=Math.hypot(n,r)||1;f.push([-r/i*o,n/i*o])}let p=[];for(let e=0;e<u;e++){let t=f[Math.max(0,e-1)],n=f[Math.min(u-2,e)],r=t[0]+n[0],i=t[1]+n[1],a=Math.hypot(r,i)||1;p.push([r/a,i/a])}let m=[0,1,0];a&&(u-1)*2;let h=-1;for(let r=0;r<=l;r++){let o=t+(n-t)*r/l;m[0]=0,m[1]=1,m[2]=0,i.xform?.(o,m);let g=this.count,_=(c-o)/s;if(a)for(let t=0;t<u-1;t++){let n=f[t];for(let r=0;r<2;r++){let i=e[t+r];this.v(i[0]+m[0],i[1]*m[1]+m[2],o,n[0],n[1],0,d[t+r]/s,_)}}else for(let t=0;t<u;t++){let n=e[t];this.v(n[0]+m[0],n[1]*m[1]+m[2],o,p[t][0],p[t][1],0,d[t]/s,_)}if(h>=0){if(a)for(let e=0;e<u-1;e++)this.quad(h+e*2,h+e*2+1,g+e*2+1,g+e*2);else for(let e=0;e<u-1;e++)this.quad(h+e,h+e+1,g+e+1,g+e)}h=g}}build(e){if(this.idx.length===0)return null;let t=new S;if(t.setAttribute(`position`,new j(new Float32Array(this.pos),3)),t.setAttribute(`normal`,new j(new Float32Array(this.nor),3)),t.setAttribute(`uv`,new j(new Float32Array(this.uv),2)),t.setAttribute(`color`,new j(new Float32Array(this.col),3)),e)for(let n in e)t.setAttribute(n,new j(e[n].data,e[n].size));let n=this.count;return t.setIndex(new j(n>65535?new Uint32Array(this.idx):new Uint16Array(this.idx),1)),t}},gd=2048,_d=6,vd=`Arial, Helvetica, "Segoe UI", sans-serif`,yd=null,bd=`#0b5a37`,xd=`#0d3f8c`,q=`#f2f2ec`;function Sd(e,t,n,r,i,a){e.beginPath(),e.moveTo(t+a,n),e.arcTo(t+r,n,t+r,n+i,a),e.arcTo(t+r,n+i,t,n+i,a),e.arcTo(t,n+i,t,n,a),e.arcTo(t,n,t+r,n,a),e.closePath()}function J(e,t,n,r,i,a=`left`,o=q,s=`bold`){e.font=`${s} ${i}px ${vd}`,e.fillStyle=o,e.textAlign=a,e.textBaseline=`alphabetic`,e.fillText(t,n,r)}function Cd(e,t,n,r,i,a=q){let o=i*.5,s=i*.18;e.fillStyle=a,e.beginPath(),e.moveTo(t-s,n),e.lineTo(t+s,n),e.lineTo(t+s,r-o),e.lineTo(t+o,r-o),e.lineTo(t,r),e.lineTo(t-o,r-o),e.lineTo(t-s,r-o),e.closePath(),e.fill()}function wd(e,t,n,r,i=q){e.save(),e.translate(t,n),e.rotate(Math.PI/4),e.fillStyle=i,e.beginPath();let a=r*.16;e.moveTo(-a,r*.5),e.lineTo(a,r*.5),e.lineTo(a,-r*.1),e.lineTo(r*.36,-r*.1),e.lineTo(0,-r*.5),e.lineTo(-r*.36,-r*.1),e.lineTo(-a,-r*.1),e.closePath(),e.fill(),e.restore()}function Td(e,t,n,r,i,a=!1,o=bd){e.font=`bold ${i}px ${vd}`;let s=e.measureText(t).width+i*.6,c=i*1.2;Sd(e,n,r,s,c,i*.14),a?(e.fillStyle=q,e.fill(),J(e,t,n+s/2,r+c*.82,i,`center`,o)):(e.strokeStyle=q,e.lineWidth=i*.09,e.stroke(),J(e,t,n+s/2,r+c*.82,i,`center`))}function Ed(e,t,n,r){e.font=`bold 40px ${vd}`;let i=e.measureText(t).width+44;Sd(e,n-i-30,26,i,62,8),e.fillStyle=q,e.fill(),J(e,t,n-30-i/2,72,40,`center`,r)}var Dd=[{bg:xd,draw:(e,t,n)=>{Td(e,`M7`,44,40,58),J(e,`NORTHGATE`,44,186,74),J(e,`Port Ellison`,44,266,64,`left`,q,`600`),Cd(e,t*.3,284,n-26,66),Cd(e,t*.7,284,n-26,66)}},{bg:bd,draw:(e,t,n)=>{Td(e,`A41`,44,40,58,!0),J(e,`CITY CENTRE`,44,186,70),J(e,`Harbour District`,44,262,60,`left`,q,`600`),Cd(e,t*.5,282,n-26,66)}},{bg:xd,draw:(e,t)=>{Td(e,`M7`,44,34,52),J(e,`Westmere`,44,168,60,`left`,q,`600`),J(e,`Kingsford`,44,248,60,`left`,q,`600`),J(e,`Brayfield`,44,328,60,`left`,q,`600`),J(e,`8`,t-50,168,64,`right`),J(e,`21`,t-50,248,64,`right`),J(e,`46`,t-50,328,64,`right`),J(e,`km`,t-50,80,34,`right`,q,`600`)}},{bg:bd,draw:(e,t,n)=>{J(e,`AIRPORT`,44,120,74),J(e,`Terminals 1-3`,44,196,56,`left`,q,`600`),Td(e,`A9`,44,228,50,!0),Cd(e,t*.78,120,n-30,70)}},{bg:xd,draw:(e,t,n)=>{J(e,`THROUGH TRAFFIC`,t/2,118,62,`center`),J(e,`Ashcombe  ·  Northgate`,t/2,196,50,`center`,q,`600`),Cd(e,t*.22,220,n-28,60),Cd(e,t*.5,220,n-28,60),Cd(e,t*.78,220,n-28,60)}},{bg:bd,draw:(e,t,n)=>{Td(e,`A520`,44,40,54,!0),J(e,`RIVERSIDE`,44,178,72),J(e,`Docklands`,44,252,60,`left`,q,`600`),Cd(e,t*.32,276,n-26,62),Cd(e,t*.68,276,n-26,62)}},{bg:bd,exit:!0,draw:(e,t)=>{Ed(e,`EXIT 14`,t,bd),J(e,`Ashcombe`,44,196,76),J(e,`Halloway`,44,276,64,`left`,q,`600`),J(e,`½ mile`,44,350,52,`left`,q,`600`),wd(e,t-100,270,140)}},{bg:xd,exit:!0,draw:(e,t)=>{Ed(e,`EXIT 15`,t,xd),Td(e,`A9`,44,112,52,!0,xd),J(e,`Kingsford`,44,262,74),J(e,`Retail Park`,44,340,58,`left`,q,`600`),wd(e,t-100,270,140)}},{bg:bd,exit:!0,draw:(e,t)=>{Ed(e,`EXIT 16`,t,bd),J(e,`Brayfield`,44,196,76),J(e,`Industrial Est.`,44,274,58,`left`,q,`600`),J(e,`1 mile`,44,348,52,`left`,q,`600`),wd(e,t-100,270,140)}}],Od=[[`HEAVY RAIN`,`REDUCE SPEED`],[`ACCIDENT AHEAD`,`KEEP LEFT`],[`SURFACE WATER`,`SLOW DOWN`],[`SPRAY  POOR VIS`,`USE HEADLIGHTS`]];function kd(e,t,n,r,i,a,o=1){let s=st(a),c=e.createLinearGradient(0,n,0,n+i);c.addColorStop(0,`rgba(20,18,12,${.1*o})`),c.addColorStop(.6,`rgba(20,18,12,0)`),c.addColorStop(1,`rgba(30,26,18,${.22*o})`),e.fillStyle=c,e.fillRect(t,n,r,i);for(let a=0;a<260*o;a++){e.fillStyle=`rgba(25,22,15,${s()*.08})`;let a=1+s()*5;e.beginPath(),e.arc(t+s()*r,n+s()*i,a,0,Math.PI*2),e.fill()}for(let a=0;a<14*o;a++){let a=t+s()*r,o=i*(.15+s()*.5),c=e.createLinearGradient(0,n,0,n+o);c.addColorStop(0,`rgba(20,18,12,${.05+s()*.08})`),c.addColorStop(1,`rgba(20,18,12,0)`),e.fillStyle=c,e.fillRect(a,n,2+s()*6,o)}}function Ad(e,t,n,r,i=2){return{u0:(e+i)/gd,u1:(e+n-i)/gd,v1:1-(t+i)/gd,v0:1-(t+r-i)/gd}}function jd(){if(yd)return yd;let e=document.createElement(`canvas`),t=document.createElement(`canvas`);e.width=e.height=t.width=t.height=gd;let n=e.getContext(`2d`),i=t.getContext(`2d`);n.clearRect(0,0,gd,gd),i.fillStyle=`#000`,i.fillRect(0,0,gd,gd);let a=[],o=[];Dd.forEach((t,r)=>{let s=r%3*648,c=Math.floor(r/3)*392;n.save(),n.translate(s,c),n.fillStyle=t.bg,n.fillRect(0,0,640,384);let l=n.createLinearGradient(0,0,640,384);l.addColorStop(0,`rgba(255,255,255,0.05)`),l.addColorStop(1,`rgba(0,0,0,0.06)`),n.fillStyle=l,n.fillRect(0,0,640,384),t.draw(n,640,384),Sd(n,12,12,616,360,22),n.strokeStyle=q,n.lineWidth=9,n.stroke(),n.restore(),kd(n,s,c,640,384,101+r*7),i.drawImage(e,s,c,640,384,s,c,640,384),i.fillStyle=`rgba(0,0,0,0.768)`,i.fillRect(s,c,640,384),a.push(Ad(s,c,640,384)),t.exit&&o.push(r)});let s=[],c=document.createElement(`canvas`);c.width=120,c.height=30;let l=c.getContext(`2d`,{willReadFrequently:!0});Od.forEach(([e,t],r)=>{let a=r%2*968,o=1176+Math.floor(r/2)*264;n.fillStyle=`#16171a`,n.fillRect(a,o,960,256),n.fillStyle=`#060607`,n.fillRect(a+22,o+22,916,212),i.fillStyle=`#000`,i.fillRect(a,o,960,256),l.fillStyle=`#000`,l.fillRect(0,0,120,30),l.fillStyle=`#fff`,l.textAlign=`center`,l.textBaseline=`alphabetic`,l.font=`bold 12px ${vd}`;let c=e=>{let t=l.measureText(e).width;return t>114?114/t:1};l.save(),l.scale(c(e),1),l.fillText(e,60/c(e),13),l.restore(),l.save(),l.scale(c(t),1),l.fillText(t,60/c(t),27),l.restore();let u=l.getImageData(0,0,120,30).data,d=900/120;for(let e=0;e<30;e++)for(let t=0;t<120;t++){let r=u[(e*120+t)*4]>110,s=a+30+(t+.5)*d,c=o+28+(e+.5)*6.666666666666667;n.fillStyle=r?`#ffc35a`:`#1d1b17`,n.beginPath(),n.arc(s,c,d*.36,0,Math.PI*2),n.fill(),r&&(i.fillStyle=`#ffc259`,i.beginPath(),i.arc(s,c,d*.4,0,Math.PI*2),i.fill())}s.push(Ad(a,o,960,256))});let u=1712,d={},f=0,m=(e,t,r,i,a=.6)=>{n.save(),n.translate(f,u),i(n,t,r),n.restore(),a>0&&(n.save(),n.globalCompositeOperation=`source-atop`,kd(n,f,u,t,r,900+f,a),n.restore()),d[e]=Ad(f,u,t,r),f+=t+10},h=e=>(t,n,r)=>{t.beginPath(),t.arc(n/2,r/2,n/2-3,0,Math.PI*2),t.fillStyle=`#c4161c`,t.fill(),t.beginPath(),t.arc(n/2,r/2,n/2-30,0,Math.PI*2),t.fillStyle=q,t.fill(),J(t,e,n/2,r/2+36,e.length>2?92:112,`center`,`#111`)};m(`speed100`,256,256,h(`100`)),m(`speed80`,256,256,h(`80`)),m(`chevron`,204,256,(e,t,n)=>{e.fillStyle=`#c4161c`,e.fillRect(0,0,t,n),e.fillStyle=q;for(let t=0;t<2;t++){let r=36+t*62;e.beginPath(),e.moveTo(r,40),e.lineTo(r+40,40),e.lineTo(r+96,n/2),e.lineTo(r+40,n-40),e.lineTo(r,n-40),e.lineTo(r+56,n/2),e.closePath(),e.fill()}Sd(e,8,8,t-16,n-16,10),e.strokeStyle=q,e.lineWidth=7,e.stroke()}),m(`sos`,256,256,(e,t,n)=>{e.fillStyle=xd,Sd(e,0,0,t,n,16),e.fill(),Sd(e,10,10,t-20,n-20,12),e.strokeStyle=q,e.lineWidth=6,e.stroke(),e.save(),e.translate(t/2,92),e.rotate(-.5),e.fillStyle=q,Sd(e,-56,-14,112,28,12),e.fill(),Sd(e,-64,-14,34,44,10),e.fill(),Sd(e,30,-14,34,44,10),e.fill(),e.restore(),J(e,`SOS`,t/2,200,76,`center`),J(e,`EMERGENCY`,t/2,238,30,`center`,q,`600`)}),m(`exitAdv`,384,256,(e,t)=>{e.fillStyle=bd,Sd(e,0,0,t,256,14),e.fill(),Sd(e,9,9,t-18,238,12),e.strokeStyle=q,e.lineWidth=6,e.stroke(),J(e,`EXIT 14`,30,72,52),J(e,`Ashcombe`,30,150,58,`left`,q,`600`),J(e,`1 mile`,30,222,48,`left`,q,`600`),wd(e,t-70,150,100)}),m(`eArea`,384,256,(e,t)=>{e.fillStyle=xd,Sd(e,0,0,t,256,14),e.fill(),Sd(e,9,9,t-18,238,12),e.strokeStyle=q,e.lineWidth=6,e.stroke(),e.fillStyle=`#f08a1c`,e.fillRect(28,36,112,112),J(e,`SOS`,84,112,46,`center`,`#111`),J(e,`EMERGENCY`,160,84,40,`left`),J(e,`AREA`,160,132,40,`left`),J(e,`400 m`,t/2,222,58,`center`)});let g={};[`0`,`1`,`2`,`3`,`4`,`5`,`6`,`7`,`8`,`9`,`.`,`L`,`R`,` `].forEach((e,t)=>{let r=1764+t%7*40,i=u+Math.floor(t/7)*92;n.fillStyle=xd,n.fillRect(r,i,40,84),n.fillStyle=q,n.fillRect(r,i+4,40,5),n.fillRect(r,i+75,40,5),e===`L`?n.fillRect(r+18,i+4,5,76):e===`R`?n.fillRect(r+17,i+4,5,76):e!==` `&&J(n,e,r+20,i+62,54,`center`),e===`L`&&n.clearRect(r,i,18,84),e===`R`&&n.clearRect(r+22,i,18,84),g[e]={u0:(r+.5)/gd,u1:(r+39.5)/gd,v1:1-(i+.5)/gd,v0:1-(i+83.5)/gd}});let _=new r(e);_.colorSpace=Be,_.anisotropy=8,_.minFilter=p;let v=new r(t);return v.colorSpace=Be,v.anisotropy=8,yd={albedo:_,emissive:v,emissiveScale:_d,guide:a,exitGuide:o,vms:s,small:d,glyph:g},yd}var Md=new w(1,.62,.3),Nd={value:0};function Pd(e){let t=e.onBeforeCompile;e.onBeforeCompile=(n,r)=>{t.call(e,n,r),n.vertexShader=n.vertexShader.replace(`vColor = vec3( 1.0 );`,`vColor = vec4( 1.0 );`).replace(`vColor *= color;`,`vColor.rgb *= color.rgb;`)};let n=e.customProgramCacheKey;return e.customProgramCacheKey=()=>n.call(e)+`|furnFix`,e.needsUpdate=!0,e}function Fd(e){return e.materials.cached(`furn:concrete`,()=>{let t=new fe({name:`furn-concrete`,map:e.materials.texture(`concrete_albedo.webp`,{srgb:!0}),normalMap:e.materials.texture(`concrete_normal.webp`),roughnessMap:e.materials.texture(`concrete_rough.webp`),color:new w(.78,.76,.72),roughness:1,metalness:0});t.normalScale.set(.8,.8);let n=e.materials.texture(`noise_rgba.png`),r=e.materials.texture(`grunge_mask.webp`);return t.onBeforeCompile=e=>{e.uniforms.uFurnNoise={value:n},e.uniforms.uFurnGrunge={value:r},e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
attribute vec2 nsW;
varying vec2 vFurnW;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vFurnW = nsW;`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
uniform sampler2D uFurnNoise;
uniform sampler2D uFurnGrunge;
varying vec2 vFurnW;`).replace(`#include <map_fragment>`,`#include <map_fragment>
{
  float fs = vFurnW.x;
  float fy = vFurnW.y;
  // Vertical rain streaks running down from the top edge.
  float st = texture2D(uFurnNoise, vec2(fs * 0.61, fy * 0.035)).g;
  float st2 = texture2D(uFurnNoise, vec2(fs * 0.23 + 0.37, fy * 0.02)).r;
  float streak = smoothstep(0.52, 0.78, st * 0.7 + st2 * 0.5) * smoothstep(0.15, 0.95, fy);
  // Road-spray grime band at the base, patchy.
  float gr = texture2D(uFurnGrunge, vec2(fs * 0.11, fy * 0.45)).r;
  float low = (1.0 - smoothstep(0.02, 0.5 + 0.25 * gr, fy));
  // Contraction joints every 6 m: each segment poured / weathered differently (the main read at
  // speed), a soft shadow either side of the groove and a dark groove whose width never drops
  // below the pixel footprint (energy-conserving, so no shimmer at pixel ratio 0.7).
  float fw = max(fwidth(fs), 1e-4);
  float fwy = max(fwidth(fy), 1e-4);
  float seg = floor(fs / 6.0);
  float h1 = fract(sin(seg * 12.9898 + 1.7) * 43758.5453);
  float h2 = fract(sin(seg * 78.233 + 0.3) * 24634.6345);
  diffuseColor.rgb *= mix(0.8, 1.1, h1) * mix(vec3(1.0, 0.98, 0.95), vec3(0.95, 0.97, 1.0), h2);
  float jd = abs(mod(fs + 3.0, 6.0) - 3.0);
  float cw = 0.009 + 1.5 * fw;
  float joint = (1.0 - smoothstep(0.0, cw, jd)) * clamp(0.018 / cw, 0.0, 1.0);
  float halo = 1.0 - smoothstep(0.0, 0.1 + fw, jd);
  // Drain slots at the base, centred in every other segment (0.5 × 0.1 m).
  float sd = abs(mod(fs, 6.0) - 3.0);
  float slot = (1.0 - smoothstep(0.25, 0.25 + fw, sd)) * (1.0 - smoothstep(0.1, 0.1 + fwy, fy)) * step(0.5, fract(seg * 0.5));
  float slotLip = (1.0 - smoothstep(0.3, 0.3 + fw, sd)) * (1.0 - smoothstep(0.16, 0.16 + fwy, fy)) * step(0.5, fract(seg * 0.5));
  // Tyre scuffs: long horizontal rubber smears on the toe (0.04–0.4 m), in patches.
  float sc = texture2D(uFurnNoise, vec2(fs * 0.012, fy * 0.05 + 0.21)).b;
  float scPatch = smoothstep(0.45, 0.7, texture2D(uFurnNoise, vec2(fs * 0.0021 + 0.6, 0.77)).g);
  float scBand = smoothstep(0.03, 0.08, fy) * (1.0 - smoothstep(0.3, 0.42, fy));
  float scuff = smoothstep(0.62, 0.86, sc) * scPatch * scBand;
  float big = texture2D(uFurnNoise, vec2(fs * 0.017, 0.31)).r;
  vec3 dirt = vec3(0.46, 0.42, 0.36);
  diffuseColor.rgb *= mix(0.86, 1.06, big);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * dirt, low * (0.55 + 0.45 * gr));
  diffuseColor.rgb *= 1.0 - streak * 0.4;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.025, 0.024, 0.023), scuff * 0.75);
  diffuseColor.rgb *= 1.0 - halo * 0.14;
  diffuseColor.rgb *= 1.0 - joint * 0.7;
  diffuseColor.rgb *= 1.0 - slotLip * 0.25;
  diffuseColor.rgb *= 1.0 - slot * 0.92;
}`)},t.customProgramCacheKey=()=>`furnConcrete`,Pd(e.materials.patchStatic(t,{wetness:1}))})}function Id(e,t,n){let r=e.onBeforeCompile;e.onBeforeCompile=(i,a)=>{r.call(e,i,a),i.fragmentShader=i.fragmentShader.replace(`#include <opaque_fragment>`,`{
  vec3 furnR = max(outgoingLight - totalEmissiveRadiance, vec3(0.0));
  float furnL = max(max(furnR.r, furnR.g), furnR.b);
  if (furnL > ${t.toFixed(3)}) {
    float furnSpan = ${(n-t).toFixed(3)};
    float furnC = ${t.toFixed(3)} + furnSpan * (1.0 - exp(-(furnL - ${t.toFixed(3)}) / furnSpan));
    outgoingLight = furnR * (furnC / furnL) + totalEmissiveRadiance;
  }
}
#include <opaque_fragment>`)};let i=e.customProgramCacheKey;return e.customProgramCacheKey=()=>i.call(e)+`|furnLim${t}:${n}`,e.needsUpdate=!0,e}function Ld(e){let t=e.onBeforeCompile;e.onBeforeCompile=(n,r)=>{t.call(e,n,r),n.vertexShader=n.vertexShader.replace(`vNsUp = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal).y;`,`vNsUp = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal).y;
  {
    vec3 furnN = normalize(objectNormal);
    vNsBaked *= 0.08 + 0.42 * max(-furnN.x, 0.0) + 0.92 * max(furnN.y, 0.0) + 0.22 * abs(furnN.z);
  }`)};let n=e.customProgramCacheKey;return e.customProgramCacheKey=()=>n.call(e)+`|furnInstN`,e.needsUpdate=!0,e}function Rd(e){return e.materials.cached(`furn:rail`,()=>{let t=new fe({name:`furn-rail`,map:e.materials.texture(`metal_galv_albedo.webp`,{srgb:!0}),normalMap:e.materials.texture(`metal_galv_normal.webp`),roughnessMap:e.materials.texture(`metal_galv_rough.webp`),color:new w(.6,.6,.58),roughness:.7,metalness:.6,vertexColors:!0});t.normalScale.set(.5,.5);let n=e.materials.texture(`noise_rgba.png`),r=e.materials.texture(`grunge_mask.webp`);return t.onBeforeCompile=e=>{e.uniforms.uFurnNoise={value:n},e.uniforms.uFurnGrunge={value:r},e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
attribute vec2 nsW;
varying vec2 vFurnW;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
#ifdef USE_INSTANCING
  // Instanced 4 m units: pseudo arc length from the world position (noise only needs continuity).
  { vec4 furnWp = instanceMatrix * vec4(position, 1.0); vFurnW = vec2((furnWp.x - furnWp.z) * 0.7071, position.y); }
#else
  vFurnW = nsW;
#endif`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
uniform sampler2D uFurnNoise;
uniform sampler2D uFurnGrunge;
varying vec2 vFurnW;`).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
roughnessFactor = clamp(roughnessFactor * vFurnRough, 0.05, 1.0);`).replace(`#include <map_fragment>`,`#include <map_fragment>
float vFurnRough = 1.0;
{
  float fs = vFurnW.x;
  float fy = vFurnW.y;
  // Each 4 m beam (and its posts) weathered differently: fresh bright zinc to dull grey.
  float seg = floor(fs * 0.25);
  float age = fract(sin(seg * 12.9898 + 3.1) * 43758.5453);
  diffuseColor.rgb *= mix(0.78, 1.08, age);
  vFurnRough = mix(0.8, 1.15, age);
  // Vertical run-off streaks (a few cm wide, long in y), low frequency only.
  float st = texture2D(uFurnNoise, vec2(fs * 0.11, fy * 0.006)).g;
  float st2 = texture2D(uFurnNoise, vec2(fs * 0.037 + 0.41, fy * 0.003)).b;
  float streak = smoothstep(0.5, 0.82, st * 0.65 + st2 * 0.45);
  diffuseColor.rgb *= 1.0 - streak * 0.28;
  // Road-spray grime, heaviest at the bottom edge of the beam and on the post feet.
  float gr = texture2D(uFurnGrunge, vec2(fs * 0.19, fy * 0.5)).r;
  float low = 1.0 - smoothstep(0.05, 0.58 + 0.18 * gr, fy);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.42, 0.38, 0.32), low * (0.45 + 0.55 * gr));
  vFurnRough *= mix(1.0, 1.25, low);
}`)},t.customProgramCacheKey=()=>`furnRail`,Id(Ld(Pd(e.materials.patchStatic(t,{wetness:1}))),.45,1.1)})}function zd(e){return e.materials.cached(`furn:plastic`,()=>Id(Pd(e.materials.standard({name:`furn-plastic`,color:16777215,roughness:.55,metalness:0,vertexColors:!0,wetness:.8,retroReflect:.12})),.6,1.2))}function Bd(e){return e.materials.cached(`furn:reflector`,()=>Id(Pd(e.materials.standard({name:`furn-reflector`,color:16777215,roughness:.25,metalness:0,vertexColors:!0,wetness:.3,retroReflect:1.6})),1.5,3))}function Vd(e){return e.materials.cached(`furn:sign`,()=>Ud(e,.8,!0))}function Hd(e){return e.materials.cached(`furn:vsign`,()=>Ud(e,.35,!1))}function Ud(e,t,n){{let r=jd();return Id(Pd(e.materials.standard({name:`furn-sign`,map:r.albedo,emissive:n?16777215:0,emissiveIntensity:n?r.emissiveScale:0,emissiveMap:n?r.emissive:null,roughness:.42,metalness:0,wetness:.45,retroReflect:t,alphaTest:.5})),.8,1.5)}}function Wd(e){return e.materials.cached(`furn:lamp`,()=>{let t=new fe({name:`furn-lamp`,map:e.materials.texture(`metal_galv_albedo.webp`,{srgb:!0}),normalMap:e.materials.texture(`metal_galv_normal.webp`),roughnessMap:e.materials.texture(`metal_galv_rough.webp`),color:new w(.9,.9,.9),roughness:.8,metalness:.45,vertexColors:!0});t.normalScale.set(.6,.6);let n={value:Md.clone().multiplyScalar(48)};return t.onBeforeCompile=e=>{e.uniforms.uFurnLens=n,e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
attribute float aEmit;
varying float vFurnEmit;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vFurnEmit = aEmit;`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
uniform vec3 uFurnLens;
varying float vFurnEmit;`).replace(`#include <fog_fragment>`,`#include <fog_fragment>
#ifdef USE_FOG
{
  // Light sources punch through fog more than lit surfaces (same 0.6 scale as b.materials.emissive).
  #ifdef FOG_EXP2
  float fz = vFogDepth * fogDensity;
  float fogL = 1.0 - exp(-fz * fz * 0.36);
  #else
  float fogL = smoothstep(fogNear, fogFar, vFogDepth);
  #endif
  gl_FragColor.rgb += vFurnEmit * mix(uFurnLens, fogColor, fogL);
}
#else
  gl_FragColor.rgb += vFurnEmit * uFurnLens;
#endif`)},t.customProgramCacheKey=()=>`furnLamp`,Pd(e.materials.patchStatic(t,{wetness:1}))})}var Gd=`
float furnFogT(float dist) {
#ifdef USE_FOG
  #ifdef FOG_EXP2
  return exp(-fogDensity * fogDensity * dist * dist * 0.36);
  #else
  return 1.0 - smoothstep(fogNear, fogFar, dist);
  #endif
#else
  return 1.0;
#endif
}`;function Kd(e){return e.materials.cached(`furn:halo`,()=>new A({name:`furn-halo`,uniforms:C.merge([me.fog,{uColor:{value:Md.clone()},uSize:{value:7},uCore:{value:2.2},uVeil:{value:.1}}]),vertexShader:`
uniform float uSize;
varying vec2 vQ;
varying float vFade;
varying float vDist;
#include <fog_pars_vertex>
void main() {
  vec4 c = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float dist = length(c.xyz);
  // Pull towards the camera so the sprite never cuts into the luminaire housing.
  c.xyz -= c.xyz / max(dist, 1e-3) * min(0.9, dist * 0.08);
  // Far away keep a minimum apparent size (≈ sub-pixel shimmer otherwise), dimmer to compensate.
  float grow = max(1.0, dist / 260.0);
  vec4 mvPosition = c + vec4(position.xy * uSize * grow, 0.0, 0.0);
  vQ = position.xy * uSize;
  vDist = dist;
  vFade = smoothstep(5.0, 24.0, dist) / (grow * grow);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`,fragmentShader:`
uniform vec3 uColor;
uniform float uSize;
uniform float uCore;
uniform float uVeil;
varying vec2 vQ;
varying float vFade;
varying float vDist;
#include <fog_pars_fragment>
${Gd}
void main() {
  vec2 q = vQ;
  // Veil sags a little: rain right under the lamp catches more light.
  vec2 qv = vec2(q.x, q.y + 0.35) * vec2(1.0, 0.82);
  float r2 = dot(q, q);
  float rv = length(qv);
  // Core ≈ 2.2 m across at 1/e², then a long soft scattering tail (no visible disc edge).
  float core = exp(-r2 / (2.0 * 0.32 * 0.32));
  float mid = exp(-r2 / (2.0 * 0.75 * 0.75)) * 0.07;
  float veil = (exp(-rv / 1.1) * 0.6 + exp(-rv / 0.45) * 0.4) * uVeil;
  float edge = 1.0 - smoothstep(uSize * 0.2, uSize * 0.5, length(q));
  float k = (core * uCore + mid + veil) * edge * vFade * furnFogT(vDist);
  // Slightly whiter in the very centre (the source saturates the eye / sensor).
  vec3 col = mix(uColor, vec3(1.0, 0.86, 0.68), core * 0.5) * k;
  gl_FragColor = vec4(col, 1.0);
}`,transparent:!0,depthWrite:!1,depthTest:!0,blending:2,fog:!0,toneMapped:!1}))}function qd(e,t){return e.materials.cached(`furn:cone`,()=>{let n=e.materials.texture(`noise_rgba.png`),r=new A({name:`furn-cone`,uniforms:C.merge([me.fog,{uColor:{value:Md.clone()},uIntensity:{value:.05},uHeight:{value:t},uNoise:{value:null}}]),vertexShader:`
uniform float uHeight;
varying vec3 vWp;
varying vec3 vN;
varying float vH;
#include <fog_pars_vertex>
void main() {
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vWp = wp.xyz;
  vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
  vH = clamp(-position.y / uHeight, 0.0, 1.0);
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`,fragmentShader:`
uniform vec3 uColor;
uniform float uIntensity;
uniform sampler2D uNoise;
uniform float uTime;
varying vec3 vWp;
varying vec3 vN;
varying float vH;
#include <fog_pars_fragment>
${Gd}
void main() {
  vec3 V = cameraPosition - vWp;
  float dist = length(V);
  V /= max(dist, 1e-3);
  float ndv = abs(dot(normalize(vN), V));
  float rim = ndv * ndv * ndv;
  // Brightest right under the head, fading out well above the road.
  float h = vH;
  float fall = (1.0 / (1.0 + 7.0 * h * h)) * (1.0 - smoothstep(0.55, 1.0, h)) * smoothstep(0.0, 0.06, h);
  // Falling, drifting mist: two noise layers scrolled downwards.
  // Low-frequency only: high-frequency noise reads as dithering, not mist.
  vec2 a = vec2((vWp.x + vWp.z) * 0.035, vWp.y * 0.02 + uTime * 0.045);
  vec2 c = vec2((vWp.x - vWp.z) * 0.06 + 0.5, vWp.y * 0.035 + uTime * 0.11);
  float n = texture2D(uNoise, a).r * 0.55 + texture2D(uNoise, c).r * 0.45;
  float mist = mix(0.45, 1.4, smoothstep(0.3, 0.75, n));
  float near = smoothstep(1.5, 9.0, dist);
  float k = uIntensity * rim * fall * mist * near * furnFogT(dist);
  gl_FragColor = vec4(uColor * k, 1.0);
}`,transparent:!0,depthWrite:!1,depthTest:!0,blending:2,side:2,fog:!0,toneMapped:!1});return r.uniforms.uNoise.value=n,r.uniforms.uTime=Nd,r})}var Jd=[.8,.8,.78],Yd=[.5,.5,.48],Xd=[.42,.43,.44],Zd=[.16,.16,.17],Qd=-8.1,$d=zt+1.6,ef=6.6,tf=7.6;function nf(e,t,n,r,i){let a=.3,o=[[t-a,n-a],[t+a,n-a],[t+a,n+a],[t-a,n+a]];e.color(Jd);for(let[t,n]of o)e.member(mf,t,r,n,t,i,n,.07,.07,1);e.color(Yd);let s=Math.round((i-r)/.9);for(let t=0;t<s;t++){let n=r+(i-r)*t/s,a=r+(i-r)*(t+1)/s;for(let r=0;r<4;r++){let i=o[r],s=o[(r+1)%4];e.member(hf,i[0],n,i[1],s[0],n,s[1],.028,.028),(t+r)%2==0?e.member(hf,i[0],n,i[1],s[0],a,s[1],.026,.026):e.member(hf,s[0],n,s[1],i[0],a,i[1],.026,.026)}}e.color(Yd),e.primAt(pf,t,r+.02,n,.86,.04,.86)}var rf=[{key:`vms3`,slots:[{d:-3.8,w:6,h:1.6,y:7.1,vms:!0,exit:!1},{d:2.7,w:4.6,h:2.76,y:7.15,vms:!1,exit:!1},{d:7.6,w:3.9,h:2.34,y:7.2,vms:!1,exit:!0}]},{key:`vms2`,slots:[{d:-3.8,w:6,h:1.6,y:7.1,vms:!0,exit:!1},{d:2.7,w:4.6,h:2.76,y:7.15,vms:!1,exit:!1}]},{key:`guide3`,slots:[{d:-4.4,w:5,h:3,y:7.1,vms:!1,exit:!1},{d:1,w:5,h:3,y:7.1,vms:!1,exit:!1},{d:6.5,w:4.2,h:2.52,y:7.15,vms:!1,exit:!0}]},{key:`guide2`,slots:[{d:-3.2,w:5.6,h:3.36,y:7.1,vms:!1,exit:!1},{d:3.6,w:5,h:3,y:7.1,vms:!1,exit:!0}]}],af=.61,of=new Map;function sf(e){let t=of.get(e.key);if(t)return t;let n=new hd;nf(n,Qd,0,.18,7.699999999999999),nf(n,$d,0,.37,7.699999999999999);let r=Qd-.3,i=$d+.3,a=[-.45,.45],o=[ef,tf];n.color(Jd);for(let e of o)for(let t of a)n.member(mf,r,e,t,i,e,t,.085,.085,1);let s=Math.round((i-r)/1);n.color(Yd);for(let e=0;e<=s;e++){let t=r+(i-r)*e/s;for(let e of a)n.member(hf,t,ef,e,t,tf,e,.03,.03);for(let e of o)n.member(hf,t,e,a[0],t,e,a[1],.03,.03);if(e===s)break;let c=r+(i-r)*(e+1)/s,l=e%2==0;for(let e of a)n.member(hf,t,l?ef:tf,e,c,l?tf:ef,e,.028,.028);for(let e of o)n.member(hf,t,e,l?a[0]:a[1],c,e,l?a[1]:a[0],.026,.026)}n.color(Yd),n.primAt(pf,(r+i)*.5,6.55,.8,i-r-.8,.04,.7),n.member(hf,r+.4,7.6,.45+.68,i-.4,7.6,.45+.68,.025,.025);for(let t of e.slots){let e=t.w*.5,r=t.h*.5;n.color(t.vms?Zd:Xd);let i=t.vms?.42:.06;n.primAt(pf,t.d,t.y,.605-i*.5,t.w+.04,t.h+.04,i),n.color(Yd);for(let r of[t.d-e+.5,t.d+e-.5])n.primAt(pf,r,t.y,af-i-.06,.08,t.h+.1,.08);t.vms&&(n.color(Zd),n.primAt(pf,t.d,t.y+r+.04,.73,t.w+.04,.03,.26))}return t=n.build(),t.computeBoundingSphere(),of.set(e.key,t),t}function cf(e){let t=st((e.seed^739982445)>>>0)();return t<.25?rf[0]:t<.4?rf[1]:t<.75?rf[2]:rf[3]}function lf(e){return e.gantryS===null?null:sf(cf(e))}function uf(e){let t=e.spec;if(t.gantryS===null)return;let n=jd(),r=cf(t),i=n.guide.map((e,t)=>t).filter(e=>!n.exitGuide.includes(e)),a=new Set,o=t=>{let r=t[Math.floor(e.rand()*t.length)%t.length];for(let e=0;e<t.length&&a.has(r);e++)r=t[(t.indexOf(r)+1)%t.length];return a.add(r),n.guide[r]},s=new hd,c=-(t.gantryS-t.s0)+af;for(let t of r.slots){let r=t.vms?n.vms[Math.floor(e.rand()*n.vms.length)%n.vms.length]:o(t.exit?n.exitGuide:i),a=t.w*.5,l=t.h*.5;s.face(t.d-a,t.y-l,c,t.d+a,t.y-l,c,t.d+a,t.y+l,c,t.d-a,t.y+l,c,0,0,1,[r.u0,r.v0,r.u1,r.v1])}let l=s.build();l&&e.addBent(l,Vd(e),{name:`furn-gantry-signs`})}var df=new WeakMap;function ff(e,t){let n=df.get(e);if(n)return n;let r=st((e.seed^1597463007)>>>0),i=e.zone,a=e=>e===`city`||e===`industrial`||e===`rural`,o=i!==`tunnel`,s=a(i),c=s&&!a(e.prevZone),l=s&&!a(e.nextZone),u=e.s0+(c?3:0),d=e.s1-(l?3:0),f=s,p=[];for(let t of e.lamps)t.on&&t.side===`right`&&p.push(t.s);e.gantryS!==null&&p.push(e.gantryS),e.overpassS!==null&&p.push(e.overpassS-9,e.overpassS,e.overpassS+9);let m=(t,n)=>p.every(e=>Math.abs(e-t)>n)&&t>e.s0+2&&t<e.s1-2,h=[],g=[],_=[],v=[],y=null,b=null;if(f){let n=i===`rural`?22:44;for(let t=Math.ceil(e.s0/n)*n;t<e.s1;t+=n)m(t,1.5)&&h.push(t);for(let t=Math.ceil((e.s0+.01)/100)*100;t<e.s1;t+=100)m(t,2)&&g.push(t);let a=[`speed100`,`exitAdv`,`eArea`,`speed80`,`speed100`],o=r()<.55?2:1;for(let t=0;t<o;t++)for(let t=0;t<6;t++){let t=e.s0+20+r()*(e.s1-e.s0-40);if(!m(t,9)||v.some(e=>Math.abs(e.s-t)<30)||g.some(e=>Math.abs(e-t)<4))continue;let n=a[Math.floor(r()*a.length)];n===`speed100`||n===`speed80`?v.push({kind:n,s:t,d:12.3,y:2.1,w:.9,h:.9,posts:1,postD:[12.3],yaw:0}):v.push({kind:n,s:t,d:12.9,y:2,w:1.8,h:1.2,posts:2,postD:[12.3,13.5],yaw:-.1}),p.push(t);break}if(r()<.4)for(let t=0;t<6;t++){let t=e.s0+10+r()*(e.s1-e.s0-20);if(m(t,5)&&!g.some(e=>Math.abs(e-t)<3)&&!h.some(e=>Math.abs(e-t)<2)){y=t,p.push(t);break}}if(i!==`rural`&&r()<.3)for(let t=0;t<6;t++){let t=e.s0+15+r()*(e.s1-e.s0-30);if(m(t,6)&&!g.some(e=>Math.abs(e-t)<3)&&!h.some(e=>Math.abs(e-t)<2)){b=t,p.push(t);break}}for(let n=Math.ceil(e.s0/33)*33+16;n<e.s1;n+=33){let e=t.curvatureAt(n);if(!(Math.abs(e)<.0009090909090909091)){if(e<0){if(!m(n,3))continue;v.push({kind:`chevron`,s:n,d:11.7,y:1.55,w:.6,h:.75,posts:1,postD:[11.7],flipU:!0,yaw:-.25})}else v.push({kind:`chevron`,s:n,d:-9,y:1.75,w:.6,h:.75,posts:1,postD:[-9],yaw:.25})}}}else if(o)for(let n=Math.ceil(e.s0/33)*33+16;n<e.s1;n+=33)t.curvatureAt(n)>=.0009090909090909091&&v.push({kind:`chevron`,s:n,d:-9,y:1.75,w:.6,h:.75,posts:1,postD:[-9],yaw:.25});if(s)for(let t=Math.ceil(e.s0/25)*25+12;t<e.s1;t+=25)_.push(t);return n={median:o,rail:s,railA:u,railB:d,termA:c,termB:l,verge:f,signs:v,phoneS:y,cameraS:b,hecto:g,delineators:h,grates:_},df.set(e,n),n}var pf=new oe(1,1,1),mf=new v(1,1,1,8,1,!1),hf=new v(1,1,1,6,1,!0),gf=It,_f=[[-gf-.004,-.02],[-gf,.075],[-.19,.255],[-.088,Lt-.04],[-.06,Lt],[.06,Lt],[.088,Lt-.04],[.19,.255],[gf,.075],[gf+.004,-.02]].map(([e,t])=>[-9+e,t]),vf=Bt-.04,yf=.31,bf=.083,xf=vf-yf;function Sf(e){let t=Math.cos(4*Math.PI*e);return bf*(.5+.5*Math.sign(t)*Math.abs(t)**.55)}function Cf(e,t){let n=[[.097+e,xf+.006]];for(let r=0;r<=t;r++){let i=r/t;n.push([Sf(i)+e,xf+yf*i])}return n.push([.097+e,vf-.006]),n}var wf=Cf(0,16),Tf=Cf(.004,6),Ef=Cf(0,4),Df=[1,1,1],Of=[.62,.6,.56],kf=[.8,.79,.76],Af=[.55,.54,.5],jf=[.72,.6,.48],Mf=[.08,.08,.08],Nf=[.95,.38,.06],Pf=[.55,.54,.51],Ff=.15,If=.1,Lf=.06,Rf=.008,zf=.3;function Bf(e,t,n,r,i,a){let o=-.06,s=n+t*Ff,c=xf+yf*.5;if(!a){let n=s,a=s+t*Lf,c=If*.5;e.color(kf),e.face(n,o,r+c,n,o,r-c,n,i,r-c,n,i,r+c,-t,0,0,[0,0,.1,.8]),e.face(n,o,r+c,a,o,r+c,a,i,r+c,n,i,r+c,0,0,1,[0,0,.06,.8]),e.face(n,o,r-c,a,o,r-c,a,i,r-c,n,i,r-c,0,0,-1,[0,0,.06,.8]);return}let l=i-o,u=(o+i)*.5;e.color(kf),e.primAt(pf,s+t*Rf*.5,u,r,Rf,l,If,0,.5);for(let n of[-1,1])e.primAt(pf,s+t*Lf*.5,u,r+n*.092*.5,Lf,l,Rf,0,.5);e.color(Of),e.primAt(pf,n+t*Ff*.5,c,r,.146,zf,Rf,0,.5);for(let i of[.006,.144])e.primAt(pf,n+t*i,c,r,Rf*1.5,zf,.09,0,.5)}function Vf(e,t,n,r,i,a=.015){e.color(Af);let o=e.v(n-t*a*.55,r,i,-t,0,0,.5,.5),s=[];for(let o=0;o<6;o++){let c=o/6*Math.PI*2,l=Math.cos(c),u=Math.sin(c);s.push(e.v(n,r+l*a,i+u*a,-t*.6,l*.8,u*.8,.5+l*.5,.5+u*.5))}for(let t=0;t<6;t++)e.tri(o,s[t],s[(t+1)%6])}var Hf=.08900000000000001,Uf=xf+yf*.5;function Wf(e,t,n,r){e.color(Df);let i=(e,r)=>{r[0]=n-t*.005,r[1]=1,r[2]=0},a=wf.map(([e,n])=>[e*t,n]);e.extrude(a,r+.16,r-.16,1,{normalSign:t,uvScale:1.5,vBase:.37,xform:i});for(let i of[.36,.64]){let a=xf+yf*i,o=n+t*(Sf(i)-.007);for(let n of[-.12,-.04,.04,.12])Vf(e,t,o,a,r+n)}}var Gf=null;function Kf(){if(Gf)return Gf;let e=new hd;for(let t of[0,-2])Bf(e,1,Hf,t,vf-.05,!0),Vf(e,1,Sf(.5)-.002,Uf,t,.017);return Wf(e,1,0,0),Gf=e.build(),Gf.computeBoundingSphere(),Gf}function qf(e){let t=e.spec,n=ff(t,e.road),r=t.s0,i=e=>-(e-r),a=t.s1-t.s0,o=new hd;if(n.median){o.extrude(_f,0,-a,4,{flat:!0,uvScale:2,vBase:r%512,normalSign:1});for(let e of t.lamps)e.on&&e.side===`median`&&o.primAt(pf,-9,Lt*.5-.01,i(e.s),.66,Lt+.02,1.5,0,2)}if(t.gantryS!==null){let e=i(t.gantryS);o.primAt(pf,zt+1.6,.12,e,1.3,.5,1.3,0,2),o.primAt(pf,-8.1,.08,e,.9,.2,1.1,0,2)}if(o.count){let t=o.count,n=new Float32Array(t*2);for(let e=0;e<t;e++)n[e*2]=r%512-o.pos[e*3+2],n[e*2+1]=o.pos[e*3+1];let i=o.build({nsW:{data:n,size:2}});e.addBent(i,Fd(e),{name:`furn-concrete`})}}function Jf(e){let t=e.spec,n=ff(t,e.road),r=t.s0,i=e=>-(e-r),a=new hd,o=[];if(n.rail){let e=i(n.railA),s=i(n.railB),c=e=>{let t=0;return n.termA&&(t=Math.max(t,1-(e-n.railA)/12)),n.termB&&(t=Math.max(t,1-(n.railB-e)/12)),Math.min(1,Math.max(0,t))},l=e=>.75*e*e,u=e=>-(vf+.05)*e**1.3;for(let d of[1,-1]){let f=d>0,p=f?zt:L(zt),m=(e,t)=>{let n=c(r-e);t[0]=p+d*l(n),t[1]=1,t[2]=u(n)},h=e=>e.map(([e,t])=>[e*d,t]),g=f?1:-1;a.color(Df),a.extrude(h(f?wf:Ef),e,s,5,{normalSign:g,uvScale:1.5,vBase:r%512,xform:m}),a.color(Of),a.extrude(h(Tf),e,s,5,{normalSign:-g,uvScale:1.5,vBase:r%512,xform:m});let _=e=>{let t=c(e),r=vf-.05+u(t);if(r<.12||e<n.railA||e>n.railB)return;let o=i(e);Bf(a,d,p+d*(Hf+l(t)),o,r,f),f&&Vf(a,d,p+d*(Sf(.5)-.002+l(t)),Uf+u(t),o,.017)};for(let e=Math.ceil(t.s0/4)*4;e<t.s1;e+=4)f&&e>=n.railA&&e+2<=n.railB&&c(e)===0&&c(e+2)===0&&e-.17>n.railA-+!n.termA?o.push({s:e,d:p}):(_(e),_(e+2));n.termA&&a.color(Pf).primAt(pf,p+d*.78,0,i(n.railA),.5,.12,.8,0,.5),n.termB&&a.color(Pf).primAt(pf,p+d*.78,0,i(n.railB),.5,.12,.8,0,.5)}}let s=lf(t);s&&t.gantryS!==null&&a.append(s,0,0,i(t.gantryS));for(let e of n.signs){let t=i(e.s),n=e.y+e.h*.5;a.color(Of);for(let r of e.postD)e.d<-8.5?a.primAt(mf,r,Lt+(n-Lt)*.5,t-.04,.035,n-Lt,.035):a.primAt(mf,r,n*.5-.1,t-.06,.04,n+.2,.04);a.color(Df),(e.kind===`speed100`||e.kind===`speed80`?mf:pf)===mf?a.member(mf,e.d,e.y,t-.005,e.d,e.y,t-.035,e.w*.5,e.w*.5):a.primAt(pf,e.d,e.y,t-.02,e.w+.02,e.h+.02,.025,e.yaw)}for(let e of n.hecto){let t=i(e);a.color(Of).primAt(mf,11.55,.75,t-.03,.025,1.6,.025)}if(n.phoneS!==null){let e=i(n.phoneS),t=12.1;a.color(Of).primAt(mf,t,.55,e,.06,1.1,.06),a.color(Nf).primAt(pf,t,1.35,e,.36,.62,.28),a.color(Mf).primAt(pf,12.097999999999999,1.42,e+.145,.26,.3,.012),a.color(Nf).primAt(pf,t,1.7,e,.42,.06,.34),a.color(Pf).primAt(pf,11.9,.02,e,1.4,.06,1.6)}if(n.cameraS!==null){let e=i(n.cameraS);a.color(Of).primAt(mf,12.5,.15,e,.32,.3,.32),a.color(kf).primAt(mf,12.5,3.6,e,.085,7.2,.085),a.member(mf,12.5,7,e,10.9,7,e,.05,.05),a.color(Mf).primAt(pf,12.5,2.2,e-.1,.3,.45,.16),a.color([.34,.34,.33]).primAt(pf,11,6.82,e+.05,.2,.2,.5),a.color(Df).primAt(pf,11,6.95,e+.1,.26,.015,.62),a.color([.02,.02,.02]).primAt(pf,11,6.82,e+.305,.12,.12,.01)}for(let e of n.grates){let t=i(e);for(let e of[zt-.35,-9+It+.3]){a.color(Mf),a.face(e-.23,.006,t+.43,e+.23,.006,t+.43,e+.23,.006,t-.43,e-.23,.006,t-.43,0,1,0),a.color(jf);for(let n=-3;n<=3;n++){let r=t+n*.11;a.face(e-.21,.011,r+.018,e+.21,.011,r+.018,e+.21,.011,r-.018,e-.21,.011,r-.018,0,1,0)}}}if(a.count){let t=a.count,n=new Float32Array(t*2);for(let e=0;e<t;e++)n[e*2]=r-a.pos[e*3+2],n[e*2+1]=a.pos[e*3+1];let i=a.build({nsW:{data:n,size:2}});i&&e.addBent(i,Rd(e),{name:`furn-rail`})}o.length&&e.addInstances(Kf(),Rd(e),o,{sharedGeometry:!0,name:`furn-posts`})}var Yf=[.86,.86,.84],Xf=[.2,.2,.21],Zf=[.06,.06,.065],Qf=.42,$f=9,ep=new re(1,12,3,0,Math.PI*2,0,Math.PI/2),tp=new re(1,12,1,0,Math.PI*2,Math.PI/2,Math.PI/2),np=new re(1,12,2,0,Math.PI*2,Math.PI/2,Math.PI/2),rp=new v(.57,1,1,8,4,!0).translate(0,.5,0),ip=new re(1,8,1,0,Math.PI*2,0,Math.PI/2),ap=new v(1,1,1,8,1,!1),op=null,sp=null;function cp(){return op||(op=new ae(1,1),op.deleteAttribute(`normal`),op.deleteAttribute(`uv`),op.boundingSphere=new he(new T,4.5)),op}function lp(){return sp||(sp=new v(.32,4.2,$f,20,6,!0),sp.translate(0,-4.5,0),sp.computeBoundingSphere()),sp}function up(e,t,n,r,i,a){let o=[];for(let s=0;s<=a;s++){let c=s/a,l=1-c,u=l*l*l,d=3*l*l*c,f=3*l*c*c,p=c*c*c;o.push([u*e[0]+d*t[0]+f*n[0]+p*r[0],u*e[1]+d*t[1]+f*n[1]+p*r[1],i])}return o}function dp(e,t,n,r,i,a,o){let s=Math.sign(r-n),c=r-s*.38,l=c-n,u=up([n,o-.25],[n,o+.55],[n+l*.35,i+.12],[c,i+.07],a,7),d=u.map((e,t)=>.058-.018*(t/(u.length-1)));e.color(Yf),e.tube(u,d,6,1.2),e.color(Xf),e.primAt(ep,r,i+.02,a,Qf,.11,.19,0),e.color(Zf),e.primAt(tp,r,i+.02,a,Qf,.022,.19,0),t.primAt(np,r+s*.03,i+.012,a,Qf*.8,.06,.145,0)}function fp(e,t,n,r,i,a){e.primAt(rp,t,n,i,a,r-n,a,0,1.2)}var pp=null,mp=null;function hp(e,t,n){let r=e.count,i=e.count;for(let t=0;t<n.count;t++)e.pos.push(n.pos[t*3],n.pos[t*3+1],n.pos[t*3+2]),e.nor.push(n.nor[t*3],n.nor[t*3+1],n.nor[t*3+2]),e.uv.push(n.uv[t*2],n.uv[t*2+1]),e.col.push(.03,.03,.03);for(let t of n.idx)e.idx.push(i+t);let a=new Float32Array(e.count);return a.fill(1,r),e.build({aEmit:{data:a,size:1}})}function gp(e){if(pp)return pp;let t=new hd,n=new hd,r=e-1;return t.color(Yf),fp(t,0,Lt-.05,r+.25,0,.13),t.primAt(ap,0,Lt+.01,0,.2,.03,.2),t.primAt(ip,0,r+.25,0,.075,.06,.075),dp(t,n,0,Wt- -9,e,0,r),dp(t,n,0,qt- -9,e,0,r),pp=hp(t,2,n),pp.computeBoundingSphere(),pp}function _p(e){if(mp)return mp;let t=new hd,n=new hd,r=e-1;return t.color(Yf),fp(t,0,0,r+.25,0,.13),t.primAt(ap,0,.03,0,.24,.06,.24),t.primAt(ap,0,-.1,0,.36,.26,.36),t.primAt(ip,0,r+.25,0,.072,.06,.072),dp(t,n,0,Gt-Kt,e,0,r),mp=hp(t,1,n),mp.computeBoundingSphere(),mp}var vp=.3;function yp(e,t){let n=e.instanceColor;if(!n)return;let r=n.array;for(let e=0;e<r.length;e++)r[e]*=t;n.needsUpdate=!0}function bp(e){let t=e.spec.lamps.filter(e=>e.on);if(!t.length)return;let n=[],r=[],i=[],a=[],o=e.quality.volumetrics,s=t[0].h;for(let e of t)e.side===`median`?(n.push({s:e.s,d:-9}),i.push({s:e.s,d:Wt,y:e.h-.06},{s:e.s,d:qt,y:e.h-.06}),o&&a.push({s:e.s,d:Wt,y:e.h-.04})):(r.push({s:e.s,d:Kt},{s:e.s,d:Yt,yaw:Math.PI}),i.push({s:e.s,d:Gt,y:e.h-.06},{s:e.s,d:Jt,y:e.h-.06}),o&&a.push({s:e.s,d:Gt,y:e.h-.04}));let c=Wd(e);n.length&&yp(e.addInstances(gp(s),c,n,{sharedGeometry:!0,name:`furn-lamps-median`}),vp),r.length&&yp(e.addInstances(_p(s),c,r,{sharedGeometry:!0,name:`furn-lamps-right`}),vp),e.addInstances(cp(),Kd(e),i,{sharedGeometry:!0,bake:!1,noProbe:!0,name:`furn-halo`}),a.length&&(e.addInstances(lp(),qd(e,$f),a,{sharedGeometry:!0,bake:!1,noProbe:!0,name:`furn-cone`}),e.onUpdate(e=>{Nd.value=e}))}var xp=[.95,.95,.92],Sp=[1,.5,.06],Cp=[.9,.05,.03],wp=[.32,.32,.3],Tp=7.3,Ep=11;function Dp(e,t,n,r,i){let a=.06,o=.08,s=.045,c=.035,l=.022;e.color(wp),e.face(t-s,l,n+c,t+s,l,n+c,t+s,l,n-c,t-s,l,n-c,0,1,0),e.face(t-a,0,n+o,t-s,l,n+c,t-s,l,n-c,t-a,0,n-o,-.8,.6,0),e.face(t+a,0,n-o,t+s,l,n-c,t+s,l,n+c,t+a,0,n+o,.8,.6,0),e.color(r),e.face(t-a,0,n+o,t+a,0,n+o,t+s,l,n+c,t-s,l,n+c,0,.55,.83),e.color(i),e.face(t+a,0,n-o,t-a,0,n-o,t-s,l,n-c,t+s,l,n-c,0,.55,-.83)}function Op(e,t,n,r,i,a,o,s){e.color(s);let c=i*.5,l=a*.5;e.face(t-c,n-l,r,t+c,n-l,r,t+c,n+l,r,t-c,n+l,r,0,0,o)}var kp=null;function Ap(){if(kp)return kp;let e=new hd,t=-(Ft-.12),n=Ft-.12;for(let t of[-Pt,0,Pt])Dp(e,t,0,xp,xp),Dp(e,L(t),0,xp,xp);return Dp(e,t,0,Sp,Sp),Dp(e,n,0,Cp,Cp),Dp(e,L(t),0,Sp,Sp),Dp(e,L(n),0,Cp,Cp),kp=e.build(),kp.computeBoundingSphere(),kp}var jp=null;function Mp(){if(jp)return jp;let e=new hd;return e.color(xp),e.primAt(pf,0,.36,0,.1,.8,.12),e.color([.03,.03,.03]),e.primAt(pf,0,.9,0,.1,.28,.12),e.color(xp),e.primAt(pf,0,1.06,0,.1,.04,.12),jp=e.build(),jp}function Np(e){let t=e.spec,n=ff(t,e.road),r=t.s0,i=e=>-(e-r),a=new hd,o=new hd,s=[],c=[];for(let e=Math.ceil((r-Tp)/Ep)*Ep+Tp;e<t.s1;e+=Ep)e>=r&&c.push({s:e,d:0});if(n.median)for(let e=Math.ceil(r/22)*22+11;e<t.s1;e+=22){let t=i(e);a.color(wp),a.primAt(pf,-9,Lt+.1,t,.03,.2,.05),Op(a,-9,Lt+.13,t+.027,.09,.12,1,Sp),Op(a,-9,Lt+.13,t-.027,.09,.12,-1,xp)}if(n.rail)for(let e=Math.ceil(Math.max(n.railA+14,r)/12)*12;e<Math.min(n.railB-14,t.s1);e+=12){let t=i(e);for(let e of[1,-1]){let n=(e>0?zt:L(zt))+e*.16;a.color(wp),a.primAt(pf,n,vf+.05,t,.025,.14,.04),Op(a,n,vf+.08,t+e*.021,.07,.06,e,xp)}}if(n.verge)for(let e of n.delineators){let t=i(e),n=zt+.85,r=L(n);s.push({s:e,d:n},{s:e,d:r,yaw:Math.PI}),Op(a,n,.9,t+.062,.05,.16,1,Cp),Op(a,r,.9,t-.062,.05,.16,-1,Cp),Op(a,n,.9,t-.062,.04,.05,-1,xp),Op(a,r,.9,t+.062,.04,.05,1,xp)}let l=jd();for(let e of n.signs){let t=l.small[e.kind],n=i(e.s),r=e.w*.5,a=e.h*.5,s=Math.cos(e.yaw),c=Math.sin(e.yaw),u=t=>e.d+t*s,d=e=>n-e*c,f=e.flipU?t.u1:t.u0,p=e.flipU?t.u0:t.u1;e.kind===`speed100`||e.kind,o.face(u(-r),e.y-a,d(-r)+0,u(r),e.y-a,d(r)+0,u(r),e.y+a,d(r)+0,u(-r),e.y+a,d(-r)+0,c,0,s,[f,t.v0,p,t.v1])}for(let e of n.hecto){let t=i(e)+.005,n=`L`+((e+12e3)/1e3).toFixed(1)+`R`,r=.075,a=11.55-n.length*r/2;for(let e of n){let n=l.glyph[e]??l.glyph[` `];o.face(a,1.45,t,a+r,1.45,t,a+r,1.6099999999999999,t,a,1.6099999999999999,t,0,0,1,[n.u0,n.v0,n.u1,n.v1]),a+=r}}if(n.phoneS!==null){let e=l.small.sos,t=i(n.phoneS);o.face(11.92,1.78,t+.1,12.28,1.78,t+.1,12.28,2.14,t+.1,11.92,2.14,t+.1,0,0,1,[e.u0,e.v0,e.u1,e.v1]),a.color(wp),a.primAt(pf,12.1,1.96,t+.08,.38,.38,.02)}c.length&&e.addInstances(Ap(),Bd(e),c,{sharedGeometry:!0,noProbe:!0,name:`furn-studs`});let u=a.build();u&&e.addBent(u,Bd(e),{name:`furn-reflectors`,noProbe:!0}),s.length&&e.addInstances(Mp(),zd(e),s,{sharedGeometry:!0,noProbe:!0,name:`furn-delineators`});let d=o.build();d&&e.addBent(d,Hd(e),{name:`furn-signs`,noProbe:!0})}var Pp=[{name:`furniture-barriers`,build:qf},{name:`furniture-rails`,build:Jf},{name:`furniture-lamps`,build:bp},{name:`furniture-gantry`,build:uf},{name:`furniture-small`,build:Np}],Y={uTime:{value:0},uViewH:{value:1080},uFlash:{value:{x:0,y:.2,z:-1,w:0}},uFlashGlobal:{value:0},uGlow:{value:new w(.05,.034,.024)},uFill:{value:new w(.62,.74,1).multiplyScalar(.5)},uRim:{value:new w(1,.68,.45).multiplyScalar(2.4)},uSpill:{value:.07}};function Fp(e){(e>Y.uTime.value||e<Y.uTime.value-5)&&(Y.uTime.value=e)}var Ip=e=>e*e*(3-2*e);function Lp(e,t,n=0){let r=Math.floor(e),i=Math.floor(t),a=Ip(e-r),o=Ip(t-i),s=n*7919,c=lt(r+s,i),l=lt(r+1+s,i),u=lt(r+s,i+1),d=lt(r+1+s,i+1);return c+(l-c)*a+(u-c)*o+(c-l-u+d)*a*o}function Rp(e,t,n=0){return Lp(e,t,n)*.57+Lp(e*2.03,t*2.03,n+1)*.29+Lp(e*4.1,t*4.1,n+2)*.14}var zp=`
float bdHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float bdHash3(vec3 p) { return bdHash(p.xy + p.z * 17.17); }
`,Bp=`
uniform vec3 fogColor;
uniform float fogDensity;
float bdFogFactor(float dist, float scale) {
  float k = fogDensity * scale * dist;
  return 1.0 - exp(-k * k);
}
`,Vp=`
float bdCityWeight(float az) {
  // az = 0 towards -Z (city), + towards +X. Main downtown glow, two satellite glows, dark behind.
  float w = 0.16 + 0.84 * exp(-az * az / 0.55) + 0.38 * exp(-pow(abs(az - 1.05), 2.0) / 0.12) + 0.28 * exp(-pow(abs(az + 1.35), 2.0) / 0.1);
  return w;
}
`,Hp=`
const vec3 BD_SODIUM = vec3(1.0, 0.5, 0.22);
${Vp}
vec3 bdSkyBase(vec3 dir, float az) {
  float el = max(dir.y, 0.0);
  float cw = bdCityWeight(az);
  vec3 zenith = vec3(0.0085, 0.0094, 0.0118);
  vec3 horizon = vec3(0.021, 0.0205, 0.022);
  vec3 c = mix(horizon, zenith, pow(smoothstep(0.0, 1.0, el), 0.5));
  vec3 glow = vec3(1.0, 0.6, 0.36);
  c += glow * cw * (0.075 * exp(-el / 0.075) + 0.042 * exp(-el / 0.38));
  // Light dome over downtown.
  float dome = max(cw - 0.45, 0.0);
  c += glow * dome * dome * 0.09 * exp(-el / 0.14);
  return c;
}
/** Cloud density (0..1) of the overcast layer seen in direction dir (dir.y > 0). */
float bdClouds(vec3 dir, out float detail) {
  float y = max(dir.y, 0.035);
  vec2 p = dir.xz / y;
  vec2 wind = vec2(0.0045, 0.0021) * uTime;
  float n1 = texture2D(uCloud, p * 0.085 + wind).r;
  float n2 = texture2D(uCloud, p * 0.23 - wind * 1.7 + 0.37).r;
  float n3 = texture2D(uCloud, p * 0.61 + wind * 2.6 + 0.71).r;
  detail = n3;
  float d = n1 * 0.6 + n2 * 0.3 + n3 * 0.1;
  return smoothstep(0.3, 0.72, d);
}
vec3 bdSky(vec3 dir, out float cloud) {
  float az = atan(dir.x, -dir.z);
  vec3 base = bdSkyBase(dir, az);
  float detail;
  float c = bdClouds(dir, detail);
  float el = max(dir.y, 0.0);
  // Structure fades into haze towards the horizon (also hides projection stretching).
  float vis = smoothstep(0.015, 0.22, el);
  float cw = bdCityWeight(az);
  // Thick cloud bellies catch city light from below; thin gaps show the darker upper deck.
  float lit = mix(1.0, 0.28 + 1.45 * c, vis);
  vec3 col = base * lit;
  col += vec3(1.0, 0.6, 0.36) * cw * 0.06 * c * c * vis * exp(-el / 0.5);
  col *= mix(1.0, 0.8 + 0.4 * detail, vis * 0.7);
  cloud = mix(0.6, c, vis);
  // Lightning inside the clouds: localised glow lighting the cloud structure + small global lift.
  float fw = uFlash.w;
  if (fw > 0.0) {
    vec3 fd = normalize(vec3(uFlash.x, uFlash.y, uFlash.z));
    float ca = dot(dir, fd);
    float g = exp((ca - 1.0) * 9.0) * 1.0 + exp((ca - 1.0) * 2.2) * 0.2;
    col += vec3(0.62, 0.68, 0.9) * fw * g * (0.25 + 1.9 * cloud * cloud) * 0.55;
  }
  col += vec3(0.5, 0.55, 0.72) * uFlashGlobal * 0.026 * (0.4 + cloud);
  return col;
}
`,Up=null;function Wp(){return Up||(Up=new oe(1,1,1),Up.translate(0,.5,0)),Up}var Gp=null;function Kp(){return Gp||(Gp=new v(1,1,1,20,1,!1),Gp.translate(0,.5,0)),Gp}var qp=null;function Jp(){return qp||(qp=new v(1,1,1,10,1,!0),qp.rotateX(Math.PI/2)),qp}new T;var Yp=`
#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
  vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
  vColor *= color;
#elif defined( USE_COLOR )
  vColor.rgb *= color;
#endif`;function Xp(e,t){let n=e.onBeforeCompile;e.onBeforeCompile=(t,r)=>{t.vertexShader=t.vertexShader.replace(`#include <color_vertex>`,Yp),n.call(e,t,r)};let r=e.customProgramCacheKey;return e.customProgramCacheKey=()=>r.call(e)+`|bdFix:`+t,e.needsUpdate=!0,e}function Zp(e,t,n=1,r=!1){let i=e.onBeforeCompile;e.onBeforeCompile=(t,a)=>{i.call(e,t,a),t.uniforms.uBdFill=Y.uFill,t.uniforms.uBdRim=Y.uRim,t.uniforms.uBdSpill=Y.uSpill,t.fragmentShader=t.fragmentShader.replace(`#include <common>`,`#include <common>
uniform vec3 uBdFill;
uniform vec3 uBdRim;
uniform float uBdSpill;
${Vp}
${r===!0?zp+$p:r===`ground`?zp+Qp:``}`),r===`ground`&&(t.fragmentShader=t.fragmentShader.replace(`#include <color_fragment>`,`#include <color_fragment>
  vec2 bdQ = vNsWorldPos.xz + vec2(0.8, -0.6) * vNsWorldPos.y;
  float bdG1 = bdN2(bdQ * 0.27);
  float bdG2 = bdN2(bdQ * 1.05 + 7.0);
  float bdG3 = bdN2(bdQ * 3.9 + 3.0);
  float bdUpG = clamp(vNsUp, 0.0, 1.0);
  float bdPud = smoothstep(0.74, 0.8, bdN2(bdQ * 0.16 + 31.0) * 0.75 + (1.0 - bdG2) * 0.25) * smoothstep(0.95, 0.995, bdUpG);
  float bdTone = (0.35 + 1.2 * bdG1) * (0.4 + 1.25 * bdG2 * bdG2) * (0.65 + 0.7 * bdG3);
  vec3 bdTint = mix(vec3(0.8, 1.1, 0.7), vec3(1.22, 1.0, 0.66), smoothstep(0.6, 0.9, bdG1 * 0.7 + bdG3 * 0.3));
  bdTint = mix(bdTint, vec3(1.15, 0.92, 0.78), smoothstep(0.6, 0.2, bdG2) * 0.45);
  // Asphalt (frontage roads: neutral / bluish vertex colour) keeps only a mild mottle.
  float bdVeg = smoothstep(0.0, 0.3, (vColor.g - vColor.b) / max(vColor.g, 1e-3));
  bdTone = mix(0.8 + 0.4 * bdG3, bdTone, bdVeg);
  bdTint = mix(vec3(1.0), bdTint, bdVeg);
  diffuseColor.rgb *= bdTone * bdTint * (1.0 - 0.55 * bdPud);`).replace(`#include <normal_fragment_maps>`,`#include <normal_fragment_maps>
  {
    float bdFw = length(fwidth(vNsWorldPos));
    float bdNear = (1.0 - smoothstep(0.05, 0.2, bdFw)) * (1.0 - bdPud);
    if (bdNear > 0.0) {
      vec2 q = bdQ * 7.5;
      vec3 j = vec3(bdN2(q) - 0.5, 0.0, bdN2(q + 17.0) - 0.5);
      normal = normalize(normal + (viewMatrix * vec4(j, 0.0)).xyz * 0.9 * bdNear);
    }
  }`).replace(`#include <lights_fragment_begin>`,`material.roughness = mix(clamp(material.roughness + 0.3 * bdG2 - 0.05, 0.0, 1.0), 0.5, bdPud);
#include <lights_fragment_begin>`)),r===!0&&(t.fragmentShader=t.fragmentShader.replace(`#include <color_fragment>`,`#include <color_fragment>
  float bdLeafA = bdVN3(vNsWorldPos * 0.85);
  float bdLeafB = bdVN3(vNsWorldPos * 2.7 + 11.0);
  diffuseColor.rgb *= (0.35 + 1.05 * bdLeafA) * (0.6 + 0.8 * bdLeafB);`).replace(`#include <normal_fragment_maps>`,`#include <normal_fragment_maps>
  {
    float bdFw = length(fwidth(vNsWorldPos));
    float bdNear = 1.0 - smoothstep(0.04, 0.16, bdFw);
    if (bdNear > 0.0) {
      vec3 q = vNsWorldPos * 4.3;
      vec3 j = vec3(bdVN3(q), bdVN3(q + 17.0), bdVN3(q + 31.0)) - 0.5;
      normal = normalize(normal + (viewMatrix * vec4(j, 0.0)).xyz * 1.6 * bdNear);
    }
  }`)),t.fragmentShader=t.fragmentShader.replace(`#include <lights_fragment_end>`,`#ifdef RE_Direct
{
  vec3 bdNw = inverseTransformDirection(geometryNormal, viewMatrix);
  vec3 bdVw = normalize(vNsWorldPos - cameraPosition);
  float bdUp = clamp(bdNw.y * 0.5 + 0.5, 0.0, 1.0);
  float bdCw = bdCityWeight(atan(bdVw.x, -bdVw.z));
  vec3 bdIrr = uBdFill * (0.22 + 0.78 * bdUp * bdUp) * (0.75 + 0.3 * bdCw);
  float bdRim = pow(1.0 - clamp(dot(bdNw, -bdVw), 0.0, 1.0), 3.0) * smoothstep(-0.4, 0.3, bdNw.y + 0.15);
  bdIrr += uBdRim * bdRim * bdCw;
  reflectedLight.indirectDiffuse += bdIrr * BRDF_Lambert(material.diffuseColor) * ${n.toFixed(3)};
  reflectedLight.indirectSpecular += uBdRim * bdRim * bdCw * 0.012 * (1.0 - material.roughness) * ${n.toFixed(3)};
  vec3 bdHv = vNsWorldPos - uHeadPos;
  float bdHr2 = dot(bdHv, bdHv);
  float bdHr = sqrt(bdHr2);
  vec3 bdHl = bdHv / max(bdHr, 1e-3);
  float bdHc = dot(bdHl, uHeadDir);
  float bdWide = smoothstep(-0.15, 0.65, bdHc) * (1.0 - 0.8 * smoothstep(uHeadCone.y, uHeadCone.x, bdHc));
  float bdRange = 1.0 - smoothstep(22.0, 50.0, bdHr);
  if (bdWide * bdRange > 0.0) {
    IncidentLight bdL;
    bdL.direction = normalize((viewMatrix * vec4(-bdHl, 0.0)).xyz);
    bdL.color = uHeadColor * (uBdSpill * bdWide * bdRange / (bdHr2 + 6.0));
    bdL.visible = true;
    RE_Direct(bdL, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
  }
}
#endif
#include <lights_fragment_end>`)};let a=e.customProgramCacheKey;return e.customProgramCacheKey=()=>a.call(e)+`|bdFill:`+t,e.needsUpdate=!0,e}var Qp=`
float bdN2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 i0 = mod(i, 256.0);
  vec2 i1 = mod(i + 1.0, 256.0);
  return mix(mix(bdHash(i0), bdHash(vec2(i1.x, i0.y)), f.x), mix(bdHash(vec2(i0.x, i1.y)), bdHash(i1), f.x), f.y);
}
`,$p=`
float bdVN3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = mix(bdHash3(i), bdHash3(i + vec3(1.0, 0.0, 0.0)), f.x);
  float b = mix(bdHash3(i + vec3(0.0, 1.0, 0.0)), bdHash3(i + vec3(1.0, 1.0, 0.0)), f.x);
  float c = mix(bdHash3(i + vec3(0.0, 0.0, 1.0)), bdHash3(i + vec3(1.0, 0.0, 1.0)), f.x);
  float d = mix(bdHash3(i + vec3(0.0, 1.0, 1.0)), bdHash3(i + vec3(1.0, 1.0, 1.0)), f.x);
  return mix(mix(a, b, f.y), mix(c, d, f.y), f.z);
}
`,em={x:0,y:0,z:0,valid:!1},tm=950,nm=500,rm=620;function im(e){let t=[];for(let n of e.group.children){if(n.userData.bdCull||!/^bd/.test(n.name))continue;n.userData.bdCull=!0;let e=n,r=null;if(e.isInstancedMesh){let t=e;t.computeBoundingBox(),r=t.boundingBox}else e.geometry&&(e.geometry.boundingBox||e.geometry.computeBoundingBox(),r=e.geometry.boundingBox);if(!r)continue;let i=/Lights|Points|Plumes/.test(n.name)?tm:/CityBlocks|Billboards/.test(n.name)?rm:nm;t.push({o:n,box:r.clone().applyMatrix4(n.matrixWorld),far:i})}t.length&&e.onUpdate(()=>{if(em.valid){am.set(em.x,em.y,em.z);for(let e of t)e.o.visible=e.box.distanceToPoint(am)<e.far}})}var am=new T,om=4096,sm=120*Math.PI/180,cm=9*Math.PI/180;function lm(e=7){let t=st(e),n=()=>t(),r=new Uint8Array(om*256*4),a=new Uint8Array(om*256*4),o=om/(2*sm),s=256/cm,c=(e,t,n)=>Math.exp(-((e-t)*(e-t))/(n*n)),l=Math.PI/180,u=[{ch:2,R:2700,density:e=>.08+1*c(e,-6*l,16*l)+.45*c(e,38*l,9*l)+.3*c(e,-48*l,8*l),hMin:40,hMax:330,wMin:18,wMax:60,lit:.2,count:0},{ch:1,R:2100,density:e=>.18+.85*c(e,-2*l,34*l)+.4*c(e,60*l,14*l)+.35*c(e,-75*l,16*l),hMin:22,hMax:170,wMin:16,wMax:70,lit:.22,count:0},{ch:0,R:1600,density:e=>.3+.7*c(e,0,70*l),hMin:10,hMax:70,wMin:14,wMax:90,lit:.17,count:0}],d=(e,t,n)=>{e<0||e>=4096||t<0||t>=256||(r[(t*om+e)*4+n]=255)},f=(e,t,n,r,i)=>{if(e<0||e>=4096||t<0||t>=256)return;let o=(t*om+e)*4;a[o+n]=Math.max(a[o+n],Math.round(r*255)),a[o+3]=Math.round(i*255)},p=(e,t,n,r,i)=>{for(let a=Math.max(0,n);a<Math.min(256,r);a++)for(let n=Math.max(0,e);n<Math.min(om,t);n++)d(n,a,i)};for(let e of u){let t=e.R/o,r=e.R/s,i=t=>Math.atan(t/e.R)*s,a=0;for(;a<om;){let o=(a/om-.5)*2*sm,s=e.density(o);if(n()>Math.min(1,s*1.25)){a+=Math.max(2,Math.round((8+n()*40)/t));continue}let c=e.wMin+n()*(e.wMax-e.wMin)*(.6+.4*(1-Math.min(1,s))),l=Math.max(2,Math.round(c/t)),u=e.hMin+n()**(2.2-Math.min(1.2,s))*(e.hMax-e.hMin)*Math.min(1,.25+s);n()<.05*s&&(u*=1.35);let d=Math.max(2,Math.round(i(u))),m=a,h=a+l;p(m,h,0,d,e.ch);let g=d;if(u>70&&n()<.45){let t=Math.max(1,Math.round(l*(.15+n()*.2))),r=Math.round(d*(.12+n()*.3));if(p(m+t,h-t,d,d+r,e.ch),g=d+r,n()<.4&&l-t*2>3){let r=t+Math.max(1,Math.round(l*.12)),i=Math.round(d*(.05+n()*.12));p(m+r,h-r,g,g+i,e.ch),g+=i}}else if(u>40&&n()<.12){let i=Math.round(l*(.3+n()*.6)*(t/r));for(let t=0;t<l;t++)p(m+t,m+t+1,d,d+Math.round(i*t/l),e.ch);g=d+i}let _=Math.round((m+h)/2);if(u>110&&n()<.55){let t=Math.round(i(14+n()*40));p(_,_+1,g,g+t,e.ch),f(_,g+t,e.ch,1,.98),f(_,g+Math.round(t*.5),e.ch,.7,.98)}else u>90&&n()<.6&&(f(m+1,g,e.ch,.9,.98),f(h-2,g,e.ch,.9,.98));if(u>80&&n()<.3){let t=n()<.6;for(let n=m;n<h;n++)f(n,d-2,e.ch,.8,t?.935:.925)}let v=Math.max(2,Math.round(3.6/r)),y=Math.max(1,Math.round(3.5/t)),b=e.lit*(.35+n()*1.3),x=n(),S=n()<.4;for(let t=1;t<d-1;t+=v){let r=S&&n()<.1?.8:b;for(let i=m+1;i<h-1;i+=y)if(n()<r){let r=Math.min(.9,Math.max(0,x*.6+n()*.5-.1));f(i,t,e.ch,.35+n()*.65,r)}}e.count++,a=h+(n()<.55?0:Math.round(n()*14/t))}}let m=e=>{let t=new xe(e,om,256,Ie,i);return t.minFilter=Me,t.magFilter=Me,t.wrapS=Ue,t.wrapT=Ue,t.generateMipmaps=!1,t.flipY=!1,t.needsUpdate=!0,t};return{mask:m(r),windows:m(a)}}function um(e,t,n){let r=new w(.0016,.0021,.003),i=new A({name:`bdSky`,side:1,depthWrite:!1,depthTest:!1,fog:!1,uniforms:{uCloud:{value:e},uMask:{value:t},uWin:{value:n},uFogCol:{value:r},uTime:Y.uTime,uFlash:Y.uFlash,uFlashGlobal:Y.uFlashGlobal},vertexShader:`
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * viewMatrix * vec4(cameraPosition + position, 1.0);
  gl_Position = vec4(p.xy, p.w * 0.99995, p.w);
}`,fragmentShader:`
uniform sampler2D uCloud;
uniform sampler2D uMask;
uniform sampler2D uWin;
uniform vec3 uFogCol;
uniform float uTime;
uniform vec4 uFlash;
uniform float uFlashGlobal;
varying vec3 vDir;
${zp}
${Hp}
const float SKY_AZ = ${sm.toFixed(5)};
const float SKY_EL = ${cm.toFixed(5)};
const vec2 SKY_RES = vec2(${om.toFixed(1)}, ${256 .toFixed(1)});
vec3 bdWinColor(float code, vec2 texel) {
  if (code > 0.955) {
    float ph = bdHash(texel);
    float t = fract(uTime / 1.6 + ph);
    float b = 0.06 + 0.94 * smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.2, 0.38, t));
    return vec3(1.0, 0.08, 0.04) * 3.4 * b;
  }
  if (code > 0.915) return code > 0.93 ? vec3(0.75, 0.88, 1.0) * 1.3 : vec3(1.0, 0.78, 0.5) * 1.3;
  vec3 warm = vec3(1.0, 0.58, 0.28);
  vec3 neutral = vec3(1.0, 0.82, 0.62);
  vec3 cool = vec3(0.68, 0.8, 1.0);
  vec3 c = code < 0.5 ? mix(warm, neutral, code * 2.0) : mix(neutral, cool, (code - 0.5) / 0.4);
  float h = bdHash(texel + 7.1);
  if (h < 0.05) c *= 0.65 + 0.35 * sin(uTime * (0.25 + h * 6.0) + h * 300.0);
  return c;
}
void main() {
  vec3 dir = normalize(vDir);
  float cloud;
  vec3 col = bdSky(dir, cloud);
  float el = asin(clamp(dir.y, -1.0, 1.0));
  float az = atan(dir.x, -dir.z);
  // Low haze band: the sky right above the horizon is glowing mist.
  vec3 haze = bdSkyBase(vec3(dir.x, 0.012, dir.z), az) * 1.05 + vec3(0.5, 0.55, 0.72) * uFlashGlobal * 0.02;
  if (el < SKY_EL && abs(az) < SKY_AZ) {
    vec2 uv = vec2(az / (2.0 * SKY_AZ) + 0.5, max(el, 0.0) / SKY_EL);
    vec4 m = texture2D(uMask, uv);
    vec4 w = texture2D(uWin, uv);
    vec2 texel = floor(uv * SKY_RES);
    vec3 wc = bdWinColor(w.a, texel);
    float edge = smoothstep(SKY_AZ, SKY_AZ * 0.9, abs(az));
    // Height-dependent haze: bases dissolve, tops stand out; farther layers are more hazed.
    float lowH = 1.0 - smoothstep(0.0, 0.028, el);
    vec3 sil = vec3(0.0035, 0.0038, 0.0048);
    float hz;
    // far
    hz = mix(0.62, 1.0, lowH);
    col = mix(col, mix(sil, haze, hz) + wc * w.b * 2.6 * (1.0 - hz * 0.8), m.b * edge);
    // mid
    hz = mix(0.42, 1.0, lowH * 0.9);
    col = mix(col, mix(sil, haze, hz) + wc * w.g * 2.8 * (1.0 - hz * 0.75), m.g * edge);
    // near
    hz = mix(0.24, 0.96, lowH * 0.85);
    col = mix(col, mix(sil, haze * 0.92, hz) + wc * w.r * 3.0 * (1.0 - hz * 0.7), m.r * edge);
  }
  // Below the horizon: blend into the fog colour so the horizon line disappears into mist.
  float below = smoothstep(0.004, -0.02, el);
  col = mix(col, uFogCol, below);
  gl_FragColor = vec4(col, 1.0);
}`}),a=new re(400,64,40),o=new te(a,i);return o.name=`bdSkyDome`,o.frustumCulled=!1,o.renderOrder=-1e3,o.matrixAutoUpdate=!1,o.layers.set(nt.DEFAULT),{mesh:o,material:i,fogColor:r}}var dm={city:`BD_CITY`,warehouse:`BD_WAREHOUSE`,container:`BD_CONTAINER`,tank:`BD_TANK`,plain:`BD_PLAIN`,car:`BD_CAR`};function fm(e,t){return e.materials.cached(t.key,()=>{let n=(t,n)=>t?e.materials.texture(t,{srgb:n}):null,r=n(t.albedo,!0),i=n(t.normal,!1),a=n(t.rough,!1),o=new fe({name:t.key,color:new w(t.color??16777215),roughness:t.roughness??.85,metalness:t.metalness??0}),s=(t.tile??4).toFixed(3),c=dm[t.mode];return o.onBeforeCompile=e=>{e.uniforms.uBdAlbedo={value:r},e.uniforms.uBdNormal={value:i},e.uniforms.uBdRough={value:a},e.uniforms.uTime=Y.uTime,e.uniforms.uBdFlash=Y.uFlashGlobal;let n=`#define ${c}\n${r?`#define BD_ALBEDO
`:``}${i?`#define BD_NORMAL
`:``}${a?`#define BD_ROUGH
`:``}${t.cylinder?`#define BD_CYL
`:``}#define BD_TILE ${s}\n`;e.vertexShader=e.vertexShader.replace(`#include <color_vertex>`,Yp).replace(`#include <common>`,`#include <common>
${n}
${zp}
varying vec3 vBdLocal;
flat varying vec3 vBdScale;
varying vec3 vBdN;
flat varying float vBdSeed;
#ifdef BD_CITY
varying vec3 vBdCam;
#endif
#ifdef BD_CAR
attribute float bdPart;
varying float vBdPart;
#endif`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
#ifdef BD_CAR
  vBdPart = bdPart;
#endif
#ifdef USE_INSTANCING
  vBdScale = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
  vBdSeed = bdHash(mod(floor(instanceMatrix[3].xz * 0.5), 4096.0) + 0.37);
#else
  vBdScale = vec3(1.0);
  vBdSeed = 0.5;
#endif
  vBdLocal = position * vBdScale;
  vBdN = normal;
#ifdef BD_CITY
  // Camera in the instance's scaled local frame (interior mapping of close windows).
  #ifdef USE_INSTANCING
    vBdCam = (inverse(modelMatrix * instanceMatrix) * vec4(cameraPosition, 1.0)).xyz * vBdScale;
  #else
    vBdCam = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  #endif
#endif`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
${n}
${zp}
uniform sampler2D uBdAlbedo;
uniform sampler2D uBdNormal;
uniform sampler2D uBdRough;
uniform float uTime;
uniform float uBdFlash;
#ifdef BD_CAR
varying float vBdPart;
#endif
varying vec3 vBdLocal;
flat varying vec3 vBdScale;
varying vec3 vBdN;
flat varying float vBdSeed;
#ifdef BD_CITY
varying vec3 vBdCam;
// Close-range room behind a lit window (interior mapping): ray from the glass into a box room
// (cell width × floor height × depth), shaded ceiling with light rows / a lamp, darker floor,
// walls with a falloff, furniture / plant silhouettes on a plane in front of the back wall,
// curtains or blinds on the glass. Returns radiance relative to the window's tenant intensity.
vec3 bdRoom(vec3 rd, vec3 nrm, float u, float v, float u0, float bw, float v0, float fh, vec2 g, float h, float office, float blind) {
  float du, dw;
  if (abs(nrm.x) > 0.5) { du = rd.z; dw = -rd.x * sign(nrm.x); } else { du = rd.x; dw = -rd.z * sign(nrm.z); }
  float dv = rd.y;
  dw = max(dw, 1e-4);
  float D = 3.5 + 3.0 * fract(h * 3.1);
  float tB = D / dw;
  float tU = du > 1e-5 ? (u0 + bw - u) / du : (du < -1e-5 ? (u0 - u) / du : 1e9);
  float tV = dv > 1e-5 ? (v0 + fh - v) / dv : (dv < -1e-5 ? (v0 - v) / dv : 1e9);
  float t = min(tB, min(tU, tV));
  vec3 hp = vec3((u + du * t - u0) / bw, (v + dv * t - v0) / fh, dw * t / D);
  // Wall / ceiling / floor shading (room lit from the ceiling).
  vec3 col;
  float ceilL;
  if (t == tV && dv > 0.0) {
    // Ceiling: office light rows across the depth, or one lamp in the middle of a home.
    float rows = office > 0.5
      ? smoothstep(0.03, 0.0, abs(fract(hp.z * 2.0 + 0.25) - 0.5) - 0.07) * smoothstep(0.08, 0.14, hp.x) * smoothstep(0.92, 0.86, hp.x)
      : exp(-(pow(abs((hp.x - 0.5) * 3.0), 2.0) + pow(abs((hp.z - 0.45) * 4.0), 2.0)));
    col = vec3(0.32 + 3.2 * rows);
  } else if (t == tV) {
    col = vec3(0.09 + 0.05 * hp.z);
  } else if (t == tB) {
    col = vec3(0.32 + 0.5 * hp.y * hp.y);
  } else {
    col = vec3((0.24 + 0.42 * hp.y * hp.y) * (1.0 - 0.35 * hp.z));
  }
  // A darker band near the floor (skirting / shadow), and some colour on the walls.
  col *= mix(vec3(1.0), vec3(1.0, 0.92, 0.82) * (0.8 + 0.4 * fract(h * 13.7)), step(t, tU) * step(tB, t));
  // Furniture plane 0.8 m in front of the back wall: a cabinet / sofa / desk block, sometimes a plant.
  float zf = max(D - 0.8, 0.5);
  float tf = zf / dw;
  if (tf < t) {
    vec2 q = vec2((u + du * tf - u0) / bw, (v + dv * tf - v0) / fh);
    float a0 = 0.08 + 0.4 * fract(h * 5.3);
    float fh0 = office > 0.5 ? 0.27 : 0.2 + 0.18 * fract(h * 9.1);
    float blk = step(a0, q.x) * step(q.x, a0 + 0.3 + 0.25 * fract(h * 2.9)) * step(0.0, q.y) * step(q.y, fh0);
    vec2 pc = vec2(fract(h * 17.0) < 0.5 ? 0.82 : 0.14, 0.42);
    float plant = step(0.55, fract(h * 23.0)) * (step(length((q - pc) * vec2(1.6, 1.0)), 0.13) + step(abs(q.x - pc.x), 0.02) * step(q.y, pc.y) );
    col = mix(col, vec3(0.05), clamp(blk + plant, 0.0, 1.0));
  }
  // On the glass: curtains (homes) or venetian blind slats (offices) where the blind is down.
  float fx = g.x;
  float fy = g.y;
  if (office < 0.5 && fract(h * 41.0) < 0.55) {
    float cw = 0.12 + 0.2 * fract(h * 29.0);
    float cur = smoothstep(cw, cw - 0.03, fx) + smoothstep(1.0 - cw, 1.0 - cw + 0.03, fx);
    vec3 cc = fract(h * 31.0) < 0.5 ? vec3(1.0, 0.8, 0.6) : vec3(0.85, 0.85, 0.8);
    col = mix(col, cc * (0.3 + 0.06 * sin(fx * 40.0)) * (0.7 + 0.3 * fy), clamp(cur, 0.0, 1.0));
  }
  if (blind > 0.0) {
    float slat = 0.5 + 0.5 * sin(fy * 140.0);
    col = mix(col, vec3(0.28 + 0.2 * slat), blind);
  }
  return col;
}
#endif
// Integral of the periodic pulse [lo, hi] in fract(x); bdPulse = its exact box-filtered average over width w.
float bdPulseI(float x, float lo, float hi) { return floor(x) * (hi - lo) + clamp(fract(x), lo, hi) - lo; }
float bdPulse(float x, float w, float lo, float hi) { return clamp((bdPulseI(x + 0.5 * w, lo, hi) - bdPulseI(x - 0.5 * w, lo, hi)) / w, 0.0, 1.0); }
// Box-filtered coverage of the interval [a, b].
float bdBand(float x, float w, float a, float b) { return clamp((min(x + 0.5 * w, b) - max(x - 0.5 * w, a)) / w, 0.0, 1.0); }
float fwV0(float v) { return max(fwidth(v), 1e-4); }
vec3 bdPalette(float h) {
  // Muted architectural / industrial paint colours (linear).
  if (h < 0.2) return vec3(0.55, 0.53, 0.5);
  if (h < 0.35) return vec3(0.5, 0.42, 0.34);
  if (h < 0.5) return vec3(0.36, 0.38, 0.4);
  if (h < 0.62) return vec3(0.62, 0.58, 0.52);
  if (h < 0.75) return vec3(0.3, 0.3, 0.31);
  if (h < 0.87) return vec3(0.46, 0.4, 0.38);
  return vec3(0.42, 0.46, 0.5);
}
vec3 bdContainer(float h) {
  if (h < 0.18) return vec3(0.34, 0.05, 0.03);
  if (h < 0.33) return vec3(0.04, 0.12, 0.3);
  if (h < 0.45) return vec3(0.05, 0.2, 0.09);
  if (h < 0.56) return vec3(0.5, 0.2, 0.03);
  if (h < 0.66) return vec3(0.42, 0.42, 0.4);
  if (h < 0.76) return vec3(0.18, 0.04, 0.05);
  if (h < 0.86) return vec3(0.06, 0.24, 0.3);
  return vec3(0.16, 0.16, 0.17);
}`).replace(`#include <map_fragment>`,`
vec3 bdN = normalize(vBdN);
float bdFaceU, bdFaceW, bdFace;
#ifdef BD_CYL
  bdFaceU = (atan(vBdLocal.x / vBdScale.x, vBdLocal.z / vBdScale.z) + 3.14159) * vBdScale.x;
  bdFaceW = 6.2832 * vBdScale.x;
  bdFace = 0.0;
#else
  if (abs(bdN.x) > 0.5) { bdFaceU = vBdLocal.z + vBdScale.z * 0.5; bdFaceW = vBdScale.z; bdFace = bdN.x > 0.0 ? 0.0 : 1.0; }
  else { bdFaceU = vBdLocal.x + vBdScale.x * 0.5; bdFaceW = vBdScale.x; bdFace = bdN.z > 0.0 ? 2.0 : 3.0; }
#endif
float bdV = vBdLocal.y;
float bdTop = step(0.5, abs(bdN.y));
vec2 bdUV = bdTop > 0.5 ? vBdLocal.xz : vec2(bdFaceU, bdV);
vec3 bdEmit = vec3(0.0);
float bdGlass = 0.0;
float bdSd = vBdSeed;
#ifdef BD_ALBEDO
  diffuseColor.rgb *= texture2D(uBdAlbedo, bdUV / BD_TILE).rgb;
#endif
#if defined(BD_CITY)
  diffuseColor.rgb *= bdPalette(fract(bdSd * 3.71));
  float H = vBdScale.y;
  // Building code packed in the cm of the height (city.ts packHeight): kind * 4 + style.
  float bdCode = floor(fract(H * 10.0) * 16.0);
  float kind = floor(bdCode / 4.0);
  float style = mod(bdCode, 4.0);
  if ((H < 11.0 && kind != 1.0) || kind == 2.0) style = 4.0;
  float fwV = max(fwidth(bdV), 1e-4);
  if (bdTop < 0.5) {
    float fh = style == 3.0 ? 3.0 : ((style == 1.0 || style == 2.0) ? 3.9 : 3.1 + fract(bdSd * 3.7) * 0.45);
    float bw0 = style == 2.0 ? 1.5 : (style == 1.0 ? 1.8 : (style == 3.0 ? 3.0 + fract(bdSd * 5.3) * 0.7 : 2.7 + fract(bdSd * 5.3) * 1.2));
    if (style == 4.0) { fh = H; bw0 = 6.5 + fract(bdSd * 5.3) * 2.0; }
    float fwid = max(bdFaceW - 1.0, 0.5);
    float nb = max(1.0, floor(fwid / bw0));
    float bw = fwid / nb;
    float u = bdFaceU - 0.5;
    float fwU = max(fwidth(u), 1e-4);
    float topMargin = style == 4.0 ? 0.0 : 1.2;
    float nf = max(1.0, floor((H - topMargin) / fh));
    float inF = bdBand(u, fwU, 0.0, fwid) * bdBand(bdV, fwV, 0.0, nf * fh);
    vec2 cell = vec2(u / bw, bdV / fh);
    vec2 id = floor(cell);
    vec2 f = cell - id;
    vec2 fw = max(fwidth(cell), vec2(1e-4));
    bool shop = id.y < 0.5 && kind == 0.0 && style != 2.0 && style != 4.0;
    vec2 lo = vec2(0.18, 0.3), hi = vec2(0.82, 0.86);
    if (style == 1.0) { lo = vec2(0.025, 0.36); hi = vec2(0.975, 0.92); }
    else if (style == 2.0) { lo = vec2(0.03, 0.24); hi = vec2(0.97, 0.98); }
    else if (style == 3.0) { lo = vec2(0.22, 0.26); hi = vec2(0.78, 0.84); }
    else if (style == 4.0) { lo = vec2(0.06, 0.45 / H); hi = vec2(0.94, min(0.62, 3.6 / H)); }
    if (shop) { lo = vec2(0.05, 0.12); hi = vec2(0.95, 0.86); }
    // Analytically box-filtered aperture (exact pixel-footprint average: fades to coverage, no aliasing).
    float apX = bdPulse(cell.x, fw.x, lo.x, hi.x);
    if ((style == 0.0 && bw > 3.1) || style == 3.0 || shop) apX = max(apX - bdPulse(cell.x, fw.x, 0.49, 0.51), 0.0);
    if (style == 2.0) apX = max(apX - bdPulse(cell.x * 2.0, fw.x * 2.0, 0.49, 0.51), 0.0);
    if (style == 4.0) apX = max(apX - bdPulse(cell.x * 3.0, fw.x * 3.0, 0.485, 0.515), 0.0);
    float apY = bdPulse(cell.y, fw.y, lo.y, hi.y);
    if (style == 2.0) apY = max(apY - bdPulse(cell.y, fw.y, 0.79, 0.81), 0.0);
    if (style == 4.0 || shop) { float ty = lo.y + (hi.y - lo.y) * 0.8; apY = max(apY - bdPulse(cell.y, fw.y, ty - 0.012, ty + 0.012), 0.0); }
    float ap = apX * apY * inF;
    // Recessed reveal around punched windows, floor slab edges.
    if (style == 0.0 || style == 3.0) {
      float rev = bdPulse(cell.x, fw.x, lo.x - 0.05, hi.x + 0.05) * bdPulse(cell.y, fw.y, lo.y - 0.06, hi.y + 0.03) * inF - ap;
      diffuseColor.rgb *= 1.0 - 0.55 * rev;
      diffuseColor.rgb *= 1.0 + 0.35 * bdPulse(cell.y, fw.y, 0.0, 0.07) * inF;
    }
    if (style == 2.0 || style == 1.0) diffuseColor.rgb *= mix(1.0, style == 2.0 ? 0.3 : 0.75, inF);
    // ── occupancy: building -> floor -> tenant -> window (clustered, 30-45 % lit) ──
    float bL = 0.3 + 0.15 * fract(bdSd * 11.7);
    float fl = id.y;
    float fseed = bdHash(vec2(fl * 1.37 + bdFace * 0.71, bdSd * 57.0));
    bool office = style == 1.0 || style == 2.0;
    float pf = office ? (fseed < 0.2 ? 0.95 : bL * 0.6) : clamp(bL + (fseed - 0.5) * 0.7, 0.04, 0.92);
    float bMean = office ? 0.2 * 0.95 + 0.8 * bL * 0.6 : bL;
    float tw = style == 3.0 ? 1.0 + floor(bdHash(vec2(fl * 0.91, bdSd * 13.0 + bdFace)) * 2.0) : 2.0 + floor(bdHash(vec2(fl * 0.91, bdSd * 13.0 + bdFace)) * 4.0);
    float tI0 = 1.4, tI1 = 1.9;
    if (shop) { pf = 0.6; tw = 2.0; tI0 = 1.3; tI1 = 1.3; }
    if (style == 4.0) { pf = 0.5; tw = 1.0; tI0 = 0.9; tI1 = 1.2; bMean = 0.5; }
    float tOff = floor(bdHash(vec2(fl + 0.5, bdSd * 7.0 + bdFace)) * tw);
    float tid = floor((id.x + tOff) / tw);
    float hT = bdHash(vec2(tid * 1.13 + bdFace * 31.0, fl + bdSd * 173.0));
    float tLit = step(hT, pf);
    float hc = bdHash(vec2(tid * 3.1 + bdFace, fl * 7.3 + bdSd * 11.0));
    // 2700 K / 3200 K / 4000 K interiors, a few cool-white ones.
    vec3 tc = hc < 0.3 ? vec3(1.0, 0.58, 0.29) : (hc < 0.6 ? vec3(1.0, 0.7, 0.44) : (hc < 0.86 ? vec3(1.0, 0.82, 0.63) : vec3(0.78, 0.87, 1.0)));
    if (style == 2.0) tc = mix(tc, vec3(0.86, 0.92, 1.0), 0.5);
    float tI = tI0 + tI1 * bdHash(vec2(tid + 5.0, fl + bdSd * 3.0));
    // Dark rooms with a TV: dim flickering blue (homes mostly).
    float tv = (1.0 - tLit) * step(style == 3.0 ? 0.86 : 0.965, fract(hT * 17.3)) * step(style, 3.0);
    float tvF = 0.55 + 0.25 * sin(uTime * 7.3 + tid * 4.1) * sin(uTime * 2.9 + fl) + 0.2 * sin(uTime * 17.0 + tid);
    vec3 tvC = vec3(0.32, 0.45, 1.0) * 0.7 * tvF * tv;
    float hw = bdHash(vec2(id.x * 1.7 + bdFace * 13.0, fl * 3.3 + bdSd * 29.0));
    float wOn = step(0.12, hw);
    float blind = step(0.62, fract(hw * 7.31)) * (0.25 + 0.5 * fract(hw * 3.7));
    float fy = clamp((f.y - lo.y) / (hi.y - lo.y), 0.0, 1.0);
    float fwy = fw.y / (hi.y - lo.y);
    float bm = smoothstep(1.0 - blind - fwy, 1.0 - blind + fwy, fy) * step(0.01, blind);
    float interior = (style == 4.0 || shop) ? 0.45 + 0.75 * fy * fy : 0.75 + 0.35 * fy;
    vec3 winV = tLit * wOn * tI * tc * interior * mix(1.0, 0.42, bm) + tvC;
    // Close & large on screen (≥ ~20 px per window): the room behind the glass fades in, with a lower
    // peak so colour survives the tone mapping. Mean stays close to winV (no pop when it fades).
    // Vertical size decides (faces seen at a grazing angle keep their rooms); narrow windows down to ~8 px.
    float kDet = (1.0 - smoothstep(0.04, 0.085, fw.y)) * (1.0 - smoothstep(0.08, 0.13, fw.x)) * tLit * wOn;
    if (kDet > 0.0) {
      float fx = clamp((f.x - lo.x) / (hi.x - lo.x), 0.0, 1.0);
      vec3 room = bdRoom(vBdLocal - vBdCam, bdN, u, bdV, id.x * bw, bw, id.y * fh, fh, vec2(fx, fy), hw, (office || shop || style == 4.0) ? 1.0 : 0.0, bm);
      winV = mix(winV, tI * tc * 0.8 * room + tvC, kDet);
    }
    vec3 meanC = vec3(0.96, 0.72, 0.5);
    vec3 tenV = tLit * tI * tc * 0.72 + vec3(0.32, 0.45, 1.0) * 0.38 * tv;
    vec3 flV = pf * (tI0 + 0.5 * tI1) * meanC * 0.72;
    vec3 bV = bMean * (tI0 + 0.5 * tI1) * meanC * 0.72;
    // LOD: per-window detail, then tenants, then floors fade to their averages below ~3 px.
    float kWin = 1.0 - smoothstep(0.22, 0.5, max(fw.x, fw.y));
    float kTen = 1.0 - smoothstep(0.22, 0.5, fw.x / tw);
    float kFl = 1.0 - smoothstep(0.22, 0.5, fw.y);
    vec3 val = mix(bV, mix(flV, mix(tenV, winV, kWin), kTen), kFl);
    bdEmit = val * ap + vec3(0.016, 0.015, 0.014) * ap;
    bdGlass = ap;
    // Crown light strip on some tall blocks and on setback tops.
    float hasCrown = H > 28.0 ? step(fract(bdSd * 19.3), kind == 1.0 ? 0.5 : 0.24) : 0.0;
    vec3 crownC = mix(vec3(0.75, 0.88, 1.0), vec3(1.0, 0.75, 0.45), step(0.5, fract(bdSd * 41.0)));
    bdEmit += crownC * hasCrown * bdBand(bdV, fwV, H - 1.0, H - 0.6) * 2.6;
    // Vertical corner LED strips on some office towers (0.3 m, filtered).
    if (office && H > 24.0 && fract(bdSd * 29.7) < 0.3) {
      float cs = bdBand(u, fwU, -0.42, -0.12) + bdBand(u, fwU, fwid + 0.12, fwid + 0.42);
      bdEmit += crownC * cs * bdBand(bdV, fwV, 4.0, H - 0.3) * 1.8;
    }
    // Parapet coping.
    diffuseColor.rgb *= 1.0 + 0.7 * bdBand(bdV, fwV, H - 0.22, H);
    if (style == 4.0) {
      // Lit fascia band segment above the shopfronts.
      float fu = u / fwid;
      float c0 = 0.12 + 0.4 * fract(bdSd * 17.0 + bdFace * 0.37);
      float seg = bdBand(fu, fwU / fwid, c0, c0 + 0.22 + 0.25 * fract(bdSd * 5.0));
      float band = bdBand(bdV, fwV, H - 1.6, H - 0.7) * seg * step(0.3, fract(bdSd * 23.0 + bdFace * 0.31));
      float fh2 = bdHash(vec2(bdSd, bdFace));
      vec3 fc = fh2 < 0.3 ? vec3(0.9, 0.25, 0.2) : (fh2 < 0.6 ? vec3(0.25, 0.55, 1.0) : vec3(1.0, 0.85, 0.6));
      bdEmit += fc * band * 1.1;
    }
  }
#elif defined(BD_WAREHOUSE)
  diffuseColor.rgb *= mix(vec3(0.62, 0.64, 0.66), bdPalette(fract(bdSd * 5.1)), 0.5);
  float H = vBdScale.y;
  if (bdTop < 0.5) {
    bool longSide = abs(bdN.x) > 0.5;
    float u = bdFaceU;
    if (longSide) {
      // Loading bays.
      float pitch = 7.5;
      float bid = floor((u - 3.0) / pitch);
      float bu = (u - 3.0) - bid * pitch;
      float nBays = floor((bdFaceW - 6.0) / pitch);
      float inBay = step(0.0, bid) * step(bid, nBays - 1.0) * step(0.0, bu) * step(bu, 3.8) * step(bdV, 4.3) * step(0.15, bdV);
      float hb = bdHash(vec2(bid + bdFace * 17.0, bdSd * 91.0));
      float open = step(hb, 0.38);
      vec2 bf = vec2(bu / 3.8, bdV / 4.3);
      // Open bay: lit hall seen through the door: bright under the ceiling lamps, darker floor,
      // racking uprights and a pallet stack / forklift block cutting the light.
      float fwB = max(fwidth(bu), 1e-3);
      vec3 hallC = hb < 0.6 ? vec3(1.0, 0.72, 0.42) : vec3(0.8, 0.88, 1.0);
      float hall = (0.12 + 1.15 * bf.y * bf.y) * (0.7 + 0.3 * hb);
      float fwVb = fwV0(bdV);
      // Pallet racking: uprights every 1.25 m and shelf beams every 1.1 m (the shelves hold dark goods).
      float rk = bdPulse(bu / 1.25 + hb * 3.0, fwB / 1.25, 0.0, 0.1);
      float shelf = bdPulse(bdV / 1.1 + 0.3, fwVb / 1.1, 0.0, 0.09);
      float goods = bdPulse(bdV / 1.1 + 0.3, fwVb / 1.1, 0.12, 0.75) * step(0.35, fract(floor(bu / 1.25 + hb * 3.0) * 0.37 + floor(bdV / 1.1) * 0.61 + hb));
      float rack = step(0.3, fract(hb * 5.0)) * clamp(rk * 0.85 + shelf * 0.7 + goods * 0.65, 0.0, 0.92);
      float pal = bdBand(bu, fwB, 0.4 + hb * 1.6, 1.5 + hb * 1.6) * bdBand(bdV, fwVb, 0.15, 1.1 + 0.9 * fract(hb * 7.0));
      float header = smoothstep(0.82, 0.96, bf.y) * 0.6;
      bdEmit += hallC * hall * (1.0 - rack) * (1.0 - 0.85 * pal) * (1.0 - header) * inBay * open;
      // Closed roller doors: lighter ribbed panels.
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.33, 0.34) * (0.85 + 0.15 * step(0.5, fract(bdV * 3.0))), inBay * (1.0 - open));
      bdGlass = inBay * (1.0 - open) * 0.3;
      // Bay lamp above each door.
      vec2 lp = vec2(bu - 1.9, bdV - 5.1);
      float lamp = step(abs(lp.x), 0.32) * step(abs(lp.y), 0.14) * step(0.0, bid) * step(bid, nBays - 1.0);
      bdEmit += vec3(1.0, 0.92, 0.8) * lamp * 9.0 * step(0.25, hb);
      // Wall-wash below the bay lamps.
      float wash = exp(-pow(abs((bu - 1.9) / 2.4), 2.0)) * smoothstep(5.3, 4.4, bdV) * step(0.0, bid) * step(bid, nBays - 1.0) * step(0.25, hb);
      diffuseColor.rgb += vec3(0.0);
      bdEmit += vec3(1.0, 0.9, 0.75) * wash * 0.045 * (1.0 - inBay);
    }
    // Clerestory band of translucent polycarbonate panels: mullions every 1.2 m and a transom,
    // light from the high-bay lamps inside (hot spots, warm or cool per bay), dirt streaks, racking /
    // crane beams occluding parts of it; dark bays show only a faint spill from their neighbours.
    float fwU = max(fwidth(u), 1e-3);
    float fwV = fwV0(bdV);
    float y0 = H - 2.6;
    float cl = bdBand(bdV, fwV, y0, H - 1.5) * bdBand(u, fwU, 1.5, bdFaceW - 1.5);
    if (cl > 0.0) {
      float seg = floor(u / 6.0);
      float cs = bdHash(vec2(seg + bdFace * 9.0, bdSd * 33.0));
      float lit = step(cs, 0.42);
      float yy = clamp((bdV - y0) / 1.1, 0.0, 1.0);
      vec3 tint = fract(cs * 7.3) < 0.55 ? vec3(1.0, 0.8, 0.55) : vec3(0.74, 0.84, 1.0);
      float lu = (fract(u / 6.0) - 0.5) * 6.0;
      float hot = exp(-lu * lu / 2.2) * (0.55 + 0.45 * yy);
      float pid = floor(u / 1.2);
      float ph = bdHash(vec2(pid + bdFace * 3.0, bdSd * 71.0));
      float kP = 1.0 - smoothstep(0.25, 0.6, fwU / 1.2);
      // Per-panel translucency / dirt (fades to its mean when panels get small on screen).
      float dirt = mix(0.72, (0.5 + 0.45 * ph) * (0.65 + 0.35 * yy) * (0.85 + 0.15 * sin(u * 9.0 + ph * 6.0)), kP);
      float frame = max(bdPulse(u / 1.2, fwU / 1.2, 0.0, 0.08), bdBand(bdV, fwV, y0 + 0.5, y0 + 0.58)) * kP + 0.08 * (1.0 - kP);
      float occ = 1.0 - 0.85 * step(0.6, ph) * bdBand(bdV, fwV, y0, y0 + 0.2 + 0.5 * fract(ph * 5.0));
      float k = lit * (0.25 + 1.9 * hot) + (1.0 - lit) * 0.05;
      bdEmit += tint * k * dirt * occ * (1.0 - frame) * cl * 1.15;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2), cl * frame);
      bdGlass = max(bdGlass, cl * (1.0 - frame) * 0.6);
    }
  }
#elif defined(BD_CONTAINER)
  diffuseColor.rgb *= bdContainer(fract(bdSd * 7.77));
#elif defined(BD_CAR)
  // Parked cars: dark wet paint, glasshouse band, tyres.
  float hp = fract(bdSd * 7.77);
  vec3 paint = hp < 0.24 ? vec3(0.016) : (hp < 0.42 ? vec3(0.05, 0.052, 0.056) : (hp < 0.57 ? vec3(0.24, 0.25, 0.26) : (hp < 0.66 ? vec3(0.5, 0.5, 0.48) : (hp < 0.8 ? vec3(0.018, 0.032, 0.085) : (hp < 0.9 ? vec3(0.12, 0.014, 0.018) : vec3(0.045, 0.062, 0.052))))));
  diffuseColor.rgb = paint;
  float gy = vBdLocal.y / max(vBdScale.y, 0.01);
  bdGlass = smoothstep(0.97, 1.0, gy) * (1.0 - smoothstep(1.36, 1.39, gy)) * (1.0 - step(0.5, vBdPart));
  if (vBdPart > 0.5) diffuseColor.rgb = vec3(0.014);
  bdV = 40.0; // no ground-level street spill boost on cars
#elif defined(BD_TANK)
  diffuseColor.rgb *= mix(vec3(0.72, 0.72, 0.7), bdPalette(fract(bdSd * 2.3)), 0.35);
#endif
`).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
#ifdef BD_ROUGH
  roughnessFactor *= texture2D(uBdRough, bdUV / BD_TILE).g * 1.2;
#endif
  roughnessFactor = mix(roughnessFactor, 0.2, bdGlass);`).replace(`#include <normal_fragment_maps>`,`#include <normal_fragment_maps>
#ifdef BD_NORMAL
  {
    vec3 tn = texture2D(uBdNormal, bdUV / BD_TILE).xyz * 2.0 - 1.0;
    tn.xy *= 0.8 * (1.0 - bdGlass);
    // Screen-space cotangent frame on the box-projected uv.
    vec3 q0 = dFdx(-vViewPosition); vec3 q1 = dFdy(-vViewPosition);
    vec2 st0 = dFdx(bdUV); vec2 st1 = dFdy(bdUV);
    vec3 N = normal;
    vec3 q1perp = cross(q1, N); vec3 q0perp = cross(N, q0);
    vec3 T = q1perp * st0.x + q0perp * st1.x;
    vec3 B = q1perp * st0.y + q0perp * st1.y;
    float det = max(dot(T, T), dot(B, B));
    float sc = det == 0.0 ? 0.0 : inversesqrt(det);
    normal = normalize(T * (tn.x * sc) + B * (tn.y * sc) + N * tn.z);
  }
#endif`).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
  // City glow / street spill on the facades so silhouettes read as buildings, not holes.
  totalEmissiveRadiance += bdEmit + diffuseColor.rgb * (1.0 - bdGlass) * vec3(0.024, 0.018, 0.014) * (1.0 + 2.2 * exp(-bdV / 9.0));
  // Lightning: cold sky light on roofs and facades for a few frames.
  totalEmissiveRadiance += (diffuseColor.rgb + 0.04 * bdGlass) * vec3(0.55, 0.6, 0.8) * uBdFlash * (0.05 + 0.1 * bdTop);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.013, 0.016), bdGlass);`)},o.customProgramCacheKey=()=>`bdFacade:${t.key}`,e.materials.patchStatic(o,{wetness:t.wetness??.7})})}var pm=function(e){return e[e.Sprite=0]=`Sprite`,e[e.Pool=1]=`Pool`,e[e.Streak=2]=`Streak`,e[e.Beam=3]=`Beam`,e}({}),mm=e=>1+e%1*.99,hm=(e,t)=>(t?5:6)+(e/660%1+1)%1*.99,gm=class{pos=[];corner=[];col=[];par=[];kind=[];get count(){return this.kind.length/8}add(e,t,n,r,i,a,o,s=0,c=0,l=0,u=.6,d=0){for(let f=0;f<4;f++)this.pos.push(t,n,e),this.col.push(r,i,a),this.par.push(o,s,l,u),this.kind.push(d,c);this.corner.push(-1,-1,1,-1,1,1,-1,1)}beam(e,t,n,r,i,a,o,s,c,l,u,d=.8){let f=Math.hypot(r-e,i-t,a-n);for(let p=0;p<4;p++){let m=p>=2;this.pos.push(m?t:i,m?n:a,m?e:r),this.col.push(o,s,c),this.par.push(f,u,0,d),this.kind.push(3,l)}this.corner.push(-1,-1,1,-1,1,1,-1,1)}build(e,t=`bdPoints`){let n=this.count;if(!n)return;let r=e.spec.s0,i=new Float32Array(this.pos.length);for(let e=0;e<this.pos.length;e+=3)i[e]=this.pos[e],i[e+1]=this.pos[e+1],i[e+2]=-(this.pos[e+2]-r);let a=new S;a.setAttribute(`position`,new j(i,3)),a.setAttribute(`aCorner`,new j(new Float32Array(this.corner),2)),a.setAttribute(`aColor`,new j(new Float32Array(this.col),3)),a.setAttribute(`aParams`,new j(new Float32Array(this.par),4)),a.setAttribute(`aKind`,new j(new Float32Array(this.kind),2));let o=new Uint32Array(n*6);for(let e=0;e<n;e++){let t=e*4;o.set([t,t+1,t+2,t,t+2,t+3],e*6)}a.setIndex(new j(o,1));let s=e.addBent(a,_m(e),{bake:!1,noProbe:!0,name:t});s.frustumCulled=!1,s.renderOrder=2}};function _m(e){return e.materials.cached(`bd.points`,()=>{let e=new A({name:`bdPoints`,uniforms:C.merge([me.fog,{}]),vertexShader:vm,fragmentShader:ym,transparent:!0,depthWrite:!1,blending:2,fog:!0});return e.uniforms.uTime=Y.uTime,e.uniforms.uViewH=Y.uViewH,e})}var vm=`
attribute vec2 aCorner;
attribute vec3 aColor;
attribute vec4 aParams;
attribute vec2 aKind;
uniform float uTime;
uniform float uViewH;
varying vec2 vQ;
varying vec3 vColor;
varying float vSigma;
varying float vHalo;
varying float vHaloAmt;
varying float vKind;
varying float vFog;
varying float vStreak;
varying float vR;
${Bp}
${zp}
float bdBlink(float code, vec3 wp) {
  if (code < 0.5) return 1.0;
  if (code > 4.5) {
    // Far-road car lights: distance (m) to the nearest of 5 cars in the moving pattern.
    float dir = code < 5.995 ? 1.0 : -1.0;
    float x = fract(fract(code) / 0.99 - dir * uTime * (25.0 / ${660 .toFixed(1)}));
    float v = 0.0;
    for (int k = 0; k < 5; k++) {
      float c = (float(k) + 0.5 + 0.35 * sin(float(k) * 7.13 + dir * 1.7)) / 5.0;
      float dx = (fract(x - c + 0.5) - 0.5) * ${660 .toFixed(1)};
      v += exp(-dx * dx / 10.0);
    }
    return v;
  }
  if (code < 2.5) {
    float t = fract(uTime / 1.7 + (code - 1.0));
    return 0.04 + 0.96 * smoothstep(0.0, 0.04, t) * (1.0 - smoothstep(0.22, 0.42, t));
  }
  float ph = (code - 3.0) * 37.0;
  return 0.78 + 0.22 * sin(uTime * (0.35 + fract(ph) * 0.6) + ph) * sin(uTime * 0.13 + ph * 1.7);
}
void main() {
  float kind = aKind.x;
  float haloAmt = aKind.y;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  float size = aParams.x;
  float halo = aParams.y;
  vColor = aColor * bdBlink(aParams.z, wp.xyz);
  vKind = kind;
  vHaloAmt = haloAmt;
  vStreak = 0.0;
  vR = 1.0;
  float dist = length(wp.xyz - cameraPosition);
  vFog = 1.0 - bdFogFactor(dist, aParams.w);
  if (kind < 0.5) {
    vec4 mv = viewMatrix * wp;
    float px = max(-mv.z, 0.1) * 2.0 / (projectionMatrix[1][1] * uViewH);
    float sigma = max(size, px * 0.75);
    float energy = (size * size) / (sigma * sigma);
    float R = max(max(sigma * 3.2, halo * 2.6), px * 2.5);
    vR = R;
    vColor *= energy;
    vSigma = sigma;
    vHalo = max(halo, 1e-3);
    vQ = aCorner * R;
    mv.xy += vQ;
    gl_Position = projectionMatrix * mv;
  } else if (kind < 1.5) {
    // Ground pool: flat disc.
    vec3 p = wp.xyz + vec3(aCorner.x * halo, 0.0, aCorner.y * halo);
    vQ = aCorner;
    vSigma = 1.0;
    vHalo = 1.0;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  } else if (kind > 2.5) {
    // Light cone: corners y = +1 sit at the lamp, y = -1 at the lit ground; widened across the view.
    float t = 0.5 - 0.5 * aCorner.y;
    float rad = mix(haloAmt, halo, t);
    vec3 toC = cameraPosition - wp.xyz;
    vec3 sd = normalize(vec3(-toC.z, 0.0, toC.x) + vec3(1e-5, 0.0, 0.0));
    vQ = vec2(aCorner.x * rad, t);
    vR = rad;
    vSigma = size;
    vHalo = 1.0;
    vStreak = fract(dot(floor(wp.xz * 0.2), vec2(0.13, 0.71))) * 40.0;
    gl_Position = projectionMatrix * viewMatrix * vec4(wp.xyz + sd * aCorner.x * rad, 1.0);
  } else {
    // Water streak: lies on the water plane, stretched from the light towards the camera.
    vec2 toCam = cameraPosition.xz - wp.xz;
    float D = max(length(toCam), 1.0);
    vec2 al = toCam / D;
    vec2 ac = vec2(-al.y, al.x);
    float hl = size; // light height above water
    float hc = max(cameraPosition.y - wp.y, 0.5);
    float off = D * hl / (hl + hc);
    float len = min(off * 1.6 + 6.0, D * 0.9);
    float w = 0.9 + D * 0.0035;
    float t = aCorner.y * 0.5 + 0.5;
    vec2 xz = wp.xz + al * (off - len * 0.45 + t * len) + ac * aCorner.x * w;
    vQ = vec2(aCorner.x, aCorner.y);
    vSigma = len;
    vHalo = off;
    vStreak = (wp.x * 0.13 + wp.z * 0.07);
    gl_Position = projectionMatrix * viewMatrix * vec4(xz.x, wp.y + 0.02, xz.y, 1.0);
  }
}
`,ym=`
uniform float uTime;
varying vec2 vQ;
varying vec3 vColor;
varying float vSigma;
varying float vHalo;
varying float vHaloAmt;
varying float vKind;
varying float vFog;
varying float vStreak;
varying float vR;
void main() {
  vec3 c;
  if (vKind < 0.5) {
    float r2 = dot(vQ, vQ);
    float core = exp(-r2 / (vSigma * vSigma));
    float edge = max(0.0, 1.0 - r2 / (vR * vR));
    float halo = exp(-r2 / (vHalo * vHalo)) * vHaloAmt * edge * edge;
    c = vColor * (core + halo);
  } else if (vKind < 1.5) {
    float r2 = dot(vQ, vQ);
    float f = max(0.0, 1.0 - r2);
    c = vColor * f * f;
  } else if (vKind > 2.5) {
    // Chord length through a cone of falling rain (thicker in the middle), brightest under the lamp,
    // with faint rain streaks drifting down through it.
    float x = vQ.x / max(vR, 1e-3);
    float t = vQ.y;
    float across = sqrt(max(0.0, 1.0 - x * x));
    float along = smoothstep(0.0, 0.06, t) * (1.0 - 0.7 * t) / (0.35 + 1.6 * t);
    float rain = 0.75 + 0.25 * sin(x * 31.0 + vStreak) * sin(t * vSigma * 2.3 + uTime * 26.0 + x * 9.0 + vStreak);
    c = vColor * across * along * rain;
  } else {
    float t = vQ.y * 0.5 + 0.5;
    float across = 1.0 - vQ.x * vQ.x;
    // Ripples break the reflection into shimmering bands moving towards the viewer.
    float bands = 0.55 + 0.45 * sin(t * vSigma * 1.3 - uTime * 2.4 + vStreak) * sin(t * vSigma * 0.37 + uTime * 1.1 + vStreak * 2.0);
    float prof = smoothstep(0.0, 0.25, t) * (1.0 - smoothstep(0.55, 1.0, t));
    c = vColor * across * across * prof * bands;
  }
  gl_FragColor = vec4(c * vFog, 1.0);
}
`,bm=[`HOTEL`,`PARKING`,`24H`,`MOTEL`,`DINER`,`OPEN 24H`,`GARAGE`,`PHARMACY`,`OFFICES`,`GYM`,`LAUNDRY`,`RENTALS`,`CAR WASH`,`STORAGE`,`TAXI`,`BAR`],xm=e=>2+bm.indexOf(e),Sm=null;function Cm(){if(Sm)return Sm;let e=1024,t=1024,n=document.createElement(`canvas`);n.width=e,n.height=t;let i=n.getContext(`2d`);i&&(i.fillStyle=`#000`,i.fillRect(0,0,e,t),i.globalCompositeOperation=`lighter`,i.textAlign=`center`,i.textBaseline=`middle`,bm.forEach((e,t)=>{let n=t%2*512+256,r=Math.floor(t/2)*128+64,a=82;i.font=`700 ${a}px "Arial Narrow", Arial, Helvetica, sans-serif`;let o=i.measureText(e).width;o>430&&(a=Math.floor(a*430/o)),i.font=`700 ${a}px "Arial Narrow", Arial, Helvetica, sans-serif`,i.shadowColor=`#00ff00`,i.shadowBlur=16,i.fillStyle=`#00ff00`,i.fillText(e,n,r+3),i.fillText(e,n,r+3),i.shadowBlur=0,i.fillStyle=`#ff0000`,i.fillText(e,n,r+3)}));let a=new r(n);return a.minFilter=p,a.generateMipmaps=!0,a.anisotropy=4,a.needsUpdate=!0,Sm=a,a}function wm(e,t,n){return Math.floor(e*10)/10+(t*4+n+.5)/160}var Tm=[`HOTEL`,`OFFICES`,`HOTEL`,`MOTEL`,`PARKING`,`RENTALS`],Em=[`PHARMACY`,`PARKING`,`24H`,`DINER`,`GYM`,`BAR`,`HOTEL`,`OPEN 24H`,`LAUNDRY`],Dm=[`24H`,`MOTEL`,`DINER`,`CAR WASH`,`STORAGE`,`GARAGE`,`OPEN 24H`,`TAXI`,`PARKING`,`RENTALS`];function Om(e,t,n,r,i,a,o=.12){let s=e.spec;if(n-i*.5<s.s0+1.5||n+i*.5>s.s1-1.5||s.overpassS!==null&&Math.abs(n-s.overpassS)<i*.5+24||s.nextZone===`bridge`&&n>s.s1-130||s.prevZone===`bridge`&&n<s.s0+130)return!1;let c=Th(r);for(let e of t.fr)if((r>0?1:-1)===e.side)for(let r of[n-i*.5,n,n+i*.5]){if(Sh(r,t)<=0)continue;let n=xh(e,r,t);if(c+a*.5>n-e.half-3&&c-a*.5<n+e.half+4)return!1}return!(jh(n,r,t)>o||jh(n+i*.4,r+a*.4,t)>o||jh(n-i*.4,r-a*.4,t)>o)}function km(e,t,n,r,i){let a=Ah(t,n,e);return a=Math.min(a,Ah(t+r*.5,n+i*.5,e),Ah(t-r*.5,n-i*.5,e)),a=Math.min(a,Ah(t+r*.5,n-i*.5,e),Ah(t-r*.5,n+i*.5,e)),a-.8}var Am=(e,t)=>e>0?11+t:Ht-t,jm=[{e0:25,e1:50,h0:5,h1:9.5,ls0:20,ls1:42,gap0:18,gap1:70},{e0:56,e1:88,h0:14,h1:42,ls0:16,ls1:34,gap0:6,gap1:22},{e0:90,e1:150,h0:18,h1:70,ls0:16,ls1:32,gap0:5,gap1:18},{e0:160,e1:230,h0:22,h1:105,ls0:16,ls1:30,gap0:5,gap1:16},{e0:240,e1:300,h0:26,h1:135,ls0:18,ls1:34,gap0:4,gap1:14}];function Mm(e){let t=e.spec;if(t.zone!==`city`)return;let n=wh(t),r=()=>e.rand(),i=[],a=$m(),o=a.props,s=a.boards,c=a.pts;for(let a of[1,-1])for(let o=0;o<jm.length;o++){let s=jm[o],c=t.s0+2+r()*s.gap1;for(;c<t.s1;){let l=s.ls0+r()*(s.ls1-s.ls0),u=Math.min(s.e1-s.e0,14+r()*22),d=s.e0+r()*Math.max(0,s.e1-s.e0-u)+u*.5,f=Am(a,d),p=c+l*.5,m=s.h0+r()**1.6*(s.h1-s.h0);if(o>=2&&r()<.12&&(m*=1.5),t.index<=1&&o>=1&&o<=2&&(m*=.6),Om(e,n,p,f,l,u)){let e=o===0?0:(r()-.5)*.12,t=km(n,p,f,l,u);i.push({s:p,d:f,ls:l,ld:u,h:m+.8,yaw:e,y:t,e:d,side:a})}c+=l+s.gap0+r()*(s.gap1-s.gap0)}}let l=[],u=null,d=e=>e[Math.floor(r()*e.length)%e.length];for(let e of i){let t=e.e<125,i=-e.side,a=Math.cos(e.yaw),f=Math.sin(e.yaw),p=(t,n)=>[e.s+t*a-n*f,e.d+t*f+n*a],m=r(),h=e.h<11?0:m<.3?3:m<.55?0:m<.8?1:2,g=[];if(e.h>22&&r()<(t?.55:.2)){let t=5.2+r()*3.2;g.push({ls:e.ls,ld:e.ld,y:e.y,h:t+.8,kind:2}),g.push({ls:e.ls*(.6+r()*.25),ld:e.ld*(.58+r()*.25),y:e.y+t+.75,h:e.h-t-.75,kind:1})}else g.push({ls:e.ls,ld:e.ld,y:e.y,h:e.h,kind:0});let _=g[g.length-1];if(_.h>30&&r()<(t?.6:.3)){let e=_.h*(.55+r()*.22),t=Math.max(9,_.h-e);_.h=e,g.push({ls:_.ls*(.62+r()*.2),ld:_.ld*(.62+r()*.2),y:_.y+e-.05,h:t+.05,kind:1})}for(let n of g)if(l.push({s:e.s,d:e.d,y:n.y,yaw:e.yaw,scale:[n.ld,wm(n.h,n.kind,h),n.ls]}),h===3&&t&&n.kind!==2&&n.h>9){let t=Math.floor((n.h-1.2)/3);n.kind;for(let r=1;r<t;r++){let t=n.y+r*3-.12,a=n.ls-1.6,[s,c]=p(0,i*(n.ld*.5+.6));if(o.push({s,d:c,y:t,yaw:e.yaw,scale:[1.2,.2,a]}),[s,c]=p(0,i*(n.ld*.5+1.17)),o.push({s,d:c,y:t+.2,yaw:e.yaw,scale:[.06,.95,a]}),e.e<85){let r=n.ld-1.6;[s,c]=p(-n.ls*.5-.6,0),o.push({s,d:c,y:t,yaw:e.yaw,scale:[r,.2,1.2]}),[s,c]=p(-n.ls*.5-1.17,0),o.push({s,d:c,y:t+.2,yaw:e.yaw,scale:[r,.95,.06]})}}}let v=g[g.length-1],y=v.y+v.h;if((!u||e.h>u.h)&&(u=e),e.h>11){let n=1+Math.floor(r()*(t?4.5:3.5));for(let t=0;t<n;t++){let t=2+r()*5,n=1.5+r()*3.5,i=1.4+r()*3.2,[a,s]=p((r()-.5)*Math.max(0,v.ls-t-3),(r()-.5)*Math.max(0,v.ld-n-3));o.push({s:a,d:s,y:y-.1,yaw:e.yaw,scale:[n,i,t]})}}if(e.h>45){let e=r();for(let[t,n]of[[-.45,-.45],[.45,.45]]){let[r,i]=p(t*v.ls,n*v.ld);c.add(r,i,y+.6,12,.6,.45,.25,4,.03,mm(e+t*.5),.45)}}if(!t)continue;if(e.h>18&&r()<.32){let t=Math.min(v.ls*.75,15),n=t/4,[r,a]=p(0,i*v.ld*.25),c=e.side>0?1:-1;s.push({s:r,d:a,y:y+.9,yaw:c,scale:[t,n,xm(d(Tm))]});let l=Math.cos(c),u=Math.sin(c);o.push({s:r+l*.35,d:a+u*.35,y:y-.1,yaw:c,scale:[t*.9,1,.25]});for(let e of[-.35,.35])o.push({s:r+l*.35-e*t*u,d:a+u*.35+e*t*l,y:y-.1,yaw:c,scale:[.2,n+1,.2]})}let b=g[0];if((b.kind===2||e.h<11)&&r()<.6){let t=1+r()*.5,n=t*4;if(n<b.ls-2){let[a,o]=p((r()-.5)*(b.ls-n-2),i*(b.ld*.5+.12));s.push({s:a,d:o,y:b.y+b.h-t-.45,yaw:e.yaw+(e.side>0?Math.PI/2:-Math.PI/2),scale:[n,t,xm(d(Em))]})}}if(e.h<11&&r()<.5){let[t,a]=p(-e.ls*.5+2,i*(e.ld*.5+3.5)),c=Ah(t,a,n),l=6.5+r()*4,u=4.4,f=e.side>0?.5:-.5;o.push({s:t,d:a,y:c-.4,scale:[.45,l+.4,.45]}),o.push({s:t+Math.cos(f)*.25,d:a+Math.sin(f)*.25,y:c+l-.15,yaw:f,scale:[4.7,1.4000000000000001,.3]}),s.push({s:t,d:a,y:c+l,yaw:f,scale:[u,u/4,xm(d(Dm))]})}}if(u&&u.h>30){let e=10+r()*18,t=u.y+u.h;o.push({s:u.s,d:u.d,y:t,scale:[.5,e,.5]}),c.add(u.s,u.d,t+e+.3,12,.6,.45,.3,5,.035,mm(r()),.4),c.add(u.s,u.d,t+e*.55,10,.5,.35,.22,0,0,mm(r()),.4)}let f=(e,t,n)=>i.some(r=>Math.abs(e-r.s)<r.ls*.5+n&&Math.abs(t-r.d)<r.ld*.5+n),p=Math.floor(r()*2.6);for(let i=0;i<p;i++){let i=r()<.55?1:-1,o=t.s0+25+r()*(t.s1-t.s0-50),s=Am(i,22+r()*14);Om(e,n,o,s,14,4,.2)&&!f(o,s,9)&&lh(a,n,o,s,i,11+r()*5,r)}for(let e of i){if(e.h>11.5||r()<.35||e.e-e.ld*.5<27)continue;let t=-e.side,i=Math.floor((e.ls-3)/2.7);for(let o=0;o<i;o++){if(r()<.38)continue;let i=-e.ls*.5+2+o*2.7,s=t*(e.ld*.5+2.9),c=e.s+i*Math.cos(e.yaw)-s*Math.sin(e.yaw),l=e.d+i*Math.sin(e.yaw)+s*Math.cos(e.yaw),u=e.yaw+(r()<.75?-t:t)*Math.PI*.5+(r()-.5)*.08;a.cars.push({s:c,d:l,y:Ah(c,l,n)+.04,yaw:u,scale:[1,.95+r()*.12,.95+r()*.1]})}}if(r()<.6){let e=r()<.5?1:-1,i=t.s0+40+r()*(t.s1-t.s0-80),s=54+r()*25,[l,u,d]=r()<.45?[1,.55,.24]:[.95,.92,.85];for(let p=0;p<3;p++)for(let m=0;m<2;m++){let h=i+(p-1)*24+(r()-.5)*2,g=Am(e,s+m*22);if(t.overpassS!==null&&Math.abs(h-t.overpassS)<24||h<t.s0+3||h>t.s1-3||jh(h,g,n)>.15||f(h,g,6))continue;let _=Ah(h,g,n);o.push({s:h,d:g,y:_-.3,scale:[.22,9.3,.22]}),o.push({s:h,d:g,y:_+9-.1,scale:[1.6,.18,.5]}),c.add(h,g-.5,_+9-.2,l*26,u*26,d*26,.26,4.5,.012,0,.6),c.add(h,g+.5,_+9-.2,l*26,u*26,d*26,.26,4.5,.012,0,.6),c.add(h,g,_+.35,l*.11,u*.11,d*.11,0,13,0,0,1,pm.Pool);for(let e of m===0?[-3.2,3.2]:[])for(let i=-3;i<=3;i++){if(r()<.45)continue;let o=h+i*2.7,s=g+e;if(f(o,s,1.5)||o<t.s0+2||o>t.s1-2)continue;let c=(e>0?1:-1)*Math.PI*.5+(r()-.5)*.1;a.cars.push({s:o,d:s,y:Ah(o,s,n)+.04,yaw:c,scale:[1,.95+r()*.12,.95+r()*.1]})}}}if(l.length){let t=fm(e,{key:`bd.city`,mode:`city`,albedo:`concrete_panel_albedo.webp`,normal:`concrete_panel_normal.webp`,tile:6,roughness:.85,wetness:.55});e.addInstances(Wp(),t,l,{sharedGeometry:!0,noProbe:!0,name:`bdCityBlocks`})}uh(t,n,a,r,`props`),dh(e,a,()=>Fm(e),Pm),e.onUpdate(e=>Y.uTime.value<e&&(Y.uTime.value=e))}var Nm=null;function Pm(){return Nm||(Nm=new ae(1,1),Nm.translate(0,.5,0)),Nm}function Fm(e){return e.materials.cached(`bd.billboard`,()=>{let e=new A({name:`bdBillboard`,uniforms:C.merge([me.fog,{}]),fog:!0,vertexShader:`
${zp}
varying vec2 vUv;
flat varying float vSeed;
varying float vDist;
flat varying float vKind;
void main() {
  vUv = uv;
  vSeed = bdHash(mod(floor(instanceMatrix[3].xz), 4096.0));
  vKind = length(instanceMatrix[2].xyz);
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vDist = length(wp.xyz - cameraPosition);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`,fragmentShader:`
${Bp}
uniform float uTime;
uniform sampler2D uSign;
varying vec2 vUv;
flat varying float vSeed;
varying float vDist;
flat varying float vKind;
vec3 pal(float h) {
  if (h < 0.2) return vec3(0.9, 0.18, 0.12);
  if (h < 0.4) return vec3(0.1, 0.35, 0.95);
  if (h < 0.55) return vec3(0.95, 0.6, 0.1);
  if (h < 0.7) return vec3(0.1, 0.75, 0.6);
  if (h < 0.85) return vec3(0.7, 0.2, 0.8);
  return vec3(0.92, 0.9, 0.86);
}
vec3 signCol(float h) {
  if (h < 0.22) return vec3(1.0, 0.16, 0.1);
  if (h < 0.4) return vec3(0.2, 0.5, 1.0);
  if (h < 0.55) return vec3(1.0, 0.62, 0.22);
  if (h < 0.68) return vec3(1.0, 0.25, 0.55);
  if (h < 0.8) return vec3(0.25, 0.95, 0.85);
  return vec3(1.0, 0.93, 0.82);
}
void main() {
  vec2 uv = vUv;
  float h = vSeed;
  float fogF = bdFogFactor(vDist, 0.75);
  if (vKind > 1.5) {
    // Generic word sign from the atlas: neon / channel letters (no backing) or a lightbox panel.
    float idx = floor(vKind - 2.0 + 0.5);
    vec2 cell = vec2(mod(idx, 2.0), floor(idx / 2.0));
    vec2 cuv = vec2((cell.x + uv.x) * 0.5, 1.0 - (cell.y + 1.0 - uv.y) * 0.125);
    vec2 tx = texture2D(uSign, cuv).rg;
    vec3 sc = signCol(fract(h * 5.31));
    vec3 col;
    if (fract(h * 2.71) < 0.62) {
      if (tx.g < 0.03) discard;
      float fl = fract(h * 9.1) < 0.12 ? step(0.08, fract(sin(floor(uTime * 9.0) * 12.9898 + h * 78.2) * 43758.5)) : 1.0;
      col = sc * (tx.r * 2.4 + tx.g * 0.35) * fl;
    } else {
      float edge = step(0.012, uv.x) * step(uv.x, 0.988) * step(0.05, uv.y) * step(uv.y, 0.95);
      vec3 panel = fract(h * 3.3) < 0.5 ? vec3(0.95, 0.93, 0.88) : sc;
      // White lightboxes stay below clipping (text and tint survive the tone mapping up close).
      float pk = fract(h * 3.3) < 0.5 ? 0.62 : 1.0;
      col = mix(panel * 1.1 * pk * (0.8 + 0.3 * uv.y), sc * 0.05, tx.r) * mix(0.15, 1.0, edge);
    }
    gl_FragColor = vec4(mix(col, fogColor, fogF), 1.0);
    return;
  }
  vec3 c1 = pal(fract(h * 3.1));
  vec3 c2 = pal(fract(h * 7.7 + 0.3));
  vec3 col = mix(c1 * 0.35, c2, smoothstep(0.1, 0.95, uv.x * 0.8 + uv.y * 0.35 + 0.1 * sin(uv.y * 6.0 + h * 9.0)));
  // Abstract hero shape (disc / arc / wedge) and "copy" blocks (no lettering).
  float t = fract(h * 13.0);
  vec2 p = (uv - vec2(0.72, 0.5)) * vec2(3.2, 1.0);
  float shape = t < 0.33 ? 1.0 - smoothstep(0.36, 0.38, length(p)) : (t < 0.66 ? smoothstep(0.02, 0.0, abs(length(p) - 0.32) - 0.05) : step(abs(p.y), 0.42 - abs(p.x) * 0.5));
  col = mix(col, vec3(1.0, 0.97, 0.92), shape * 0.85);
  vec2 q = uv * vec2(1.0, 1.0);
  float blk = step(0.07, q.x) * step(q.x, 0.45) * (step(0.62, q.y) * step(q.y, 0.74) + step(0.42, q.y) * step(q.y, 0.48) * step(q.x, 0.33));
  col = mix(col, vec3(0.98), blk * 0.9);
  // Frame edge, uplight falloff.
  float edge = step(0.015, uv.x) * step(uv.x, 0.985) * step(0.03, uv.y) * step(uv.y, 0.97);
  col *= edge * (0.75 + 0.45 * (1.0 - uv.y));
  col *= 1.5;
  gl_FragColor = vec4(mix(col, fogColor, fogF), 1.0);
}`});return e.uniforms.uTime=Y.uTime,e.uniforms.uSign={value:Cm()},e})}var Im=null,Lm=null,Rm=null;function zm(){if(Im)return Im;st(77);let e=new n(1,1),t=e.getAttribute(`position`);for(let e=0;e<t.count;e++){let n=t.getX(e),r=t.getY(e),i=t.getZ(e),a=.78+ct(Math.round(n*50)*73856093^Math.round(r*50)*19349663^Math.round(i*50)*83492791)*.42;t.setXYZ(e,n*a*3.2,r*a*3.6+6.2,i*a*3.2)}e.deleteAttribute(`uv`),e.deleteAttribute(`normal`);let r=ve(e);r.computeVertexNormals();let i=new v(.18,.28,4.2,5,1,!0);return i.translate(0,2.1,0),i.deleteAttribute(`uv`),Im=Ne([r,i]).toNonIndexed(),Im}function Bm(){if(Lm)return Lm;let e=[],t=new s(2.6,7,7,1,!0);t.translate(0,5.2,0);let n=new s(1.9,6,7,1,!0);n.translate(0,8.6,0),n.rotateY(.45);let r=new s(1.1,4.6,6,1,!0);r.translate(0,11.6,0);let i=new v(.15,.25,2.6,5,1,!0);i.translate(0,1.3,0);for(let a of[t,n,r,i]){a.deleteAttribute(`uv`),a.deleteAttribute(`normal`);let t=ve(a);t.computeVertexNormals(),e.push(t)}return Lm=Ne(e),Lm}var Vm=new De;function Hm(e,t,n,r,i,a,o,s){let c=Math.hypot(i-t,a-n,o-r),l=new oe(s,s,c);Vm.position.set((t+i)/2,(n+a)/2,(r+o)/2),Vm.lookAt(i,a,o),Vm.updateMatrix(),l.applyMatrix4(Vm.matrix),l.deleteAttribute(`uv`),e.push(l)}function Um(){if(Rm)return Rm;let e=[],t=e=>4.2*(1-e/40)+e/40*.7,n=[0,7,13.5,19.5,25,30,34.5,40],r=[[-1,-1],[1,-1],[1,1],[-1,1]];for(let i=0;i<n.length-1;i++){let a=n[i],o=n[i+1],s=t(a),c=t(o);for(let t=0;t<4;t++){let[n,i]=r[t],[l,u]=r[(t+1)%4];Hm(e,n*s,a,i*s,n*c,o,i*c,.32),Hm(e,n*s,a,i*s,l*c,o,u*c,.12),Hm(e,l*s,a,u*s,n*c,o,i*c,.12),Hm(e,n*c,o,i*c,l*c,o,u*c,.14)}}for(let[n,r]of[[25,11],[31,8.5]]){let i=t(n);Hm(e,-r,n,-.6,r,n,-.6,.3),Hm(e,-r,n,.6,r,n,.6,.3),Hm(e,-r,n,0,-i,n+2.2,0,.14),Hm(e,r,n,0,i,n+2.2,0,.14);for(let t of[-r+.5,r-.5])Hm(e,t,n,0,t,n-2.4,0,.22)}return Hm(e,0,40,0,0,43,0,.25),Rm=Ne(e),Rm}function Wm(e){return e.materials.cached(`bd.foliage`,()=>Zp(Xp(e.materials.standard({name:`bdFoliage`,color:1844760,roughness:.62,wetness:.8}),`foliage`),`foliage`,1,!0))}function Gm(e){return e.materials.cached(`bd.pylon`,()=>Zp(Xp(e.materials.standard({name:`bdPylon`,color:5264472,roughness:.5,metalness:.7,wetness:.6}),`pylon`),`pylon`,2))}var Km=[{e:92,side:1,pitch:285,off:40},{e:175,side:-1,pitch:310,off:150}];function qm(e){let t=e.spec,n=t.zone===`tunnel`||t.nextZone===`tunnel`||t.prevZone===`tunnel`;if(!(t.zone===`rural`||t.zone===`tunnel`||n&&t.zone!==`bridge`))return;let r=wh(t),i=()=>e.rand(),a=[],o=[],s=new gm,c=t.s1-t.s0,l=t.zone===`tunnel`?r.ta:t.nextZone===`tunnel`?t.s1:null,u=t.zone===`tunnel`?r.tb:t.prevZone===`tunnel`?t.s0:null,d=(e,t)=>{for(let n of[l,u])if(n!==null&&Math.abs(e-n)<16&&t>-55&&t<38)return!0;return!1},f=(e,n,s)=>{if(e<t.s0+.5||e>t.s1-.5||t.overpassS!==null&&Math.abs(e-t.overpassS)<20||d(e,n))return;let c=Th(n),l=c===0;if(l&&t.zone!==`tunnel`||!l&&c<14||jh(e,n,r)>.9)return;let u=Ah(e,n,r)-.4;if(t.zone===`tunnel`&&l&&u<9)return;let f=s*(.8+i()*.45),p=s*(.75+i()*.6),m={s:e,d:n,y:u,yaw:i()*6.283,scale:[f,p,f*(.85+i()*.3)]};i()<(t.zone===`rural`?.32:.55)?o.push(m):a.push(m)},p=t.zone===`rural`;for(let e of[1,-1])if(p){for(let[n,r]of[26+i()*10,70+i()*20,130+i()*40].entries()){let a=n>0,o=t.s0+i()*8;for(;o<t.s1;)Jm(o,r,e)?o+=10+i()*30:(f(o,Am(e,r+(i()-.5)*4),(.75+i()*.6)*(a?1.3:1)),o+=a?6.5+i()*9:3.5+i()*6)}if(i()<.7){let n=t.s0+i()*c,r=200+i()*50;for(let t=0;t<32;t++)f(n+(i()-.5)*120,Am(e,r+(i()-.5)*70),1.1+i()*.8)}}else{let n=t.zone===`tunnel`?120:60;for(let r=0;r<n;r++){let n=16+i()**.8*300;f(t.s0+i()*c,Am(e,n),.8+i()*.7)}}if(t.zone===`tunnel`)for(let e=0;e<40;e++)f(t.s0+i()*c,-29+i()*40,.8+i()*.6);let m=[];if(p)for(let e of Km){let n=Math.ceil((t.s0-e.off)/e.pitch);for(let i=n;;i++){let n=e.off+i*e.pitch;if(n>=t.s1)break;if(n<t.s0)continue;let a=Am(e.side,e.e),o=Ah(n,a,r)-.3;m.push({s:n,d:a,y:o,yaw:Math.PI/2+(ct(i*31+e.e)-.5)*.1,scale:1}),ct(i*7+e.e)<.7&&s.add(n,a,o+43.4,12,.6,.45,.28,1.6,.025,mm(ct(i)),.4)}}if(a.length&&e.addInstances(zm(),Wm(e),a,{sharedGeometry:!0,noProbe:!0,name:`bdTrees`}),o.length&&e.addInstances(Bm(),Wm(e),o,{sharedGeometry:!0,noProbe:!0,name:`bdConifers`}),m.length&&e.addInstances(Um(),Gm(e),m,{sharedGeometry:!0,noProbe:!0,name:`bdPylons`}),p){let n={...$m(),pts:s};uh(t,r,n,i,`props`);let a=[];Qm(t,r,i,n,a),dh(e,n,()=>Fm(e),Pm,{props:!0,pts:!1}),a.length&&e.addInstances(Xm(),Zm(e),a,{sharedGeometry:!0,noProbe:!0,noReflect:!0,name:`bdFarms`})}s.build(e,`bdRuralLights`),s.count&&e.onUpdate(e=>Y.uTime.value<e&&(Y.uTime.value=e))}function Jm(e,t,n){return ct(Math.floor(e/37)*131+Math.floor(t)*7+n*3)<.22}var Ym=null;function Xm(){if(Ym)return Ym;let e=new oe(1,1,1).toNonIndexed();e.translate(0,.5,0),e.deleteAttribute(`uv`);let t=new v(1,1,1.06,3,1,!1).toNonIndexed();return t.rotateX(-Math.PI/2),t.scale(.62,.28,1),t.translate(0,1+.14,0),t.deleteAttribute(`uv`),Ym=Ne([e,t]),Ym.computeVertexNormals(),Ym}function Zm(e){return e.materials.cached(`bd.farm`,()=>Zp(Xp(e.materials.standard({name:`bdFarm`,color:4867392,roughness:.7,wetness:.85}),`farm`),`farm`))}function Qm(e,t,n,r,i){let a=r.pts,o=e.s1-e.s0,s=(e,n)=>Ah(e,n,t),c=(e,t,n,r)=>Math.min(s(e-r,t-n),s(e+r,t-n),s(e-r,t+n),s(e+r,t+n),s(e,t)),l=e=>{let t=n();return t<.7?[e,e*.6,e*.3]:t<.9?[e,e*.74,e*.48]:[e*.62,e*.75,e]},u=Math.floor(n()*2.6);for(let t=0;t<u;t++){let t=n()<.5?1:-1,u=e.s0+30+n()*(o-60),d=Am(t,60+n()*200),[f,p,m]=n()<.6?[1,.55,.24]:[.85,.9,1],h=7+n()*3,g=10+n()*5,_=5.6+n()*1.2,v=u+9+n()*6,y=d+t*(2+n()*6),b=c(v,y,h/2,g/2)-.25;i.push({s:v,d:y,y:b,yaw:(n()-.5)*.12,scale:[h,_,g]});let x=y-t*(h/2+.06),S=1+Math.floor(n()*3.2);for(let e=0;e<S;e++){let e=v+(n()-.5)*(g-3),t=n()<.4,[r,i,o]=l(1.6+n()*1.4);a.add(e,x,b+.25+(t?4:1.5),r,i,o,.42,0,0,0,.45)}let C=10+n()*6,w=16+n()*10,T=6+n()*2.5,E=u-10-n()*8,D=d+t*(6+n()*8),ee=c(E,D,C/2,w/2)-.3;i.push({s:E,d:D,y:ee,yaw:(n()-.5)*.1,scale:[C,T,w]}),n()<.55&&a.add(E,D-t*(C/2+.3),ee+4.4,4,2.6,1.2,.18,1.2,.02,0,.5);let O=s(u,d),k=14+n()*8;r.props.push({s:u,d,y:O-.2,scale:[.14,6.2,.14]}),a.add(u,d,O+6,f*k,p*k,m*k,.2,3,.03,0,.5),a.add(u,d,O+.35,f*.14,p*.14,m*.14,0,16,0,0,1,pm.Pool)}if(n()<.42){let t=n()<.5?1:-1,r=e.s0+n()*o,i=380+n()*240,c=(n()-.5)*1.2,u=26+Math.floor(n()*26);for(let e=0;e<u;e++){let e=(n()-.5)*170,o=(n()-.5)*(n()<.7?26:80),u=r+Math.cos(c)*e-Math.sin(c)*o,d=Am(t,Math.max(300,i+Math.sin(c)*e+Math.cos(c)*o)),[f,p,m]=l(1.4+n()*1.6);a.add(u,d,s(u,d)+1.5+(n()<.35?2.8:0),f,p,m,.4,0,0,0,.32)}let d=4+Math.floor(n()*5);for(let e=0;e<d;e++){let n=((e+.5)/d-.5)*170,o=r+Math.cos(c)*n,l=Am(t,Math.max(300,i+Math.sin(c)*n));a.add(o,l,s(o,l)+6,9,5,2.2,.2,2.5,.03,0,.32)}if(n()<.6){let e=r+(n()-.5)*40,o=Am(t,i+20),c=s(e,o);a.add(e,o,c+14,3.5,2.6,1.6,1.2,4,.05,0,.32),a.add(e,o,c+22,2.5,1.9,1.2,.9,3,.05,0,.32)}}if(n()<.3){let t=n()<.5?1:-1,i=e.s0+20+n()*(o-40),c=Am(t,170+n()*110),l=s(i,c)-.4,u=55+n()*25;r.lattice.push({s:i,d:c,y:l,yaw:n()*6.283,scale:[1.7,u/9,1.7]}),a.add(i,c,l+u+.6,14,.7,.5,.25,1.4,.025,mm(n()),.4);for(let e of[.36,.68])a.add(i,c+.6,l+u*e,4.5,.2,.12,.2,1.2,.02,0,.4)}{let t=e.zoneIndex===0?0:e.zoneIndex===e.zoneLength-1?1:-1;for(let n=Math.ceil(e.s0/3)*3;n<e.s1;n+=3){let r=Lp(n/900,.5,61);if(r<.42)continue;let i=Math.min(1,(r-.42)/.08);t===0&&(i*=Math.min(1,(n-e.s0)/o)),t===1&&(i*=Math.min(1,(e.s1-n)/o));let c=Am(1,330+18*(Lp(n/260,.3,62)-.5)),l=s(n,c)+.8;a.add(n,c,l,2.4*i,2*i,1.4*i,.16,0,0,hm(n,!1),.3),a.add(n,c+4,l,1.7*i,.16*i,.08*i,.14,0,0,hm(n+211,!0),.3)}}if(n()<.3){let t=n()<.5?1:-1,r=e.s0+n()*o,i=Am(t,650+n()*250),s=.012+n()*.008;a.add(r,i,6,1*s,.5*s,.36*s,48,0,0,0,.12),a.add(r+50,i,14,.7*s,.36*s,.28*s,70,0,0,0,.12)}for(let t of[1,-1]){let r=[];for(let i=0;i<24;i++){let i=e.s0+25+n()*(o-50),a=Am(t,35+n()*190);r.push([i,a,s(i,a)])}r.sort((e,t)=>e[2]-t[2]);for(let[e,t,i]of r.slice(0,3)){if(Math.min(s(e+25,t),s(e-25,t),s(e,t+25),s(e,t-25))-i<.6)continue;let r=16+n()*14;a.add(e,t,i+.7,.007,.008,.011,0,r,0,0,1,pm.Pool),a.add(e+4,t,i+1.5,.005,.006,.008,0,r*.75,0,0,1,pm.Pool)}}}var $m=()=>({props:[],cars:[],tufts:[],shrubs:[],trees:[],lattice:[],boards:[],pts:new gm}),eh=(e,t)=>e>0?11+t:Ht-t,th=null;function nh(){if(th)return th;let e=new je;e.moveTo(-2.22,.34),e.lineTo(-2.25,.78),e.quadraticCurveTo(-2.22,.95,-1.95,.99),e.lineTo(-1.5,1.01),e.quadraticCurveTo(-1.1,1.4,-.75,1.42),e.lineTo(.35,1.44),e.quadraticCurveTo(.75,1.42,1.25,1.03),e.lineTo(2,.92),e.quadraticCurveTo(2.24,.86,2.26,.7),e.lineTo(2.24,.34),e.lineTo(1.79,.34),e.absarc(1.4,.34,.39,0,Math.PI,!1),e.lineTo(-1.01,.34),e.absarc(-1.4,.34,.39,0,Math.PI,!1),e.lineTo(-2.22,.34);let t=new _(e,{depth:1.62,bevelEnabled:!1,curveSegments:3});t.translate(0,0,-1.62/2),t.rotateY(Math.PI/2),t.deleteAttribute(`uv`);let n=[t];for(let[e,t]of[[-.78,-1.4],[.78,-1.4],[-.78,1.4],[.78,1.4]]){let r=new v(.33,.33,.24,8,1,!1).toNonIndexed();r.rotateZ(Math.PI/2),r.translate(e,.33,t),r.deleteAttribute(`uv`),n.push(r)}let r=n.map((e,t)=>Array(e.getAttribute(`position`).count).fill(t===0?0:1));return n.forEach((e,t)=>e.setAttribute(`bdPart`,new j(new Float32Array(r[t]),1))),th=Ne(n.map(e=>e.index?e.toNonIndexed():e)),th}var rh=null;function ih(){if(rh)return rh;let e=[],t=st(4242),n=(t,n,r)=>{e.push(...t,...n,...r),e.push(...n,...t,...r)};for(let e=0;e<5;e++){let r=e*2.39996+t()*.6,i=.015+t()*.06,a=Math.cos(r)*i,o=Math.sin(r)*i,s=.2+t()*.3,c=(.25+t()*.55)*s,l=.008+t()*.007,u=r+Math.PI/2+(t()-.5)*.9,d=Math.cos(u)*l,f=Math.sin(u)*l,p=Math.cos(r),m=Math.sin(r),h=s*.55,g=c*.25,_=[a-d,0,o-f],v=[a+d,0,o+f],y=[a+p*g-d*.75,h,o+m*g-f*.75],b=[a+p*g+d*.75,h,o+m*g+f*.75],x=[a+p*c,s*(.92-.25*(c/s-.25)),o+m*c];n(_,v,b),n(_,b,y),n(y,b,x)}let r=new S;return r.setAttribute(`position`,new j(new Float32Array(e),3)),r.computeVertexNormals(),rh=r,r}var ah=null;function oh(){if(ah)return ah;let e=st(9191),t=[0,.42,0],r=new n(1,0);r.deleteAttribute(`uv`),r.deleteAttribute(`normal`);let i=r.getAttribute(`position`);for(let e=0;e<i.count;e++){let n=i.getX(e),r=i.getY(e),a=i.getZ(e),o=.42*(.7+ct(Math.round(n*50)*73856093^Math.round(r*50)*19349663^Math.round(a*50)*83492791)*.5);i.setXYZ(e,t[0]+n*o*1.2,Math.max(-.05,t[1]+r*o*.8),t[2]+a*o*1.2)}let a=ve(r);a.computeVertexNormals();let o=[],s=[];for(let n=0;n<26;n++){let r=(n+.5)/26,i=Math.asin(Math.min(1,-.35+1.25*r+(e()-.5)*.25)),a=n*2.39996+(e()-.5)*.7,c=Math.cos(i)*Math.cos(a),l=Math.sin(i),u=Math.cos(i)*Math.sin(a),d=.12+e()*.2,f=.55+e()*.55,p=.1+e()*.12,m=(e()-.5)*1.2,h=-u*Math.cos(m),g=Math.sin(m)*.6,_=c*Math.cos(m),v=Math.hypot(h,g,_)||1;h/=v,g/=v,_/=v;let y=t[0]+c*d,b=t[1]+l*d*.8,x=t[2]+u*d,S=y+c*f,C=Math.max(.02,b+l*f-.12*f*f),w=x+u*f,T=y+c*f*.45,E=b+l*f*.45,D=x+u*f*.45,ee=[y-h*p*.3,b-g*p*.3,x-_*p*.3],O=[T-h*p,E-g*p,D-_*p],k=[T+h*p,E+g*p,D+_*p],te=[S,C,w],ne=c,re=l*.6+.5,ie=u,ae=Math.hypot(ne,re,ie);for(let e of[[ee,k,O],[O,k,te],[ee,O,k],[O,te,k]])for(let t of e)o.push(t[0],t[1],t[2]),s.push(ne/ae,re/ae,ie/ae)}let c=new S;return c.setAttribute(`position`,new j(new Float32Array(o),3)),c.setAttribute(`normal`,new j(new Float32Array(s),3)),ah=Ne([a.toNonIndexed(),c]),ah}var sh=null;function ch(){if(sh)return sh;let e=[],t=.35;for(let[n,r]of[[-.35,-.35],[t,-.35],[t,t],[-.35,t]])Hm(e,n,0,r,n,9,r,.1);for(let n=0,r=0;n<8.9;n+=1.5,r++){let i=Math.min(9,n+1.5),a=r%2?1:-1;Hm(e,-.35*a,n,-.35,t*a,i,-.35,.055),Hm(e,-.35*a,n,t,t*a,i,t,.055),Hm(e,-.35,n,-.35*a,-.35,i,t*a,.055),Hm(e,t,n,-.35*a,t,i,t*a,.055)}return sh=Ne(e),sh}function lh(e,t,n,r,i,a,o){let s=a*(.3+o()*.1),c=Ah(n,r,t)+6.5+o()*4,l=i>0?.42:-.42,u=Math.cos(l),d=Math.sin(l);e.boards.push({s:n,d:r,y:c,yaw:l,scale:[a,s,1]}),e.props.push({s:n+u*.3,d:r+d*.3,y:c-.25,yaw:l,scale:[a+.4,s+.5,.3]});for(let i of[-.3,.3]){let o=n+u*.9-i*a*d,s=r+d*.9+i*a*u,f=Ah(o,s,t)-.4;e.lattice.push({s:o,d:s,y:f,yaw:l,scale:[1,(c-f+.2)/9,1]})}e.props.push({s:n-u*.55,d:r-d*.55,y:c-.55,yaw:l,scale:[a*.96,.08,1]}),e.props.push({s:n-u*1,d:r-d*1,y:c-.5,yaw:l,scale:[a*.96,.9,.04]});for(let t=0;t<3;t++){let i=(t-1)*.36*a;e.pts.add(n-u*1-i*d,r-d*1+i*u,c-.45,7,6.4,5.6,.12,1.4,.02,0,.6)}}function uh(e,t,n,r,i){let a=e.zone;if(a===`bridge`||a===`tunnel`)return;let o=e.s1-e.s0,s=e.prevZone===`tunnel`||e.nextZone===`tunnel`;e.prevZone===`bridge`||e.nextZone;let c=a===`rural`,l=(t,n=0)=>!(t<e.s0+.5+n||t>e.s1-.5-n||e.overpassS!==null&&Math.abs(t-e.overpassS)<20||e.nextZone===`tunnel`&&t>e.s1-150||e.prevZone===`tunnel`&&t<e.s0+150||e.nextZone===`bridge`&&t>e.s1-70||e.prevZone===`bridge`&&t<e.s0+70),u=e=>t.fr.find(t=>t.side===e)??null,d=(e,n,r,i)=>{let a=u(n);return!a||Sh(e,t)<=.05?!1:Math.abs(r-xh(a,e,t))<a.half+i},f=(e,n)=>Ah(e,n,t);for(let p of[1,-1]){let m=p<0,h=u(p),g=i===`veg`?Math.round((c?58:66)*(m?.22:1)*(s?.6:1)):0;for(let t=0;t<g;t++){let t=e.s0+r()*o,i=1.4+r()**1.6*(c?13:10),a=2+Math.floor(r()*2.6),u=.9+r()*.8;for(let o=0;o<a;o++){let a=t+(r()-.5)*.7,o=Math.max(1.2,i+(r()-.5)*.6);if(a<e.s0+.3||a>e.s1-.3||d(a,p,o,.4)||s&&!l(a)&&o>3)continue;let c=eh(p,o),m=u*(.75+r()*.5);n.tufts.push({s:a,d:c,y:f(a,c)-.03,yaw:r()*6.283,scale:[m,m*(.7+r()*.7),m]})}}if(s&&e.zone!==`rural`)continue;let _=i===`veg`?Math.round((c?24:13)*(m?.6:1)):0;for(let i=0;i<_;i++){let i=e.s0+r()*o,a=7.5+r()*(h?4:9);if(!l(i)||d(i,p,a,1.5)||jh(i,eh(p,a),t)>.6)continue;let s=eh(p,a),c=.65+r()*.6;n.shrubs.push({s:i,d:s,y:f(i,s)-.12,yaw:r()*6.283,scale:[c*(.9+r()*.4),c*(.7+r()*.5),c*(.9+r()*.4)]})}if(i===`veg`){if(h&&a===`city`)for(let i=e.s0+r()*8;i<e.s1;i+=11+r()*6){if(Sh(i,t)<.8||r()<.35||!l(i))continue;let e=eh(p,xh(h,i,t)+h.half+3),a=.48+r()*.24;n.trees.push({s:i,d:e,y:f(i,e)-.3,yaw:r()*6.283,scale:[a,a*(.9+r()*.25),a]})}continue}if(!c&&!m)for(let t=e.s0+30+r()*60;t<e.s1-10;t+=90+r()*80){if(!l(t))continue;let e=eh(p,3+r()*.6),i=f(t,e),a=r()<.4;n.props.push({s:t,d:e,y:i-.05,scale:[.75,.22,a?1.9:1.1]}),n.props.push({s:t,d:e,y:i+.1,scale:[.5,1.25+r()*.3,a?1.7:.9]}),r()<.7&&n.pts.add(t-(a?.87:.47),e,i+1.05,.15,1.6,.35,.025,0,0,0,.6)}let v=(e,t,r,i,a,o,s)=>{let c=null;for(let u=o;u<s;u+=t){if(!l(u)||d(u,p,e,1.2)){c=null;continue}let t=eh(p,e),o=f(u,t);if(n.props.push({s:u,d:t,y:o-.3,scale:[i,r+.3,i]}),c){let[e,r,i]=c,s=Math.atan2(t-r,u-e);for(let c of a)n.props.push({s:(u+e)/2,d:(t+r)/2,y:(o+i)/2+c,yaw:s,scale:[.045,.05,Math.hypot(u-e,t-r)]})}c=[u,t,o]}};if(a===`city`&&h&&!m){let t=e.s0+r()*40;for(;t<e.s1;){let n=30+r()*60;r()<.6&&v(h.e0+h.half+5.6,2.5,1.15,.06,[1.1,.55],t,Math.min(e.s1,t+n)),t+=n+10+r()*30}}else a===`industrial`?v(h?h.e0+h.half+4.2:9.4+r()*1.5,3,2.4,.08,[2.35,2.55,.15],e.s0+1,e.s1):c&&r()<.75&&v(12+r()*4,3.3,1.15,.11,[1.05,.6],e.s0+r()*2,e.s1);if(h){let i=r()*34;for(let o=e.s0+i;o<e.s1;o+=34){if(Sh(o,t)<.9||!h.lit)continue;let e=xh(h,o,t)+h.half+.9,i=eh(p,e),s=f(o,i),c=7.2;n.props.push({s:o,d:i,y:s-.3,scale:[.17,7.5,.17]});let l=eh(p,e-1);n.props.push({s:o,d:l,y:s+c-.1,scale:[2,.13,.32]});let u=eh(p,e-1.8),[d,m,g]=(a===`industrial`?r()<.3:r()<.4)?[.9,.92,1]:[1,.56,.25];n.pts.add(o,u,s+c-.22,d*13,m*13,g*13,.2,3.2,.012,0,.6),n.pts.add(o,u,s+.25,d*.8,m*.8,g*.8,0,12.5,0,0,1,pm.Pool)}let o=e.s0+r()*20;for(;o<e.s1-3;){let i=1+Math.floor(r()*6);for(let a=0;a<i&&o<e.s1-3;a++){let e=Sh(o,t),i=xh(h,o,t),a=(xh(h,o+2,t)-xh(h,o-2,t))/4;if(e>.95&&Math.abs(a)<.25&&r()<.85){let e=eh(p,i+h.half-1.15),t=r()<.13,s=Math.atan(p*a)+(r()<.82?0:Math.PI)+(r()-.5)*.04;n.cars.push({s:o,d:e,y:f(o,e)+.04,yaw:s,scale:t?[1.1,1.38,1.18]:[1,.96+r()*.1,.95+r()*.1]})}o+=5.6+r()*1.2}o+=12+r()*40}}if(a!==`city`&&!m&&r()<(c?.5:.45)){let i=e.s0+30+r()*(o-60),a=eh(p,(h?h.e0+h.half+7:14)+r()*12);l(i,10)&&jh(i,a,t)<.25&&lh(n,t,i,a,p,11+r()*4,r)}}}function dh(e,t,n,r,i={props:!0,pts:!0}){if(i.props&&t.props.length){let n=fm(e,{key:`bd.equip`,mode:`plain`,albedo:`metal_galv_albedo.webp`,tile:3,color:6974576,roughness:.55,metalness:.5,wetness:.8});e.addInstances(Wp(),n,t.props,{sharedGeometry:!0,noProbe:!0,noReflect:!0,name:`bdCityEquip`})}if(t.lattice.length){let n=fm(e,{key:`bd.equip`,mode:`plain`,albedo:`metal_galv_albedo.webp`,tile:3,color:6974576,roughness:.55,metalness:.5,wetness:.8});e.addInstances(ch(),n,t.lattice,{sharedGeometry:!0,noProbe:!0,noReflect:!0,name:`bdLattice`})}if(t.cars.length){let n=fm(e,{key:`bd.car`,mode:`car`,roughness:.3,metalness:.55,wetness:.95});e.addInstances(nh(),n,t.cars,{sharedGeometry:!0,noProbe:!0,noReflect:!0,name:`bdParkedCars`})}t.boards.length&&n&&r&&e.addInstances(r(),n(),t.boards,{sharedGeometry:!0,bake:!1,noProbe:!0,name:`bdBillboards`}),i.pts&&t.pts.build(e,`bdRoadsideLights`)}var fh={p:[],n:[],c:[],uv:[]};function ph(e,t,n,r){let i=e.getAttribute(`position`),a=e.getAttribute(`normal`),o=Array.isArray(t.scale)?t.scale:[t.scale??1,t.scale??1,t.scale??1],s=Math.cos(t.yaw??0),c=Math.sin(t.yaw??0),l=t.d,u=t.y??0,d=-(t.s-n);for(let e=0;e<i.count;e++){let t=i.getX(e)*o[0],n=i.getY(e)*o[1],f=i.getZ(e)*o[2],p=t*s+f*c,m=-t*c+f*s;fh.p.push(l+p,u+n,d+m);let h=a.getX(e)/o[0],g=a.getY(e)/o[1],_=a.getZ(e)/o[2],v=Math.hypot(h,g,_)||1;fh.n.push((h*s+_*c)/v,g/v,(-h*c+_*s)/v);let[y,b,x]=r(i.getY(e));fh.c.push(y,b,x),fh.uv.push((l+p)/2,(u+n)/2)}}function mh(e,t){let n=$m();if(uh(e,t,n,st((e.seed^23063)>>>0),`veg`),!n.tufts.length&&!n.shrubs.length&&!n.trees.length)return null;fh.p.length=fh.n.length=fh.c.length=fh.uv.length=0;let r=ih(),i=zm();for(let t of n.tufts){let n=((t.s*7.31+t.d*3.17)%1+1)%1,i=n>.72?(n-.72)/.28:0;ph(r,t,e.s0,e=>{let t=Math.min(1,e/.4),r=.85+.3*n;return[(.02+.05*t)*r+i*.035*t,(.026+.05*t)*r+i*.02*t,(.013+.02*t)*r]})}let a=oh();for(let t of n.shrubs){let n=((t.s*5.13+t.d*1.77)%1+1)%1,r=((t.s*2.71+t.d*3.91)%1+1)%1;ph(a,t,e.s0,e=>{let t=.3+.7*Math.min(1,Math.max(0,(e-.05)/.9));return[(.014+.012*r)*t,(.021+.009*n)*t,(.008+.004*n)*t]})}for(let t of n.trees){let n=((t.s*5.13+t.d*1.77)%1+1)%1;ph(i,t,e.s0,e=>e<2.4?[.03,.024,.018]:[.018+.012*n,.028+.01*n,.014])}let o=new S;o.setAttribute(`position`,new j(new Float32Array(fh.p),3)),o.setAttribute(`normal`,new j(new Float32Array(fh.n),3)),o.setAttribute(`uv`,new j(new Float32Array(fh.uv),2)),o.setAttribute(`color`,new j(new Float32Array(fh.c),3));let s=fh.p.length/3,c=new Uint32Array(s);for(let e=0;e<s;e++)c[e]=e;return o.setIndex(new j(c,1)),o}var hh={city:1.4,industrial:1,rural:4.2,tunnel:3,bridge:1},gh=15,_h=11.5,vh=210,yh=95;function bh(e,t){let n=e.zone;if(n!==`city`&&n!==`industrial`||e.zoneIndex<1||e.zoneIndex>e.zoneLength-2)return[];let r=[],i=Math.floor(t);return(n===`city`||ct(i*3+11)<.6)&&r.push({side:1,e0:16.5,half:3.6,lit:!0}),ct(i*5+17)<(n===`city`?.55:.3)&&r.push({side:-1,e0:15.5,half:3.4,lit:n===`city`}),r}function xh(e,t,n){let r=e.e0;return n.overpassS!==null&&(r+=36*(1-P(16,55,Math.abs(t-n.overpassS)))),n.endA&&(r+=26*(1-P(30,95,t-n.s0c))**2),n.endB&&(r+=26*(1-P(30,95,n.s1c-t))**2),r}function Sh(e,t){let n=1;return t.endA&&(n*=P(14,34,e-t.s0c)),t.endB&&(n*=P(14,34,t.s1c-e)),n}function Ch(e,t,n,r,i){for(let a of i.fr){if((t>0?1:-1)!==a.side||n<=0)continue;let o=Sh(e,i);if(o<=0)continue;let s=xh(a,e,i),c=o*(1-P(a.half+1,a.half+7.5,Math.abs(n-s)));if(c<=0)continue;let l=a.side>0?11+s:Ht-s;r+=(Dh(e,l,s,i)+.05-r)*c}return r}function wh(e){let t=e.s0-e.zoneIndex*220,n=bh(e,t);return{s0:e.s0,s1:e.s1,zone:e.zone,prev:e.prevZone,next:e.nextZone,ta:t,tb:t+e.zoneLength*220,fr:n,s0c:e.s0,s1c:e.s1,endA:e.zoneIndex===1,endB:e.zoneIndex===e.zoneLength-2,overpassS:e.overpassS}}function Th(e){return e>=11?e-11:e<=Ht?Ht-e:0}function Eh(e,t){let n=hh[t.zone];return e-t.s0<70?n+(.5*(hh[t.prev]+n)-n)*(1-P(0,70,e-t.s0)):t.s1-e<70?n+(.5*(hh[t.next]+n)-n)*(1-P(0,70,t.s1-e)):n}function Dh(e,t,n,r){let i=+(t<0),a=-.05-.22*P(0,4,n);a-=.75*Math.exp(-((n-6.2)*(n-6.2))/4.4);let o=Eh(e,r),s=(Rp(e/190,t/170,3+i)-.5)*2,c=(Lp(e/55,t/48,9)-.5)*2,l=(Lp(e/420,i*7.3,21)-.45)*2,u=P(9,45,n);return a+=u*(o*(s+.25*c)-l*o*.35*P(8,30,n)),a}function Oh(e,t){return gh*P(3,22,e)+12*P(22,140,e)+3*(Lp(t/40,.5,33)-.5)}function kh(e){return 1-P(220,420,e)}function Ah(e,t,n){let r=Th(t);if(n.zone===`tunnel`){let i=Math.min(e-n.ta,n.tb-e),a=24*(1-Math.exp(-i/32))+20*P(40,260,i);return(Math.max(Oh(r,t),_h)+a+7*(Rp(e/120,t/110,41)-.5)*P(0,60,i))*kh(r)+Dh(e,t,r,n)*(1-kh(r))}let i=Dh(e,t,r,n);if(n.fr.length&&(i=Ch(e,t,r,i,n)),n.next===`tunnel`){let a=P(n.s1-vh,n.s1,e),o=Oh(r,t)*kh(r)+i*(1-kh(r));i+=(o-i)*a}if(n.prev===`tunnel`){let a=1-P(n.s0,n.s0+vh,e),o=Oh(r,t)*kh(r)+i*(1-kh(r));i+=(o-i)*a}if(n.next===`bridge`){let t=P(n.s1-yh,n.s1-6,e);i+=(-34-i)*t*t*(.6+.4*P(0,12,r))}if(n.prev===`bridge`){let t=1-P(n.s0+6,n.s0+yh,e);i+=(-34-i)*t*t*(.6+.4*P(0,12,r))}return r<3&&i>-.03&&(i=-.03),i}function jh(e,t,n){let r=Ah(e,t,n),i=Ah(e+4,t,n),a=Ah(e,t+4,n);return Math.hypot(i-r,a-r)/4}var Mh=[0,.7,1.6,3,4.3,5.4,6.4,7.5,9,11,13.5,16.5,20,24.5,30,37,45,55,67,82,100,122,148,178,214,260],Nh=[...Mh,310,365,420],Ph=new w;function Fh(e){return e.materials.cached(`bd.terrain`,()=>{let t=e.materials.texture(`asphalt2_normal.webp`);return Zp(Xp(e.materials.standard({name:`bdTerrain`,color:16777215,vertexColors:!0,normalMap:t,roughness:.92,wetness:.4}),`terrain`),`terrain`,.55,`ground`)})}function Ih(e){let t=e.spec;if(t.zone===`bridge`)return;let n=wh(t),r=t.zone===`tunnel`||t.prevZone===`tunnel`||t.nextZone===`tunnel`,i=r?Nh:Mh,a=i.filter(e=>e<=Lh),o=i.filter(e=>e>=Lh),s=[];for(let e=a.length-1;e>=0;e--)s.push(Ht-a[e]);let c=s.length-1;if(t.zone===`tunnel`){for(let e=Ht+5;e<10.9;e+=5)s.push(e);c=-1}for(let e of a)s.push(11+e);let l=[];for(let e=o.length-1;e>=0;e--)l.push(Ht-o[e]);let u=l.length-1;for(let e of o)l.push(11+e);let d=Fh(e),f=Rh(t,n,s,c,r,5),p=mh(t,n),m=Rh(t,n,l,u,r,10);{let e=[f,m,...n.fr.map(e=>Bh(t,n,e))];p&&e.push(p);let r=Ne(e);if(r){for(let t of e)t.dispose();f=r}}let h=!r;e.addBent(f,d,{name:`bdTerrainNear`,noProbe:!0,noReflect:h})}var Lh=45;function Rh(e,t,n,r,i,a){let o=n.length,s=Math.round(220/a)+1,c=s*o,l=new Float32Array(c*3),u=new Float32Array(c*2),d=new Float32Array(c*3);for(let r=0;r<s;r++){let s=e.s0+r*a;for(let a=0;a<o;a++){let c=n[a],f=Ah(s,c,t),p=r*o+a;l[p*3]=c,l[p*3+1]=f,l[p*3+2]=-(s-e.s0),u[p*2]=c/7,u[p*2+1]=s/7;let m=Th(c),h=Lp(s/23,c/21,5)*.7+Lp(s/9,c/8,6)*.3,g=1-P(1.1,2.2,m),_=P(.52,.72,h),v=P(.55,.7,Lp(s/40,c>0?1.5:4.5,8))*+(Math.abs(m-3)<.1||Math.abs(m-4.3)<.1),y=Math.exp(-((m-6.2)*(m-6.2))/1.6);Ph.setRGB(.026,.032,.012),Ph.lerp(zh.setRGB(.04,.028,.017),_),Ph.lerp(zh.setRGB(.034,.025,.017),v*.85),Ph.lerp(zh.setRGB(.016,.019,.011),y*.7),Ph.lerp(zh.setRGB(.055,.052,.046),g),(e.zone===`tunnel`||i)&&Ph.lerp(zh.setRGB(.03,.032,.026),P(8,30,f)*.5);let b=.75+.5*Lp(s/6,c/6,13);d[p*3]=Ph.r*b,d[p*3+1]=Ph.g*b,d[p*3+2]=Ph.b*b}}let f=[];for(let e=0;e<s-1;e++)for(let t=0;t<o-1;t++){if(t===r)continue;let n=e*o+t,i=n+1,a=n+o,s=a+1;f.push(n,i,a,i,s,a)}let p=new S;return p.setAttribute(`position`,new j(l,3)),p.setAttribute(`uv`,new j(u,2)),p.setAttribute(`color`,new j(d,3)),p.setIndex(f),p.computeVertexNormals(),p}var zh=new w;function Bh(e,t,n){let r=[],i=[],a=[],o=[],s=[-n.half-.25,-n.half,-n.half+.35,n.half-.35,n.half,n.half+.25],c=s.length,l=0,u=!1;for(let d=e.s0;d<=e.s1+.01;d+=4){let f=Sh(d,t)>.35;if(f){let f=xh(n,d,t);for(let o=0;o<c;o++){let l=f+(n.side>0?s[o]:s[c-1-o]),u=n.side>0?11+l:Ht-l,p=o===0||o===c-1,m=Ah(d,u,t)+(p?0:.045);r.push(u,m,-(d-e.s0)),i.push(u/7,d/7);let h=.85+.3*Lp(d/5,l/3,17),g=p?.05:o===1||o===c-2?.045:.03;a.push(g*h,g*h,(g+.003)*h)}if(u){let e=(l-1)*c,t=l*c;for(let n=0;n<c-1;n++)o.push(e+n,e+n+1,t+n,e+n+1,t+n+1,t+n)}l++}u=f}let d=new S;return d.setAttribute(`position`,new j(new Float32Array(r),3)),d.setAttribute(`uv`,new j(new Float32Array(i),2)),d.setAttribute(`color`,new j(new Float32Array(a),3)),d.setIndex(o),d.computeVertexNormals(),d}var Vh=class{pos=[];corner=[];par=[];tint=[];get count(){return this.par.length/16}steam(e,t,n,r,i,a,o=0,s=0,c=0){this.quad(e,t,n,r,i,0,a,o,s,c)}flame(e,t,n,r,i,a,o=20){this.quad(e,t,n,r,i,1,a,o,0,0)}quad(e,t,n,r,i,a,o,s,c,l){for(let u=0;u<4;u++)this.pos.push(t,n,e),this.par.push(r,i,a,o),this.tint.push(s,c,l);this.corner.push(-1,0,1,0,1,1,-1,1)}build(e){let t=this.count;if(!t)return;let n=e.spec.s0,r=new Float32Array(this.pos.length);for(let e=0;e<this.pos.length;e+=3)r[e]=this.pos[e],r[e+1]=this.pos[e+1],r[e+2]=-(this.pos[e+2]-n);let i=new S;i.setAttribute(`position`,new j(r,3)),i.setAttribute(`aCorner`,new j(new Float32Array(this.corner),2)),i.setAttribute(`aP`,new j(new Float32Array(this.par),4)),i.setAttribute(`aTint`,new j(new Float32Array(this.tint),3));let a=new Uint32Array(t*6);for(let e=0;e<t;e++)a.set([e*4,e*4+1,e*4+2,e*4,e*4+2,e*4+3],e*6);i.setIndex(new j(a,1));let o=e.addBent(i,Hh(e),{bake:!1,name:`bdPlumes`});o.layers.set(nt.PARTICLES),o.frustumCulled=!1}};function Hh(e){return e.materials.cached(`bd.plume`,()=>{let t=e.materials.texture(`noise_rgba.png`),n=new A({name:`bdPlume`,uniforms:C.merge([me.fog,{uNoise:{value:null}}]),fog:!0,transparent:!0,depthWrite:!1,blending:5,blendSrc:201,blendDst:205,vertexShader:`
attribute vec2 aCorner;
attribute vec4 aP;
attribute vec3 aTint;
uniform float uTime;
varying vec2 vUv;
varying vec4 vP;
varying vec3 vTint;
varying float vDist;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vec2 toCam = normalize(cameraPosition.xz - wp.xz + 1e-4);
  vec3 right = vec3(-toCam.y, 0.0, toCam.x);
  float y = aCorner.y;
  float w = aP.x;
  float h = aP.y;
  float kind = aP.z;
  vec3 p = wp.xyz;
  if (kind < 0.5) {
    float spread = 0.35 + 1.9 * pow(y, 0.8);
    vec2 wind = vec2(0.82, -0.36) * (0.55 + 0.25 * sin(uTime * 0.05 + aP.w * 6.0));
    p.xz += wind * pow(y, 1.5) * h * 0.75;
    p += right * aCorner.x * w * spread;
    p.y += y * h;
  } else {
    p += right * aCorner.x * w;
    p.y += y * h - h * 0.08;
  }
  vUv = vec2(aCorner.x * 0.5 + 0.5, y);
  vP = aP;
  vTint = aTint;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}`,fragmentShader:`
${Bp}
uniform sampler2D uNoise;
uniform float uTime;
uniform vec3 uGlow;
varying vec2 vUv;
varying vec4 vP;
varying vec3 vTint;
varying float vDist;
void main() {
  float seed = vP.w;
  float fogK = 1.0 - bdFogFactor(vDist, 0.55);
  if (vP.z < 0.5) {
    float x = vUv.x * 2.0 - 1.0;
    float y = vUv.y;
    vec2 q = vec2(vUv.x * 0.55 + seed, y * 0.9 - uTime * 0.045);
    float n1 = texture2D(uNoise, q).r;
    float n2 = texture2D(uNoise, q * 2.3 + vec2(0.0, -uTime * 0.03)).g;
    float n = n1 * 0.7 + n2 * 0.3;
    float prof = exp(-x * x * 2.6);
    float fadeY = smoothstep(0.0, 0.06, y) * (1.0 - smoothstep(0.45, 1.0, y));
    float dens = prof * fadeY * smoothstep(0.28, 0.75, n + 0.25 * (1.0 - y));
    float a = clamp(dens * 0.6, 0.0, 0.85) * fogK;
    vec3 col = uGlow * (1.1 + 0.6 * n) + vTint * pow(1.0 - y, 3.0) * (0.6 + 0.6 * n);
    gl_FragColor = vec4(col * a, a);
  } else {
    float x = vUv.x * 2.0 - 1.0;
    float y = vUv.y;
    float fl = texture2D(uNoise, vec2(x * 0.3 + seed, y * 0.6 - uTime * 1.3)).r;
    float fl2 = texture2D(uNoise, vec2(x * 0.6 + seed * 3.0, y * 1.1 - uTime * 2.1)).g;
    float wob = (fl - 0.5) * 0.5 * y;
    float r = length(vec2((x + wob) * (1.0 + y * 1.2), (y - 0.3) * 1.15));
    float body = smoothstep(0.62, 0.05, r + (fl2 - 0.5) * 0.35 * y);
    float core = smoothstep(0.28, 0.0, length(vec2(x * 1.6, (y - 0.22) * 1.8)));
    float flick = 0.85 + 0.15 * sin(uTime * 17.0 + seed * 40.0) * sin(uTime * 7.3);
    vec3 col = mix(vec3(1.0, 0.24, 0.04), vec3(1.0, 0.62, 0.22), body) * body * 0.45 + vec3(1.0, 0.9, 0.7) * core;
    gl_FragColor = vec4(col * vTint.r * flick * fogK, 0.0);
  }
}`});return n.uniforms.uNoise.value=t,n.uniforms.uTime=Y.uTime,n.uniforms.uGlow=Y.uGlow,n})}var Uh=[1,.95,.86],Wh=[1,.62,.28];function Gh(e){let t=e.spec;if(t.zone!==`industrial`)return;let n=wh(t),r=()=>e.rand(),i=[],a=[],o=[],s=[],c=[],l=new gm,u=new Vh,d=t.s1-t.s0,f=(e,t)=>Ah(e,t,n),p=(e,t,n,i,a=r()<.35)=>{let o=a?Wh:Uh;l.add(e,t,n,o[0]*i,o[1]*i,o[2]*i,.12,1.6,.025,0,.55)};for(let a of[1,-1]){for(let[o,s]of[[16,60],[70,130]]){let c=t.s0+3+r()*20;for(;c<t.s1;){let t=40+r()*55,l=22+r()*Math.min(26,s-o-20),u=Am(a,o+l*.5+r()*Math.max(0,s-o-l)),d=c+t*.5;if(Om(e,n,d,u,t,l)){let e=8+r()*6,o=km(n,d,u,t,l);i.push({s:d,d:u,y:o,scale:[l,e+.8,t]}),r()<.6&&p(d-t*.45,u-a*l*.5-.4*a,o+e+.3,10)}c+=t+8+r()*26}}if(r()<.75){let i=t.s0+30+r()*(d-60),s=140+r()*40,c=3+Math.floor(r()*4),l=2+Math.floor(r()*3);for(let t=0;t<c;t++)for(let c=0;c<l;c++){let u=i+(c-l/2)*13.2,d=Am(a,s+t*2.9+Math.floor(t/2)*3);if(!Om(e,n,u,d,13,3,.2))continue;let p=1+Math.floor(r()*4),m=f(u,d)-.15;for(let e=0;e<p;e++)o.push({s:u,d,y:m+e*2.6,yaw:(r()-.5)*.02,scale:[2.44,2.59,12.2]})}}let c=2+Math.floor(r()*4),l=t.s0+40+r()*(d-80),u=190+r()*60;for(let t=0;t<c;t++){let i=7+r()*11,o=l+(t-c/2)*2.4*13+(r()-.5)*6,d=Am(a,u+(r()-.5)*40);if(!Om(e,n,o,d,i*2,i*2,.15))continue;let m=9+r()*12,h=f(o,d)-.4;s.push({s:o,d,y:h,scale:[i,m,i]});let g=2+Math.floor(r()*3);for(let e=0;e<g;e++){let t=e/g*Math.PI*2+r();p(o+Math.cos(t)*i,d+Math.sin(t)*i,h+m+.5,9,!1)}}}{let e=Am(r()<.5?1:-1,9.5+r()*3),n=t.s0+10+r()*40,i=Math.min(t.s1-10,n+90+r()*90),o=5.5+r()*1.5,s=e=>t.overpassS===null||Math.abs(e-t.overpassS)>26;for(let t=n;t<=i;t+=8){if(!s(t))continue;let n=f(t,e);a.push({s:t,d:e-1.6,y:n-.3,scale:[.35,o+.3-n,.35]}),a.push({s:t,d:e+1.6,y:n-.3,scale:[.35,o+.3-n,.35]}),a.push({s:t,d:e,y:o-.2,scale:[3.6,.3,.3]})}let l=3+Math.floor(r()*3);for(let t=n;t<i;t+=40){let n=Math.min(40,i-t);if(!(n<4||!s(t+n*.5)))for(let i=0;i<l;i++){let a=.18+r()*.32;c.push({s:t+n*.5,d:e-1.3+i/Math.max(1,l-1)*2.6,y:o+.1+a,scale:[a,a,n]})}}}let m=1+ +(r()<.5);for(let e=0;e<m;e++){let i=e===0&&r()<.5?1:-1,o=t.s0+50+r()*(d-100),c=Am(i,95+r()*70);if(jh(o,c,n)>.2)continue;let u=f(o,c)-.5,m=3+Math.floor(r()*4);for(let e=0;e<m;e++){let e=o+(r()-.5)*50,t=c+(r()-.5)*40,n=1.6+r()*2.2,i=24+r()*34;s.push({s:e,d:t,y:u,scale:[n,i,n]});for(let a=6;a<i;a+=6+r()*4){let i=r()*Math.PI*2;p(e+Math.cos(i)*(n+.6),t+Math.sin(i)*(n+.6),u+a,11)}l.add(e,t,u+i+1,12,.6,.45,.22,4,.03,mm(r()),.45)}let h=2+Math.floor(r()*3);for(let e=0;e<h;e++){let e=o+(r()-.5)*60,t=c+(r()-.5)*50,n=8+r()*8,i=8+r()*6,s=18+r()*26;for(let[r,o]of[[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]])a.push({s:e+r*n,d:t+o*i,y:u,scale:[.5,s,.5]});for(let o=6;o<=s;o+=6){a.push({s:e,d:t,y:u+o,scale:[i,.35,n]});let s=Math.floor(n/3.2);for(let a=0;a<=s;a++){if(r()<.25)continue;let c=(a/s-.5)*n;p(e+c,t-i*.5-.3,u+o+1.1,7+r()*6),r()<.6&&p(e+c,t+i*.5+.3,u+o+1.1,7+r()*6)}}l.add(e,t,u+s+1.2,12,.6,.45,.22,4,.03,mm(r()),.45)}}let h=2+Math.floor(r()*2);for(let e=0;e<h;e++){let e=r()<.5?1:-1,n=t.s0+20+r()*(d-40),i=Am(e,170+r()*130),a=2.2+r()*1.8,o=60+r()*40,c=f(n,i)-.5;s.push({s:n,d:i,y:c,scale:[a,o,a]});let p=r();if(l.add(n,i,c+o+.8,12,.6,.45,.32,6,.035,mm(p),.4),l.add(n,i-a-.2,c+o*.62,12,.6,.45,.25,4,.03,mm(p+.5),.4),r()<.8){let e=a*1.4;u.steam(n,i,c+o+.5,e,55+r()*45,r(),.06,.012,.008),u.steam(n,i,c+o+.5,e*1.3,45+r()*35,r()+.5,.05,.01,.006)}}if(r()<.55){let e=r()<.5?1:-1,n=t.s0+40+r()*(d-80),i=Am(e,150+r()*100),a=40+r()*16,o=f(n,i)-.5;s.push({s:n,d:i,y:o,scale:[.9,a,.9]}),u.flame(n,i,o+a,3.4,13+r()*5,r(),20),u.steam(n,i,o+a+9,5,60,r(),.5,.17,.05),l.add(n,i,o+a+4.5,20,9.6,3.2,1.2,22,.012,0,.45),l.add(n,i,o+.6,.6,.24,.07,0,45,0,0,.8,pm.Pool)}let g=2+Math.floor(r()*3);for(let e=0;e<g;e++){let e=r()<.5?1:-1,n=t.s0+15+r()*(d-30),i=Am(e,35+r()*110);if(t.overpassS!==null&&Math.abs(n-t.overpassS)<25)continue;let o=f(n,i),s=22+r()*8;a.push({s:n,d:i,y:o-.5,scale:[.6,s+.5,.6]}),a.push({s:n,d:i,y:o+s,scale:[.6,1.1,4.2]});for(let t=0;t<4;t++){let r=t===2?[1,.9,.75]:[.92,.96,1];l.add(n+(t-1.5)*1,i-e*.5,o+s+.4,55*r[0],55*r[1],55*r[2],.13,.9,.02,0,.55)}let c=9+r()*6,u=f(n,i-e*c);l.beam(n,i-e*.6,o+s+.2,n,i-e*c,u+.2,.05,.053,.056,.9,9+r()*3,.7),l.add(n,i-e*c,u+.4,.3,.31,.32,0,22,0,0,.9,pm.Pool),l.add(n,i-e*c*.6,u+.35,.12,.125,.13,0,38,0,0,.9,pm.Pool)}if(i.length){let t=fm(e,{key:`bd.warehouse`,mode:`warehouse`,albedo:`metal_corrugated_albedo.webp`,normal:`metal_corrugated_normal.webp`,rough:`metal_corrugated_rough.webp`,tile:3,roughness:.6,metalness:.4,wetness:.8});e.addInstances(Wp(),t,i,{sharedGeometry:!0,noProbe:!0,name:`bdWarehouses`})}if(o.length){let t=fm(e,{key:`bd.container`,mode:`container`,normal:`metal_corrugated_normal.webp`,tile:1.4,roughness:.55,metalness:.3,wetness:.9});e.addInstances(Wp(),t,o,{sharedGeometry:!0,noProbe:!0,name:`bdContainers`})}if(s.length){let t=fm(e,{key:`bd.tank`,mode:`tank`,albedo:`metal_galv_albedo.webp`,normal:`metal_galv_normal.webp`,tile:4,roughness:.45,metalness:.6,wetness:.8,cylinder:!0});e.addInstances(Kp(),t,s,{sharedGeometry:!0,noProbe:!0,name:`bdTanks`})}let _=fm(e,{key:`bd.equip`,mode:`plain`,albedo:`metal_galv_albedo.webp`,tile:3,color:6974576,roughness:.55,metalness:.5,wetness:.8}),v={...$m(),props:a,pts:l};uh(t,n,v,r,`props`),dh(e,v,()=>Fm(e),Pm,{props:!1,pts:!1}),a.length&&e.addInstances(Wp(),_,a,{sharedGeometry:!0,noProbe:!0,name:`bdFrames`}),c.length&&e.addInstances(Jp(),_,c,{sharedGeometry:!0,noProbe:!0,name:`bdPipes`}),l.build(e,`bdIndustryLights`),u.build(e),e.onUpdate(e=>Y.uTime.value<e&&(Y.uTime.value=e))}var Kh=-28,qh=[1,.55,.24],Jh=[1,.7,.42],Yh=[.75,.86,1];function Xh(e){return e.materials.cached(`bd.water`,()=>{let t=e.materials.texture(`noise_rgba.png`),n=e.materials.texture(`noise_fbm_512.png`),r=new A({name:`bdWater`,uniforms:C.merge([me.fog,{uNoise:{value:null},uCloud:{value:null}}]),fog:!0,vertexShader:`
varying vec3 vWp;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWp = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`,fragmentShader:`
uniform sampler2D uNoise;
uniform sampler2D uCloud;
uniform float uTime;
uniform vec4 uFlash;
uniform float uFlashGlobal;
varying vec3 vWp;
${Bp}
${zp}
${Hp}
float hgt(vec2 p) {
  float a = texture2D(uNoise, p * 0.018 + vec2(uTime * 0.0045, uTime * 0.003)).g;
  float b = texture2D(uNoise, p * 0.061 + vec2(-uTime * 0.009, uTime * 0.0075)).g;
  float c = texture2D(uNoise, p * 0.19 + vec2(uTime * 0.02, -uTime * 0.013)).r;
  return a * 0.55 + b * 0.3 + c * 0.15;
}
void main() {
  vec3 toP = vWp - cameraPosition;
  float dist = length(toP);
  vec3 V = toP / dist;
  vec2 p = vWp.xz;
  float e = 0.6;
  float h0 = hgt(p);
  float hx = hgt(p + vec2(e, 0.0));
  float hz = hgt(p + vec2(0.0, e));
  float k = 2.2 * (1.0 - smoothstep(120.0, 1100.0, dist) * 0.7);
  vec3 n = normalize(vec3((h0 - hx) * k, 1.0, (h0 - hz) * k));
  vec3 R = reflect(V, n);
  R.y = max(R.y, 0.004);
  float cloud;
  vec3 sky = bdSky(normalize(R), cloud);
  // Horizon glow of the far city reflected (the dome composites the skyline; here just its haze).
  float az = atan(R.x, -R.z);
  sky += vec3(1.0, 0.6, 0.36) * bdCityWeight(az) * 0.03 * exp(-R.y / 0.03);
  float cosT = max(dot(-V, n), 0.0);
  float fres = 0.02 + 0.98 * pow(1.0 - cosT, 5.0);
  vec3 col = vec3(0.0012, 0.0017, 0.002) + sky * fres * 0.9;
  float f = bdFogFactor(dist, 0.5);
  gl_FragColor = vec4(mix(col, fogColor, f), 1.0);
}`});return r.uniforms.uNoise.value=t,r.uniforms.uCloud.value=n,r.uniforms.uTime=Y.uTime,r.uniforms.uFlash=Y.uFlash,r.uniforms.uFlashGlobal=Y.uFlashGlobal,r})}var Zh=null;function Qh(e){let t=e.spec;if(t.zone!==`bridge`)return;let n=()=>e.rand();Zh||(Zh=new ae(3e3,390,1,1),Zh.rotateX(-Math.PI/2));let r=e.road.frameAt((t.s0+t.s1)*.5),i=new te(Zh,Xh(e));i.position.set(r.x,Kh,r.z),i.rotation.y=-r.h,i.updateMatrix(),i.matrixAutoUpdate=!1,i.renderOrder=-10,i.name=`bdWater`,e.addObject(i);let a=new gm,o=(e,t,n,r,i,o,s,c,l,u=0)=>{if(a.add(e,t,n,r[0]*i,r[1]*i,r[2]*i,o,s,c,u,.32),l>0){let o=i*l;a.add(e,t,Kh+.05,r[0]*o,r[1]*o,r[2]*o,n-Kh,0,0,0,.32,pm.Streak)}};for(let e of[1,-1]){let r=e*(560+n()*160);for(let e=t.s0+n()*30;e<t.s1;e+=26+n()*14){let t=r+(n()-.5)*10;o(e,t,Kh+9,n()<.7?qh:Yh,26,.3,5,.03,.22)}let i=40+Math.floor(n()*30);for(let a=0;a<i;a++)o(t.s0+n()*(t.s1-t.s0),r+e*(15+n()*160),Kh+4+n()**2*45,n()<.65?Jh:Yh,3+n()*5,.7,0,0,n()<.3?.15:0);if(n()<.6){let i=t.s0+n()*(t.s1-t.s0),a=r+e*8;o(i,a,Kh+48,[1,.06,.03],12,.4,5,.03,.25,mm(n())),o(i,a+e*20,Kh+40,Jh,10,.4,3,.02,.2)}}let s=(e,t)=>{for(let r of[1,-1])for(let i=260+n()*30;i<900;i+=22+n()*30){let a=e+t*(8+n()*18);o(a,r*i,Kh+7,n()<.6?qh:Yh,24,.3,4.5,.03,.22),n()<.5&&o(e+t*(30+n()*140),r*(i+(n()-.5)*30),Kh+6+n()**2*40,n()<.6?Jh:Yh,3+n()*5,.7,0,0,0)}};t.zoneIndex===0&&s(t.s0,-1),t.zoneIndex===t.zoneLength-1&&s(t.s1,1),a.build(e,`bdShoreLights`),e.onUpdate(e=>Y.uTime.value<e&&(Y.uTime.value=e))}function $h(e){let t=e.engine.scene,n,r=new Promise(e=>n=e),i=new qe().load(un(`assets/textures/noise_fbm_512.png`),()=>n(),void 0,()=>{console.warn(`[ns] backdrop: cloud noise failed to load`),n()});i.wrapS=i.wrapT=Ce,i.minFilter=p,i.anisotropy=4;let a=lm(7),o=um(i,a.mask,a.windows);t.add(o.mesh);let s=st(24301),c=7+s()*9,l=[],u=!1,d=0,f=0,m=new We,h=!1;function g(t,n,r=!0){let i=(s()-.5)*2.6,a=.1+s()*.32,o=Y.uFlash.value;o.x=Math.sin(i)*Math.cos(a),o.y=Math.sin(a),o.z=-Math.cos(i)*Math.cos(a),l=[];let c=1+Math.floor(s()*3),u=t;for(let e=0;e<c;e++){let t=.05+s()*.1;l.push({t0:u,dur:t,amp:n*(e===0?.75+s()*.25:.4+s()*.6)}),u+=t+.03+s()*.12}r&&(h=!0,e.events.emit(`lightning`,{intensity:n}),h=!1)}let _=e.events.on(`lightning`,e=>{h||(g(f,Math.min(1,Math.max(.3,e.intensity)),!1),u=!1,c=Math.max(c,f+12))});return{ready:r,update(n,r){f=r,Fp(r);let i=e.engine.camera.position;em.x=i.x,em.y=i.y,em.z=i.z,em.valid=!0,Y.uTime.value=r,e.engine.renderer.getDrawingBufferSize(m),Y.uViewH.value=Math.max(1,m.y);let a=t.fog;o.fogColor.copy(a&&`color`in a?a.color:e.lighting.uniforms.uFogColor.value),!u&&r>=c&&(g(r,.55+s()*.45),c=r+20+s()*30);let p=0;if(u)p=d;else{for(let e of l){let t=r-e.t0;if(t<0)continue;let n=t<.02?t/.02:Math.exp(-(t-.02)/(e.dur*.55));p=Math.max(p,e.amp*n*(.85+.15*Math.sin(t*140)))}l.length&&r-l[l.length-1].t0>1.5&&(l=[])}Y.uFlash.value.w=p*1.4,Y.uFlashGlobal.value=p},flash(e=1,t=!1){g(f,e),u=t,d=e,c=f+20+s()*30},dispose(){_(),t.remove(o.mesh),o.mesh.geometry.dispose(),o.material.dispose(),a.mask.dispose(),a.windows.dispose(),i.dispose(),Y.uFlash.value.w=0,Y.uFlashGlobal.value=0,em.valid=!1}}}var eg=e=>t=>{e(t),im(t)},tg=[{name:`backdrop.terrain`,build:eg(Ih)},{name:`backdrop.city`,build:eg(Mm)},{name:`backdrop.industrial`,build:eg(Gh)},{name:`backdrop.rural`,build:eg(qm)},{name:`backdrop.bridge`,build:eg(Qh)}],ng=null,rg=null;function ig(){if(!ng){let e=new qe,t;rg=new Promise(e=>t=e),ng=e.load(un(`assets/textures/noise_rgba.png`),()=>t(),void 0,()=>t()),ng.wrapS=ng.wrapT=Ce,ng.colorSpace=``,ng.minFilter=p,ng.magFilter=Me,ng.generateMipmaps=!0,ng.name=`vfx_noise_rgba`}return{texture:ng,ready:rg}}function ag(e){return e.transparent=!0,e.depthWrite=!1,e.depthTest=!0,e.blending=5,e.blendEquation=100,e.blendSrc=201,e.blendDst=205,e.blendEquationAlpha=100,e.blendSrcAlpha=201,e.blendDstAlpha=205,e.fog=!1,e.toneMapped=!1,e}var og=new T(2.1,0,1.6),sg=new T(1,.42,.12);function cg(){let e=[],t=[];for(let n=0;n<4;n++)e.push(new c(0,-1e3,0,0)),t.push(4);return{uFireL:{value:e},uFireR:{value:t},uFireCol:{value:sg.clone()},uVfxTime:{value:0}}}var lg=`
#ifndef NS_VFX_FIRE
#define NS_VFX_FIRE
uniform vec4 uFireL[4];
uniform float uFireR[4];
uniform vec3 uFireCol;
uniform float uVfxTime;
#endif
`,ug=`
vec3 nsFireRamp(float t) {
  t = clamp(t, 0.0, 1.5);
  vec3 c = vec3(1.9, 0.2, 0.03) * smoothstep(0.06, 0.3, t);
  c = mix(c, vec3(5.0, 1.25, 0.2), smoothstep(0.3, 0.55, t));
  c = mix(c, vec3(14.0, 5.6, 1.1), smoothstep(0.55, 0.82, t));
  c = mix(c, vec3(48.0, 36.0, 22.0), smoothstep(0.85, 1.3, t));
  return c;
}
vec3 nsNitroRamp(float t) {
  t = clamp(t, 0.0, 1.5);
  vec3 c = vec3(0.12, 0.08, 0.9) * smoothstep(0.05, 0.35, t);
  c = mix(c, vec3(1.2, 2.6, 9.0), smoothstep(0.35, 0.75, t));
  c = mix(c, vec3(16.0, 20.0, 28.0), smoothstep(0.75, 1.2, t));
  return c;
}
`,dg=class{x=0;y=0;z=0;vx=0;vy=0;vz=0;life=1;size0=1;size1=2;grow=2;rot=0;rotV=0;heat=0;cool=1;dens=.8;albedo=.06;buoy=0;drag=1;wind=.5;turb=0;kind=0;stretch=1;dirX=0;dirY=1;dirZ=0;fadeIn=.05;erode0=.08;erode1=.7;noise=.32;floor=.35},X=Float32Array,fg=class{mesh;material;spawn=new dg;capacity;budget;count=0;peak=0;px;py;pz;vx;vy;vz;age;life;s0;s1;grow;rot;rotV;heat;cool;dens;alb;buoy;drag;wind;turb;kind;stretch;yaw;pitch;fadeIn;seed;er0;er1;nfreq;floor;size;depth;attrs;keys;order;hist=new Uint32Array(1024);aA;aB;aC;aD;geometry;seedCounter=0;camPos=new T;camDir=new T;constructor(e,t,n,r,i){this.capacity=e,this.budget=e;let a=e;this.px=new X(a),this.py=new X(a),this.pz=new X(a),this.vx=new X(a),this.vy=new X(a),this.vz=new X(a),this.age=new X(a),this.life=new X(a),this.s0=new X(a),this.s1=new X(a),this.grow=new X(a),this.rot=new X(a),this.rotV=new X(a),this.heat=new X(a),this.cool=new X(a),this.dens=new X(a),this.alb=new X(a),this.buoy=new X(a),this.drag=new X(a),this.wind=new X(a),this.turb=new X(a),this.kind=new X(a),this.stretch=new X(a),this.yaw=new X(a),this.pitch=new X(a),this.fadeIn=new X(a),this.seed=new X(a),this.er0=new X(a),this.er1=new X(a),this.nfreq=new X(a),this.floor=new X(a),this.size=new X(a),this.depth=new X(a),this.keys=new Uint16Array(a),this.order=new Uint16Array(a);let o=new d;o.setAttribute(`position`,new j(new X([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3)),o.setIndex([0,1,2,0,2,3]);let s=()=>{let e=new D(new X(a*4),4);return e.setUsage(be),e};this.aA=s(),this.aB=s(),this.aC=s(),this.aD=s(),this.attrs=[this.aA,this.aB,this.aC,this.aD],o.setAttribute(`iA`,this.aA),o.setAttribute(`iB`,this.aB),o.setAttribute(`iC`,this.aC),o.setAttribute(`iD`,this.aD),o.instanceCount=0,o.boundingSphere=new he(new T,1),this.geometry=o,this.material=ag(new A({name:`vfx_puffs`,side:2,uniforms:{...t.uniforms,...n.uniforms,...r,uNoise:{value:i}},vertexShader:mg(t.glslLampField),fragmentShader:hg(t.glslLampField,n.glsl)})),this.mesh=new te(o,this.material),this.mesh.name=`vfx_puffs`,this.mesh.frustumCulled=!1,this.mesh.layers.set(nt.PARTICLES),this.mesh.renderOrder=10,this.mesh.visible=!1}emit(){let e=this.count;if(e>=this.budget){let t=-1,n=-1;for(let e=0;e<8;e++){let r=(this.seedCounter*7+e*131)%this.count,i=this.age[r]/this.life[r];i>n&&(n=i,t=r)}if(n<.45)return!1;e=t}else this.count++;let t=this.spawn;if(this.px[e]=t.x,this.py[e]=t.y,this.pz[e]=t.z,this.vx[e]=t.vx,this.vy[e]=t.vy,this.vz[e]=t.vz,this.age[e]=0,this.life[e]=Math.max(.02,t.life),this.s0[e]=t.size0,this.s1[e]=t.size1,this.grow[e]=t.grow,this.rot[e]=t.rot,this.rotV[e]=t.rotV,this.heat[e]=t.heat,this.cool[e]=t.cool,this.dens[e]=t.dens,this.alb[e]=t.albedo,this.buoy[e]=t.buoy,this.drag[e]=t.drag,this.wind[e]=t.wind,this.turb[e]=t.turb,this.kind[e]=t.kind,this.stretch[e]=t.stretch,t.stretch<0){let n=Math.hypot(t.dirX,t.dirY,t.dirZ)||1;this.yaw[e]=Math.atan2(t.dirX,t.dirZ),this.pitch[e]=Math.asin(Math.max(-1,Math.min(1,t.dirY/n)))}return this.fadeIn[e]=Math.max(.001,t.fadeIn),this.seed[e]=(this.seedCounter++*.618034%1+1)%1,this.er0[e]=t.erode0,this.er1[e]=t.erode1,this.nfreq[e]=t.noise,this.floor[e]=t.floor,this.size[e]=t.size0,!0}clear(){this.count=0,this.geometry.instanceCount=0,this.mesh.visible=!1}update(e,t){let n=this.count;if(n===0){this.mesh.visible=!1;return}let{px:r,py:i,pz:a,vx:o,vy:s,vz:c,age:l,life:u,heat:d}=this,f=og.x,p=og.z,m=n;for(let t=0;t<m;t++){let n=l[t]+e;if(n>=u[t]){m--,t<m&&(this.copy(m,t),t--);continue}l[t]=n;let h=d[t]*Math.exp(-this.cool[t]*e);d[t]=h;let g=Math.exp(-this.drag[t]*e),_=this.wind[t]*(1-Math.min(1,h*1.5)),v=f*_,y=p*_,b=v+(o[t]-v)*g,x=s[t]*g+this.buoy[t]*(.3+.7*Math.min(1.2,h))*e,S=y+(c[t]-y)*g,C=this.turb[t];if(C>0){let r=this.seed[t]*40;b+=C*Math.sin(n*1.9+r)*e,S+=C*Math.cos(n*1.6+r*1.3)*e,x+=C*.4*Math.sin(n*2.7+r*.7)*e}o[t]=b,s[t]=x,c[t]=S,r[t]+=b*e;let w=i[t]+x*e,T=this.s1[t]+(this.s0[t]-this.s1[t])*Math.exp(-this.grow[t]*n);this.size[t]=T;let E=T*this.floor[t];w<E&&(w=E,s[t]<0&&(s[t]=0)),i[t]=w,a[t]+=S*e,this.rot[t]+=this.rotV[t]*e}if(this.count=m,m===0){this.geometry.instanceCount=0,this.mesh.visible=!1;return}m>this.peak&&(this.peak=m),t.getWorldPosition(this.camPos),t.getWorldDirection(this.camDir);let h=this.camPos.x,g=this.camPos.y,_=this.camPos.z,v=this.camDir.x,y=this.camDir.y,b=this.camDir.z,x=1e9,S=-1e9,C=1e9,w=1e9,T=1e9,E=-1e9,D=-1e9,ee=-1e9,O=this.size,k=this.depth;for(let e=0;e<m;e++){let t=(r[e]-h)*v+(i[e]-g)*y+(a[e]-_)*b;k[e]=t,t<x&&(x=t),t>S&&(S=t);let n=O[e];r[e]-n<C&&(C=r[e]-n),i[e]-n<w&&(w=i[e]-n),a[e]-n<T&&(T=a[e]-n),r[e]+n>E&&(E=r[e]+n),i[e]+n>D&&(D=i[e]+n),a[e]+n>ee&&(ee=a[e]+n)}let te=this.geometry.boundingSphere;te.center.set((C+E)*.5,(w+D)*.5,(T+ee)*.5),te.radius=.5*Math.hypot(E-C,D-w,ee-T);let ne=this.hist;ne.fill(0);let re=1023/Math.max(.001,S-x),ie=this.keys;for(let e=0;e<m;e++){let t=Math.min(1023,Math.max(0,(S-k[e])*re|0));ie[e]=t,ne[t]++}let ae=0;for(let e=0;e<1024;e++){let t=ne[e];ne[e]=ae,ae+=t}let oe=this.order;for(let e=0;e<m;e++)oe[ne[ie[e]]++]=e;let se=this.aA.array,ce=this.aB.array,le=this.aC.array,ue=this.aD.array;for(let e=0;e<m;e++){let t=oe[e],n=e*4,o=l[t],s=o/u[t],c=Math.min(1,o/this.fadeIn[t]),f=1-pg(.82,1,s);se[n]=r[t],se[n+1]=i[t],se[n+2]=a[t],se[n+3]=O[t],ce[n]=this.rot[t],ce[n+1]=o,ce[n+2]=this.seed[t],ce[n+3]=this.kind[t]+Math.min(.999,this.dens[t]),le[n]=d[t],le[n+1]=c*f,le[n+2]=this.alb[t],le[n+3]=this.stretch[t],ue[n]=this.er0[t]+(this.er1[t]-this.er0[t])*s*s*(1.6-.6*s),ue[n+1]=this.nfreq[t],ue[n+2]=this.yaw[t],ue[n+3]=this.pitch[t]}for(let e=0;e<4;e++){let t=this.attrs[e];t.clearUpdateRanges(),t.addUpdateRange(0,m*4),t.needsUpdate=!0}this.geometry.instanceCount=m,this.mesh.visible=!0}copy(e,t){this.px[t]=this.px[e],this.py[t]=this.py[e],this.pz[t]=this.pz[e],this.vx[t]=this.vx[e],this.vy[t]=this.vy[e],this.vz[t]=this.vz[e],this.age[t]=this.age[e],this.life[t]=this.life[e],this.s0[t]=this.s0[e],this.s1[t]=this.s1[e],this.grow[t]=this.grow[e],this.rot[t]=this.rot[e],this.rotV[t]=this.rotV[e],this.heat[t]=this.heat[e],this.cool[t]=this.cool[e],this.dens[t]=this.dens[e],this.alb[t]=this.alb[e],this.buoy[t]=this.buoy[e],this.drag[t]=this.drag[e],this.wind[t]=this.wind[e],this.turb[t]=this.turb[e],this.kind[t]=this.kind[e],this.stretch[t]=this.stretch[e],this.yaw[t]=this.yaw[e],this.pitch[t]=this.pitch[e],this.fadeIn[t]=this.fadeIn[e],this.seed[t]=this.seed[e],this.er0[t]=this.er0[e],this.er1[t]=this.er1[e],this.nfreq[t]=this.nfreq[e],this.floor[t]=this.floor[e],this.size[t]=this.size[e]}dispose(){this.geometry.dispose(),this.material.dispose(),this.mesh.removeFromParent()}};function pg(e,t,n){let r=n<=e?0:n>=t?1:(n-e)/(t-e);return r*r*(3-2*r)}var mg=e=>`
${e}
${lg}
attribute vec4 iA; // xyz centre, w radius
attribute vec4 iB; // rot, age (s), seed, kind + density
attribute vec4 iC; // heat, fade, albedo, stretch
attribute vec4 iD; // erosion threshold, noise freq, stretch yaw, stretch pitch
uniform vec2 uResolution;
varying vec2 vUv;
varying vec4 vB;
varying vec4 vC;
varying vec4 vD;
varying vec3 vE;
varying vec4 vL;
varying float vDist;
varying float vR;
// x: near-camera fade (view depth of the billboard plane), y: on-screen magnification 0..1
// (0 = up to ~0.7 of the half screen height, 1 = ≥ 2.2× it), z: sprite radius in pixels
varying vec3 vNM;
void main() {
  vec3 c = iA.xyz;
  float r = iA.w;
  vec4 mv = viewMatrix * vec4(c, 1.0);
  vDist = length(mv.xyz);
  // Camera-facing billboards lie in a plane of constant view depth: fade them out smoothly as
  // that plane approaches the near plane (gone below 0.6 m, full by 2.5–4 m with the size).
  float zc = -mv.z;
  float nearFull = clamp(0.8 + 0.5 * r, 2.5, 4.0);
  float nearF = smoothstep(0.6, nearFull, zc);
  float rPx = r * projectionMatrix[1][1] * 0.5 * uResolution.y / max(zc, 0.05);
  float cov = r * sqrt(max(1.0, abs(iC.w))) * projectionMatrix[1][1] / max(zc, 0.05);
  vNM = vec3(nearF, smoothstep(0.7, 2.2, cov), rPx);
  if (nearF <= 0.0 || iC.y <= 0.0) {
    // invisible: collapse the quad (no fill cost for sprites at / behind the lens)
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vec3 upV = mat3(viewMatrix) * vec3(0.0, 1.0, 0.0);
  vec2 up = upV.xy;
  float ul = length(up);
  up = ul > 1e-3 ? up / ul : vec2(0.0, 1.0);
  float st = iC.w;
  float shift = (st - 1.0) * 0.55;
  if (st < 0.0) {
    // velocity / direction aligned (foreshortened when the direction points at the camera)
    vec3 dw = vec3(cos(iD.w) * sin(iD.z), sin(iD.w), cos(iD.w) * cos(iD.z));
    vec3 dv = mat3(viewMatrix) * dw;
    float l = length(dv.xy);
    up = l > 0.02 ? dv.xy / l : up;
    st = 1.0 + (-st - 1.0) * clamp(l * 1.2, 0.0, 1.0);
    shift = 0.0;
  }
  vec2 rt = vec2(up.y, -up.x);
  vec2 off = rt * position.x * r + up * (position.y * st + shift) * r;
  mv.xy += off;
  gl_Position = projectionMatrix * mv;
  vUv = position.xy;
  vB = iB;
  vC = iC;
  vD = iD;
  vR = r;

  // Lighting evaluated per corner (pulled 30% towards the centre) so big puffs get a gradient
  // across them (bright side near a lamp head / the fire, dark side away): irradiance + dominant
  // direction (view space).
  c += (transpose(mat3(viewMatrix)) * vec3(off, 0.0)) * 0.7;
  vec3 E = vec3(0.0);
  vec3 L = vec3(0.0);
  float rr = r * r * 0.12;
  for (int i = 0; i < NS_MAX_LAMPS; i++) {
    vec3 lv = uLampPos[i] - c;
    float d2 = dot(lv, lv);
    // cut-off luminaires: (almost) nothing above the lamp head's horizontal plane
    float down = clamp((lv.y * inversesqrt(d2 + 1e-3) + 0.12) * 2.2, 0.0, 1.0);
    vec3 e = uLampColor[i] * (down / (d2 + 4.0 + rr));
    E += e;
    L += lv * inversesqrt(d2 + 1e-3) * (e.r + e.g + e.b);
  }
  for (int i = 0; i < 2; i++) {
    vec3 lv = uFlashPos[i] - c;
    float d2 = dot(lv, lv);
    vec3 e = uFlashColor[i] / (d2 + 9.0 + rr);
    // soft-saturated: dust / smoke next to a detonation is lit hot orange, not blown to a flat
    // cream-white wall that fills the frame (the flash is ~8700 at the core)
    e *= 12.0 / (12.0 + dot(e, vec3(0.3, 0.5, 0.2)));
    E += e;
    L += lv * inversesqrt(d2 + 1e-3) * (e.r + e.g + e.b);
  }
  for (int i = 0; i < 4; i++) {
    vec3 lv = uFireL[i].xyz - c;
    float d2 = dot(lv, lv);
    vec3 e = uFireCol * (uFireL[i].w / (d2 + uFireR[i] + rr));
    E += e;
    L += lv * inversesqrt(d2 + 1e-3) * (e.r + e.g + e.b);
  }
  vec3 hl = nsHeadlight(c);
  // smoke right in front of the lamps would blow out to a white blob: soft-saturate the beam
  hl *= 10.0 / (10.0 + dot(hl, vec3(0.3, 0.5, 0.2)));
  E += hl;
  L += normalize(uHeadPos - c) * (hl.r + hl.g + hl.b);
  float tot = E.r + E.g + E.b;
  vec3 Lv = mat3(viewMatrix) * L;
  float ll = length(Lv);
  vL = vec4(ll > 1e-6 ? Lv / ll : vec3(0.0, 1.0, 0.0), clamp(ll / max(tot, 1e-6), 0.0, 1.0));
  vE = E;
}
`,hg=(e,t)=>`
${t}
${e}
${lg}
${ug}
uniform sampler2D uNoise;
varying vec2 vUv;
varying vec4 vB;
varying vec4 vC;
varying vec4 vD;
varying vec3 vE;
varying vec4 vL;
varying float vDist;
varying float vR;
varying vec3 vNM;
// Weight of a noise octave whose texels would be magnified past ~1.3–2.8 px on screen (bilinear
// texels then read as blocks / posterised steps): fade it to its mean instead. k = texture units
// per billboard radius.
float nsOctaveW(float k) {
  return 1.0 - smoothstep(1.3, 2.8, vNM.z / (k * 256.0));
}
void main() {
  vec2 uv = vUv;
  float r2 = dot(uv, uv);
  float kd = vB.w;
  float kind = floor(kd);
  float dens = fract(kd);
  float heat = vC.x;
  float fade = vC.y;
  float mag = vNM.y;
  float soft = nsSoftFade(vR * 0.45) * smoothstep(0.1 * vR + 0.2, 1.4 * vR + 0.3, vDist) * vNM.x;
  float fogF = 1.0 - exp(-uFogDensity * uFogDensity * vDist * vDist);

  if (kind > 1.5 && kind < 2.5) {
    // Detonation core: white-hot, purely additive. Shaped, not a flat disc: a blinding pinpoint
    // core, a steep radial falloff and uneven radial streaks (jets of burning gas / glare rays)
    // reaching out of it, over a faint warm halo — so the first frames read as a blast, not as a
    // frame-filling white-out once bloom spreads it.
    float w = max(0.0, 1.0 - r2);
    float rr = sqrt(r2);
    float a01 = atan(uv.y, uv.x) * 0.15915 + vB.z * 0.37;
    // integer tilings around the circle: seamless; explicit LOD (the atan seam would pick a coarse mip)
    float sA = textureLod(uNoise, vec2(a01 * 3.0, vB.z * 5.3), 0.0).g;
    float sB = textureLod(uNoise, vec2(a01 * 8.0, vB.z * 2.1 + 0.41), 0.0).r;
    float rays = smoothstep(0.42, 0.8, sA * 0.6 + sB * 0.4);
    rays = rays * rays * exp(-rr * 2.6) * smoothstep(0.03, 0.2, rr);
    // the sprite grows fast: the core tightens with age so the white-hot part stays small in the
    // world (≈ 1 m) instead of swelling into a flat white disc; the rays outlive the core a little
    float tight = 26.0 + vB.y * 900.0;
    float core = exp(-r2 * tight);
    float body = exp(-r2 * (6.5 + vB.y * 120.0)) * (0.28 + 0.22 * rays);
    float g = (core + body + rays * 0.42 + exp(-r2 * 2.2) * 0.035) * w * w;
    vec3 hue = mix(vec3(1.0, 0.68, 0.4), vec3(1.0, 0.93, 0.84), smoothstep(0.05, 0.6, core + 0.3 * rays));
    gl_FragColor = vec4(hue * (140.0 * dens * g * fade * soft * (1.0 - fogF) * (1.0 - 0.6 * mag)), 0.0);
    return;
  }

  float age = vB.y;
  float seed = vB.z;
  float nf = vD.y;
  vec2 o = vec2(fract(seed * 7.31), fract(seed * 3.17)) * 4.0;
  float erode = vD.x;
  if (r2 >= 1.0) discard;

  if (kind > 3.5) {
    // Flame tongue on a vertically stretched quad (uv.y = up): a teardrop body whose sides are
    // pushed around by upward-scrolling noise (more at the top → licking tips), temperature
    // falling with height: white-yellow base → orange → deep red tips. Mostly additive.
    // Shapes come from two smooth low-fbm octaves scrolling at different speeds (the second warped
    // by the first) and rounded Worley cells; the fine high-fbm octave only adds texture where its
    // texels stay below ~2 px, so close up the tongues stay smooth instead of blocky.
    float st = max(1.0, abs(vC.w));
    float h = clamp(uv.y * 0.5 + 0.5, 0.0, 1.0);
    vec2 q = vec2(uv.x, uv.y * st) * nf + o;
    float n1 = texture2D(uNoise, q * 0.55 + vec2(0.0, -age * 1.25)).r;
    float n2 = texture2D(uNoise, q * 1.2 + vec2(n1 * 0.45 + age * 0.2, -age * 2.6)).r;
    float n3 = texture2D(uNoise, q * 0.8 + o.yx + vec2(age * 0.06, -age * 1.8)).b;
    float wG = nsOctaveW(nf * st * 2.4) * 0.8;
    float nG = wG > 0.01 ? mix(0.5, texture2D(uNoise, q * 2.4 + vec2(n2 * 0.3, -age * 3.6)).g, wG) : 0.5;
    float lick = (n1 - 0.5) * 1.25 + (n2 - 0.5) * 0.7 + (nG - 0.5) * 0.25;
    float x = uv.x + lick * (0.12 + 0.9 * h) * 0.6;
    float width = mix(0.92, 0.1, pow(h, 0.75));
    float body = 1.0 - smoothstep(width * 0.15, width, abs(x));
    body *= smoothstep(0.0, 0.26, h);
    body *= 1.0 - smoothstep(0.36 + 0.4 * n1, 1.05, h + (n2 - 0.5) * 0.45);
    float dF = body * (0.5 + 0.5 * n3 + 0.35 * (n2 - 0.5) + 0.5 * (nG - 0.5));
    float aF = smoothstep(erode, erode + 0.48, dF);
    if (aF * fade < 0.003) discard;
    float tF = heat * (1.2 - 0.9 * h) * (0.72 + 0.5 * dF);
    vec3 emF = nsFireRamp(tF) * (0.3 * aF * fade * soft);
    // a tongue right in front of the lens adds less (stacked additive tongues would clip flat)
    float lF = dot(emF, vec3(0.2126, 0.7152, 0.0722));
    float kF = mix(30.0, 5.0, mag);
    emF *= kF / (kF + lF);
    float alF = aF * dens * 0.22 * fade * soft;
    gl_FragColor = vec4(emF * (1.0 - fogF) + uFogColor * (fogF * alF), alF);
    return;
  }

  float cs = cos(vB.x);
  float sn = sin(vB.x);
  vec2 ruv = vec2(cs * uv.x - sn * uv.y, sn * uv.x + cs * uv.y);
  // Large billows (Worley cells + low fbm) boiling slowly, plus fine high-frequency fbm detail.
  vec2 sA = ruv * nf + o + vec2(0.0, -age * 0.045);
  vec2 sB = ruv * (nf * 2.3) + o.yx + vec2(age * 0.03, -age * 0.11);
  vec4 nA = texture2D(uNoise, sA);
  vec4 nB = texture2D(uNoise, sB);
  // magnified billboards: the high-fbm channels fade to their mean before their texels show
  float gA = mix(0.5, nA.g, nsOctaveW(nf));
  float gB = mix(0.5, nB.g, nsOctaveW(nf * 2.3));
  // the radius itself is warped by the noise: no circular silhouettes even on young puffs
  float r2w = min(1.0, r2 * (0.66 + 0.62 * gA + 0.25 * (nB.r - 0.5)));
  float sphere = sqrt(1.0 - r2w);
  float billow = nA.b * 0.62 + nA.r * 0.38;
  float shape = sphere * (0.38 + 0.95 * billow) * (0.84 + 0.3 * gB) - r2 * 0.12;
  // ... and reaches zero before the quad's rim (no hard circular cut where r² = 1 is discarded)
  shape *= 1.0 - smoothstep(0.62, 1.0, r2);
  float holesS = 1.0;
  if (mag > 0.0) {
    // A billow that covers the screen (camera close to / inside it) is eroded by a further, finer
    // pair of smooth octaves boiling through it: holes and dark gaps drift past instead of one
    // flat fill, and it lets the billows behind it show through (depth).
    vec2 sC = ruv * (nf * 4.6) + o * 1.37 + vec2(age * 0.07, -age * 0.17);
    vec4 nC = texture2D(uNoise, sC);
    vec4 nD = texture2D(uNoise, ruv * (nf * 9.5) + o.yx * 2.1 + vec2(-age * 0.11, -age * 0.26));
    float holes = nC.b * 0.5 + nC.r * 0.3 + nD.r * 0.2 + (mix(0.5, nD.g, nsOctaveW(nf * 9.5)) - 0.5) * 0.2;
    holesS = smoothstep(0.32, 0.8, holes);
    shape *= mix(1.0, 0.3 + 1.0 * holesS, mag);
    erode += 0.06 * mag;
  }
  float edge = kind > 0.5 ? 0.4 : 0.3;
  float a = smoothstep(erode, erode + edge, shape);
  if (a * fade < 0.002) discard;

  // Volume lighting without screen-space derivatives (those facet into 2×2 blocks / texel-sized
  // flat patches on magnified noise): march one step towards the light in the billboard plane and
  // attenuate by the density found there (side light), by the puff's own thickness when the light
  // is behind it (thin rims glow: forward scattering), and barely at all when it is front-lit.
  float lightTerm = 1.0;
  float sideL = length(vL.xy);
  float backL = max(0.0, -vL.z);
  if (heat < 0.75 && kind < 2.5) {
    vec2 ld = vL.xy * 0.34;
    vec2 lr = vec2(cs * ld.x - sn * ld.y, sn * ld.x + cs * ld.y);
    vec2 uvL = uv + ld;
    vec4 nAL = texture2D(uNoise, sA + lr * nf);
    vec4 nBL = texture2D(uNoise, sB + lr * (nf * 2.3));
    float r2L = min(1.0, dot(uvL, uvL) * (0.66 + 0.62 * mix(0.5, nAL.g, nsOctaveW(nf)) + 0.25 * (nBL.r - 0.5)));
    float shapeL = sqrt(1.0 - r2L) * (0.38 + 0.95 * (nAL.b * 0.62 + nAL.r * 0.38)) * (0.84 + 0.3 * mix(0.5, nBL.g, nsOctaveW(nf * 2.3))) - r2L * 0.12;
    float occ = max(0.0, shapeL) * sideL * 1.2 + max(0.0, shape) * backL * 1.3;
    float lit = exp(-1.9 * occ) * 1.5 + 0.1 + (1.0 - a) * backL * 0.15;
    lightTerm = mix(1.0, lit, vL.w * 0.9);
  }
  // Thicker interior is self-shadowed against the ambient / omni part too.
  float selfShadow = 1.0 - 0.3 * smoothstep(0.35, 1.1, shape);
  // Sky / city glow: the overcast night sky (lit from below by the city) is a large dim dome that
  // reaches smoke everywhere. Where no street lamp, flash, fire or headlight reaches the puff (unlit
  // rural stretches) it is the only light, so it is lifted to a believable minimum there (the engine's
  // night adaptation only reaches materials lit through three's lights) and fades out where the
  // local lights dominate (no milky smoke under street lamps). The top of a billow (facing the sky)
  // is brighter than its underside; the rain mist around it adds multiple scattering, so even soot
  // never goes to a flat black silhouette (effective albedo floor).
  float lumE = dot(vE, vec3(0.3, 0.5, 0.2));
  float skyW = 0.35 / (0.35 + lumE);
  float topF = 0.62 + 0.38 * clamp(uv.y * 0.55 + 0.5, 0.0, 1.0);
  // (the overcast is lit by the city's sodium / LED glow: warm-neutral grey, not the cool fill)
  vec3 skyCol = mix(uAmbient, vec3(dot(uAmbient, vec3(0.3, 0.5, 0.2))) * vec3(1.12, 0.98, 0.82), 0.75 * skyW);
  vec3 skyIrr = skyCol * ((3.0 + 28.0 * skyW) * topF * selfShadow);
  vec3 irr = vE * lightTerm * selfShadow;
  float alb = vC.z;
  float albSky = alb + 0.07 * (1.0 - alb);
  // slightly warm grey-brown smoke (unburnt fuel, oil, rubber)
  vec3 smokeCol = (alb * irr + albSky * skyIrr) * (0.3183 * vec3(1.0, 0.94, 0.86));

  vec3 emis = vec3(0.0);
  float alpha;
  if (kind < 0.5 || kind > 2.5) {
    // Local temperature: hotter where the puff is dense, cooler at its eroded edges.
    float tn = nA.r * 0.55 + gB * 0.45;
    // Strong spatial contrast: only the hot spots of the dense interior reach white-yellow; the
    // rest of the billow stays orange, its thin parts deep red (no uniform pale-peach fill).
    float hot = smoothstep(0.32, 0.74, tn);
    float t = heat * clamp(0.2 + shape * (0.42 + 0.78 * hot), 0.0, 1.12);
    // soot veins: the fire is broken up by darker filaments of unburnt fuel smoke
    float veins = 0.2 + 0.8 * smoothstep(0.24, 0.66, tn);
    // seen from inside: the flame is concentrated in turbulent filaments (hot → yellow, their
    // rims cooler → orange / deep red) with the soot between them left dark
    t *= mix(1.0, 0.45 + 0.75 * holesS, mag);
    veins *= mix(1.0, holesS * 1.2, mag);
    emis = (kind > 2.5 ? nsNitroRamp(t) : nsFireRamp(t) * veins) * a;
    // Fireballs are optically thick: hot puffs stay fairly opaque so the front layer dominates
    // (no additive white-out); nitro licks are purely additive.
    float soot = kind > 2.5 ? 0.0 : 1.0 - 0.38 * smoothstep(0.45, 1.0, heat);
    alpha = a * dens * soot;
  } else {
    alpha = a * dens;
  }
  // A billow filling the screen is thinned (see-through to the layers behind) and its emission is
  // soft-limited, so stacked fire layers roll off towards a bright core instead of clipping to one
  // flat tone-mapped colour: white-yellow only where it is really hot, orange / deep red around it.
  float thin = 1.0 - 0.4 * mag;
  alpha *= fade * soft * thin;
  emis *= fade * soft * thin;
  float lE = dot(emis, vec3(0.2126, 0.7152, 0.0722));
  float kE = mix(80.0, 5.0, mag);
  emis *= kE / (kE + lE);
  vec3 rgb = (emis + smokeCol * alpha) * (1.0 - fogF) + uFogColor * (fogF * alpha);
  gl_FragColor = vec4(rgb, alpha);
}
`,gg=class{x=0;y=0;z=0;vx=0;vy=0;vz=0;life=1;heat=1;cool=1.2;size=.018;drag=.5;grav=1;bounce=.35;kind=0},_g=Float32Array,vg=class{mesh;material;spawn=new gg;capacity;budget;count=0;peak=0;px;py;pz;vx;vy;vz;age;life;heat;cool;size;drag;grav;bounce;kind;seed;aP;aV;aK;geometry;seedCounter=0;constructor(e,t,n){this.capacity=e,this.budget=e;let r=e;this.px=new _g(r),this.py=new _g(r),this.pz=new _g(r),this.vx=new _g(r),this.vy=new _g(r),this.vz=new _g(r),this.age=new _g(r),this.life=new _g(r),this.heat=new _g(r),this.cool=new _g(r),this.size=new _g(r),this.drag=new _g(r),this.grav=new _g(r),this.bounce=new _g(r),this.kind=new _g(r),this.seed=new _g(r);let i=new d;i.setAttribute(`position`,new j(new _g([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3)),i.setIndex([0,1,2,0,2,3]);let a=()=>{let e=new D(new _g(r*4),4);return e.setUsage(be),e};this.aP=a(),this.aV=a(),this.aK=a(),i.setAttribute(`iP`,this.aP),i.setAttribute(`iV`,this.aV),i.setAttribute(`iK`,this.aK),i.instanceCount=0,i.boundingSphere=new he(new T,1),this.geometry=i,this.material=ag(new A({name:`vfx_sparks`,side:2,uniforms:{...t.uniforms,...n.uniforms,uShutter:{value:.028},uVfxTime:{value:0}},vertexShader:bg(t.glslLampField),fragmentShader:xg(t.glslLampField,n.glsl)})),this.mesh=new te(i,this.material),this.mesh.name=`vfx_sparks`,this.mesh.frustumCulled=!1,this.mesh.layers.set(nt.PARTICLES),this.mesh.renderOrder=11,this.mesh.visible=!1}emit(){let e=this.count;e>=this.budget?e=this.seedCounter*13%this.count:this.count++;let t=this.spawn;return this.px[e]=t.x,this.py[e]=t.y,this.pz[e]=t.z,this.vx[e]=t.vx,this.vy[e]=t.vy,this.vz[e]=t.vz,this.age[e]=0,this.life[e]=Math.max(.02,t.life),this.heat[e]=t.heat,this.cool[e]=t.cool,this.size[e]=t.size,this.drag[e]=t.drag,this.grav[e]=t.grav,this.bounce[e]=t.bounce,this.kind[e]=t.kind,this.seed[e]=(this.seedCounter++*.754877%1+1)%1,!0}clear(){this.count=0,this.geometry.instanceCount=0,this.mesh.visible=!1}update(e,t){this.material.uniforms.uVfxTime.value=t;let n=this.count;if(n===0){this.mesh.visible=!1;return}let{px:r,py:i,pz:a,vx:o,vy:s,vz:c,age:l,life:u,heat:d}=this,f=this.aP.array,p=this.aV.array,m=this.aK.array,h=1e9,g=1e9,_=1e9,v=-1e9,y=-1e9,b=-1e9;for(let t=0;t<n;t++){let x=l[t]+e,S=d[t]*Math.exp(-this.cool[t]*e);if(x>=u[t]||S<.03&&this.kind[t]!==2){n--,t<n&&(this.copy(n,t),t--);continue}l[t]=x,d[t]=S;let C=Math.exp(-this.drag[t]*e),w=this.kind[t];if(w===1?(o[t]=og.x+(o[t]-og.x)*C+Math.sin(x*3.1+this.seed[t]*50)*1.6*e,c[t]=og.z+(c[t]-og.z)*C+Math.cos(x*2.7+this.seed[t]*31)*1.6*e,s[t]=s[t]*C+(1.2*S-9.81*this.grav[t])*e):(o[t]*=C,c[t]*=C,s[t]=s[t]*C-9.81*this.grav[t]*e),r[t]+=o[t]*e,i[t]+=s[t]*e,a[t]+=c[t]*e,i[t]<.012){if(i[t]=.012,s[t]<0){let e=this.bounce[t];s[t]=-s[t]*e*(.6+.8*yg(this.seed[t]*17+x)),o[t]*=.45+.3*e,c[t]*=.45+.3*e,w===0&&(d[t]*=.82)}else if(w===2){let n=Math.exp(-3*e);o[t]*=n,c[t]*=n}}let T=t*4;f[T]=r[t],f[T+1]=i[t],f[T+2]=a[t],f[T+3]=this.size[t],p[T]=o[t],p[T+1]=s[t],p[T+2]=c[t],p[T+3]=S,m[T]=w,m[T+1]=this.seed[t],m[T+2]=x/u[t],m[T+3]=0,r[t]<h&&(h=r[t]),i[t]<g&&(g=i[t]),a[t]<_&&(_=a[t]),r[t]>v&&(v=r[t]),i[t]>y&&(y=i[t]),a[t]>b&&(b=a[t])}if(this.count=n,n>this.peak&&(this.peak=n),n===0){this.geometry.instanceCount=0,this.mesh.visible=!1;return}let x=this.geometry.boundingSphere;x.center.set((h+v)*.5,(g+y)*.5,(_+b)*.5),x.radius=.5*Math.hypot(v-h,y-g,b-_)+1;for(let e of this.attrs)e.clearUpdateRanges(),e.addUpdateRange(0,n*4),e.needsUpdate=!0;this.geometry.instanceCount=n,this.mesh.visible=!0}get attrs(){return this._attrs??=[this.aP,this.aV,this.aK]}_attrs=null;copy(e,t){this.px[t]=this.px[e],this.py[t]=this.py[e],this.pz[t]=this.pz[e],this.vx[t]=this.vx[e],this.vy[t]=this.vy[e],this.vz[t]=this.vz[e],this.age[t]=this.age[e],this.life[t]=this.life[e],this.heat[t]=this.heat[e],this.cool[t]=this.cool[e],this.size[t]=this.size[e],this.drag[t]=this.drag[e],this.grav[t]=this.grav[e],this.bounce[t]=this.bounce[e],this.kind[t]=this.kind[e],this.seed[t]=this.seed[e]}dispose(){this.geometry.dispose(),this.material.dispose(),this.mesh.removeFromParent()}};function yg(e){return e-Math.floor(e)}var bg=e=>`
${e}
attribute vec4 iP; // pos, half width
attribute vec4 iV; // velocity, heat
attribute vec4 iK; // kind, seed, life01, -
uniform float uShutter;
uniform float uVfxTime;
uniform vec2 uResolution;
varying vec2 vUv;
varying vec3 vCol;
varying float vDist;
// streak length between the two cap centres, in half-widths (0 = round dot)
varying float vLen;
void main() {
  vec3 p = iP.xyz;
  float kind = iK.x;
  float seed = iK.y;
  float heat = iV.w;
  vec3 vel = iV.xyz;
  // embers / glass: a slight stretch along the velocity even when slow (soft motion blur)
  float shutter = kind > 0.5 ? uShutter * 0.6 : uShutter;
  vec4 h = viewMatrix * vec4(p, 1.0);
  vec4 t = viewMatrix * vec4(p - vel * shutter, 1.0);
  // keep both ends in front of the camera
  if (t.z > -0.05) t = h;
  vDist = length(h.xyz);
  float zh = max(-h.z, 0.05);
  // Near the lens: fade out (gone below 0.25 m, full by 1.2 m) and collapse when invisible.
  float nearF = smoothstep(0.25, 1.2, -h.z);
  if (nearF <= 0.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  // On-screen half-width clamped to [1.1, 7] px (render-target pixels). Below the minimum the
  // dot keeps its minimum size and dims with its true area instead (no snapping to 2-px blocks);
  // above the maximum it stays a small soft dot (a near ember never becomes a tile).
  float pxPerM = projectionMatrix[1][1] * 0.5 * uResolution.y / zh;
  float wPx = iP.w * pxPerM;
  float wMinPx = 1.25;
  float wMaxPx = 7.0;
  float w = clamp(wPx, wMinPx, wMaxPx) / pxPerM;
  float ratio = min(1.0, wPx / wMinPx);
  vec2 axis = h.xy / zh - t.xy / max(-t.z, 0.05);
  float al = length(axis);
  vec2 dir = al > 1e-6 ? axis / al : vec2(1.0, 0.0);
  vec2 perp = vec2(-dir.y, dir.x);
  // streak length in half-widths (in the head's depth plane)
  float len = al * zh / w;
  vLen = len;
  // sub-minimum: a round dot dims with its area (ratio²), a streak with its width (ratio)
  float energy = ratio * mix(ratio, 1.0, clamp(len / (len + 2.0), 0.0, 1.0)) * nearF;
  // corner: x = -1 tail, +1 head; y = side (both ends extended by one half-width: round caps)
  vec4 e = position.x > 0.0 ? h : t;
  e.xy += dir * position.x * w + perp * position.y * w;
  gl_Position = projectionMatrix * e;
  vUv = position.xy;
  // Streak energy is spread along its length (longer = dimmer per pixel, like a real exposure).
  float lenWorld = length(h.xyz - t.xyz) + 2.0 * w;
  float spread = clamp((2.0 * w + 0.05) / lenWorld, 0.08, 1.0);
  vec3 col;
  if (kind < 0.5) {
    // spark: 30 (yellow-white) → 8 (orange) → 3 (red)
    vec3 c = mix(vec3(3.0, 0.42, 0.06), vec3(9.0, 3.4, 0.7), smoothstep(0.2, 0.55, heat));
    c = mix(c, vec3(30.0, 22.0, 10.0), smoothstep(0.55, 0.95, heat));
    col = c * smoothstep(0.0, 0.12, heat) * mix(1.0, spread * 3.0, 0.6);
  } else if (kind < 1.5) {
    // ember: flickering orange
    float fl = 0.65 + 0.35 * sin(uVfxTime * (9.0 + seed * 13.0) + seed * 40.0);
    col = mix(vec3(2.4, 0.35, 0.05), vec3(9.0, 3.6, 0.8), smoothstep(0.3, 0.9, heat)) * fl * smoothstep(0.0, 0.15, heat);
  } else {
    // glass glitter: lamp + headlight lit glints
    vec3 irr = nsLampLight(p) + nsHeadlight(p) + uAmbient * 4.0;
    float tw = sin(uVfxTime * (14.0 + seed * 20.0) + seed * 60.0);
    float glint = 0.12 + 3.5 * pow(max(tw, 0.0), 12.0);
    col = irr * glint * vec3(0.8, 0.9, 1.0) * 0.12;
  }
  vCol = col * energy;
}
`,xg=(e,t)=>`
${t}
${e}
varying vec2 vUv;
varying vec3 vCol;
varying float vDist;
varying float vLen;
void main() {
  // Soft round capsule: distance to the segment between the two cap centres, in half-widths.
  float L = vLen;
  float x = (vUv.x * 0.5 + 0.5) * (L + 2.0) - 1.0;
  float dx = x - clamp(x, 0.0, L);
  float d2 = dx * dx + vUv.y * vUv.y;
  if (d2 >= 1.0) discard;
  float core = exp(-d2 * 3.0) * (1.0 - d2);
  // brighter head, dimmer tail (exposure of a cooling, decelerating streak)
  float along = 0.55 + 0.45 * smoothstep(0.0, max(L, 1e-3), x);
  float i = 1.3 * core * along;
  float fogT = exp(-uFogDensity * uFogDensity * vDist * vDist);
  gl_FragColor = vec4(vCol * (i * fogT * nsSoftFade(0.15)), 0.0);
}
`,Sg=Float32Array,Cg=new O,wg=new ke,Tg=new T,Eg=new T,Dg=new w;function Og(e){let t=st(e),n=[];for(let e=0;e<6;e++){let r=e/6*Math.PI*2+(t()-.5)*.6,i=.38+t()*.22;n.push([Math.cos(r)*i,(t()-.5)*.25,Math.sin(r)*i])}let r=[(t()-.5)*.2,.32+t()*.2,(t()-.5)*.2],i=[(t()-.5)*.2,-.3-t()*.2,(t()-.5)*.2],a=[];for(let e=0;e<6;e++){let t=n[e],o=n[(e+1)%6];a.push(...r,...o,...t),a.push(...i,...t,...o)}let o=new S;return o.setAttribute(`position`,new y(a,3)),o.computeVertexNormals(),o}function kg(e){let t=st(e),n=.05,r=.25+t()*.35,i=.5,a=(e=>[[-.5,e,-.5+(t()-.5)*.15],[0,e+r*.3,-.5],[i*(.8+t()*.3),e+r*(.2+t()*.2),-.42],[-.5*(.9+t()*.2),e,.5],[0,e+r*.3,.5+(t()-.5)*.2],[i,e+r*.25,.38]])(n),o=a.map(e=>[e[0],e[1]-2*n,e[2]]),s=[],c=(e,t,n,r)=>s.push(...e,...t,...n,...e,...n,...r);c(a[0],a[3],a[4],a[1]),c(a[1],a[4],a[5],a[2]),c(o[0],o[1],o[4],o[3]),c(o[1],o[2],o[5],o[4]);let l=[0,1,2,5,4,3];for(let e=0;e<l.length;e++){let t=l[e],n=l[(e+1)%l.length];c(a[t],a[n],o[n],o[t])}let u=new S;return u.setAttribute(`position`,new y(s,3)),u.computeVertexNormals(),u}var Ag=class{meshes;capacity;count=0;peak=0;hooks=null;material;px;py;pz;vx;vy;vz;qx;qy;qz;qw;wx;wy;wz;sx;sy;sz;age;life;trail;trailAcc;burn;type;tint;rest;rnd=st(24301);counts=new Int32Array(2);floats;constructor(e,t){this.capacity=e;let n=e;this.px=new Sg(n),this.py=new Sg(n),this.pz=new Sg(n),this.vx=new Sg(n),this.vy=new Sg(n),this.vz=new Sg(n),this.qx=new Sg(n),this.qy=new Sg(n),this.qz=new Sg(n),this.qw=new Sg(n),this.wx=new Sg(n),this.wy=new Sg(n),this.wz=new Sg(n),this.sx=new Sg(n),this.sy=new Sg(n),this.sz=new Sg(n),this.age=new Sg(n),this.life=new Sg(n),this.trail=new Sg(n),this.trailAcc=new Sg(n),this.burn=new Uint8Array(n),this.type=new Uint8Array(n),this.tint=new Sg(n),this.rest=new Uint8Array(n),this.floats=[this.px,this.py,this.pz,this.vx,this.vy,this.vz,this.qx,this.qy,this.qz,this.qw,this.wx,this.wy,this.wz,this.sx,this.sy,this.sz,this.age,this.life,this.trail,this.trailAcc,this.tint],this.material=t.patchDynamic(new fe({name:`vfx_debris`,color:16777215,roughness:.78,metalness:.25,flatShading:!0,envMapIntensity:.4}));let r=Og(11),i=kg(23);this.meshes=[r,i].map((e,t)=>{let r=new ee(e,this.material,n);return r.name=t===0?`vfx_debris_shards`:`vfx_debris_panels`,r.instanceMatrix.setUsage(be),r.count=0,r.frustumCulled=!1,r.layers.set(nt.NO_PROBE),r.visible=!1,r.setColorAt(0,Dg.setRGB(.05,.05,.05)),r.instanceColor.setUsage(be),e.boundingSphere=new he(new T,1e4),r})}spawn(e,t,n,r,i,a,o,s,c,l,u=22){let d=this.count;if(d>=this.capacity){let e=0;for(let t=1;t<this.count;t++)this.age[t]>this.age[e]&&(e=t);d=e}else this.count++;let f=this.rnd;this.px[d]=e,this.py[d]=t,this.pz[d]=n,this.vx[d]=r,this.vy[d]=i,this.vz[d]=a,wg.set(f()-.5,f()-.5,f()-.5,f()-.5).normalize(),this.qx[d]=wg.x,this.qy[d]=wg.y,this.qz[d]=wg.z,this.qw[d]=wg.w;let p=(6+f()*14)/Math.max(.35,o);this.wx[d]=(f()-.5)*p,this.wy[d]=(f()-.5)*p,this.wz[d]=(f()-.5)*p,s===1?(this.sx[d]=o*(.7+f()*.5),this.sy[d]=o*(.6+f()*.6),this.sz[d]=o*(.8+f()*.5)):(this.sx[d]=o*(.6+f()*.6),this.sy[d]=o*(.4+f()*.5),this.sz[d]=o*(.7+f()*.6)),this.age[d]=0,this.life[d]=u,this.trail[d]=c,this.trailAcc[d]=0,this.burn[d]=+!!l,this.type[d]=s,this.tint[d]=.018+f()*.03,this.rest[d]=0}clear(){this.count=0;for(let e of this.meshes)e.count=0,e.visible=!1}update(e){let t=this.count;if(t===0){for(let e of this.meshes)e.visible=!1;return}let n=this.hooks;for(let r=0;r<t;r++){let i=this.age[r]+e;if(i>=this.life[r]){t--,r<t&&(this.copy(t,r),r--);continue}this.age[r]=i;let a=.5*Math.min(this.sx[r],this.sy[r],this.sz[r])*.35+.02;if(!this.rest[r]){let t=Math.exp(-.25*e);if(this.vx[r]*=t,this.vz[r]*=t,this.vy[r]=this.vy[r]*t-9.81*e,this.px[r]+=this.vx[r]*e,this.py[r]+=this.vy[r]*e,this.pz[r]+=this.vz[r]*e,this.py[r]<a){if(this.py[r]=a,this.vy[r]<-1.2)this.vy[r]=-this.vy[r]*.32,this.vx[r]*=.62,this.vz[r]*=.62,this.wx[r]=this.wx[r]*.5+this.vz[r]*.8,this.wz[r]=this.wz[r]*.5-this.vx[r]*.8;else{this.vy[r]=0;let t=Math.exp(-2.6*e);this.vx[r]*=t,this.vz[r]*=t,this.wx[r]*=Math.exp(-6*e),this.wy[r]*=Math.exp(-3*e),this.wz[r]*=Math.exp(-6*e);let n=this.qx[r],i=this.qz[r],a=Math.min(1,4*e);this.qx[r]=n*(1-a),this.qz[r]=i*(1-a);let o=Math.hypot(this.qx[r],this.qy[r],this.qz[r],this.qw[r])||1;this.qx[r]/=o,this.qy[r]/=o,this.qz[r]/=o,this.qw[r]/=o,this.vx[r]*this.vx[r]+this.vz[r]*this.vz[r]<.02&&(this.rest[r]=1)}}let n=this.wx[r],i=this.wy[r],o=this.wz[r],s=this.qx[r],c=this.qy[r],l=this.qz[r],u=this.qw[r],d=.5*e,f=s+d*(n*u+i*l-o*c),p=c+d*(i*u+o*s-n*l),m=l+d*(o*u+n*c-i*s),h=u-d*(n*s+i*c+o*l),g=Math.hypot(f,p,m,h)||1;f/=g,p/=g,m/=g,h/=g,this.qx[r]=f,this.qy[r]=p,this.qz[r]=m,this.qw[r]=h}n&&i<this.trail[r]&&(this.trailAcc[r]+=e,this.trailAcc[r]>.028&&(this.trailAcc[r]=0,n.trail(this.px[r],this.py[r],this.pz[r],this.vx[r],this.vy[r],this.vz[r],i,Math.max(this.sx[r],this.sz[r]),this.burn[r]===1)))}this.count=t,t>this.peak&&(this.peak=t);let r=this.counts;r[0]=0,r[1]=0;for(let e=0;e<t;e++){let t=this.type[e],n=this.meshes[t],i=r[t]++,a=Math.max(0,this.age[e]-(this.life[e]-1.2))/1.2;Tg.set(this.px[e],this.py[e]-a*.4,this.pz[e]),wg.set(this.qx[e],this.qy[e],this.qz[e],this.qw[e]);let o=1-a*.8;Eg.set(this.sx[e]*o,this.sy[e]*o,this.sz[e]*o),Cg.compose(Tg,wg,Eg),n.setMatrixAt(i,Cg);let s=this.tint[e],c=this.burn[e]?Math.max(0,1-this.age[e]/4):0;n.setColorAt(i,Dg.setRGB(s+c*.5,s+c*.08,s))}for(let e=0;e<2;e++){let t=this.meshes[e];if(t.count=r[e],t.visible=r[e]>0,r[e]>0){t.instanceMatrix.clearUpdateRanges(),t.instanceMatrix.addUpdateRange(0,r[e]*16),t.instanceMatrix.needsUpdate=!0;let n=t.instanceColor;n.clearUpdateRanges(),n.addUpdateRange(0,r[e]*3),n.needsUpdate=!0}}}copy(e,t){for(let n of this.floats)n[t]=n[e];this.burn[t]=this.burn[e],this.type[t]=this.type[e],this.rest[t]=this.rest[e]}dispose(){for(let e of this.meshes)e.geometry.dispose(),e.removeFromParent(),e.dispose();this.material.dispose()}},jg=60,Mg=8,Ng=class{mesh;material;geometry;aA;aB;x=new Float32Array(6);z=new Float32Array(6);r=new Float32Array(6);rot=new Float32Array(6);age=new Float32Array(6);seed=new Float32Array(6);heat=new Float32Array(6);alive=new Uint8Array(6);next=0;constructor(e,t){let n=new d;n.setAttribute(`position`,new j(new Float32Array([-1,0,1,1,0,1,1,0,-1,-1,0,-1]),3)),n.setIndex([0,1,2,0,2,3]),this.aA=new D(new Float32Array(24),4),this.aB=new D(new Float32Array(24),4),this.aA.setUsage(be),this.aB.setUsage(be),n.setAttribute(`iA`,this.aA),n.setAttribute(`iB`,this.aB),n.instanceCount=0,n.boundingSphere=new he(new T,1e4),this.geometry=n,this.material=ag(new A({name:`vfx_scorch`,side:0,uniforms:{...e.uniforms,uNoise:{value:t}},vertexShader:`
attribute vec4 iA; // x, z, radius, rotation
attribute vec4 iB; // opacity, seed, ember heat, -
varying vec2 vUv;
varying vec4 vB;
varying vec3 vW;
void main() {
  float c = cos(iA.w), s = sin(iA.w);
  vec2 p = vec2(c * position.x - s * position.z, s * position.x + c * position.z) * iA.z;
  vec3 w = vec3(iA.x + p.x, 0.018, iA.y + p.y);
  vW = w;
  vUv = position.xz;
  vB = iB;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`,fragmentShader:`
${e.glslLampField}
uniform sampler2D uNoise;
varying vec2 vUv;
varying vec4 vB;
varying vec3 vW;
void main() {
  vec2 uv = vUv;
  float rr = length(uv);
  if (rr > 1.0) discard;
  float seed = vB.y;
  float ang = atan(uv.y, uv.x);
  vec2 o = vec2(seed * 3.7, seed * 1.9);
  // blotch: irregular soot core
  float n1 = texture2D(uNoise, uv * 0.45 + o).r;
  float n2 = texture2D(uNoise, uv * 1.3 + o.yx).g;
  float core = 1.0 - smoothstep(0.25, 0.78, rr + (n1 - 0.5) * 0.55 + (n2 - 0.5) * 0.18);
  // radial blast streaks (noise stretched in polar coordinates)
  float st = texture2D(uNoise, vec2(ang * 0.95 + seed * 5.0, rr * 0.06 + seed)).r;
  float streak = smoothstep(0.45, 0.75, st) * (1.0 - smoothstep(0.35, 1.0, rr)) * smoothstep(0.1, 0.4, rr);
  float a = clamp(core * 0.92 + streak * 0.55, 0.0, 0.94) * vB.x;
  if (a < 0.003) discard;
  // soot lit by lamps / flashes / headlight (very dark albedo, wet sheen ignored)
  vec3 irr = nsLampLightN(vW, vec3(0.0, 1.0, 0.0)) + nsHeadlight(vW) * 0.5 + uAmbient;
  vec3 col = vec3(0.018, 0.016, 0.014) * irr * 0.3183;
  // glowing embers in the centre while hot
  float cells = texture2D(uNoise, uv * 1.7 + o * 2.0).b;
  float ember = smoothstep(0.62, 0.9, cells) * (1.0 - smoothstep(0.1, 0.6, rr)) * vB.z;
  vec3 emis = vec3(5.0, 1.1, 0.15) * ember * (0.75 + 0.25 * sin(uTime * 7.0 + cells * 30.0));
  float dist = length(vW - cameraPosition);
  float fogF = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
  vec3 rgb = (col * a + emis * a) * (1.0 - fogF) + uFogColor * fogF * a;
  gl_FragColor = vec4(rgb, a);
}`})),this.material.polygonOffset=!0,this.material.polygonOffsetFactor=-2,this.material.polygonOffsetUnits=-2,this.mesh=new te(n,this.material),this.mesh.name=`vfx_scorch`,this.mesh.frustumCulled=!1,this.mesh.layers.set(nt.DEFAULT),this.mesh.renderOrder=2,this.mesh.visible=!1}add(e,t,n,r){let i=this.next;this.next=(this.next+1)%6,this.x[i]=e,this.z[i]=t,this.r[i]=n,this.rot[i]=r*6.283,this.seed[i]=r,this.age[i]=0,this.heat[i]=1,this.alive[i]=1}clear(){this.alive.fill(0),this.geometry.instanceCount=0,this.mesh.visible=!1}update(e){let t=this.aA.array,n=this.aB.array,r=0;for(let i=0;i<6;i++){if(!this.alive[i])continue;let a=this.age[i]+=e;if(a>68){this.alive[i]=0;continue}let o=Math.min(1,a/.25)*(a>jg?1-(a-jg)/Mg:1),s=r*4;t[s]=this.x[i],t[s+1]=this.z[i],t[s+2]=this.r[i],t[s+3]=this.rot[i],n[s]=o,n[s+1]=this.seed[i],n[s+2]=Math.max(0,1-a/9)**1.5,n[s+3]=0,r++}this.geometry.instanceCount=r,this.mesh.visible=r>0,r>0&&(this.aA.needsUpdate=!0,this.aB.needsUpdate=!0)}dispose(){this.geometry.dispose(),this.material.dispose(),this.mesh.removeFromParent()}},Pg=`
uniform vec4 uWave0;   // xy centre (uv), z radius (uv-y units), w amplitude
uniform vec4 uWave1;
uniform vec2 uWaveW;   // ring thickness (uv-y units)
uniform vec4 uHaze0;   // xy base (uv), z half width (uv-y units), w strength
uniform vec4 uHaze1;
uniform vec2 uHazeH;   // column height (uv-y units)
uniform float uAspect;
uniform float uT;
uniform sampler2D uNoiseTex;

vec2 shockOffset(vec2 uv, vec4 w, float th) {
  vec2 d = uv - w.xy;
  d.x *= uAspect;
  float r = length(d);
  float x = (r - w.z) / th;
  if (abs(x) > 3.0) return vec2(0.0);
  // derivative-of-gaussian lens profile: compresses the image just outside the front
  float k = -x * exp(-x * x);
  vec2 o = d / max(r, 1e-4) * (k * w.w);
  o.x /= uAspect;
  return o;
}

vec2 hazeOffset(vec2 uv, vec4 h, float height) {
  vec2 d = uv - h.xy;
  d.x *= uAspect;
  if (d.y < -h.z * 0.3 || d.y > height || abs(d.x) > h.z * 1.6) return vec2(0.0);
  float across = 1.0 - smoothstep(h.z * 0.35, h.z * 1.6, abs(d.x));
  float up = smoothstep(-h.z * 0.3, h.z * 0.4, d.y) * (1.0 - smoothstep(height * 0.45, height, d.y));
  vec2 nuv = vec2(d.x / max(h.z, 1e-4) * 0.35, d.y / max(h.z, 1e-4) * 0.22 - uT * 0.9);
  vec2 n = texture2D(uNoiseTex, nuv).rg + texture2D(uNoiseTex, nuv * 2.1 + 0.37).rg * 0.5 - 0.75;
  return n * (h.w * across * up);
}

void mainUv(inout vec2 uv) {
  vec2 o = vec2(0.0);
  if (uWave0.w > 0.0) o += shockOffset(uv, uWave0, uWaveW.x);
  if (uWave1.w > 0.0) o += shockOffset(uv, uWave1, uWaveW.y);
  if (uHaze0.w > 0.0) o += hazeOffset(uv, uHaze0, uHazeH.x);
  if (uHaze1.w > 0.0) o += hazeOffset(uv, uHaze1, uHazeH.y);
  uv += o;
}
`,Fg=new T,Ig=class extends Fe{waves=[];haze=[];hazeCount=0;on=!0;warm=3;time=0;constructor(e){super(`NsVfxDistortion`,Pg,{blendFunction:ie.NORMAL,uniforms:new Map([[`uWave0`,new Ge(new c(0,0,0,0))],[`uWave1`,new Ge(new c(0,0,0,0))],[`uWaveW`,new Ge(new We(.02,.02))],[`uHaze0`,new Ge(new c(0,0,0,0))],[`uHaze1`,new Ge(new c(0,0,0,0))],[`uHazeH`,new Ge(new We(.1,.1))],[`uAspect`,new Ge(16/9)],[`uT`,new Ge(0)],[`uNoiseTex`,new Ge(e)]])});for(let e=0;e<2;e++)this.waves.push({active:!1,t:0,pos:new T,scale:1}),this.haze.push({pos:new T,width:1,height:3,strength:0})}shock(e,t){let n=this.waves.find(e=>!e.active);n||=this.waves[0].t>this.waves[1].t?this.waves[0]:this.waves[1],n.active=!0,n.t=0,n.pos.copy(e),n.scale=t}beginHaze(){this.hazeCount=0}pushHaze(e,t,n,r){if(this.hazeCount>=2){let i=this.haze[0].strength<this.haze[1].strength?0:1;if(this.haze[i].strength>=r)return;let a=this.haze[i];a.pos.copy(e),a.width=t,a.height=n,a.strength=r;return}let i=this.haze[this.hazeCount++];i.pos.copy(e),i.width=t,i.height=n,i.strength=r}clear(){for(let e of this.waves)e.active=!1;this.hazeCount=0}step(e,t){this.time+=e;let n=this.uniforms;n.get(`uT`).value=this.time,n.get(`uAspect`).value=t.aspect;let r=t.projectionMatrix.elements[5],i=n.get(`uWaveW`).value,a=!1;for(let o=0;o<2;o++){let s=this.waves[o],c=n.get(o===0?`uWave0`:`uWave1`).value;if(c.w=0,!s.active)continue;s.t+=e;let l=.55+.25*s.scale;if(s.t>l){s.active=!1;continue}Fg.copy(s.pos).applyMatrix4(t.matrixWorldInverse);let u=-Fg.z;if(u<1.5)continue;Fg.applyMatrix4(t.projectionMatrix);let d=s.scale,f=26*d*(1-Math.exp(-s.t*4.2))+1,p=.5*r/u,m=f*p,h=Math.max(.006,2.2*Math.sqrt(d)*p),g=s.t/l,_=.012*Math.sqrt(d)*Math.min(1,28/u)*(1-g)*(1-g)*Math.min(1,s.t/.03);m>1.8||(c.set(Fg.x*.5+.5,Fg.y*.5+.5,m,_),o===0?i.x=h:i.y=h,a=!0)}let o=n.get(`uHazeH`).value;for(let e=0;e<2;e++){let i=n.get(e===0?`uHaze0`:`uHaze1`).value;if(i.w=0,e>=this.hazeCount)continue;let s=this.haze[e];Fg.copy(s.pos).applyMatrix4(t.matrixWorldInverse);let c=-Fg.z;if(c<2||c>160)continue;Fg.applyMatrix4(t.projectionMatrix);let l=.5*r/c,u=1-Lg((c-90)/70);i.set(Fg.x*.5+.5,Fg.y*.5+.5,s.width*l,.0035*s.strength*u),e===0?o.x=s.height*l:o.y=s.height*l,a=!0}this.warm>0&&(this.warm--,a=!0),a!==this.on&&(this.on=a,this.blendMode.blendFunction=a?ie.NORMAL:ie.DST)}get active(){return this.on}};function Lg(e){let t=e<0?0:e>1?1:e;return t*t*(3-2*t)}function Rg(){let e=[],t=[],n=[];for(let n=0;n<=28;n++){let r=n/28,i=(1+.55*Math.sin(Math.min(1,r*2.2)*Math.PI*.5))*(1-r)**.75+.02;for(let n=0;n<=18;n++){let a=n/18*Math.PI*2;e.push(Math.cos(a)*i,Math.sin(a)*i,r),t.push(n/18,r)}}for(let e=0;e<28;e++)for(let t=0;t<18;t++){let r=e*19+t,i=r+18+1;n.push(r,i,r+1,r+1,i,i+1)}let r=new S;return r.setAttribute(`position`,new y(e,3)),r.setAttribute(`uv`,new y(t,2)),r.setIndex(n),r.computeVertexNormals(),r.boundingSphere=new he(new T,1e4),r}var zg=new O,Bg=new T,Vg=class{mesh;material;level=0;constructor(e,t,n){this.material=ag(new A({name:`vfx_nitro`,side:0,uniforms:{...e.uniforms,...t.uniforms,uNoise:{value:n},uLevel:{value:0},uPop:{value:1},uVfxTime:{value:0}},vertexShader:`
varying vec2 vUv;
varying vec3 vN;
varying vec3 vV;
varying float vDist;
varying float vSeed;
void main() {
  vUv = uv;
  vSeed = float(gl_InstanceID) * 0.37;
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
  vV = cameraPosition - wp.xyz;
  vDist = length(vV);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`,fragmentShader:`
${t.glsl}
${e.glslLampField}
uniform sampler2D uNoise;
uniform float uLevel;
uniform float uPop;
uniform float uVfxTime;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vV;
varying float vDist;
varying float vSeed;
void main() {
  float z = vUv.y;
  vec3 v = normalize(vV);
  float facing = abs(dot(normalize(vN), v));
  // optical depth through the cone ≈ facing; the silhouette is thin and dim (no hard rim)
  float thick = pow(facing, 1.5);
  float n = texture2D(uNoise, vec2(vUv.x * 2.0 + vSeed, z * 1.6 - uVfxTime * 11.0)).g;
  float n2 = texture2D(uNoise, vec2(vUv.x * 3.0 - vSeed, z * 0.8 - uVfxTime * 6.5)).r;
  // ragged, flickering tip
  float tip = 1.0 - smoothstep(0.45 + 0.3 * n2, 1.0, z);
  // shock diamonds: bright knots along the axis near the nozzle, seen through the middle only
  float fk = fract(z * 7.5 - 0.15) - 0.5;
  float diamonds = exp(-fk * fk * 34.0) * (1.0 - smoothstep(0.12, 0.62, z)) * smoothstep(0.04, 0.12, z);
  float core = exp(-z * 6.5);
  float mid = pow(thick, 2.6);
  vec3 blue = vec3(0.3, 0.55, 1.7);
  vec3 white = vec3(0.86, 0.94, 1.18);
  vec3 violet = vec3(0.65, 0.3, 1.25);
  vec3 col = blue * (1.7 * thick * (0.55 + 0.65 * n)) * tip;
  col += white * (3.6 * core * mid);
  col += mix(white, blue * 0.6, 0.35) * (2.2 * diamonds * mid);
  col += violet * (1.3 * smoothstep(0.3, 1.0, z) * tip * thick * (0.4 + n));
  float fogT = exp(-uFogDensity * uFogDensity * vDist * vDist);
  // planar-reflection pass (soft particles off there): the wet road only shows a dim smear
  float refl = uSoftParticles < 0.5 ? 0.3 : 1.0;
  gl_FragColor = vec4(col * (uLevel * uPop * fogT * refl * nsSoftFade(0.05)), 0.0);
}`})),this.mesh=new ee(Rg(),this.material,2),this.mesh.name=`vfx_nitro`,this.mesh.frustumCulled=!1,this.mesh.layers.set(nt.PARTICLES),this.mesh.renderOrder=12,this.mesh.visible=!1}set(e,t,n,r,i){Bg.set(r,r,i),zg.compose(t,n,Bg),this.mesh.setMatrixAt(e,zg),this.mesh.instanceMatrix.needsUpdate=!0}setLevel(e,t,n=1){this.level=e,this.material.uniforms.uLevel.value=e,this.material.uniforms.uPop.value=n,this.material.uniforms.uVfxTime.value=t,this.mesh.visible=e>.01}dispose(){this.mesh.geometry.dispose(),this.material.dispose(),this.mesh.removeFromParent(),this.mesh.dispose()}},Hg=.22,Ug=.5;function Wg(e,t){e.clearUpdateRanges(),e.addUpdateRange(0,t*4),e.needsUpdate=!0}var Gg=class{mesh;material;geometry;aP;aC;aD;n=0;constructor(e,t){let n=new d;n.setAttribute(`position`,new j(new Float32Array([-1,0,-1,1,0,-1,1,0,1,-1,0,1]),3)),n.setIndex([0,2,1,0,3,2]);let r=()=>{let e=new D(new Float32Array(96),4);return e.setUsage(be),e};this.aP=r(),this.aC=r(),this.aD=r(),n.setAttribute(`iP`,this.aP),n.setAttribute(`iC`,this.aC),n.setAttribute(`iD`,this.aD),n.instanceCount=0,n.boundingSphere=new he(new T,1e4),this.geometry=n,this.material=ag(new A({name:`vfx_ground_glow`,side:2,uniforms:{...e.uniforms,...t.uniforms},vertexShader:`
attribute vec4 iP;
attribute vec4 iC;
attribute vec4 iD;
varying vec2 vUv;
varying vec4 vC;
varying float vDist;
void main() {
  vec2 dir = iD.xy;
  vec2 side = vec2(-dir.y, dir.x);
  float r = iP.z;
  vec2 xz = iP.xy + (side * position.x + dir * position.z * iP.w) * r;
  vec3 wp = vec3(xz.x, iD.z, xz.y);
  vUv = position.xz;
  vC = iC;
  vDist = length(cameraPosition - wp);
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`,fragmentShader:`
${t.glsl}
${e.glslLampField}
varying vec2 vUv;
varying vec4 vC;
varying float vDist;
void main() {
  if (uSoftParticles < 0.5) discard; // reflection pass: the mirror would double the pool
  float r2 = dot(vUv, vUv);
  if (r2 >= 1.0) discard;
  float f = exp(-r2 * 3.2) - 0.04 * r2;
  f = max(0.0, f) * (1.0 - r2);
  float fogT = exp(-uFogDensity * uFogDensity * vDist * vDist);
  gl_FragColor = vec4(vC.rgb * (f * fogT), 0.0);
}`})),this.material.depthTest=!0,this.material.polygonOffset=!0,this.material.polygonOffsetFactor=-2,this.material.polygonOffsetUnits=-4,this.mesh=new te(n,this.material),this.mesh.name=`vfx_ground_glow`,this.mesh.frustumCulled=!1,this.mesh.layers.set(nt.PARTICLES),this.mesh.renderOrder=8,this.mesh.visible=!1}begin(){this.n=0}push(e,t,n,r,i,a,o=0,s=1,c=1,l=.03){if(this.n>=24||n<=0||r+i+a<.001)return;let u=this.aP.array,d=this.aC.array,f=this.aD.array,p=0;for(let n=0;n<this.n;n++){let r=n*4,i=e-u[r],a=t-u[r+1],o=u[r+2],s=f[r],c=f[r+1],l=(i*-c+a*s)/o,m=(i*s+a*c)/(o*u[r+3]),h=l*l+m*m;if(h>=1)continue;let g=Math.max(0,Math.exp(-h*3.2)-.04*h)*(1-h);p+=g*(.2126*d[r]+.7152*d[r+1]+.0722*d[r+2])}let m=.2126*r+.7152*i+.0722*a,h=Hg/(Hg+p);m*h>Ug&&(h=Ug/m),r*=h,i*=h,a*=h;let g=this.n++*4;u[g]=e,u[g+1]=t,u[g+2]=n,u[g+3]=c,d[g]=r,d[g+1]=i,d[g+2]=a,d[g+3]=0,f[g]=o,f[g+1]=s,f[g+2]=l,f[g+3]=0}end(){let e=this.n;this.geometry.instanceCount=e,this.mesh.visible=e>0,e!==0&&(Wg(this.aP,e),Wg(this.aC,e),Wg(this.aD,e))}clear(){this.n=0,this.end()}dispose(){this.geometry.dispose(),this.material.dispose(),this.mesh.removeFromParent()}},Kg={puffs:1e3,sparks:1500,debris:64,decals:6,explosions:6,fires:16,shockwaves:2,haze:2,fireLights:4},qg=1.5,Jg=2e3,Yg=3,Xg=Math.PI*2,Zg=class{active=!1;t=0;S=1;pos=new T;vel=new T;smoke=12;secondary=0;smokeAcc=0;columnAcc=0;patches=!1;light=0;lightPos=new T},Qg=class{active=!1;gen=0;target=null;fixed=new T;scale=1;duration=1;age=0;intensity=1;stopping=!1;stopAge=0;level=0;flameAcc=0;smokeAcc=0;emberAcc=0;lift=0;smokeMul=1;base=new T;light=0;lightPos=new T;coreAcc=0;prev=new T;tv=new T;hasPrev=!1;glow=0;patch=!1},Z=new T,$g=new T,e_=new w;new T(0,1,0);var t_=class{ctx;distortionEffects;ready;puffs;sparkSys;debrisSys;decals;nitro;distortion;glow;fireU=cg();blasts=[];fires=[];rnd=st(989758);time=0;glowTimer=0;nitroTarget=0;nitroIntensity=1;nitroPop=0;warm=3;lastNow=0;timeScale=1;cpuMs=0;ps=1;exL=new T;exR=new T;exQ=new ke;back=new T;src=new T;lightI=new Float32Array(Kg.explosions+Kg.fires);lightP=[];constructor(e){this.ctx=e;let{lighting:t}=e,n=e.engine.particles,r=ig();this.ready=r.ready,this.puffs=new fg(Math.round(Kg.puffs*qg),t,n,this.fireU,r.texture),this.sparkSys=new vg(Math.round(Kg.sparks*qg),t,n),this.debrisSys=new Ag(Kg.debris,t),this.decals=new Ng(t,r.texture),this.nitro=new Vg(t,n,r.texture),this.distortion=new Ig(r.texture),this.glow=new Gg(t,n),this.distortionEffects=[this.distortion],e.engine.scene.add(this.puffs.mesh,this.sparkSys.mesh,this.decals.mesh,this.nitro.mesh,this.glow.mesh,...this.debrisSys.meshes);for(let e=0;e<Kg.explosions;e++)this.blasts.push(new Zg);for(let e=0;e<Kg.fires;e++)this.fires.push(new Qg);for(let e=0;e<this.lightI.length;e++)this.lightP.push(new T);this.debrisSys.hooks={trail:(e,t,n,r,i,a,o,s,c)=>{let l=this.puffs.spawn,u=this.rnd;this.base(l),l.x=e,l.y=t,l.z=n,l.vx=(u()-.5)*.6,l.vy=.4+u()*.5,l.vz=(u()-.5)*.6;let d=Math.min(1,.3+s*.45);if(c&&o<.6){let s=this.sparkSys.spawn;s.x=e,s.y=t,s.z=n,s.vx=r,s.vy=i,s.vz=a,s.life=.3+u()*.15,s.heat=.62-o*.5,s.cool=2.5,s.size=.035+d*.04,s.drag=9,s.grav=0,s.bounce=0,s.kind=0,this.sparkSys.emit()}l.size0=d*.25,l.size1=d*(.9+u()*.4),l.grow=2,l.life=1+u()*.7,l.heat=0,l.dens=.34*(1-o*.7),l.stretch=-3.2,l.dirX=r,l.dirY=i,l.dirZ=a,l.albedo=.02,l.buoy=1,l.drag=2.4,l.wind=.8,l.turb=1.2,l.erode0=.18,l.erode1=.9,l.noise=.45,l.fadeIn=.3,l.rot=u()*Xg,l.rotV=(u()-.5)*1.5,this.puffs.emit()}}}explosion(e,t={}){let n=Math.max(.2,t.scale??1),r=this.blasts.find(e=>!e.active);r||=this.blasts.reduce((e,t)=>e.t>t.t?e:t),r.active=!0,r.t=0,r.S=n,r.pos.copy(e),t.velocity?r.vel.copy(t.velocity):r.vel.set(0,0,0),r.smoke=t.smoke??12,r.secondary=0,r.smokeAcc=0,r.columnAcc=0,r.patches=!1,r.light=0,this.detonate(r,t.debris!==!1)}attachFire(e,t,n){let r=this.startFire(e,null,t,n,.35,1);return this.handle(r)}sparks(e,t,n,r){let i=this.rnd,a=Math.max(1,Math.round(n*this.ps));$g.copy(t),$g.lengthSq()<1e-6&&$g.set(0,1,0),$g.normalize();let o=this.ctx.player,s=e.x-o.position.x,c=e.z-o.position.z,l=s*s+c*c<16,u=o.velocity,d=this.sparkSys.spawn;for(let t=0;t<a;t++){i_(Z,$g,.55,i);let t=r*(.3+i()*.8)*(l?.6:1),n=l?.5+i()*.4:0;d.x=e.x,d.y=Math.max(.02,e.y),d.z=e.z,d.vx=Z.x*t+u.x*n,d.vy=Z.y*t+i()*1.5,d.vz=Z.z*t+u.z*n,d.life=.45+i()*.9,d.heat=.8+i()*.3,d.cool=1.6+i()*2.2,d.size=.005+i()*.007,d.drag=.9,d.grav=1,d.bounce=.42,d.kind=0,this.sparkSys.emit()}}debris(e,t,n){let r=this.rnd,i=Math.max(1,Math.round(n*Math.min(1,.4+.6*this.ps))),a=this.ctx.player,o=(e.x-a.position.x)**2+(e.z-a.position.z)**2<16,s=o?a.velocity.x*.55:0,c=o?a.velocity.z*.55:0;for(let n=0;n<i;n++){let n=.06+r()*r()*.22;this.debrisSys.spawn(e.x+(r()-.5)*.4,Math.max(.1,e.y+(r()-.5)*.3),e.z+(r()-.5)*.4,t.x*(.5+r()*.6)+(r()-.5)*7+s*(.7+.5*r()),Math.abs(t.y)*.4+1.5+r()*4.5,t.z*(.5+r()*.6)+(r()-.5)*7+c*(.7+.5*r()),n,+(r()<.4),0,!1,10+r()*6)}let l=Math.round(i*4*this.ps),u=this.sparkSys.spawn;for(let n=0;n<l;n++)u.x=e.x+(r()-.5)*.6,u.y=Math.max(.05,e.y+(r()-.5)*.4),u.z=e.z+(r()-.5)*.6,u.vx=t.x*(.4+r()*.7)+(r()-.5)*8+s*(.6+.6*r()),u.vy=1+r()*4,u.vz=t.z*(.4+r()*.7)+(r()-.5)*8+c*(.6+.6*r()),u.life=2.5+r()*3,u.heat=1,u.cool=0,u.size=.008+r()*.01,u.drag=.35,u.grav=1,u.bounce=.22,u.kind=2,this.sparkSys.emit()}smokePuff(e,t,n){let r=this.rnd,i=Math.max(.15,n),a=this.puffs.spawn,o=Math.hypot(t.x,t.y,t.z);if(i<1){for(let n=0;n<2;n++){this.base(a);let s=n*.5*r();a.x=e.x-t.x*.05*s+(r()-.5)*.3*i,a.y=Math.max(.2,e.y+(r()-.5)*.2),a.z=e.z-t.z*.05*s+(r()-.5)*.3*i,a.vx=t.x*(.42+r()*.2)+(r()-.5)*.8,a.vy=t.y*.3+.5+r()*.7,a.vz=t.z*(.42+r()*.2)+(r()-.5)*.8,a.size0=(.25+r()*.15)*i,a.size1=(1.5+r()*1)*i,a.grow=1.4,a.life=1.5+r()*1.2,a.albedo=.07+r()*.05,a.dens=(.34+r()*.16)*Math.min(1,.6+i),a.buoy=.8,a.drag=1.8,a.wind=1,a.turb=1.1,a.erode0=.16,a.erode1=.95,a.noise=.55+r()*.15,a.floor=.5,a.fadeIn=.12,a.rot=r()*Xg,a.rotV=(r()-.5)*1.2,o>4&&(a.stretch=-(1+Math.min(1.6,o*.045)),a.dirX=t.x,a.dirY=0,a.dirZ=t.z),this.puffs.emit()}return}let s=Math.sqrt(Math.max(.4,this.ps)),c=Math.min(34,Math.max(6,Math.round((8+11*i)*s))),l=1/s**.5;for(let n=0;n<c;n++){this.base(a),r_(Z,r,.15);let o=Math.sqrt(r()),s=n%4==0;a.x=e.x+Z.x*o*.9*i,a.y=Math.max(.3,e.y+(Z.y*o*.55-.1)*i),a.z=e.z+Z.z*o*.9*i;let c=(s?.8+r()*1.6:3+r()*5)*Math.sqrt(i)*(.4+o),u=.25+r()*.45;a.vx=t.x*u+Z.x*c,a.vy=t.y*.3+.5+r()*1.5+Z.y*c*.45,a.vz=t.z*u+Z.z*c;let d=r()<.3;a.size0=(d?.4+r()*.2:.22+r()*.16)*i*l,a.size1=(d?1.5+r()*.6:.95+r()*.55)*i*l,a.grow=s?.9+r()*.6:2.2+r()*1.4,a.life=s?3+r()*2.5:1.1+r()*1.3,a.kind=0,a.heat=0,a.albedo=s?.18+r()*.08:.32+r()*.14,a.dens=s?.26+r()*.12:.14+r()*.12,a.buoy=.5+r()*.6,a.drag=s?1.3+r()*.6:2.4+r()*1,a.wind=.9,a.turb=1.2+r()*1,a.erode0=.14+r()*.06,a.erode1=.97,a.noise=.5+r()*.25,a.floor=.55,a.rot=r()*Xg,a.rotV=(r()<.5?-1:1)*(.25+r()*.6),a.fadeIn=.03+r()*.05,this.puffs.emit()}let u=this.sparkSys.spawn,d=Math.round(32*Math.sqrt(i)*this.ps);for(let n=0;n<d;n++){r_(Z,r,.1);let n=8+r()*r()*18;u.x=e.x+(r()-.5)*1.2,u.y=Math.max(.1,e.y-.3+r()*.5),u.z=e.z+(r()-.5)*1.2,u.vx=t.x*(.8+r()*.8)+Z.x*n,u.vy=.5+Z.y*n*.45,u.vz=t.z*(.8+r()*.8)+Z.z*n,u.life=.3+r()*.6,u.heat=.75+r()*.35,u.cool=2.2+r()*2,u.size=.006+r()*.008,u.drag=1.2+r()*.8,u.grav=1,u.bounce=.3,u.kind=0,this.sparkSys.emit()}let f=Math.max(3,Math.round(6*i*s));for(let n=0;n<f;n++){this.base(a);let n=r()*Xg,o=Math.cos(n),s=Math.sin(n);a.kind=1,a.x=e.x+o*.6*i,a.y=.3,a.z=e.z+s*.6*i;let c=(4+r()*5)*Math.sqrt(i);a.vx=t.x*.35+o*c,a.vy=.3+r()*.5,a.vz=t.z*.35+s*c,a.drag=2.6,a.size0=.3*i,a.size1=(1+r()*.6)*i,a.grow=1.8,a.life=1.4+r()*1,a.albedo=.3,a.dens=.2,a.buoy=.15,a.wind=1,a.turb=.8,a.erode0=.2,a.erode1=.95,a.noise=.6,a.floor=.35,a.rot=r()*Xg,a.rotV=(r()-.5)*1,a.fadeIn=.04,this.puffs.emit()}}setNitro(e,t){this.nitroTarget=+!!e,this.nitroIntensity=Math.max(0,Math.min(1.5,t))}reset(){this.puffs.clear(),this.sparkSys.clear(),this.debrisSys.clear(),this.decals.clear(),this.distortion.clear(),this.glow.clear();for(let e of this.blasts)e.active=!1;for(let e of this.fires)e.active&&e.gen++,e.active=!1,e.target=null;this.nitroTarget=0,this.nitro.setLevel(0,this.time);let e=this.fireU.uFireL.value;for(let t=0;t<e.length;t++)e[t].set(0,-1e3,0,0)}stats(){let e=0,t=0;for(let t of this.blasts)t.active&&e++;for(let e of this.fires)e.active&&t++;return{puffs:this.puffs.count,sparks:this.sparkSys.count,debris:this.debrisSys.count,peakPuffs:this.puffs.peak,peakSparks:this.sparkSys.peak,explosions:e,fires:t,cpuMs:this.cpuMs,distortion:this.distortion.active}}dispose(){this.puffs.dispose(),this.sparkSys.dispose(),this.debrisSys.dispose(),this.decals.dispose(),this.nitro.dispose(),this.distortion.dispose(),this.glow.dispose()}update(e,t){let n=performance.now(),r=this.ctx.quality.settings.particleScale;if(this.ps=r,this.puffs.budget=Math.min(this.puffs.capacity,Math.round(Kg.puffs*r)),this.sparkSys.budget=Math.min(this.sparkSys.capacity,Math.round(Kg.sparks*r)),e=Math.max(0,Math.min(e,.1)),this.time+=e,this.fireU.uVfxTime.value=this.time,this.distortion.beginHaze(),this.glow.begin(),e>0){for(let t of this.blasts)t.active&&this.stepBlast(t,e);for(let t of this.fires)t.active&&this.stepFire(t,e)}this.updateLights(e),this.updateNitro(e);let i=this.ctx.engine.camera;this.puffs.update(e,i);let a=performance.now(),o=this.lastNow>0?(a-this.lastNow)/1e3:1/60;if(this.lastNow=a,e>0&&o>1e-4){let t=Math.max(.08,Math.min(1,e/Math.min(.1,o)));this.timeScale+=(t-this.timeScale)*.25}if(this.sparkSys.material.uniforms.uShutter.value=.028*this.timeScale,this.sparkSys.update(e,this.time),this.debrisSys.update(e),this.decals.update(e),this.glow.end(),this.distortion.step(e,i),this.warm>0){this.warm--,this.puffs.mesh.visible=!0,this.sparkSys.mesh.visible=!0,this.decals.mesh.visible=!0,this.nitro.mesh.visible=!0,this.glow.mesh.visible=!0;for(let e of this.debrisSys.meshes)e.visible=!0}let s=performance.now()-n;this.cpuMs=this.cpuMs*.9+s*.1}detonate(e,t){let{ctx:n,rnd:r}=this,i=e.S,a=e.pos,o=this.ps,s=i**.55*o,c=1/Math.max(.4,o)**.3,l=this.puffs.spawn;this.base(l),l.x=a.x,l.y=a.y+.9*i,l.z=a.z,l.kind=2,l.size0=1.6*i,l.size1=4.5*i,l.grow=30,l.life=.06,l.dens=.99,l.fadeIn=.001,l.floor=0,this.puffs.emit(),l.size0=3.5*i,l.size1=7*i,l.life=.12,l.dens=.1,this.puffs.emit(),Z.set(a.x,a.y+1.6*i,a.z);let u=6e3*i*i;n.lighting.flash(Z,e_.setRGB(1,.62,.32),u*12e3/(12e3+u),.7),n.events.emit(`explosion`,{position:e.pos,scale:i}),Z.set(a.x,a.y+1.2*i,a.z),this.distortion.shock(Z,i);let d=Math.round(32*s);for(let t=0;t<d;t++)this.fireballPuff(e,1,c);let f=Math.round(10*s);for(let t=0;t<f;t++)this.fireballPuff(e,3,c);let p=Math.round(44*s);for(let t=0;t<p;t++){let n=t/p*Xg+r()*.2,o=Math.cos(n),s=Math.sin(n);this.base(l),l.kind=1;let u=t%3!=0,d=(u?24+r()*10:9+r()*6)*Math.sqrt(i);l.x=a.x+o*1.2*i,l.y=.25+r()*.3,l.z=a.z+s*1.2*i,l.vx=o*d+e.vel.x*.3,l.vy=.6+r()*1.2,l.vz=s*d+e.vel.z*.3,l.drag=u?3.4:2.2,l.size0=.5*i*c,l.size1=(u?2.4:3)*i*c,l.grow=2.2,l.life=u?.8+r()*.5:1.6+r()*.9,l.albedo=.08,l.dens=u?.22:.14,u&&(l.stretch=-1.9,l.dirX=o,l.dirY=0,l.dirZ=s),l.buoy=.25,l.wind=1,l.turb=1,l.erode0=.18,l.erode1=.92,l.noise=.45,l.floor=.25,l.rot=r()*Xg,l.rotV=(r()-.5)*1.2,l.fadeIn=.03,this.puffs.emit()}let m=this.sparkSys.spawn,h=Math.round(280*i**.6*o);for(let t=0;t<h;t++){r_(Z,r,.25);let t=(12+r()*r()*38)*i**.3;m.x=a.x+Z.x*.8*i,m.y=a.y+.6*i+Z.y*.5*i,m.z=a.z+Z.z*.8*i,m.vx=Z.x*t+e.vel.x*.5,m.vy=Z.y*t,m.vz=Z.z*t+e.vel.z*.5,m.life=1+r()*2,m.heat=.9+r()*.25,m.cool=.7+r()*1.4,m.size=.012+r()*.016,m.drag=.55+r()*.5,m.grav=1,m.bounce=.35,m.kind=0,this.sparkSys.emit()}let g=Math.round(46*i**.6*o);for(let e=0;e<g;e++){r_(Z,r,.5);let e=2+r()*7;m.x=a.x+Z.x*1.5*i,m.y=a.y+1*i+Z.y*i,m.z=a.z+Z.z*1.5*i,m.vx=Z.x*e,m.vy=Z.y*e+2,m.vz=Z.z*e,m.life=3+r()*4,m.heat=.8+r()*.3,m.cool=.25+r()*.35,m.size=.02+r()*.025,m.drag=1.2,m.grav=.12,m.bounce=.2,m.kind=1,this.sparkSys.emit()}if(t){let t=Math.min(30,Math.round(12+9*Math.sqrt(i)));for(let n=0;n<t;n++){r_(Z,r,.35);let t=r()<.3,n=(t?7+r()*9:10+r()*16)*i**.35,o=(t?.35+r()*.35:.1+r()*.25)*i**.3;this.debrisSys.spawn(a.x+Z.x*.6,a.y+.6+Z.y*.5,a.z+Z.z*.6,Z.x*n+e.vel.x*.6,Z.y*n+2,Z.z*n+e.vel.z*.6,o,t||r()<.4?1:0,r()<.6?.8+r()*.5:0,r()<.5,20+r()*8)}}this.decals.add(a.x,a.z,3.4*i*(.9+r()*.25),r())}fireballPuff(e,t,n){let r=this.rnd,i=e.S,a=this.puffs.spawn;this.base(a),r_(Z,r,.2);let o=t===2,s=t===3,c=!o&&r()<.25?1.6:1,l=(o?3+r()*6:s?5+r()*7:6+r()*10)*Math.sqrt(i)*c,u=e.pos;a.x=u.x+Z.x*.5*i,a.y=u.y+(.5+Z.y*.6)*i,a.z=u.z+Z.z*.5*i,a.vx=Z.x*l+e.vel.x*.6,a.vy=Z.y*l*.9+2,a.vz=Z.z*l+e.vel.z*.6,a.drag=4.2,a.size0=(.7+r()*.5)*i*n,a.size1=(o?1.9+r()*.6:2.3+r()*.9)*i*n,a.grow=o?2.4:3.2,a.life=3.2+r()*1.8,a.heat=s?.2+r()*.2:o?.95+r()*.2:.6+r()*.45,a.cool=s?2.5:((o?1:1.3)+r()*.6)/Math.sqrt(Math.max(1,i)),a.dens=s?.95:.88,a.albedo=.022,a.buoy=4.5,a.wind=.6,a.turb=2.5,a.rot=r()*Xg,a.rotV=(r()<.5?-1:1)*(.5+r()*.9),a.erode0=.06,a.erode1=.82,a.noise=.28,a.fadeIn=.015,a.floor=.4,this.puffs.emit()}stepBlast(e,t){let n=this.rnd,r=e.S,i=this.ps,a=r**.55*i,o=1/Math.max(.4,i)**.3;e.t,e.t+=t;let s=e.t,c=this.puffs.spawn,l=e.pos,u=(.9+1.6*Math.min(s,3)*Math.sqrt(r))*r,d=l.x+e.vel.x*Math.min(s,1)*.45,f=l.z+e.vel.z*Math.min(s,1)*.45,p=l.y+u,m=Math.round(16*a),h=Math.min(m,Math.floor(s/.25*m));for(;e.secondary<h;)this.fireballPuff(e,2,o),e.secondary++;let g=Math.sqrt(Math.max(1,r));if(s>.06*g&&s<2.2)for(e.smokeAcc+=t*20*a*(1-s/2.4);e.smokeAcc>=1;){--e.smokeAcc,this.base(c),r_(Z,n,s<.9*g?.45:0);let t=(1.6+n()*1.4)*r;c.x=d+Z.x*t,c.y=Math.max(.6*r,p+(Z.y-.35)*t),c.z=f+Z.z*t;let i=2+n()*3;c.vx=Z.x*i,c.vy=2.5+n()*2.5+Z.y*i,c.vz=Z.z*i,c.drag=1.5,c.size0=(1.3+n()*.6)*r*o,c.size1=(3.6+n()*1.6)*r*o,c.grow=.9,c.life=5+n()*4,c.heat=s<.8*g?.4+n()*.25:.1,c.cool=2.2/g,c.dens=.6+.3*Math.min(1,s/(1.2*g)),c.albedo=.02,c.buoy=2.2,c.wind=.7,c.turb=2.2,c.rot=n()*Xg,c.rotV=(n()-.5)*.9,c.erode0=.06,c.erode1=.88,c.noise=.2,c.fadeIn=.25,c.floor=.4,this.puffs.emit()}let _=e.smoke;if(s>.5&&s<_){let a=(s-.5)/Math.max(.5,_-.5);for(e.columnAcc+=t*5.5*r**.6*i*(1-a)**.7;e.columnAcc>=1;){--e.columnAcc,this.base(c);let t=n()*Xg,i=n()*1.3*r;c.x=l.x+Math.cos(t)*i,c.y=l.y+(1.2+n())*r,c.z=l.z+Math.sin(t)*i,c.vx=(n()-.5)*.8,c.vy=2.2+n()*2,c.vz=(n()-.5)*.8,c.drag=.7,c.size0=(1.6+n()*.6)*r*o,c.size1=(6+n()*3)*r*o,c.grow=.28,c.life=(8+n()*5)*Math.min(1.3,(_/12)**.4),c.heat=.03,c.cool=.5,c.dens=.78*(1-.45*a),c.albedo=.022,c.buoy=.55,c.wind=.9,c.turb=1,c.rot=n()*Xg,c.rotV=(n()-.5)*.35,c.erode0=.08,c.erode1=.9,c.noise=.17,c.fadeIn=.6,c.floor=.35,this.puffs.emit()}}if(!e.patches&&s>=.12){e.patches=!0;let t=Math.min(5,Math.round(2+1.2*r));for(let e=0;e<t;e++){let e=n()*Xg,t=(.3+n()*2.2)*r,i=this.startFire(null,null,(.45+n()*.45)*r**.7,(3+n()*4)*r**.4,0,.55);if(!i)break;i.intensity=.7,i.fixed.set(l.x+Math.cos(e)*t,0,l.z+Math.sin(e)*t)}}let v=s<.08?s/.08:Math.exp(-(s-.08)*1.5);if(e.light=9e3*r*r*v*(.85+.15*Math.sin(s*37+r)),e.lightPos.set(d,Math.max(1,p-.6*r),f),v>.02){let e=.9*v*Math.sqrt(r)*(.85+.15*Math.sin(s*31));this.glow.push(d,f,5+5*r,e,e*.5,e*.2)}s>Math.max(_,4)&&(e.active=!1)}startFire(e,t,n,r,i,a){let o=this.fires.find(e=>!e.active);return o||(o=this.fires.reduce((e,t)=>e.scale*(e.target?4:1)<t.scale*(t.target?4:1)?e:t),o.gen++),o.active=!0,o.target=e,o.scale=Math.max(.1,n),o.duration=r>0?r:1/0,o.age=0,o.intensity=1,o.stopping=!1,o.stopAge=0,o.level=0,o.flameAcc=0,o.smokeAcc=0,o.emberAcc=0,o.lift=i,o.smokeMul=a,o.light=0,o.coreAcc=0,o.hasPrev=!1,o.tv.set(0,0,0),o.glow=0,o.patch=!e,e&&o.fixed.copy(e.position),o}handle(e){if(!e)return{stop(){},setIntensity(){}};let t=e.gen;return{stop:()=>{e.active&&e.gen===t&&(e.stopping=!0)},setIntensity:n=>{e.active&&e.gen===t&&(e.intensity=Math.max(0,Math.min(1.5,n)))}}}stepFire(e,t){let n=this.rnd;e.age+=t,!e.stopping&&e.age>e.duration&&(e.stopping=!0),e.stopping&&(e.stopAge+=t);let r=Math.min(1,e.age/.35),i=e.stopping?Math.max(0,1-e.stopAge/.7):1;if(e.level=e.intensity*r*i,e.stopping&&i<=0){e.active=!1,e.gen++,e.light=0;return}let a=e.target?n_(e.target,this.src):e.fixed;if(e.hasPrev&&t>1e-4){let n=1-Math.exp(-10*t);$g.subVectors(a,e.prev).multiplyScalar(1/t),$g.lengthSq()>3600&&$g.setLength(60),e.tv.lerp($g,n)}e.prev.copy(a),e.hasPrev=!0;let o=e.base.set(a.x,Math.max(.05,a.y+e.lift),a.z),s=e.scale,c=e.level,l=this.ps,u=this.puffs.spawn,d=e.tv,f=-d.x*.045+og.x*.05,p=-d.z*.045+og.z*.05,m=Math.hypot(f,p);for(m>1.3&&(f*=1.3/m,p*=1.3/m),e.flameAcc+=t*26*s**.9*c*Math.max(.5,l);e.flameAcc>=1;){--e.flameAcc,this.base(u),u.kind=4;let t=n()*Xg,r=Math.sqrt(n())*.75*s,i=(.26+n()*.16)*s,a=(2.1+n()*1.1)*(e.patch?.7:1),c=f+(n()-.5)*.25,l=p+(n()-.5)*.25,m=1/Math.hypot(c,1,l),h=a*i*.8;u.x=o.x+Math.cos(t)*r+c*m*h,u.y=o.y+m*h-.1*s,u.z=o.z+Math.sin(t)*r+l*m*h,u.vx=d.x*.85+(n()-.5)*.6,u.vy=.4+n()*.8,u.vz=d.z*.85+(n()-.5)*.6,u.drag=.6,u.size0=i*.8,u.size1=i*(1.15+n()*.3),u.grow=2.2,u.stretch=-a,u.dirX=c,u.dirY=1,u.dirZ=l,u.life=.45+n()*.4,u.heat=.74+n()*.18-(e.patch?.16:0),u.cool=1.1+n()*.5,u.dens=.5,u.buoy=2.5,u.wind=.2,u.turb=2.5,u.erode0=.06+n()*.06,u.erode1=.62,u.noise=.32+n()*.14,u.fadeIn=.07,u.floor=0,this.puffs.emit()}for(e.coreAcc+=t*7*s**.8*c*Math.max(.5,l);e.coreAcc>=1;){--e.coreAcc,this.base(u);let t=n()*Xg,r=Math.sqrt(n())*.6*s;u.x=o.x+Math.cos(t)*r,u.y=o.y+.25*s,u.z=o.z+Math.sin(t)*r,u.vx=d.x*.9,u.vy=.5+n()*.5,u.vz=d.z*.9,u.drag=.6,u.size0=(.3+n()*.12)*s,u.size1=(.5+n()*.2)*s,u.grow=2.5,u.stretch=1.25,u.life=.35+n()*.3,u.heat=.66+n()*.12-(e.patch?.14:0),u.cool=1.6,u.dens=.55,u.albedo=.022,u.buoy=2,u.wind=.2,u.turb=1.5,u.rot=n()*Xg,u.rotV=(n()-.5)*2,u.erode0=.12,u.erode1=.7,u.noise=.45,u.fadeIn=.05,u.floor=0,this.puffs.emit()}for(e.smokeAcc+=t*6.5*s**.7*c*l*e.smokeMul;e.smokeAcc>=1;)--e.smokeAcc,this.base(u),u.x=o.x+(n()-.5)*.7*s+f*1.2*s,u.y=o.y+(1.3+n()*.6)*s,u.z=o.z+(n()-.5)*.7*s+p*1.2*s,u.vx=d.x*.5+(n()-.5)*.6,u.vy=1.8+n()*1.2,u.vz=d.z*.5+(n()-.5)*.6,u.drag=.7,u.size0=(.4+n()*.25)*s,u.size1=(2.2+n()*1.4)*s,u.grow=.32,u.life=7+n()*4,u.heat=.1,u.cool=.9,u.dens=.6+n()*.2,u.albedo=.025+n()*.02,u.buoy=.7,u.wind=1,u.turb=1.3,u.rot=n()*Xg,u.rotV=(n()-.5)*.5,u.erode0=.1,u.erode1=.96,u.noise=.3+n()*.1,u.fadeIn=.35,u.floor=.3,this.puffs.emit();e.emberAcc+=t*(e.patch?3:9)*s*c*l;let h=this.sparkSys.spawn;for(;e.emberAcc>=1;)--e.emberAcc,h.x=o.x+(n()-.5)*s,h.y=o.y+(.3+n()*.9)*s,h.z=o.z+(n()-.5)*s,h.vx=d.x*.7+(n()-.5)*2+og.x*.3,h.vy=2.5+n()*3.5,h.vz=d.z*.7+(n()-.5)*2+og.z*.3,h.life=1.5+n()*2.5,h.heat=.8+n()*.3,h.cool=.35+n()*.4,h.size=.012+n()*.016,h.drag=1.1,h.grav=.08,h.bounce=.2,h.kind=1,this.sparkSys.emit();let g=.78+.22*Math.sin(this.time*23+s*7)*Math.sin(this.time*9.7+s);e.glow+=(g*(.85+.3*n())-e.glow)*Math.min(1,t*18),e.light=1300*s*s*c*g,e.lightPos.set(o.x,o.y+.7*s,o.z);let _=.5*c*e.glow*Math.min(1.5,.55+.45*s);this.glow.push(o.x+f*.4*s,o.z+p*.4*s,2+2.6*s,_,_*.42,_*.13),e.duration>2.5&&c>.05&&(Z.set(o.x,o.y+.6*s,o.z),this.distortion.pushHaze(Z,.9*s,4.2*s,c*Math.min(1.5,s)))}updateLights(e){let t=0,n=this.lightI,r=this.lightP;for(let e of this.blasts)e.active&&e.light>1&&(n[t]=e.light,r[t].copy(e.lightPos),t++);for(let e of this.fires)e.active&&e.light>1&&(n[t]=e.light,r[t].copy(e.lightPos),t++);let i=this.fireU.uFireL.value,a=this.fireU.uFireR.value;for(let e=0;e<4;e++){let o=-1,s=0;for(let e=0;e<t;e++)n[e]>s&&(s=n[e],o=e);o<0?i[e].set(0,-1e3,0,0):(i[e].set(r[o].x,r[o].y,r[o].z,n[o]*.1),a[e]=3+Math.sqrt(n[o])*.03,n[o]=-n[o])}for(let e=0;e<t;e++)n[e]<0&&(n[e]=-n[e]);if(e<=0||t===0||(this.glowTimer-=e,this.glowTimer>0))return;this.glowTimer=.045+this.rnd()*.03;let o=0,s=0,c=0,l=0;for(let e=0;e<t;e++){let t=n[e];o+=t,s+=r[e].x*t,c+=r[e].y*t,l+=r[e].z*t}if(o<50)return;Z.set(s/o,c/o+Yg,l/o);let u=.7+this.rnd()*.55,d=o*.1*u;this.ctx.lighting.flash(Z,e_.setRGB(1,.43,.14),d*Jg/(Jg+d),.26)}updateNitro(e){let t=this.nitroTarget*this.nitroIntensity,n=this.nitro,r=n.level,i=t>n.level?20:13,a=t+(n.level-t)*Math.exp(-i*e);if(a<.02&&t===0&&(a=0),r<.05&&t>.05&&(this.nitroPop=1),this.nitroPop=Math.max(0,this.nitroPop-e/.16),n.setLevel(a,this.time,1+.9*this.nitroPop*this.nitroPop),n.level<=.01)return;let o=this.ctx,s=o.playerVisual,c=o.player;if(s){let e=s.anchors;e.exhaustL.updateWorldMatrix(!0,!1),e.exhaustR.updateWorldMatrix(!0,!1),e.exhaustL.getWorldPosition(this.exL),e.exhaustR.getWorldPosition(this.exR),s.root.getWorldQuaternion(this.exQ)}else{let e=c.heading,t=Math.sin(e),n=-Math.cos(e),r=Math.cos(e),i=Math.sin(e),a=(c.dims?.length??4.5)*.5-.05;this.exL.set(c.position.x-t*a-r*.45,.33,c.position.z-n*a-i*.45),this.exR.set(c.position.x-t*a+r*.45,.33,c.position.z-n*a+i*.45),this.exQ.copy(c.quaternion)}this.back.set(0,0,1).applyQuaternion(this.exQ);let l=this.rnd,u=n.level,d=c.velocity,f=Math.min(1,Math.hypot(d.x,d.z)/80),p=this.nitroPop;for(let e=0;e<2;e++){let t=e===0?this.exL:this.exR,r=.9+.2*l(),i=(.62+.38*u+.3*f)*r*(1+.35*p);n.set(e,t,this.exQ,.052*(.92+.12*l())*(.85+.15*u),i)}let m=(this.exL.x+this.exR.x)*.5+this.back.x*.55,h=(this.exL.z+this.exR.z)*.5+this.back.z*.55,g=.16*u*(.85+.3*l())*(1+p);this.glow.push(m,h,1.05,g*.32,g*.5,g,this.back.x,this.back.z,1.5),Z.set(m,Math.max(.1,(this.exL.y+this.exR.y)*.5-.1),h),this.distortion.pushHaze(Z,.55,.9,.35*u)}base(e){e.vx=e.vy=e.vz=0,e.rot=0,e.rotV=0,e.heat=0,e.cool=1,e.dens=.8,e.albedo=.06,e.buoy=0,e.drag=1,e.wind=.5,e.turb=0,e.kind=0,e.stretch=1,e.fadeIn=.05,e.erode0=.08,e.erode1=.7,e.noise=.32,e.floor=.35,e.grow=2}};function n_(e,t){let n=e,r=n.object;if(r&&r.position&&r.quaternion){let i=typeof n.yOffset==`number`?n.yOffset:0;if(t.set(0,i,0).applyQuaternion(r.quaternion).add(r.position),t.distanceToSquared(e.position)<9)return t}return t.copy(e.position)}function r_(e,t,n){let r=t()*2-1,i=t()*Xg,a=Math.sqrt(1-r*r);return e.set(Math.cos(i)*a,Math.abs(r)*(1-n)+n,Math.sin(i)*a),e.normalize()}function i_(e,t,n,r){let i=r()*Xg,a=Math.cos(n*Math.sqrt(r())),o=Math.sqrt(1-a*a),s=Math.abs(t.y)<.9?0:1,c=+(Math.abs(t.y)<.9);return a_.set(s,c,0).cross(t).normalize(),o_.copy(t).cross(a_),e.copy(t).multiplyScalar(a).addScaledVector(a_,Math.cos(i)*o).addScaledVector(o_,Math.sin(i)*o),e}var a_=new T,o_=new T;function s_(e){return new t_(e)}var c_=16/400;function l_(){let e=[];for(let t=0;t<16;t++)e.push(1);return{uWTime:{value:0},uWCamPos:{value:new T},uWCamVel:{value:new T},uWind:{value:new T(2,0,.8)},uWRoadFwd:{value:new We(0,-1)},uWRoadOrigin:{value:new We},uWRainLine:{value:e},uWRoof:{value:new c(0,0,0,-1)},uWRoofP:{value:new We(6.5,0)},uWViewport:{value:new We(1600,900)},uWIntensity:{value:1}}}var u_=`
#ifndef NS_WEATHER
#define NS_WEATHER
#define NS_WRAP_T ${400 .toFixed(1)}
#define NS_TAU 6.28318530718
#define NS_RAIN_LINE_N 16
uniform float uWTime;
uniform vec3 uWCamPos;
uniform vec3 uWCamVel;
uniform vec3 uWind;
uniform vec2 uWRoadFwd;
uniform vec2 uWRoadOrigin;
uniform float uWRainLine[NS_RAIN_LINE_N];
uniform vec4 uWRoof;
uniform vec2 uWRoofP;
uniform vec2 uWViewport;
uniform float uWIntensity;

float nsH11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
vec3 nsH31(float p) {
  vec3 p3 = fract(vec3(p) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xxy + p3.yzz) * p3.zyx);
}
vec3 nsH33(vec3 p3) {
  p3 = fract(p3 * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yxz + 33.33);
  return fract((p3.xxy + p3.yxx) * p3.zyx);
}
// Rain reaching world point p: tunnel coverage along the road + overpass deck shelter.
float nsRainCover(vec3 p) {
  float a = dot(p.xz - uWCamPos.xz, uWRoadFwd);
  float f = clamp((a - (${(-30).toFixed(1)})) / ${10 .toFixed(1)}, 0.0, float(NS_RAIN_LINE_N) - 1.001);
  int i = int(f);
  float c = mix(uWRainLine[i], uWRainLine[i + 1], f - float(i));
  float along = dot(p.xz - uWRoof.xy, uWRoof.zw);
  float under = (1.0 - smoothstep(uWRoofP.x - 1.2, uWRoofP.x + 0.6, abs(along))) * step(p.y, uWRoofP.y);
  return c * (1.0 - under);
}
// Low-beam cut-off: the player's beam barely lights what is above the headlamp horizon.
float nsBeamCut(vec3 p) {
  vec3 r = p - uHeadPos;
  float e = r.y / max(length(r.xz), 0.5);
  return mix(0.1, 1.0, smoothstep(0.1, -0.03, e));
}
// Lateral road offset of a world point (relative to the road centre line at the camera).
float nsRoadD(vec3 p) {
  vec2 r = vec2(-uWRoadFwd.y, uWRoadFwd.x);
  return dot(p.xz - uWRoadOrigin, r);
}
#endif
`,d_=new T(26,8,26),f_=new T(64,16,64),p_=.42,m_=.055,h_=.018,g_=`
#define NS_FALL_Q ${c_.toFixed(6)}
attribute vec4 aSeed;
uniform vec3 uRBoxMin[2];
uniform vec3 uRBoxSize[2];
uniform vec3 uRWindOff[2];
uniform float uRShutter;
uniform float uRDensity;
uniform float uRAlpha;
uniform float uRWidth;
/** x = isotropic lamp gain, y = lamp forward-scatter gain, z = headlight gain, w = ambient gain */
uniform vec4 uRGain;
/** Streak length cap and reference (px). */
uniform float uRMaxLen;
uniform float uRLenRef;
/** Lightning: diffuse sky light (linear RGB) added to the ambient term. */
uniform vec3 uRFlash;
varying vec3 vColor;
varying vec2 vQuad;
varying vec4 vMetrics;

void main() {
  bool nearBox = aSeed.w < 0.0;
  float frac = abs(aSeed.w);
  vec3 bmin = nearBox ? uRBoxMin[0] : uRBoxMin[1];
  vec3 bsize = nearBox ? uRBoxSize[0] : uRBoxSize[1];
  vec3 woff = nearBox ? uRWindOff[0] : uRWindOff[1];

  float h1 = nsH11(frac * 913.71 + aSeed.x * 7.3);
  float h2 = nsH11(aSeed.x * 517.13 + aSeed.z * 41.7);
  float h3 = nsH11(aSeed.y * 291.7 + aSeed.x * 13.1);
  // Quantised so every motion is exactly periodic over NS_WRAP_T.
  float fall = floor(mix(212.0, 276.0, h1)) * NS_FALL_Q;
  float w1 = NS_TAU * floor(mix(300.0, 800.0, h2)) / NS_WRAP_T;
  float w2 = NS_TAU * floor(mix(300.0, 800.0, h3)) / NS_WRAP_T;
  float amp = mix(0.03, 0.09, h3);
  float ph1 = uWTime * w1 + h2 * 40.0;
  float ph2 = uWTime * w2 + h1 * 40.0;
  vec3 turb = vec3(sin(ph1), 0.0, cos(ph2)) * amp;
  vec3 turbV = vec3(cos(ph1) * w1, 0.0, -sin(ph2) * w2) * amp;

  vec3 p = aSeed.xyz * bsize + woff + vec3(0.0, -fall * uWTime, 0.0) + turb;
  p = bmin + mod(p - bmin, bsize);
  vec3 q = (p - bmin) / bsize;
  float edge = smoothstep(0.0, 0.08, min(q.x, 1.0 - q.x)) * smoothstep(0.0, 0.08, min(q.z, 1.0 - q.z))
             * smoothstep(0.0, 0.12, 1.0 - q.y) * smoothstep(0.0, 0.03, q.y);
  float a = uRAlpha * edge * nsRainCover(p) * (1.0 - smoothstep(uRDensity - 0.05, uRDensity, frac));
  if (a < 0.002) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }

  vec3 vDrop = uWind + turbV - vec3(0.0, fall, 0.0);
  vec3 vRel = vDrop - uWCamVel;
  vec3 A = p;
  vec3 B = p - vRel * uRShutter;
  vec4 Av = viewMatrix * vec4(A, 1.0);
  vec4 Bv = viewMatrix * vec4(B, 1.0);
  const float NZ = -0.15;
  if (Av.z > NZ && Bv.z > NZ) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  if (Av.z > NZ) Av.xyz = mix(Bv.xyz, Av.xyz, (Bv.z - NZ) / (Bv.z - Av.z));
  if (Bv.z > NZ) Bv.xyz = mix(Av.xyz, Bv.xyz, (Av.z - NZ) / (Av.z - Bv.z));
  // No huge quads in the face.
  a *= smoothstep(0.5, 2.0, min(-Av.z, -Bv.z));

  vec2 halfVp = 0.5 * uWViewport;
  vec4 Ac = projectionMatrix * Av;
  vec4 Bc = projectionMatrix * Bv;
  vec2 sa = Ac.xy / Ac.w * halfVp;
  vec2 sb = Bc.xy / Bc.w * halfVp;
  float lenRaw = length(sb - sa);
  // Energy conservation: the drop's light is spread over its whole motion-blur path, so a
  // stretched streak is proportionally fainter (the reference length is about a standing-still streak).
  float energy = uRLenRef / max(lenRaw, uRLenRef);
  a *= pow(energy, 0.75);
  // On-screen length cap: only the newest part of a long streak is drawn (exact perspective
  // split of the segment), tapered towards the tail so it never ends in a hard line.
  float capped = 0.0;
  if (lenRaw > uRMaxLen) {
    float u = uRMaxLen / lenRaw;
    float wa = -Av.z;
    float wb = -Bv.z;
    float t = u * wa / (wb * (1.0 - u) + u * wa);
    Bv = mix(Av, Bv, t);
    Bc = projectionMatrix * Bv;
    sb = Bc.xy / Bc.w * halfVp;
    capped = 1.0;
  }
  float dA = -Av.z;
  float dB = -Bv.z;
  float focal = projectionMatrix[1][1] * halfVp.y;
  bool isA = position.y < 0.5;
  float depth = isA ? dA : dB;
  // Width in px: sub-pixel drops are drawn ~1.2 px wide with proportionally less energy (no shimmer
  // at pixel ratio 0.7); close drops are out of focus: wider, spread thinner.
  float wRaw = uRWidth * focal / depth;
  float wPx = clamp(wRaw, 1.2, 4.5);
  a *= clamp(wRaw / 1.2, 0.25, 1.0) * min(1.0, 2.2 / wPx);
  vec2 dir = sb - sa;
  float len = length(dir);
  dir = len > 1e-3 ? dir / len : vec2(0.0, 1.0);
  vec2 nrm = vec2(-dir.y, dir.x);
  float hw = wPx * 0.5 + 1.0;
  vec2 base = isA ? sa : sb;
  vec2 off = nrm * position.x * hw + dir * (isA ? -hw : hw);
  vec4 clip = isA ? Ac : Bc;
  clip.xy = (base + off) / halfVp * clip.w;
  gl_Position = clip;
  vQuad = vec2(position.x * hw, isA ? -hw : len + hw);
  vMetrics = vec4(wPx * 0.5, len, hw, capped);

  // Lighting: drops are invisible in darkness and light up only where light reaches them:
  // under a luminaire (downward cone, short reach), backlit by a lamp (forward scattering),
  // in the player's headlight beam, during explosion flashes and lightning.
  vec3 V = normalize(p - cameraPosition);
  vec3 iso = vec3(0.0);
  vec3 fwd = vec3(0.0);
  for (int i = 0; i < NS_MAX_LAMPS; i++) {
    vec3 lv = uLampPos[i] - p;
    float r2 = dot(lv, lv);
    vec3 L = lv * inversesqrt(max(r2, 1e-4));
    float under = smoothstep(-0.05, 0.55, L.y);
    vec3 c = uLampColor[i] * (under / ((r2 + 4.0) * (1.0 + r2 * (1.0 / 150.0))));
    iso += c * under;
    float cf = max(dot(L, V), 0.0);
    float cf2 = cf * cf; cf2 *= cf2;
    fwd += c * (cf2 * cf2);
  }
  for (int i = 0; i < uFlashPos.length(); i++) {
    vec3 lv = uFlashPos[i] - p;
    iso += uFlashColor[i] / (dot(lv, lv) + 9.0);
  }
  vec3 hv = normalize(p - uHeadPos);
  float hc = max(dot(hv, V), 0.0);
  float hcp = hc * hc; hcp *= hcp; hcp *= hcp;
  vec3 rad = (uAmbient + uRFlash) * uRGain.w + iso * uRGain.x + fwd * uRGain.y
           + nsHeadlight(p) * (uRGain.z * nsBeamCut(p) * (0.4 + 1.6 * hcp));
  float dist = length(p - cameraPosition);
  rad *= exp(-uFogDensity * uFogDensity * dist * dist);
  vColor = rad * a * mix(0.85, 1.15, h2);
}
`,__=`
varying vec3 vColor;
varying vec2 vQuad;
varying vec4 vMetrics;
void main() {
  float x = vQuad.x / max(vMetrics.x, 0.5);
  float prof = exp(-x * x * 1.3);
  float t = vQuad.y;
  float cap = smoothstep(-vMetrics.z, 0.0, t) * (1.0 - smoothstep(vMetrics.y, vMetrics.y + vMetrics.z, t));
  // newest end brightest; capped streaks fade out towards the tail
  float along = clamp(t / max(vMetrics.y, 1.0), 0.0, 1.0);
  float taper = 1.0 - along * mix(0.35, 0.95, vMetrics.w);
  gl_FragColor = vec4(vColor * (prof * cap * taper), 1.0);
}
`,v_=class{mesh;count;boxMin=[new T,new T];windOff=[new T,new T];uniforms;constructor(e,t,n){this.count=Math.max(64,Math.round(n));let r=new d;r.setAttribute(`position`,new y([-1,0,0,1,0,0,-1,1,0,1,1,0],3)),r.setIndex([0,2,1,1,2,3]);let i=new Float32Array(this.count*4),a=st(24301);for(let e=0;e<this.count;e++){i[e*4]=a(),i[e*4+1]=a(),i[e*4+2]=a();let t=e*.618034%1<p_,n=(e+.5)/this.count;i[e*4+3]=t?-n:n}r.setAttribute(`aSeed`,new D(i,4)),r.instanceCount=this.count,this.uniforms={uRBoxMin:{value:this.boxMin},uRBoxSize:{value:[d_,f_]},uRWindOff:{value:this.windOff},uRShutter:{value:1/48},uRDensity:{value:1.05},uRAlpha:{value:.4},uRWidth:{value:.016},uRGain:{value:new c(.02,.05,.013,.3)},uRMaxLen:{value:50},uRLenRef:{value:18},uRFlash:{value:new w(0,0,0)}};let o=new A({name:`nsRainStreaks`,uniforms:{...e.lighting.uniforms,...t,...this.uniforms},vertexShader:e.lighting.glslLampField+u_+g_,fragmentShader:__,transparent:!0,depthWrite:!1,depthTest:!0,blending:5,blendSrc:201,blendDst:201,fog:!1});this.mesh=new te(r,o),this.mesh.name=`rainStreaks`,this.mesh.frustumCulled=!1,this.mesh.renderOrder=10,this.mesh.layers.set(nt.MAIN_ONLY)}update(e,t,n,r,i,a,o,s,c){let l=this.uniforms;l.uRMaxLen.value=m_*s,l.uRLenRef.value=h_*s,l.uRFlash.value.setRGB(.3*c,.34*c,.42*c);let u=Math.max(-.8,e.y-2.3);this.place(0,d_,e,t,n,9,u,r),this.place(1,f_,e,t,n,26,u,r),l.uRShutter.value=i,l.uRDensity.value=a*1.05,l.uRAlpha.value=o;let d=Math.ceil(this.count*Math.min(1,a+.06));this.mesh.geometry.instanceCount=d,this.mesh.visible=d>0&&o>.001}place(e,t,n,r,i,a,o,s){this.boxMin[e].set(n.x+r*a-t.x*.5,o,n.z+i*a-t.z*.5),this.windOff[e].set(s.x%t.x,0,s.z%t.z)}dispose(){this.mesh.geometry.dispose(),this.mesh.material.dispose()}},y_=44,b_=`
attribute vec4 aSeed;
uniform vec2 uSBoxMin;
uniform float uSBox;
uniform float uSDensity;
uniform float uSAlpha;
varying vec3 vColor;
varying vec2 vUv;
varying float vT;
varying float vSeed;
void main() {
  float k = floor(mix(1350.0, 1900.0, aSeed.x));
  float life = NS_WRAP_T / k;
  float ph = uWTime / life + aSeed.y;
  float cyc = floor(ph);
  float t = fract(ph);
  vec3 h = nsH33(vec3(cyc * 0.7317 + aSeed.z * 97.13, aSeed.w * 131.7 + cyc * 0.1173, aSeed.x * 53.9 + cyc * 0.031));
  vec2 xz = uSBoxMin + mod(h.xy * uSBox - uSBoxMin, vec2(uSBox));
  vec3 p = vec3(xz.x, 0.0, xz.y);
  vec3 toCam = cameraPosition - p;
  float dist = length(toCam);
  float d = nsRoadD(p);
  float a = uSAlpha * nsRainCover(p + vec3(0.0, 0.1, 0.0))
          * step(-28.6, d) * step(d, 10.7)
          * (1.0 - smoothstep(14.0, 24.0, dist)) * smoothstep(2.2, 4.5, dist)
          * (1.0 - smoothstep(uSDensity - 0.05, uSDensity, aSeed.w));
  if (a < 0.002) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  float s = mix(0.035, 0.09, h.z * h.z);
  vec2 tc = normalize(toCam.xz + vec2(1e-4));
  vec3 right = vec3(tc.y, 0.0, -tc.x);
  vec3 wp = p + right * (position.x * s * 1.25) + vec3(0.0, position.y * s + 0.004, 0.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  vUv = position.xy;
  vT = t;
  vSeed = h.z;
  vec3 lp = p + vec3(0.0, 0.05, 0.0);
  vec3 V = normalize(lp - cameraPosition);
  float hc = max(dot(normalize(lp - uHeadPos), V), 0.0);
  float hcp = hc * hc; hcp *= hcp; hcp *= hcp; hcp *= hcp;
  vec3 rad = uAmbient * 2.0 + nsLampLight(lp) * 0.02 + nsHeadlight(lp) * (0.01 * (0.4 + 2.5 * hcp));
  rad *= exp(-uFogDensity * uFogDensity * dist * dist);
  vColor = rad * a;
}
`,x_=`
varying vec3 vColor;
varying vec2 vUv;
varying float vT;
varying float vSeed;
void main() {
  float t = vT;
  vec2 uv = vUv;               // x -1..1, y 0..1
  float R = 0.22 + 0.5 * sqrt(t);
  float H = 0.8 * sin(3.14159 * min(t * 1.5, 1.0)) * (0.7 + 0.3 * vSeed);
  // crown walls leaning outward
  float wallX = R + 0.3 * uv.y;
  float wall = exp(-pow(abs((abs(uv.x) - wallX) / 0.08), 2.0)) * (1.0 - smoothstep(H * 0.75, H, uv.y));
  // base ring seen in perspective
  float ring = exp(-pow(abs((length(vec2(uv.x, uv.y * 5.0)) - R) / 0.09), 2.0)) * 0.6;
  // droplets thrown off the rim
  float drops = 0.0;
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float side = mod(fi, 2.0) * 2.0 - 1.0;
    float spread = 0.25 + 0.55 * fract(vSeed * 7.3 + fi * 0.37);
    float vy = 0.7 + 0.6 * fract(vSeed * 3.1 + fi * 0.71);
    vec2 dp = vec2(side * (R + spread * t * 1.2), (vy * t * 2.2 - 2.6 * t * t) + H * 0.6);
    drops += smoothstep(0.1, 0.02, length((uv - dp) * vec2(1.0, 1.4)));
  }
  float shape = (wall * 0.7 + ring * 0.5 + drops) * (1.0 - t * t);
  gl_FragColor = vec4(vColor * shape * nsSoftFade(0.03), 1.0);
}
`,S_=class{mesh;count;boxMin=new We;u;constructor(e,t,n){this.count=Math.max(64,Math.round(n));let r=new d;r.setAttribute(`position`,new y([-1,0,0,1,0,0,-1,1,0,1,1,0],3)),r.setIndex([0,1,2,2,1,3]);let i=new Float32Array(this.count*4),a=st(23066);for(let e=0;e<this.count;e++)i[e*4]=a(),i[e*4+1]=a(),i[e*4+2]=a(),i[e*4+3]=(e+.5)/this.count;r.setAttribute(`aSeed`,new D(i,4)),r.instanceCount=this.count,this.u={uSBoxMin:{value:this.boxMin},uSBox:{value:y_},uSDensity:{value:1},uSAlpha:{value:1}};let o=new A({name:`nsRainSplashes`,uniforms:{...e.lighting.uniforms,...e.engine.particles.uniforms,...t,...this.u},vertexShader:e.lighting.glslLampField+u_+b_,fragmentShader:e.engine.particles.glsl+x_,transparent:!0,depthWrite:!1,depthTest:!0,blending:5,blendSrc:201,blendDst:201,fog:!1});this.mesh=new te(r,o),this.mesh.name=`rainSplashes`,this.mesh.frustumCulled=!1,this.mesh.layers.set(nt.PARTICLES)}update(e,t,n,r,i,a){this.boxMin.set(e+n*10-y_*.5,t+r*10-y_*.5),this.u.uSDensity.value=i*1.05,this.u.uSAlpha.value=a;let o=Math.ceil(this.count*Math.min(1,i+.06));this.mesh.geometry.instanceCount=o,this.mesh.visible=o>0&&a>.001}dispose(){this.mesh.geometry.dispose(),this.mesh.material.dispose()}},C_=10,w_=`
#define NS_MAX_TAILS 8
attribute vec3 aPos;
attribute vec3 aVel;
attribute vec4 aP;
uniform vec4 uTailPos[NS_MAX_TAILS];
uniform vec4 uTailDir[NS_MAX_TAILS];
uniform float uSprayShutter;
varying vec3 vColor;
varying vec2 vUv;
varying vec4 vInfo; // age, seed, kind, alpha
varying float vSizeM;
varying float vSpeck;
void main() {
  float size = aP.x;
  if (size <= 0.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  float age = aP.y;
  float seed = aP.z;
  float kind = floor(aP.w);
  float alpha = fract(aP.w);
  vec3 p = aPos;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  float depth = -mv.z;
  if (depth < 0.05) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }

  vec2 ax;
  float sx = size;
  float sy = size;
  vec2 vv = (viewMatrix * vec4(aVel - uWCamVel, 0.0)).xy;
  float vl = length(vv);
  if (kind > 0.5) {
    ax = vl > 1e-3 ? vv / vl : vec2(1.0, 0.0);
    sx = size + vl * uSprayShutter;
  } else {
    // mist: slightly streaked along its motion relative to the camera (atomised water, not puffs)
    float st = min(vl * uSprayShutter * 4.0 / size, 1.6);
    float ang = seed * NS_TAU + age * (seed - 0.5) * 2.0;
    vec2 rd = vec2(cos(ang), sin(ang));
    ax = st > 0.08 && vl > 1e-3 ? normalize(mix(rd, vv / vl, min(st * 3.0, 1.0))) : rd;
    sx = size * (1.0 + st);
    sy = size * (1.0 - 0.3 * min(st, 1.0));
  }
  vec2 ay = vec2(-ax.y, ax.x);
  mv.xy += ax * (position.x * sx) + ay * (position.y * sy);
  vSpeck = max(0.05, size * projectionMatrix[1][1] * 0.5 * uWViewport.y / depth / 45.0);
  gl_Position = projectionMatrix * mv;

  // life curve: quick fade-in, long soft fade-out
  float life = smoothstep(0.0, 0.07, age) * (1.0 - age) * (1.0 - age * 0.5);
  float a = alpha * life;
  // close to the lens: fade (but keep enough to briefly reduce visibility inside a spray wall)
  a *= kind > 0.5 ? smoothstep(1.5, 4.0, depth) : mix(0.0, 1.0, smoothstep(0.4, 3.2, depth));

  vec3 V = normalize(p - cameraPosition);
  vec3 fwd = vec3(0.0);
  for (int i = 0; i < NS_MAX_LAMPS; i++) {
    vec3 lv = uLampPos[i] - p;
    float r2 = dot(lv, lv);
    float cf = max(dot(lv * inversesqrt(max(r2, 1e-4)), V), 0.0);
    float cf4 = cf * cf; cf4 *= cf4;
    fwd += uLampColor[i] * (cf4 * cf4 / (r2 + 6.0));
  }
  vec3 tail = vec3(0.0);
  for (int j = 0; j < NS_MAX_TAILS; j++) {
    vec3 tv = p - uTailPos[j].xyz;
    float r2 = dot(tv, tv);
    float face = 0.25 + 0.75 * max(dot(tv * inversesqrt(max(r2, 1e-4)), uTailDir[j].xyz), 0.0);
    tail += vec3(1.0, 0.06, 0.025) * (uTailPos[j].w * face * face / (r2 * r2 * 0.35 + r2 + 0.6));
  }
  float hc = max(dot(normalize(p - uHeadPos), V), 0.0);
  float hcp = hc * hc; hcp *= hcp; hcp *= hcp;
  // headlights: mostly forward-scattered away from the viewer, so a spray wall ahead reads grey, not glowing
  vec3 head = nsHeadlight(p) * (0.0032 * nsBeamCut(p) * (0.6 + 0.9 * hcp));
  vec3 rad = uAmbient * 2.0 + nsLampLight(p) * 0.022 + fwd * 0.035 + head + tail;
  if (kind > 0.5) rad *= 2.2;
  float dist = length(p - cameraPosition);
  float fogF = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
  vColor = mix(rad, uFogColor, fogF);
  vUv = position.xy;
  vInfo = vec4(age, seed, kind, a);
  vSizeM = size;
}
`,T_=`
uniform sampler2D uNoise;
varying vec3 vColor;
varying vec2 vUv;
varying vec4 vInfo;
varying float vSizeM;
varying float vSpeck;
void main() {
  float r2 = dot(vUv, vUv);
  if (r2 > 1.0) discard;
  float age = vInfo.x;
  float seed = vInfo.y;
  float a;
  float spark = 0.0;
  if (vInfo.z > 0.5) {
    a = vInfo.w * smoothstep(1.0, 0.15, r2);
  } else {
    // noise-eroded soft billboard: low-freq body eroded with age, high-freq grain and
    // screen-scaled droplet speckle (Worley cells) so it reads as atomised water, not smoke
    vec2 nuv = vUv * (0.16 + 0.05 * vSizeM) + vec2(seed * 7.31, seed * 3.17 + age * 0.25);
    vec4 n = texture2D(uNoise, nuv);
    vec4 g = texture2D(uNoise, vUv * (0.4 + 0.25 * vSizeM) + vec2(seed * 11.7, seed * 5.3 - age * 0.4));
    float sp = texture2D(uNoise, vUv * vSpeck + vec2(seed * 3.7, seed * 9.1)).b;
    float body = (1.0 - r2);
    body *= body;
    float dens = body * (0.3 + 1.25 * n.r) - age * 0.5 - 0.06;
    dens = clamp(dens * 1.7, 0.0, 1.0);
    dens *= mix(0.35, 1.45, g.g);
    float dots = smoothstep(0.8, 0.97, sp) * clamp(dens * 3.0, 0.0, 1.0);
    a = vInfo.w * (dens * 0.9 + dots * 0.25);
    spark = dots;
  }
  a *= nsSoftFade(vInfo.z > 0.5 ? 0.1 : 0.7);
  gl_FragColor = vec4(vColor * (a * (1.0 + 0.6 * spark)), a * 0.7);
}
`,E_=null;function D_(){return E_||(E_=new qe().load(un(`assets/textures/noise_rgba.png`)),E_.wrapS=E_.wrapT=Ce,E_.minFilter=p),E_}var O_=class{mesh;cap;alive=0;data;buffer;age;life;size0;size1;drag;lift;grav;wake;free;freeTop=0;aliveFlag;seedCounter=0;tailPos=[];tailDir=[];u;constructor(e,t,n){this.cap=Math.max(128,Math.round(n));let r=this.cap;this.data=new Float32Array(r*C_),this.age=new Float32Array(r),this.life=new Float32Array(r),this.size0=new Float32Array(r),this.size1=new Float32Array(r),this.drag=new Float32Array(r),this.lift=new Float32Array(r),this.grav=new Float32Array(r),this.wake=new Float32Array(r*2),this.free=new Int32Array(r),this.aliveFlag=new Uint8Array(r);for(let e=0;e<r;e++)this.free[e]=r-1-e;this.freeTop=r;for(let e=0;e<8;e++)this.tailPos.push(new c(0,-1e3,0,0)),this.tailDir.push(new c(0,0,1,0));let i=new d;i.setAttribute(`position`,new y([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3)),i.setIndex([0,1,2,2,1,3]),this.buffer=new E(this.data,C_,1),this.buffer.setUsage(be),i.setAttribute(`aPos`,new u(this.buffer,3,0)),i.setAttribute(`aVel`,new u(this.buffer,3,3)),i.setAttribute(`aP`,new u(this.buffer,4,6)),i.instanceCount=r,this.u={uTailPos:{value:this.tailPos},uTailDir:{value:this.tailDir},uSprayShutter:{value:1/48},uNoise:{value:D_()}};let a=new A({name:`nsTyreSpray`,uniforms:{...e.lighting.uniforms,...e.engine.particles.uniforms,...t,...this.u},vertexShader:e.lighting.glslLampField+u_+w_,fragmentShader:e.engine.particles.glsl+T_,transparent:!0,depthWrite:!1,depthTest:!0,blending:5,blendSrc:201,blendDst:205,blendSrcAlpha:201,blendDstAlpha:205,fog:!1});this.mesh=new te(i,a),this.mesh.name=`tyreSpray`,this.mesh.frustumCulled=!1,this.mesh.renderOrder=5,this.mesh.layers.set(nt.PARTICLES)}get freeCount(){return this.freeTop}emit(e){if(this.freeTop===0)return;let t=this.free[--this.freeTop];this.aliveFlag[t]=1,this.alive++;let n=t*C_,r=this.data;r[n]=e.x,r[n+1]=e.y,r[n+2]=e.z,r[n+3]=e.vx,r[n+4]=e.vy,r[n+5]=e.vz,r[n+6]=e.size0,r[n+7]=0,this.seedCounter=(this.seedCounter+.6180339887)%1,r[n+8]=this.seedCounter,r[n+9]=e.kind+Math.min(.998,Math.max(.001,e.alpha)),this.age[t]=0,this.life[t]=Math.max(.05,e.life),this.size0[t]=e.size0,this.size1[t]=e.size1,this.drag[t]=e.drag,this.lift[t]=e.lift,this.grav[t]=e.grav,this.wake[t*2]=e.wakeX,this.wake[t*2+1]=e.wakeZ}kill(e){this.aliveFlag[e]=0,this.data[e*C_+6]=0,this.free[this.freeTop++]=e,this.alive--}update(e,t,n,r){this.u.uSprayShutter.value=r;let i=this.data;if(e>0&&this.alive>0)for(let r=0;r<this.cap;r++){if(!this.aliveFlag[r])continue;let a=this.age[r]+e,o=this.life[r];if(a>=o){this.kill(r);continue}this.age[r]=a;let s=r*C_,c=a/o,l=Math.exp(-a*1.6),u=t+this.wake[r*2]*l,d=n+this.wake[r*2+1]*l,f=1-Math.exp(-this.drag[r]*e),p=i[s+3],m=i[s+4],h=i[s+5];p+=(u-p)*f,h+=(d-h)*f,m+=-m*f*.6+(this.lift[r]-this.grav[r])*e;let g=i[s+1]+m*e;if(g<.03){if(this.grav[r]>1){this.kill(r);continue}g=.03,m<0&&(m=0)}i[s]+=p*e,i[s+1]=g,i[s+2]+=h*e,i[s+3]=p,i[s+4]=m,i[s+5]=h;let _=1-(1-c)*(1-c);i[s+6]=this.size0[r]+(this.size1[r]-this.size0[r])*_,i[s+7]=c}this.buffer.needsUpdate=!0,this.mesh.visible=this.alive>0}clear(){for(let e=0;e<this.cap;e++)this.aliveFlag[e]&&this.kill(e);this.buffer.needsUpdate=!0}dispose(){this.mesh.geometry.dispose(),this.mesh.material.dispose()}},Q={x:0,y:0,z:0,vx:0,vy:0,vz:0,size0:.3,size1:1,life:1,kind:0,alpha:.1,drag:2,lift:0,grav:0,wakeX:0,wakeZ:0},k_=625341585;function $(){return k_^=k_<<13,k_^=k_>>>17,k_^=k_<<5,(k_>>>0)/4294967296}var A_=()=>$()*2-1;function j_(e,t){let n=e*t,r=Math.floor(n);return r+ +($()<n-r)}var M_=0;function N_(e,t,n,r,i,a,o){M_>=8||(e.pool.tailPos[M_].set(t,n,r,o),e.pool.tailDir[M_].set(i,0,a,0),M_++)}function P_(){M_=0}function F_(e){for(let t=M_;t<8;t++)e.pool.tailPos[t].set(0,-1e3,0,0)}function I_(e,t,n){if(!t.alive&&!t.wrecked)return;let r=Math.hypot(t.velocity.x,t.velocity.z),i=t.heading,a=Math.sin(i),o=-Math.cos(i),s=Math.cos(i),c=Math.sin(i),l=.25+.75*t.brake,u=t.dims.length*.5-.1;N_(e,t.position.x-a*u+s*.7,.85,t.position.z-o*u+c*.7,-a,-o,l),N_(e,t.position.x-a*u-s*.7,.85,t.position.z-o*u-c*.7,-a,-o,l);let d=e.wetAt(t.s)*e.intensity,f=P(10,32,r)*d;if(f<=.001)return;let p=Math.min(1,r/65),m=e.scale*e.budget,h=t.velocity.x,g=t.velocity.z;for(let i=2;i<4;i++){let l=t.wheelContacts[i],u=i===2?-1:1,d=t.wheelSkid[i],_=j_((70+3.8*r)*f*(1+1.5*d)*m,n);for(let t=0;t<_;t++){let t=.35+$()*.3;Q.x=l.x-a*t+s*u*.06+A_()*.12,Q.z=l.z-o*t+c*u*.06+A_()*.12,Q.y=.18+$()*.2;let n=.25+.25*p+$()*.3,r=(1.3+$()*2)*(.55+.45*f)*(.8+.4*p),i=.3+$()*1.4;Q.vx=h*n+s*u*i+A_()*.7,Q.vz=g*n+c*u*i+A_()*.7,Q.vy=r,Q.size0=.18+$()*.08,Q.size1=.75+$()*.7+p*.45,Q.life=(.8+$()*.8)*(1-.35*p),Q.kind=0,Q.alpha=.11*(.6+.4*f),Q.drag=2.2,Q.lift=.5,Q.grav=0,Q.wakeX=h*(.35+.3*p),Q.wakeZ=g*(.35+.3*p),e.pool.emit(Q)}_=j_(70*f*m*(1+d),n);for(let t=0;t<_;t++){Q.x=l.x-a*.4+A_()*.1,Q.z=l.z-o*.4+A_()*.1,Q.y=.25+$()*.15;let t=.45+$()*.3;Q.vx=h*t+s*u*(.5+$())+A_()*.8,Q.vz=g*t+c*u*(.5+$())+A_()*.8,Q.vy=2+$()*2.5,Q.size0=Q.size1=.018+$()*.02,Q.life=.35+$()*.3,Q.kind=1,Q.alpha=.55,Q.drag=.8,Q.lift=0,Q.grav=9.8,Q.wakeX=h*.3,Q.wakeZ=g*.3,e.pool.emit(Q)}}let _=t.steerAngle,v=P(.025,.18,Math.abs(_));if(v>0){let r=_>0?-1:1;for(let i=0;i<2;i++){let a=t.wheelContacts[i],o=j_(110*f*v*m,n);for(let t=0;t<o;t++){Q.x=a.x+A_()*.15,Q.z=a.z+A_()*.15,Q.y=.15+$()*.15;let t=.4+$()*.3,n=2+$()*3.5;Q.vx=h*t+s*r*n,Q.vz=g*t+c*r*n,Q.vy=1+$()*1.8,Q.size0=.18,Q.size1=.9+$()*.6,Q.life=.5+$()*.5,Q.kind=0,Q.alpha=.12,Q.drag=2.6,Q.lift=.2,Q.grav=0,Q.wakeX=h*.3,Q.wakeZ=g*.3,e.pool.emit(Q)}}}}function L_(e,t,n,r,i,a,o,s){let c=Math.sin(n),l=-Math.cos(n),u=Math.cos(n),d=Math.sin(n),f=t.x-e.camX,p=t.z-e.camZ,m=Math.hypot(f,p);if(m>160)return;let h=i.length*.5;if(m<70){let n=.22+.7*o;N_(e,t.x-c*h+u*i.tailX,i.tailY,t.z-l*h+d*i.tailX,-c,-l,n),N_(e,t.x-c*h-u*i.tailX,i.tailY,t.z-l*h-d*i.tailX,-c,-l,n)}let g=Math.abs(r),_=P(9,30,g)*e.wetAt(a)*e.intensity;if(_<=.002)return;let v=i.height>2.4,y=m<55?1:m<100?.5:.25,b=y===1?1:y===.5?1.3:1.6,x=e.scale*e.budget*y,S=c*r,C=l*r,w=i.width*.5-.25,T=Math.min(1,g/35);for(let n=-1;n<=1;n+=2){let r=j_((v?120:60)*_*(.5+.5*T)*x,s);for(let i=0;i<r;i++){let r=v?$()<.35?-h*(.1+$()*.8):-h-$()*.5:-h*.55-$()*.6;Q.x=t.x+c*r+u*n*w+A_()*.2,Q.z=t.z+l*r+d*n*w+A_()*.2,Q.y=v?.3+$()*.9:.2+$()*.25;let i=(v?.4:.25)+$()*.3,a=.2+$()*(v?1.6:1.1);Q.vx=S*i+u*n*a+A_()*.8,Q.vz=C*i+d*n*a+A_()*.8,Q.vy=v?.9+$()*1.6:1+$()*1.6,Q.size0=(v?.6:.28)*b,Q.size1=(v?2.8+$()*1.8:1.2+$()*.8)*b,Q.life=v?1.9+$()*1.3:1+$()*.7,Q.kind=0,Q.alpha=(v?.1:.12)*(.6+.4*_)*(y===1?1:1.15),Q.drag=v?1.5:2.1,Q.lift=.35,Q.grav=0,Q.wakeX=S*(v?.5:.35),Q.wakeZ=C*(v?.5:.35),e.pool.emit(Q)}}if(v){let n=j_(70*_*T*x,s);for(let r=0;r<n;r++){let n=A_()*w;Q.x=t.x-c*(h+.5+$()*1.5)+u*n,Q.z=t.z-l*(h+.5+$()*1.5)+d*n,Q.y=.8+$()*Math.max(.5,i.height-1.4),Q.vx=S*(.55+$()*.25)+A_()*.8,Q.vz=C*(.55+$()*.25)+A_()*.8,Q.vy=A_()*.4,Q.size0=1.4*b,Q.size1=(3.5+$()*2)*b,Q.life=2.2+$()*1.2,Q.kind=0,Q.alpha=.06*(.6+.4*_),Q.drag=1.1,Q.lift=.1,Q.grav=0,Q.wakeX=S*.55,Q.wakeZ=C*.55,e.pool.emit(Q)}}}function R_(e,t,n,r){let i=Math.max(.2,n),a=r?r.x*.3:0,o=r?r.z*.3:0,s=Math.round(90*i*Math.min(1.5,e.scale+.3));for(let n=0;n<s;n++){let n=$()*Math.PI*2,r=(3+$()*5)*Math.sqrt(i);Q.x=t.x+Math.cos(n)*.3*i,Q.z=t.z+Math.sin(n)*.3*i,Q.y=Math.max(.05,t.y)+$()*.2,Q.vx=Math.cos(n)*r+a,Q.vz=Math.sin(n)*r+o,Q.vy=(2.5+$()*4.5)*Math.sqrt(i),Q.size0=Q.size1=.025+$()*.035,Q.life=.6+$()*.7,Q.kind=1,Q.alpha=.7,Q.drag=.5,Q.lift=0,Q.grav=9.8,Q.wakeX=0,Q.wakeZ=0,e.pool.emit(Q)}let c=Math.round(36*i*Math.min(1.5,e.scale+.3));for(let n=0;n<c;n++){let n=$()*Math.PI*2,r=$(),s=(1+r*4)*Math.sqrt(i);Q.x=t.x+Math.cos(n)*.5*i*r,Q.z=t.z+Math.sin(n)*.5*i*r,Q.y=Math.max(.1,t.y)+$()*.4*i,Q.vx=Math.cos(n)*s+a,Q.vz=Math.sin(n)*s+o,Q.vy=(1+$()*3)*Math.sqrt(i),Q.size0=.4*i,Q.size1=(2+$()*2)*i,Q.life=1.2+$()*1.4,Q.kind=0,Q.alpha=.16,Q.drag=1.8,Q.lift=.3,Q.grav=0,Q.wakeX=e.windX,Q.wakeZ=e.windZ,e.pool.emit(Q)}}function z_(e,t,n){let r=t.traffic;if(!r)return;let i=r.vehicles;for(let t=0;t<i.length;t++){let r=i[t];r.mode!==`wreck`&&L_(e,r.position,r.heading,r.speed,r.def,r.s,r.braking,n)}let a=r.oncoming;if(a)for(let r=0;r<a.length;r++){let i=a[r],o=i.speed??26,s=i.s??t.player.s;L_(e,i.position,i.heading,o,i.def,s,0,n)}}var B_=`
#define NS_LDROPS 20
uniform vec4 uLDrops[NS_LDROPS];
uniform vec4 uLDropsB[NS_LDROPS];
uniform float uLMicro;
uniform float uLOn;
vec4 nsLensHit;

// Drops live only in the side bands and along the top edge: never over the car or the road ahead.
float nsLensMask(vec2 p) {
  float side = 1.0 - smoothstep(0.11, 0.2, min(p.x, 1.0 - p.x));
  float top = smoothstep(0.8, 0.9, p.y);
  return max(side, top);
}
vec3 nsLensHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yxz + 33.33);
  return fract((p3.xxy + p3.yzz) * p3.zyx);
}

void mainUv(inout vec2 uv) {
  nsLensHit = vec4(0.0);
  if (uLOn < 0.5) return;
  float m = nsLensMask(uv);
  if (m <= 0.0) return;
  vec2 asp = vec2(aspect, 1.0);
  vec2 o = vec2(0.0);
  float best = 0.0;
  for (int i = 0; i < NS_LDROPS; i++) {
    vec4 d = uLDrops[i];
    if (d.z <= 0.0) continue;
    vec4 b = uLDropsB[i];
    vec2 q = (uv - d.xy) * asp / d.z;
    float al = dot(q, b.xy);
    float ac = dot(q, vec2(-b.y, b.x));
    // trail behind the drop (opposite to its motion) is elongated and thinner
    float tail = al < 0.0 ? 1.0 : 0.0;
    al = al / (1.0 + d.w * tail);
    ac = ac / (1.0 - 0.35 * tail * smoothstep(0.0, 1.0, -al));
    float r2 = al * al + ac * ac;
    if (r2 >= 1.0) continue;
    float w = smoothstep(1.0, 0.72, r2) * b.z;
    float hgt = sqrt(1.0 - r2);
    // inverted, minified mini view of the scene around the drop
    o += -q * d.z * (2.3 + 1.6 * hgt) / asp * w;
    if (w > best) { best = w; nsLensHit = vec4(al, ac, w, hgt); }
  }
  // micro droplets near the edges
  if (uLMicro > 0.0) {
    const float CELL = 0.022;
    vec2 g = uv * asp / CELL;
    vec2 id = floor(g);
    vec2 f = fract(g) - 0.5;
    vec3 h = nsLensHash(id + 17.0);
    float edge = smoothstep(0.3, 0.48, max(abs(uv.x - 0.5) * 0.92, abs(uv.y - 0.5)));
    if (h.x < uLMicro * edge * 0.3) {
      vec2 c = (h.yz - 0.5) * 0.4;
      float rr = 0.16 + 0.2 * fract(h.x * 37.7 + h.y);
      vec2 q = (f - c) / rr;
      float r2 = dot(q, q);
      if (r2 < 1.0) {
        float w = smoothstep(1.0, 0.55, r2) * smoothstep(0.0, 0.25, uLMicro);
        o += -q * rr * CELL * 1.6 / asp * w;
        if (w * 0.6 > best) nsLensHit = vec4(q, w * 0.6, sqrt(1.0 - r2));
      }
    }
  }
  uv += o * m;
  nsLensHit.z *= m;
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  outputColor = inputColor;
  float w = nsLensHit.z;
  if (w <= 0.0) return;
  // a refracted lamp / flame stays a small highlight, not a glowing disc (bloom follows)
  float l0 = max(max(inputColor.r, inputColor.g), inputColor.b);
  outputColor.rgb *= mix(1.0, min(1.0, 1.2 / max(l0, 1e-4)), w);
  vec2 q = nsLensHit.xy;
  float r = length(q);
  float rim = smoothstep(0.55, 0.98, r);
  outputColor.rgb *= 1.0 - 0.5 * rim * w;
  vec3 n = normalize(vec3(q, nsLensHit.w * 1.3 + 0.05));
  float spec = pow(max(dot(n, normalize(vec3(-0.35, 0.6, 0.72))), 0.0), 48.0);
  float lum = dot(inputColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  outputColor.rgb += vec3(spec * w * (0.04 + 0.25 * min(lum, 1.5)));
  // faint edge catch-light so drops read even over dark areas
  outputColor.rgb += vec3(0.9, 0.85, 0.8) * (0.012 * smoothstep(0.75, 0.97, r) * (1.0 - smoothstep(0.97, 1.0, r)) * w);
}
`,V_=class extends Fe{a=[];b=[];drops=[];amount=0;spawnAcc=0;primed=!1;rs=324508639;enabled=!0;constructor(){let e=[],t=[];for(let n=0;n<20;n++)e.push(new c(0,0,0,0)),t.push(new c(0,-1,0,0));super(`NsLensRain`,B_,{blendFunction:ie.SET,uniforms:new Map([[`uLDrops`,new Ge(e)],[`uLDropsB`,new Ge(t)],[`uLMicro`,new Ge(0)],[`uLOn`,new Ge(1)]])}),this.a=e,this.b=t;for(let e=0;e<20;e++)this.drops.push({x:0,y:0,r:0,vx:0,vy:0,age:0,alpha:0,live:!1,seed:0})}rnd(){let e=this.rs;return e^=e<<13,e^=e>>>17,e^=e<<5,this.rs=e,(e>>>0)/4294967296}mask(e,t){let n=Math.min(e,1-e),r=n<.11?1:n>.2?0:(.2-n)/.09,i=t>.9?1:t<.8?0:(t-.8)/.1;return Math.max(r,i)}tick(e,t,n){let r=this.uniforms,i=+!!this.enabled;r.get(`uLOn`).value=i;let a=this.enabled?n:0;if(!this.primed&&this.enabled&&a>.05){this.primed=!0,this.amount=a;for(let e=0;e<9;e++)this.spawn(.5+this.rnd()*4)}let o=a>this.amount?.35:.55;if(this.amount=a+(this.amount-a)*Math.exp(-o*e),r.get(`uLMicro`).value=this.amount,!this.enabled)return;let s=Math.min(1,Math.max(0,(t-6)/28)),c=this.amount*(2.2-1.8*s);for(this.spawnAcc+=c*e;this.spawnAcc>=1;)--this.spawnAcc,this.spawn();for(let t=0;t<20;t++){let n=this.drops[t],r=this.a[t],i=this.b[t];if(!n.live){r.z=0;continue}n.age+=e;let a=n.x-.5,o=n.y-.45,c=Math.hypot(a,o)+1e-4,l=s*(.35+18*n.r),u=a/c*l,d=o/c*l+l*.35,f=Math.max(0,n.r-.017);d-=f*5*(1-s),u+=Math.sin(n.age*2.3+n.seed*20)*f*.6*(1-s);let p=1-Math.exp(-3*e);n.vx+=(u-n.vx)*p,n.vy+=(d-n.vy)*p,n.x+=n.vx*e,n.y+=n.vy*e,n.r=Math.min(.022,n.r+e*5e-4*this.amount*(1-s));let m=Math.min(1,n.age/.2),h=this.mask(n.x,n.y)<.05;if(n.alpha=h?Math.max(0,n.alpha-e*2):m,n.x<-.08||n.x>1.08||n.y<-.08||n.y>1.08||h&&n.alpha<=0){n.live=!1,r.z=0;continue}let g=Math.hypot(n.vx,n.vy);r.set(n.x,n.y,n.r,Math.min(4,g/Math.max(n.r,.001)*.05));let _=n.alpha*Math.min(1,this.amount*1.5)*(1-.45*s);g>1e-4?i.set(n.vx/g,n.vy/g,_,n.seed):i.set(0,-1,_,n.seed)}}spawn(e=0){let t=-1;for(let e=0;e<20;e++)if(!this.drops[e].live){t=e;break}if(t<0)return;let n=0,r=0;for(let e=0;e<8;e++){if(this.rnd()<.8){let e=this.rnd()*.15;n=this.rnd()<.5?e:1-e,r=.06+this.rnd()*.88}else n=this.rnd(),r=.86+this.rnd()*.1;if(this.mask(n,r)>.6)break}if(this.mask(n,r)<=.6)return;let i=this.drops[t];i.x=n,i.y=r;let a=this.rnd();i.r=.006+a*a*.014,i.vx=0,i.vy=0,i.age=e,i.alpha=0,i.seed=this.rnd(),e>0&&(i.r+=e*6e-4),i.live=!0}reset(){for(let e of this.drops)e.live=!1;for(let e of this.a)e.z=0;this.amount=0,this.spawnAcc=0,this.primed=!1}},H_=1/48,U_=832;function W_(e){let t=e.engine.scene,n=l_(),r,i,a,o=new V_,s=s=>{r=new v_(e,n,s.rainCount),i=new S_(e,n,1300*s.particleScale),a=new O_(e,n,2500*s.particleScale),t.add(r.mesh,i.mesh,a.mesh),o.enabled=s.lensRain},c=()=>{t.remove(r.mesh,i.mesh,a.mesh),r.dispose(),i.dispose(),a.dispose()};s(e.quality.settings),e.events.on(`quality`,e=>{let t=e.settings;(t.rainCount!==r.count||Math.round(2500*t.particleScale)!==a.cap)&&(c(),s(t)),o.enabled=t.lensRain});let l=1,u=0,d=0,f=e.player.s,p=1,m=0,h=0;e.events.on(`lightning`,e=>{m=Math.max(m,Math.min(1,e.intensity)),h=0});let g=!1,_=new T,v=new T,y=new T,b=new T,x=new T,S=new We,C={s:0,x:0,z:0,h:0,k:0,tx:0,tz:-1,rx:1,rz:0},w={s:0,d:0},E=n.uWRainLine.value,D={pool:null,wetAt:t=>e.world.rainAt(t),camX:0,camZ:0,intensity:1,budget:1,scale:1,windX:0,windZ:0};function ee(t,s){let c=e.engine.camera,T=c.position,ee=e.time.rawDt>0?e.time.rawDt:t,O=ee>0?Math.min(2,t/ee):1;u=(u+t)%400,n.uWTime.value=u,g&&t>1e-5?(y.subVectors(T,_).divideScalar(t),y.lengthSq()>25600&&y.copy(e.player.velocity),v.x=F(v.x,y.x,14,t),v.y=F(v.y,y.y,14,t),v.z=F(v.z,y.z,14,t)):g||v.copy(e.player.velocity),_.copy(T),g=!0,n.uWCamPos.value.copy(T),n.uWCamVel.value.copy(v),e.road.project(T.x,T.z,f,w),f=w.s,e.road.frameAt(f,C),n.uWRoadFwd.value.set(C.tx,C.tz),n.uWRoadOrigin.value.set(C.x,C.z);let k=0;for(let t=0;t<16;t++){let n=e.world.rainAt(f+-30+t*10);E[t]=n,k=Math.max(k,n)}let te=e.world.nextOverpass(f-30),ne=0;te!==null&&te-f<140?(e.road.frameAt(te,C),n.uWRoof.value.set(C.x,C.z,C.tx,C.tz),n.uWRoofP.value.set(6.5,en),Math.abs(te-f)<6.5&&T.y<6.2&&(ne=1)):n.uWRoofP.value.set(0,-100);let re=e.world.rainAt(f)*(1-ne);p=F(p,re,3,t),d+=t;let ie=ut(d*.23,7)*2-1,ae=ut(d*.9,11)*2-1,oe=2.2+2*ie+.8*ae,se=.9+1.2*(ut(d*.17,3)*2-1);n.uWind.value.set(oe,0,se),b.x=(b.x+oe*t)%U_,b.z=(b.z+se*t)%U_,e.engine.renderer.getDrawingBufferSize(S),n.uWViewport.value.copy(S),n.uWIntensity.value=l,c.getWorldDirection(x);let ce=x.x,le=x.z,ue=Math.hypot(ce,le);ue>.001?(ce/=ue,le/=ue):(ce=C.tx,le=C.tz);let de=H_*O,fe=O<1?Math.min(2.5,1/Math.sqrt(Math.max(O,.05))):1,pe=k>.001&&l>.001,A=0;m>0&&(h+=ee,A=m*Math.exp(-h*7)*(h<.12||h>.2?1:.35),h>.8&&(m=0)),r.update(T,ce,le,b,de,pe?l:0,pe?(.32+.18*l)*fe:0,S.y,A*p),i.update(T.x,T.z,ce,le,pe?l:0,pe?.6+.4*l:0),D.pool=a,D.camX=T.x,D.camZ=T.z,D.intensity=.25+.75*l,D.scale=e.quality.settings.particleScale;let me=a.alive/a.cap;D.budget=me<.7?1:it((.98-me)/.28),D.windX=oe,D.windZ=se,P_(),t>0&&(I_(D,e.player,t),z_(D,e,t)),F_(D),a.update(t,oe,se,de);let he=v.length();o.tick(t,he,l*p)}return{update:ee,setIntensity(e){l=it(e)},splash(t,n){D.pool=a,D.scale=e.quality.settings.particleScale,R_(D,t,n)},reset(){a.clear(),o.reset(),g=!1,v.set(0,0,0),f=e.player.s,p=e.world.rainAt(f),u=0},distortionEffects:[o]}}var G_=new URLSearchParams(location.search),K_=()=>new Promise(e=>requestAnimationFrame(e));function q_(e,t){try{return t()}catch(t){return console.error(`[ns] ${e} failed to start`,t),null}}async function J_(){let e=document.getElementById(`game`),t=document.getElementById(`ui`),n=new Ye,r=null,i=hc({events:n,root:t,onSound:e=>r?.play(e)});i.setLoading(.03,`Starting engine`),await K_();let a=G_.get(`q`),o=new tt(n,a&&[`low`,`medium`,`high`,`ultra`].includes(a)?a:void 0),s=new Ot(e,o,n),c=new Nt(1),l=new mo(c),u=l.init();u.catch(()=>void 0);let d=new cn(c),f=new dn(d);f.anisotropy=o.settings.anisotropy;let p=new Tn(s.scene,c,d,o,f),m=new Dn(d,o,f);p.addFeature(`road`,m.build),s.addReflectionReceiver(m);let h=[...Fi,...Pp,...tg];for(let e of h)p.addFeature(e.name,e.build);let g=Nn(),_=new jn(s.scene,d,o.settings),v={engine:s,events:n,input:new Qe,quality:o,road:c,world:p,lighting:d,player:g,ui:i,time:{now:0,real:0,dt:0,rawDt:0,scale:1,frame:0},state:`boot`};i.setLoading(.12,`Loading vehicle`);let y=await ds({lighting:d,anisotropy:o.settings.anisotropy,quality:o});g.dims=y.dims,s.scene.add(y.root),v.playerVisual=y;let b=new _s(s.camera,{hoodAnchor:y.anchors.hoodCam});v.cameraRig=b,i.setLoading(.34,`Loading traffic`);let x=null,S=null;try{let e=Iu({lighting:d,envMap:s.envMap,quality:o.settings});await e.load(),S=$u(v,e),v.traffic=S,x=e}catch(e){console.error(`[ns] traffic failed to start`,e)}s.onEnvMap(e=>{y.setEnvMap(e,1),x?.setEnvMap(e)}),i.setLoading(.5,`Starting physics`),await u,v.crash=l,i.setLoading(.58,`Preparing effects`);let C=q_(`vfx`,()=>s_(v));C&&(v.vfx=C);let w=q_(`weather`,()=>W_(v));w&&(v.weather=w);for(let e of[...w?.distortionEffects??[],...C?.distortionEffects??[]])s.addDistortionEffect(e);let T=q_(`backdrop`,()=>$h(v));r=q_(`audio`,()=>du()),r&&(v.audio=r);let E=new Ka({ctx:v,engine:s,quality:o,world:p,lighting:d,materials:f,surface:m,headlights:_,car:y,rig:b,crash:l,factory:x,backdrop:T,oncoming:S?()=>S.oncoming:null});E.debug=G_.has(`debug`),E.autopilotOn=G_.get(`autopilot`)===`1`,i.setLoading(.66,`Building the highway`),await K_(),E.boot();let D=Math.max(1,f.pending.length),ee=0;await Promise.all(f.pending.map(e=>e.then(()=>i.setLoading(.66+.2*(++ee/D),`Loading textures`),()=>void 0))),i.setLoading(.88,`Warming up`);let O=performance.now();for(let e=0;e<24;e++){let t=await K_();E.update(Math.min(.05,Math.max(.001,(t-O)/1e3))),O=t,i.setLoading(.88+.12*((e+1)/24),`Warming up`)}i.setLoading(1,`Ready`),E.showMenu();let k=()=>{r?.unlock(),window.removeEventListener(`pointerdown`,k),window.removeEventListener(`keydown`,k)};window.addEventListener(`pointerdown`,k),window.addEventListener(`keydown`,k),document.addEventListener(`visibilitychange`,()=>{document.hidden&&E.state===`playing`&&E.togglePause(),O=performance.now()}),window.addEventListener(`blur`,()=>{setTimeout(()=>{!document.hasFocus()&&E.state===`playing`&&E.togglePause()},200)});let te=e=>{let t=Math.min(.05,Math.max(5e-4,(e-O)/1e3));O=e,E.update(t),requestAnimationFrame(te)};requestAnimationFrame(te),window.__NS={ctx:v,game:E,engine:s,world:p,crash:l,traffic:S,vfx:C,weather:w,start:()=>E.startRun(),autopilot:e=>E.autopilotOn=e,teleport:(e,t,n)=>E.teleport(e,t,n),trigger:e=>E.director.trigger(e),setQuality:e=>n.emit(`uiSetQuality`,{level:e}),stats:()=>({state:E.state,fps:1e3/Math.max(.01,s.frameMs),frameMs:s.frameMs,gpuMs:s.gpuMs,...s.stats,pixelRatio:o.pixelRatio,quality:o.level,s:g.s,d:g.d,speedKmh:g.speedKmh,damage:g.damage,score:Math.round(E.score.score),distance:E.score.distance,nearMisses:E.score.nearMisses,traffic:S?.vehicles.length??0,wrecks:l.bodies.length,event:E.director.current,zone:p.zoneAt(g.s)})},window.__ready=!0,console.log(`[ns] ready calls=${s.stats.calls} tris=${s.stats.triangles} programs=${s.stats.programs} frameMs=${s.frameMs.toFixed(1)}`),G_.get(`autostart`)===`1`&&E.startRun()}J_().catch(e=>{console.error(`[ns] boot failed`,e);let t=document.getElementById(`boot-error`);t&&(t.hidden=!1,t.textContent=`NIGHTSHIFT could not start: ${e instanceof Error?e.message:String(e)}`)});